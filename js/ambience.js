// DEAD HOURS — small touches on every map. Everything here hangs in the air, sits on a wall or the ceiling, or lies flat
// on the floor: none of it is ever something you could walk into (it is built after the collision grid and kept out of
// it). None of it adds a light either (a new light mid-match recompiles every shader): the glows are additive points.
//   Hollow Manor      cobwebs in the corners of the rooms, dust turning in the lamplight
//   Midnight School   worksheets and drawings all over the floors; every clock stopped at midnight, the second hand
//                     still twitching
//   Whispering Woods  fireflies, and mist lying low between the trees
//   Ashfall Acres     dead leaves skittering down the streets when the wind gusts
//   Sakura Shrine     dragonflies over the pond, and now and then a gust that whirls the fallen petals up
//   Slaughterhouse 9  blood dripping from the ceiling, flies over the pools
//   Ward 13           patient files dropped on every floor, dust in the tube light
//   Hellmouth         the damned rising out of the lava as pale wisps
//   Ravenmoor         steam out of the manholes
//   Nattmark          moths round the street lamps that still work
//   Kaltenberg        the whole town's footprints in the snow, all going to the church. None come back.
(function (SS) {
  const V3 = THREE.Vector3, S = 2, WALL_H = 3.2, PI = Math.PI, rand = SS.rand;
  const SOLID = '#hjkg', DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const many = () => (SS.mobile ? 0.5 : SS.qual().crowd || 1); // fewer particles on phones and low settings
  const solid = (g, c, r) => SOLID.includes(g.tile(c, r));
  const spread = (list, n, gap) => { // up to n of the list, picked at random, no two closer than gap (m)
    const out = [], pool = list.slice();
    while (out.length < n && pool.length) { const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; if (out.every((o) => Math.hypot(o.x - p.x, o.z - p.z) >= gap)) out.push(p); }
    return out;
  };
  const faces = (g) => { // every stretch of wall that faces a floor you can stand on (at the wall's surface, n into the room)
    const out = [];
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) if (solid(g, c, r)) for (const [dc, dr] of DIR4) if (g.walk(c + dc, r + dr)) out.push({ x: c * S + (dc * S) / 2, z: r * S + (dr * S) / 2, nx: dc, nz: dr });
    return out;
  };
  const tilesOf = (g, ch) => { const out = []; for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) if (g.grid[r][c] === ch) out.push({ c, r, x: c * S, z: r * S }); return out; };
  const puff = (A, pos, vol, f0, f1, dur) => { // a breath of wind (or a gust) from somewhere
    const Au = SS.Audio; if (!Au || !Au.ctx) return;
    const out = Au.bus(pos, 0.2); Au.burst(0, dur, vol, out, { color: 'pink', type: 'bandpass', f0, f1, q: 0.6, atk: dur * 0.4 });
  };

  // ---------------- painting ----------------
  const blot = (x, cx, cy, r, rgb, a) => { const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const speck = (x, w, h, n, rgb, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${rgb},${(a * Math.random()).toFixed(3)})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const scrawl = (x, x0, y, w, col, lw = 1) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(x0, y); let px = x0; while (px < x0 + w) { px += rand(1.5, 4.5); x.lineTo(px, y + rand(-2, 2)); if (Math.random() < 0.12) { px += rand(3, 6); x.moveTo(px, y); } } x.stroke(); }; // handwriting, seen from standing height
  const dotTex = () => SS.tex(64, 64, (x, w) => { const gr = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, w); });
  const puffTex = () => SS.tex(64, 64, (x, w) => { for (let i = 0; i < 7; i++) blot(x, w / 2 + rand(-9, 9), w / 2 + rand(-9, 9), rand(12, 20), '255,255,255', rand(0.25, 0.45)); });
  const webTex = () => SS.tex(256, 256, (x, w, h) => { // a web strung across a corner: spokes out to the three edges, a sagging spiral, dust and a dead fly
    const T = [[3, 3], [w - 3, 3], [w / 2, h - 3]], C = [w / 2 + rand(-14, 14), h * 0.33 + rand(-8, 8)], n = 14;
    const edge = (t) => { t = ((t % 3) + 3) % 3; const k = Math.floor(t), f = t - k, a = T[k], b = T[(k + 1) % 3]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    const spokes = []; for (let i = 0; i < n; i++) spokes.push(edge(((i + rand(-0.3, 0.3)) * 3) / n));
    x.lineCap = 'round'; x.strokeStyle = 'rgba(236,236,228,0.6)'; x.lineWidth = 1.2;
    for (const p of spokes) { x.beginPath(); x.moveTo(C[0], C[1]); x.lineTo(p[0], p[1]); x.stroke(); }
    for (let k = 1; k <= 12; k++) {
      const f = k / 13 + rand(-0.012, 0.012); x.strokeStyle = `rgba(232,232,224,${(0.28 + Math.random() * 0.3).toFixed(2)})`; x.lineWidth = 0.9;
      let pen = false; x.beginPath();
      for (let i = 0; i <= n; i++) {
        const p = spokes[i % n], px = C[0] + (p[0] - C[0]) * f, py = C[1] + (p[1] - C[1]) * f;
        if (!pen || Math.random() < 0.07) { x.moveTo(px, py); pen = true; continue; } // (a broken thread now and then)
        const q = spokes[(i - 1) % n], qx = C[0] + (q[0] - C[0]) * f, qy = C[1] + (q[1] - C[1]) * f, mx = (px + qx) / 2, my = (py + qy) / 2;
        x.quadraticCurveTo(mx + (C[0] - mx) * 0.1, my + (C[1] - my) * 0.1, px, py);
      }
      x.stroke();
    }
    x.strokeStyle = 'rgba(230,230,222,0.35)'; x.lineWidth = 0.8; // loose strands hanging off the bottom
    for (let i = 0; i < 4; i++) { const s = edge(rand(1, 2)); x.beginPath(); x.moveTo(s[0], s[1]); x.quadraticCurveTo(s[0] + rand(-10, 10), s[1] + 20, s[0] + rand(-6, 6), s[1] + rand(25, 50)); x.stroke(); }
    for (let i = 0; i < 9; i++) blot(x, C[0] + rand(-60, 60), C[1] + rand(-30, 60), rand(4, 12), '200,198,190', 0.35); // dust caught in it
    x.fillStyle = 'rgba(20,16,12,0.9)'; x.beginPath(); x.ellipse(C[0] + rand(-30, 30), C[1] + rand(10, 40), 3, 2, rand(0, 3), 0, 7); x.fill();
  });
  // paper on the floor: kind = ruled, sheet (a worksheet), drawing (a child's), blood, file (a patient's folder), chart
  const paperTex = (kind) => SS.tex(128, 176, (x, w, h) => {
    const L = 4, T = 4, R = w - 4, B = h - 4, file = kind === 'file';
    const sheet = () => { x.beginPath(); if (file) { x.moveTo(L, T + 12); x.lineTo(L + 8, T + 12); x.lineTo(L + 12, T); x.lineTo(L + 52, T); x.lineTo(L + 56, T + 12); x.lineTo(R, T + 12); } else { x.moveTo(L, T); x.lineTo(R - 14, T); x.lineTo(R, T + 14); } x.lineTo(R, B); x.lineTo(L, B); x.closePath(); };
    x.fillStyle = file ? '#c9ad74' : kind === 'chart' ? '#e4e6de' : '#e8e3d2'; sheet(); x.fill();
    if (!file) { x.fillStyle = 'rgba(0,0,0,0.14)'; x.beginPath(); x.moveTo(R - 14, T); x.lineTo(R - 14, T + 14); x.lineTo(R, T + 14); x.fill(); } // the dog-eared corner
    if (kind === 'ruled' || kind === 'blood') {
      x.strokeStyle = 'rgba(90,120,190,0.42)'; x.lineWidth = 1; for (let y = T + 22; y < B - 4; y += 9) { x.beginPath(); x.moveTo(L, y); x.lineTo(R, y); x.stroke(); }
      x.strokeStyle = 'rgba(200,60,60,0.5)'; x.beginPath(); x.moveTo(L + 16, T); x.lineTo(L + 16, B); x.stroke();
      for (let y = T + 20; y < B - 20; y += 9) if (Math.random() < 0.8) scrawl(x, L + 20, y - 2, rand(30, R - L - 30), 'rgba(40,46,90,0.75)');
    } else if (kind === 'sheet') { // sums in boxes, a teacher's red ticks and crosses
      scrawl(x, L + 10, T + 14, 70, 'rgba(30,30,30,0.85)', 1.4);
      x.font = '11px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) {
        const bx = L + 8 + i * 38, by = T + 30 + j * 26; x.strokeStyle = 'rgba(40,40,40,0.6)'; x.lineWidth = 1; x.strokeRect(bx, by, 32, 20);
        x.fillStyle = 'rgba(30,30,60,0.85)'; x.fillText(`${(Math.random() * 9 + 1) | 0}+${(Math.random() * 9 + 1) | 0}`, bx + 16, by + 10);
        x.strokeStyle = 'rgba(200,30,30,0.85)'; x.lineWidth = 1.6; x.beginPath(); if (Math.random() < 0.6) { x.moveTo(bx + 24, by + 12); x.lineTo(bx + 27, by + 16); x.lineTo(bx + 34, by + 4); } else { x.moveTo(bx + 24, by + 4); x.lineTo(bx + 33, by + 15); x.moveTo(bx + 33, by + 4); x.lineTo(bx + 24, by + 15); } x.stroke();
      }
      x.strokeStyle = 'rgba(200,30,30,0.8)'; x.lineWidth = 2; x.beginPath(); x.arc(R - 20, T + 16, 10, 0, 7); x.stroke();
    } else if (kind === 'drawing') { // crayons: a house, the sun, a family holding hands, and something tall behind them
      const cr = (col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round'; };
      cr('rgba(230,190,30,0.9)', 3); x.beginPath(); x.arc(L + 22, T + 24, 10, 0, 7); x.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; x.beginPath(); x.moveTo(L + 22 + Math.cos(a) * 14, T + 24 + Math.sin(a) * 14); x.lineTo(L + 22 + Math.cos(a) * 20, T + 24 + Math.sin(a) * 20); x.stroke(); }
      cr('rgba(200,110,40,0.9)', 2.5); x.strokeRect(L + 60, T + 70, 44, 38); x.beginPath(); x.moveTo(L + 56, T + 72); x.lineTo(L + 82, T + 46); x.lineTo(L + 108, T + 72); x.stroke();
      cr('rgba(40,140,50,0.9)', 2.5); x.beginPath(); x.moveTo(L, B - 18); for (let px = L; px < R; px += 6) x.lineTo(px, B - 18 - (px % 12 ? 5 : 0)); x.stroke();
      const stick = (px, py, s, col) => { cr(col, 2); x.beginPath(); x.arc(px, py, 4 * s, 0, 7); x.moveTo(px, py + 4 * s); x.lineTo(px, py + 18 * s); x.moveTo(px - 7 * s, py + 9 * s); x.lineTo(px + 7 * s, py + 9 * s); x.moveTo(px, py + 18 * s); x.lineTo(px - 5 * s, py + 28 * s); x.moveTo(px, py + 18 * s); x.lineTo(px + 5 * s, py + 28 * s); x.stroke(); };
      stick(L + 20, B - 60, 1.1, 'rgba(40,70,200,0.9)'); stick(L + 36, B - 58, 1.0, 'rgba(210,40,120,0.9)'); stick(L + 50, B - 48, 0.7, 'rgba(230,120,20,0.9)');
      cr('rgba(10,10,10,0.95)', 3.5); x.beginPath(); x.moveTo(L + 66, B - 22); x.lineTo(L + 70, B - 110); x.moveTo(L + 74, B - 22); x.lineTo(L + 70, B - 110); x.moveTo(L + 70, B - 100); x.lineTo(L + 44, B - 60); x.moveTo(L + 70, B - 100); x.lineTo(L + 96, B - 64); x.stroke(); // its arms reach down past them
      x.fillStyle = 'rgba(10,10,10,0.95)'; x.beginPath(); x.ellipse(L + 70, B - 118, 6, 9, 0, 0, 7); x.fill();
    } else if (kind === 'file') { // a patient's folder: a label, a photo clipped on, a red stamp
      x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(L, T + 12, R - L, 4);
      x.fillStyle = '#ece8dc'; x.fillRect(L + 14, T + 30, 70, 18); scrawl(x, L + 18, T + 39, 60, 'rgba(30,30,30,0.85)');
      x.fillStyle = '#8a8a86'; x.fillRect(R - 44, T + 26, 32, 38); blot(x, R - 28, T + 40, 9, '60,56,52', 0.9); x.fillStyle = 'rgba(40,36,32,0.9)'; x.fillRect(R - 38, T + 52, 20, 12);
      x.strokeStyle = '#b8b8b4'; x.lineWidth = 2; x.beginPath(); x.moveTo(R - 30, T + 20); x.lineTo(R - 30, T + 34); x.arc(R - 27, T + 34, 3, PI, 0, true); x.lineTo(R - 24, T + 22); x.stroke();
      x.strokeStyle = 'rgba(190,30,30,0.75)'; x.lineWidth = 2; x.strokeRect(L + 16, B - 50, 64, 22); scrawl(x, L + 22, B - 39, 50, 'rgba(190,30,30,0.75)', 1.6);
    } else if (kind === 'chart') { // a typed chart: rows of words, a table, a scrawled note in the margin
      x.fillStyle = 'rgba(30,30,30,0.8)'; for (let y = T + 12; y < T + 60; y += 7) { let px = L + 8; while (px < R - 16) { const ww = rand(5, 18); if (px + ww < R - 10) x.fillRect(px, y, ww, 2.2); px += ww + 3; } }
      x.strokeStyle = 'rgba(40,40,40,0.6)'; x.lineWidth = 1; for (let j = 0; j <= 6; j++) { x.beginPath(); x.moveTo(L + 8, T + 70 + j * 12); x.lineTo(R - 8, T + 70 + j * 12); x.stroke(); } for (const cx of [L + 8, L + 48, L + 84, R - 8]) { x.beginPath(); x.moveTo(cx, T + 70); x.lineTo(cx, T + 142); x.stroke(); }
      for (let j = 0; j < 6; j++) scrawl(x, L + 52, T + 76 + j * 12, rand(14, 28), 'rgba(30,40,110,0.8)');
      scrawl(x, L + 10, B - 12, 80, 'rgba(160,20,20,0.85)', 1.5);
    }
    if (kind === 'blood') { // a hand pressed down on it, and dragged
      const hx = rand(40, 80), hy = rand(70, 110); blot(x, hx, hy, 22, '90,4,4', 0.9); x.fillStyle = 'rgba(96,6,6,0.9)'; x.beginPath(); x.ellipse(hx, hy, 15, 18, 0, 0, 7); x.fill();
      for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(hx - 12 + i * 8, hy - 26 - (i === 1 || i === 2 ? 5 : 0), 3.4, 9, 0, 0, 7); x.fill(); }
      x.beginPath(); x.ellipse(hx + 19, hy - 4, 3.4, 8, -0.8, 0, 7); x.fill();
      x.fillStyle = 'rgba(90,6,6,0.45)'; x.fillRect(hx - 12, hy + 10, 26, 40);
    }
    speck(x, w, h, 160, '70,60,45', 0.16); blot(x, rand(10, w - 10), rand(10, h - 10), rand(14, 30), '120,100,60', 0.18); // grime, a water stain
    if (Math.random() < 0.35) { x.fillStyle = 'rgba(50,40,30,0.3)'; for (let i = 0; i < 7; i++) x.fillRect(rand(20, 90) + i * 2, 120 - i * 9, 22, 4); } // somebody stepped on it
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; sheet(); x.fill(); x.globalCompositeOperation = 'source-over'; // (nothing outside the sheet)
  });
  const clockTex = () => SS.tex(128, 128, (x, w) => {
    const c = w / 2; x.fillStyle = '#e6e1d2'; x.fillRect(0, 0, w, w); blot(x, c + 14, c + 20, 40, '170,140,80', 0.35); // yellowed
    x.strokeStyle = '#1a1a1a'; for (let i = 0; i < 60; i++) { const a = (i / 60) * PI * 2, r0 = i % 5 ? 56 : 50; x.lineWidth = i % 5 ? 1 : 2.6; x.beginPath(); x.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); x.lineTo(c + Math.sin(a) * 60, c - Math.cos(a) * 60); x.stroke(); }
    x.fillStyle = '#141414'; x.font = 'bold 14px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let k = 1; k <= 12; k++) { const a = (k / 12) * PI * 2; x.fillText(String(k), c + Math.sin(a) * 41, c - Math.cos(a) * 41 + 1); }
    speck(x, w, w, 220, '60,50,30', 0.2);
    x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 0.8; const cx = c + rand(-30, 30), cy = c + rand(-30, 30); // a crack across the glass
    for (let i = 0; i < 5; i++) { let px = cx, py = cy; const a = rand(0, PI * 2); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += Math.cos(a + rand(-0.4, 0.4)) * rand(6, 14); py += Math.sin(a + rand(-0.4, 0.4)) * rand(6, 14); x.lineTo(px, py); } x.stroke(); }
  });
  const leafTex = () => SS.tex(64, 64, (x, w, h) => { // pale, so each leaf can be tinted its own brown
    x.translate(w / 2, h / 2); x.fillStyle = '#ece4d4'; x.beginPath();
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * PI * 2, lobe = 0.6 + 0.4 * Math.abs(Math.sin(a * 3.5)), rr = 27 * lobe; x.lineTo(Math.sin(a) * rr * 0.78, -Math.cos(a) * rr); }
    x.fill(); x.strokeStyle = 'rgba(80,60,40,0.55)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 30); x.lineTo(0, -24);
    for (let k = -2; k <= 2; k++) { x.moveTo(0, k * 8 + 4); x.lineTo(-13, k * 8 - 7); x.moveTo(0, k * 8 + 4); x.lineTo(13, k * 8 - 7); } x.stroke();
    x.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 6; i++) blot(x, rand(14, 50), rand(14, 50), rand(2, 6), '70,40,20', 0.5);
  });
  const holeTex = () => SS.tex(128, 128, (x, w) => { // a cast-iron manhole cover
    const c = w / 2; x.fillStyle = '#2b2a28'; x.beginPath(); x.arc(c, c, 61, 0, 7); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.65)'; x.lineWidth = 3; for (const r of [58, 42, 22]) { x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke(); }
    x.fillStyle = 'rgba(130,126,118,0.35)'; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const px = c + i * 8.5, py = c + j * 8.5, d = Math.hypot(px - c, py - c); if (d < 54 && (d > 27 || d < 17)) x.fillRect(px - 2.4, py - 2.4, 4.8, 4.8); }
    for (let i = 0; i < 7; i++) blot(x, c + rand(-42, 42), c + rand(-42, 42), rand(8, 22), '110,58,28', 0.35);
    x.fillStyle = '#060606'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(c + s * 32, c, 4.5, 2.6, 0, 0, 7); x.fill(); }
  });
  const printTex = () => SS.tex(64, 128, (x, w, h) => { // a boot print pressed into snow (toes up the picture)
    x.fillStyle = 'rgba(52,64,92,0.6)'; x.shadowColor = 'rgba(52,64,92,0.6)'; x.shadowBlur = 7;
    x.beginPath(); x.ellipse(w / 2, 40, 17, 29, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(w / 2 + 1, 98, 13, 17, 0, 0, 7); x.fill();
    x.shadowBlur = 0; x.strokeStyle = 'rgba(30,40,64,0.4)'; x.lineWidth = 2; for (let y = 20; y < 64; y += 7) { x.beginPath(); x.moveTo(w / 2 - 13, y); x.lineTo(w / 2 + 13, y + 2); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; x.beginPath(); x.ellipse(w / 2, 40, 19, 31, 0, PI * 1.1, PI * 1.9); x.stroke(); // the lip of snow pushed up round it
  });
  const petalTex = () => SS.tex(32, 32, (x, w) => { const gr = x.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#fff0f4'); gr.addColorStop(1, '#f59ab4'); x.fillStyle = gr; x.beginPath(); x.ellipse(w / 2, w / 2, 7, 12, 0.5, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(w / 2 + 6, w / 2 - 9, 3.5, 0, 7); x.fill(); });

  // ---------------- the kit ----------------
  class Ambience {
    constructor(g) {
      this.g = g; this.parts = []; this.ticks = []; this.res = []; this.t = 0;
      const build = MAPS[g.map.id] || (SS.AMBIENCE && SS.AMBIENCE[g.map.id]); // (a map in its own file can bring its own: js/hadal.js)
      if (build) try { build(this, g); } catch (err) { console.error('ambience off:', err); this.ticks = []; } // (never take the map down with it)
    }
    add(o) { o.userData.noCollide = true; o.traverse((c) => { c.castShadow = false; }); this.g.scene.add(o); this.parts.push(o); return o; }
    keep(r) { this.res.push(r); return r; } // a texture, geometry or material to free when the match ends
    dot() { return this._dot || (this._dot = this.keep(dotTex())); }
    every(fn) { this.ticks.push(fn); }
    // a cloud of points that each move by their own rule; colours fade them (additive) or tint them (normal blending)
    cloud(n, size, o = {}) {
      const pos = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(1), geo = this.keep(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
      const mat = this.keep(new THREE.PointsMaterial({ size, map: o.map || this.dot(), color: o.color === undefined ? 0xffffff : o.color, vertexColors: true, transparent: true, opacity: o.opacity === undefined ? 1 : o.opacity, depthWrite: false, fog: !o.glow, blending: o.normal ? THREE.NormalBlending : THREE.AdditiveBlending })); // (glow: a light of its own, seen through the fog)
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; this.add(pts);
      return { pos, col, n, mat, flush: () => { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; } };
    }
    // many copies of one flat picture on the floor, one draw call: list of [x, z, yaw, scale, y, mirror]
    flats(tex, w, h, list, o = {}) {
      if (!list.length) return null;
      const geo = this.keep(new THREE.PlaneGeometry(w, h).rotateX(-PI / 2));
      const mat = this.keep(new THREE.MeshStandardMaterial({ map: this.keep(tex), color: o.color || 0xffffff, roughness: o.rough || 0.9, metalness: o.metal || 0, side: THREE.DoubleSide, alphaTest: o.soft ? 0 : 0.5, transparent: !!o.soft, opacity: o.soft ? o.soft : 1, depthWrite: !o.soft, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new V3(), s = new V3();
      list.forEach(([x, z, yaw, sc, y = 0.01, mirror], i) => { e.set(0, yaw, 0); q.setFromEuler(e); m4.compose(p.set(x, y, z), q, s.set(mirror ? -sc : sc, 1, sc)); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; if (o.soft) im.renderOrder = 1;
      return this.add(im);
    }
    // the game's own blood decals, many at once (one draw call): list of [x, y, z, size, spin, onTheCeiling]
    stains(key, list) {
      const g = this.g; if (!list.length || !g.fx || !SS.DECAL_TEX || !SS.DECAL_TEX[key]) return;
      const im = new THREE.InstancedMesh(this.keep(new THREE.PlaneGeometry(1, 1)), g.fx.mat(key), list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      list.forEach(([x, y, z, sz, spin, up], i) => { e.set(up ? PI / 2 : -PI / 2, 0, spin); q.setFromEuler(e); m4.compose(new V3(x, y + (up ? -0.012 : 0.012), z), q, new V3(sz, sz, 1)); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.renderOrder = 1; im.receiveShadow = true; this.add(im);
    }
    update(dt) {
      if (!this.ticks.length) return;
      this.t += dt; const cam = this.g.camera.position;
      try { for (const f of this.ticks) f(dt, cam, this.t); } catch (err) { console.error('ambience off:', err); this.ticks = []; }
    }
    dispose() {
      for (const o of this.parts) { if (o.parent) o.parent.remove(o); o.traverse((c) => { if (c.geometry) c.geometry.dispose(); }); } // (every geometry here is our own)
      for (const r of this.res) if (r && r.dispose) r.dispose();
      this.parts = []; this.res = []; this.ticks = [];
    }
  }

  // ---------------- pieces more than one map uses ----------------
  // dust turning slowly in the light under every lamp, brightest near the bulb (and dark when the bulb flickers out)
  const lampDust = (A, g, color, per) => {
    const by = WALL_H - (g.map.theme.tubes ? 0.5 : 0.95), lamps = g.items.filter((it) => it.ch === 'L').map((it) => ({ x: it.c * S, y: by, z: it.r * S, L: null }));
    if (!lamps.length) return;
    for (const L of g.lamps || []) { const m = lamps.find((o) => Math.hypot(o.x - L.l.position.x, o.z - L.l.position.z) < 0.8); if (m) m.L = L; }
    const n = Math.max(8, Math.round(lamps.length * per * many())), C = A.cloud(n, 0.055, { color });
    const home = new Uint16Array(n), bx = new Float32Array(n), by2 = new Float32Array(n), bz = new Float32Array(n), ph = new Float32Array(n * 3);
    const put = (i, top) => { const o = lamps[home[i]], a = rand(0, PI * 2), r = Math.sqrt(Math.random()) * 1.6; bx[i] = o.x + Math.cos(a) * r; bz[i] = o.z + Math.sin(a) * r; by2[i] = top ? o.y + rand(-0.1, 0.25) : rand(0.3, o.y + 0.2); };
    for (let i = 0; i < n; i++) { home[i] = i % lamps.length; put(i, false); ph[i * 3] = rand(0, 9); ph[i * 3 + 1] = rand(0.2, 0.6); ph[i * 3 + 2] = rand(0, 9); }
    A.every((dt, cam, t) => {
      const P = C.pos, K = C.col;
      for (let i = 0; i < n; i++) {
        const o = lamps[home[i]], j = i * 3, f = ph[j + 1];
        by2[i] -= dt * 0.025; if (by2[i] < 0.25) put(i, true); // settling, very slowly
        const x = bx[i] + Math.sin(t * f + ph[j]) * 0.3, y = by2[i] + Math.sin(t * f * 1.3 + ph[j + 2]) * 0.12, z = bz[i] + Math.cos(t * f * 0.9 + ph[j + 2]) * 0.3;
        P[j] = x; P[j + 1] = y; P[j + 2] = z;
        const d = Math.hypot(x - o.x, (y - o.y) * 0.6, z - o.z), lit = o.L ? (o.L.bulb.visible ? 1 : 0.05) : 1, b = clamp(1 - d / 2.2, 0, 1); K[j] = K[j + 1] = K[j + 2] = b * b * lit;
      }
      C.flush();
    });
  };
  // paper dropped across the floors (a few in little heaps), one draw call per kind
  const papers = (A, g, kinds, n) => {
    const fl = g.floors.filter((t) => g.clearance(t.c * S, t.r * S) > 0.35 && Math.hypot(t.c - g.start.c, t.r - g.start.r) > 1);
    if (!fl.length) return;
    for (const kind of kinds) {
      const list = [];
      for (let i = 0; i < Math.ceil((n * many()) / kinds.length); i++) {
        const t = pick(fl), x = t.c * S + rand(-0.75, 0.75), z = t.r * S + rand(-0.75, 0.75);
        list.push([x, z, rand(0, PI * 2), rand(0.92, 1.08), 0.006 + i * 0.0004]);
        if (Math.random() < 0.25) for (let k = 0; k < 2; k++) list.push([x + rand(-0.25, 0.25), z + rand(-0.25, 0.25), rand(0, PI * 2), rand(0.92, 1.08), 0.007 + i * 0.0004 + k * 0.001]);
      }
      A.flats(paperTex(kind), 0.22, 0.3, list);
    }
  };

  // ---------------- the maps ----------------
  const MAPS = {
    mansion(A, g) { // cobwebs in the corners of the ceilings, and dust in the lamplight
      const corners = [];
      for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
        if (!g.walk(c, r)) continue;
        for (const dx of [-1, 1]) for (const dz of [-1, 1]) if (solid(g, c + dx, r) && solid(g, c, r + dz)) corners.push({ x: c * S + (dx * S) / 2, z: r * S + (dz * S) / 2, dx, dz });
      }
      const P = [], U = [];
      for (const w of spread(corners.filter((q) => !g.town || !g.town.ceil || Math.abs(g.town.ceil(q.x - q.dx * 0.5, q.z - q.dz * 0.5) - WALL_H) < 0.05), SS.mobile ? 14 : 28, 2.2)) { // a triangle across the corner: along each wall under the ceiling, and down the edge
        const H = WALL_H - 0.006, e = 0.012, kx = w.x - w.dx * e, kz = w.z - w.dz * e;
        P.push(kx, H, kz - w.dz * rand(0.45, 1.0), kx - w.dx * rand(0.45, 1.0), H, kz, kx, H - rand(0.4, 0.9), kz);
        U.push(0, 1, 1, 1, 0.5, 0);
      }
      if (P.length) {
        const geo = A.keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.computeVertexNormals();
        A.add(new THREE.Mesh(geo, A.keep(new THREE.MeshStandardMaterial({ map: A.keep(webTex()), color: 0xd0d0c8, roughness: 1, transparent: true, depthWrite: false, side: THREE.DoubleSide }))));
      }
      lampDust(A, g, 0xffcf9a, 70);
    },

    school(A, g) { // homework everywhere, and the clocks
      papers(A, g, ['ruled', 'sheet', 'drawing', 'blood'], 48);
      const F = spread(faces(g), SS.mobile ? 4 : 6, 9);
      if (!F.length) return;
      const root = new THREE.Group(), dark = A.keep(SS.std(0x1a1a1c, null, 0.45)), faceM = A.keep(new THREE.MeshStandardMaterial({ map: A.keep(clockTex()), roughness: 0.2 })), red = A.keep(SS.std(0x9a1010, null, 0.4));
      const rim = A.keep(new THREE.TorusGeometry(0.19, 0.024, 8, 32)), disc = A.keep(new THREE.CircleGeometry(0.188, 32)), hourG = A.keep(new THREE.BoxGeometry(0.024, 0.1, 0.006).translate(0, 0.042, 0)), minG = A.keep(new THREE.BoxGeometry(0.015, 0.152, 0.006).translate(0, 0.066, 0)), capG = A.keep(new THREE.CylinderGeometry(0.013, 0.013, 0.012, 10).rotateX(PI / 2)), secG = A.keep(new THREE.BoxGeometry(0.0055, 0.17, 0.003).translate(0, 0.06, 0));
      const clocks = [];
      for (const f of F) {
        const yaw = Math.atan2(f.nx, f.nz), al = rand(-0.5, 0.5), x = f.x + f.nz * al, z = f.z - f.nx * al, y = rand(2.3, 2.45);
        const c = new THREE.Group(); c.position.set(x + f.nx * 0.03, y, z + f.nz * 0.03); c.rotation.y = yaw; root.add(c);
        const m = (geo, mat, dz) => { const o = new THREE.Mesh(geo, mat); o.position.z = dz; c.add(o); return o; };
        m(rim, dark, 0.012); m(disc, faceM, 0.004); m(hourG, dark, 0.01); m(minG, dark, 0.014); m(capG, dark, 0.02); // both hands straight up: midnight
        const sec = new THREE.Mesh(secG, red); sec.position.set(x + f.nx * 0.054, y, z + f.nz * 0.054); sec.rotation.set(0, yaw, 0, 'YXZ'); A.add(sec);
        clocks.push({ x, y, z, sec, yaw, last: -1 });
      }
      const held = new THREE.Group(); SS.mergeStatic(root, held); A.add(held); // (the frames, faces and stopped hands: two draw calls for all of them)
      A.every((dt, cam, t) => { // every second the second hand tries to move on, shivers, and falls back to twelve
        const s = Math.floor(t), u = t - s, a = u < 0.09 ? 1 : u < 0.2 ? 1 - (u - 0.09) / 0.11 : 0, j = u < 0.2 ? Math.sin(u * 160) * 0.12 : 0;
        for (const c of clocks) {
          c.sec.rotation.z = -(a + j) * (PI / 30);
          if (c.last !== s) { c.last = s; const d = Math.hypot(c.x - cam.x, c.z - cam.z), Au = SS.Audio; if (d < 8 && Au && Au.ctx) Au.clack(0, 0.05 * (1 - d / 8), Au.bus({ x: c.x, y: c.y, z: c.z }, 0.2), 4200); }
        }
      });
    },

    forest(A, g) { // fireflies, and mist lying low among the trees
      const open = g.floors.filter((t) => g.walk(t.c, t.r));
      if (open.length) {
        const n = Math.round(100 * many()), C = A.cloud(n, 0.24, { color: 0xd8ff70, glow: true }), v = new Float32Array(n * 2), ph = new Float32Array(n), per = new Float32Array(n);
        for (let i = 0; i < n; i++) { const t = pick(open); C.pos[i * 3] = t.c * S + rand(-0.9, 0.9); C.pos[i * 3 + 1] = rand(0.3, 2.2); C.pos[i * 3 + 2] = t.r * S + rand(-0.9, 0.9); ph[i] = rand(0, 10); per[i] = rand(2.4, 5.5); }
        A.every((dt, cam, t) => {
          const P = C.pos, K = C.col;
          for (let i = 0; i < n; i++) {
            const j = i * 3, k = i * 2;
            v[k] += (Math.random() - 0.5) * dt * 1.4; v[k + 1] += (Math.random() - 0.5) * dt * 1.4; // wander
            const sp = Math.hypot(v[k], v[k + 1]); if (sp > 0.3) { v[k] *= 0.3 / sp; v[k + 1] *= 0.3 / sp; }
            const x = P[j] + v[k] * dt, z = P[j + 2] + v[k + 1] * dt;
            if (g.wallAt(x, z)) { v[k] = -v[k]; v[k + 1] = -v[k + 1]; } else { P[j] = x; P[j + 2] = z; }
            P[j + 1] = clamp(P[j + 1] + Math.sin(t * 0.8 + ph[i]) * 0.15 * dt, 0.25, 2.6);
            const u = ((t + ph[i]) % per[i]) / per[i], b = u < 0.26 ? Math.sin((u / 0.26) * PI) : 0; // glow up and out, then dark a while
            K[j] = K[j + 1] = K[j + 2] = b * clamp(1.15 - Math.hypot(P[j] - cam.x, P[j + 2] - cam.z) / 30, 0, 1);
          }
          C.flush();
        });
      }
      // mist: soft banks lying on the ground, drifting; each thins away as you walk into it
      const mn = Math.round(44 * many()), M = A.cloud(mn, 4.2, { color: 0x34403d, map: A.keep(puffTex()) }), mx = new Float32Array(mn), mz = new Float32Array(mn), my = new Float32Array(mn), mph = new Float32Array(mn);
      for (let i = 0; i < mn; i++) { const t = pick(open.length ? open : g.floors); mx[i] = t.c * S + rand(-1, 1); mz[i] = t.r * S + rand(-1, 1); my[i] = rand(0.25, 0.7); mph[i] = rand(0, 9); }
      const W = g.cols * S, D = g.rows * S, MK = g.mode && g.mode.id === 'candle' ? 0.16 : 1; // (by candlelight nothing lights the mist)
      A.every((dt, cam, t) => {
        const P = M.pos, K = M.col;
        for (let i = 0; i < mn; i++) {
          mx[i] += dt * 0.12; mz[i] += dt * 0.05; if (mx[i] > W) mx[i] -= W + 2; if (mz[i] > D) mz[i] -= D + 2; // (round the woods and back in at the far side)
          const j = i * 3, x = mx[i] + Math.sin(t * 0.13 + mph[i]) * 0.8, z = mz[i] + Math.cos(t * 0.11 + mph[i]) * 0.8;
          P[j] = x; P[j + 1] = my[i]; P[j + 2] = z;
          const d = Math.hypot(x - cam.x, z - cam.z), b = clamp((d - 1.5) / 3, 0, 1) * clamp(1 - d / 26, 0, 1) * (0.75 + 0.25 * Math.sin(t * 0.3 + mph[i]));
          K[j] = K[j + 1] = K[j + 2] = b * MK;
        }
        M.flush();
      });
    },

    town(A, g) { // dead leaves: still, until the wind gusts and sends them skittering and tumbling down the street
      const out = g.floors.filter((t) => !g.isRoofed(t.c * S, t.r * S));
      if (!out.length) return;
      const n = Math.round(80 * many()), geo = A.keep(new THREE.PlaneGeometry(0.15, 0.15)), mat = A.keep(new THREE.MeshStandardMaterial({ map: A.keep(leafTex()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
      const im = new THREE.InstancedMesh(geo, mat, n), tint = [0x8a5a2a, 0x9a6a20, 0x6a4a28, 0xa87a3a, 0x5a3a1e, 0xb0582a, 0x7a6a3a], c3 = new THREE.Color();
      im.frustumCulled = false; im.receiveShadow = true;
      const L = [], cam0 = g.camera.position;
      const place = (lf, away) => { for (let k = 0; k < 12; k++) { const t = pick(out), x = t.c * S + rand(-0.9, 0.9), z = t.r * S + rand(-0.9, 0.9); if (!away || k === 11 || Math.hypot(x - cam0.x, z - cam0.z) > 16) { lf.x = x; lf.z = z; lf.y = 0.012; lf.vy = 0; lf.rx = 0; lf.rz = 0; return; } } };
      for (let i = 0; i < n; i++) { const lf = { x: 0, y: 0.012, z: 0, vx: 0, vz: 0, vy: 0, yaw: rand(0, PI * 2), rx: 0, rz: 0, w: rand(0.6, 1.4) }; place(lf, false); L.push(lf); c3.setHex(pick(tint)); im.setColorAt(i, c3); }
      A.add(im);
      let wind = rand(0, PI * 2), gust = 0.1, gustT = rand(3, 7), blowing = 0;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p3 = new V3(), one = new V3(1, 1, 1);
      A.every((dt, cam) => {
        gustT -= dt;
        if (gustT <= 0) { blowing = rand(2, 4.5); gustT = rand(7, 15); wind += rand(-0.7, 0.7); puff(A, { x: cam.x + Math.sin(wind) * -8, y: 1.5, z: cam.z + Math.cos(wind) * -8 }, 0.05, 300, 900, blowing + 1); for (let k = 0; k < 4; k++) place(pick(L), true); }
        if (blowing > 0) blowing -= dt;
        gust += ((blowing > 0 ? 1 : 0.06) - gust) * Math.min(1, dt * 1.5);
        const wx = Math.sin(wind), wz = Math.cos(wind);
        for (let i = 0; i < n; i++) {
          const lf = L[i], air = lf.y > 0.013, push = gust * lf.w * 2.8;
          lf.vx += (wx * push - lf.vx) * Math.min(1, dt * (air ? 2.5 : 3.5)) + (Math.random() - 0.5) * gust * 3 * dt; lf.vz += (wz * push - lf.vz) * Math.min(1, dt * (air ? 2.5 : 3.5)) + (Math.random() - 0.5) * gust * 3 * dt;
          if (!air && push < 0.9) { lf.vx *= Math.max(0, 1 - dt * 8); lf.vz *= Math.max(0, 1 - dt * 8); } // too little wind to move it
          if (!air && push > 1.2 && Math.random() < dt * 1.5 * gust) lf.vy = rand(0.6, 1.8); // a hop
          const nx = lf.x + lf.vx * dt, nz = lf.z + lf.vz * dt;
          if (g.wallAt(nx, nz) || g.isRoofed(nx, nz)) { lf.vx *= -0.3; lf.vz *= -0.3; } else { lf.x = nx; lf.z = nz; } // (they pile up against the walls)
          lf.vy = Math.max(-0.9, lf.vy - 3.2 * dt); lf.y += lf.vy * dt; if (lf.y <= 0.012) { lf.y = 0.012; lf.vy = 0; }
          const sp = Math.hypot(lf.vx, lf.vz);
          if (sp > 0.05) { lf.rx += sp * dt * (air ? 9 : 3) * lf.w; lf.yaw += sp * dt * 1.5 * (lf.w - 1); }
          if (lf.y <= 0.012) { lf.rx = Math.round(lf.rx / PI) * PI; lf.rz = 0; } // landed flat, one face or the other
          e.set(-PI / 2 + lf.rx, lf.yaw, lf.rz); q.setFromEuler(e); m4.compose(p3.set(lf.x, lf.y + (lf.y > 0.013 ? 0.05 : 0), lf.z), q, one); im.setMatrixAt(i, m4);
        }
        im.instanceMatrix.needsUpdate = true;
      });
    },

    sakura(A, g) { // dragonflies darting low over the pond and the paths; now and then a whirl of petals
      const open = g.floors.filter((t) => !g.isRoofed(t.c * S, t.r * S)), water = tilesOf(g, 'w');
      if (!open.length) return;
      const n = SS.mobile ? 4 : 8, bodyM = A.keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.5 })), wingM = A.keep(new THREE.MeshStandardMaterial({ color: 0xe0f0ff, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
      const bodies = new THREE.InstancedMesh(A.keep(new THREE.CylinderGeometry(0.011, 0.0035, 0.1, 6).rotateX(PI / 2)), bodyM, n), wings = new THREE.InstancedMesh(A.keep(new THREE.PlaneGeometry(0.07, 0.017).rotateX(-PI / 2).translate(0.036, 0, 0)), wingM, n * 4);
      bodies.frustumCulled = wings.frustumCulled = false; const c3 = new THREE.Color();
      const F = [];
      for (let i = 0; i < n; i++) {
        const h = i < n / 2 && water.length ? pick(water) : pick(open), hx = h.c * S, hz = h.r * S;
        F.push({ hx, hz, x: hx, y: rand(0.6, 1.3), z: hz, tx: hx, ty: 1, tz: hz, wait: rand(0, 2), yaw: rand(0, PI * 2) });
        bodies.setColorAt(i, c3.setHex(pick([0x1a8a8a, 0xb02a1a, 0x2a4ab0, 0x3a8a2a, 0x1a6aa0])));
      }
      A.add(bodies); A.add(wings);
      const mB = new THREE.Matrix4(), mL = new THREE.Matrix4(), mW = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new V3(), one = new V3(1, 1, 1), s3 = new V3();
      // petals: lying unseen until a gust spins them up
      const pn = Math.round(80 * many()), PC = A.cloud(pn, 0.075, { map: A.keep(petalTex()), normal: true }), st = new Float32Array(pn * 4);
      for (let i = 0; i < pn; i++) PC.pos[i * 3 + 1] = -60;
      PC.flush();
      let whirlT = rand(8, 16), wh = null;
      A.every((dt, cam, t) => {
        for (let i = 0; i < n; i++) {
          const d = F[i];
          if (d.wait > 0) { d.wait -= dt; d.x += Math.sin(t * 9 + i) * 0.04 * dt; d.y += Math.sin(t * 7 + i * 2) * 0.05 * dt; } // hovering
          else {
            const dx = d.tx - d.x, dy = d.ty - d.y, dz = d.tz - d.z, dd = Math.hypot(dx, dy, dz), st2 = Math.min(dd, 5.5 * dt);
            if (dd < 0.03) { d.wait = rand(0.4, 2.4); const a = rand(0, PI * 2), r = rand(0.5, 2.6); d.tx = d.hx + Math.cos(a) * r; d.tz = d.hz + Math.sin(a) * r; d.ty = rand(0.45, 1.5); }
            else { d.x += (dx / dd) * st2; d.y += (dy / dd) * st2; d.z += (dz / dd) * st2; d.yaw = Math.atan2(dx, dz); }
          }
          e.set(0, d.yaw, 0); q.setFromEuler(e); mB.compose(p3.set(d.x, d.y, d.z), q, one); bodies.setMatrixAt(i, mB);
          const flap = Math.sin(t * 61 + i * 1.7) * 0.4;
          for (let k = 0; k < 4; k++) {
            const side = k & 1 ? -1 : 1, front = k < 2;
            e.set(0, side * (front ? 0.12 : -0.1), side * flap * (front ? 1 : -1)); q.setFromEuler(e); mL.compose(p3.set(0, 0.006, front ? 0.022 : 0.002), q, s3.set(side, 1, 1));
            mW.multiplyMatrices(mB, mL); wings.setMatrixAt(i * 4 + k, mW);
          }
        }
        bodies.instanceMatrix.needsUpdate = true; wings.instanceMatrix.needsUpdate = true;
        // the whirl
        whirlT -= dt;
        if (!wh && whirlT <= 0) {
          const near = open.filter((o) => { const dd = Math.hypot(o.c * S - cam.x, o.r * S - cam.z); return dd > 5 && dd < 16; });
          if (!near.length) whirlT = 4;
          else {
            const o = pick(near); wh = { x: o.c * S, z: o.r * S, t: 0, life: rand(4.5, 6) };
            for (let i = 0; i < pn; i++) { st[i * 4] = rand(0, PI * 2); st[i * 4 + 1] = rand(0.25, 1.7); st[i * 4 + 2] = 0.02; st[i * 4 + 3] = rand(2.4, 4.4); }
            puff(A, { x: wh.x, y: 1, z: wh.z }, 0.06, 240, 820, wh.life);
          }
        }
        if (wh) {
          wh.t += dt; const k = wh.t / wh.life, P = PC.pos;
          for (let i = 0; i < pn; i++) {
            const j = i * 4; st[j] += st[j + 3] * dt * (1 - k * 0.5);
            if (k < 0.65) { st[j + 1] *= 1 - dt * 0.12; st[j + 2] += dt * (1.6 - k) * (0.5 + (i % 7) * 0.12); } else { st[j + 1] += dt * 0.5; st[j + 2] = Math.max(0.02, st[j + 2] - dt * 0.55); } // up, then it lets go and they drift down
            P[i * 3] = wh.x + Math.cos(st[j]) * st[j + 1]; P[i * 3 + 1] = st[j + 2]; P[i * 3 + 2] = wh.z + Math.sin(st[j]) * st[j + 1];
          }
          PC.mat.opacity = k > 1 ? Math.max(0, 1 - (wh.t - wh.life) / 2) : 1;
          if (wh.t > wh.life + 2) { wh = null; whirlT = rand(14, 26); for (let i = 0; i < pn; i++) P[i * 3 + 1] = -60; PC.mat.opacity = 1; }
          PC.flush();
        }
      });
    },

    abattoir(A, g) { // blood dripping from the ceiling; flies over what was dragged away
      const top = (d) => (g.town && g.town.ceil ? g.town.ceil(d.x, d.z) : WALL_H), fl = g.floors.filter((t) => Math.hypot(t.c - g.start.c, t.r - g.start.r) > 3 && g.clearance(t.c * S, t.r * S) > 0.45).map((t) => ({ x: t.c * S + rand(-0.6, 0.6), z: t.r * S + rand(-0.6, 0.6) }));
      const drips = spread(fl.filter((d) => (d.h = top(d)) < 20), SS.mobile ? 9 : 18, 4), swarms = spread(fl, SS.mobile ? 3 : 6, 7);
      A.stains('pool', drips.map((d) => [d.x, 0, d.z, rand(0.45, 0.8), rand(0, 6.28), false]).concat(swarms.map((s) => [s.x, 0, s.z, rand(1.3, 1.9), rand(0, 6.28), false])));
      A.stains('splat1', drips.map((d) => [d.x, d.h, d.z, rand(0.5, 0.9), rand(0, 6.28), true]));
      if (drips.length) {
        const C = A.cloud(drips.length * 5, 0.035, { color: 0x7a0606, normal: true });
        for (const d of drips) { d.fall = Math.sqrt(d.h / 4.9); d.per = d.fall + rand(0.3, 2); d.t = rand(0, d.per); d.sp = 9; d.a = rand(0, 6.28); }
        A.every((dt, cam) => {
          const P = C.pos;
          for (let i = 0; i < drips.length; i++) {
            const d = drips[i], j = i * 15, hang = d.per - d.fall; d.t += dt; d.sp += dt;
            let y = d.h - 0.03; if (d.t > hang) y -= 4.9 * (d.t - hang) * (d.t - hang); // swells on the ceiling, lets go, falls
            if (y <= 0.01) { // it lands: a tiny splash, and a plip you can hear close by
              y = d.h - 0.03; d.t = 0; d.per = d.fall + rand(0.3, 2); d.sp = 0; d.a = rand(0, 6.28);
              const dd = Math.hypot(d.x - cam.x, d.z - cam.z), Au = SS.Audio; if (dd < 7 && Au && Au.ctx) Au.clink(0, 0.05 * (1 - dd / 7), Au.bus({ x: d.x, y: 0, z: d.z }, 0.3), rand(1100, 1700), 0.05, [1, 1.52]);
            }
            P[j] = d.x; P[j + 1] = y; P[j + 2] = d.z;
            for (let k = 1; k <= 4; k++) { const a = d.a + k * 1.57, r = d.sp * 0.9, on = d.sp < 0.28; P[j + k * 3] = d.x + Math.cos(a) * r; P[j + k * 3 + 1] = on ? 0.012 + Math.sin((d.sp / 0.28) * PI) * 0.07 : -20; P[j + k * 3 + 2] = d.z + Math.sin(a) * r; }
          }
          C.flush();
        });
      }
      if (swarms.length) {
        const per = SS.mobile ? 10 : 16, n = swarms.length * per, F = A.cloud(n, 0.022, { color: 0x080806, normal: true }), ph = new Float32Array(n * 4);
        for (let i = 0; i < n * 4; i++) ph[i] = rand(0, 9);
        for (const s of swarms) s.buzz = rand(0, 2);
        A.every((dt, cam, t) => {
          const P = F.pos;
          for (let i = 0; i < n; i++) {
            const s = swarms[(i / per) | 0], j = i * 4, f = 1 + (i % 5) * 0.35;
            P[i * 3] = s.x + Math.sin(t * 2.3 * f + ph[j]) * 0.45 + Math.sin(t * 7.1 + ph[j + 1]) * 0.08;
            P[i * 3 + 1] = 0.45 + Math.sin(t * 1.7 * f + ph[j + 2]) * 0.3 + Math.sin(t * 9.3 + ph[j + 3]) * 0.05;
            P[i * 3 + 2] = s.z + Math.cos(t * 2.0 * f + ph[j + 1]) * 0.45 + Math.cos(t * 6.7 + ph[j]) * 0.08;
          }
          F.flush();
          for (const s of swarms) { s.buzz -= dt; const dd = Math.hypot(s.x - cam.x, s.z - cam.z), Au = SS.Audio; if (s.buzz <= 0) { s.buzz = rand(1.1, 2); if (dd < 4.5 && Au && Au.ctx) Au.burst(0, rand(0.7, 1.2), 0.035 * (1 - dd / 4.5), Au.bus({ x: s.x, y: 0.5, z: s.z }, 0.1), { type: 'bandpass', f0: rand(200, 260), f1: rand(220, 300), q: 9, atk: 0.15 }); } }
        });
      }
    },

    asylum(A, g) { // patient files dropped on every floor, dust under the tubes
      papers(A, g, ['file', 'chart', 'chart'], 36);
      lampDust(A, g, 0xd8eaff, 46);
    },

    hellmouth(A, g) { // the damned rising out of the lava as pale wisps, and going out
      const lava = tilesOf(g, 'w');
      if (!lava.length) return;
      const n = Math.round(36 * many()), C = A.cloud(n, 0.55, { color: 0xffdcc4 }), age = new Float32Array(n), life = new Float32Array(n), ph = new Float32Array(n), bx = new Float32Array(n), bz = new Float32Array(n), up = new Float32Array(n);
      const spawn = (i, cam) => {
        let t = pick(lava); for (let k = 0; k < 8 && Math.hypot(t.x - cam.x, t.z - cam.z) > 30; k++) t = pick(lava);
        bx[i] = t.x + rand(-0.9, 0.9); bz[i] = t.z + rand(-0.9, 0.9); age[i] = 0; life[i] = rand(4, 7.5); ph[i] = rand(0, 6.28); up[i] = rand(0.45, 0.95);
      };
      for (let i = 0; i < n; i++) { spawn(i, g.camera.position); age[i] = rand(0, life[i]); }
      A.every((dt, cam, t) => {
        const P = C.pos, K = C.col;
        for (let i = 0; i < n; i++) {
          age[i] += dt; if (age[i] >= life[i]) spawn(i, cam);
          const k = age[i] / life[i], j = i * 3;
          P[j] = bx[i] + Math.sin(t * 1.3 + ph[i]) * 0.4 * k; P[j + 1] = 0.25 + age[i] * up[i]; P[j + 2] = bz[i] + Math.cos(t * 1.1 + ph[i]) * 0.4 * k;
          const b = Math.pow(Math.sin(PI * k), 1.5) * 0.75; K[j] = b; K[j + 1] = b * 0.9; K[j + 2] = b * 0.84;
        }
        C.flush();
      });
    },

    ravenmoor(A, g) { // steam out of the manholes, into the rain
      const street = g.floors.filter((t) => g.tile(t.c, t.r) === '=' && !g.isRoofed(t.c * S, t.r * S) && g.clearance(t.c * S, t.r * S) > 0.8).map((t) => ({ x: t.c * S + rand(-0.4, 0.4), z: t.r * S + rand(-0.4, 0.4) }));
      const vents = spread(street, SS.mobile ? 5 : 8, 12);
      if (!vents.length) return;
      A.flats(holeTex(), 1.0, 1.0, vents.map((v) => [v.x, v.z, rand(0, 6.28), 1, 0.008]), { rough: 0.5, metal: 0.45 });
      const per = SS.mobile ? 7 : 13, n = vents.length * per, C = A.cloud(n, 1.2, { color: 0x6e747c, map: A.keep(puffTex()) }), age = new Float32Array(n), life = new Float32Array(n), ox = new Float32Array(n), oz = new Float32Array(n), rise = new Float32Array(n);
      const spawn = (i) => { age[i] = 0; life[i] = rand(2.6, 4.4); ox[i] = rand(-0.3, 0.3); oz[i] = rand(-0.3, 0.3); rise[i] = rand(0.4, 0.7); };
      for (let i = 0; i < n; i++) { spawn(i); age[i] = rand(0, life[i]); }
      A.every((dt) => {
        const P = C.pos, K = C.col;
        for (let i = 0; i < n; i++) {
          age[i] += dt; if (age[i] >= life[i]) spawn(i);
          const v = vents[(i / per) | 0], a = age[i], k = a / life[i], j = i * 3;
          P[j] = v.x + ox[i] * (1 + a) + a * 0.22; P[j + 1] = 0.15 + a * rise[i]; P[j + 2] = v.z + oz[i] * (1 + a) + a * 0.08;
          const b = (k < 0.15 ? k / 0.15 : 1) * Math.pow(1 - k, 1.3) * 0.5; K[j] = K[j + 1] = K[j + 2] = b;
        }
        C.flush();
      });
    },

    nattmark(A, g) { // moths round the street lamps that still work (and dark when one flickers out)
      const lamps = ((g.town && g.town.lamps) || []).filter((L) => !L.dead && (L.kind === 'sodium' || L.kind === 'wall' || L.kind === 'flood'));
      if (!lamps.length) return;
      const per = SS.mobile ? 3 : 6, n = lamps.length * per, C = A.cloud(n, 0.04, { color: 0xffe6c0 }), ang = new Float32Array(n), w = new Float32Array(n), rad = new Float32Array(n), ph = new Float32Array(n);
      for (let i = 0; i < n; i++) { ang[i] = rand(0, PI * 2); w[i] = rand(2.5, 6) * (Math.random() < 0.5 ? -1 : 1); rad[i] = rand(0.2, lamps[(i / per) | 0].kind === 'wall' ? 0.35 : 0.6); ph[i] = rand(0, 9); }
      A.every((dt, cam, t) => {
        const P = C.pos, K = C.col;
        for (let i = 0; i < n; i++) {
          const L = lamps[(i / per) | 0], j = i * 3;
          ang[i] += w[i] * dt; if (Math.random() < dt * 0.5) w[i] = -w[i] * rand(0.8, 1.2); // they turn back without warning
          const r = rad[i] * (0.75 + 0.25 * Math.sin(t * 3.1 + ph[i])) * (Math.sin(t * 0.7 + ph[i] * 3) > 0.94 ? 0.25 : 1); // and now and then one hits the glass
          P[j] = L.pos.x + Math.cos(ang[i]) * r; P[j + 1] = L.pos.y + 0.05 + Math.sin(t * 2.3 + ph[i]) * 0.22; P[j + 2] = L.pos.z + Math.sin(ang[i]) * r;
          const b = clamp(L.k === undefined ? 1 : L.k, 0, 1) * 0.9; K[j] = K[j + 1] = K[j + 2] = b;
        }
        C.flush();
      });
    },

    kaltenberg(A, g) { // everybody's footprints, from their own front doors to the church door. None come back.
      const cols = g.cols, rows = g.rows, inside = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && g.interior[r * cols + c] === 1;
      const out = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && g.walk(c, r) && !inside(c, r);
      const pews = tilesOf(g, 'l'); if (!pews.length) return;
      const pc = pews.reduce((s, p) => s + p.c, 0) / pews.length, pr = pews.reduce((s, p) => s + p.r, 0) / pews.length;
      let door = null; // the way in closest to the pews
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (inside(c, r) && g.walk(c, r)) for (const [dc, dr] of DIR4) if (out(c + dc, r + dr)) { const d = Math.hypot(c - pc, r - pr); if (!door || d < door.d) door = { c, r, oc: c + dc, or: r + dr, dc: -dc, dr: -dr, d }; }
      if (!door) return;
      const N = rows * cols, dist = new Int32Array(N).fill(-1), next = new Int32Array(N).fill(-1), q = [door.or * cols + door.oc]; dist[q[0]] = 0;
      for (let h = 0; h < q.length; h++) { const i = q[h], c = i % cols, r = (i / cols) | 0; for (const [dc, dr] of DIR4) { const nc = c + dc, nr = r + dr; if (!out(nc, nr)) continue; const j = nr * cols + nc; if (dist[j] >= 0) continue; dist[j] = dist[i] + 1; next[j] = i; q.push(j); } }
      const homes = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { // the outside of every other front door
        const i = r * cols + c; if (!out(c, r) || dist[i] < 7) continue;
        if (DIR4.some(([dc, dr]) => inside(c + dc, r + dr) && g.walk(c + dc, r + dr) && !(c + dc === door.c && r + dr === door.r))) homes.push({ c, r, x: c * S, z: r * S });
      }
      const from = spread(homes, SS.mobile ? 7 : 12, 6);
      const prints = [];
      for (const h of from) {
        let pts = [], i = h.r * cols + h.c; const side = rand(-0.5, 0.5);
        while (i >= 0) { pts.push([(i % cols) * S, ((i / cols) | 0) * S]); if (dist[i] === 0) break; i = next[i]; }
        pts.push([door.oc * S + door.dc * 0.75, door.or * S + door.dr * 0.75]); // up to the step
        for (let k = 0; k < 2; k++) { const sm = [pts[0]]; for (let a = 0; a < pts.length - 1; a++) { const p = pts[a], b = pts[a + 1]; sm.push([p[0] * 0.75 + b[0] * 0.25, p[1] * 0.75 + b[1] * 0.25], [p[0] * 0.25 + b[0] * 0.75, p[1] * 0.25 + b[1] * 0.75]); } sm.push(pts[pts.length - 1]); pts = sm; } // rounded corners
        let left = Math.random() < 0.5, carry = 0;
        for (let a = 0; a < pts.length - 1; a++) {
          const [x0, z0] = pts[a], [x1, z1] = pts[a + 1], len = Math.hypot(x1 - x0, z1 - z0); if (len < 1e-4) continue;
          const dx = (x1 - x0) / len, dz = (z1 - z0) / len, near = Math.hypot(x1 - door.oc * S, z1 - door.or * S) < 3, off = near ? side * 0.3 : side; // (they all crowd in at the door)
          for (let s = carry; s < len; s += 0.37) {
            const f = left ? -1 : 1, x = x0 + dx * s - dz * (off + f * 0.1), z = z0 + dz * s + dx * (off + f * 0.1);
            if (g.clearance(x, z) > 0.1) prints.push([x, z, Math.atan2(-dx, -dz) + rand(-0.1, 0.1) + f * 0.06, rand(0.95, 1.08), 0.008 + (prints.length % 40) * 0.0002, left]);
            left = !left; carry = s + 0.37 - len;
          }
        }
      }
      A.flats(printTex(), 0.12, 0.28, prints, { soft: 0.62, rough: 1 });
    },
  };

  SS.Ambience = Ambience;
})(window.SS);
