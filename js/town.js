// DEAD HOURS — "Ashfall Acres": an original 1950s atomic test town at dusk.
// Builds roads, sidewalks, pastel houses with roofs and interiors, a gas station, cars, fences,
// a water tower, test dummies, a sunset sky with a distant mushroom cloud, and falling ash.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, S = 2, WALL_H = 3.2;
  const css = SS.css;
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);

  // ---------------- textures ----------------
  const noise = (x, s, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const cracks = (x, s, n, col = 'rgba(0,0,0,0.45)') => { x.strokeStyle = col; for (let i = 0; i < n; i++) { let px = rand(0, s), py = rand(0, s); x.lineWidth = rand(0.6, 1.6); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += rand(-14, 14); py += rand(-14, 14); x.lineTo(px, py); } x.stroke(); } };

  // Clapboard siding; kind 0 plain, 1 dark window, 2 lit window
  function siding(color, kind, trim = 0xe8e2d4) {
    const draw = (x, s, glowOnly) => {
      if (glowOnly) { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); }
      else {
        x.fillStyle = css(color); x.fillRect(0, 0, s, s);
        for (let y = 0; y < s * 0.9; y += 14) { x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, y + 11, s, 3); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, y, s, 2); }
        noise(x, s, 900, 0.12);
        for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(s * 0.5, s), rand(20, 60), '20,14,8', 0.35); // dirt / soot
        if (Math.random() < 0.5) { blot(x, rand(0, s), rand(0, s * 0.6), rand(30, 70), '10,6,4', 0.45); } // scorch from the blast
        x.fillStyle = '#4a4640'; x.fillRect(0, s * 0.9, s, s * 0.1); noise(x, s, 120, 0.2);
        x.fillStyle = css(trim); x.fillRect(0, 0, s, 6); // fascia trim
      }
      if (kind) {
        const wx = s * 0.3, wy = s * 0.24, ww = s * 0.4, wh = s * 0.4;
        if (!glowOnly) {
          x.fillStyle = css(color, 0.55); x.fillRect(wx - 26, wy - 4, 20, wh + 8); x.fillRect(wx + ww + 6, wy - 4, 20, wh + 8); // shutters
          x.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 0; k < 6; k++) { x.fillRect(wx - 24, wy + k * (wh / 6) + 4, 16, 2); x.fillRect(wx + ww + 8, wy + k * (wh / 6) + 4, 16, 2); }
          x.fillStyle = css(trim); x.fillRect(wx - 6, wy - 6, ww + 12, wh + 12); x.fillRect(wx - 10, wy + wh + 4, ww + 20, 6); // frame + sill
        }
        const g = x.createLinearGradient(0, wy, 0, wy + wh);
        if (kind === 2) { g.addColorStop(0, '#ffd890'); g.addColorStop(1, '#c87030'); }
        else { g.addColorStop(0, glowOnly ? '#000' : '#2a3a4a'); g.addColorStop(1, glowOnly ? '#000' : '#0a1016'); }
        x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
        if (!glowOnly) {
          if (kind === 1) { x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.moveTo(wx + 8, wy + wh); x.lineTo(wx + ww * 0.45, wy); x.lineTo(wx + ww * 0.6, wy); x.lineTo(wx + 20, wy + wh); x.fill(); }
          if (kind === 2) { x.fillStyle = 'rgba(120,40,30,0.55)'; x.fillRect(wx, wy, ww * 0.22, wh); x.fillRect(wx + ww * 0.78, wy, ww * 0.22, wh); } // curtains
          x.fillStyle = css(trim); x.fillRect(wx + ww / 2 - 2, wy, 4, wh); x.fillRect(wx, wy + wh / 2 - 2, ww, 4); // muntins
          if (Math.random() < 0.4 && kind === 1) cracks(x, s, 2, 'rgba(255,255,255,0.35)');
        } else if (kind === 2) { x.fillStyle = '#000'; x.fillRect(wx + ww / 2 - 2, wy, 4, wh); x.fillRect(wx, wy + wh / 2 - 2, ww, 4); }
      }
    };
    const map = SS.surf('plaster', 256, 256, (x, s) => draw(x, s, false));
    const emissiveMap = kind === 2 ? SS.tex(256, 256, (x, s) => draw(x, s, true)) : null;
    return std(0xffffff, map, 0.8, emissiveMap ? { emissive: 0xffffff, emissiveMap, emissiveIntensity: 0.9 } : undefined);
  }
  const asphaltTex = () => SS.surf('asphalt', 256, 256, (x, s) => {
    x.fillStyle = '#2b2b2d'; x.fillRect(0, 0, s, s); noise(x, s, 5000, 0.18);
    for (let i = 0; i < 3; i++) { x.fillStyle = `rgba(${rand(30, 60) | 0},${rand(30, 60) | 0},${rand(30, 60) | 0},0.6)`; x.fillRect(rand(0, s), rand(0, s), rand(30, 80), rand(20, 60)); } // patches
    for (let i = 0; i < 3; i++) blot(x, rand(0, s), rand(0, s), rand(10, 26), '5,5,5', 0.5); // oil
    cracks(x, s, 7);
    x.fillStyle = 'rgba(210,205,190,0.55)'; x.fillRect(8, 0, 4, s); x.fillRect(s - 12, 0, 4, s); // edge lines
    x.fillStyle = 'rgba(220,180,60,0.7)'; for (let y = 0; y < s; y += 64) x.fillRect(s / 2 - 3, y + 8, 6, 36); // dashed centre
    noise(x, s, 1200, 0.15);
  });
  const concreteTex = () => SS.surf('concrete', 128, 128, (x, s) => {
    x.fillStyle = '#7a7670'; x.fillRect(0, 0, s, s); noise(x, s, 2500, 0.16);
    for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(0, s), rand(8, 30), '40,36,30', 0.3);
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 0, s, 2); x.fillRect(0, s / 2, s, 2); x.fillRect(0, 0, 2, s); x.fillRect(s / 2, 0, 2, s);
    cracks(x, s, 2);
  });
  const lawnTex = () => SS.surf('ground', 256, 256, (x, s) => {
    x.fillStyle = '#4a4a2a'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) blot(x, rand(0, s), rand(0, s), rand(15, 50), pick(['70,60,35', '40,44,24', '90,78,48', '30,26,18']), 0.5);
    for (let i = 0; i < 2600; i++) { x.fillStyle = pick(['rgba(130,118,70,0.6)', 'rgba(60,64,34,0.6)', 'rgba(30,28,18,0.5)']); x.fillRect(rand(0, s), rand(0, s), 1.2, rand(2, 6)); }
  });
  const shingleTex = () => SS.surf('roof', 128, 128, (x, s) => {
    x.fillStyle = '#3a3236'; x.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 12) for (let i = -1; i < 8; i++) { x.fillStyle = `rgba(${rand(40, 75) | 0},${rand(36, 60) | 0},${rand(38, 62) | 0},1)`; x.fillRect(i * 18 + ((y / 12) % 2) * 9, y, 17, 11); }
    noise(x, s, 600, 0.2); for (let i = 0; i < 3; i++) blot(x, rand(0, s), rand(0, s), rand(10, 30), '10,8,6', 0.4);
  });
  const woodFloorTex = () => SS.surf('wood', 128, 128, (x, s) => {
    for (let i = 0; i < 8; i++) { x.fillStyle = ['#5a3a22', '#4e321c', '#634028'][i % 3]; x.fillRect(0, i * 16, s, 16); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, i * 16, s, 1.5); x.fillRect(((i * 37) % 100) + 10, i * 16, 1.5, 16); }
    noise(x, s, 800, 0.12); blot(x, rand(20, 100), rand(20, 100), 30, '20,10,5', 0.4);
  });

  // ---------------- helpers ----------------
  function box(parent, w, h, d, mat, x, y, z, ry = 0, shadow = true) {
    const m = new THREE.Mesh(SS.geo(`tb${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  function cyl(parent, rt, rb, h, mat, x, y, z, seg = 12) {
    const m = new THREE.Mesh(SS.geo(`tc${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  }
  const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V3(sx, sy, sz));

  // A 1950s sedan, length along local z
  function car(color, burnt) {
    const g = new THREE.Group();
    const paint = burnt ? std(0x1a1614, null, 0.95) : std(color, SS.surf('plaster', 128, 128, (x, s) => { x.fillStyle = css(color); x.fillRect(0, 0, s, s); noise(x, s, 400, 0.08); for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(6, 22), '110,60,30', 0.55); }), 0.45, { metalness: 0.3 });
    const chrome = std(0xc8ccd0, null, 0.15, { metalness: 1 }), glass = std(0x101820, null, 0.08, { metalness: 0.8 }), tire = std(0x101010, null, 0.95), white = std(0xe8e8e0, null, 0.6);
    box(g, 1.85, 0.55, 4.3, paint, 0, 0.62, 0);                      // body
    box(g, 1.9, 0.2, 4.35, paint, 0, 0.42, 0);                       // lower skirt
    box(g, 1.6, 0.48, 2.0, paint, 0, 1.13, -0.15);                   // cabin
    box(g, 1.62, 0.36, 1.9, glass, 0, 1.12, -0.15);                  // windows band
    box(g, 1.64, 0.06, 2.04, paint, 0, 1.39, -0.15);                 // roof cap
    for (const s of [-1, 1]) {
      box(g, 0.12, 0.2, 0.5, paint, s * 0.85, 0.95, -2.0);           // tail fins
      cyl(g, 0.1, 0.1, 0.05, std(0xfff0c0, null, 0.2, { emissive: burnt ? 0x000000 : 0x302010 }), s * 0.62, 0.68, 2.17).rotation.x = Math.PI / 2; // headlights
      box(g, 0.2, 0.12, 0.05, std(0x8a1010, null, 0.3), s * 0.7, 0.75, -2.17);  // tail lights
      for (const zz of [-1.35, 1.35]) {
        const w = cyl(g, 0.34, 0.34, 0.24, tire, s * 0.86, 0.34, zz, 16); w.rotation.z = Math.PI / 2;
        const wall = new THREE.Mesh(SS.geo('ww', () => new THREE.TorusGeometry(0.22, 0.05, 6, 16)), white); wall.position.set(s * 0.99, 0.34, zz); wall.rotation.y = Math.PI / 2; g.add(wall);
        const hub = cyl(g, 0.12, 0.12, 0.26, chrome, s * 0.87, 0.34, zz, 12); hub.rotation.z = Math.PI / 2;
      }
    }
    box(g, 1.95, 0.14, 0.14, chrome, 0, 0.45, 2.2); box(g, 1.95, 0.14, 0.14, chrome, 0, 0.45, -2.2); // bumpers
    box(g, 1.0, 0.18, 0.04, chrome, 0, 0.62, 2.16);                  // grille
    if (burnt) { g.traverse((o) => { if (o.isMesh && o.material !== tire) o.material = std(0x15110f, null, 1); }); }
    return g;
  }

  // Simple plaster "test dummy" figure (like those placed in real atomic test towns)
  let plaster = null;
  function dummy() {
    if (!plaster) plaster = { body: std(0xd8cfc0, null, 0.55), cloth: std(0xffffff, SS.fabricTex(0x6a7a8a, 'plain', 0.3), 0.85), dark: std(0x2a2420, null, 0.6) };
    const h = SS.buildHuman({ skin: plaster.body, top: plaster.cloth, sleeve: plaster.cloth, fore: plaster.body, legs: plaster.body, shoe: plaster.body, hand: plaster.body,
      hair: plaster.dark, hairStyle: pick(['short', 'bald', 'long']), eyeWhite: plaster.dark, iris: plaster.dark, mouth: plaster.dark, dummy: true });
    const J = h.J;
    J.shL.rotation.set(rand(-0.3, 0.1), 0, 0.12); J.shR.rotation.set(rand(-0.3, 0.1), 0, -0.12);
    J.head.rotation.set(rand(-0.2, 0.2), rand(-0.6, 0.6), 0);
    if (Math.random() < 0.3) J.head.visible = false; // blast damage
    return h;
  }

  // Bake every static mesh under `root` into one mesh per material (far fewer draw calls)
  SS.mergeStatic = mergeStatic;
  function mergeStatic(root, scene) {
    root.updateMatrixWorld(true);
    const buckets = new Map();
    const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || !shown(o)) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      const n = g.attributes.position.count;
      if (!g.attributes.normal) g.computeVertexNormals();
      let b = buckets.get(o.material);
      if (!b) { b = { pos: [], nor: [], uv: [], shadow: false, nc: true }; buckets.set(o.material, b); }
      b.nc = b.nc && !!o.userData.noCollide; // tape and the like stay walk-through once merged
      const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv ? g.attributes.uv.array : null;
      for (let i = 0; i < n * 3; i++) { b.pos.push(P[i]); b.nor.push(N[i]); }
      for (let i = 0; i < n * 2; i++) b.uv.push(U ? U[i] : 0);
      b.shadow = b.shadow || o.castShadow;
      g.dispose();
    });
    for (const [mat, b] of buckets) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mat); m.castShadow = b.shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; if (b.nc) m.userData.noCollide = true;
      scene.add(m);
    }
  }

  SS.buildTown = function (game) {
    const sc = game.scene, th = game.map.theme, cols = game.cols, rows = game.rows;
    const W = cols * S, D = rows * S, items = game.items;
    const T = { update: () => {} };
    const root = new THREE.Group(); // everything static goes here, then gets merged into a few big meshes
    sc.background = new THREE.Color(th.fog);
    game.camera.far = 900; game.camera.updateProjectionMatrix(); // see the sky, mesas and the cloud

    // ---------- ground: lawn everywhere, then concrete, roads and wood floors on top ----------
    const lawn = lawnTex(); lawn.repeat.set(cols / 3, rows / 3);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W + 40, D + 40), std(0xffffff, lawn, 0.95));
    lawn.repeat.set((cols + 20) / 3, (rows + 20) / 3);
    ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2 - S / 2, 0, D / 2 - S / 2); ground.receiveShadow = true; sc.add(ground);
    const tilePlane = new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2);
    const concrete = [], wood = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ft = game.floorType(c, r), ch = game.tile(c, r);
      if ('#hjkg'.includes(ch)) continue;
      if (ft === '-') concrete.push(M4(c * S, 0.012, r * S, (Math.floor(Math.random() * 4) * Math.PI) / 2));
      if (ft === ',') wood.push(M4(c * S, 0.012, r * S));
    }
    game.instanced(tilePlane, std(0xffffff, concreteTex(), 0.9), concrete, false);
    game.instanced(tilePlane, std(0xffffff, woodFloorTex(), 0.7), wood, false);
    // roads from the map's road rectangles (texture: width across, length along)
    for (const [c0, r0, c1, r1] of game.map.roads || []) {
      const horiz = c1 - c0 >= r1 - r0;
      const len = ((horiz ? c1 - c0 : r1 - r0) + 1) * S, wid = ((horiz ? r1 - r0 : c1 - c0) + 1) * S;
      const t = asphaltTex(); t.repeat.set(1, len / (wid * 1.6));
      const road = new THREE.Mesh(new THREE.PlaneGeometry(wid, len), std(0xffffff, t, 0.9));
      road.rotation.x = -Math.PI / 2; if (horiz) road.rotation.z = Math.PI / 2;
      road.position.set(((c0 + c1) / 2) * S, 0.02, ((r0 + r1) / 2) * S); road.receiveShadow = true; sc.add(road);
    }
    // curbs where concrete meets road
    const curbs = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (game.floorType(c, r) !== '-' || '#hjkg'.includes(game.tile(c, r))) continue;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (game.floorType(c + dc, r + dr) !== '=') continue;
        curbs.push(M4(c * S + dc * (S / 2 - 0.1), 0.07, r * S + dr * (S / 2 - 0.1), dc ? Math.PI / 2 : 0));
      }
    }
    game.instanced(new THREE.BoxGeometry(S, 0.16, 0.2), std(0x9a968e, null, 0.9), curbs);

    // ---------- buildings: walls (with windows), interior ceilings, roofs ----------
    const HOUSES = { h: 0x8fc4b0, j: 0xd89aa2, k: 0xe2c878, g: 0xd8d2c4 };
    for (const ch of Object.keys(HOUSES)) {
      const tiles = items.filter((it) => it.ch === ch);
      if (!tiles.length) continue;
      const variants = [[], [], []];
      for (const it of tiles) {
        const outside = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => !'#hjkg'.includes(game.tile(it.c + dc, it.r + dr)) && game.floorType(it.c + dc, it.r + dr) !== ',');
        const v = outside ? (Math.random() < 0.45 ? 0 : Math.random() < 0.7 ? 1 : 2) : 0;
        variants[v].push(M4(it.c * S, 0, it.r * S));
      }
      const wg = new THREE.BoxGeometry(S, WALL_H, S).translate(0, WALL_H / 2, 0);
      const trim = ch === 'g' ? 0xa82018 : 0xe8e2d4;
      variants.forEach((list, v) => game.instanced(wg, siding(HOUSES[ch], v, trim), list));
      // roof over the building's bounding box
      const c0 = Math.min(...tiles.map((t) => t.c)), c1 = Math.max(...tiles.map((t) => t.c));
      const r0 = Math.min(...tiles.map((t) => t.r)), r1 = Math.max(...tiles.map((t) => t.r));
      const x0 = c0 * S - S / 2, x1 = c1 * S + S / 2, z0 = r0 * S - S / 2, z1 = r1 * S + S / 2;
      if (ch === 'g') flatRoof(root, x0, x1, z0, z1); else gableRoof(root, x0, x1, z0, z1, HOUSES[ch]);
    }
    // ceilings inside
    const ceil = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (game.interior[r * cols + c]) ceil.push(new THREE.Matrix4().compose(new V3(c * S, WALL_H - 0.01, r * S), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new V3(1, 1, 1)));
    game.instanced(tilePlane, std(0x4a4440, null, 1), ceil, false);

    function gableRoof(scene, x0, x1, z0, z1, wallColor) {
      const o = 0.45, ridgeH = 1.5, along = x1 - x0 >= z1 - z0; // ridge along the long side
      const A = along ? [x0 - o, x1 + o] : [z0 - o, z1 + o], B = along ? [z0 - o, z1 + o] : [x0 - o, x1 + o];
      const mid = (B[0] + B[1]) / 2, y0 = WALL_H - 0.05, y1 = WALL_H + ridgeH;
      const P = (a, b, y) => (along ? [a, y, b] : [b, y, a]);
      const pos = [], uv = [];
      const quad = (p0, p1, p2, p3, u) => { pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); uv.push(0, 0, u, 0, u, 1, 0, 0, u, 1, 0, 1); };
      const span = (A[1] - A[0]) / 2;
      quad(P(A[0], B[0], y0), P(A[1], B[0], y0), P(A[1], mid, y1), P(A[0], mid, y1), span);
      quad(P(A[1], B[1], y0), P(A[0], B[1], y0), P(A[0], mid, y1), P(A[1], mid, y1), span);
      const gR = new THREE.BufferGeometry(); gR.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gR.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gR.computeVertexNormals();
      const st = shingleTex(); st.repeat.set(1, 1.4);
      const roof = new THREE.Mesh(gR, std(0xffffff, st, 0.9, { side: THREE.DoubleSide })); roof.castShadow = true; roof.receiveShadow = true; scene.add(roof);
      // gable ends (triangles) in the house colour
      const gp = [];
      for (const a of [A[0] + o, A[1] - o]) gp.push(...P(a, B[0] + o, y0), ...P(a, B[1] - o, y0), ...P(a, mid, y1 - 0.12));
      const gG = new THREE.BufferGeometry(); gG.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gG.computeVertexNormals();
      scene.add(Object.assign(new THREE.Mesh(gG, std(wallColor, null, 0.85, { side: THREE.DoubleSide })), { castShadow: true }));
      // brick chimney
      const cx = along ? A[0] + span * 0.55 : B[0] + 1.2, cz = along ? B[0] + 1.2 : A[0] + span * 0.55;
      const brick = std(0x7a3a2a, SS.surf('brick', 64, 64, (x, s) => { x.fillStyle = '#7a3a2a'; x.fillRect(0, 0, s, s); x.fillStyle = 'rgba(200,190,170,0.5)'; for (let y = 0; y < s; y += 8) { x.fillRect(0, y, s, 1); for (let i = 0; i < 4; i++) x.fillRect(i * 16 + ((y / 8) % 2) * 8, y, 1, 8); } }), 0.9);
      box(scene, 0.6, 2.0, 0.6, brick, cx, WALL_H + 0.9, cz);
    }
    function flatRoof(scene, x0, x1, z0, z1) {
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      box(scene, w + 0.5, 0.25, d + 0.5, std(0x3a3a3c, null, 0.9), cx, WALL_H + 0.1, cz);
      box(scene, w + 0.6, 0.45, 0.1, std(0xa82018, null, 0.6), cx, WALL_H + 0.3, z1 + 0.28); // red fascia front
      // tall sign on the roof
      const sign = SS.tex(256, 96, (x, ww, hh) => {
        x.fillStyle = '#e8e2d0'; x.fillRect(0, 0, ww, hh); x.fillStyle = '#a82018'; x.fillRect(6, 6, ww - 12, hh - 12);
        x.font = 'bold 52px Impact, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f4ecd8'; x.fillText('GAS · OIL', ww / 2, hh / 2 + 2);
        noise(x, ww, 600, 0.15); blot(x, ww * 0.7, hh * 0.3, 40, '20,10,5', 0.5);
      });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.35), std(0xffffff, sign, 0.6, { side: THREE.DoubleSide, emissive: 0x401008, emissiveIntensity: 0.4 }));
      board.position.set(cx, WALL_H + 1.4, z1 - 0.2); scene.add(board);
      for (const s of [-1, 1]) box(scene, 0.08, 1.3, 0.08, std(0x2a2a2a, null, 0.5), cx + s * 1.5, WALL_H + 0.75, z1 - 0.25);
    }

    // ---------- props ----------
    const lampItems = [];
    const done = new Set();
    const key = (c, r) => r * cols + c;
    const fenceMat = std(0xe0dccf, SS.surf('woodV', 64, 64, (x, s) => { x.fillStyle = '#e0dccf'; x.fillRect(0, 0, s, s); noise(x, s, 300, 0.2); blot(x, rand(0, s), s, 30, '60,50,40', 0.5); }), 0.8);
    const pickets = [], rails = [];
    for (const it of items) {
      const x = it.c * S, z = it.r * S, ch = it.ch;
      if (ch === 'L') lampItems.push([x, z, false]);
      else if (ch === 'l') lampItems.push([x, z, true]);
      else if (ch === 'f') { // picket fence segment, oriented along its neighbours
        const horiz = game.tile(it.c - 1, it.r) === 'f' || game.tile(it.c + 1, it.r) === 'f';
        const ry = horiz ? 0 : Math.PI / 2;
        for (let i = 0; i < 12; i++) { const o = -0.92 + i * 0.167, h = rand(0.85, 1.0); pickets.push(M4(x + (horiz ? o : 0), h / 2, z + (horiz ? 0 : o), ry, 1, h, 1)); }
        rails.push(M4(x, 0.3, z, ry)); rails.push(M4(x, 0.72, z, ry));
      } else if ((ch === 'c' || ch === 'v') && !done.has(key(it.c, it.r))) { // cars come in pairs of tiles
        const hz = game.tile(it.c + 1, it.r) === ch, vt = game.tile(it.c, it.r + 1) === ch;
        done.add(key(it.c, it.r)); if (hz) done.add(key(it.c + 1, it.r)); if (vt) done.add(key(it.c, it.r + 1));
        const k = car(pick([0x5ab0a8, 0xe8dcc0, 0xb83a32, 0x6a8ac8, 0xd8a8b0]), Math.random() < 0.3);
        k.position.set(x + (hz ? S / 2 : 0), 0, z + (vt ? S / 2 : 0));
        k.rotation.y = (hz ? Math.PI / 2 : 0) + (Math.random() < 0.5 ? Math.PI : 0) + rand(-0.12, 0.12);
        root.add(k);
      } else if (ch === 'p') { // gas pump on an island
        const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
        box(g, 1.3, 0.16, 0.9, std(0x8a8680, null, 0.9), 0, 0.08, 0);
        box(g, 0.62, 1.45, 0.42, std(0xb82820, null, 0.5, { metalness: 0.2 }), 0, 0.88, 0);
        box(g, 0.5, 0.42, 0.44, std(0xe8e2d0, null, 0.4), 0, 1.25, 0);
        box(g, 0.32, 0.18, 0.45, std(0x101418, null, 0.1), 0, 1.3, 0.01);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), std(0xf0e8d8, null, 0.3, { emissive: 0xffd8a0, emissiveIntensity: 0.6 })); globe.position.y = 1.85; g.add(globe);
        const hose = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 14, Math.PI * 1.3), std(0x111111, null, 0.9)); hose.position.set(0.33, 0.9, 0); hose.rotation.y = Math.PI / 2; g.add(hose);
      } else if (ch === 'b') { // sandbag wall
        const horiz = game.tile(it.c, it.r - 1) === 'b' || game.tile(it.c, it.r + 1) === 'b' ? false : true;
        const bag = std(0x8a7a58, SS.fabricTex(0x8a7a58, 'plain', 0.2), 1);
        for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
          const o = -0.75 + i * 0.5 + (row % 2) * 0.25; if (o > 0.85) continue;
          const m = new THREE.Mesh(SS.geo('bag', () => new THREE.SphereGeometry(1, 10, 6).scale(0.27, 0.13, 0.2)), bag);
          m.position.set(x + (horiz ? 0 : o), 0.13 + row * 0.25, z + (horiz ? o : 0)); m.rotation.y = horiz ? Math.PI / 2 : 0; m.castShadow = true; root.add(m);
        }
      } else if (ch === 'x') { // blast debris
        const conc = std(0x8a8680, null, 0.95), burnt = std(0x2a2018, null, 1), rebar = std(0x5a3a28, null, 0.6, { metalness: 0.5 });
        for (let i = 0; i < 5; i++) box(root, rand(0.3, 0.9), rand(0.15, 0.5), rand(0.3, 0.8), Math.random() < 0.5 ? conc : burnt, x + rand(-0.7, 0.7), 0.12, z + rand(-0.7, 0.7), rand(0, 6)).rotation.z = rand(-0.3, 0.3);
        for (let i = 0; i < 3; i++) { const b = cyl(root, 0.015, 0.015, rand(0.8, 1.6), rebar, x + rand(-0.6, 0.6), 0.4, z + rand(-0.6, 0.6), 5); b.rotation.set(rand(-0.9, 0.9), 0, rand(-0.9, 0.9)); }
        const scorch = game.fx.decal('pool', new V3(x, 0, z), new V3(0, 1, 0), 2.2, undefined, rand(0, 6), true); scorch.material = scorch.material.clone(); scorch.material.color.setHex(0x1a1410); // scorch mark
      } else if (ch === 'w') waterTower(x, z);
      else if (ch === 'T') deadTree(x, z, 1);
      else if (ch === 'm') { const h = dummy(); h.root.position.set(x, 0, z); h.root.rotation.y = rand(0, 6.28); root.add(h.root); }
    }
    game.instanced(SS.geo('picket', () => new THREE.BoxGeometry(0.09, 1, 0.035)), fenceMat, pickets);
    game.instanced(SS.geo('rail', () => new THREE.BoxGeometry(S, 0.07, 0.04)), fenceMat, rails);
    // street lamps first so they get real lights, then ceiling lamps
    lampItems.sort((a, b) => a[2] - b[2]).forEach(([x, z, inside]) => game.addLamp(x, z, th, inside));

    // canopy over the gas pumps
    const pumps = items.filter((it) => it.ch === 'p');
    if (pumps.length) {
      const pc0 = Math.min(...pumps.map((p) => p.c)) * S - 2.2, pc1 = Math.max(...pumps.map((p) => p.c)) * S + 2.2;
      const pr = pumps[0].r * S, cw = pc1 - pc0, cx = (pc0 + pc1) / 2;
      const white = std(0xe8e2d4, null, 0.6), red = std(0xa82018, null, 0.5);
      for (const sx of [pc0 + 0.3, pc1 - 0.3]) box(root, 0.25, 3.8, 0.25, white, sx, 1.9, pr);
      box(root, cw, 0.3, 3.4, white, cx, 3.95, pr); box(root, cw + 0.1, 0.32, 0.08, red, cx, 3.95, pr + 1.72); box(root, cw + 0.1, 0.32, 0.08, red, cx, 3.95, pr - 1.72);
      for (let i = 0; i < 3; i++) { const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); lp.rotation.x = Math.PI / 2; lp.position.set(pc0 + (i + 1) * (cw / 4), 3.79, pr); root.add(lp); }
    }

    // furniture and test dummies inside the houses
    for (const ch of 'hjkg') {
      const inner = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (game.interior[r * cols + c] && nearWall(c, r, ch) &&
        ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => !game.interior[(r + dr) * cols + c + dc] && !'#hjkg'.includes(game.tile(c + dc, r + dr))) && // never in a doorway
        !((game.tile(c - 1, r) === ch && game.tile(c + 1, r) === ch) || (game.tile(c, r - 1) === ch && game.tile(c, r + 1) === ch))) inner.push({ c, r });
      if (!inner.length) continue;
      for (let i = 0; i < 2 && inner.length; i++) {
        const t = inner.splice(Math.floor(Math.random() * inner.length), 1)[0]; const h = dummy();
        h.root.position.set(t.c * S + rand(-0.4, 0.4), 0, t.r * S + rand(-0.4, 0.4)); h.root.rotation.y = rand(0, 6.28);
        if (Math.random() < 0.35) { h.root.rotation.x = -1.5; h.root.position.y = 0.12; }
        root.add(h.root);
      }
      furnish(inner, ch);
    }
    function nearWall(c, r, ch) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => game.tile(c + dc, r + dr) === ch); }
    function furnish(tiles, ch) {
      const fab = std(0xffffff, SS.fabricTex(pick([0x7a4a3a, 0x4a6a5a, 0x8a7a4a]), 'plaid', 0.4), 0.9), wd = std(0x5a3a22, null, 0.6);
      for (let i = 0; i < Math.min(3, tiles.length); i++) {
        const t = tiles.splice(Math.floor(Math.random() * tiles.length), 1)[0];
        // push the piece against the neighbouring wall so the middle of the room stays clear
        const wdir = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dc, dr]) => game.tile(t.c + dc, t.r + dr) === ch) || [0, 1];
        const x = t.c * S + wdir[0] * 0.55, z = t.r * S + wdir[1] * 0.55, ry = Math.atan2(-wdir[0], -wdir[1]);
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
        const kind = ch === 'g' ? 'shelf' : pick(['sofa', 'tv', 'table']);
        if (kind === 'sofa') { box(g, 1.7, 0.42, 0.7, fab, 0, 0.3, 0); box(g, 1.7, 0.5, 0.18, fab, 0, 0.7, -0.28); box(g, 0.18, 0.3, 0.7, fab, -0.85, 0.6, 0); box(g, 0.18, 0.3, 0.7, fab, 0.85, 0.6, 0); }
        else if (kind === 'tv') { // old console TV with a faintly glowing screen
          box(g, 0.9, 0.75, 0.5, wd, 0, 0.5, -0.1); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), std(0x203028, null, 0.2, { emissive: 0x304a40, emissiveIntensity: 0.8 })); scr.position.set(-0.1, 0.62, 0.155); g.add(scr);
          for (const s of [-1, 1]) cyl(g, 0.012, 0.012, 0.4, std(0x888888, null, 0.3, { metalness: 0.8 }), s * 0.12, 1.05, -0.1, 4).rotation.z = s * 0.5;
        } else if (kind === 'table') { box(g, 1.1, 0.06, 0.7, wd, 0, 0.74, 0.2); for (const [a, b] of [[-0.48, -0.08], [0.48, -0.08], [-0.48, 0.48], [0.48, 0.48]]) box(g, 0.05, 0.72, 0.05, wd, a, 0.36, b); }
        else { box(g, 1.6, 1.8, 0.4, std(0x6a6a70, null, 0.5, { metalness: 0.4 }), 0, 0.9, -0.1); for (let k = 0; k < 4; k++) box(g, 1.55, 0.03, 0.38, std(0x4a4a50, null, 0.5), 0, 0.3 + k * 0.45, -0.1); }
      }
    }

    function waterTower(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      const steel = std(0x6a6862, null, 0.6, { metalness: 0.5 });
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const leg = cyl(g, 0.1, 0.14, 9.4, steel, a * 1.4, 4.7, b * 1.4, 8); leg.rotation.set(-b * 0.05, 0, a * 0.05); }
      for (let lv = 0; lv < 3; lv++) {
        const y = 2 + lv * 2.8;
        for (const [ax, az, len, ry] of [[0, -1.4, 2.8, 0], [0, 1.4, 2.8, 0], [-1.4, 0, 2.8, Math.PI / 2], [1.4, 0, 2.8, Math.PI / 2]]) box(g, len, 0.06, 0.06, steel, ax, y, az, ry);
      }
      const tank = SS.surf('metal', 512, 128, (x2, w2, h2) => {
        x2.fillStyle = '#c8c2b0'; x2.fillRect(0, 0, w2, h2); noise(x2, w2, 3000, 0.12);
        for (let i = 0; i < 40; i++) { x2.fillStyle = `rgba(120,60,30,${rand(0.1, 0.35)})`; x2.fillRect(rand(0, w2), rand(0, h2 * 0.4), rand(2, 5), rand(20, 90)); } // rust streaks
        // painted radiation trefoil
        const cx = w2 * 0.25, cy = h2 * 0.5, R = 36; x2.fillStyle = '#d8b020'; x2.beginPath(); x2.arc(cx, cy, R + 8, 0, 7); x2.fill(); x2.fillStyle = '#1a1a1a';
        for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3; x2.beginPath(); x2.moveTo(cx, cy); x2.arc(cx, cy, R, a - 0.52, a + 0.52); x2.fill(); }
        x2.fillStyle = '#d8b020'; x2.beginPath(); x2.arc(cx, cy, 11, 0, 7); x2.fill(); x2.fillStyle = '#1a1a1a'; x2.beginPath(); x2.arc(cx, cy, 7, 0, 7); x2.fill();
        x2.font = 'bold 54px Impact, "Arial Black", sans-serif'; x2.fillStyle = 'rgba(40,40,40,0.85)'; x2.textBaseline = 'middle'; x2.fillText('ASHFALL', w2 * 0.38, h2 * 0.52);
      });
      const tk = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.2, 28), std(0xffffff, tank, 0.6)); tk.position.y = 10.9; tk.castShadow = true; g.add(tk);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.3, 28), std(0x8a8478, null, 0.6)); cone.position.y = 13.15; g.add(cone);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.05, 6, 32), steel); ring.position.y = 9.4; ring.rotation.x = Math.PI / 2; g.add(ring);
      const deck = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.75, 32).rotateX(-Math.PI / 2), std(0x4a4842, null, 0.8, { side: THREE.DoubleSide })); deck.position.y = 9.3; g.add(deck);
      for (let i = 0; i < 12; i++) box(g, 0.04, 0.04, 0.5, steel, 1.75, 0.6 + i * 0.75, 1.75, Math.PI / 4); // ladder rungs
      const red = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2010 })); red.position.set(x, 13.9, z); sc.add(red); // stays separate so it can blink
      T.beacon = red;
    }
    function deadTree(x, z, sc0) {
      const g = new THREE.Group(); g.position.set(x + rand(-0.3, 0.3), 0, z + rand(-0.3, 0.3)); g.rotation.y = rand(0, 6.28); g.scale.setScalar(sc0 * rand(0.9, 1.25)); root.add(g);
      const bark = std(0x2a2018, null, 1);
      cyl(g, 0.12, 0.24, 3.4, bark, 0, 1.7, 0, 7);
      const branch = (parent, len, rad, y, rx, rz, depth) => {
        const b = new THREE.Group(); b.position.y = y; b.rotation.set(rx, rand(0, 6), rz); parent.add(b);
        cyl(b, rad * 0.6, rad, len, bark, 0, len / 2, 0, 5);
        if (depth > 0) for (let i = 0; i < 2; i++) branch(b, len * 0.6, rad * 0.6, len * rand(0.5, 0.95), rand(-0.8, 0.8), rand(-0.8, 0.8), depth - 1);
      };
      for (let i = 0; i < 4; i++) branch(g, rand(1.2, 2), 0.08, rand(2.0, 3.2), rand(-1, 1), rand(-1, 1), 1);
    }

    // ---------- the outer edge: chain-link fence, dead trees beyond ----------
    const pts = [], posts = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (game.tile(c, r) !== '#') continue;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr;
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || game.tile(nc, nr) === '#') continue;
        const ex = c * S + dc * (S / 2 - 0.05), ez = r * S + dr * (S / 2 - 0.05), along = dc === 0;
        for (let i = 0; i < 12; i++) {
          const o = -1 + i / 6;
          const a = along ? [ex + o, 0, ez] : [ex, 0, ez + o], b = along ? [ex + o + 0.33, 2.2, ez] : [ex, 2.2, ez + o + 0.33];
          const a2 = along ? [ex + o + 0.33, 0, ez] : [ex, 0, ez + o + 0.33], b2 = along ? [ex + o, 2.2, ez] : [ex, 2.2, ez + o];
          pts.push(...a, ...b, ...a2, ...b2);
        }
        pts.push(...(along ? [ex - 1, 2.2, ez, ex + 1, 2.2, ez] : [ex, 2.2, ez - 1, ex, 2.2, ez + 1]));
        posts.push(M4(ex - (along ? 1 : 0), 1.2, ez - (along ? 0 : 1)));
      }
      if (Math.random() < 0.18) deadTree(c * S + (c === 0 ? -2.5 : c === cols - 1 ? 2.5 : 0), r * S + (r === 0 ? -2.5 : r === rows - 1 ? 2.5 : 0), 1.2);
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    root.add(new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: 0x55524c })));
    game.instanced(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), std(0x55524c, null, 0.5, { metalness: 0.6 }), posts);

    mergeStatic(root, sc);

    // ---------- sky: sunset gradient, sun, distant mesas, mushroom cloud ----------
    const skyTex = SS.tex(16, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#07060f'); g.addColorStop(0.32, '#1c1430'); g.addColorStop(0.44, '#4a2438'); g.addColorStop(0.49, '#b0502c'); g.addColorStop(0.505, '#e08a3c'); g.addColorStop(0.52, '#3a2224'); g.addColorStop(1, '#120c0c');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
    sky.position.set(W / 2, 0, D / 2); sky.renderOrder = -10; sc.add(sky);
    const stars = []; for (let i = 0; i < 400; i++) { const a = rand(0, 6.28), e = rand(0.15, 1.4), R = 380; stars.push(W / 2 + Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, D / 2 + Math.sin(a) * Math.cos(e) * R); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
    sc.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfc8e8, size: 1.3, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.7 })));
    const sunDir = new V3(-0.9, 0.06, 0.35).normalize();
    const sunTex = SS.tex(128, 128, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,220,160,1)'); g.addColorStop(0.18, 'rgba(255,150,70,0.9)'); g.addColorStop(0.5, 'rgba(220,80,40,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    sun.position.copy(sunDir).multiplyScalar(360).add(new V3(W / 2, 0, D / 2)); sun.scale.setScalar(90); sc.add(sun);
    // jagged desert mesas all around the horizon
    const mpos = [], seg = 120, R = 320;
    let hPrev = rand(10, 30);
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const h1 = Math.max(4, Math.min(48, hPrev + rand(-9, 9) + (Math.random() < 0.08 ? rand(-20, 20) : 0)));
      const p = (a, h) => [W / 2 + Math.cos(a) * R, h, D / 2 + Math.sin(a) * R];
      mpos.push(...p(a0, -5), ...p(a1, -5), ...p(a1, h1), ...p(a0, -5), ...p(a1, h1), ...p(a0, hPrev));
      hPrev = h1;
    }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(mpos, 3));
    sc.add(new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: 0x1a1018, fog: false, side: THREE.DoubleSide })));
    // a distant atomic test tower silhouette
    const tower = new THREE.Group(); tower.position.set(W / 2 + 40, 0, -150); sc.add(tower);
    const tmat = new THREE.MeshBasicMaterial({ color: 0x120a10, fog: false });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.8, 70, 4), tmat); l.position.set(a * 4, 35, b * 4); l.rotation.set(-b * 0.05, 0, a * 0.05); tower.add(l); }
    const shack = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 7), tmat); shack.position.y = 72; tower.add(shack);
    // the mushroom cloud on the far horizon, lit from below
    const cloudTex = SS.tex(256, 256, (x, s) => {
      x.fillStyle = '#3a2a2a'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 260; i++) blot(x, rand(0, s), rand(0, s), rand(8, 40), pick(['120,70,50', '80,50,45', '160,90,50', '50,36,36', '200,120,60']), rand(0.2, 0.5));
    });
    const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTex, fog: false, transparent: true, opacity: 0.92, depthWrite: false });
    const glowMat = new THREE.MeshBasicMaterial({ map: cloudTex, color: 0xffa050, fog: false, transparent: true, opacity: 0.85, depthWrite: false });
    const mush = new THREE.Group(); mush.position.set(W / 2 + 230, -6, D / 2 - 190); mush.lookAt(W / 2, -6, D / 2); sc.add(mush);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(10, 20, 95, 18, 6, true), glowMat); stem.position.y = 47; mush.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(42, 24, 14), cloudMat); cap.scale.set(1, 0.55, 1); cap.position.y = 108; mush.add(cap);
    const ringC = new THREE.Mesh(new THREE.TorusGeometry(40, 15, 10, 26), glowMat); ringC.rotation.x = Math.PI / 2; ringC.position.y = 96; mush.add(ringC);
    const skirt = new THREE.Mesh(new THREE.TorusGeometry(26, 8, 8, 22), cloudMat); skirt.rotation.x = Math.PI / 2; skirt.position.y = 58; mush.add(skirt);
    const base = new THREE.Mesh(new THREE.SphereGeometry(45, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), glowMat); base.scale.set(1.2, 0.3, 1.2); mush.add(base);

    // ---------- light: low orange sun + cool sky fill ----------
    game.hemi.color.setHex(0xa07888); game.hemi.groundColor.setHex(0x2a1c16);
    const sunL = new THREE.DirectionalLight(0xffa060, 1.25);
    sunL.position.copy(sunDir).multiplyScalar(60).add(new V3(W / 2, 8, D / 2)); sunL.target.position.set(W / 2, 0, D / 2);
    sunL.castShadow = SS.settings().shadows;
    const sh = sunL.shadow; sh.mapSize.setScalar(Math.min(2048, SS.qual().shadowSize * 2)); sh.bias = -0.0008;
    sh.camera.left = -W * 0.62; sh.camera.right = W * 0.62; sh.camera.top = D * 0.85; sh.camera.bottom = -D * 0.85; sh.camera.near = 1; sh.camera.far = 140;
    sc.add(sunL, sunL.target); game.sunLight = sunL;

    // ---------- falling ash around the camera ----------
    const N = SS.mobile ? 300 : 900, ash = new Float32Array(N * 3), drift = [];
    for (let i = 0; i < N; i++) { ash[i * 3] = rand(-18, 18); ash[i * 3 + 1] = rand(0, 14); ash[i * 3 + 2] = rand(-18, 18); drift.push(rand(0, 6)); }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ash, 3));
    const ashPts = new THREE.Points(ag, new THREE.PointsMaterial({ color: 0xb8b0a8, size: 0.05, transparent: true, opacity: 0.75, depthWrite: false }));
    ashPts.frustumCulled = false; sc.add(ashPts);

    let clock = 0;
    T.update = (dt) => {
      clock += dt;
      const cam = game.camera.position;
      ashPts.position.set(Math.floor(cam.x / 36) * 36, 0, Math.floor(cam.z / 36) * 36);
      for (let i = 0; i < N; i++) {
        let y = ash[i * 3 + 1] - dt * 0.55; if (y < 0) y += 14;
        ash[i * 3 + 1] = y; ash[i * 3] += Math.sin(clock * 0.6 + drift[i]) * dt * 0.25; ash[i * 3 + 2] += Math.cos(clock * 0.5 + drift[i]) * dt * 0.2 + dt * 0.08;
        // keep flakes in a 36 m box around the camera
        const wx = ash[i * 3] + ashPts.position.x - cam.x, wz = ash[i * 3 + 2] + ashPts.position.z - cam.z;
        if (wx > 18) ash[i * 3] -= 36; else if (wx < -18) ash[i * 3] += 36;
        if (wz > 18) ash[i * 3 + 2] -= 36; else if (wz < -18) ash[i * 3 + 2] += 36;
      }
      ag.attributes.position.needsUpdate = true;
      cap.rotation.y += dt * 0.01; ringC.rotation.z += dt * 0.015;
      glowMat.color.setHSL(0.07, 1, 0.55 + Math.sin(clock * 0.7) * 0.05);
      if (T.beacon) T.beacon.visible = Math.sin(clock * 3) > 0;
      sunL.castShadow = SS.settings().shadows;
    };
    return T;
  };
})(window.SS);
