// DEAD HOURS — "Hadal Station": a research station bolted to the floor of a trench, eleven kilometres down, and flooding.
// Its wall and floor textures, all of its set dressing, what is out there past the glass, and everything that moves in
// the water. Static props are merged per material at the end; what moves (the bodies on their cables, the dead in the
// moon pool, the thing outside the window) is merged per body and moved whole. No light is ever added mid-match: the red
// emergency tubes are built with the map, everything else that glows is an unlit material.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, S = 2, WALL_H = 3.2, PI = Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const many = () => (SS.mobile ? 0.5 : (SS.qual && SS.qual().crowd) || 1);
  const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // ---------------- painting ----------------
  const noise = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const blood = (x, cx, cy, r, drips = 0) => {
    x.fillStyle = 'rgba(92,4,6,0.92)'; x.beginPath();
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * PI * 2, rr = r * rand(0.5, 1.1); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.fill();
    for (let k = 0; k < 10; k++) { const a = rand(0, 7), d = r * rand(1, 2), s = r * rand(0.05, 0.18) + 1; x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(80,3,4,0.9)'; x.lineCap = 'round';
    for (let k = 0; k < drips; k++) { const dx = cx + rand(-r, r) * 0.8, l = r * rand(1.2, 4); x.lineWidth = rand(1.5, 4); x.beginPath(); x.moveTo(dx, cy); x.lineTo(dx, cy + l); x.stroke(); x.beginPath(); x.arc(dx, cy + l, x.lineWidth * 0.7, 0, 7); x.fill(); }
  };
  const hand = (x, cx, cy, s, rot, col = 'rgba(110,4,6,0.85)') => {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = col;
    x.beginPath(); x.ellipse(0, s * 0.25, s * 0.3, s * 0.34, 0, 0, 7); x.fill();
    [[-0.26, -0.2, 0.25], [-0.09, -0.32, 0.07], [0.09, -0.3, -0.05], [0.24, -0.18, -0.25], [0.42, 0.18, -0.9]].forEach(([dx, dy, r]) => { x.beginPath(); x.ellipse(dx * s, dy * s, s * 0.07, s * 0.2, r, 0, 7); x.fill(); });
    x.restore();
  };
  const smear = (x, x0, y0, len, w, ang) => { x.save(); x.translate(x0, y0); x.rotate(ang); for (let i = 0; i < 6; i++) { x.strokeStyle = `rgba(${rand(60, 100) | 0},0,0,${rand(0.3, 0.7)})`; x.lineWidth = rand(2, w); x.beginPath(); x.moveTo(0, rand(-w, w)); x.bezierCurveTo(len * 0.3, rand(-w, w), len * 0.6, rand(-w, w), len, rand(-w, w) * 0.4); x.stroke(); } x.restore(); };
  // words smeared on a wall with a finger: every letter its own, crooked, some still running
  const words = (x, text, cx, cy, size, rot) => {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.font = `bold ${size}px "Courier New", monospace`; x.textBaseline = 'middle';
    let px = -x.measureText(text).width / 2;
    for (const ch of text) {
      const w = x.measureText(ch).width; x.save(); x.translate(px + w / 2, rand(-1.5, 1.5)); x.rotate(rand(-0.14, 0.14));
      x.fillStyle = `rgba(${rand(90, 130) | 0},4,6,0.92)`; x.fillText(ch, -w / 2, 0);
      if (ch !== ' ' && Math.random() < 0.35) x.fillRect(rand(-w / 3, w / 3), size * 0.3, rand(1, 2.4), rand(6, size * 1.6));
      x.restore(); px += w * rand(0.92, 1.1);
    }
    x.restore();
  };
  const rivet = (x, cx, cy) => { x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(cx + 0.6, cy + 0.6, 2.1, 0, 7); x.fill(); x.fillStyle = '#4a5a5c'; x.beginPath(); x.arc(cx, cy, 1.8, 0, 7); x.fill(); x.fillStyle = 'rgba(200,230,230,0.35)'; x.beginPath(); x.arc(cx - 0.5, cy - 0.6, 0.7, 0, 7); x.fill(); };
  const SCRAWL = ['IT HEARS THE PUMPS', 'DONT LOOK OUT THE GLASS', 'IT KNOCKS BACK', 'NO ONE IS COMING', '11 034 M', 'WE WOKE IT', 'DONT OPEN THE MOON POOL', 'IT WEARS THEM', 'THEY STILL BREATHE WATER', 'THE EYE IS OPEN'];

  // ======================= walls and floors =======================
  SS.WALL_STYLES = SS.WALL_STYLES || {};
  SS.FLOOR_STYLES = SS.FLOOR_STYLES || {};
  // riveted steel bulkhead plates: rust weeping from every rivet, a tide line where the water stood, weed and barnacles
  // under it. Variant 1 is covered in blood and handprints, variant 2 has something written on it.
  SS.WALL_STYLES.hadal = (v) => SS.surf('metal', 256, 256, (x, s) => {
    x.fillStyle = '#121a1c'; x.fillRect(0, 0, s, s);
    const rows = [0, 0.34, 0.7, 1].map((f) => f * s);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const x0 = c * 128 + 3, y0 = rows[r] + 3, w = 122, h = rows[r + 1] - rows[r] - 6, k = rand(0.85, 1.1);
      x.fillStyle = `rgb(${36 * k | 0},${50 * k | 0},${54 * k | 0})`; x.fillRect(x0, y0, w, h);
      const gr = x.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, 'rgba(255,255,255,0.07)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)'); x.fillStyle = gr; x.fillRect(x0, y0, w, h);
      x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(x0, y0 + h - 2, w, 2); x.fillRect(x0 + w - 2, y0, 2, h);
      x.fillStyle = 'rgba(180,220,220,0.12)'; x.fillRect(x0, y0, w, 1.5); x.fillRect(x0, y0, 1.5, h);
      for (let i = 6; i < w; i += 12) for (const yy of [y0 + 5, y0 + h - 5]) rivet(x, x0 + i, yy);
      for (let i = 14; i < h - 8; i += 12) for (const xx of [x0 + 5, x0 + w - 5]) rivet(x, xx, y0 + i);
    }
    for (let i = 0; i < 16; i++) { const rx = rand(0, s), ry = rand(0, s * 0.8), l = rand(20, 90), gr = x.createLinearGradient(0, ry, 0, ry + l); gr.addColorStop(0, 'rgba(120,58,22,0.6)'); gr.addColorStop(1, 'rgba(120,58,22,0)'); x.fillStyle = gr; x.fillRect(rx, ry, rand(2, 5), l); }
    const tide = s * rand(0.6, 0.68);
    const sg = x.createLinearGradient(0, tide, 0, s); sg.addColorStop(0, 'rgba(18,48,32,0.35)'); sg.addColorStop(1, 'rgba(8,26,18,0.88)'); x.fillStyle = sg; x.fillRect(0, tide, s, s - tide);
    x.strokeStyle = 'rgba(150,170,140,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, tide); for (let i = 0; i <= s; i += 8) x.lineTo(i, tide + rand(-2, 2)); x.stroke();
    for (let i = 0; i < 40; i++) blot(x, rand(0, s), rand(tide, s), rand(3, 12), pick(['40,80,50', '30,60,40', '70,90,60']), 0.5);
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${rand(170, 200) | 0},${rand(170, 195) | 0},160,0.5)`; x.beginPath(); x.arc(rand(0, s), rand(tide + 8, s), rand(1, 2.6), 0, 7); x.fill(); } // barnacles
    for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(200,240,240,0.08)'; x.fillRect(rand(0, s), rand(0, s * 0.5), 1, rand(30, 140)); } // condensation running down
    if (v === 1) {
      for (let i = 0; i < 4; i++) blood(x, rand(20, s - 20), rand(s * 0.25, s * 0.75), rand(8, 22), 6);
      for (let i = 0; i < 4; i++) hand(x, rand(30, s - 30), rand(s * 0.3, s * 0.7), rand(24, 34), rand(-0.6, 0.6));
      smear(x, rand(0, s * 0.3), rand(s * 0.45, s * 0.8), rand(90, 170), 10, rand(-0.5, 0.5));
    } else if (v === 2) {
      words(x, pick(SCRAWL), s / 2, rand(s * 0.3, s * 0.5), 17, rand(-0.12, 0.12));
      if (Math.random() < 0.5) { x.strokeStyle = 'rgba(100,4,6,0.85)'; x.lineWidth = 2; for (let i = 0; i < 4 + rand(0, 6); i++) { const tx = 40 + i * 8; x.beginPath(); x.moveTo(tx, s * 0.62); x.lineTo(tx + rand(-2, 2), s * 0.62 + 22); x.stroke(); } x.beginPath(); x.moveTo(34, s * 0.62 + 16); x.lineTo(40 + 4 * 8, s * 0.62 + 4); x.stroke(); } // tally marks
      blood(x, rand(20, s - 20), rand(s * 0.6, s * 0.85), rand(6, 12), 4);
    } else if (Math.random() < 0.5) blood(x, rand(20, s - 20), rand(s * 0.4, s * 0.8), rand(5, 12), 3);
    const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,10,8,0.5)'); x.fillStyle = g; x.fillRect(0, 0, s, s);
    noise(x, s, s, 1600, 0.1);
  });
  // wet diamond-tread deck plate: seams and bolts, silt washed into the corners, rust, and what was dragged across it
  SS.FLOOR_STYLES.hadal = () => SS.surf('metal', 256, 256, (x, s) => {
    x.fillStyle = '#222c2e'; x.fillRect(0, 0, s, s);
    for (let y = 4, r = 0; y < s; y += 10, r++) for (let i = (r % 2) * 8; i < s + 8; i += 16) {
      x.save(); x.translate(i, y); x.rotate(r % 2 ? 0.6 : -0.6); x.fillStyle = 'rgba(150,180,180,0.16)'; x.fillRect(-5, -1, 10, 2); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(-5, 1, 10, 1.2); x.restore();
    }
    x.fillStyle = 'rgba(0,0,0,0.7)'; for (const p of [0, 128]) { x.fillRect(p, 0, 2, s); x.fillRect(0, p, s, 2); }
    for (const a of [8, 120, 136, 248]) for (const b of [8, 120, 136, 248]) rivet(x, a, b);
    for (let i = 0; i < 12; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), '4,14,16', 0.65);       // standing water
    for (let i = 0; i < 8; i++) blot(x, rand(0, s), rand(0, s), rand(14, 40), '70,80,62', 0.3);        // silt
    for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(8, 26), '110,54,20', 0.4);        // rust
    for (let i = 0; i < 3; i++) smear(x, rand(0, s), rand(0, s), rand(80, 160), 9, rand(0, 6));
    for (let i = 0; i < 2; i++) blood(x, rand(0, s), rand(0, s), rand(8, 18), 0);
    noise(x, s, s, 2400, 0.12);
  });

  // ---------------- textures for the props ----------------
  const TX = {};
  const tex = (k, w, h, f) => TX[k] || (TX[k] = SS.tex(w, h, f));
  const glassTex = (bloody, holed) => SS.tex(256, 256, (x, s) => {
    x.fillStyle = 'rgba(150,215,215,0.1)'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 14; i++) blot(x, rand(0, s), rand(0, s), rand(16, 60), '210,240,235', 0.08); // smears and salt
    for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(210,240,240,0.1)'; x.fillRect(rand(0, s), rand(0, s * 0.6), 1, rand(20, 120)); }
    const crack = (cx, cy, n, len, rings) => {
      x.strokeStyle = 'rgba(235,250,250,0.75)'; x.lineWidth = 1;
      for (let i = 0; i < n; i++) { let px = cx, py = cy; const a = (i / n) * PI * 2 + rand(-0.2, 0.2); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += Math.cos(a + rand(-0.35, 0.35)) * len / 6; py += Math.sin(a + rand(-0.35, 0.35)) * len / 6; x.lineTo(px, py); } x.stroke(); }
      for (let k = 1; k <= rings; k++) { x.beginPath(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * PI * 2, rr = len * k * 0.22 * rand(0.85, 1.15); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.stroke(); }
    };
    if (holed) { crack(s / 2, s * 0.42, 16, 120, 2); x.fillStyle = 'rgba(0,0,0,0)'; x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI * 2, rr = rand(12, 24); x.lineTo(s / 2 + Math.cos(a) * rr, s * 0.42 + Math.sin(a) * rr); } x.fill(); x.restore(); }
    else if (Math.random() < 0.4) crack(rand(40, s - 40), rand(40, s - 40), 5, rand(50, 110), 0);
    if (bloody) {
      for (let i = 0; i < 5; i++) hand(x, rand(40, s - 40), rand(60, s - 60), rand(26, 38), rand(-0.6, 0.6));
      for (let i = 0; i < 2; i++) smear(x, rand(10, s * 0.5), rand(s * 0.3, s * 0.8), rand(80, 160), 9, rand(1.2, 1.9));
      blood(x, rand(40, s - 40), rand(40, s * 0.6), rand(10, 18), 7);
    }
  });
  const fleshTex = () => tex('flesh', 128, 128, (x, s) => {
    x.fillStyle = '#5a1e24'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 18; i++) blot(x, rand(0, s), rand(0, s), rand(8, 26), pick(['140,40,50', '90,20,30', '170,90,90', '60,70,60']), 0.55);
    x.strokeStyle = 'rgba(30,6,12,0.6)'; for (let i = 0; i < 16; i++) { x.lineWidth = rand(0.8, 2.4); let px = rand(0, s), py = rand(0, s); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += rand(-14, 14); py += rand(-14, 14); x.lineTo(px, py); } x.stroke(); } // veins
    x.strokeStyle = 'rgba(220,180,160,0.25)'; for (let i = 0; i < 10; i++) { x.lineWidth = 1; x.beginPath(); x.arc(rand(0, s), rand(0, s), rand(3, 9), 0, 7); x.stroke(); }
    noise(x, s, s, 700, 0.15);
  });
  const veinTex = () => tex('sclera', 128, 64, (x, w, h) => { // an eyeball's white: yellowed, with red veins crawling in from the edges
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#5a4a3a'); g.addColorStop(0.3, '#d8cdb0'); g.addColorStop(0.5, '#e8e0c8'); g.addColorStop(0.7, '#d8cdb0'); g.addColorStop(1, '#5a4a3a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(150,20,20,0.7)'; for (let i = 0; i < 40; i++) { x.lineWidth = rand(0.4, 1.4); let px = Math.random() < 0.5 ? rand(0, w * 0.25) : rand(w * 0.75, w), py = rand(0, h); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (px < w / 2 ? 1 : -1) * rand(2, 8); py += rand(-5, 5); x.lineTo(px, py); } x.stroke(); }
  });
  const irisTex = (col, slit) => tex('iris' + col + slit, 128, 128, (x, s) => {
    const c = s / 2, g = x.createRadialGradient(c, c, 4, c, c, c); g.addColorStop(0, col); g.addColorStop(0.75, col); g.addColorStop(0.92, '#1a0a02'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(c, c, c, 0, 7); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 70; i++) { const a = rand(0, PI * 2); x.lineWidth = rand(0.5, 1.5); x.beginPath(); x.moveTo(c + Math.cos(a) * 12, c + Math.sin(a) * 12); x.lineTo(c + Math.cos(a) * rand(40, 58), c + Math.sin(a) * rand(40, 58)); x.stroke(); }
    x.strokeStyle = 'rgba(255,240,200,0.3)'; for (let i = 0; i < 40; i++) { const a = rand(0, PI * 2); x.lineWidth = 0.6; x.beginPath(); x.moveTo(c + Math.cos(a) * 16, c + Math.sin(a) * 16); x.lineTo(c + Math.cos(a) * rand(30, 50), c + Math.sin(a) * rand(30, 50)); x.stroke(); }
    if (!slit) { x.fillStyle = '#000'; x.beginPath(); x.arc(c, c, 14, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.ellipse(c - 18, c - 20, 7, 4, -0.6, 0, 7); x.fill(); // the wet shine
  });
  const causticTex = () => tex('caustic', 256, 256, (x, s) => { // the light off the water: bright wandering lines in a net
    x.fillStyle = '#000'; x.fillRect(0, 0, s, s);
    const pts = []; for (let i = 0; i < 26; i++) pts.push([rand(0, s), rand(0, s)]);
    x.lineCap = 'round';
    for (const [px, py] of pts) {
      const near = pts.filter((q) => q[0] !== px || q[1] !== py).sort((a, b) => Math.hypot(a[0] - px, a[1] - py) - Math.hypot(b[0] - px, b[1] - py)).slice(0, 3);
      for (const [qx, qy] of near) for (const [ox, oy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) {
        x.strokeStyle = `rgba(200,255,250,${rand(0.25, 0.6).toFixed(2)})`; x.lineWidth = rand(1.5, 4);
        x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo((px + qx) / 2 + rand(-12, 12) + ox, (py + qy) / 2 + rand(-12, 12) + oy, qx + ox, qy + oy); x.stroke();
      }
    }
  });
  const hazardTex = () => tex('hazard', 64, 16, (x, w, h) => { for (let i = -2; i < 9; i++) { x.fillStyle = i % 2 ? '#111' : '#c89a1a'; x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8 + 8, 0); x.lineTo(i * 8, h); x.lineTo(i * 8 - 8, h); x.fill(); } noise(x, w, h, 200, 0.3); });
  const labelTex = (n) => SS.tex(64, 24, (x, w, h) => { x.fillStyle = '#c8c4a8'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1a14'; x.font = 'bold 13px "Courier New", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H-' + String(n).padStart(2, '0'), w / 2, h / 2 + 1); blot(x, rand(0, w), rand(0, h), 10, '90,4,4', 0.7); });
  const gaugeTex = () => tex('gauge', 64, 64, (x, s) => { const c = s / 2; x.fillStyle = '#d8d4c0'; x.beginPath(); x.arc(c, c, 30, 0, 7); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 2; x.stroke(); for (let i = 0; i < 9; i++) { const a = PI * 0.75 + (i / 8) * PI * 1.5; x.beginPath(); x.moveTo(c + Math.cos(a) * 22, c + Math.sin(a) * 22); x.lineTo(c + Math.cos(a) * 27, c + Math.sin(a) * 27); x.stroke(); } x.fillStyle = '#b01010'; x.fillRect(c + 8, c - 26, 16, 6); x.strokeStyle = '#a00'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(c, c); x.lineTo(c + 20, c - 14); x.stroke(); });
  const glowTex = () => tex('glow', 64, 64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
  const siltTex = () => tex('silt', 128, 128, (x, s) => { x.fillStyle = '#16201c'; x.fillRect(0, 0, s, s); for (let i = 0; i < 30; i++) blot(x, rand(0, s), rand(0, s), rand(8, 30), pick(['40,52,44', '10,16,14', '60,64,52']), 0.5); noise(x, s, s, 900, 0.2); });
  const mattressTex = () => tex('mattress', 128, 64, (x, w, h) => { x.fillStyle = '#8a8470'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 16) { x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(i, 0, 1, h); } for (let i = 0; i < 4; i++) blot(x, rand(0, w), rand(0, h), rand(10, 26), '90,70,40', 0.5); blot(x, rand(30, w - 30), h / 2, rand(18, 30), '80,4,6', 0.9); blood(x, rand(30, w - 30), h / 2, 9, 0); });

  // ======================= set dressing =======================
  const prev = SS.dressHorror;
  SS.dressHorror = function (game) { return game.map && game.map.theme && game.map.theme.props === 'hadal' ? dressHadal(game) : prev && prev(game); };

  function dressHadal(game) {
    const sc = game.scene, th = game.map.theme, fx = game.fx, root = new THREE.Group();
    const tile = (c, r) => game.tile(c, r), solid = (c, r) => '#hjkg'.includes(tile(c, r));
    const Z = SS.zombieMats();
    const H = game.hadal = { eyes: [], swing: [], floats: [], hands: [], tanks: [], growths: [], blink: [], leaks: [], jets: [], pools: [], beast: null, caust: [], windows: [] };
    const M = {
      steel: std(0x6a7a80, null, 0.4, { metalness: 0.7 }), dark: std(0x1e2629, null, 0.55, { metalness: 0.5 }), rust: std(0x5a3624, null, 0.85, { metalness: 0.3 }),
      machine: std(0x3a4a48, null, 0.6, { metalness: 0.55 }), hazard: std(0xffffff, hazardTex(), 0.6), cable: std(0x111315, null, 0.6), tray: std(0x8a9296, null, 0.4, { metalness: 0.6 }),
      glass: new THREE.MeshStandardMaterial({ color: 0xa8e8e0, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
      fluid: new THREE.MeshStandardMaterial({ color: 0x2a8a6a, roughness: 0.2, transparent: true, opacity: 0.42, emissive: 0x0c4a38, emissiveIntensity: 0.9, depthWrite: false }),
      fluidRed: new THREE.MeshStandardMaterial({ color: 0x7a1414, roughness: 0.2, transparent: true, opacity: 0.5, emissive: 0x3a0606, emissiveIntensity: 0.8, depthWrite: false }),
      flesh: std(0x8a6266, fleshTex(), 0.35), gore: Z.meat, bone: Z.bone, blood: std(0x3a0204, null, 0.18),
      skin: std(0x7a8e92, SS.skinTex ? SS.skinTex(0xffffff, true) : null, 0.55), suit: std(0xc8641a, null, 0.7), rubber: std(0x16181a, null, 0.5),
      mattress: std(0xffffff, mattressTex(), 0.95), sheet: std(0xffffff, SS.fabricTex ? SS.fabricTex(0xd8d8d0, 'plain', 1.4) : null, 0.9),
      pus: std(0xc8ffb0, null, 0.3, { emissive: 0x4aff9a, emissiveIntensity: 1.1 }), teeth: std(0xe0d8c0, null, 0.35), void: new THREE.MeshBasicMaterial({ color: 0x010101 }),
      water: new THREE.MeshStandardMaterial({ color: 0x020a0c, roughness: 0.04, metalness: 0.85 }), redLed: new THREE.MeshBasicMaterial({ color: 0xff2010 }), led: new THREE.MeshBasicMaterial({ color: 0x4affc0 }),
      silt: std(0xffffff, siltTex(), 1), rock: std(0x1e2624, null, 0.95), oldBone: std(0x9a9480, null, 0.8), gauge: new THREE.MeshBasicMaterial({ map: gaugeTex(), color: 0x8a8a80 }),
      lens: new THREE.MeshBasicMaterial({ color: 0x5a6a6a }),
    };
    H.pus = M.pus;
    const add = (geom, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = root) => { const m = new THREE.Mesh(geom, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    const grp = (x, z, ry = 0, parent = root) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); return g; };
    const B = (w, h, d) => SS.geo(`hdb${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
    const C = (rt, rb, h, seg = 8, open = false) => SS.geo(`hdc${rt}_${rb}_${h}_${seg}_${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
    const SPH = (r, sx = 1, sy = 1, sz = 1) => SS.geo(`hds${r}_${sx}_${sy}_${sz}`, () => new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz));
    const TOR = (R, r, arc = PI * 2) => SS.geo(`hdt${R}_${r}_${arc.toFixed(2)}`, () => new THREE.TorusGeometry(R, r, 6, 16, arc));
    const LUMP = SS.geo('hdlump', () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.72 + (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * 0.55; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; });
    const GUTS = SS.geo('hdguts', () => new THREE.TorusKnotGeometry(0.12, 0.035, 48, 6, 3, 5).scale(1, 0.45, 1));
    const wallDir = (c, r) => (solid(c, r - 1) ? 0 : solid(c, r + 1) ? PI : solid(c - 1, r) ? PI / 2 : solid(c + 1, r) ? -PI / 2 : rand(0, 6.28));
    const pool = (x, z, s, key = 'pool') => fx.decal(key, new V3(x + rand(-0.3, 0.3), 0, z + rand(-0.3, 0.3)), new V3(0, 1, 0), s, undefined, rand(0, 6.28), true);
    const body = () => SS.buildZombie('walker', true, 'hadal');
    // build something in its own group, merge it per material, and hand back a holder that can be moved as one piece
    const moving = (build, x = 0, y = 0, z = 0) => { const src = new THREE.Group(); build(src); const holder = new THREE.Group(); SS.mergeStatic(src, holder); holder.position.set(x, y, z); sc.add(holder); return holder; };
    // an eye that turns to follow you
    const eyeAt = (x, y, z, r, iris = '#c8a020', slit = true, parent = sc) => {
      const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
      const ball = new THREE.Mesh(SS.geo('hdEye', () => new THREE.SphereGeometry(1, 16, 12)), H.eyeMat || (H.eyeMat = new THREE.MeshStandardMaterial({ map: veinTex(), roughness: 0.15, metalness: 0.1, emissive: 0x2a2418, emissiveIntensity: 0.6 })));
      ball.scale.setScalar(r); g.add(ball);
      const ir = new THREE.Mesh(SS.geo('hdIris', () => new THREE.CircleGeometry(1, 20)), new THREE.MeshBasicMaterial({ map: irisTex(iris, slit), transparent: true, alphaTest: 0.1 }));
      ir.scale.setScalar(r * 0.62); ir.position.z = r * 0.9; g.add(ir);
      let pupil = null;
      if (slit) { pupil = new THREE.Mesh(SS.geo('hdSlit', () => new THREE.CircleGeometry(1, 16).scale(0.18, 1, 1)), new THREE.MeshBasicMaterial({ color: 0x000000 })); pupil.scale.setScalar(r * 0.5); pupil.position.z = r * 0.905; g.add(pupil); }
      const e = { g, pupil, r, ph: rand(0, 9), dart: 0, off: new THREE.Euler() };
      H.eyes.push(e); return e;
    };

    // ---------- specimen tanks ----------
    let tankN = 0;
    function thing(g) { // what they pulled up from the trench: a knot of tissue round one big eye, feelers floating out of it
      for (let i = 0; i < 7; i++) { const m = add(LUMP, M.flesh, rand(-0.18, 0.18), 1.35 + rand(-0.2, 0.2), rand(-0.18, 0.18), rand(0, 6), rand(0, 6), 0, g); m.scale.set(rand(0.12, 0.22), rand(0.12, 0.2), rand(0.12, 0.22)); }
      for (let i = 0; i < 7; i++) {
        const a = rand(0, PI * 2), pts = [new V3(0, 1.35, 0)]; let px = 0, py = 1.35, pz = 0;
        for (let k = 0; k < 5; k++) { px += Math.cos(a + k * 0.5) * 0.09; pz += Math.sin(a + k * 0.5) * 0.09; py += rand(-0.22, 0.12); pts.push(new V3(clamp(px, -0.45, 0.45), clamp(py, 0.7, 2.2), clamp(pz, -0.45, 0.45))); }
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, rand(0.015, 0.03), 5), M.flesh, 0, 0, 0, 0, 0, 0, g);
      }
      for (let i = 0; i < 10; i++) { const m = add(SPH(0.025), M.teeth, Math.cos(i / 10 * PI * 2) * 0.13, 1.18, Math.sin(i / 10 * PI * 2) * 0.13, 0, 0, 0, g); m.scale.set(0.5, 1.4, 0.5); } // a ring of teeth under it
      g.updateMatrixWorld(true); const w = new V3(0, 1.42, 0).applyMatrix4(g.matrixWorld);
      eyeAt(w.x, w.y, w.z, 0.17, '#d8b020', true);
    }
    function tank(x, z) {
      const n = ++tankN, broken = n % 4 === 2, g = grp(x, z, broken ? rand(0, 6.28) : (n * 1.3) % 6.28);
      add(C(0.64, 0.7, 0.5, 18), M.steel, 0, 0.25, 0, 0, 0, 0, g);
      add(B(0.3, 0.1, 0.01), std(0xffffff, labelTex(n), 0.8), 0, 0.3, 0.69, 0, 0, 0, g);
      add(C(0.6, 0.6, 0.06, 18), M.dark, 0, 0.53, 0, 0, 0, 0, g);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4; add(C(0.028, 0.028, 1.94, 6), M.steel, Math.cos(a) * 0.6, 1.5, Math.sin(a) * 0.6, 0, 0, 0, g); }
      if (!broken) {
        add(C(0.62, 0.62, 0.34, 18), M.steel, 0, 2.62, 0, 0, 0, 0, g); add(C(0.3, 0.36, 0.2, 12), M.dark, 0, 2.89, 0, 0, 0, 0, g);
        for (const s of [-1, 1]) add(C(0.05, 0.05, 0.42, 6), M.rust, s * 0.2, 3.0, 0, 0, 0, 0, g);
        add(C(0.58, 0.58, 1.92, 24, true), M.glass, 0, 1.49, 0, 0, 0, 0, g);
        add(C(0.56, 0.56, 1.78, 24), n % 3 === 0 ? M.fluidRed : M.fluid, 0, 1.45, 0, 0, 0, 0, g);
        if (n % 4 === 3) thing(g);
        else {
          const h = body(), J = h.J; h.root.scale.setScalar(0.84); h.root.position.set(0, 0.64, 0);
          J.shL.rotation.set(rand(-2.9, -2.1), 0, rand(0.2, 0.6)); J.shR.rotation.set(rand(-2.9, -1.4), 0, -rand(0.2, 0.6));
          J.elL.rotation.x = rand(-0.8, 0); J.elR.rotation.x = rand(-0.8, 0);
          J.head.rotation.set(rand(-0.7, -0.2), rand(-0.5, 0.5), rand(-0.3, 0.3)); if (J.jaw) J.jaw.rotation.x = rand(0.2, 0.5); // mouth hanging open
          J.thL.rotation.x = rand(-0.4, 0.1); J.knL.rotation.x = rand(0.2, 0.9); J.thR.rotation.x = rand(-0.2, 0.2); J.knR.rotation.x = rand(0, 0.5);
          h.root.rotation.set(rand(-0.08, 0.08), rand(0, 6.28), rand(-0.08, 0.08)); g.add(h.root);
          for (let i = 0; i < 3; i++) add(C(0.008, 0.008, 0.75, 4), M.cable, rand(-0.12, 0.12), 2.1, rand(-0.12, 0.12), 0, 0, rand(-0.25, 0.25), g); // feeding lines into the body
        }
        H.tanks.push({ x, z });
      } else { // it burst: a jagged stump of glass in the base, the cap hanging off, the one inside out on the floor
        add(C(0.62, 0.62, 0.34, 18), M.steel, -0.95, 0.6, -0.2, 0.2, 0, PI / 2 - 0.25, g); // the cap, blown off and lying against the base
        const shard = SS.geo('hdShard', () => { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute([-0.18, 0, 0, 0.18, 0, 0, 0.03, 1, 0], 3)); gg.computeVertexNormals(); return gg; });
        for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + rand(-0.15, 0.15), m = add(shard, M.glass, Math.cos(a) * 0.58, 0.56, Math.sin(a) * 0.58, 0, -a + PI / 2, rand(-0.2, 0.2), g); m.scale.set(rand(0.7, 1.2), rand(0.12, 0.8), 1); }
        for (let i = 0; i < 12; i++) { const a = rand(0, PI * 2), d = rand(0.7, 1.7), m = add(shard, M.glass, Math.cos(a) * d, 0.01, Math.sin(a) * d, -PI / 2, 0, rand(0, 6), g); m.scale.setScalar(rand(0.3, 0.7)); }
        const h = body(), J = h.J; h.root.position.set(0, 0.12, 0.95); h.root.rotation.set(1.52, 0, 0);
        J.shL.rotation.set(rand(-2.4, -1.6), 0, rand(0.3, 0.9)); J.shR.rotation.set(rand(-0.6, 0.2), 0, -rand(0.2, 0.9)); J.head.rotation.z = rand(-0.6, 0.6); J.thL.rotation.x = rand(-0.3, 0.2);
        g.add(h.root);
        g.updateMatrixWorld(true); const w = new V3(0, 0, 1).applyMatrix4(g.matrixWorld);
        fx.decal('pool', new V3(w.x, 0, w.z), new V3(0, 1, 0), 2.4, undefined, rand(0, 6.28), true);
        H.leaks.push({ x, y: 2.3, z, rate: 2 });
      }
    }

    // ---------- the dissection table ----------
    function dissect(x, z) {
      const g = grp(x, z, Math.random() < 0.5 ? 0 : PI / 2);
      add(B(2.0, 0.07, 0.9), M.steel, 0, 0.9, 0, 0, 0, 0, g);
      for (const s of [-1, 1]) { add(B(2.0, 0.06, 0.03), M.steel, 0, 0.95, s * 0.45, 0, 0, 0, g); add(C(0.08, 0.12, 0.86, 8), M.steel, s * 0.7, 0.43, 0, 0, 0, 0, g); }
      add(B(1.9, 0.012, 0.8), M.blood, 0, 0.94, 0, 0, 0, 0, g);
      const h = body(), J = h.J; h.root.position.set(-0.85, 1.06, 0); h.root.rotation.set(-PI / 2, 0, -PI / 2);
      J.shL.rotation.z = rand(0.1, 0.3); J.shR.rotation.z = -rand(0.1, 0.3); J.head.rotation.y = rand(-0.9, 0.9); if (J.jaw) J.jaw.rotation.x = 0.45;
      g.add(h.root);
      // opened up: the guts out on the chest, the ribs cracked back like doors
      const gu = add(GUTS, M.gore, 0.2, 1.2, 0, 0, rand(0, 6), 0, g); gu.scale.setScalar(1.5);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(TOR(0.13, 0.012, PI * 0.6), M.bone, 0.28 + i * 0.07, 1.2, s * 0.08, PI / 2, 0, s > 0 ? -0.3 : PI + 0.3, g);
      for (let i = 0; i < 4; i++) { const m = add(LUMP, pick([M.gore, M.flesh]), rand(-0.7, 0.8), 0.98, rand(-0.3, 0.3), rand(0, 6), 0, 0, g); m.scale.setScalar(rand(0.05, 0.1)); }
      add(C(0.004, 0.004, 0.86, 4), M.blood, 0.98, 0.47, 0.4, 0, 0, 0, g); // running off the edge
      // the instrument tray and the dead surgical lamp
      add(B(0.5, 0.03, 0.35), M.tray, 0.9, 1.0, -0.75, 0, 0, 0, g); add(C(0.015, 0.015, 1.0, 5), M.steel, 0.9, 0.5, -0.75, 0, 0, 0, g);
      for (let i = 0; i < 4; i++) add(B(0.16, 0.006, 0.014), M.steel, 0.82 + i * 0.05, 1.02, -0.75, 0, rand(-0.3, 0.3), 0, g);
      add(C(0.36, 0.12, 0.16, 16, true), M.dark, 0.1, 2.55, 0, 0, 0, 0, g); add(C(0.33, 0.33, 0.01, 16), M.lens, 0.1, 2.47, 0, 0, 0, 0, g); add(C(0.02, 0.02, 0.6, 5), M.steel, 0.1, 2.9, 0, 0, 0, 0, g);
      pool(x, z, rand(1.2, 1.8));
    }

    // ---------- crew bunks ----------
    function bunk(x, z) {
      const c = Math.round(x / S), r = Math.round(z / S), g = grp(x, z, wallDir(c, r));
      for (const a of [-0.95, 0.95]) for (const b of [-0.72, 0.02]) add(C(0.03, 0.03, 1.9, 6), M.steel, a, 0.95, b, 0, 0, 0, g);
      for (const y of [0.35, 1.35]) { add(B(2.0, 0.06, 0.8), M.steel, 0, y, -0.35, 0, 0, 0, g); add(B(1.9, 0.14, 0.72), M.mattress, 0, y + 0.1, -0.35, 0, 0, 0, g); }
      // below: someone under a sheet soaked through, one arm out
      const sh = add(SPH(0.3, 2.6, 0.55, 1), M.sheet, 0, 0.62, -0.35, 0, 0, 0, g);
      add(B(0.7, 0.01, 0.4), M.blood, 0.1, 0.79, -0.3, 0, 0, 0, g); void sh;
      add(SS.limb(0.035, 0.03, 0.48), M.skin, 0.45, 0.6, 0.05, 0.3, 0, 0.15, g);
      // above: face down, one arm hanging over the edge, dripping
      const h = body(), J = h.J; h.root.position.set(-0.85, 1.62, -0.3); h.root.rotation.set(PI / 2, 0, -PI / 2);
      J.shR.rotation.set(rand(-0.3, 0.3), 0, -1.2); J.shL.rotation.z = 0.15; J.head.rotation.y = rand(-0.8, 0.8);
      g.add(h.root);
      add(C(0.004, 0.004, 1.1, 4), M.blood, 0.2, 0.62, 0.15, 0, 0, 0, g);
      g.updateMatrixWorld(true); const w = new V3(0.2, 0, 0.3).applyMatrix4(g.matrixWorld); pool(w.x, w.z, rand(0.8, 1.2));
    }

    // ---------- mess tables ----------
    function mess(x, z) {
      const g = grp(x, z, rand(-0.08, 0.08));
      add(B(1.9, 0.06, 0.85), M.steel, 0, 0.76, 0, 0, 0, 0, g);
      for (const s of [-1, 1]) { add(C(0.05, 0.08, 0.74, 6), M.steel, s * 0.7, 0.37, 0, 0, 0, 0, g); add(B(1.9, 0.05, 0.3), M.steel, 0, 0.45, s * 0.65, 0, 0, 0, g); add(B(0.05, 0.44, 0.05), M.steel, -0.8, 0.22, s * 0.65, 0, 0, 0, g); add(B(0.05, 0.44, 0.05), M.steel, 0.8, 0.22, s * 0.65, 0, 0, 0, g); }
      for (let i = 0; i < 3; i++) {
        const tx = -0.6 + i * 0.6 + rand(-0.1, 0.1), tz = rand(-0.2, 0.2); add(B(0.42, 0.02, 0.3), M.tray, tx, 0.8, tz, 0, rand(-0.3, 0.3), 0, g);
        const k = Math.random();
        if (k < 0.3) { for (let j = 0; j < 3; j++) { const m = add(LUMP, pick([M.gore, M.flesh]), tx + rand(-0.1, 0.1), 0.84, tz + rand(-0.08, 0.08), rand(0, 6), 0, 0, g); m.scale.setScalar(rand(0.04, 0.07)); } }
        else if (k < 0.5) add(SS.limb(0.032, 0.026, 0.34), M.skin, tx, 0.84, tz, 0, rand(0, 6), PI / 2, g); // a hand, on a tray
        else if (k < 0.7) { const m = add(GUTS, M.gore, tx, 0.84, tz, 0, rand(0, 6), 0, g); m.scale.setScalar(0.7); }
        else add(C(0.04, 0.035, 0.1, 8), M.tray, tx + 0.12, 0.86, tz, 0, 0, Math.random() < 0.5 ? PI / 2 : 0, g);
      }
      if (Math.random() < 0.6) { const head = body().J.head; head.parent.remove(head); head.position.set(rand(-0.5, 0.5), 0.88, rand(-0.15, 0.15)); head.rotation.set(rand(-0.2, 0.2), rand(0, 6), rand(-0.3, 0.3)); g.add(head); add(SPH(0.07, 1.3, 0.12, 1.3), M.blood, head.position.x, 0.8, head.position.z, 0, 0, 0, g); } // someone's head, served
      add(B(1.2, 0.01, 0.5), M.blood, rand(-0.3, 0.3), 0.795, 0, 0, rand(-0.2, 0.2), 0, g);
      pool(x, z, rand(0.9, 1.4));
    }

    // ---------- pumps ----------
    function pump(x, z) {
      const c = Math.round(x / S), r = Math.round(z / S), g = grp(x, z, wallDir(c, r));
      add(B(1.5, 1.7, 1.1), M.machine, 0, 0.85, -0.2, 0, 0, 0, g); add(B(1.52, 0.14, 1.12), M.hazard, 0, 0.07, -0.2, 0, 0, 0, g);
      add(C(0.36, 0.36, 1.0, 14), M.dark, 0, 1.95, -0.2, 0, 0, PI / 2, g);
      for (const s of [-1, 1]) { add(C(0.09, 0.09, 1.25, 8), M.rust, s * 0.45, 2.58, -0.45, 0, 0, 0, g); add(TOR(0.12, 0.05, PI / 2), M.rust, s * 0.45 + 0.12 * -s, 1.82, -0.45, 0, 0, 0, g); }
      add(TOR(0.18, 0.022), M.rust, 0.45, 1.15, 0.37, 0, 0, 0, g); for (let i = 0; i < 4; i++) add(B(0.36, 0.02, 0.02), M.rust, 0.45, 1.15, 0.37, 0, 0, (i * PI) / 4, g); // the valve wheel
      for (const s of [-0.5, -0.15]) add(C(0.08, 0.08, 0.02, 16), M.gauge, s, 1.35, 0.36, PI / 2, 0, 0, g);
      const led = add(SPH(0.03), M.redLed, -0.62, 1.6, 0.36, 0, 0, 0, g); H.blink.push({ o: led, ph: rand(0, 6), f: rand(1.5, 3) });
      // something went in through the intake. Its legs did not
      add(B(0.8, 0.42, 0.02), M.void, -0.15, 0.4, 0.36, 0, 0, 0, g);
      for (const s of [-1, 1]) { const leg = new THREE.Group(); leg.position.set(-0.15 + s * 0.12, 0.3, 0.38); leg.rotation.set(-1.45 + rand(-0.1, 0.1), rand(-0.2, 0.2), 0); g.add(leg); add(SS.limb(0.07, 0.05, 0.6), M.suit, 0, 0, 0, 0, 0, 0, leg); add(B(0.11, 0.09, 0.26), M.rubber, 0, -0.62, 0.06, 0, 0, 0, leg); }
      add(B(0.6, 0.006, 1.3), M.blood, -0.15, 0.01, 0.95, 0, 0, 0, g);
      g.updateMatrixWorld(true); const w = new V3(-0.15, 0, 1.2).applyMatrix4(g.matrixWorld); pool(w.x, w.z, 1.6);
    }

    // ---------- the growth coming up through the deck ----------
    function growth(x, z) {
      const g = grp(x, z, rand(0, 6.28));
      add(C(0.55, 0.55, 0.012, 14), M.void, 0, 0.006, 0, 0, 0, 0, g); // the hole it came up through
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, m = add(SS.geo('hdTooth', () => new THREE.ConeGeometry(0.035, 0.16, 5)), M.teeth, Math.cos(a) * 0.5, 0.07, Math.sin(a) * 0.5, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5, g); m.scale.y = rand(0.7, 1.3); }
      for (let i = 0; i < 7; i++) { const a = rand(0, PI * 2), d = rand(0.3, 0.75), m = add(LUMP, M.flesh, Math.cos(a) * d, 0.05, Math.sin(a) * d, rand(0, 6), rand(0, 6), 0, g); m.scale.set(rand(0.18, 0.34), rand(0.1, 0.2), rand(0.18, 0.34)); }
      const tips = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2 + rand(-0.3, 0.3), top = rand(1.3, 2.9), pts = [];
        for (let k = 0; k <= 6; k++) { const f = k / 6, rr = 0.35 * (1 - f) + 0.1 + Math.sin(f * 5 + i) * 0.12; pts.push(new V3(Math.cos(a + f * 1.6) * rr, f * top, Math.sin(a + f * 1.6) * rr)); }
        const curve = new THREE.CatmullRomCurve3(pts);
        add(new THREE.TubeGeometry(curve, 24, rand(0.05, 0.09), 7), M.flesh, 0, 0, 0, 0, 0, 0, g);
        for (let k = 0; k < 3; k++) { const p = curve.getPoint(rand(0.15, 0.85)), m = add(SPH(0.05), M.pus, p.x + rand(-0.05, 0.05), p.y, p.z + rand(-0.05, 0.05), 0, 0, 0, g); m.scale.setScalar(rand(0.6, 1.3)); }
        tips.push(curve.getPoint(1));
        if (top > 2.7) for (let k = 0; k < 3; k++) { const m = add(LUMP, M.flesh, pts[6].x + rand(-0.4, 0.4), WALL_H - 0.04, pts[6].z + rand(-0.4, 0.4), 0, rand(0, 6), 0, g); m.scale.set(rand(0.25, 0.45), 0.06, rand(0.25, 0.45)); } // spreading over the ceiling
      }
      g.updateMatrixWorld(true);
      const nEye = 1 + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < nEye; i++) { const t = tips[i]; const w = new V3(t.x, t.y, t.z).applyMatrix4(g.matrixWorld); eyeAt(w.x, w.y, w.z, 0.1, pick(['#a8d020', '#e0c040', '#d04020']), Math.random() < 0.6); }
      H.growths.push({ x, z });
      fx.decal('pool', new V3(x, 0, z), new V3(0, 1, 0), 2.6, undefined, rand(0, 6.28), true);
    }

    // ---------- bodies hanging from the cables, head down ----------
    function hanged(x, z) {
      const holder = moving((src) => {
        const h = body(), J = h.J; h.root.rotation.z = PI; h.root.position.y = 2.45 - WALL_H;
        J.shL.rotation.set(PI + rand(-0.35, 0.35), 0, rand(0.05, 0.3)); J.shR.rotation.set(PI + rand(-0.35, 0.35), 0, -rand(0.05, 0.3));
        J.head.rotation.x = rand(-0.4, 0.4); if (J.jaw) J.jaw.rotation.x = rand(0.2, 0.6); J.thL.rotation.z = rand(0, 0.15); J.thR.rotation.z = -rand(0, 0.15);
        src.add(h.root);
        for (let i = 0; i < 3; i++) add(C(0.012, 0.012, 0.85, 4), M.cable, rand(-0.08, 0.08), -0.38, rand(-0.08, 0.08), rand(-0.12, 0.12), 0, rand(-0.12, 0.12), src);
        for (const [y, r] of [[2.3, 0.11], [2.12, 0.12], [1.85, 0.13], [1.45, 0.19], [1.2, 0.2]]) add(TOR(r, 0.014), M.cable, rand(-0.02, 0.02), y - WALL_H, 0, PI / 2 + rand(-0.25, 0.25), 0, rand(-0.25, 0.25), src);
        add(C(0.004, 0.004, 0.62, 4), M.blood, 0, 0.36 - WALL_H, 0.04, 0, 0, 0, src); // dripping from the hair
      }, x, WALL_H, z);
      holder.rotation.y = rand(0, 6.28);
      H.swing.push({ o: holder, ph: rand(0, 9), a: rand(0.025, 0.06), ry: holder.rotation.y });
      pool(x, z, rand(0.9, 1.3));
    }

    // ---------- the dead lying in the water on the deck ----------
    function drowned(x, z) {
      const h = body(), J = h.J; h.root.position.set(x + rand(-0.4, 0.4), 0.12, z + rand(-0.4, 0.4)); h.root.rotation.set(Math.random() < 0.5 ? -1.52 : 1.52, 0, 0); h.root.rotation.y = rand(0, 6.28);
      J.shL.rotation.set(rand(-2, 0.5), 0, rand(0.2, 1.4)); J.shR.rotation.set(rand(-2, 0.5), 0, -rand(0.2, 1.4)); J.thL.rotation.x = rand(-0.4, 0.2); J.knL.rotation.x = rand(0, 1); J.head.rotation.z = rand(-0.8, 0.8);
      root.add(h.root);
      pool(x, z, rand(1.4, 2.2));
      for (let k = 0; k < 4; k++) { const m = add(LUMP, Math.random() < 0.3 ? M.bone : M.gore, x + rand(-0.8, 0.8), 0.03, z + rand(-0.8, 0.8), rand(0, 6), rand(0, 6), 0); m.scale.setScalar(rand(0.04, 0.08)); }
    }

    // ---------- the moon pool ----------
    function moonPool(tiles) {
      let c0 = 1e9, c1 = -1e9, r0 = 1e9, r1 = -1e9; for (const t of tiles) { c0 = Math.min(c0, t.c); c1 = Math.max(c1, t.c); r0 = Math.min(r0, t.r); r1 = Math.max(r1, t.r); }
      const cx = ((c0 + c1) / 2) * S, cz = ((r0 + r1) / 2) * S, w = (c1 - c0 + 1) * S - 0.3, d = (r1 - r0 + 1) * S - 0.3;
      const water = add(new THREE.PlaneGeometry(w, d), M.water, cx, 0.2, cz, -PI / 2); water.castShadow = false;
      const slick = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, d * 0.9), new THREE.MeshStandardMaterial({ map: SS.tex(128, 128, (x, s) => { for (let i = 0; i < 4; i++) blot(x, rand(20, s - 20), rand(20, s - 20), rand(20, 50), '90,4,6', 0.7); }), transparent: true, depthWrite: false, roughness: 0.05, metalness: 0.4 }));
      slick.rotation.x = -PI / 2; slick.position.set(cx, 0.205, cz); sc.add(slick); H.slick = slick;
      for (const [sx, sz, lw, ld] of [[0, -1, w + 0.3, 0.16], [0, 1, w + 0.3, 0.16], [-1, 0, 0.16, d + 0.3], [1, 0, 0.16, d + 0.3]]) { // the coaming, hazard-striped along the top
        const px = cx + sx * (w / 2 + 0.07), pz = cz + sz * (d / 2 + 0.07);
        add(B(lw, 0.3, ld), M.steel, px, 0.15, pz); add(B(lw + 0.001, 0.04, ld + 0.001), M.hazard, px, 0.31, pz);
      }
      for (const [px, pz] of [[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx - w / 2, cz + d / 2], [cx + w / 2, cz + d / 2], [cx, cz - d / 2], [cx, cz + d / 2], [cx - w / 2, cz], [cx + w / 2, cz]]) add(C(0.03, 0.03, 0.8, 6), M.steel, px, 0.72, pz);
      for (const y of [0.62, 1.1]) for (const [px, pz, lw, ld] of [[cx, cz - d / 2, w, 0.04], [cx, cz + d / 2, w, 0.04], [cx - w / 2, cz, 0.04, d], [cx + w / 2, cz, 0.04, d]]) add(B(lw, 0.04, ld), M.hazard, px, y, pz);
      // two of the crew, face down, turning slowly
      for (let i = 0; i < 2; i++) {
        const holder = moving((src) => {
          const h = body(), J = h.J; h.root.position.set(0, 0, -0.85); h.root.rotation.set(PI / 2, 0, 0);
          J.shL.rotation.set(-PI + rand(-0.4, 0.4), 0, rand(0.3, 0.9)); J.shR.rotation.set(-PI + rand(-0.4, 0.4), 0, -rand(0.3, 0.9)); J.head.rotation.x = rand(-0.5, 0.2);
          src.add(h.root);
        }, cx + (i ? 0.9 : -0.8), 0.27, cz + (i ? -0.7 : 0.8));
        holder.rotation.y = rand(0, 6.28); H.floats.push({ o: holder, y: 0.27, ph: rand(0, 9), a: 0.035, spin: rand(-0.05, 0.05), x: holder.position.x, z: holder.position.z, drift: 0.25 });
      }
      for (let i = 0; i < 5; i++) { const m = add(LUMP, pick([M.gore, M.flesh, M.bone]), cx + rand(-w / 2.5, w / 2.5), 0.2, cz + rand(-d / 2.5, d / 2.5), rand(0, 6), rand(0, 6), 0); m.scale.set(rand(0.05, 0.1), 0.04, rand(0.05, 0.1)); }
      // a hand that comes up out of the water, reaches, and goes back down
      const arm = new THREE.Group(); arm.position.set(cx + rand(-0.6, 0.6), -1.1, cz + rand(-0.6, 0.6)); sc.add(arm);
      const fore = new THREE.Mesh(SS.limb(0.04, 0.034, 0.85), M.skin); fore.rotation.x = PI; fore.position.y = 0; arm.add(fore);
      const palm = new THREE.Mesh(B(0.09, 0.1, 0.03), M.skin); palm.position.y = 0.92; arm.add(palm);
      const fingers = [];
      for (let k = 0; k < 4; k++) { const f = new THREE.Group(); f.position.set(-0.033 + k * 0.022, 0.97, 0); arm.add(f); const fm = new THREE.Mesh(SS.limb(0.009, 0.007, 0.09), M.skin); fm.rotation.x = PI; f.add(fm); fingers.push(f); }
      H.hands.push({ o: arm, fingers, t: rand(8, 18), st: 'wait', base: -1.1, y: -1.1 });
      H.pools.push({ x: cx, z: cz, w, d });
    }

    // ---------- the windows, and what is out there ----------
    function windows() {
      const runs = new Map();
      for (let r = 0; r < game.rows; r++) for (let c = 0; c < game.cols; c++) {
        if (tile(c, r) !== 'h') continue;
        const d = DIR4.find(([dc, dr]) => { const t = tile(c + dc, r + dr); return t && !'#hjkg'.includes(t); }); if (!d) continue;
        const [dc, dr] = d, fx0 = c * S + (dc * S) / 2, fz0 = r * S + (dr * S) / 2, ry = Math.atan2(dc, dr);
        const key = `${dc},${dr},${dc ? c : r}`; if (!runs.has(key)) runs.set(key, { dc, dr, tiles: [] }); runs.get(key).tiles.push({ c, r, x: fx0, z: fz0, ry });
      }
      let ri = 0;
      for (const run of runs.values()) {
        const breach = ri === 1, n = run.tiles.length, mid = run.tiles[Math.floor(n / 2)];
        run.tiles.forEach((t, i) => {
          const holed = breach && t === mid;
          const glass = new THREE.Mesh(SS.geo('hdPane', () => new THREE.PlaneGeometry(S, 2.5)), new THREE.MeshStandardMaterial({ map: glassTex(breach || Math.random() < 0.3, holed), color: 0xc8f0f0, transparent: true, roughness: 0.05, metalness: 0.6, depthWrite: false, side: THREE.DoubleSide }));
          glass.position.set(t.x - run.dc * 0.06, 1.55, t.z - run.dr * 0.06); glass.rotation.y = t.ry; glass.userData.noCollide = true; glass.renderOrder = 2; sc.add(glass);
          const g = grp(t.x, t.z, t.ry);
          add(B(S, 0.3, 0.5), M.steel, 0, 0.15, -0.25, 0, 0, 0, g); add(B(S, 0.42, 0.5), M.steel, 0, 3.0, -0.25, 0, 0, 0, g);
          add(B(S, 0.05, 0.08), M.hazard, 0, 0.32, -0.02, 0, 0, 0, g);
          for (const s of [-1, 1]) add(B(0.16, WALL_H, 0.5), M.dark, s * (S / 2), WALL_H / 2, -0.25, 0, 0, 0, g);
          for (let k = 0; k < 8; k++) add(SPH(0.018), M.steel, -0.9 + k * 0.26, 0.31, 0.02, 0, 0, 0, g);
          if (holed) H.jets.push({ x: t.x, y: 1.75, z: t.z, dx: run.dc, dz: run.dr });
          void i;
        });
        H.windows.push({ dc: run.dc, dr: run.dr, x: run.tiles.reduce((a, t) => a + t.x, 0) / n, z: run.tiles.reduce((a, t) => a + t.z, 0) / n, w: n * S, breach });
        exterior(run, breach);
        ri++;
      }
    }
    function exterior(run, breach) {
      const n = run.tiles.length, cx = run.tiles.reduce((a, t) => a + t.x, 0) / n, cz = run.tiles.reduce((a, t) => a + t.z, 0) / n, ox = -run.dc, oz = -run.dr, ry = run.tiles[0].ry;
      const at = (along, out, y) => new V3(cx + (run.dr ? along : 0) + ox * out, y, cz + (run.dc ? along : 0) + oz * out);
      // the sea floor out there
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(50, 34), M.silt); bed.rotation.x = -PI / 2; const bp = at(0, 18, -0.02); bed.position.copy(bp); bed.rotation.z = ry; bed.userData.noCollide = true; bed.receiveShadow = true; M.silt.map.repeat && M.silt.map.repeat.set(6, 4); sc.add(bed);
      const ex = new THREE.Group(); sc.add(ex); ex.userData.noCollide = true;
      for (let i = 0; i < 14; i++) { const p = at(rand(-18, 18), rand(3, 20), 0), m = new THREE.Mesh(SS.geo('hdRock', () => new THREE.DodecahedronGeometry(1, 0)), M.rock); m.position.copy(p); m.scale.set(rand(0.3, 1.4), rand(0.2, 0.9), rand(0.3, 1.4)); m.rotation.set(rand(0, 6), rand(0, 6), 0); ex.add(m); }
      if (!breach) { // something huge died here once: its ribs still stand up out of the silt
        for (let i = 0; i < 7; i++) { const p = at(-7 + i * 1.6, 13 + Math.sin(i) * 0.6, 0), m = new THREE.Mesh(TOR(3.2 - Math.abs(i - 3) * 0.3, 0.14, PI * 0.9), M.oldBone); m.position.copy(p); m.rotation.set(0, ry + PI / 2, 0); m.rotation.z = 0; ex.add(m); }
      }
      // the drowned, drifting past the glass (one pressed flat against the breach)
      for (let i = 0; i < (breach ? 3 : 2); i++) {
        const pressed = breach && i === 0, p = pressed ? at(rand(-1.2, 1.2) + 2.2, 0.45, 1.0) : at(rand(-5, 5), rand(1.8, 4.5), rand(0.8, 2.4));
        const holder = moving((src) => {
          const h = body(), J = h.J;
          if (pressed) { h.root.position.y = -0.95; J.shL.rotation.set(-2.4, 0, 0.6); J.shR.rotation.set(-2.5, 0, -0.5); J.elL.rotation.x = -0.6; J.elR.rotation.x = -0.4; J.head.rotation.x = 0.25; if (J.jaw) J.jaw.rotation.x = 0.6; }
          else { h.root.position.y = -0.95; h.root.rotation.set(rand(-1.2, 1.2), 0, rand(-0.6, 0.6)); J.shL.rotation.set(rand(-3, -1), 0, rand(0.3, 1.2)); J.shR.rotation.set(rand(-3, -1), 0, -rand(0.3, 1.2)); J.head.rotation.x = rand(-0.8, 0.4); J.knL.rotation.x = rand(0, 1.2); J.knR.rotation.x = rand(0, 1.2); }
          src.add(h.root);
        }, p.x, p.y, p.z);
        holder.rotation.y = pressed ? ry : rand(0, 6.28); holder.traverse((o) => { o.userData.noCollide = true; });
        H.floats.push({ o: holder, y: p.y, ph: rand(0, 9), a: pressed ? 0.04 : 0.25, spin: pressed ? 0 : rand(-0.06, 0.06), x: p.x, z: p.z, drift: pressed ? 0.03 : 0.6 });
      }
      if (breach) return;
      // ---- and the thing itself ----
      const beast = { st: 'gone', t: rand(16, 26), vis: 0, blink: 0, blinkT: 3, mats: [], tent: [], cx, cz, ox, oz, ry, far: 13, near: 9.5, y: 1.7 };
      const eye = new THREE.Group(); eye.position.copy(at(0, beast.far, beast.y)); sc.add(eye);
      const basic = (o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ transparent: true, opacity: 0, fog: false, depthWrite: false }, o)); beast.mats.push(m); return m; };
      const head = new THREE.Mesh(SS.geo('hdHead', () => new THREE.SphereGeometry(1, 20, 14)), basic({ color: 0x000203 })); head.scale.set(7, 4.2, 4); head.position.z = -3.4; head.renderOrder = 1; eye.add(head); head.userData.maxA = 0.85;
      const glow = new THREE.Mesh(SS.geo('hdGlowP', () => new THREE.PlaneGeometry(1, 1)), basic({ map: glowTex(), color: 0x6a5a10, blending: THREE.AdditiveBlending })); glow.scale.setScalar(9); glow.position.z = -0.5; glow.renderOrder = 2; eye.add(glow); glow.userData.maxA = 0.5;
      const ball = new THREE.Mesh(SS.geo('hdBigEye', () => new THREE.SphereGeometry(1, 28, 20)), basic({ map: veinTex(), color: 0xb8b098 })); ball.scale.setScalar(2.1); ball.renderOrder = 3; eye.add(ball);
      const iris = new THREE.Mesh(SS.geo('hdIris2', () => new THREE.CircleGeometry(1, 32)), basic({ map: irisTex('#e8a818', true) })); iris.scale.setScalar(1.4); iris.position.z = 1.9; iris.renderOrder = 4; eye.add(iris);
      const pupil = new THREE.Mesh(SS.geo('hdSlit2', () => new THREE.CircleGeometry(1, 24).scale(0.16, 1, 1)), basic({ color: 0x000000 })); pupil.scale.setScalar(1.15); pupil.position.z = 1.92; pupil.renderOrder = 5; eye.add(pupil);
      for (const s of [-1, 1]) { const lid = new THREE.Mesh(SS.geo('hdLid', () => new THREE.SphereGeometry(1, 24, 12, 0, PI * 2, 0, PI / 2)), basic({ color: 0x140808 })); lid.scale.set(2.25, 2.25, 2.25); lid.rotation.x = s > 0 ? -1.75 : PI + 1.75; lid.renderOrder = 6; lid.userData.lid = s; eye.add(lid); }
      beast.eye = eye; beast.ball = ball; beast.pupil = pupil; beast.lids = eye.children.filter((o) => o.userData.lid);
      // its arms, coming up out of the dark: chains of segments that writhe, lit along their length
      const tmat = new THREE.MeshStandardMaterial({ color: 0x2a141a, roughness: 0.45, metalness: 0.1, emissive: 0x0a0206 });
      const dots = basic({ color: 0x4affd8 }); dots.userData = { maxA: 1 };
      for (let i = 0; i < 4; i++) {
        const base = new THREE.Group(); base.position.copy(at(-6.5 + i * 4.3 + rand(-0.8, 0.8), rand(4.5, 8), -0.4)); base.rotation.y = ry; sc.add(base);
        const segs = []; let parent = base;
        for (let k = 0; k < 11; k++) {
          const r0 = 0.32 * (1 - k / 11) + 0.04, seg = new THREE.Group(); seg.position.y = k ? 0.8 : 0; parent.add(seg);
          const m = new THREE.Mesh(SS.geo(`hdTent${k}`, () => new THREE.CylinderGeometry(r0 * 0.85, r0, 0.82, 8).translate(0, 0.41, 0)), tmat); seg.add(m);
          if (k % 2) { const d = new THREE.Mesh(SPH(0.04), dots); d.position.set(r0 * 0.8, 0.4, 0); seg.add(d); const d2 = new THREE.Mesh(SPH(0.03), dots); d2.position.set(-r0 * 0.8, 0.2, 0); seg.add(d2); }
          segs.push(seg); parent = seg;
        }
        segs[0].rotation.x = -0.35 * (i % 2 ? 1 : -1) * 0.3 - 0.25;
        beast.tent.push({ base, segs, ph: rand(0, 9), sp: rand(0.35, 0.6), y0: base.position.y });
      }
      beast.dots = dots; beast.tmat = tmat;
      H.beast = beast;
    }

    // ---------- pipes along the walls, cables sagging from the ceiling ----------
    function services() {
      const faces = [];
      for (let r = 0; r < game.rows; r++) for (let c = 0; c < game.cols; c++) if (tile(c, r) === '#') for (const [dc, dr] of DIR4) { const t = tile(c + dc, r + dr); if (t && !'#hjkg'.includes(t)) faces.push({ x: c * S + (dc * S) / 2, z: r * S + (dr * S) / 2, nx: dc, nz: dr }); }
      for (const f of faces) {
        if (Math.random() < 0.45) continue;
        const along = f.nx ? PI / 2 : 0, y = Math.random() < 0.7 ? 2.75 : 2.55, px = f.x + f.nx * 0.13, pz = f.z + f.nz * 0.13;
        add(C(0.06, 0.06, S, 8), Math.random() < 0.6 ? M.rust : M.dark, px, y, pz, PI / 2, along, 0);
        add(B(0.06, 0.05, 0.2), M.dark, px - f.nx * 0.06, y + 0.07, pz - f.nz * 0.06, 0, along, 0);
        if (Math.random() < 0.08) H.leaks.push({ x: px, y: y - 0.05, z: pz, rate: 1 });
      }
      for (let i = 0; i < 16; i++) {
        const t = pick(game.floors), x = t.c * S + rand(-0.6, 0.6), z = t.r * S + rand(-0.6, 0.6), a = rand(0, PI), l = rand(1.2, 2.4), sag = rand(0.4, 1.0);
        const p0 = new V3(x - Math.cos(a) * l / 2, WALL_H - 0.05, z - Math.sin(a) * l / 2), p2 = new V3(x + Math.cos(a) * l / 2, WALL_H - 0.05, z + Math.sin(a) * l / 2);
        const curve = new THREE.QuadraticBezierCurve3(p0, new V3(x, WALL_H - sag * 2, z), p2);
        const m = add(new THREE.TubeGeometry(curve, 12, 0.018, 4), M.cable, 0, 0, 0); m.castShadow = false;
      }
    }

    // ---------- the caustics: the light off the water crawling over the ceiling and the deck ----------
    function caustics() {
      const W = game.cols * S, D = game.rows * S, t = causticTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(game.cols / 1.6, game.rows / 1.6);
      for (const [y, op, rx] of [[WALL_H - 0.03, 0.2, PI / 2], [0.014, 0.07, -PI / 2]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: t, color: 0x4ad8c8, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
        m.rotation.x = rx; m.position.set(W / 2 - S / 2, y, D / 2 - S / 2); m.renderOrder = 1; m.userData.noCollide = true; sc.add(m);
      }
      H.caust.push(t);
    }

    // ---------- place everything ----------
    const pools = [];
    for (let r = 0; r < game.rows; r++) for (let c = 0; c < game.cols; c++) {
      const ch = tile(c, r), x = c * S, z = r * S;
      if (ch === 'A') tank(x, z);
      else if (ch === 'X') dissect(x, z);
      else if (ch === 'B') bunk(x, z);
      else if (ch === 'Y') mess(x, z);
      else if (ch === 'M') pump(x, z);
      else if (ch === 'K') growth(x, z);
      else if (ch === 'U') hanged(x, z);
      else if (ch === 'N') drowned(x, z);
      else if (ch === 'V') pools.push({ c, r });
      else if (ch === 'R') game.addLamp(x, z, th, true, 0xff2a1a); // emergency lighting, red (built with the map, like every other lamp)
    }
    if (pools.length) moonPool(pools);
    windows(); services(); caustics();
    SS.mergeStatic(root, sc);
  }

  // ======================= what moves =======================
  // (run by the ambience every frame: see js/ambience.js. Everything here only moves what the map already built.)
  SS.AMBIENCE = SS.AMBIENCE || {};
  SS.AMBIENCE.hadal = function (A, g) {
    const H = g.hadal; if (!H) return;
    const Au = SS.Audio, ok = () => Au && Au.ctx && !g.over && !g.paused;
    // ---- marine snow, drifting down through every room ----
    const nS = Math.round(320 * many()), snow = A.cloud(nS, 0.04, { color: 0xa8c8c0, opacity: 0.75 });
    const sp = new Float32Array(nS * 4);
    for (let i = 0; i < nS; i++) { sp[i * 4] = rand(-8, 8); sp[i * 4 + 1] = rand(0, WALL_H); sp[i * 4 + 2] = rand(-8, 8); sp[i * 4 + 3] = rand(0, 9); }
    // ---- bubbles: up through the tanks, out of the growths, breaking on the moon pool; the jet of water through the breach ----
    const src = [];
    for (const t of H.tanks) src.push({ x: t.x, z: t.z, y0: 0.6, y1: 2.3, r: 0.45, n: 9, sp: [0.35, 0.8] });
    for (const t of H.growths) src.push({ x: t.x, z: t.z, y0: 0.1, y1: 1.2, r: 0.5, n: 4, sp: [0.2, 0.4] });
    for (const p of H.pools) src.push({ x: p.x, z: p.z, y0: 0.2, y1: 0.45, r: Math.min(p.w, p.d) * 0.4, n: 10, sp: [0.25, 0.5] });
    const nB = src.reduce((a, s) => a + s.n, 0), bub = nB ? A.cloud(nB, 0.05, { color: 0xc8fff0, opacity: 0.8 }) : null, bs = [], bv = new Float32Array(nB * 4);
    src.forEach((s) => { for (let k = 0; k < s.n; k++) bs.push(s); });
    const putB = (i, first) => { const s = bs[i], a = rand(0, PI * 2), r = Math.sqrt(Math.random()) * s.r; bv[i * 4] = s.x + Math.cos(a) * r; bv[i * 4 + 1] = first ? rand(s.y0, s.y1) : s.y0; bv[i * 4 + 2] = s.z + Math.sin(a) * r; bv[i * 4 + 3] = rand(s.sp[0], s.sp[1]); };
    for (let i = 0; i < nB; i++) putB(i, true);
    // ---- drips from the leaks, and the spray through the breach ----
    const nD = H.leaks.length * 4 + H.jets.length * 70, drip = nD ? A.cloud(nD, 0.045, { color: 0xb8e8f0, opacity: 0.85 }) : null, dv = new Float32Array(nD * 6);
    const putD = (i) => {
      const j = i * 6;
      if (i < H.leaks.length * 4) { const L = H.leaks[(i / 4) | 0]; dv[j] = L.x + rand(-0.05, 0.05); dv[j + 1] = L.y; dv[j + 2] = L.z + rand(-0.05, 0.05); dv[j + 3] = 0; dv[j + 4] = -rand(0, 0.5); dv[j + 5] = 0; }
      else { const J = H.jets[((i - H.leaks.length * 4) / 70) | 0], sp2 = rand(4, 7), a = rand(-0.25, 0.25); dv[j] = J.x + rand(-0.1, 0.1); dv[j + 1] = J.y + rand(-0.1, 0.1); dv[j + 2] = J.z + rand(-0.1, 0.1); dv[j + 3] = (J.dx * Math.cos(a) - J.dz * Math.sin(a)) * sp2 + rand(-0.6, 0.6); dv[j + 4] = rand(-0.5, 1.2); dv[j + 5] = (J.dz * Math.cos(a) + J.dx * Math.sin(a)) * sp2 + rand(-0.6, 0.6); }
    };
    for (let i = 0; i < nD; i++) { putD(i); dv[i * 6 + 1] -= rand(0, 2); }
    // ---- the sounds of the place ----
    let soundT = rand(6, 12), gushT = 0;
    const wallNear = (cam) => { // a stretch of wall (or glass) within a few metres of you, to knock on
      const c0 = Math.round(cam.x / S), r0 = Math.round(cam.z / S), out = [];
      for (let r = r0 - 3; r <= r0 + 3; r++) for (let c = c0 - 3; c <= c0 + 3; c++) if ('#h'.includes(g.tile(c, r) || '.')) out.push({ x: c * S, y: 1.4, z: r * S });
      return out.length ? pick(out) : { x: cam.x + rand(-4, 4), y: 1.4, z: cam.z + rand(-4, 4) };
    };
    const knock = (pos) => { const out = Au.bus(pos, 0.4), n = pick([3, 3, 4, 2, 5]); for (let i = 0; i < n; i++) { const t = i * rand(0.42, 0.62); Au.thump(t, 0.6, out, 80); Au.burst(t, 0.3, 0.1, out, { color: 'brown', type: 'lowpass', f0: 240, q: 0.8, atk: 0.002 }); Au.clink(t, 0.025, out, 460, 0.5, [1, 2.76, 5.4]); } };
    const groan = (pos) => { const out = Au.bus(pos, 0.6); Au.burst(0, 3.4, 0.4, out, { color: 'brown', type: 'bandpass', f0: 190, f1: 90, q: 7, atk: 1.0, rate: 0.5 }); Au.burst(0.6, 2.4, 0.12, out, { color: 'pink', type: 'bandpass', f0: 640, f1: 380, q: 12, atk: 0.6, rate: 0.6 }); Au.sub(0.3, 48, 34, 2.8, 0.2, out, { atk: 0.8 }); };
    const ping = () => { for (const [d, v] of [[0, 0.03], [0.62, 0.012], [1.25, 0.005]]) Au.tone(1340, 0.8, 'sine', v, 1300, d, 0); };
    const call = (pos) => { const out = Au.bus(pos, 0.9); Au.burst(0, 5.5, 0.55, out, { color: 'brown', type: 'lowpass', f0: 160, f1: 55, q: 3, atk: 1.6, rate: 0.55 }); Au.sub(0, 42, 26, 5.5, 0.32, out, { atk: 1.6, drive: 6 }); Au.tone(58, 5, 'sawtooth', 0.045, 36, 0.4, 0); Au.tone(87, 4.2, 'sawtooth', 0.02, 61, 1.1, 0); };
    const whale = (pos) => { const out = Au.bus(pos, 0.9); Au.burst(0, 4, 0.3, out, { color: 'pink', type: 'bandpass', f0: 300, f1: 140, q: 18, atk: 1.4, rate: 0.5 }); Au.tone(rand(180, 240), 3.5, 'sine', 0.025, rand(90, 120), 0, 0); };
    const bk = H.beast;
    const tmpV = new V3(), tmpO = new THREE.Object3D();

    A.every((dt, cam, t) => {
      // snow
      { const P = snow.pos, K = snow.col;
        for (let i = 0; i < nS; i++) {
          const j = i * 4; sp[j + 1] -= dt * 0.06; if (sp[j + 1] < 0) { sp[j + 1] = WALL_H; sp[j] = rand(-8, 8); sp[j + 2] = rand(-8, 8); }
          let x = sp[j] + Math.sin(t * 0.3 + sp[j + 3]) * 0.25, z = sp[j + 2] + Math.cos(t * 0.25 + sp[j + 3]) * 0.25;
          x = cam.x + ((((x - cam.x) % 16) + 24) % 16) - 8; z = cam.z + ((((z - cam.z) % 16) + 24) % 16) - 8; // (always all round you)
          P[i * 3] = x; P[i * 3 + 1] = sp[j + 1]; P[i * 3 + 2] = z; const b = 0.35 + 0.25 * Math.sin(sp[j + 3] + t); K[i * 3] = K[i * 3 + 1] = K[i * 3 + 2] = b;
        }
        snow.flush(); }
      if (bub) { const P = bub.pos;
        for (let i = 0; i < nB; i++) { const j = i * 4; bv[j + 1] += bv[j + 3] * dt; if (bv[j + 1] > bs[i].y1) putB(i, false); P[i * 3] = bv[j] + Math.sin(t * 3 + i) * 0.02; P[i * 3 + 1] = bv[j + 1]; P[i * 3 + 2] = bv[j + 2] + Math.cos(t * 2.6 + i) * 0.02; }
        bub.flush(); }
      if (drip) { const P = drip.pos;
        for (let i = 0; i < nD; i++) { const j = i * 6; dv[j + 4] -= 9.8 * dt; dv[j] += dv[j + 3] * dt; dv[j + 1] += dv[j + 4] * dt; dv[j + 2] += dv[j + 5] * dt; if (dv[j + 1] < 0.02) putD(i); P[i * 3] = dv[j]; P[i * 3 + 1] = dv[j + 1]; P[i * 3 + 2] = dv[j + 2]; }
        drip.flush(); }
      // the caustics crawl
      for (const c of H.caust) c.offset.set(Math.sin(t * 0.11) * 0.6 + t * 0.012, Math.cos(t * 0.09) * 0.5);
      H.pus.emissiveIntensity = 0.8 + Math.sin(t * 1.7) * 0.45;
      if (H.slick) H.slick.rotation.z = t * 0.02;
      for (const b of H.blink) b.o.visible = Math.sin(t * b.f + b.ph) > 0;
      for (const s of H.swing) { s.o.rotation.x = Math.sin(t * 0.7 + s.ph) * s.a; s.o.rotation.z = Math.cos(t * 0.53 + s.ph) * s.a; s.o.rotation.y = s.ry + Math.sin(t * 0.2 + s.ph) * 0.3; }
      for (const f of H.floats) { f.o.position.y = f.y + Math.sin(t * 0.6 + f.ph) * f.a; f.o.position.x = f.x + Math.sin(t * 0.13 + f.ph) * f.drift; f.o.position.z = f.z + Math.cos(t * 0.11 + f.ph) * f.drift; f.o.rotation.y += f.spin * dt; }
      // the little eyes on the growths and in the tank follow you, and now and then dart away and back
      for (const e of H.eyes) {
        e.dart -= dt; if (e.dart < -rand(2, 6)) e.dart = rand(0.3, 0.8);
        tmpO.position.copy(e.g.position); tmpV.copy(cam); if (e.dart > 0) tmpV.add(new V3(Math.sin(e.ph + t) * 3, 0, Math.cos(e.ph) * 3)); tmpO.lookAt(tmpV);
        e.g.quaternion.slerp(tmpO.quaternion, 1 - Math.exp(-dt * 6));
        if (e.pupil) e.pupil.scale.x = e.r * 0.5 * (0.8 + 0.4 * Math.sin(t * 0.8 + e.ph));
      }
      // the hand in the moon pool
      for (const h of H.hands) {
        h.t -= dt;
        if (h.st === 'wait') { h.y = h.base; if (h.t <= 0 && Math.hypot(cam.x - h.o.position.x, cam.z - h.o.position.z) < 12) { h.st = 'up'; h.t = 2.6; if (ok()) { const out = Au.bus({ x: h.o.position.x, y: 0.3, z: h.o.position.z }, 0.3); for (let k = 0; k < 6; k++) Au.bubble(rand(300, 700), k * rand(0.05, 0.12), 0.08, out); Au.gush(0.8, 0.08, out, 0, 500); } } }
        else if (h.st === 'up') { h.y = Math.min(0.15, h.y + dt * 0.55); if (h.t <= 0) { h.st = 'reach'; h.t = rand(2.5, 4); } }
        else if (h.st === 'reach') { h.y = 0.15 + Math.sin(t * 2) * 0.03; if (h.t <= 0) { h.st = 'down'; h.t = 2; } }
        else { h.y -= dt * 0.9; if (h.y <= h.base) { h.st = 'wait'; h.t = rand(18, 40); } }
        h.o.position.y = h.y; h.o.rotation.z = Math.sin(t * 0.9) * 0.15; h.o.rotation.x = Math.cos(t * 0.7) * 0.12;
        h.fingers.forEach((f, k) => { f.rotation.x = h.st === 'reach' ? 0.3 + Math.sin(t * 6 + k) * 0.35 : 0.9; });
      }
      // ---- the thing outside ----
      if (bk) {
        const camOut = (cam.x - bk.cx) * bk.ox + (cam.z - bk.cz) * bk.oz, near = camOut > -6; // how close you are to the glass
        bk.t -= dt;
        if (bk.st === 'gone') { bk.vis = Math.max(0, bk.vis - dt * 0.3); if (near && bk.t > 6) bk.t = Math.min(bk.t, rand(2, 5)); if (bk.t <= 0) { bk.st = 'rise'; bk.t = 4.5; if (ok()) call(bk.eye.position); } }
        else if (bk.st === 'rise') { bk.vis = Math.min(1, bk.vis + dt / 4.5); if (bk.t <= 0) { bk.st = 'watch'; bk.t = rand(9, 15); bk.blinkT = rand(2, 4); } }
        else if (bk.st === 'watch') { bk.vis = 1; if (bk.t <= 0) { bk.st = 'sink'; bk.t = 5; } }
        else { bk.vis = Math.max(0, bk.vis - dt / 5); if (bk.t <= 0) { bk.st = 'gone'; bk.t = rand(28, 60); } }
        const v = bk.vis * bk.vis * (3 - 2 * bk.vis);
        for (const m of bk.mats) m.opacity = v * (m.userData && m.userData.maxA !== undefined ? m.userData.maxA : 1);
        for (const o of bk.eye.children) if (o.userData.maxA !== undefined) o.material.opacity = v * o.userData.maxA;
        bk.eye.visible = v > 0.01;
        const dist = bk.far - (bk.far - bk.near) * v;
        bk.eye.position.set(bk.cx + bk.ox * dist + Math.sin(t * 0.13) * 1.2, bk.y + Math.sin(t * 0.21) * 0.35, bk.cz + bk.oz * dist + Math.cos(t * 0.17) * 0.6);
        tmpO.position.copy(bk.eye.position); tmpO.lookAt(cam); bk.eye.quaternion.slerp(tmpO.quaternion, 1 - Math.exp(-dt * 1.4));
        // the slit opens wide when you come up to the glass
        bk.pupil.scale.x = 1.15 * (0.6 + clamp((camOut + 10) / 10, 0, 1) * 2.6);
        // blinks: the lids close over it, slowly, then open again
        if (bk.st === 'watch' && (bk.blinkT -= dt) <= 0) { bk.blink = 1; bk.blinkT = rand(4, 8); }
        bk.blink = Math.max(0, bk.blink - dt * 2.2); const shut = Math.sin(bk.blink * PI);
        for (const l of bk.lids) l.rotation.x = l.userData.lid > 0 ? -1.75 + shut * 1.75 : PI + 1.75 - shut * 1.75;
        // the arms: always some of them out there, writhing; more of them when it comes up
        for (const T of bk.tent) {
          T.base.position.y = T.y0 - 7 * (1 - Math.max(0.35, v));
          T.segs.forEach((s, k) => { s.rotation.x = (k ? 0 : -0.3) + Math.sin(t * T.sp + k * 0.55 + T.ph) * 0.22; s.rotation.z = Math.cos(t * T.sp * 0.8 + k * 0.7 + T.ph) * 0.2; });
        }
        bk.dots.opacity = 0.4 + 0.6 * Math.max(v, 0.3) * (0.6 + 0.4 * Math.sin(t * 2));
      }
      // ---- sounds ----
      if (!ok()) return;
      if ((soundT -= dt) <= 0) {
        soundT = rand(10, 24);
        const k = Math.random();
        if (k < 0.35) knock(wallNear(cam)); else if (k < 0.6) groan(wallNear(cam)); else if (k < 0.8) ping(); else whale({ x: cam.x + rand(-20, 20), y: 1, z: cam.z + rand(-20, 20) });
      }
      for (const J of H.jets) { const d = Math.hypot(cam.x - J.x, cam.z - J.z); if (d < 16 && (gushT -= dt) <= 0) { gushT = 1.3; Au.gush(1.5, 0.1 * clamp(1 - d / 16, 0, 1), Au.bus({ x: J.x, y: J.y, z: J.z }, 0.25), 0, 950); } }
    });
  };
})(window.SS);
