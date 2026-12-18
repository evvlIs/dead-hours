// DEAD HOURS — "Scarecrow Hollow": an original small farm under a huge orange harvest moon.
// A red barn with a gambrel roof and sliding doors you buy open, a white farmhouse with its lamp still lit, a corn maze
// behind a chained gate, pumpkin patches with jack-o'-lanterns flickering in them, round hay bales, a rusted tractor,
// a stone well, dead oaks (one with a tyre swing), split-rail fences, corn standing tall all round, a windmill and a silo
// out in the dark, leaves blowing across everything, and scarecrows whose heads slowly turn to watch you.
// Nothing here adds or removes a light while you play: the glow is emissive (the lanterns are the game's own lamps).
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, S = 2, WALL_H = 3.2, PI = Math.PI;
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const surf = (kind, w, h, draw) => SS.surf(kind, w, h, draw, { sat: 0.92, grade: [1, 1, 1], clean: 0.3 });
  const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  function box(parent, w, h, d, mat, x, y, z, ry = 0, shadow = true) {
    const m = new THREE.Mesh(SS.geo(`hbox${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  function cyl(parent, rt, rb, h, mat, x, y, z, seg = 10) {
    const m = new THREE.Mesh(SS.geo(`hcyl${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function stick(parent, mat, a, b, r0, r1, seg = 6) { // a round piece of wood from a to b (branches, posts, the tractor's pipes)
    const A = new V3(...a), B = new V3(...b), len = A.distanceTo(B);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, seg), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize());
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  const noise = (x, s, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const leaf = (x, px, py, r, rot, col) => { // a fallen leaf: a pointed oval with a stem line
    x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = col; x.beginPath(); x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * 0.7, r, 0); x.quadraticCurveTo(0, r * 0.7, -r, 0); x.fill();
    x.strokeStyle = 'rgba(40,20,8,0.5)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(-r * 1.2, 0); x.lineTo(r * 0.8, 0); x.stroke(); x.restore();
  };
  const LEAF = ['#c8641e', '#a83a18', '#d8902a', '#8a4a1e', '#b87a2a', '#6a3418'];

  // ---------------- textures ----------------
  const grassTex = () => surf('ground', 256, 256, (x, s) => { // dry autumn grass, dirt showing through, leaves everywhere
    x.fillStyle = '#4a4a28'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 22; i++) blot(x, rand(0, s), rand(0, s), rand(18, 60), pick(['84,74,40', '58,60,30', '96,80,44', '52,40,24']), 0.55);
    for (let i = 0; i < 2400; i++) { x.fillStyle = pick(['rgba(150,130,70,0.55)', 'rgba(80,84,40,0.55)', 'rgba(40,36,20,0.5)', 'rgba(170,150,90,0.4)']); x.fillRect(rand(0, s), rand(0, s), 1.2, rand(2, 6)); }
    for (let i = 0; i < 90; i++) leaf(x, rand(0, s), rand(0, s), rand(2.5, 4.5), rand(0, 6.3), pick(LEAF));
  });
  const dirtTex = () => surf('ground', 128, 128, (x, s) => { // a trodden farm track, wheel ruts and straw
    x.fillStyle = '#5a4630'; x.fillRect(0, 0, s, s); noise(x, s, 1600, 0.16);
    for (let i = 0; i < 8; i++) blot(x, rand(0, s), rand(0, s), rand(10, 26), pick(['40,30,18', '110,90,60']), 0.4);
    x.fillStyle = 'rgba(30,22,12,0.35)'; x.fillRect(s * 0.22, 0, 12, s); x.fillRect(s * 0.68, 0, 12, s);
    for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(${rand(190, 230) | 0},${rand(160, 190) | 0},90,0.6)`; x.lineWidth = 0.8; const px = rand(0, s), py = rand(0, s), a = rand(0, 6.3); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 6, py + Math.sin(a) * 6); x.stroke(); }
    for (let i = 0; i < 12; i++) leaf(x, rand(0, s), rand(0, s), rand(2, 3.5), rand(0, 6.3), pick(LEAF));
  });
  const plankTex = () => surf('wood', 128, 128, (x, s) => { // barn boards with straw blown across them
    for (let i = 0; i < 8; i++) { x.fillStyle = ['#5e4228', '#52381e', '#664a2c'][i % 3]; x.fillRect(0, i * 16, s, 16); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, i * 16, s, 1.5); x.fillRect(((i * 41) % 100) + 10, i * 16, 1.5, 16); }
    noise(x, s, 800, 0.12);
    for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(${rand(200, 240) | 0},${rand(170, 200) | 0},100,0.7)`; x.lineWidth = 0.9; const px = rand(0, s), py = rand(0, s), a = rand(0, 6.3); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 8, py + Math.sin(a) * 8); x.stroke(); }
  });
  // walls: kind 0 plain, 1 a feature (the barn's white X brace, the house's dark window), 2 a window lit from inside
  function barnWall(kind) {
    const draw = (x, s, glow) => {
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); }
      else {
        for (let i = 0; i < 12; i++) { const v = rand(-14, 14) | 0; x.fillStyle = `rgb(${140 + v},${36 + v / 3},${28 + v / 3})`; x.fillRect((i * s) / 12, 0, s / 12, s); x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect((i * s) / 12, 0, 1.5, s); }
        noise(x, s, 1400, 0.14);
        for (let i = 0; i < 5; i++) blot(x, rand(0, s), rand(0, s), rand(16, 40), '200,170,150', 0.18); // the paint gone chalky
        for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(s * 0.6, s), rand(20, 50), '30,18,10', 0.35);
        x.fillStyle = '#e8e2d4'; x.fillRect(0, 0, s, 9); x.fillRect(0, s * 0.9, s, 8); // white trim
        if (kind === 1) { // a white cross-braced panel, like the doors
          const m = 26; x.strokeStyle = '#e8e2d4'; x.lineWidth = 9; x.strokeRect(m, m + 6, s - m * 2, s * 0.78 - m);
          x.beginPath(); x.moveTo(m, m + 6); x.lineTo(s - m, s * 0.78 + 6); x.moveTo(s - m, m + 6); x.lineTo(m, s * 0.78 + 6); x.stroke();
        }
      }
      if (kind === 2) {
        const wx = s * 0.34, wy = s * 0.24, ww = s * 0.32, wh = s * 0.3;
        if (!glow) { x.fillStyle = '#e8e2d4'; x.fillRect(wx - 7, wy - 7, ww + 14, wh + 14); }
        const g = x.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, glow ? '#ffb050' : '#ffd890'); g.addColorStop(1, glow ? '#a04010' : '#c87030');
        x.fillStyle = g; x.fillRect(wx, wy, ww, wh); x.fillStyle = glow ? '#000' : '#3a1a10'; x.fillRect(wx + ww / 2 - 2, wy, 4, wh); x.fillRect(wx, wy + wh / 2 - 2, ww, 4);
      }
    };
    const map = surf('wood', 256, 256, (x, s) => draw(x, s, false));
    const em = kind === 2 ? SS.tex(256, 256, (x, s) => draw(x, s, true)) : null;
    return std(0xffffff, map, 0.85, em ? { emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0.85 } : undefined);
  }
  function houseWall(kind) {
    const draw = (x, s, glow) => {
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); }
      else {
        x.fillStyle = '#d8d2c2'; x.fillRect(0, 0, s, s);
        for (let y = 0; y < s * 0.9; y += 14) { x.fillStyle = 'rgba(0,0,0,0.24)'; x.fillRect(0, y + 11, s, 3); x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(0, y, s, 2); }
        noise(x, s, 900, 0.12);
        for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(110,96,80,0.55)'; x.fillRect(rand(0, s), rand(0, s * 0.85), rand(8, 30), rand(3, 9)); } // the paint peeling to grey wood
        for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(s * 0.5, s), rand(20, 50), '40,30,20', 0.35);
        x.fillStyle = '#3a3230'; x.fillRect(0, s * 0.9, s, s * 0.1);
      }
      if (kind) {
        const wx = s * 0.32, wy = s * 0.2, ww = s * 0.36, wh = s * 0.44;
        if (!glow) { x.fillStyle = '#2a3e2a'; x.fillRect(wx - 26, wy - 4, 20, wh + 8); x.fillRect(wx + ww + 6, wy - 4, 20, wh + 8); x.fillStyle = '#f0ece0'; x.fillRect(wx - 6, wy - 6, ww + 12, wh + 12); }
        const g = x.createLinearGradient(0, wy, 0, wy + wh);
        if (kind === 2) { g.addColorStop(0, '#ffd890'); g.addColorStop(1, '#c87030'); } else { g.addColorStop(0, glow ? '#000' : '#26303a'); g.addColorStop(1, glow ? '#000' : '#0a0e12'); }
        x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
        x.fillStyle = glow ? '#000' : '#f0ece0'; x.fillRect(wx + ww / 2 - 2, wy, 4, wh); x.fillRect(wx, wy + wh / 2 - 2, ww, 4);
        if (kind === 2 && !glow) { x.fillStyle = 'rgba(160,60,40,0.5)'; x.fillRect(wx, wy, ww * 0.2, wh); x.fillRect(wx + ww * 0.8, wy, ww * 0.2, wh); }
        if (kind === 2 && glow) { x.fillStyle = '#000'; x.beginPath(); x.ellipse(wx + ww * 0.62, wy + wh * 0.72, 9, 22, 0, 0, 7); x.fill(); x.beginPath(); x.arc(wx + ww * 0.62, wy + wh * 0.4, 8, 0, 7); x.fill(); } // somebody standing at the window
      }
    };
    const map = surf('plaster', 256, 256, (x, s) => draw(x, s, false));
    const em = kind === 2 ? SS.tex(256, 256, (x, s) => draw(x, s, true)) : null;
    return std(0xffffff, map, 0.8, em ? { emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0.9 } : undefined);
  }
  const tinTex = () => surf('roof', 128, 128, (x, s) => { // corrugated tin, rust coming through
    x.fillStyle = '#5a5654'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 8) { const g = x.createLinearGradient(i, 0, i + 8, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); x.fillStyle = g; x.fillRect(i, 0, 8, s); }
    for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(8, 26), pick(['140,60,20', '110,50,20', '90,40,16']), 0.55);
    noise(x, s, 500, 0.12);
  });
  const shingleTex = () => surf('roof', 128, 128, (x, s) => {
    x.fillStyle = '#2e2a2c'; x.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 12) for (let i = -1; i < 8; i++) { const v = rand(34, 62) | 0; x.fillStyle = `rgb(${v},${v - 4},${v - 2})`; x.fillRect(i * 18 + ((y / 12) % 2) * 9, y, 17, 11); }
    noise(x, s, 600, 0.2); for (let i = 0; i < 6; i++) leaf(x, rand(0, s), rand(0, s), rand(2.5, 4), rand(0, 6.3), pick(LEAF));
  });
  const strawTex = () => surf('fabric', 128, 128, (x, s) => {
    x.fillStyle = '#b8984a'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 700; i++) { x.strokeStyle = pick(['rgba(230,200,110,0.7)', 'rgba(150,120,50,0.6)', 'rgba(110,86,36,0.5)', 'rgba(240,220,150,0.5)']); x.lineWidth = rand(0.6, 1.4); const px = rand(0, s), py = rand(0, s), a = rand(-0.4, 0.4); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 12, py + Math.sin(a) * 12); x.stroke(); }
  });
  const pumpkinTex = (base, dark) => SS.tex(128, 64, (x, w, h) => { // ribs run round the sphere's u
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { const px = (i / 16) * w; const g = x.createLinearGradient(px - 4, 0, px + 4, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, dark); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - 4, 0, 8, h); }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,40,10,0.5)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,40,10,0.5)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,220,140,${Math.random() * 0.25})`; x.fillRect(rand(0, w), rand(0, h), 1, 1); }
  });
  const faceDraw = (x, w, h, fill) => { // a carved face centred on u = 0.25 (which faces +z)
    const cx = w * 0.25, cy = h * 0.5; x.fillStyle = fill;
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 7, cy - 6); x.lineTo(cx + s * 17, cy - 6); x.lineTo(cx + s * 12, cy - 16); x.fill(); }
    x.beginPath(); x.moveTo(cx - 3, cy + 1); x.lineTo(cx + 3, cy + 1); x.lineTo(cx, cy - 4); x.fill();
    x.beginPath(); x.moveTo(cx - 20, cy + 5);
    for (let i = 0; i <= 8; i++) x.lineTo(cx - 20 + i * 5, cy + 5 + (i % 2 ? 4 : 0) + Math.sin((i / 8) * PI) * 7);
    for (let i = 8; i >= 0; i--) x.lineTo(cx - 20 + i * 5, cy + 9 + Math.sin((i / 8) * PI) * 9 - (i % 2 ? 0 : 3));
    x.fill();
  };
  const cornTex = () => SS.tex(64, 256, (x, w, h) => { // one corn plant, gone dry: a stalk, arching leaves, a cob, the tassel
    const c = w / 2;
    x.strokeStyle = '#8a7a3a'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(c, h); x.lineTo(c + 1, 14); x.stroke();
    for (let i = 0; i < 9; i++) {
      const y = h - 28 - i * 24, s = i % 2 ? 1 : -1, len = 26 + Math.random() * 6;
      x.fillStyle = pick(['#a8984a', '#94863e', '#b8a458', '#7a7034', '#c0a860']);
      x.beginPath(); x.moveTo(c, y); x.quadraticCurveTo(c + s * len * 0.7, y - 22, c + s * len, y + 10 + Math.random() * 14); x.quadraticCurveTo(c + s * len * 0.6, y - 12, c, y + 7); x.fill();
    }
    x.fillStyle = '#c8a860'; x.beginPath(); x.ellipse(c + 6, h * 0.5, 4.5, 15, 0.25, 0, 7); x.fill();
    x.strokeStyle = '#d8b870'; x.lineWidth = 1.2; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(c + 1, 16); x.lineTo(c - 10 + i * 3.4, 2 + Math.random() * 4); x.stroke(); }
  });
  const signTex = (name, cost) => SS.tex(256, 80, (x, w, h) => {
    x.fillStyle = '#3a2614'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, i * 20, w, 1.5); } noise(x, w, 500, 0.15);
    x.fillStyle = '#efe6d0'; x.textAlign = 'center'; x.font = 'bold 26px Georgia, serif'; x.fillText(name.toUpperCase(), w / 2, 34);
    x.fillStyle = '#e8a040'; x.font = 'bold 22px Georgia, serif'; x.fillText(cost + ' POINTS', w / 2, 64);
  });
  // geometry: a ribbed pumpkin and three crossed planes for a corn plant
  const pumpkinGeo = () => SS.geo('hvPumpkin', () => {
    const g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 - 0.07 * Math.abs(Math.sin(a * 4)); p.setXYZ(i, x * f, y * 0.72 - (y > 0.9 ? 0.12 : 0), z * f); }
    g.computeVertexNormals(); g.translate(0, 0.72, 0); return g;
  });
  const cornGeo = () => SS.geo('hvCorn', () => {
    const parts = [0, 1, 2].map((k) => { const g = new THREE.PlaneGeometry(0.95, 2.7); g.translate(0, 1.35, 0); g.rotateY((k * PI) / 3); return g; });
    const out = new THREE.BufferGeometry(), pos = [], nor = [], uv = [];
    for (const g of parts) { const n = g.toNonIndexed(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); uv.push(...n.attributes.uv.array); }
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return out;
  });

  SS.buildHarvest = function (game) {
    const sc = game.scene, th = game.map.theme, cols = game.cols, rows = game.rows;
    const W = cols * S, D = rows * S, items = game.items;
    const T = { update: () => {} };
    const root = new THREE.Group(); // static props: merged into a few big meshes at the end
    game.camera.far = 900; game.camera.updateProjectionMatrix();
    const tile = (c, r) => game.tile(c, r);
    const doorAt = new Set(game.doors.map((d) => d.r * cols + d.c)); // paid gates are '#' until they open
    const SOLIDS = '#hjkg';
    const walk = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !SOLIDS.includes(tile(c, r));

    // ---------- ground ----------
    const gt = grassTex(); gt.repeat.set((cols + 40) / 3, (rows + 40) / 3);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W + 80, D + 80), std(0xffffff, gt, 0.95));
    ground.rotation.x = -PI / 2; ground.position.set(W / 2 - S / 2, 0, D / 2 - S / 2); ground.receiveShadow = true; sc.add(ground);
    const tilePlane = new THREE.PlaneGeometry(S, S).rotateX(-PI / 2);
    const dirt = [], boards = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (SOLIDS.includes(tile(c, r))) continue;
      const ft = game.floorType(c, r);
      if (ft === '-') dirt.push(M4(c * S, 0.012, r * S, (Math.floor(Math.random() * 4) * PI) / 2));
      if (ft === ',') boards.push(M4(c * S, 0.012, r * S));
    }
    game.instanced(tilePlane, std(0xffffff, dirtTex(), 0.95), dirt, false);
    game.instanced(tilePlane, std(0xffffff, plankTex(), 0.85), boards, false);

    // ---------- buildings: the barn (gambrel roof, tin) and the farmhouse (gable, shingles) ----------
    function roof(x0, x1, z0, z1, y0, prof, capMat, sideMat, over) {
      const along = x1 - x0 >= z1 - z0, H = (along ? z1 - z0 : x1 - x0) / 2 + over, len = (along ? x1 - x0 : z1 - z0) + over * 1.2;
      const sh = new THREE.Shape(); prof(H).forEach(([b, y], i) => (i ? sh.lineTo(b, y) : sh.moveTo(b, y)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); if (along) g.rotateY(PI / 2);
      const m = new THREE.Mesh(g, [capMat, sideMat]); m.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; sc.add(m);
      return { along, H, len };
    }
    const BLD = {
      h: { wall: barnWall, roof: tinTex, prof: (H) => [[-H, 0], [-H * 0.66, 1.35], [0, 2.3], [H * 0.66, 1.35], [H, 0], [H - 0.12, -0.12], [-H + 0.12, -0.12]], cap: () => barnWall(0) },
      k: { wall: houseWall, roof: shingleTex, prof: (H) => [[-H, 0], [0, 1.9], [H, 0], [H - 0.1, -0.1], [-H + 0.1, -0.1]], cap: () => houseWall(0) },
    };
    const bbox = {};
    for (const ch of Object.keys(BLD)) {
      const tiles = items.filter((it) => it.ch === ch);
      if (!tiles.length) continue;
      const variants = [[], [], []];
      for (const it of tiles) {
        const outside = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => walk(it.c + dc, it.r + dr) && game.floorType(it.c + dc, it.r + dr) !== ',');
        variants[outside ? (Math.random() < 0.4 ? 0 : Math.random() < 0.55 ? 1 : 2) : 0].push(M4(it.c * S, 0, it.r * S));
      }
      const wg = new THREE.BoxGeometry(S, WALL_H, S).translate(0, WALL_H / 2, 0);
      variants.forEach((list, v) => game.instanced(wg, BLD[ch].wall(v), list));
      const c0 = Math.min(...tiles.map((t) => t.c)), c1 = Math.max(...tiles.map((t) => t.c)), r0 = Math.min(...tiles.map((t) => t.r)), r1 = Math.max(...tiles.map((t) => t.r));
      const x0 = c0 * S - S / 2, x1 = c1 * S + S / 2, z0 = r0 * S - S / 2, z1 = r1 * S + S / 2;
      const rt = BLD[ch].roof(); rt.repeat.set(0.35, 0.35);
      const capM = BLD[ch].cap(); capM.map.repeat.set(0.25, 0.25);
      bbox[ch] = { x0, x1, z0, z1, R: roof(x0, x1, z0, z1, WALL_H - 0.02, BLD[ch].prof, capM, std(0xffffff, rt, 0.7, { side: THREE.DoubleSide }), 0.5) };
    }
    if (bbox.h) { // the hay-loft door up in the barn's gable, a light on behind it
      const b = bbox.h, loft = new THREE.Mesh(SS.geo('hvLoft', () => new THREE.PlaneGeometry(1.3, 1.1)), new THREE.MeshBasicMaterial({ color: 0xff9a3a, side: THREE.DoubleSide }));
      const trim = std(0xe8e2d4, null, 0.8);
      if (b.R.along) { loft.position.set(b.x0 - 0.52, WALL_H + 0.85, (b.z0 + b.z1) / 2); loft.rotation.y = PI / 2; }
      else { loft.position.set((b.x0 + b.x1) / 2, WALL_H + 0.85, b.z0 - 0.52); }
      sc.add(loft);
      for (const [w, h, dx, dy] of [[1.5, 0.1, 0, 0.6], [1.5, 0.1, 0, -0.6], [0.1, 1.3, 0.7, 0], [0.1, 1.3, -0.7, 0], [0.08, 1.5, 0, 0]]) {
        const t = new THREE.Mesh(SS.geo(`hvTrim${w}_${h}`, () => new THREE.BoxGeometry(w, h, 0.06)), trim); t.position.copy(loft.position); t.rotation.copy(loft.rotation);
        if (b.R.along) { t.position.z += dx; t.position.x -= 0.04; } else { t.position.x += dx; t.position.z -= 0.04; } t.position.y += dy; if (w === 0.08) t.rotation.z = 0.86; sc.add(t);
      }
    }
    const ceil = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (game.interior[r * cols + c]) ceil.push(M4(c * S, WALL_H - 0.01, r * S, 0, 1, 1, 1, PI));
    game.instanced(tilePlane, std(0x3a2a1c, null, 0.95), ceil, false);

    // ---------- the corn: the maze walls, the edge of the farm, and fields of it out to the dark ----------
    const cornM = std(0xffffff, cornTex(), 0.9, { alphaTest: 0.45, side: THREE.DoubleSide });
    const cornIn = [], cornOut = [];
    const plant = (list, x, z, h = 1) => list.push(M4(x, 0, z, rand(0, 6.28), rand(0.85, 1.1), h * rand(0.85, 1.12), rand(0.85, 1.1)));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = tile(c, r); if (ch !== 'g' && ch !== '#') continue; if (doorAt.has(r * cols + c)) continue;
      const edge = ch === '#';
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        if (!edge && i === 1 && j === 1 && Math.random() < 0.5) continue;
        const x = c * S - 0.66 + i * 0.66 + rand(-0.15, 0.15), z = r * S - 0.66 + j * 0.66 + rand(-0.15, 0.15);
        if (edge) { // behind the fence only: keep a strip clear on the farm's side
          const inX = c === 0 ? x < -0.35 : c === cols - 1 ? x > c * S + 0.35 : true, inZ = r === 0 ? z < -0.35 : r === rows - 1 ? z > r * S + 0.35 : true;
          if (!(inX && inZ)) continue;
        }
        plant(cornIn, x, z);
      }
    }
    const step = SS.mobile ? 1.05 : 0.78, ring = SS.mobile ? 9 : 14;
    const windAt = new V3(W + 9, 0, D * 0.3), siloAt = new V3(-8, 0, 7);
    for (let x = -S / 2 - ring; x < W - S / 2 + ring; x += step) for (let z = -S / 2 - ring; z < D - S / 2 + ring; z += step) {
      if (x > -S / 2 - 0.2 && x < W - S / 2 + 0.2 && z > -S / 2 - 0.2 && z < D - S / 2 + 0.2) continue;
      const px = x + rand(-0.25, 0.25), pz = z + rand(-0.25, 0.25);
      if (Math.hypot(px - windAt.x, pz - windAt.z) < 4.5 || Math.hypot(px - siloAt.x, pz - siloAt.z) < 4.2) continue;
      plant(cornOut, px, pz, 1.05);
    }
    const ci = game.instanced(cornGeo(), cornM, cornIn); if (ci) ci.userData.noCollide = true;
    const co = game.instanced(cornGeo(), cornM, cornOut, false); if (co) co.userData.noCollide = true;

    // ---------- the fence along the edge: split rails, posts every two metres ----------
    const posts = [], rails = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (tile(c, r) !== '#' || doorAt.has(r * cols + c)) continue;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!walk(c + dc, r + dr)) continue;
        const ex = c * S + dc * (S / 2 - 0.1), ez = r * S + dr * (S / 2 - 0.1), along = dc === 0;
        posts.push(M4(ex + (along ? -S / 2 : 0), 0.65, ez + (along ? 0 : -S / 2), rand(0, 3), 1, 1, 1, rand(-0.05, 0.05), rand(-0.05, 0.05)));
        for (const y of [0.45, 0.85, 1.2]) rails.push(M4(ex, y + rand(-0.04, 0.04), ez, along ? PI / 2 : 0, 1, 1, 1, rand(-0.03, 0.03), rand(-0.03, 0.03)));
      }
    }
    const fenceWood = std(0x5a4a36, null, 0.95);
    game.instanced(SS.geo('hvPostG', () => new THREE.CylinderGeometry(0.07, 0.09, 1.3, 6)), fenceWood, posts);
    game.instanced(SS.geo('hvRail', () => new THREE.BoxGeometry(0.08, 0.1, S + 0.1)), fenceWood, rails);

    // ---------- props ----------
    const pumpMats = [['#d8701a', 'rgba(110,40,0,0.55)'], ['#e88a26', 'rgba(130,50,0,0.5)'], ['#c85a14', 'rgba(90,30,0,0.6)'], ['#e8dcc0', 'rgba(120,110,80,0.45)']].map(([b, d]) => std(0xffffff, pumpkinTex(b, d), 0.6));
    const jackMap = SS.tex(128, 64, (x, w, h) => { x.drawImage(pumpkinTex('#d8701a', 'rgba(110,40,0,0.55)').image, 0, 0); faceDraw(x, w, h, '#ffcc60'); });
    const jackEm = SS.tex(128, 64, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); faceDraw(x, w, h, '#ffffff'); });
    const jackMats = [0, 1].map(() => std(0xffffff, jackMap, 0.6, { emissive: 0xffa040, emissiveMap: jackEm, emissiveIntensity: 1.4 }));
    const stemM = std(0x4a5a26, null, 0.9), wood = std(0x5a4228, null, 0.95), darkWood = std(0x3a2a1c, null, 0.95), iron = std(0x2a2624, null, 0.55, { metalness: 0.6 });
    const rust = std(0x7a3a1a, null, 0.75, { metalness: 0.3 }), tractorRed = std(0x8a1e14, null, 0.6, { metalness: 0.2 }), tyre = std(0x161412, null, 0.9);
    const strawM = std(0xffffff, strawTex(), 0.95), stone = std(0x6a6660, null, 0.95), burlap = std(0xb89a6a, null, 0.95), crow = std(0x0a0a0c, null, 0.5);
    const jacks = [];
    function pumpkin(parent, x, z, r, ry = rand(0, 6.28), jack = false) {
      const m = new THREE.Mesh(pumpkinGeo(), jack ? jackMats[jacks.length % 2] : pick(pumpMats.slice(0, Math.random() < 0.15 ? 4 : 3)));
      m.position.set(x, 0, z); m.scale.set(r, r * rand(0.85, 1.05), r); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; parent.add(m);
      const st = cyl(parent, 0.03 * r * 3, 0.05 * r * 3, 0.22 * r * 2, stemM, x, r * 1.44 + 0.05 * r * 2, z, 5); st.rotation.z = rand(-0.4, 0.4);
      if (jack) jacks.push(m);
      return m;
    }
    function patch(x, z) { // a heap of pumpkins, one carved and lit
      const n = 3 + Math.floor(rand(0, 3));
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rand(-0.3, 0.3), d = i ? rand(0.35, 0.6) : 0; pumpkin(root, x + Math.cos(a) * d, z + Math.sin(a) * d, i ? rand(0.18, 0.27) : 0.34, rand(0, 6.28), false); }
      pumpkin(sc, x + rand(-0.3, 0.3), z + rand(0.35, 0.55), 0.26, rand(-0.6, 0.6), true);
    }
    function bales(x, z) { // two round bales, sometimes a third on top
      const ry = rand(0, 6.28), c = Math.cos(ry), s = Math.sin(ry);
      for (const o of [-0.45, 0.45]) { const b = cyl(root, 0.56, 0.56, 0.9, strawM, x + c * o * 1.0, 0.56, z - s * o * 1.0, 16); b.rotation.set(0, ry, PI / 2); }
      if (Math.random() < 0.5) { const b = cyl(root, 0.5, 0.5, 0.85, strawM, x, 1.4, z, 16); b.rotation.set(0, ry + PI / 2, PI / 2); }
    }
    function oak(x, z, swing) { // a dead oak, its branches crooked and bare
      const bark = std(0x2e241c, null, 1);
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
      stick(g, bark, [0, 0, 0], [0.1, 2.4, 0.05], 0.34, 0.22, 8);
      const limbs = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.28 + rand(-0.3, 0.3), y0 = rand(1.7, 2.4), L = rand(1.4, 2.4), end = [Math.cos(a) * L, y0 + rand(0.6, 1.6), Math.sin(a) * L];
        stick(g, bark, [0.08, y0, 0.03], end, 0.16, 0.07, 6); limbs.push(end);
        for (let k = 0; k < 2; k++) { const e2 = [end[0] + rand(-0.8, 0.8), end[1] + rand(0.2, 0.9), end[2] + rand(-0.8, 0.8)]; stick(g, bark, end, e2, 0.07, 0.025, 5); }
      }
      if (swing) { // a tyre on a rope from the lowest branch
        const L = limbs.sort((a, b) => a[1] - b[1])[0], px = L[0] * 0.6, pz = L[2] * 0.6, py = 2.3 + (L[1] - 2.3) * 0.6;
        stick(g, std(0x8a7a5a, null, 1), [px, py, pz], [px, 0.95, pz], 0.012, 0.012, 4);
        const t = new THREE.Mesh(SS.geo('hvTyre', () => new THREE.TorusGeometry(0.32, 0.11, 8, 18)), tyre); t.position.set(px, 0.62, pz); g.add(t);
      }
    }
    function well(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; const b = box(g, 0.42, 0.3, 0.26, stone, Math.cos(a) * 0.62, 0.15, Math.sin(a) * 0.62, -a); const b2 = box(g, 0.42, 0.3, 0.26, stone, Math.cos(a + 0.22) * 0.62, 0.45, Math.sin(a + 0.22) * 0.62, -a - 0.22); b.rotation.y = -a + PI / 2; b2.rotation.y = -a - 0.22 + PI / 2; }
      const water = new THREE.Mesh(SS.geo('hvWellW', () => new THREE.CircleGeometry(0.52, 16).rotateX(-PI / 2)), std(0x05080a, null, 0.05, { metalness: 0.4 })); water.position.y = 0.35; g.add(water);
      for (const s of [-1, 1]) box(g, 0.1, 1.7, 0.1, wood, s * 0.66, 0.85 + 0.3, 0);
      const ax = box(g, 1.5, 0.08, 0.08, wood, 0, 1.75, 0);
      for (const s of [-1, 1]) { const r = box(g, 1.1, 0.05, 1.7, darkWood, s * 0.4, 2.2, 0); r.rotation.z = -s * 0.62; }
      stick(g, std(0x8a7a5a, null, 1), [0, 1.75, 0], [0, 1.05, 0], 0.01, 0.01, 4);
      cyl(g, 0.12, 0.1, 0.22, darkWood, 0, 0.95, 0, 8); ax.castShadow = true;
    }
    function tractor(x, z, ry) { // an old tractor, rusted through, the paint long gone, one tyre flat
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
      box(g, 0.9, 0.7, 2.0, tractorRed, 0, 0.85, 0.35); box(g, 0.75, 0.55, 1.0, rust, 0, 1.1, 0.95); box(g, 1.0, 0.12, 2.4, iron, 0, 0.5, 0.2);
      for (let i = 0; i < 5; i++) box(g, 0.78, 0.04, 0.04, iron, 0, 0.95 + i * 0.08, 1.46, 0, false); // the grille
      stick(g, iron, [0.25, 1.3, 0.9], [0.25, 2.1, 0.9], 0.05, 0.045, 8);
      box(g, 0.5, 0.08, 0.45, iron, 0, 1.35, -0.55); box(g, 0.5, 0.45, 0.08, iron, 0, 1.55, -0.8);
      stick(g, iron, [0, 1.1, -0.1], [0, 1.6, 0.25], 0.025, 0.025, 6);
      const steer = new THREE.Mesh(SS.geo('hvSteer', () => new THREE.TorusGeometry(0.2, 0.025, 6, 14)), iron); steer.position.set(0, 1.65, 0.28); steer.rotation.x = -1.1; g.add(steer);
      for (const s of [-1, 1]) {
        const rw = cyl(g, 0.68, 0.68, 0.34, tyre, s * 0.72, 0.68, -0.45, 16); rw.rotation.z = PI / 2;
        const hub = cyl(g, 0.3, 0.3, 0.36, rust, s * 0.72, 0.68, -0.45, 10); hub.rotation.z = PI / 2;
        const fw = cyl(g, 0.38, 0.38, 0.22, tyre, s * 0.5, s > 0 ? 0.32 : 0.38, 1.25, 14); fw.rotation.z = PI / 2;
        if (s > 0) fw.scale.set(1, 1, 0.84);
      }
    }
    const heads = [];
    function scarecrow(x, z) { // on a post: a sack for a head, a stitched grin, a straw hat; a crow on the arm
      const ry = rand(0, 6.28), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
      const plaid = std(0xffffff, SS.tex(64, 64, (c, s) => { c.fillStyle = pick(['#6a1a14', '#2a3a5a', '#4a5a2a']); c.fillRect(0, 0, s, s); c.fillStyle = 'rgba(0,0,0,0.4)'; for (let i = 0; i < s; i += 16) { c.fillRect(i, 0, 5, s); c.fillRect(0, i, s, 5); } c.fillStyle = 'rgba(255,230,180,0.25)'; for (let i = 8; i < s; i += 16) { c.fillRect(i, 0, 2, s); c.fillRect(0, i, s, 2); } }), 0.95);
      stick(g, darkWood, [0, 0, 0], [0, 2.3, 0], 0.07, 0.06, 6); box(g, 1.9, 0.09, 0.09, darkWood, 0, 1.75, 0);
      box(g, 0.55, 0.75, 0.3, plaid, 0, 1.45, 0); box(g, 1.5, 0.24, 0.26, plaid, 0, 1.73, 0);
      box(g, 0.58, 0.3, 0.32, std(0x3a4a6a, null, 0.95), 0, 1.0, 0);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) { const t = stick(g, strawM, [s * 0.75, 1.73, 0], [s * (0.95 + rand(0, 0.12)), 1.73 + rand(-0.2, 0.2), rand(-0.15, 0.15)], 0.025, 0.006, 4); t.castShadow = false; }
        for (let i = 0; i < 3; i++) { const t = stick(g, strawM, [s * 0.12, 0.88, 0], [s * 0.12 + rand(-0.1, 0.1), 0.6 + rand(0, 0.1), rand(-0.1, 0.1)], 0.025, 0.006, 4); t.castShadow = false; }
      }
      // the crow on the left arm
      const cx = -0.6, cy = 1.88; const cb = new THREE.Mesh(SS.geo('hvCrowB', () => new THREE.SphereGeometry(0.1, 8, 6).scale(0.8, 0.85, 1.4)), crow); cb.position.set(cx, cy, 0); g.add(cb);
      const ch = new THREE.Mesh(SS.geo('hvCrowH', () => new THREE.SphereGeometry(0.065, 8, 6)), crow); ch.position.set(cx, cy + 0.1, 0.12); g.add(ch);
      const bk = new THREE.Mesh(SS.geo('hvCrowK', () => new THREE.ConeGeometry(0.025, 0.09, 5).rotateX(PI / 2)), std(0x2a2620, null, 0.5)); bk.position.set(cx, cy + 0.09, 0.21); g.add(bk);
      const tail = box(g, 0.08, 0.02, 0.18, crow, cx, cy - 0.02, -0.18); tail.rotation.x = -0.4;
      // the head turns, so it lives outside the merged statics
      const hd = new THREE.Group(); hd.position.set(x, 2.08, z); hd.rotation.y = ry; sc.add(hd);
      const sack = new THREE.Mesh(SS.geo('hvSack', () => { const gg = new THREE.SphereGeometry(0.24, 14, 10), p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * 1.12 + (y < -0.1 ? 0 : Math.random() * 0.01)); } gg.computeVertexNormals(); return gg; }),
        std(0xffffff, SS.tex(128, 64, (c, w, h) => { c.fillStyle = '#b89a6a'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 3) { c.fillStyle = 'rgba(80,60,30,0.25)'; c.fillRect(i, 0, 1, h); } for (let i = 0; i < h; i += 3) { c.fillStyle = 'rgba(80,60,30,0.2)'; c.fillRect(0, i, w, 1); } const cx2 = w * 0.25; c.fillStyle = '#120a06'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx2 + s * 5, 24); c.lineTo(cx2 + s * 15, 22); c.lineTo(cx2 + s * 10, 30); c.fill(); } c.strokeStyle = '#120a06'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx2 - 16, 38); c.quadraticCurveTo(cx2, 48, cx2 + 16, 38); c.stroke(); for (let i = 0; i < 9; i++) { const px = cx2 - 14 + i * 3.5; c.beginPath(); c.moveTo(px, 38 + Math.sin((i / 8) * PI) * 4.5); c.lineTo(px, 44 + Math.sin((i / 8) * PI) * 4.5); c.stroke(); } }), 0.95,
          { emissive: 0xff7a20, emissiveIntensity: 1.2, emissiveMap: SS.tex(128, 64, (c, w) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, 64); const cx2 = w * 0.25; c.fillStyle = '#ffffff'; for (const s of [-1, 1]) { c.beginPath(); c.arc(cx2 + s * 10, 26, 2.2, 0, 7); c.fill(); } }) }));
      sack.castShadow = true; hd.add(sack);
      const hatM = std(0xc8a460, null, 0.95);
      const brim = new THREE.Mesh(SS.geo('hvBrim', () => new THREE.CylinderGeometry(0.42, 0.44, 0.03, 18)), hatM); brim.position.y = 0.18; brim.rotation.set(0.08, 0, -0.1); brim.castShadow = true; hd.add(brim);
      const crown = new THREE.Mesh(SS.geo('hvCrown', () => new THREE.CylinderGeometry(0.17, 0.22, 0.24, 14)), hatM); crown.position.y = 0.3; crown.rotation.copy(brim.rotation); hd.add(crown);
      const band = new THREE.Mesh(SS.geo('hvBand', () => new THREE.CylinderGeometry(0.222, 0.222, 0.05, 14, 1, true)), std(0x3a1a14, null, 0.9)); band.position.y = 0.22; band.rotation.copy(brim.rotation); hd.add(band);
      for (let i = 0; i < 6; i++) { const t = stick(hd, strawM, [rand(-0.15, 0.15), -0.2, rand(-0.12, 0.1)], [rand(-0.25, 0.25), -0.42, rand(-0.2, 0.15)], 0.02, 0.005, 4); t.castShadow = false; }
      heads.push({ hd, yaw: ry, base: ry, x, z, ph: rand(0, 6) });
    }
    const near = (c, r, chs) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => chs.includes(tile(c + dc, r + dr)));
    let swings = 0;
    for (const it of items) {
      const x = it.c * S, z = it.r * S;
      if (it.ch === 'T') oak(x + rand(-0.1, 0.1), z + rand(-0.1, 0.1), !swings++);
      else if (it.ch === 'L') game.addLamp(x, z, th, game.interior[it.r * cols + it.c] === 1);
      else if (it.ch === 'x') patch(x, z);
      else if (it.ch === 'b') bales(x, z);
      else if (it.ch === 'c' && tile(it.c + 1, it.r) === 'c') tractor(x + S / 2, z, PI / 2 + rand(-0.25, 0.25));
      else if (it.ch === 'c' && tile(it.c, it.r + 1) === 'c') tractor(x, z + S / 2, rand(-0.25, 0.25));
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { // (the game's item list leaves these two out)
      if (tile(c, r) === 'y') scarecrow(c * S, r * S); else if (tile(c, r) === 'o') well(c * S, r * S);
    }
    // small pumpkins and loose straw scattered over the open ground (under knee height: they never block you)
    const small = [[], [], []], loose = [];
    for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
      const ch = tile(c, r);
      if (ch !== '.' || near(c, r, 'PFH?GLO') || game.floorType(c, r) !== '.') continue;
      if (Math.random() < 0.22) small[Math.floor(rand(0, 3))].push(M4(c * S + rand(-0.7, 0.7), 0, r * S + rand(-0.7, 0.7), rand(0, 6.28), rand(0.11, 0.17), rand(0.1, 0.16), rand(0.11, 0.17)));
      if (Math.random() < 0.15) loose.push(M4(c * S + rand(-0.6, 0.6), 0.02, r * S + rand(-0.6, 0.6), rand(0, 6.28), rand(0.6, 1.2), 1, rand(0.6, 1.2)));
    }
    small.forEach((list, i) => { const m = game.instanced(pumpkinGeo(), pumpMats[i], list); if (m) m.userData.noCollide = true; });
    const lm = game.instanced(SS.geo('hvLoose', () => new THREE.CircleGeometry(0.5, 9).rotateX(-PI / 2)), std(0xffffff, strawTex(), 0.95, { transparent: true, opacity: 0.85, depthWrite: false }), loose, false);
    if (lm) lm.userData.noCollide = true;

    // ---------- the paid ways in: sliding barn doors, and a chained farm gate into the corn ----------
    const gates = {}, red = std(0x8a2418, null, 0.8), white = std(0xe8e2d4, null, 0.8);
    for (const d of game.doors) {
      const solidT = (c, r) => SOLIDS.includes(tile(c, r)) && !doorAt.has(r * cols + c);
      const alongX = solidT(d.c - 1, d.r) || solidT(d.c + 1, d.r), barn = near(d.c, d.r, 'h');
      const g = new THREE.Group(); g.position.set(d.c * S, 0, d.r * S); g.rotation.y = alongX ? 0 : PI / 2; sc.add(g);
      const leaves = [];
      if (barn) {
        for (const s of [-1, 1]) {
          const l = new THREE.Group(); l.position.set(s * 0.5, 0, 0.12); g.add(l);
          box(l, 0.98, 2.7, 0.1, red, 0, 1.35, 0);
          for (const [w, h, y] of [[0.98, 0.1, 0.05], [0.98, 0.1, 2.65], [0.1, 2.7, 1.35]]) box(l, w, h, 0.12, white, s * (w === 0.1 ? 0.44 : 0), y, 0.01);
          const br = box(l, 0.09, 2.9, 0.12, white, 0, 1.35, 0.02); br.rotation.z = s * 0.34;
          leaves.push(l);
        }
        box(g, 2.6, 0.1, 0.1, iron, 0, 2.82, 0.2); // the rail it slides on
      } else {
        for (const s of [-1, 1]) {
          const hinge = new THREE.Group(); hinge.position.set(s * 0.96, 0, 0); g.add(hinge);
          for (const y of [0.3, 0.62, 0.94, 1.26]) box(hinge, 0.92, 0.1, 0.06, wood, -s * 0.47, y, 0);
          box(hinge, 0.09, 1.4, 0.07, wood, -s * 0.06, 0.72, 0.01); box(hinge, 0.09, 1.4, 0.07, wood, -s * 0.88, 0.72, 0.01);
          const br = box(hinge, 0.08, 1.25, 0.06, wood, -s * 0.47, 0.78, 0.03); br.rotation.z = s * 0.95;
          leaves.push(hinge);
        }
        for (const s of [-1, 1]) cyl(g, 0.09, 0.1, 1.9, darkWood, s * 1.02, 0.95, 0, 7);
      }
      const chain = box(g, barn ? 1.0 : 0.5, 0.035, 0.035, iron, 0, barn ? 1.3 : 0.8, barn ? 0.2 : 0.06); chain.rotation.z = 0.05;
      const lock = box(g, 0.13, 0.16, 0.07, std(0x8a7a3a, null, 0.4, { metalness: 0.7 }), 0, barn ? 1.22 : 0.72, barn ? 0.24 : 0.1);
      const sign = new THREE.Mesh(SS.geo('hvSign', () => new THREE.PlaneGeometry(1.7, 0.53)), new THREE.MeshBasicMaterial({ map: signTex(d.name, d.cost), side: THREE.DoubleSide, color: 0xd8c8b0 }));
      sign.position.set(0, barn ? 3.05 : 2.15, barn ? 0.26 : 0); g.add(sign);
      gates[d.i] = { leaves, chain, lock, barn, t: -1 };
    }
    T.openDoor = (d) => { const m = gates[d.i]; if (!m) return; m.t = 0; if (SS.WorldFx) SS.WorldFx.drop(game, [m.chain, m.lock], { x: d.c * 2, z: d.r * 2 }); m.chain.visible = m.lock.visible = false; };

    SS.mergeStatic(root, sc);

    // ---------- out in the dark: a windmill, a silo, a low line of trees on the horizon ----------
    const mill = new THREE.Group(); mill.position.copy(windAt); sc.add(mill);
    const millM = std(0x4a4440, null, 0.6, { metalness: 0.5 });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) stick(mill, millM, [a * 1.3, 0, b * 1.3], [a * 0.3, 11, b * 0.3], 0.07, 0.05, 5);
    for (let i = 1; i < 5; i++) { const y = i * 2.3, w = 1.3 - (y / 11) * 1.0; for (const [ax, az, bx, bz] of [[-w, -w, w, -w], [w, -w, w, w], [w, w, -w, w], [-w, w, -w, -w]]) stick(mill, millM, [ax, y, az], [bx, y, bz], 0.03, 0.03, 4); }
    const hub = new THREE.Group(); hub.position.set(0, 11.4, 0.5); mill.add(hub);
    for (let i = 0; i < 14; i++) { const bl = box(hub, 0.34, 2.6, 0.03, millM, 0, 0, 0, 0, true); bl.geometry = SS.geo('hvBlade', () => new THREE.BoxGeometry(0.34, 2.6, 0.03).translate(0, 1.8, 0)); bl.rotation.z = (i / 14) * 6.28; bl.rotation.y = 0.3; }
    cyl(mill, 0.3, 0.3, 0.6, millM, 0, 11.4, 0.2, 8).rotation.x = PI / 2;
    const vane = box(mill, 0.05, 1.3, 2.4, millM, 0, 11.4, -1.6);
    mill.rotation.y = Math.atan2(W / 2 - windAt.x, D / 2 - windAt.z) + 0.5; vane.castShadow = true;
    const silo = new THREE.Group(); silo.position.copy(siloAt); sc.add(silo);
    const siloT = tinTex(); siloT.repeat.set(3, 2);
    cyl(silo, 2.4, 2.4, 10, std(0xffffff, siloT, 0.6, { metalness: 0.3 }), 0, 5, 0, 24);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.45, 24, 10, 0, PI * 2, 0, PI / 2), std(0x6a6460, null, 0.5, { metalness: 0.5 })); dome.position.y = 10; dome.castShadow = true; silo.add(dome);
    for (let i = 0; i < 18; i++) box(silo, 0.5, 0.04, 0.04, iron, 0, 0.6 + i * 0.52, 2.45, 0, false);
    for (const s of [-1, 1]) box(silo, 0.04, 9.4, 0.04, iron, s * 0.25, 5.05, 2.45, 0, false);
    const tpos = [], seg = 160, R = 300;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * PI * 2, a1 = ((i + 1) / seg) * PI * 2, h0 = 10 + Math.abs(Math.sin(i * 1.7)) * 8 + Math.sin(i * 0.3) * 4, h1 = 10 + Math.abs(Math.sin((i + 1) * 1.7)) * 8 + Math.sin((i + 1) * 0.3) * 4;
      const p = (a, h) => [W / 2 + Math.cos(a) * R, h, D / 2 + Math.sin(a) * R];
      tpos.push(...p(a0, -6), ...p(a1, -6), ...p(a1, h1), ...p(a0, -6), ...p(a1, h1), ...p(a0, h0));
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tpos, 3));
    sc.add(new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0x07060a, fog: false, side: THREE.DoubleSide })));

    // ---------- light: the harvest moon, low and orange, and a cold blue night everywhere else ----------
    const moonDir = new V3(-0.55, 0.34, -0.76).normalize(); // (js/skies.js puts the moon there too)
    game.hemi.color.setHex(0x6a6a9a); game.hemi.groundColor.setHex(0x1e140c);
    const moonL = new THREE.DirectionalLight(0xffb070, 1.05);
    moonL.position.copy(moonDir).multiplyScalar(60).add(new V3(W / 2, 8, D / 2)); moonL.target.position.set(W / 2, 0, D / 2);
    moonL.castShadow = SS.settings().shadows;
    const sh = moonL.shadow; sh.mapSize.setScalar(Math.min(2048, SS.qual().shadowSize * 2)); sh.bias = -0.0008;
    sh.camera.left = -W * 0.75; sh.camera.right = W * 0.75; sh.camera.top = D * 0.95; sh.camera.bottom = -D * 0.95; sh.camera.near = 1; sh.camera.far = 160;
    sc.add(moonL, moonL.target); game.sunLight = moonL;

    // ---------- leaves blowing across the farm, round the camera ----------
    const N = SS.mobile ? 220 : 650, lp = new Float32Array(N * 3), lc = new Float32Array(N * 3), drift = [];
    const LC = [0xc8641e, 0xa83a18, 0xd8902a, 0x8a4a1e, 0xe0b040].map((c) => new THREE.Color(c));
    for (let i = 0; i < N; i++) { lp[i * 3] = rand(-18, 18); lp[i * 3 + 1] = rand(0, 9); lp[i * 3 + 2] = rand(-18, 18); drift.push(rand(0, 6.28)); const c = pick(LC); lc[i * 3] = c.r; lc[i * 3 + 1] = c.g; lc[i * 3 + 2] = c.b; }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    const leafTex = SS.tex(32, 32, (x, s) => leaf(x, s / 2, s / 2, s * 0.4, 0.7, '#ffffff'));
    const leafPts = new THREE.Points(lg, new THREE.PointsMaterial({ map: leafTex, vertexColors: true, size: 0.17, transparent: true, alphaTest: 0.3, depthWrite: false }));
    leafPts.frustumCulled = false; sc.add(leafPts);

    let clock = 0; const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    T.update = (dt) => {
      clock += dt;
      const cam = game.camera.position;
      leafPts.position.set(Math.floor(cam.x / 36) * 36, 0, Math.floor(cam.z / 36) * 36);
      const gust = 0.6 + Math.max(0, Math.sin(clock * 0.35)) * 1.6;
      for (let i = 0; i < N; i++) {
        let y = lp[i * 3 + 1] - dt * (0.35 + Math.sin(drift[i] + clock * 2) * 0.25); if (y < 0) y += 9;
        lp[i * 3 + 1] = y; lp[i * 3] += (gust + Math.sin(clock * 1.7 + drift[i]) * 0.6) * dt; lp[i * 3 + 2] += (Math.cos(clock * 1.3 + drift[i] * 1.7) * 0.5 + gust * 0.35) * dt;
        const wx = lp[i * 3] + leafPts.position.x - cam.x, wz = lp[i * 3 + 2] + leafPts.position.z - cam.z;
        if (wx > 18) lp[i * 3] -= 36; else if (wx < -18) lp[i * 3] += 36;
        if (wz > 18) lp[i * 3 + 2] -= 36; else if (wz < -18) lp[i * 3 + 2] += 36;
      }
      lg.attributes.position.needsUpdate = true;
      hub.rotation.z -= dt * (0.5 + gust * 0.4);
      jackMats.forEach((m, i) => { m.emissiveIntensity = 1.2 + Math.sin(clock * (9 + i * 4) + i) * 0.12 + Math.sin(clock * 23 + i * 2) * 0.1 + (Math.random() < 0.02 ? -0.5 : 0); });
      // the scarecrows: when you come near, the head turns to follow you, slowly; when you go, it turns back
      const p = game.player && game.player.pos;
      for (const h of heads) {
        let want = h.base;
        if (p) { const dx = p.x - h.x, dz = p.z - h.z; if (dx * dx + dz * dz < 15 * 15) want = Math.atan2(dx, dz); }
        let d = want - h.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        h.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * 0.55);
        h.hd.rotation.set(Math.sin(clock * 0.7 + h.ph) * 0.03, h.yaw, 0.12 + Math.sin(clock * 0.5 + h.ph) * 0.04);
      }
      for (const k in gates) { // a bought gate swings, or a barn door slides, open
        const m = gates[k]; if (m.t < 0 || m.t >= 1) continue;
        m.t = Math.min(1, m.t + dt / (m.barn ? 1.4 : 0.9)); const e = ease(m.t);
        if (m.barn) { m.leaves[0].position.x = -0.5 - 0.95 * e; m.leaves[1].position.x = 0.5 + 0.95 * e; }
        else { m.leaves[0].rotation.y = 1.6 * e; m.leaves[1].rotation.y = -1.6 * e; }
      }
      moonL.castShadow = SS.settings().shadows;
    };
    return T;
  };
})(window.SS);
