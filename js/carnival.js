// DEAD HOURS — "Midway of the Damned": an original abandoned night carnival on a wooden pier over black water.
// Builds weathered pier boards with gaps down to the sea, a rail with string lights along the edge, a striped big top,
// a polka-dot funhouse behind a giant grinning clown face, a game arcade, prize stalls with striped awnings,
// a carousel that still turns on its own, a big wheel turning out over the water, a purple night sky and a low moon.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, S = 2, WALL_H = 3.2;
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const surf = (kind, w, h, draw) => SS.surf(kind, w, h, draw, { sat: 1.05, grade: [1, 0.96, 1.04], clean: 0.25 }); // salt-worn, but still painted loud
  const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V3(sx, sy, sz));
  function box(parent, w, h, d, mat, x, y, z, ry = 0, shadow = true) {
    const m = new THREE.Mesh(SS.geo(`cbox${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  function cyl(parent, rt, rb, h, mat, x, y, z, seg = 12) {
    const m = new THREE.Mesh(SS.geo(`ccyl${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  const noise = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } };
  const BULB = [0xffd040, 0xff3a4a, 0x40d0ff, 0x7aff5a, 0xff70e0];

  // ---------------- textures ----------------
  const boardTex = (base, paint) => surf('wood', 128, 128, (x, s) => { // pier planks: grey salt-bleached boards, dark gaps, nail heads, old paint
    x.fillStyle = '#1a1612'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      const v = rand(-14, 14) | 0, [r, g, b] = base; x.fillStyle = `rgb(${r + v},${g + v},${b + v})`; x.fillRect(0, i * 16 + 1, s, 14);
      for (let k = 0; k < 6; k++) { x.fillStyle = `rgba(0,0,0,${rand(0.05, 0.15)})`; x.fillRect(rand(0, s), i * 16 + rand(2, 13), rand(20, 60), 1); }
      const cut = rand(10, s - 10); x.fillStyle = '#1a1612'; x.fillRect(cut, i * 16 + 1, 1.5, 14);
      x.fillStyle = 'rgba(40,40,44,0.9)'; for (const nx of [cut - 4, cut + 4]) { x.fillRect(nx, i * 16 + 4, 2, 2); x.fillRect(nx, i * 16 + 11, 2, 2); }
    }
    if (paint) for (let i = 0; i < 14; i++) { x.fillStyle = paint; x.globalAlpha = rand(0.4, 0.85); x.fillRect(rand(0, s), rand(0, s), rand(10, 50), rand(6, 16)); x.globalAlpha = 1; }
    noise(x, s, s, 900, 0.14);
  });
  const sawdustTex = () => surf('ground', 128, 128, (x, s) => {
    x.fillStyle = '#8a6a40'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 2200; i++) { x.fillStyle = pick(['#a8844e', '#6a4e2c', '#c09a5a', '#5a4024']); x.fillRect(rand(0, s), rand(0, s), rand(1, 3), 1); }
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(90,10,10,0.35)'; x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(4, 12), rand(3, 8), rand(0, 3), 0, 7); x.fill(); }
  });
  const stripeTex = (a, b, n = 8, vertical = true) => surf('fabric', 128, 128, (x, s) => { // faded canvas stripes
    for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? b : a; if (vertical) x.fillRect((i * s) / n, 0, s / n + 0.5, s); else x.fillRect(0, (i * s) / n, s, s / n + 0.5); }
    for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(30,20,10,${rand(0.08, 0.25)})`; x.fillRect(rand(0, s), rand(0, s), rand(2, 6), rand(20, 70)); } // rain streaks and mildew
    for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(10,6,4,0.8)'; x.beginPath(); x.arc(rand(0, s), rand(0, s), rand(1.5, 4), 0, 7); x.fill(); } // rips
    noise(x, s, s, 600, 0.1);
  });
  const dotsTex = (bg, dots) => surf('plaster', 128, 128, (x, s) => { // the funhouse: polka dots on flaking paint
    x.fillStyle = bg; x.fillRect(0, 0, s, s);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = dots[(r + c) % dots.length]; x.beginPath(); x.arc(c * 32 + (r % 2 ? 16 : 0) + 8, r * 32 + 16, 9, 0, 7); x.fill(); }
    for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(70,60,50,0.6)'; x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(3, 10), rand(2, 6), rand(0, 3), 0, 7); x.fill(); }
    noise(x, s, s, 700, 0.12);
  });
  const boothTex = () => surf('woodV', 64, 128, (x, w, h) => { // arcade boards: red and yellow vertical slats
    for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#c8a020' : '#a81e24'; x.fillRect((i * w) / 4, 0, w / 4, h); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect((i * w) / 4, 0, 1, h); }
    x.fillStyle = '#e8dcc0'; x.fillRect(0, h - 14, w, 4); noise(x, w, h, 500, 0.15);
  });
  const clownTex = () => SS.tex(256, 256, (x, s) => { // a giant painted clown face: white, red grin, hollow eyes
    x.fillStyle = '#e8e0d0'; x.beginPath(); x.ellipse(s / 2, s / 2, s * 0.46, s * 0.48, 0, 0, 7); x.fill();
    x.fillStyle = '#c81a2a'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(s / 2 + sx * 72, 58, 40, 26, sx * 0.4, 0, 7); x.fill(); } // tufts of red hair
    x.fillStyle = '#1a0a10'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(s / 2 + sx * 48, 100, 24, 30, 0, 0, 7); x.fill(); }
    x.strokeStyle = '#3a4ab8'; x.lineWidth = 5; for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(s / 2 + sx * 48, 60); x.lineTo(s / 2 + sx * 48, 70); x.moveTo(s / 2 + sx * 48, 130); x.lineTo(s / 2 + sx * 48, 150); x.stroke(); }
    x.fillStyle = '#e01a1a'; x.beginPath(); x.arc(s / 2, 140, 20, 0, 7); x.fill();
    x.fillStyle = '#c81a2a'; x.beginPath(); x.moveTo(40, 160); x.quadraticCurveTo(s / 2, 270, s - 40, 160); x.quadraticCurveTo(s / 2, 225, 40, 160); x.fill(); // the grin
    x.fillStyle = '#0a0406'; x.beginPath(); x.moveTo(70, 175); x.quadraticCurveTo(s / 2, 250, s - 70, 175); x.quadraticCurveTo(s / 2, 205, 70, 175); x.fill(); // the open mouth is the door
    x.fillStyle = '#f0e8d0'; for (let i = 0; i < 7; i++) { const tx = 82 + i * 15.5; x.beginPath(); x.moveTo(tx, 186 + Math.abs(i - 3) * -2); x.lineTo(tx + 12, 186 + Math.abs(i - 3) * -2); x.lineTo(tx + 6, 200); x.fill(); }
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(60,50,40,${Math.random() * 0.25})`; x.fillRect(rand(0, s), rand(0, s), 2, 2); }
    for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(90,70,50,0.35)'; x.fillRect(rand(30, s - 30), rand(20, 200), rand(2, 4), rand(20, 60)); } // rust runs
  });
  const signTex = (text, bg, fg) => SS.tex(256, 64, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 4; x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = fg; x.font = 'bold 38px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 2);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.3})`; x.fillRect(rand(0, w), rand(0, h), 2, 2); }
  });

  SS.buildCarnival = function (game) {
    const sc = game.scene, th = game.map.theme, cols = game.cols, rows = game.rows;
    const W = cols * S, D = rows * S, items = game.items;
    const T = { update: () => {} };
    const root = new THREE.Group(); // static props: merged at the end
    game.camera.far = 900; game.camera.updateProjectionMatrix();
    const tile = (c, r) => game.tile(c, r);
    const scan = (ch) => { const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (tile(c, r) === ch) out.push({ c, r }); return out; };
    const bbox = (list) => ({ c0: Math.min(...list.map((t) => t.c)), c1: Math.max(...list.map((t) => t.c)), r0: Math.min(...list.map((t) => t.r)), r1: Math.max(...list.map((t) => t.r)) });
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const bulbMats = BULB.map((c) => new THREE.MeshBasicMaterial({ color: c }));
    const bulbGeo = SS.geo('cbulb', () => new THREE.SphereGeometry(0.06, 8, 6));
    const bulbs = BULB.map(() => []); // instanced at the end, one mesh per colour
    const addBulb = (x, y, z, k) => bulbs[k % BULB.length].push(M4(x, y, z));

    // ---------- the water, and the pier on its piles ----------
    const waterTex = SS.tex(256, 256, (x, s) => {
      x.fillStyle = '#05070c'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${pick(['120,140,190', '80,90,140', '200,150,220'])},${rand(0.05, 0.25)})`; x.lineWidth = 1; const y = rand(0, s), x0 = rand(0, s); x.beginPath(); x.moveTo(x0, y); x.quadraticCurveTo(x0 + 10, y - 2, x0 + rand(14, 30), y); x.stroke(); }
    });
    waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(60, 60);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x1a2030, map: waterTex, roughness: 0.15, metalness: 0.6 }));
    water.rotation.x = -Math.PI / 2; water.position.set(W / 2, -2.2, D / 2); water.receiveShadow = true; sc.add(water);

    const tilePlane = new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2);
    const planks = [], midway = [], inner = [], gaps = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = tile(c, r);
      if (ch === 'w') { gaps.push({ c, r }); continue; }
      const ft = game.floorType(c, r), m = M4(c * S, 0, r * S, (r * 7 + c) % 2 ? 0 : Math.PI);
      (ft === ',' ? inner : ft === '-' ? midway : planks).push(m);
    }
    game.instanced(tilePlane, std(0xffffff, boardTex([104, 98, 90]), 0.9), planks, false);
    game.instanced(tilePlane, std(0xffffff, boardTex([96, 74, 70], 'rgba(150,30,40,0.9)'), 0.85), midway, false); // the midway: old red paint worn off the boards
    game.instanced(tilePlane, std(0xffffff, sawdustTex(), 0.95), inner, false);
    const pierBelow = new THREE.Mesh(new THREE.BoxGeometry(W, 0.4, D), std(0x2a241e, null, 0.95)); pierBelow.position.set(W / 2 - S / 2, -0.21, D / 2 - S / 2); root.add(pierBelow);
    // piles: thick posts under the edge and down through every gap, black with weed and barnacles at the waterline
    const pileM = [], pileGeo = new THREE.CylinderGeometry(0.22, 0.26, 1, 8).translate(0, 0.5, 0);
    for (let c = 0; c < cols; c += 2) for (const r of [-0.6, rows - 0.4]) pileM.push(M4(c * S, -3, r * S, 0, 1, 3, 1));
    for (let r = 0; r < rows; r += 2) for (const c of [-0.6, cols - 0.4]) pileM.push(M4(c * S, -3, r * S, 0, 1, 3, 1));
    for (const g of gaps) for (const [a, b] of [[-0.6, -0.6], [0.6, 0.6]]) pileM.push(M4(g.c * S + a, -3, g.r * S + b, 0, 1, 3, 1));
    game.instanced(pileGeo, std(0x1e1a16, null, 0.95), pileM, false);
    if (gaps.length) { // the holes: broken board ends hanging over the dark
      const holeWater = new THREE.MeshStandardMaterial({ color: 0x0a1018, map: waterTex, roughness: 0.1, metalness: 0.7 });
      for (const g of gaps) {
        const hw = new THREE.Mesh(tilePlane, holeWater); hw.position.set(g.c * S, -1.6, g.r * S); sc.add(hw);
        for (const [dc, dr] of DIRS) {
          if (tile(g.c + dc, g.r + dr) === 'w') continue;
          for (let i = 0; i < 3; i++) {
            const along = dc !== 0, b = box(root, along ? rand(0.25, 0.6) : 0.3, 0.06, along ? 0.3 : rand(0.25, 0.6), std(0x5a5248, null, 0.95), g.c * S + dc * 0.85 + (along ? 0 : -0.6 + i * 0.6), -0.03, g.r * S + dr * 0.85 + (along ? -0.6 + i * 0.6 : 0));
            b.rotation.z = along ? rand(-0.4, 0.1) * dc : 0; b.rotation.x = along ? 0 : rand(-0.4, 0.1) * dr;
          }
        }
      }
    }

    // ---------- the edge: a white rail with string lights, life rings ----------
    const posts = [], rails = [];
    const railMat = std(0xd8d0c4, null, 0.7);
    let edgeN = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (tile(c, r) !== '#') continue;
      for (const [dc, dr] of DIRS) {
        const nc = c + dc, nr = r + dr;
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || tile(nc, nr) === '#') continue;
        const ex = c * S + dc * (S / 2 - 0.1), ez = r * S + dr * (S / 2 - 0.1), along = dc === 0;
        posts.push(M4(ex + (along ? -0.9 : 0), 0.6, ez + (along ? 0 : -0.9)));
        for (const y of [0.55, 1.15]) rails.push(M4(ex, y, ez, along ? Math.PI / 2 : 0));
        for (let i = 0; i < 3; i++) addBulb(ex + (along ? -0.66 + i * 0.66 : 0), 1.25 + Math.sin(i * 1.4) * 0.03, ez + (along ? 0 : -0.66 + i * 0.66), edgeN++);
        if ((c * 7 + r * 3) % 11 === 0) { // a life ring hung on the rail
          const ring = new THREE.Mesh(SS.geo('lifering', () => new THREE.TorusGeometry(0.32, 0.09, 8, 16)), std(0xe0e0d8, stripeTex('#e8e4dc', '#c81e24', 8), 0.7));
          ring.position.set(ex - dc * 0.08, 0.85, ez - dr * 0.08); ring.rotation.y = along ? 0 : Math.PI / 2; root.add(ring);
        }
      }
    }
    game.instanced(SS.geo('crPost', () => new THREE.BoxGeometry(0.12, 1.2, 0.12)), railMat, posts);
    game.instanced(SS.geo('crRail', () => new THREE.BoxGeometry(0.07, 0.07, S).rotateY(Math.PI / 2)), railMat, rails);

    // ---------- buildings: the big top (j), the funhouse (h), the arcade (k) ----------
    const wallGeo = new THREE.BoxGeometry(S, WALL_H, S).translate(0, WALL_H / 2, 0);
    const WALL = { j: std(0xffffff, stripeTex('#c81e2a', '#ece2cc', 8), 0.9), h: std(0xffffff, dotsTex('#4a2a6a', ['#e8c020', '#30b0a0', '#e04080']), 0.8), k: std(0xffffff, boothTex(), 0.8) };
    const doorOf = (b, ch) => { // the gap in the building's outline, and which way it faces
      for (let r = b.r0; r <= b.r1; r++) for (let c = b.c0; c <= b.c1; c++) {
        if (tile(c, r) === ch || !(r === b.r0 || r === b.r1 || c === b.c0 || c === b.c1)) continue;
        return { c, r, dir: r === b.r1 ? [0, 1] : r === b.r0 ? [0, -1] : c === b.c1 ? [1, 0] : [-1, 0] };
      }
      return { c: (b.c0 + b.c1) / 2, r: b.r1, dir: [0, 1] };
    };
    const gold = std(0xd8a838, null, 0.35, { metalness: 0.7 }), dark = std(0x1a1418, null, 0.7);
    let bigTopFlag = null;
    for (const ch of 'jhk') {
      const tiles = items.filter((it) => it.ch === ch);
      if (!tiles.length) continue;
      game.instanced(wallGeo, WALL[ch], tiles.map((t) => M4(t.c * S, 0, t.r * S)));
      const b = bbox(tiles), x0 = b.c0 * S - S / 2, x1 = b.c1 * S + S / 2, z0 = b.r0 * S - S / 2, z1 = b.r1 * S + S / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const door = doorOf(b, ch), dx = door.c * S, dz = door.r * S, [fx, fz] = door.dir, face = Math.atan2(fx, fz);
      // a lintel over the door, so the walls read as one building
      const lin = box(root, fx ? 0.5 : S, 0.6, fx ? S : 0.5, WALL[ch], dx, WALL_H - 0.3, dz); lin.castShadow = false;
      if (ch === 'j') { // the big top: a striped cone of canvas on a king pole, a scalloped valance, a pennant
        const rad = Math.hypot(x1 - x0, z1 - z0) / 2 + 0.4;
        const canvas = std(0xffffff, stripeTex('#c81e2a', '#ece2cc', 16), 0.9, { side: THREE.DoubleSide }); canvas.map.repeat.set(2, 1);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, 5.2, 32, 1, true), canvas); cone.position.set(cx, WALL_H + 2.6, cz); cone.castShadow = true; root.add(cone);
        const val = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.6, 32, 1, true), std(0xffffff, stripeTex('#e8c040', '#2a3a8a', 32), 0.85, { side: THREE.DoubleSide })); val.position.set(cx, WALL_H - 0.25, cz); root.add(val);
        for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; addBulb(cx + Math.cos(a) * (rad + 0.05), WALL_H + 0.05, cz + Math.sin(a) * (rad + 0.05), i); }
        cyl(root, 0.09, 0.12, 2.4, gold, cx, WALL_H + 6, cz, 8);
        const flag = new THREE.Mesh(SS.geo('cflag', () => new THREE.PlaneGeometry(1.4, 0.7).translate(0.7, 0, 0)), std(0xc81e2a, null, 0.8, { side: THREE.DoubleSide }));
        flag.position.set(cx, WALL_H + 6.9, cz); sc.add(flag); bigTopFlag = flag;
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.98, rad * 0.98, 0.02, 32), std(0x2a1a14, null, 0.9)); ring.position.set(cx, WALL_H - 0.02, cz); ring.rotation.x = Math.PI; root.add(ring); // ceiling inside
        // inside: a ring curb in sawdust, a tipped-over podium, a trapeze hanging still
        const curb = new THREE.Mesh(new THREE.TorusGeometry(Math.min(x1 - x0, z1 - z0) * 0.3, 0.12, 6, 28), std(0xc81e2a, null, 0.7)); curb.rotation.x = Math.PI / 2; curb.position.set(cx, 0.1, cz); root.add(curb);
        const pod = cyl(root, 0.5, 0.6, 0.5, std(0xffffff, stripeTex('#2a3a8a', '#e8c040', 12), 0.8), cx + 2.2, 0.5, cz - 0.6, 16); pod.rotation.z = Math.PI / 2;
        for (const s of [-1, 1]) { const rope = cyl(root, 0.012, 0.012, 1.4, dark, cx + s * 0.6, WALL_H + 0.6, cz + 1, 4); rope.castShadow = false; }
        box(root, 1.3, 0.06, 0.06, gold, cx, WALL_H - 0.1, cz + 1, 0, false);
        // a painted banner over the door
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), std(0xffffff, signTex('BIG TOP', '#2a1a40', '#f0c040'), 0.7));
        sign.position.set(dx + fx * 1.05, WALL_H + 0.3, dz + fz * 1.05); sign.rotation.y = face; root.add(sign);
      } else if (ch === 'h') { // the funhouse: flat roof with a striped parapet, a giant clown face over the door
        box(root, x1 - x0 + 0.2, 0.3, z1 - z0 + 0.2, dark, cx, WALL_H + 0.15, cz);
        for (let i = 0; i < Math.round((x1 - x0) / 0.8); i++) for (const z of [z0, z1]) box(root, 0.4, 0.5, 0.25, i % 2 ? gold : std(0x30b0a0, null, 0.7), x0 + 0.4 + i * 0.8, WALL_H + 0.55, z);
        const face0 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), std(0xffffff, clownTex(), 0.75, { transparent: true, alphaTest: 0.3 }));
        face0.position.set(dx + fx * 1.03, 2.35, dz + fz * 1.03); face0.rotation.y = face; root.add(face0);
        for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, px = Math.cos(a) * 2.3, py = Math.sin(a) * 2.35; addBulb(dx + fx * 1.08 + (fz ? px : 0), 2.35 + py, dz + fz * 1.08 + (fx ? px : 0), i * 2 + 1); }
        const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), std(0x1a1020, null, 0.9)); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, WALL_H - 0.01, cz); root.add(ceil);
        // inside: warped mirrors on the walls
        const mirror = std(0xb8c8d8, null, 0.05, { metalness: 1 });
        for (const it of tiles) for (const [ddc, ddr] of DIRS) {
          const n = tile(it.c + ddc, it.r + ddr); if (n !== ',' && game.floorType(it.c + ddc, it.r + ddr) !== ',') continue;
          if (!game.interior[(it.r + ddr) * cols + it.c + ddc] || (it.c * 5 + it.r) % 2) continue;
          const m = new THREE.Mesh(SS.geo('cmirror', () => { const g = new THREE.PlaneGeometry(1.2, 2.2, 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 1.2) * Math.PI) * 0.12); g.computeVertexNormals(); return g; }), mirror);
          m.position.set(it.c * S + ddc * 1.02, 1.3, it.r * S + ddr * 1.02); m.rotation.y = Math.atan2(ddc, ddr); root.add(m);
        }
      } else { // the arcade: striped awning, a lit sign, a peaked false front
        box(root, x1 - x0 + 0.2, 0.3, z1 - z0 + 0.2, dark, cx, WALL_H + 0.15, cz);
        const front = new THREE.Mesh(new THREE.PlaneGeometry(fx ? z1 - z0 : x1 - x0, 1.6), WALL.k); front.position.set(cx + fx * ((x1 - x0) / 2 + 0.02), WALL_H + 0.8, cz + fz * ((z1 - z0) / 2 + 0.02)); front.rotation.y = face; root.add(front);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: signTex('ARCADE', '#1a0a20', '#ff4aa0') }));
        sign.position.set(cx + fx * ((x1 - x0) / 2 + 0.05), WALL_H + 0.8, cz + fz * ((z1 - z0) / 2 + 0.05)); sign.rotation.y = face; root.add(sign);
        const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), std(0x2a1a14, null, 0.9)); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, WALL_H - 0.01, cz); root.add(ceil);
        // inside: two dead arcade cabinets against the back wall
        for (const s of [-0.6, 0.6]) {
          const cab = new THREE.Group(); cab.position.set(cx - fx * ((x1 - x0) / 2 - 1.4) + (fz ? s : 0), 0, cz - fz * ((z1 - z0) / 2 - 1.4) + (fx ? s : 0)); cab.rotation.y = face; root.add(cab);
          box(cab, 0.7, 1.7, 0.6, std(0x1a1a30, null, 0.6), 0, 0.85, 0);
          const scr = new THREE.Mesh(SS.geo('cscr', () => new THREE.PlaneGeometry(0.5, 0.4)), new THREE.MeshBasicMaterial({ color: 0x1a3a2a })); scr.position.set(0, 1.3, 0.31); cab.add(scr);
        }
      }
    }

    // ---------- the carousel: still turning, nobody riding ----------
    const caro = scan('o');
    let carousel = null; const horses = [];
    if (caro.length) {
      const b = bbox(caro), cx = ((b.c0 + b.c1) / 2) * S, cz = ((b.r0 + b.r1) / 2) * S, R = Math.min(b.c1 - b.c0 + 1, b.r1 - b.r0 + 1) * S / 2 - 0.15;
      const base = cyl(root, R, R + 0.05, 0.35, std(0x3a2030, null, 0.7), cx, 0.18, cz, 32); base.castShadow = false;
      carousel = new THREE.Group(); carousel.position.set(cx, 0, cz); sc.add(carousel);
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 0.05, 32), std(0xffffff, boardTex([120, 90, 70]), 0.8)); deck.position.y = 0.38; deck.receiveShadow = true; carousel.add(deck);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3.2, 16), std(0xffffff, dotsTex('#c81e2a', ['#e8c040']), 0.6)); core.position.y = 1.95; core.castShadow = true; carousel.add(core);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(R + 0.3, 1.5, 24, 1, true), std(0xffffff, stripeTex('#e8c040', '#c81e2a', 24), 0.8, { side: THREE.DoubleSide }));
      canopy.position.y = 4.1; canopy.castShadow = true; carousel.add(canopy);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.3, R + 0.3, 0.5, 24, 1, true), std(0xffffff, stripeTex('#2a3a8a', '#ece2cc', 24), 0.8, { side: THREE.DoubleSide })); skirt.position.y = 3.15; carousel.add(skirt);
      const topper = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), gold); topper.position.y = 4.95; carousel.add(topper);
      const cbulbs = [];
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, bl = new THREE.Mesh(bulbGeo, bulbMats[i % 2 ? 0 : 1]); bl.position.set(Math.cos(a) * (R + 0.32), 2.92, Math.sin(a) * (R + 0.32)); carousel.add(bl); cbulbs.push(bl); }
      const hide = [std(0xe8e0d0, null, 0.45), std(0x1a1418, null, 0.45), std(0xc8a070, null, 0.45)], saddle = [std(0xc81e2a, null, 0.5), std(0x2a3a8a, null, 0.5), std(0x30a080, null, 0.5)];
      const pole = std(0xd8b048, null, 0.25, { metalness: 0.8 });
      for (let i = 0; i < 8; i++) { // painted horses on twisted brass poles; a couple have lost their heads
        const a = (i / 8) * Math.PI * 2, rr = R - 0.75, h = new THREE.Group();
        h.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); h.rotation.y = -a; carousel.add(h);
        const p = new THREE.Mesh(SS.geo('cpole', () => new THREE.CylinderGeometry(0.04, 0.04, 3.0, 8)), pole); p.position.y = 1.9; h.add(p);
        const body = new THREE.Group(); body.position.y = 1.25; h.add(body); horses.push({ g: body, ph: i * 0.8 });
        const hm = hide[i % 3];
        box(body, 0.32, 0.36, 0.95, hm, 0, 0, 0);
        box(body, 0.34, 0.08, 0.4, saddle[i % 3], 0, 0.21, 0);
        if (i !== 3 && i !== 6) { const neck = box(body, 0.2, 0.55, 0.22, hm, 0, 0.3, 0.45); neck.rotation.x = 0.45; box(body, 0.2, 0.22, 0.42, hm, 0, 0.55, 0.68); box(body, 0.06, 0.4, 0.12, saddle[(i + 1) % 3], 0, 0.42, 0.36); }
        for (const [lx, lz, rx] of [[-0.1, 0.38, -0.9], [0.1, 0.38, -0.3], [-0.1, -0.38, 0.8], [0.1, -0.38, 0.4]]) { const leg = box(body, 0.08, 0.5, 0.08, hm, lx, -0.32, lz); leg.rotation.x = rx; }
        const tail = box(body, 0.06, 0.4, 0.06, dark, 0, 0.0, -0.5); tail.rotation.x = -0.6;
      }
      carousel.userData.bulbs = cbulbs;
    }

    // ---------- prize stalls (c), crates (x) ----------
    const awn = [stripeTex('#c81e2a', '#ece2cc', 6), stripeTex('#2a3a8a', '#e8c040', 6), stripeTex('#30a080', '#ece2cc', 6)].map((t) => std(0xffffff, t, 0.85, { side: THREE.DoubleSide }));
    const counter = std(0xffffff, boothTex(), 0.8), prizeMats = [0xe84080, 0x40b0e8, 0xe8c040, 0x8a60d8, 0x60c060].map((c) => std(c, null, 0.95));
    const stallFace = (c, r) => { // face the open boards: prefer the midway
      let best = DIRS[2], bs = -1;
      for (const d of DIRS) { const n = tile(c + d[0], r + d[1]), ft = game.floorType(c + d[0], r + d[1]); const s = n === '#' || 'cxwhjko'.includes(n) ? -1 : ft === '-' ? 3 : 2; if (s > bs) { bs = s; best = d; } }
      return best;
    };
    let stallN = 0;
    for (const it of items) {
      const x = it.c * S, z = it.r * S;
      if (it.ch === 'L') game.addLamp(x, z, th, false);
      else if (it.ch === 'c') {
        const [fx, fz] = stallFace(it.c, it.r), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(fx, fz); root.add(g);
        box(g, 1.9, 1.05, 0.5, counter, 0, 0.53, 0.65);
        box(g, 1.9, 2.6, 0.1, counter, 0, 1.3, -0.85);
        for (const s of [-0.9, 0.9]) box(g, 0.08, 2.6, 0.08, dark, s, 1.3, 0.85);
        const aw = box(g, 2.1, 0.04, 1.9, awn[stallN % 3], 0, 2.55, 0.05); aw.rotation.x = 0.22;
        for (let i = 0; i < 6; i++) addBulb(x + (fz ? (-0.9 + i * 0.36) * (fz > 0 ? 1 : -1) : fx * 0.98), 2.3, z + (fx ? (-0.9 + i * 0.36) * (fx > 0 ? -1 : 1) : fz * 0.98), stallN + i);
        // prizes: rows of plush heads on the back shelf, a pyramid of milk bottles on the counter
        for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) {
          const p = new THREE.Mesh(SS.geo('cprize', () => new THREE.SphereGeometry(0.15, 8, 6)), pick(prizeMats)); p.position.set(-0.72 + i * 0.36, 1.45 + k * 0.42, -0.68); g.add(p);
          for (const s of [-1, 1]) { const e = new THREE.Mesh(SS.geo('cprizeE', () => new THREE.SphereGeometry(0.06, 6, 4)), p.material); e.position.set(p.position.x + s * 0.11, p.position.y + 0.12, -0.7); g.add(e); }
        }
        box(g, 1.9, 0.05, 0.3, dark, 0, 1.28, -0.7); box(g, 1.9, 0.05, 0.3, dark, 0, 1.7, -0.7);
        if (stallN % 2 === 0) for (const [bx, by] of [[-0.2, 0], [0, 0], [0.2, 0], [-0.1, 0.22], [0.1, 0.22], [0, 0.44]]) cyl(g, 0.06, 0.08, 0.22, std(0xd8d8d0, null, 0.3), bx, 1.17 + by, 0.65, 8);
        stallN++;
      } else if (it.ch === 'x') { // crates of prizes and a barrel of rope
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
        const wood = std(0x6a5038, null, 0.9);
        box(g, 0.8, 0.8, 0.8, wood, -0.3, 0.4, 0.1, rand(-0.3, 0.3)); box(g, 0.6, 0.6, 0.6, wood, 0.45, 0.3, -0.2, rand(-0.3, 0.3)); box(g, 0.55, 0.55, 0.55, wood, -0.25, 1.07, 0.05, rand(-0.5, 0.5));
        cyl(g, 0.3, 0.3, 0.75, std(0x3a4a5a, null, 0.6, { metalness: 0.4 }), 0.4, 0.38, 0.5, 12);
      }
    }

    // ---------- string lights strung between the lamp posts across the midway ----------
    const wires = [], lampsL = scan('L');
    const pairs = [];
    for (let i = 0; i < lampsL.length; i++) for (let j = i + 1; j < lampsL.length; j++) {
      const a = lampsL[i], b = lampsL[j], d = Math.hypot(a.c - b.c, a.r - b.r);
      if (d >= 3 && d <= 9) pairs.push([a, b, d]);
    }
    pairs.sort((p, q) => p[2] - q[2]);
    const deg = new Map(); let k0 = 0;
    for (const [a, b] of pairs) {
      const ka = `${a.c},${a.r}`, kb = `${b.c},${b.r}`; if ((deg.get(ka) || 0) >= 2 || (deg.get(kb) || 0) >= 2) continue;
      deg.set(ka, (deg.get(ka) || 0) + 1); deg.set(kb, (deg.get(kb) || 0) + 1);
      const ax = a.c * S, az = a.r * S, bx = b.c * S, bz = b.r * S, n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.6);
      let px = ax, py = 4.1, pz = az;
      for (let i = 1; i <= n; i++) {
        const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = 4.1 - Math.sin(t * Math.PI) * 0.9;
        wires.push(px, py, pz, x, y, z); px = x; py = y; pz = z;
        if (i < n) addBulb(x, y - 0.08, z, k0++);
      }
    }
    if (wires.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); sc.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x14100e }))); }

    // all the little bulbs: one instanced mesh per colour, chasing in turn
    const bulbIM = bulbs.map((list, k) => game.instanced(bulbGeo, bulbMats[k], list, false));

    SS.mergeStatic(root, sc);

    // ---------- the big wheel, out over the water ----------
    const wheelAt = new V3(W + 26, 0, D * 0.42);
    const sil = new THREE.MeshBasicMaterial({ color: 0x120c1a, fog: false });
    const wheelBase = new THREE.Group(); wheelBase.position.copy(wheelAt); wheelBase.lookAt(W / 2, 0, D / 2); sc.add(wheelBase);
    const WR = 20, HUB = WR + 4;
    for (const s of [-1, 1]) for (const lean of [-1, 1]) { // A-frame legs on a barge
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.7, HUB + 3, 0.7), sil); leg.position.set(lean * 7, (HUB + 2) / 2 - 2, s * 1.6); leg.rotation.z = lean * -0.29; wheelBase.add(leg);
    }
    const barge = new THREE.Mesh(new THREE.BoxGeometry(24, 2, 9), sil); barge.position.y = -1.6; wheelBase.add(barge);
    const wheel = new THREE.Group(); wheel.position.y = HUB; wheelBase.add(wheel);
    const wb = [];
    for (const s of [-1.2, 1.2]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(WR, 0.25, 6, 64), sil); rim.position.z = s; wheel.add(rim);
      const rim2 = new THREE.Mesh(new THREE.TorusGeometry(WR * 0.55, 0.18, 6, 48), sil); rim2.position.z = s; wheel.add(rim2);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, sp = new THREE.Mesh(new THREE.BoxGeometry(0.18, WR, 0.18).translate(0, WR / 2, 0), sil); sp.rotation.z = a; sp.position.z = s; wheel.add(sp); }
    }
    const wbMats = [new THREE.MeshBasicMaterial({ color: 0xffd040, fog: false }), new THREE.MeshBasicMaterial({ color: 0xff3a6a, fog: false }), new THREE.MeshBasicMaterial({ color: 0x40d0ff, fog: false })];
    for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2, bl = new THREE.Mesh(SS.geo('cwbulb', () => new THREE.SphereGeometry(0.22, 6, 4)), wbMats[i % 3]); bl.position.set(Math.cos(a) * WR, Math.sin(a) * WR, 1.4); wheel.add(bl); wb.push(bl); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, bl = new THREE.Mesh(SS.geo('cwbulb2', () => new THREE.SphereGeometry(0.18, 6, 4)), wbMats[(i + 1) % 3]); bl.position.set(Math.cos(a) * WR * 0.55, Math.sin(a) * WR * 0.55, 1.35); wheel.add(bl); }
    const hubM = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.2, 16).rotateX(Math.PI / 2), sil); wheel.add(hubM);
    const gondolas = [];
    for (let i = 0; i < 16; i++) { // cars that hang level as the wheel turns; one swings loose
      const a = (i / 16) * Math.PI * 2, gnd = new THREE.Group(); gnd.position.set(Math.cos(a) * WR, Math.sin(a) * WR, 0); wheel.add(gnd);
      const car = new THREE.Mesh(SS.geo('cgond', () => new THREE.BoxGeometry(2.0, 1.6, 2.0).translate(0, -1.6, 0)), sil); gnd.add(car);
      const roof = new THREE.Mesh(SS.geo('cgroof', () => new THREE.ConeGeometry(1.4, 0.8, 4).rotateY(Math.PI / 4).translate(0, -0.4, 0)), sil); gnd.add(roof);
      gondolas.push({ g: gnd, loose: i === 5 });
    }
    // a far helter-skelter tower and a dead coaster's lift hill, black against the sky
    const far = new THREE.Group(); far.position.set(W / 2 - 60, 0, -70); sc.add(far);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 4.5, 28, 12), sil); tower.position.y = 14; far.add(tower);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(4.2, 6, 12), sil); hat.position.y = 31; far.add(hat);
    for (let i = 0; i < 40; i++) { const a = i * 0.5, chute = new THREE.Mesh(SS.geo('cchute', () => new THREE.BoxGeometry(3, 0.4, 1.6)), sil); chute.position.set(Math.cos(a) * (3.4 + i * 0.05), 27 - i * 0.65, Math.sin(a) * (3.4 + i * 0.05)); chute.rotation.y = -a; far.add(chute); }
    const coaster = new THREE.Group(); coaster.position.set(-50, 0, D + 40); sc.add(coaster);
    for (let i = 0; i < 26; i++) { const x = i * 4, y = i < 10 ? i * 3.2 : i < 13 ? 30 - (i - 10) * 2 : Math.max(4, 24 - (i - 13) * 4 + Math.sin(i) * 6); const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, y, 0.5), sil); post.position.set(x, y / 2, 0); coaster.add(post); const tr = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 2.5), sil); tr.position.set(x, y, 0); coaster.add(tr); }
    coaster.lookAt(W / 2, 0, D / 2);

    // ---------- the sky: bruised violet, a low swollen moon, stars ----------
    const skyTex = SS.tex(16, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#05030c'); g.addColorStop(0.35, '#140a26'); g.addColorStop(0.47, '#3a1a44'); g.addColorStop(0.5, '#6a2a4a'); g.addColorStop(0.53, '#120a14'); g.addColorStop(1, '#020204');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
    sky.position.set(W / 2, 0, D / 2); sky.renderOrder = -10; sc.add(sky);
    const moonDir = new V3(-0.55, 0.32, -0.75).normalize();
    const moonTex = SS.tex(128, 128, (x, s) => {
      const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,230,200,1)'); g.addColorStop(0.42, 'rgba(255,215,180,1)'); g.addColorStop(0.46, 'rgba(255,160,140,0.35)'); g.addColorStop(1, 'rgba(255,120,120,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(160,120,110,0.35)'; x.beginPath(); x.arc(s / 2 + rand(-20, 20), s / 2 + rand(-20, 20), rand(3, 9), 0, 7); x.fill(); }
    });
    const moon = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ map: moonTex, transparent: true, fog: false, depthWrite: false }));
    moon.position.copy(moonDir).multiplyScalar(360).add(new V3(W / 2, 0, D / 2)); moon.lookAt(W / 2, 0, D / 2); moon.renderOrder = -9; sc.add(moon);
    const NS = 700, sp = new Float32Array(NS * 3);
    for (let i = 0; i < NS; i++) { const a = rand(0, 6.28), e = Math.asin(rand(0.08, 1)); sp[i * 3] = W / 2 + Math.cos(a) * Math.cos(e) * 380; sp[i * 3 + 1] = Math.sin(e) * 380; sp[i * 3 + 2] = D / 2 + Math.sin(a) * Math.cos(e) * 380; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sc.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xd8d0ff, size: 1.4, sizeAttenuation: false, fog: false })));

    // ---------- light: cold moonlight from behind the wheel, a violet sky fill, the warm midway ----------
    game.hemi.color.setHex(0x8a70c0); game.hemi.groundColor.setHex(0x1a1018);
    const moonL = new THREE.DirectionalLight(0xc8b8ff, 0.75);
    moonL.position.copy(moonDir).multiplyScalar(60).add(new V3(W / 2, 14, D / 2)); moonL.target.position.set(W / 2, 0, D / 2);
    moonL.castShadow = SS.settings().shadows;
    const sh = moonL.shadow; sh.mapSize.setScalar(Math.min(2048, SS.qual().shadowSize * 2)); sh.bias = -0.0008;
    sh.camera.left = -W * 0.8; sh.camera.right = W * 0.8; sh.camera.top = D * 1.0; sh.camera.bottom = -D * 1.0; sh.camera.near = 1; sh.camera.far = 170;
    sc.add(moonL, moonL.target); game.sunLight = moonL;

    // ---------- sea mist drifting across the boards ----------
    const NM = SS.mobile ? 30 : 70, mist = [];
    const mistMat = new THREE.MeshBasicMaterial({ map: SS.tex(64, 64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(200,190,230,0.22)'); g.addColorStop(1, 'rgba(200,190,230,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }), transparent: true, depthWrite: false });
    for (let i = 0; i < NM; i++) { const m = new THREE.Mesh(SS.geo('cmist', () => new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2)), mistMat); m.position.set(rand(-10, W + 10), rand(0.15, 0.7), rand(-10, D + 10)); m.renderOrder = 2; sc.add(m); mist.push({ m, sp: rand(0.3, 0.8) }); }

    let clock = 0, chase = 0;
    T.update = (dt) => {
      clock += dt;
      if (carousel) { carousel.rotation.y += dt * 0.32; for (const h of horses) h.g.position.y = 1.25 + Math.sin(clock * 1.9 + h.ph) * 0.22; }
      wheel.rotation.z += dt * 0.05;
      for (const gd of gondolas) { gd.g.rotation.z = -wheel.rotation.z + (gd.loose ? Math.sin(clock * 0.9) * 0.5 : Math.sin(clock * 0.7 + gd.g.position.x) * 0.04); }
      if (bigTopFlag) bigTopFlag.rotation.y = Math.sin(clock * 1.3) * 0.4 + 0.6;
      // the lights chase: every half second the colours step round; now and then the whole midway browns out
      chase += dt;
      const brown = Math.sin(clock * 0.37) > 0.985 ? 0.25 : 1;
      if (chase > 0.45) { chase = 0; const last = bulbMats[bulbMats.length - 1].color.getHex(); for (let k = bulbMats.length - 1; k > 0; k--) bulbMats[k].color.setHex(bulbMats[k - 1].color.getHex()); bulbMats[0].color.setHex(last); }
      for (let k = 0; k < bulbIM.length; k++) if (bulbIM[k]) bulbIM[k].visible = brown > 0.5 || k % 2 === 0;
      if (carousel) { const on = Math.floor(clock * 3) % 2; carousel.userData.bulbs.forEach((b, i) => { b.material = bulbMats[(i + on) % 2]; }); }
      for (const m of mist) { m.m.position.x += m.sp * dt; if (m.m.position.x > W + 14) m.m.position.x = -14; }
      waterTex.offset.set(clock * 0.004, Math.sin(clock * 0.2) * 0.01);
      moonL.castShadow = SS.settings().shadows;
    };
    return T;
  };
})(window.SS);
