// DEAD HOURS — "Sakura Shrine": an original hillside Japanese shrine in full cherry blossom at golden hour.
// Builds blossoming cherry trees, a vermilion shrine with a two-tier curved roof, torii gates, stone lanterns,
// a tea house, festival stalls with paper lanterns, a koi pond with a red bridge, bamboo fences,
// a pastel sky with distant mountains and a pagoda, and petals drifting down everywhere.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, S = 2, WALL_H = 3.2;
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const surf = (kind, w, h, draw) => SS.surf(kind, w, h, draw, { sat: 0.9, grade: [1, 1, 1], clean: 0.5 }); // realistic, but still a kept, sunny place
  const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V3(sx, sy, sz));
  function box(parent, w, h, d, mat, x, y, z, ry = 0, shadow = true) {
    const m = new THREE.Mesh(SS.geo(`sbox${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  function cyl(parent, rt, rb, h, mat, x, y, z, seg = 12) {
    const m = new THREE.Mesh(SS.geo(`scyl${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  const noise = (x, s, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const petal = (x, px, py, r, rot, col) => { // a single five-petal blossom shape, or a loose petal when r is small
    x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, r, r * 0.6, 0, 0, 7); x.fill(); x.restore();
  };

  // ---------------- textures ----------------
  const grassTex = () => surf('ground', 256, 256, (x, s) => {
    x.fillStyle = '#6f9a4a'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(20, 70), pick(['90,140,60', '70,110,45', '120,160,70']), 0.5);
    for (let i = 0; i < 1600; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(150,200,90,0.6)' : 'rgba(50,90,35,0.5)'; x.fillRect(rand(0, s), rand(0, s), 1.2, rand(3, 6)); }
    for (let i = 0; i < 70; i++) petal(x, rand(0, s), rand(0, s), rand(1.6, 2.8), rand(0, 6), pick(['#ffd0e0', '#f8b4cc', '#fff0f4']));
  });
  const stoneTex = () => surf('stone', 128, 128, (x, s) => { // flagstones with moss in the joints
    x.fillStyle = '#5a5a50'; x.fillRect(0, 0, s, s);
    const cells = [[0, 0, 70, 58], [70, 0, 58, 40], [70, 40, 58, 50], [0, 58, 44, 70], [44, 58, 26, 70], [70, 90, 58, 38]];
    for (const [cx, cy, w, h] of cells) {
      const v = rand(150, 185) | 0; x.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
      x.beginPath(); x.moveTo(cx + 3, cy + 3); x.lineTo(cx + w - 3, cy + 4); x.lineTo(cx + w - 4, cy + h - 3); x.lineTo(cx + 4, cy + h - 4); x.fill();
      blot(x, cx + w / 2, cy + h / 2, w * 0.6, '255,255,255', 0.08);
    }
    noise(x, s, 1200, 0.12);
    for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(4, 10), '80,120,50', 0.5);
    for (let i = 0; i < 14; i++) petal(x, rand(0, s), rand(0, s), rand(1.4, 2.2), rand(0, 6), pick(['#ffd0e0', '#f8b4cc']));
  });
  const tatamiTex = () => surf('fabric', 128, 128, (x, s) => {
    x.fillStyle = '#c8c08a'; x.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 3) { x.fillStyle = y % 6 ? 'rgba(90,90,40,0.18)' : 'rgba(255,255,220,0.12)'; x.fillRect(0, y, s, 1.5); }
    x.fillStyle = '#2a2a24'; x.fillRect(0, 0, s, 7); x.fillRect(0, s / 2 - 3, s, 7);
    noise(x, s, 400, 0.08);
  });
  const roofTex = (base) => surf('roof', 128, 128, (x, s) => { // kawara clay tiles: rounded rows and courses
    x.fillStyle = base; x.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 16) { const g = x.createLinearGradient(i, 0, i + 16, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); x.fillStyle = g; x.fillRect(i, 0, 16, s); }
    for (let y = 0; y < s; y += 32) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, y, s, 3); }
    noise(x, s, 500, 0.1);
    for (let i = 0; i < 10; i++) petal(x, rand(0, s), rand(0, s), rand(1.4, 2.2), rand(0, 6), '#ffc8dc');
  });
  const barkTex = () => surf('bark', 64, 128, (x, w, h) => { // cherry bark: dark with horizontal lenticels
    x.fillStyle = '#4a3028'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${rand(120, 170) | 0},${rand(90, 120) | 0},${rand(80, 100) | 0},0.6)`; x.fillRect(rand(0, w), rand(0, h), rand(4, 12), 1.5); }
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(rand(0, w), 0, 2, h); }
  });
  const blossomTex = () => SS.tex(128, 128, (x, s) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++) {
      const px = rand(0, s), py = rand(0, s), r = rand(2.5, 5), col = pick(['#ffe8f0', '#ffd0e0', '#ffffff', '#f8bcd0']);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; petal(x, px + Math.cos(a) * r * 0.7, py + Math.sin(a) * r * 0.7, r * 0.6, a, col); }
      x.fillStyle = '#e8708a'; x.beginPath(); x.arc(px, py, r * 0.25, 0, 7); x.fill();
    }
    for (let i = 0; i < 30; i++) blot(x, rand(0, s), rand(0, s), rand(6, 16), '200,110,140', 0.25);
  });
  // walls: vermilion (shrine) or dark wood posts with white plaster; kind 1 shoji window, kind 2 shoji glowing from inside
  function wallMat(ch, kind) {
    const post = ch === 'h' ? '#c8341e' : ch === 'j' ? '#4a3020' : '#6a4428', plaster = ch === 'k' ? '#ece0c8' : '#f4efe4';
    const draw = (x, s, glow) => {
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); }
      else {
        x.fillStyle = plaster; x.fillRect(0, 0, s, s); noise(x, s, 700, 0.06);
        blot(x, rand(0, s), s, rand(40, 80), '120,100,80', 0.15);
        x.fillStyle = post; x.fillRect(0, 0, 16, s); x.fillRect(s - 16, 0, 16, s); x.fillRect(0, 0, s, 14); x.fillRect(0, s * 0.66, s, 9);
        x.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 6; i++) { x.fillRect(rand(2, 14), 0, 1, s); x.fillRect(s - rand(2, 14), 0, 1, s); }
        x.fillStyle = ch === 'h' ? '#2a2420' : '#3a2a1e'; x.fillRect(0, s * 0.9, s, s * 0.1);
        if (ch === 'h') { x.fillStyle = '#e8c050'; x.fillRect(0, 14, s, 3); } // gold trim under the beam
      }
      if (kind) {
        const wx = s * 0.24, wy = s * 0.2, ww = s * 0.52, wh = s * 0.4;
        if (!glow) { x.fillStyle = kind === 2 ? '#fff2cc' : '#e8e2d2'; x.fillRect(wx, wy, ww, wh); }
        else { const g = x.createRadialGradient(s / 2, wy + wh / 2, 4, s / 2, wy + wh / 2, ww * 0.7); g.addColorStop(0, '#ffd890'); g.addColorStop(1, '#c87840'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh); }
        x.fillStyle = glow ? '#000' : post;
        for (let i = 0; i <= 4; i++) x.fillRect(wx + (i * ww) / 4 - 1.5, wy, 3, wh);
        for (let i = 0; i <= 5; i++) x.fillRect(wx, wy + (i * wh) / 5 - 1.5, ww, 3);
      }
    };
    const map = surf('wood', 256, 256, (x, s) => draw(x, s, false));
    const em = kind === 2 ? SS.tex(256, 256, (x, s) => draw(x, s, true)) : null;
    return std(0xffffff, map, 0.8, em ? { emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0.85 } : undefined);
  }

  // ---------------- curved Japanese hip roof ----------------
  // Concave slopes with upturned corners; the ridge runs along the long side.
  function hipRoof(parent, x0, x1, z0, z1, y0, rise, over, mat, lift = 0.4) {
    const along = x1 - x0 >= z1 - z0;
    const a0 = (along ? x0 : z0) - over, a1 = (along ? x1 : z1) + over, b0 = (along ? z0 : x0) - over, b1 = (along ? z1 : x1) + over;
    const bm = (b0 + b1) / 2, half = (b1 - b0) / 2, len = a1 - a0;
    const inset = Math.min(half * 0.9, len / 2 - 0.05), r0 = a0 + inset, r1 = a1 - inset, y1 = y0 + rise;
    const P = (a, b, y) => (along ? [a, y, b] : [b, y, a]);
    const pos = [], uv = [], idx = [], N = 6, Mc = 8;
    const face = (E0, E1, R0, R1) => {
      const base = pos.length / 3, eLen = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]), sLen = Math.hypot(rise, half);
      for (let i = 0; i <= N; i++) for (let j = 0; j <= Mc; j++) {
        const t = i / N, u = j / Mc;
        const ea = E0[0] + (E1[0] - E0[0]) * u, eb = E0[1] + (E1[1] - E0[1]) * u, ra = R0[0] + (R1[0] - R0[0]) * u, rb = R0[1] + (R1[1] - R0[1]) * u;
        const a = ea + (ra - ea) * t, b = eb + (rb - eb) * t;
        const y = y0 + rise * t - Math.sin(t * Math.PI) * rise * 0.14 + lift * Math.pow(2 * u - 1, 4) * (1 - t) * (1 - t);
        pos.push(...P(a, b, y)); uv.push((u * eLen) / 2, (t * sLen) / 2);
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < Mc; j++) {
        const q = base + i * (Mc + 1) + j;
        idx.push(q, q + 1, q + Mc + 2, q, q + Mc + 2, q + Mc + 1);
      }
    };
    face([a0, b1], [a1, b1], [r0, bm], [r1, bm]);
    face([a1, b0], [a0, b0], [r1, bm], [r0, bm]);
    face([a0, b0], [a0, b1], [r0, bm], [r0, bm]);
    face([a1, b1], [a1, b0], [r1, bm], [r1, bm]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m);
    return { along, r0, r1, bm, y1, P };
  }

  SS.buildSakura = function (game) {
    const sc = game.scene, th = game.map.theme, cols = game.cols, rows = game.rows;
    const W = cols * S, D = rows * S, items = game.items;
    const T = { update: () => {} };
    const root = new THREE.Group(); // static props: merged into a few big meshes at the end
    game.camera.far = 900; game.camera.updateProjectionMatrix();
    const tile = (c, r) => game.tile(c, r);
    const scan = (ch) => { const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (tile(c, r) === ch) out.push({ c, r }); return out; };

    // ---------- ground: lawn with fallen petals, flagstone paths, tatami inside ----------
    const lawn = grassTex(); lawn.repeat.set((cols + 30) / 3, (rows + 30) / 3);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W + 60, D + 60), std(0xffffff, lawn, 0.95));
    ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2 - S / 2, 0, D / 2 - S / 2); ground.receiveShadow = true; sc.add(ground);
    const tilePlane = new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2);
    const stones = [], mats = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if ('#hjk'.includes(tile(c, r))) continue;
      const ft = game.floorType(c, r);
      if (ft === '-') stones.push(M4(c * S, 0.012, r * S, (Math.floor(Math.random() * 4) * Math.PI) / 2));
      if (ft === ',') mats.push(M4(c * S, 0.012, r * S, (r + c) % 2 ? Math.PI / 2 : 0));
    }
    game.instanced(tilePlane, std(0xffffff, stoneTex(), 0.9), stones, false);
    game.instanced(tilePlane, std(0xffffff, tatamiTex(), 0.85), mats, false);

    // ---------- props ----------
    const lanternMats = {};
    function paperLantern(x, y, z, r, color, big) { // glowing paper lantern with black caps
      const key = color.toString(16);
      const m = lanternMats[key] || (lanternMats[key] = std(color, null, 0.6, { emissive: color, emissiveIntensity: 0.75 }));
      const l = new THREE.Mesh(SS.geo('plant', () => new THREE.SphereGeometry(1, 12, 10).scale(1, 1.25, 1)), m); l.position.set(x, y, z); l.scale.setScalar(r); root.add(l);
      for (const s of [-1, 1]) { const cap = new THREE.Mesh(SS.geo('pcap', () => new THREE.CylinderGeometry(0.55, 0.55, 0.16, 10)), black); cap.position.set(x, y + s * r * 1.2, z); cap.scale.setScalar(r); root.add(cap); }
      if (big) { const band = new THREE.Mesh(SS.geo('pband', () => new THREE.TorusGeometry(1.0, 0.03, 4, 16).rotateX(Math.PI / 2)), black); band.position.set(x, y, z); band.scale.setScalar(r); root.add(band); }
    }
    // ---------- buildings ----------
    const BLD = { h: { roof: '#4f8f80', rise: 1.3, over: 1.1 }, j: { roof: '#3a4250', rise: 1.5, over: 0.9 }, k: { roof: '#4a3a34', rise: 1.4, over: 0.8 } };
    const gold = std(0xe8c050, null, 0.35, { metalness: 0.7 }), black = std(0x1c1816, null, 0.6), verm = std(0xc8341e, null, 0.6);
    for (const ch of Object.keys(BLD)) {
      const tiles = items.filter((it) => it.ch === ch);
      if (!tiles.length) continue;
      const variants = [[], [], []];
      for (const it of tiles) {
        const outside = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => !'#hjk'.includes(tile(it.c + dc, it.r + dr)) && game.floorType(it.c + dc, it.r + dr) !== ',');
        variants[outside ? (Math.random() < 0.4 ? 0 : Math.random() < 0.5 ? 1 : 2) : 0].push(M4(it.c * S, 0, it.r * S));
      }
      const wg = new THREE.BoxGeometry(S, WALL_H, S).translate(0, WALL_H / 2, 0);
      variants.forEach((list, v) => game.instanced(wg, wallMat(ch, v), list));
      const c0 = Math.min(...tiles.map((t) => t.c)), c1 = Math.max(...tiles.map((t) => t.c)), r0 = Math.min(...tiles.map((t) => t.r)), r1 = Math.max(...tiles.map((t) => t.r));
      const x0 = c0 * S - S / 2, x1 = c1 * S + S / 2, z0 = r0 * S - S / 2, z1 = r1 * S + S / 2, B = BLD[ch];
      const rmat = std(0xffffff, roofTex(B.roof), 0.7, { side: THREE.DoubleSide });
      const R = hipRoof(root, x0, x1, z0, z1, WALL_H - 0.05, B.rise, B.over, rmat);
      const ridgeLen = R.r1 - R.r0 + 0.6, ra = (R.r0 + R.r1) / 2;
      const ridge = box(root, R.along ? ridgeLen : 0.32, 0.32, R.along ? 0.32 : ridgeLen, ch === 'h' ? black : std(0x2a2a2e, null, 0.6), ...R.P(ra, R.bm, R.y1));
      ridge.position.y = R.y1;
      for (const e of [R.r0 - 0.3, R.r1 + 0.3]) { const o = box(root, 0.45, 0.5, 0.45, ch === 'h' ? gold : black, ...R.P(e, R.bm, R.y1 + 0.12)); o.position.y = R.y1 + 0.12; }
      if (ch === 'h') { // shrine: second roof tier, crossed chigi boards, sacred rope with paper streamers, big paper lanterns
        const ix = (x1 - x0) * 0.22, iz = (z1 - z0) * 0.22;
        box(root, x1 - x0 - ix * 2, 1.1, z1 - z0 - iz * 2, wallMat('h', 0), (x0 + x1) / 2, WALL_H + B.rise * 0.55, (z0 + z1) / 2);
        const R2 = hipRoof(root, x0 + ix, x1 - ix, z0 + iz, z1 - iz, WALL_H + B.rise * 0.55 + 0.5, 1.5, 0.9, rmat, 0.5);
        const rl2 = R2.r1 - R2.r0 + 0.6; const rg2 = box(root, R2.along ? rl2 : 0.34, 0.34, R2.along ? 0.34 : rl2, black, ...R2.P((R2.r0 + R2.r1) / 2, R2.bm, R2.y1)); rg2.position.y = R2.y1;
        for (const e of [R2.r0 - 0.3, R2.r1 + 0.3]) for (const s of [-1, 1]) {
          const ch2 = box(root, R2.along ? 0.08 : 0.9, 0.12, R2.along ? 0.9 : 0.08, gold, ...R2.P(e, R2.bm, R2.y1 + 0.35)); ch2.position.y = R2.y1 + 0.35;
          if (R2.along) ch2.rotation.x = s * 0.7; else ch2.rotation.z = s * 0.7;
        }
        const front = z1 + 0.06, dx = ((c0 + c1) / 2) * S;
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.4, 10).rotateZ(Math.PI / 2), std(0xd8c088, null, 0.9)); rope.position.set(dx, 2.75, front + 0.12); root.add(rope);
        for (const s of [-1, 1]) { const knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), std(0xd8c088, null, 0.9)); knot.position.set(dx + s * 2.2, 2.75, front + 0.12); root.add(knot); }
        const paper = std(0xffffff, null, 0.6, { side: THREE.DoubleSide });
        for (const o of [-1.3, 0, 1.3]) for (let k = 0; k < 3; k++) { const z = new THREE.Mesh(SS.geo('shide', () => new THREE.PlaneGeometry(0.16, 0.14)), paper); z.position.set(dx + o + (k % 2 ? 0.06 : -0.06), 2.55 - k * 0.13, front + 0.14); root.add(z); }
        for (const s of [-1, 1]) paperLantern(dx + s * 3.2, 2.2, front + 0.5, 0.42, 0xff5a3a, true);
        const bell = cyl(root, 0.18, 0.24, 0.3, gold, dx, 2.95, front + 0.3, 12); bell.castShadow = false;
      }
      // ceiling inside
    }
    const ceil = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (game.interior[r * cols + c]) ceil.push(new THREE.Matrix4().compose(new V3(c * S, WALL_H - 0.01, r * S), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new V3(1, 1, 1)));
    game.instanced(tilePlane, std(0x5a3e2a, null, 0.9), ceil, false);

    const bark = std(0xffffff, barkTex(), 0.95);
    const bloomMats = [0xffc4d8, 0xf8a8c4, 0xffdce8, 0xf498b8].map((c) => std(c, blossomTex(), 0.8, { emissive: 0x5a2038, emissiveIntensity: 0.35 }));
    const bloomFar = bloomMats.map((m) => m.clone()); // trees outside the fence: same look, no shadow pass
    const clumpGeos = [0, 1, 2].map((k) => SS.geo('bloom' + k, () => { // lumpy blossom clusters
      const g = new THREE.SphereGeometry(1, 10, 6), p = g.attributes.position; // smooth, fluffy and lumpy
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + Math.sin(x * 6 + k) * 0.07 + Math.cos(z * 5 + k * 2) * 0.07 + Math.sin(y * 7 + k * 3) * 0.05; p.setXYZ(i, x * f, y * f * 0.75, z * f); }
      g.computeVertexNormals(); return g;
    }));
    const carpetMat = new THREE.MeshBasicMaterial({ map: SS.tex(128, 128, (x, s) => { for (let i = 0; i < 260; i++) { const a = rand(0, 6.28), d = Math.pow(Math.random(), 0.7) * s * 0.48; petal(x, s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, rand(1.5, 3), rand(0, 6), pick(['#ffd0e0', '#f8b4cc', '#fff0f4', '#f090b0'])); } }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    function sakura(x, z, s0, carpet = true) { // carpet = inside the map (petals on the ground, casts shadows)
      const bm = carpet ? bloomMats : bloomFar;
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); g.scale.setScalar(s0); root.add(g);
      const lean = rand(-0.12, 0.12);
      const trunk = cyl(g, 0.15, 0.28, 3.2, bark, 0, 1.6, 0, 9); trunk.rotation.z = lean;
      const top = new V3(-Math.sin(lean) * 1.6, 3.1, 0); // high crown so the camera can pass underneath
      const ends = [];
      for (let i = 0; i < 5; i++) { // branches spreading out like an umbrella
        const a = (i / 5) * Math.PI * 2 + rand(-0.3, 0.3), tilt = rand(0.75, 1.05), len = rand(1.3, 2.0);
        const dir = new V3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));
        const b = new THREE.Mesh(SS.geo('branch', () => new THREE.CylinderGeometry(0.05, 0.11, 1, 7).translate(0, 0.5, 0)), bark);
        b.position.copy(top).add(new V3(0, rand(-0.2, 0.05), 0)); b.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir); b.scale.set(1, len, 1); b.castShadow = true; g.add(b);
        ends.push(b.position.clone().add(dir.multiplyScalar(len)));
      }
      for (const e of ends) for (let k = 0; k < 3; k++) {
        const c = new THREE.Mesh(pick(clumpGeos), pick(bm)), r = rand(0.55, 0.85);
        c.position.set(e.x + rand(-0.5, 0.5), e.y + rand(0.15, 0.5), e.z + rand(-0.5, 0.5)); c.scale.setScalar(r); c.rotation.y = rand(0, 6); c.castShadow = carpet; g.add(c);
      }
      for (let k = 0; k < 4; k++) { // fill the middle of the crown
        const c = new THREE.Mesh(pick(clumpGeos), pick(bm)), r = rand(0.7, 1.0), a = rand(0, 6.28), d = rand(0, 0.9);
        c.position.set(top.x + Math.cos(a) * d, rand(4.1, 4.6), Math.sin(a) * d); c.scale.setScalar(r); c.castShadow = carpet; g.add(c);
      }
      if (carpet) { const pc = new THREE.Mesh(SS.geo('carpet', () => new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2)), carpetMat); pc.position.set(x, 0.02, z); pc.rotation.y = rand(0, 6); pc.scale.setScalar(s0); pc.renderOrder = 1; root.add(pc); }
    }
    function torii(x, z) { // vermilion gate across the path
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      for (const s of [-1, 1]) { cyl(g, 0.17, 0.2, 4.3, verm, s * 3.0, 2.15, 0, 14); cyl(g, 0.24, 0.26, 0.45, black, s * 3.0, 0.22, 0, 14); }
      box(g, 7.0, 0.24, 0.18, verm, 0, 3.45, 0);
      box(g, 7.2, 0.22, 0.3, verm, 0, 4.18, 0);
      box(g, 7.0, 0.3, 0.42, black, 0, 4.42, 0);
      for (const s of [-1, 1]) { const tip = box(g, 0.8, 0.3, 0.42, black, s * 3.8, 4.5, 0); tip.rotation.z = s * 0.2; }
      box(g, 0.2, 0.6, 0.16, verm, 0, 3.8, 0);
      box(g, 0.55, 0.7, 0.1, black, 0, 3.82, 0.12); box(g, 0.42, 0.56, 0.11, gold, 0, 3.82, 0.12);
    }
    function stall(x, z, face) { // festival food stall: striped awning, paper lanterns, dango on the counter
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face; root.add(g);
      const wood = std(0x8a5a34, null, 0.8), awn = std(0xffffff, SS.tex(64, 64, (x2, s) => { for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f4efe4' : '#d8283a'; x2.fillRect(i * 8, 0, 8, s); } }), 0.8, { side: THREE.DoubleSide });
      box(g, 1.0, 1.0, 3.6, wood, 0, 0.5, 0); box(g, 1.1, 0.08, 3.7, std(0xc8a070, null, 0.7), 0, 1.04, 0);
      for (const a of [-0.45, 0.45]) for (const b of [-1.75, 1.75]) cyl(g, 0.05, 0.05, 2.5, wood, a, 1.25, b, 6);
      const roof = new THREE.Mesh(SS.geo('awning', () => new THREE.PlaneGeometry(1.7, 3.9).rotateX(-Math.PI / 2)), awn); roof.rotation.z = -0.3; roof.position.set(0.1, 2.5, 0); roof.castShadow = true; g.add(roof);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.4), std(0x2a3a6a, null, 0.9, { side: THREE.DoubleSide })); cloth.rotation.y = Math.PI / 2; cloth.position.set(0.48, 2.15, 0); g.add(cloth);
      const balls = [std(0xf8b4cc, null, 0.6), std(0xf4f0e8, null, 0.6), std(0x9ac870, null, 0.6)], stick = std(0xd8c090, null, 0.8);
      for (let i = 0; i < 5; i++) {
        const zz = -1.2 + i * 0.6;
        cyl(g, 0.008, 0.008, 0.34, stick, 0.1, 1.25, zz, 4);
        balls.forEach((m, k) => { const b = new THREE.Mesh(SS.geo('dango', () => new THREE.SphereGeometry(0.05, 8, 6)), m); b.position.set(0.1, 1.17 + k * 0.09, zz); g.add(b); });
      }
      g.updateMatrixWorld(true);
      for (let i = 0; i < 4; i++) { const p = new V3(0.62, 2.0, -1.35 + i * 0.9).applyMatrix4(g.matrixWorld); paperLantern(p.x, p.y, p.z, 0.16, i % 2 ? 0xffffff : 0xff4a3a, false); }
    }
    function barrels(x, z) { // stacked sake barrels wrapped in straw
      const tex = SS.tex(128, 64, (x2, w, h) => {
        x2.fillStyle = '#efe8d8'; x2.fillRect(0, 0, w, h); x2.fillStyle = '#b89a60'; x2.fillRect(0, 0, w, 8); x2.fillRect(0, h - 8, w, 8);
        x2.fillStyle = '#c8203a'; x2.beginPath(); x2.arc(w * 0.25, h / 2, 13, 0, 7); x2.fill(); x2.fillStyle = '#efe8d8'; x2.beginPath(); x2.arc(w * 0.25, h / 2, 7, 0, 7); x2.fill();
        x2.fillStyle = '#1a1a1a'; x2.fillRect(w * 0.55, 18, 4, 28); x2.fillRect(w * 0.62, 14, 4, 34); x2.fillRect(w * 0.69, 20, 4, 24);
      });
      const m = std(0xffffff, tex, 0.85);
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
      for (const [a, y, b] of [[-0.34, 0.28, 0], [0.34, 0.28, 0], [0, 0.84, 0]]) { const c = cyl(g, 0.3, 0.3, 0.56, m, a, y, b, 14); c.rotation.y = rand(0, 6); }
    }

    for (const it of items) {
      const x = it.c * S, z = it.r * S;
      if (it.ch === 'T') sakura(x + rand(-0.1, 0.1), z + rand(-0.1, 0.1), rand(1.0, 1.2));
      else if (it.ch === 'L') game.addLamp(x, z, th, false);
      else if (it.ch === 'x') barrels(x, z);
      else if (it.ch === 'c' && tile(it.c, it.r + 1) === 'c') stall(x, z + S / 2, tile(it.c + 1, it.r) === '.' && tile(it.c + 2, it.r) === '-' ? 0 : Math.PI);
    }
    for (const t of scan('Y')) torii(t.c * S, t.r * S);

    // ---------- koi pond with a red arched bridge ----------
    const pond = scan('w').concat(scan('n'));
    let koi = [], water = null;
    if (pond.length) {
      const pc0 = Math.min(...pond.map((p) => p.c)), pc1 = Math.max(...pond.map((p) => p.c)), pr0 = Math.min(...pond.map((p) => p.r)), pr1 = Math.max(...pond.map((p) => p.r));
      const px = ((pc0 + pc1) / 2) * S, pz = ((pr0 + pr1) / 2) * S, pw = (pc1 - pc0 + 1) * S, pd = (pr1 - pr0 + 1) * S;
      const wt = SS.tex(128, 128, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s * 0.7); g.addColorStop(0, '#3a7a80'); g.addColorStop(1, '#244c58'); x.fillStyle = g; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(255,255,255,0.14)'; for (let i = 0; i < 18; i++) { x.lineWidth = rand(1, 2); x.beginPath(); x.arc(rand(0, s), rand(0, s), rand(6, 20), rand(0, 3), rand(3, 6)); x.stroke(); } });
      wt.repeat.set(pw / 4, pd / 4);
      water = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.3, pd - 0.3).rotateX(-Math.PI / 2), std(0xffffff, wt, 0.08, { metalness: 0.3, transparent: true, opacity: 0.92 }));
      water.position.set(px, 0.04, pz); water.receiveShadow = true; sc.add(water);
      const rockM = [std(0x8a8680, null, 0.9), std(0x6e6a64, null, 0.9), std(0x9a968a, null, 0.85)];
      const rock = SS.geo('rock', () => { const g = new THREE.IcosahedronGeometry(1, 0); g.scale(1, 0.55, 1); return g; });
      for (let i = 0; i < 2 * (pw + pd); i += 0.7) { // stone rim around the edge
        let x, z; const per = i % (2 * (pw + pd));
        if (per < pw) { x = px - pw / 2 + per; z = pz - pd / 2; } else if (per < pw + pd) { x = px + pw / 2; z = pz - pd / 2 + per - pw; } else if (per < 2 * pw + pd) { x = px + pw / 2 - (per - pw - pd); z = pz + pd / 2; } else { x = px - pw / 2; z = pz + pd / 2 - (per - 2 * pw - pd); }
        if (Math.abs(z - (scan('n')[0] ? scan('n')[0].r * S : -99)) < 1.1) continue; // leave the bridge ends open
        const m = new THREE.Mesh(rock, pick(rockM)); m.position.set(x + rand(-0.1, 0.1), 0.08, z + rand(-0.1, 0.1)); m.scale.setScalar(rand(0.28, 0.45)); m.rotation.y = rand(0, 6); m.castShadow = true; root.add(m);
      }
      const pad = std(0x4a8a3a, null, 0.6, { side: THREE.DoubleSide }), lotus = std(0xffb0cc, null, 0.6, { emissive: 0x401020, emissiveIntensity: 0.3 });
      for (let i = 0; i < 9; i++) {
        const lx = px + rand(-pw / 2 + 0.8, pw / 2 - 0.8), lz = pz + rand(-pd / 2 + 0.8, pd / 2 - 0.8);
        if (scan('n').some((b) => Math.abs(lz - b.r * S) < 1.3)) continue;
        const p = new THREE.Mesh(SS.geo('lily', () => new THREE.CircleGeometry(0.32, 14, 0.3, Math.PI * 1.85).rotateX(-Math.PI / 2)), pad); p.position.set(lx, 0.06, lz); p.rotation.y = rand(0, 6); root.add(p);
        if (Math.random() < 0.4) { const f = new THREE.Mesh(SS.geo('lotus', () => new THREE.ConeGeometry(0.1, 0.12, 6, 1, true).rotateX(Math.PI)), lotus); f.position.set(lx + 0.05, 0.13, lz); root.add(f); }
      }
      // koi: orange, white and red-spotted fish circling slowly
      const koiMats = [std(0xff7a1a, null, 0.4), std(0xf4f0e8, null, 0.4), std(0xd83a1a, null, 0.4), std(0xf8c040, null, 0.4)];
      for (let i = 0; i < 6; i++) {
        const f = new THREE.Group(), m = pick(koiMats);
        const body = new THREE.Mesh(SS.geo('koiB', () => new THREE.SphereGeometry(1, 10, 6).scale(0.07, 0.04, 0.2)), m); f.add(body);
        const tail = new THREE.Mesh(SS.geo('koiT', () => new THREE.ConeGeometry(0.06, 0.12, 4).rotateX(-Math.PI / 2).scale(1, 0.25, 1)), m); tail.position.z = -0.24; f.add(tail);
        if (Math.random() < 0.6) { const spot = new THREE.Mesh(SS.geo('koiS', () => new THREE.SphereGeometry(1, 8, 5).scale(0.045, 0.03, 0.07)), pick(koiMats)); spot.position.set(0, 0.016, 0.03); f.add(spot); }
        f.position.y = 0.0; sc.add(f);
        koi.push({ f, tail, cx: px + rand(-pw / 4, pw / 4), cz: pz + rand(-pd / 4, pd / 4), r: rand(0.8, Math.min(pw, pd) / 2 - 0.9), sp: rand(0.25, 0.5) * (Math.random() < 0.5 ? 1 : -1), a: rand(0, 6.28) });
      }
      const br = scan('n');
      if (br.length) { // red arched bridge across the pond
        const bc0 = Math.min(...br.map((b) => b.c)), bc1 = Math.max(...br.map((b) => b.c)), bz = br[0].r * S;
        const bx0 = bc0 * S - S / 2 - 0.6, bx1 = bc1 * S + S / 2 + 0.6, len = bx1 - bx0, bx = (bx0 + bx1) / 2;
        const plank = std(0x9a6a44, null, 0.8);
        for (let i = 0; i < Math.round(len / 0.32); i++) box(root, 0.28, 0.08, 1.7, plank, bx0 + 0.16 + i * 0.32, 0.1, bz, 0, false);
        for (const s of [-1, 1]) {
          const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new V3(bx0 + t * len, 0.95 + Math.sin(t * Math.PI) * 0.45, bz + s * 0.85)); }
          const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.05, 6), verm); rail.castShadow = true; root.add(rail);
          for (let i = 0; i <= 6; i++) { const t = i / 6, h = 0.95 + Math.sin(t * Math.PI) * 0.45; cyl(root, 0.05, 0.06, h, verm, bx0 + t * len, h / 2, bz + s * 0.85, 8); if (i === 0 || i === 6) { const cap = new THREE.Mesh(SS.geo('giboshi', () => new THREE.SphereGeometry(0.1, 10, 8).scale(1, 1.3, 1)), gold); cap.position.set(bx0 + t * len, h + 0.08, bz + s * 0.85); root.add(cap); } }
        }
        const arch = new THREE.Mesh(new THREE.TorusGeometry(len / 2, 0.09, 6, 24, Math.PI), verm); arch.scale.set(1, 0.22, 1); arch.position.set(bx, -0.05, bz); root.add(arch); // arch under the deck
      }
    }

    // ---------- paper lantern strings along the main path ----------
    const ys = scan('Y'), cord = [];
    if (ys.length) {
      const cx = ys[0].c * S, zA = Math.min(...ys.map((y) => y.r)) * S - 3, zB = Math.max(...scan('P').map((p) => p.r)) * S;
      const poleM = std(0x6a4a30, null, 0.8);
      for (const side of [-1, 1]) {
        const px = cx + side * 3.4, posts = [];
        for (let z = zA; z <= zB + 0.1; z += 6) { cyl(root, 0.07, 0.09, 3.4, poleM, px, 1.7, z, 6); posts.push(z); }
        for (let i = 0; i < posts.length - 1; i++) {
          const z0 = posts[i], z1 = posts[i + 1], n = 6;
          for (let k = 0; k <= n * 2; k++) { const t = k / (n * 2), y = 3.3 - Math.sin(t * Math.PI) * 0.55; cord.push(px, y, z0 + (z1 - z0) * t); if (k > 0 && k < n * 2) cord.push(px, y, z0 + (z1 - z0) * t); }
          for (let k = 1; k < n; k++) { const t = k / n, y = 3.3 - Math.sin(t * Math.PI) * 0.55 - 0.28; paperLantern(px, y, z0 + (z1 - z0) * t, 0.17, [0xff4a3a, 0xffffff, 0xffa0c0][k % 3], false); }
        }
      }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cord, 3));
      sc.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0x2a1a14 })));
    }

    // ---------- furniture inside: low tables, cushions, an altar ----------
    const wd = std(0x5a3a22, null, 0.6), cushion = [std(0x8a3a5a, null, 0.9), std(0x3a5a8a, null, 0.9), std(0xc8803a, null, 0.9)];
    for (const ch of 'hjk') {
      const inner = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (game.interior[r * cols + c] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => tile(c + dc, r + dr) === ch) &&
        ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => !game.interior[(r + dr) * cols + c + dc] && !'#hjk'.includes(tile(c + dc, r + dr))) && // never in a doorway
        !((tile(c - 1, r) === ch && tile(c + 1, r) === ch) || (tile(c, r - 1) === ch && tile(c, r + 1) === ch))) inner.push({ c, r });
      for (let i = 0; i < 2 && inner.length; i++) {
        const t = inner.splice(Math.floor(Math.random() * inner.length), 1)[0];
        if (items.some((it) => (it.ch === 'F' || it.ch === 'H') && it.c === t.c && it.r === t.r)) continue;
        const g = new THREE.Group(); g.position.set(t.c * S, 0, t.r * S); g.rotation.y = rand(0, 6.28); root.add(g);
        if (ch === 'h' && i === 0) { box(g, 1.4, 0.8, 0.6, wd, 0, 0.4, 0); const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 20).rotateX(Math.PI / 2), gold); mirror.position.set(0, 1.15, 0); g.add(mirror); continue; }
        box(g, 1.0, 0.06, 0.7, wd, 0, 0.36, 0); for (const [a, b] of [[-0.42, -0.28], [0.42, -0.28], [-0.42, 0.28], [0.42, 0.28]]) box(g, 0.06, 0.34, 0.06, wd, a, 0.17, b);
        for (const s of [-1, 1]) box(g, 0.55, 0.08, 0.55, pick(cushion), 0, 0.04, s * 0.75);
        const cup = new THREE.Mesh(SS.geo('cup', () => new THREE.CylinderGeometry(0.05, 0.04, 0.08, 10)), std(0x6a8a6a, null, 0.4)); cup.position.set(0.15, 0.43, 0); g.add(cup);
      }
    }

    // ---------- the edge: bamboo fence, more cherry trees beyond ----------
    const poles = [], ties = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (tile(c, r) !== '#') continue;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr;
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || tile(nc, nr) === '#') continue;
        const ex = c * S + dc * (S / 2 - 0.08), ez = r * S + dr * (S / 2 - 0.08), along = dc === 0;
        for (let i = 0; i < 11; i++) { const o = -1 + 0.09 + i * 0.182, h = rand(2.0, 2.3); poles.push(M4(ex + (along ? o : 0), h / 2, ez + (along ? 0 : o), 0, 1, h, 1)); }
        for (const y of [0.6, 1.6]) ties.push(M4(ex, y, ez, along ? Math.PI / 2 : 0));
      }
      if (Math.random() < (SS.mobile ? 0.12 : 0.24)) sakura(c * S + (c === 0 ? -3 : c === cols - 1 ? 3 : 0), r * S + (r === 0 ? -3 : r === rows - 1 ? 3 : 0), rand(1.1, 1.4), false);
    }
    const bambooTex = surf('woodV', 16, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#5a7a2a'); g.addColorStop(0.5, '#9ab850'); g.addColorStop(1, '#5a7a2a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(40,50,20,0.7)'; for (let y = 10; y < h; y += 22) x.fillRect(0, y, w, 2); });
    bambooTex.repeat.set(1, 3);
    game.instanced(SS.geo('bamboo', () => new THREE.CylinderGeometry(0.045, 0.05, 1, 7)), std(0xffffff, bambooTex, 0.6), poles);
    game.instanced(SS.geo('btie', () => new THREE.CylinderGeometry(0.03, 0.03, S, 5).rotateX(Math.PI / 2)), std(0x4a3a24, null, 0.9), ties);

    SS.mergeStatic(root, sc);

    // ---------- sky: pastel sunset, sun, far hills, a snow-capped mountain and a pagoda ----------
    const skyTex = SS.tex(16, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#5a5aa0'); g.addColorStop(0.3, '#a888c8'); g.addColorStop(0.42, '#f0a8c8'); g.addColorStop(0.48, '#ffc8b0'); g.addColorStop(0.505, '#ffe0b8'); g.addColorStop(0.52, '#c898a8'); g.addColorStop(1, '#6a5060');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
    sky.position.set(W / 2, 0, D / 2); sky.renderOrder = -10; sc.add(sky);
    const sunDir = new V3(0.85, 0.12, -0.5).normalize();
    const sunTex = SS.tex(128, 128, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,250,230,1)'); g.addColorStop(0.2, 'rgba(255,210,170,0.9)'); g.addColorStop(0.55, 'rgba(255,160,180,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    sun.position.copy(sunDir).multiplyScalar(360).add(new V3(W / 2, 0, D / 2)); sun.scale.setScalar(110); sc.add(sun);
    // soft clouds
    const cloudTex = SS.tex(128, 64, (x, w, h) => { for (let i = 0; i < 14; i++) blot(x, rand(w * 0.2, w * 0.8), rand(h * 0.35, h * 0.7), rand(12, 26), '255,230,240', 0.5); });
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false, transparent: true, opacity: rand(0.5, 0.85) }));
      const a = rand(0, 6.28), e = rand(0.08, 0.3); c.position.set(W / 2 + Math.cos(a) * Math.cos(e) * 350, Math.sin(e) * 350, D / 2 + Math.sin(a) * Math.cos(e) * 350); c.scale.set(rand(90, 150), rand(30, 50), 1); sc.add(c);
    }
    // rolling hills in two pastel layers
    for (const [R, hMax, col] of [[330, 34, 0x9a7aa8], [250, 20, 0x7a6a8a]]) {
      const mpos = [], seg = 140; let hPrev = rand(6, hMax);
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, h1 = Math.max(4, Math.min(hMax, hPrev + rand(-4, 4)));
        const p = (a, h) => [W / 2 + Math.cos(a) * R, h, D / 2 + Math.sin(a) * R];
        mpos.push(...p(a0, -5), ...p(a1, -5), ...p(a1, h1), ...p(a0, -5), ...p(a1, h1), ...p(a0, hPrev)); hPrev = h1;
      }
      const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(mpos, 3));
      sc.add(new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: col, fog: false, side: THREE.DoubleSide })));
    }
    // a big snow-capped volcano on the horizon
    const mtn = new THREE.Group(); mtn.position.set(W / 2 - 120, -4, D / 2 - 300); sc.add(mtn);
    const mBody = new THREE.Mesh(new THREE.CylinderGeometry(18, 150, 105, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x8a7aa8, fog: false })); mBody.position.y = 52; mtn.add(mBody);
    const snow = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 52, 32, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xf4eef8, fog: false })); snow.position.y = 89; mtn.add(snow);
    const capTop = new THREE.Mesh(new THREE.CircleGeometry(17.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4eef8, fog: false })); capTop.position.y = 105; mtn.add(capTop);
    // five-storey pagoda silhouette on a far hill
    const pag = new THREE.Group(); pag.position.set(W / 2 + 150, 6, D / 2 - 200); pag.lookAt(W / 2, 6, D / 2); sc.add(pag);
    const pm = new THREE.MeshBasicMaterial({ color: 0x4a3a5a, fog: false });
    for (let i = 0; i < 5; i++) { const s = 1 - i * 0.12; const b = new THREE.Mesh(new THREE.BoxGeometry(9 * s, 5, 9 * s), pm); b.position.y = 2.5 + i * 7; pag.add(b); const rf = new THREE.Mesh(new THREE.ConeGeometry(10 * s, 2.6, 4), pm); rf.rotation.y = Math.PI / 4; rf.position.y = 6.2 + i * 7; pag.add(rf); }
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 10, 6), pm); spire.position.y = 40; pag.add(spire);

    // ---------- light: warm low sun and a pink sky fill ----------
    game.hemi.color.setHex(0xffd0e0); game.hemi.groundColor.setHex(0x6a5048);
    const sunL = new THREE.DirectionalLight(0xffc8a0, 1.35);
    sunL.position.copy(sunDir).multiplyScalar(60).add(new V3(W / 2, 14, D / 2)); sunL.target.position.set(W / 2, 0, D / 2);
    sunL.castShadow = SS.settings().shadows;
    const sh = sunL.shadow; sh.mapSize.setScalar(Math.min(2048, SS.qual().shadowSize * 2)); sh.bias = -0.0008;
    sh.camera.left = -W * 0.7; sh.camera.right = W * 0.7; sh.camera.top = D * 0.95; sh.camera.bottom = -D * 0.95; sh.camera.near = 1; sh.camera.far = 160;
    sc.add(sunL, sunL.target); game.sunLight = sunL;

    // ---------- cherry petals drifting down around the camera ----------
    const N = SS.mobile ? 260 : 800, pp = new Float32Array(N * 3), drift = [];
    for (let i = 0; i < N; i++) { pp[i * 3] = rand(-18, 18); pp[i * 3 + 1] = rand(0, 12); pp[i * 3 + 2] = rand(-18, 18); drift.push(rand(0, 6.28)); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const petalTex = SS.tex(32, 32, (x, s) => { petal(x, s / 2, s / 2, s * 0.36, 0.6, '#ffc0d4'); x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.ellipse(s * 0.44, s * 0.44, s * 0.12, s * 0.06, 0.6, 0, 7); x.fill(); });
    const petals = new THREE.Points(pg, new THREE.PointsMaterial({ map: petalTex, color: 0xffffff, size: 0.16, transparent: true, alphaTest: 0.25, depthWrite: false }));
    petals.frustumCulled = false; sc.add(petals);

    let clock = 0;
    T.update = (dt) => {
      clock += dt;
      const cam = game.camera.position;
      petals.position.set(Math.floor(cam.x / 36) * 36, 0, Math.floor(cam.z / 36) * 36);
      for (let i = 0; i < N; i++) {
        let y = pp[i * 3 + 1] - dt * (0.45 + Math.sin(drift[i]) * 0.15); if (y < 0) y += 12;
        pp[i * 3 + 1] = y; pp[i * 3] += (Math.sin(clock * 1.3 + drift[i]) * 0.5 + 0.35) * dt; pp[i * 3 + 2] += Math.cos(clock * 1.1 + drift[i] * 1.7) * dt * 0.4;
        const wx = pp[i * 3] + petals.position.x - cam.x, wz = pp[i * 3 + 2] + petals.position.z - cam.z;
        if (wx > 18) pp[i * 3] -= 36; else if (wx < -18) pp[i * 3] += 36;
        if (wz > 18) pp[i * 3 + 2] -= 36; else if (wz < -18) pp[i * 3 + 2] += 36;
      }
      pg.attributes.position.needsUpdate = true;
      for (const k of koi) {
        k.a += k.sp * dt / Math.max(0.5, k.r);
        k.f.position.set(k.cx + Math.cos(k.a) * k.r, 0.06, k.cz + Math.sin(k.a) * k.r * 0.7);
        k.f.rotation.y = Math.atan2(-Math.sin(k.a) * Math.sign(k.sp), Math.cos(k.a) * 0.7 * Math.sign(k.sp)) ;
        k.tail.rotation.y = Math.sin(clock * 8 + k.a * 5) * 0.4;
      }
      if (water) water.material.map.offset.set(Math.sin(clock * 0.2) * 0.05, clock * 0.01);
      sunL.castShadow = SS.settings().shadows;
    };
    return T;
  };
})(window.SS);
