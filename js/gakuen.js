// DEAD HOURS — "Hoshikawa Academy": an original, very big Japanese high school on a spring afternoon in full cherry blossom.
// The front yard: a cherry avenue from the gate to the fountain and the glass entrance, tulip beds, benches, the founder's statue.
// The main building, three floors: shoe lockers in the genkan, classrooms with the lesson still on the board, the staff room,
// the infirmary and the school store; the music room and the library on the 2F; the art room, the science lab and a sealed
// club room on the 3F; up top the roof, with its fence, its water tank and the view over the town and the river. Then the
// gym and its stage, the pool, the sports field and its track, the club building and the bicycles under their long roof.
// The floors are separate parts of the map, joined by the stairs ('^' pairs in links). Each one has its own view out of the
// windows (the 2F looks down 4 m, the 3F 8 m, the roof 12 m), and only the part you are in is drawn.
// Nothing here adds or removes a light while you play: the glow is emissive (the ceiling lights are the game's own lamps).
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, S = 2, WALL_H = 3.2, PI = Math.PI, ST = 4; // ST: one storey
  const matMemo = new Map(); // the same colour, map and finish is the same material, so all of it merges into one draw
  const std = (c, map, rough = 0.8, extra) => {
    let k = (c && c.isColor ? c.getHex() : c) + '|' + (map ? map.uuid : '-') + '|' + rough;
    if (extra) for (const q of Object.keys(extra).sort()) { const v = extra[q]; k += '|' + q + ':' + (v && typeof v === 'object' ? v.uuid || (v.isColor ? v.getHex() : JSON.stringify(v)) : v); }
    let m = matMemo.get(k); if (!m) matMemo.set(k, (m = SS.std(c, map, rough, Object.assign({ plain: true }, extra || {}))));
    return m;
  };
  const surf = (kind, w, h, draw, clean = 0.75) => SS.surf(kind, w, h, draw, { sat: 1, grade: [1, 1, 1], clean });
  const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  const geo = (key, make) => SS.geo('gk' + key, make);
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
  function stick(parent, mat, a, b, r0, r1, seg = 6) { // a round bar from a to b (rails, branches, poles)
    const A = new V3(...a), B = new V3(...b), len = A.distanceTo(B);
    const m = new THREE.Mesh(geo(`stk${r0}_${r1}_${seg}`, () => new THREE.CylinderGeometry(1, 1, 1, seg)), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize());
    m.scale.set((r0 + r1) / 2, len, (r0 + r1) / 2); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  const noise = (x, w, h, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const petal = (x, px, py, r, rot, col) => { x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, r, r * 0.6, 0, 0, 7); x.fill(); x.restore(); };
  const PET = ['#ffd0e0', '#f8b4cc', '#fff0f4', '#f4a0bc'];
  const chalk = (x, txt, px, py, size, col = 'rgba(245,245,235,0.9)', font = 'sans-serif', rot = 0) => { // chalk writing: a little shaky, a little faint
    x.save(); x.translate(px, py); x.rotate(rot); x.font = `${size}px ${font}`; x.fillStyle = col; x.fillText(txt, 0, 0);
    x.globalAlpha = 0.35; x.fillText(txt, 0.6, 0.5); x.restore();
  };

  // ---------------- ground ----------------
  const grassTex = once(() => surf('ground', 256, 256, (x, s) => { // a spring lawn: clover in flower, petals everywhere
    x.fillStyle = '#78aa4a'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 14; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), pick(['104,160,70', '90,140,56', '134,184,84']), 0.5);
    for (let i = 0; i < 2600; i++) { x.fillStyle = pick(['rgba(160,210,100,0.55)', 'rgba(60,110,40,0.5)', 'rgba(190,225,130,0.4)']); x.fillRect(rand(0, s), rand(0, s), 1.2, rand(3, 6)); }
    for (let i = 0; i < 24; i++) { const px = rand(0, s), py = rand(0, s); for (let k = 0; k < 6; k++) petal(x, px + Math.cos(k) * 1.5, py + Math.sin(k) * 1.5, 1.1, k, '#fffaf0'); }
    for (let i = 0; i < 110; i++) petal(x, rand(0, s), rand(0, s), rand(1.4, 2.6), rand(0, 6), pick(PET));
  }, 0.6));
  const paveTex = once(() => surf('stone', 256, 256, (x, s) => { // pale square pavers, a few rose-coloured, petals in the joints
    x.fillStyle = '#d6cdbf'; x.fillRect(0, 0, s, s);
    const n = 8, t = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = rand(-12, 12) | 0, rose = (i * 3 + j * 5) % 11 === 2; x.fillStyle = rose ? `rgb(${222 + v},${186 + v},${178 + v})` : `rgb(${214 + v},${205 + v},${190 + v})`; x.fillRect(i * t + 1, j * t + 1, t - 2, t - 2); }
    x.fillStyle = 'rgba(96,86,74,0.45)'; for (let i = 0; i <= n; i++) { x.fillRect(i * t - 1, 0, 2, s); x.fillRect(0, i * t - 1, s, 2); }
    noise(x, s, s, 1200, 0.1);
    for (let i = 0; i < 46; i++) petal(x, rand(0, s), rand(0, s), rand(1.6, 2.6), rand(0, 6), pick(PET));
  }, 0.7));
  const dirtTex = once(() => surf('ground', 256, 256, (x, s) => { // the sports field: packed sandy earth, raked, trodden
    x.fillStyle = '#cbb088'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 16; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), pick(['184,152,110', '216,194,158', '170,138,100']), 0.45);
    noise(x, s, s, 3000, 0.16);
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(120,96,66,0.22)'; x.lineWidth = 1; x.beginPath(); x.ellipse(rand(0, s), rand(0, s), 2.5, 5, rand(0, 3), 0, 7); x.stroke(); }
    for (let i = 0; i < 14; i++) petal(x, rand(0, s), rand(0, s), rand(1.4, 2.2), rand(0, 6), pick(PET));
  }, 0.6));
  const roofTex = once(() => surf('concrete', 256, 256, (x, s) => { // the roof: grey concrete slabs, tar in the joints
    x.fillStyle = '#b4b2ac'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(20, 50), pick(['150,148,142', '196,194,188']), 0.4);
    noise(x, s, s, 2400, 0.14);
    x.fillStyle = 'rgba(40,40,40,0.55)'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 64 - 1.5, 0, 3, s); x.fillRect(0, i * 64 - 1.5, s, 3); }
    for (let i = 0; i < 8; i++) petal(x, rand(0, s), rand(0, s), rand(1.4, 2.2), rand(0, 6), pick(PET));
  }, 0.5));
  // ---------------- floors and ceilings inside ----------------
  const linoTex = once(() => surf('floor', 256, 256, (x, s) => { // the corridors: polished pale green linoleum
    x.fillStyle = '#b9c7bd'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(30, 80), pick(['212,224,216', '168,184,174']), 0.35);
    noise(x, s, s, 900, 0.07);
    x.fillStyle = 'rgba(80,96,88,0.35)'; x.fillRect(0, 0, s, 1.5); x.fillRect(0, 0, 1.5, s);
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(rand(0, s), 0, rand(8, 30), s); }
  }, 0.85));
  const boardsTex = (base, n, key) => surf('wood', 256, 256, (x, s) => { // floorboards: the classrooms, the gym
    const h = s / n;
    for (let r = 0; r < n; r++) {
      const off = (r * 71) % 200 + 20;
      for (const [a, b] of [[0, off], [off, s]]) {
        const v = rand(-12, 12) | 0; x.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v * 0.7})`; x.fillRect(a, r * h, b - a, h);
        x.fillStyle = 'rgba(60,36,16,0.3)'; x.fillRect(a, r * h, 1.2, h);
        for (let k = 0; k < 6; k++) { x.strokeStyle = `rgba(120,80,40,${rand(0.06, 0.18)})`; x.lineWidth = rand(0.5, 1.2); const gy = r * h + rand(2, h - 2); x.beginPath(); x.moveTo(a, gy); x.bezierCurveTo(a + (b - a) * 0.3, gy + rand(-2, 2), a + (b - a) * 0.6, gy + rand(-2, 2), b, gy + rand(-1, 1)); x.stroke(); }
      }
      x.fillStyle = 'rgba(50,30,14,0.4)'; x.fillRect(0, r * h, s, 1.2);
    }
    x.fillStyle = 'rgba(255,246,230,0.1)'; x.fillRect(0, 0, s, s);
  }, 0.85);
  const oakTex = once(() => boardsTex([204, 164, 114], 12));
  const mapleTex = once(() => boardsTex([226, 186, 128], 14));
  const tileTex = (a, b, n, clean = 0.85) => surf('tile', 128, 128, (x, s) => { // stone or vinyl tiles
    const t = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * t, j * t, t, t); for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '40,40,40'},0.12)`; x.fillRect(i * t + rand(0, t), j * t + rand(0, t), 1, 1); } }
    x.fillStyle = 'rgba(70,70,64,0.4)'; for (let i = 0; i <= n; i++) { x.fillRect(i * t - 0.6, 0, 1.2, s); x.fillRect(0, i * t - 0.6, s, 1.2); }
  }, clean);
  const genkanTex = once(() => tileTex('#a9a59c', '#9e9a91', 6));
  const vinylTex = once(() => tileTex('#e6e2d8', '#dcd8cc', 6, 0.95)); // the infirmary and the store
  const labTex = once(() => tileTex('#c4ccd0', '#b8c0c4', 6, 0.9));
  const ceilTex = once(() => surf('ceiling', 128, 128, (x, s) => { // white acoustic ceiling boards, pin-holed
    x.fillStyle = '#f3f1eb'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(130,126,118,0.35)'; x.fillRect(rand(0, s), rand(0, s), 1, 1); }
    x.fillStyle = 'rgba(160,156,148,0.6)'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 32 - 0.5, 0, 1, s); x.fillRect(0, i * 32 - 0.5, s, 1); }
  }, 0.95));

  // ---------------- walls ----------------
  const WPX = 80; // pixels per metre on a wall face (2 m x 3.2 m = 160 x 256)
  function wallBase(x, w, h, lower = '#c6d3cb', top = '#f3ebdb') { // cream plaster over a sage-green wainscot, a dark skirting
    x.fillStyle = top; x.fillRect(0, 0, w, h); noise(x, w, h, 500, 0.035);
    const wy = h - 0.95 * WPX; x.fillStyle = lower; x.fillRect(0, wy, w, h - wy);
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.fillRect(0, wy, w, 2); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, wy + 2, w, 1.5);
    x.fillStyle = '#6e7c76'; x.fillRect(0, h - 0.1 * WPX, w, 0.1 * WPX);
    x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(0, 0, w, 3);
  }
  const flyer = (x, px, py, w, h, bg, ink) => { // a club flyer pinned to the board
    x.save(); x.translate(px, py); x.rotate(rand(-0.06, 0.06)); x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(2, 2, w, h); x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = ink; x.fillRect(3, 3, w - 6, 3); for (let i = 0; i < 4; i++) x.fillRect(3, 9 + i * 4, (w - 6) * rand(0.4, 1), 1.5);
    if (Math.random() < 0.6) { x.beginPath(); x.arc(w / 2, h * 0.75, Math.min(w, h) * 0.16, 0, 7); x.fill(); }
    x.fillStyle = pick(['#e83050', '#3070e8', '#30b060', '#e8b020']); x.beginPath(); x.arc(w / 2, 2, 2, 0, 7); x.fill(); x.restore();
  };
  const FACE = {};
  function faceMat(kind) { // one wall face, 2 m wide x 3.2 m: plain, notice board, fire hydrant box, poster, frosted window, music-room board
    if (FACE[kind]) return FACE[kind];
    let glow = null;
    const map = surf('plaster', 160, 256, (x, w, h) => {
      wallBase(x, w, h, kind === 'music' ? '#c9b89c' : '#c6d3cb');
      if (kind === 'board') { // cork, club flyers, the timetable
        x.fillStyle = '#8a6a44'; x.fillRect(14, 52, 132, 92); x.fillStyle = '#c49a64'; x.fillRect(18, 56, 124, 84); noise(x, w, h, 0, 0);
        for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(120,80,40,0.3)'; x.fillRect(18 + rand(0, 124), 56 + rand(0, 84), 1, 1); }
        flyer(x, 22, 60, 34, 44, '#fff4f8', '#e0508a'); flyer(x, 60, 62, 38, 30, '#f4fbff', '#3a70c8'); flyer(x, 102, 60, 36, 46, '#fffbe8', '#d8902a');
        flyer(x, 62, 96, 30, 40, '#ffffff', '#30a060'); flyer(x, 22, 106, 34, 30, '#f8f0ff', '#8a50c8'); flyer(x, 100, 110, 38, 26, '#ffffff', '#c83a3a');
      } else if (kind === 'hydrant') { // the red fire hydrant box, its lamp, the white writing
        x.fillStyle = '#c8202a'; x.fillRect(40, 96, 80, 96); x.fillStyle = '#e83a40'; x.fillRect(44, 100, 72, 88);
        x.fillStyle = '#ffffff'; x.font = 'bold 20px sans-serif'; x.textAlign = 'center'; x.fillText('消火栓', 80, 150); x.font = 'bold 9px sans-serif'; x.fillText('FIRE HYDRANT', 80, 166);
        x.fillStyle = '#ff3020'; x.beginPath(); x.arc(80, 80, 9, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.arc(77, 77, 3, 0, 7); x.fill();
      } else if (kind === 'poster') { // a manners poster: a bunny with a finger to its lips
        x.fillStyle = '#ffffff'; x.fillRect(36, 46, 88, 116); x.fillStyle = '#ffe4ee'; x.fillRect(40, 50, 80, 108);
        x.fillStyle = '#ffffff'; x.strokeStyle = '#a06070'; x.lineWidth = 2; x.beginPath(); x.ellipse(80, 108, 24, 20, 0, 0, 7); x.fill(); x.stroke();
        for (const s of [-1, 1]) { x.beginPath(); x.ellipse(80 + s * 10, 80, 6, 16, s * 0.2, 0, 7); x.fill(); x.stroke(); }
        x.fillStyle = '#402030'; x.beginPath(); x.arc(72, 104, 2.5, 0, 7); x.arc(88, 104, 2.5, 0, 7); x.fill(); x.fillStyle = '#ff90a8'; x.beginPath(); x.arc(66, 112, 4, 0, 7); x.arc(94, 112, 4, 0, 7); x.fill();
        x.fillStyle = '#d04070'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText('ろうかは', 80, 140); x.fillText('しずかに♪', 80, 154);
      } else if (kind === 'frost') { // frosted windows, the light coming through them
        x.fillStyle = '#e8eef0'; x.fillRect(8, 0.45 * WPX, w - 16, 1.85 * WPX);
        const gr = x.createLinearGradient(0, 0.45 * WPX, 0, 2.3 * WPX); gr.addColorStop(0, '#7ab8ea'); gr.addColorStop(0.65, '#c4e0f4'); gr.addColorStop(1, '#e6f0f4'); x.fillStyle = gr; x.fillRect(10, 0.47 * WPX, w - 20, 1.8 * WPX); // clear glass: the sky...
        for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.ellipse(rand(20, w - 20), rand(0.6, 1.2) * WPX, rand(10, 22), rand(4, 7), 0, 0, 7); x.fill(); } // ...soft clouds...
        for (let i = 0; i < 70; i++) { x.fillStyle = pick(['#f6b8cc', '#f2a2c0', '#fbd0de', '#ee98b6']); x.beginPath(); x.arc(rand(10, w - 10), rand(1.75, 2.3) * WPX, rand(3, 9), 0, 7); x.fill(); } // ...and the tops of the cherry trees
        x.fillStyle = '#b8bec4'; x.fillRect(8, 0.45 * WPX, w - 16, 4); x.fillRect(8, 2.3 * WPX - 4, w - 16, 5); x.fillRect(8, 0.45 * WPX, 4, 1.85 * WPX); x.fillRect(w - 12, 0.45 * WPX, 4, 1.85 * WPX); x.fillRect(w / 2 - 3, 0.45 * WPX, 6, 1.85 * WPX);
        x.fillStyle = '#9aa0a6'; x.fillRect(w / 2 - 8, 1.4 * WPX, 4, 10);
      } else if (kind === 'music') { // perforated sound boards and a row of composer portraits
        x.fillStyle = '#f0e6d4'; x.fillRect(0, 0, w, h - 0.95 * WPX);
        for (let i = 6; i < w; i += 8) for (let j = 6; j < h - 0.95 * WPX; j += 8) { x.fillStyle = 'rgba(90,80,64,0.35)'; x.fillRect(i, j, 1.6, 1.6); }
        x.fillStyle = '#5a4028'; x.fillRect(50, 26, 60, 74); x.fillStyle = '#e8dcc0'; x.fillRect(55, 31, 50, 64);
        x.fillStyle = '#c8b8a0'; x.beginPath(); x.ellipse(80, 66, 14, 18, 0, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(80, 50, 17, 12, 0, 0, 7); x.fill();
        x.fillStyle = '#3a2a1e'; x.fillRect(66, 84, 28, 11);
      }
    }, 0.85);
    if (kind === 'frost' || kind === 'hydrant') glow = SS.tex(160, 256, (x, w, h) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      if (kind === 'frost') { const gr = x.createLinearGradient(0, 0.47 * WPX, 0, 2.27 * WPX); gr.addColorStop(0, '#bcbcbc'); gr.addColorStop(1, '#8a8a8a'); x.fillStyle = gr; x.fillRect(12, 0.47 * WPX + 4, w / 2 - 17, 1.8 * WPX - 9); x.fillRect(w / 2 + 3, 0.47 * WPX + 4, w / 2 - 15, 1.8 * WPX - 9); }
      else { x.fillStyle = '#ff2010'; x.beginPath(); x.arc(80, 80, 8, 0, 7); x.fill(); }
    });
    return (FACE[kind] = std(0xffffff, map, 0.85, glow ? { emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: kind === 'frost' ? 0.75 : 1 } : {}));
  }
  const facadeTex = once(() => surf('concrete', 256, 256, (x, s) => { // the outside of the school, one 4 m bay of one storey: white walls, a band, a big window
    x.fillStyle = '#efebe2'; x.fillRect(0, 0, s, s); noise(x, s, s, 1400, 0.06);
    x.fillStyle = '#ddd3c2'; x.fillRect(0, s - 26, s, 26); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, s - 26, s, 2);
    const wx = 22, wy = 46, ww = s - 44, wh = 150;
    const gr = x.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#a8c4dc'); gr.addColorStop(0.55, '#d8e6f0'); gr.addColorStop(1, '#8aa4bc'); x.fillStyle = gr; x.fillRect(wx, wy, ww, wh);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.moveTo(wx + 20, wy); x.lineTo(wx + 60, wy); x.lineTo(wx + 10, wy + wh); x.lineTo(wx - 30, wy + wh); x.fill();
    x.fillStyle = '#f4ecdc'; x.fillRect(wx + 4, wy + 4, 26, wh - 8); x.fillRect(wx + ww - 30, wy + 4, 26, wh - 8); // curtains drawn to the sides
    x.fillStyle = 'rgba(200,180,150,0.5)'; for (let i = 0; i < 4; i++) { x.fillRect(wx + 8 + i * 6, wy + 4, 1.5, wh - 8); x.fillRect(wx + ww - 26 + i * 6, wy + 4, 1.5, wh - 8); }
    x.fillStyle = '#c0c6cc'; x.fillRect(wx - 3, wy - 3, ww + 6, 5); x.fillRect(wx - 3, wy + wh - 2, ww + 6, 6); x.fillRect(wx - 3, wy, 4, wh); x.fillRect(wx + ww - 1, wy, 4, wh); x.fillRect(s / 2 - 2, wy, 4, wh); x.fillRect(wx + ww / 4, wy, 3, wh); x.fillRect(wx + ww * 0.75, wy, 3, wh);
    x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(wx - 3, wy + wh + 4, ww + 6, 3);
  }, 0.75));
  const facadeMat = (u, v) => { const t = facadeTex().clone(); t.needsUpdate = true; t.repeat.set(u, v); return std(0xffffff, t, 0.85); };
  const plainOut = once(() => surf('concrete', 128, 128, (x, s) => { x.fillStyle = '#ece7dc'; x.fillRect(0, 0, s, s); noise(x, s, s, 900, 0.06); x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(0, s - 6, s, 6); }, 0.8));

  // ---------------- boards, lockers, signs ----------------
  const LESSONS = [
    (x, w, h) => { chalk(x, '数学 — 二次関数', 30, 52, 24); chalk(x, 'y = ax² + bx + c', 40, 100, 28); chalk(x, 'x = (−b ± √(b²−4ac)) / 2a', 40, 146, 24); chalk(x, '★ テストに出る!', 60, 196, 20, 'rgba(255,220,120,0.95)'); x.strokeStyle = 'rgba(245,245,235,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(330, 200); x.quadraticCurveTo(380, 40, 430, 200); x.stroke(); x.beginPath(); x.moveTo(310, 180); x.lineTo(450, 180); x.moveTo(380, 60); x.lineTo(380, 210); x.stroke(); },
    (x, w, h) => { chalk(x, 'English', 30, 52, 26); chalk(x, 'I have been studying', 40, 100, 22); chalk(x, 'for three hours.', 40, 132, 22); chalk(x, 'present perfect continuous', 40, 180, 18, 'rgba(160,220,255,0.95)'); chalk(x, 'have / has + been + -ing', 40, 214, 18, 'rgba(255,200,220,0.95)'); },
    (x, w, h) => { chalk(x, '日本史 — 平安時代', 30, 52, 24); chalk(x, '794  平安京', 50, 100, 22); chalk(x, '1185  壇ノ浦の戦い', 50, 140, 22); x.strokeStyle = 'rgba(245,245,235,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(40, 170); x.lineTo(460, 170); x.stroke(); for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(60 + i * 75, 164); x.lineTo(60 + i * 75, 176); x.stroke(); } },
    (x, w, h) => { chalk(x, '化学', 30, 52, 26); chalk(x, '2H₂ + O₂ → 2H₂O', 40, 104, 28); chalk(x, 'mol = g / (g/mol)', 40, 150, 22); chalk(x, '実験レポート 金曜まで!', 40, 200, 20, 'rgba(255,220,120,0.95)'); },
    (x, w, h) => { chalk(x, '現代文', 30, 52, 26); chalk(x, '「桜の樹の下には」', 40, 104, 26); chalk(x, '作者の気持ちを考えよう', 40, 150, 20); chalk(x, '→ p.48 〜 p.53', 40, 196, 20, 'rgba(160,220,255,0.95)'); },
  ];
  function boardTex(cls, k) { // the green board: the lesson, the date and who is on duty, an umbrella with two names under it
    return SS.tex(512, 256, (x, w, h) => {
      x.fillStyle = '#2e5a46'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) blot(x, rand(0, w), rand(0, h), rand(20, 70), '230,240,230', 0.05);
      LESSONS[k % LESSONS.length](x, w, h);
      x.strokeStyle = 'rgba(245,245,235,0.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(w - 108, 10); x.lineTo(w - 108, h - 10); x.stroke();
      chalk(x, '4月8日(月)', w - 100, 40, 17); chalk(x, '日直', w - 92, 80, 17); chalk(x, '佐藤', w - 86, 110, 19); chalk(x, '鈴木', w - 86, 138, 19);
      if (k % 2 === 0) { // the umbrella: two names under one roof
        const ux = w - 56, uy = 176; x.strokeStyle = 'rgba(255,190,210,0.95)'; x.lineWidth = 2; x.beginPath(); x.moveTo(ux - 26, uy + 10); x.quadraticCurveTo(ux, uy - 22, ux + 26, uy + 10); x.stroke(); x.beginPath(); x.moveTo(ux, uy - 12); x.lineTo(ux, uy + 54); x.stroke();
        chalk(x, '♡', ux - 7, uy - 14, 14, 'rgba(255,170,200,0.95)'); chalk(x, 'ゆ', ux - 22, uy + 34, 16); chalk(x, 'た', ux + 8, uy + 34, 16);
      } else { // a cat
        const cx = w - 54, cy = 196; x.strokeStyle = 'rgba(245,245,235,0.9)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 18, 0, 7); x.moveTo(cx - 16, cy - 8); x.lineTo(cx - 12, cy - 28); x.lineTo(cx - 4, cy - 17); x.moveTo(cx + 16, cy - 8); x.lineTo(cx + 12, cy - 28); x.lineTo(cx + 4, cy - 17); x.stroke();
        x.fillStyle = 'rgba(245,245,235,0.9)'; x.beginPath(); x.arc(cx - 6, cy - 2, 2, 0, 7); x.arc(cx + 6, cy - 2, 2, 0, 7); x.fill(); chalk(x, 'にゃ', cx - 14, cy + 36, 14);
      }
      chalk(x, cls, 14, h - 14, 16, 'rgba(255,230,140,0.9)');
      for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(240,240,230,${Math.random() * 0.06})`; x.fillRect(rand(0, w), rand(0, h), rand(1, 4), 1); } // old chalk dust
    });
  }
  const cubbyTex = once(() => SS.tex(256, 128, (x, w, h) => { // the cubbies at the back of a classroom, bags and gym clothes in them
    x.fillStyle = '#d8c4a0'; x.fillRect(0, 0, w, h);
    const cw = w / 8, ch = h / 3;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
      x.fillStyle = '#5a4630'; x.fillRect(i * cw + 3, j * ch + 3, cw - 6, ch - 6);
      if (Math.random() < 0.75) { x.fillStyle = pick(['#2a3a5a', '#1a1a20', '#8a2a3a', '#e8e4dc', '#3a6a9a', '#f0a0b8']); x.fillRect(i * cw + 6, j * ch + 10, cw - 12, ch - 14); x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(i * cw + 6, j * ch + 10, cw - 12, 2); }
      x.fillStyle = '#ffffff'; x.fillRect(i * cw + cw / 2 - 6, j * ch + ch - 7, 12, 4);
    }
  }));
  const getabakoTex = once(() => SS.tex(256, 256, (x, w, h) => { // the shoe lockers: little doors, numbers, name tags
    x.fillStyle = '#c8ccc4'; x.fillRect(0, 0, w, h);
    const cw = w / 6, ch = h / 8;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) {
      x.fillStyle = '#dfe2da'; x.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(i * cw + 2, j * ch + ch - 4, cw - 4, 2);
      x.fillStyle = '#ffffff'; x.fillRect(i * cw + 8, j * ch + 7, cw - 16, 9); x.fillStyle = '#404040'; x.font = '8px sans-serif'; x.fillText(String(1 + i + j * 6), i * cw + 11, j * ch + 14);
      x.fillStyle = '#8a8e88'; x.fillRect(i * cw + cw / 2 - 5, j * ch + ch - 12, 10, 3);
    }
  }));
  const booksTex = once(() => SS.tex(256, 256, (x, w, h) => { // bookshelves: five rows of spines
    x.fillStyle = '#6a4a2e'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 5; r++) { let px = 4; const y0 = r * 51 + 6; while (px < w - 6) { const bw = rand(5, 11), bh = rand(30, 42); x.fillStyle = pick(['#a83a3a', '#3a5a9a', '#2e7a5a', '#d8a83a', '#e8e0d0', '#7a3a8a', '#e87a9a', '#3a3a3a', '#8ab8d8']); x.fillRect(px, y0 + 44 - bh, bw, bh); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(px + 1, y0 + 48 - bh, bw - 2, 2); px += bw + rand(0, 1.5); } x.fillStyle = '#4a3220'; x.fillRect(0, r * 51 + 50, w, 5); }
  }));
  const plateTex = (txt, bg = '#ffffff', ink = '#2a2a2a', w = 128, h = 48, font = 'bold 26px sans-serif') => SS.tex(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, h - 3);
    x.fillStyle = ink; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 1);
  });
  const signTex = (name, cost) => SS.tex(256, 80, (x, w, h) => { // the sign on a paid door
    x.fillStyle = '#fff6f8'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2a0bc'; x.fillRect(0, 0, w, 8); x.fillRect(0, h - 8, w, 8);
    for (let i = 0; i < 6; i++) petal(x, rand(8, w - 8), rand(10, h - 10), 3, rand(0, 6), 'rgba(248,170,200,0.5)');
    x.fillStyle = '#4a2a3a'; x.textAlign = 'center'; x.font = 'bold 26px sans-serif'; x.fillText(name.toUpperCase(), w / 2, 38);
    x.fillStyle = '#d04070'; x.font = 'bold 20px sans-serif'; x.fillText(cost + ' POINTS', w / 2, 64);
  });
  const clockTex = once(() => SS.tex(128, 128, (x, w) => { // a school clock: white face, black hands at ten past four
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#2a2a2a'; x.stroke();
    x.fillStyle = '#2a2a2a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 14px sans-serif';
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * PI * 2 - PI / 2; x.fillText(String(i), 64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48); }
    x.lineCap = 'round'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(-PI / 2 + (4.17 / 12) * PI * 2) * 30, 64 + Math.sin(-PI / 2 + (4.17 / 12) * PI * 2) * 30); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(-PI / 2 + (10 / 60) * PI * 2) * 44, 64 + Math.sin(-PI / 2 + (10 / 60) * PI * 2) * 44); x.stroke();
    x.fillStyle = '#e03030'; x.beginPath(); x.arc(64, 64, 4, 0, 7); x.fill();
  }));
  const curtainTex = once(() => SS.tex(64, 128, (x, w, h) => { // cream curtains, soft folds
    for (let i = 0; i < w; i++) { const v = 0.82 + Math.sin(i * 0.55) * 0.12; x.fillStyle = `rgb(${(246 * v) | 0},${(238 * v) | 0},${(220 * v) | 0})`; x.fillRect(i, 0, 1, h); }
    x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(0, h - 4, w, 4);
  }));

  // ---------------- cherry trees ----------------
  const blossomTex = once(() => SS.tex(128, 128, (x, s) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 170; i++) { const px = rand(0, s), py = rand(0, s), r = rand(2.5, 5), col = pick(['#ffe8f0', '#ffd0e0', '#ffffff', '#f8bcd0']); for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; petal(x, px + Math.cos(a) * r * 0.7, py + Math.sin(a) * r * 0.7, r * 0.6, a, col); } x.fillStyle = '#e8708a'; x.beginPath(); x.arc(px, py, r * 0.25, 0, 7); x.fill(); }
    for (let i = 0; i < 30; i++) blot(x, rand(0, s), rand(0, s), rand(6, 16), '200,110,140', 0.22);
  }));
  const barkTex = once(() => surf('bark', 64, 128, (x, w, h) => { x.fillStyle = '#4a3632'; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '30,20,18' : '120,100,96'},0.4)`; x.fillRect(0, rand(0, h), w, rand(1, 3)); } noise(x, w, h, 400, 0.15); }, 0.6));
  const clumpGeos = once(() => [0, 1, 2].map((k) => { // lumpy blossom clusters
    const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + Math.sin(x * 6 + k) * 0.07 + Math.cos(z * 5 + k * 2) * 0.07 + Math.sin(y * 7 + k * 3) * 0.04; p.setXYZ(i, x * f, y * f * 0.72, z * f); }
    g.computeVertexNormals(); return g;
  }));
  const bloomMats = once(() => [0xf8bcd2, 0xf2a2c0, 0xf6cede, 0xee9ab8].map((c) => std(c, blossomTex(), 0.85, { emissive: 0x6a2a40, emissiveIntensity: 0.16 })));
  // a cheap cherry tree for the views: one trunk, one crown, instanced by the hundred
  const farTreeGeo = once(() => {
    const parts = [], add = (g, x, y, z, s) => { g.scale(s, s * 0.75, s); g.translate(x, y, z); parts.push(g.index ? g.toNonIndexed() : g); };
    add(new THREE.SphereGeometry(1, 8, 6), 0, 4.2, 0, 2.2); add(new THREE.SphereGeometry(1, 8, 6), 1.4, 3.8, 0.6, 1.5); add(new THREE.SphereGeometry(1, 8, 6), -1.3, 3.9, -0.5, 1.6); add(new THREE.SphereGeometry(1, 8, 6), 0.2, 3.6, -1.4, 1.4); add(new THREE.SphereGeometry(1, 8, 6), -0.3, 3.7, 1.4, 1.4);
    const out = new THREE.BufferGeometry(), pos = [], nor = [], uv = [];
    for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return out;
  });
  const farTrunkGeo = once(() => new THREE.CylinderGeometry(0.16, 0.3, 3.4, 6).translate(0, 1.7, 0));
  const poolDeckTex = once(() => tileTex('#d8e8ec', '#cce0e6', 8, 0.9));
  const ofudaTex = once(() => SS.tex(32, 96, (x, w, h) => { // a paper seal: red stamp, black brush strokes
    x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, w, h); x.fillStyle = '#c82828'; x.fillRect(3, 3, w - 6, 3); x.fillRect(3, h - 6, w - 6, 3);
    x.fillStyle = '#1a1210'; x.font = 'bold 16px serif'; x.textAlign = 'center'; x.fillText('封', w / 2, 30); x.font = 'bold 12px serif'; x.fillText('急', w / 2, 52); x.fillText('如', w / 2, 68); x.fillText('律', w / 2, 84);
    x.fillStyle = 'rgba(200,40,40,0.8)'; x.beginPath(); x.arc(w / 2, 44, 6, 0, 7); x.fill();
  }));
  const cracks = (x, w, h, n, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; for (let i = 0; i < n; i++) { let px = w / 2 + rand(-10, 10), py = h * 0.6 + rand(-10, 10); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += rand(-14, 14); py += rand(-14, 14); x.lineTo(px, py); } x.stroke(); } };

  SS.buildGakuen = function (game) {
    matMemo.clear();
    const sc = game.scene, th = game.map.theme, cols = game.cols, rows = game.rows, W = cols * S, D = rows * S, fx = game.fx;
    const T = { update: () => {} };
    game.camera.far = 700; game.camera.updateProjectionMatrix();
    const tile = (c, r) => game.tile(c, r), key = (c, r) => r * cols + c;
    const SOL = '#hjkg', solid = (c, r) => SOL.includes(tile(c, r));
    const doorAt = new Map(game.doors.map((d) => [key(d.c, d.r), d])), secretAt = new Map(game.secrets.map((s) => [key(s.c, s.r), s]));
    const gap = (c, r) => doorAt.has(key(c, r)) || secretAt.has(key(c, r)); // solid now, open later
    const open = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && (!solid(c, r) || gap(c, r));
    const hsh = (c, r, k = 0) => (((c * 73856093) ^ (r * 19349663) ^ (k * 83492791)) >>> 0) % 997;
    const GYM_H = 9;

    // ---------- the four parts: A the grounds, the 1F and the gym; B the 2F; C the 3F; D the roof ----------
    // only the part the camera is in is drawn, so each floor can have its own view out of the windows
    const regionOf = (c, r) => (c >= 48 && r <= 14 ? 3 : r <= 8 ? 1 : r >= 17 && r <= 25 && c <= 45 ? 2 : 0);
    const FLOOR_Y = [0, -4, -8, -12]; // how far down the ground looks from each part
    const grp = [0, 1, 2, 3].map((i) => { const g = new THREE.Group(); g.name = 'gakuen' + 'ABCD'[i]; sc.add(g); return g; });
    const root = [0, 1, 2, 3].map(() => new THREE.Group()); // static, merged into grp[i] at the end
    const inst = (parent, geom, mat, list, shadow = true) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geom, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true; parent.add(im); return im; };
    const bag = new Map(); const put = (reg, what, m) => { const k = reg + '|' + what; if (!bag.has(k)) bag.set(k, []); bag.get(k).push(m); };
    const local = (reg, c, r, dc, dr, y = 0) => { const g = new THREE.Group(); g.position.set(c * S, y, r * S); g.rotation.y = Math.atan2(dc, dr); root[reg].add(g); return g; }; // local +z = (dc, dr)

    function roomAt(c, r) {
      if (c >= 48 && r <= 14) return 'roof';
      if (c === 48 && r === 28) return 'hall'; // the end of the walkway, through the gym wall
      if (c >= 48 && r >= 26 && r <= 40) return 'gym';
      if (r >= 35) return c <= 13 ? 'field' : c >= 53 && c <= 67 && r >= 46 && r <= 56 ? 'pool' : 'yard';
      if (r <= 8) return r <= 2 || (r === 3 && c !== 40) ? 'hall' : c <= 17 ? 'cls' : c <= 26 ? 'music' : c <= 34 ? 'cls' : 'library';
      if (r <= 16) return 'yard';
      if (r <= 25) return r >= 22 || c >= 44 ? 'hall' : c <= 17 ? 'cls' : c <= 25 ? 'art' : c <= 33 ? 'lab' : 'occult';
      if (c >= 45) return 'hall';
      if (c >= 19 && c <= 25 && r >= 29) return 'genkan';
      if (r <= 29) return 'hall';
      return c <= 17 ? 'cls' : c <= 33 ? 'staff' : c <= 40 ? 'infirm' : 'store';
    }
    const className = (c, r) => (r <= 8 ? 2 : r <= 25 ? 3 : 1) + '-' + (c <= 9 ? 'A' : c <= 17 ? 'B' : 'C');
    const isBuilding = (room) => room !== 'yard' && room !== 'field' && room !== 'pool' && room !== 'roof';

    // ---------- floors and ceilings ----------
    const tileUp = SS.geo('gkTileUp', () => new THREE.PlaneGeometry(S, S).rotateX(-PI / 2)), tileDn = SS.geo('gkTileDn', () => new THREE.PlaneGeometry(S, S).rotateX(PI / 2));
    const FLOOR = { hall: linoTex, cls: oakTex, music: oakTex, library: oakTex, art: oakTex, occult: oakTex, staff: oakTex, lab: labTex, genkan: genkanTex, infirm: vinylTex, store: vinylTex, gym: mapleTex, field: dirtTex, pool: poolDeckTex, pave: paveTex };
    const downAt = new Set(), upAt = new Set();
    if (game.links) for (const k in game.links) (game.stairUp[k] ? upAt : downAt).add(+k);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!open(c, r) || downAt.has(key(c, r))) continue;
      const reg = regionOf(c, r), room = roomAt(c, r), ch = tile(c, r);
      let f = room;
      if (room === 'yard') { if (ch === '=' || (gap(c, r) && tile(c + 1, r) === '=')) f = 'pave'; else continue; }
      if (room === 'roof') continue; // the roof is one slab
      if (room === 'pool' && ch === 'w') continue;
      const spin = f === 'pave' || f === 'field' || f === 'hall' ? (hsh(c, r) % 4) * PI / 2 : 0;
      put(reg, 'floor:' + f, M4(c * S, 0.01, r * S, spin));
      if (isBuilding(room) && room !== 'gym' && !upAt.has(key(c, r))) {
        put(reg, 'ceil', M4(c * S, WALL_H, r * S));
        if (ch !== 'L' && (room === 'hall' ? c % 4 === 1 && (r === 1 || r === 23 || r === 27) : c % 3 === 1 && r % 2 === 1)) put(reg, 'tube', M4(c * S, WALL_H, r * S + (room === 'hall' ? S / 2 : 0))); // rows of fluorescent tubes
      }
    }

    // ---------- windows: which outside walls have them, and which way they look ----------
    const winAt = new Map(); // wall tile → { dc, dr, style } (dc, dr: into the room)
    for (let c = 3; c <= 44; c++) {
      if (open(c, 7) && !gap(c, 7)) winAt.set(key(c, 8), { dc: 0, dr: -1, style: 'bal' });    // 2F classrooms: over the courtyard
      if (open(c, 1)) winAt.set(key(c, 0), { dc: 0, dr: 1, style: 'hallbal' });               // 2F corridor: north, over the town
      if (open(c, 18)) winAt.set(key(c, 17), { dc: 0, dr: 1, style: 'bal' });                 // 3F classrooms: over the courtyard
      if (open(c, 33) && !gap(c, 34)) winAt.set(key(c, 34), { dc: 0, dr: -1, style: c >= 19 && c <= 25 ? 'glaz' : 'A' }); // 1F: onto the front yard
    }
    // ---------- glass in the walls between the corridors and the classrooms: you see in from the corridor, and out from your desk ----------
    const inWin = new Set();
    for (const r of [3, 22, 29]) for (let c = 3; c <= 44; c++) {
      if (tile(c, r) !== 'j' || gap(c, r) || tile(c - 1, r) !== 'j' || tile(c + 1, r) !== 'j' || !open(c, r - 1) || !open(c, r + 1)) continue;
      const rm = roomAt(c, r === 22 ? 21 : r + 1); if (rm === 'occult' || rm === 'genkan') continue;
      inWin.add(key(c, r));
    }
    // ---------- walls: a face on every side of a wall tile that you can see ----------
    const FACE_KINDS = {};
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = tile(c, r); if (!SOL.includes(ch) || gap(c, r)) continue;
      const walk2 = ch === '#' && r >= 26 && r <= 34 && c >= 45 && c <= 47; // the walkway's walls
      if (!(ch === 'h' || ch === 'j' || ch === 'k' || walk2)) continue;
      const win = winAt.get(key(c, r));
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr; if (!open(nc, nr)) continue;
        if (win && win.dc === dc && win.dr === dr) continue;
        if (dc === 0 && inWin.has(key(c, r))) continue; // (built below, with its glass)
        const room = roomAt(nc, nr), reg = regionOf(nc, nr);
        if (ch === 'k' && room !== 'gym' && !(nc === 48 && nr === 28)) continue; // the club building and the shed are drawn from outside
        let kind = 'plain';
        if (reg === 3) kind = 'outer';
        else if (room === 'gym' && !gap(nc, nr)) kind = 'gym';
        else if ((r === 25 && dr === -1) || (r === 26 && dr === 1)) kind = 'frost';
        else if (room === 'music') kind = 'music';
        else if (room === 'hall' && ch !== '#') { const h = hsh(c, r, dc + dr * 3) % 23; kind = h < 3 ? 'board' : h === 3 ? 'poster' : h === 4 && r !== 3 && r !== 22 && r !== 29 ? 'hydrant' : 'plain'; }
        FACE_KINDS[kind] = 1;
        put(reg, 'face:' + kind, M4(c * S + dc * S / 2, 0, r * S + dr * S / 2, Math.atan2(dc, dr)));
      }
    }

    // ---------- materials shared by the build ----------
    const M = {
      alu: std(0xc4c8cc, null, 0.35, { metalness: 0.7 }), white: std(0xf2efe8, null, 0.8), cream: std(0xf0e8d6, null, 0.85), sage: std(0xb4c4ba, null, 0.8),
      glass: new THREE.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false }),
      concrete: std(0xd8d4cc, null, 0.9), dark: std(0x2a2a2c, null, 0.7), wood: std(0xb08458, null, 0.7), woodD: std(0x6a4a30, null, 0.75), steel: std(0x8a9094, null, 0.4, { metalness: 0.6 }),
      green: std(0x4a7a5a, null, 0.6), board: std(0x2e5a46, null, 0.9), pinkM: std(0xf4a6c0, null, 0.7), soil: std(0x4a3626, null, 1), red: std(0xc83a3a, null, 0.6),
      cabinet: std(0xffffff, SS.tex(128, 64, (x, w, h) => { x.fillStyle = '#d8c8a8'; x.fillRect(0, 0, w, h); x.fillStyle = '#c4b290'; x.fillRect(4, 8, w / 2 - 6, h - 12); x.fillRect(w / 2 + 2, 8, w / 2 - 6, h - 12); x.fillStyle = '#8a7a5a'; x.fillRect(w / 2 - 10, h / 2 - 2, 6, 4); x.fillRect(w / 2 + 4, h / 2 - 2, 6, 4); x.fillStyle = '#bfae8c'; x.fillRect(0, 0, w, 5); }), 0.7),
      curtain: std(0xffffff, curtainTex(), 0.95, { side: THREE.DoubleSide }),
      outer: std(0xffffff, plainOut(), 0.9), wall: std(0xeae4d8, null, 0.88), porch: std(0xffffff, genkanTex(), 0.8), planter: std(0xa8644a, null, 0.85),
    };
    const outerFace = (w, h) => { const t = plainOut().clone(); t.needsUpdate = true; t.repeat.set(w / 4, h / 4); return std(0xffffff, t, 0.9); };

    // ---------- the corridor windows into the classrooms ----------
    { const glassIn = M.glass.clone(); glassIn.side = THREE.DoubleSide;
      const part = (y0, y1) => { const t = faceMat('plain').map.clone(); t.needsUpdate = true; t.repeat.set(1, (y1 - y0) / WALL_H); t.offset.set(0, y0 / WALL_H); return std(0xffffff, t, 0.85); };
      const partLo = part(0, 0.95), partHi = part(2.25, WALL_H);
      for (const k of inWin) {
        const c = k % cols, r = Math.floor(k / cols), reg = regionOf(c, r === 22 ? 21 : r + 1), g = local(reg, c, r, 0, 1), lo = 0.95, hi = 2.25, gh = hi - lo;
        for (const zz of [1, -1]) { plane(g, 2, lo, partLo, 0, lo / 2, zz, zz > 0 ? 0 : PI); plane(g, 2, WALL_H - hi, partHi, 0, (hi + WALL_H) / 2, zz, zz > 0 ? 0 : PI); } // the same wall as round it, under and over the glass
        box(g, 2.02, 0.04, 2.06, M.white, 0, lo + 0.02, 0, 0, false); plane(g, 2, 2, M.cream, 0, hi, 0, 0, PI / 2); // the sill, the head
        for (const sd of [-1, 1]) plane(g, 2, gh, M.cream, sd * 0.999, lo + gh / 2, 0, -sd * PI / 2); // the sides of the opening
        for (const z of [-0.62, 0.62]) { // sliding panes on both faces, in aluminium
          const gl = plane(g, 1.96, gh - 0.04, glassIn, 0, lo + gh / 2, z); gl.castShadow = false;
          for (const y of [lo + 0.03, hi - 0.03]) box(g, 2, 0.05, 0.07, M.alu, 0, y, z, 0, false);
          box(g, 0.05, gh, 0.07, M.alu, (z < 0 ? -0.02 : 0.02), lo + gh / 2, z, 0, false);
        }
      }
    }
    // ---------- cherry petals blown in through the windows, lying on the floors ----------
    { const pet = [[], [], []], pm = std(0xf8c0d4, null, 0.8, { side: THREE.DoubleSide });
      for (let r = 0; r <= 34; r++) for (let c = 3; c <= 44; c++) {
        if (solid(c, r) || hsh(c, r, 5) % 3) continue;
        const room = roomAt(c, r), reg = regionOf(c, r); if (reg > 2 || !isBuilding(room) || room === 'gym' || room === 'occult') continue;
        for (let i = 0; i < 2 + (hsh(c, r, 6) % 4); i++) pet[reg].push(M4(c * S + rand(-0.9, 0.9), 0.014 + i * 0.0005, r * S + rand(-0.9, 0.9), rand(0, 6.3), rand(0.8, 1.3), 1, rand(0.8, 1.3)));
      }
      const pg = geo('gkFloorPetal', () => new THREE.CircleGeometry(0.028, 6).scale(1, 0.7, 1).rotateX(-PI / 2));
      pet.forEach((l, reg) => inst(grp[reg], pg, pm, l, false));
    }
    // ---------- the windows themselves ----------
    for (const [k, w] of winAt) {
      const c = k % cols, r = Math.floor(k / cols), reg = regionOf(c + w.dc, r + w.dr), g = local(reg, c, r, w.dc, w.dr), st = w.style;
      // local frame: +z into the room; the room-side face of the wall is at z = 1, the outside at z = -1; local +x is world +x when
      // the room is to the south, -x when it is to the north (every window here looks north or south)
      const same = (cc) => { const o = winAt.get(key(cc, r)); return !!o && o.dc === w.dc && o.dr === w.dr; };
      const left = same(c - w.dr), right = same(c + w.dr);
      const lowTop = st === 'glaz' ? 0.06 : 0.9, gz = 0.5;
      if (st === 'bal' || st === 'A') { box(g, 2, 0.9, 0.46, M.cabinet, 0, 0.45, 0.77); box(g, 2, 0.04, 0.5, M.wood, 0, 0.92, 0.75); } // lockers under the window, a wooden top
      else if (st === 'hallbal') { box(g, 2, 0.9, 0.5, M.sage, 0, 0.45, 0.75); box(g, 2, 0.04, 0.52, M.white, 0, 0.92, 0.74); }
      else { box(g, 2, 0.06, 0.5, M.alu, 0, 0.03, 0.75); }
      const gh = 2.75 - lowTop, glass = plane(g, 2, gh, M.glass, 0, lowTop + gh / 2, gz); glass.castShadow = false;
      for (const y of [lowTop + 0.02, 2.74]) box(g, 2, 0.05, 0.1, M.alu, 0, y, gz, 0, false);
      box(g, 0.05, gh, 0.1, M.alu, -0.97, lowTop + gh / 2, gz, 0, false); box(g, 0.06, gh, 0.08, M.alu, 0, lowTop + gh / 2, gz + 0.04, 0, false);
      if (st === 'glaz') box(g, 2, 0.05, 0.08, M.alu, 0, 1.0, gz, 0, false); // a push bar across the glass
      plane(g, 2, WALL_H - 2.75, M.cream, 0, (2.75 + WALL_H) / 2, 1); // the wall over the window
      plane(g, 2, 0.5, M.cream, 0, 2.75, 0.75, 0, PI / 2); // its underside
      if (!right) box(g, 0.05, gh, 0.1, M.alu, 0.97, lowTop + gh / 2, gz, 0, false);
      for (const [s, has] of [[-1, left], [1, right]]) if (!has) plane(g, 2, 3.4 + (st === 'A' ? 0 : 3.6), st === 'A' || st === 'glaz' ? M.cream : M.outer, s * 0.99, st === 'A' || st === 'glaz' ? 1.7 : -0.1, 0, -s * PI / 2); // the end of the row
      if (st !== 'glaz' && hsh(c, r) % 2 === 0) { const cu = box(g, 0.36, 1.86, 0.12, M.curtain, hsh(c, r, 1) % 2 ? -0.8 : 0.8, 1.84, 0.62, 0, false); cu.rotation.z = rand(-0.02, 0.02); }
      if (st !== 'glaz') box(g, 2, 0.03, 0.03, M.alu, 0, 2.8, 0.62, 0, false); // the curtain rail
      // outside the glass
      if (st === 'bal' || st === 'hallbal') { // the balcony: its floor, its concrete parapet, the balcony above
        box(g, 2, 0.24, 1.5, M.concrete, 0, -0.12, -0.25); box(g, 2, 1.05, 0.14, M.outer, 0, 0.52, -0.92); box(g, 2.02, 0.05, 0.2, M.concrete, 0, 1.06, -0.92);
        box(g, 2, 0.26, 1.5, M.concrete, 0, WALL_H + 0.25, -0.25); plane(g, 2, 0.3, M.outer, 0, WALL_H + 0.25, -1.0, PI);
        if (hsh(c, r, 7) % 5 === 0) { const mop = box(g, 0.05, 1.1, 0.05, M.woodD, rand(-0.6, 0.6), 0.55, -0.78); mop.rotation.z = 0.15; } // a broom left out
        plane(g, 2, 4.2, M.outer, 0, -2.2, -1.0, PI); // the wall under the balcony
      } else { // the 1F: a flower box under the windows (a stone porch at the entrance), the floor above jutting out over it
        if (st === 'glaz') box(g, 2, 0.12, 1.5, M.porch, 0, 0.06, -0.25);
        else { box(g, 2, 0.5, 1.3, M.planter, 0, 0.25, -0.3); box(g, 1.9, 0.04, 1.2, M.soil, 0, 0.5, -0.3, 0, false); plane(g, 2, 0.9, M.cream, 0, 0.45, 0.5, PI); }
        plane(g, 2, 1.5, M.cream, 0, 3.4, -0.25, 0, PI / 2); plane(g, 2, 0.65, M.cream, 0, 3.08, 0.5, PI);
        if (st === 'A') for (let i = 0; i < 6; i++) { // tulips and pansies
          const fx0 = -0.8 + i * 0.32 + rand(-0.05, 0.05), fz = -0.3 + rand(-0.4, 0.4);
          stick(g, M.green, [fx0, 0.5, fz], [fx0, 0.78, fz], 0.012, 0.012, 4);
          const bud = new THREE.Mesh(geo('tulip', () => new THREE.SphereGeometry(0.06, 6, 5).scale(1, 1.4, 1)), pick([M.red, M.pinkM, std(0xffd040, null, 0.6), M.white])); bud.position.set(fx0, 0.82, fz); g.add(bud);
        }
      }
    }

    // ---------- the stairs: up into a bright stairwell, or down past a landing ----------
    const stepM = std(0xe4e0d8, null, 0.7), noseM = std(0x5a9a72, null, 0.6), shaftM = std(0xf2ede2, null, 0.9, { side: THREE.BackSide });
    const skyGlow = new THREE.MeshBasicMaterial({ color: 0xe8f4ff });
    const FLN = ['1F', '2F', '3F', 'ROOF'];
    for (const kk in game.links || {}) {
      const k = +kk, c = k % cols, r = Math.floor(k / cols), reg = regionOf(c, r), up = !!game.stairUp[k], a = game.stairExit(c, r), g = local(reg, c, r, a.dc, a.dr);
      if (up) {
        for (let i = 0; i < 6; i++) { const h = 0.3 + i * 0.3; box(g, 1.8, h, 0.33, stepM, 0, h / 2, 0.83 - i * 0.33); box(g, 1.8, 0.025, 0.07, noseM, 0, h + 0.012, 0.96 - i * 0.33, 0, false); }
        for (const s of [-1, 1]) { stick(g, M.alu, [s * 0.86, 1.2, 0.95], [s * 0.86, 2.9, -0.95], 0.025, 0.025); for (const t of [0.95, 0]) stick(g, M.alu, [s * 0.86, 0.3 + (0.95 - t) * 0.9, t], [s * 0.86, 1.2 + (0.95 - t) * 0.9, t], 0.018, 0.018); }
        box(g, S, 3.2, S, shaftM, 0, WALL_H + 1.6, 0, 0, false);
        plane(g, 1.3, 0.9, skyGlow, 0, WALL_H + 1.9, -0.97); // a window up the stairwell
      } else {
        for (const s of [-1, 1]) box(g, 0.1, 3.2, S, M.cream, s * 0.95, -1.6, 0, 0, false);
        box(g, S, 3.2, 0.1, M.cream, 0, -1.6, -0.95, 0, false); box(g, S, 0.05, S, stepM, 0, -2.85, 0, 0, false);
        for (let i = 0; i < 6; i++) { box(g, 1.8, 0.42, 0.33, stepM, 0, -0.21 - i * 0.42, 0.83 - i * 0.33, 0, false); box(g, 1.8, 0.025, 0.07, noseM, 0, -i * 0.42 + 0.012, 0.96 - i * 0.33, 0, false); }
        for (const s of [-1, 1]) { box(g, 0.06, 0.95, 1.9, M.cream, s * 0.92, 0.47, -0.05); box(g, 0.1, 0.05, 1.92, M.alu, s * 0.92, 0.97, -0.05); }
        plane(g, 1.0, 0.6, skyGlow, 0, -1.4, -0.89); // daylight from the landing window below
      }
      const tgt = game.links[k], treg = regionOf(tgt % cols, Math.floor(tgt / cols));
      const t = plateTex((up ? '▲ ' : '▼ ') + FLN[treg], '#2a6a4a', '#ffffff', 128, 48, 'bold 24px sans-serif');
      plane(g, 0.8, 0.3, std(0xffffff, t, 0.6, { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35 }), 0, 2.85, -0.97);
    }

    // ---------- the doors you buy ----------
    const doorMesh = {};
    const localMerge = (o) => { // merges a part that moves (or hides) into a few meshes, in its own space
      const par = o.parent, pos = o.position.clone(), q = o.quaternion.clone();
      par.remove(o); o.position.set(0, 0, 0); o.quaternion.identity();
      const tmp = new THREE.Group(); SS.mergeStatic(o, tmp);
      while (o.children.length) o.remove(o.children[0]);
      for (const m of [...tmp.children]) o.add(m);
      o.position.copy(pos); o.quaternion.copy(q); par.add(o);
    };
    for (const d of game.doors) {
      const c = d.c, r = d.r, reg = regionOf(c, r), ns = open(c, r - 1) || open(c, r + 1);
      const dc = ns ? 0 : open(c + 1, r) ? 1 : -1, dr = ns ? (open(c, r + 1) ? 1 : -1) : 0;
      const kind = d.name === 'Main Entrance' ? 'glass' : d.name === 'Sports Field' || d.name === 'East Yard' ? 'gate' : d.name === 'Library' ? 'wood' : 'steel';
      const g = new THREE.Group(); g.position.set(c * S, 0, r * S); g.rotation.y = Math.atan2(dc, dr); grp[reg].add(g);
      const oz = kind === 'glass' ? -0.5 : 0, leaves = [];
      const st = new THREE.Group(); g.add(st); // the frame and the sign: never move
      for (const s of [-1, 1]) {
        const lf = new THREE.Group(); lf.position.set(kind === 'gate' ? s * 0.95 : s * 0.47, 0, oz); g.add(lf); leaves.push(lf);
        const ox = kind === 'gate' ? -s * 0.47 : 0;
        if (kind === 'glass') { for (const y of [0.04, 2.26]) box(lf, 0.92, 0.08, 0.05, M.alu, ox, y, 0); for (const a of [-0.43, 0.43]) box(lf, 0.06, 2.3, 0.05, M.alu, ox + a, 1.15, 0); const gl = plane(lf, 0.78, 2.1, M.glass, ox, 1.17, 0.03); gl.castShadow = false; plane(lf, 0.78, 2.1, M.glass, ox, 1.17, -0.03, PI); box(lf, 0.5, 0.04, 0.06, M.alu, ox - s * 0.1, 1.0, 0.05); }
        else if (kind === 'steel') { box(lf, 0.92, 2.3, 0.06, std(0x6a8a7a, null, 0.5, { metalness: 0.4 }), ox, 1.15, 0); box(lf, 0.3, 0.4, 0.07, M.glass, ox, 1.6, 0); box(lf, 0.06, 0.2, 0.1, M.steel, ox - s * 0.36, 1.0, 0); }
        else if (kind === 'wood') { box(lf, 0.92, 2.3, 0.05, std(0xc49a6a, null, 0.6), ox, 1.15, 0); box(lf, 0.5, 0.6, 0.06, M.glass, ox, 1.55, 0); box(lf, 0.04, 0.16, 0.07, M.woodD, ox - s * 0.38, 1.0, 0); }
        else { for (let i = 0; i < 5; i++) box(lf, 0.08, 1.4, 0.05, M.wood, ox - 0.38 + i * 0.19, 0.75, 0); for (const y of [0.25, 1.25]) box(lf, 0.9, 0.08, 0.06, M.wood, ox, y, 0); stick(lf, M.wood, [ox - 0.42, 0.25, 0], [ox + 0.42, 1.25, 0], 0.03, 0.03, 4); }
      }
      if (kind === 'gate') { // a rose arch over the gate in the hedge
        for (const s of [-1, 1]) { box(st, 0.14, 2.9, 0.14, M.white, s * 1.0, 1.45, 0); for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(geo('rose', () => new THREE.SphereGeometry(0.09, 6, 5)), i % 2 ? M.pinkM : M.red); b.position.set(s * (1.0 + rand(-0.08, 0.08)), rand(0.8, 2.8), rand(-0.12, 0.12)); st.add(b); } }
        box(st, 2.3, 0.12, 0.3, M.white, 0, 2.9, 0);
      } else { // the wall over the door, the frame
        box(st, 2, (kind === 'steel' && roomAt(c, r) === 'gym' ? GYM_H : WALL_H) - 2.35, 2, M.cream, 0, ((kind === 'steel' && roomAt(c, r) === 'gym' ? GYM_H : WALL_H) + 2.35) / 2, 0, 0, false);
        for (const s of [-1, 1]) box(st, 0.08, 2.4, 0.2, kind === 'wood' ? M.woodD : M.alu, s * 0.97, 1.2, oz, 0, false);
      }
      const sm = (() => { const t = signTex(d.name, d.cost); return std(0xffffff, t, 0.7, { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }); })();
      for (const s of [-1, 1]) { const p = plane(st, 1.3, 0.4, sm, 0, kind === 'gate' ? 2.6 : 2.62, s * (kind === 'gate' ? 0.08 : 1.02), s > 0 ? 0 : PI); p.castShadow = false; }
      const chain = new THREE.Group(); g.add(chain); // a chain across, and a padlock: gone once it is bought
      for (const s of [-1, 1]) { const ch = box(chain, 1.9, 0.04, 0.03, M.steel, 0, 1.12, oz + s * 0.12); ch.rotation.z = 0.04; }
      const lock = box(chain, 0.14, 0.18, 0.08, std(0xd8b040, null, 0.4, { metalness: 0.7 }), 0.15, 1.04, oz + 0.14);
      for (const part of [st, chain, ...leaves]) localMerge(part); // a door is a dozen draws, not forty
      doorMesh[d.i] = { leaves, kind, t: -1, chain };
    }
    T.openDoor = (d) => { const m = doorMesh[d.i]; if (!m) return; m.t = 0; if (SS.WorldFx) SS.WorldFx.drop(game, [m.chain], { x: d.c * 2, z: d.r * 2 }); m.chain.visible = false; };

    // ---------- the sealed club room: a cracked wall with paper seals on it ----------
    const secretMesh = {};
    for (const s of game.secrets) {
      const reg = regionOf(s.c, s.r + 1), x = s.c * S, z = s.r * S, wm = faceMat('plain');
      const crackTex = SS.tex(128, 128, (x2, w, h) => { x2.clearRect(0, 0, w, h); cracks(x2, w, h, 9, 'rgba(40,30,30,0.85)', 1.6); cracks(x2, w, h, 5, 'rgba(40,30,30,0.6)', 2.5); blot(x2, w / 2, h * 0.6, 26, '40,30,30', 0.3); });
      const m = new THREE.Mesh(new THREE.BoxGeometry(S, WALL_H, S), wm); m.position.set(x, WALL_H / 2, z); m.receiveShadow = m.castShadow = true; grp[reg].add(m);
      const overlay = new THREE.Mesh(new THREE.BoxGeometry(S + 0.02, WALL_H - 0.02, S + 0.02), new THREE.MeshStandardMaterial({ map: crackTex, transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.9 })); overlay.position.copy(m.position); grp[reg].add(overlay);
      const seals = new THREE.Group(); grp[reg].add(seals);
      const om = std(0xffffff, ofudaTex(), 0.9, { side: THREE.DoubleSide });
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const p = plane(seals, 0.22, 0.66, om, x - 0.5 + i * 0.5 + rand(-0.1, 0.1), rand(1.3, 2.0), z + sd * 1.025, sd > 0 ? 0 : PI); p.rotation.z = rand(-0.25, 0.25); }
      secretMesh[s.i] = { m, overlay, seals, reg };
    }
    T.crackSecret = (s, point, normal) => { if (fx.dirtBurst) fx.dirtBurst(point.clone().addScaledVector(normal, 0.05), 8); const sm = secretMesh[s.i]; if (sm) sm.overlay.material.opacity = Math.min(1, 0.4 + 0.6 * (1 - Math.max(0, s.hp) / 450)); };
    T.breakSecret = (s) => {
      const sm = secretMesh[s.i]; if (!sm) return; const gg = grp[sm.reg]; gg.remove(sm.m); gg.remove(sm.overlay); gg.remove(sm.seals);
      const p = new V3(s.c * S, 1.2, s.r * S);
      if (fx.dirtBurst) { fx.dirtBurst(p, 40); fx.dirtBurst(p.clone().setY(0.3), 30); }
      const rubble = new THREE.Group(); rubble.userData.noCollide = true;
      for (let i = 0; i < 14; i++) { const b = box(rubble, rand(0.15, 0.4), rand(0.1, 0.25), rand(0.15, 0.4), M.cream, s.c * S + rand(-0.9, 0.9), rand(0.05, 0.15), s.r * S + rand(-0.9, 0.9), rand(0, 3)); b.rotation.x = rand(0, 1); }
      for (let i = 0; i < 4; i++) { const p2 = plane(rubble, 0.22, 0.66, std(0xffffff, ofudaTex(), 0.9, { side: THREE.DoubleSide }), s.c * S + rand(-0.8, 0.8), 0.02, s.r * S + rand(-0.8, 0.8), rand(0, 6), -PI / 2); p2.castShadow = false; }
      gg.add(rubble);
    };

    // ---------- furniture ----------
    const part = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => [g, x, y, z, rx, ry, rz, sx, sy, sz];
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r0, r1, h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n);
    // a student's desk and chair (the desk faces local -z, the way the class looks)
    const deskWood = SS.mergeParts('gkDeskW', () => [part(B(0.62, 0.03, 0.44), 0, 0.7, 0), part(B(0.4, 0.025, 0.38), 0, 0.43, 0.42), part(B(0.4, 0.26, 0.02), 0, 0.72, 0.62, -0.08)]);
    const deskSteel = SS.mergeParts('gkDeskS', () => {
      const out = [part(B(0.56, 0.12, 0.36), 0, 0.6, 0.01)];
      for (const [a, b] of [[-0.28, -0.19], [0.28, -0.19], [-0.28, 0.19], [0.28, 0.19]]) out.push(part(C(0.012, 0.012, 0.69, 5), a, 0.345, b));
      for (const [a, b] of [[-0.18, 0.26], [0.18, 0.26], [-0.18, 0.58], [0.18, 0.58]]) out.push(part(C(0.01, 0.01, 0.42, 5), a, 0.21, b));
      out.push(part(C(0.01, 0.01, 0.34, 5), -0.18, 0.62, 0.6, 0, 0, 0), part(C(0.01, 0.01, 0.34, 5), 0.18, 0.62, 0.6));
      return out;
    });
    const bagGeo = SS.mergeParts('gkBag', () => [part(B(0.32, 0.24, 0.09), 0, 0, 0), part(B(0.33, 0.1, 0.1), 0, 0.09, 0.01)]);
    const lists = { dw: [], ds: [], bag: [], book: [] };
    const addDesk = (reg, x, z, ry) => {
      const j = rand(-0.06, 0.06), m = M4(x, 0, z, ry + j);
      lists.dw.push([reg, m]); lists.ds.push([reg, m]);
      if (Math.random() < 0.55) lists.bag.push([reg, M4(x + Math.cos(ry) * 0.33, 0.55, z - Math.sin(ry) * 0.33, ry + PI / 2 + j)]);
      if (Math.random() < 0.35) lists.book.push([reg, M4(x + rand(-0.15, 0.15), 0.73, z + rand(-0.1, 0.1), ry + rand(-0.5, 0.5))]);
    };
    const facing = (c, r) => { // classrooms with the board to the west look west; on the 3F they look east
      const reg = regionOf(c, r); return reg === 2 ? -PI / 2 : PI / 2; // ry so that local -z points at the board
    };
    const metalDesk = std(0xb8bcb4, null, 0.5, { metalness: 0.3 }), deskTop = std(0x9aa898, null, 0.6);
    const monitor = std(0x1a1a1e, null, 0.4), screenT = SS.tex(64, 48, (x, w, h) => { const g2 = x.createLinearGradient(0, 0, w, h); g2.addColorStop(0, '#bfe4ff'); g2.addColorStop(1, '#ffd8ec'); x.fillStyle = g2; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.fillRect(4, 4, w - 8, 6); for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(40,60,90,0.5)'; x.fillRect(6, 14 + i * 6, rand(20, 50), 2); } });
    const screenM = std(0xffffff, screenT, 0.4, { emissive: 0xffffff, emissiveMap: screenT, emissiveIntensity: 0.6 });
    const books = std(0xffffff, booksTex(), 0.8), shelfWood = std(0x8a6440, null, 0.7);
    const pianoBlack = std(0x0c0c0e, null, 0.15, { metalness: 0.2 }), keysT = SS.tex(128, 16, (x, w, h) => { x.fillStyle = '#f8f6f0'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 4) { x.fillStyle = '#888'; x.fillRect(i, 0, 0.6, h); } for (let i = 0; i < w; i += 4) if ([1, 2, 4, 5, 6].includes((i / 4) % 7)) { x.fillStyle = '#111'; x.fillRect(i - 1.2, 0, 2.4, h * 0.6); } });
    const canvasArt = [0, 1, 2, 3].map((k) => { const t = SS.tex(64, 80, (x, w, h) => {
      x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, w, h);
      if (k === 0) { x.fillStyle = '#bfe0f4'; x.fillRect(0, 0, w, h * 0.6); x.fillStyle = '#7ab060'; x.fillRect(0, h * 0.6, w, h); x.fillStyle = '#5a3a30'; x.fillRect(w * 0.45, h * 0.3, 4, h * 0.4); for (let i = 0; i < 40; i++) petal(x, w / 2 + rand(-18, 18), h * 0.3 + rand(-14, 10), 3, rand(0, 6), pick(PET)); }
      else if (k === 1) { x.fillStyle = '#ffe8a8'; x.beginPath(); x.arc(w / 2, h / 2, 20, 0, 7); x.fill(); x.fillStyle = '#ff9ab4'; x.beginPath(); x.arc(w / 2 - 6, h / 2 - 4, 3, 0, 7); x.arc(w / 2 + 6, h / 2 - 4, 3, 0, 7); x.fill(); x.strokeStyle = '#a04060'; x.lineWidth = 2; x.beginPath(); x.arc(w / 2, h / 2 + 4, 6, 0.2, 2.9); x.stroke(); }
      else if (k === 2) { x.fillStyle = '#ffd0dc'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffffff'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0, i * 18); x.quadraticCurveTo(w / 2, i * 18 + 12, w, i * 18); x.stroke(); } }
      else { x.fillStyle = '#e8e4dc'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4a4a4a'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(w / 2, h / 2, 14, 20, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(w / 2 - 14, h / 2 + 20); x.lineTo(w / 2 + 14, h / 2 + 20); x.stroke(); }
    }); return std(0xffffff, t, 0.9); });
    const flaskCols = [0x60e0ff, 0xff70c0, 0x90ff70, 0xffd040].map((c) => std(c, null, 0.2, { transparent: true, opacity: 0.75, emissive: c, emissiveIntensity: 0.35 }));
    const sheet = std(0xf6f6f2, null, 0.9), pinkCurtain = std(0xf8c8d8, null, 0.95, { side: THREE.DoubleSide });
    const lockerFace = std(0xffffff, getabakoTex(), 0.6, { metalness: 0.2 });
    const classDone = new Set();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = tile(c, r), room = roomAt(c, r), reg = regionOf(c, r), x = c * S, z = r * S;
      if (!isBuilding(room)) continue;
      if (ch === 'd' && room === 'cls') { const ry = facing(c, r); for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) addDesk(reg, x + a, z + b, ry); }
      else if (ch === 't') { // the teacher's desk, then the lectern
        const g = local(reg, c, r, 0, 1), ry = facing(c, r), first = tile(c, r - 1) !== 't';
        g.rotation.y = ry; // local -z: the board, +z: the class
        if (first) { box(g, 1.3, 0.04, 0.7, deskTop, 0, 0.74, 0); box(g, 1.24, 0.7, 0.64, metalDesk, 0, 0.36, 0); box(g, 0.3, 0.08, 0.22, std(0xe8e0c8, null, 0.8), 0.3, 0.8, 0.05); box(g, 0.24, 0.12, 0.24, std(0x6a8ac8, null, 0.6), -0.4, 0.82, -0.1); }
        else { box(g, 0.9, 1.05, 0.5, M.wood, 0, 0.525, 0.4); box(g, 0.95, 0.04, 0.58, M.woodD, 0, 1.07, 0.4); box(g, 0.34, 0.03, 0.26, std(0x2a3a6a, null, 0.7), 0, 1.1, 0.4); }
      }
      else if (ch === 'd' && room === 'music') { const g = local(reg, c, r, 1, 0); for (const a of [-0.5, 0.5]) { box(g, 0.4, 0.04, 0.38, std(0x3a3a40, null, 0.6), a, 0.44, 0.3); box(g, 0.4, 0.4, 0.03, std(0x3a3a40, null, 0.6), a, 0.66, 0.48); for (const b of [-1, 1]) box(g, 0.03, 0.44, 0.34, M.steel, a + b * 0.18, 0.22, 0.3); stick(g, M.dark, [a, 0, -0.3], [a, 1.0, -0.3], 0.012, 0.012, 4); const st2 = box(g, 0.44, 0.3, 0.02, M.dark, a, 1.1, -0.3); st2.rotation.x = -0.3; } }
      else if (ch === 'a' && tile(c - 1, r) !== 'a') { // the grand piano, its lid up
        const g = local(reg, c, r, 0, 1); g.position.x += 1;
        const body = new THREE.Mesh(geo('piano', () => { const sh = new THREE.Shape(); sh.moveTo(-0.75, -0.8); sh.lineTo(0.75, -0.8); sh.lineTo(0.75, 0.2); sh.quadraticCurveTo(0.7, 0.9, 0.1, 1.0); sh.quadraticCurveTo(-0.5, 1.05, -0.75, 0.6); sh.lineTo(-0.75, -0.8); const e = new THREE.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: false }); e.rotateX(-PI / 2); return e; }), pianoBlack);
        body.position.y = 0.62; body.castShadow = true; g.add(body);
        const lidG = new THREE.Group(); lidG.position.set(0.75, 0.95, 0); lidG.rotation.z = -0.5; g.add(lidG);
        const lid = new THREE.Mesh(body.geometry, pianoBlack); lid.scale.y = 0.06; lid.position.set(-0.75, 0, 0); lidG.add(lid); stick(g, M.dark, [-0.3, 0.95, -0.1], [-0.3, 1.62, -0.1], 0.01, 0.01, 4);
        for (const [a, b] of [[-0.6, -0.65], [0.6, -0.65], [0, 0.85]]) cyl(g, 0.05, 0.04, 0.62, pianoBlack, a, 0.31, -b, 6);
        plane(g, 1.4, 0.18, std(0xffffff, keysT, 0.4), 0, 0.86, 0.9, 0, -PI / 2);
        box(g, 0.8, 0.06, 0.36, pianoBlack, 0, 0.48, 1.35); for (const a of [-0.35, 0.35]) box(g, 0.05, 0.46, 0.05, pianoBlack, a, 0.23, 1.35);
      }
      else if (ch === 's' && room === 'library') { const m = new THREE.Mesh(geo('shelfLib', () => B(1.8, 2.1, 1.6)), [books, books, shelfWood, shelfWood, books, books]); m.position.set(x, 1.05, z); m.castShadow = m.receiveShadow = true; root[reg].add(m); }
      else if (ch === 'd' && room === 'library') { const g = local(reg, c, r, 0, 1); box(g, 1.6, 0.05, 1.2, M.wood, 0, 0.74, 0); for (const [a, b] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]]) box(g, 0.06, 0.72, 0.06, M.woodD, a, 0.36, b); for (const b of [-0.8, 0.8]) { box(g, 0.42, 0.04, 0.4, M.wood, 0, 0.45, b); box(g, 0.42, 0.45, 0.04, M.wood, 0, 0.68, b * 1.24); } box(g, 0.2, 0.05, 0.28, pick([M.red, std(0x3a5a9a, null, 0.7)]), rand(-0.4, 0.4), 0.79, rand(-0.3, 0.3)); }
      else if (ch === 'd' && room === 'art') { // an easel with a painting on it, a stool
        const g = local(reg, c, r, 0, 1); g.rotation.y = rand(-0.4, 0.4) + PI;
        stick(g, M.wood, [-0.3, 0, 0.15], [-0.05, 1.7, 0], 0.02, 0.02, 4); stick(g, M.wood, [0.3, 0, 0.15], [0.05, 1.7, 0], 0.02, 0.02, 4); stick(g, M.wood, [0, 0, -0.35], [0, 1.6, 0], 0.02, 0.02, 4);
        box(g, 0.66, 0.04, 0.08, M.wood, 0, 0.82, 0.12); const cv = box(g, 0.6, 0.76, 0.03, M.white, 0, 1.22, 0.12); cv.rotation.x = -0.1;
        const art = plane(g, 0.56, 0.7, pick(canvasArt), 0, 1.22, 0.14); art.rotation.x = -0.1;
        cyl(g, 0.17, 0.17, 0.04, M.wood, 0, 0.55, 0.8, 10); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; stick(g, M.wood, [Math.cos(a) * 0.12, 0, 0.8 + Math.sin(a) * 0.12], [Math.cos(a) * 0.08, 0.54, 0.8 + Math.sin(a) * 0.08], 0.015, 0.015, 4); }
      }
      else if (ch === 'd' && room === 'lab') { // a lab bench: black top, white cupboards, a tap, flasks
        const g = local(reg, c, r, 0, 1);
        box(g, 1.9, 0.82, 1.1, M.white, 0, 0.41, 0); box(g, 1.96, 0.05, 1.16, std(0x1c1c1e, null, 0.3), 0, 0.845, 0);
        stick(g, M.steel, [0, 0.87, 0], [0, 1.2, 0], 0.02, 0.02, 6); stick(g, M.steel, [0, 1.2, 0], [0, 1.2, 0.18], 0.018, 0.018, 6);
        for (let i = 0; i < 3; i++) { const f = cyl(g, 0.03, 0.07, 0.16, pick(flaskCols), rand(-0.8, -0.3) + i * 0.5, 0.95, rand(-0.4, 0.4), 8); f.castShadow = false; }
        if (hsh(c, r) % 2) { box(g, 0.14, 0.04, 0.18, M.dark, 0.6, 0.89, 0.2); stick(g, M.dark, [0.6, 0.9, 0.2], [0.6, 1.2, 0.15], 0.025, 0.02, 6); cyl(g, 0.03, 0.03, 0.12, M.dark, 0.6, 1.25, 0.12, 6); } // a microscope
      }
      else if (ch === 's' && room === 'lab') { // the specimen cupboard, and the skeleton model standing next to it
        const g = local(reg, c, r, 0, 1); box(g, 1.2, 1.9, 0.45, M.white, -0.3, 0.95, 0.5); plane(g, 1.1, 1.7, M.glass, -0.3, 1.0, 0.27, PI);
        for (let i = 0; i < 6; i++) cyl(g, 0.06, 0.06, 0.18, pick(flaskCols), -0.7 + (i % 3) * 0.35, i < 3 ? 1.3 : 0.75, 0.5, 8);
        const bone = std(0xf4efe0, null, 0.6), sx = 0.6;
        const skull = new THREE.Mesh(geo('skull', () => new THREE.SphereGeometry(0.11, 10, 8).scale(1, 1.15, 1.05)), bone); skull.position.set(sx, 1.62, 0.3); g.add(skull);
        stick(g, bone, [sx, 1.5, 0.3], [sx, 0.9, 0.3], 0.025, 0.025, 5); for (let i = 0; i < 5; i++) { const rb = new THREE.Mesh(geo('rib', () => new THREE.TorusGeometry(0.11 - 0.01, 0.012, 4, 12, PI * 1.4)), bone); rb.position.set(sx, 1.42 - i * 0.07, 0.3); rb.rotation.x = PI / 2; g.add(rb); }
        for (const s of [-1, 1]) { stick(g, bone, [sx + s * 0.14, 1.44, 0.3], [sx + s * 0.2, 1.0, 0.34], 0.018, 0.016, 5); stick(g, bone, [sx + s * 0.08, 0.92, 0.3], [sx + s * 0.1, 0.1, 0.3], 0.02, 0.018, 5); }
        stick(g, M.steel, [sx, 0, 0.3], [sx, 0.9, 0.3], 0.015, 0.015, 5); cyl(g, 0.18, 0.2, 0.04, M.steel, sx, 0.02, 0.3, 10);
      }
      else if (ch === 'd' && room === 'occult') { // a round table with a crystal ball and candles
        if (classDone.has('occult')) continue; classDone.add('occult');
        const g = local(reg, 36, 19, 0, 1); g.position.x += 1; g.position.z += 1;
        cyl(g, 0.8, 0.8, 0.05, std(0x2a1838, null, 0.6), 0, 0.74, 0, 16); cyl(g, 0.82, 0.9, 0.7, std(0x3a1a4a, null, 0.95), 0, 0.36, 0, 16);
        const orb = new THREE.Mesh(geo('orb', () => new THREE.SphereGeometry(0.16, 16, 12)), std(0xc8a0ff, null, 0.05, { emissive: 0x9a60ff, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 })); orb.position.set(0, 0.95, 0); g.add(orb);
        for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; cyl(g, 0.03, 0.03, 0.14, std(0xf4ecd8, null, 0.8), Math.cos(a) * 0.55, 0.84, Math.sin(a) * 0.55, 6); const fl = new THREE.Mesh(geo('flame', () => new THREE.ConeGeometry(0.018, 0.05, 6)), new THREE.MeshBasicMaterial({ color: 0xffc060 })); fl.position.set(Math.cos(a) * 0.55, 0.94, Math.sin(a) * 0.55); g.add(fl); }
        const circleT = SS.tex(256, 256, (x2, w) => { x2.clearRect(0, 0, w, w); x2.strokeStyle = 'rgba(200,40,60,0.85)'; x2.lineWidth = 4; x2.beginPath(); x2.arc(w / 2, w / 2, w * 0.45, 0, 7); x2.stroke(); x2.beginPath(); x2.arc(w / 2, w / 2, w * 0.38, 0, 7); x2.stroke(); x2.beginPath(); for (let i = 0; i <= 5; i++) { const a = -PI / 2 + (i * 4 * PI) / 5; const px = w / 2 + Math.cos(a) * w * 0.38, py = w / 2 + Math.sin(a) * w * 0.38; if (i) x2.lineTo(px, py); else x2.moveTo(px, py); } x2.stroke(); });
        const circ = plane(root[reg], 3.6, 3.6, std(0xffffff, circleT, 0.9, { transparent: true, depthWrite: false, emissive: 0x801020, emissiveMap: circleT, emissiveIntensity: 0.4 }), 73, 0.02, 39, 0, -PI / 2); circ.castShadow = false;
      }
      else if (ch === 's' && room === 'occult') { const g = local(reg, c, r, 0, 1); box(g, 1.6, 2.0, 0.5, std(0x2a1a22, null, 0.7), 0, 1.0, -0.7); for (let i = 0; i < 3; i++) { const sk = new THREE.Mesh(geo('skull', () => new THREE.SphereGeometry(0.11, 10, 8).scale(1, 1.15, 1.05)), std(0xe8e0cc, null, 0.6)); sk.position.set(-0.5 + i * 0.5, 1.5, -0.5); g.add(sk); } plane(g, 1.4, 0.9, books, 0, 0.6, -0.44); }
      else if (ch === 'd' && room === 'staff') { // office desks pushed together, a computer on each
        const g = local(reg, c, r, 0, 1);
        for (const b of [-0.45, 0.45]) { box(g, 1.7, 0.04, 0.8, deskTop, 0, 0.72, b); box(g, 0.45, 0.68, 0.7, metalDesk, -0.6, 0.35, b); const mon = box(g, 0.5, 0.32, 0.03, monitor, 0.2, 1.0, b + (b < 0 ? -0.2 : 0.2)); mon.rotation.y = b < 0 ? 0 : PI; plane(g, 0.46, 0.28, screenM, 0.2, 1.0, b + (b < 0 ? -0.18 : 0.18), b < 0 ? 0 : PI); for (let i = 0; i < 3; i++) box(g, 0.24, 0.02 + i * 0.02, 0.3, M.white, -0.3 + rand(-0.1, 0.1), 0.75 + i * 0.02, b + rand(-0.1, 0.1)); }
      }
      else if (ch === 's' && room === 'staff') { const g = local(reg, c, r, 0, 1); for (const a of [-0.45, 0.45]) { box(g, 0.85, 1.4, 0.6, metalDesk, a, 0.7, -0.6); for (let i = 0; i < 4; i++) box(g, 0.7, 0.02, 0.02, M.steel, a, 0.25 + i * 0.33, -0.29); } }
      else if (ch === 'y') { // an infirmary bed, its pink curtain half drawn
        const g = local(reg, c, r, 1, 0);
        box(g, 0.95, 0.12, 1.95, M.steel, 0, 0.5, 0); box(g, 0.92, 0.16, 1.9, sheet, 0, 0.62, 0); box(g, 0.6, 0.12, 0.35, sheet, 0, 0.75, -0.7);
        for (const [a, b] of [[-0.42, -0.9], [0.42, -0.9], [-0.42, 0.9], [0.42, 0.9]]) box(g, 0.04, 0.5, 0.04, M.steel, a, 0.25, b);
        box(g, 0.95, 0.5, 0.04, M.steel, 0, 0.85, -0.97); stick(g, M.steel, [-0.75, 2.6, -1], [-0.75, 2.6, 1], 0.015, 0.015, 4);
        const cu = plane(g, 1.6, 2.0, pinkCurtain, -0.75, 1.6, 0.2, PI / 2); cu.castShadow = false;
      }
      else if (ch === 's' && room === 'infirm') { const g = local(reg, c, r, 0, 1); box(g, 1.4, 1.9, 0.45, M.white, 0, 0.95, -0.72); plane(g, 1.3, 0.9, M.glass, 0, 1.45, -0.49); for (let i = 0; i < 8; i++) box(g, 0.1, 0.14, 0.08, pick([M.white, M.red, std(0x6ab0e0, null, 0.5)]), -0.5 + (i % 4) * 0.3, i < 4 ? 1.25 : 1.6, -0.7); box(g, 0.5, 0.36, 0.1, M.white, 0, 0.6, -0.48); box(g, 0.08, 0.24, 0.11, M.red, 0, 0.6, -0.47); box(g, 0.24, 0.08, 0.11, M.red, 0, 0.6, -0.47); }
      else if (ch === 'd' && room === 'infirm') { const g = local(reg, c, r, 0, -1); box(g, 1.2, 0.04, 0.6, M.wood, 0, 0.72, 0); box(g, 1.16, 0.7, 0.56, M.white, 0, 0.35, 0); box(g, 0.3, 0.2, 0.2, M.pinkM, 0.3, 0.84, 0); }
      else if (ch === 'b' && room === 'store') { // the school store counter: melon bread and sandwiches
        const g = local(reg, c, r, 0, -1); box(g, 2, 0.95, 0.8, M.wood, 0, 0.475, 0); box(g, 2.04, 0.04, 0.84, std(0xf0e6d0, null, 0.5), 0, 0.97, 0);
        for (let i = 0; i < 6; i++) { const mp = new THREE.Mesh(geo('melonpan', () => new THREE.SphereGeometry(0.09, 10, 6, 0, PI * 2, 0, PI / 2)), std(0xf0c870, null, 0.8)); mp.position.set(-0.8 + i * 0.32, 0.99, rand(-0.2, 0.2)); g.add(mp); }
        const sign = SS.tex(128, 48, (x2, w, h) => { x2.fillStyle = '#fff0f4'; x2.fillRect(0, 0, w, h); x2.fillStyle = '#d04070'; x2.font = 'bold 22px sans-serif'; x2.textAlign = 'center'; x2.fillText('購買部', w / 2, 30); x2.font = 'bold 10px sans-serif'; x2.fillText('メロンパン ¥120', w / 2, 44); });
        plane(g, 1.2, 0.45, std(0xffffff, sign, 0.6), 0, 1.6, 0.42).castShadow = false;
      }
      else if (ch === 's' && room === 'genkan') { // the shoe lockers
        const m = new THREE.Mesh(geo('getabako', () => B(1.0, 1.85, 2.0)), [lockerFace, lockerFace, M.white, M.white, M.white, M.white]); m.position.set(x, 0.925, z); m.castShadow = m.receiveShadow = true; root[reg].add(m);
      }
      else if (ch === 'b' && room === 'gym') { // the stage (one piece over the whole 'b' block)
        if (classDone.has('stage')) continue; classDone.add('stage');
        const sx0 = 53 * S - 1, sx1 = 64 * S + 1, sz0 = 27 * S - 1, sz1 = 28 * S + 1, cx = (sx0 + sx1) / 2;
        box(root[reg], sx1 - sx0, 1.0, sz1 - sz0, std(0xffffff, mapleTex(), 0.6), cx, 0.5, (sz0 + sz1) / 2);
        box(root[reg], sx1 - sx0 + 0.02, 0.9, 0.04, std(0x7a3a2a, null, 0.7), cx, 0.45, sz1 + 0.01);
        const velvet = std(0xa8203a, null, 0.95, { side: THREE.DoubleSide });
        for (const s of [-1, 1]) { const cu = new THREE.Mesh(geo('stageCurtain', () => { const g2 = new THREE.PlaneGeometry(4, 6.2, 24, 1), p = g2.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7) * 0.12); g2.computeVertexNormals(); return g2; }), velvet); cu.position.set(cx + s * ((sx1 - sx0) / 2 - 2), 4.1, sz1 - 0.4); root[reg].add(cu); }
        const val = new THREE.Mesh(geo('valance', () => { const g2 = new THREE.PlaneGeometry(24, 0.9, 60, 1), p = g2.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 6) * 0.08); g2.computeVertexNormals(); return g2; }), velvet); val.position.set(cx, 6.75, sz1 - 0.35); root[reg].add(val);
        const banner = SS.tex(512, 96, (x2, w, h) => { x2.fillStyle = '#ffffff'; x2.fillRect(0, 0, w, h); x2.fillStyle = '#c8203a'; x2.fillRect(0, 0, w, 6); x2.fillRect(0, h - 6, w, 6); x2.fillStyle = '#1a1a1a'; x2.font = 'bold 52px serif'; x2.textAlign = 'center'; x2.fillText('祝 入学式', w / 2, 66); for (let i = 0; i < 10; i++) petal(x2, rand(10, w - 10), rand(10, h - 10), 5, rand(0, 6), 'rgba(248,160,190,0.6)'); });
        plane(root[reg], 9, 1.7, std(0xffffff, banner, 0.8), cx, 5.6, sz0 + 0.35).castShadow = false;
        const crest = SS.tex(128, 128, (x2, w) => { x2.fillStyle = '#ffffff'; x2.beginPath(); x2.arc(64, 64, 62, 0, 7); x2.fill(); x2.fillStyle = '#e8708a'; for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i / 5) * PI * 2; x2.save(); x2.translate(64 + Math.cos(a) * 26, 64 + Math.sin(a) * 26); x2.rotate(a + PI / 2); x2.beginPath(); x2.ellipse(0, 0, 18, 26, 0, 0, 7); x2.fill(); x2.restore(); } x2.fillStyle = '#ffd040'; x2.beginPath(); x2.arc(64, 64, 12, 0, 7); x2.fill(); x2.strokeStyle = '#c8203a'; x2.lineWidth = 5; x2.beginPath(); x2.arc(64, 64, 60, 0, 7); x2.stroke(); });
        plane(root[reg], 1.6, 1.6, std(0xffffff, crest, 0.6, { transparent: true }), cx, 8.1, sz0 + 0.33).castShadow = false;
        box(root[reg], 1.1, 1.1, 0.6, M.wood, cx, 1.55, (sz0 + sz1) / 2); // the lectern on the stage
        for (const s of [-1, 1]) { const pot = cyl(root[reg], 0.3, 0.24, 0.5, std(0x8a5a3a, null, 0.8), cx + s * 3, 1.25, sz1 - 0.6, 10); for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(geo('rose', () => new THREE.SphereGeometry(0.09, 6, 5)), i % 3 ? M.pinkM : M.white); b.position.set(pot.position.x + rand(-0.3, 0.3), 1.6 + rand(0, 0.5), pot.position.z + rand(-0.3, 0.3)); b.scale.setScalar(1.6); root[reg].add(b); } }
      }
      else if (ch === 'x' && room === 'gym') { // stacked folding chairs on a cart, or the vaulting box
        const g = local(reg, c, r, 0, 1);
        if (c >= 60) { for (let i = 0; i < 5; i++) box(g, 1.2 - i * 0.12, 0.22, 0.8, i === 4 ? std(0xf4f0e8, null, 0.8) : M.wood, 0, 0.11 + i * 0.22, 0); }
        else { box(g, 1.2, 0.12, 0.7, M.steel, 0, 0.12, 0); for (let i = 0; i < 12; i++) { const ch2 = box(g, 0.44, 0.9, 0.05, std(0x8a9098, null, 0.4, { metalness: 0.5 }), 0, 0.65, -0.3 + i * 0.055); ch2.rotation.x = 0.12; } }
      }
    }
    for (const [k, mat, geom] of [['dw', M.wood, deskWood], ['ds', M.steel, deskSteel], ['bag', std(0x2a3450, null, 0.7), bagGeo], ['book', std(0xe86a8a, null, 0.7), geo('book', () => B(0.18, 0.03, 0.25))]]) {
      for (let reg = 0; reg < 3; reg++) inst(grp[reg], geom, mat, lists[k].filter((p) => p[0] === reg).map((p) => p[1]), k !== 'book');
    }

    // ---------- each classroom: the board, the clock, the cubbies, its name by the door ----------
    const boardFrame = std(0x8a6a44, null, 0.7);
    const ROOMS = [[3, 4, 1, 'w'], [11, 4, 1, 'w'], [28, 4, 1, 'w'], [3, 18, 2, 'e'], [11, 18, 2, 'e'], [3, 30, 0, 'w'], [11, 30, 0, 'w']];
    ROOMS.forEach(([c0, r0, reg, front], i) => {
      const name = className(c0, r0), zc = (r0 + 1.5) * S, west = front === 'w';
      const fx0 = west ? (c0 - 0.5) * S + 0.04 : (c0 + 6.5) * S - 0.04, bx = west ? (c0 + 6.5) * S - 0.04 : (c0 - 0.5) * S + 0.04, ry = west ? PI / 2 : -PI / 2;
      const g = new THREE.Group(); g.position.set(fx0, 0, zc); g.rotation.y = ry; root[reg].add(g); // local +z: into the room
      box(g, 4.6, 1.3, 0.05, boardFrame, 0, 1.6, 0.03); plane(g, 4.4, 1.15, std(0xffffff, boardTex(name, i), 0.9), 0, 1.6, 0.06);
      box(g, 4.4, 0.05, 0.12, boardFrame, 0, 0.98, 0.1); for (let k = 0; k < 4; k++) box(g, 0.08, 0.02, 0.02, pick([M.white, M.pinkM, std(0xffe060, null, 0.8)]), -1.6 + k * 0.2, 1.01, 0.1, 0, false);
      const clk = new THREE.Mesh(geo('clock', () => new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20).rotateX(PI / 2)), [M.white, std(0xffffff, clockTex(), 0.5), M.white]); clk.position.set(0, 2.72, 0.04); g.add(clk);
      box(g, 0.34, 0.24, 0.12, M.white, 1.9, 2.8, 0.08); // the speaker
      const b = new THREE.Group(); b.position.set(bx, 0, zc); b.rotation.y = -ry; root[reg].add(b); // the back wall: cubbies and a notice board
      plane(b, 3.6, 1.0, std(0xffffff, cubbyTex(), 0.8), 0, 0.5, 0.33); box(b, 3.7, 1.02, 0.34, std(0xd8c4a0, null, 0.8), 0, 0.5, 0.15); box(b, 3.0, 0.9, 0.03, std(0xc49a64, null, 0.9), 0, 2.0, 0.02);
      for (let k = 0; k < 4; k++) plane(b, 0.36, 0.48, std(0xffffff, SS.tex(36, 48, (x2, w, h) => flyer(x2, 1, 1, w - 2, h - 2, pick(['#fff4f8', '#f4fbff', '#fffbe8']), pick(['#e0508a', '#3a70c8', '#30a060']))), 0.9), -1.1 + k * 0.72, 2.0, 0.04).castShadow = false;
      // the class plate over the door from the corridor
      // (it sticks out from the wall beside the doorway, so you can read it down the corridor)
      const pz = reg === 2 ? (r0 + 4) * S + 1 + 0.32 : (r0 - 1) * S - 1 - 0.32;
      const t = plateTex(name, '#ffffff', '#2a2a2a', 96, 40, 'bold 24px sans-serif'), pm = std(0xffffff, t, 0.6);
      const p = new THREE.Mesh(geo('classPlate', () => B(0.6, 0.24, 0.04)), [M.white, M.white, M.white, M.white, pm, pm]);
      p.position.set((c0 + 1) * S - 1.3, 2.8, pz); p.rotation.y = PI / 2; p.castShadow = true; root[reg].add(p);
    });
    // the occult room's windows: blacked out with heavy purple curtains
    const darkCurtain = std(0x3a1a4a, null, 0.95, { side: THREE.DoubleSide });
    for (let c = 35; c <= 42; c++) { const cu = plane(root[2], 2.02, 2.0, darkCurtain, c * S, 1.8, 17 * S + 0.55); cu.castShadow = false; }

    // ---------- the instanced floors, ceilings and walls ----------
    const floorMats = {}, floorMat = (f) => floorMats[f] || (floorMats[f] = std(0xffffff, FLOOR[f](), f === 'gym' || f === 'hall' || f === 'genkan' ? 0.42 : f === 'pave' || f === 'field' ? 0.95 : 0.65));
    const tubeM = new THREE.MeshBasicMaterial({ color: 0xfffcf0 });
    const ceilMat = std(0xffffff, ceilTex(), 0.95, { emissive: 0xffffff, emissiveMap: ceilTex(), emissiveIntensity: 0.42 }); // lit from below by the tubes
    const faceGeo = geo('face', () => new THREE.PlaneGeometry(S, WALL_H).translate(0, WALL_H / 2, 0)), gymGeo = geo('gymFace', () => new THREE.PlaneGeometry(S, GYM_H).translate(0, GYM_H / 2, 0));
    const GW = (h) => 720 - h * 80, gwT = GW(7.8), gwB = GW(5.4); // the gym's high windows, 5.4 to 7.8 m up
    const gymWall = std(0xffffff, SS.tex(160, 720, (x, w, h) => {
      x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, h); noise(x, w, h, 900, 0.04);
      const wy = GW(2.4); for (let i = 0; i < w; i += 20) { x.fillStyle = `rgb(${(200 + rand(-10, 10)) | 0},${(160 + rand(-10, 10)) | 0},${(110 + rand(-8, 8)) | 0})`; x.fillRect(i, wy, 20, h - wy); x.fillStyle = 'rgba(60,36,16,0.35)'; x.fillRect(i, wy, 1.2, h - wy); }
      x.fillStyle = '#7a5a3a'; x.fillRect(0, wy - 6, w, 6);
      x.fillStyle = '#c0c8cc'; x.fillRect(10, gwT - 4, w - 20, gwB - gwT + 8);
      const gr = x.createLinearGradient(0, gwT, 0, gwB); gr.addColorStop(0, '#dff0ff'); gr.addColorStop(1, '#f8fbff'); x.fillStyle = gr; x.fillRect(14, gwT, w - 28, gwB - gwT);
      x.fillStyle = '#b0b8bc'; x.fillRect(w / 2 - 3, gwT, 6, gwB - gwT); x.fillRect(14, (gwT + gwB) / 2 - 2, w - 28, 4);
      x.fillStyle = '#5a6a62'; x.fillRect(0, gwB + 18, w, 8); for (let i = 0; i < w; i += 16) x.fillRect(i, gwB + 26, 3, 50); x.fillRect(0, gwB + 74, w, 4); // the gallery rail under them
    }), 0.8, { emissive: 0xffffff, emissiveIntensity: 0.8, emissiveMap: SS.tex(160, 720, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#9a9a9a'; x.fillRect(14, gwT, w / 2 - 17, gwB - gwT); x.fillRect(w / 2 + 3, gwT, w / 2 - 17, gwB - gwT); }) });
    for (const [k, list] of bag) {
      const i = k.indexOf('|'), R = +k.slice(0, i), what = k.slice(i + 1);
      if (what.startsWith('face:')) { const kind = what.slice(5); inst(grp[R], kind === 'gym' ? gymGeo : faceGeo, kind === 'outer' ? M.outer : kind === 'gym' ? gymWall : faceMat(kind), list); }
      else if (what.startsWith('floor:')) inst(grp[R], tileUp, floorMat(what.slice(6)), list, false);
      else if (what === 'ceil') inst(grp[R], tileDn, ceilMat, list);
      else if (what === 'tube') {
        inst(grp[R], geo('tubeBox', () => new THREE.BoxGeometry(1.5, 0.05, 0.36).translate(0, -0.03, 0)), M.white, list, false);
        inst(grp[R], SS.mergeParts('gkTubes', () => [-0.09, 0.09].map((z) => [new THREE.CylinderGeometry(0.026, 0.026, 1.36, 6), 0, -0.08, z, 0, 0, PI / 2, 1, 1, 1])), tubeM, list, false);
      }
    }
    const A = root[0];
    { const t = grassTex().clone(); t.needsUpdate = true; t.repeat.set(144 / 3, 243 / 3); plane(A, 144, 243, std(0xffffff, t, 0.95), 71, -0.02, 1.5, 0, -PI / 2).castShadow = false; } // the lawns under everything

    // ---------- the gym inside: the ceiling and its trusses, the court, the hoops ----------
    const gx0 = 48 * S + 1, gx1 = 69 * S - 1, gz0 = 26 * S + 1, gz1 = 40 * S - 1, gcx = (gx0 + gx1) / 2, gcz = (gz0 + gz1) / 2;
    { const t = mapleTex().clone(); t.needsUpdate = true; t.repeat.set((gx1 - gx0) / 4, (gz1 - gz0) / 4); plane(A, gx1 - gx0, gz1 - gz0, std(0xe8dcc8, t, 0.8), gcx, GYM_H, gcz, 0, PI / 2); }
    for (let xx = gx0 + 4; xx < gx1; xx += 4) { box(A, 0.18, 0.7, gz1 - gz0, M.steel, xx, GYM_H - 0.4, gcz, 0, false); }
    box(A, gx1 - gx0, 0.3, 0.2, M.steel, gcx, GYM_H - 0.85, gcz, 0, false);
    plane(A, gx1 - gx0, 0.05, M.white, gcx, 5.18, gz0 + 0.3); // (under the gallery rails)
    const courtT = SS.tex(512, 340, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 3; x.strokeRect(20, 20, w - 40, h - 40); x.beginPath(); x.moveTo(w / 2, 20); x.lineTo(w / 2, h - 20); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 46, 0, 7); x.stroke();
      for (const s of [0, 1]) { const ex = s ? w - 20 : 20, dir = s ? -1 : 1; x.strokeRect(s ? ex - 90 : ex, h / 2 - 60, 90, 120); x.beginPath(); x.arc(ex, h / 2, 150, -PI / 2 * 0.86, PI / 2 * 0.86, false); if (s) { x.beginPath(); x.arc(ex, h / 2, 150, PI - PI / 2 * 0.86, PI + PI / 2 * 0.86, false); } x.stroke(); x.fillStyle = 'rgba(232,90,110,0.35)'; x.fillRect(s ? ex - 90 : ex, h / 2 - 60, 90, 120); void dir; }
      x.strokeStyle = 'rgba(60,140,230,0.8)'; x.lineWidth = 2; x.strokeRect(70, 50, w - 140, h - 100); });
    plane(A, gx1 - gx0 - 2, gz1 - gz0 - 2, std(0xffffff, courtT, 0.5, { transparent: true, depthWrite: false }), gcx, 0.016, gcz, 0, -PI / 2).castShadow = false;
    for (const s of [-1, 1]) { // a hoop on each end wall
      const hx = s < 0 ? gx0 : gx1, g = new THREE.Group(); g.position.set(hx, 0, gcz); g.rotation.y = s < 0 ? PI / 2 : -PI / 2; A.add(g);
      box(g, 0.1, 0.1, 1.2, M.steel, 0, 3.9, 0.6); box(g, 1.8, 1.05, 0.05, M.white, 0, 3.55, 1.2); box(g, 0.6, 0.45, 0.06, std(0xd83a3a, null, 0.6), 0, 3.35, 1.21);
      const rim = new THREE.Mesh(geo('rim', () => new THREE.TorusGeometry(0.23, 0.015, 6, 20)), std(0xe86a20, null, 0.4, { metalness: 0.4 })); rim.rotation.x = PI / 2; rim.position.set(0, 3.05, 1.47); g.add(rim);
      const net = new THREE.Mesh(geo('net', () => new THREE.CylinderGeometry(0.23, 0.15, 0.4, 12, 1, true)), std(0xffffff, SS.tex(32, 32, (x2, w) => { x2.clearRect(0, 0, w, w); x2.strokeStyle = '#fff'; x2.lineWidth = 2; for (let i = -w; i < w * 2; i += 8) { x2.beginPath(); x2.moveTo(i, 0); x2.lineTo(i + w, w); x2.moveTo(i + w, 0); x2.lineTo(i, w); x2.stroke(); } }), 0.9, { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); net.position.set(0, 2.85, 1.47); g.add(net);
    }

    // ---------- the main building from outside ----------
    const bx0 = -1, bx1 = 95, bz1 = 69, H1 = 3.4, HT = 11.8, bmx = (bx0 + bx1) / 2;
    plane(A, bx1 - bx0, HT - H1, facadeMat((bx1 - bx0) / 4, 2), bmx, (H1 + HT) / 2, bz1);
    plane(A, bx1 - bx0, 1.0, outerFace(bx1 - bx0, 1), bmx, HT + 0.5, bz1); box(A, bx1 - bx0 + 0.3, 0.14, 0.5, M.concrete, bmx, HT + 1.05, bz1);
    plane(A, bx1 - bx0, 0.24, M.concrete, bmx, H1 - 0.02, bz1 + 0.01); // the line of the floor slab
    for (let c = 0; c <= 47; c++) if (!winAt.has(key(c, 34)) && !gap(c, 34)) plane(A, 2, H1, M.outer, c * S, H1 / 2, bz1);
    plane(A, 70, HT, facadeMat(70 / 4, 3), bx0, HT / 2, 34, -PI / 2); plane(A, 70, 1.0, outerFace(70, 1), bx0, HT + 0.5, 34, -PI / 2);
    // the clock tower over the entrance, the canopy, the school's name, the banners for the entrance ceremony
    const towerT = SS.tex(192, 196, (x, w, h) => { x.fillStyle = '#f4efe4'; x.fillRect(0, 0, w, h); noise(x, w, h, 700, 0.04); x.fillStyle = '#e4dccb'; for (const px of [0, w - 14]) x.fillRect(px, 0, 14, h); x.fillStyle = '#d8ccb6'; x.fillRect(0, 26, w, 6); x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(0, h - 4, w, 4);
      for (let i = 0; i < 3; i++) { const wx = 30 + i * 48, wy = 120; const gr = x.createLinearGradient(0, wy, 0, wy + 56); gr.addColorStop(0, '#a8c4dc'); gr.addColorStop(1, '#e0ecf4'); x.fillStyle = gr; x.fillRect(wx, wy, 36, 56); x.fillStyle = '#c0c6cc'; x.fillRect(wx - 2, wy - 2, 40, 3); x.fillRect(wx - 2, wy + 56, 40, 4); x.fillRect(wx + 17, wy, 2, 56); } });
    const tw = new THREE.Mesh(new THREE.BoxGeometry(12, 12.2, 3), [M.wall, M.wall, M.white, M.white, std(0xffffff, towerT, 0.85), M.wall]); tw.position.set(44, 3.45 + 6.1, 68.5); tw.castShadow = tw.receiveShadow = true; A.add(tw);
    box(A, 12.6, 0.3, 3.6, M.white, 44, 15.8, 68.5); box(A, 6, 1.6, 2.4, M.white, 44, 16.7, 68.5); const cap = new THREE.Mesh(geo('towerCap', () => new THREE.ConeGeometry(2.4, 2.6, 4)), std(0x4a7a6a, null, 0.5, { metalness: 0.3 })); cap.position.set(44, 18.8, 68.5); cap.rotation.y = PI / 4; cap.castShadow = true; A.add(cap);
    const clockF = new THREE.Mesh(geo('bigClock', () => new THREE.CylinderGeometry(1.5, 1.5, 0.2, 32).rotateX(PI / 2)), [M.white, std(0xffffff, clockTex(), 0.4), M.white]); clockF.position.set(44, 13.2, 70.08); A.add(clockF);
    const ring = new THREE.Mesh(geo('bigClockRing', () => new THREE.TorusGeometry(1.55, 0.1, 8, 32)), std(0xc8a040, null, 0.3, { metalness: 0.8 })); ring.position.set(44, 13.2, 70.15); A.add(ring);
    const nameT = SS.tex(512, 96, (x, w, h) => { x.fillStyle = '#3a3226'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c8a040'; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#f0d890'; x.textAlign = 'center'; x.font = 'bold 44px serif'; x.fillText('私立 星川学園', w / 2, 50); x.font = 'bold 18px serif'; x.fillText('HOSHIKAWA  ACADEMY', w / 2, 80); });
    plane(A, 6.4, 1.2, std(0xffffff, nameT, 0.5, { metalness: 0.3 }), 44, 5.3, 70.06).castShadow = false;
    box(A, 12, 0.28, 3.6, M.white, 44, 3.55, 70.8); for (let i = 0; i < 5; i++) plane(A, 0.5, 0.5, new THREE.MeshBasicMaterial({ color: 0xfff4dc }), 40 + i * 2, 3.405, 71.5, 0, PI / 2);
    const vBanner = (txt) => SS.tex(64, 384, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#d82a4a'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10); x.fillStyle = '#1a1a1a'; x.font = 'bold 40px serif'; x.textAlign = 'center'; [...txt].forEach((ch, i) => x.fillText(ch, w / 2, 58 + i * 46)); for (let i = 0; i < 8; i++) petal(x, rand(6, w - 6), rand(14, h - 14), 4, rand(0, 6), 'rgba(248,160,190,0.55)'); });
    plane(A, 1.0, 6.0, std(0xffffff, vBanner('祝入学式'), 0.9, { side: THREE.DoubleSide }), 36.6, 8.2, 69.1).castShadow = false;
    plane(A, 1.0, 6.0, std(0xffffff, vBanner('新入生歓迎'), 0.9, { side: THREE.DoubleSide }), 51.4, 8.2, 69.1).castShadow = false;

    // ---------- the gym from outside: a long hall with a curved roof ----------
    const gymOutT = SS.tex(64, 144, (x, w, h) => { x.fillStyle = '#ece6da'; x.fillRect(0, 0, w, h); noise(x, w, h, 300, 0.05); x.fillStyle = '#c8c0b0'; x.fillRect(0, h - 16, w, 16); x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(0, 0, 2, h);
      const t = 144 - 7.8 * 16, b = 144 - 5.4 * 16; x.fillStyle = '#9ab4c8'; x.fillRect(8, t, w - 16, b - t); x.fillStyle = '#c0c6cc'; x.fillRect(6, t - 2, w - 12, 2); x.fillRect(6, b, w - 12, 3); x.fillRect(w / 2 - 1, t, 2, b - t); x.fillStyle = '#8a8478'; x.fillRect(12, h - 12, 10, 5); x.fillRect(w - 22, h - 12, 10, 5); });
    const gymOut = (u) => { const t = gymOutT.clone(); t.needsUpdate = true; t.repeat.set(u, 1); return std(0xffffff, t, 0.85); };
    const GX0 = 48 * S - 1, GX1 = 69 * S + 1, GZ0 = 26 * S - 1, GZ1 = 40 * S + 1;
    plane(A, 58 * S - 1 - GX0, GYM_H, gymOut((58 * S - 1 - GX0) / 4), (GX0 + 58 * S - 1) / 2, GYM_H / 2, GZ1);
    plane(A, GX1 - 58 * S - 1, GYM_H, gymOut((GX1 - 58 * S - 1) / 4), (GX1 + 58 * S + 1) / 2, GYM_H / 2, GZ1);
    plane(A, GZ1 - GZ0, GYM_H, gymOut((GZ1 - GZ0) / 4), GX1, GYM_H / 2, (GZ0 + GZ1) / 2, PI / 2);
    plane(A, GZ1 - bz1, GYM_H, gymOut((GZ1 - bz1) / 4), GX0, GYM_H / 2, (bz1 + GZ1) / 2, -PI / 2);
    { const half = (GZ1 - GZ0) / 2, rise = 3, R = (half * half + rise * rise) / (2 * rise), th0 = Math.asin(half / R);
      const rg = new THREE.CylinderGeometry(R, R, GX1 - GX0 + 1, 40, 1, true, PI / 2 - th0, th0 * 2); rg.rotateZ(PI / 2);
      const rt = roofTex().clone(); rt.needsUpdate = true; rt.repeat.set(10, 6);
      const rm = new THREE.Mesh(rg, std(0x9ab0a8, null, 0.5, { metalness: 0.4, side: THREE.DoubleSide })); rm.position.set((GX0 + GX1) / 2, GYM_H + rise - R, (GZ0 + GZ1) / 2); rm.castShadow = rm.receiveShadow = true; A.add(rm);
      const sh = new THREE.Shape(); sh.moveTo(-half, 0); for (let i = 1; i <= 24; i++) { const a = -th0 + (i / 24) * th0 * 2; sh.lineTo(R * Math.sin(a), R * Math.cos(a) - (R - rise)); }
      for (const ex of [GX0, GX1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), std(0xece6da, null, 0.85, { side: THREE.DoubleSide })); m.rotation.y = PI / 2; m.position.set(ex, GYM_H, (GZ0 + GZ1) / 2); A.add(m); } }
    { const gs = SS.tex(256, 48, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a4a3a'; x.font = 'bold 28px sans-serif'; x.textAlign = 'center'; x.fillText('体育館  GYMNASIUM', w / 2, 33); }); plane(A, 5, 0.9, std(0xffffff, gs, 0.7), 116, 3.6, GZ1 + 0.02).castShadow = false; }

    // ---------- cherry trees ----------
    const carpetT = SS.tex(128, 128, (x, s) => { x.clearRect(0, 0, s, s); for (let i = 0; i < 420; i++) { const a = rand(0, 6.3), d = Math.pow(Math.random(), 0.7) * s * 0.48; petal(x, s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, rand(1.5, 2.8), rand(0, 6), pick(PET)); } });
    const carpetM = std(0xffffff, carpetT, 0.95, { transparent: true, depthWrite: false }), barkM = std(0xffffff, barkTex(), 0.9);
    function cherry(parent, x, y, z, s = 1) {
      const lean = [rand(-0.4, 0.4), rand(-0.4, 0.4)], top = [x + lean[0] * s, y + 2.3 * s, z + lean[1] * s];
      stick(parent, barkM, [x, y, z], top, 0.3 * s, 0.22 * s, 7);
      const n = 5 + (Math.random() < 0.5 ? 1 : 0), a0 = rand(0, 6.3);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * PI * 2 + rand(-0.3, 0.3), len = rand(1.8, 2.8) * s, up = rand(1.0, 2.0) * s;
        const end = [top[0] + Math.cos(a) * len, top[1] + up, top[2] + Math.sin(a) * len];
        stick(parent, barkM, top, end, 0.15 * s, 0.07 * s, 5);
        const mid = [(top[0] + end[0]) / 2, (top[1] + end[1]) / 2 + 0.3 * s, (top[2] + end[2]) / 2];
        for (const [p, k] of [[end, 1.0], [mid, 0.75]]) { const cl = new THREE.Mesh(pick(clumpGeos()), pick(bloomMats())); cl.position.set(p[0] + rand(-0.3, 0.3), p[1] + rand(-0.1, 0.4), p[2] + rand(-0.3, 0.3)); cl.scale.setScalar(rand(1.3, 1.8) * s * k); cl.rotation.y = rand(0, 6); cl.castShadow = true; parent.add(cl); }
        if (Math.random() < 0.6) { const dr = new THREE.Mesh(pick(clumpGeos()), pick(bloomMats())); dr.position.set(end[0] + Math.cos(a) * 0.6 * s, end[1] - 0.9 * s, end[2] + Math.sin(a) * 0.6 * s); dr.scale.set(0.7 * s, 1.2 * s, 0.7 * s); parent.add(dr); } // a drooping spray
      }
      const crown = new THREE.Mesh(pick(clumpGeos()), pick(bloomMats())); crown.position.set(top[0], top[1] + 2.1 * s, top[2]); crown.scale.setScalar(2.1 * s); crown.castShadow = true; parent.add(crown);
      const cp = plane(parent, 8 * s, 8 * s, carpetM, x, y + 0.025, z, rand(0, 6), -PI / 2); cp.rotation.order = 'YXZ'; cp.castShadow = false; // (turn it round flat on the ground, not tipped up on edge)
    }
    const farTrees = [[], [], [], []], farTrunks = [[], [], [], []]; // cheap ones for the distance, per part
    const farTree = (reg, x, y, z, s = 1) => { farTrees[reg].push(M4(x, y, z, rand(0, 6), s, s * rand(0.9, 1.1), s)); farTrunks[reg].push(M4(x, y, z, 0, s, s, s)); };

    // ---------- the grounds ----------
    const items = [];
    for (let r = 0; r <= 34; r++) for (let c = 0; c <= 47; c++) if (tile(c, r) === 'L') game.addLamp(c * S, r * S, th, true); // the ceiling lights first (there are only so many)
    for (let r = 35; r < rows; r++) for (let c = 0; c < cols; c++) { const ch = tile(c, r); if ('TxbeqipcwgkL'.includes(ch) && roomAt(c, r) !== 'gym') items.push([ch, c, r]); }
    for (let r = 26; r <= 40; r++) for (let c = 48; c <= 69; c++) if (tile(c, r) === 'L') items.push(['L', c, r]);
    const hedgeT = surf('ground', 128, 128, (x, s) => { x.fillStyle = '#3a6a34'; x.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { x.fillStyle = pick(['rgba(30,70,30,0.6)', 'rgba(80,130,60,0.5)', 'rgba(110,160,80,0.4)']); x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(1.5, 3.5), rand(1, 2), rand(0, 3), 0, 7); x.fill(); } for (let i = 0; i < 70; i++) { const px = rand(0, s), py = rand(0, s); for (let k = 0; k < 5; k++) petal(x, px + Math.cos(k * 1.26) * 2, py + Math.sin(k * 1.26) * 2, 2, k * 1.26, pick(['#ff7aa8', '#ff9ac0', '#f05a90'])); } }, 0.5);
    const hedgeM = std(0xffffff, hedgeT, 0.9), hedges = [], fencePosts = [], fencePanels = [], fenceRails = [];
    const chainM = std(0xffffff, SS.tex(64, 64, (x, s) => { x.clearRect(0, 0, s, s); x.strokeStyle = '#7a9a8a'; x.lineWidth = 2; for (let i = -s; i < s * 2; i += 10) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + s, s); x.moveTo(i + s, 0); x.lineTo(i, s); x.stroke(); } }), 0.5, { transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.4 });
    const poolRing = (c, r) => c >= 52 && c <= 68 && r >= 45 && r <= 57 && tile(c, r) === 'g';
    const tulipStem = [], tulipHead = [[], [], [], []], TUL = [0xe83a4a, 0xff8ab0, 0xffd040, 0xffffff];
    const benchWood = std(0xb07a4a, null, 0.7), lampPostM = std(0xf0ece2, null, 0.5, { metalness: 0.3 }), lampGlow = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
    // a pool of warm light on the ground under each lamp post: drawn, not a light, and only there after dark (js/gakuen.js dayStep fades it)
    const poolT = SS.tex(128, 128, (x, s) => { const gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,226,160,1)'); gr.addColorStop(0.25, 'rgba(255,206,130,0.55)'); gr.addColorStop(0.6, 'rgba(255,180,100,0.16)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); x.clearRect(0, 0, s, s); x.fillStyle = gr; x.fillRect(0, 0, s, s); });
    const poolM = new THREE.MeshBasicMaterial({ map: poolT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    T.lampPools = poolM;
    let fountain = null, flag = null, poolWater = null;
    for (const [ch, c, r] of items) {
      const x = c * S, z = r * S, room = roomAt(c, r);
      if (ch === 'T') cherry(A, x + rand(-0.15, 0.15), 0, z + rand(-0.15, 0.15), rand(0.95, 1.15));
      else if (ch === 'g' && (c === 14 || c === 31) && r >= 35) hedges.push(M4(x, 0, z));
      else if (ch === 'g' && poolRing(c, r)) {
        fencePosts.push(M4(x, 0, z));
        for (const [dc, dr] of [[1, 0], [0, 1]]) if (poolRing(c + dc, r + dr)) { fencePanels.push(M4(x + dc, 1.35, z + dr, dc ? 0 : PI / 2)); fenceRails.push(M4(x + dc, 2.6, z + dr, dc ? 0 : PI / 2)); fenceRails.push(M4(x + dc, 0.1, z + dr, dc ? 0 : PI / 2)); }
      }
      else if (ch === 'x' && r >= 35) { // a raised brick bed of tulips
        box(A, 1.8, 0.4, 1.8, std(0xa8644a, null, 0.85), x, 0.2, z); box(A, 1.7, 0.03, 1.7, M.soil, x, 0.41, z, 0, false);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const px = x - 0.64 + i * 0.32 + rand(-0.04, 0.04), pz = z - 0.64 + j * 0.32 + rand(-0.04, 0.04), h = rand(0.28, 0.4); tulipStem.push(M4(px, 0.42 + h / 2, pz, 0, 1, h, 1)); tulipHead[(i + j * 2 + c) % 4].push(M4(px, 0.42 + h + 0.04, pz, rand(0, 6))); }
      }
      else if (ch === 'b') { // a slatted bench
        const dir = room === 'field' ? [-1, 0] : c >= 15 && c <= 30 && r <= 60 && r >= 42 ? [c < 22 ? 1 : -1, 0] : [0, -1];
        const g = local(0, c, r, dir[0], dir[1]);
        for (let i = 0; i < 4; i++) box(g, 1.7, 0.04, 0.1, benchWood, 0, 0.44, -0.12 + i * 0.12);
        for (let i = 0; i < 2; i++) box(g, 1.7, 0.1, 0.03, benchWood, 0, 0.62 + i * 0.16, -0.24);
        for (const s of [-0.7, 0.7]) { box(g, 0.06, 0.44, 0.44, M.steel, s, 0.22, 0); box(g, 0.05, 0.42, 0.05, M.steel, s, 0.66, -0.24); }
      }
      else if (ch === 'e' && room === 'field') { // the horizontal bars (one set over the pair of tiles)
        if (tile(c - 1, r) === 'e') continue;
        const h3 = [1.0, 1.3, 1.6]; for (let i = 0; i <= 3; i++) stick(A, std(0x3a7a5a, null, 0.5, { metalness: 0.4 }), [x - 0.8 + i * 1.2, 0, z], [x - 0.8 + i * 1.2, 1.8, z], 0.04, 0.04, 6);
        for (let i = 0; i < 3; i++) stick(A, M.steel, [x - 0.8 + i * 1.2, h3[i], z], [x + 0.4 + i * 1.2, h3[i], z], 0.018, 0.018, 6);
      }
      else if (ch === 'e') { // by the pool: the lifeguard's chair, or the showers
        const g = local(0, c, r, 0, 1);
        if (c < 60) { for (const s of [-1, 1]) { stick(g, M.white, [s * 0.4, 0, -0.3], [s * 0.3, 1.7, 0], 0.035, 0.035, 6); stick(g, M.white, [s * 0.4, 0, 0.4], [s * 0.3, 1.7, 0], 0.035, 0.035, 6); } for (let i = 1; i < 5; i++) box(g, 0.8 - i * 0.04, 0.03, 0.06, M.white, 0, i * 0.34, 0.4 - i * 0.08); box(g, 0.6, 0.05, 0.5, M.white, 0, 1.72, 0); box(g, 0.6, 0.5, 0.05, M.white, 0, 1.98, -0.22); const um = new THREE.Mesh(geo('parasol', () => new THREE.ConeGeometry(1.1, 0.4, 10, 1, true)), std(0x3a8ad8, null, 0.7, { side: THREE.DoubleSide })); um.position.set(0, 2.9, 0); g.add(um); stick(g, M.white, [0, 1.72, 0.1], [0, 2.9, 0], 0.02, 0.02, 5); }
        else { for (const s of [-0.7, 0.7]) stick(g, M.steel, [s, 0, 0], [s, 2.3, 0], 0.04, 0.04, 6); stick(g, M.steel, [-0.7, 2.3, 0], [0.7, 2.3, 0], 0.04, 0.04, 6); for (const s of [-0.35, 0.35]) cyl(g, 0.08, 0.04, 0.08, M.steel, s, 2.22, 0, 8); }
      }
      else if (ch === 'q') { // the school flag on its pole
        stick(A, M.white, [x, 0, z], [x, 9, z], 0.07, 0.05, 8); cyl(A, 0.12, 0.12, 0.12, std(0xd8b040, null, 0.3, { metalness: 0.8 }), x, 9.05, z, 8); box(A, 0.8, 0.3, 0.8, M.concrete, x, 0.15, z);
        const ft = SS.tex(128, 84, (x2, w, h) => { x2.fillStyle = '#ffffff'; x2.fillRect(0, 0, w, h); x2.fillStyle = '#e8708a'; for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i / 5) * PI * 2; x2.save(); x2.translate(w / 2 + Math.cos(a) * 14, h / 2 + Math.sin(a) * 14); x2.rotate(a + PI / 2); x2.beginPath(); x2.ellipse(0, 0, 10, 14, 0, 0, 7); x2.fill(); x2.restore(); } x2.fillStyle = '#ffd040'; x2.beginPath(); x2.arc(w / 2, h / 2, 6, 0, 7); x2.fill(); });
        const fg = new THREE.PlaneGeometry(1.8, 1.2, 14, 1); fg.translate(0.9, 0, 0);
        flag = new THREE.Mesh(fg, std(0xffffff, ft, 0.9, { side: THREE.DoubleSide })); flag.position.set(x + 0.06, 8.2, z); flag.castShadow = true; grp[0].add(flag);
        flag.userData.base = Float32Array.from(fg.attributes.position.array);
      }
      else if (ch === 'i') { // the founder, in bronze, a book under one arm, the other raised to the sky
        const g = local(0, c, r, 0, 1), bronze = std(0x6a7a5a, null, 0.35, { metalness: 0.7 }), stone = std(0xc8c2b4, null, 0.8);
        box(g, 1.5, 0.3, 1.5, stone, 0, 0.15, 0); box(g, 1.1, 1.3, 1.1, stone, 0, 0.95, 0); box(g, 1.3, 0.12, 1.3, stone, 0, 1.66, 0);
        for (const s of [-1, 1]) stick(g, bronze, [s * 0.12, 1.72, 0], [s * 0.12, 2.6, 0], 0.08, 0.07, 6);
        stick(g, bronze, [0, 2.55, 0], [0, 3.25, 0], 0.22, 0.2, 8); const hd = new THREE.Mesh(geo('bust', () => new THREE.SphereGeometry(0.15, 10, 8)), bronze); hd.position.set(0, 3.45, 0); g.add(hd);
        stick(g, bronze, [0.24, 3.15, 0], [0.52, 3.85, 0.1], 0.06, 0.05, 6); stick(g, bronze, [-0.24, 3.15, 0], [-0.3, 2.65, 0.12], 0.06, 0.05, 6); box(g, 0.24, 0.32, 0.06, bronze, -0.3, 2.7, 0.18);
        const pl = SS.tex(128, 64, (x2, w, h) => { x2.fillStyle = '#5a4a2a'; x2.fillRect(0, 0, w, h); x2.fillStyle = '#e8d090'; x2.textAlign = 'center'; x2.font = 'bold 18px serif'; x2.fillText('創立者', w / 2, 26); x2.font = 'bold 14px serif'; x2.fillText('星川 光太郎 先生', w / 2, 48); });
        plane(g, 0.7, 0.35, std(0xffffff, pl, 0.4, { metalness: 0.4 }), 0, 1.05, 0.56).castShadow = false;
      }
      else if (ch === 'p') { // vending machines against the gym wall
        const g = local(0, c, r, 0, 1), col = [0xd82a3a, 0x2a6ad8, 0xf2f0ea][c % 3];
        const vt = SS.tex(64, 128, (x2, w, h) => { x2.fillStyle = '#f8f8f4'; x2.fillRect(0, 0, w, h); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { x2.fillStyle = pick(['#e83a3a', '#3a8ae8', '#f0c030', '#40b060', '#ff8ab0', '#ffffff']); x2.fillRect(4 + i * 9.6, 8 + j * 24, 7, 16); x2.fillStyle = '#20a040'; x2.fillRect(5 + i * 9.6, 26 + j * 24, 5, 3); } x2.fillStyle = '#2a2a2a'; x2.fillRect(8, 86, 30, 14); x2.fillStyle = '#c0c4c8'; x2.fillRect(44, 84, 12, 20); x2.fillStyle = '#1a1a1a'; x2.fillRect(8, 110, 48, 12); });
        box(g, 1.0, 1.85, 0.75, std(col, null, 0.4, { metalness: 0.2 }), 0, 0.925, -0.4); plane(g, 0.86, 1.7, std(0xffffff, vt, 0.4, { emissive: 0xffffff, emissiveMap: vt, emissiveIntensity: 0.45 }), 0, 1.0, -0.02).castShadow = false;
      }
      else if (ch === 'c' && tile(c - 1, r) !== 'c') { // the bicycle shelter (one roof over the whole row)
        let c1 = c; while (tile(c1 + 1, r) === 'c') c1++;
        const x0 = c * S - 1, x1 = c1 * S + 1;
        const roofM = std(0x8ab0c0, null, 0.4, { metalness: 0.3, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
        const rf = box(grp[0], x1 - x0, 0.06, 3.2, roofM, (x0 + x1) / 2, 2.45, z - 0.3, 0, false); rf.rotation.x = -0.08;
        for (let xx = x0 + 0.3; xx <= x1; xx += 4) { stick(A, M.steel, [xx, 0, z + 0.85], [xx, 2.4, z + 0.85], 0.05, 0.05, 6); stick(A, M.steel, [xx, 2.4, z + 0.85], [xx, 2.55, z - 1.8], 0.04, 0.04, 6); }
        const wheel = geo('bikeWheel', () => new THREE.TorusGeometry(0.31, 0.025, 5, 16));
        const frames = [std(0x3a8ad8, null, 0.4, { metalness: 0.4 }), std(0xf4a0c0, null, 0.4, { metalness: 0.4 }), std(0xe8e4dc, null, 0.4, { metalness: 0.4 }), std(0xd83a3a, null, 0.4, { metalness: 0.4 })];
        for (let xx = x0 + 0.5; xx < x1 - 0.3; xx += 0.72) {
          if (Math.random() < 0.18) continue;
          const g = new THREE.Group(); g.position.set(xx, 0, z); g.rotation.y = PI / 2 + rand(-0.12, 0.12); A.add(g); const fm = pick(frames);
          for (const s of [-0.5, 0.5]) { const w2 = new THREE.Mesh(wheel, M.dark); w2.position.set(s, 0.33, 0); g.add(w2); }
          stick(g, fm, [-0.5, 0.33, 0], [-0.05, 0.75, 0], 0.02, 0.02, 4); stick(g, fm, [-0.05, 0.75, 0], [0.42, 0.8, 0], 0.02, 0.02, 4); stick(g, fm, [-0.1, 0.36, 0], [0.42, 0.8, 0], 0.02, 0.02, 4); stick(g, fm, [-0.1, 0.36, 0], [-0.05, 0.75, 0], 0.02, 0.02, 4); stick(g, fm, [0.5, 0.33, 0], [0.42, 0.95, 0], 0.02, 0.02, 4);
          box(g, 0.24, 0.05, 0.1, M.dark, -0.08, 0.8, 0); box(g, 0.05, 0.05, 0.5, M.dark, 0.42, 0.97, 0); box(g, 0.3, 0.18, 0.3, std(0x9a9a9a, null, 0.5, { metalness: 0.5 }), 0.62, 0.86, 0);
        }
      }
      else if (ch === 'w' && room === 'yard' && !fountain) { // the fountain in the plaza
        let c0 = c, r0 = r; const fx0 = (c0 + 1) * S, fz0 = (r0 + 1) * S; const stone = std(0xe4ddd0, null, 0.6);
        const fg = new THREE.Group(); fg.position.set(fx0, 0, fz0); grp[0].add(fg);
        const rim = new THREE.Mesh(geo('fRim', () => new THREE.CylinderGeometry(2.95, 3.0, 0.55, 32, 1, true)), std(0xe4ddd0, null, 0.6, { side: THREE.DoubleSide })); rim.position.y = 0.275; rim.castShadow = rim.receiveShadow = true; fg.add(rim);
        const lip = new THREE.Mesh(geo('fLip', () => new THREE.TorusGeometry(2.97, 0.12, 6, 40)), stone); lip.rotation.x = PI / 2; lip.position.y = 0.56; fg.add(lip);
        const wt = SS.tex(128, 128, (x2, s) => { x2.fillStyle = '#6ab8d8'; x2.fillRect(0, 0, s, s); for (let i = 0; i < 60; i++) { x2.strokeStyle = `rgba(255,255,255,${rand(0.15, 0.4)})`; x2.lineWidth = rand(1, 2); x2.beginPath(); x2.ellipse(rand(0, s), rand(0, s), rand(4, 12), rand(2, 5), rand(0, 3), 0, 7); x2.stroke(); } for (let i = 0; i < 20; i++) petal(x2, rand(0, s), rand(0, s), 2.5, rand(0, 6), pick(PET)); });
        const water = new THREE.Mesh(geo('fWater', () => new THREE.CircleGeometry(2.9, 32).rotateX(-PI / 2)), std(0xffffff, wt, 0.1, { metalness: 0.2, emissive: 0x204858, emissiveIntensity: 0.3 })); water.position.y = 0.42; fg.add(water);
        cyl(fg, 0.35, 0.5, 1.3, stone, 0, 0.65, 0, 12); const bowl = new THREE.Mesh(geo('fBowl', () => new THREE.CylinderGeometry(1.1, 0.4, 0.35, 20)), stone); bowl.position.y = 1.45; fg.add(bowl);
        cyl(fg, 0.15, 0.22, 0.8, stone, 0, 1.95, 0, 10); const top = new THREE.Mesh(geo('fTop', () => new THREE.SphereGeometry(0.28, 12, 8)), stone); top.position.y = 2.45; fg.add(top);
        const spray = std(0xdff4ff, null, 0.1, { transparent: true, opacity: 0.55, emissive: 0x9ad8f0, emissiveIntensity: 0.4, depthWrite: false });
        const jets = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, j = new THREE.Mesh(geo('jet', () => new THREE.CylinderGeometry(0.02, 0.05, 1, 6, 1, true).translate(0, 0.5, 0)), spray); j.position.set(Math.cos(a) * 0.9, 1.62, Math.sin(a) * 0.9); j.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); fg.add(j); jets.push(j); }
        const plume = new THREE.Mesh(geo('plume', () => new THREE.CylinderGeometry(0.04, 0.1, 1.3, 8, 1, true).translate(0, 0.65, 0)), spray); plume.position.y = 2.6; fg.add(plume);
        fountain = { water, wt, jets, plume };
      }
      else if (ch === 'w' && room === 'pool' && !poolWater) { // the pool, full to the brim
        let c1 = c, r1 = r; while (tile(c1 + 1, r) === 'w') c1++; while (tile(c, r1 + 1) === 'w') r1++;
        const x0 = c * S - 1, x1 = c1 * S + 1, z0 = r * S - 1, z1 = r1 * S + 1;
        const pt = SS.tex(256, 128, (x2, w, h) => { x2.fillStyle = '#4ab0d8'; x2.fillRect(0, 0, w, h); for (let i = 1; i < 6; i++) { x2.fillStyle = 'rgba(20,60,120,0.4)'; x2.fillRect(0, (i * h) / 6 - 2, w, 4); x2.fillRect(8, (i * h) / 6 - 8, 4, 16); x2.fillRect(w - 12, (i * h) / 6 - 8, 4, 16); } for (let i = 0; i < 90; i++) { x2.strokeStyle = `rgba(255,255,255,${rand(0.1, 0.3)})`; x2.lineWidth = 1.2; x2.beginPath(); x2.ellipse(rand(0, w), rand(0, h), rand(5, 14), rand(2, 5), rand(0, 3), 0, 7); x2.stroke(); } for (let i = 0; i < 30; i++) petal(x2, rand(0, w), rand(0, h), 2.5, rand(0, 6), pick(PET)); });
        pt.wrapS = pt.wrapT = THREE.RepeatWrapping;
        poolWater = plane(grp[0], x1 - x0, z1 - z0, std(0xffffff, pt, 0.08, { metalness: 0.25, emissive: 0x1a4a6a, emissiveIntensity: 0.35 }), (x0 + x1) / 2, 0.1, (z0 + z1) / 2, 0, -PI / 2); poolWater.castShadow = false; poolWater.userData.tex = pt;
        const cop = std(0xf0f0ea, null, 0.6);
        box(A, x1 - x0 + 0.6, 0.18, 0.3, cop, (x0 + x1) / 2, 0.09, z0 - 0.15); box(A, x1 - x0 + 0.6, 0.18, 0.3, cop, (x0 + x1) / 2, 0.09, z1 + 0.15); box(A, 0.3, 0.18, z1 - z0, cop, x0 - 0.15, 0.09, (z0 + z1) / 2); box(A, 0.3, 0.18, z1 - z0, cop, x1 + 0.15, 0.09, (z0 + z1) / 2);
        const ropeM = [std(0xd83a3a, null, 0.5), std(0xffffff, null, 0.5)];
        for (let i = 1; i < 6; i++) { const lz = z0 + ((z1 - z0) * i) / 6; for (let xx = x0 + 0.2; xx < x1 - 0.1; xx += 0.36) { const b = new THREE.Mesh(geo('float', () => new THREE.SphereGeometry(0.09, 6, 5).scale(1.6, 1, 1)), ropeM[Math.floor((xx - x0) / 1.8) % 2]); b.position.set(xx, 0.13, lz); A.add(b); } }
        for (let i = 0; i < 6; i++) { const bz = z0 + ((z1 - z0) * (i + 0.5)) / 6; box(A, 0.5, 0.45, 0.5, M.white, x1 + 0.55, 0.22, bz); const nt = plateTex(String(i + 1), '#ffffff', '#2a4a8a', 32, 32, 'bold 22px sans-serif'); plane(A, 0.3, 0.3, std(0xffffff, nt, 0.6), x1 + 0.29, 0.25, bz, -PI / 2).castShadow = false; }
      }
      else if (ch === 'k' && c <= 13) { // the sports shed (built once, over its whole block)
        if (tile(c - 1, r) === 'k' || tile(c, r - 1) === 'k') continue;
        let c1 = c, r1 = r; while (tile(c1 + 1, r) === 'k') c1++; while (tile(c, r1 + 1) === 'k') r1++;
        const x0 = c * S - 1, x1 = c1 * S + 1, z0 = r * S - 1, z1 = r1 * S + 1;
        const tin = std(0xffffff, SS.tex(64, 64, (x2, s) => { for (let i = 0; i < s; i += 4) { x2.fillStyle = i % 8 ? '#9aa8a4' : '#b4c0bc'; x2.fillRect(i, 0, 4, s); } noise(x2, s, s, 200, 0.1); }), 0.5, { metalness: 0.4 });
        const sh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 2.8, z1 - z0), tin); sh.position.set((x0 + x1) / 2, 1.4, (z0 + z1) / 2); sh.castShadow = sh.receiveShadow = true; A.add(sh);
        const rf = box(A, x1 - x0 + 0.6, 0.1, z1 - z0 + 0.6, std(0x5a7a8a, null, 0.5, { metalness: 0.4 }), (x0 + x1) / 2, 3.0, (z0 + z1) / 2); rf.rotation.x = 0.06;
        box(A, 0.06, 2.2, 2.4, std(0x7a8a86, null, 0.5, { metalness: 0.4 }), x1 + 0.03, 1.1, (z0 + z1) / 2);
        const st = SS.tex(128, 48, (x2, w, h) => { x2.fillStyle = '#ffffff'; x2.fillRect(0, 0, w, h); x2.fillStyle = '#2a2a2a'; x2.font = 'bold 26px sans-serif'; x2.textAlign = 'center'; x2.fillText('体育倉庫', w / 2, 33); });
        plane(A, 1.4, 0.5, std(0xffffff, st, 0.7), x1 + 0.07, 2.5, (z0 + z1) / 2, PI / 2).castShadow = false;
        const ball = new THREE.Mesh(geo('ball', () => new THREE.SphereGeometry(0.11, 10, 8)), std(0xffffff, SS.tex(32, 32, (x2, s) => { x2.fillStyle = '#fff'; x2.fillRect(0, 0, s, s); x2.fillStyle = '#1a1a1a'; for (let i = 0; i < 5; i++) { x2.beginPath(); x2.arc(rand(0, s), rand(0, s), 4, 0, 7); x2.fill(); } }), 0.6)); ball.position.set(x1 + 0.6, 0.11, z0 + 1.2); A.add(ball);
      }
      else if (ch === 'k' && c >= 34 && c <= 46 && r >= 47) { // the club building
        if (tile(c - 1, r) === 'k' || tile(c, r - 1) === 'k') continue;
        let c1 = c, r1 = r; while (tile(c1 + 1, r) === 'k') c1++; while (tile(c, r1 + 1) === 'k') r1++;
        const x0 = c * S - 1, x1 = c1 * S + 1, z0 = r * S - 1, z1 = r1 * S + 1, H = 7.4;
        const mats = [facadeMat((z1 - z0) / 4, 2), facadeMat((z1 - z0) / 4, 2), M.concrete, M.concrete, facadeMat((x1 - x0) / 4, 2), facadeMat((x1 - x0) / 4, 2)];
        const cb = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, H, z1 - z0), mats); cb.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); cb.castShadow = cb.receiveShadow = true; A.add(cb);
        box(A, x1 - x0 + 0.3, 0.6, 0.25, M.white, (x0 + x1) / 2, H + 0.3, z0); box(A, x1 - x0 + 0.3, 0.6, 0.25, M.white, (x0 + x1) / 2, H + 0.3, z1);
        const cs = (t1, t2, bg, ink) => SS.tex(256, 64, (x2, w, h) => { x2.fillStyle = bg; x2.fillRect(0, 0, w, h); x2.fillStyle = ink; x2.textAlign = 'center'; x2.font = 'bold 26px sans-serif'; x2.fillText(t1, w / 2, 30); x2.font = 'bold 15px sans-serif'; x2.fillText(t2, w / 2, 52); for (let i = 0; i < 5; i++) petal(x2, rand(8, w - 8), rand(8, h - 8), 4, rand(0, 6), 'rgba(248,160,190,0.6)'); });
        plane(A, 5, 1.25, std(0xffffff, cs('軽音部 部員募集!', 'LIGHT MUSIC CLUB · JOIN US', '#fff4f8', '#c83a6a'), 0.8), x0 + 6, 5.4, z1 + 0.04).castShadow = false;
        plane(A, 5, 1.25, std(0xffffff, cs('園芸部', 'GARDENING CLUB ♪', '#f4fff4', '#3a8a4a'), 0.8), x1 - 6, 5.4, z1 + 0.04).castShadow = false;
        plane(A, 5, 1.25, std(0xffffff, cs('文芸部', 'LITERATURE CLUB', '#f8f4ff', '#6a4ab0'), 0.8), (x0 + x1) / 2, 5.4, z0 - 0.04, PI).castShadow = false;
      }
      else if (ch === 'L' && (room === 'yard' || room === 'field')) { // a garden lamp post with a little festival banner
        stick(A, lampPostM, [x, 0, z], [x, 3.4, z], 0.06, 0.05, 8); cyl(A, 0.16, 0.2, 0.2, lampPostM, x, 0.1, z, 8);
        const gl = new THREE.Mesh(geo('lampGlobe', () => new THREE.SphereGeometry(0.2, 12, 8)), lampGlow); gl.position.set(x, 3.6, z); A.add(gl); { const pm = plane(A, 9, 9, poolM, x, 0.04, z, 0, -PI / 2); pm.castShadow = pm.receiveShadow = false; pm.renderOrder = 2; pm.raycast = () => {}; pm.userData.noCollide = true; } cyl(A, 0.06, 0.16, 0.12, lampPostM, x, 3.84, z, 8);
        const bnr = SS.tex(32, 96, (x2, w, h) => { x2.fillStyle = '#ffd8e4'; x2.fillRect(0, 0, w, h); x2.fillStyle = '#d04070'; x2.font = 'bold 20px serif'; x2.textAlign = 'center'; x2.fillText('桜', w / 2, 30); x2.fillText('祭', w / 2, 58); petal(x2, w / 2, 80, 6, 0.4, '#f8a0bc'); });
        stick(A, lampPostM, [x, 3.0, z], [x + 0.5, 3.0, z], 0.015, 0.015, 4); plane(A, 0.4, 1.1, std(0xffffff, bnr, 0.9, { side: THREE.DoubleSide }), x + 0.28, 2.45, z).castShadow = false;
      }
      else if (ch === 'L') game.addLamp(x, z, th, true, th.lamp, 'gym'); // the gym's high lamps
    }
    inst(A, geo('hedge', () => new THREE.BoxGeometry(1.7, 2.3, 2.02).translate(0, 1.15, 0)), hedgeM, hedges);
    inst(A, geo('fPost', () => new THREE.CylinderGeometry(0.05, 0.05, 2.7, 6).translate(0, 1.35, 0)), std(0x4a7a5a, null, 0.5, { metalness: 0.4 }), fencePosts);
    inst(A, geo('fPanel', () => new THREE.PlaneGeometry(S, 2.5)), chainM, fencePanels, false);
    inst(A, geo('fRail', () => new THREE.CylinderGeometry(0.03, 0.03, S, 5).rotateZ(PI / 2)), std(0x4a7a5a, null, 0.5, { metalness: 0.4 }), fenceRails);
    inst(A, geo('tStem', () => new THREE.CylinderGeometry(0.01, 0.01, 1, 4)), M.green, tulipStem, false);
    tulipHead.forEach((l, i) => inst(A, geo('tHead', () => new THREE.SphereGeometry(0.045, 6, 5).scale(1, 1.4, 1)), std(TUL[i], null, 0.6), l, false));
    // ---------- the sports field: the track, the goals ----------
    { const fx0 = 1 * S - 1, fx1 = 13 * S + 1, fz0 = 35 * S - 1, fz1 = 60 * S + 1, fw = fx1 - fx0, fd = fz1 - fz0;
      const lt = SS.tex(256, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 3;
        for (const k of [0, 1, 2]) { const m = 22 + k * 14, rr = (w - m * 2) / 2; x.beginPath(); x.arc(w / 2, m + rr, rr, PI, 0); x.lineTo(w - m, h - m - rr); x.arc(w / 2, h - m - rr, rr, 0, PI); x.closePath(); x.stroke(); }
        x.lineWidth = 2; x.strokeRect(70, 150, w - 140, h - 300); x.beginPath(); x.moveTo(70, h / 2); x.lineTo(w - 70, h / 2); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 24, 0, 7); x.stroke(); });
      plane(A, fw, fd, std(0xffffff, lt, 0.9, { transparent: true, depthWrite: false }), fx0 + fw / 2, 0.018, fz0 + fd / 2, 0, -PI / 2).castShadow = false;
      const netM = std(0xffffff, SS.tex(32, 32, (x2, s) => { x2.clearRect(0, 0, s, s); x2.strokeStyle = '#fff'; x2.lineWidth = 1.5; for (let i = 0; i <= s; i += 8) { x2.beginPath(); x2.moveTo(i, 0); x2.lineTo(i, s); x2.moveTo(0, i); x2.lineTo(s, i); x2.stroke(); } }), 0.9, { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
      for (const [gz, d] of [[72, -1], [116, 1]]) { const g = new THREE.Group(); g.position.set(14, 0, gz); A.add(g);
        for (const s of [-3, 3]) { stick(g, M.white, [s, 0, 0], [s, 2.2, 0], 0.06, 0.06, 6); stick(g, M.white, [s, 2.2, 0], [s, 0, d * 1.4], 0.03, 0.03, 4); plane(g, 1.4, 2.2, netM, s, 1.1, d * 0.7, PI / 2).castShadow = false; }
        stick(g, M.white, [-3, 2.2, 0], [3, 2.2, 0], 0.06, 0.06, 6); const back = plane(g, 6, 2.6, netM, 0, 1.1, d * 0.7, 0, -d * 0.56); back.castShadow = false; }
    }

    // ---------- the school wall, the gate ----------
    const wallM = std(0xece6d8, null, 0.85), capM = std(0x5a5e62, null, 0.6);
    const wallRun = (xa, za, xb, zb, h = 2.3) => { const len = Math.hypot(xb - xa, zb - za), ry = Math.atan2(xb - xa, zb - za) + PI / 2; const w = box(A, len, h, 0.35, wallM, (xa + xb) / 2, h / 2, (za + zb) / 2, ry); w.rotation.y = Math.atan2(-(zb - za), xb - xa); const cp = box(A, len + 0.1, 0.12, 0.5, capM, (xa + xb) / 2, h + 0.06, (za + zb) / 2); cp.rotation.y = w.rotation.y; };
    wallRun(0, 69, 0, 122); wallRun(0, 122, 37, 122); wallRun(51, 122, 142, 122); wallRun(142, 122, 142, 51); wallRun(139, 52, 142, 52, 4.2);
    { const pil = std(0xd8d0c0, null, 0.7);
      for (const px of [37, 51]) { box(A, 1.3, 3.0, 1.3, pil, px, 1.5, 122); box(A, 1.5, 0.2, 1.5, capM, px, 3.1, 122); const lt = new THREE.Mesh(geo('gateLamp', () => new THREE.SphereGeometry(0.22, 12, 8)), lampGlow); lt.position.set(px, 3.4, 122); A.add(lt); }
      const plate = SS.tex(64, 320, (x, w, h) => { x.fillStyle = '#f4efe4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a7a5a'; x.lineWidth = 3; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#1a1a1a'; x.font = 'bold 30px serif'; x.textAlign = 'center'; [...'星川学園高等学校'].forEach((ch, i) => x.fillText(ch, w / 2, 38 + i * 36)); });
      const plM = std(0xffffff, plate, 0.6); plane(A, 0.5, 2.4, plM, 37, 1.5, 121.34, PI).castShadow = false; plane(A, 0.5, 2.4, plM, 37, 1.5, 122.66).castShadow = false;
      for (let i = 0; i < 12; i++) { const gx = 38 + i; stick(A, M.steel, [gx, 0.1, 122], [gx, 1.5, 122], 0.03, 0.03, 5); } // the folding gate, drawn shut
      for (const y of [0.15, 0.8, 1.45]) stick(A, M.steel, [37.7, y, 122], [50.3, y, 122], 0.025, 0.025, 5);
      for (let i = 0; i < 11; i++) { stick(A, M.steel, [38 + i, 0.15, 122], [39 + i, 1.45, 122], 0.012, 0.012, 4); stick(A, M.steel, [39 + i, 0.15, 122], [38 + i, 1.45, 122], 0.012, 0.012, 4); }
      const cer = SS.tex(96, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d82a4a'; x.lineWidth = 6; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#1a1a1a'; x.font = 'bold 34px serif'; x.textAlign = 'center'; [...'入学式'].forEach((ch, i) => x.fillText(ch, w / 2, 60 + i * 44)); x.font = 'bold 14px serif'; x.fillText('令和八年度', w / 2, 220); for (let i = 0; i < 6; i++) petal(x, rand(10, w - 10), rand(10, h - 10), 5, rand(0, 6), 'rgba(248,160,190,0.6)'); });
      const sb = new THREE.Group(); sb.position.set(52.6, 0, 120.7); sb.rotation.y = PI - 0.25; A.add(sb); box(sb, 0.9, 2.3, 0.08, M.wood, 0, 1.25, 0); plane(sb, 0.8, 2.15, std(0xffffff, cer, 0.8), 0, 1.25, 0.05).castShadow = false; for (const s of [-0.4, 0.4]) stick(sb, M.wood, [s, 0, -0.4], [s, 1.6, 0], 0.03, 0.03, 4);
    }

    // ---------- the town around the school: streets, houses, poles and wires, cherry trees ----------
    const houseT = SS.tex(128, 128, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); noise(x, w, h, 300, 0.05); for (const wy of [22, 78]) for (const wx of [14, 72]) { x.fillStyle = '#7a94a8'; x.fillRect(wx, wy, 40, 28); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(wx + 2, wy + 2, 10, 24); x.fillStyle = '#e0d8c8'; x.fillRect(wx - 2, wy + 28, 44, 3); } x.fillStyle = '#8a6a4a'; x.fillRect(56, 98, 16, 30); });
    const bodyMats = [0xf2ece0, 0xe8dcc8, 0xdfe8ee, 0xf4e4e4, 0xe8eedc].map((c) => std(c, houseT, 0.85));
    const roofMats = [0x4a5a6a, 0x6a4a3a, 0x8a4a3a, 0x3a4a5a].map((c) => std(c, null, 0.6, { side: THREE.DoubleSide }));
    const roofGeo = geo('houseRoof', () => { const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0, 0.5); sh.lineTo(-0.5, 0); const e = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); e.translate(0, 0, -0.5); return e; });
    const bodyGeo = geo('houseBody', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
    const asphalt = std(0x5a5c60, null, 0.9), walkM = std(0xb8b2a8, null, 0.85);
    const inSchool = (x, z) => x > -1.5 && x < 143.5 && z > -1.5 && z < 123.5;
    const poleM = std(0x8a8680, null, 0.8), wireM = new THREE.LineBasicMaterial({ color: 0x2a2a2a });
    function town(reg, yb, x0, x1, z0, z1, rx, rz, skip) { // rx, rz: the streets (x = ..., z = ...); skip(x, z): keep this spot empty
      const P = root[reg], bodies = bodyMats.map(() => []), roofs = roofMats.map(() => []), poles = [], arms = [], wires = [];
      const lt = grassTex().clone(); lt.needsUpdate = true; lt.repeat.set((x1 - x0) / 6, (z1 - z0) / 6);
      const g0 = plane(P, x1 - x0, z1 - z0, std(0xffffff, lt, 0.95), (x0 + x1) / 2, yb - 0.02, (z0 + z1) / 2, 0, -PI / 2); g0.castShadow = false;
      rx = rx.filter((v) => v > x0 && v < x1); rz = rz.filter((v) => v > z0 && v < z1);
      for (const sx of rx) { plane(P, 7, z1 - z0, asphalt, sx, yb + 0.01, (z0 + z1) / 2, 0, -PI / 2).castShadow = false; for (const s of [-1, 1]) plane(P, 1.6, z1 - z0, walkM, sx + s * 4.3, yb + 0.03, (z0 + z1) / 2, 0, -PI / 2).castShadow = false; }
      for (const sz of rz) { plane(P, x1 - x0, 7, asphalt, (x0 + x1) / 2, yb + 0.012, sz, 0, -PI / 2).castShadow = false; for (const s of [-1, 1]) plane(P, x1 - x0, 1.6, walkM, (x0 + x1) / 2, yb + 0.032, sz + s * 4.3, 0, -PI / 2).castShadow = false; }
      const lines = (arr, lo, hi) => { const a = [lo, ...arr.filter((v) => v > lo && v < hi).sort((p, q) => p - q), hi]; return a; };
      const xs = lines(rx, x0, x1), zs = lines(rz, z0, z1);
      for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
        const bx0 = xs[i] + (rx.includes(xs[i]) ? 6 : 1), bx1 = xs[i + 1] - (rx.includes(xs[i + 1]) ? 6 : 1), bz0 = zs[j] + (rz.includes(zs[j]) ? 6 : 1), bz1 = zs[j + 1] - (rz.includes(zs[j + 1]) ? 6 : 1);
        for (let hx = bx0 + 5; hx < bx1 - 4; hx += 12) for (let hz = bz0 + 5; hz < bz1 - 4; hz += 12) {
          if (skip && skip(hx, hz)) continue;
          if (Math.random() < 0.16) { farTree(reg, hx + rand(-2, 2), yb, hz + rand(-2, 2), rand(1.0, 1.5)); continue; }
          const w = rand(7, 9.5), d = rand(7, 9), h = rand(5.2, 6.6), ry = (Math.random() < 0.5 ? 0 : PI / 2) + rand(-0.05, 0.05), px = hx + rand(-1, 1), pz = hz + rand(-1, 1);
          bodies[Math.floor(rand(0, bodies.length))].push(M4(px, yb, pz, ry, w, h, d));
          roofs[Math.floor(rand(0, roofs.length))].push(M4(px, yb + h, pz, ry, w + 0.8, rand(4.2, 5.6), d + 0.8));
          if (Math.random() < 0.3) farTree(reg, px + (w / 2 + 1.5) * (Math.random() < 0.5 ? 1 : -1), yb, pz + rand(-3, 3), rand(0.8, 1.1));
        }
      }
      const pole = (px, pz) => { poles.push(M4(px, yb, pz)); arms.push(M4(px, yb + 7.6, pz)); return [px, yb + 7.5, pz]; };
      const wire = (a, b) => { for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, sag = (t) => -Math.sin(t * PI) * 0.6; for (const off of [-0.5, 0.5]) wires.push(a[0] + (b[0] - a[0]) * t0 + off * (a[2] !== b[2] ? 1 : 0), a[1] + (b[1] - a[1]) * t0 + sag(t0), a[2] + (b[2] - a[2]) * t0 + off * (a[0] !== b[0] ? 1 : 0), a[0] + (b[0] - a[0]) * t1 + off * (a[2] !== b[2] ? 1 : 0), a[1] + (b[1] - a[1]) * t1 + sag(t1), a[2] + (b[2] - a[2]) * t1 + off * (a[0] !== b[0] ? 1 : 0)); } };
      for (const sx of rx) { let prev = null; for (let pz = z0 + 6; pz < z1; pz += 26) { if (inSchool(sx + 4.6, pz)) { prev = null; continue; } const p = pole(sx + 4.6, pz); if (prev) wire(prev, p); prev = p; } }
      for (const sz of rz) { let prev = null; for (let px = x0 + 6; px < x1; px += 26) { if (inSchool(px, sz + 4.6)) { prev = null; continue; } const p = pole(px, sz + 4.6); if (prev) wire(prev, p); prev = p; } }
      bodies.forEach((l, i) => inst(P, bodyGeo, bodyMats[i], l)); roofs.forEach((l, i) => inst(P, roofGeo, roofMats[i], l));
      inst(P, geo('pole', () => new THREE.CylinderGeometry(0.13, 0.17, 8.2, 6).translate(0, 4.1, 0)), poleM, poles); inst(P, geo('poleArm', () => new THREE.BoxGeometry(1.6, 0.1, 0.1)), poleM, arms);
      if (wires.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); const ln = new THREE.LineSegments(wg, wireM); ln.frustumCulled = false; P.add(ln); }
    }
    // around the grounds (at ground level)
    const inCampus = (x, z) => x > -14 && x < 156 && z > -10 && z < 136;
    town(0, 0, -260, -1, -120, 300, [-8, -80, -152], [130, 58, -14, 202], (x, z) => inCampus(x, z));
    town(0, 0, -1, 330, 123, 330, [-8, 150, 222], [130, 202, 274], (x, z) => inCampus(x, z));
    town(0, 0, 143, 330, -120, 123, [150, 222], [58, -14], (x, z) => inCampus(x, z) || (x < 160 && z < 60));
    for (let z = 74; z < 122; z += 9) farTree(0, -4, 0, z, rand(1.0, 1.2));                     // cherry trees along the streets outside the wall
    for (let x = 4; x < 140; x += 9) if (x < 32 || x > 56) farTree(0, x, 0, 126.5, rand(1.0, 1.2));
    for (let z = 84; z < 122; z += 9) farTree(0, 146, 0, z, rand(1.0, 1.2));
    const cedarM = std(0x2e4a32, null, 0.9), cedars = [];
    for (let i = 0; i < 26; i++) cedars.push(M4(rand(141, 156), 0, rand(-4, 50), rand(0, 6), rand(2.4, 3.2), rand(5, 7), rand(2.4, 3.2))); // a grove behind the gym
    inst(A, geo('cedar', () => new THREE.ConeGeometry(1, 2.4, 7).translate(0, 1.6, 0)), cedarM, cedars);

    // ---------- the roof ----------
    const R3 = root[3], rt = roofTex().clone(); rt.needsUpdate = true; rt.repeat.set(12, 7.5);
    box(R3, 48, 0.3, 30, std(0xffffff, rt, 0.9), 119, -0.15, 14);
    box(R3, 0.3, 0.7, 30, M.concrete, 142.85, 0.35, 14); box(R3, 48, 0.7, 0.3, M.concrete, 119, 0.35, -0.85);
    const chainR = (len) => { const t = chainM.map.clone(); t.needsUpdate = true; t.repeat.set(len / 2, 1.2); return std(0xffffff, t, 0.5, { transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.4 }); };
    const fenceG = std(0x4a7a5a, null, 0.5, { metalness: 0.4 });
    const roofFence = (xa, za, xb, zb) => { const len = Math.hypot(xb - xa, zb - za), along = xb !== xa; plane(R3, len, 2.4, chainR(len), (xa + xb) / 2, 1.3, (za + zb) / 2, along ? 0 : PI / 2).castShadow = false; stick(R3, fenceG, [xa, 2.5, za], [xb, 2.5, zb], 0.035, 0.035); stick(R3, fenceG, [xa, 0.1, za], [xb, 0.1, zb], 0.03, 0.03); for (let t = 0; t <= len; t += 2.5) stick(R3, fenceG, [xa + ((xb - xa) * t) / len, 0, za + ((zb - za) * t) / len], [xa + ((xb - xa) * t) / len, 2.55, za + ((zb - za) * t) / len], 0.04, 0.04, 6); };
    roofFence(98.9, 2.9, 139.1, 2.9); roofFence(139.1, 2.9, 139.1, 21);
    box(R3, 1.6, 0.6, 18, M.planter, 98, 0.3, 12); for (let z = 3.6; z < 21; z += 0.6) { const b = new THREE.Mesh(geo('tulip', () => new THREE.SphereGeometry(0.06, 6, 5).scale(1, 1.4, 1)), pick([M.red, M.pinkM, std(0xffd040, null, 0.6), M.white])); b.position.set(98 + rand(-0.5, 0.5), 0.7, z); b.scale.setScalar(1.5); R3.add(b); } // the gardening club's flower boxes
    // the tower to the west (the tall wing, and the school clock on it)
    box(R3, 4, 6.5, 40, M.wall, 95, 3.25, 10); box(R3, 4.3, 0.3, 40.3, M.concrete, 95, 6.6, 10);
    const ct = new THREE.Mesh(new THREE.BoxGeometry(7, 16, 9), [M.wall, M.wall, M.white, M.white, M.wall, M.wall]); ct.position.set(93.5, 8, 10); ct.castShadow = ct.receiveShadow = true; grp[3].add(ct);
    const rcl = new THREE.Mesh(geo('bigClock', () => new THREE.CylinderGeometry(1.5, 1.5, 0.2, 32).rotateX(PI / 2)), [M.white, std(0xffffff, clockTex(), 0.4), M.white]); rcl.rotation.y = PI / 2; rcl.position.set(97.1, 12.5, 10); grp[3].add(rcl);
    const rring = new THREE.Mesh(geo('bigClockRing', () => new THREE.TorusGeometry(1.55, 0.1, 8, 32)), std(0xc8a040, null, 0.3, { metalness: 0.8 })); rring.rotation.y = PI / 2; rring.position.set(97.15, 12.5, 10); R3.add(rring);
    box(R3, 7.6, 0.4, 9.6, M.white, 93.5, 16.2, 10); const bel = new THREE.Mesh(geo('bell', () => new THREE.CylinderGeometry(0.35, 0.6, 0.9, 14, 1, true)), std(0xb08a3a, null, 0.3, { metalness: 0.8, side: THREE.DoubleSide })); bel.position.set(93.5, 17.4, 10); R3.add(bel);
    for (const [a, b] of [[-2.5, -3.5], [2.5, -3.5], [-2.5, 3.5], [2.5, 3.5]]) box(R3, 0.4, 2.4, 0.4, M.white, 93.5 + a, 17.6, 10 + b);
    const rc = new THREE.Mesh(geo('towerCap2', () => new THREE.ConeGeometry(5.5, 3, 4)), std(0x4a7a6a, null, 0.5, { metalness: 0.3 })); rc.position.set(93.5, 20.3, 10); rc.rotation.y = PI / 4; rc.castShadow = true; R3.add(rc);
    // the line of rooms along the south: the machine room, the stair house, the pump room
    const louver = SS.tex(64, 128, (x, w, h) => { x.fillStyle = '#9aa4a8'; x.fillRect(0, 0, w, h); for (let y = 8; y < 60; y += 6) { x.fillStyle = '#6a7478'; x.fillRect(6, y, w - 12, 3); } x.fillStyle = '#7a8488'; x.fillRect(6, 70, w - 12, 54); x.fillStyle = '#c8b040'; x.fillRect(w - 16, 96, 6, 4); });
    box(R3, 18, 4.2, 8, M.wall, 104, 2.1, 25); plane(R3, 1.6, 3.2, std(0xffffff, louver, 0.6, { metalness: 0.3 }), 106, 1.6, 20.98, PI).castShadow = false;
    box(R3, 20, 3.8, 8, M.wall, 133, 1.9, 25); plane(R3, 1.2, 2.2, std(0x8a949a, null, 0.5, { metalness: 0.4 }), 128, 1.1, 20.98, PI).castShadow = false;
    { const sp = std(0x2a3a6a, null, 0.25, { metalness: 0.6 }); for (let i = 0; i < 4; i++) { const p = box(R3, 3.6, 0.08, 2.2, sp, 126 + i * 4, 4.6, 25); p.rotation.x = -0.35; } }
    box(R3, 10, 1.3, 6, M.wall, 118, WALL_H + 0.65, 24); box(R3, 10.4, 0.2, 6.4, M.concrete, 118, WALL_H + 1.35, 24);
    { const sd = new THREE.Group(); sd.position.set(117.05, 0, 21.2); sd.rotation.y = -1.2; R3.add(sd); box(sd, 0.92, 2.3, 0.06, std(0x6a8a7a, null, 0.5, { metalness: 0.4 }), 0.46, 1.15, 0); }
    // the water tank, the air conditioners, the benches
    for (let r = 0; r <= 14; r++) for (let c = 48; c < cols; c++) {
      const ch = tile(c, r), x = c * S, z = r * S;
      if (ch === 'D' && tile(c - 1, r) !== 'D' && tile(c, r - 1) !== 'D') {
        const cx = x + 1, cz = z + 1, frame = std(0x5a6a72, null, 0.5, { metalness: 0.5 });
        for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) box(R3, 0.15, 1.2, 0.15, frame, cx + a, 0.6, cz + b);
        box(R3, 3.6, 0.15, 3.6, frame, cx, 1.25, cz);
        const tk = SS.tex(128, 64, (x2, w, h) => { x2.fillStyle = '#dfe8e4'; x2.fillRect(0, 0, w, h); x2.strokeStyle = '#b8c4c0'; x2.lineWidth = 2; for (let i = 0; i <= w; i += 16) { x2.beginPath(); x2.moveTo(i, 0); x2.lineTo(i, h); x2.stroke(); } for (let i = 0; i <= h; i += 16) { x2.beginPath(); x2.moveTo(0, i); x2.lineTo(w, i); x2.stroke(); } x2.fillStyle = '#2a5a8a'; x2.font = 'bold 14px sans-serif'; x2.fillText('飲料水', 44, 38); });
        box(R3, 3.4, 2.3, 3.4, std(0xffffff, tk, 0.6), cx, 2.45, cz); for (let i = 0; i < 7; i++) box(R3, 0.5, 0.04, 0.04, frame, cx + 1.75, 0.3 + i * 0.5, cz); for (const s of [-0.25, 0.25]) box(R3, 0.04, 3.6, 0.04, frame, cx + 1.75, 1.8, cz + s);
      } else if (ch === 'x') { const g = local(3, c, r, -1, 0); box(g, 1.1, 0.85, 0.5, M.white, 0, 0.45, 0.2); const fan = new THREE.Mesh(geo('acFan', () => new THREE.CircleGeometry(0.3, 16)), std(0x3a3e42, null, 0.6)); fan.position.set(0.15, 0.45, 0.46); g.add(fan); for (let i = 0; i < 4; i++) box(g, 0.6, 0.02, 0.02, M.steel, 0.15, 0.25 + i * 0.13, 0.47, 0, false); stick(g, M.steel, [-0.4, 0.3, 0.3], [-0.4, 0.3, 1.2], 0.03, 0.03, 5); }
      else if (ch === 'b') { const g = local(3, c, r, 0, r < 6 ? 1 : -1); for (let i = 0; i < 4; i++) box(g, 1.7, 0.04, 0.1, benchWood, 0, 0.44, -0.12 + i * 0.12); for (const s of [-0.7, 0.7]) box(g, 0.08, 0.44, 0.44, M.concrete, s, 0.22, 0); }
    }

    // ---------- the views out of the windows ----------
    const fac = (reg, w, h, x, y, z, ry, storeys = 3) => { plane(root[reg], w, h, facadeMat(w / 4, storeys), x, y, z, ry); };
    function courtyard(reg, yb, facing) { // the garden between the wings, seen from above; facing: +1 the far wing is to the south, -1 to the north
      const P = root[reg], x0 = 3, x1 = 91, z0 = 17, z1 = 33, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      plane(P, x1 - x0, z1 - z0, (() => { const t = grassTex().clone(); t.needsUpdate = true; t.repeat.set(22, 4); return std(0xffffff, t, 0.95); })(), cx, yb, cz, 0, -PI / 2);
      const pt = paveTex().clone(); pt.needsUpdate = true; pt.repeat.set(44, 1); plane(P, x1 - x0, 2.4, std(0xffffff, pt, 0.9), cx, yb + 0.02, cz, 0, -PI / 2);
      for (const px of [22, 47, 72]) { const p2 = paveTex().clone(); p2.needsUpdate = true; p2.repeat.set(1, 8); plane(P, 2.4, z1 - z0, std(0xffffff, p2, 0.9), px, yb + 0.021, cz, 0, -PI / 2); }
      // a koi pond with a little bridge
      const pond = new THREE.Mesh(geo('pond', () => new THREE.CircleGeometry(1, 28).rotateX(-PI / 2)), std(0x3a7a8a, null, 0.1, { metalness: 0.3, emissive: 0x0a2a3a, emissiveIntensity: 0.4 })); pond.scale.set(7, 1, 3.6); pond.position.set(60, yb + 0.03, cz + 0.5); P.add(pond);
      const stones = std(0x9a948a, null, 0.9); for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2, s2 = new THREE.Mesh(geo('pstone', () => new THREE.SphereGeometry(0.4, 6, 4)), stones); s2.position.set(60 + Math.cos(a) * 7.2, yb + 0.1, cz + 0.5 + Math.sin(a) * 3.8); s2.scale.set(rand(0.8, 1.4), 0.6, rand(0.8, 1.4)); P.add(s2); }
      for (let i = 0; i < 7; i++) { const k = new THREE.Mesh(geo('koi', () => new THREE.SphereGeometry(0.25, 8, 5).scale(2, 0.5, 0.8)), pick([std(0xff7a30, null, 0.5), std(0xffffff, null, 0.5), std(0xe84a3a, null, 0.5)])); k.position.set(60 + rand(-5, 5), yb + 0.06, cz + 0.5 + rand(-2.4, 2.4)); k.rotation.y = rand(0, 6); P.add(k); }
      const brM = std(0xc83a2a, null, 0.6); for (let i = 0; i <= 8; i++) { const t = i / 8, bx2 = 60 - 1.5 + t * 3; box(P, 0.36, 0.08, 1.4, brM, bx2, yb + 0.3 + Math.sin(t * PI) * 0.5, cz + 0.5); }
      // cherry trees, flower beds, benches, a covered walkway across the garden
      for (const [tx, tz, s] of [[12, cz - 3, 1.25], [34, cz + 3, 1.35], [47, cz - 4, 1.6], [84, cz + 2, 1.3], [74, cz - 4, 1.1]]) cherry(P, tx, yb, tz, s);
      for (let i = 0; i < 9; i++) { const fx2 = 8 + i * 10; box(P, 3.4, 0.35, 1.2, std(0xa8644a, null, 0.85), fx2, yb + 0.17, z0 + 1.2); for (let k = 0; k < 10; k++) { const b = new THREE.Mesh(geo('tulip', () => new THREE.SphereGeometry(0.06, 6, 5).scale(1, 1.4, 1)), pick([M.red, M.pinkM, std(0xffd040, null, 0.6), M.white])); b.position.set(fx2 - 1.5 + k * 0.33, yb + 0.5, z0 + 1.2 + rand(-0.4, 0.4)); b.scale.setScalar(1.6); P.add(b); } }
      for (const bx2 of [28, 52, 66]) { const g = new THREE.Group(); g.position.set(bx2, yb, cz + 2.6); P.add(g); for (let i = 0; i < 4; i++) box(g, 1.7, 0.04, 0.1, benchWood, 0, 0.44, -0.12 + i * 0.12); for (const s of [-0.7, 0.7]) box(g, 0.08, 0.44, 0.44, M.concrete, s, 0.22, 0); }
      const wx = 38; box(P, 3.4, 0.2, z1 - z0, M.white, wx, yb + 3.1, cz); for (let z = z0 + 1; z < z1; z += 3.5) for (const s of [-1.5, 1.5]) box(P, 0.15, 3.0, 0.15, M.steel, wx + s, yb + 1.5, z);
      const plinth = plane(P, x1 - x0, 1.2, M.outer, cx, yb + 0.6, facing > 0 ? z0 + 0.01 : z1 - 0.01, facing > 0 ? 0 : PI); plinth.castShadow = false;
      // the other wing across the garden, and the ends
      const top = yb + 12.6;
      if (facing > 0) fac(reg, x1 - x0, 12.6, cx, yb + 6.3, z1, PI); else fac(reg, x1 - x0, 12.6, cx, yb + 6.3, z0, 0);
      plane(P, x1 - x0, 1.0, outerFace(x1 - x0, 1), cx, top + 0.5, facing > 0 ? z1 : z0, facing > 0 ? PI : 0); box(P, x1 - x0, 0.15, 0.5, M.concrete, cx, top + 1.05, facing > 0 ? z1 : z0);
      fac(reg, z1 - z0 + 2, 12.6, x1, yb + 6.3, cz, -PI / 2); plane(P, z1 - z0 + 2, 1.0, outerFace(18, 1), x1, top + 0.5, cz, -PI / 2);
      fac(reg, z1 - z0 + 2, 12.6, x0, yb + 6.3, cz, PI / 2); plane(P, z1 - z0 + 2, 1.0, outerFace(18, 1), x0, top + 0.5, cz, PI / 2);
      // the balconies of the far wing
      for (let s = 0; s < 3; s++) { const by = yb + 4.2 * (s + 1) - 0.8; if (by > yb + 11) break; box(P, x1 - x0 - 2, 0.15, 1.2, M.concrete, cx, by, facing > 0 ? z1 - 0.6 : z0 + 0.6); box(P, x1 - x0 - 2, 1.0, 0.12, M.outer, cx, by + 0.55, facing > 0 ? z1 - 1.15 : z0 + 1.15); }
      // petals drifting in the garden
      const N = SS.mobile ? 120 : 320, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3), ph = [];
      for (let i = 0; i < N; i++) { pp[i * 3] = rand(x0, x1); pp[i * 3 + 1] = yb + rand(0, 14); pp[i * 3 + 2] = rand(z0, z1); ph.push(rand(0, 6.28)); const cc = new THREE.Color(pick([0xffd0e0, 0xf8b4cc, 0xfff0f4, 0xf4a0bc])); pc[i * 3] = cc.r; pc[i * 3 + 1] = cc.g; pc[i * 3 + 2] = cc.b; }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
      const pts = new THREE.Points(pg, petalMat); pts.frustumCulled = false; grp[reg].add(pts);
      return { pp, ph, N, pg, x0, x1, z0, z1, yb };
    }
    const petalTex = SS.tex(32, 32, (x, s) => { x.clearRect(0, 0, s, s); petal(x, s / 2, s / 2, s * 0.42, 0.6, '#ffffff'); });
    const petalMat = new THREE.PointsMaterial({ map: petalTex, vertexColors: true, size: 0.16, transparent: true, alphaTest: 0.3, depthWrite: false });
    const yards = [courtyard(1, FLOOR_Y[1], 1), courtyard(2, FLOOR_Y[2], -1)];
    // the 2F corridor looks north over the back of the school and the town; the roof sees the town to the north and the east
    { const yb = FLOOR_Y[1]; const t = grassTex().clone(); t.needsUpdate = true; t.repeat.set(24, 3);
      t.repeat.set(90, 3); plane(root[1], 370, 12.2, std(0xffffff, t, 0.95), 45, yb, -7.1, 0, -PI / 2);
      for (let x = 6; x < 90; x += 8) cherry(root[1], x + rand(-1, 1), yb, -6 + rand(-1, 1), rand(1.0, 1.2));
      box(root[1], 370, 2.2, 0.35, wallM, 45, yb + 1.1, -13); box(root[1], 370.1, 0.12, 0.5, capM, 45, yb + 2.26, -13);
      town(1, yb, -140, 230, -260, -13.2, [-30, 46, 122, 198], [-20, -92, -164], null); }
    { const yb = FLOOR_Y[3];
      town(3, yb, -60, 380, -300, -1, [40, 112, 184, 256, 328], [-8, -80, -152, -224], (x) => x > 266 && x < 302);
      { const t = grassTex().clone(); t.needsUpdate = true; t.repeat.set(16, 2); plane(root[3], 48, 6, std(0xffffff, t, 0.95), 119, yb + 0.005, -4, 0, -PI / 2); }
      for (let x = 98; x < 142; x += 7) farTree(3, x + rand(-1, 1), yb, -4 + rand(-1, 1), rand(1.1, 1.3));
      for (let z = 2; z < 40; z += 7) farTree(3, 148 + rand(-1, 1), yb, z, rand(1.1, 1.3));
      town(3, yb, 143, 380, -1, 300, [184, 256, 328], [58, 130, 202], (x, z) => x > 268 && x < 300);
      // a river with cherry trees along both banks
      plane(root[3], 26, 600, std(0x5a9ab8, null, 0.15, { metalness: 0.3, emissive: 0x1a3a4a, emissiveIntensity: 0.4 }), 284, yb + 0.05, 0, 0, -PI / 2).castShadow = false;
      for (const bx2 of [269, 299]) { plane(root[3], 4, 600, std(0x9a9488, null, 0.9), bx2, yb + 0.08, 0, 0, -PI / 2).castShadow = false; for (let z = -290; z < 290; z += 7) farTree(3, bx2 + (bx2 < 284 ? -3 : 3), yb, z + rand(-1, 1), rand(1.1, 1.4)); }
      for (const z of [-8, -80, -152, -224, 58, 130, 202]) box(root[3], 30, 0.8, 7, M.concrete, 284, yb + 0.9, z); } // the bridges

    // ---------- the cheap far cherry trees ----------
    const farBloom = bloomMats().map((m) => m);
    for (let reg = 0; reg < 4; reg++) {
      const L = farTrees[reg]; if (!L.length) continue;
      const parts = [[], [], [], []]; L.forEach((m, i) => parts[i % 4].push(m));
      parts.forEach((l, i) => inst(root[reg], farTreeGeo(), farBloom[i], l, false));
      inst(root[reg], farTrunkGeo(), barkM, farTrunks[reg], false);
    }

    // ---------- light: a warm spring afternoon ----------
    const sunDir = new V3(-0.42, 0.55, 0.72).normalize(); // (js/skies.js puts the sun there too)
    game.hemi.color.setHex(0xe6ecf8); game.hemi.groundColor.setHex(0x9a9280);
    const sun = new THREE.DirectionalLight(0xfff0dc, 1.0);
    sun.position.copy(sunDir).multiplyScalar(140).add(new V3(W / 2, 0, D / 2)); sun.target.position.set(W / 2, 0, D / 2);
    sun.castShadow = SS.settings().shadows;
    const sh = sun.shadow; sh.mapSize.setScalar(Math.min(2048, SS.qual().shadowSize * 2)); sh.bias = -0.0006; sh.normalBias = 0.02;
    sh.camera.left = -W * 0.62; sh.camera.right = W * 0.62; sh.camera.top = D * 0.75; sh.camera.bottom = -D * 0.75; sh.camera.near = 1; sh.camera.far = 320;
    sc.add(sun, sun.target); game.sunLight = sun;

    // ---------- petals falling round the camera, outdoors ----------
    const N = SS.mobile ? 260 : 800, lp = new Float32Array(N * 3), lc = new Float32Array(N * 3), drift = [];
    for (let i = 0; i < N; i++) { lp[i * 3] = rand(-20, 20); lp[i * 3 + 1] = rand(0, 10); lp[i * 3 + 2] = rand(-20, 20); drift.push(rand(0, 6.28)); const cc = new THREE.Color(pick([0xffd0e0, 0xf8b4cc, 0xfff0f4, 0xf4a0bc, 0xffe4ec])); lc[i * 3] = cc.r; lc[i * 3 + 1] = cc.g; lc[i * 3 + 2] = cc.b; }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    const petals = new THREE.Points(lg, petalMat); petals.frustumCulled = false; sc.add(petals);

    // ---------- put it together: the static parts merged, part by part ----------
    for (let i = 0; i < 4; i++) {
      root[i].updateMatrixWorld(true);
      const keep = []; root[i].traverse((o) => { if ((o.isMesh && Array.isArray(o.material)) || o.isInstancedMesh || o.isPoints || o.isLine) keep.push(o); });
      for (const o of keep) { o.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.parent.remove(o); grp[i].add(o); }
      SS.mergeStatic(root[i], grp[i]);
    }

    T.ceil = (x, z) => (roomAt(Math.round(x / S), Math.round(z / S)) === 'gym' ? GYM_H : WALL_H);
    const SURF = { hall: 'tile', genkan: 'tile', infirm: 'tile', store: 'tile', lab: 'tile', cls: 'wood', music: 'wood', library: 'wood', art: 'wood', occult: 'wood', staff: 'wood', gym: 'wood', roof: 'stone', field: 'dirt', pool: 'tile' };
    T.surface = (c, r) => { const rm = roomAt(c, r); if (rm === 'yard') return tile(c, r) === '=' ? 'stone' : 'dirt'; return SURF[rm] || null; };

    // ---------- the day goes by: afternoon, a red sunset, a long night under the stars, dawn, and round again (10 minutes) ----------
    const DAYLEN = 600, HC = (h) => new THREE.Color(h), MOON_AZ = -2.2;
    // t, sun, sun colour, ambient, hemi colour, fog, sky tint, dusk glow, stars, lamps, cloud lit/dark, sun-or-moon glow, its el, az, shown, frost windows, fog far
    const KEYS = [
      [0,   1.0,  0xfff0dc, 1.0,  0xffe8f0, 0xe8dce6, 0xffffff, 0,    0,    1,   0xffffff, 0xc4d0e4, 0xfff0d0, 0.6,   0, 1, 1,    200],
      [190, 1.0,  0xfff0dc, 1.0,  0xffe8f0, 0xe8dce6, 0xffffff, 0,    0,    1,   0xffffff, 0xc4d0e4, 0xfff0d0, 0.6,   0, 1, 1,    200],
      [255, 0.8,  0xffa060, 0.78, 0xffc0a0, 0xf0b090, 0xffa880, 1.2,   0,    1.6, 0xffc890, 0xb07a8a, 0xff9040, 0.06,  0, 1, 0.8,  170],
      [300, 0.28, 0xc06a6a, 0.48, 0x8a6a9a, 0x4a3050, 0x6a5a8a, 0.45, 0.35, 2.6, 0xc08a9a, 0x4a3a5a, 0xc05030, -0.06, 0, 0, 0.35, 130],
      [320, 0.22, 0x8aa0e0, 0.36, 0x5a6aa0, 0x141a2c, 0x26304e, 0.1,  0.8,  3.2, 0x6a7698, 0x1c2234, 0x9aaee0, 0.55,  1, 0, 0.15, 110],
      [350, 0.22, 0x8aa0e0, 0.42, 0x5a6aa0, 0x0e1424, 0x1c2440, 0,    1,    3.4, 0x5a6688, 0x141a2a, 0x9aaee0, 0.55,  1, 1, 0.12, 100],
      [520, 0.22, 0x8aa0e0, 0.42, 0x5a6aa0, 0x0e1424, 0x1c2440, 0,    1,    3.4, 0x5a6688, 0x141a2a, 0x9aaee0, 0.55,  1, 1, 0.12, 100],
      [540, 0.3,  0xa0a0d8, 0.42, 0x7a7aa8, 0x3a3450, 0x4a4468, 0.2,  0.6,  3,   0x8a8aa8, 0x3a3a52, 0x9aaee0, 0.55,  1, 0, 0.25, 120],
      [555, 0.45, 0xffa8a0, 0.58, 0xc8a0c0, 0xc89aa8, 0xc0a0b8, 0.7,  0.15, 2,   0xffd0d8, 0x9a8aa8, 0xffb090, -0.04, 0, 0, 0.5,  160],
      [580, 0.85, 0xffe0c8, 0.9,  0xffe0e8, 0xe8d0da, 0xf0e4ec, 0.25, 0,    1.2, 0xfff4f4, 0xc0c4d8, 0xffe0c0, 0.3,   0, 1, 0.9,  190],
      [600, 1.0,  0xfff0dc, 1.0,  0xffe8f0, 0xe8dce6, 0xffffff, 0,    0,    1,   0xffffff, 0xc4d0e4, 0xfff0d0, 0.6,   0, 1, 1,    200],
    ].map((k) => k.map((v, i) => ([2, 4, 5, 6, 10, 11, 12].includes(i) ? HC(v) : v)));
    const DN = { t: 20, night: 0, cols: {}, said: -1 }, tmpC = new THREE.Color(), lerpC = (key, a, b, f) => (DN.cols[key] || (DN.cols[key] = new THREE.Color())).copy(a).lerp(b, f);
    T.hemiCol = new THREE.Color(0xffe8f0); T.dayAmb = 1; T.lampMul = 1; T.dayTime = () => DN.t;
    const dayStep = (dt) => {
      DN.t = (DN.t + dt) % DAYLEN;
      let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= DN.t) i++;
      const a = KEYS[i], b = KEYS[i + 1], f0 = (DN.t - a[0]) / Math.max(1e-6, b[0] - a[0]), f = f0 * f0 * (3 - 2 * f0), L = (j) => a[j] + (b[j] - a[j]) * f;
      sun.intensity = L(1); sun.color.copy(lerpC('sun', a[2], b[2], f));
      T.dayAmb = L(3); T.hemiCol.copy(lerpC('hemi', a[4], b[4], f)); T.lampMul = L(9);
      const fog = sc.fog; if (fog) { fog.color.copy(lerpC('fog', a[5], b[5], f)); fog.far = L(17); fog.near = Math.min(45, fog.far * 0.25); if (sc.background && sc.background.isColor) sc.background.copy(fog.color); }
      const fr = FACE.frost; if (fr) { const k2 = L(16); fr.emissiveIntensity = 0.75 * k2; fr.color.copy(tmpC.setHex(0x2a3250).lerp(C1, k2)); }
      DN.night = L(8); if (T.lampPools) T.lampPools.opacity = Math.min(1, L(8) * 1.1) * 0.85; // the lamp posts light the ground after dark
      const sky = game.sky; if (sky && sky.set) {
        sky.set('uTint', lerpC('tint', a[6], b[6], f)); sky.set('uDusk', L(7)); sky.set('uStars', L(8));
        sky.set('uCloudLit', lerpC('cl', a[10], b[10], f)); sky.set('uCloudDark', lerpC('cd', a[11], b[11], f)); sky.set('uBodyGlow', lerpC('glow', a[12], b[12], f));
        if (sky.body0) { const sunAz = sky.body0[0], az = a[14] === b[14] ? (a[14] ? MOON_AZ : sunAz) : (b[14] ? MOON_AZ : sunAz); sky.set('uBodyDir', sky.dir(az, L(13))); sky.set('uBodyVis', L(15)); }
      }
      const ph = DN.t >= 300 && DN.t < 545 ? 1 : 2; // a word when night falls and when it ends
      if (DN.said > 0 && ph !== DN.said && game.toast) game.toast(ph === 1 ? 'NIGHT FALLS OVER HOSHIKAWA' : 'THE SUN COMES UP'); DN.said = ph;
    };
    const C1 = new THREE.Color(1, 1, 1);

    let clock = 0, cur = -1; T.amb = 1;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const regionNow = () => {
      const cam = game.camera.position, c = Math.round(cam.x / S), r = Math.round(cam.z / S);
      if (c >= 0 && r >= 0 && c < cols && r < rows && !solid(c, r)) return regionOf(c, r);
      const p = game.player && game.player.pos; if (p) { const pc = Math.round(p.x / S), pr = Math.round(p.z / S); if (pc >= 0 && pr >= 0 && pc < cols && pr < rows && !solid(pc, pr)) return regionOf(pc, pr); }
      return cur < 0 ? 0 : cur;
    };
    T.update = (dt) => {
      clock += dt; dayStep(dt);
      const k = regionNow(); if (k !== cur) { cur = k; grp.forEach((g, i) => { g.visible = i === k; }); }
      const cam = game.camera.position, out = (k === 0 && !game.isRoofed(cam.x, cam.z)) || k === 3;
      petals.visible = out;
      T.amb += ((out ? 1 : 1.35) - T.amb) * Math.min(1, dt * 4); // indoors, the fluorescent tubes and the light off the floor
      if (out) {
        petals.position.set(Math.floor(cam.x / 40) * 40, 0, Math.floor(cam.z / 40) * 40);
        const gust = 0.5 + Math.max(0, Math.sin(clock * 0.3)) * 1.2;
        for (let i = 0; i < N; i++) {
          let y = lp[i * 3 + 1] - dt * (0.45 + Math.sin(drift[i] + clock * 1.6) * 0.25); if (y < 0) y += 10;
          lp[i * 3 + 1] = y; lp[i * 3] += (gust * 0.8 + Math.sin(clock * 1.3 + drift[i]) * 0.7) * dt; lp[i * 3 + 2] += (Math.cos(clock * 1.1 + drift[i] * 1.7) * 0.6 + gust * 0.3) * dt;
          const wx = lp[i * 3] + petals.position.x - cam.x, wz = lp[i * 3 + 2] + petals.position.z - cam.z;
          if (wx > 20) lp[i * 3] -= 40; else if (wx < -20) lp[i * 3] += 40;
          if (wz > 20) lp[i * 3 + 2] -= 40; else if (wz < -20) lp[i * 3 + 2] += 40;
        }
        lg.attributes.position.needsUpdate = true;
      }
      const yd = k === 1 ? yards[0] : k === 2 ? yards[1] : null;
      if (yd) { for (let i = 0; i < yd.N; i++) { let y = yd.pp[i * 3 + 1] - dt * (0.5 + Math.sin(yd.ph[i] + clock * 1.5) * 0.25); if (y < yd.yb) y += 14; yd.pp[i * 3 + 1] = y; let x = yd.pp[i * 3] + (0.6 + Math.sin(clock * 1.2 + yd.ph[i]) * 0.6) * dt; if (x > yd.x1) x -= yd.x1 - yd.x0; yd.pp[i * 3] = x; yd.pp[i * 3 + 2] += Math.cos(clock + yd.ph[i] * 2) * 0.3 * dt; } yd.pg.attributes.position.needsUpdate = true; }
      if (k === 0) {
        if (fountain) { fountain.wt.offset.x = Math.sin(clock * 0.3) * 0.05; fountain.wt.offset.y = clock * 0.02; fountain.jets.forEach((j, i) => { j.scale.y = 0.9 + Math.sin(clock * 5 + i) * 0.1; }); fountain.plume.scale.set(1, 0.85 + Math.sin(clock * 3.3) * 0.15, 1); }
        if (poolWater) { const t = poolWater.userData.tex; t.offset.x = Math.sin(clock * 0.2) * 0.02; t.offset.y = Math.cos(clock * 0.17) * 0.02; }
        if (flag) { const p = flag.geometry.attributes.position, b = flag.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 3 - clock * 4.5) * 0.14 * (x / 1.8) + Math.sin(x * 5 - clock * 7) * 0.03 * (x / 1.8)); } p.needsUpdate = true; }
      }
      for (const key2 in doorMesh) { // a bought door slides (or a gate swings) open
        const m = doorMesh[key2]; if (m.t < 0 || m.t >= 1) continue;
        m.t = Math.min(1, m.t + dt / 1.1); const e = ease(m.t);
        m.leaves.forEach((lf, i) => { const s = i ? 1 : -1; if (m.kind === 'gate') lf.rotation.y = s * 1.7 * e; else lf.position.x = s * (0.47 + 0.9 * e); });
      }
      sun.castShadow = SS.settings().shadows;
    };
    return T;
  };
})(window.SS);
