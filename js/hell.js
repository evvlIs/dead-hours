// DEAD HOURS — Hellmouth: an original demonic outdoor map.
// Volcanic ash ground with glowing cracks, a river of lava under stone bridges, a ruined black temple with a
// horned idol and a ritual circle, impaled bodies, rune obelisks, bone piles, braziers, a blood-red sky with a
// blood moon and lightning, embers rising from the lava and ash falling.
(function (SS) {
  const V3 = THREE.Vector3, S = 2, WALL_H = 3.2, PI = Math.PI, rand = SS.rand, UP = new V3(0, 1, 0);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const surf = (kind, w, h, draw) => SS.surf(kind, w, h, draw, { sat: 0.9, grade: [1.02, 0.98, 0.96] }); // realistic, keeping hell's reds
  const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  const speck = (x, s, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const crack = (x, s, n, w0, w1, col, glow) => { // jagged random-walk cracks
    x.save(); if (glow) { x.shadowColor = glow; x.shadowBlur = 8; }
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let k = 0; k < n; k++) {
      let px = rand(0, s), py = rand(0, s), a = rand(0, PI * 2);
      x.strokeStyle = col(); x.lineWidth = rand(w0, w1); x.beginPath(); x.moveTo(px, py);
      for (let i = 0; i < 12; i++) { a += rand(-0.8, 0.8); px += Math.cos(a) * rand(5, 15); py += Math.sin(a) * rand(5, 15); x.lineTo(px, py); }
      x.stroke();
    }
    x.restore();
  };
  function glyph(x, cx, cy, r) { // an invented rune: a few strokes and sometimes a ring
    x.beginPath(); const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) { const a = rand(0, PI * 2), b = a + rand(1.5, 3); x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.lineTo(cx + Math.cos(b) * r * rand(0.3, 1), cy + Math.sin(b) * r * rand(0.3, 1)); }
    if (Math.random() < 0.5) { x.moveTo(cx + r * 0.45, cy); x.arc(cx, cy, r * 0.45, 0, PI * 2); }
    x.stroke();
  }
  // ---------- textures ----------
  const ashTex = () => surf('ground', 256, 256, (x, s) => {
    x.fillStyle = '#2a1c18'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 50; i++) blot(x, rand(0, s), rand(0, s), rand(10, 50), pick(['20,12,10', '60,30,20', '45,20,16', '10,6,6']), rand(0.25, 0.6));
    speck(x, s, 6000, 0.22, 0.3);
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(190,180,170,${rand(0.05, 0.22)})`; x.fillRect(rand(0, s), rand(0, s), 1, 1); }
    crack(x, s, 10, 0.8, 1.6, () => 'rgba(10,4,4,0.8)');
  });
  const glowCrackTex = (n = 7) => SS.tex(256, 256, (x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); crack(x, s, n, 1, 2.6, () => `rgba(255,${rand(70, 150) | 0},20,1)`, 'rgba(255,60,0,1)'); });
  const obsidianTex = () => surf('stone', 128, 128, (x, s) => {
    x.fillStyle = '#080505'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = pick(['#1a1312', '#130e0e', '#1d1514', '#171111']); x.fillRect((i * s) / 2 + 2, (j * s) / 2 + 2, s / 2 - 4, s / 2 - 4); }
    speck(x, s, 900, 0.15, 0.4);
    crack(x, s, 3, 0.6, 1.2, () => 'rgba(150,24,10,0.7)');
    const g = x.createLinearGradient(0, 0, s, s); g.addColorStop(0, 'rgba(120,80,140,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s);
  });
  const lavaTex = () => SS.tex(256, 256, (x, s) => {
    x.fillStyle = '#ff6a0a'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) blot(x, rand(0, s), rand(0, s), rand(10, 40), pick(['255,200,40', '255,150,20', '255,90,0']), rand(0.4, 0.8));
    for (let i = 0; i < 30; i++) { // dark cooling crust plates
      x.fillStyle = `rgba(${rand(40, 80) | 0},${rand(8, 20) | 0},6,${rand(0.55, 0.85)})`; x.beginPath();
      const cx = rand(0, s), cy = rand(0, s), r = rand(8, 22);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2, rr = r * rand(0.6, 1); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      x.fill();
    }
    crack(x, s, 14, 1, 2.5, () => 'rgba(255,240,150,0.9)', 'rgba(255,200,60,1)');
  });
  const basaltTex = () => surf('stone', 128, 128, (x, s) => {
    x.fillStyle = '#0c0808'; x.fillRect(0, 0, s, s);
    const n = 4, h = s / n;
    for (let r = 0; r < n; r++) { const off = r % 2 ? s / 4 : 0; for (let c = -1; c < 3; c++) { x.fillStyle = pick(['#241c1a', '#1a1414', '#2a201d', '#181212']); x.fillRect((c * s) / 2 + off + 2, r * h + 2, s / 2 - 4, h - 4); } }
    speck(x, s, 1600, 0.2, 0.35);
    for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(6, 20), '70,0,0', 0.35); // old blood
  });
  const runeTex = (w = 128, h = 128, cols = 3, rowsN = 2) => SS.tex(w, h, (x) => { // emissive map: carved glyphs that glow
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ff3a10'; x.shadowColor = '#ff2000'; x.shadowBlur = 6; x.lineWidth = 2.2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) glyph(x, ((i + 0.5) * w) / cols + rand(-3, 3), ((j + 0.5) * h) / rowsN + rand(-4, 4), Math.min(w / cols, h / rowsN) * 0.28);
  });
  const sigilTex = () => SS.tex(512, 512, (x, s) => { // the ritual circle: rings, a seven-pointed star, runes
    x.clearRect(0, 0, s, s); const c = s / 2;
    x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 10;
    x.lineWidth = 7; x.beginPath(); x.arc(c, c, s * 0.46, 0, PI * 2); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.arc(c, c, s * 0.39, 0, PI * 2); x.stroke();
    x.beginPath(); x.arc(c, c, s * 0.14, 0, PI * 2); x.stroke();
    x.lineWidth = 4; x.beginPath();
    for (let i = 0; i <= 7; i++) { const a = -PI / 2 + (i * 3 * PI * 2) / 7, px = c + Math.cos(a) * s * 0.39, py = c + Math.sin(a) * s * 0.39; if (i) x.lineTo(px, py); else x.moveTo(px, py); }
    x.stroke();
    x.lineWidth = 2.5; for (let i = 0; i < 21; i++) { const a = (i / 21) * PI * 2; glyph(x, c + Math.cos(a) * s * 0.425, c + Math.sin(a) * s * 0.425, 9); }
  });
  const dotTex = (rgb) => SS.tex(32, 32, (x, s) => blot(x, s / 2, s / 2, s / 2, rgb, 1));

  function box(parent, w, h, d, mat, x, y, z, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Mesh(SS.geo(`hb${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function limb(parent, r0, r1, len, from, dir, mat, seg = 6) { // a tapered cylinder from a point along a direction; returns its end
    const d = dir.clone().normalize();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, seg).translate(0, len / 2, 0), mat);
    m.position.copy(from); m.quaternion.setFromUnitVectors(UP, d); m.castShadow = true; parent.add(m);
    return from.clone().addScaledVector(d, len);
  }
  function horn(parent, from, dir, r, n, len, bend, mat) { // a curling horn made of tapering segments
    let p = from.clone(); const d = dir.clone().normalize(), axis = new V3(1, 0, 0);
    for (let i = 0; i < n; i++) { const rr = r * (1 - i / n); p = limb(parent, rr, rr * 0.8, len, p, d, mat, 8); d.applyAxisAngle(axis, bend).normalize(); }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.25, len, 8).translate(0, len / 2, 0), mat); tip.position.copy(p); tip.quaternion.setFromUnitVectors(UP, d); parent.add(tip);
  }

  SS.buildHell = function (game) {
    const sc = game.scene, th = game.map.theme, cols = game.cols, rows = game.rows;
    const W = cols * S, D = rows * S, mobile = SS.mobile;
    const T = { update: () => {} };
    const root = new THREE.Group(); // static props: merged into a few big meshes at the end
    game.camera.far = 900; game.camera.updateProjectionMatrix();
    const tile = (c, r) => game.tile(c, r);
    const scan = (ch) => { const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (tile(c, r) === ch) out.push({ c, r }); return out; };
    const fire = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const flames = []; // small flames that flicker (candles)

    // ---------- ground: ash with glowing cracks, obsidian paths ----------
    const ash = ashTex(), cracks = glowCrackTex(); const rep = [(cols + 50) / 3, (rows + 50) / 3]; ash.repeat.set(...rep); cracks.repeat.set(...rep);
    const groundMat = std(0xffffff, ash, 0.95, { emissive: 0xff5a1a, emissiveMap: cracks, emissiveIntensity: 0.9 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W + 100, D + 100), groundMat);
    ground.rotation.x = -PI / 2; ground.position.set(W / 2 - S / 2, 0, D / 2 - S / 2); ground.receiveShadow = true; sc.add(ground);
    const tilePlane = new THREE.PlaneGeometry(S, S).rotateX(-PI / 2), path = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if ('#hwn'.includes(tile(c, r))) continue;
      if (game.floorType(c, r) === '-') path.push(M4(c * S, 0.012, r * S, (Math.floor(Math.random() * 4) * PI) / 2));
    }
    game.instanced(tilePlane, std(0xffffff, obsidianTex(), 0.6, { metalness: 0.1 }), path, false);

    // ---------- the lava river (world-space UVs so every pool flows together) ----------
    const lt = lavaTex(), lavaMat = new THREE.MeshBasicMaterial({ map: lt });
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!'wn'.includes(tile(c, r))) continue;
        let c1 = c; while (c1 + 1 < cols && 'wn'.includes(tile(c1 + 1, r))) c1++;
        const x0 = c * S - S / 2, x1 = c1 * S + S / 2, z0 = r * S - S / 2, z1 = r * S + S / 2;
        const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, 0.03, (z0 + z1) / 2);
        const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 7, -P.getZ(i) / 7);
        sc.add(new THREE.Mesh(g, lavaMat));
        c = c1;
      }
    }
    const lavaTiles = scan('w');
    const rockGeo = SS.geo('hellRock', () => new THREE.DodecahedronGeometry(1, 0));
    const rockMat = std(0x1c1412, null, 0.9), bankMat = std(0x1a1210, null, 0.9, { emissive: 0x4a0a00, emissiveIntensity: 0.7 });
    const bank = [];
    for (const t of lavaTiles) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if ('wn#'.includes(tile(t.c + dc, t.r + dr))) continue;
      for (let k = 0; k < 3; k++) {
        const along = rand(-0.9, 0.9), x = t.c * S + dc * (S / 2) + (dr ? along : 0), z = t.r * S + dr * (S / 2) + (dc ? along : 0);
        bank.push(M4(x, 0.02, z, rand(0, 6), rand(0.25, 0.45), rand(0.12, 0.25), rand(0.25, 0.45), rand(-0.3, 0.3), rand(-0.3, 0.3)));
      }
    }
    game.instanced(rockGeo, bankMat, bank, false);
    const lavaLights = [];
    if (lavaTiles.length) { // a few warm lights from the lava itself
      const sorted = lavaTiles.slice().sort((a, b) => a.c - b.c), n = mobile ? 1 : 3;
      for (let i = 0; i < n; i++) {
        const t = sorted[Math.floor(((i + 0.5) / n) * sorted.length)];
        const L = new THREE.PointLight(0xff5a14, 1.6, 15, 1.6); L.position.set(t.c * S, 0.9, t.r * S); sc.add(L); lavaLights.push(L);
      }
    }

    // ---------- stone bridges with skull posts ----------
    const stoneTex = basaltTex(), stone = std(0xffffff, stoneTex, 0.85), boneM = std(0xcfc3a5, null, 0.7);
    for (const b of scan('n')) {
      const x = b.c * S, z = b.r * S;
      box(root, S + 0.04, 0.14, S + 0.02, stone, x, 0.02, z);
      for (const s of [-1, 1]) {
        if (tile(b.c + s, b.r) !== 'w') continue;
        box(root, 0.24, 0.5, S, stone, x + s * (S / 2 - 0.12), 0.32, z);
        if (tile(b.c, b.r - 1) !== 'n' || tile(b.c, b.r + 1) !== 'n') {
          const end = tile(b.c, b.r - 1) !== 'n' ? -1 : 1;
          box(root, 0.34, 0.9, 0.34, stone, x + s * (S / 2 - 0.12), 0.45, z + end * (S / 2 - 0.17));
          const sk = new THREE.Mesh(SS.G.skull(), boneM); sk.position.set(x + s * (S / 2 - 0.12), 1.0, z + end * (S / 2 - 0.17)); sk.scale.setScalar(1.3); sk.rotation.y = end > 0 ? 0 : PI; root.add(sk);
        }
      }
    }

    // ---------- the ruined black temple ----------
    const hTiles = scan('h'), wg = new THREE.BoxGeometry(S, WALL_H, S).translate(0, WALL_H / 2, 0);
    const plain = [], runed = [];
    for (const t of hTiles) (Math.random() < 0.3 ? runed : plain).push(M4(t.c * S, 0, t.r * S));
    const wallTex = basaltTex(); wallTex.repeat.set(1, 1.6);
    const runeWall = std(0x8a7c78, wallTex, 0.85, { emissive: 0xff3010, emissiveMap: runeTex(), emissiveIntensity: 1 });
    game.instanced(wg, std(0x8a7c78, wallTex, 0.85), plain);
    game.instanced(wg, runeWall, runed);
    const isH = (c, r) => tile(c, r) === 'h';
    for (const t of hTiles) {
      const x = t.c * S, z = t.r * S, horiz = isH(t.c - 1, t.r) || isH(t.c + 1, t.r), vert = isH(t.c, t.r - 1) || isH(t.c, t.r + 1);
      const end = !(isH(t.c - 1, t.r) && isH(t.c + 1, t.r)) && !(isH(t.c, t.r - 1) && isH(t.c, t.r + 1));
      if ((horiz && vert) || end) { // corners and broken ends: tall pillars with a horned skull on top
        const p = new THREE.Mesh(SS.geo('hPillar', () => new THREE.CylinderGeometry(0.58, 0.68, 4.6, 8).translate(0, 2.3, 0)), stone); p.position.set(x, 0, z); p.castShadow = true; root.add(p);
        box(root, 1.5, 0.3, 1.5, stone, x, 4.7, z, PI / 4);
        const sk = new THREE.Mesh(SS.G.skull(), boneM); sk.position.set(x, 5.05, z); sk.scale.setScalar(2.2); sk.rotation.y = rand(0, 6); root.add(sk);
        for (const s of [-1, 1]) horn(root, new V3(x + s * 0.16, 5.15, z), new V3(s * 0.8, 0.6, -0.2), 0.07, 4, 0.18, 0.5, std(0x2a1a14, null, 0.5));
      } else if (Math.random() < 0.6) { // a broken course of blocks on top
        box(root, S * rand(0.4, 0.9), rand(0.3, 1.1), S * rand(0.5, 0.95), stone, x + rand(-0.3, 0.3), WALL_H + rand(0, 0.3), z + rand(-0.3, 0.3), rand(-0.12, 0.12));
      }
      if (Math.random() < 0.3) { const sp = new THREE.Mesh(SS.geo('hSpike', () => new THREE.ConeGeometry(0.12, 1.0, 6).translate(0, 0.5, 0)), stone); sp.position.set(x + rand(-0.6, 0.6), WALL_H, z + rand(-0.6, 0.6)); root.add(sp); }
    }

    // ---------- dead trees: black, twisted, clawing at the sky ----------
    const charred = std(0x140e0c, null, 0.95);
    function deadTree(x, z, sc0) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); g.scale.setScalar(sc0); root.add(g);
      let p = new V3(), d = new V3(rand(-0.15, 0.15), 1, rand(-0.15, 0.15)), r = 0.2; const tips = [];
      for (let i = 0; i < 3; i++) {
        p = limb(g, r, r * 0.75, rand(1.0, 1.4), p, d, charred); r *= 0.75;
        d = d.clone().add(new V3(rand(-0.45, 0.45), 0, rand(-0.45, 0.45))).normalize();
        if (i >= 1) tips.push([p.clone(), r]);
      }
      for (let k = 0; k < 5; k++) {
        const [bp, br] = pick(tips); let q = bp.clone(), rr = br * 0.85; const dir = new V3(rand(-1, 1), rand(0.2, 0.9), rand(-1, 1)).normalize();
        for (let j = 0; j < 3; j++) { q = limb(g, rr, rr * 0.6, rand(0.5, 0.9) * (1 - j * 0.2), q, dir, charred, 5); rr *= 0.6; dir.add(new V3(rand(-0.6, 0.6), rand(-0.3, 0.4), rand(-0.6, 0.6))).normalize(); }
      }
    }
    // ---------- impaled bodies ----------
    const Z = SS.zombieMats(), blood = std(0x4a0404, null, 0.25), wood = std(0x2a1a10, null, 0.9);
    function impaled(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
      const tilt = rand(-0.07, 0.07);
      const stake = new THREE.Mesh(SS.geo('stake', () => new THREE.CylinderGeometry(0.015, 0.07, 3.4, 7).translate(0, 1.7, 0)), wood); stake.rotation.z = tilt; stake.castShadow = true; g.add(stake);
      const tip = new THREE.Mesh(SS.geo('stakeTip', () => new THREE.ConeGeometry(0.03, 0.4, 6).translate(0, 0.2, 0)), blood); tip.position.set(-Math.sin(tilt) * 3.0, 3.0 * Math.cos(tilt), 0); tip.rotation.z = tilt; g.add(tip);
      const skin = pick(Z.skins), cloth = pick(Z.tops), legs = pick(Z.legs || Z.tops);
      const body = new THREE.Group(); body.position.set(-Math.sin(tilt) * 1.9, 1.9, 0); body.rotation.set(rand(-0.25, 0.25), 0, rand(-0.4, 0.4)); g.add(body);
      body.add(new THREE.Mesh(SS.geo('impT', () => new THREE.CylinderGeometry(0.17, 0.14, 0.62, 8)), cloth));
      const head = new THREE.Mesh(SS.geo('impH', () => new THREE.SphereGeometry(0.12, 10, 8)), skin); head.position.set(0, 0.34, 0.12); body.add(head);
      for (const s of [-1, 1]) {
        const a = new THREE.Mesh(SS.geo('impA', () => new THREE.CylinderGeometry(0.045, 0.04, 0.62, 6).translate(0, -0.31, 0)), skin); a.position.set(s * 0.21, 0.24, 0); a.rotation.set(rand(-0.3, 0.3), 0, s * rand(0.08, 0.45)); body.add(a);
        const l = new THREE.Mesh(SS.geo('impL', () => new THREE.CylinderGeometry(0.065, 0.05, 0.85, 6).translate(0, -0.42, 0)), legs); l.position.set(s * 0.09, -0.3, 0); l.rotation.set(rand(-0.15, 0.45), 0, s * rand(0, 0.2)); body.add(l);
      }
      const st = new THREE.Mesh(SS.geo('bstreak', () => new THREE.BoxGeometry(0.035, 1.7, 0.03).translate(0, 0.85, 0)), blood); st.position.set(0.035, 0.1, 0.02); st.rotation.z = tilt; g.add(st);
      game.fx.decal('pool', new V3(x, 0, z), UP, rand(0.9, 1.4), undefined, rand(0, 6), true);
    }
    // ---------- obelisks with burning runes ----------
    const obMat = std(0x0e0a0a, null, 0.3, { metalness: 0.4, emissive: 0xff2a10, emissiveMap: runeTex(128, 256, 4, 6), emissiveIntensity: 1 });
    function obelisk(x, z) {
      box(root, 1.1, 0.35, 1.1, stone, x, 0.175, z, rand(-0.2, 0.2));
      const shaft = new THREE.Mesh(SS.geo('obShaft', () => new THREE.CylinderGeometry(0.24, 0.4, 3.6, 4, 1).rotateY(PI / 4).translate(0, 2.15, 0)), obMat); shaft.position.set(x, 0, z); shaft.castShadow = true; root.add(shaft);
      const cap = new THREE.Mesh(SS.geo('obCap', () => new THREE.ConeGeometry(0.34, 0.7, 4).rotateY(PI / 4).translate(0, 4.3, 0)), stone); cap.position.set(x, 0, z); root.add(cap);
    }
    // ---------- bone piles ----------
    function bones(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      for (let i = 0; i < 4; i++) { const sk = new THREE.Mesh(SS.G.skull(), boneM); sk.position.set(rand(-0.35, 0.35), rand(0.08, 0.3), rand(-0.35, 0.35)); sk.rotation.set(rand(-0.6, 0.6), rand(0, 6), rand(-0.6, 0.6)); sk.scale.setScalar(rand(0.9, 1.2)); g.add(sk); }
      for (let i = 0; i < 11; i++) {
        const len = rand(0.25, 0.5), bn = new THREE.Mesh(SS.geo('bone' + Math.round(len * 20), () => new THREE.CylinderGeometry(0.022, 0.022, len, 5).rotateZ(PI / 2)), boneM);
        bn.position.set(rand(-0.45, 0.45), rand(0.03, 0.22), rand(-0.45, 0.45)); bn.rotation.set(rand(-0.4, 0.4), rand(0, 6), rand(-0.3, 0.3)); g.add(bn);
        for (const s of [-1, 1]) { const k = new THREE.Mesh(SS.geo('boneK', () => new THREE.SphereGeometry(0.035, 6, 5)), boneM); k.position.set(s * len / 2, 0, 0); bn.add(k); }
      }
    }
    // ---------- candles ----------
    const wax = std(0xd8ccb0, null, 0.6);
    function candle(x, z, h = rand(0.14, 0.3)) {
      const c = new THREE.Mesh(SS.geo('cndl' + Math.round(h * 50), () => new THREE.CylinderGeometry(0.04, 0.05, h, 8)), wax); c.position.set(x, h / 2, z); root.add(c);
      const f = new THREE.Mesh(SS.geo('cflame', () => new THREE.ConeGeometry(0.025, 0.09, 6).translate(0, 0.045, 0)), fire); f.position.set(x, h + 0.01, z); sc.add(f); flames.push(f);
    }

    // ---------- the idol: a horned demon on a throne at the back of the temple ----------
    const eyes = [];
    const idolMat = std(0x0e0908, null, 0.6, { metalness: 0.15, emissive: 0xff4a10, emissiveMap: glowCrackTex(10), emissiveIntensity: 0.9 });
    function idol(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); // faces +z (the temple entrance)
      box(g, 3.4, 0.5, 2.8, stone, 0, 0.25, 0); box(g, 2.8, 0.5, 2.3, stone, 0, 0.75, -0.1);
      box(g, 2.4, 0.6, 1.5, stone, 0, 1.3, -0.45);                                                     // throne seat
      box(g, 2.6, 3.4, 0.45, stone, 0, 2.7, -1.0);                                                     // throne back
      for (const s of [-1, 0, 1]) { const sp = new THREE.Mesh(SS.geo('thSpike', () => new THREE.ConeGeometry(0.2, 1.2, 6).translate(0, 0.6, 0)), stone); sp.position.set(s * 0.95, 4.4, -1.0); sp.scale.y = s ? 1 : 1.5; g.add(sp); }
      for (const s of [-1, 1]) {
        box(g, 0.6, 0.55, 1.3, idolMat, s * 0.46, 1.88, 0.0);                                         // thighs
        box(g, 0.48, 0.95, 0.5, idolMat, s * 0.5, 1.45, 0.6, 0, -0.08);                               // shins
        const hoof = new THREE.Mesh(SS.geo('hoof', () => new THREE.CylinderGeometry(0.2, 0.28, 0.25, 8)), std(0x0a0606, null, 0.4)); hoof.position.set(s * 0.5, 1.12, 0.68); g.add(hoof);
      }
      const torso = new THREE.Mesh(SS.geo('idTorso', () => new THREE.CylinderGeometry(0.62, 0.46, 1.5, 10)), idolMat); torso.position.set(0, 2.85, -0.35); torso.rotation.x = 0.1; torso.castShadow = true; g.add(torso);
      box(g, 1.35, 0.7, 0.7, idolMat, 0, 3.25, -0.25, 0, 0.1);                                        // chest
      for (let i = 0; i < 4; i++) box(g, 0.9 - i * 0.08, 0.06, 0.1, idolMat, 0, 2.95 - i * 0.18, 0.12 - i * 0.02); // ribs showing
      for (const s of [-1, 1]) {
        const sh = new THREE.Mesh(SS.geo('idSh', () => new THREE.SphereGeometry(0.36, 12, 10)), idolMat); sh.position.set(s * 0.82, 3.45, -0.3); g.add(sh);
        const el = limb(g, 0.22, 0.18, 1.0, new V3(s * 0.85, 3.4, -0.3), new V3(s * 0.15, -0.85, 0.5), idolMat, 8);
        const hd = limb(g, 0.17, 0.14, 0.8, el, new V3(-s * 0.1, -0.35, 0.95), idolMat, 8);
        const hand = new THREE.Mesh(SS.geo('idHand', () => new THREE.SphereGeometry(0.2, 10, 8)), idolMat); hand.position.copy(hd); g.add(hand);
        for (let k = 0; k < 4; k++) { const cl = new THREE.Mesh(SS.geo('idClaw', () => new THREE.ConeGeometry(0.045, 0.32, 6).translate(0, 0.16, 0)), boneM); cl.position.copy(hd).add(new V3((k - 1.5) * 0.08, -0.05, 0.12)); cl.quaternion.setFromUnitVectors(UP, new V3((k - 1.5) * 0.15, -0.7, 0.7).normalize()); g.add(cl); }
        // wings: torn membranes spread behind the throne
        const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.lineTo(1.2, 1.5); wing.lineTo(2.9, 2.2); wing.lineTo(2.5, 1.1); wing.lineTo(3.1, 0.3); wing.lineTo(2.2, 0.2); wing.lineTo(2.5, -0.8); wing.lineTo(1.5, -0.4); wing.lineTo(1.2, -1.4); wing.lineTo(0.6, -0.5); wing.lineTo(0, 0);
        const wm = new THREE.Mesh(new THREE.ShapeGeometry(wing), std(0x1a0c0a, null, 0.6, { side: THREE.DoubleSide, emissive: 0x3a0604, emissiveIntensity: 0.5 }));
        wm.position.set(s * 0.6, 3.5, -1.3); wm.scale.set(s, 1, 1); wm.rotation.y = s * -0.5; g.add(wm);
        for (const [a, b] of [[[0, 0], [2.9, 2.2]], [[0, 0], [3.1, 0.3]], [[0, 0], [2.5, -0.8]], [[0, 0], [1.2, -1.4]]]) { // wing bones
          const from = new V3(s * 0.6, 3.5, -1.3), to = new V3(s * 0.6 + s * b[0] * Math.cos(0.5), 3.5 + b[1], -1.3 - b[0] * Math.sin(0.5));
          limb(g, 0.06, 0.03, from.distanceTo(to), from, to.clone().sub(from), idolMat, 5);
        }
      }
      box(g, 0.32, 0.4, 0.32, idolMat, 0, 3.72, -0.3);                                                // neck
      const head = new THREE.Mesh(SS.geo('idHead', () => new THREE.SphereGeometry(0.42, 14, 12)), idolMat); head.position.set(0, 4.15, -0.2); head.scale.set(1, 1.1, 1.05); g.add(head);
      box(g, 0.5, 0.28, 0.48, idolMat, 0, 3.92, 0.12);                                                // snout and jaw
      box(g, 0.7, 0.1, 0.2, idolMat, 0, 4.3, 0.16, 0, -0.2);                                          // brow
      for (let i = 0; i < 6; i++) { const tth = new THREE.Mesh(SS.geo('idTooth', () => new THREE.ConeGeometry(0.03, 0.12, 5)), boneM); tth.position.set(-0.19 + i * 0.075, 3.75, 0.34); tth.rotation.x = PI; g.add(tth); }
      for (const s of [-1, 1]) {
        horn(g, new V3(s * 0.3, 4.4, -0.25), new V3(s * 0.9, 0.7, -0.2), 0.14, 6, 0.32, 0.38, std(0x2a1a14, null, 0.45));
        const e = new THREE.Mesh(SS.geo('idEye', () => new THREE.SphereGeometry(0.07, 10, 8)), new THREE.MeshBasicMaterial({ color: 0xff3a10 })); e.position.set(x + s * 0.16, 4.18, z + 0.18); sc.add(e);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex('255,60,10'), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.copy(e.position); halo.scale.setScalar(0.6); sc.add(halo); eyes.push(halo);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 6, 48), new THREE.MeshBasicMaterial({ color: 0xff3010 })); ring.position.set(x, 4.2, z - 0.85); sc.add(ring); eyes.push(ring); // a burning halo behind the head
      for (let i = 0; i < 9; i++) candle(x + rand(-1.5, 1.5), z + 1.25 + rand(-0.1, 0.12), rand(0.14, 0.34)); // candles on the bottom step
      game.fx.decal('pool', new V3(x, 0, z + 1.9), UP, 2.0, undefined, rand(0, 6), true);
    }

    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = tile(c, r), x = c * S, z = r * S;
      if (ch === 'T') deadTree(x + rand(-0.12, 0.12), z + rand(-0.12, 0.12), rand(0.9, 1.2));
      else if (ch === 'q') impaled(x, z);
      else if (ch === 'o') obelisk(x, z);
      else if (ch === 'x') bones(x, z);
      else if (ch === 'D') idol(x, z);
      else if (ch === 'L') game.addLamp(x, z, th, false);
    }
    // ---------- the ritual circle ----------
    const sigils = [];
    for (const u of scan('u')) {
      const x = u.c * S, z = u.r * S;
      const sig = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigilTex(), color: 0xff2a10, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
      sig.position.set(x, 0.035, z); sc.add(sig); sigils.push(sig);
      game.fx.decal('pool', new V3(x, 0, z), UP, 1.3, undefined, 0, true);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2 - PI / 2; candle(x + Math.cos(a) * 2.3, z + Math.sin(a) * 2.3); }
    }
    // scattered bones and skulls on the ash
    const skulls = [];
    for (let i = 0; i < (mobile ? 14 : 30); i++) {
      const t = pick(game.floors); if (!t) break;
      skulls.push(M4(t.c * S + rand(-0.8, 0.8), 0.06, t.r * S + rand(-0.8, 0.8), rand(0, 6), 1, 1, 1, rand(-0.5, 0.5), rand(-0.5, 0.5)));
    }
    game.instanced(SS.G.skull().clone(), boneM, skulls, false);

    // ---------- the edge: jagged black rock, spires all around ----------
    const cliff = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (tile(c, r) !== '#') continue;
      for (let k = 0; k < 2; k++) cliff.push(M4(c * S + rand(-0.6, 0.6), rand(-0.2, 0.3), r * S + rand(-0.6, 0.6), rand(0, 6), rand(0.9, 1.4), rand(1.4, 3.2), rand(0.9, 1.4), rand(-0.15, 0.15), rand(-0.15, 0.15)));
    }
    game.instanced(rockGeo, rockMat, cliff);
    const spires = [];
    for (let i = 0; i < (mobile ? 50 : 100); i++) {
      const a = rand(0, PI * 2), x = W / 2 + Math.cos(a) * (W / 2 + rand(3, 30)), z = D / 2 + Math.sin(a) * (D / 2 + rand(3, 30));
      spires.push(M4(x, -0.5, z, rand(0, 6), rand(1.5, 3.5), rand(4, 13), rand(1.5, 3.5), rand(-0.12, 0.12), rand(-0.12, 0.12)));
    }
    game.instanced(SS.geo('hSpire', () => new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0)), rockMat, spires, false);

    SS.mergeStatic(root, sc);

    // ---------- sky: blood red, a blood moon, black clouds, burning mountains ----------
    const skyTex = SS.tex(16, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0a0101'); g.addColorStop(0.3, '#2a0404'); g.addColorStop(0.44, '#6a0c06'); g.addColorStop(0.5, '#b8280a'); g.addColorStop(0.53, '#5a0a04'); g.addColorStop(1, '#120202');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), skyMat); sky.position.set(W / 2, 0, D / 2); sky.renderOrder = -10; sc.add(sky);
    const moonDir = new V3(-0.55, 0.42, -0.72).normalize();
    const moonTex = SS.tex(256, 256, (x, s) => {
      const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,140,110,1)'); g.addColorStop(0.27, 'rgba(220,40,20,1)'); g.addColorStop(0.31, 'rgba(150,10,6,0.85)'); g.addColorStop(0.5, 'rgba(120,8,4,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 12; i++) blot(x, s / 2 + rand(-s * 0.18, s * 0.18), s / 2 + rand(-s * 0.18, s * 0.18), rand(6, 18), '90,0,0', 0.5); // craters
    });
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false, transparent: true }));
    moon.position.copy(moonDir).multiplyScalar(360).add(new V3(W / 2, 0, D / 2)); moon.scale.setScalar(130); sc.add(moon);
    const cloudTex = SS.tex(128, 64, (x, w, h) => { for (let i = 0; i < 16; i++) blot(x, rand(w * 0.15, w * 0.85), rand(h * 0.3, h * 0.7), rand(12, 26), pick(['20,2,2', '40,6,4', '10,0,0']), 0.7); });
    const clouds = [];
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false, transparent: true, opacity: rand(0.6, 0.9) }));
      const a = rand(0, 6.28), e = rand(0.1, 0.4); c.scale.set(rand(110, 180), rand(35, 60), 1); sc.add(c); clouds.push({ c, a, e, sp: rand(0.004, 0.01) });
    }
    // burning mountains: a jagged ring on the horizon and three volcanoes
    const ring = (R, hMax, col) => {
      const pos = [], seg = 120; let hp = rand(8, hMax), first = hp;
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * PI * 2, a1 = ((i + 1) / seg) * PI * 2, h1 = i === seg - 1 ? first : Math.max(5, Math.min(hMax, hp + rand(-7, 7) + (Math.random() < 0.1 ? 14 : 0)));
        const p = (a, h) => [W / 2 + Math.cos(a) * R, h, D / 2 + Math.sin(a) * R];
        pos.push(...p(a0, -2), ...p(a1, -2), ...p(a1, h1), ...p(a0, -2), ...p(a1, h1), ...p(a0, hp)); hp = h1;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, fog: false, side: THREE.DoubleSide })));
    };
    ring(330, 46, 0x2a0606); ring(250, 26, 0x120303);
    const glowTex = dotTex('255,90,20'), volcanoes = [];
    for (let i = 0; i < 3; i++) {
      const a = moonDir.x < 0 ? rand(0.2, 1.4) + i * 1.9 : i * 2.1, R = rand(270, 310), h = rand(70, 110);
      const v = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.14, h * 0.95, h, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x160404, fog: false, side: THREE.DoubleSide })); // a volcano with an open crater
      v.position.set(W / 2 + Math.cos(a) * R, h / 2 - 4, D / 2 + Math.sin(a) * R); sc.add(v);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); gl.position.set(v.position.x, h - 6, v.position.z); gl.scale.set(60, 40, 1); sc.add(gl); volcanoes.push(gl);
    }

    // ---------- light: red moonlight with shadows, a hot ground glow, lightning ----------
    game.hemi.color.setHex(0xff7050); game.hemi.groundColor.setHex(0x3a0804);
    const moonL = new THREE.DirectionalLight(0xff5a3a, 1.05);
    moonL.position.copy(moonDir).multiplyScalar(60).add(new V3(W / 2, 14, D / 2)); moonL.target.position.set(W / 2, 0, D / 2);
    moonL.castShadow = SS.settings().shadows;
    const sh = moonL.shadow; sh.mapSize.setScalar(Math.min(2048, SS.qual().shadowSize * 2)); sh.bias = -0.0008;
    sh.camera.left = -W * 0.75; sh.camera.right = W * 0.75; sh.camera.top = D * 1.0; sh.camera.bottom = -D * 1.0; sh.camera.near = 1; sh.camera.far = 170;
    sc.add(moonL, moonL.target); game.sunLight = moonL;
    const flashL = new THREE.DirectionalLight(0xffd8d0, 0); flashL.position.set(W / 2 + 40, 90, D / 2 - 60); sc.add(flashL);
    const boltGeo = new THREE.BufferGeometry(), boltP = new Float32Array(26 * 3); boltGeo.setAttribute('position', new THREE.BufferAttribute(boltP, 3));
    const bolt = new THREE.Line(boltGeo, new THREE.LineBasicMaterial({ color: 0xffe8e0, fog: false, transparent: true, opacity: 1 })); bolt.visible = false; bolt.frustumCulled = false; sc.add(bolt);
    const strike = () => {
      const a = rand(0, PI * 2), R = rand(160, 260); let x = W / 2 + Math.cos(a) * R, z = D / 2 + Math.sin(a) * R, y = 150;
      for (let i = 0; i < 26; i++) { boltP[i * 3] = x; boltP[i * 3 + 1] = y; boltP[i * 3 + 2] = z; x += rand(-9, 9); z += rand(-9, 9); y -= 6; }
      boltGeo.attributes.position.needsUpdate = true;
      const d = Math.min(3, R / 120), out = SS.Audio.ctx ? SS.Audio.bus(0, 0.6) : 0; // thunder rolls in after the flash
      if (out) { SS.Audio.noise(3.2, 0.2, 140, 'lowpass', d, out, 0.7, 50); SS.Audio.noise(0.5, 0.14, 700, 'lowpass', d, out, 0.7, 200); SS.Audio.tone(48, 1.6, 'sine', 0.12, 32, d + 0.05, out); }
    };

    // ---------- embers rising from the lava, ash drifting down ----------
    const N = mobile ? 220 : 650, ep = new Float32Array(N * 3), ev = [];
    for (let i = 0; i < N; i++) { ep[i * 3] = rand(-18, 18); ep[i * 3 + 1] = rand(0, 10); ep[i * 3 + 2] = rand(-18, 18); ev.push(rand(0.6, 1.6)); }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
    const embers = new THREE.Points(eg, new THREE.PointsMaterial({ map: dotTex('255,140,40'), color: 0xffffff, size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    embers.frustumCulled = false; sc.add(embers);
    const NA = mobile ? 120 : 320, ap = new Float32Array(NA * 3);
    for (let i = 0; i < NA; i++) { ap[i * 3] = rand(-18, 18); ap[i * 3 + 1] = rand(0, 10); ap[i * 3 + 2] = rand(-18, 18); }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
    const ashP = new THREE.Points(ag, new THREE.PointsMaterial({ map: dotTex('160,150,145'), color: 0xffffff, size: 0.09, transparent: true, depthWrite: false, opacity: 0.8 }));
    ashP.frustumCulled = false; sc.add(ashP);
    // smoke rising off the lava
    const smokeTex = dotTex('60,30,28'), smokes = [];
    for (let i = 0; i < (mobile ? 4 : 9) && lavaTiles.length; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); sc.add(s);
      smokes.push({ s, t: rand(0, 6), life: rand(5, 8), x: 0, z: 0 });
    }
    const wrap = (P, i, cx, cz) => {
      const wx = P[i * 3] - cx, wz = P[i * 3 + 2] - cz;
      if (wx > 18) P[i * 3] -= 36; else if (wx < -18) P[i * 3] += 36;
      if (wz > 18) P[i * 3 + 2] -= 36; else if (wz < -18) P[i * 3 + 2] += 36;
    };

    let clock = 0, boltT = rand(4, 8), flash = 0, flashes = 0, bubbleT = 1;
    T.update = (dt) => {
      clock += dt;
      lt.offset.set(clock * 0.018, clock * 0.03);                                              // the lava flows
      groundMat.emissiveIntensity = 0.75 + Math.sin(clock * 0.9) * 0.2 + Math.sin(clock * 2.3) * 0.08;
      obMat.emissiveIntensity = 0.75 + Math.sin(clock * 1.7) * 0.35; runeWall.emissiveIntensity = 0.7 + Math.sin(clock * 1.3 + 1) * 0.3;
      idolMat.emissiveIntensity = 0.8 + Math.sin(clock * 1.1) * 0.25;
      for (const s of sigils) { s.rotation.y += dt * 0.08; s.material.opacity = 0.62 + Math.sin(clock * 2.2) * 0.22; }
      for (const e of eyes) { const k = 0.85 + Math.sin(clock * 3) * 0.15 + Math.random() * 0.05; if (e.isSprite) e.scale.setScalar(0.6 * k); }
      for (const f of flames) f.scale.set(1, 0.75 + Math.random() * 0.5, 1);
      if (game.fires) for (const f of game.fires) { f.scale.y = f.scale.x * (0.8 + Math.random() * 0.45); f.rotation.y += dt * 3; } // brazier fires
      for (const L of lavaLights) L.intensity = 1.4 + Math.sin(clock * 3 + L.position.x) * 0.25 + Math.random() * 0.15;
      for (const v of volcanoes) v.material.opacity = 0.7 + Math.sin(clock * 0.7 + v.position.x) * 0.25;
      for (const c of clouds) { c.a += c.sp * dt; c.c.position.set(W / 2 + Math.cos(c.a) * Math.cos(c.e) * 340, Math.sin(c.e) * 340, D / 2 + Math.sin(c.a) * Math.cos(c.e) * 340); }
      // embers and ash follow the camera
      const cam = game.camera.position, bx = Math.floor(cam.x / 36) * 36, bz = Math.floor(cam.z / 36) * 36;
      embers.position.set(bx, 0, bz); ashP.position.set(bx, 0, bz);
      for (let i = 0; i < N; i++) {
        let y = ep[i * 3 + 1] + dt * ev[i]; if (y > 10) y -= 10;
        ep[i * 3 + 1] = y; ep[i * 3] += Math.sin(clock * 2 + i) * dt * 0.4; ep[i * 3 + 2] += Math.cos(clock * 1.6 + i * 1.3) * dt * 0.4;
        wrap(ep, i, cam.x - bx, cam.z - bz);
      }
      eg.attributes.position.needsUpdate = true;
      for (let i = 0; i < NA; i++) {
        let y = ap[i * 3 + 1] - dt * 0.35; if (y < 0) y += 10;
        ap[i * 3 + 1] = y; ap[i * 3] += (Math.sin(clock * 0.8 + i) * 0.4 + 0.25) * dt; ap[i * 3 + 2] += Math.cos(clock * 0.7 + i * 2) * dt * 0.3;
        wrap(ap, i, cam.x - bx, cam.z - bz);
      }
      ag.attributes.position.needsUpdate = true;
      for (const m of smokes) {
        m.t += dt;
        if (m.t > m.life) { const t = pick(lavaTiles); m.t = 0; m.life = rand(5, 8); m.x = t.c * S + rand(-0.8, 0.8); m.z = t.r * S + rand(-0.8, 0.8); }
        const k = m.t / m.life; m.s.position.set(m.x + k * 1.5, 0.5 + k * 6, m.z); m.s.scale.setScalar(1.5 + k * 5); m.s.material.opacity = Math.sin(k * PI) * 0.35;
      }
      // lightning: one or two flashes, a bolt far away, then thunder
      boltT -= dt;
      if (boltT <= 0) { boltT = rand(7, 16); flashes = Math.random() < 0.6 ? 2 : 1; flash = 0.16; strike(); }
      if (flash > 0) {
        flash -= dt; const k = Math.max(0, flash / 0.16);
        flashL.intensity = 2.4 * k; skyMat.color.setScalar(1 + 1.6 * k); bolt.visible = k > 0.2; bolt.material.opacity = k;
        if (flash <= 0 && --flashes > 0) flash = 0.12;
      } else if (flashL.intensity) { flashL.intensity = 0; skyMat.color.setScalar(1); bolt.visible = false; }
      // the lava bubbles when you are close to it
      bubbleT -= dt;
      if (bubbleT <= 0 && lavaTiles.length && SS.Audio.ctx) {
        bubbleT = rand(0.25, 0.7);
        const t = pick(lavaTiles), x = t.c * S + rand(-0.8, 0.8), z = t.r * S + rand(-0.8, 0.8), d = Math.hypot(x - cam.x, z - cam.z);
        if (d < 14) { const out = SS.Audio.bus({ x, y: 0.2, z }, 0.3), v = 0.09 * (1 - d / 14); SS.Audio.bubble(rand(70, 150), 0, v, out); if (Math.random() < 0.4) SS.Audio.bubble(rand(150, 260), rand(0.05, 0.15), v * 0.6, out); }
      }
      moonL.castShadow = SS.settings().shadows;
    };
    return T;
  };
})(window.SS);
