// DEAD HOURS — Ravenmoor: an original dead city at midnight, in fog and endless rain.
// A hospital, a police station, burnt apartments, a military base, a sewer and an underground lab, all abandoned.
// Ruined buildings tower all around, lamps flicker or are dead, red alarm lights pulse in the alleys, a police car
// still flashes, figures wander in the fog beyond the barricades, and sometimes someone stands in a window.
(function (SS) {
  const V3 = THREE.Vector3, S = 2, WALL_H = 3.2, PI = Math.PI, rand = SS.rand, UP = new V3(0, 1, 0);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  const speck = (x, s, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const cracks = (x, s, n, col, w = 1.2) => { x.strokeStyle = col; x.lineWidth = w; for (let i = 0; i < n; i++) { let px = rand(0, s), py = rand(0, s); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += rand(-14, 14); py += rand(-14, 14); x.lineTo(px, py); } x.stroke(); } };
  const blood = (x, cx, cy, r) => { blot(x, cx, cy, r, '72,0,0', 0.8); for (let i = 0; i < 7; i++) { const a = rand(0, PI * 2), d = rand(r * 0.7, r * 1.7); blot(x, cx + Math.cos(a) * d, cy + Math.sin(a) * d, rand(1.5, 3.5), '80,0,0', 0.85); } };

  // ---------------- textures ----------------
  const asphaltTex = () => SS.surf('asphalt', 256, 256, (x, s) => {
    x.fillStyle = '#1d1e21'; x.fillRect(0, 0, s, s); speck(x, s, 9000, 0.22, 0.45);
    for (let i = 0; i < 16; i++) blot(x, rand(0, s), rand(0, s), rand(14, 44), pick(['8,8,10', '42,42,46', '22,18,16']), rand(0.3, 0.6));
    cracks(x, s, 9, 'rgba(4,4,6,0.85)', 1.6); cracks(x, s, 5, 'rgba(70,70,74,0.25)', 1);
  });
  const sidewalkTex = () => SS.surf('concrete', 128, 128, (x, s) => {
    x.fillStyle = '#3a3a3a'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = pick(['#424241', '#3a3938', '#46443f']); x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
    speck(x, s, 1800, 0.2, 0.45); cracks(x, s, 4, 'rgba(10,10,10,0.7)'); blot(x, rand(0, s), rand(0, s), 30, '10,12,14', 0.4);
  });
  const rubbleTex = () => SS.surf('ground', 256, 256, (x, s) => {
    x.fillStyle = '#1f1c19'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) blot(x, rand(0, s), rand(0, s), rand(10, 40), pick(['12,10,8', '45,40,34', '30,26,20', '8,10,12']), rand(0.3, 0.6));
    speck(x, s, 8000, 0.3, 0.4);
    for (let i = 0; i < 90; i++) { x.fillStyle = pick(['#55504a', '#2a2622', '#6a6258']); x.save(); x.translate(rand(0, s), rand(0, s)); x.rotate(rand(0, 6)); x.fillRect(-rand(1, 4), -rand(1, 3), rand(2, 8), rand(2, 5)); x.restore(); } // gravel and debris
  });
  const floorTex = (kind) => SS.surf('floor', 128, 128, (x, s) => {
    if (kind === 'h') { // grimy hospital tiles
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#a8aea6' : '#8e958e'; x.fillRect(i * 16, j * 16, 16, 16); }
      x.strokeStyle = 'rgba(30,30,26,0.6)'; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, s); x.moveTo(0, i * 16); x.lineTo(s, i * 16); x.stroke(); }
      for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(10, 30), '60,50,30', 0.35);
    } else if (kind === 'j') { // cold linoleum
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = pick(['#4c5258', '#454b50', '#50565a']); x.fillRect(i * 32, j * 32, 32, 32); }
      for (let i = 0; i < 5; i++) blot(x, rand(0, s), rand(0, s), rand(10, 26), '20,20,20', 0.4);
    } else if (kind === 'k') { // burnt floorboards
      for (let i = 0; i < 8; i++) { x.fillStyle = pick(['#2a1c14', '#22160f', '#33231a', '#1a120c']); x.fillRect(0, i * 16, s, 15); }
      for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(8, 30), '0,0,0', 0.6);
    } else if (kind === 'lab') { // epoxy floor with hazard paint
      x.fillStyle = '#5c625e'; x.fillRect(0, 0, s, s); speck(x, s, 1200, 0.12);
      x.fillStyle = 'rgba(200,170,30,0.45)'; for (let i = -s; i < s * 2; i += 22) { x.beginPath(); x.moveTo(i, s - 12); x.lineTo(i + 11, s - 12); x.lineTo(i + 23, s); x.lineTo(i + 12, s); x.fill(); }
      for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(8, 28), '40,46,30', 0.35);
    } else { // wet sewer concrete with slime
      x.fillStyle = '#26282a'; x.fillRect(0, 0, s, s); speck(x, s, 2500, 0.25);
      for (let i = 0; i < 12; i++) blot(x, rand(0, s), rand(0, s), rand(8, 30), pick(['30,50,26', '10,12,10']), 0.5);
    }
    speck(x, s, 800, 0.15);
    if (Math.random() < 0.8) blood(x, rand(20, s - 20), rand(20, s - 20), rand(4, 9));
  });
  const wallTex = (ch, v) => SS.surf('plaster', 128, 128, (x, s) => {
    if (ch === 'h') { // off-white tiles, grime rising from the floor
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = pick(['#c8ccc4', '#bcc1b8', '#d0d2ca']); x.fillRect(i * 16 + 1, j * 16 + 1, 15, 15); }
      x.fillStyle = '#7a7c76'; for (let i = 0; i <= 8; i++) { x.fillRect(i * 16, 0, 1, s); x.fillRect(0, i * 16, s, 1); }
      const g = x.createLinearGradient(0, s * 0.55, 0, s); g.addColorStop(0, 'rgba(40,36,24,0)'); g.addColorStop(1, 'rgba(40,36,24,0.6)'); x.fillStyle = g; x.fillRect(0, 0, s, s);
      x.fillStyle = 'rgba(30,90,80,0.55)'; x.fillRect(0, s * 0.62, s, 5); // a teal stripe along the corridor
    } else if (ch === 'j') { // cast concrete with a blue band
      x.fillStyle = '#6a6c6c'; x.fillRect(0, 0, s, s); speck(x, s, 2500, 0.22);
      x.fillStyle = '#1c2a48'; x.fillRect(0, s * 0.42, s, 12); x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(0, s * 0.42, s, 2);
      for (let i = 0; i < 3; i++) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(rand(0, s), 0, 2, s); }
    } else if (ch === 'k') { // burnt brick
      x.fillStyle = '#1e1410'; x.fillRect(0, 0, s, s);
      for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) { x.fillStyle = pick(['#5a2e22', '#4a261c', '#3c1e16', '#62342a']); x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 8 + 1, 30, 6); }
      const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.5, 'rgba(0,0,0,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0.45)'); x.fillStyle = g; x.fillRect(0, 0, s, s); // soot from the fire
    } else { // bunker concrete panels with a hazard band
      x.fillStyle = '#4e5250'; x.fillRect(0, 0, s, s); speck(x, s, 2500, 0.25);
      x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 2; x.strokeRect(1, 1, s - 2, s - 2);
      for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(20,30,18,0.35)'; x.fillRect(rand(0, s), rand(0, s * 0.5), rand(2, 5), rand(20, 60)); } // water stains
      for (let i = -s; i < s * 2; i += 20) { x.fillStyle = (i / 20) % 2 ? '#1a1a16' : '#b08a18'; x.beginPath(); x.moveTo(i, s); x.lineTo(i + 10, s); x.lineTo(i + 22, s - 12); x.lineTo(i + 12, s - 12); x.fill(); }
    }
    speck(x, s, 700, 0.12);
    if (v === 1) { blood(x, rand(20, s - 20), rand(40, s - 20), rand(5, 10)); x.fillStyle = 'rgba(80,0,0,0.7)'; for (let i = 0; i < 4; i++) x.fillRect(rand(10, s - 10), rand(40, 80), 2, rand(20, 50)); }
  });
  // a facade of 4 bays x 4 floors: dark, broken, boarded and a few dimly lit windows (the lit ones glow through the emissive map)
  function facadeMat(wall, soot) {
    const lit = SS.canvas(256, 256, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); }), lx = lit.getContext('2d');
    const t = SS.surf('concrete', 256, 256, (x, s) => {
      x.fillStyle = wall; x.fillRect(0, 0, s, s); speck(x, s, 3500, 0.18, 0.4);
      for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, i * 64 + 60, s, 4); }
      for (let fy = 0; fy < 4; fy++) for (let bx = 0; bx < 4; bx++) {
        const wx = bx * 64 + 16, wy = fy * 64 + 12, ww = 32, wh = 38, r = Math.random();
        x.fillStyle = '#04060a'; x.fillRect(wx, wy, ww, wh);
        if (r < 0.26) { x.fillStyle = 'rgba(150,170,190,0.4)'; for (let k = 0; k < 5; k++) { const sx0 = wx + rand(0, ww); x.beginPath(); x.moveTo(sx0, wy); x.lineTo(sx0 + rand(-6, 6), wy + rand(6, 22)); x.lineTo(sx0 + rand(3, 9), wy); x.fill(); } }
        else if (r < 0.44) { x.fillStyle = '#35271b'; for (let k = 0; k < 3; k++) { x.save(); x.translate(wx + ww / 2, wy + 8 + k * 12); x.rotate(rand(-0.3, 0.3)); x.fillRect(-ww / 2 - 4, -3, ww + 8, 7); x.restore(); } }
        else if (r < 0.5) { const c = pick(['255,160,80', '255,50,30', '200,220,255']), g = lx.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, `rgba(${c},0.15)`); g.addColorStop(1, `rgba(${c},0.6)`); lx.fillStyle = g; lx.fillRect(wx, wy, ww, wh); x.fillStyle = `rgba(${c},0.3)`; x.fillRect(wx, wy, ww, wh); }
        else { const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, 'rgba(80,100,130,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh); }
        x.strokeStyle = 'rgba(0,0,0,0.65)'; x.lineWidth = 3; x.strokeRect(wx, wy, ww, wh);
        x.fillStyle = 'rgba(200,200,200,0.14)'; x.fillRect(wx - 3, wy + wh, ww + 6, 4);
        if (soot && Math.random() < 0.45) { const g = x.createLinearGradient(0, wy - 34, 0, wy); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.75)'); x.fillStyle = g; x.fillRect(wx - 6, wy - 34, ww + 12, 34); }
        if (Math.random() < 0.12) { x.fillStyle = 'rgba(85,0,0,0.85)'; x.fillRect(wx + rand(4, ww - 6), wy + wh, 3, rand(8, 28)); }
      }
      for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(0,0,0,0.13)'; x.fillRect(rand(0, s), 0, rand(2, 6), s); }
    });
    const e = new THREE.CanvasTexture(lit); e.wrapS = e.wrapT = THREE.RepeatWrapping;
    return std(0xffffff, t, 0.92, { emissive: 0xffffff, emissiveMap: e, emissiveIntensity: 0.55 });
  }
  // street level of the outer buildings: rusted shutters, smashed shop windows, boarded doors (8 m wide)
  const shopMat = () => std(0xffffff, SS.surf('plaster', 256, 128, (x, w, h) => {
    x.fillStyle = '#26241f'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const sx0 = i * 64 + 4, r = Math.random();
      if (r < 0.4) { x.fillStyle = pick(['#4a4640', '#3e3a34', '#56504a']); x.fillRect(sx0, 20, 56, 108); x.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 22; y < h; y += 5) x.fillRect(sx0, y, 56, 1); if (Math.random() < 0.5) { x.fillStyle = 'rgba(160,20,20,0.7)'; x.font = 'bold 15px sans-serif'; x.fillText(pick(['NO', 'HELP', 'RUN', 'X', 'GONE']), sx0 + 8, rand(50, 100)); } }
      else if (r < 0.75) { x.fillStyle = '#050608'; x.fillRect(sx0, 24, 56, 90); x.fillStyle = 'rgba(150,170,190,0.4)'; for (let k = 0; k < 4; k++) { const p = sx0 + rand(0, 56); x.beginPath(); x.moveTo(p, 24); x.lineTo(p + rand(-8, 8), 24 + rand(10, 40)); x.lineTo(p + rand(4, 10), 24); x.fill(); } }
      else { x.fillStyle = '#060606'; x.fillRect(sx0 + 14, 30, 28, 98); x.fillStyle = '#3a2a1c'; x.save(); x.translate(sx0 + 28, 70); x.rotate(0.7); x.fillRect(-26, -4, 52, 8); x.rotate(-1.4); x.fillRect(-26, -4, 52, 8); x.restore(); }
    }
    x.fillStyle = '#1a1916'; x.fillRect(0, 0, w, 18); speck(x, w, 1500, 0.2);
  }), 0.9);

  // ---------------- small builders ----------------
  function box(parent, w, h, d, mat, x, y, z, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Mesh(SS.geo(`cb${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function cyl(parent, rt, rb, h, mat, x, y, z, seg = 10) {
    const m = new THREE.Mesh(SS.geo(`cc${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  }
  function limb(parent, r0, r1, len, from, dir, mat, seg = 6) {
    const d = dir.clone().normalize(), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, seg).translate(0, len / 2, 0), mat);
    m.position.copy(from); m.quaternion.setFromUnitVectors(UP, d); m.castShadow = true; parent.add(m);
    return from.clone().addScaledVector(d, len);
  }
  // one merged mesh from a list of 2 m floor tiles with world-space UVs, so textures flow across tiles without repeating every tile
  function surface(scene, list, y, mat, uvs = 8, half = S / 2) {
    if (!list.length) return null;
    const P = [], U = [], N = [];
    for (const [x, z] of list) {
      const q = [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]];
      for (const k of [0, 3, 2, 0, 2, 1]) { P.push(q[k][0], y, q[k][1]); U.push(q[k][0] / uvs, -q[k][1] / uvs); N.push(0, 1, 0); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  }
  // a block of a building: four facades (world-space UVs: 8 m x 12 m per texture), from y0 to y0 + h
  function facadeBlock(parent, x0, x1, z0, z1, y0, h, mat, vBase = WALL_H, uSize = 8, vSize = 12) {
    const P = [], U = [], N = [];
    const face = (ax, az, bx, bz, nx, nz) => { // a vertical quad from (ax, az) to (bx, bz), facing (nx, nz)
      const len = Math.hypot(bx - ax, bz - az), c = [[ax, y0, az], [bx, y0, bz], [bx, y0 + h, bz], [ax, y0 + h, az]];
      const uv = [[0, (y0 - vBase) / vSize], [len / uSize, (y0 - vBase) / vSize], [len / uSize, (y0 + h - vBase) / vSize], [0, (y0 + h - vBase) / vSize]];
      const e1 = new V3(c[1][0] - c[0][0], 0, c[1][2] - c[0][2]), e2 = new V3(0, h, 0), n = new V3().crossVectors(e1, e2);
      const order = n.x * nx + n.z * nz >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const k of order) { P.push(...c[k]); U.push(...uv[k]); N.push(nx, 0, nz); }
    };
    face(x1, z1, x0, z1, 0, 1); face(x0, z0, x1, z0, 0, -1); face(x1, z0, x1, z1, 1, 0); face(x0, z1, x0, z0, -1, 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    const m = new THREE.Mesh(g, mat); parent.add(m); return m;
  }

  SS.buildCity = function (game) {
    const sc = game.scene, th = game.map.theme, cols = game.cols, rows = game.rows, mobile = SS.mobile;
    const W = cols * S, D = rows * S, T = { update: () => {}, dispose: () => {} };
    const root = new THREE.Group(); // static props, merged at the end
    game.camera.far = 600; game.camera.updateProjectionMatrix();
    const tile = (c, r) => game.tile(c, r);
    const scan = (ch) => { const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (tile(c, r) === ch) out.push({ c, r }); return out; };
    const solidAt = (c, r) => '#hjkg'.includes(tile(c, r));
    const near = (c, r, chars) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => chars.includes(tile(c + dc, r + dr)));
    const fireMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const flames = [], strobes = [], tanks = [], smokes = [];
    const dotTex = (rgb) => SS.tex(32, 32, (x, s) => blot(x, s / 2, s / 2, s / 2, rgb, 1));

    // ---------- the ground: rubble everywhere, wet asphalt roads, cracked sidewalks, floors indoors ----------
    const rub = rubbleTex(); rub.repeat.set((cols + 160) / 4, (rows + 160) / 4);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W + 320, D + 320), std(0xffffff, rub, 0.95));
    ground.rotation.x = -PI / 2; ground.position.set(W / 2 - S / 2, 0, D / 2 - S / 2); ground.receiveShadow = true; sc.add(ground);
    const roads = [], walks = [], floors = { h: [], j: [], k: [], lab: [], sewer: [] }, ceil = [];
    const kindAt = (c, r) => { // which building an indoor tile belongs to: the closest wall type
      for (let d = 1; d < 5; d++) for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== d) continue;
        const ch = tile(c + dc, r + dr); if ('hjkg'.includes(ch)) return ch === 'g' ? (c >= 18 ? 'lab' : 'sewer') : ch;
      }
      return 'k';
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (solidAt(c, r)) continue;
      const x = c * S, z = r * S, ft = game.floorType(c, r);
      if (game.interior[r * cols + c]) { if (!'wn'.includes(tile(c, r))) floors[kindAt(c, r)].push([x, z]); ceil.push(M4(x, WALL_H - 0.01, z, 0, 1, 1, 1, PI)); }
      else if (ft === '=') roads.push([x, z]);
      else if (ft === '-') walks.push([x, z]);
    }
    // the roads keep going past the barricades, into the fog
    for (let x = -70; x < 0; x += S) for (const z of [26, 28]) roads.push([x, z]);
    for (let x = W; x < W + 70; x += S) for (const z of [26, 28]) roads.push([x, z]);
    for (let z = -70; z < 0; z += S) for (const x of [42, 44]) roads.push([x, z]);
    for (let x = -70; x < 0; x += S) for (const z of [24, 30]) walks.push([x, z]);
    for (let x = W; x < W + 70; x += S) for (const z of [24, 30]) walks.push([x, z]);
    for (let z = -70; z < 0; z += S) for (const x of [40, 46]) walks.push([x, z]);
    const asphalt = std(0xffffff, asphaltTex(), 0.32, { metalness: 0.18 }); // rain-wet: shiny under the lamps
    surface(sc, roads, 0.01, asphalt, 10);
    surface(sc, walks, 0.02, std(0xffffff, sidewalkTex(), 0.6, { metalness: 0.05 }), 4);
    surface(sc, floors.h, 0.012, std(0xffffff, floorTex('h'), 0.45), 4);
    surface(sc, floors.j, 0.012, std(0xffffff, floorTex('j'), 0.55), 4);
    surface(sc, floors.k, 0.012, std(0xffffff, floorTex('k'), 0.9), 4);
    surface(sc, floors.lab, 0.012, std(0xffffff, floorTex('lab'), 0.4), 4);
    surface(sc, floors.sewer, 0.012, std(0xffffff, floorTex('sewer'), 0.3, { metalness: 0.1 }), 4);
    game.instanced(new THREE.PlaneGeometry(S, S).rotateX(-PI / 2), std(0x1e1e1c, null, 0.95), ceil, false);
    // worn lane markings and a crossing
    const paint = std(0xb8b29a, null, 0.7), marks = [];
    for (let x = -60; x < W + 60; x += 3.2) if (!(x > 38 && x < 48)) marks.push(M4(x, 0.025, 27, 0, 1.4, 1, 0.12));
    for (let z = -60; z < 38; z += 3.2) if (!(z > 22 && z < 32)) marks.push(M4(43, 0.025, z, PI / 2, 1.4, 1, 0.12));
    for (let i = 0; i < 6; i++) marks.push(M4(35.5, 0.025, 25.2 + i * 0.75, 0, 2.6, 1, 0.4)); // zebra crossing
    game.instanced(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), paint, marks, false);
    // puddles: black mirrors on the ground
    const puddleTex = SS.tex(64, 64, (x, s) => { for (let i = 0; i < 5; i++) blot(x, s / 2 + rand(-10, 10), s / 2 + rand(-10, 10), rand(14, 24), '255,255,255', 1); });
    const puddleMat = new THREE.MeshStandardMaterial({ color: 0x07090c, map: puddleTex, transparent: true, roughness: 0.04, metalness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const pg = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), puddles = [];
    for (let i = 0; i < 46; i++) { const t = pick(game.floors); if (!t || game.interior[t.r * cols + t.c]) continue; puddles.push(M4(t.c * S + rand(-0.6, 0.6), 0.03, t.r * S + rand(-0.6, 0.6), rand(0, 6), rand(0.8, 2.4), 1, rand(0.6, 1.6))); }
    game.instanced(pg, puddleMat, puddles, false);

    // ---------- buildings: tiled/brick/concrete walls, then ruined upper floors full of windows ----------
    const WM = {};
    for (const ch of 'hjkg') { const list = [[], []]; for (const t of scan(ch)) list[Math.random() < 0.25 ? 1 : 0].push(M4(t.c * S, 0, t.r * S)); WM[ch] = list; }
    const wg = new THREE.BoxGeometry(S, WALL_H, S).translate(0, WALL_H / 2, 0);
    for (const ch of 'hjkg') WM[ch].forEach((list, v) => game.instanced(wg, std(0xffffff, wallTex(ch, v), 0.88), list));
    const FM = { h: facadeMat('#a8a49a'), j: facadeMat('#64686a'), k: facadeMat('#4e3026', true), a: facadeMat('#44464c'), b: facadeMat('#33292a', true), c: facadeMat('#585248') };
    const concrete = std(0x4a4a48, null, 0.9), rebarMat = std(0x3a2a22, null, 0.6, { metalness: 0.5 }), rubbleMat = std(0x3e3b36, null, 0.95);
    const ruinTop = (x0, x1, z0, z1, y) => { // the broken top of a collapsed building: jagged wall stubs, chunks, rebar
      for (let i = 0; i < 6; i++) {
        const along = Math.random() < 0.5, px = along ? rand(x0, x1) : (Math.random() < 0.5 ? x0 : x1), pz = along ? (Math.random() < 0.5 ? z0 : z1) : rand(z0, z1);
        box(root, rand(0.6, 2.2), rand(0.4, 2.4), rand(0.3, 0.6), FM.a, px, y + rand(0.1, 0.9), pz, along ? 0 : PI / 2, 0, rand(-0.25, 0.25));
        if (Math.random() < 0.7) for (let k = 0; k < 3; k++) cyl(root, 0.02, 0.02, rand(0.6, 1.8), rebarMat, px + rand(-0.6, 0.6), y + rand(0.3, 0.9), pz + rand(-0.4, 0.4), 4).rotation.set(rand(-0.5, 0.5), 0, rand(-0.5, 0.5));
      }
    };
    const comps = [], seen = new Set();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = tile(c, r); if (!'hjk'.includes(ch) || seen.has(c + ',' + r)) continue;
      let c0 = c, c1 = c, r0 = r, r1 = r; const st = [[c, r]]; seen.add(c + ',' + r);
      while (st.length) {
        const [a, b] = st.pop(); c0 = Math.min(c0, a); c1 = Math.max(c1, a); r0 = Math.min(r0, b); r1 = Math.max(r1, b);
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (a + dc) + ',' + (b + dr); if (tile(a + dc, b + dr) === ch && !seen.has(k)) { seen.add(k); st.push([a + dc, b + dr]); } }
      }
      comps.push({ ch, x0: c0 * S - S / 2, x1: c1 * S + S / 2, z0: r0 * S - S / 2, z1: r1 * S + S / 2, w: c1 - c0 + 1 });
    }
    for (const b of comps) {
      const ledge = () => { for (const [x0, x1, z0, z1] of [[b.x0, b.x1, b.z0 - 0.15, b.z0 + 0.05], [b.x0, b.x1, b.z1 - 0.05, b.z1 + 0.15], [b.x0 - 0.15, b.x0 + 0.05, b.z0, b.z1], [b.x1 - 0.05, b.x1 + 0.15, b.z0, b.z1]]) box(root, x1 - x0, 0.25, z1 - z0, concrete, (x0 + x1) / 2, WALL_H + 0.05, (z0 + z1) / 2); };
      if (b.ch === 'k' && b.w < 6) { // the small burnt house: no upper floor, charred roof beams against the sky
        for (let i = 0; i < 5; i++) box(root, b.x1 - b.x0 + 0.4, 0.18, 0.2, std(0x120c08, null, 1), (b.x0 + b.x1) / 2, WALL_H + 0.1, b.z0 + 0.6 + i * 1.5, rand(-0.08, 0.08), 0, rand(-0.25, 0.25));
        continue;
      }
      ledge();
      const floorsN = b.ch === 'h' ? 4 : b.ch === 'j' ? 1 : 2, mat = FM[b.ch], mid = b.x0 + (b.x1 - b.x0) * rand(0.45, 0.65);
      if (b.ch === 'j') facadeBlock(root, b.x0, b.x1, b.z0, b.z1, WALL_H + 0.18, floorsN * 3, mat);
      else { // two halves: one stands, the other partly collapsed
        const lowA = Math.random() < 0.5, fa = lowA ? Math.max(1, floorsN - 2) : floorsN, fb = lowA ? floorsN : Math.max(1, floorsN - 2);
        facadeBlock(root, b.x0, mid, b.z0, b.z1, WALL_H + 0.18, fa * 3, mat); facadeBlock(root, mid, b.x1, b.z0, b.z1, WALL_H + 0.18, fb * 3, mat);
        if (lowA) ruinTop(b.x0, mid, b.z0, b.z1, WALL_H + 0.18 + fa * 3); else ruinTop(mid, b.x1, b.z0, b.z1, WALL_H + 0.18 + fb * 3);
      }
    }
    // signs
    const sign = (w, h, draw, x, y, z, ry, emissive = 0.6) => {
      const t = SS.tex(Math.round(w * 64), Math.round(h * 64), draw);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, t, 0.7, { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emissive }));
      m.position.set(x, y, z); m.rotation.y = ry; sc.add(m); return m;
    };
    const hospitalSign = sign(9, 1.1, (x, w, h) => { x.fillStyle = '#0c1c1c'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8e0dc'; x.font = `bold ${h * 0.5}px Oswald, sans-serif`; x.textAlign = 'center'; x.fillText('RAVENMOOR GENERAL', w / 2, h * 0.68); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(w * 0.62, 0, w * 0.1, h); }, 18, WALL_H + 1.0, 23.06, 0, 0.35);
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: SS.tex(64, 64, (x) => { x.fillStyle = '#ff1e1e'; x.fillRect(22, 4, 20, 56); x.fillRect(4, 22, 56, 20); }), transparent: true }));
    cross.position.set(24.2, WALL_H + 1.0, 23.08); sc.add(cross);
    sign(7, 0.9, (x, w, h) => { x.fillStyle = '#0a1230'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8ecf4'; x.font = `bold ${h * 0.55}px Oswald, sans-serif`; x.textAlign = 'center'; x.fillText('RAVENMOOR POLICE', w / 2, h * 0.7); }, 67, WALL_H + 0.9, 19.06, 0, 0.3);
    sign(4.4, 1.3, (x, w, h) => { x.fillStyle = '#161612'; x.fillRect(0, 0, w, h); for (let i = -h; i < w; i += 28) { x.fillStyle = '#c8a018'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 14, 0); x.lineTo(i + 14 + h * 0.3, h * 0.3); x.lineTo(i + h * 0.3, h * 0.3); x.fill(); } x.fillStyle = '#e8e0c8'; x.font = `bold ${h * 0.28}px Oswald, sans-serif`; x.textAlign = 'center'; x.fillText('SUBLEVEL B2 · RESEARCH', w / 2, h * 0.62); x.fillStyle = '#c81818'; x.font = `${h * 0.17}px Oswald, sans-serif`; x.fillText('AUTHORIZED PERSONNEL ONLY', w / 2, h * 0.86); }, 45, WALL_H - 0.6, 40.94, PI, 0.25);
    sign(3.6, 1.0, (x, w, h) => { x.fillStyle = '#e8e4d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#b01010'; x.font = `bold ${h * 0.3}px Oswald, sans-serif`; x.textAlign = 'center'; x.fillText('QUARANTINE ZONE', w / 2, h * 0.42); x.fillStyle = '#1a1a1a'; x.font = `${h * 0.22}px Oswald, sans-serif`; x.fillText('TURN BACK · LETHAL FORCE', w / 2, h * 0.78); x.fillStyle = 'rgba(90,0,0,0.7)'; x.fillRect(w * 0.7, h * 0.5, 4, h * 0.5); }, 68.5, 1.6, 33.9, PI, 0.05).rotation.z = 0.06;

    // ---------- cars, ambulances and police cars ----------
    const rustTex = SS.surf('metal', 128, 128, (x, s) => { x.fillStyle = '#fff'; x.fillRect(0, 0, s, s); speck(x, s, 500, 0.1); for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(5, 20), '120,60,30', 0.6); });
    const CM = { glass: std(0x0a0e14, null, 0.08, { metalness: 0.7 }), tire: std(0x0c0c0c, null, 0.95), burnt: std(0x141110, null, 1), chrome: std(0x8a8e92, null, 0.3, { metalness: 0.8 }), white: std(0xd8d8d2, rustTex, 0.5, { metalness: 0.3 }), red: std(0x8a1010, null, 0.5) };
    function car(kind, burnt) {
      const g = new THREE.Group(), col = kind === 'police' ? 0x121418 : kind === 'ambulance' ? 0xd8d6ce : pick([0x3a3e44, 0x5a1c18, 0x1c2a40, 0x6a6a62, 0x2a3a2a, 0x4a3a28]);
      const body = burnt ? CM.burnt : std(col, rustTex, 0.5, { metalness: 0.35 });
      if (kind === 'ambulance') {
        box(g, 2.0, 1.7, 3.0, body, 0, 1.3, -0.55); box(g, 1.9, 1.05, 1.5, body, 0, 0.95, 1.65);
        box(g, 1.7, 0.55, 0.05, CM.glass, 0, 1.25, 2.41, 0, -0.25); box(g, 2.02, 0.22, 3.02, burnt ? CM.burnt : CM.red, 0, 1.25, -0.55);
        for (const s of [-1, 1]) { const l = box(g, 0.5, 0.14, 0.2, new THREE.MeshBasicMaterial({ color: 0x400000 }), s * 0.5, 2.22, 0.9); if (!burnt) strobes.push({ m: l, a: 0xff2020, b: 0x300000, ph: s > 0 ? 0 : PI, rate: 3 }); }
      } else {
        box(g, 1.82, 0.56, 4.4, body, 0, 0.62, 0); box(g, 1.62, 0.52, 2.2, body, 0, 1.15, -0.2); box(g, 1.64, 0.38, 2.05, CM.glass, 0, 1.15, -0.2);
        if (kind === 'police') {
          box(g, 1.84, 0.32, 1.7, burnt ? CM.burnt : CM.white, 0, 0.66, -0.1);
          box(g, 1.3, 0.1, 0.32, CM.chrome, 0, 1.47, -0.2);
          for (const s of [-1, 1]) { const l = box(g, 0.6, 0.14, 0.28, new THREE.MeshBasicMaterial({ color: 0x100010 }), s * 0.33, 1.57, -0.2); if (!burnt) strobes.push({ m: l, a: s > 0 ? 0x1838ff : 0xff1818, b: 0x080808, ph: s > 0 ? 0 : PI, rate: 7 }); }
        }
      }
      for (const s of [-1, 1]) for (const zz of [-1.4, 1.4]) {
        const flat = Math.random() < 0.3, w = cyl(g, 0.36, 0.36, 0.26, CM.tire, s * 0.88, flat ? 0.26 : 0.36, zz, 14); w.rotation.z = PI / 2; if (flat) w.scale.set(1, 1, 0.75);
      }
      box(g, 1.9, 0.16, 0.16, CM.chrome, 0, 0.45, 2.22); box(g, 1.9, 0.16, 0.16, CM.chrome, 0, 0.45, -2.22);
      if (!burnt && Math.random() < 0.45) { const door = box(g, 0.06, 0.55, 1.05, body, 0.95, 0.85, 0.35); door.rotation.y = 0.9; door.position.x = 1.3; } // a door left open
      return g;
    }
    const done = new Set();
    for (const ch of 'cv') for (const t of scan(ch)) {
      if (done.has(t.c + ',' + t.r)) continue;
      const horiz = tile(t.c + 1, t.r) === ch, c2 = horiz ? t.c + 1 : t.c, r2 = horiz ? t.r : t.r + 1;
      done.add(t.c + ',' + t.r); done.add(c2 + ',' + r2);
      const x = (t.c + c2) * S / 2, z = (t.r + r2) * S / 2;
      const kind = ch === 'c' ? 'sedan' : Math.hypot(x - 17, z - 13) < Math.hypot(x - 69, z - 11) ? 'ambulance' : 'police';
      const burnt = kind === 'sedan' && Math.random() < 0.35, g = car(kind, burnt);
      g.position.set(x, 0, z); g.rotation.y = (horiz ? PI / 2 : 0) + (Math.random() < 0.5 ? PI : 0) + rand(-0.12, 0.12); root.add(g);
      if (Math.random() < 0.5) game.fx.decal(pick(['pool', 'splat0', 'smear']), new V3(x + rand(-1, 1), 0, z + rand(-1, 1)), UP, rand(1, 2), undefined, rand(0, 6), true);
      if (burnt) for (let i = 0; i < 2; i++) { const f = new THREE.Mesh(SS.geo('cityFlame', () => new THREE.ConeGeometry(0.22, 0.8, 7).translate(0, 0.4, 0)), fireMat); f.position.set(x + rand(-0.5, 0.5), 0.9, z + rand(-1, 1)); sc.add(f); flames.push(f); }
    }

    // ---------- barricades, sandbags, fences, barrels and crates ----------
    const sandMat = std(0x6e6248, null, 0.95), jersey = std(0xffffff, SS.surf('concrete', 64, 32, (x, w, h) => { x.fillStyle = '#7a7a74'; x.fillRect(0, 0, w, h); speck(x, w, 300, 0.2); for (let i = 0; i < w; i += 16) { x.fillStyle = (i / 16) % 2 ? '#c81e1e' : '#e8e8e0'; x.fillRect(i, 4, 16, 6); } }), 0.85);
    const wireMat = std(0x4a3a2e, null, 0.6, { metalness: 0.5 });
    const chainTex = SS.tex(64, 64, (x, s) => { x.clearRect(0, 0, s, s); x.strokeStyle = 'rgba(120,110,100,1)'; x.lineWidth = 1.4; for (let i = -s; i < s * 2; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + s, s); x.moveTo(i, s); x.lineTo(i + s, 0); x.stroke(); } });
    chainTex.repeat.set(2, 2);
    const chainMat = new THREE.MeshStandardMaterial({ map: chainTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.5, color: 0x8a7a6a });
    const coil = (parent, x, y, z, len, along) => { for (let i = 0; i < len / 0.28; i++) { const t = new THREE.Mesh(SS.geo('razor', () => new THREE.TorusGeometry(0.2, 0.008, 4, 14)), wireMat); const o = -len / 2 + i * 0.28; t.position.set(x + (along ? o : 0), y, z + (along ? 0 : o)); t.rotation.set(0, along ? PI / 2 : 0, 0.35); parent.add(t); } };
    for (const t of scan('b')) {
      const x = t.c * S, z = t.r * S;
      if (game.floorType(t.c, t.r) === '=') { // a concrete barrier across the road
        const alongX = tile(t.c - 1, t.r) === '=' || tile(t.c + 1, t.r) === '=';
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = alongX ? PI / 2 : 0; root.add(g);
        box(g, 1.9, 0.35, 0.6, jersey, 0, 0.175, 0); box(g, 1.9, 0.5, 0.26, jersey, 0, 0.6, 0);
      } else { // sandbags in staggered courses, sometimes razor wire on top
        const alongX = !near(t.c, t.r, 'b') || tile(t.c - 1, t.r) === 'b' || tile(t.c + 1, t.r) === 'b';
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = alongX ? 0 : PI / 2; root.add(g);
        for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(SS.geo('sandbag', () => new THREE.SphereGeometry(1, 8, 6).scale(0.27, 0.12, 0.19)), sandMat); m.position.set(-0.81 + i * 0.54 + (row % 2) * 0.27, 0.12 + row * 0.22, rand(-0.03, 0.03)); m.rotation.y = rand(-0.15, 0.15); m.castShadow = true; g.add(m); }
        if (Math.random() < 0.5) coil(g, 0, 0.85, 0, 1.8, true);
      }
    }
    const barMat = std(0x2c2e30, null, 0.4, { metalness: 0.7 }), postMat = std(0x3a3028, null, 0.7, { metalness: 0.4 });
    for (const t of scan('f')) {
      const x = t.c * S, z = t.r * S, inside = game.interior[t.r * cols + t.c];
      const hx = tile(t.c - 1, t.r) === 'f' || tile(t.c + 1, t.r) === 'f', hz = tile(t.c, t.r - 1) === 'f' || tile(t.c, t.r + 1) === 'f';
      for (const alongX of hx && hz ? [true, false] : [hx || !hz]) {
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = alongX ? 0 : PI / 2; root.add(g);
        if (inside) { // cell bars
          for (let i = 0; i < 14; i++) cyl(g, 0.022, 0.022, WALL_H - 0.1, barMat, -0.93 + i * 0.143, (WALL_H - 0.1) / 2, 0, 6);
          for (const y of [0.1, 1.2, WALL_H - 0.15]) box(g, S, 0.06, 0.06, barMat, 0, y, 0);
        } else { // rusty chain-link with barbed wire and a coil of razor wire on top
          for (const s of [-1, 1]) cyl(g, 0.045, 0.05, 2.5, postMat, s * 0.98, 1.25, 0, 6);
          const panel = new THREE.Mesh(SS.geo('chainPanel', () => new THREE.PlaneGeometry(S, 2.2)), chainMat); panel.position.set(0, 1.1, 0); g.add(panel);
          for (const y of [2.3, 2.42, 2.54]) box(g, S, 0.012, 0.012, wireMat, 0, y, 0);
          coil(g, 0, 2.55, 0, 1.9, true);
        }
      }
    }
    const steel = std(0x5a5e62, null, 0.5, { metalness: 0.6 }), olive = std(0x3a4228, null, 0.8), dumpMat = std(0x1e3a26, rustTex, 0.6, { metalness: 0.4 }), barrelMat = std(0x5a2e1c, rustTex, 0.6, { metalness: 0.4 }), bagMat = std(0x0c0c0e, null, 0.4);
    for (const t of scan('x')) {
      const x = t.c * S, z = t.r * S, inside = game.interior[t.r * cols + t.c];
      if (inside) { // lockers and filing cabinets
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(-0.2, 0.2) + (Math.random() < 0.5 ? 0 : PI / 2); root.add(g);
        for (let i = 0; i < 2; i++) { const l = box(g, 0.5, 1.8, 0.5, steel, -0.26 + i * 0.52, 0.9, 0); if (Math.random() < 0.3) l.rotation.z = 0.08; for (let k = 0; k < 3; k++) box(g, 0.4, 0.02, 0.01, std(0x2a2c2e), -0.26 + i * 0.52, 0.5 + k * 0.5, 0.26); }
      } else if (x > 60 && z > 34) { // military crates
        for (let i = 0; i < 3; i++) box(root, 0.9, 0.7, 0.9, olive, x + rand(-0.35, 0.35), 0.35 + (i === 2 ? 0.7 : 0), z + (i === 1 ? 0.5 : -0.3) * (i === 2 ? 0 : 1), rand(-0.3, 0.3));
      } else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => solidAt(t.c + dc, t.r + dr))) { // a dumpster with trash bags
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(-0.3, 0.3); root.add(g);
        box(g, 1.7, 1.1, 1.0, dumpMat, 0, 0.6, 0); box(g, 1.72, 0.06, 1.02, dumpMat, 0, 1.25, -0.3, 0, -0.7);
        for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(SS.geo('trashbag', () => new THREE.SphereGeometry(0.32, 8, 6).scale(1, 0.8, 1)), bagMat); b.position.set(rand(-0.9, 0.9), 0.24, rand(0.6, 0.9)); g.add(b); }
      } else { // a rusty oil drum, sometimes still burning
        const b = cyl(root, 0.3, 0.3, 0.9, barrelMat, x + rand(-0.2, 0.2), 0.45, z + rand(-0.2, 0.2), 14);
        if (Math.random() < 0.55) for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(SS.geo('cityFlame', () => new THREE.ConeGeometry(0.22, 0.8, 7).translate(0, 0.4, 0)), fireMat); f.position.set(b.position.x + rand(-0.1, 0.1), 0.9, b.position.z + rand(-0.1, 0.1)); f.scale.setScalar(rand(0.6, 0.9)); sc.add(f); flames.push(f); }
      }
    }

    // ---------- dead trees ----------
    const bark = std(0x1a1816, null, 0.95);
    for (const t of scan('T')) {
      const g = new THREE.Group(); g.position.set(t.c * S + rand(-0.1, 0.1), 0, t.r * S + rand(-0.1, 0.1)); g.rotation.y = rand(0, 6.28); root.add(g);
      let p = new V3(), d = new V3(rand(-0.1, 0.1), 1, rand(-0.1, 0.1)), r = 0.17; const tips = [];
      for (let i = 0; i < 3; i++) { p = limb(g, r, r * 0.72, rand(1.1, 1.5), p, d, bark); r *= 0.72; d = d.clone().add(new V3(rand(-0.4, 0.4), 0, rand(-0.4, 0.4))).normalize(); if (i) tips.push([p.clone(), r]); }
      for (let k = 0; k < 6; k++) { const [bp, br] = pick(tips); let q = bp.clone(), rr = br * 0.8; const dir = new V3(rand(-1, 1), rand(0.1, 0.8), rand(-1, 1)).normalize(); for (let j = 0; j < 3; j++) { q = limb(g, rr, rr * 0.6, rand(0.5, 1.0) * (1 - j * 0.2), q, dir, bark, 5); rr *= 0.6; dir.add(new V3(rand(-0.6, 0.6), rand(-0.4, 0.3), rand(-0.6, 0.6))).normalize(); } }
    }

    // ---------- the crashed helicopter at the base ----------
    for (const t of scan('D')) {
      const g = new THREE.Group(), x = t.c * S, z = t.r * S; g.position.set(x, 0, z); g.rotation.set(0, rand(0, 6.28), 0.22); root.add(g);
      const heli = std(0x2e3424, null, 0.75, { metalness: 0.2 });
      const body = new THREE.Mesh(SS.geo('heliBody', () => new THREE.SphereGeometry(1, 16, 12).scale(1.2, 1.05, 2.4)), heli); body.position.set(0, 1.15, 0); body.castShadow = true; g.add(body);
      box(g, 1.5, 0.5, 1.4, CM.glass, 0, 1.55, 1.6, 0, 0.5);
      const boom = cyl(g, 0.18, 0.35, 4.2, heli, 0, 1.5, -3.6, 10); boom.rotation.x = PI / 2 + 0.05;
      box(g, 0.08, 1.2, 0.9, heli, 0, 2.1, -5.6, 0, 0.3); box(g, 0.9, 0.08, 0.4, heli, 0, 1.6, -5.5);
      cyl(g, 0.12, 0.12, 0.4, steel, 0, 2.35, 0, 8);
      for (const [a, tilt, len] of [[0.4, 0.05, 4.2], [2.1, -0.4, 2.2], [4.0, 0.9, 3.0]]) box(g, len, 0.04, 0.35, steel, Math.cos(a) * len / 2, 2.5 - (tilt > 0.5 ? 1.6 : 0), Math.sin(a) * len / 2, -a, 0, tilt); // broken rotor blades
      for (const s of [-1, 1]) { box(g, 0.08, 0.08, 3.0, steel, s * 0.9, 0.12, 0.2); cyl(g, 0.04, 0.04, 0.5, steel, s * 0.9, 0.35, 1.0, 6); }
      game.fx.decal('pool', new V3(x, 0, z), UP, 5, 4, rand(0, 6), true);
      for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(SS.geo('cityFlame', () => new THREE.ConeGeometry(0.22, 0.8, 7).translate(0, 0.4, 0)), fireMat); f.position.set(x + rand(-1, 1), rand(0.4, 1.4), z + rand(-1.5, 1.5)); f.scale.setScalar(rand(0.8, 1.4)); sc.add(f); flames.push(f); }
      smokes.push({ x, z, y: 2.2 });
    }

    // ---------- specimen tanks in the lab: green liquid, something floating inside ----------
    const tankGlass = new THREE.MeshStandardMaterial({ color: 0x9ad8b0, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.3, depthWrite: false });
    const liquid = new THREE.MeshBasicMaterial({ color: 0x2a8a4a, transparent: true, opacity: 0.55, depthWrite: false });
    const corpse = std(0x6e7a64, null, 0.6);
    for (const t of scan('p')) {
      const x = t.c * S, z = t.r * S;
      cyl(root, 0.62, 0.68, 0.35, steel, x, 0.175, z, 18); cyl(root, 0.62, 0.62, 0.25, steel, x, 2.55, z, 18);
      for (let i = 0; i < 2; i++) cyl(root, 0.05, 0.05, WALL_H - 2.68, steel, x + (i ? 0.3 : -0.3), 2.68 + (WALL_H - 2.68) / 2, z, 6); // pipes to the ceiling
      const fig = new THREE.Group(); fig.position.set(x, 1.4, z); sc.add(fig); // a body curled up in the fluid
      fig.add(new THREE.Mesh(SS.geo('tankBody', () => new THREE.CylinderGeometry(0.16, 0.12, 0.7, 8)), corpse));
      const hd = new THREE.Mesh(SS.geo('tankHead', () => new THREE.SphereGeometry(0.12, 10, 8)), corpse); hd.position.set(0, 0.45, 0.05); fig.add(hd);
      for (const s of [-1, 1]) { const a = new THREE.Mesh(SS.geo('tankLimb', () => new THREE.CylinderGeometry(0.04, 0.035, 0.6, 6)), corpse); a.position.set(s * 0.2, -0.05, 0.08); a.rotation.set(0.5, 0, s * 0.3); fig.add(a); const l = a.clone(); l.position.set(s * 0.09, -0.6, 0.12); l.rotation.set(0.8, 0, s * 0.1); fig.add(l); }
      const fl = new THREE.Mesh(SS.geo('tankFluid', () => new THREE.CylinderGeometry(0.52, 0.52, 2.0, 18, 1, true)), liquid); fl.position.set(x, 1.38, z); sc.add(fl);
      const gl = new THREE.Mesh(SS.geo('tankGlass', () => new THREE.CylinderGeometry(0.56, 0.56, 2.1, 18, 1, true)), tankGlass); gl.position.set(x, 1.4, z); sc.add(gl);
      tanks.push({ fig, ph: rand(0, 6), x, z });
    }
    // ---------- police desks ----------
    const deskWood = std(0x3a2c20, null, 0.7), screen = new THREE.MeshBasicMaterial({ color: 0x0c2a14 });
    for (const t of scan('d')) {
      const g = new THREE.Group(); g.position.set(t.c * S, 0, t.r * S); g.rotation.y = rand(-0.3, 0.3); root.add(g);
      box(g, 1.4, 0.05, 0.7, deskWood, 0, 0.76, 0); for (const [a, b] of [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]]) box(g, 0.05, 0.74, 0.05, steel, a, 0.37, b);
      box(g, 0.42, 0.36, 0.38, std(0xc8c4b4, null, 0.6), -0.3, 0.98, -0.1); box(g, 0.34, 0.26, 0.01, screen, -0.3, 1.0, 0.09);
      for (let i = 0; i < 4; i++) box(g, 0.22, 0.004, 0.3, std(0xe0dccc), rand(-0.1, 0.6), 0.79 + i * 0.002, rand(-0.25, 0.25), rand(0, 6));
      const ch = new THREE.Group(); ch.position.set(rand(-0.3, 0.3), 0, 0.7); ch.rotation.set(Math.random() < 0.4 ? PI / 2 : 0, rand(0, 6), 0); g.add(ch); box(ch, 0.45, 0.06, 0.45, CM.tire, 0, 0.48, 0); box(ch, 0.45, 0.5, 0.05, CM.tire, 0, 0.75, 0.2);
    }
    // ---------- the sewer: dark water flowing slowly, steel grates to cross it, pipes along the walls ----------
    const waterTex = SS.tex(128, 128, (x, s) => { x.fillStyle = '#121a14'; x.fillRect(0, 0, s, s); for (let i = 0; i < 30; i++) blot(x, rand(0, s), rand(0, s), rand(6, 22), pick(['30,44,28', '8,12,8', '50,60,40']), 0.5); x.strokeStyle = 'rgba(140,160,130,0.12)'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(rand(0, s), rand(0, s), rand(4, 14), 0, 3); x.stroke(); } });
    const waterMat = std(0xffffff, waterTex, 0.05, { metalness: 0.4 });
    const waterTiles = scan('w').concat(scan('n')).map((t) => [t.c * S, t.r * S]);
    surface(sc, waterTiles, 0.02, waterMat, 6);
    const grate = new THREE.MeshStandardMaterial({ map: SS.tex(64, 64, (x, s) => { x.clearRect(0, 0, s, s); x.fillStyle = '#3a3c3e'; for (let i = 0; i < s; i += 8) { x.fillRect(i, 0, 3, s); } x.fillRect(0, 0, s, 4); x.fillRect(0, s - 4, s, 4); }), transparent: true, alphaTest: 0.5, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide });
    for (const t of scan('n')) { const m = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-PI / 2), grate); m.position.set(t.c * S, 0.04, t.r * S); root.add(m); }
    for (const zz of [51.2, 56.8]) { const p = cyl(root, 0.14, 0.14, 30, std(0x3a3e3a, null, 0.6, { metalness: 0.4 }), 19, 2.5, zz, 10); p.rotation.z = PI / 2; }
    // ---------- body bags and police tape ----------
    const bodyBag = std(0x0d1014, null, 0.35);
    for (const [x, z, ry] of [[15.8, 24.2, 0.1], [17.4, 24.4, -0.08], [19.0, 24.1, 0.2], [20.4, 24.5, -0.1], [33.6, 13.4, 1.5], [58.5, 8.2, 0.4], [45.2, 47.5, 1.2]]) {
      const b = new THREE.Mesh(SS.geo('bodybag', () => new THREE.SphereGeometry(1, 12, 8).scale(0.3, 0.17, 0.95)), bodyBag); b.position.set(x, 0.15, z); b.rotation.y = ry; b.castShadow = true; root.add(b);
      box(root, 0.02, 0.01, 1.4, std(0x8a8a86, null, 0.4, { metalness: 0.6 }), x, 0.31, z, ry);
      if (Math.random() < 0.6) game.fx.decal('pool', new V3(x + rand(-0.3, 0.3), 0, z + rand(-0.3, 0.3)), UP, rand(0.8, 1.4), undefined, rand(0, 6), true);
    }
    const tapeTex = SS.tex(128, 16, (x, w, h) => { x.fillStyle = '#e8c818'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = 'bold 11px sans-serif'; x.fillText('DO NOT CROSS  ·  ', 2, 12); x.fillText('DO NOT CROSS', 66, 12); });
    const tape = std(0xffffff, tapeTex, 0.6, { side: THREE.DoubleSide, emissive: 0x302800, emissiveIntensity: 0.4 });
    for (const [x, z, len, ry, y] of [[67, 18.6, 4.2, 0, 1.0], [67, 18.6, 4.2, 0, 1.35], [20, 33.2, 2.2, 0, 1.1], [45, 40.2, 4, 0, 1.0], [3.1, 18, 2.2, PI / 2, 1.2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.12), tape); m.position.set(x, y, z); m.rotation.set(0, ry, rand(-0.06, 0.06)); m.userData.noCollide = true; root.add(m); } // tape: nothing you bump into
    // more blood: trails into the alleys and the hospital, pools on the street
    for (let i = 0; i < 34; i++) { const t = pick(game.floors); if (!t) break; game.fx.decal(pick(['smear', 'pool', 'splat0', 'splat1', 'splat2', 'drip']), new V3(t.c * S + rand(-0.8, 0.8), 0, t.r * S + rand(-0.8, 0.8)), UP, rand(0.6, 2.2), undefined, rand(0, 6), true); }
    for (let i = 0; i < 7; i++) game.fx.decal('smear', new V3(19 + rand(-0.5, 0.5), 0, 25 - i * 0.9), UP, rand(1.2, 1.8), 0.5, PI / 2 + rand(-0.3, 0.3), true); // dragged into the hospital
    for (let i = 0; i < 6; i++) game.fx.decal('smear', new V3(20 + rand(-0.4, 0.4), 0, 32 + i * 0.9), UP, rand(1, 1.6), 0.5, PI / 2 + rand(-0.3, 0.3), true); // into the alley

    // ---------- hospital, lab and sewer furniture (beds, morgue, surgery, chairs, curtains) ----------
    if (SS.dressHorror) SS.dressHorror(game);
    // lamps, most important first: only a few get a real light, the rest are dead or flicker on their own
    const lampOrder = [[10, 20, 'alarm', 0xff1a10], [23, 23, '', 0xb8ffd0], [16, 12, '', 0xff9840], [32, 27, 'flood', 0xdce6ff], [1, 20, 'alarm', 0xff1a10], [8, 26, 'alarm', 0xff1a10], [14, 28, 'alarm', 0xff1a10], [23, 27, '', 0xb8ffd0]];
    const lamps = scan('L').sort((a, b) => { const ia = lampOrder.findIndex(([c, r]) => c === a.c && r === a.r), ib = lampOrder.findIndex(([c, r]) => c === b.c && r === b.r); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    for (const t of lamps) {
      const o = lampOrder.find(([c, r]) => c === t.c && r === t.r), inside = !!game.interior[t.r * cols + t.c] && !(o && o[2] === 'alarm');
      const kind = o ? o[2] : (t.c > 30 && t.r > 17 ? 'flood' : ''), color = o ? o[3] : inside ? 0xd8e4ff : kind === 'flood' ? 0xdce6ff : 0xff9840;
      game.addLamp(t.c * S, t.r * S, th, inside, color, kind);
    }

    SS.mergeStatic(root, sc);

    // ---------- the city all around: ruined buildings outside the walls, streets running on into the fog ----------
    const outer = new THREE.Group(), facs = [FM.a, FM.b, FM.c, FM.k, FM.j], shops = shopMat();
    const cands = []; // window spots facing the map, for the watchers
    const building = (x0, x1, z0, z1, face) => {
      if (face) cands.push(face);
      const mat = pick(facs), floorsN = Math.floor(rand(2, 7)), h = floorsN * 3;
      facadeBlock(outer, x0, x1, z0, z1, 0, WALL_H, shops, 0, 8, WALL_H);
      if (Math.random() < 0.3) { // collapsed: one half lower with a jagged top
        const m = (x1 - x0) > (z1 - z0), cut = m ? rand(x0 + 2, x1 - 2) : rand(z0 + 2, z1 - 2), low = Math.max(1, floorsN - Math.floor(rand(2, 4))) * 3;
        if (m) { facadeBlock(outer, x0, cut, z0, z1, WALL_H, h, mat); facadeBlock(outer, cut, x1, z0, z1, WALL_H, low, mat); } else { facadeBlock(outer, x0, x1, z0, cut, WALL_H, h, mat); facadeBlock(outer, x0, x1, cut, z1, WALL_H, low, mat); }
      } else facadeBlock(outer, x0, x1, z0, z1, WALL_H, h, mat);
    };
    const row = (from, to, place) => { let p = from; while (p < to - 3) { const w = Math.min(to - p, rand(6, 14)); place(p, p + w); p += w + (Math.random() < 0.25 ? rand(1.5, 3) : 0); } };
    const L = -S / 2, R = W - S / 2, Tz = -S / 2, B = D - S / 2;
    const mid2 = (a, b) => (a + b) / 2 + rand(-1.5, 1.5);
    row(L - 14, R + 14, (a, b) => { if (!(b > 38 && a < 48)) building(a, b, Tz - rand(9, 14), Tz, a > L && b < R ? [mid2(a, b), 5, Tz + 0.05, 0] : null); });     // north
    row(L - 14, R + 14, (a, b) => building(a, b, B, B + rand(9, 14), a > L && b < R ? [mid2(a, b), 5, B - 0.05, PI] : null));                              // south
    row(Tz, B, (a, b) => { if (!(b > 22 && a < 32)) building(L - rand(9, 14), L, a, b, [L + 0.05, 5, mid2(a, b), PI / 2]); });                           // west
    row(Tz, B, (a, b) => { if (!(b > 22 && a < 32)) building(R, R + rand(9, 14), a, b, [R - 0.05, 5, mid2(a, b), -PI / 2]); });                          // east
    row(-80, L - 2, (a, b) => { building(a, b, 8, 22); building(a, b, 32, 46); });                                    // the west street, into the fog
    row(R + 2, R + 80, (a, b) => { building(a, b, 8, 22); building(a, b, 32, 46); });                                 // the east street
    row(-80, Tz - 2, (a, b) => { building(26, 38, a, b); building(48, 60, a, b); });                                  // the north street
    SS.mergeStatic(outer, sc);
    // barricades where the streets leave the map: concrete blocks, sandbags, razor wire, a burnt-out bus behind
    const barricade = new THREE.Group();
    const across = (x, z, alongX, n) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.95; const g = new THREE.Group(); g.position.set(x + (alongX ? o : 0), 0, z + (alongX ? 0 : o)); g.rotation.y = (alongX ? 0 : PI / 2) + rand(-0.15, 0.15); barricade.add(g); box(g, 1.9, 0.35, 0.6, jersey, 0, 0.175, 0); box(g, 1.9, 0.5, 0.26, jersey, 0, 0.6, 0); } coil(barricade, x, 1.05, z, (n - 0.5) * 1.95, alongX); };
    across(-0.4, 27, false, 4); across(W - 1.6, 27, false, 4); across(43, -0.4, true, 4);
    const bus = new THREE.Group(); bus.position.set(-9, 0, 25.5); bus.rotation.y = PI / 2 + 0.25; barricade.add(bus); box(bus, 2.5, 2.6, 10, CM.burnt, 0, 1.6, 0); for (let i = 0; i < 6; i++) box(bus, 2.52, 0.9, 1.2, CM.glass, 0, 2.1, -4 + i * 1.6);
    SS.mergeStatic(barricade, sc);
    // far away: a dead skyline and black forest on the hills, beyond the fog
    const far = new THREE.MeshBasicMaterial({ color: 0x07080b, fog: false }), sky0 = [];
    for (let i = 0; i < 46; i++) { const a = rand(0, PI * 2), rr = rand(170, 260); sky0.push(M4(W / 2 + Math.cos(a) * rr, 0, D / 2 + Math.sin(a) * rr, rand(0, 6), rand(12, 30), rand(30, 95), rand(12, 30))); }
    game.instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), far, sky0, false);
    const pines = [];
    for (let i = 0; i < (mobile ? 90 : 180); i++) { const a = rand(PI * 0.55, PI * 1.45), rr = rand(110, 160); pines.push(M4(W / 2 + Math.cos(a) * rr * 1.2, 0, D / 2 + Math.sin(a) * rr, rand(0, 6), rand(3, 6), rand(12, 26), rand(3, 6))); }
    game.instanced(new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x040506, fog: false }), pines, false);
    const skyTex = SS.tex(16, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#020304'); g.addColorStop(0.42, '#0a0d12'); g.addColorStop(0.5, '#171c24'); g.addColorStop(0.56, '#0c0f14'); g.addColorStop(1, '#050607'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), skyMat); sky.position.set(W / 2, 0, D / 2); sky.renderOrder = -10; sc.add(sky);
    const cloudTex = SS.tex(128, 64, (x, w, h) => { for (let i = 0; i < 16; i++) blot(x, rand(w * 0.15, w * 0.85), rand(h * 0.3, h * 0.7), rand(12, 26), pick(['30,34,42', '18,20,26', '40,44,52']), 0.7); });
    const clouds = [];
    for (let i = 0; i < 12; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false, transparent: true, opacity: rand(0.5, 0.85) })); c.scale.set(rand(140, 220), rand(40, 70), 1); sc.add(c); clouds.push({ c, a: rand(0, 6.28), e: rand(0.12, 0.45), sp: rand(0.003, 0.008) }); }

    // ---------- light: a weak cold moon, lightning ----------
    const moonL = new THREE.DirectionalLight(0x8a9cc8, 0.3); moonL.position.set(W / 2 - 40, 60, D / 2 - 30); moonL.target.position.set(W / 2, 0, D / 2); sc.add(moonL, moonL.target);
    const flashL = new THREE.DirectionalLight(0xd0dcff, 0); flashL.position.set(W / 2 + 30, 80, D / 2 - 50); sc.add(flashL);

    // ---------- figures wandering in the fog beyond the barricades ----------
    const shade = new THREE.MeshBasicMaterial({ color: 0x010101 });
    const figure = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(SS.geo('figBody', () => new THREE.CylinderGeometry(0.2, 0.16, 0.9, 8)), shade); body.position.set(0, 1.2, 0); g.add(body);
      const head = new THREE.Mesh(SS.geo('figHead', () => new THREE.SphereGeometry(0.13, 8, 6)), shade); head.position.set(0, 1.78, 0.05); g.add(head);
      for (const s of [-1, 1]) {
        const arm = new THREE.Mesh(SS.geo('figArm', () => new THREE.CylinderGeometry(0.045, 0.04, 0.7, 6).translate(0, -0.35, 0)), shade); arm.position.set(s * 0.24, 1.55, 0); arm.rotation.set(-0.9 + rand(-0.4, 0.3), 0, s * 0.1); g.add(arm);
        const leg = new THREE.Mesh(SS.geo('figLeg', () => new THREE.CylinderGeometry(0.07, 0.05, 0.8, 6).translate(0, -0.4, 0)), shade); leg.position.set(s * 0.1, 0.8, 0); g.add(leg); g.userData['leg' + s] = leg;
      }
      g.rotation.z = rand(-0.12, 0.12); sc.add(g); return g;
    };
    const zones = [[-34, -8, 22, 32], [W + 6, W + 34, 22, 32], [36, 50, -34, -8]], wanderers = [];
    for (let i = 0; i < (mobile ? 5 : 9); i++) { const zn = zones[i % 3], f = figure(); f.position.set(rand(zn[0], zn[1]), 0, rand(zn[2], zn[3])); wanderers.push({ f, zn, tx: f.position.x, tz: f.position.z, wait: rand(0, 4), sp: rand(0.3, 0.55), ph: rand(0, 6) }); }
    // the one that watches: stands far off in the fog, facing you, and is gone when you come closer
    const stalker = figure(); stalker.visible = false; let stalkT = rand(14, 26), stalkLife = 0;
    // someone standing in a window
    const winTex = SS.tex(64, 96, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,150,80,0.55)'); g.addColorStop(1, 'rgba(255,90,40,0.9)'); x.fillStyle = g; x.fillRect(4, 4, w - 8, h - 8); x.fillStyle = '#000'; x.beginPath(); x.arc(w / 2, h * 0.36, 9, 0, 7); x.fill(); x.beginPath(); x.moveTo(w / 2 - 20, h); x.quadraticCurveTo(w / 2 - 18, h * 0.5, w / 2, h * 0.48); x.quadraticCurveTo(w / 2 + 18, h * 0.5, w / 2 + 20, h); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 5; x.strokeRect(2, 2, w - 4, h - 4); });
    const watchers = [];
    const spots = [[12, 5.0, 23.05, 0], [27, 5.0, 23.05, 0], [61, 5.0, 19.05, 0], [7, 5.0, 32.95, PI], [29, 5.0, 32.95, PI]];
    for (let i = 0; i < 5 && cands.length; i++) spots.push(cands.splice(Math.floor(Math.random() * cands.length), 1)[0]);
    for (const [x, y, z, ry] of spots) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0, depthWrite: false }));
      m.position.set(x, y, z); m.rotation.y = ry; m.visible = false; sc.add(m); watchers.push({ m, t: rand(6, 40), on: 0 });
    }
    // smoke from the wreck
    const smokeTex = dotTex('70,72,76'), smokeP = [];
    for (const s of smokes) for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); sc.add(sp); smokeP.push({ sp, s, t: rand(0, 5), life: rand(4, 6) }); }

    // ---------- rain: streaks around the camera, splashes on the ground, never indoors ----------
    const RN = mobile ? 900 : 2200, rr = 18, rp = new Float32Array(RN * 6), rv = new Float32Array(RN), rx = new Float32Array(RN), ry = new Float32Array(RN), rz = new Float32Array(RN);
    const wind = new V3(rand(-1.2, -0.6), 0, rand(0.3, 0.9));
    const cam0 = game.camera.position;
    const dropAt = (i, top) => { rx[i] = cam0.x + rand(-rr, rr); rz[i] = cam0.z + rand(-rr, rr); ry[i] = top ? rand(9, 14) : rand(0, 14); rv[i] = rand(14, 19); };
    for (let i = 0; i < RN; i++) dropAt(i, false);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3).setUsage(THREE.DynamicDrawUsage));
    const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x8e98ac, transparent: true, opacity: 0.32, depthWrite: false })); rain.frustumCulled = false; sc.add(rain);
    const SN = mobile ? 120 : 300, sp = new Float32Array(SN * 3), sl = new Float32Array(SN);
    for (let i = 0; i < SN; i++) sp[i * 3 + 1] = -10;
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage));
    const splash = new THREE.Points(sg, new THREE.PointsMaterial({ map: dotTex('200,210,230'), color: 0xffffff, size: 0.07, transparent: true, opacity: 0.6, depthWrite: false })); splash.frustumCulled = false; sc.add(splash);
    let sn = 0;

    // ---------- sound: rain on everything (muffled indoors), thunder, a siren somewhere far away, drips in the sewer ----------
    const A = SS.Audio, audio = {};
    if (A.ctx) {
      const c = A.ctx;
      const src = c.createBufferSource(); src.buffer = A.nb; src.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 400;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.06, c.currentTime + 3);
      const src2 = c.createBufferSource(); src2.buffer = A.nb; src2.loop = true; src2.playbackRate.value = 0.6; // the low roar of heavy rain
      const lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 500; const g2 = c.createGain(); g2.gain.value = 0.5;
      src.connect(hp); hp.connect(lp); lp.connect(g); src2.connect(lp2); lp2.connect(g2); g2.connect(g); g.connect(A.master);
      src.start(); src2.start(); Object.assign(audio, { src, src2, lp, g });
    }
    const thunder = (d) => {
      if (!A.ctx) return; const out = A.bus(0, 0.6), amb = SS.settings().ambience;
      A.noise(3.5, 0.24 * amb, 140, 'lowpass', d, out, 0.7, 45); A.noise(0.6, 0.16 * amb, 800, 'lowpass', d, out, 0.7, 200); A.tone(46, 1.8, 'sine', 0.12 * amb, 30, d + 0.05, out);
    };
    const siren = () => { // an air-raid siren winding up and down somewhere in the dead city
      if (!A.ctx) return; const c = A.ctx, t = c.currentTime, amb = SS.settings().ambience, out = A.bus({ x: rand(-150, 150), y: 20, z: rand(-150, 150) }, 0.95);
      const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'sine'; f.type = 'lowpass'; f.frequency.value = 1200;
      for (const osc of [o, o2]) { osc.frequency.setValueAtTime(180, t); osc.frequency.exponentialRampToValueAtTime(620, t + 4); osc.frequency.setValueAtTime(620, t + 6); osc.frequency.exponentialRampToValueAtTime(170, t + 11); osc.connect(f); }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.02 * amb, t + 2); g.gain.setValueAtTime(0.02 * amb, t + 8); g.gain.exponentialRampToValueAtTime(0.0001, t + 11.5);
      f.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + 12); o2.stop(t + 12);
    };
    T.dispose = () => { try { if (audio.src) { audio.g.gain.setTargetAtTime(0.0001, A.ctx.currentTime, 0.3); audio.src.stop(A.ctx.currentTime + 1); audio.src2.stop(A.ctx.currentTime + 1); } } catch (e) { /* already stopped */ } };

    let clock = 0, boltT = rand(6, 12), flash = 0, flashes = 0, sirenT = rand(25, 50), dripT = 1;
    T.update = (dt) => {
      clock += dt;
      const cam = game.camera.position, roofed = game.isRoofed(cam.x, cam.z);
      // rain
      for (let i = 0; i < RN; i++) {
        ry[i] -= rv[i] * dt; rx[i] += wind.x * dt; rz[i] += wind.z * dt;
        if (ry[i] < 0) {
          if (Math.random() < 0.3 && !game.isRoofed(rx[i], rz[i])) { const k = sn++ % SN; sp[k * 3] = rx[i]; sp[k * 3 + 1] = 0.03; sp[k * 3 + 2] = rz[i]; sl[k] = 0.12; }
          dropAt(i, true);
        }
        const dx = rx[i] - cam.x, dz = rz[i] - cam.z;
        if (dx > rr) rx[i] -= rr * 2; else if (dx < -rr) rx[i] += rr * 2;
        if (dz > rr) rz[i] -= rr * 2; else if (dz < -rr) rz[i] += rr * 2;
        const o = i * 6, y = game.isRoofed(rx[i], rz[i]) ? -20 : ry[i]; // no rain inside buildings
        rp[o] = rx[i]; rp[o + 1] = y; rp[o + 2] = rz[i]; rp[o + 3] = rx[i] - wind.x * 0.035; rp[o + 4] = y + 0.6; rp[o + 5] = rz[i] - wind.z * 0.035;
      }
      rg.attributes.position.needsUpdate = true;
      for (let i = 0; i < SN; i++) if (sl[i] > 0) { sl[i] -= dt; if (sl[i] <= 0) sp[i * 3 + 1] = -10; else sp[i * 3 + 1] += dt * 0.6; }
      sg.attributes.position.needsUpdate = true;
      rain.material.opacity = roofed ? 0.18 : 0.32;
      if (audio.lp) { const amb = SS.settings().ambience; audio.lp.frequency.setTargetAtTime(roofed ? 650 : 7000, A.ctx.currentTime, 0.4); audio.g.gain.setTargetAtTime(Math.max(0.0001, (roofed ? 0.03 : 0.065) * amb), A.ctx.currentTime, 0.5); }
      // fires, strobes, tanks, smoke
      for (const f of flames) f.scale.y = f.scale.x * (0.75 + Math.random() * 0.5);
      for (const s of strobes) { const on = Math.sin(clock * s.rate + s.ph) > 0.3; s.m.material.color.setHex(on ? s.a : s.b); }
      for (const t of tanks) { t.fig.position.y = 1.4 + Math.sin(clock * 0.6 + t.ph) * 0.05; t.fig.rotation.y = Math.sin(clock * 0.3 + t.ph) * 0.4; if (Math.random() < dt * 3) game.wonder && game.wonder.glow.emit(new V3(t.x + rand(-0.4, 0.4), 0.5, t.z + rand(-0.4, 0.4)), new V3(0, rand(0.4, 0.8), 0), 2.2, 0.05, 0x8affb0, { s1: 0.03 }); }
      for (const m of smokeP) { m.t += dt; if (m.t > m.life) m.t = 0; const k = m.t / m.life; m.sp.position.set(m.s.x + k * 2.5, m.s.y + k * 7, m.s.z + k); m.sp.scale.setScalar(1.5 + k * 5); m.sp.material.opacity = Math.sin(k * PI) * 0.4; }
      for (const c of clouds) { c.a += c.sp * dt; c.c.position.set(W / 2 + Math.cos(c.a) * Math.cos(c.e) * 360, Math.sin(c.e) * 360, D / 2 + Math.sin(c.a) * Math.cos(c.e) * 360); }
      if (hospitalSign) cross.visible = Math.random() > 0.04 && Math.sin(clock * 0.7) > -0.85; // the red cross flickers
      // figures in the fog
      for (const w of wanderers) {
        const f = w.f; w.ph += dt;
        if (w.wait > 0) { w.wait -= dt; continue; }
        const dx = w.tx - f.position.x, dz = w.tz - f.position.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { w.tx = rand(w.zn[0], w.zn[1]); w.tz = rand(w.zn[2], w.zn[3]); w.wait = Math.random() < 0.4 ? rand(2, 7) : 0; if (w.wait) f.rotation.y = Math.atan2(cam.x - f.position.x, cam.z - f.position.z); continue; }
        f.position.x += (dx / d) * w.sp * dt; f.position.z += (dz / d) * w.sp * dt; f.rotation.y = Math.atan2(dx, dz);
        f.userData['leg-1'].rotation.x = Math.sin(w.ph * 3) * 0.4; f.userData.leg1.rotation.x = -Math.sin(w.ph * 3) * 0.4; f.position.y = Math.abs(Math.sin(w.ph * 3)) * 0.04;
      }
      stalkT -= dt;
      if (!stalker.visible && stalkT <= 0) { // pick a spot out in the fog, 16-24 m away, and stand there
        stalkT = rand(25, 50);
        for (let k = 0; k < 20; k++) {
          const t = pick(game.floors); if (!t || game.interior[t.r * cols + t.c]) continue;
          const x = t.c * S, z = t.r * S, d = Math.hypot(x - cam.x, z - cam.z); if (d < 16 || d > 24) continue;
          stalker.position.set(x, 0, z); stalker.rotation.y = Math.atan2(cam.x - x, cam.z - z); stalker.visible = true; stalkLife = rand(4, 9);
          if (Math.random() < 0.5) A.whisper(0.25, { x, y: 1.6, z }); break;
        }
      } else if (stalker.visible) {
        stalkLife -= dt; stalker.rotation.y = Math.atan2(cam.x - stalker.position.x, cam.z - stalker.position.z);
        if (stalkLife <= 0 || Math.hypot(stalker.position.x - cam.x, stalker.position.z - cam.z) < 11) stalker.visible = false;
      }
      for (const w of watchers) { // a silhouette in a lit window, then darkness again
        w.t -= dt;
        if (w.on > 0) { w.on -= dt; w.m.material.opacity = Math.min(1, w.on, 4.5 - w.on) * 0.95; if (w.on <= 0) { w.m.visible = false; w.t = rand(14, 45); } }
        else if (w.t <= 0) { w.on = rand(3, 6); w.m.visible = true; }
      }
      // lightning and thunder
      boltT -= dt;
      if (boltT <= 0) { boltT = rand(9, 22); flashes = Math.random() < 0.6 ? 2 : 1; flash = 0.14; thunder(rand(0.6, 2.4)); }
      if (flash > 0) {
        flash -= dt; const k = Math.max(0, flash / 0.14);
        flashL.intensity = 1.8 * k; skyMat.color.setScalar(1 + 4 * k);
        if (flash <= 0 && --flashes > 0) flash = 0.1;
      } else if (flashL.intensity) { flashL.intensity = 0; skyMat.color.setScalar(1); }
      sirenT -= dt; if (sirenT <= 0) { sirenT = rand(60, 120); siren(); }
      if (cam.x < 36 && cam.z > 50 && cam.z < 58) { dripT -= dt; if (dripT <= 0 && A.ctx) { dripT = rand(0.3, 1.1); const out = A.bus({ x: cam.x + rand(-4, 4), y: 2.8, z: cam.z + rand(-2, 2) }, 0.6); A.bubble(rand(1100, 1900), 0, 0.05, out); } }
    };
    return T;
  };
})(window.SS);
