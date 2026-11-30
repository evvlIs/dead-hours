// DEAD HOURS — the two gore maps: "Slaughterhouse 9" and "Ward 13".
// Wall and floor textures plus all of their set dressing: carcasses on hooks, butcher tables, meat grinders, blood drains,
// plastic strip curtains, hospital beds with restraints, a morgue, an operating table, electroshock chairs and wheelchairs.
// Static props are merged per material at the end so they cost only a few draw calls.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, S = 2, WALL_H = 3.2;
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const noise = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const blood = (x, cx, cy, r, drips = 0) => { // a splash with drips running down
    x.fillStyle = 'rgba(96,4,4,0.92)'; x.beginPath();
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, rr = r * rand(0.5, 1.1); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.fill();
    for (let k = 0; k < 10; k++) { const a = rand(0, 7), d = r * rand(1, 2), s = r * rand(0.05, 0.18) + 1; x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(86,3,3,0.9)'; x.lineCap = 'round';
    for (let k = 0; k < drips; k++) { const dx = cx + rand(-r, r) * 0.8, l = r * rand(1.2, 4); x.lineWidth = rand(1.5, 4); x.beginPath(); x.moveTo(dx, cy); x.lineTo(dx, cy + l); x.stroke(); x.beginPath(); x.arc(dx, cy + l, x.lineWidth * 0.7, 0, 7); x.fill(); }
  };
  const smear = (x, x0, y0, len, w, ang) => { x.save(); x.translate(x0, y0); x.rotate(ang); for (let i = 0; i < 6; i++) { x.strokeStyle = `rgba(${rand(60, 100) | 0},0,0,${rand(0.3, 0.7)})`; x.lineWidth = rand(2, w); x.beginPath(); x.moveTo(0, rand(-w, w)); x.bezierCurveTo(len * 0.3, rand(-w, w), len * 0.6, rand(-w, w), len * rand(0.7, 1), rand(-w, w)); x.stroke(); } x.restore(); };
  const hand = (x, cx, cy, s, rot) => { // a bloody handprint
    x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = 'rgba(110,4,4,0.85)';
    x.beginPath(); x.ellipse(0, s * 0.25, s * 0.3, s * 0.34, 0, 0, 7); x.fill();
    [[-0.26, -0.2, 0.25], [-0.09, -0.32, 0.07], [0.09, -0.3, -0.05], [0.24, -0.18, -0.25], [0.42, 0.18, -0.9]].forEach(([dx, dy, r]) => { x.beginPath(); x.ellipse(dx * s, dy * s, s * 0.07, s * 0.2, r, 0, 7); x.fill(); });
    x.restore();
  };

  // ======================= walls and floors =======================
  SS.WALL_STYLES = {
    // grimy white tiles, cracked and missing in places, rusty stains, a lot of blood
    abattoir: (v) => SS.surf('tile', 256, 256, (x, s) => {
      x.fillStyle = '#4a4440'; x.fillRect(0, 0, s, s);
      const T = 32;
      for (let r = 0; r < s * 0.78 / T; r++) for (let c = 0; c < s / T; c++) {
        if (Math.random() < 0.04) continue; // missing tile
        const k = rand(185, 215) | 0; x.fillStyle = `rgb(${k},${k - 6},${k - 18})`; x.fillRect(c * T + 1.5, s * 0.22 + r * T + 1.5, T - 3, T - 3);
        x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(c * T + 3, s * 0.22 + r * T + 3, T - 10, 3);
        if (Math.random() < 0.08) { x.strokeStyle = 'rgba(40,30,20,0.6)'; x.beginPath(); x.moveTo(c * T + rand(0, T), s * 0.22 + r * T); x.lineTo(c * T + rand(0, T), s * 0.22 + r * T + T); x.stroke(); }
      }
      x.fillStyle = '#5a524a'; x.fillRect(0, 0, s, s * 0.22); noise(x, s, s * 0.22, 600, 0.2); // stained concrete above the tiles
      for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(20, 50), '110,70,30', 0.3); // rust and water stains
      for (let i = 0; i < 3; i++) { const cx = rand(0, s); x.fillStyle = 'rgba(100,60,20,0.25)'; x.fillRect(cx - 3, 0, 6, rand(60, 200)); }
      const n = v === 1 ? 5 : v === 2 ? 3 : 2;
      for (let i = 0; i < n; i++) blood(x, rand(20, s - 20), rand(s * 0.3, s * 0.8), rand(8, 22), 5);
      if (v !== 0) for (let i = 0; i < 3; i++) hand(x, rand(30, s - 30), rand(s * 0.35, s * 0.7), rand(26, 36), rand(-0.5, 0.5));
      smear(x, rand(0, s * 0.4), rand(s * 0.5, s * 0.85), rand(80, 160), 10, rand(-0.3, 0.3));
      const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(0,0,0,0.4)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,10,5,0.55)'); x.fillStyle = g; x.fillRect(0, 0, s, s);
      noise(x, s, s, 1500, 0.12);
    }),
    // peeling institutional green paint; variant 1 = a padded cell wall; variant 2 = scratches and tally marks
    asylum: (v) => SS.surf('plaster', 256, 256, (x, s) => {
      if (v === 1) { // stained quilted padding with buttons
        x.fillStyle = '#c8c4b4'; x.fillRect(0, 0, s, s);
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { blot(x, c * 32 + 16, r * 32 + 16, 18, '255,255,250', 0.35); x.fillStyle = 'rgba(80,70,60,0.6)'; x.beginPath(); x.arc(c * 32, r * 32, 2.5, 0, 7); x.fill(); }
        x.strokeStyle = 'rgba(90,80,70,0.35)'; x.lineWidth = 1; for (let i = 0; i < s; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + s, s); x.moveTo(i, 0); x.lineTo(i - s, s); x.stroke(); }
        for (let i = 0; i < 5; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), '120,100,60', 0.35);
        for (let i = 0; i < 3; i++) blood(x, rand(20, s - 20), rand(s * 0.3, s * 0.8), rand(6, 16), 4);
        for (let i = 0; i < 2; i++) hand(x, rand(30, s - 30), rand(s * 0.3, s * 0.7), rand(24, 32), rand(-0.6, 0.6));
      } else {
        x.fillStyle = '#7a9a86'; x.fillRect(0, 0, s, s * 0.6);
        x.fillStyle = '#2e4a3c'; x.fillRect(0, s * 0.6, s, s * 0.4); x.fillStyle = '#1c2c24'; x.fillRect(0, s * 0.58, s, 6);
        for (let i = 0; i < 14; i++) { // paint peeling off to the plaster underneath
          const cx = rand(0, s), cy = rand(0, s * 0.95), w = rand(8, 40), h = rand(6, 30);
          x.fillStyle = 'rgba(200,190,160,0.85)'; x.beginPath(); for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI * 2; x.lineTo(cx + Math.cos(a) * w * rand(0.6, 1), cy + Math.sin(a) * h * rand(0.6, 1)); } x.fill();
        }
        for (let i = 0; i < 4; i++) { const cx = rand(0, s); blot(x, cx, 0, rand(20, 50), '80,60,30', 0.5); x.fillStyle = 'rgba(80,60,30,0.3)'; x.fillRect(cx - 4, 0, 8, rand(60, 180)); }
        if (v === 2) { // fingernail scratches and tally marks
          x.strokeStyle = 'rgba(30,20,15,0.75)'; x.lineWidth = 1.4;
          for (let g = 0; g < 4; g++) { const gx = rand(20, s - 60), gy = rand(30, s * 0.5); for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(gx + k * 6, gy); x.lineTo(gx + k * 6 + rand(-2, 2), gy + 22); x.stroke(); } x.beginPath(); x.moveTo(gx - 3, gy + 16); x.lineTo(gx + 24, gy + 6); x.stroke(); }
          x.strokeStyle = 'rgba(100,10,10,0.7)'; for (let k = 0; k < 4; k++) { const sx = rand(40, s - 40); x.lineWidth = 2; x.beginPath(); x.moveTo(sx, s * 0.45); x.lineTo(sx + rand(-6, 6), s * 0.9); x.stroke(); }
        }
        blood(x, rand(20, s - 20), rand(s * 0.3, s * 0.75), rand(8, 18), 4);
        if (Math.random() < 0.6) hand(x, rand(30, s - 30), rand(s * 0.3, s * 0.6), rand(24, 32), rand(-0.6, 0.6));
      }
      const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,15,10,0.5)'); x.fillStyle = g; x.fillRect(0, 0, s, s);
      noise(x, s, s, 1600, 0.14);
    }),
  };
  SS.FLOOR_STYLES = {
    // red-brown concrete with gutters, dried pools and drag marks
    abattoir: () => SS.surf('floor', 256, 256, (x, s) => {
      x.fillStyle = '#4a3a34'; x.fillRect(0, 0, s, s); noise(x, s, s, 4000, 0.18);
      for (let i = 0; i < 8; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), '60,8,6', 0.55);
      x.fillStyle = 'rgba(20,10,8,0.7)'; x.fillRect(0, s * 0.48, s, 10); x.fillStyle = 'rgba(80,6,6,0.6)'; x.fillRect(0, s * 0.49, s, 6); // a gutter of old blood
      for (let i = 0; i < 4; i++) smear(x, rand(0, s), rand(0, s), rand(60, 140), 8, rand(0, 6));
      for (let i = 0; i < 3; i++) blood(x, rand(0, s), rand(0, s), rand(8, 20), 0);
      x.strokeStyle = 'rgba(0,0,0,0.4)'; for (let i = 0; i < 6; i++) { let px = rand(0, s), py = rand(0, s); x.lineWidth = rand(0.6, 1.4); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += rand(-14, 14); py += rand(-14, 14); x.lineTo(px, py); } x.stroke(); }
    }),
    // filthy checkered linoleum, curling and cracked, with drag trails of blood
    asylum: () => SS.surf('floor', 256, 256, (x, s) => {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? '#6a7a5c' : '#b8b49c'; x.fillRect(c * 32, r * 32, 32, 32); }
      noise(x, s, s, 3000, 0.16);
      for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(20, 50), '40,34,20', 0.45);
      for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(30,26,20,0.75)'; x.fillRect(Math.floor(rand(0, 8)) * 32, Math.floor(rand(0, 8)) * 32, 32, 32); } // missing tiles
      for (let i = 0; i < 3; i++) smear(x, rand(0, s), rand(0, s), rand(80, 160), 9, rand(0, 6));
      for (let i = 0; i < 2; i++) blood(x, rand(0, s), rand(0, s), rand(8, 18), 0);
    }),
  };

  // ======================= set dressing =======================
  SS.dressHorror = function (game) {
    const sc = game.scene, kind = game.map.theme.props, fx = game.fx, root = new THREE.Group();
    const tile = (c, r) => game.tile(c, r), solid = (c, r) => '#hjkg'.includes(tile(c, r));
    const Z = SS.zombieMats();
    const M = {
      steel: std(0x9aa0a4, null, 0.35, { metalness: 0.75 }), rust: std(0x6a4a34, null, 0.8, { metalness: 0.3 }), dark: std(0x2a2a2c, null, 0.6, { metalness: 0.4 }),
      meat: std(0xffffff, meatTex(), 0.45), fat: std(0xe8dcc8, null, 0.5), bone: Z.bone, gore: Z.meat, blood: std(0x3a0202, null, 0.25), skin: std(0xc8b0a0, SS.skinTex(0xffffff, true), 0.6),
      plastic: new THREE.MeshStandardMaterial({ color: 0xd8dce4, roughness: 0.25, transparent: true, opacity: 0.78, map: SS.tex(64, 64, (x, s) => { x.fillStyle = '#fff'; x.fillRect(0, 0, s, s); for (let i = 0; i < 3; i++) blood(x, rand(0, s), rand(0, s), rand(4, 10), 2); }) }),
      strips: new THREE.MeshStandardMaterial({ color: 0xc8d8e0, roughness: 0.2, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, map: SS.tex(64, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) hand(x, rand(10, w - 10), rand(30, h - 20), 18, rand(-0.4, 0.4)); smear(x, 0, rand(40, 100), w, 6, 0.2); }) }),
      sheet: std(0xffffff, SS.fabricTex(0xe8e4dc, 'plain', 1.4), 0.9), mattress: std(0xffffff, SS.fabricTex(0xb8ae94, 'plain', 1.2), 0.95),
      leather: std(0x3a2418, null, 0.7), wood: std(0x4a3020, null, 0.8), yellow: std(0xc8a020, null, 0.6), copper: std(0xa86a3a, null, 0.4, { metalness: 0.7 }),
      jeans: std(0xffffff, SS.fabricTex(0x2b3a58, 'jeans', 0.8)), glow: new THREE.MeshBasicMaterial({ color: 0xf0f4e0 }),
    };
    const add = (geom, mat, x, y, z, ry = 0, rx = 0, rz = 0, parent = root) => { const m = new THREE.Mesh(geom, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    const grp = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); return g; };
    const B = (w, h, d) => SS.geo(`hb${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
    const C = (rt, rb, h, seg = 8) => SS.geo(`hc${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
    const SPH = (r, sx = 1, sy = 1, sz = 1) => SS.geo(`hs${r}_${sx}_${sy}_${sz}`, () => new THREE.SphereGeometry(r, 10, 8).scale(sx, sy, sz));
    const LUMP = SS.geo('hlump', () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.75 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 0.5; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.7, p.getZ(i) * f); } g.computeVertexNormals(); return g; });
    const GUTS = SS.geo('hguts', () => new THREE.TorusKnotGeometry(0.12, 0.035, 48, 6, 3, 5).scale(1, 0.45, 1));
    const wallDir = (c, r) => (solid(c, r - 1) ? 0 : solid(c, r + 1) ? Math.PI : solid(c - 1, r) ? Math.PI / 2 : solid(c + 1, r) ? -Math.PI / 2 : rand(0, 6.28)); // back against a wall
    const pool = (x, z, s) => fx.decal('pool', new V3(x + rand(-0.3, 0.3), 0, z + rand(-0.3, 0.3)), new V3(0, 1, 0), s, undefined, rand(0, 6.28), true);

    // ---------- Slaughterhouse ----------
    function carcass(x, z) {
      const g = grp(x, z, rand(-0.5, 0.5));
      add(C(0.008, 0.008, 0.3, 4), M.dark, 0, 2.95, 0, 0, 0, 0, g); // chain from the rail
      add(SS.geo('hhook', () => new THREE.TorusGeometry(0.07, 0.012, 6, 14, Math.PI * 1.5)), M.steel, 0, 2.76, 0, 0, 0, 2.4, g);
      if (Math.random() < 0.7) { // a split hog carcass: meat on one side, fat and ribs showing
        const body = add(SS.geo('hcarc', () => new THREE.LatheGeometry([[0, 0], [0.09, 0.04], [0.17, 0.2], [0.22, 0.5], [0.21, 0.85], [0.15, 1.05], [0.08, 1.18], [0.02, 1.24]].map(([a, b]) => new THREE.Vector2(a, b)), 12).scale(1, 1, 0.55)), M.meat, 0, 1.4, 0, 0, 0, 0, g);
        body.rotation.x = rand(-0.08, 0.08);
        for (const s of [-1, 1]) add(C(0.05, 0.07, 0.36), M.meat, s * 0.09, 2.6, 0, 0, 0, s * 0.45, g); // hind legs spread on the hook
        for (let i = 0; i < 5; i++) add(B(0.3, 0.025, 0.03), M.bone, 0, 1.75 + i * 0.12, 0.1, 0, 0, 0, g); // ribs
        add(SPH(0.12, 1, 1.6, 0.5), M.fat, 0, 1.9, 0.07, 0, 0, 0, g);
      } else { // a body wrapped in bloody plastic, hanging upside down
        add(SS.geo('hwrap', () => new THREE.LatheGeometry([[0.01, 0], [0.09, 0.05], [0.12, 0.2], [0.13, 0.45], [0.19, 0.7], [0.2, 1.05], [0.15, 1.25], [0.11, 1.4], [0.11, 1.5], [0.02, 1.62]].map(([a, b]) => new THREE.Vector2(a, b)), 12).scale(1, 1, 0.7)), M.plastic, 0, 1.18, 0, 0, 0, 0, g);
        add(SS.limb(0.035, 0.03, 0.5), M.skin, 0.16, 1.55, 0, 0, 0, 0.35, g); // an arm slipped out of the wrapping
        add(C(0.006, 0.004, 0.9, 4), M.blood, 0.14, 0.72, 0, 0, 0, 0, g); // a thin stream of blood
      }
      if (Math.random() < 0.55) pool(x, z, rand(0.7, 1.3));
    }
    function rails() { // overhead rails along every row of hooks
      for (let r = 0; r < game.rows; r++) {
        let c = 0;
        while (c < game.cols) {
          if (tile(c, r) !== 'q') { c++; continue; }
          let e = c; while (e + 2 < game.cols && tile(e + 2, r) === 'q') e += 2;
          const x0 = c * S - 1, x1 = e * S + 1;
          add(B(x1 - x0, 0.1, 0.08), M.rust, (x0 + x1) / 2, 3.1, r * S);
          for (let x = x0; x <= x1; x += 2.5) add(C(0.02, 0.02, 0.12, 4), M.dark, x, 3.18, r * S);
          c = e + 1;
        }
      }
    }
    function butcherTable(x, z) {
      const g = grp(x, z, Math.random() < 0.5 ? 0 : Math.PI / 2);
      add(B(1.6, 0.06, 0.8), M.steel, 0, 0.88, 0, 0, 0, 0, g);
      for (const [a, b] of [[-0.72, -0.34], [0.72, -0.34], [0.72, 0.34], [-0.72, 0.34]]) add(C(0.03, 0.03, 0.86), M.steel, a, 0.43, b, 0, 0, 0, g);
      add(B(1.5, 0.03, 0.7), M.rust, 0, 0.25, 0, 0, 0, 0, g);
      add(B(1.4, 0.012, 0.6), M.blood, 0.05, 0.915, 0, 0, 0, 0, g); // blood across the top
      for (let i = 0; i < 4; i++) { const m = add(LUMP, pick([M.meat, M.gore]), rand(-0.55, 0.55), 0.95, rand(-0.25, 0.25), rand(0, 6), 0, 0, g); m.scale.setScalar(rand(0.08, 0.15)); }
      if (Math.random() < 0.6) { const gu = add(GUTS, M.gore, rand(-0.3, 0.3), 0.96, 0, rand(0, 6), 0, 0, g); gu.scale.setScalar(1.3); }
      if (Math.random() < 0.5) { add(SS.limb(0.05, 0.035, 0.5), M.skin, -0.2, 0.95, 0.1, 0.4, 0, Math.PI / 2, g); add(SPH(0.05, 1, 0.4, 1), M.gore, 0.05, 0.95, 0.16, 0, 0, 0, g); } // a severed arm
      const cl = new THREE.Group(); cl.position.set(0.5, 1.02, -0.1); cl.rotation.set(0, 0.4, 0.15); g.add(cl); // a cleaver stuck in the wood block
      add(B(0.3, 0.12, 0.012), M.steel, 0, 0, 0, 0, 0, 0, cl); add(B(0.14, 0.03, 0.025), M.wood, 0.21, -0.02, 0, 0, 0, 0, cl); add(B(0.12, 0.05, 0.013), M.blood, -0.06, -0.02, 0, 0, 0, 0, cl);
      add(B(0.4, 0.14, 0.3), M.wood, 0.5, 0.98, -0.1, 0, 0, 0, g);
      add(C(0.004, 0.004, 0.88, 4), M.blood, 0.75, 0.44, 0.3, 0, 0, 0, g); // dripping off the edge
      pool(x, z, rand(0.8, 1.2));
    }
    function grinder(x, z) {
      const g = grp(x, z, wallDir(Math.round(x / S), Math.round(z / S)));
      const stripes = std(0xffffff, SS.tex(64, 16, (c, w, h) => { for (let i = -2; i < 8; i++) { c.fillStyle = i % 2 ? '#111' : '#d8b020'; c.beginPath(); c.moveTo(i * 10, 0); c.lineTo(i * 10 + 10, 0); c.lineTo(i * 10, h); c.lineTo(i * 10 - 10, h); c.fill(); } }), 0.6);
      add(B(1.2, 1.2, 1.0), M.rust, 0, 0.6, 0, 0, 0, 0, g); add(B(1.24, 0.12, 1.04), stripes, 0, 0.06, 0, 0, 0, 0, g);
      add(SS.geo('hhopper', () => new THREE.CylinderGeometry(0.62, 0.32, 0.55, 4, 1, true).rotateY(Math.PI / 4)), std(0x7a7a7c, null, 0.4, { metalness: 0.7, side: THREE.DoubleSide }), 0, 1.47, 0, 0, 0, 0, g);
      add(C(0.4, 0.4, 0.04, 4), M.gore, 0, 1.4, 0, Math.PI / 4, 0, 0, g); // mush inside the hopper
      const leg = new THREE.Group(); leg.position.set(0.1, 1.45, 0.05); leg.rotation.set(0.5, 0, -0.4); g.add(leg); // a leg still sticking out
      add(SS.limb(0.07, 0.05, 0.45), M.jeans, 0, 0, 0, 0, 0, 0, leg); add(SS.geo('hshoe', () => new THREE.BoxGeometry(0.1, 0.08, 0.24).translate(0, -0.02, 0.06)), M.dark, 0, -0.47, 0, 0, 0, 0, leg);
      add(B(0.36, 0.22, 0.4), M.steel, 0, 0.5, 0.65, 0, 0.3, 0, g); // the output chute
      for (let i = 0; i < 6; i++) { const m = add(LUMP, M.gore, rand(-0.25, 0.25), 0.08, 0.95 + rand(-0.15, 0.15), rand(0, 6), 0, 0, g); m.scale.setScalar(rand(0.1, 0.18)); }
      add(C(0.025, 0.035, 0.4, 6), M.blood, 0, 0.3, 0.86, 0, 0, 0, g);
      add(SS.geo('hcrank', () => new THREE.TorusGeometry(0.22, 0.03, 6, 16)), M.dark, 0.62, 0.8, 0, Math.PI / 2, 0, 0, g);
      pool(x, z + 0.6, rand(1.2, 1.8));
    }
    function drain(x, z) {
      const g = grp(x, z);
      add(C(0.32, 0.32, 0.02, 16), M.dark, 0, 0.012, 0, 0, 0, 0, g);
      for (let i = -2; i <= 2; i++) add(B(0.05, 0.022, 0.56), M.rust, i * 0.11, 0.022, 0, 0, 0, 0, g);
      pool(x, z, rand(1.4, 2.2));
    }
    function strips(c, r) { // plastic strip curtain across a doorway
      const x = c * S, z = r * S, alongX = solid(c - 1, r) && solid(c + 1, r);
      const g = grp(x, z, alongX ? 0 : Math.PI / 2);
      add(B(2.0, 0.08, 0.08), M.dark, 0, 2.95, 0, 0, 0, 0, g);
      for (let i = 0; i < 9; i++) { const s = add(B(0.2, 2.55, 0.008), M.strips, -0.88 + i * 0.22, 1.63, rand(-0.02, 0.02), rand(-0.08, 0.08), 0, rand(-0.03, 0.03), g); s.castShadow = false; }
    }

    // ---------- Asylum ----------
    function bed(x, z) {
      const c = Math.round(x / S), r = Math.round(z / S), alongX = solid(c - 1, r) || solid(c + 1, r) ? false : solid(c, r - 1) || solid(c, r + 1);
      const g = grp(x, z, alongX ? Math.PI / 2 : 0);
      for (const [a, b] of [[-0.45, -0.95], [0.45, -0.95], [0.45, 0.95], [-0.45, 0.95]]) add(C(0.022, 0.022, 0.55), M.rust, a, 0.275, b, 0, 0, 0, g);
      for (const b of [-0.97, 0.97]) { add(B(0.95, 0.04, 0.04), M.rust, 0, b < 0 ? 1.05 : 0.8, b, 0, 0, 0, g); for (let i = 0; i < 5; i++) add(C(0.012, 0.012, b < 0 ? 0.5 : 0.25), M.rust, -0.36 + i * 0.18, b < 0 ? 0.8 : 0.67, b, 0, 0, 0, g); }
      add(B(0.92, 0.04, 1.95), M.rust, 0, 0.5, 0, 0, 0, 0, g);
      add(B(0.86, 0.16, 1.85), M.mattress, 0, 0.6, 0, 0, 0, 0, g);
      for (const b of [-0.3, 0.25, 0.7]) add(B(0.9, 0.025, 0.08), M.leather, 0, 0.69, b, 0, 0, 0, g); // restraint straps
      if (Math.random() < 0.55) { // somebody is still in it, under a bloody sheet
        add(SPH(0.11, 1, 0.8, 1.1), M.sheet, 0, 0.75, -0.72, 0, 0, 0, g);
        add(SPH(0.2, 1.1, 0.6, 1.9), M.sheet, 0, 0.76, -0.2, 0, 0, 0, g);
        add(SPH(0.17, 1, 0.5, 2.4), M.sheet, 0, 0.73, 0.5, 0, 0, 0, g);
        if (Math.random() < 0.5) add(SS.limb(0.035, 0.028, 0.5), M.skin, 0.47, 0.72, -0.25, 0, 0, 0.25, g); // an arm hanging over the side
      } else add(SPH(0.16, 1.4, 0.35, 1), M.sheet, 0, 0.72, -0.72, 0, 0, 0, g);
      if (Math.random() < 0.6) pool(x, z, rand(0.8, 1.4));
    }
    function surgery(x, z) {
      const g = grp(x, z, Math.random() < 0.5 ? 0 : Math.PI / 2);
      add(C(0.12, 0.2, 0.75), M.steel, 0, 0.37, 0, 0, 0, 0, g); add(B(0.7, 0.06, 2.0), M.steel, 0, 0.78, 0, 0, 0, 0, g);
      add(SPH(0.1, 1, 0.9, 1.1), M.skin, 0, 0.9, -0.78, 0, 0, 0, g); // head
      add(SPH(0.19, 1.05, 0.5, 1.6), M.skin, 0, 0.86, -0.28, 0, 0, 0, g); // torso, opened up
      add(SPH(0.13, 1, 0.4, 1.5), M.gore, 0, 0.93, -0.28, 0, 0, 0, g);
      for (let i = 0; i < 4; i++) add(B(0.26, 0.02, 0.025), M.bone, 0, 0.95, -0.42 + i * 0.07, 0, 0, 0, g);
      const gu = add(GUTS, M.gore, 0.18, 0.86, -0.05, 0, 0, 0, g); gu.scale.setScalar(0.9);
      add(SPH(0.16, 1, 0.4, 2.6), M.sheet, 0, 0.84, 0.5, 0, 0, 0, g); // legs under a sheet
      add(B(0.66, 0.008, 1.8), M.blood, 0, 0.815, 0, 0, 0, 0, g);
      add(C(0.012, 0.012, 1.3, 4), M.steel, 0, 2.55, 0, 0, 0, 0, g); add(SS.geo('hlamp', () => new THREE.CylinderGeometry(0.3, 0.38, 0.14, 18)), M.steel, 0, 1.85, -0.1, 0, 0, 0, g);
      add(C(0.27, 0.27, 0.02, 18), M.glow, 0, 1.77, -0.1, 0, 0, 0, g); // the surgical lamp glows
      const tray = new THREE.Group(); tray.position.set(0.75, 0, -0.3); g.add(tray);
      add(C(0.015, 0.015, 0.9, 4), M.steel, 0, 0.45, 0, 0, 0, 0, tray); add(B(0.4, 0.02, 0.3), M.steel, 0, 0.9, 0, 0, 0, 0, tray);
      for (let i = 0; i < 4; i++) add(B(0.16, 0.008, 0.012), M.steel, rand(-0.12, 0.12), 0.915, -0.1 + i * 0.06, rand(-0.3, 0.3), 0, 0, tray);
      pool(x, z, rand(1.2, 1.8)); pool(x + rand(-0.6, 0.6), z + rand(-0.6, 0.6), rand(0.5, 0.9));
    }
    function morgue(x, z) {
      const c = Math.round(x / S), r = Math.round(z / S), g = grp(x, z, wallDir(c, r));
      const doors = std(0xffffff, SS.surf('metal', 128, 128, (cx, s) => {
        cx.fillStyle = '#8a9094'; cx.fillRect(0, 0, s, s);
        for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 2; cc++) { const px = cc * 64 + 4, py = rr * 42 + 4; cx.fillStyle = '#a8aeb2'; cx.fillRect(px, py, 56, 35); cx.fillStyle = '#4a4e52'; cx.fillRect(px + 22, py + 14, 12, 6); cx.fillStyle = '#e8e4d8'; cx.fillRect(px + 4, py + 4, 14, 8); }
        noise(cx, s, s, 800, 0.15); for (let i = 0; i < 3; i++) blot(cx, rand(0, s), rand(0, s), rand(10, 26), '70,20,10', 0.4);
      }), 0.4, { metalness: 0.5 });
      add(B(1.8, 2.1, 0.62), doors, 0, 1.05, -0.62, 0, 0, 0, g);
      const tray = new THREE.Group(); tray.position.set(rand(-0.4, 0.4), 0.75, 0.15); g.add(tray); // one drawer pulled out
      add(B(0.6, 0.04, 1.2), M.steel, 0, 0, 0, 0, 0, 0, tray);
      add(SPH(0.17, 1, 0.45, 3), M.sheet, 0, 0.08, -0.05, 0, 0, 0, tray);
      add(SPH(0.04, 1, 1.2, 1.6), M.skin, 0.07, 0.08, 0.52, 0, 0, 0, tray); // a foot...
      add(B(0.05, 0.03, 0.004), std(0xf0ecd8, null, 0.8), 0.09, 0.06, 0.6, 0, 0, 0, tray); // ...with a toe tag
    }
    function shockChair(x, z) {
      const c = Math.round(x / S), r = Math.round(z / S), g = grp(x, z, wallDir(c, r));
      add(B(0.6, 0.06, 0.55), M.wood, 0, 0.5, 0, 0, 0, 0, g); add(B(0.6, 0.85, 0.06), M.wood, 0, 0.95, -0.26, 0, 0, 0, g);
      for (const s of [-1, 1]) { add(B(0.06, 0.06, 0.55), M.wood, s * 0.3, 0.75, 0, 0, 0, 0, g); add(B(0.08, 0.025, 0.06), M.leather, s * 0.3, 0.79, 0.1, 0, 0, 0, g); }
      for (const [a, b] of [[-0.26, -0.24], [0.26, -0.24], [0.26, 0.24], [-0.26, 0.24]]) add(B(0.06, 0.5, 0.06), M.wood, a, 0.25, b, 0, 0, 0, g);
      add(B(0.62, 0.025, 0.08), M.leather, 0, 0.53, 0.05, 0, 0, 0, g); add(B(0.62, 0.03, 0.06), M.leather, 0, 1.1, -0.22, 0, 0, 0, g);
      add(SS.geo('hcap', () => new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), M.copper, 0, 1.42, -0.12, 0, 0, 0, g);
      add(C(0.01, 0.01, 0.5, 4), M.dark, 0, 1.72, -0.12, 0, 0, 0, g);
      const box = std(0xffffff, SS.surf('wood', 64, 64, (cx, s) => { cx.fillStyle = '#3a3428'; cx.fillRect(0, 0, s, s); for (let i = 0; i < 3; i++) { cx.fillStyle = '#e8e0c8'; cx.beginPath(); cx.arc(12 + i * 20, 20, 7, 0, 7); cx.fill(); cx.strokeStyle = '#a01010'; cx.beginPath(); cx.moveTo(12 + i * 20, 20); cx.lineTo(16 + i * 20, 15); cx.stroke(); } cx.fillStyle = '#a01010'; cx.fillRect(10, 40, 12, 12); cx.fillStyle = '#20a040'; cx.fillRect(30, 40, 12, 12); }), 0.5);
      add(B(0.5, 0.7, 0.4), box, 0.65, 0.35, -0.2, -0.4, 0, 0, g);
      for (let i = 0; i < 3; i++) add(C(0.008, 0.008, 1.0, 4), M.dark, 0.35, 1.0 - i * 0.05, -0.2, 0, 0, 1.1 + i * 0.2, g);
      pool(x, z, rand(0.6, 1.0));
    }
    function wheelchair(x, z) {
      const g = grp(x, z, rand(0, 6.28)), tipped = Math.random() < 0.25;
      if (tipped) { g.rotation.z = Math.PI / 2 - 0.1; g.position.y = 0.3; }
      for (const s of [-1, 1]) { add(SS.geo('hwheel', () => new THREE.TorusGeometry(0.3, 0.025, 6, 20)), M.dark, s * 0.3, 0.32, 0.05, Math.PI / 2, 0, 0, g); add(C(0.02, 0.02, 0.6, 4), M.steel, s * 0.25, 0.6, -0.18, 0, 0, 0, g); add(C(0.05, 0.05, 0.04, 8), M.dark, s * 0.2, 0.05, 0.4, 0, 0, Math.PI / 2, g); }
      add(B(0.48, 0.05, 0.45), M.leather, 0, 0.5, 0.05, 0, 0, 0, g); add(B(0.48, 0.45, 0.04), M.leather, 0, 0.78, -0.18, 0, 0, 0, g);
    }

    // ---------- place everything ----------
    for (let r = 0; r < game.rows; r++) for (let c = 0; c < game.cols; c++) {
      const ch = tile(c, r), x = c * S, z = r * S;
      if (ch === 'q') carcass(x, z);
      else if (ch === 't') (kind === 'abattoir' ? butcherTable : surgery)(x, z);
      else if (ch === 'o') (kind === 'abattoir' ? grinder : morgue)(x, z);
      else if (ch === 'u') drain(x, z);
      else if (ch === 'z') strips(c, r);
      else if (ch === 'y') bed(x, z);
      else if (ch === 'e') shockChair(x, z);
      else if (ch === 'r') wheelchair(x, z);
    }
    if (kind === 'abattoir') {
      rails();
      for (let i = 0; i < 14; i++) { const t = pick(game.floors); add(C(0.01, 0.01, rand(0.8, 2.0), 4), M.dark, t.c * S + rand(-0.8, 0.8), WALL_H - rand(0.4, 1.0), t.r * S + rand(-0.8, 0.8)); } // chains from the ceiling
      for (let i = 0; i < 10; i++) { const t = pick(game.floors); const m = add(LUMP, M.gore, t.c * S + rand(-0.8, 0.8), 0.04, t.r * S + rand(-0.8, 0.8), rand(0, 6)); m.scale.setScalar(rand(0.08, 0.16)); } // scraps on the floor
    } else {
      for (let i = 0; i < 8; i++) { const t = pick(game.floors); const m = add(B(rand(0.2, 0.5), 0.004, rand(0.2, 0.4)), std(0xe8e4d8, null, 0.9), t.c * S + rand(-0.7, 0.7), 0.01, t.r * S + rand(-0.7, 0.7), rand(0, 6)); m.castShadow = false; } // patient files on the floor
    }
    SS.mergeStatic(root, sc);
  };

  // raw meat: red with white fat marbling and a fibrous grain
  function meatTex() {
    return SS.tex(128, 128, (x, s) => {
      x.fillStyle = '#8a1a18'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 12; i++) blot(x, rand(0, s), rand(0, s), rand(10, 30), '160,40,40', 0.5);
      x.strokeStyle = 'rgba(240,220,200,0.6)'; for (let i = 0; i < 18; i++) { x.lineWidth = rand(1, 4); x.beginPath(); let px = rand(0, s), py = rand(0, s); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += rand(-12, 12); py += rand(-6, 6); x.lineTo(px, py); } x.stroke(); }
      x.strokeStyle = 'rgba(60,0,0,0.35)'; x.lineWidth = 1; for (let y = 0; y < s; y += 3) { x.beginPath(); x.moveTo(0, y); x.lineTo(s, y + rand(-2, 2)); x.stroke(); }
      noise(x, s, s, 600, 0.15);
    });
  }
})(window.SS);
