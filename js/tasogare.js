// DEAD HOURS — "Tasogare Crossing": an original small Japanese town on the evening of Tanabata, the summer star festival.
// The sun is going down over the river when the match starts, and it keeps going down: by the later waves it is the blue
// hour, then a night full of stars with the Milky Way across it. The railway cuts the town in two, and the trains do not
// stop here: before each one the level crossing rings, its lights flash and the barriers come down, and whatever is on the
// crossing when it comes through is gone (zombies too, and it hurts you a lot).
// North of the line: the covered shopping arcade hung with Tanabata streamers, the riverbank where the festival stalls
// stand, and Hanazono, where HE lives. South: the station and its square, the back streets along the canal, the park, the
// old sweet shop, and the house with the pink door. Every wall of her room is photographs of him, and the back wall is
// sealed. The genre (a sweet girl who loves one boy far too much) is anime's; the town, the people and the story are all
// this game's own.
// Nothing here adds or removes a light while you play: the glows are emissive, and the dusk only changes lights the map
// already has.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, S = 2, WALL_H = 3.2, PI = Math.PI, TAU = PI * 2;
  const matMemo = new Map(); // the same colour, map and finish is the same material, so all of it merges into one draw
  const std = (c, map, rough = 0.8, extra) => {
    let k = (c && c.isColor ? c.getHex() : c) + '|' + (map ? map.uuid : '-') + '|' + rough;
    if (extra) for (const q of Object.keys(extra).sort()) { const v = extra[q]; k += '|' + q + ':' + (v && typeof v === 'object' ? v.uuid || (v.isColor ? v.getHex() : JSON.stringify(v)) : v); }
    let m = matMemo.get(k); if (!m) matMemo.set(k, (m = SS.std(c, map, rough, Object.assign({ plain: true }, extra || {}))));
    return m;
  };
  const glowM = (c, map, k = 1) => std(0xffffff, map || null, 0.6, { emissive: c, emissiveMap: map || null, emissiveIntensity: k }); // something lit from inside
  const addM = (c, map, op = 1) => { const m = new THREE.MeshBasicMaterial({ color: c, map: map || null, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true }); return m; };
  const surf = (kind, w, h, draw, clean = 0.75) => SS.surf(kind, w, h, draw, { sat: 1, grade: [1, 1, 1], clean });
  const geo = (key, make) => SS.geo('tg' + key, make);
  const once = (f) => { let v = null; return () => v || (v = f()); };
  function box(parent, w, h, d, mat, x, y, z, ry = 0, shadow = true) {
    const m = new THREE.Mesh(geo(`box${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  function cyl(parent, rt, rb, h, mat, x, y, z, seg = 10, shadow = true) {
    const m = new THREE.Mesh(geo(`cyl${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  function plane(parent, w, h, mat, x, y, z, ry = 0, rx = 0) {
    const m = new THREE.Mesh(geo(`pl${w}_${h}`, () => new THREE.PlaneGeometry(w, h)), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; parent.add(m); return m;
  }
  function stick(parent, mat, a, b, r0, r1, seg = 6) { // a round bar from a to b (rails, wires, poles, bamboo)
    const A = new V3(...a), B = new V3(...b), len = A.distanceTo(B);
    const m = new THREE.Mesh(geo(`stk${seg}`, () => new THREE.CylinderGeometry(1, 1, 1, seg)), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize());
    m.scale.set((r0 + r1) / 2, len, (r0 + r1) / 2); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  const noise = (x, w, h, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const JP = '"Yu Gothic UI", "Yu Gothic", "Meiryo", "Hiragino Sans", "Noto Sans JP", "Noto Sans CJK JP", sans-serif';
  const JPM = '"Yu Mincho", "MS Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif';
  const txt = (x, s, px, py, size, col, font = JP, weight = 'bold', align = 'center') => { x.font = `${weight} ${size}px ${font}`; x.fillStyle = col; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, px, py); };
  const vtxt = (x, s, px, py, size, col, font = JP, gap = 1.04) => { x.font = `bold ${size}px ${font}`; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; [...s].forEach((ch, i) => x.fillText(ch, px, py + i * size * gap)); }; // written top to bottom
  const fit = (x, s, maxW, size, font = JP, weight = 'bold') => { let k = size; x.font = `${weight} ${k}px ${font}`; while (k > 8 && x.measureText(s).width > maxW) { k -= 1; x.font = `${weight} ${k}px ${font}`; } return k; };
  const heart = (x, cx, cy, r) => { x.beginPath(); x.moveTo(cx, cy + r * 0.9); x.bezierCurveTo(cx - r * 1.6, cy - r * 0.1, cx - r * 0.7, cy - r * 1.25, cx, cy - r * 0.45); x.bezierCurveTo(cx + r * 0.7, cy - r * 1.25, cx + r * 1.6, cy - r * 0.1, cx, cy + r * 0.9); x.closePath(); };
  const hsh = (c, r, k = 0) => (((c * 73856093) ^ (r * 19349663) ^ (k * 83492791)) >>> 0) % 997;
  const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));

  // ---------------- the ground ----------------
  const asphaltTex = once(() => surf('asphalt', 256, 256, (x, s) => { // old patched asphalt, tar in the cracks
    x.fillStyle = '#5c5b60'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 12; i++) blot(x, rand(0, s), rand(0, s), rand(20, 70), pick(['76,75,80', '50,50,56', '98,96,100']), 0.35);
    noise(x, s, s, 3800, 0.16);
    x.strokeStyle = 'rgba(22,22,26,0.5)'; x.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) { let px = rand(0, s), py = rand(0, s); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += rand(-16, 16); py += rand(-16, 16); x.lineTo(px, py); } x.stroke(); }
    x.fillStyle = 'rgba(34,34,38,0.3)'; for (let i = 0; i < 2; i++) x.fillRect(rand(0, s - 70), rand(0, s - 50), rand(30, 70), rand(24, 50));
  }, 0.6));
  const paveTex = once(() => surf('stone', 256, 256, (x, s) => { // the station square: rose and sand pavers, laid in rows
    x.fillStyle = '#6a5e58'; x.fillRect(0, 0, s, s);
    const bw = 32, bh = 16;
    for (let j = 0; j < s / bh; j++) for (let i = -1; i <= s / bw; i++) {
      const ox = (j % 2) * bw / 2, v = rand(-10, 10) | 0, k = Math.abs(i * 7 + j * 3) % 9, b = k === 0 ? [196, 146, 136] : k < 4 ? [178, 166, 156] : [194, 182, 168];
      x.fillStyle = `rgb(${b[0] + v},${b[1] + v},${b[2] + v})`; x.fillRect(i * bw + ox + 1, j * bh + 1, bw - 2, bh - 2);
    }
    noise(x, s, s, 1500, 0.1);
  }, 0.7));
  const slabTex = once(() => surf('concrete', 256, 256, (x, s) => { // the platform and the canal walk: big grey concrete slabs
    x.fillStyle = '#a8a6a0'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), pick(['150,148,142', '188,186,180']), 0.35);
    noise(x, s, s, 2400, 0.13);
    x.fillStyle = 'rgba(50,50,48,0.5)'; for (let i = 0; i <= 2; i++) { x.fillRect(i * 128 - 1, 0, 2, s); x.fillRect(0, i * 128 - 1, s, 2); }
  }, 0.6));
  const grassTex = once(() => surf('ground', 256, 256, (x, s) => { // summer grass on the riverbank: deep green, clover, dry patches
    x.fillStyle = '#527c34'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 14; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), pick(['72,112,46', '60,98,40', '106,132,62', '130,128,66']), 0.45);
    for (let i = 0; i < 2800; i++) { x.fillStyle = pick(['rgba(124,172,72,0.5)', 'rgba(40,76,26,0.5)', 'rgba(152,182,92,0.35)']); x.fillRect(rand(0, s), rand(0, s), 1.2, rand(3, 7)); }
    for (let i = 0; i < 30; i++) { const px = rand(0, s), py = rand(0, s); x.fillStyle = 'rgba(82,132,52,0.8)'; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(px + Math.cos(k * 2.1) * 2, py + Math.sin(k * 2.1) * 2, 2, 0, 7); x.fill(); } }
    for (let i = 0; i < 16; i++) { x.fillStyle = pick(['#f4f0e0', '#e8d040', '#c8a8e0']); x.beginPath(); x.arc(rand(0, s), rand(0, s), 1.4, 0, 7); x.fill(); } // little summer flowers
  }, 0.6));
  const gravelTex = once(() => surf('ground', 256, 256, (x, s) => { // the levee path and the park: pale packed gravel and sand
    x.fillStyle = '#a89c88'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 1500; i++) { const v = rand(-40, 30) | 0; x.fillStyle = `rgb(${160 + v},${150 + v},${134 + v})`; x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(1, 3), rand(1, 2.4), rand(0, 3), 0, 7); x.fill(); }
    noise(x, s, s, 1500, 0.15);
  }, 0.6));
  const stoneTex = once(() => surf('stone', 256, 256, (x, s) => { // old granite setts: the shrine corner, the canal bridge
    x.fillStyle = '#5a5650'; x.fillRect(0, 0, s, s);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 9; i++) { const v = rand(-14, 14) | 0, ox = (j % 2) * 16; x.fillStyle = `rgb(${140 + v},${134 + v},${126 + v})`; x.fillRect(i * 32 + ox + 2, j * 32 + 2, 28, 28); }
    noise(x, s, s, 1800, 0.14);
    for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(6, 16), '70,96,50', 0.35); // moss in the joints
  }, 0.6));
  const ballastTex = once(() => surf('stone', 256, 256, (x, s) => { // the track bed: grey crushed stone, rusty where the brakes drop iron
    x.fillStyle = '#4e4a46'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) { const v = rand(-30, 40) | 0, px = rand(0, s), py = rand(0, s), r = rand(1.5, 4); x.fillStyle = `rgb(${112 + v},${106 + v},${100 + v})`; x.beginPath(); x.moveTo(px - r, py); x.lineTo(px, py - r * 0.8); x.lineTo(px + r, py + rand(-1, 1)); x.lineTo(px + rand(-1, 1), py + r * 0.8); x.fill(); }
    for (let i = 0; i < 12; i++) blot(x, rand(0, s), rand(0, s), rand(14, 40), '120,64,30', 0.3);
  }, 0.5));
  // ---------------- floors inside ----------------
  const planks = (base, n, dark) => surf('wood', 256, 256, (x, s) => {
    const h = s / n;
    for (let r = 0; r < n; r++) { const off = (r * 71) % 200 + 20;
      for (const [a, b] of [[0, off], [off, s]]) { const v = rand(-12, 12) | 0; x.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v * 0.7})`; x.fillRect(a, r * h, b - a, h); x.fillStyle = 'rgba(40,24,10,0.35)'; x.fillRect(a, r * h, 1.2, h);
        for (let k = 0; k < 5; k++) { x.strokeStyle = `rgba(110,70,34,${rand(0.06, 0.18)})`; x.lineWidth = rand(0.5, 1.2); const gy = r * h + rand(2, h - 2); x.beginPath(); x.moveTo(a, gy); x.bezierCurveTo(a + (b - a) * 0.3, gy + rand(-2, 2), a + (b - a) * 0.6, gy + rand(-2, 2), b, gy); x.stroke(); } }
      x.fillStyle = 'rgba(40,24,10,0.4)'; x.fillRect(0, r * h, s, 1.2); }
    if (dark) { x.fillStyle = 'rgba(30,16,6,0.25)'; x.fillRect(0, 0, s, s); }
  }, 0.85);
  const woodFloor = once(() => planks([196, 150, 102], 12));
  const oldWood = once(() => planks([132, 92, 58], 9, true));
  const tileFloor = (a, b, n = 8) => surf('tile', 128, 128, (x, s) => { const t = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * t, j * t, t, t); } x.fillStyle = 'rgba(70,70,64,0.35)'; for (let i = 0; i <= n; i++) { x.fillRect(i * t - 0.6, 0, 1.2, s); x.fillRect(0, i * t - 0.6, s, 1.2); } noise(x, s, s, 300, 0.06); }, 0.9);
  const whiteTile = once(() => tileFloor('#e8e6e0', '#dedcd4', 4));
  const greyTile = once(() => tileFloor('#b4b2ac', '#a8a6a0', 4));
  const checkTile = once(() => tileFloor('#e8e4d8', '#6a8aa0', 8));
  const tatamiTex = once(() => surf('fabric', 256, 256, (x, s) => { // two mats side by side: woven rush, a dark cloth border
    x.fillStyle = '#b8b47a'; x.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 3) { x.fillStyle = `rgba(${y % 6 ? '90,90,40' : '220,214,150'},0.25)`; x.fillRect(0, y, s, 1.5); }
    x.fillStyle = '#2a3020'; x.fillRect(0, 0, s, 8); x.fillRect(0, s - 8, s, 8); x.fillRect(s / 2 - 4, 0, 8, s);
    noise(x, s, s, 600, 0.08);
  }, 0.9));
  const carpetTex = once(() => surf('fabric', 128, 128, (x, s) => { x.fillStyle = '#e8b8c8'; x.fillRect(0, 0, s, s); noise(x, s, s, 2200, 0.1); for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(255,255,255,0.5)'; heart(x, rand(0, s), rand(0, s), 4); x.fill(); } }, 0.9));
  const ceilTex = once(() => surf('ceiling', 128, 128, (x, s) => { x.fillStyle = '#efece4'; x.fillRect(0, 0, s, s); for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(130,126,118,0.3)'; x.fillRect(rand(0, s), rand(0, s), 1, 1); } x.fillStyle = 'rgba(150,146,138,0.5)'; for (let i = 0; i <= 2; i++) { x.fillRect(i * 64 - 0.5, 0, 1, s); x.fillRect(0, i * 64 - 0.5, s, 1); } }, 0.95));

  // ---------------- walls ----------------
  const SIDING = [['#d9cdb6', 'beige'], ['#e6e2da', 'white'], ['#b9c3c6', 'grey'], ['#c9b29a', 'tan'], ['#e3cfc4', 'rose'], ['#a7b4a2', 'sage']];
  const sidingTex = (i) => once(() => surf('plaster', 160, 240, (x, w, h) => { // ceramic siding: long horizontal boards, a fine groove between, a faint brick print
    x.fillStyle = SIDING[i][0]; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 24) { x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(0, y, w, 1.5); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, y + 1.5, w, 1); for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(0,0,0,0.05)'; x.fillRect(((y * 13 + k * 41) % w), y, 1, 24); } }
    noise(x, w, h, 700, 0.05);
  }, 0.65))();
  const SID = SIDING.map((_, i) => once(() => sidingTex(i)));
  const plasterTex = (col, base) => surf('plaster', 160, 256, (x, w, h) => { x.fillStyle = col; x.fillRect(0, 0, w, h); noise(x, w, h, 800, 0.05); if (base) { x.fillStyle = base; x.fillRect(0, h - 70, w, 70); x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(0, h - 72, w, 2); } }, 0.6);
  const kuraWall = once(() => plasterTex('#ece8de', '#2a2a2c'));
  const stationWall = once(() => plasterTex('#e8dcc4', '#7a6a5a'));
  const herWall = once(() => plasterTex('#f0d8d8', '#c89ca4'));
  const blockTex = once(() => surf('concrete', 160, 128, (x, w, h) => { // a Japanese block wall: 40 x 20 cm blocks, a row of lattice blocks near the top, a cap
    x.fillStyle = '#8e8c86'; x.fillRect(0, 0, w, h);
    const bw = 32, bh = 16;
    for (let j = 0; j < h / bh; j++) for (let i = -1; i <= w / bw; i++) { const v = rand(-10, 10) | 0, ox = (j % 2) * 16; x.fillStyle = `rgb(${152 + v},${150 + v},${144 + v})`; x.fillRect(i * bw + ox + 1, j * bh + 1, bw - 2, bh - 2); }
    for (let i = 0; i < w / bw; i++) { x.fillStyle = '#5a5852'; x.fillRect(i * bw + 6, 20, 8, 8); x.fillRect(i * bw + 18, 20, 8, 8); x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(i * bw + 4, 18, 24, 2); }
    for (let i = 0; i < 8; i++) { const sx = rand(0, w); x.fillStyle = 'rgba(40,36,30,0.22)'; x.fillRect(sx, rand(0, 30), rand(2, 5), rand(30, 110)); } // rain streaks
    for (let i = 0; i < 6; i++) blot(x, rand(0, w), h - rand(0, 20), rand(8, 20), '60,84,44', 0.5); // moss at the foot
    x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(0, 0, w, 3);
  }, 0.55));
  const concreteTex = once(() => surf('concrete', 256, 256, (x, s) => { x.fillStyle = '#8a8882'; x.fillRect(0, 0, s, s); for (let i = 0; i < 12; i++) blot(x, rand(0, s), rand(0, s), rand(20, 70), pick(['110,108,102', '70,70,66', '90,96,80']), 0.35); noise(x, s, s, 2200, 0.14); for (let i = 0; i < 10; i++) { x.fillStyle = 'rgba(40,40,36,0.25)'; x.fillRect(rand(0, s), 0, rand(1, 3), rand(40, 200)); } }, 0.5));
  const kawaraTex = (col) => surf('roof', 128, 128, (x, s) => { // glazed roof tiles: rows of round-backed tiles, each row overlapping the one below
    x.fillStyle = col; x.fillRect(0, 0, s, s);
    for (let j = 0; j < 8; j++) { const y = j * 16; for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.45, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0.3)'); x.fillStyle = g; x.fillRect(i * 16, y, 16, 16); } x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(0, y + 14, s, 2); }
    noise(x, s, s, 400, 0.08);
  }, 0.6);
  const ROOF = [once(() => kawaraTex('#4a5460')), once(() => kawaraTex('#5a4038')), once(() => kawaraTex('#3e4650')), once(() => kawaraTex('#6a5a4a'))];
  const flatRoofTex = once(() => surf('concrete', 128, 128, (x, s) => { x.fillStyle = '#7e7c76'; x.fillRect(0, 0, s, s); noise(x, s, s, 1200, 0.15); for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(10, 30), '50,50,46', 0.35); }, 0.5));
  const innerWall = (top, low) => surf('plaster', 160, 256, (x, w, h) => { x.fillStyle = top; x.fillRect(0, 0, w, h); noise(x, w, h, 400, 0.04); if (low) { const wy = h - 80; x.fillStyle = low; x.fillRect(0, wy, w, h - wy); x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(0, wy, w, 2); } x.fillStyle = '#5a4a3a'; x.fillRect(0, h - 8, w, 8); }, 0.85);
  const IN = { cream: once(() => innerWall('#f0e8d8', '#c8b090')), white: once(() => innerWall('#f2f2ee')), shop: once(() => innerWall('#ece6da', '#9a8a70')), old: once(() => innerWall('#d8c8a8', '#6a5038')), pink: once(() => innerWall('#f6dce4', '#e8b4c4')), dark: once(() => innerWall('#3a1418', '#1a0a0c')), tile: once(() => innerWall('#e4e8e8', '#b8c8cc')) };
  const shutterTex = (seed) => SS.tex(160, 256, (x, w, h) => { // a rolling shutter, pulled down: ribbed steel, a little rust, sometimes a sprayed tag
    x.fillStyle = '#9aa0a4'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { const g = x.createLinearGradient(0, y, 0, y + 8); g.addColorStop(0, 'rgba(255,255,255,0.25)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)'); x.fillStyle = g; x.fillRect(0, y, w, 8); }
    for (let i = 0; i < 5; i++) blot(x, rand(0, w), h - rand(0, 40), rand(10, 30), '120,70,40', 0.4);
    x.fillStyle = '#5a5e62'; x.fillRect(0, h - 10, w, 10);
    if (seed % 3 === 0) { x.save(); x.translate(w / 2, h * 0.55); x.rotate(rand(-0.2, 0.2)); x.fillStyle = 'rgba(255,90,170,0.85)'; heart(x, 0, 0, 34); x.fill(); x.fillStyle = 'rgba(255,255,255,0.9)'; txt(x, 'ずっと', 0, -4, 18, '#fff'); x.restore(); }
  });

  // ---------------- signs, posters and paper ----------------
  const signTex = (main, sub, o = {}) => SS.tex(o.w || 512, o.h || 112, (x, w, h) => { // a shop's signboard
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, o.bg || '#f4efe4'); g.addColorStop(1, o.bg2 || o.bg || '#e0d8c8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = o.rim || '#3a2a20'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6);
    const k = fit(x, main, w * 0.86, h * 0.56, o.font || JP); txt(x, main, w / 2, sub ? h * 0.42 : h / 2, k, o.ink || '#2a1a14', o.font || JP);
    if (sub) txt(x, sub, w / 2, h * 0.8, Math.min(h * 0.2, fit(x, sub, w * 0.8, h * 0.2, '"Oswald", sans-serif')), o.ink2 || o.ink || '#6a4a3a', '"Oswald", sans-serif', '500');
    noise(x, w, h, 300, 0.05);
  });
  const MISSING = [['佐藤 美咲', '17歳'], ['鈴木 結衣', '16歳'], ['高橋 七海', '17歳'], ['田中 美月', '16歳'], ['伊藤 楓', '18歳']];
  const posterTex = (i) => SS.tex(128, 180, (x, w, h) => { // 探しています: a missing girl, a school photo, a phone number to call
    x.fillStyle = '#f6f2e6'; x.fillRect(0, 0, w, h);
    txt(x, '探しています', w / 2, 18, 17, '#b8101a'); txt(x, 'MISSING', w / 2, 34, 10, '#3a2a2a', '"Oswald", sans-serif');
    x.fillStyle = '#c8c4bc'; x.fillRect(30, 44, 68, 78); const g = x.createLinearGradient(0, 44, 0, 122); g.addColorStop(0, '#8aa8c8'); g.addColorStop(1, '#d8e0e8'); x.fillStyle = g; x.fillRect(32, 46, 64, 74);
    x.fillStyle = pick(['#1a1418', '#3a2418', '#2a1a1a']); x.beginPath(); x.ellipse(64, 76, 19, 22, 0, 0, 7); x.fill(); x.fillRect(45, 76, 38, 34); x.fillStyle = '#f0dcd0'; x.beginPath(); x.ellipse(64, 80, 13, 15, 0, 0, 7); x.fill();
    x.fillStyle = '#1e2a50'; x.beginPath(); x.moveTo(40, 120); x.quadraticCurveTo(64, 96, 88, 120); x.fill(); x.fillStyle = '#c81a2a'; x.beginPath(); x.moveTo(58, 104); x.lineTo(70, 104); x.lineTo(64, 112); x.fill();
    const [n, a] = MISSING[i % MISSING.length]; txt(x, n, w / 2, 136, 15, '#1a1a1a'); txt(x, a + '・七月七日から', w / 2, 152, 10, '#3a3a3a');
    txt(x, 'たそがれ警察署 0X-XXXX', w / 2, 168, 9, '#3a3a3a');
    if (i % 2) { x.strokeStyle = 'rgba(200,20,60,0.85)'; x.lineWidth = 4; x.beginPath(); x.moveTo(36, 50); x.lineTo(92, 116); x.moveTo(92, 50); x.lineTo(36, 116); x.stroke(); } // someone crossed her out
    noise(x, w, h, 300, 0.06);
  });
  const GRAF = ['ずっと一緒', '私だけのもの', '見てるよ', 'あなただけ', '邪魔しないで'];
  const graffitiTex = (i) => SS.tex(256, 128, (x, w, h) => { // pink spray: hearts, a love-umbrella with one name scratched out, the words
    x.clearRect(0, 0, w, h); x.lineCap = 'round'; x.lineJoin = 'round';
    const col = i % 3 === 2 ? 'rgba(200,16,40,0.9)' : 'rgba(255,92,176,0.9)';
    if (i % 2 === 0) { // the love umbrella: a triangle roof, a line down the middle, a name each side
      x.strokeStyle = col; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2 - 50, 50); x.lineTo(w / 2, 12); x.lineTo(w / 2 + 50, 50); x.moveTo(w / 2, 12); x.lineTo(w / 2, 118); x.stroke();
      x.fillStyle = col; heart(x, w / 2, 6, 7); x.fill();
      vtxt(x, '彼', w / 2 - 22, 68, 22, col); vtxt(x, 'あの子', w / 2 + 22, 62, 18, col);
      x.strokeStyle = 'rgba(30,10,20,0.9)'; x.lineWidth = 4; for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(w / 2 + 8, 54 + k * 8); x.lineTo(w / 2 + 38, 50 + k * 8 + rand(-3, 3)); x.stroke(); }
      x.save(); x.translate(60, 70); x.rotate(-0.15); txt(x, GRAF[(i >> 1) % GRAF.length], 0, 0, 22, col); x.restore();
    } else {
      x.save(); x.translate(w / 2, h / 2); x.rotate(rand(-0.12, 0.12)); txt(x, GRAF[(i >> 1) % GRAF.length], 0, -6, 34, col);
      for (let k = 0; k < 3; k++) { x.fillStyle = col; heart(x, -90 + k * 90, 34, 9); x.fill(); } x.restore();
      for (let k = 0; k < 6; k++) { x.fillStyle = col; x.fillRect(rand(40, w - 40), rand(70, 90), 2, rand(10, 30)); } // drips
    }
  });
  const TANZAKU = ['ずっと一緒にいられますように', 'あの子が消えますように', '彼が私だけを見ますように', '家族が元気でいられますように', '合格しますように', 'またみんなで花火が見たい', '彼の隣にいるのは私', '願いごとがかないますように'];
  const TZ_COL = ['#e8303c', '#f0c830', '#3a7ad8', '#3aa860', '#f4f0e8', '#e87ab0', '#8a5ad0'];
  const tanzakuTex = once(() => SS.tex(512, 256, (x, w, h) => { // 16 wish strips in one picture: each 32 x 128
    for (let i = 0; i < 32; i++) {
      const px = (i % 16) * 32, py = Math.floor(i / 16) * 128, c = TZ_COL[i % TZ_COL.length];
      x.fillStyle = c; x.fillRect(px + 2, py + 2, 28, 124); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(px + 28, py + 2, 2, 124);
      const wsh = TANZAKU[(i * 5) % TANZAKU.length].slice(0, 9), dark = c === '#f4f0e8' || c === '#f0c830';
      vtxt(x, wsh, px + 16, py + 14, 11, dark ? '#2a1a1a' : '#fff8f0', JPM, 1.06);
    }
  }));
  const photoTex = once(() => SS.tex(512, 256, (x, w, h) => { // 8 photographs of him: from behind, from across the street, at the station; some with a girl beside him, her face scratched out
    for (let i = 0; i < 8; i++) {
      const px = (i % 4) * 128, py = Math.floor(i / 4) * 128;
      x.fillStyle = '#f4f2ec'; x.fillRect(px + 4, py + 4, 120, 120);
      const sky = [['#ffb070', '#f87a8a'], ['#8ab8e8', '#e8f0f8'], ['#f8c890', '#c87aa0'], ['#5a6a8a', '#2a3048']][i % 4];
      const g = x.createLinearGradient(0, py + 10, 0, py + 104); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); x.fillStyle = g; x.fillRect(px + 10, py + 10, 108, 94);
      x.fillStyle = 'rgba(40,30,40,0.6)'; x.fillRect(px + 10, py + 80, 108, 24); // the street
      const bx = px + 40 + (i % 3) * 14, by = py + 104;
      x.fillStyle = '#141820'; x.fillRect(bx - 9, by - 44, 18, 44); x.beginPath(); x.ellipse(bx, by - 52, 8, 9, 0, 0, 7); x.fill(); // a boy in a black school uniform, his back to the camera
      if (i % 3 === 1) { const gx = bx + 24; x.fillStyle = '#1e2a50'; x.fillRect(gx - 8, by - 40, 16, 40); x.fillStyle = '#2a1a14'; x.beginPath(); x.ellipse(gx, by - 48, 8, 10, 0, 0, 7); x.fill();
        x.strokeStyle = '#000'; x.lineWidth = 3; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(gx - 12 + rand(-2, 2), by - 58 + k * 3); x.lineTo(gx + 12, by - 56 + k * 3 + rand(-2, 2)); x.stroke(); } }
      if (i % 2 === 0) { x.strokeStyle = 'rgba(230,30,60,0.9)'; x.lineWidth = 2.5; heart(x, bx, by - 30, 30); x.stroke(); }
      txt(x, ['7/1', '7/2', '7/3', '7/4', '7/5', '7/6', '7/7', '♡'][i], px + 100, py + 116, 10, '#c81a3a');
    }
  }));
  const vendTex = (kind) => SS.tex(128, 256, (x, w, h) => { // a drinks machine: rows of little bottles behind glass, the coin panel, the slot
    const body = kind === 1 ? '#c81a2a' : kind === 2 ? '#1a4aa8' : '#f2f2ee';
    x.fillStyle = body; x.fillRect(0, 0, w, h);
    x.fillStyle = '#eef4f8'; x.fillRect(8, 14, w - 16, 140);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const bx = 13 + i * 18, by = 22 + r * 34; x.fillStyle = pick(['#e8302a', '#30a050', '#f0b020', '#3a6ad8', '#f4f0e8', '#8a4a20', '#e87ab0']); x.fillRect(bx, by, 12, 22); x.fillStyle = '#fff'; x.fillRect(bx + 2, by + 4, 8, 6); x.fillStyle = '#1a1a1a'; x.fillRect(bx, by + 25, 12, 4); }
    x.fillStyle = '#2a2a2e'; x.fillRect(w - 40, 160, 30, 40); x.fillStyle = '#7aff8a'; x.fillRect(w - 36, 166, 22, 8);
    x.fillStyle = '#1a1a1a'; x.fillRect(14, h - 46, w - 28, 26);
    if (kind !== 0) txt(x, kind === 1 ? 'つめた〜い' : 'あったか〜い', w / 2 - 14, 172, 12, '#fff');
  });
  const windowTex = (lit, kind = 0) => SS.tex(128, 96, (x, w, h) => { // an aluminium sash window: two panes, a curtain half drawn; lit warm or dark and catching the sunset
    x.fillStyle = '#b8bcc0'; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 4, 0, h - 4);
    if (lit) { g.addColorStop(0, '#ffe4b0'); g.addColorStop(1, '#ffc888'); } else { g.addColorStop(0, '#ffb07a'); g.addColorStop(0.45, '#6a5a7a'); g.addColorStop(1, '#2a2a3a'); }
    x.fillStyle = g; x.fillRect(5, 5, w - 10, h - 10);
    x.fillStyle = kind === 1 ? 'rgba(240,150,180,0.9)' : kind === 2 ? 'rgba(160,190,150,0.85)' : 'rgba(236,228,210,0.85)';
    x.fillRect(5, 5, w * 0.28, h - 10); if (kind !== 2) x.fillRect(w - 5 - w * 0.2, 5, w * 0.2, h - 10);
    x.fillStyle = '#9ca0a4'; x.fillRect(w / 2 - 2, 0, 4, h); x.fillRect(0, 0, w, 5); x.fillRect(0, h - 5, w, 5);
    if (lit && kind === 1) { x.fillStyle = 'rgba(40,20,30,0.75)'; x.beginPath(); x.ellipse(w * 0.62, h * 0.5, 9, 11, 0, 0, 7); x.fill(); x.fillRect(w * 0.62 - 12, h * 0.6, 24, h * 0.4); } // someone standing in her window
  });
  const lanternTex = once(() => SS.tex(64, 96, (x, w, h) => { // a red paper lantern (chouchin): ribs, the black caps, a word
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#8a1010'); g.addColorStop(0.5, '#ff4a2a'); g.addColorStop(1, '#8a1010'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 8; y < h - 8; y += 6) x.fillRect(0, y, w, 1.5);
    x.fillStyle = '#111'; x.fillRect(0, 0, w, 8); x.fillRect(0, h - 8, w, 8);
    vtxt(x, '祭', w / 2, h / 2, 28, '#1a0a08', JPM);
  }));
  const rep = (t, u, v) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; return c; };
  const hedgeTex = once(() => surf('ground', 128, 128, (x, s) => { x.fillStyle = '#2e4a22'; x.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { x.fillStyle = pick(['#3e6a2c', '#24401a', '#56843a', '#2a4a20', '#4a7a30']); x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(1.5, 4), rand(1, 2.5), rand(0, 3), 0, 7); x.fill(); } }, 0.7));
  const chainTex = once(() => { const t = SS.tex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#6a8a72'; x.lineWidth = 2.5; for (let i = -64; i <= 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const barrierTex = once(() => SS.tex(256, 160, (x, w, h) => { // 通行止め: road closed
    x.fillStyle = '#f4f4ee'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a6ab0'; x.fillRect(0, 0, w, 30); txt(x, '安全第一', w / 2, 16, 19, '#fff');
    txt(x, '通行止め', w / 2, 72, 50, '#c81a1a'); txt(x, 'ROAD CLOSED', w / 2, 112, 20, '#1a1a1a', '"Oswald", sans-serif'); txt(x, 'ご迷惑をおかけします', w / 2, 140, 14, '#3a3a3a');
    x.strokeStyle = '#2a6ab0'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); noise(x, w, h, 200, 0.05);
  }));
  const stripeTex = once(() => { const t = SS.tex(64, 16, (x, w, h) => { for (let i = -1; i < 5; i++) { x.fillStyle = i & 1 ? '#f4f4f0' : '#d82020'; x.beginPath(); x.moveTo(i * 16, h); x.lineTo(i * 16 + 16, h); x.lineTo(i * 16 + 32, 0); x.lineTo(i * 16 + 16, 0); x.closePath(); x.fill(); } }); t.wrapS = THREE.RepeatWrapping; return t; });
  const tigerTex = once(() => { const t = SS.tex(64, 64, (x, w, h) => { x.fillStyle = '#f0c418'; x.fillRect(0, 0, w, h); x.fillStyle = '#141414'; for (let i = -3; i < 4; i++) { x.beginPath(); x.moveTo(i * 32, h); x.lineTo(i * 32 + 16, h); x.lineTo(i * 32 + 80, 0); x.lineTo(i * 32 + 64, 0); x.closePath(); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const FARTEX = {};
  const farTex = (i, lit) => FARTEX[i + '' + lit] || (FARTEX[i + '' + lit] = SS.tex(128, 128, (x, w, h) => { // the far houses: siding, two windows a floor (some lit after dark)
    x.fillStyle = lit ? '#000' : ['#d8ccb4', '#c4c8cc', '#e0cec2'][i]; x.fillRect(0, 0, w, h);
    for (let f = 0; f < 2; f++) for (let k = 0; k < 2; k++) {
      const wx = 16 + k * 60, wy = 20 + f * 62, on = (i * 7 + f * 3 + k * 5) % 3 === 0;
      if (lit) { if (on) { x.fillStyle = f ? '#ffe2b0' : '#ffd090'; x.fillRect(wx, wy, 36, 28); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(wx, wy, 11, 28); } }
      else { x.fillStyle = '#3a3e4a'; x.fillRect(wx, wy, 36, 28); x.fillStyle = '#b8bcc0'; x.fillRect(wx + 17, wy, 2, 28); x.fillRect(wx - 2, wy + 28, 40, 3); }
    }
    if (!lit) { x.fillStyle = 'rgba(0,0,0,0.15)'; for (let y = 0; y < h; y += 12) x.fillRect(0, y, w, 1); noise(x, w, h, 300, 0.05); }
  }));
  const aptTex = (lit) => FARTEX['a' + lit] || (FARTEX['a' + lit] = SS.tex(128, 256, (x, w, h) => { // a small block of flats: four floors of balconies
    x.fillStyle = lit ? '#000' : '#cfcbc2'; x.fillRect(0, 0, w, h);
    for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) {
      const wx = 8 + k * 40, wy = 18 + f * 60, on = (f * 5 + k * 7) % 4 === 1 || (f === 3 && k === 0);
      if (lit) { if (on) { x.fillStyle = '#ffe0b0'; x.fillRect(wx + 4, wy, 26, 30); } }
      else { x.fillStyle = '#3c4048'; x.fillRect(wx + 4, wy, 26, 30); x.fillStyle = '#e8e6e0'; x.fillRect(wx, wy + 30, 34, 16); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(wx, wy + 46, 34, 2); }
    }
    if (!lit) noise(x, w, h, 500, 0.05);
  }));
  const waterTex = once(() => { const t = SS.tex(256, 256, (x, w, h) => { // ripples (as an emissive map: they catch the sky)
    x.fillStyle = '#5a5a5a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 340; i++) { const px = rand(0, w), py = rand(0, h), l = rand(14, 70); x.fillStyle = `rgba(255,255,255,${rand(0.1, 0.5)})`; x.fillRect(px, py, rand(1, 2.4), l); x.fillStyle = `rgba(0,0,0,${rand(0.1, 0.4)})`; x.fillRect(rand(0, w), rand(0, h), 1.6, rand(10, 50)); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const glitterTex = once(() => SS.tex(64, 256, (x, w, h) => { // the sun's path on the water: sparks, thicker toward the middle
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) { const py = rand(0, h), sp = (1 - py / h) * 0.6 + 0.4, px = w / 2 + (Math.random() + Math.random() - 1) * w * 0.5 * sp, a = rand(0.2, 1) * (1 - Math.abs(px - w / 2) / (w / 2)); x.fillStyle = `rgba(255,240,210,${a})`; x.fillRect(px, py, rand(2, 6), rand(1, 2)); }
  }));
  const arrowTex = (k) => FARTEX['ar' + k] || (FARTEX['ar' + k] = SS.tex(64, 48, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffb020'; x.save(); x.translate(w / 2, h / 2); if (k) x.scale(-1, 1); x.beginPath(); x.moveTo(-22, 0); x.lineTo(-4, -16); x.lineTo(-4, -7); x.lineTo(22, -7); x.lineTo(22, 7); x.lineTo(-4, 7); x.lineTo(-4, 16); x.closePath(); x.fill(); x.restore(); }));
  const tactileTex = once(() => SS.tex(64, 64, (x, w, h) => { x.fillStyle = '#e8c020'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const cx = 7 + i * 12.5, cy = 7 + j * 12.5; x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.arc(cx + 1, cy + 1, 4, 0, 7); x.fill(); x.fillStyle = '#f4d040'; x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill(); } x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 0, w, 1.5); x.fillRect(0, 0, 1.5, h); }));
  const corrTex = once(() => SS.tex(64, 64, (x, w, h) => { for (let i = 0; i < w; i += 8) { const g = x.createLinearGradient(i, 0, i + 8, 0); g.addColorStop(0, '#9aa0a2'); g.addColorStop(0.5, '#d6dadc'); g.addColorStop(1, '#8a9092'); x.fillStyle = g; x.fillRect(i, 0, 8, h); } noise(x, w, h, 120, 0.06); }));
  const clockTex = once(() => SS.tex(128, 128, (x, w) => { // the station clock: twenty to seven
    x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); x.fillStyle = '#141414';
    for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * PI / 6); x.fillRect(-2, -58, 4, i % 3 ? 10 : 16); x.restore(); }
    const hand = (a, l, wd) => { x.save(); x.rotate(a); x.fillRect(-wd / 2, -l, wd, l + 8); x.restore(); };
    hand((6 + 40 / 60) * PI / 6, 34, 6); hand(40 * PI / 30, 50, 4); x.fillStyle = '#c81a1a'; hand(12 * PI / 30, 52, 1.5); x.beginPath(); x.arc(0, 0, 4, 0, 7); x.fill();
  }));
  const stationBoardTex = once(() => SS.tex(512, 192, (x, w, h) => { // 駅名標: たそがれ / Tasogare, and the stations either side (all made up)
    x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f08a3a'; x.fillRect(0, 0, w, 10);
    x.fillStyle = '#2a7a4a'; x.fillRect(16, 26, 56, 42); txt(x, 'TS', 44, 38, 15, '#fff', '"Oswald", sans-serif'); txt(x, '07', 44, 57, 17, '#fff', '"Oswald", sans-serif');
    txt(x, 'たそがれ', w / 2, 62, 58, '#141414'); txt(x, '黄昏', w / 2 - 70, 108, 20, '#3a3a3a', JPM); txt(x, 'Tasogare', w / 2 + 40, 108, 22, '#3a3a3a', '"Oswald", sans-serif', '500');
    x.fillStyle = '#2a7a4a'; x.fillRect(0, 132, w, 34);
    txt(x, '◀ ほしのみや', 92, 149, 17, '#fff'); txt(x, 'ひぐれだい ▶', w - 92, 149, 17, '#fff');
    txt(x, 'Hoshinomiya', 92, 178, 13, '#3a3a3a', '"Oswald", sans-serif', '500'); txt(x, 'Higuredai', w - 92, 178, 13, '#3a3a3a', '"Oswald", sans-serif', '500');
  }));
  const trainSideTex = (lit) => FARTEX['ts' + lit] || (FARTEX['ts' + lit] = SS.tex(1024, 160, (x, w, h) => { // one side of a car: three doors, windows between; lit, the people inside, standing very still
    const doors = [171, 512, 853], DW = 74, segs = [[6, 134], [208, 475], [549, 816], [890, 1018]], panes = [];
    for (const [a, b] of segs) { const n = Math.max(1, Math.round((b - a) / 112)), pw = (b - a - 12 * (n + 1)) / n; for (let k = 0; k < n; k++) panes.push([a + 12 + k * (pw + 12), pw]); }
    for (const dx of doors) { panes.push([dx - DW / 2 + 6, DW / 2 - 9]); panes.push([dx + 3, DW / 2 - 9]); }
    if (!lit) {
      x.fillStyle = '#ece6d6'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#d8d2c4'; for (const dx of doors) x.fillRect(dx - DW / 2, 12, DW, 140);
      x.fillStyle = '#1c2230'; for (const [px, pw] of panes) x.fillRect(px, 34, pw, 54);
      x.fillStyle = 'rgba(255,255,255,0.12)'; for (const [px, pw] of panes) x.fillRect(px + 3, 36, pw * 0.3, 50);
      x.fillStyle = '#f08a3a'; x.fillRect(0, 106, w, 7); x.fillStyle = '#b8283a'; x.fillRect(0, 115, w, 12);
      x.fillStyle = 'rgba(0,0,0,0.4)'; for (const dx of doors) { x.fillRect(dx - 1, 12, 2, 140); x.fillRect(dx - DW / 2, 12, 2, 140); x.fillRect(dx + DW / 2 - 2, 12, 2, 140); }
      txt(x, 'クハ 7107', 60, 142, 11, '#3a3a3a'); noise(x, w, h, 900, 0.04);
    } else {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      panes.forEach(([px, pw], i) => {
        const g = x.createLinearGradient(0, 34, 0, 88); g.addColorStop(0, '#fff2dc'); g.addColorStop(1, '#e8c89a'); x.fillStyle = g; x.fillRect(px, 34, pw, 54);
        x.strokeStyle = 'rgba(60,50,40,0.6)'; x.lineWidth = 1.2; for (let sx = px + 8; sx < px + pw - 4; sx += 16) { x.beginPath(); x.moveTo(sx, 34); x.lineTo(sx, 40); x.stroke(); x.beginPath(); x.arc(sx, 43, 3, 0, 7); x.stroke(); } // hanging straps
        const n = (i * 7 + 3) % 5; // who is in this window: nobody, or one or two, quite still
        for (let k = 0; k < (n < 2 ? 0 : n < 4 ? 1 : 2); k++) {
          const fx2 = px + pw * (k ? 0.72 : 0.34) + ((i * 13) % 9) - 4, girl = (i + k) % 3 === 0;
          x.fillStyle = 'rgba(24,16,22,0.92)'; x.beginPath(); x.ellipse(fx2, 56, 7, 8, 0, 0, 7); x.fill();
          if (girl) { x.fillRect(fx2 - 8, 55, 16, 14); } // long hair
          x.beginPath(); x.moveTo(fx2 - 13, 88); x.quadraticCurveTo(fx2 - 12, 66, fx2, 64); x.quadraticCurveTo(fx2 + 12, 66, fx2 + 13, 88); x.fill();
        }
      });
    }
  }));
  const cabTex = (kind) => FARTEX['cab' + kind] || (FARTEX['cab' + kind] = SS.tex(256, 256, (x, w, h) => { // the cab's face: windscreen, the destination (回送: not in service), the lamps
    const lit = kind !== 'base';
    x.fillStyle = lit ? '#000' : '#ece6d6'; x.fillRect(0, 0, w, h);
    if (!lit) {
      x.fillStyle = '#16181e'; x.fillRect(12, 44, w - 24, 100); x.fillStyle = '#ece6d6'; x.fillRect(w / 2 - 5, 44, 10, 100);
      x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(20, 50, 60, 88);
      x.fillStyle = '#f08a3a'; x.fillRect(0, 196, w, 9); x.fillStyle = '#b8283a'; x.fillRect(0, 207, w, 16);
      x.fillStyle = '#26262a'; x.fillRect(64, 8, 128, 28);
      x.fillStyle = '#b8b8b8'; for (const lx of [40, 216]) { x.beginPath(); x.arc(lx, 170, 14, 0, 7); x.fill(); } for (const lx of [76, 180]) { x.beginPath(); x.arc(lx, 170, 9, 0, 7); x.fill(); }
      txt(x, '7107', w / 2, 238, 14, '#3a3a3a', '"Oswald", sans-serif');
    }
    txt(x, '回送', w / 2, 23, 21, lit ? '#ffa020' : '#c07020');
    if (kind === 'head') { for (const lx of [40, 216]) { const g = x.createRadialGradient(lx, 170, 0, lx, 170, 20); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#fff4d8'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(lx, 170, 20, 0, 7); x.fill(); } x.fillStyle = 'rgba(70,60,50,0.5)'; x.fillRect(12, 44, w - 24, 100); }
    if (kind === 'tail') for (const lx of [76, 180]) { const g = x.createRadialGradient(lx, 170, 0, lx, 170, 13); g.addColorStop(0, '#ff3020'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(lx, 170, 13, 0, 7); x.fill(); }
  }));
  const beamTex = once(() => SS.tex(16, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.35, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }));
  const pillarTex = once(() => surf('tile', 128, 256, (x, w, h) => { x.fillStyle = '#6a2a24'; x.fillRect(0, 0, w, h); for (let j = 0; j < h / 16; j++) for (let i = -1; i < w / 32 + 1; i++) { const v = rand(-14, 14) | 0; x.fillStyle = `rgb(${128 + v},${58 + v},${48 + v})`; x.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } x.fillStyle = '#e8d8b0'; x.fillRect(0, h - 40, w, 6); }, 0.8));
  const gateSignTex = once(() => SS.tex(512, 112, (x, w, h) => { // たそがれ商店街: the arch over the arcade's south end
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a1a40'); g.addColorStop(1, '#5a2a4a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#e8c070'; x.lineWidth = 5; x.strokeRect(4, 4, w - 8, h - 8);
    txt(x, 'たそがれ商店街', w / 2, 48, 46, '#ffe0a0'); txt(x, 'TASOGARE SHOPPING STREET', w / 2, 90, 17, '#f0b0c8', '"Oswald", sans-serif', '500');
    for (let i = 0; i < 9; i++) { x.fillStyle = '#ffd890'; x.beginPath(); const sx = 24 + i * 58, sy = i % 2 ? 20 : 92; for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, r = k % 2 ? 3 : 7; x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } x.fill(); }
  }));
  const kusudamaTex = once(() => SS.tex(128, 64, (x, w, h) => { x.fillStyle = '#f0a0c0'; x.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { x.fillStyle = pick(['#ff6aa0', '#ffd0e0', '#ffb030', '#ffffff', '#e04a80', '#ffe070']); const px = rand(0, w), py = rand(0, h); for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(px + Math.cos(k * 1.26) * 3, py + Math.sin(k * 1.26) * 3, 3, 2, k * 1.26, 0, 7); x.fill(); } } }));
  const streamerTex = once(() => SS.tex(256, 128, (x, w, h) => { x.clearRect(0, 0, w, h); const cols = ['#ff4a7a', '#ffd040', '#4ab0ff', '#ffffff', '#7ad060', '#ff8a30', '#c070ff', '#ff70c0']; for (let i = 0; i < 32; i++) { x.fillStyle = cols[(i * 3) % cols.length]; x.fillRect(i * 8 + 1, 0, 6, h - (i % 3) * 7); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(i * 8 + 1, 0, 2, h - (i % 3) * 7); } }));
  const norenTex = (col, word) => FARTEX['nr' + col + word] || (FARTEX['nr' + col + word] = SS.tex(192, 96, (x, w, h) => { // a shop curtain: three panels, the slits between them
    x.clearRect(0, 0, w, h); for (let i = 0; i < 3; i++) { x.fillStyle = col; x.fillRect(i * 64 + 3, 0, 58, h); }
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, 0, w, 8); txt(x, word, w / 2, h * 0.56, fit(x, word, w * 0.86, 42), '#ffffff');
  }));
  const tateTex = (word, i) => FARTEX['tt' + word] || (FARTEX['tt' + word] = SS.tex(64, 224, (x, w, h) => { // a vertical sign
    const bg = ['#f6f2e8', '#c81a2a', '#1a3a7a', '#f0c020', '#2a7a4a'][i % 5], ink = i % 5 === 0 || i % 5 === 3 ? '#1a1a1a' : '#ffffff';
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4);
    const ch = [...word], sz = Math.min(40, (h - 26) / ch.length / 1.06); vtxt(x, word, w / 2, 14 + sz / 2, sz, ink);
  }));
  const houseDoorTex = (k) => FARTEX['hd' + k] || (FARTEX['hd' + k] = SS.tex(64, 128, (x, w, h) => { // a front door: dark wood with a glass slit, or a lattice sliding door
    x.fillStyle = k ? '#c8b088' : '#5a3a24'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 0, w, 4); x.fillRect(0, 0, 4, h); x.fillRect(w - 4, 0, 4, h);
    if (k) { x.fillStyle = '#e8e4d8'; x.fillRect(8, 10, w - 16, h - 30); x.strokeStyle = '#8a6a44'; x.lineWidth = 2; for (let y = 10; y < h - 20; y += 9) { x.beginPath(); x.moveTo(8, y); x.lineTo(w - 8, y); x.stroke(); } x.beginPath(); x.moveTo(w / 2, 10); x.lineTo(w / 2, h - 20); x.stroke(); }
    else { x.fillStyle = '#9ab0c0'; x.fillRect(w - 18, 14, 8, h - 40); x.fillStyle = '#c8a040'; x.fillRect(8, h / 2, 6, 12); }
  }));
  const storeTex = (kind) => FARTEX['st' + kind] || (FARTEX['st' + kind] = SS.tex(128, 160, (x, w, h) => { // the bright inside of a shop that never closes, through the glass
    x.fillStyle = kind === 'konbini' ? '#f4f8ff' : '#eef4f6'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) x.fillRect(10 + i * 40, 6, 30, 5);
    if (kind === 'konbini') { for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { x.fillStyle = pick(['#e8302a', '#30a050', '#f0b020', '#3a6ad8', '#e87ab0', '#8a4a20', '#f4f0e8']); x.fillRect(6 + i * 10, 40 + r * 22, 8, 16); } x.fillStyle = '#c8ccd0'; for (let r = 0; r < 4; r++) x.fillRect(4, 57 + r * 22, w - 8, 3); x.fillStyle = 'rgba(90,42,138,0.85)'; x.fillRect(0, h - 18, w, 18); }
    else { for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const cx = 18 + i * 30, cy = 52 + r * 50; x.fillStyle = '#d8dcdc'; x.fillRect(cx - 13, cy - 20, 26, 40); x.fillStyle = '#3a4a5a'; x.beginPath(); x.arc(cx, cy + 2, 9, 0, 7); x.fill(); x.fillStyle = 'rgba(160,200,230,0.8)'; x.beginPath(); x.arc(cx, cy + 2, 6, 0, 7); x.fill(); } x.fillStyle = '#5a8ac8'; x.fillRect(0, h - 22, w, 22); }
    x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(34, 0); x.lineTo(0, 60); x.fill(); // the glass catching the light
  }));
  const tomareTex = once(() => SS.tex(256, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.save(); x.scale(1, 1.5); txt(x, '止まれ', w / 2, h / 3, 74, 'rgba(244,244,236,0.92)'); x.restore(); for (let i = 0; i < 260; i++) x.clearRect(rand(0, w), rand(0, h), rand(1, 3), rand(1, 3)); }));
  const manholeTex = once(() => SS.tex(128, 128, (x, w) => { // a town's manhole cover: a little train under the stars
    x.fillStyle = '#2a2826'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2);
    x.strokeStyle = '#5a5650'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 58, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 46, 0, 7); x.stroke();
    x.fillStyle = '#6a6660'; x.fillRect(-30, 6, 60, 14); x.fillRect(-26, -6, 22, 12); for (const px of [-20, 0, 20]) { x.beginPath(); x.arc(px, 22, 4, 0, 7); x.fill(); }
    for (const [px, py] of [[-24, -26], [4, -32], [26, -18], [-8, -18]]) { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, r = k % 2 ? 2.5 : 6; x.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } x.fill(); }
    txt(x, 'たそがれ町', 0, 38, 11, '#6a6660');
  }));
  const glowTex = once(() => SS.tex(64, 64, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }));

  // ---------------- trees, stalls, shops, her house ----------------
  const leafTex = once(() => surf('ground', 128, 128, (x, s) => { x.fillStyle = '#2f5a24'; x.fillRect(0, 0, s, s); for (let i = 0; i < 700; i++) { x.fillStyle = pick(['#3e7a2c', '#24481a', '#5a9a3a', '#2a5220', '#4a8a34', '#6aa848']); x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(2, 5), rand(1.2, 2.6), rand(0, 3), 0, 7); x.fill(); } }, 0.7));
  const barkTex = once(() => surf('bark', 64, 128, (x, w, h) => { x.fillStyle = '#4a3a2e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${pick(['30,22,16', '90,76,62', '60,48,38'])},0.6)`; x.fillRect(rand(0, w), 0, rand(1, 4), h); } noise(x, w, h, 500, 0.12); }, 0.6));
  const willowTex = once(() => SS.tex(128, 256, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const px = rand(2, w - 2), len = rand(h * 0.55, h), col = pick(['#5a8a3a', '#4a7a2c', '#7aa84a', '#3a6a24']); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + rand(-4, 4), len); x.stroke(); for (let y = 6; y < len; y += 6) { x.beginPath(); x.ellipse(px + rand(-3, 3), y, 1.8, 4.5, rand(-0.5, 0.5), 0, 7); x.fill(); } } }));
  const bambooLeafTex = once(() => SS.tex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * 0.32 + rand(-0.1, 0.1), L = rand(40, 60); x.save(); x.translate(w / 2, h * 0.78); x.rotate(a); x.fillStyle = pick(['#4a8a2a', '#5a9a34', '#3a7a22']); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.5, -7, L, 0); x.quadraticCurveTo(L * 0.5, 7, 0, 0); x.fill(); x.restore(); } }));
  const awningTex = (col) => FARTEX['aw' + col] || (FARTEX['aw' + col] = SS.tex(128, 128, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fbf6ea' : col; x.fillRect(i * 16, 0, 16, h); } noise(x, w, h, 300, 0.05); }));
  const koriTex = once(() => SS.tex(96, 96, (x, w, h) => { x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a6ad8'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(12 + i * 24, h - 4, 12, PI, 0); x.fill(); } x.fillStyle = '#e8203a'; x.font = `bold 52px ${JPM}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('氷', w / 2, 42); })); // the shaved-ice flag
  const bagTex = (i) => FARTEX['bag' + i] || (FARTEX['bag' + i] = SS.tex(64, 96, (x, w, h) => { x.fillStyle = ['#ffd6e8', '#d6ecff', '#fff2c8'][i]; x.fillRect(0, 0, w, h); x.fillStyle = '#2a1a2a'; x.beginPath(); x.arc(w / 2 - 10, 44, 5, 0, 7); x.arc(w / 2 + 10, 44, 5, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2 - 8, 42, 2, 0, 7); x.arc(w / 2 + 12, 42, 2, 0, 7); x.fill(); x.strokeStyle = '#2a1a2a'; x.lineWidth = 2; x.beginPath(); x.arc(w / 2, 54, 6, 0.2, PI - 0.2); x.stroke(); x.fillStyle = 'rgba(255,120,160,0.6)'; x.beginPath(); x.arc(w / 2 - 18, 54, 4, 0, 7); x.arc(w / 2 + 18, 54, 4, 0, 7); x.fill(); x.fillStyle = '#e8306a'; x.fillRect(0, 0, w, 10); })); // cotton-candy bags with a cartoon face
  const booksTex = once(() => SS.tex(128, 128, (x, w, h) => { x.fillStyle = '#5a4030'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) { let px = 2; const y0 = r * 32 + 3; while (px < w - 2) { const bw = rand(4, 9) | 0, bh = rand(20, 27) | 0; x.fillStyle = pick(['#c8302a', '#2a5aa8', '#e8d8b0', '#3a8a4a', '#f0b030', '#8a3a8a', '#1a1a2a', '#e87ab0']); x.fillRect(px, y0 + 28 - bh, bw, bh); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(px + 1, y0 + 28 - bh + 3, Math.max(1, bw - 2), 2); px += bw + 0.5; } x.fillStyle = '#3a2a1e'; x.fillRect(0, y0 + 28, w, 4); } }));
  const goodsTex = (k) => FARTEX['gd' + k] || (FARTEX['gd' + k] = SS.tex(128, 128, (x, w, h) => { // shelf fronts: 0 the konbini, 2 jars of sweets, 3 boxed wagashi
    x.fillStyle = k === 3 ? '#efe4d0' : '#dcdcd8'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) { const y0 = r * 32; x.fillStyle = '#b8bcc0'; x.fillRect(0, y0 + 28, w, 4);
      for (let i = 0; i < 8; i++) { const px = 2 + i * 16;
        if (k === 2) { x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(px + 1, y0 + 6, 12, 22); const c = pick(['#ff6aa0', '#ffd040', '#6ad0ff', '#7ae07a', '#ff8a30', '#c08aff']); x.fillStyle = c; for (let q = 0; q < 6; q++) { x.beginPath(); x.arc(px + 4 + (q % 2) * 6, y0 + 11 + (q >> 1) * 6, 2.6, 0, 7); x.fill(); } x.fillStyle = '#e8302a'; x.fillRect(px + 1, y0 + 4, 12, 3); }
        else if (k === 3) { x.fillStyle = pick(['#f4c8d4', '#d8ecc8', '#f8f0d8', '#c8b8e0']); x.fillRect(px + 1, y0 + 12, 14, 16); x.fillStyle = 'rgba(120,40,60,0.6)'; x.fillRect(px + 6, y0 + 12, 3, 16); x.fillStyle = '#fff'; x.beginPath(); x.arc(px + 8, y0 + 8, 4, 0, 7); x.fill(); }
        else { x.fillStyle = pick(['#e8302a', '#f0b020', '#3a6ad8', '#30a050', '#f4f0e8', '#e87ab0', '#8a4a20']); x.fillRect(px + 1, y0 + 8, 13, 20); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(px + 3, y0 + 12, 9, 5); }
      } }
  }));
  const washerTex = once(() => SS.tex(128, 128, (x, w, h) => { x.fillStyle = '#eef0f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8ccd0'; x.fillRect(0, 0, w, 18); x.fillStyle = '#2a2e34'; x.fillRect(80, 4, 40, 10); x.fillStyle = '#7aff8a'; x.fillRect(84, 6, 18, 6); x.fillStyle = '#9aa0a6'; x.beginPath(); x.arc(w / 2, 72, 44, 0, 7); x.fill(); x.fillStyle = '#2a3a4a'; x.beginPath(); x.arc(w / 2, 72, 36, 0, 7); x.fill(); x.fillStyle = 'rgba(170,200,230,0.55)'; x.beginPath(); x.arc(w / 2 - 6, 66, 24, 0, 7); x.fill(); txt(x, '100円', 24, 10, 10, '#3a3a3a'); }));
  const lockerTex = once(() => SS.tex(128, 128, (x, w, h) => { x.fillStyle = '#c8ccd0'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { const px = 2 + i * 42, py = 2 + r * 31; x.fillStyle = '#dfe2e6'; x.fillRect(px, py, 40, 29); x.fillStyle = '#5a5e64'; x.fillRect(px + 30, py + 10, 6, 8); x.fillStyle = (r * 3 + i) % 4 === 1 ? '#c81a1a' : '#2a7a3a'; x.fillRect(px + 31, py + 4, 4, 3); txt(x, String(r * 3 + i + 1), px + 10, py + 8, 9, '#3a3a3a'); } }));
  const ticketTex = once(() => SS.tex(128, 192, (x, w, h) => { x.fillStyle = '#d8dcd8'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a3a7a'; x.fillRect(0, 0, w, 22); txt(x, 'きっぷ', w / 2, 12, 13, '#fff'); x.fillStyle = '#0a1424'; x.fillRect(12, 32, w - 24, 72); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { x.fillStyle = '#4a8ad8'; x.fillRect(18 + i * 32, 38 + r * 22, 26, 16); txt(x, String(150 + (r * 3 + i) * 40), 31 + i * 32, 46 + r * 22, 9, '#fff'); } x.fillStyle = '#3a3a3a'; x.fillRect(20, 120, 30, 8); x.fillRect(78, 120, 30, 8); x.fillStyle = '#5a5a5a'; x.fillRect(40, 150, 48, 12); }));
  const fareTex = once(() => SS.tex(256, 96, (x, w, h) => { x.fillStyle = '#f6f6f2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a7a4a'; x.lineWidth = 5; x.beginPath(); x.moveTo(12, h / 2); x.lineTo(w - 12, h / 2); x.stroke(); ['ほしのみや', 'たそがれ', 'ひぐれだい', 'よいやみ', 'つきの'].forEach((n, i) => { const px = 26 + i * 51; x.fillStyle = i === 1 ? '#c81a1a' : '#fff'; x.strokeStyle = '#2a7a4a'; x.lineWidth = 3; x.beginPath(); x.arc(px, h / 2, 7, 0, 7); x.fill(); x.stroke(); txt(x, n, px, h / 2 - 22, 10, '#1a1a1a'); txt(x, i === 1 ? '現在地' : String(150 + Math.abs(i - 1) * 40), px, h / 2 + 22, 10, i === 1 ? '#c81a1a' : '#3a3a3a'); }); }));
  const departTex = once(() => SS.tex(256, 64, (x, w, h) => { x.fillStyle = '#060606'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1a1a'; for (let i = 0; i < w; i += 3) x.fillRect(i, 0, 1, h); txt(x, '通過    回送    ——:——', w / 2, 18, 17, '#ff9a20'); txt(x, 'つぎの でんしゃは とまりません', w / 2, 46, 15, '#ffd040'); })); // the departure board: the next train does not stop
  const gachaTex = once(() => SS.tex(64, 96, (x, w, h) => { x.fillStyle = '#c81a2a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8f0f8'; x.fillRect(6, 6, w - 12, 50); for (let i = 0; i < 18; i++) { x.fillStyle = pick(['#ff6aa0', '#ffd040', '#6ad0ff', '#7ae07a', '#ffffff', '#c08aff']); x.beginPath(); x.arc(rand(12, w - 12), rand(14, 52), 5, 0, 7); x.fill(); } x.fillStyle = '#f4f4f0'; x.fillRect(10, 62, w - 20, 14); txt(x, '100円', w / 2, 69, 9, '#c81a2a'); x.fillStyle = '#d8d8d8'; x.beginPath(); x.arc(w / 2, 86, 6, 0, 7); x.fill(); }));
  const sukiTex = once(() => SS.tex(256, 256, (x, w, h) => { // a whole wall written over, small and close
    x.fillStyle = '#2a0e12'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 22; r++) for (let i = 0; i < 9; i++) { x.save(); x.translate(12 + i * 28 + rand(-3, 3), 8 + r * 11.6 + rand(-2, 2)); x.rotate(rand(-0.14, 0.14)); txt(x, pick(['好き', '好き', '好き', 'ずっと', '私の', '彼']), 0, 0, rand(8, 11), pick(['rgba(200,20,40,0.9)', 'rgba(230,60,110,0.85)', 'rgba(150,10,30,0.9)']), JPM); x.restore(); }
    x.fillStyle = 'rgba(200,16,40,0.85)'; heart(x, w / 2, h / 2, 54); x.fill(); txt(x, '永遠に', w / 2, h / 2 - 6, 26, '#ffe8ee', JPM);
  }));
  const liveTex = once(() => SS.tex(128, 80, (x, w, h) => { // her laptop: a camera in his room, live
    x.fillStyle = '#0a0c10'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a3a4a'); g.addColorStop(1, '#101820'); x.fillStyle = g; x.fillRect(4, 4, w - 8, h - 14);
    x.fillStyle = '#1a2430'; x.fillRect(14, 40, 60, 24); x.fillStyle = '#3a4a5a'; x.fillRect(18, 36, 52, 8); x.fillStyle = '#0a0e14'; x.beginPath(); x.ellipse(40, 38, 8, 5, 0, 0, 7); x.fill(); x.fillStyle = '#c8d8ff'; x.fillRect(90, 14, 18, 26);
    noise(x, w, h, 500, 0.15); x.fillStyle = '#ff2a2a'; x.beginPath(); x.arc(10, 9, 3, 0, 7); x.fill(); txt(x, 'REC  LIVE  CAM-2', 52, 9, 8, '#ffffff', '"Oswald", sans-serif', '500'); txt(x, '彼の部屋  23:59', w / 2, h - 5, 7, '#9ab0c8');
  }));
  const newsTex = once(() => SS.tex(160, 96, (x, w, h) => { // the evening news on her television
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a4a7a'); g.addColorStop(1, '#14243a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#c8c4bc'; x.fillRect(14, 16, 40, 48); x.fillStyle = '#1a1418'; x.beginPath(); x.ellipse(34, 36, 11, 13, 0, 0, 7); x.fill(); x.fillRect(23, 36, 22, 22); x.fillStyle = '#f0dcd0'; x.beginPath(); x.ellipse(34, 39, 8, 9, 0, 0, 7); x.fill();
    x.fillStyle = '#c81a1a'; x.fillRect(0, h - 30, w, 18); txt(x, '女子生徒 また行方不明', w / 2, h - 21, 12, '#fff'); x.fillStyle = '#f4f4f0'; x.fillRect(0, h - 12, w, 12); txt(x, 'たそがれ町  七夕の夜', w / 2, h - 6, 8, '#1a1a1a');
    txt(x, 'LIVE', w - 20, 12, 9, '#ff4a4a', '"Oswald", sans-serif'); txt(x, '速報', 74, 26, 14, '#ffd040');
  }));
  const calTex = once(() => SS.tex(96, 128, (x, w, h) => { // July: every day crossed off up to the 7th, the 7th ringed in hearts
    x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#7ab0e0'; x.fillRect(0, 0, w, 30); txt(x, '7月', w / 2, 15, 18, '#fff');
    for (let d = 0; d < 31; d++) { const i = (d + 2) % 7, r = Math.floor((d + 2) / 7), px = 9 + i * 12.8, py = 40 + r * 17; txt(x, String(d + 1), px, py, 9, d === 6 ? '#c81a3a' : '#3a3a3a', JP, 'normal'); if (d < 6) { x.strokeStyle = 'rgba(200,20,40,0.8)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px - 5, py - 5); x.lineTo(px + 5, py + 5); x.stroke(); } if (d === 6) { x.strokeStyle = '#e8306a'; x.lineWidth = 2; heart(x, px, py + 1, 9); x.stroke(); heart(x, px, py + 1, 12); x.stroke(); } }
  }));
  const pillowTex = once(() => SS.tex(64, 192, (x, w, h) => { // a long body pillow printed with a boy in a black school uniform: him (she had it made)
    x.fillStyle = '#f4f0f4'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a1a14'; x.beginPath(); x.ellipse(w / 2, 30, 14, 16, 0, 0, 7); x.fill(); x.fillStyle = '#f2dccc'; x.beginPath(); x.ellipse(w / 2, 34, 11, 13, 0, 0, 7); x.fill();
    x.fillStyle = '#141820'; x.fillRect(w / 2 - 17, 50, 34, 90); x.fillStyle = '#d8c050'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(w / 2, 62 + i * 18, 2, 0, 7); x.fill(); } x.fillStyle = '#141820'; x.fillRect(w / 2 - 14, 140, 12, 46); x.fillRect(w / 2 + 2, 140, 12, 46);
    x.fillStyle = '#ff6a9a'; heart(x, w / 2 + 16, 90, 8); x.fill(); heart(x, w / 2 - 18, 120, 6); x.fill();
  }));
  const jacketTex = once(() => SS.tex(96, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#16181e'; x.beginPath(); x.moveTo(22, 10); x.lineTo(74, 10); x.lineTo(92, 40); x.lineTo(84, 120); x.lineTo(12, 120); x.lineTo(4, 40); x.closePath(); x.fill(); x.strokeStyle = '#2a2e36'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, 14); x.lineTo(w / 2, 120); x.stroke(); x.fillStyle = '#d8c050'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(w / 2 + 3, 24 + i * 20, 3, 0, 7); x.fill(); } x.fillStyle = '#8a8a8a'; x.fillRect(w / 2 - 22, 4, 44, 4); })); // his school jacket, on a hanger
  const portraitTex = once(() => SS.tex(96, 128, (x, w, h) => { // his school photo in a frame, hearts drawn all round it
    x.fillStyle = '#3a2418'; x.fillRect(0, 0, w, h); x.fillStyle = '#f6f0e4'; x.fillRect(8, 8, w - 16, h - 16); const g = x.createLinearGradient(0, 14, 0, h - 14); g.addColorStop(0, '#9ab8d8'); g.addColorStop(1, '#e0e8f0'); x.fillStyle = g; x.fillRect(14, 14, w - 28, h - 28);
    x.fillStyle = '#1a1210'; x.beginPath(); x.ellipse(w / 2, 52, 20, 22, 0, 0, 7); x.fill(); x.fillStyle = '#f2dccc'; x.beginPath(); x.ellipse(w / 2, 58, 15, 18, 0, 0, 7); x.fill(); x.fillStyle = '#141820'; x.beginPath(); x.moveTo(14, h - 14); x.quadraticCurveTo(w / 2, 70, w - 14, h - 14); x.fill();
    x.fillStyle = '#1a1210'; x.fillRect(w / 2 - 8, 54, 5, 2); x.fillRect(w / 2 + 3, 54, 5, 2);
    for (let i = 0; i < 14; i++) { x.fillStyle = pick(['#e8204a', '#ff6a9a']); const a = i / 14 * TAU; heart(x, w / 2 + Math.cos(a) * 40, h / 2 + Math.sin(a) * 54, 4); x.fill(); }
  }));
  const letterTex = once(() => SS.tex(64, 40, (x, w, h) => { x.fillStyle = '#ffd6e4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e89ab4'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(w / 2, h * 0.55); x.lineTo(w, 0); x.stroke(); x.fillStyle = '#e8204a'; heart(x, w / 2, h * 0.55, 6); x.fill(); }));
  const lanternBoxTex = once(() => SS.tex(64, 64, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.7); g.addColorStop(0, '#fff4d8'); g.addColorStop(1, '#f0a050'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a3a1a'; x.lineWidth = 3; x.strokeRect(1, 1, w - 2, h - 2); txt(x, '願', w / 2, h / 2, 30, '#8a2a1a', JPM); }));
  const teruTex = once(() => SS.tex(64, 32, (x, w, h) => { x.fillStyle = '#f8f8f4'; x.fillRect(0, 0, w, h); x.fillStyle = '#c81a2a'; x.beginPath(); x.arc(w / 2 - 6, h / 2 - 2, 1.6, 0, 7); x.arc(w / 2 + 6, h / 2 - 2, 1.6, 0, 7); x.fill(); x.strokeStyle = '#c81a2a'; x.lineWidth = 1.4; x.beginPath(); x.arc(w / 2, h / 2 + 1, 6, 0.3, PI - 0.3); x.stroke(); })); // a paper doll, a face drawn in red
  const poleTex = once(() => SS.tex(32, 112, (x, w, h) => { x.fillStyle = '#1e4a8a'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.fillRect(2, 2, w - 4, 2); vtxt(x, '黄昏町三', w / 2, 18, 18, '#ffffff'); })); // the address plate on a pole
  const ledTex = once(() => SS.tex(128, 32, (x, w, h) => { x.fillStyle = '#080808'; x.fillRect(0, 0, w, h); txt(x, '空車', w / 2, h / 2, 22, '#ff3020'); })); // the taxi's 'for hire' light
  const taxiTex = once(() => SS.tex(128, 48, (x, w, h) => { x.fillStyle = '#f4d040'; x.fillRect(0, 0, w, h); txt(x, 'TAXI', w / 2, h / 2, 30, '#1a1a1a', '"Oswald", sans-serif'); }));
  const arcadeTile = once(() => surf('tile', 256, 256, (x, s) => { // the arcade's patterned paving: cream tiles, a rose and orange diamond down the middle
    x.fillStyle = '#e2d6c2'; x.fillRect(0, 0, s, s);
    const t = 32; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = rand(-8, 8) | 0; x.fillStyle = `rgb(${226 + v},${214 + v},${194 + v})`; x.fillRect(i * t + 1, j * t + 1, t - 2, t - 2); }
    x.fillStyle = 'rgba(214,120,110,0.75)'; x.beginPath(); x.moveTo(s / 2, 16); x.lineTo(s - 16, s / 2); x.lineTo(s / 2, s - 16); x.lineTo(16, s / 2); x.fill();
    x.fillStyle = 'rgba(240,170,90,0.8)'; x.beginPath(); x.moveTo(s / 2, 64); x.lineTo(s - 64, s / 2); x.lineTo(s / 2, s - 64); x.lineTo(64, s / 2); x.fill();
    noise(x, s, s, 600, 0.06);
  }, 0.8));

  // a roof over a w x d footprint (centred, base at y = 0): 'hip' (four slopes) or 'gable' (two, ridge along x)
  function roofGeo(w, d, rise, kind) {
    const swap = kind === 'hip' && d > w, W2 = (swap ? d : w) / 2, D2 = (swap ? w : d) / 2, pos = [], uv = [];
    const tri = (a, b, c, ua, ub, uc) => { pos.push(...a, ...b, ...c); uv.push(...ua, ...ub, ...uc); };
    const slope = Math.hypot(D2, rise) / D2;
    if (kind === 'hip') {
      const r1 = [-W2 + D2, rise, 0], r2 = [W2 - D2, rise, 0], A = [-W2, 0, -D2], B = [W2, 0, -D2], C = [W2, 0, D2], E = [-W2, 0, D2];
      const U = (p, axis) => [p[axis] / 2, (D2 - Math.abs(p[axis === 0 ? 2 : 0])) * slope / 2]; // along the eave, up the slope
      tri(A, r1, r2, U(A, 0), U(r1, 0), U(r2, 0)); tri(A, r2, B, U(A, 0), U(r2, 0), U(B, 0));                    // north slope
      tri(C, r2, r1, U(C, 0), U(r2, 0), U(r1, 0)); tri(C, r1, E, U(C, 0), U(r1, 0), U(E, 0));                    // south slope
      const Ue = (p, s) => [p[2] / 2, (W2 - Math.abs(p[0])) * slope / 2 * (s || 1)];
      tri(E, r1, A, Ue(E), Ue(r1), Ue(A)); tri(B, r2, C, Ue(B), Ue(r2), Ue(C));                                  // the hip ends
    } else {
      const r1 = [-W2, rise, 0], r2 = [W2, rise, 0], A = [-W2, 0, -D2], B = [W2, 0, -D2], C = [W2, 0, D2], E = [-W2, 0, D2];
      const U = (p) => [p[0] / 2, (D2 - Math.abs(p[2])) * slope / 2];
      tri(A, r1, r2, U(A), U(r1), U(r2)); tri(A, r2, B, U(A), U(r2), U(B));
      tri(C, r2, r1, U(C), U(r2), U(r1)); tri(C, r1, E, U(C), U(r1), U(E));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (swap) g.rotateY(PI / 2);
    g.computeVertexNormals(); return g;
  }

  SS.buildTasogare = function (game) {
    matMemo.clear();
    const sc = game.scene, th = game.map.theme, cols = game.cols, rows = game.rows, W = cols * S, D = rows * S, fx = game.fx;
    const T = { update: () => {} };
    game.camera.far = 800; game.camera.updateProjectionMatrix();
    const tile = (c, r) => game.tile(c, r), key = (c, r) => r * cols + c;
    const SOL = '#hjkg', solid = (c, r) => SOL.includes(tile(c, r));
    const doorAt = new Map(game.doors.map((d) => [key(d.c, d.r), d])), secretAt = new Map(game.secrets.map((s) => [key(s.c, s.r), s]));
    const gap = (c, r) => doorAt.has(key(c, r)) || secretAt.has(key(c, r)); // solid now, open later
    const inMap = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows;
    const open = (c, r) => inMap(c, r) && (!solid(c, r) || gap(c, r));
    const root = new THREE.Group();                                        // everything that never moves: merged at the end
    const railRoot = new THREE.Group();                                    // the railway: its tiles are blocked whole, so none of it may count as a wall
    const railG = new THREE.Group(); railG.userData.noCollide = true; sc.add(railG);
    const dyn = new THREE.Group(); sc.add(dyn);                            // what moves: doors, barriers, the train, streamers
    const inst = (parent, geom, mat, list, shadow = true) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geom, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true; parent.add(im); return im; };
    const bag = new Map(); const put = (what, m) => { if (!bag.has(what)) bag.set(what, []); bag.get(what).push(m); };
    const localMerge = (o) => { // merges a part that moves (or hides) into a few meshes, in its own space
      const par = o.parent, pos = o.position.clone(), q = o.quaternion.clone(), sc0 = o.scale.clone();
      if (par) par.remove(o); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); o.updateMatrixWorld(true);
      const keep = []; o.traverse((c) => { if (c !== o && ((c.isMesh && Array.isArray(c.material)) || c.isInstancedMesh || c.isSprite || c.isPoints || c.isLine)) keep.push(c); });
      for (const c of keep) { c.updateMatrixWorld(true); c.matrixWorld.decompose(c.position, c.quaternion, c.scale); c.parent.remove(c); }
      const tmp = new THREE.Group(); SS.mergeStatic(o, tmp);
      while (o.children.length) o.remove(o.children[0]);
      for (const m of [...tmp.children, ...keep]) o.add(m);
      o.position.copy(pos); o.quaternion.copy(q); o.scale.copy(sc0); if (par) par.add(o);
      return o;
    };

    // ---------- the parts of town ----------
    const zoneOf = (c, r) => (r <= 17 ? (c <= 16 ? 'river' : c <= 33 ? (r <= 13 ? 'arcade' : 'plaza') : 'hana') : r <= 19 ? 'track' : c <= 22 ? (r <= 21 ? 'platform' : r <= 35 ? 'square' : 'shops') : c <= 27 ? 'road' : 'back');
    // every building: c0, r0, c1, r1, kind, height, roof, palette (a house's siding)
    const LOTS = [
      [17, 1, 23, 4, 'photo', 7.2, 'flat', 0], [17, 5, 23, 6, 'shut', 6.6, 'flat', 1], [17, 8, 23, 9, 'shut', 7.8, 'flat', 2], [17, 10, 23, 13, 'sweets', 6.8, 'flat', 3],
      [27, 1, 33, 4, 'books', 7.0, 'flat', 4], [27, 5, 33, 6, 'shut', 8.2, 'flat', 5], [27, 8, 33, 9, 'shut', 6.6, 'flat', 0], [27, 10, 33, 13, 'ramen', 7.2, 'flat', 1],
      [13, 9, 16, 12, 'kura', 5.2, 'gable', 0], [31, 14, 32, 15, 'koban', 3.8, 'flat', 0],
      [37, 1, 43, 4, 'his', 6.0, 'hip', 1], [48, 1, 54, 6, 'laundry', 6.6, 'flat', 1], [51, 10, 54, 14, 'house', 6.0, 'hip', 3], [48, 12, 50, 14, 'house', 5.6, 'hip', 5],
      [5, 22, 18, 26, 'station', 4.4, 'gable', 0],
      [4, 36, 11, 42, 'konbini', 4.2, 'flat', 0], [12, 36, 18, 42, 'cafe', 6.6, 'flat', 4], [19, 36, 26, 42, 'bank', 10.4, 'flat', 2],
      [28, 21, 31, 23, 'house', 5.8, 'hip', 0], [28, 25, 31, 27, 'house', 6.0, 'hip', 1], [28, 28, 31, 30, 'house', 5.6, 'hip', 4], [28, 32, 31, 34, 'house', 6.2, 'hip', 2],
      [28, 35, 31, 36, 'house', 5.4, 'hip', 3], [28, 38, 31, 40, 'house', 5.8, 'hip', 5], [28, 41, 31, 42, 'house', 6.0, 'hip', 0],
      [38, 21, 41, 24, 'house', 6.0, 'hip', 3], [42, 21, 45, 24, 'house', 5.6, 'hip', 1], [48, 21, 50, 24, 'house', 6.2, 'hip', 4], [51, 21, 53, 24, 'house', 5.8, 'hip', 2],
      [45, 27, 46, 28, 'toilet', 3.4, 'flat', 1], [47, 27, 53, 33, 'dagashi', 3.8, 'gable', 1], [40, 36, 52, 42, 'her', 6.2, 'hip', 4],
    ];
    const lotAt = new Int16Array(cols * rows).fill(-1);
    LOTS.forEach((L, i) => { for (let r = L[1]; r <= L[3]; r++) for (let c = L[0]; c <= L[2]; c++) lotAt[key(c, r)] = i; });
    const lotOf = (c, r) => (inMap(c, r) ? lotAt[key(c, r)] : -1);
    const lotH = (c, r) => { const i = lotOf(c, r); return i < 0 ? 0 : LOTS[i][5]; };
    const herRoom = (c, r) => (c >= 49 && c <= 51 && r >= 37 && r <= 39 ? 'bed' : c >= 49 && c <= 51 && r >= 40 && r <= 41 ? 'shrine' : null);

    // ---------- the ground: one picture per kind of floor, instanced tile by tile ----------
    const tileUp = SS.geo('tgTileUp', () => new THREE.PlaneGeometry(S, S).rotateX(-PI / 2)), tileDn = SS.geo('tgTileDn', () => new THREE.PlaneGeometry(S, S).rotateX(PI / 2));
    const INFLOOR = { photo: 'wood', sweets: 'white', books: 'wood', ramen: 'grey', station: 'grey', konbini: 'white', cafe: 'wood', laundry: 'check', dagashi: 'old', her: 'wood' };
    const FLOOR = { asphalt: asphaltTex, pave: paveTex, slab: slabTex, grass: grassTex, gravel: gravelTex, stone: stoneTex, wood: woodFloor, white: whiteTile, grey: greyTile, check: checkTile, old: oldWood, tatami: tatamiTex, carpet: carpetTex, arcade: arcadeTile };
    const garden = (c, r) => (c >= 38 && c <= 39 && r >= 36) || (r <= 6 && ((c >= 34 && c <= 36) || (c >= 44 && c <= 45)));
    const floorKey = (c, r) => {
      const ch = game.floorType(c, r), z = zoneOf(c, r), lot = lotOf(c, r);
      if ((c === 34 || c === 35) && r === 37) return 'old'; // the red footbridge's boards
      if (lot >= 0 && LOTS[lot][4] === 'her') { const rm = herRoom(c, r); if (rm === 'bed') return 'carpet'; if (rm === 'shrine') return 'tatami'; }
      if (ch === ',') return lot >= 0 ? INFLOOR[LOTS[lot][4]] || 'wood' : z === 'arcade' ? 'arcade' : 'wood';
      if (ch === '-') return 'asphalt';
      if (ch === '=') return z === 'river' ? 'gravel' : z === 'platform' || z === 'back' ? 'slab' : z === 'hana' ? 'stone' : 'pave';
      return z === 'river' || garden(c, r) ? 'grass' : 'gravel';
    };
    const floorKeys = new Map();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!open(c, r)) continue; const ch = tile(c, r); if (ch === 'w' || ch === 'R') continue;
      const k = floorKey(c, r); floorKeys.set(key(c, r), k); put('fl:' + k, M4(c * S, 0, r * S));
      if (ch === ',' || game.floorType(c, r) === ',' || (lotOf(c, r) >= 0 && gap(c, r))) { if (zoneOf(c, r) !== 'arcade' || lotOf(c, r) >= 0) put('ceil', M4(c * S, WALL_H, r * S)); }
    }
    { // far ground all round, under the town that goes on past the edge; the river and the canal are cut out of it (the water lies below the street)
      const fgM = std(0x3a3e36, null, 1), X0 = W / 2 - 450, X1 = W / 2 + 450, Z0 = D / 2 - 450, Z1 = D / 2 + 450;
      for (const [x0, x1, z0, z1] of [[X0, -58.2, Z0, Z1], [-58.2, 7, Z0, -165], [-58.2, 7, 255, Z1], [7, X1, Z0, 41], [7, 67, 41, Z1], [71, X1, 41, Z1], [67, 71, 251, Z1]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2), fgM); m.position.set((x0 + x1) / 2, -0.03, (z0 + z1) / 2); m.receiveShadow = true; root.add(m);
      }
    }

    // ---------- walls ----------
    const quadGeo = (w, h, vr = 1) => geo(`q${w}_${h.toFixed(2)}_${vr.toFixed(2)}`, () => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * vr); return g; });
    const face = (par, c, r, dc, dr, y0, y1, mat, vr = 1, inset = 0) => { // a wall face on the side of tile (c, r) that looks toward (dc, dr)
      const m = new THREE.Mesh(quadGeo(S, y1 - y0, vr), mat);
      m.position.set(c * S + dc * (S / 2 + inset), (y0 + y1) / 2, r * S + dr * (S / 2 + inset)); m.rotation.y = Math.atan2(dc, dr); m.receiveShadow = true; m.castShadow = true; par.add(m); return m;
    };
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const M = {
      white: std(0xf2f0ea, null, 0.7), dark: std(0x2a2a2e, null, 0.7), steel: std(0x8a9096, null, 0.4, { metalness: 0.6 }), alu: std(0xc8ccd0, null, 0.35, { metalness: 0.7 }),
      black: std(0x141416, null, 0.6), wood: std(0x7a5a3a, null, 0.75), woodD: std(0x4a3222, null, 0.8), red: std(0xc8202a, null, 0.6), pink: std(0xf29ab8, null, 0.55),
      glass: std(0x9ab0c0, null, 0.1, { metalness: 0.4, transparent: true, opacity: 0.35, depthWrite: false }), concrete: std(0xffffff, concreteTex(), 0.85), block: std(0xffffff, blockTex(), 0.9),
      rust: std(0x6a3a22, null, 0.7, { metalness: 0.3 }), green: std(0x3a6a3a, null, 0.8), yellow: std(0xf0c020, null, 0.6), soffit: std(0x5a5650, null, 0.9), shadow: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.FrontSide }), // (throws the building's shadow; from inside, a lamp or your flashlight sees through it)
    };
    const sidingM = (p) => std(0xffffff, SID[p % SID.length](), 0.8);
    const KIND_WALL = { kura: () => std(0xffffff, kuraWall(), 0.8), station: () => std(0xffffff, stationWall(), 0.8), her: () => std(0xffffff, herWall(), 0.75), koban: () => std(0xf4f2ee, null, 0.6), toilet: () => std(0xffffff, whiteTile(), 0.6), dagashi: () => std(0xffffff, oldWood(), 0.85), laundry: () => std(0xffffff, whiteTile(), 0.6), konbini: () => std(0xf2f2ee, null, 0.5), bank: () => std(0xffffff, concreteTex(), 0.8) };
    const lotWall = (i) => { const L = LOTS[i]; return KIND_WALL[L[4]] ? KIND_WALL[L[4]]() : sidingM(L[7]); };
    const IN_OF = { photo: 'shop', sweets: 'pink', books: 'shop', ramen: 'old', station: 'tile', konbini: 'white', cafe: 'cream', laundry: 'tile', dagashi: 'old', her: 'cream' };
    const inWall = (i, c, r) => { const L = LOTS[i]; if (L[4] === 'her' && herRoom(c, r)) return std(0xffffff, (herRoom(c, r) === 'shrine' ? IN.dark : IN.pink)(), 0.85); return std(0xffffff, (IN[IN_OF[L[4]]] || IN.cream)(), 0.85); };
    const shutters = [0, 1, 2, 3].map((k) => std(0xffffff, shutterTex(k), 0.5, { metalness: 0.3 }));
    const wallFaces = []; // exterior ground floor faces that look onto a street: windows, doors, posters go on some of them
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = tile(c, r); if (!'hj'.includes(ch) || gap(c, r)) continue;
      const li = lotOf(c, r); if (li < 0 && r === 13) continue; // (the pillars of the arcade's gate: drawn with the gate)
      for (const [dc, dr] of DIRS) {
        const nc = c + dc, nr = r + dr; if (!open(nc, nr)) continue;
        const nch = tile(nc, nr), inside = li >= 0 && lotOf(nc, nr) === li && (nch === ',' || game.floorType(nc, nr) === ',' || gap(nc, nr));
        if (ch === 'j' || inside) { face(root, c, r, dc, dr, 0, WALL_H, inWall(li, nc, nr)); continue; }
        if (li < 0) { face(root, c, r, dc, dr, 0, WALL_H, M.concrete); continue; }
        const L = LOTS[li], z = zoneOf(nc, nr);
        let mat = lotWall(li);
        if (L[4] === 'shut' && z === 'arcade') mat = shutters[(c + r) % 4];
        face(root, c, r, dc, dr, 0, WALL_H, mat, L[4] === 'kura' || L[4] === 'station' || L[4] === 'her' || L[4] === 'dagashi' ? 1 : WALL_H / 3);
        wallFaces.push({ c, r, dc, dr, lot: li, kind: L[4], zone: z });
      }
    }
    // the floors above: every building's outline from the top of the ground floor up to its roof (only where nothing as tall stands next to it)
    const upper = [];
    LOTS.forEach((L, i) => {
      const [c0, r0, c1, r1, kind, H] = L; if (H <= WALL_H + 0.05) { /* one storey: the ground floor walls go all the way */ }
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) for (const [dc, dr] of DIRS) {
        const nc = c + dc, nr = r + dr; if (lotOf(nc, nr) === i) continue;
        if (nc >= c0 && nc <= c1 && nr >= r0 && nr <= r1) continue;
        const nh = lotOf(nc, nr) >= 0 ? lotH(nc, nr) : 0, y0 = Math.max(WALL_H, nh);
        const tallNeighbour = !open(nc, nr) && lotOf(nc, nr) < 0 && inMap(nc, nr) && tile(nc, nr) !== 'w' && tile(nc, nr) !== 'R' && tile(nc, nr) !== '#' && tile(nc, nr) !== 'k' && tile(nc, nr) !== 'g';
        const gy0 = open(nc, nr) || tallNeighbour ? WALL_H : 0; // a ground floor face only where nothing else covers it
        if (H > y0 + 0.05) { const f = face(root, c, r, dc, dr, y0, H, lotWall(i), (H - y0) / 3); upper.push({ c, r, dc, dr, y0, H, lot: i, kind, zone: zoneOf(nc, nr) }); f.userData.up = true; }
        if (gy0 === 0 && !open(nc, nr) && (tile(nc, nr) === '#' || tile(nc, nr) === 'k' || tile(nc, nr) === 'g' || tile(nc, nr) === 'w' || tile(nc, nr) === 'R')) face(root, c, r, dc, dr, 0, Math.min(WALL_H, H), lotWall(i), WALL_H / 3); // seen over a wall or across water
      }
      // the roof, and a shadow-only box so the low sun throws the building's whole shadow
      const w = (c1 - c0 + 1) * S, d = (r1 - r0 + 1) * S, cx = (c0 + c1) / 2 * S, cz = (r0 + r1) / 2 * S, roofKind = L[6];
      const sh = new THREE.Mesh(geo(`shb${w}_${d}_${H}`, () => new THREE.BoxGeometry(w - 0.1, H - 0.1, d - 0.1)), M.shadow); sh.position.set(cx, H / 2, cz); sh.castShadow = true; sh.receiveShadow = false; root.add(sh);
      if (roofKind === 'flat') {
        box(root, w + 0.1, 0.22, d + 0.1, std(0xffffff, flatRoofTex(), 0.9), cx, H - 0.1, cz, 0, false);
        for (const [px, pz, pw, pd] of [[cx, cz - d / 2, w + 0.1, 0.16], [cx, cz + d / 2, w + 0.1, 0.16], [cx - w / 2, cz, 0.16, d + 0.1], [cx + w / 2, cz, 0.16, d + 0.1]]) box(root, pw, 0.6, pd, M.concrete, px, H + 0.2, pz);
        if (w * d > 30 && hsh(c0, r0) % 3 !== 0) { cyl(root, 0.9, 0.9, 1.6, M.alu, cx + w / 4, H + 0.9, cz - d / 5, 14); for (let k = 0; k < 2; k++) box(root, 0.9, 0.7, 0.4, std(0xe8e6e0, null, 0.6), cx - w / 4 + k * 1.1, H + 0.35, cz + d / 4); }
      } else {
        const rise = roofKind === 'hip' ? Math.min(w, d) * 0.28 : Math.min(w, d) * 0.36, ov = 0.55;
        const rg = roofKind === 'gable' && d > w ? roofGeo(d + ov * 2, w + ov * 2, rise, 'gable').rotateY(PI / 2) : roofGeo(w + ov * 2, d + ov * 2, rise, roofKind); // (a gable running north-south is drawn east-west and turned)
        const rm = new THREE.Mesh(rg, std(0xffffff, (kind === 'kura' || kind === 'dagashi' ? ROOF[2] : ROOF[hsh(c0, r0) % 4])(), 0.65, { side: THREE.DoubleSide }));
        rm.position.set(cx, H, cz); rm.castShadow = true; rm.receiveShadow = true; root.add(rm);
        box(root, w + ov * 2 - 0.05, 0.08, d + ov * 2 - 0.05, M.soffit, cx, H - 0.02, cz, 0, false); // under the eaves
        if (roofKind === 'gable') { // the gable ends: triangles of wall up into the roof
          const along = d > w ? 'z' : 'x', half = (along === 'x' ? d : w) / 2, tg = geo(`gab${half}_${rise.toFixed(2)}`, () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-half, 0, 0, half, 0, 0, 0, rise, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 0.5], 2)); g.computeVertexNormals(); return g; });
          for (const s of [-1, 1]) { const t = new THREE.Mesh(tg, std(0xffffff, kind === 'kura' ? kuraWall() : kind === 'dagashi' ? oldWood() : stationWall(), 0.8, { side: THREE.DoubleSide })); if (along === 'x') { t.position.set(cx + s * w / 2, H, cz); t.rotation.y = PI / 2; } else t.position.set(cx, H, cz + s * d / 2); root.add(t); }
        }
      }
    });
    // ceilings indoors, the floors outdoors
    for (const [what, list] of bag) {
      if (what === 'ceil') inst(root, tileDn, std(0xffffff, ceilTex(), 0.95), list, false);
      else if (what.startsWith('fl:')) inst(root, tileUp, std(0xffffff, FLOOR[what.slice(3)](), what === 'fl:white' || what === 'fl:check' || what === 'fl:grey' || what === 'fl:arcade' ? 0.45 : 0.9), list, false);
    }
    bag.clear();

    // ---------- block walls, hedges, the edge of town ----------
    const KH = 2.2, BH = 2.4;
    const walkable = (c, r) => inMap(c, r) && !solid(c, r) && !'wR'.includes(tile(c, r));
    const uvQuad = (w, h, ru, rv) => geo(`uq${w}_${h}_${ru}_${rv}`, () => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); return g; });
    const capM = std(0xb8b6ae, null, 0.8), hedgeM = std(0xffffff, hedgeTex(), 0.95), planterM = std(0xffffff, concreteTex(), 0.85);
    const chainM = new THREE.MeshStandardMaterial({ map: chainTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 }); // chain-link: you see through it, and it never counts as a wall
    const barrierM = std(0xffffff, barrierTex(), 0.6), stripeM = std(0xffffff, rep(stripeTex(), 3, 1), 0.6);
    const blinkM = std(0x400000, null, 0.4, { emissive: 0xff2010, emissiveIntensity: 1 }); // the lamps on the road barriers (all blink together)
    const exits = [], corridors = [], kFaces = [];
    const cap = (c, r, dc, dr, y) => box(root, S, 0.08, 0.26, capM, c * S + dc * (S / 2 - 0.11), y + 0.04, r * S + dr * (S / 2 - 0.11), dc ? PI / 2 : 0, false);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = tile(c, r); if (gap(c, r)) continue;
      if (ch === 'g') { box(root, S, 0.5, S, planterM, c * S, 0.25, r * S); box(root, S - 0.24, 1.05, S - 0.24, hedgeM, c * S, 1.0, r * S); continue; } // a hedge in a planter
      if (ch !== 'k' && ch !== '#') continue;
      for (const [dc, dr] of DIRS) {
        const nc = c + dc, nr = r + dr, seen = walkable(nc, nr);
        if (ch === 'k') { if (seen || (inMap(nc, nr) && tile(nc, nr) === 'R')) { face(root, c, r, dc, dr, 0, KH, M.block); cap(c, r, dc, dr, KH); if (seen) kFaces.push({ c, r, dc, dr }); } continue; }
        if (!seen) continue;
        const fk = floorKeys.get(key(nc, nr)), zn = zoneOf(nc, nr);
        if (zn === 'arcade') { face(root, c, r, dc, dr, 0, WALL_H, shutters[(c + 1) % 4]); face(root, c, r, dc, dr, WALL_H, 6.4, sidingM(2), 1.07); } // the arcade goes on north, shut
        else if (fk && fk !== 'grass') exits.push({ c, r, dc, dr, fk });                                 // a street out of town: barred
        else { face(root, c, r, dc, dr, 0, BH, M.block); cap(c, r, dc, dr, BH); const f = new THREE.Mesh(uvQuad(S, 1.2, 2, 1.2), chainM); f.position.set(c * S + dc * (S / 2 - 0.12), BH + 0.65, r * S + dr * (S / 2 - 0.12)); f.rotation.y = Math.atan2(dc, dr); railRoot.add(f); }
      }
    }
    const blinkers = [];
    for (const e of exits) { // ROAD CLOSED: the street goes on past the barrier, out of town
      const ox = -e.dc, oz = -e.dr;
      for (let k = 0; k <= 20; k++) put('fl:' + e.fk, M4((e.c + ox * k) * S, 0, (e.r + oz * k) * S));
      const x0 = e.c * S, z0 = e.r * S, x1 = x0 + ox * 46, z1 = z0 + oz * 46;
      corridors.push([Math.min(x0, x1) - 3.5, Math.min(z0, z1) - 3.5, Math.max(x0, x1) + 3.5, Math.max(z0, z1) + 3.5]);
      const g = new THREE.Group(); g.position.set(x0 + e.dc * (S / 2 - 0.2), 0, z0 + e.dr * (S / 2 - 0.2)); g.rotation.y = Math.atan2(e.dc, e.dr); railRoot.add(g);
      plane(g, 1.84, 1.15, barrierM, 0, 1.3, 0.02); plane(g, 1.84, 1.15, M.steel, 0, 1.3, -0.02, PI);
      box(g, 1.96, 0.13, 0.05, stripeM, 0, 0.55, 0.07); for (const s of [-1, 1]) { box(g, 0.05, 1.95, 0.05, M.steel, s * 0.94, 0.97, 0); box(g, 0.08, 0.12, 0.5, M.steel, s * 0.94, 0.06, 0); const b = new THREE.Mesh(geo('blink', () => new THREE.SphereGeometry(0.07, 8, 6)), blinkM); b.position.set(s * 0.8, 2.0, 0.04); g.add(b); }
    }

    // ---------- the rest of town, past the edges (one box and one roof a house: instanced, and the fog has the rest) ----------
    const farBox = [[], [], []], farRoof = [[], []], farApt = [], farTree = [];
    const blockedFar = (x, z, hw, hd) => {
      if (x + hw > -6 && x - hw < W + 4 && z + hd > -6 && z - hd < D + 4) return true; // the town itself
      if (x - hw < 10 && x + hw > -60) return true;                                         // the river
      if (z < -3 && x - hw < 38 && x > 0) return true;                                      // the riverbank goes on north, open
      if (x + hw > 106 && z + hd > 12 && z - hd < 64) return true;                          // the hill the line runs into
      if (x + hw > 63 && x - hw < 76 && z > D - 2) return true;                             // the canal and its paths go on south
      return corridors.some(([a, b, c2, d2]) => x + hw > a && x - hw < c2 && z + hd > b && z - hd < d2);
    };
    const addFar = (x, z, far) => {
      const w = rand(6.4, 9.2), d = rand(6.4, 9.2), apt = Math.random() < 0.13, h = apt ? rand(9.5, 13) : rand(5.4, 7.2), ry = Math.random() < 0.5 ? 0 : PI / 2;
      if (blockedFar(x, z, w / 2 + 1, d / 2 + 1)) return;
      if (apt) { farApt.push(M4(x, 0, z, ry, w * 1.5, h, d)); return; }
      const v = hsh(Math.round(x), Math.round(z)) % 3; farBox[v].push(M4(x, 0, z, ry, w, h, d)); farRoof[v % 2].push(M4(x, h, z, ry, w + 1.1, Math.min(w, d) * 0.32, d + 1.1));
      if (Math.random() < 0.35) farTree.push(M4(x + rand(-1, 1) * (w / 2 + 1.5), 0, z + (d / 2 + 1.5) * pick([-1, 1]), rand(0, 6), rand(0.8, 1.3), rand(0.8, 1.3), rand(0.8, 1.3)));
    };
    for (let gx = 12; gx < 168; gx += 11) for (let gz = -66; gz < 156; gz += 11) addFar(gx + rand(-2, 2), gz + rand(-2, 2));
    for (let gx = -70; gx > -150; gx -= 12) for (let gz = -110; gz < 230; gz += 12) addFar(gx + rand(-2, 2), gz + rand(-2, 2)); // across the river
    const unitBox = geo('ubox', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), unitRoof = geo('uroof', () => roofGeo(1, 1, 1, 'hip'));
    const nightMats = []; // whatever lights up when it gets dark: windows, signs, lanterns (emissiveIntensity × the night)
    const night = (m, k, floor = 0) => { nightMats.push([m, k, floor]); m.emissiveIntensity = k * floor; return m; }; // (floor: lit a little even in daylight)
    farBox.forEach((l, i) => inst(root, unitBox, night(std(0xffffff, farTex(i, false), 0.85, { emissive: 0xffd9a8, emissiveMap: farTex(i, true) }), 0.9), l));
    farRoof.forEach((l, i) => inst(root, unitRoof, std(0xffffff, ROOF[i * 2](), 0.7, { side: THREE.DoubleSide }), l));
    inst(root, unitBox, night(std(0xffffff, aptTex(false), 0.85, { emissive: 0xffe2b8, emissiveMap: aptTex(true) }), 0.9), farApt);
    const blobGeo = geo('blob', () => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(1.6, 1.3, 1.6); g.translate(0, 3.4, 0); return g; });
    inst(railRoot, blobGeo, std(0x2e4a26, null, 0.95, { flatShading: true }), farTree, false);
    // far ground: the riverbank going on north, the far bank across the river
    const gN = new THREE.Mesh(new THREE.PlaneGeometry(31, 160).rotateX(-PI / 2), std(0xffffff, rep(grassTex(), 15, 80), 0.95)); gN.position.set(22.5, 0.005, -81); gN.receiveShadow = true; root.add(gN);
    const gP = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 160).rotateX(-PI / 2), std(0xffffff, rep(gravelTex(), 2, 80), 0.95)); gP.position.set(21, 0.012, -81); gP.receiveShadow = true; root.add(gP); // the levee path, on north
    const farBank = new THREE.Mesh(new THREE.PlaneGeometry(240, 420).rotateX(-PI / 2), std(0x48503a, null, 1)); farBank.position.set(-178, 0, 45); farBank.receiveShadow = true; root.add(farBank);

    // ---------- the river (west) and the canal (back streets) ----------
    const WL = -2.0, CL = -1.2;
    const rTex = rep(waterTex(), 9, 52), cTex = rep(waterTex(), 1, 26);
    const riverM = new THREE.MeshStandardMaterial({ color: 0x1a2630, roughness: 0.2, metalness: 0.3, emissive: new THREE.Color(0xff9a60), emissiveMap: rTex, emissiveIntensity: 0.55 });
    const canalM = new THREE.MeshStandardMaterial({ color: 0x1a2c34, roughness: 0.16, metalness: 0.35, emissive: new THREE.Color(0xd88a5a), emissiveMap: cTex, emissiveIntensity: 0.3 }), CANAL_SKY = new THREE.Color(0x7a9ab8); // (down between its walls the canal shows the sky overhead more than the sunset)
    const river = new THREE.Mesh(new THREE.PlaneGeometry(116, 420).rotateX(-PI / 2), riverM); river.position.set(-51, WL, 45); river.receiveShadow = true; sc.add(river);
    const canal = new THREE.Mesh(new THREE.PlaneGeometry(4, 210).rotateX(-PI / 2), canalM); canal.position.set(69, CL, 41 + 105); canal.receiveShadow = true; sc.add(canal);
    river.userData.noCollide = canal.userData.noCollide = true;
    const bankWall = new THREE.Mesh(uvQuad(420, 2.05, 210, 1), M.concrete); bankWall.position.set(7, WL / 2 + 0.02, 45); bankWall.rotation.y = -PI / 2; root.add(bankWall); // our bank, the whole length
    const farSlope = new THREE.Mesh(new THREE.PlaneGeometry(420, 6.4).rotateY(PI / 2), std(0xffffff, rep(stoneTex(), 210, 3), 0.9)); farSlope.rotation.z = PI / 2 - Math.atan2(-WL, 6); farSlope.position.set(-55, WL / 2, 45); root.add(farSlope); // the far bank: a stone slope up from the water
    // the sun on the water: a path of glitter from your feet to the sun, moved round as you walk
    const glitter = new THREE.Mesh(new THREE.PlaneGeometry(5, 70).rotateX(-PI / 2), addM(0xffc890, glitterTex(), 0.9)); glitter.renderOrder = 2; glitter.userData.noCollide = true; sc.add(glitter);
    const stoneWallM = std(0xffffff, rep(stoneTex(), 1, 0.6), 0.9);
    const BRIDGE = (c, r) => (c === 34 || c === 35) && (r === 25 || r === 26 || r === 37);
    for (let r = 21; r < rows - 1; r++) for (const c of [34, 35]) { // the canal's walls
      if (tile(c, r) !== 'w') continue;
      for (const [dc, dr] of DIRS) {
        const nc = c + dc, nr = r + dr; if (!inMap(nc, nr) || tile(nc, nr) === 'w' || tile(nc, nr) === '#') continue;
        if (BRIDGE(nc, nr)) face(root, nc, nr, -dc, -dr, -0.5, 0, nr === 37 ? M.woodD : M.concrete);
        else face(root, nc, nr, -dc, -dr, CL - 0.05, 0, stoneWallM, 0.7);
      }
    }
    for (let r = 0; r < rows; r++) if (BRIDGE(34, r)) { face(root, 33, r, 1, 0, CL - 0.05, -0.5, stoneWallM, 0.4); face(root, 36, r, -1, 0, CL - 0.05, -0.5, stoneWallM, 0.4); const u = plane(root, 4, 2, r === 37 ? M.woodD : M.soffit, 69, -0.5, r * S, 0, PI / 2); u.castShadow = false; }
    for (const x of [67, 71]) { const q = new THREE.Mesh(uvQuad(170, 1.25, 85, 0.6), stoneWallM); q.position.set(x, CL / 2, D + 84); q.rotation.y = x < 69 ? PI / 2 : -PI / 2; root.add(q); } // ...and on south past the edge
    plane(root, 1.3, 0.8, std(0x060606, null, 1), 69, CL + 0.45, 41.04); // the culvert it comes out of
    // railings: a pipe rail along the river, iron along the canal, red on the footbridge, a parapet on the road bridge
    const railKind = (c, r, nc, nr) => (c <= 3 ? 'river' : nr === 37 || r === 37 ? 'red' : BRIDGE(nc, nr) ? 'parapet' : 'canal');
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (tile(c, r) !== 'w') continue;
      for (const [dc, dr] of DIRS) {
        const nc = c + dc, nr = r + dr; if (!walkable(nc, nr)) continue;
        const kind = railKind(c, r, nc, nr), x = c * S + dc * (S / 2 - 0.1), z = r * S + dr * (S / 2 - 0.1), alongX = dr !== 0;
        if (kind === 'parapet') { box(root, alongX ? S : 0.22, 1.0, alongX ? 0.22 : S, M.concrete, x, 0.5, z, 0); continue; }
        for (const k of [-1, 0]) put('rp:' + kind, M4(x + (alongX ? k : 0) * S + (alongX ? S / 2 : 0), 0, z + (alongX ? 0 : k * S + S / 2)));
        for (const y of kind === 'river' ? [0.55, 1.05] : [0.45, 0.95]) put('rb:' + kind, M4(x, y, z, alongX ? 0 : PI / 2, S, 1, 1));
      }
    }
    for (let z = -120; z <= 250; z += 2) if (z < -1 || z > D + 1) { put('rp:river', M4(6.9, 0, z)); for (const y of [0.55, 1.05]) put('rb:river', M4(6.9, y, z + 1, PI / 2, S, 1, 1)); } // ...and on past the edges
    for (const s of [-1, 1]) for (const x of [67.1, 70.9]) { const gb = new THREE.Mesh(geo('giboshi', () => new THREE.SphereGeometry(0.09, 10, 8)), std(0xd8a830, null, 0.35, { metalness: 0.8 })); gb.position.set(x, 1.12, 74 + s * 1.0); root.add(gb); const pp = cyl(root, 0.07, 0.07, 1.1, M.red, x, 0.55, 74 + s * 1.0); pp.castShadow = true; } // the footbridge's end posts, gold caps
    // the far road bridge across the river, north: a long silhouette against the sunset
    { const bz = -96, deck = box(railRoot, 118, 0.9, 9, M.concrete, -26, 5.2, bz, 0, true); deck.castShadow = false;
      box(railRoot, 118, 0.7, 0.25, M.concrete, -26, 6.0, bz - 4.4); box(railRoot, 118, 0.7, 0.25, M.concrete, -26, 6.0, bz + 4.4);
      for (let x = -76; x <= 24; x += 20) { cyl(railRoot, 1.1, 1.3, 7.4, M.concrete, x, 1.0, bz, 12); }
      const lampM = night(std(0x333333, null, 0.5, { emissive: 0xffb060 }), 1.6);
      for (let x = -80; x <= 28; x += 12) { stick(railRoot, M.steel, [x, 6.2, bz - 4.3], [x, 10.2, bz - 4.3], 0.07, 0.07); box(railRoot, 0.5, 0.14, 0.3, lampM, x, 10.2, bz - 3.9); } }
    // pylons on the far bank, and their wires
    const pylonPts = [];
    for (const pz of [-140, -40, 60, 160, 260]) {
      const px = -96, g = new THREE.Group(); g.position.set(px, 0, pz); railRoot.add(g);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) stick(g, M.steel, [a * 2.6, 0, b * 2.6], [a * 0.5, 34, b * 0.5], 0.09, 0.09, 4);
      for (const y of [8, 15, 22, 29]) { const k = 1 - y / 36, s = 2.6 * k + 0.4; for (const [a, b, c2, d2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) stick(g, M.steel, [a * s, y, b * s], [c2 * s, y + 3, d2 * s], 0.05, 0.05, 4); }
      for (const [y, wd] of [[24, 7], [30, 5.5]]) { stick(g, M.steel, [0, y, -wd], [0, y, wd], 0.12, 0.12, 4); pylonPts.push([px, y - 1.2, pz - wd + 0.4], [px, y - 1.2, pz + wd - 0.4]); }
    }
    const wirePos = [];
    const sag = (a, b, drop, n = 10) => { for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; for (const t of [t0, t1]) wirePos.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t); } };
    for (let i = 0; i + 4 < pylonPts.length; i += 4) for (let k = 0; k < 4; k++) sag(pylonPts[i + k], pylonPts[i + 4 + k], 6, 14);

    // ---------- the railway: one track across town, over the river on a girder bridge and into a tunnel under the hill ----------
    const RZ = 37, GA = 0.5335, RT = 0.18;            // the line's centre, half the gauge (1067 mm), the top of the rails
    const CROSS = [[47, 53], [91, 93]];               // the two level crossings (x from-to): the road, and the footpath from Hanazono
    for (let c = 4; c < cols - 1; c++) for (const r of [18, 19]) if (tile(c, r) === 'R') put('fl:gravel', M4(c * S, -0.01, r * S));
    const tbM = std(0xffffff, rep(ballastTex(), 26, 1), 0.95);
    for (const [x0, x1] of [[7.1, 47], [53, 91], [93, 111.6]]) { const b = box(railRoot, x1 - x0, 0.14, 3.5, tbM, (x0 + x1) / 2, 0.07, RZ, 0, false); b.receiveShadow = true; }
    const sleepers = [];
    for (let x = -58; x < 111.4; x += 0.62) if (!CROSS.some(([a, b]) => x > a - 0.4 && x < b + 0.4)) sleepers.push(M4(x, 0.1, RZ));
    inst(railRoot, geo('sleeper', () => new THREE.BoxGeometry(0.22, 0.09, 2.0)), std(0x8a8680, null, 0.9), sleepers, false);
    const railM = std(0x5a3a28, null, 0.6, { metalness: 0.5 }), railTopM = std(0xd8d8dc, null, 0.25, { metalness: 0.9 });
    for (const s of [-1, 1]) { box(railRoot, 380, 0.12, 0.07, railM, 40, 0.12, RZ + s * GA, 0, false); box(railRoot, 380, 0.014, 0.055, railTopM, 40, RT - 0.004, RZ + s * GA, 0, false); }
    const rubberM = std(0x3c3c40, null, 0.95);
    for (const [a, b] of CROSS) { box(railRoot, b - a, 0.17, 3.6, rubberM, (a + b) / 2, 0.085, RZ, 0, false); for (const s of [-1, 1]) box(railRoot, b - a, 0.012, 0.1, std(0xf2f2ea, null, 0.6), (a + b) / 2, 0.175, RZ + s * 1.72, 0, false); }
    // the girder bridge over the river: a deck, rust-red plate girders, piers in the water
    { const bx0 = -56, bx1 = 7.2, L = bx1 - bx0, cx = (bx0 + bx1) / 2, girderM = std(0x8a3a26, null, 0.55, { metalness: 0.3 });
      box(railRoot, L, 0.5, 4.2, M.concrete, cx, -0.2, RZ, 0, true);
      for (const s of [-1, 1]) { box(railRoot, L, 1.3, 0.14, girderM, cx, 0.05, RZ + s * 2.15, 0, true); for (let x = bx0 + 1; x < bx1; x += 2.4) box(railRoot, 0.1, 1.2, 0.08, girderM, x, 0.05, RZ + s * 2.24, 0, false); }
      for (let x = bx0 + 6; x < bx1 - 2; x += 15.5) { const p = box(railRoot, 1.6, -WL + 0.2, 4.6, M.concrete, x, WL / 2 - 0.5, RZ, 0, true); p.scale.y = 1; }
    }
    // the hill (east), and the tunnel the line goes into
    { const hill = new THREE.Mesh(geo('hill', () => new THREE.SphereGeometry(1, 30, 14, 0, TAU, 0, PI / 2)), std(0xffffff, rep(grassTex(), 14, 7), 1));
      hill.scale.set(44, 21, 27); hill.position.set(152, -0.5, 39); hill.receiveShadow = true; railRoot.add(hill);
      const hillTrees = []; for (let i = 0; i < 70; i++) { const a = rand(0, TAU), k = Math.sqrt(rand(0.05, 0.92)), hx = 152 + Math.cos(a) * 44 * k, hz = 39 + Math.sin(a) * 27 * k; if (hx < 113) continue; hillTrees.push(M4(hx, 21 * Math.sqrt(Math.max(0, 1 - k * k)) - 1.6, hz, rand(0, 6), rand(1, 1.8), rand(1, 1.6), rand(1, 1.8))); }
      inst(railRoot, blobGeo, std(0x2a4422, null, 0.95, { flatShading: true }), hillTrees, false);
      const sh = new THREE.Shape(); sh.moveTo(-8, -0.6); sh.lineTo(8, -0.6); sh.lineTo(8, 7.8); sh.lineTo(-8, 7.8); sh.closePath();
      const hole = new THREE.Path(); hole.moveTo(-2.4, -0.3); hole.lineTo(2.4, -0.3); hole.lineTo(2.4, 3.3); hole.absarc(0, 3.3, 2.4, 0, PI, false); hole.closePath(); sh.holes.push(hole);
      const portal = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false }), std(0xffffff, rep(concreteTex(), 0.25, 0.25), 0.9));
      portal.rotation.y = PI / 2; portal.position.set(111.7, 0, RZ); portal.castShadow = portal.receiveShadow = true; railRoot.add(portal);
      box(railRoot, 1.8, 0.5, 16.6, M.concrete, 112.4, 8.0, RZ, 0, true); // the coping
      const tplate = plane(railRoot, 2.2, 0.5, std(0xffffff, signTex('黄昏トンネル', null, { w: 256, h: 64, bg: '#e8e4da', ink: '#2a2a2a' }), 0.7), 111.6, 6.7, RZ, -PI / 2); tplate.castShadow = false;
      box(railRoot, 80, 6.4, 5.0, std(0x060606, null, 1, { side: THREE.BackSide }), 152, 3.0, RZ, 0, false); // the dark inside
    }
    // the overhead line: a steel pole every 26 m with a cantilever arm, the contact wire zig-zagging under the catenary
    const OH = 5.0, CAT = 5.95, poles = [];
    for (const px of [-50, -24, 2, 28, 58, 82, 106]) {
      const pz = RZ - 1.75; poles.push(px);
      box(railRoot, 0.28, 7.4, 0.24, M.steel, px, 3.7, pz, 0, true); box(railRoot, 0.4, 0.6, 0.4, M.concrete, px, 0.3, pz, 0, false);
      stick(railRoot, M.steel, [px, 6.5, pz], [px, 6.5, RZ + 0.6], 0.05, 0.05); stick(railRoot, M.steel, [px, 5.5, pz], [px, 6.45, RZ + 0.2], 0.035, 0.035);
      for (const z of [RZ, RZ + 0.3]) box(railRoot, 0.08, 0.4, 0.08, std(0x6a3a2a, null, 0.5), px, 6.2, z, 0, false); // insulators
    }
    for (let i = 0; i + 1 < poles.length; i++) {
      const a = poles[i], b = poles[i + 1], za = RZ + (i % 2 ? 0.2 : -0.2), zb = RZ + (i % 2 ? -0.2 : 0.2);
      wirePos.push(a, OH, za, b, OH, zb);                                          // the contact wire
      sag([a, CAT, RZ], [b, CAT, RZ], 0.35, 8);                                    // the catenary
      for (let k = 1; k < 6; k++) { const t = k / 6, x = a + (b - a) * t; wirePos.push(x, OH, za + (zb - za) * t, x, CAT - 0.35 * 4 * t * (1 - t), RZ); } // droppers
      sag([a, 7.1, RZ - 1.85], [b, 7.1, RZ - 1.85], 0.5, 8); sag([a, 6.8, RZ - 1.85], [b, 6.8, RZ - 1.85], 0.55, 8); // feeders along the pole tops
    }
    wirePos.push(106, OH, RZ, 112, OH, RZ, 106, CAT, RZ, 112, CAT - 0.2, RZ); // (into the tunnel mouth)

    // ---------- the level crossings: warning lamps, the bells, the barriers ----------
    const tiger = (u, v) => std(0xffffff, rep(tigerTex(), u, v), 0.55);
    const lampOn = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0x2a0000, roughness: 0.35, emissive: new THREE.Color(0xff1808), emissiveIntensity: 0 })); // (each its own: they take turns)   // the two lamps of every signal: they take turns
    const lampGlow = [0, 1].map(() => { const m = new THREE.SpriteMaterial({ map: glowTex(), color: 0xff2a10, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); return m; });
    const arrowW = [0, 1].map(() => [0, 1].map((k) => new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5, emissive: new THREE.Color(0xffa020), emissiveMap: arrowTex(k), emissiveIntensity: 0 }))); // ← and → : which way the train is coming ([way it points in the world][picture])
    const blackM = std(0x161616, null, 0.6), hoodM = std(0x101010, null, 0.7, { side: THREE.DoubleSide });
    const signals = [], barriers = [];
    const signal = (x, z, ry, cross) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; railRoot.add(g);
      cyl(g, 0.075, 0.085, 3.7, M.white, 0, 1.85, 0, 8); const st = cyl(g, 0.09, 0.09, 1.3, tiger(1, 1.5), 0, 0.65, 0, 10); st.castShadow = false;
      for (const s of [-1, 1]) { const b = box(g, 1.15, 0.17, 0.035, tiger(2, 0.3), 0, 3.35, 0.06); b.rotation.z = s * PI / 4; } // the crossbuck
      cyl(g, 0.12, 0.16, 0.22, blackM, 0, 3.86, 0, 10);                    // the bell
      box(g, 0.92, 0.34, 0.05, blackM, 0, 2.6, 0);                          // the lamp board
      for (const side of [-1, 1]) for (const k of [0, 1]) {               // two lamps a side, both faces
        const lx = (k ? 0.3 : -0.3), lz = side * 0.05;
        const l = new THREE.Mesh(geo('xlamp', () => new THREE.CircleGeometry(0.12, 14)), lampOn[k]); l.position.set(lx, 2.6, lz + side * 0.003); l.rotation.y = side < 0 ? PI : 0; g.add(l);
        const hd = new THREE.Mesh(geo('xhood', () => new THREE.CylinderGeometry(0.15, 0.15, 0.16, 12, 1, true, -PI / 2, PI)), hoodM); hd.rotation.x = PI / 2 * side; hd.position.set(lx, 2.64, lz + side * 0.08); g.add(hd);
        const sp = new THREE.Sprite(lampGlow[k]); sp.scale.setScalar(0.9); g.updateMatrixWorld(true); sp.position.set(lx, 2.6, lz + side * 0.12).applyMatrix4(g.matrixWorld); railG.add(sp);
      }
      for (const k of [0, 1]) { const wd = (k ? 1 : -1) * (Math.cos(ry) > 0 ? 1 : -1) > 0 ? 1 : 0; const p = plane(g, 0.24, 0.16, arrowW[wd][k], k ? 0.14 : -0.14, 2.24, 0.03); p.castShadow = false; const q = plane(g, 0.24, 0.16, arrowW[wd][1 - k], k ? 0.14 : -0.14, 2.24, -0.03, PI); q.castShadow = false; } // (both faces: the arrow that points the way the train goes lights)
      box(g, 0.34, 0.2, 0.06, blackM, 0, 2.24, 0);
      signals.push({ x, z, cross });
    };
    const barrier = (x, z, ang, len, cross) => { // the arm lies along `ang` (0: +x) when it is down
      const base = new THREE.Group(); base.position.set(x, 0, z); base.rotation.y = ang; railRoot.add(base);
      box(base, 0.42, 1.0, 0.42, std(0xe8e4d8, null, 0.6), 0, 0.5, 0); box(base, 0.46, 0.1, 0.46, blackM, 0, 1.02, 0);
      const pv = new THREE.Group(); pv.position.set(x, 1.0, z); pv.rotation.y = ang; railG.add(pv);
      const armM = tiger(Math.max(1, Math.round(len * 2.2)), 1);
      const arm = new THREE.Mesh(geo('arm' + len.toFixed(1), () => new THREE.BoxGeometry(len, 0.085, 0.085).translate(len / 2 + 0.25, 0, 0)), armM); arm.castShadow = true; pv.add(arm);
      const cw = new THREE.Mesh(geo('armW', () => new THREE.BoxGeometry(0.6, 0.18, 0.12).translate(-0.3, 0, 0)), blackM); pv.add(cw);
      for (let k = 1; k <= Math.floor(len / 1.6); k++) { const t = new THREE.Mesh(geo('armTag', () => new THREE.BoxGeometry(0.06, 0.14, 0.1)), lampOn[k % 2]); t.position.set(k * 1.6, -0.05, 0); pv.add(t); }
      pv.rotation.order = 'YZX'; pv.rotation.z = 1.45;
      barriers.push({ pv, cross, k: 1 });
    };
    // the road crossing: a signal and a barrier each side; the footpath crossing: small ones
    signal(46.35, 34.3, PI, 0); signal(53.65, 39.7, 0, 0);
    barrier(46.25, 34.55, 0, 6.6, 0); barrier(53.75, 39.45, PI, 6.6, 0);
    signal(90.5, 35.5, PI, 1); signal(93.5, 38.5, 0, 1);
    barrier(90.65, 35.25, 0, 2.2, 1); barrier(93.35, 38.75, PI, 2.2, 1);
    { const t = signTex('踏切注意', 'LEVEL CROSSING', { w: 256, h: 96, bg: '#f4d020', ink: '#141414', rim: '#141414' }); for (const [x, z, ry] of [[45.2, 32.6, PI], [54.8, 41.4, 0]]) { cyl(railRoot, 0.04, 0.04, 2.2, M.steel, x, 1.1, z, 6); plane(railRoot, 0.9, 0.34, std(0xffffff, t, 0.6, { side: THREE.DoubleSide }), x, 2.05, z, ry); } }

    // ---------- the platform: the yellow line, the canopy, the station-name board ----------
    { box(root, 36, 0.2, 0.3, M.concrete, 25, 0.1, 39.15, 0, false);
      const tact = plane(root, 36, 0.3, std(0xffffff, rep(tactileTex(), 120, 1), 0.7), 25, 0.012, 39.95, 0, -PI / 2); tact.castShadow = false;
      const wl = plane(root, 36, 0.08, std(0xf4f4ee, null, 0.6), 25, 0.011, 39.5, 0, -PI / 2); wl.castShadow = false;
      const canM = std(0xe8e2d0, null, 0.6), roofU = std(0xffffff, rep(corrTex(), 12, 1), 0.7, { side: THREE.DoubleSide });
      for (const x of [16, 24, 32]) { cyl(root, 0.11, 0.11, 3.6, canM, x, 1.8, 40.45, 10); stick(root, canM, [x, 3.0, 40.45], [x, 3.62, 41.6], 0.05, 0.05); }
      const rf = box(root, 26, 0.08, 3.9, roofU, 24, 3.72, 41.1, 0, true); rf.rotation.x = -0.06;
      box(root, 26, 0.32, 0.08, canM, 24, 3.6, 39.15, 0, false);                      // the fascia
      const tubeM = night(std(0xffffff, null, 0.4, { emissive: 0xf4f8ff }), 1.3, 0.5);
      for (const x of [14, 20, 26, 32]) box(root, 1.3, 0.05, 0.08, tubeM, x, 3.52, 40.6, 0, false);
      const bt = signTex('1番線  のりば', 'PLATFORM 1', { w: 512, h: 112, bg: '#1e3a6a', ink: '#ffffff', ink2: '#c8d8f0', rim: '#1e3a6a' }), board = night(std(0xffffff, bt, 0.6, { emissive: 0xffffff, emissiveMap: bt }), 0.55, 0.3); for (const s of [-1, 1]) plane(root, 1.6, 0.36, board, 28, 3.05, 40.6 + s * 0.03, s > 0 ? 0 : PI);
      for (const x of [27.3, 28.7]) stick(root, M.steel, [x, 3.22, 40.6], [x, 3.66, 40.6], 0.015, 0.015, 4);
      const clockM = std(0xffffff, clockTex(), 0.5); for (const s of [-1, 1]) { const ck = new THREE.Mesh(geo('pclock', () => new THREE.CircleGeometry(0.32, 24)), clockM); ck.position.set(19, 3.05, 40.6 + s * 0.06); ck.rotation.y = s > 0 ? 0 : PI; root.add(ck); } cyl(root, 0.34, 0.34, 0.1, M.white, 19, 3.05, 40.6, 24).rotation.x = PI / 2;
      // 駅名標: the station-name board, lit from inside
      const nb = stationBoardTex(), nm = night(std(0xffffff, nb, 0.5, { emissive: 0xffffff, emissiveMap: nb }), 0.5, 0.25);
      for (const x of [23.8, 26.2]) cyl(root, 0.05, 0.05, 2.5, M.steel, x, 1.25, 42.3, 8);
      box(root, 2.56, 1.0, 0.12, M.steel, 25, 2.0, 42.3, 0, true); for (const s of [-1, 1]) plane(root, 2.46, 0.9, nm, 25, 2.0, 42.3 + s * 0.065, s > 0 ? PI : 0);
    }

    // ---------- the train: three cars, a cab at each end; it never stops here ----------
    const CAR = 18, CGAP = 0.6, NCAR = 3, TLEN = NCAR * CAR + (NCAR - 1) * CGAP, TW = 2.9, TB = 1.05, TH = 2.75;
    const trainG = new THREE.Group(); trainG.visible = false; trainG.userData.noCollide = true; sc.add(trainG);
    const carSideM = night(std(0xffffff, trainSideTex(false), 0.45, { emissive: 0xfff0d8, emissiveMap: trainSideTex(true) }), 1.25, 0.1); // (by day the glass is dark; the lit cars come with the night)
    const cabHeadM = std(0xffffff, cabTex('base'), 0.4, { emissive: 0xffffff, emissiveMap: cabTex('head'), emissiveIntensity: 1.3 });
    const cabTailM = std(0xffffff, cabTex('base'), 0.4, { emissive: 0xffffff, emissiveMap: cabTex('tail'), emissiveIntensity: 1.3 });
    const carEndM = std(0xe6e0d2, null, 0.6), carRoofM = std(0x8e9296, null, 0.55, { metalness: 0.35 }), underM = std(0x1c1c1e, null, 0.8), wheelM = std(0x3a3a3e, null, 0.45, { metalness: 0.6 });
    for (let i = 0; i < NCAR; i++) {
      const cg = new THREE.Group(); cg.position.x = -(CAR / 2 + i * (CAR + CGAP)); trainG.add(cg);
      const body = new THREE.Mesh(geo('carBody', () => new THREE.BoxGeometry(CAR, TH, TW)), [i === 0 ? cabHeadM : carEndM, i === NCAR - 1 ? cabTailM : carEndM, carRoofM, underM, carSideM, carSideM]);
      body.position.y = TB + TH / 2; body.castShadow = true; cg.add(body);
      box(cg, CAR - 0.2, 0.16, TW - 0.36, carRoofM, 0, TB + TH + 0.08, 0, 0, true);
      for (const ax of [-4.6, 4.6]) box(cg, 2.3, 0.36, 1.7, std(0xb8bcc0, null, 0.5, { metalness: 0.3 }), ax, TB + TH + 0.32, 0, 0, true);
      box(cg, CAR - 5.6, 0.5, TW - 0.5, underM, 0, TB - 0.25, 0, 0, false);
      for (const bx of [-6.4, 6.4]) { box(cg, 2.6, 0.42, 2.2, underM, bx, 0.66, 0, 0, false); for (const wx of [-1.05, 1.05]) for (const wz of [-GA - 0.05, GA + 0.05]) { const w = new THREE.Mesh(geo('wheel', () => new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14).rotateX(PI / 2)), wheelM); w.position.set(bx + wx, 0.42, wz); cg.add(w); } }
      if (i < NCAR - 1) box(cg, 0.9, 2.3, 1.7, underM, -CAR / 2 - 0.3, TB + 1.25, 0, 0, false); // the bellows to the next car
      if (i === 1) { const py = TB + TH + 0.2; box(cg, 1.6, 0.12, 1.2, underM, 0, py, 0); stick(cg, M.steel, [-0.8, py, 0], [0.35, py + 0.55, 0], 0.03, 0.03); stick(cg, M.steel, [0.35, py + 0.55, 0], [-0.35, OH - 0.04, 0], 0.025, 0.025); box(cg, 0.22, 0.06, 1.7, M.steel, -0.35, OH - 0.03, 0); }
      if (i === 0) { const sk = box(cg, 0.3, 0.55, TW - 0.4, underM, CAR / 2 + 0.05, TB - 0.25, 0, 0, false); sk.rotation.z = -0.3; }
    }
    [...trainG.children].forEach((cg) => localMerge(cg));
    const beam = new THREE.Mesh(geo('tbeam', () => new THREE.ConeGeometry(3.2, 34, 18, 1, true).rotateZ(PI / 2).translate(17, 0, 0)), addM(0xfff2d8, beamTex(), 0.0)); // the headlight in the dusk
    beam.position.set(0.3, TB + 0.7, 0); beam.renderOrder = 3; trainG.add(beam);
    const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x9ab8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); spark.position.set(-CAR - CGAP - CAR / 2 - 0.35, OH, 0); spark.scale.setScalar(0.8); trainG.add(spark);

    // ---------- the shopping arcade: a frosted barrel roof on steel ribs, its gate, the shop signs, lanterns, Tanabata streamers ----------
    const AZ0 = 1, AZ1 = 25, AY = 6.5, sways = [];
    { const shell = new THREE.Mesh(geo('arcRoof', () => { const g = new THREE.CylinderGeometry(3.05, 3.05, AZ1 - AZ0, 20, 1, true, -PI / 2, PI); g.rotateX(-PI / 2); g.scale(1, 0.6, 1); return g; }),
        new THREE.MeshStandardMaterial({ color: 0xf6efe0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, roughness: 0.7, emissive: new THREE.Color(0xffd8a8), emissiveIntensity: 0.25, depthWrite: false }));
      shell.position.set(50, AY, (AZ0 + AZ1) / 2); railRoot.add(shell);
      const ribM = std(0x5a6a72, null, 0.45, { metalness: 0.5 });
      for (let z = AZ0; z <= AZ1 + 0.01; z += 4) { const rb = new THREE.Mesh(geo('arcRib', () => { const g = new THREE.TorusGeometry(3.05, 0.06, 5, 20, PI); g.scale(1, 0.6, 1); return g; }), ribM); rb.position.set(50, AY, z); railRoot.add(rb); }
      for (const x of [46.9, 53.1]) box(railRoot, 0.22, 0.34, AZ1 - AZ0, ribM, x, AY - 0.1, (AZ0 + AZ1) / 2, 0, false);
      // the Sendai-style streamers: a paper ball, a skirt of long strips down to just over your head (they sway)
      const kusM = std(0xffffff, kusudamaTex(), 0.8), strM = new THREE.MeshStandardMaterial({ map: streamerTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
      for (let z = 4; z <= 22; z += 6) {
        const g = new THREE.Group(); g.position.set(50, AY + 1.6, z); g.userData.noCollide = true; dyn.add(g);
        stick(g, M.dark, [0, 0, 0], [0, -1.1, 0], 0.012, 0.012, 4);
        const ball = new THREE.Mesh(geo('kusu', () => new THREE.SphereGeometry(0.5, 16, 12)), kusM); ball.position.y = -1.55; g.add(ball);
        const st = new THREE.Mesh(geo('strm', () => new THREE.CylinderGeometry(0.45, 0.72, 3.9, 28, 1, true).translate(0, -1.95, 0)), strM); st.position.y = -1.75; g.add(st);
        sways.push({ o: g, ph: rand(0, 6), amp: 0.045 });
      }
      // red lanterns: two strings down the arcade, and along both lantern alleys (open to the sky)
      for (let z = 2; z <= 24; z += 2) for (const x of [48.4, 51.6]) put('lantern', M4(x, 4.95, z, rand(-0.2, 0.2)));
      for (let x = 36; x <= 64; x += 1.5) put('lantern', M4(x, 2.85, 14, rand(-0.2, 0.2))); wirePos.push(35, 3.15, 14, 65, 3.15, 14); // (and right across the arcade)
      for (const x of [48.4, 51.6]) wirePos.push(x, 5.25, AZ0, x, 5.25, AZ1);
      // the gate at the plaza end: two tiled pillars and a lit sign
      const pilM = std(0xffffff, pillarTex(), 0.7);
      for (const px of [48, 52]) { box(root, 2, 6.3, 2, pilM, px, 3.15, 26); box(root, 2.2, 0.2, 2.2, capM, px, 6.4, 26, 0, false); }
      const gt = gateSignTex(), gm = night(std(0xffffff, gt, 0.5, { emissive: 0xffffff, emissiveMap: gt }), 0.8, 0.2);
      box(root, 6.4, 1.5, 0.5, std(0x3a2a24, null, 0.6), 50, 7.1, 26, 0, true);
      for (const s of [-1, 1]) plane(root, 6.2, 1.36, gm, 50, 7.1, 26 + s * 0.26, s > 0 ? 0 : PI);
      const bulbM = night(std(0x444444, null, 0.4, { emissive: 0xffd890 }), 1.6, 0.15);
      for (let k = 0; k < 15; k++) for (const s of [-1, 1]) { const b = new THREE.Mesh(geo('gbulb', () => new THREE.SphereGeometry(0.05, 6, 5)), bulbM); b.position.set(47 + k * 0.43, 7.92, 26 + s * 0.27); root.add(b); }
    }
    // the open shop fronts: a sign over each, a noren curtain in the doorway
    const SHOPS = [
      [47, 1, 1, 7, '写真館 ゆうやけ', 'SUNSET PHOTO STUDIO', { bg: '#2a2a3a', ink: '#ffe2b0', ink2: '#c8b090', rim: '#c8a060' }, '#2a3a6a', '写真'],
      [47, 1, 19, 25, '和菓子 つきみ堂', 'TSUKIMIDO  JAPANESE SWEETS', { bg: '#f6efe0', ink: '#5a2a3a', ink2: '#8a5a4a', rim: '#7a4a2a' }, '#7a2a4a', '和菓子'],
      [53, -1, 1, 7, 'あさがお書店', 'ASAGAO BOOKS', { bg: '#2a5a3a', ink: '#ffffff', ink2: '#d8ecd8', rim: '#1a3a2a' }, '#2a5a3a', '本'],
      [53, -1, 19, 25, 'ラーメン 夕凪', 'YUNAGI RAMEN', { bg: '#c8201a', ink: '#fff4d8', ink2: '#ffd8a0', rim: '#3a0a08' }, '#c8201a', 'ラーメン'],
    ];
    for (const [fx0, dir, z0, z1, name, sub, o, ncol, nword] of SHOPS) {
      const st = signTex(name, sub, Object.assign({ w: 512, h: 64 }, o)), sm = night(std(0xffffff, st, 0.6, { emissive: 0xffffff, emissiveMap: st }), 0.7, 0.25), zc = (z0 + z1) / 2, ry = dir > 0 ? PI / 2 : -PI / 2;
      plane(root, z1 - z0 - 0.3, 0.52, sm, fx0 + dir * 0.03, 2.93, zc, ry).castShadow = false;
      const nm = new THREE.MeshStandardMaterial({ map: norenTex(ncol, nword), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
      const nr = plane(railRoot, 1.7, 0.85, nm, fx0 - dir * 0.2, 2.2, zc, ry); nr.castShadow = false;
    }
    { const pm = std(0xffffff, photoTex(), 0.6); for (const z of [2.6, 5.4]) { box(railRoot, 0.08, 1.1, 0.9, M.woodD, 46.3, 1.25, z, 0, true); plane(railRoot, 0.84, 0.42, pm, 46.35, 1.45, z, PI / 2); } } // his photographs, on easels in the studio's window
    // vertical signs off the upper floors of the arcade, lit after dark
    const TATE = ['スナック月', 'カラオケ', '整骨院', '質', '麻雀', '歯科', '美容室', '喫茶', '居酒屋星', 'ピアノ教室'];
    let tn = 0;
    for (const u of upper) {
      if (u.zone !== 'arcade' || u.dr !== 0 || u.y0 > WALL_H + 0.01 || u.H - u.y0 < 2.6 || hsh(u.c, u.r, 3) % 3) continue;
      const tx = tateTex(TATE[tn % TATE.length], tn), tm = night(std(0xffffff, tx, 0.6, { emissive: 0xffffff, emissiveMap: tx }), 0.75, 0.2); tn++;
      const x = u.c * S + u.dc * (S / 2 + 0.36), z = u.r * S + rand(-0.4, 0.4);
      box(root, 0.6, 2.0, 0.1, M.dark, x, u.y0 + 1.55, z, 0, false); for (const s of [-1, 1]) plane(root, 0.56, 1.94, tm, x, u.y0 + 1.55, z + s * 0.055, s > 0 ? 0 : PI).castShadow = false;
    }

    // ---------- windows, front doors, balconies, air conditioners; the storefronts ----------
    const winD = [0, 1, 2].map((k) => std(0xffffff, windowTex(false, k), 0.3));
    const winL = [0, 1, 2].map((k) => { const t = windowTex(true, k); return night(std(0xffffff, t, 0.3, { emissive: 0xffffff, emissiveMap: t }), 0.85, 0.15); });
    const onFace = (c, r, dc, dr, off = 0.025) => [c * S + dc * (S / 2 + off), r * S + dr * (S / 2 + off), Math.atan2(dc, dr)];
    const winAt = (c, r, dc, dr, y, lit, k) => { const [x, z, ry] = onFace(c, r, dc, dr); plane(root, 1.15, 0.86, (lit ? winL : winD)[k], x, y, z, ry).castShadow = false; };
    const HOUSEY = ['house', 'his', 'her', 'laundry', 'photo', 'books', 'sweets', 'ramen', 'shut', 'bank', 'cafe', 'konbini'];
    const clothM = [0xf4f4f0, 0x8ab0e0, 0xf0a0b8, 0xf0e090, 0x4a4a52].map((c) => std(c, null, 0.9, { side: THREE.DoubleSide }));
    for (const u of upper) {
      const kind = LOTS[u.lot][4]; if (!HOUSEY.includes(kind) || u.zone === 'track' && kind !== 'house') continue;
      const h = hsh(u.c, u.r, u.dc + 2 * u.dr + 5), [x, z, ry] = onFace(u.c, u.r, u.dc, u.dr), herK = kind === 'her' ? 1 : kind === 'his' ? 2 : 0;
      const step = kind === 'bank' ? 3.0 : 2.9;
      for (let y = u.y0 + 1.45; y < u.H - 0.7; y += step) if (h % 5 || kind === 'her' || kind === 'bank') winAt(u.c, u.r, u.dc, u.dr, y, kind === 'her' ? h % 2 === 0 : kind === 'his' ? h % 3 === 0 : h % 4 === 1, kind === 'house' ? h % 3 : herK);
      if ((kind === 'house' || kind === 'his' || kind === 'her') && h % 4 === 2 && u.H - u.y0 > 2.4) { // a balcony, washing out on a pole
        const px = x + Math.sin(ry) * 0.42, pz = z + Math.cos(ry) * 0.42, bal = box(root, S - 0.1, 0.1, 0.84, M.concrete, px, u.y0 + 0.05, pz, ry, true);
        const rl = plane(root, S - 0.1, 0.9, std(0xc8ccd0, null, 0.4, { metalness: 0.5, side: THREE.DoubleSide }), x + Math.sin(ry) * 0.84, u.y0 + 0.55, z + Math.cos(ry) * 0.84, ry); rl.castShadow = true;
        const ax = Math.cos(ry), az = -Math.sin(ry); stick(root, M.alu, [px - ax * 0.9, u.y0 + 1.9, pz - az * 0.9], [px + ax * 0.9, u.y0 + 1.9, pz + az * 0.9], 0.015, 0.015, 4);
        for (let k = 0; k < 3; k++) if ((h >> k) & 1) plane(root, 0.42, 0.55, clothM[(h + k) % clothM.length], px + ax * (k - 1) * 0.55, u.y0 + 1.6, pz + az * (k - 1) * 0.55, ry).castShadow = true;
      } else if (h % 7 === 3 && u.H - u.y0 > 2) { // an air conditioner on a bracket
        box(root, 0.78, 0.56, 0.3, std(0xe8e6e0, null, 0.6), x + Math.sin(ry) * 0.17, u.y0 + 0.6, z + Math.cos(ry) * 0.17, ry, true);
      }
    }
    const doorMs = [0, 1].map((k) => std(0xffffff, houseDoorTex(k), 0.6)), doorLot = new Set();
    for (const f of wallFaces) {
      const kind = f.kind, h = hsh(f.c, f.r, f.dc * 3 + f.dr + 11), [x, z, ry] = onFace(f.c, f.r, f.dc, f.dr);
      if (kind === 'house' || kind === 'his' || kind === 'her') {
        if (!doorLot.has(f.lot) && kind !== 'her' && kind !== 'his' && (f.zone === 'back' || f.zone === 'hana') && h % 2 === 0) { // the front door, a little canopy, a light
          doorLot.add(f.lot); plane(root, 0.95, 2.05, doorMs[h % 2], x, 1.03, z, ry).castShadow = false;
          box(root, 1.3, 0.07, 0.62, M.concrete, x + Math.sin(ry) * 0.3, 2.4, z + Math.cos(ry) * 0.3, ry, true);
          const ll = new THREE.Mesh(geo('dlamp', () => new THREE.BoxGeometry(0.14, 0.2, 0.1)), night(std(0x666666, null, 0.4, { emissive: 0xffe0b0 }), 1.4, 0.1)); ll.position.set(x + Math.cos(ry) * 0.75 + Math.sin(ry) * 0.06, 2.0, z - Math.sin(ry) * 0.75 + Math.cos(ry) * 0.06); ll.rotation.y = ry; root.add(ll);
        } else if (h % 3) winAt(f.c, f.r, f.dc, f.dr, 1.55, kind === 'her' ? true : h % 5 === 1, kind === 'her' ? 1 : h % 3);
      } else if ((kind === 'konbini' || kind === 'laundry') && (f.zone === 'square' || f.zone === 'hana')) { // a shop that never closes: glass, and the bright inside
        const t = storeTex(kind), m = night(std(0xffffff, t, 0.25, { emissive: 0xffffff, emissiveMap: t }), 0.9, 0.55);
        plane(root, S, 2.5, m, x, 1.3, z, ry).castShadow = false;
        const bt = kind === 'konbini' ? signTex('ヨルマート', 'YORU MART', { w: 256, h: 64, bg: '#5a2a8a', ink: '#ffe040', ink2: '#fff6c0', rim: '#3a1a5a' }) : signTex('コインランドリー', 'COIN LAUNDRY  24H', { w: 256, h: 64, bg: '#2a7ac8', ink: '#ffffff', rim: '#1a4a7a' });
        plane(root, S, 0.6, night(std(0xffffff, bt, 0.5, { emissive: 0xffffff, emissiveMap: bt }), 0.9, 0.4), x, 2.85, z, ry).castShadow = false;
      } else if (kind === 'bank' && f.zone === 'square' && h % 2) winAt(f.c, f.r, f.dc, f.dr, 1.5, false, 2);
      else if (kind === 'station' && f.zone === 'square' && h % 2) winAt(f.c, f.r, f.dc, f.dr, 1.6, true, 0);
      else if (kind === 'cafe' && f.zone === 'square') { winAt(f.c, f.r, f.dc, f.dr, 1.5, true, 0); }
    }
    // signs on the buildings that need one
    const faceSign = (c, r, dc, dr, y, w, h, t, k = 0.7, fl = 0.3, off = 0) => { const [x, z, ry] = onFace(c, r, dc, dr, 0.04); plane(root, w, h, night(std(0xffffff, t, 0.5, { emissive: 0xffffff, emissiveMap: t }), k, fl), x + Math.cos(ry) * off, y, z - Math.sin(ry) * off, ry).castShadow = false; };
    faceSign(11, 26, 0, 1, 3.75, 5.6, 0.95, signTex('たそがれ駅', 'TASOGARE STATION', { w: 512, h: 96, bg: '#f6f2e8', ink: '#1a2a4a', ink2: '#3a4a6a', rim: '#1a2a4a' }), 0.8, 0.3);
    faceSign(15, 36, 0, -1, 2.85, 1.9, 0.5, signTex('喫茶 ひだまり', 'CAFE HIDAMARI', { w: 256, h: 64, bg: '#4a2e1e', ink: '#ffe8c0', rim: '#2a1a10' }));
    faceSign(22, 36, 0, -1, 2.95, 3.6, 0.6, signTex('たそがれ信用金庫', 'TASOGARE CREDIT UNION', { w: 512, h: 80, bg: '#1e4a8a', ink: '#ffffff', rim: '#123060' }));
    faceSign(31, 15, -1, 0, 2.9, 1.5, 0.45, signTex('交番', 'KOBAN', { w: 256, h: 64, bg: '#f4f4f0', ink: '#1a1a1a', rim: '#1a1a1a' }), 0.5, 0.2);
    { const rl = new THREE.Mesh(geo('kobanL', () => new THREE.SphereGeometry(0.14, 10, 8)), std(0x400000, null, 0.4, { emissive: 0xff2010, emissiveIntensity: 1.6 })); rl.position.set(60.85, 3.3, 29); root.add(rl); }
    faceSign(49, 27, 0, -1, 2.95, 2.6, 0.56, signTex('だがし きつねや', 'KITSUNEYA CANDY', { w: 256, h: 64, bg: '#f2e0b0', ink: '#7a1a10', rim: '#5a3a1a' }), 0.5, 0.2, -1);
    faceSign(45, 28, 0, 1, 2.6, 0.9, 0.5, signTex('WC', 'トイレ', { w: 128, h: 64, bg: '#f4f4f0', ink: '#2a4a8a', rim: '#2a4a8a' }), 0.5, 0.3);

    // ---------- utility poles, and the wires strung between them and into the houses ----------
    const poleM = std(0xa8a49c, null, 0.8), transM = std(0x7a7e82, null, 0.5, { metalness: 0.4 }), plateM = std(0xffffff, poleTex(), 0.6);
    const CHAINS = [
      [[5, 14, 0, -1], [11, 14, 0, -1], [16, 14, 0, -1]],
      [[23, 23, -1, 0], [23, 29, -1, 0], [23, 34, -1, 0]],
      [[37, 25, 0, -1], [44, 25, 0, -1], [51, 25, 0, -1]],
      [[38, 35, 0, 1], [45, 35, 0, 1], [51, 35, 0, 1]],
      [[46, 2, -1, 0], [46, 5, -1, 0], [47, 7, 0, -1], [41, 7, 0, -1], [35, 7, 0, -1]],
      [[47, 7, 0, -1], [49, 7, 0, -1]],
      [[37, 16, 0, 1], [43, 16, 0, 1], [50, 16, 0, 1]],
      [[11, 35, 0, 1], [17, 35, 0, 1]],
    ];
    const poleAt = new Map();
    for (const ch of CHAINS) {
      const pts = [];
      for (const [c, r, ex, ez] of ch) {
        const k = key(c, r); if (!walkable(c, r) || 'FHGL?P'.includes(tile(c, r))) { pts.push(null); continue; }
        if (!poleAt.has(k)) {
          const x = c * S + ex * 0.68, z = r * S + ez * 0.68; poleAt.set(k, [x, z]);
          cyl(root, 0.12, 0.17, 10, poleM, x, 5, z, 8); const g2 = cyl(root, 0.19, 0.19, 1.8, tiger(1, 3), x, 0.9, z, 10); g2.castShadow = false;
          const armRy = ex !== 0 ? 0 : PI / 2; // the crossarms stand out from the kerb, across the line of the wires
          box(root, 1.6, 0.1, 0.1, M.steel, x, 9.0, z, armRy, false); box(root, 1.2, 0.1, 0.1, M.steel, x, 8.3, z, armRy, false);
          if (hsh(c, r) % 2) cyl(root, 0.27, 0.27, 0.86, transM, x - ez * 0.45, 7.3, z + ex * 0.45, 12);
          plane(root, 0.16, 0.56, plateM, x - ex * 0.19, 2.6, z - ez * 0.19, Math.atan2(-ex, -ez));
          if (SOL.includes(tile(c + ex, r + ez)) && lotOf(c + ex, r + ez) >= 0) for (const s of [-1, 1]) sag([x, 6.4, z], [c * S + ex * 1.02 + ez * s * 1.4, 4.9, r * S + ez * 1.02 + ex * s * 1.4], 0.12, 4); // drops into the houses
        }
        pts.push(poleAt.get(k));
      }
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1]; if (!a || !b) continue;
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L;
        for (const [o, y] of [[-0.7, 9.05], [0, 9.05], [0.7, 9.05], [-0.5, 8.35], [0.5, 8.35]]) sag([a[0] + px * o, y, a[1] + pz * o], [b[0] + px * o, y, b[1] + pz * o], 0.45, 8);
        sag([a[0], 6.4, a[1]], [b[0], 6.4, b[1]], 0.6, 8); // the phone cable, fat and low
      }
    }

    // ---------- paint on the roads, manholes, the coin parking ----------
    const paintM = new THREE.MeshStandardMaterial({ map: tomareTex(), transparent: true, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    const flat = (w, h, m, x, z, ry = 0) => { const p = new THREE.Mesh(geo(`flat${w}_${h}`, () => new THREE.PlaneGeometry(w, h).rotateX(-PI / 2)), m); p.position.set(x, 0.012, z); p.rotation.y = ry; p.receiveShadow = true; railRoot.add(p); return p; };
    flat(3.2, 1.6, paintM, 47, 44.2); flat(3.2, 1.6, paintM, 51, 30.4, PI);
    const lineM = std(0xf0f0ea, null, 0.7, { polygonOffset: true, polygonOffsetFactor: -2 });
    flat(3.8, 0.3, lineM, 47, 42.6); flat(3.8, 0.3, lineM, 51, 32.2);
    for (let z = 45; z < 70; z += 5) flat(0.14, 3, lineM, 49, z);
    for (let x = 45.6; x < 52.8; x += 0.9) flat(0.45, 3, lineM, x, 66.5);              // a zebra crossing
    for (const [x0, z0, w] of [[70.5, 19, 5], [73.5, 19, 5], [76.5, 19, 5], [79.5, 19, 5], [82.5, 23, 5], [85.5, 23, 5]]) { flat(0.12, w, lineM, x0, z0 + w / 2); flat(0.12, w, lineM, x0 + 3, z0 + w / 2); box(railRoot, 1.4, 0.12, 0.2, M.concrete, x0 + 1.5, 0.06, z0 + 0.35, 0, false); } // parking bays, wheel stops
    const mhM = std(0xffffff, manholeTex(), 0.5, { metalness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const [x, z] of [[47, 50], [51, 58], [84, 51], [40, 30], [96, 15], [79, 68]]) { const m = new THREE.Mesh(geo('mh', () => new THREE.CircleGeometry(0.34, 20).rotateX(-PI / 2)), mhM); m.position.set(x, 0.013, z); railRoot.add(m); }
    { const t = signTex('P', '時間貸 20分 100円', { w: 128, h: 128, bg: '#f4d020', ink: '#1a3a8a', ink2: '#1a1a1a', rim: '#1a1a1a' }); cyl(root, 0.05, 0.05, 3.2, M.steel, 68.7, 1.6, 27.3, 8); for (const s of [-1, 1]) plane(root, 0.9, 0.9, std(0xffffff, t, 0.6), 68.7, 2.9, 27.3 + s * 0.03, s > 0 ? 0 : PI); }

    // ---------- the town's mood: missing-girl posters, pink spray paint ----------
    const posterMs = [0, 1, 2, 3, 4].map((i) => std(0xffffff, posterTex(i), 0.8));
    const graffMs = [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial({ map: graffitiTex(i), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
    let pn = 0, gn = 0;
    const MOODZ = ['arcade', 'plaza', 'back', 'road', 'square', 'hana', 'river'];
    for (const f of [...wallFaces, ...kFaces.map((k) => Object.assign({ kind: 'wall', zone: zoneOf(k.c + k.dc, k.r + k.dr) }, k))]) {
      if (!MOODZ.includes(f.zone) || f.kind === 'konbini' || f.kind === 'laundry' || f.kind === 'station') continue;
      const h = hsh(f.c, f.r, f.dc * 5 + f.dr + 17), [x, z, ry] = onFace(f.c, f.r, f.dc, f.dr, 0.03);
      if (h % 7 === 0 && pn < 22) { const p = plane(root, 0.6, 0.84, posterMs[pn % 5], x, rand(1.35, 1.7), z, ry); p.rotation.z = rand(-0.07, 0.07); p.castShadow = false; pn++; }
      else if ((f.kind === 'wall' || f.kind === 'shut') && h % 5 === 1 && gn < 12) { const p = plane(railRoot, 1.9, 0.95, graffMs[gn % 6], x, rand(1.0, 1.4), z, ry); p.castShadow = false; gn++; }
    }

    // ---------- props, tile by tile ----------
    const wallish = (c, r) => !inMap(c, r) || solid(c, r) || 'wR'.includes(tile(c, r));
    const ryAway = (c, r, def = 0) => { const b = DIRS.find(([dc, dr]) => wallish(c + dc, r + dr)); return b ? Math.atan2(-b[0], -b[1]) : def; }; // turned away from the wall (or the water) beside it
    const G = (parent, x, z, ry = 0, y = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); g.updateMatrixWorld(true); return g; };
    const W3 = (g, x, y, z) => { g.updateMatrixWorld(true); return new V3(x, y, z).applyMatrix4(g.matrixWorld); }; // a point in a prop's own space, in the world's
    const ball = (par, r, mat, x, y, z, sx = 1, sy = 1, sz = 1, seg = 10) => { const m = new THREE.Mesh(geo(`ball${r}_${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2))), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; par.add(m); return m; };
    const tiles = (ch) => { const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (tile(c, r) === ch) out.push([c, r]); return out; };
    const paperM = night(std(0xffffff, lanternTex(), 0.8, { emissive: 0xff7a40, emissiveMap: lanternTex() }), 1.15, 0.2);
    const lanternG = geo('lantern', () => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.13 + Math.sin(t * PI) * 0.12, -0.3 + t * 0.6)); } return new THREE.LatheGeometry(pts, 14); });
    const lanternCapG = geo('lanternCap', () => new THREE.CylinderGeometry(0.13, 0.13, 0.05, 12));
    const bambooM = std(0x7aa84a, null, 0.55), bambooDkM = std(0x5a8a34, null, 0.6);

    // ---------- the lamps: posts and fittings are static; a few real lights are handed to the lamps nearest you ----------
    const lamps = [], lampPoleM = std(0x7c8086, null, 0.5, { metalness: 0.5 }), blackPoleM = std(0x1e1e22, null, 0.5, { metalness: 0.4 });
    const bulbG = geo('lbulb', () => new THREE.SphereGeometry(0.11, 10, 8));
    const lampAt = (x, y, z, col, kind, dist, base, sx = 1, sy = 1, halo = 1.6) => {
      const m = new THREE.MeshBasicMaterial({ color: 0x202020 }), b = new THREE.Mesh(bulbG, m); b.position.set(x, y, z); b.scale.set(sx, sy, sx); dyn.add(b);
      const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); hs.position.set(x, y, z); hs.scale.setScalar(halo); railG.add(hs);
      const L = { pos: new V3(x, y, z), col, c3: new THREE.Color(col), kind, dist, base, bulb: b, halo: hs, hs: halo, k: 0, on: rand(0.12, 0.36), ph: rand(0, 9), flick: Math.random() < 0.15, off: 0, lit: false };
      lamps.push(L); return L;
    };
    for (const [c, r] of tiles('L')) {
      const x = c * S, z = r * S, zn = zoneOf(c, r), fk = floorKeys.get(key(c, r)) || 'asphalt', wall = DIRS.find(([dc, dr]) => wallish(c + dc, r + dr));
      if (zn === 'river' && fk !== 'asphalt') { // a festival lantern on a bamboo pole
        stick(root, bambooM, [x, 0, z], [x, 3.3, z], 0.045, 0.035, 6); stick(root, bambooDkM, [x, 3.15, z], [x + 0.6, 3.2, z], 0.02, 0.02, 4);
        const ln = new THREE.Mesh(lanternG, paperM); ln.position.set(x + 0.6, 2.72, z); ln.scale.setScalar(1.3); root.add(ln);
        for (const s of [-1, 1]) { const cp = new THREE.Mesh(lanternCapG, M.black); cp.position.set(x + 0.6, 2.72 + s * 0.4, z); cp.scale.setScalar(1.3); root.add(cp); }
        const L = lampAt(x + 0.6, 2.72, z, 0xff8a4a, 'paper', 9, 1.25, 1, 1, 2.6); L.bulb.visible = false; L.on = rand(0.0, 0.06); continue;
      }
      if (zn === 'platform') { // a white enamel shade hung from the canopy
        stick(root, M.dark, [x, 3.66, z + 0.6], [x, 3.25, z + 0.6], 0.008, 0.008, 4);
        const sh = new THREE.Mesh(geo('pshade', () => new THREE.ConeGeometry(0.3, 0.2, 14, 1, true)), std(0xf4f4f0, null, 0.5, { side: THREE.DoubleSide })); sh.position.set(x, 3.18, z + 0.6); root.add(sh);
        lampAt(x, 3.1, z + 0.6, 0xf2f6ff, 'wall', 11, 1.4, 1, 0.8, 1.3); continue;
      }
      if (zn === 'square') { // the station square: black posts, a cluster of white globes
        cyl(root, 0.08, 0.12, 3.4, blackPoleM, x, 1.7, z, 8); cyl(root, 0.17, 0.21, 0.5, blackPoleM, x, 0.25, z, 8); box(root, 1.1, 0.06, 0.06, blackPoleM, x, 3.32, z, 0, false);
        const L = lampAt(x - 0.5, 3.52, z, 0xffdcb0, 'sodium', 13, 1.5, 1.8, 1.8, 2.2);
        for (const [bx, by, s] of [[x + 0.5, 3.52, 1.8], [x, 3.8, 1.5]]) { const b2 = new THREE.Mesh(bulbG, L.bulb.material); b2.position.set(bx, by, z); b2.scale.setScalar(s); dyn.add(b2); }
        L.pos.set(x, 3.55, z); continue;
      }
      if (c === 32 || c === 33 || c === 37) { // by the canal and the park: an old lantern on a black post
        cyl(root, 0.06, 0.09, 3.0, blackPoleM, x, 1.5, z, 8); box(root, 0.36, 0.06, 0.36, blackPoleM, x, 3.02, z, PI / 4, false);
        const gl = new THREE.Mesh(geo('lglass', () => new THREE.CylinderGeometry(0.2, 0.14, 0.42, 4, 1, true)), M.glass); gl.position.set(x, 3.26, z); gl.rotation.y = PI / 4; root.add(gl);
        const cp = new THREE.Mesh(geo('lcap', () => new THREE.ConeGeometry(0.29, 0.24, 4)), blackPoleM); cp.position.set(x, 3.6, z); cp.rotation.y = PI / 4; cp.castShadow = true; root.add(cp);
        lampAt(x, 3.26, z, 0xffc880, 'sodium', 12, 1.45, 1.1, 1.5, 1.9); continue;
      }
      // a street lamp: a grey steel post, an arm out over the street, a mercury-white head
      const edge = wall || DIRS.find(([dc, dr]) => inMap(c + dc, r + dr) && floorKeys.has(key(c + dc, r + dr)) && floorKeys.get(key(c + dc, r + dr)) !== fk);
      const [ax, az] = edge ? [-edge[0], -edge[1]] : (tile(c + 1, r) === '-' || tile(c - 1, r) === '-' ? [0, 1] : [1, 0]);
      const px = x - ax * (edge ? 0.72 : 0), pz = z - az * (edge ? 0.72 : 0), H = 5.6, hx = px + ax * 1.3, hz = pz + az * 1.3;
      cyl(root, 0.07, 0.1, H, lampPoleM, px, H / 2, pz, 8); stick(root, lampPoleM, [px, H - 0.15, pz], [hx, H + 0.08, hz], 0.045, 0.04, 6);
      box(root, 0.58, 0.12, 0.28, lampPoleM, hx, H + 0.1, hz, Math.atan2(-az, ax), true);
      lampAt(hx, H + 0.01, hz, 0xdce6ff, 'sodium', 15, 1.75, 2.0, 0.3, 1.8);
    }

    // ---------- trees: summer green; willows along the canal; a pine in his garden ----------
    const barkM = std(0xffffff, barkTex(), 0.9), leafM = std(0xffffff, leafTex(), 0.9, { flatShading: true }), pineLeafM = std(0x7a9a6a, leafTex(), 0.9, { flatShading: true });
    const clumpGeo = (i) => geo('clump' + i, () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), h = Math.sin(Math.round(x * 1000) * 0.0129898 + Math.round(y * 1000) * 0.078233 + Math.round(z * 1000) * 0.037719 + i * 4.1) * 43758.5453, s = 0.8 + 0.4 * (h - Math.floor(h)); p.setXYZ(k, x * s, y * s * 0.86, z * s); } g.computeVertexNormals(); return g; });
    const crown = (par, x, y, z, sx, sy, sz, m = leafM, i = 0) => { const cl = new THREE.Mesh(clumpGeo(i % 4), m); cl.position.set(x, y, z); cl.scale.set(sx, sy, sz); cl.rotation.y = rand(0, 6); cl.castShadow = true; cl.receiveShadow = true; par.add(cl); return cl; };
    const broadTree = (x, z, s = 1) => {
      const top = [x + rand(-0.3, 0.3) * s, 2.8 * s, z + rand(-0.3, 0.3) * s];
      stick(root, barkM, [x, 0, z], top, 0.24 * s, 0.17 * s, 7);
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * TAU + rand(-0.3, 0.3), len = rand(1.2, 1.9) * s, end = [top[0] + Math.cos(a) * len, top[1] + rand(0.7, 1.5) * s, top[2] + Math.sin(a) * len];
        stick(railRoot, barkM, top, end, 0.11 * s, 0.05 * s, 5); crown(railRoot, end[0], end[1] + 0.35 * s, end[2], rand(1.2, 1.7) * s, rand(1.0, 1.4) * s, rand(1.2, 1.7) * s, leafM, i);
      }
      crown(railRoot, top[0], top[1] + 1.9 * s, top[2], 2.1 * s, 1.7 * s, 2.1 * s, leafM, 3);
      return top;
    };
    const willowM = std(0xffffff, willowTex(), 0.85, { alphaTest: 0.45, side: THREE.DoubleSide });
    const willow = (x, z) => {
      const top = [x + rand(-0.4, 0.4), 3.3, z + rand(-0.4, 0.4)];
      stick(root, barkM, [x, 0, z], top, 0.25, 0.17, 7);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rand(-0.4, 0.4); stick(railRoot, barkM, top, [top[0] + Math.cos(a) * 1.4, top[1] + 0.9, top[2] + Math.sin(a) * 1.4], 0.1, 0.05, 5); }
      crown(railRoot, top[0], top[1] + 1.0, top[2], 2.0, 0.9, 2.0, leafM, 1);
      const g = new THREE.Group(); g.position.set(top[0], top[1] + 1.25, top[2]); g.userData.noCollide = true; dyn.add(g); // the long hanging fronds: two rings of strands, swaying
      for (const [rr, h] of [[2.2, 3.1], [1.5, 2.5]]) g.add(new THREE.Mesh(geo('wcur' + rr, () => new THREE.CylinderGeometry(rr * 0.7, rr, h, 18, 1, true).translate(0, -h / 2, 0)), willowM));
      sways.push({ o: g, ph: rand(0, 6), amp: 0.04 });
    };
    const pine = (x, z) => { // a garden pine: a crooked trunk, flat clouds of needles
      const a = [x, 0, z], b = [x + 0.5, 1.9, z - 0.2], c2 = [x - 0.25, 3.5, z + 0.3];
      stick(root, barkM, a, b, 0.22, 0.17, 7); stick(railRoot, barkM, b, c2, 0.17, 0.1, 6);
      for (const [px, py, pz, s] of [[b[0] + 1.3, 2.2, b[2] + 0.4, 1.0], [b[0] - 1.1, 2.7, b[2] - 0.6, 0.9], [c2[0], 3.8, c2[2], 1.15], [c2[0] + 0.9, 3.3, c2[2] - 1.0, 0.8]]) {
        stick(railRoot, barkM, [b[0] * 0.4 + c2[0] * 0.6, py - 0.25, b[2] * 0.4 + c2[2] * 0.6], [px, py - 0.1, pz], 0.07, 0.04, 5);
        crown(railRoot, px, py, pz, 1.35 * s, 0.42 * s, 1.15 * s, pineLeafM, 2);
      }
    };
    const teruM = std(0xffffff, teruTex(), 0.9), clothW = std(0xf8f8f4, null, 0.9, { side: THREE.DoubleSide });
    for (const [c, r] of tiles('T')) {
      const x = c * S + rand(-0.15, 0.15), z = r * S + rand(-0.15, 0.15);
      if (c === 32 || c === 33) willow(x, z);
      else if (c === 44 && r === 2) pine(x, z);
      else if (c === 38 && r === 38) { // the little tree in her garden, hung with paper dolls (for a clear sky tonight)
        const top = broadTree(x, z, 0.78);
        for (let i = 0; i < 4; i++) { const a = i * 1.7, px = top[0] + Math.cos(a) * 1.1, pz = top[2] + Math.sin(a) * 1.1, g = new THREE.Group(); g.position.set(px, top[1] + 0.9, pz); g.userData.noCollide = true; dyn.add(g);
          stick(g, M.dark, [0, 0, 0], [0, -0.5, 0], 0.004, 0.004, 3); const hd = ball(g, 0.09, teruM, 0, -0.6, 0); hd.rotation.y = rand(-1, 1); const sk = new THREE.Mesh(geo('teruSk', () => new THREE.ConeGeometry(0.13, 0.2, 10, 1, true)), clothW); sk.position.y = -0.72; g.add(sk); sways.push({ o: g, ph: rand(0, 6), amp: 0.12, fast: true }); }
      } else broadTree(x, z, c === 40 && r === 31 ? 1.25 : c === 6 && r === 8 ? 1.1 : 0.88);
    }

    // ---------- the festival stalls on the riverbank ----------
    const STALLS = { '12,2': ['たこ焼き', '#d8302a', 'tako'], '9,3': ['かき氷', '#2a6ad8', 'ice'], '12,4': ['金魚すくい', '#e8782a', 'fish'], '9,5': ['りんご飴', '#c81a3a', 'apple'], '12,6': ['わたあめ', '#e06aa0', 'cotton'] };
    for (const [c, r] of tiles('Y')) {
      const [name, col, kind] = STALLS[c + ',' + r] || ['やきそば', '#d8302a', 'tako'], g = G(root, c * S, r * S, c < 11 ? PI / 2 : -PI / 2);
      for (const [px, pz, h] of [[-0.92, 0.88, 2.3], [0.92, 0.88, 2.3], [-0.92, -0.88, 2.6], [0.92, -0.88, 2.6]]) box(g, 0.07, h, 0.07, M.wood, px, h / 2, pz);
      box(g, 1.9, 0.82, 0.55, M.wood, 0, 0.41, 0.55); box(g, 1.96, 0.05, 0.62, std(0xe8e0d0, null, 0.7), 0, 0.845, 0.55, 0, false);
      plane(g, 1.86, 0.62, std(0xffffff, signTex(name, null, { w: 256, h: 96, bg: '#fbf6ea', ink: col, rim: col }), 0.8), 0, 0.42, 0.83).castShadow = false;
      box(g, 1.8, 0.75, 0.5, M.woodD, 0, 0.375, -0.62);
      const aw = box(g, 2.16, 0.03, 2.2, std(0xffffff, awningTex(col), 0.8), 0, 2.46, 0, 0, true); aw.rotation.x = 0.14;
      plane(g, 2.1, 0.38, std(0xffffff, norenTex(col, name), 0.8, { alphaTest: 0.5, side: THREE.DoubleSide }), 0, 2.12, 1.08).castShadow = false;
      for (const s of [-1, 1]) { const p = W3(g, s * 0.78, 1.82, 1.02); put('lantern', M4(p.x, p.y, p.z)); }
      const top = 0.87, gz = 0.5;
      if (kind === 'tako') { box(g, 1.0, 0.1, 0.42, M.black, -0.3, top + 0.05, gz); const tk = std(0xb87a3a, null, 0.6); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) ball(g, 0.045, tk, -0.68 + i * 0.25, top + 0.12, gz - 0.12 + j * 0.12, 1, 1, 1, 8); box(g, 0.3, 0.12, 0.25, std(0xf4f0e8, null, 0.8), 0.55, top + 0.06, gz); }
      else if (kind === 'ice') { cyl(g, 0.12, 0.14, 0.45, std(0xd8dce0, null, 0.3, { metalness: 0.6 }), -0.55, top + 0.22, gz, 12); [0xe8203a, 0x30b050, 0x3a7ae8, 0xf0c020].forEach((cc, i) => cyl(g, 0.04, 0.04, 0.22, std(cc, null, 0.2), 0.05 + i * 0.13, top + 0.11, gz + 0.1, 8)); plane(g, 0.5, 0.5, std(0xffffff, koriTex(), 0.8, { side: THREE.DoubleSide }), 0.62, 1.75, 1.0).castShadow = false; }
      else if (kind === 'fish') { box(g, 1.5, 0.26, 0.72, std(0x3a7ad8, null, 0.5), 0, top + 0.13, gz - 0.04); const fm = std(0xff6a20, null, 0.4); for (let i = 0; i < 9; i++) { const f = ball(g, 0.04, fm, rand(-0.6, 0.6), top + 0.2, gz - 0.04 + rand(-0.25, 0.25), 1, 0.6, 1.8, 6); f.rotation.y = rand(0, 6); } const wt = plane(g, 1.42, 0.64, std(0x6ab0ff, null, 0.05, { transparent: true, opacity: 0.45, depthWrite: false }), 0, top + 0.24, gz - 0.04, 0, -PI / 2); wt.castShadow = false; }
      else if (kind === 'apple') { box(g, 1.2, 0.16, 0.4, std(0xf4f4f0, null, 0.9), 0, top + 0.08, gz); const am = std(0xd81a2a, null, 0.12), sm2 = std(0xe8d8b0, null, 0.8); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x0 = -0.5 + i * 0.2, z0 = gz - 0.08 + j * 0.16; stick(g, sm2, [x0, top + 0.16, z0], [x0, top + 0.34, z0], 0.006, 0.006, 4); ball(g, 0.055, am, x0, top + 0.4, z0); } }
      else { for (let i = 0; i < 6; i++) plane(g, 0.26, 0.36, std(0xffffff, bagTex(i % 3), 0.9, { side: THREE.DoubleSide }), -0.75 + i * 0.3, 1.72, -0.86).castShadow = false; cyl(g, 0.3, 0.2, 0.22, M.alu, -0.2, top + 0.11, gz, 16); const cc = ball(g, 0.16, std(0xffc8e0, null, 1), 0.55, top + 0.36, gz); cc.scale.y = 1.2; stick(g, M.wood, [0.55, top, gz], [0.55, top + 0.25, gz], 0.008, 0.008, 4); }
    }
    // the festival lanterns strung along both edges of the levee path
    for (const lx of [19.15, 22.85]) { for (let z = 2; z <= 26; z += 6) stick(root, bambooM, [lx, 0, z], [lx, 3.25, z], 0.04, 0.035, 6); wirePos.push(lx, 3.1, 1, lx, 3.1, 27); for (let z = 2.6; z < 26; z += 1.2) put('lantern', M4(lx, 2.78, z, rand(-0.3, 0.3))); }
    // a blue sheet on the grass where somebody was sitting a minute ago
    { const sheet = std(0x2a6ad8, null, 0.7, { polygonOffset: true, polygonOffsetFactor: -2 });
      for (const [x, z, w, d, ry] of [[13.2, 21.4, 2.6, 2.0, 0.1], [12.8, 26.2, 2.2, 1.8, -0.15]]) { const p = plane(railRoot, w, d, sheet, x, 0.015, z, ry, -PI / 2); p.rotation.order = 'YXZ'; p.castShadow = false; }
      box(railRoot, 0.32, 0.08, 0.22, std(0x1a1a1a, null, 0.5), 12.6, 0.055, 21.0, 0.3, false); box(railRoot, 0.3, 0.02, 0.2, std(0xe84a3a, null, 0.6), 12.6, 0.1, 21.0, 0.3, false); // a bento box
      for (const [x, z, cc] of [[13.7, 21.9, 0xc8c8cc], [14.0, 21.2, 0xd83a2a]]) cyl(railRoot, 0.033, 0.033, 0.12, std(cc, null, 0.3, { metalness: 0.6 }), x, 0.075, z, 8);
      const fan = plane(railRoot, 0.28, 0.28, std(0xffffff, koriTex(), 0.8, { side: THREE.DoubleSide }), 12.3, 0.03, 26.6, 0.5, -PI / 2); fan.rotation.order = 'YXZ';
      const geta = G(railRoot, 13.6, 4.6, 0.7); box(geta, 0.1, 0.03, 0.23, M.wood, 0, 0.06, 0, 0, false); for (const s of [-1, 1]) box(geta, 0.09, 0.05, 0.03, M.wood, 0, 0.025, s * 0.07, 0, false); stick(geta, M.red, [-0.03, 0.08, 0.06], [0, 0.1, 0.03], 0.006, 0.006, 3); stick(geta, M.red, [0.03, 0.08, 0.06], [0, 0.1, 0.03], 0.006, 0.006, 3); // one geta, and not the other
    }

    // ---------- Tanabata bamboo: wishes written on paper strips, paper streamers ----------
    const bLeafM = std(0xffffff, bambooLeafTex(), 0.8, { alphaTest: 0.5, side: THREE.DoubleSide }), tzM = std(0xffffff, tanzakuTex(), 0.9, { alphaTest: 0.5, side: THREE.DoubleSide });
    const fukiM = std(0xffffff, streamerTex(), 0.85, { alphaTest: 0.5, side: THREE.DoubleSide }), kusM2 = std(0xffffff, kusudamaTex(), 0.8);
    const tzGeo = (i) => geo('tz' + i, () => { const g = new THREE.PlaneGeometry(0.075, 0.3), uv = g.attributes.uv, u0 = (i % 16) / 16, v0 = 1 - Math.floor(i / 16) * 0.5; for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / 16, v0 - 0.5 + uv.getY(k) * 0.5); g.translate(0, -0.16, 0); return g; });
    for (const [c, r] of tiles('B')) {
      const x = c * S, z = r * S;
      cyl(root, 0.2, 0.24, 0.5, std(0x6a6660, null, 0.9), x, 0.25, z, 12); // a weighted stand
      const g = new THREE.Group(); g.position.set(x, 0.45, z); g.userData.noCollide = true; dyn.add(g);
      const lean = rand(-0.06, 0.06), H = rand(4.6, 5.4); let ti = (c * 7 + r * 3) % 32;
      stick(g, bambooM, [0, 0, 0], [lean * H, H, 0], 0.05, 0.028, 7);
      for (let y = 0.4; y < H; y += 0.45) { const k = y / H, n = new THREE.Mesh(geo('bnode', () => new THREE.CylinderGeometry(1, 1, 0.025, 8)), bambooDkM); n.position.set(lean * y, y, 0); n.scale.set(0.054 - 0.022 * k, 1, 0.054 - 0.022 * k); g.add(n); }
      for (let i = 0; i < 7; i++) {
        const y = H * (0.42 + 0.55 * i / 7), a = i * 2.4 + rand(-0.3, 0.3), len = rand(0.8, 1.3) * (1 - i / 7 * 0.4), bx = lean * y, end = [bx + Math.cos(a) * len, y + rand(-0.1, 0.25), Math.sin(a) * len];
        stick(g, bambooDkM, [bx, y, 0], end, 0.015, 0.008, 4);
        for (let k = 0; k < 3; k++) { const lf = new THREE.Mesh(geo('bleaf', () => new THREE.PlaneGeometry(0.7, 0.7)), bLeafM); lf.position.set(end[0], end[1] + 0.05, end[2]); lf.rotation.set(rand(-0.6, 0.6), a + k * 1.05, rand(-0.4, 0.4)); g.add(lf); }
        for (let k = 1; k <= 4; k++) { const t = k / 5, sp = new THREE.Mesh(tzGeo(ti++ % 32), tzM); sp.position.set(bx + (end[0] - bx) * t, y + (end[1] - y) * t - 0.02, end[2] * t); sp.rotation.y = rand(0, PI); g.add(sp); }
      }
      for (let k = 0; k < 2; k++) { const y = H * (0.55 + k * 0.2), a = k * PI + 0.6, fx2 = lean * y + Math.cos(a) * 0.55, fz = Math.sin(a) * 0.55; const fk2 = new THREE.Mesh(geo('fuki', () => new THREE.CylinderGeometry(0.16, 0.2, 0.9, 12, 1, true).translate(0, -0.45, 0)), fukiM); fk2.position.set(fx2, y, fz); g.add(fk2); ball(g, 0.12, kusM2, fx2, y + 0.05, fz); }
      localMerge(g); sways.push({ o: g, ph: rand(0, 6), amp: 0.025 });
    }

    // ---------- the green phone box ----------
    for (const [c, r] of tiles('U')) {
      const g = G(root, c * S, r * S, ryAway(c, r)), frM = std(0x2a6a4a, null, 0.5, { metalness: 0.3 });
      for (const [px, pz] of [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]]) box(g, 0.06, 2.2, 0.06, frM, px, 1.1, pz);
      box(g, 1.04, 0.14, 1.04, frM, 0, 2.27, 0); box(g, 1.04, 0.06, 1.04, frM, 0, 0.03, 0, 0, false); box(g, 0.9, 0.5, 0.04, frM, 0, 0.3, -0.48, 0, false);
      for (const [px, pz, ry] of [[0, -0.49, 0], [-0.49, 0, PI / 2], [0.49, 0, PI / 2], [0, 0.49, 0]]) { const gp = new THREE.Mesh(geo('bglass', () => new THREE.PlaneGeometry(0.92, 1.9)), M.glass); gp.position.set(px, 1.2, pz); gp.rotation.y = ry; g.add(gp); }
      const bt = signTex('公衆電話', 'PUBLIC TELEPHONE', { w: 256, h: 64, bg: '#2a7a4a', ink: '#ffffff', ink2: '#d8f0e0', rim: '#1a4a2a' }), bm = night(std(0xffffff, bt, 0.5, { emissive: 0xffffff, emissiveMap: bt }), 0.9, 0.3);
      for (let k = 0; k < 4; k++) { const a = k * PI / 2, p = plane(g, 0.96, 0.22, bm, Math.sin(a) * 0.525, 2.27, Math.cos(a) * 0.525, a); p.castShadow = false; }
      box(g, 0.5, 0.04, 0.3, frM, 0, 1.0, -0.33, 0, false); box(g, 0.24, 0.3, 0.17, std(0x3a9a5a, null, 0.4), 0, 1.3, -0.38); box(g, 0.06, 0.2, 0.06, std(0x2a2a2a, null, 0.5), 0.09, 1.38, -0.28, 0, false); box(g, 0.28, 0.05, 0.2, std(0xe8d878, null, 0.8), 0, 1.045, -0.33, 0, false);
      const p = W3(g, 0, 2.12, 0); const L = lampAt(p.x, p.y, p.z, 0xe8fff0, 'booth', 6, 1.0, 1.6, 0.25, 1.2); L.on = rand(0.04, 0.12); T.booth = p;
    }

    // ---------- cars: little kei cars in the coin parking, a taxi waiting at the station ----------
    const glassD = std(0x182028, null, 0.08, { metalness: 0.6 }), tireM = std(0x141414, null, 0.9), plateY = std(0xf0d040, null, 0.5), headM = std(0xfff4dc, null, 0.3, { emissive: 0x302820 }), tailM = std(0x8a1010, null, 0.3);
    const vs = tiles('v'), carSeen = new Set(), KEI = [0xa8dcc8, 0xf0e8d4, 0xf4b8c8];
    vs.forEach(([c, r], i) => {
      if (carSeen.has(key(c, r))) return; const r2 = vs.some(([cc, rr]) => cc === c && rr === r + 1) ? r + 1 : r; carSeen.add(key(c, r)); carSeen.add(key(c, r2));
      const taxi = c === 25, g = G(root, c * S, (r + r2) / 2 * S, taxi ? 0 : (c % 2 ? PI : 0)), paint = taxi ? std(0x16161a, null, 0.25, { metalness: 0.4 }) : std(KEI[i % 3], null, 0.35, { metalness: 0.2 });
      if (taxi) { // a black saloon, its light on the roof, 空車 in the windscreen
        box(g, 1.68, 0.62, 4.2, paint, 0, 0.6, 0); box(g, 1.56, 0.56, 2.2, paint, 0, 1.18, -0.2); box(g, 1.58, 0.42, 2.1, glassD, 0, 1.18, -0.2);
        box(g, 1.7, 0.05, 4.22, std(0xd8b030, null, 0.4), 0, 0.72, 0, 0, false); // a gold line along the side
        const tl = new THREE.Mesh(geo('taxiL', () => new THREE.BoxGeometry(0.5, 0.2, 0.14)), night(std(0xffffff, taxiTex(), 0.5, { emissive: 0xffffff, emissiveMap: taxiTex() }), 1.0, 0.3)); tl.position.set(0, 1.56, -0.2); g.add(tl);
        const ld = plane(g, 0.32, 0.08, night(std(0xffffff, ledTex(), 0.5, { emissive: 0xffffff, emissiveMap: ledTex() }), 1.3, 0.6), 0.5, 1.05, 0.88, 0, -0.35); ld.castShadow = false;
        for (const s of [-1, 1]) for (const wz of [-1.4, 1.4]) { const w = cyl(g, 0.31, 0.31, 0.22, tireM, s * 0.76, 0.31, wz, 14); w.rotation.z = PI / 2; }
        for (const s of [-1, 1]) { box(g, 0.3, 0.12, 0.04, headM, s * 0.6, 0.72, 2.11, 0, false); box(g, 0.26, 0.14, 0.04, tailM, s * 0.64, 0.78, -2.11, 0, false); }
        box(g, 0.5, 0.12, 0.02, std(0xf4f4ee, null, 0.5), 0, 0.42, 2.12, 0, false);
      } else { // a tall little box on wheels
        box(g, 1.46, 0.72, 3.36, paint, 0, 0.62, 0); box(g, 1.42, 0.82, 2.5, paint, 0, 1.38, -0.38); box(g, 1.44, 0.58, 2.36, glassD, 0, 1.42, -0.36);
        const ws = box(g, 1.36, 0.7, 0.05, glassD, 0, 1.33, 0.95, 0, false); ws.rotation.x = -0.45;
        for (const s of [-1, 1]) for (const wz of [-1.1, 1.1]) { const w = cyl(g, 0.27, 0.27, 0.2, tireM, s * 0.66, 0.27, wz, 14); w.rotation.z = PI / 2; }
        for (const s of [-1, 1]) { box(g, 0.24, 0.12, 0.04, headM, s * 0.5, 0.82, 1.69, 0, false); box(g, 0.2, 0.14, 0.04, tailM, s * 0.55, 0.9, -1.69, 0, false); }
        box(g, 0.4, 0.2, 0.02, plateY, 0, 0.5, 1.69, 0, false); box(g, 0.4, 0.2, 0.02, plateY, 0, 0.55, -1.69, 0, false);
      }
    });

    // ---------- machines: drinks (lit all night), tickets, the parking meter, capsule toys ----------
    const VEND = { '45,9': 2, '18,14': 1, '19,14': 0, '18,21': 1, '5,28': 2, '5,29': 0 }, MRY = { '44,9': 0, '45,9': PI, '5,28': PI / 2, '5,29': PI / 2 };
    for (const [c, r] of tiles('p')) {
      const k = c + ',' + r, back = DIRS.find(([dc, dr]) => wallish(c + dc, r + dr)), ry = MRY[k] !== undefined ? MRY[k] : ryAway(c, r), sh = back && MRY[k] === undefined ? -0.58 : 0, g = G(root, c * S, r * S, ry);
      if ((c === 8 || c === 9) && r === 23) { // ticket machines
        box(g, 0.8, 1.3, 0.55, std(0xc8ccd0, null, 0.5, { metalness: 0.3 }), 0, 0.65, sh); const tf = plane(g, 0.76, 1.14, night(std(0xffffff, ticketTex(), 0.4, { emissive: 0xffffff, emissiveMap: ticketTex() }), 0.35, 0.3), 0, 0.68, sh + 0.28); tf.castShadow = false;
        box(g, 0.8, 0.08, 0.6, M.dark, 0, 1.34, sh, 0, false);
      } else if (c === 44 && r === 9) { // the coin parking's pay machine
        box(g, 0.5, 1.3, 0.42, std(0x9aa0a6, null, 0.5, { metalness: 0.4 }), 0, 0.65, 0); box(g, 0.44, 0.3, 0.02, std(0x0a1a2a, null, 0.2, { emissive: 0x1a4a8a, emissiveIntensity: 0.6 }), 0, 1.05, 0.215, 0, false);
        const pt = signTex('P', '精算機', { w: 128, h: 128, bg: '#f4d020', ink: '#1a3a8a', ink2: '#1a1a1a', rim: '#1a1a1a' }); plane(g, 0.4, 0.4, std(0xffffff, pt, 0.6), 0, 0.55, 0.212).castShadow = false;
      } else if (c === 48 && r === 28) { // capsule toys, two by two, at the back of the sweet shop
        box(g, 0.9, 0.3, 0.45, M.dark, 0, 0.15, sh); const gm = std(0xffffff, gachaTex(), 0.5);
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { box(g, 0.43, 0.68, 0.42, std(0xc81a2a, null, 0.5), -0.22 + i * 0.44, 0.65 + j * 0.69, sh); plane(g, 0.4, 0.62, gm, -0.22 + i * 0.44, 0.65 + j * 0.69, sh + 0.215).castShadow = false; }
      } else { // a drinks machine
        const vk = VEND[k] || 0, body = [0xf2f2ee, 0xc81a2a, 0x1a4aa8][vk];
        box(g, 1.0, 1.83, 0.72, std(body, null, 0.4), 0, 0.915, sh); const vt = vendTex(vk), vm = night(std(0xffffff, vt, 0.35, { emissive: 0xffffff, emissiveMap: vt }), 0.75, 0.3);
        plane(g, 0.96, 1.78, vm, 0, 0.92, sh + 0.365).castShadow = false;
        const p = W3(g, 0, 1.1, sh + 0.75); const L = lampAt(p.x, p.y, p.z, 0xe8f4ff, 'vend', 4.5, 0.75, 0.01, 0.01, 0.01); L.bulb.visible = false; L.on = rand(0.02, 0.1);
      }
    }
    { const fm = std(0xffffff, fareTex(), 0.6); plane(root, 2.0, 0.75, fm, 17, 2.3, 45.03).castShadow = false; } // the fares, over the ticket machines
    { const dm = night(std(0x111111, departTex(), 0.5, { emissive: 0xffffff, emissiveMap: departTex() }), 1.2, 0.6); box(root, 1.7, 0.44, 0.1, M.dark, 22, 2.72, 45.7, 0, false); for (const s of [-1, 1]) plane(root, 1.62, 0.38, dm, 22, 2.72, 45.7 + s * 0.055, s > 0 ? 0 : PI).castShadow = false; for (const s of [-1, 1]) stick(root, M.dark, [22 + s * 0.7, 2.94, 45.7], [22 + s * 0.7, 3.2, 45.7], 0.012, 0.012, 4); } // the departure board, in the hall

    // ---------- the round red post boxes, the recycling bins ----------
    for (const [c, r] of tiles('r')) {
      const x = c * S, z = r * S, ry = ryAway(c, r, PI / 2), pr = std(0xd8201a, null, 0.35);
      cyl(root, 0.19, 0.21, 0.12, M.dark, x, 0.06, z, 14); cyl(root, 0.2, 0.2, 1.1, pr, x, 0.67, z, 16); ball(root, 0.235, pr, x, 1.22, z, 1, 0.5, 1, 16);
      const g = G(root, x, z, ry); box(g, 0.22, 0.04, 0.02, M.dark, 0, 1.06, 0.2, 0, false); plane(g, 0.14, 0.18, std(0xf4f4ee, null, 0.6), 0, 0.82, 0.202).castShadow = false;
    }
    for (const [c, r] of tiles('e')) {
      const g = G(root, c * S, r * S, ryAway(c, r)), back = DIRS.find(([dc, dr]) => wallish(c + dc, r + dr)) ? -0.62 : 0;
      for (const [s, col, lab] of [[-1, 0x2a6ad8, 'かん'], [1, 0x3a9a5a, 'びん']]) { box(g, 0.44, 0.84, 0.44, std(col, null, 0.5), s * 0.25, 0.42, back); const hole = cyl(g, 0.08, 0.08, 0.02, M.black, s * 0.25, 0.845, back + 0.05, 12); hole.castShadow = false; plane(g, 0.3, 0.12, std(0xffffff, signTex(lab, null, { w: 128, h: 48, bg: '#ffffff', ink: '#1a1a1a', rim: '#ffffff' }), 0.6), s * 0.25, 0.62, back + 0.222).castShadow = false; }
    }

    // ---------- benches (and her sofa) ----------
    const BENCH = { '4,9': -PI / 2, '6,9': -PI / 2, '8,12': -PI / 2, '20,33': -PI / 2, '20,34': -PI / 2, '38,33': PI, '42,33': PI };
    for (const [c, r] of tiles('b')) {
      if (c === 41 && (r === 37 || r === 38)) continue; // (her sofa: below)
      const k = c + ',' + r, back = BENCH[k] === undefined && DIRS.find(([dc, dr]) => wallish(c + dc, r + dr)), ry = BENCH[k] !== undefined ? BENCH[k] : ryAway(c, r), g = G(root, c * S + (back ? back[0] * 0.45 : 0), r * S + (back ? back[1] * 0.45 : 0), ry);
      for (const s of [-1, 1]) box(g, 0.08, 0.42, 0.42, M.steel, s * 0.7, 0.21, 0);
      for (let q = 0; q < 3; q++) box(g, 1.7, 0.04, 0.12, M.wood, 0, 0.44, -0.14 + q * 0.14);
      for (const s of [-1, 1]) box(g, 0.06, 0.5, 0.06, M.steel, s * 0.7, 0.68, -0.2);
      for (let q = 0; q < 2; q++) box(g, 1.7, 0.1, 0.03, M.wood, 0, 0.62 + q * 0.16, -0.22);
    }
    { const sof = std(0xf2a8c0, null, 0.9), g = G(root, 81.55, 75, PI / 2); // her sofa: pink, heart cushions
      box(g, 3.1, 0.42, 0.85, sof, 0, 0.21, 0); box(g, 3.1, 0.5, 0.2, sof, 0, 0.67, -0.33); for (const s of [-1, 1]) box(g, 0.2, 0.62, 0.85, sof, s * 1.55, 0.31, 0);
      const hs = new THREE.Shape(); hs.moveTo(0, -0.12); hs.bezierCurveTo(-0.22, 0.02, -0.1, 0.18, 0, 0.07); hs.bezierCurveTo(0.1, 0.18, 0.22, 0.02, 0, -0.12);
      const hg = geo('heartCush', () => new THREE.ExtrudeGeometry(hs, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }));
      for (const [px, col] of [[-0.9, 0xe8204a], [0.8, 0xffffff]]) { const h = new THREE.Mesh(hg, std(col, null, 0.9)); h.position.set(px, 0.66, -0.18); h.rotation.x = -0.25; h.scale.setScalar(1.4); h.castShadow = true; g.add(h); }
    }

    // ---------- tables, counters, shelves ----------
    { // the ramen shop: one long table, stools, two bowls left half-eaten
      box(root, 0.75, 0.05, 3.5, M.woodD, 56, 0.74, 23, 0, true); for (const s of [-1, 1]) box(root, 0.6, 0.7, 0.06, M.dark, 56, 0.36, 23 + s * 1.5);
      for (const s of [-1, 1]) for (const dz of [-0.9, 0.9]) { cyl(root, 0.17, 0.17, 0.06, M.red, 56 + s * 0.68, 0.48, 23 + dz, 12); cyl(root, 0.03, 0.03, 0.45, M.steel, 56 + s * 0.68, 0.23, 23 + dz, 6); }
      for (const dz of [-0.9, 0.9]) { cyl(root, 0.15, 0.09, 0.1, std(0xc81a1a, null, 0.4), 56 - 0.18, 0.82, 23 + dz, 14); cyl(root, 0.135, 0.135, 0.01, std(0xd8a050, null, 0.3), 56 - 0.18, 0.86, 23 + dz, 14); stick(root, M.wood, [56 - 0.05, 0.88, 23 + dz - 0.12], [56 - 0.3, 0.9, 23 + dz + 0.1], 0.006, 0.006, 3); }
    }
    for (const [c, r] of tiles('d')) {
      const x = c * S, z = r * S;
      if (c === 28) continue; // (the ramen table: above)
      if (r === 38 && (c === 14 || c === 16)) { // the cafe: a round table, two chairs
        cyl(root, 0.45, 0.45, 0.04, std(0xf4efe4, null, 0.5), x, 0.74, z, 18); cyl(root, 0.04, 0.04, 0.72, M.dark, x, 0.37, z, 8); cyl(root, 0.22, 0.25, 0.03, M.dark, x, 0.015, z, 10);
        for (const s of [-1, 1]) { const g = G(root, x + s * 0.6, z, s > 0 ? -PI / 2 : PI / 2); box(g, 0.4, 0.04, 0.4, M.woodD, 0, 0.45, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.03, 0.45, 0.03, M.dark, a * 0.17, 0.225, b * 0.17, 0, false); box(g, 0.4, 0.38, 0.03, M.woodD, 0, 0.66, -0.19); }
        cyl(root, 0.05, 0.04, 0.09, M.white, x + 0.12, 0.8, z - 0.1, 10);
      } else if (c === 43 && r === 39) { // her low table: a cup of tea gone cold, her phone with his picture lit up
        cyl(root, 0.55, 0.55, 0.05, std(0xf0e4d4, null, 0.6), x, 0.31, z, 20); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(root, 0.05, 0.29, 0.05, M.wood, x + a * 0.3, 0.145, z + b * 0.3, 0, false);
        cyl(root, 0.045, 0.035, 0.08, std(0xf8f8f4, null, 0.4), x + 0.2, 0.37, z - 0.12, 10);
        box(root, 0.08, 0.01, 0.15, M.black, x - 0.15, 0.34, z + 0.1, 0.4, false); const ph = plane(root, 0.07, 0.13, std(0xffffff, portraitTex(), 0.4, { emissive: 0xffffff, emissiveMap: portraitTex(), emissiveIntensity: 0.9 }), x - 0.15, 0.347, z + 0.1, 0.4, -PI / 2); ph.rotation.order = 'YXZ'; ph.castShadow = false;
      } else if (c === 49 && r === 38) { // her desk: the laptop is watching his room
        const g = G(root, x - 0.62, z, PI / 2); box(g, 1.3, 0.05, 0.6, M.white, 0, 0.74, 0); for (const s of [-1, 1]) box(g, 0.05, 0.72, 0.56, M.white, s * 0.6, 0.36, 0);
        box(g, 0.4, 0.02, 0.28, std(0xd8d8dc, null, 0.3, { metalness: 0.5 }), -0.1, 0.775, 0.02, 0, false); const lid = box(g, 0.4, 0.27, 0.015, std(0xd8d8dc, null, 0.3, { metalness: 0.5 }), -0.1, 0.9, -0.12, 0, false); lid.rotation.x = -0.25;
        const scr = plane(g, 0.37, 0.23, night(std(0x000000, liveTex(), 0.3, { emissive: 0xffffff, emissiveMap: liveTex() }), 0.9, 0.9), -0.1, 0.9, -0.11); scr.rotation.x = -0.25; scr.castShadow = false;
        box(g, 0.22, 0.04, 0.3, std(0xf2a8c0, null, 0.8), 0.38, 0.785, 0.05, 0.2, false); // her diary
        cyl(g, 0.06, 0.06, 0.13, std(0xc8e8f8, null, 0.1, { transparent: true, opacity: 0.5, depthWrite: false }), 0.5, 0.83, -0.16, 10); // a jar of his pencil shavings
        const ch = G(g, -0.05, 0.62, PI); box(ch, 0.44, 0.05, 0.42, std(0xf6d8e0, null, 0.8), 0, 0.46, 0); box(ch, 0.44, 0.48, 0.05, std(0xf6d8e0, null, 0.8), 0, 0.74, -0.2); cyl(ch, 0.03, 0.03, 0.44, M.alu, 0, 0.22, 0, 6);
      }
    }
    const CTR = { '22,1': PI / 2, '22,3': PI / 2, '30,1': -PI / 2, '23,10': PI / 2, '30,10': -PI / 2, '16,23': -PI / 2, '51,28': -PI / 2 };
    const caseM = std(0xd8ecf4, null, 0.05, { transparent: true, opacity: 0.3, depthWrite: false });
    for (const [c, r] of tiles('t')) {
      if (r === 41 && c >= 45 && c <= 47) continue; // (her kitchen: below)
      const k = c + ',' + r, ry = CTR[k] !== undefined ? CTR[k] : ryAway(c, r), lot = lotOf(c, r), kind = lot >= 0 ? LOTS[lot][4] : '', g = G(root, c * S, r * S, ry);
      const body = kind === 'dagashi' ? M.woodD : kind === 'konbini' || kind === 'station' ? std(0xe8e8e4, null, 0.6) : kind === 'ramen' ? M.wood : std(0xf0ebe0, null, 0.6);
      box(g, 1.9, 0.92, 0.62, body, 0, 0.46, 0); box(g, 1.96, 0.05, 0.68, kind === 'ramen' || kind === 'dagashi' ? M.woodD : M.white, 0, 0.945, 0, 0, false);
      if (kind === 'photo' || kind === 'sweets') { const cs = box(g, 1.8, 0.4, 0.5, caseM, 0, 1.17, 0, 0, false); cs.castShadow = false; for (let i = 0; i < 6; i++) box(g, 0.18, 0.1, 0.14, std(kind === 'photo' ? pick([0x1a1a1a, 0x3a3a3a, 0xc8c8c8]) : pick([0xf4c8d4, 0xd8ecc8, 0xf8f0d8, 0x8a5a3a]), null, 0.5), -0.7 + i * 0.28, 1.03, rand(-0.1, 0.1), 0, false); }
      else if (kind === 'station') { const pn = box(g, 1.9, 0.9, 0.03, caseM, 0, 1.45, 0.25, 0, false); pn.castShadow = false; box(g, 0.3, 0.2, 0.25, M.dark, 0.5, 1.07, -0.1, 0, false); }
      else if (kind === 'dagashi') { box(g, 0.34, 0.16, 0.24, std(0x6a4a2a, null, 0.7), -0.5, 1.05, 0, 0, false); const nk = G(g, 0.45, 0.3, 0, 0.97); ball(nk, 0.12, M.white, 0, 0.13, 0, 1, 1.1, 0.9); ball(nk, 0.1, M.white, 0, 0.32, 0.02); ball(nk, 0.035, M.white, 0.1, 0.44, 0.03); ball(nk, 0.03, M.red, 0, 0.22, 0.1); } // a beckoning cat
      else if (kind === 'konbini' || kind === 'books' || kind === 'ramen') { box(g, 0.36, 0.22, 0.3, M.dark, 0.5, 1.08, -0.05, 0, false); box(g, 0.3, 0.2, 0.02, std(0x0a1a2a, null, 0.2, { emissive: 0x2a6a4a, emissiveIntensity: 0.5 }), 0.5, 1.3, 0.05, 0, false); if (kind === 'konbini') { const hc = box(g, 0.6, 0.4, 0.4, caseM, -0.45, 1.17, 0, 0, false); hc.castShadow = false; for (let i = 0; i < 4; i++) box(g, 0.1, 0.08, 0.12, std(0xd89a4a, null, 0.6), -0.6 + i * 0.1, 1.02, 0, 0, false); } }
      else if (kind === 'cafe') { box(g, 0.34, 0.42, 0.34, std(0xb8bcc0, null, 0.3, { metalness: 0.7 }), -0.4, 1.18, -0.05); for (let i = 0; i < 4; i++) cyl(g, 0.045, 0.035, 0.09, M.white, 0.3 + i * 0.12, 1.015, 0.1, 10); }
    }
    { // her kitchen: the sink, the stove, and on the counter a cake in the shape of a heart, the knife still in it
      box(root, 5.9, 0.9, 0.62, std(0xf4f0ea, null, 0.6), 92, 0.45, 82.67); box(root, 5.96, 0.05, 0.66, std(0xd8d4cc, null, 0.4), 92, 0.925, 82.67, 0, false);
      box(root, 5.9, 0.6, 0.35, std(0xf4f0ea, null, 0.6), 92, 2.3, 82.82); box(root, 0.7, 0.03, 0.45, std(0x9aa0a6, null, 0.2, { metalness: 0.7 }), 90.2, 0.945, 82.65, 0, false); stick(root, M.alu, [90.2, 0.95, 82.9], [90.2, 1.25, 82.75], 0.015, 0.015, 6);
      box(root, 0.7, 0.03, 0.5, M.black, 94.2, 0.955, 82.65, 0, false); for (const dx of [-0.17, 0.17]) cyl(root, 0.1, 0.1, 0.01, std(0x3a3a3a, null, 0.6), 94.2 + dx, 0.975, 82.65, 14);
      const hs = new THREE.Shape(); hs.moveTo(0, -0.2); hs.bezierCurveTo(-0.36, 0.04, -0.16, 0.3, 0, 0.12); hs.bezierCurveTo(0.16, 0.3, 0.36, 0.04, 0, -0.2);
      const cake = new THREE.Mesh(geo('heartCake', () => new THREE.ExtrudeGeometry(hs, { depth: 0.1, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }).rotateX(-PI / 2)), std(0xf4a8c0, null, 0.7)); cake.position.set(92.2, 0.98, 82.62); cake.castShadow = true; root.add(cake);
      cyl(root, 0.3, 0.3, 0.02, M.white, 92.2, 0.96, 82.6, 20);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ball(root, 0.018, M.white, 92.2 + Math.cos(a) * 0.17, 1.105, 82.6 - Math.sin(a) * 0.15 - 0.02, 1, 1, 1, 6); }
      const kn = G(root, 92.32, 82.55, 0.5, 1.1); const bl = box(kn, 0.025, 0.2, 0.045, std(0xd8dce0, null, 0.15, { metalness: 0.9 }), 0, 0, 0, 0, false); bl.rotation.z = 0.35; const hd = box(kn, 0.03, 0.12, 0.05, M.black, -0.06, 0.15, 0, 0, false); hd.rotation.z = 0.35;
      for (let i = 0; i < 5; i++) { const ch = cyl(root, 0.03, 0.03, 0.012, std(0x5a2a1a, null, 0.5), 93.0 + i * 0.08, 0.955, 82.5 + (i % 2) * 0.06, 10); ch.castShadow = false; } // little chocolate hearts, cooling
    }
    const SHELF = { photo: () => std(0xffffff, photoTex(), 0.6), books: () => std(0xffffff, booksTex(), 0.8), sweets: () => std(0xffffff, goodsTex(3), 0.7), station: () => std(0xffffff, lockerTex(), 0.5, { metalness: 0.2 }), dagashi: () => std(0xffffff, goodsTex(2), 0.6), konbini: () => std(0xffffff, goodsTex(0), 0.6), her: () => std(0xffffff, booksTex(), 0.8) };
    for (const [c, r] of tiles('s')) {
      const lot = lotOf(c, r), kind = lot >= 0 ? LOTS[lot][4] : '', back = DIRS.find(([dc, dr]) => wallish(c + dc, r + dr));
      if (kind === 'laundry' && back) { // washing machines along the wall, dryers stacked two high
        const g = G(root, c * S + back[0] * 0.62, r * S + back[1] * 0.62, ryAway(c, r)), wm = std(0xffffff, washerTex(), 0.4), dry = c === 53 && r > 2;
        for (const s of [-1, 1]) for (let j = 0; j < (dry ? 2 : 1); j++) { const y = dry ? 0.45 + j * 0.88 : 0.5; box(g, 0.92, dry ? 0.86 : 1.0, 0.7, std(0xe8eaea, null, 0.5), s * 0.48, y, 0); plane(g, 0.86, dry ? 0.8 : 0.92, wm, s * 0.48, y, 0.352).castShadow = false; }
        continue;
      }
      const free = !back || kind === 'konbini', ry = free ? PI / 2 : ryAway(c, r), g = G(root, c * S + (free ? 0 : back[0] * 0.66), r * S + (free ? 0 : back[1] * 0.66), ry), H = kind === 'dagashi' ? 1.3 : kind === 'station' ? 1.9 : 1.75, fm = (SHELF[kind] || SHELF.books)();
      box(g, 1.85, H, free ? 0.6 : 0.5, kind === 'station' ? std(0xb8bcc0, null, 0.5) : kind === 'konbini' ? std(0xe0e0dc, null, 0.6) : M.woodD, 0, H / 2, 0);
      plane(g, 1.8, H - 0.1, fm, 0, H / 2, (free ? 0.3 : 0.25) + 0.005).castShadow = false; if (free) plane(g, 1.8, H - 0.1, fm, 0, H / 2, -0.305, PI).castShadow = false;
    }

    // ---------- bicycles: the station's bike park, his (black), hers (pink, a heart on the basket) ----------
    const wheelG = geo('bwheel', () => new THREE.TorusGeometry(0.31, 0.022, 6, 20).rotateY(PI / 2)), basketM = std(0x9aa0a6, null, 0.5, { metalness: 0.5 });
    const bike = (x, z, ry, col, basket = true) => {
      const g = G(root, x, z, ry), fm = std(col, null, 0.4, { metalness: 0.4 });
      for (const wz of [-0.52, 0.52]) { const w = new THREE.Mesh(wheelG, tireM); w.position.set(0, 0.33, wz); w.castShadow = true; g.add(w); }
      stick(g, fm, [0, 0.33, -0.52], [0, 0.42, -0.08], 0.02, 0.02, 5); stick(g, fm, [0, 0.42, -0.08], [0, 0.88, -0.2], 0.02, 0.02, 5); stick(g, fm, [0, 0.42, -0.08], [0, 0.82, 0.38], 0.022, 0.022, 5);
      stick(g, fm, [0, 0.82, 0.38], [0, 0.33, 0.52], 0.02, 0.02, 5); stick(g, fm, [0, 0.82, 0.38], [0, 1.0, 0.34], 0.018, 0.018, 4); stick(g, fm, [0, 0.33, -0.52], [0, 0.88, -0.2], 0.012, 0.012, 4);
      stick(g, M.dark, [-0.27, 1.0, 0.3], [0.27, 1.0, 0.3], 0.013, 0.013, 4); box(g, 0.14, 0.05, 0.24, M.dark, 0, 0.92, -0.22, 0, false);
      if (basket) box(g, 0.34, 0.22, 0.28, basketM, 0, 0.9, 0.62, 0, false);
      return g;
    };
    for (const [c, r] of tiles('c')) {
      const x = c * S, z = r * S;
      if (c === 36 && r === 5) bike(x, z, 0.35, 0x1a1a1e, false);
      else if (c === 39 && r === 41) { const g = bike(x, z, -0.3, 0xf29ab8); plane(g, 0.14, 0.1, std(0xffffff, letterTex(), 0.6), 0, 0.9, 0.765).castShadow = false; }
      else for (const dx of [-0.62, 0, 0.62]) bike(x + dx, z, (dx > 0 ? PI : 0) + rand(-0.06, 0.06), pick([0xc8ccd0, 0x2a4a8a, 0xf2f2ee, 0x3a6a3a, 0xc81a2a]));
    }

    // ---------- planters, stone lanterns, the little roadside shrine ----------
    const stoneM = std(0x9a968e, null, 0.9), toroWinM = night(std(0x2a1a0a, null, 0.8, { emissive: 0xffa040 }), 1.0, 0.05);
    for (const [c, r] of tiles('x')) {
      const x = c * S, z = r * S;
      if (r === 9 && (c === 48 || c === 50)) { // a stone lantern
        cyl(root, 0.32, 0.38, 0.16, stoneM, x, 0.08, z, 6); cyl(root, 0.1, 0.13, 0.75, stoneM, x, 0.55, z, 6); cyl(root, 0.27, 0.2, 0.12, stoneM, x, 0.98, z, 6);
        box(root, 0.32, 0.3, 0.32, stoneM, x, 1.19, z); for (const [dx, dz, ry] of [[0, 0.165, 0], [0, -0.165, PI], [0.165, 0, PI / 2], [-0.165, 0, -PI / 2]]) plane(root, 0.13, 0.13, toroWinM, x + dx, 1.2, z + dz, ry).castShadow = false;
        const rf = new THREE.Mesh(geo('toroRoof', () => new THREE.ConeGeometry(0.44, 0.28, 6)), stoneM); rf.position.set(x, 1.48, z); rf.castShadow = true; root.add(rf); ball(root, 0.06, stoneM, x, 1.67, z, 1, 1.3, 1);
        continue;
      }
      const sun = zoneOf(c, r) === 'square', hers = c === 38 && r === 40;
      box(root, 1.3, 0.55, 1.3, planterM, x, 0.275, z); box(root, 1.2, 0.04, 1.2, std(0x3a2a1a, null, 1), x, 0.56, z, 0, false);
      crown(railRoot, x, 0.85, z, 0.62, 0.4, 0.62, leafM, c);
      if (sun) for (let i = 0; i < 3; i++) { // sunflowers
        const a = i * 2.1 + c, px = x + Math.cos(a) * 0.3, pz = z + Math.sin(a) * 0.3, h = rand(1.4, 1.9);
        stick(railRoot, std(0x4a7a2a, null, 0.8), [px, 0.55, pz], [px, h, pz], 0.018, 0.014, 4);
        const g = G(railRoot, px, pz, a + PI / 2, h), pt = cyl(g, 0.2, 0.2, 0.02, std(0xf8c820, null, 0.7), 0, 0, 0.02, 16); pt.rotation.x = PI / 2 - 0.3; const ce = cyl(g, 0.1, 0.1, 0.04, std(0x5a3a1a, null, 0.9), 0, 0, 0.04, 12); ce.rotation.x = PI / 2 - 0.3;
      } else { const fl = std(hers ? 0xc8101a : pick([0xf0f0f8, 0x8ab0ff, 0xff8ab0]), null, 0.7); for (let i = 0; i < 10; i++) ball(railRoot, 0.05, fl, x + rand(-0.45, 0.45), rand(0.9, 1.15), z + rand(-0.45, 0.45), 1, 0.7, 1, 6); }
    }
    for (const [c, r] of tiles('i')) { // a hokora: a tiny wooden shrine on a stone base, a little red torii, straw rope and paper
      const g = G(root, c * S, r * S, 0);
      box(g, 1.1, 0.5, 0.9, stoneM, 0, 0.25, -0.3); box(g, 0.72, 0.62, 0.56, std(0x8a6a44, null, 0.8), 0, 0.81, -0.3);
      const rf = new THREE.Mesh(geo('hokRoof', () => roofGeo(1.0, 0.86, 0.3, 'gable')), std(0xffffff, ROOF[2](), 0.7, { side: THREE.DoubleSide })); rf.position.set(0, 1.12, -0.3); rf.castShadow = true; g.add(rf);
      box(g, 0.5, 0.42, 0.02, std(0x3a2a1a, null, 0.8), 0, 0.84, -0.01, 0, false);
      stick(g, std(0xe8dcb0, null, 0.9), [-0.38, 1.12, 0.0], [0.38, 1.12, 0.0], 0.03, 0.03, 6); for (let i = 0; i < 3; i++) plane(g, 0.06, 0.14, std(0xfbfbf6, null, 0.8, { side: THREE.DoubleSide }), -0.25 + i * 0.25, 1.02, 0.01).castShadow = false;
      for (const s of [-1, 1]) { cyl(g, 0.035, 0.035, 0.12, std(0xe8e4d8, null, 0.5), s * 0.24, 0.56, 0.05, 8); cyl(g, 0.05, 0.04, 0.06, std(0x4a8a3a, null, 0.8), s * 0.36, 0.53, 0.0, 8); }
      const tr = std(0xd8301a, null, 0.6); for (const s of [-1, 1]) cyl(g, 0.045, 0.05, 1.35, tr, s * 0.5, 0.675, 0.95, 8); box(g, 1.4, 0.07, 0.1, M.black, 0, 1.4, 0.95, 0, false); box(g, 1.15, 0.06, 0.07, tr, 0, 1.22, 0.95, 0, false);
      const doll = G(railRoot, 102, 16.96, PI, 1.25); // a straw doll nailed to the block wall behind it
      for (const [a, b, rr] of [[[0, 0.2, 0], [0, -0.12, 0], 0.035], [[-0.1, 0.1, 0], [0.1, 0.1, 0], 0.02], [[0, -0.12, 0], [-0.06, -0.3, 0], 0.02], [[0, -0.12, 0], [0.06, -0.3, 0], 0.02]]) stick(doll, std(0xc8a860, null, 1), a, b, rr, rr, 5);
      ball(doll, 0.06, std(0xc8a860, null, 1), 0, 0.26, 0); stick(doll, M.steel, [0, 0.05, 0.12], [0, 0.05, -0.04], 0.008, 0.003, 4);
    }

    // ---------- the park: swings (one is moving), a slide, a panda on a spring; the clock in the station square ----------
    for (const [c, r] of tiles('a')) {
      const x = c * S, z = r * S, frM = std(0x3a7ad8, null, 0.5, { metalness: 0.3 });
      if (c === 39) { // the swings
        for (const s of [-1, 1]) { stick(root, frM, [x + s * 1.15, 0, z - 0.7], [x + s * 1.1, 2.3, z], 0.04, 0.04, 6); stick(root, frM, [x + s * 1.15, 0, z + 0.7], [x + s * 1.1, 2.3, z], 0.04, 0.04, 6); }
        stick(root, frM, [x - 1.15, 2.3, z], [x + 1.15, 2.3, z], 0.05, 0.05, 8);
        for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(x + s * 0.5, 2.28, z); g.userData.noCollide = true; dyn.add(g); for (const t of [-0.18, 0.18]) stick(g, M.steel, [t, 0, 0], [t, -1.75, 0], 0.008, 0.008, 3); box(g, 0.44, 0.04, 0.18, std(0x2a2a2a, null, 0.7), 0, -1.77, 0, 0, true); sways.push({ o: g, ph: rand(0, 6), amp: 0.02, swing: s > 0 }); }
      } else if (c === 41) { // the slide
        const pm = std(0xf29ab8, null, 0.4); for (const s of [-1, 1]) { stick(root, frM, [x + s * 0.25, 0, z - 1.0], [x + s * 0.25, 1.9, z - 0.75], 0.03, 0.03, 6); stick(root, frM, [x + s * 0.25, 0, z - 0.45], [x + s * 0.25, 1.4, z - 0.45], 0.03, 0.03, 6); }
        for (let i = 1; i < 5; i++) stick(root, frM, [x - 0.25, i * 0.28, z - 1.0 + i * 0.065], [x + 0.25, i * 0.28, z - 1.0 + i * 0.065], 0.015, 0.015, 4);
        box(root, 0.6, 0.06, 0.5, frM, x, 1.4, z - 0.7); const ch = box(root, 0.5, 0.04, 2.0, pm, x, 0.75, z + 0.12, 0, true); ch.rotation.x = 0.62; for (const s of [-1, 1]) { const w = box(root, 0.04, 0.16, 2.0, pm, x + s * 0.25, 0.83, z + 0.12, 0, false); w.rotation.x = 0.62; }
      } else { // a panda on a spring
        const g = G(root, x, z, rand(-0.5, 0.5)), wh = std(0xf8f8f4, null, 0.6), bk = std(0x1a1a1a, null, 0.6);
        cyl(g, 0.3, 0.3, 0.05, M.concrete, 0, 0.025, 0, 14); cyl(g, 0.07, 0.07, 0.4, std(0xc8a030, null, 0.4, { metalness: 0.6 }), 0, 0.25, 0, 8);
        ball(g, 0.3, wh, 0, 0.66, 0, 0.9, 0.8, 1.3, 12); ball(g, 0.2, wh, 0, 0.95, 0.38, 1, 1, 1, 12); for (const s of [-1, 1]) { ball(g, 0.07, bk, s * 0.14, 1.12, 0.36); ball(g, 0.05, bk, s * 0.08, 0.98, 0.55, 1, 1.3, 0.5); for (const dz of [-0.22, 0.22]) ball(g, 0.08, bk, s * 0.2, 0.5, dz, 1, 1.4, 1); }
        stick(g, M.red, [-0.12, 1.0, 0.25], [0.12, 1.0, 0.25], 0.012, 0.012, 4);
      }
    }
    for (const [c, r] of tiles('D')) { // the clock in the station square, stopped at twenty to seven
      const x = c * S, z = r * S; cyl(root, 1.25, 1.3, 0.45, M.concrete, x, 0.225, z, 20); cyl(root, 1.12, 1.12, 0.04, std(0xffffff, grassTex(), 0.95), x, 0.46, z, 20);
      box(root, 0.36, 4.3, 0.36, std(0x3a3a40, null, 0.5, { metalness: 0.4 }), x, 2.6, z); box(root, 0.86, 0.86, 0.86, std(0x3a3a40, null, 0.5, { metalness: 0.4 }), x, 5.0, z);
      const ck = night(std(0xffffff, clockTex(), 0.5, { emissive: 0xffffff, emissiveMap: clockTex() }), 0.45, 0.0); for (let k = 0; k < 4; k++) { const a = k * PI / 2, f = new THREE.Mesh(geo('ccl', () => new THREE.CircleGeometry(0.36, 24)), ck); f.position.set(x + Math.sin(a) * 0.435, 5.0, z + Math.cos(a) * 0.435); f.rotation.y = a; root.add(f); }
      const cp = new THREE.Mesh(geo('ccap', () => new THREE.ConeGeometry(0.66, 0.4, 4)), std(0x2a2a30, null, 0.5)); cp.position.set(x, 5.63, z); cp.rotation.y = PI / 4; cp.castShadow = true; root.add(cp);
    }

    // ---------- her house: the bed, the photographs, the red string; behind the wall, the shrine ----------
    { const bedM = std(0xf8d0dc, null, 0.9), g = G(root, 102.42, 75, 0);
      box(g, 1.1, 0.32, 2.1, M.white, 0, 0.16, 0); box(g, 1.06, 0.2, 2.0, bedM, 0, 0.42, 0.02); box(g, 1.1, 0.9, 0.06, M.white, 0, 0.45, -1.05);
      box(g, 0.55, 0.12, 0.32, M.white, 0.18, 0.58, -0.8, 0.1, false);
      box(g, 0.34, 0.16, 1.5, std(0xf4f0f4, null, 0.9), -0.25, 0.6, 0.05, 0.04, true); // the body pillow
      const pf = plane(g, 0.3, 1.46, std(0xffffff, pillowTex(), 0.9), -0.25, 0.682, 0.05, 0.04, -PI / 2); pf.rotation.order = 'YXZ'; pf.castShadow = false;
      for (const [px, pz, col] of [[0.3, 0.6, 0xc89a6a], [0.33, 0.25, 0xffffff]]) { ball(g, 0.12, std(col, null, 0.95), px, 0.62, pz); ball(g, 0.09, std(col, null, 0.95), px, 0.8, pz); for (const s of [-1, 1]) ball(g, 0.035, std(col, null, 0.95), px + s * 0.07, 0.88, pz); } // two bears
    }
    const PH = (i) => geo('ph' + i, () => { const g = new THREE.PlaneGeometry(0.2, 0.2), uv = g.attributes.uv, u0 = (i % 4) / 4, v0 = i < 4 ? 0.5 : 0; for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / 4, v0 + uv.getY(k) / 2); return g; });
    const phM = std(0xffffff, photoTex(), 0.7), pins = [], strPos = [];
    const photoWall = (x0, z0, x1, z1, y0, y1, nx, nz, n, room) => { // scatter photographs over a stretch of wall; pin some together with red string
      const ry = Math.atan2(nx, nz), here = [];
      for (let i = 0; i < n; i++) { const t = Math.random(), x = x0 + (x1 - x0) * t + nx * 0.012, z = z0 + (z1 - z0) * t + nz * 0.012, y = rand(y0, y1), m = new THREE.Mesh(PH(i % 8), phM); m.position.set(x, y, z); m.rotation.set(0, ry, rand(-0.25, 0.25)); m.scale.setScalar(rand(0.85, 1.3)); m.receiveShadow = true; root.add(m); if (i % 3 === 0) here.push([x + nx * 0.008, y + 0.08, z + nz * 0.008]); }
      for (const p of here) ball(root, 0.012, M.red, p[0], p[1], p[2], 1, 1, 1, 6);
      for (let i = 0; i + 1 < here.length; i++) { const a = here[i], b = here[(i * 5 + 3) % here.length]; if (a !== b) strPos.push(...a, ...b); }
      pins.push(...here.map((p) => [p, room]));
    };
    photoWall(97.05, 73, 102.95, 73, 1.0, 2.9, 0, 1, 34, 'bed'); photoWall(103, 73.1, 103, 76.9, 1.0, 2.9, -1, 0, 26, 'bed'); photoWall(97, 74.95, 97, 76.95, 1.3, 2.9, 1, 0, 12, 'bed');
    photoWall(97.05, 77, 98.95, 77, 0.6, 2.9, 0, -1, 14, 'bed'); photoWall(101.05, 77, 102.95, 77, 0.6, 2.9, 0, -1, 12, 'bed');
    photoWall(97.05, 79, 98.95, 79, 0.3, 3.0, 0, 1, 26, 'shrine'); photoWall(101.05, 79, 102.95, 79, 0.3, 3.0, 0, 1, 26, 'shrine'); photoWall(97, 79.1, 97, 82.9, 0.3, 3.0, 1, 0, 30, 'shrine'); photoWall(97.05, 83, 102.95, 83, 1.5, 3.0, 0, -1, 30, 'shrine');
    for (let i = 0; i < 14; i++) { const a = pins[Math.floor(Math.random() * pins.length)], b = pins[Math.floor(Math.random() * pins.length)]; if (a[1] === b[1] && a !== b) strPos.push(...a[0], ...b[0]); } // across the room, too
    plane(root, 3.96, 3.1, std(0xffffff, sukiTex(), 0.9), 102.98, 1.55, 81, -PI / 2).castShadow = false; // the wall she wrote on
    { plane(root, 0.7, 0.95, std(0xffffff, jacketTex(), 0.85, { alphaTest: 0.5 }), 97.04, 1.75, 80.4, PI / 2).castShadow = false; stick(root, M.dark, [97.06, 2.25, 80.15], [97.06, 2.25, 80.65], 0.01, 0.01, 4); } // his school jacket
    { // the altar: his photograph, candles, the things she has taken from him
      box(root, 3.0, 0.85, 0.5, std(0x2a1a14, null, 0.6), 99, 0.425, 82.73); box(root, 3.06, 0.04, 0.56, std(0x4a2a1a, null, 0.5), 99, 0.87, 82.73, 0, false);
      const pf = G(root, 99, 82.8, PI, 0.89); box(pf, 0.5, 0.66, 0.04, std(0x3a2418, null, 0.6), 0, 0.33, 0); plane(pf, 0.46, 0.62, std(0xffffff, portraitTex(), 0.6), 0, 0.33, -0.022, PI).castShadow = false;
      for (let i = 0; i < 6; i++) { const x = 97.9 + i * 0.44, h = rand(0.1, 0.22), zz = 82.6 + (i % 2) * 0.12; if (Math.abs(x - 99) < 0.32) continue; cyl(root, 0.025, 0.025, h, std(0xf8f4ea, null, 0.6), x, 0.89 + h / 2, zz, 8); SS.flame(dyn, x, 0.89 + h + 0.005, zz, 1.3); }
      cyl(root, 0.06, 0.06, 0.15, std(0xc8e8f8, null, 0.05, { transparent: true, opacity: 0.45, depthWrite: false }), 99.65, 0.965, 82.55, 12); stick(root, std(0x1a1210, null, 0.9), [99.62, 0.9, 82.55], [99.68, 1.0, 82.56], 0.004, 0.004, 3); // a lock of his hair, in a jar
      for (const s of [0, 0.025]) stick(root, M.wood, [98.25 + s, 0.9, 82.48], [98.45 + s, 0.9, 82.52], 0.004, 0.004, 3); // his chopsticks
      cyl(root, 0.035, 0.035, 0.2, std(0x3a8ad8, null, 0.3), 100.35, 0.99, 82.5, 10); box(root, 0.18, 0.02, 0.18, std(0xf4f4f0, null, 0.9), 98.0, 0.9, 82.85, 0.3, false); // his water bottle, his handkerchief
      const L = lampAt(99, 1.25, 82.45, 0xff9a4a, 'candle', 7, 1.35, 0.01, 0.01, 0.01); L.bulb.visible = false; L.on = -1; T.shrineLamp = L;
    }
    { // the living room: a rug, the television (the news is about the missing girls), July on the calendar, the fairy lights in her room
      const rug = new THREE.Mesh(geo('rug', () => new THREE.CircleGeometry(1.15, 28).rotateX(-PI / 2)), std(0xf4b8cc, null, 0.95, { polygonOffset: true, polygonOffsetFactor: -2 })); rug.position.set(86, 0.012, 78); rug.receiveShadow = true; railRoot.add(rug);
      box(root, 0.4, 0.45, 1.4, M.woodD, 94.78, 0.225, 76); box(root, 0.06, 0.66, 1.12, M.black, 94.94, 1.28, 76, 0, false); plane(root, 1.06, 0.6, night(std(0x000000, newsTex(), 0.3, { emissive: 0xffffff, emissiveMap: newsTex() }), 0.9, 0.85), 94.905, 1.28, 76, -PI / 2).castShadow = false;
      plane(root, 0.36, 0.48, std(0xffffff, calTex(), 0.8), 86.5, 1.6, 73.02).castShadow = false;
      const fl = [night(std(0x3a1a24, null, 0.5, { emissive: 0xff8ab8 }), 1.5, 0.4), night(std(0x3a3020, null, 0.5, { emissive: 0xffe0a0 }), 1.5, 0.4)];
      let n = 0; for (const [a, b] of [[[97.1, 3.0, 73.1], [102.9, 3.0, 73.1]], [[102.9, 3.0, 73.1], [102.9, 3.0, 76.9]], [[97.1, 3.0, 73.1], [97.1, 3.0, 76.9]]]) for (let t = 0; t <= 1.001; t += 0.06) ball(railRoot, 0.025, fl[n++ % 2], a[0] + (b[0] - a[0]) * t, a[1] - Math.sin(t * PI * 3) * 0.08, a[2] + (b[2] - a[2]) * t, 1, 1, 1, 6);
    }
    { // his house: the front door, a mailbox, and her letters (the mailbox is full; the rest are on the step)
      const [x, z] = onFace(40, 4, 0, 1); plane(root, 0.95, 2.05, doorMs[0], x, 1.03, z, 0).castShadow = false; box(root, 1.3, 0.07, 0.62, M.concrete, x, 2.4, z + 0.3, 0, true);
      plane(root, 0.28, 0.12, std(0xd8d4c8, null, 0.7), x + 0.85, 1.55, z + 0.005).castShadow = false;
      stick(root, M.dark, [x + 1.5, 0, z + 0.55], [x + 1.5, 0.95, z + 0.55], 0.03, 0.03, 6); box(root, 0.34, 0.42, 0.22, std(0x8a1a1a, null, 0.5), x + 1.5, 1.15, z + 0.55);
      const lm = std(0xffffff, letterTex(), 0.7, { side: THREE.DoubleSide });
      for (let i = 0; i < 4; i++) { const p = plane(railRoot, 0.16, 0.1, lm, x + 1.42 + i * 0.05, 1.38, z + 0.6, rand(-0.3, 0.3)); p.rotation.z = rand(-0.4, 0.4); }
      for (let i = 0; i < 9; i++) { const p = plane(railRoot, 0.16, 0.1, lm, x + rand(-0.6, 1.8), 0.012 + i * 0.001, z + rand(0.3, 1.6), rand(0, 6), -PI / 2); p.rotation.order = 'YXZ'; p.castShadow = false; }
    }

    // ---------- the floating lanterns on the canal: they drift down past the houses and go on south ----------
    const floaters = [], floatM = night(std(0xffffff, lanternBoxTex(), 0.8, { emissive: 0xffa050, emissiveMap: lanternBoxTex() }), 1.3, 0.3);
    for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.userData.noCollide = true; dyn.add(g); box(g, 0.36, 0.05, 0.36, M.woodD, 0, 0.025, 0, 0, false); box(g, 0.26, 0.3, 0.26, floatM, 0, 0.2, 0, 0, false); g.position.set(69 + rand(-0.8, 0.8), CL + 0.02, 44 + i * 13 + rand(-4, 4)); g.rotation.y = rand(0, 6); floaters.push({ g, v: rand(0.22, 0.38), ph: rand(0, 6), x0: g.position.x }); }

    // ---------- what is left in the bag: the streets out of town, the railings, the lanterns ----------
    const postG = geo('rpost', () => new THREE.CylinderGeometry(0.035, 0.035, 1.12, 6).translate(0, 0.56, 0)), barG = geo('rbar', () => new THREE.CylinderGeometry(0.025, 0.025, 1, 6).rotateZ(PI / 2));
    const RAILM = { river: std(0xd8dcd8, null, 0.4, { metalness: 0.4 }), canal: std(0x2a2e30, null, 0.5, { metalness: 0.5 }), red: M.red };
    for (const [what, list] of bag) {
      if (what.startsWith('fl:')) inst(root, tileUp, std(0xffffff, FLOOR[what.slice(3)](), what === 'fl:white' || what === 'fl:check' || what === 'fl:grey' || what === 'fl:arcade' ? 0.45 : 0.9), list, false);
      else if (what.startsWith('rp:')) inst(root, postG, RAILM[what.slice(3)] || M.steel, list, true);
      else if (what.startsWith('rb:')) inst(root, barG, RAILM[what.slice(3)] || M.steel, list, true);
      else if (what === 'lantern') { const sm = list.map((m) => m.clone().multiply(new THREE.Matrix4().makeScale(0.72, 0.72, 0.72))); inst(railRoot, lanternG, paperM, sm, false); inst(railRoot, lanternCapG, M.black, [...sm.map((m) => m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.3, 0))), ...sm.map((m) => m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.3, 0)))], false); }
    }
    bag.clear();

    // ---------- merge: everything that never moves becomes a handful of big meshes ----------
    const lift = (grp, to) => { const keep = []; grp.traverse((o) => { if (o !== grp && (o.isInstancedMesh || o.isSprite || o.isPoints || o.isLine || (o.isMesh && Array.isArray(o.material)))) keep.push(o); }); grp.updateMatrixWorld(true); for (const o of keep) to.attach(o); };
    lift(root, sc); lift(railRoot, railG);
    SS.mergeStatic(root, sc); SS.mergeStatic(railRoot, railG);
    const lineSeg = (pos, col) => { const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.LineBasicMaterial({ color: col })); l.frustumCulled = false; railG.add(l); return l; };
    lineSeg(wirePos, 0x15161a); lineSeg(strPos, 0xc8101a);

    // ---------- the doors you buy: every one its own kind, and every one opens its own way ----------
    const late = new THREE.Group(); // fixed parts made after the merge (the ends of the block walls, the wall over a doorway): merged at the very end
    const doorMesh = {};
    const DOORK = { Shotengai: 'shutter', 'Back Streets': 'accordion', 'Ticket Gates': 'ticket', Riverbank: 'bamboo', 'Riverside Alley': 'works', Hanazono: 'lattice', 'Footpath Crossing': 'pipe', 'Pink Door': 'pink' };
    const OUT = { Shotengai: 1, 'Back Streets': -1, 'Ticket Gates': 1, Riverbank: 1, 'Riverside Alley': 1, Hanazono: -1, 'Footpath Crossing': 1, 'Pink Door': -1 }; // the face you come to first (in the door's own z)
    const brassM = std(0xd8b040, null, 0.35, { metalness: 0.75 }), linkM = std(0x8a8e94, null, 0.4, { metalness: 0.8 }), heartLockM = std(0xff6aa8, null, 0.3, { metalness: 0.6 });
    const heartGeo = () => geo('heart3', () => { const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.6, 0.1, -0.7, 1.25, 0, 0.45); s.bezierCurveTo(0.7, 1.25, 1.6, 0.1, 0, -0.9); const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2, curveSegments: 10 }); g.center(); return g; });
    const OSW = '"Oswald", sans-serif';
    const doorSignTex = (name, cost) => SS.tex(256, 96, (x, w, h) => { // the price, on a board hung from the chain
      x.fillStyle = '#f6efe2'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8203a'; x.fillRect(0, 0, w, 9); x.fillRect(0, h - 9, w, 9);
      x.fillStyle = '#ff7aa8'; for (const hx of [18, w - 18]) { heart(x, hx, h / 2 + 2, 9); x.fill(); }
      const nm = name.toUpperCase(); txt(x, nm, w / 2, h * 0.42, fit(x, nm, w - 74, 34, OSW, '600'), '#2a1a24', OSW, '600');
      txt(x, cost + ' POINTS', w / 2, h * 0.76, 17, '#c8203a', OSW, '500'); noise(x, w, h, 200, 0.05);
    });
    const muralTex = once(() => SS.tex(256, 512, (x, w, h) => { // the arcade's shutter, painted for the festival: the river of stars, a star either side of it, bamboo hung with wishes
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141a46'); g.addColorStop(0.55, '#3a3478'); g.addColorStop(0.85, '#c8708a'); g.addColorStop(1, '#f0a070'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) { const t = Math.random(), sp = (Math.random() + Math.random() - 1) * 34, r = rand(0.6, 2.2); x.fillStyle = `rgba(255,${rand(230, 255) | 0},${rand(200, 255) | 0},${rand(0.25, 0.95)})`; x.fillRect(w * 1.02 - t * w * 1.05 + sp, h * 0.02 + t * h * 0.5 + sp * 0.6, r, r); }
      blot(x, w * 0.5, h * 0.27, 60, '255,255,240', 0.18);
      for (const [sx, sy, rgb] of [[w * 0.74, h * 0.1, '255,170,210'], [w * 0.3, h * 0.4, '160,210,255']]) { blot(x, sx, sy, 26, rgb, 0.9); x.fillStyle = '#fff'; x.beginPath(); x.arc(sx, sy, 4, 0, 7); x.fill(); }
      x.strokeStyle = '#3a7a2a'; x.lineWidth = 9; x.beginPath(); x.moveTo(30, h); x.quadraticCurveTo(24, h * 0.6, 46, h * 0.3); x.stroke();
      x.lineWidth = 2; x.strokeStyle = '#2a5a1e'; for (let y = h * 0.38; y < h; y += 46) { x.beginPath(); x.moveTo(20, y); x.lineTo(40, y); x.stroke(); }
      x.fillStyle = '#4a9a34'; for (let i = 0; i < 26; i++) { x.save(); x.translate(rand(32, 120), rand(h * 0.28, h * 0.75)); x.rotate(rand(-0.8, 0.8)); x.beginPath(); x.ellipse(0, 0, 16, 4, 0, 0, 7); x.fill(); x.restore(); }
      for (let i = 0; i < 12; i++) { const lx = rand(40, 130), ly = rand(h * 0.35, h * 0.72); x.fillStyle = pick(['#ff6a8a', '#ffd040', '#6ac8ff', '#8ae070', '#c08aff', '#ffffff']); x.fillRect(lx, ly, 9, 26); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(lx + 4, ly - 6, 1, 6); }
      vtxt(x, '七夕まつり', w * 0.8, h * 0.42, 34, '#fff2d0', JPM);
      x.fillStyle = 'rgba(20,10,30,0.55)'; x.fillRect(0, h * 0.86, w, 40); txt(x, 'たそがれ商店街', w / 2, h * 0.86 + 20, 28, '#ffe8c8');
      for (let y = 0; y < h; y += 10) { x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(0, y, w, 2); x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(0, y + 3, w, 1); } // the slats
      noise(x, w, h, 1400, 0.08); for (let i = 0; i < 10; i++) blot(x, rand(0, w), rand(h * 0.8, h), rand(10, 30), '90,50,30', 0.25);
    }));
    const worksTex = once(() => SS.tex(192, 256, (x, w, h) => { // 工事中: a worker in a white helmet, bowing; sorry for the trouble
      x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1e4ea8'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
      x.fillStyle = '#d81e1e'; x.fillRect(12, 12, w - 24, 46); txt(x, '工事中', w / 2, 36, 36, '#ffffff');
      x.save(); x.translate(w / 2 + 16, 138);
      x.fillStyle = '#2a4a9a'; x.fillRect(-14, 0, 12, 52); x.fillRect(2, 0, 12, 52);
      x.rotate(-0.95); x.fillStyle = '#3a6ad0'; x.fillRect(-16, -58, 32, 60); x.fillStyle = '#f4c890'; x.beginPath(); x.arc(0, -72, 15, 0, 7); x.fill();
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(0, -76, 17, PI, 0); x.fill(); x.fillRect(-20, -77, 40, 4);
      x.strokeStyle = '#2a8a3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(-5, -84); x.lineTo(5, -84); x.moveTo(0, -89); x.lineTo(0, -79); x.stroke();
      x.fillStyle = '#3a6ad0'; x.fillRect(-6, -50, 10, 40); x.restore();
      txt(x, 'ご迷惑をおかけします', w / 2, h - 44, fit(x, 'ご迷惑をおかけします', w - 30, 17), '#1a1a1a'); txt(x, '通行止め', w / 2, h - 21, 20, '#d81e1e');
      noise(x, w, h, 300, 0.05);
    }));
    const matTex = once(() => SS.tex(192, 112, (x, w, h) => { // the doormat: welcome home
      x.fillStyle = '#8a5a34'; x.fillRect(0, 0, w, h); noise(x, w, h, 2400, 0.25); x.strokeStyle = '#5a3418'; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10);
      txt(x, 'おかえりなさい', w / 2, h * 0.44, fit(x, 'おかえりなさい', w - 40, 24), '#3a1a0c');
      x.fillStyle = '#c8304a'; for (const hx of [w * 0.25, w * 0.5, w * 0.75]) { heart(x, hx, h * 0.76, 7); x.fill(); }
    }));
    const plateTex = once(() => SS.tex(96, 64, (x, w, h) => { x.fillStyle = '#e8e2d8'; x.fillRect(0, 0, w, h); noise(x, w, h, 300, 0.08); x.strokeStyle = '#a89c8c'; x.lineWidth = 3; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#c81e3a'; heart(x, w / 2, h / 2 + 2, 14); x.fill(); })); // the nameplate: no name on it, a heart
    const heartGlassTex = once(() => SS.tex(64, 160, (x, w, h) => { x.fillStyle = '#f8dce8'; x.fillRect(0, 0, w, h); noise(x, w, h, 500, 0.1); x.fillStyle = '#fff6fa'; heart(x, w / 2, h * 0.3, 18); x.fill(); x.strokeStyle = '#e8a0bc'; x.lineWidth = 2; heart(x, w / 2, h * 0.3, 18); x.stroke(); x.fillStyle = 'rgba(232,160,188,0.45)'; for (let y = h * 0.52; y < h - 6; y += 12) x.fillRect(6, y, w - 12, 1.5); }));
    const stopTex = once(() => SS.tex(128, 112, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(2, 4); x.lineTo(w - 2, 4); x.lineTo(w / 2, h - 2); x.closePath(); x.fill(); x.fillStyle = '#d8141e'; x.beginPath(); x.moveTo(12, 10); x.lineTo(w - 12, 10); x.lineTo(w / 2, h - 14); x.closePath(); x.fill(); txt(x, '止まれ', w / 2, 36, 26, '#ffffff'); }));
    const kJamb = (c, r, dc, dr) => { if (tile(c, r) !== 'k') return; face(late, c, r, dc, dr, 0, KH, M.block); box(late, S, 0.08, 0.26, capM, c * S + dc * (S / 2 - 0.11), KH + 0.04, r * S + dr * (S / 2 - 0.11), dc ? PI / 2 : 0, false); };
    const FLAT1 = ['kura', 'station', 'her', 'dagashi'];
    const lintel = (li, c, r, dc, dr) => { // the wall over a doorway, both faces, and under it
      for (const s of [-1, 1]) { const nc = c + s * dc, nr = r + s * dr, inside = lotOf(nc, nr) === li; face(late, c, r, s * dc, s * dr, 2.32, WALL_H, inside ? inWall(li, nc, nr) : lotWall(li), (WALL_H - 2.32) / (inside || FLAT1.includes(LOTS[li][4]) ? WALL_H : 3)); }
      plane(late, S, S, M.soffit, c * S, 2.32, r * S, 0, PI / 2);
    };
    const xChain = (grp, y, z, span, heartLock) => { // two chains across, a padlock where they cross
      for (const s of [-1, 1]) { const b = box(grp, span, 0.035, 0.03, linkM, 0, y, z + s * 0.018, 0, false); b.rotation.z = s * 0.09; }
      if (heartLock) { const hl = new THREE.Mesh(heartGeo(), heartLockM); hl.scale.setScalar(0.085); hl.position.set(0, y - 0.1, z); grp.add(hl); }
      else box(grp, 0.12, 0.15, 0.06, brassM, 0, y - 0.1, z, 0, false);
      const sh = new THREE.Mesh(geo('lockShackle', () => new THREE.TorusGeometry(0.035, 0.009, 6, 12, PI)), M.steel); sh.position.set(0, y - 0.03, z); grp.add(sh);
    };
    const hangSign = (grp, d, y, z, span) => {
      const t = doorSignTex(d.name, d.cost), sm = night(std(0xffffff, t, 0.7, { emissive: 0xffffff, emissiveMap: t }), 0.55, 0.32), bx = -span * 0.26, by = y - 0.3;
      box(grp, 0.64, 0.27, 0.018, M.woodD, bx, by, z, 0, false);
      for (const s of [-1, 1]) plane(grp, 0.6, 0.23, sm, bx, by, z + s * 0.0105, s > 0 ? 0 : PI);
      for (const s of [-1, 1]) stick(grp, M.steel, [bx + s * 0.24, by + 0.135, z], [bx + s * 0.1, y - 0.005, z], 0.004, 0.004, 3);
    };
    const vb = (pos, v, w) => { const o = SS.Audio.bus(pos, w); o.gain.value = v; return o; }; // (sounds are as loud as the game says: quieter far off)
    const BUILD = {
      shutter(m, g, st, out) { // the arcade's gate: a rolling shutter painted for the festival; it rolls up into its box
        const H = 4.6, fr = out > 0 ? 0 : PI;
        box(st, 2.06, 0.46, 0.52, std(0xb8bcc0, null, 0.4, { metalness: 0.5 }), 0, H + 0.23, 0, 0, true);
        for (const s of [-1, 1]) box(st, 0.07, H, 0.14, M.steel, s * 0.965, H / 2, 0, 0, false);
        const cur = new THREE.Group(); cur.position.y = H; g.add(cur);
        const cg = geo('shCurtain', () => new THREE.PlaneGeometry(1.9, 4.6).translate(0, -2.3, 0));
        const a = new THREE.Mesh(cg, std(0xffffff, muralTex(), 0.5, { metalness: 0.25 })); a.position.z = out * 0.008; a.rotation.y = fr; a.castShadow = a.receiveShadow = true; cur.add(a);
        const b = new THREE.Mesh(cg, shutters[1]); b.position.z = -out * 0.008; b.rotation.y = fr + PI; b.receiveShadow = true; cur.add(b);
        const bar = box(g, 1.92, 0.07, 0.07, std(0x6a6e72, null, 0.4, { metalness: 0.6 }), 0, 0.035, 0, 0, true);
        m.dur = 2.4; m.chainY = 1.15; m.chainZ = out * 0.12;
        m.anim = (e) => { const k = Math.max(0.03, 1 - e); cur.scale.y = k; bar.position.y = H - H * k + 0.035; };
        m.sound = (pos, v) => { const A = SS.Audio, o = vb(pos, v, 0.18); for (let i = 0; i < 18; i++) A.clack(i * 0.12 + rand(0, 0.03), 0.045, o, rand(650, 1100)); A.burst(0, 2.3, 0.04, o, { color: 'pink', type: 'bandpass', f0: 500, f1: 1300, q: 0.6, atk: 0.15 }); };
      },
      accordion(m, g, st, out) { // an accordion gate across the lane: it folds up against its post
        const aM = std(0x8a9098, null, 0.45, { metalness: 0.6 }), H = 1.7, n = 9, L0 = 1.74, cw = L0 / n;
        box(st, 0.1, H + 0.1, 0.1, aM, -0.93, (H + 0.1) / 2, 0, 0, true); box(st, 0.16, 0.04, 0.16, aM, -0.93, H + 0.12, 0, 0, false);
        const pt = signTex('私道', '通り抜けご遠慮ください', { w: 128, h: 96, bg: '#f4f4f0', ink: '#c81e1e', ink2: '#1a1a1a', rim: '#1a1a1a' });
        plane(st, 0.28, 0.21, std(0xffffff, pt, 0.6), -0.93, 1.35, out * 0.056, out > 0 ? 0 : PI);
        const acc = new THREE.Group(); acc.position.set(-0.88, 0, 0); g.add(acc);
        for (let i = 0; i < n; i++) { const x0 = i * cw, x1 = x0 + cw; stick(acc, aM, [x0, 0.12, 0], [x1, H, 0], 0.011, 0.011, 4); stick(acc, aM, [x0, H, 0], [x1, 0.12, 0], 0.011, 0.011, 4); }
        for (const y of [0.12, H]) stick(acc, aM, [0, y, 0], [L0, y, 0], 0.012, 0.012, 4);
        localMerge(acc);
        const post = new THREE.Group(); post.position.set(-0.88 + L0, 0, 0); g.add(post);
        box(post, 0.07, H + 0.06, 0.07, aM, 0, (H + 0.06) / 2, 0, 0, true); box(post, 0.035, 0.26, 0.05, M.black, 0, 1.0, out * 0.06, 0, false);
        localMerge(post);
        m.dur = 1.5; m.chainY = 1.05; m.chainZ = out * 0.08;
        m.anim = (e) => { const k = 1 - 0.86 * e; acc.scale.x = k; post.position.x = -0.88 + L0 * k; };
        m.sound = (pos, v) => { const A = SS.Audio, o = vb(pos, v, 0.12); for (let i = 0; i < 11; i++) A.clink(i * 0.1 + rand(0, 0.04), 0.03, o, rand(2300, 3300), 0.05); };
      },
      ticket(m, g, st, out) { // the automatic ticket gates: two cabinets, and flaps that stay shut till you pay
        const cabM = std(0xe8e6e2, null, 0.35), topM = std(0x2a2e34, null, 0.4), flapM = std(0xe8642a, null, 0.5), readM = night(std(0x0a1a3a, null, 0.3, { emissive: 0x3aa8ff }), 1.2, 0.6), fr = out > 0 ? 0 : PI;
        const ind = new THREE.MeshStandardMaterial({ color: 0x2a0606, roughness: 0.3, emissive: new THREE.Color(0xff2a20), emissiveIntensity: 1.3 });
        for (const s of [-1, 1]) {
          const x = s * 0.8;
          box(st, 0.36, 0.95, 1.7, cabM, x, 0.475, 0, 0, true); box(st, 0.4, 0.05, 1.74, topM, x, 0.975, 0, 0, false);
          box(st, 0.24, 0.02, 0.24, readM, x, 1.005, out * 0.55, 0, false); box(st, 0.18, 0.02, 0.035, M.black, x, 1.005, out * 0.2, 0, false);
          const sp = new THREE.Mesh(geo('tgInd', () => new THREE.PlaneGeometry(0.16, 0.11)), ind); sp.position.set(x, 0.82, out * 0.852); sp.rotation.y = fr; st.add(sp);
        }
        const gs = signTex('改札口', 'TICKET GATES  ·  PLATFORM 1', { w: 512, h: 112, bg: '#1e3a6a', ink: '#ffffff', ink2: '#c8d8f0', rim: '#1e3a6a' });
        plane(st, 1.5, 0.33, night(std(0xffffff, gs, 0.6, { emissive: 0xffffff, emissiveMap: gs }), 0.6, 0.3), 0, 2.72, out * 1.025, fr);
        const flaps = [];
        for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 0.62, 0.62, 0); g.add(f); box(f, 0.6, 0.36, 0.035, flapM, -s * 0.3, 0, 0, 0, true); flaps.push(f); }
        m.ind = ind; m.dur = 0.5; m.chainY = 1.22; m.chainZ = out * 0.93; m.span = 1.3;
        m.anim = (e) => { for (const f of flaps) f.scale.x = Math.max(0.02, 1 - e); };
        m.sound = (pos, v) => { const A = SS.Audio; A.tone(1319, 0.16, 'sine', 0.07 * v, null, 0.05, pos); A.tone(1047, 0.34, 'sine', 0.07 * v, null, 0.24, pos); }; // ピンポン
      },
      bamboo(m, g, st, out) { // a garden gate of woven bamboo under a little roof: the two leaves swing away from you
        const postM = std(0x6a4a2e, null, 0.8), sw = -out, leaves = [];
        for (const s of [-1, 1]) cyl(st, 0.075, 0.085, 2.55, postM, s * 1.0, 1.275, 0, 8, true);
        box(st, 2.3, 0.1, 0.12, postM, 0, 2.42, 0, 0, true);
        const rf = new THREE.Mesh(geo('bbRoof', () => roofGeo(2.8, 0.95, 0.32, 'gable')), std(0xffffff, ROOF[2](), 0.65, { side: THREE.DoubleSide })); rf.position.y = 2.47; rf.castShadow = true; st.add(rf);
        const clip = (k, sg) => { const yA = 0.2 + (0.05 - k) / sg, yB = 0.2 + (0.85 - k) / sg, y0 = Math.max(0.2, Math.min(yA, yB)), y1 = Math.min(1.55, Math.max(yA, yB)); return y1 - y0 < 0.05 ? null : [k + sg * (y0 - 0.2), y0, k + sg * (y1 - 0.2), y1]; };
        for (const s of [-1, 1]) {
          const lf = new THREE.Group(); lf.position.set(s * 0.93, 0, 0); g.add(lf); const dx = -s;
          for (const y of [0.18, 0.9, 1.57]) stick(lf, bambooM, [0, y, 0], [dx * 0.9, y, 0], 0.02, 0.02, 6);
          for (const x of [0.03, 0.88]) stick(lf, bambooDkM, [dx * x, 0.06, 0], [dx * x, 1.64, 0], 0.024, 0.024, 6);
          for (const sg of [-1, 1]) for (let k = -1.5; k <= 2.4; k += 0.19) { const l = clip(k, sg); if (l) stick(lf, bambooM, [dx * l[0], l[1], 0.012 * sg], [dx * l[2], l[3], 0.012 * sg], 0.008, 0.008, 4); }
          localMerge(lf); leaves.push([lf, s]);
        }
        m.dur = 1.3; m.chainY = 1.0; m.chainZ = out * 0.06;
        m.anim = (e) => { for (const [lf, s] of leaves) lf.rotation.y = s * sw * 1.45 * e; };
        m.sound = (pos, v) => { const A = SS.Audio; A.noise(0.45, 0.035 * v, 420, 'bandpass', 0, pos, 5, 260); A.noise(0.4, 0.03 * v, 380, 'bandpass', 0.5, pos, 5, 300); };
      },
      works(m, g, st, out) { // the lane is shut for works: a folding barrier, a board with a worker bowing, cones, an amber lamp
        const yel = std(0xf0c418, null, 0.6), blk = std(0x1a1a1a, null, 0.6), n = 8, L0 = 1.86, cw = L0 / n, jz = out * 0.3;
        box(st, 0.06, 1.15, 0.06, yel, -0.95, 0.575, jz, 0, true);
        const jab = new THREE.Group(); jab.position.set(-0.93, 0, jz); g.add(jab);
        for (let i = 0; i < n; i++) { const x0 = i * cw, x1 = x0 + cw; stick(jab, i % 2 ? blk : yel, [x0, 0.25, 0], [x1, 1.05, 0], 0.016, 0.016, 4); stick(jab, i % 2 ? yel : blk, [x0, 1.05, 0], [x1, 0.25, 0], 0.016, 0.016, 4); }
        localMerge(jab);
        const endP = new THREE.Group(); endP.position.set(-0.93 + L0, 0, jz); g.add(endP); box(endP, 0.06, 1.15, 0.06, yel, 0, 0.575, 0, 0, true); localMerge(endP);
        const bd = new THREE.Group(); bd.position.set(0.3, 0, -out * 0.25); bd.rotation.order = 'YXZ'; bd.rotation.y = out > 0 ? 0 : PI; g.add(bd); // (it falls flat on its back)
        box(bd, 0.5, 0.1, 0.42, std(0x2a2a2a, null, 0.8), 0, 0.05, 0.19, 0, false);
        box(bd, 0.86, 1.2, 0.03, M.white, 0, 0.75, 0.19, 0, true); plane(bd, 0.8, 1.12, std(0xffffff, worksTex(), 0.6), 0, 0.75, 0.206);
        const amber = new THREE.MeshStandardMaterial({ color: 0x5a3000, roughness: 0.4, emissive: new THREE.Color(0xffa020), emissiveIntensity: 1.5 });
        const am = new THREE.Mesh(geo('ambLamp', () => new THREE.SphereGeometry(0.06, 10, 8)), amber); am.position.set(0, 1.42, 0.19); bd.add(am);
        localMerge(bd);
        const cones = [];
        for (const [cx, cz, ry] of [[-0.55, -out * 0.55, 0.4], [0.72, out * 0.02, 2.2], [-0.1, -out * 0.78, 4.1]]) {
          const cg = new THREE.Group(); cg.position.set(cx - 0.15, 0, cz); cg.rotation.y = ry; g.add(cg); // (turned about the edge of its foot, so it tips over onto its side)
          box(cg, 0.34, 0.04, 0.34, std(0x2a2a2a, null, 0.8), 0.15, 0.02, 0, 0, false);
          const co = new THREE.Mesh(geo('cone', () => new THREE.ConeGeometry(0.15, 0.62, 14).translate(0, 0.33, 0)), std(0xff5a10, null, 0.6)); co.position.x = 0.15; co.castShadow = true; cg.add(co);
          cyl(cg, 0.085, 0.1, 0.1, std(0xf4f4f0, null, 0.3), 0.15, 0.36, 0, 14, false);
          localMerge(cg); cones.push(cg);
        }
        m.amber = amber; m.dur = 1.6; m.chainY = 0.95; m.chainZ = out * 0.38;
        m.anim = (e) => { const k = 1 - 0.82 * e; jab.scale.x = k; endP.position.x = -0.93 + L0 * k; bd.rotation.x = -1.48 * Math.min(1, e * 1.25); cones.forEach((cg, i) => { cg.rotation.z = 1.45 * Math.min(1, Math.max(0, e * 1.6 - i * 0.2)); }); };
        m.sound = (pos, v) => { const A = SS.Audio, o = vb(pos, v, 0.12); A.thump(0.55, 0.3, o, 110); A.burst(0.55, 0.2, 0.12, o, { color: 'pink', type: 'lowpass', f0: 900 }); for (let i = 0; i < 3; i++) A.thump(0.3 + i * 0.22, 0.12, o, 220); for (let i = 0; i < 8; i++) A.clink(i * 0.09, 0.025, o, rand(1800, 2600), 0.04); };
      },
      lattice(m, g, st, out) { // an old wooden lattice door into Hanazono, under a little tiled eave: the two leaves slide into the walls
        const fr = std(0x3a2416, null, 0.7), barM = std(0x5a3a22, null, 0.7), panM = std(0x4a2e1c, null, 0.75), leaves = [];
        box(st, 2.2, 0.18, 0.26, fr, 0, 2.4, 0, 0, true);
        const rf = new THREE.Mesh(geo('ltRoof', () => roofGeo(2.6, 0.8, 0.22, 'gable')), std(0xffffff, ROOF[0](), 0.65, { side: THREE.DoubleSide })); rf.position.y = 2.49; rf.castShadow = true; st.add(rf);
        const np = signTex('花園町', null, { w: 128, h: 48, bg: '#ece0c4', ink: '#2a1a10', rim: '#3a2416', font: JPM });
        plane(st, 0.5, 0.19, std(0xffffff, np, 0.7), 0, 2.4, out * 0.135, out > 0 ? 0 : PI);
        for (const s of [-1, 1]) {
          const lf = new THREE.Group(); lf.position.set(s * 0.47, 0, s * 0.028); g.add(lf);
          for (const x of [-0.445, 0.445]) box(lf, 0.05, 2.28, 0.05, fr, x, 1.14, 0, 0, false);
          for (const y of [0.04, 0.62, 2.25]) box(lf, 0.94, 0.06, 0.05, fr, 0, y, 0, 0, false);
          box(lf, 0.86, 0.56, 0.025, panM, 0, 0.33, 0, 0, false);
          for (let x = -0.39; x <= 0.391; x += 0.065) box(lf, 0.022, 1.6, 0.03, barM, x, 1.43, 0, 0, false);
          box(lf, 0.86, 0.035, 0.035, barM, 0, 1.45, 0, 0, false);
          localMerge(lf); leaves.push([lf, s]);
        }
        m.dur = 1.2; m.chainY = 1.1; m.chainZ = out * 0.11;
        m.anim = (e) => { for (const [lf, s] of leaves) lf.position.x = s * (0.47 + 1.0 * e); };
        m.sound = (pos, v) => { const A = SS.Audio, o = vb(pos, v, 0.1); A.burst(0, 1.0, 0.06, o, { color: 'brown', type: 'lowpass', f0: 420, q: 0.7, atk: 0.06 }); A.thump(1.05, 0.12, o, 160); };
      },
      pipe(m, g, st, out) { // a pipe gate in the wall by the footpath crossing, 止まれ on it: the leaves swing away from you
        const gal = std(0xb8bcc0, null, 0.4, { metalness: 0.7 }), sw = -out, leaves = [];
        for (const s of [-1, 1]) { box(st, 0.1, 1.5, 0.1, gal, s * 0.97, 0.75, 0, 0, true); box(st, 0.14, 0.03, 0.14, gal, s * 0.97, 1.515, 0, 0, false); }
        for (const s of [-1, 1]) {
          const lf = new THREE.Group(); lf.position.set(s * 0.91, 0, 0); g.add(lf); const dx = -s;
          for (const y of [0.15, 1.25]) stick(lf, gal, [0, y, 0], [dx * 0.88, y, 0], 0.022, 0.022, 8);
          for (const x of [0.02, 0.88]) stick(lf, gal, [dx * x, 0.15, 0], [dx * x, 1.25, 0], 0.022, 0.022, 8);
          for (let x = 0.15; x < 0.85; x += 0.14) stick(lf, gal, [dx * x, 0.15, 0], [dx * x, 1.25, 0], 0.01, 0.01, 6);
          if (s > 0) plane(lf, 0.46, 0.4, std(0xffffff, stopTex(), 0.6, { alphaTest: 0.5 }), -0.45, 0.85, out * 0.03, out > 0 ? 0 : PI);
          localMerge(lf); leaves.push([lf, s]);
        }
        m.dur = 1.2; m.chainY = 0.7; m.chainZ = out * 0.05;
        m.anim = (e) => { for (const [lf, s] of leaves) lf.rotation.y = s * sw * 1.5 * e; };
        m.sound = (pos, v) => { const A = SS.Audio, o = vb(pos, v, 0.1); A.clink(0, 0.06, o, 1800, 0.12); A.clink(0.9, 0.05, o, 1500, 0.15); };
      },
      pink(m, g, st, out) { // her front door: pink, a heart in the glass, a wreath, a little side door; a camera watching the step
        const pinkM = std(0xf48ab0, null, 0.45), frM = std(0xfff0f4, null, 0.5), zd = out * 0.55, fr = out > 0 ? 0 : PI;
        box(st, 2.0, 0.12, 0.16, frM, 0, 2.24, zd, 0, false);
        for (const s of [-1, 1]) box(st, 0.08, 2.24, 0.16, frM, s * 0.96, 1.12, zd, 0, false);
        box(st, 2.0, 0.05, 0.34, std(0xd8d0d0, null, 0.7), 0, 0.025, zd, 0, false);
        box(st, 2.4, 0.08, 0.9, frM, 0, 2.62, out * 1.44, 0, true); // the canopy over the step
        for (const s of [-1, 1]) stick(st, M.steel, [s * 1.1, 2.6, out * 1.86], [s * 1.1, 3.05, out * 1.02], 0.012, 0.012, 4);
        plane(st, 0.3, 0.2, std(0xffffff, plateTex(), 0.6), -1.42, 1.62, out * 1.012, fr);
        const dm = plane(st, 0.92, 0.56, std(0xffffff, matTex(), 0.95), 0, 0.012, out * 1.4, out < 0 ? PI : 0, -PI / 2); dm.rotation.order = 'YXZ';
        box(st, 0.12, 0.16, 0.03, M.white, -1.25, 2.1, out * 1.015, 0, false); // the lamp's backplate
        const cam = new THREE.Group(); cam.position.set(1.32, 2.95, out * 1.08); cam.rotation.y = fr; st.add(cam);
        box(cam, 0.06, 0.1, 0.06, M.white, 0, 0.05, -0.04, 0, false);
        const cb = box(cam, 0.12, 0.1, 0.24, M.white, 0, -0.02, 0.08, 0, false); cb.rotation.x = 0.45;
        const lens = cyl(cam, 0.035, 0.035, 0.03, M.black, 0, -0.08, 0.19, 10, false); lens.rotation.x = PI / 2 + 0.45;
        const led = ball(g, 0.014, std(0x400000, null, 0.4, { emissive: 0xff1010, emissiveIntensity: 2 }), 1.32, 3.03, out * 1.18, 1, 1, 1, 6); led.castShadow = false;
        const main = new THREE.Group(); main.position.set(0.92, 0, zd); g.add(main);
        box(main, 1.22, 2.14, 0.06, pinkM, -0.61, 1.09, 0, 0, true);
        for (const y of [0.55, 1.05]) box(main, 0.9, 0.36, 0.02, std(0xf8a0c0, null, 0.45), -0.61, y, out * 0.035, 0, false);
        const hw = new THREE.Mesh(heartGeo(), night(std(0xffe0ee, null, 0.15, { emissive: 0xffa0c8 }), 0.9, 0.25)); hw.scale.set(0.15, 0.15, 0.06); hw.position.set(-0.61, 1.8, 0); main.add(hw);
        box(main, 0.05, 0.14, 0.05, brassM, -1.1, 1.02, out * 0.05, 0, false); box(main, 0.17, 0.028, 0.03, brassM, -1.03, 1.08, out * 0.085, 0, false); // the lever
        const wr = new THREE.Mesh(geo('wreath', () => new THREE.TorusGeometry(0.16, 0.04, 8, 24)), std(0x3a6a3a, null, 0.8)); wr.position.set(-0.61, 1.4, out * 0.07); main.add(wr);
        for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ball(main, 0.028, i % 3 ? M.pink : M.red, -0.61 + Math.cos(a) * 0.16, 1.4 + Math.sin(a) * 0.16, out * 0.1, 1, 1, 1, 6); }
        for (const s of [-1, 1]) { const b = box(main, 0.1, 0.06, 0.02, M.pink, -0.61 + s * 0.06, 1.24, out * 0.11, 0, false); b.rotation.z = s * 0.4; }
        localMerge(main);
        const child = new THREE.Group(); child.position.set(-0.92, 0, zd); g.add(child);
        box(child, 0.6, 2.14, 0.06, pinkM, 0.3, 1.09, 0, 0, true);
        const hg = heartGlassTex(); plane(child, 0.38, 1.3, night(std(0xffffff, hg, 0.2, { emissive: 0xffc0dc, emissiveMap: hg }), 0.8, 0.2), 0.3, 1.3, out * 0.032, fr); plane(child, 0.38, 1.3, std(0xffffff, hg, 0.2), 0.3, 1.3, -out * 0.032, fr + PI);
        localMerge(child);
        const p = W3(g, -1.25, 2.1, out * 1.09); lampAt(p.x, p.y, p.z, 0xffc8dc, 'wall', 7, 1.0, 0.6, 0.6, 1.1); // the light by her door
        m.led = led; m.heart = true; m.dur = 1.5; m.chainY = 1.1; m.chainZ = out * 0.72;
        m.anim = (e) => { main.rotation.y = -out * 1.6 * e; child.rotation.y = out * 1.6 * e; };
        m.sound = (pos, v) => { const A = SS.Audio; [88, 84, 81].forEach((n, i) => A.tone(440 * Math.pow(2, (n - 69) / 12), 0.6, 'sine', 0.035 * v, null, 0.2 + i * 0.24, pos)); };
      },
    };
    for (const d of game.doors) {
      const c = d.c, r = d.r, ns = open(c, r - 1) || open(c, r + 1);
      const dc = ns ? 0 : open(c + 1, r) ? 1 : -1, dr = ns ? (open(c, r + 1) ? 1 : -1) : 0;
      const kind = DOORK[d.name] || 'lattice', out = OUT[d.name] || 1;
      const g = new THREE.Group(); g.position.set(c * S, 0, r * S); g.rotation.y = Math.atan2(dc, dr); g.userData.noCollide = true; dyn.add(g); g.updateMatrixWorld(true);
      const st = new THREE.Group(), chain = new THREE.Group(); g.add(st); g.add(chain);
      const m = { kind, t: -1, dur: 1.2, chain, chainY: 1.1, chainZ: 0, span: 1.9, heart: false, anim: () => {}, sound: null };
      const px = Math.abs(dr), pz = Math.abs(dc);
      for (const s of [-1, 1]) kJamb(c + s * px, r + s * pz, -s * px, -s * pz); // the ends of a block wall
      const li = lotOf(c, r); if (li >= 0) lintel(li, c, r, dc, dr);  // the wall over a building's doorway
      BUILD[kind](m, g, st, out);
      xChain(chain, m.chainY, m.chainZ, m.span, m.heart); hangSign(chain, d, m.chainY, m.chainZ, m.span);
      localMerge(st); localMerge(chain); // (a door is a dozen draws, not a hundred)
      doorMesh[d.i] = m;
    }
    const dropMerged = (grp, at) => { // a merged part keeps its origin where it was merged (on the floor under the door) and would think it had already landed: each piece falls from its own middle
      if (!SS.WorldFx || !grp.visible) return;
      grp.updateWorldMatrix(true, true);
      const tmp = new THREE.Group(), made = [], ctr = new THREE.Vector3(), junk = new THREE.Vector3();
      grp.traverse((c) => {
        if (!c.isMesh || c.isInstancedMesh || !c.visible) return;
        const gm = c.geometry; if (!gm.boundingBox) gm.computeBoundingBox(); gm.boundingBox.getCenter(ctr);
        const ng = gm.clone().translate(-ctr.x, -ctr.y, -ctr.z), p = new THREE.Mesh(ng, c.material); made.push(ng);
        c.matrixWorld.decompose(junk, p.quaternion, p.scale); p.position.copy(ctr).applyMatrix4(c.matrixWorld); tmp.add(p);
      });
      SS.WorldFx.drop(game, [tmp], at);
      SS.WorldFx.add(game, { dur: 4.7, tick() {}, done() { for (const ng of made) ng.dispose(); } }); // (the copies are gone by then)
    };
    T.openDoor = (d) => {
      const m = doorMesh[d.i]; if (!m) return; m.t = 0;
      dropMerged(m.chain, { x: d.c * S, z: d.r * S }); m.chain.visible = false;
      if (m.ind) { m.ind.emissive.setHex(0x20f070); m.ind.color.setHex(0x042a10); } // the gate's screen goes green
      const A = SS.Audio; if (m.sound && A && A.ctx) try { const pos = { x: d.c * S, y: 1.2, z: d.r * S }; m.sound(pos, A.farVol(pos, 5, 40)); } catch (err) { /* (a sound is never worth a crash) */ }
    };

    // ---------- the back wall of her room: sealed, and on her side a heart made of his photographs ----------
    const secretMesh = {};
    const secCrackTex = once(() => SS.tex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.lineCap = 'round'; for (let i = 0; i < 14; i++) { let px = w / 2 + rand(-24, 24), py = h * 0.55 + rand(-24, 24), a = rand(0, TAU); x.strokeStyle = `rgba(70,30,40,${rand(0.5, 0.9)})`; x.lineWidth = rand(0.8, 2.6); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 8; k++) { a += rand(-0.7, 0.7); px += Math.cos(a) * rand(5, 13); py += Math.sin(a) * rand(5, 13); x.lineTo(px, py); } x.stroke(); } blot(x, w / 2, h * 0.55, 34, '70,30,40', 0.25); }));
    for (const s of game.secrets) {
      const x = s.c * S, z = s.r * S, grp = new THREE.Group(); grp.userData.noCollide = true; dyn.add(grp);
      const wall = new THREE.Mesh(geo('secBox', () => new THREE.BoxGeometry(S - 0.02, WALL_H - 0.02, S - 0.004)), std(0xffffff, IN.pink(), 0.85)); wall.position.set(x, WALL_H / 2 - 0.01, z); wall.castShadow = wall.receiveShadow = true; grp.add(wall);
      const om = new THREE.MeshStandardMaterial({ map: secCrackTex(), transparent: true, opacity: 0, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
      for (const sd of [-1, 1]) plane(grp, S - 0.04, WALL_H - 0.04, om, x, WALL_H / 2, z + sd * (S / 2 + 0.004), sd > 0 ? 0 : PI);
      const fz = z - S / 2 - 0.012, cy = 1.95, photos = [], sp = [];
      for (let i = 0; i < 22; i++) { // round the edge of a heart; red string from his school photo in the middle out to every one
        const t = (i / 22) * TAU, hx = 16 * Math.pow(Math.sin(t), 3), hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t), p = new THREE.Mesh(PH(i % 8), phM);
        p.position.set(x + hx * 0.046, cy + hy * 0.046, fz - (i % 2) * 0.002); p.rotation.set(0, PI, rand(-0.3, 0.3)); p.scale.setScalar(rand(0.8, 1.0)); grp.add(p); photos.push(p);
        sp.push(x, cy - 0.25, fz - 0.006, p.position.x, p.position.y + 0.06, fz - 0.006);
      }
      photos.push(plane(grp, 0.28, 0.37, std(0xffffff, portraitTex(), 0.6), x, cy - 0.28, fz - 0.004, PI));
      const str = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)), new THREE.LineBasicMaterial({ color: 0xc8101a })); str.frustumCulled = false; grp.add(str);
      secretMesh[s.i] = { grp, om, photos };
    }
    T.crackSecret = (s, point, normal) => {
      if (fx.dirtBurst) fx.dirtBurst(point.clone().addScaledVector(normal, 0.05), 8);
      const sm = secretMesh[s.i]; if (!sm) return;
      sm.om.opacity = Math.min(1, 0.15 + 0.85 * (1 - Math.max(0, s.hp) / 450));
      const loose = sm.photos.filter((p) => p.visible);
      if (loose.length > 1 && Math.random() < 0.45) { const p = loose[Math.floor(Math.random() * (loose.length - 1))]; if (SS.WorldFx) SS.WorldFx.drop(game, [p], null); p.visible = false; } // a photograph shakes loose (his school photo stays to the end)
    };
    T.breakSecret = (s) => {
      const sm = secretMesh[s.i]; if (!sm) return; dyn.remove(sm.grp);
      const x = s.c * S, z = s.r * S, p = new V3(x, 1.2, z);
      if (fx.dirtBurst) { fx.dirtBurst(p, 40); fx.dirtBurst(p.clone().setY(0.3), 30); }
      const rubble = new THREE.Group(); rubble.userData.noCollide = true; dyn.add(rubble);
      const chunkM = std(0xf0c8d0, null, 0.9);
      for (let i = 0; i < 16; i++) { const b = box(rubble, rand(0.12, 0.34), rand(0.08, 0.2), rand(0.12, 0.34), chunkM, x + rand(-0.9, 0.9), rand(0.04, 0.1), z + rand(-1.3, 0.9), rand(0, 3)); b.rotation.x = rand(0, 0.7); }
      for (let i = 0; i < 16; i++) { const q = new THREE.Mesh(PH(i % 8), phM); q.position.set(x + rand(-1.3, 1.3), 0.013 + i * 0.0007, z + rand(-1.9, 1.5)); q.rotation.set(-PI / 2, 0, rand(0, TAU)); q.receiveShadow = true; rubble.add(q); }
      if (T.shrineLamp) T.shrineLamp.on = -1; // the candles in there were lit all along
      const A = SS.Audio; if (A && A.ctx) { const pos = { x, y: 1.2, z: z + 2.5 }, vv = A.farVol(pos, 5, 30); [76, 79, 83, 81, 79, 76, 74, 76, 71].forEach((n, i) => A.tone(440 * Math.pow(2, (n - 69) / 12), 0.6, 'sine', 0.04 * vv, null, 0.8 + i * 0.36, pos)); } // a music box starts to play in there
    };
    if (T.shrineLamp) T.shrineLamp.on = 9; // (sealed in till then)

    // ---------- the sun going down in the west-north-west over the river; later the moon, low in the south-east ----------
    const SUN_AZ = Math.atan2(-0.4, -0.86), MOON_AZ = Math.atan2(0.55, 0.45), ctr = new V3(W / 2, 0, D / 2); // (js/skies.js puts them in the same places)
    const sun = new THREE.DirectionalLight(0xffc890, 1.25);
    sun.castShadow = SS.settings().shadows;
    { const sh = sun.shadow; sh.mapSize.setScalar(Math.min(2048, SS.qual().shadowSize * 2)); sh.bias = -0.0006; sh.normalBias = 0.035; Object.assign(sh.camera, { left: -82, right: 82, top: 82, bottom: -82, near: 1, far: 340 }); sh.camera.updateProjectionMatrix(); }
    sun.target.position.copy(ctr); sc.add(sun, sun.target); game.sunLight = sun;
    // the evening, key by key as the waves go by: golden hour, the sun on the river, sunset, the blue hour, night, the Milky Way
    // dusk, sun, its colour, ambient, sky light, fog, fog far, sky tint, sunset glow, stars, clouds lit/dark, sun-or-moon glow, its el, shown, moon?, light el, moonlight?, night, water colour, water, glitter, milky way, headlight
    const HC = (h) => new THREE.Color(h);
    const KEYS = [
      [0,    1.25, 0xffc890, 0.95, 0xffd8c0, 0xe8b494, 220, 0xffffff, 0.45, 0,    0xffd0a0, 0xb08a8a, 0xffc070, 0.24,  1, 0, 0.24,  0, 0,    0xff9a60, 0.55, 0.9,  0,    0],
      [0.22, 1.05, 0xffa060, 0.82, 0xffb8a0, 0xe8987a, 200, 0xffe8dc, 0.85, 0,    0xffb070, 0x9a6a7a, 0xff9040, 0.12,  1, 0, 0.12,  0, 0.2,  0xff8050, 0.6,  0.85, 0,    0.04],
      [0.42, 0.6,  0xff6a40, 0.64, 0xd08a9a, 0xc0707a, 175, 0xf0b8b8, 1.15, 0.05, 0xff8860, 0x6a4a6a, 0xff6030, 0.02,  1, 0, 0.03,  0, 0.55, 0xe06a5a, 0.5,  0.55, 0,    0.12],
      [0.5,  0.08, 0xc06a80, 0.55, 0x9a7aa8, 0x7a5070, 160, 0xc0a0c0, 0.95, 0.15, 0xe08a8a, 0x4a3a5a, 0xff5030, -0.04, 0, 0, -0.04, 0, 0.7,  0x9a6a90, 0.38, 0.1,  0.05, 0.2],
      [0.6,  0.2,  0x8a98d8, 0.47, 0x6a74b8, 0x3e3c6e, 150, 0x8a8ac8, 0.5,  0.35, 0xc08aa0, 0x3a3458, 0xff5030, -0.08, 0, 0, 0.2,   1, 0.85, 0x6a6aa8, 0.3,  0,    0.18, 0.26],
      [0.72, 0.22, 0x9aa8e0, 0.42, 0x546098, 0x22264a, 140, 0x56609a, 0,    0.6,  0x7a7aa0, 0x22223e, 0xc8d8ff, -0.15, 0, 0, 0.26,  1, 0.95, 0x4a5490, 0.25, 0,    0.4,  0.3],
      [0.8,  0.23, 0x9ab0e8, 0.41, 0x4c5a98, 0x1a1e3a, 137, 0x404a78, 0,    0.78, 0x606a8e, 0x1c2038, 0xc8d8ff, 0.22,  0, 1, 0.3,   1, 1,    0x3e4c84, 0.23, 0,    0.6,  0.32],
      [0.9,  0.24, 0x9ab0e8, 0.39, 0x4a5898, 0x12162e, 132, 0x323c68, 0,    0.92, 0x505a80, 0x161a30, 0xd0dcff, 0.32,  1, 1, 0.36,  1, 1,    0x38487e, 0.21, 0,    0.85, 0.32],
      [1,    0.24, 0x9ab0e8, 0.38, 0x4a5698, 0x0e1228, 130, 0x2a3460, 0,    1,    0x4a5478, 0x12162a, 0xd8e4ff, 0.4,   1, 1, 0.4,   1, 1,    0x34447a, 0.2,  0,    1,    0.32],
    ].map((k) => k.map((v, i) => ([2, 4, 5, 7, 10, 11, 12, 19].includes(i) ? HC(v) : v)));
    const DN = { d: 0, force: null, said: -1, cols: {} }, lerpC = (k, a, b, f) => (DN.cols[k] || (DN.cols[k] = new THREE.Color())).copy(a).lerp(b, f);
    const lightDir = new V3(), G0 = HC(0x4a3428), G1 = HC(0x0c0e16);
    T.hemiCol = new THREE.Color(0xffd8c0); T.dayAmb = 1; T.dusk = 0; T.night = 0;
    const duskStep = (dt) => {
      const target = DN.force !== null ? DN.force : Math.min(1, Math.max(0, ((game.wave || 0) - 1) / 11)); // the waves bring the night on
      const step = DN.force !== null ? 1 : dt * 0.0045;
      DN.d += Math.max(-step, Math.min(step, target - DN.d));
      const d = DN.d; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= d) i++;
      const a = KEYS[i], b = KEYS[i + 1], f0 = Math.min(1, Math.max(0, (d - a[0]) / Math.max(1e-6, b[0] - a[0]))), f = f0 * f0 * (3 - 2 * f0), L = (j) => a[j] + (b[j] - a[j]) * f;
      sun.intensity = L(1); sun.color.copy(lerpC('sun', a[2], b[2], f));
      const lm = a[17] === b[17] ? a[17] : b[17], lel = Math.max(0.02, L(16)), laz = lm ? MOON_AZ : SUN_AZ;
      lightDir.set(Math.cos(lel) * Math.cos(laz), Math.sin(lel), Math.cos(lel) * Math.sin(laz)); sun.position.copy(lightDir).multiplyScalar(150).add(ctr);
      T.dayAmb = L(3); T.hemiCol.copy(lerpC('hemi', a[4], b[4], f)); T.night = L(18); T.dusk = d;
      if (game.hemi) game.hemi.groundColor.copy(G0).lerp(G1, T.night);
      const fog = sc.fog; if (fog) { fog.color.copy(lerpC('fog', a[5], b[5], f)); fog.far = L(6); fog.near = Math.min(40, fog.far * 0.2); if (sc.background && sc.background.isColor) sc.background.copy(fog.color); }
      const sky = game.sky; if (sky && sky.set) {
        sky.set('uTint', lerpC('tint', a[7], b[7], f)); sky.set('uDusk', L(8)); sky.set('uStars', L(9));
        sky.set('uCloudLit', lerpC('cl', a[10], b[10], f)); sky.set('uCloudDark', lerpC('cd', a[11], b[11], f)); sky.set('uBodyGlow', lerpC('glow', a[12], b[12], f));
        const bm = a[15] === b[15] ? a[15] : b[15]; if (sky.dir) sky.set('uBodyDir', sky.dir(bm ? MOON_AZ : SUN_AZ, L(13))); sky.set('uBodyVis', L(14));
        if (sky.mats && sky.mats[0] && sky.mats[0].uniforms.uMilky) sky.set('uMilky', L(22));
        sky.set('uCover', 0.42 + 0.36 * L(22)); sky.set('uCloudAmt', 0.95 - 0.4 * L(22)); // the clouds clear off for the stars
      }
      riverM.emissive.copy(lerpC('wc', a[19], b[19], f)); riverM.emissiveIntensity = L(20); canalM.emissive.copy(riverM.emissive).lerp(CANAL_SKY, 0.5 - 0.3 * T.night); canalM.emissiveIntensity = L(20) * 0.5;
      glitter.material.opacity = L(21); glitter.visible = L(21) > 0.01;
      for (const [mm, k, fl] of nightMats) mm.emissiveIntensity = k * (fl + (1 - fl) * T.night);
      beam.material.opacity = L(23);
      const lv = d >= 0.9 ? 3 : d >= 0.55 ? 2 : d >= 0.22 ? 1 : 0; // a word when the evening turns
      if (DN.said < 0) DN.said = lv; else if (lv > DN.said) { DN.said = lv; if (game.toast) game.toast(['', 'THE STREETLIGHTS COME ON', 'THE BLUE HOUR', 'TANABATA NIGHT: THE MILKY WAY IS OUT'][lv]); }
    };
    T.setDusk = (v) => { DN.force = v === null || v === undefined ? null : Math.max(0, Math.min(1, +v)); }; // (for testing: SS.game.tasogare.setDusk(1))

    // ---------- the lamps come on one by one (sodium ones warm up slowly), and the few real lights go to the ones nearest you ----------
    const lmax = SS.settings().lampsMax, NL = lmax === '0' ? 0 : Math.max(3, Math.min(8, lmax && lmax !== 'auto' ? +lmax : SS.qual().lamps || 4));
    const pool = []; for (let i = 0; i < NL; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.8); sc.add(l); pool.push({ l, L: null, w: 0 }); }
    let lampT = 0;
    const lampStep = (dt, clock) => {
      for (const L of lamps) {
        const want = L.on < 0 || T.night > L.on;
        if (want !== L.lit) { L.lit = want; L.warm = want ? (L.kind === 'sodium' ? rand(1.5, 3.5) : L.kind === 'wall' || L.kind === 'booth' ? rand(0.4, 1.2) : 0.15) : 0; }
        let k = 0;
        if (L.lit) {
          if (L.warm > 0) { L.warm -= dt; k = L.kind === 'sodium' ? Math.max(0.08, 1 - L.warm / 3.5) * (0.85 + Math.random() * 0.15) : Math.random() < 0.5 ? 0.05 : 0.8; }
          else if (L.kind === 'candle') k = 0.8 + Math.sin(clock * 9 + L.ph) * 0.08 + Math.random() * 0.12;
          else if (L.kind === 'paper') k = 0.92 + Math.sin(clock * 2.1 + L.ph) * 0.05;
          else { k = 1; if (L.flick) { if (L.off > 0) { L.off -= dt; k = Math.random() < 0.3 ? 0.6 : 0.05; } else if (Math.random() < dt * 0.12) L.off = rand(0.1, 0.9); } }
        }
        L.k = k;
        L.bulb.material.color.setRGB(0.125 + (L.c3.r - 0.125) * k, 0.125 + (L.c3.g - 0.125) * k, 0.125 + (L.c3.b - 0.125) * k);
        L.halo.material.opacity = k * 0.85;
      }
      lampT -= dt;
      if (lampT <= 0 && NL) {
        lampT = 0.25; const cam = game.camera.position, cand = [];
        for (const L of lamps) if (L.k > 0.05) cand.push([L, Math.hypot(L.pos.x - cam.x, L.pos.y - cam.y, L.pos.z - cam.z) - L.base * 2]);
        cand.sort((x, y) => x[1] - y[1]); const want = cand.slice(0, NL).map((x) => x[0]);
        for (const P of pool) if (P.L && !want.includes(P.L)) P.L = null;
        for (const L of want) if (!pool.some((P) => P.L === L)) { const P = pool.find((q) => !q.L); if (P) { P.L = L; P.w = 0; P.l.color.copy(L.c3); P.l.distance = L.dist; P.l.position.copy(L.pos); } }
      }
      for (const P of pool) { if (P.L) { P.w = Math.min(1, P.w + dt * 4); P.l.intensity = P.L.base * P.L.k * P.w; } else P.l.intensity = 0; }
    };

    // ---------- the trains: one every minute or so, one way then the other; the crossings ring, flash and come down first ----------
    const TV = 22, TR = { on: false, dir: 1, last: -1, x: 0, t: 0, next: rand(38, 48), hitMe: false, hit: new Set(), horn: 0, cross: CROSS.map(() => ({ act: false, clr: -1, k: 1, bell: 0 })) };
    const AX = []; for (let i = 0; i < NCAR; i++) for (const bx of [-6.4, 6.4]) for (const wx of [-1.05, 1.05]) AX.push(-(CAR / 2 + i * (CAR + CGAP)) + bx + wx); // every axle, behind the head
    const lastJ = new Float32Array(AX.length).fill(NaN);
    const startTrain = (dir) => {
      TR.on = true; TR.dir = dir; TR.t = 0; TR.x = dir > 0 ? 46 - 176 : 94 + 176; TR.hitMe = false; TR.hit.clear(); TR.horn = 0; lastJ.fill(NaN);
      for (const C of TR.cross) { C.act = true; C.clr = -1; C.bell = 0; }
      trainG.visible = true; trainG.rotation.y = dir > 0 ? 0 : PI; trainG.position.set(TR.x, RT, RZ);
    };
    const RA = { src: null, src2: null, g: null, g2: null, pan: null };
    const rumbleOn = () => {
      const A = SS.Audio; if (!A || !A.ctx || RA.src) return;
      const c = A.ctx; RA.pan = A.out({ x: TR.x, y: 1, z: RZ });
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.Q.value = 0.7; RA.g = c.createGain(); RA.g.gain.value = 0;
      RA.src = A.src('brown', 1); RA.src.loop = true; RA.src.connect(lp); lp.connect(RA.g); RA.g.connect(RA.pan); RA.src.start();
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.9; RA.g2 = c.createGain(); RA.g2.gain.value = 0;
      RA.src2 = A.src('pink', 1); RA.src2.loop = true; RA.src2.connect(bp); bp.connect(RA.g2); RA.g2.connect(RA.pan); RA.src2.start();
    };
    const rumbleOff = () => { for (const s of [RA.src, RA.src2]) if (s) { try { s.stop(); s.disconnect(); } catch (err) { /* (already stopped) */ } } RA.src = RA.src2 = null; if (RA.pan) { try { RA.pan.disconnect(); } catch (err) { /* */ } } RA.pan = null; };
    const bell = (x) => { const A = SS.Audio; if (!A || !A.ctx) return; const pos = { x, y: 3.6, z: RZ }, v = A.farVol(pos, 8, 110); if (v > 0.09) A.clink(0, 0.22 * v, A.bus(pos, 0.1), 742, 0.3, [1, 2.02, 2.98, 4.1]); }; // カンカン
    const horn = (x, len) => { const A = SS.Audio; if (!A || !A.ctx) return; const pos = { x, y: 3, z: RZ }, v = Math.max(0.15, A.farVol(pos, 20, 260)); for (const fq of [349, 440]) A.tone(fq, len, 'sawtooth', 0.045 * v, fq * 0.985, 0, pos); };
    const thud = (p) => { const A = SS.Audio; if (!A || !A.ctx) return; const q = { x: p.x, y: 1, z: p.z }, o = A.bus(q, 0.2); o.gain.value = A.farVol(q, 6, 50); A.thump(0, 0.6, o, 70); A.burst(0, 0.25, 0.25, o, { color: 'brown', type: 'lowpass', f0: 500, q: 0.7 }); };
    const trainStep = (dt, clock) => {
      if (game.isHost && !TR.on) { TR.next -= dt; if (TR.next <= 0) { const dir = (TR.last = -TR.last); startTrain(dir); TR.next = rand(60, 85); if (game.net) game.net.send({ t: 'trn', d: dir }); } }
      const head = TR.x, tail = head - TR.dir * TLEN, lo = Math.min(head, tail), hi = Math.max(head, tail);
      if (TR.on) {
        TR.t += dt; TR.x += TR.dir * TV * dt; trainG.position.x = TR.x;
        if (TR.horn === 0 && TR.t > 3.0) { TR.horn = 1; horn(head, 1.2); } else if (TR.horn === 1 && TR.t > 4.5) { TR.horn = 2; horn(head, 0.5); }
        spark.material.opacity = T.night > 0.35 && Math.random() < dt * 3 ? rand(0.6, 1) : spark.material.opacity * Math.pow(0.02, dt); // the pantograph sparks on the wire after dark
        // whatever is on the line when it comes through
        const zs = game.zombies;
        if (game.isHost && zs) for (const z of zs) {
          if (!z || z.state === 'dead' || TR.hit.has(z)) continue;
          const p = z.pos; if (Math.abs(p.z - RZ) > 1.9 || p.x < lo - 0.4 || p.x > hi + 0.4) continue;
          TR.hit.add(z); const side = p.z < RZ ? -1 : 1, dirV = new V3(TR.dir * 0.8, 0.45, side * 0.5).normalize(), pt = new V3(p.x, 1.1, p.z);
          z.damage(z.boss ? z.maxHp * 0.25 : z.hp + 500, 'body', pt, dirV, 1, 'blast'); thud(pt);
        }
        const pl = game.player;
        if (pl && pl.pos && !TR.hitMe && Math.abs(pl.pos.z - RZ) < 1.75 && pl.pos.x > lo - 0.3 && pl.pos.x < hi + 0.3 && !(game.isOut && game.isOut())) {
          TR.hitMe = true; game.hurtPlayer(60, TR.dir * 4, pl.pos.z < RZ ? -14 : 14); thud(pl.pos); if (game.toast) game.toast('HIT BY THE TRAIN');
        }
        // the sound of it: a rumble from the nearest part of the train, the wheels over the rail joints
        const A = SS.Audio;
        if (A && A.ctx) {
          rumbleOn();
          if (RA.pan) {
            const lis = A.lis, nx = Math.max(lo, Math.min(hi, lis.x)), dd = Math.hypot(nx - lis.x, RZ - lis.z), v = Math.max(0, 1 - dd / 150), tn = A.ctx.currentTime, pp = RA.pan;
            if (pp.positionX) { pp.positionX.value = nx; pp.positionY.value = 1; pp.positionZ.value = RZ; } else if (pp.setPosition) pp.setPosition(nx, 1, RZ);
            for (const [gn, vv] of [[RA.g, 0.4 * v * v], [RA.g2, 0.1 * v * v * Math.min(1, 30 / (dd + 10))]]) { gn.gain.cancelScheduledValues(tn); gn.gain.setValueAtTime(vv, tn); gn.gain.linearRampToValueAtTime(0, tn + 0.35); } // (dies away by itself if the frames stop)
            for (let a = 0; a < AX.length; a++) {
              const ax = TR.x + TR.dir * AX[a], j = Math.floor(ax / 25);
              if (lastJ[a] !== j && !isNaN(lastJ[a]) && Math.abs(ax - lis.x) < 60 && Math.abs(RZ - lis.z) < 45) { const jx = Math.round(ax / 25) * 25, vol = A.farVol({ x: jx, z: RZ }, 6, 60); if (vol > 0.1) A.clack(0, 0.16 * vol, A.bus({ x: jx, y: 0.3, z: RZ }, 0.05), 1300); }
              lastJ[a] = j;
            }
          }
        }
        if (TR.dir > 0 ? TR.x - TLEN > 118 : TR.x + TLEN < -160) { TR.on = false; trainG.visible = false; rumbleOff(); } // into the tunnel, or gone over the river
      }
      // the crossings: ring and flash from the warning till the last car is past, the barriers down in between
      let anyAct = false;
      CROSS.forEach(([a, b], i) => {
        const C = TR.cross[i];
        if (C.act) {
          if (!TR.on) C.act = false;
          else { const cleared = TR.dir > 0 ? tail > b + 1.2 : tail < a - 1.2; if (cleared && C.clr < 0) C.clr = TR.t; if (C.clr >= 0 && TR.t - C.clr > 0.6) C.act = false; }
        }
        C.k = C.act ? (TR.t > 1.5 ? Math.max(0, C.k - dt / 4) : C.k) : Math.min(1, C.k + dt / 3);
        if (C.act) { anyAct = true; C.bell -= dt; if (C.bell <= 0) { C.bell += 0.42; bell((a + b) / 2); } }
      });
      for (const B of barriers) { const k = TR.cross[B.cross].k; B.pv.rotation.z = 1.45 * k * k * (3 - 2 * k); }
      const ph = Math.floor(clock / 0.42) % 2;
      for (let k = 0; k < 2; k++) { const on = anyAct && ph === k; lampOn[k].emissiveIntensity = on ? 2.6 : 0; lampGlow[k].opacity = on ? 0.95 : 0; }
      for (let wd = 0; wd < 2; wd++) { const on = anyAct && (TR.dir > 0 ? 1 : 0) === wd; for (const mm of arrowW[wd]) mm.emissiveIntensity = on ? 1.7 : 0; }
    };
    T.onNet = (m) => { if (m && m.t === 'trn' && !game.isHost) startTrain(m.d > 0 ? 1 : -1); };
    T.debugTrain = (dir = 1) => { startTrain(dir > 0 ? 1 : -1); if (game.net && game.isHost) game.net.send({ t: 'trn', d: dir > 0 ? 1 : -1 }); }; // (for testing)

    // ---------- the rest of what moves ----------
    T.ceil = (x, z) => { const c = Math.round(x / S), r = Math.round(z / S); return lotOf(c, r) < 0 && zoneOf(c, r) === 'arcade' ? (c >= 24 && c <= 26 ? 6.4 : 50) : WALL_H; }; // under the arcade's roof; the lane across it is open to the sky
    const SURF = { asphalt: 'stone', pave: 'stone', slab: 'stone', stone: 'stone', arcade: 'tile', grass: 'dirt', gravel: 'gravel', wood: 'wood', tatami: 'wood', old: 'wood', carpet: 'wood', white: 'tile', grey: 'tile', check: 'tile' };
    T.surface = (c, r) => SURF[floorKeys.get(key(c, r))] || null;
    T.noDirt = true; T.amb = 1;
    for (const s of sways) { s.rz = s.o.rotation.z; s.rx = s.o.rotation.x; }
    let clock = 0;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const SUX = Math.cos(SUN_AZ), SUZ = Math.sin(SUN_AZ);
    T.update = (dt) => {
      dt = Math.min(dt, 0.1); clock += dt;
      duskStep(dt); lampStep(dt, clock); trainStep(dt, clock);
      for (const k in doorMesh) { // a bought door opens its own way
        const m = doorMesh[k];
        if (m.amber) m.amber.emissiveIntensity = m.t < 0 ? (Math.sin(clock * 6.5) > 0 ? 1.8 : 0.06) : 0.04;
        if (m.led) m.led.visible = clock % 1.6 < 0.14;
        if (m.t < 0 || m.t >= 1) continue;
        m.t = Math.min(1, m.t + dt / m.dur); m.anim(ease(m.t));
      }
      for (const s of sways) { const f = s.fast ? 2.4 : 1.05; s.o.rotation.z = s.rz + Math.sin(clock * f + s.ph) * s.amp + Math.sin(clock * f * 2.3 + s.ph * 1.7) * s.amp * 0.35; if (s.swing) s.o.rotation.x = s.rx + Math.sin(clock * 1.3 + s.ph) * s.amp * 3; }
      rTex.offset.y += dt * 0.01; cTex.offset.y += dt * 0.028; // the river and the canal flow south
      const cam = game.camera.position;
      if (glitter.visible) { const t0 = Math.max(0, (6.8 - cam.x) / SUX); glitter.position.set(cam.x + SUX * (t0 + 35), WL + 0.02, cam.z + SUZ * (t0 + 35)); glitter.rotation.y = Math.atan2(SUX, SUZ); } // the sun's path on the water, from where you stand
      for (const F of floaters) { const p = F.g.position; p.z += F.v * dt; if (p.z > 128) p.z = 41.6; p.x = F.x0 + Math.sin(clock * 0.4 + F.ph) * 0.25; p.y = CL + 0.02 + Math.sin(clock * 1.3 + F.ph) * 0.012; F.g.rotation.y += dt * 0.1 * Math.sin(F.ph); }
      blinkM.emissiveIntensity = Math.sin(clock * 5.5) > 0 ? 1.6 : 0.08;
      const inside = game.isRoofed && game.isRoofed(cam.x, cam.z);
      T.amb += ((inside ? 1.15 + 0.2 * T.night : 1) - T.amb) * Math.min(1, dt * 4); // indoors, the lights are on
      sun.castShadow = SS.settings().shadows;
    };
    T.dispose = () => { rumbleOff(); };
    T.lamps = lamps; game.tasogare = T;
    SS.mergeStatic(late, sc);


    return T;
  };

  // ---------- in the air: moths round the lit lamps, red dragonflies while there is light, fireflies by the water after dark ----------
  const many = () => (SS.mobile ? 0.55 : 1);
  SS.AMBIENCE = SS.AMBIENCE || {};
  SS.AMBIENCE.tasogare = function (A, g) {
    const T = g.tasogare; if (!T) return;
    const Ls = (T.lamps || []).filter((L) => L.kind === 'sodium' || L.kind === 'wall' || L.kind === 'vend').slice(0, 30);
    const nM = Ls.length ? Math.round(Ls.length * 3 * many()) : 0, Mo = nM ? A.cloud(nM, 0.035, { color: 0xffe6c0 }) : null, md = new Float32Array(nM * 3);
    for (let i = 0; i < nM; i++) { md[i * 3] = rand(0, TAU); md[i * 3 + 1] = rand(2.5, 6) * (Math.random() < 0.5 ? -1 : 1); md[i * 3 + 2] = rand(0.15, 0.45); }
    // 赤とんぼ: red dragonflies over the riverside, the road by the tracks, the canal and the park; they dart, stop dead, dart again
    const HOMES = [[20, 14, 12, 12], [50, 31, 14, 3], [69, 64, 2, 22], [84, 60, 8, 6]]; // [x, z, reach in x, reach in z]
    const nD = Math.round(28 * many()), Dg = A.cloud(nD, 0.09, { color: 0xc82a14, normal: true }), dS = new Float32Array(nD * 8); // x, z, y, to x, to z, to y, wait, home
    const aim = (i) => { const k = i * 8, H = HOMES[dS[k + 7]]; dS[k + 3] = H[0] + rand(-H[2], H[2]); dS[k + 4] = H[1] + rand(-H[3], H[3]); dS[k + 5] = rand(0.8, 2.6); dS[k + 6] = rand(0.3, 1.8); };
    for (let i = 0; i < nD; i++) { const k = i * 8, h = i % HOMES.length, H = HOMES[h]; dS[k + 7] = h; dS[k] = H[0] + rand(-H[2], H[2]); dS[k + 1] = H[1] + rand(-H[3], H[3]); dS[k + 2] = rand(1, 2.4); aim(i); }
    // fireflies along the river bank and the canal, once it is properly dark
    const nF = Math.round(80 * many()), F = A.cloud(nF, 0.12, { color: 0xd8ff90 }), fd = new Float32Array(nF * 5);
    for (let i = 0; i < nF; i++) { const k = i * 5, canal = i % 3 === 0; fd[k] = rand(0, 9); fd[k + 1] = rand(0.6, 1.6); fd[k + 2] = canal ? rand(66.8, 71.2) : rand(-3, 7); fd[k + 3] = canal ? rand(44, 86) : rand(2, 86); fd[k + 4] = rand(0.3, 2.2); }
    A.every((dt, cam, t) => {
      if (Mo) {
        for (let i = 0; i < nM; i++) {
          const L = Ls[i % Ls.length], j = i * 3; md[j] += md[j + 1] * dt;
          Mo.pos[j] = L.pos.x + Math.cos(md[j]) * md[j + 2]; Mo.pos[j + 1] = L.pos.y + Math.sin(md[j] * 1.7) * 0.12; Mo.pos[j + 2] = L.pos.z + Math.sin(md[j]) * md[j + 2];
          const f = L.k > 0.6 ? 1 : 0; Mo.col[j] = Mo.col[j + 1] = Mo.col[j + 2] = f;
        }
        Mo.flush();
      }
      const gone = T.night > 0.7; // (they roost once it is dark)
      for (let i = 0; i < nD; i++) {
        const k = i * 8, j = i * 3;
        if (gone) { Dg.pos[j + 1] = -50; continue; }
        const dx = dS[k + 3] - dS[k], dz = dS[k + 4] - dS[k + 1], dy = dS[k + 5] - dS[k + 2], d = Math.hypot(dx, dz, dy);
        if (d > 0.05) { const v = Math.min(d, 7.5 * dt); dS[k] += (dx / d) * v; dS[k + 1] += (dz / d) * v; dS[k + 2] += (dy / d) * v; } else if ((dS[k + 6] -= dt) <= 0) aim(i);
        Dg.pos[j] = dS[k] + Math.sin(t * 31 + i) * 0.015; Dg.pos[j + 1] = dS[k + 2] + Math.sin(t * 23 + i * 2) * 0.02; Dg.pos[j + 2] = dS[k + 1];
      }
      Dg.flush();
      const fl = Math.max(0, Math.min(1, (T.night - 0.7) / 0.3));
      for (let i = 0; i < nF; i++) {
        const k = i * 5, j = i * 3;
        F.pos[j] = fd[k + 2] + Math.sin(t * 0.3 * fd[k + 1] + fd[k]) * 0.8; F.pos[j + 1] = fd[k + 4] + Math.sin(t * 0.5 + fd[k] * 2) * 0.3; F.pos[j + 2] = fd[k + 3] + Math.cos(t * 0.25 * fd[k + 1] + fd[k]) * 0.8;
        const b = Math.max(0, Math.sin(t * fd[k + 1] * 1.7 + fd[k])), f = b * b * b * b * fl; F.col[j] = 0.75 * f; F.col[j + 1] = f; F.col[j + 2] = 0.3 * f;
      }
      F.flush();
    });
  };
})(window.SS);
