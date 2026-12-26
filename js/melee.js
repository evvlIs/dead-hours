// DEAD HOURS — melee weapons and their wall buys.
// Nine melee weapons (machete, nail bat, crowbar, lead pipe, cleaver, fire axe, katana, sledgehammer, reaper scythe), each map
// has two of them hanging on its walls: walk up, press E, pay with points, and hold it like a gun (fire swings it).
// The models are built the way the real things are made: blades with a spine, flats, a ground bevel and an edge; forged and
// painted heads; wooden, fiberglass, taped and silk-wrapped handles. All procedural (no image files), one mesh per weapon.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand, S = 2, UP = new V3(0, 1, 0);
  const SOLID = '#hjkg';
  const srand = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647; // a seeded random: the same marks every time

  // ---------------- textures (made once, on first use) ----------------
  let TX = null;
  function texs() {
    if (TX) return TX;
    const W = (w, h, f) => SS.tex(w, h, f), rgba = (r, g, b, a) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
    const noise = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${Math.random() * a})` : `rgba(0,0,0,${Math.random() * a})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5); } };
    const streaks = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${Math.random() * a})` : `rgba(0,0,0,${Math.random() * a})`; x.fillRect(Math.random() * w - w * 0.3, Math.random() * h, w * (0.3 + Math.random() * 0.9), Math.random() < 0.8 ? 1 : 2); } };
    // dried blood: smears wiped along the steel, clusters of fine spatter, small dried pools with a run. Seeded, so a blade's flat
    // and its edge get the same stains
    const blood = (x, w, h, n, b, seed) => {
      const rnd = srand(seed);
      for (let i = 0; i < n; i++) {
        const cx = (b[0] + rnd() * (b[1] - b[0])) * w, cy = (b[2] + rnd() * (b[3] - b[2])) * h, kind = rnd();
        if (kind < 0.45) { // a smear, thick where it started and trailing off
          const len = 8 + rnd() * 40, th = 0.8 + rnd() * 3, dir = rnd() < 0.5 ? 1 : -1, drift = (rnd() - 0.5) * 6;
          for (let k = 0; k < 12; k++) { const f = k / 11; x.fillStyle = rgba(58 + rnd() * 26, 4 + rnd() * 6, 3, (0.5 + rnd() * 0.25) * (1 - f * 0.75)); x.beginPath(); x.ellipse(cx + dir * f * len, cy + drift * f, th * (1.6 - f), th * (1 - f * 0.55), 0, 0, 7); x.fill(); }
        } else if (kind < 0.78) { // spatter
          for (let k = 0; k < 14; k++) { const r = 0.35 + rnd() * rnd() * 2; x.fillStyle = rgba(66 + rnd() * 40, 5, 4, 0.55 + rnd() * 0.35); x.beginPath(); x.arc(cx + (rnd() - 0.5) * 24, cy + (rnd() - 0.5) * 12, r, 0, 7); x.fill(); }
        } else { // a dried pool, ragged, and a run from it
          const r = 1.5 + rnd() * 4; x.fillStyle = rgba(52 + rnd() * 18, 4, 3, 0.72); x.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2, rr = r * (0.6 + rnd() * 0.7); x.lineTo(cx + Math.cos(a) * rr * 1.5, cy + Math.sin(a) * rr); } x.closePath(); x.fill();
          if (rnd() < 0.6) { x.fillStyle = 'rgba(58,4,3,0.62)'; x.fillRect(cx - 0.6, cy, 1.2, 3 + rnd() * 9); }
        }
      }
    };
    // blade textures run along the blade (u) and across it (v): the canvas top is the edge, the bottom the spine
    const T = {};
    T.coat = W(256, 64, (x, w, h) => { // the machete: black coating on carbon steel, worn bright along the edge and toward the tip
      x.fillStyle = '#242628'; x.fillRect(0, 0, w, h); noise(x, w, h, 1400, 0.08);
      for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(150,155,160,${0.06 + Math.random() * 0.16})`; x.fillRect(Math.random() * w, Math.pow(Math.random(), 3) * h * 0.7, 3 + Math.random() * 30, 0.6 + Math.random()); }
      blood(x, w, h, 26, [0.35, 1, 0, 0.7], 11);
    });
    T.edge = W(256, 64, (x, w, h) => { x.fillStyle = '#c4c8cc'; x.fillRect(0, 0, w, h); streaks(x, w, h, 260, 0.14); blood(x, w, h, 26, [0.35, 1, 0, 0.7], 11); });
    T.edgeClean = W(128, 32, (x, w, h) => { x.fillStyle = '#c8ccd0'; x.fillRect(0, 0, w, h); streaks(x, w, h, 140, 0.14); });
    T.satin = W(256, 64, (x, w, h) => { x.fillStyle = '#a2a7ac'; x.fillRect(0, 0, w, h); streaks(x, w, h, 300, 0.1); noise(x, w, h, 300, 0.08); });
    T.cleaver = W(256, 64, (x, w, h) => { // a butcher's cleaver: grey patina, water marks, old blood
      x.fillStyle = '#8e9296'; x.fillRect(0, 0, w, h); streaks(x, w, h, 260, 0.1);
      for (let i = 0; i < 40; i++) { x.fillStyle = rgba(70 + Math.random() * 30, 62 + Math.random() * 20, 50, 0.05 + Math.random() * 0.1); x.fillRect(Math.random() * w - 20, Math.random() * h, 20 + Math.random() * 90, 1 + Math.random() * 5); }
      blood(x, w, h, 34, [0.1, 1, 0, 0.85], 23);
    });
    T.cleaverEdge = W(256, 64, (x, w, h) => { x.fillStyle = '#c8ccd0'; x.fillRect(0, 0, w, h); streaks(x, w, h, 240, 0.12); blood(x, w, h, 34, [0.1, 1, 0, 0.85], 23); });
    // the knife (V). Its flat: blackened by hand, scratched, and somebody has kept count on it; its grind: two steels folded together, etched
    T.knife = W(512, 128, (x, w, h) => {
      x.fillStyle = '#1d1e21'; x.fillRect(0, 0, w, h); noise(x, w, h, 5200, 0.09); const rnd = srand(77);
      for (let k = 0; k < 90; k++) { x.strokeStyle = rgba(150, 156, 164, 0.05 + rnd() * 0.16); x.lineWidth = 0.5 + rnd() * 0.7; const px = rnd() * w, py = rnd() * h, l = 8 + rnd() * 70; x.beginPath(); x.moveTo(px, py); x.lineTo(px + l, py + (rnd() - 0.5) * 9); x.stroke(); }
      for (let k = 0; k < 26; k++) { x.fillStyle = rgba(92, 54, 34, 0.08 + rnd() * 0.16); x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 9, 1 + rnd() * 4, rnd() * 3, 0, 7); x.fill(); }
      x.lineCap = 'round'; for (let n = 0; n < 3; n++) for (let k = 0; k < 5; k++) { if (n === 2 && k > 2) break; const px = w * (0.05 + n * 0.062) + k * 5.4, a = k === 4; for (const [c, o, lw] of [['rgba(0,0,0,0.75)', 0.8, 2.2], ['rgba(196,200,206,0.85)', 0, 1.3]]) { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); if (a) { x.moveTo(px - 24, h * 0.66 + o); x.lineTo(px + 1, h * 0.52 + o); } else { x.moveTo(px + rnd() * 1.5, h * 0.5 + o); x.lineTo(px + 1.5 - rnd() * 3, h * 0.69 + o); } x.stroke(); } }
    });
    T.damask = W(512, 128, (x, w, h) => {
      x.fillStyle = '#6e747b'; x.fillRect(0, 0, w, h); const rnd = srand(909), P = [0, 1, 2, 3, 4].map(() => [rnd() * 6.3, 0.012 + rnd() * 0.05, 2 + rnd() * 9]), eye = [0, 1, 2, 3, 4, 5].map(() => [rnd() * w, rnd() * h, 14 + rnd() * 26]);
      const f = (px, y) => { let v = y; for (const [a, k, m] of P) v += Math.sin(px * k + a + y * 0.03) * m; for (const [ex, ey, er] of eye) { const d = Math.hypot((px - ex) * 0.45, y - ey) / er; if (d < 1) v += (1 - d) * (1 - d) * 26; } return v; };
      const im = x.getImageData(0, 0, w, h), D = im.data; for (let y = 0; y < h; y++) for (let px = 0; px < w; px++) { const v = f(px, y), q = 0.5 + 0.5 * Math.sin(v * 1.02), e = q * q * (3 - 2 * q), g = 46 + e * 70 + (e > 0.93 ? 34 : 0) + (((px * 7 + y * 13) % 5) - 2) * 1.6, o = (y * w + px) * 4; D[o] = g * 0.98; D[o + 1] = g; D[o + 2] = g * 1.045; } x.putImageData(im, 0, 0); noise(x, w, h, 900, 0.07);
    });
    T.cord = W(64, 64, (x, w, h) => { // oxblood cord, wound tight and black with use
      x.fillStyle = '#120507'; x.fillRect(0, 0, w, h); for (let k = -1; k < 5; k++) { const px = k * 16; for (let q = 0; q < 7; q++) { const a = Math.sin((q + 0.5) / 7 * PI); x.strokeStyle = rgba(13 + a * 50, 4 + a * 3, 6 + a * 5, 1); x.lineWidth = 2.4; x.beginPath(); x.moveTo(px + q * 2 + 1, -2); x.lineTo(px + 16 + q * 2 + 1, h + 2); x.stroke(); } }
      for (let k = 0; k < 160; k++) { x.strokeStyle = Math.random() < 0.6 ? 'rgba(0,0,0,0.3)' : 'rgba(170,70,66,0.1)'; x.lineWidth = 0.7; const px = Math.random() * w, py = Math.random() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 5, py - 3); x.stroke(); }
    });
    T.hamon = W(512, 64, (x, w, h) => { // the katana's polished face: dark steel, and along the edge the misty white of the hardened steel
      x.fillStyle = '#5c646a'; x.fillRect(0, 0, w, h); streaks(x, w, h, 140, 0.05);
      const rnd = srand(101), line = [];
      for (let i = 0; i <= w; i += 2) line.push(h * (0.46 + 0.1 * Math.sin(i * 0.09 + 1.3) + 0.06 * Math.sin(i * 0.23 + rnd() * 0.4) + 0.03 * Math.sin(i * 0.61)));
      for (let pass = 0; pass < 6; pass++) { // a soft border (nioi), then the frosted edge itself
        x.fillStyle = `rgba(214,220,222,${pass === 5 ? 0.92 : 0.12})`; const off = (5 - pass) * 1.6;
        x.beginPath(); x.moveTo(0, 0); for (let k = 0; k < line.length; k++) x.lineTo(k * 2, line[k] + off); x.lineTo(w, 0); x.closePath(); x.fill();
      }
      for (let i = 0; i < 500; i++) { const k = (rnd() * line.length) | 0; x.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.5})`; x.fillRect(k * 2 + rnd() * 2, line[k] + (rnd() - 0.5) * 7, 1, 1); } // bright crystals along the line (nie)
      x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(w * 0.953, 0, 1.2, h); // the line where the point begins (yokote)
      blood(x, w, h, 8, [0.6, 0.95, 0, 0.5], 103);
    });
    const paint = (col, seed, bl) => W(128, 128, (x, w, h) => { // paint chipped back to the steel (some of it rusting), scratched, and bloodied
      x.fillStyle = col; x.fillRect(0, 0, w, h); noise(x, w, h, 900, 0.1); const rnd = srand(seed);
      for (let i = 0; i < 70; i++) {
        const cx = rnd() * w, cy = rnd() * h, r = 0.6 + rnd() * rnd() * 3.5; x.fillStyle = rnd() < 0.6 ? 'rgba(70,72,74,0.9)' : 'rgba(96,52,26,0.85)';
        x.beginPath(); for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2, rr = r * (0.5 + rnd()); x.lineTo(cx + Math.cos(a) * rr * 1.4, cy + Math.sin(a) * rr); } x.closePath(); x.fill();
      }
      for (let i = 0; i < 30; i++) { x.strokeStyle = `rgba(200,200,200,${0.1 + rnd() * 0.25})`; x.lineWidth = 0.6; x.beginPath(); const px = rnd() * w, py = rnd() * h; x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 30, py + (rnd() - 0.5) * 6); x.stroke(); }
      blood(x, w, h, bl, [0, 1, 0, 1], seed + 1);
    });
    T.paintRed = paint('#a8160e', 31, 10); T.paintBar = paint('#8e1a12', 37, 6); T.paintBlack = paint('#232527', 41, 12);
    const wood = (base, line, seed, grime, bl, sz = 1) => W(256 * sz, 64 * sz, (x, w, h) => { // grain running along the handle, pores, grime and blood
      x.fillStyle = base; x.fillRect(0, 0, w, h); const rnd = srand(seed);
      for (let i = 0; i < 90 * sz; i++) {
        const y = rnd() * h, a = 0.08 + rnd() * 0.22; x.strokeStyle = rnd() < 0.7 ? `rgba(${line},${a})` : `rgba(255,235,200,${a * 0.5})`; x.lineWidth = (0.4 + rnd() * 1.4) * sz;
        x.beginPath(); x.moveTo(-10, y); for (let k = 1; k <= 8; k++) x.lineTo((k / 8) * (w + 20) - 10, y + Math.sin(k * 0.9 + i) * (1 + rnd() * 2.5)); x.stroke();
      }
      for (let i = 0; i < 260 * sz * sz; i++) { x.fillStyle = `rgba(${line},${0.1 + rnd() * 0.2})`; x.fillRect(rnd() * w, rnd() * h, (2 + rnd() * 6) * sz, 0.8 * sz); }
      if (grime) { const g = x.createLinearGradient(grime[0] * w, 0, grime[1] * w, 0); g.addColorStop(0, 'rgba(20,12,6,0.55)'); g.addColorStop(1, 'rgba(20,12,6,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
      if (bl) blood(x, w, h, bl[0], bl[1], seed + 3);
    });
    T.ash = wood('#c9a877', '90,60,30', 51, [1, 0.55], [70, [0.6, 0.98, 0, 1]], 2); // the bat (finer: it is seen up close)
    T.hickory = wood('#b98a58', '80,50,24', 53, [0, 0.22], [12, [0.82, 1, 0, 1]]); // the sledgehammer
    T.walnut = wood('#5a3a24', '30,16,8', 57, null, [6, [0, 1, 0, 1]]);         // knife scales
    T.char = wood('#2a211c', '8,5,3', 59, null, null);                          // the scythe's snath, stained black
    T.fiber = W(128, 64, (x, w, h) => { x.fillStyle = '#d4a422'; x.fillRect(0, 0, w, h); streaks(x, w, h, 160, 0.08); noise(x, w, h, 500, 0.06); for (let i = 0; i < 10; i++) { x.fillStyle = `rgba(40,25,10,${0.1 + Math.random() * 0.15})`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 2 + Math.random() * 4, 0, 0, 7); x.fill(); } });
    T.rubber = W(64, 64, (x, w, h) => { x.fillStyle = '#18181a'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(i, 0, 3, h); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(i + 4, 0, 2, h); } noise(x, w, h, 300, 0.12); });
    T.tape = W(64, 64, (x, w, h) => { // grip tape wound in a spiral: the overlapping edges run diagonally
      x.fillStyle = '#222224'; x.fillRect(0, 0, w, h); noise(x, w, h, 500, 0.12); x.lineWidth = 2;
      for (let k = -2; k <= 2; k++) { x.strokeStyle = 'rgba(255,255,255,0.13)'; x.beginPath(); x.moveTo((k * w) / 2, h); x.lineTo((k * w) / 2 + w, 0); x.stroke(); x.strokeStyle = 'rgba(0,0,0,0.6)'; x.beginPath(); x.moveTo((k * w) / 2 + 2, h); x.lineTo((k * w) / 2 + w + 2, 0); x.stroke(); }
    });
    T.duct = W(128, 128, (x, w, h) => { // silver duct tape: the cloth weave, wrinkles, the edge of each turn, grime
      x.fillStyle = '#8c9092'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 3) { x.fillStyle = 'rgba(0,0,0,0.05)'; x.fillRect(i, 0, 1, h); } for (let j = 0; j < h; j += 3) { x.fillStyle = 'rgba(255,255,255,0.04)'; x.fillRect(0, j, w, 1); }
      for (let i = 0; i < 26; i++) { const px = Math.random() * w, py = Math.random() * h; x.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${0.08 + Math.random() * 0.1})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 20, py + (Math.random() - 0.5) * 50); x.stroke(); }
      x.lineWidth = 2; for (let k = -1; k <= 1; k++) { x.strokeStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.moveTo(k * w, h); x.lineTo(k * w + w, 0); x.stroke(); }
      noise(x, w, h, 600, 0.12); blood(x, w, h, 6, [0, 1, 0, 1], 71);
    });
    T.galv = W(256, 128, (x, w, h) => { // galvanised steel: the zinc's crystal spangle, white rust, rust streaks
      x.fillStyle = '#8d9290'; x.fillRect(0, 0, w, h); const rnd = srand(81);
      for (let i = 0; i < 70; i++) { const cx = rnd() * w, cy = rnd() * h, r = 4 + rnd() * 12, l = 120 + rnd() * 40; x.fillStyle = rgba(l, l + 4, l + 2, 0.25); x.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + rnd(); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.fill(); }
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(225,228,222,${0.15 + rnd() * 0.3})`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 0.6 + rnd() * 2.4, 0, 7); x.fill(); }
      for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(110,56,22,${0.2 + rnd() * 0.3})`; x.fillRect(rnd() * w, rnd() * h, 10 + rnd() * 30, 1 + rnd() * 3); }
      noise(x, w, h, 1400, 0.12); blood(x, w, h, 22, [0.6, 1, 0, 1], 83);
    });
    T.iron = W(128, 128, (x, w, h) => { // forged iron: hammer marks, mill scale, a bloom of rust
      x.fillStyle = '#3c3a38'; x.fillRect(0, 0, w, h); const rnd = srand(91);
      for (let i = 0; i < 60; i++) { const r = 3 + rnd() * 9, l = rnd() < 0.5 ? 0 : 255; x.fillStyle = rgba(l, l, l, 0.04 + rnd() * 0.06); x.beginPath(); x.ellipse(rnd() * w, rnd() * h, r * 1.3, r, rnd() * 3, 0, 7); x.fill(); }
      for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(100,48,20,${0.1 + rnd() * 0.2})`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 2 + rnd() * 7, 0, 7); x.fill(); }
      noise(x, w, h, 900, 0.14);
    });
    const ito = (bump) => W(128, 128, (x, w, h) => { // the katana grip: silk cord crossing in diamonds over white ray skin
      x.fillStyle = bump ? '#202020' : '#e4dccb'; x.fillRect(0, 0, w, h);
      if (!bump) for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(255,255,250,${0.4 + Math.random() * 0.5})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 0.8 + Math.random() * 1.6, 0, 7); x.fill(); x.fillStyle = 'rgba(120,100,70,0.25)'; x.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
      const band = (x0, y0, x1, y1, lw, col) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
      for (const [lw, col] of bump ? [[w * 0.3, '#b8b8b8'], [w * 0.16, '#ffffff']] : [[w * 0.3, '#141319'], [w * 0.14, '#2a2834']]) for (const o of [-w, 0, w]) { band(o, 0, o + w, h, lw, col); band(o, h, o + w, 0, lw, col); }
      x.fillStyle = bump ? '#c8c8c8' : '#141319'; x.fillRect(0, h * 0.4, w, h * 0.2); // solid along the grip's edges, where the cord twists
    });
    T.ito = ito(false); T.itoBump = ito(true);
    T.leather = W(128, 32, (x, w, h) => { for (let i = 0; i < w; i += 7) { const l = 70 + Math.random() * 30; x.fillStyle = rgba(l + 20, l * 0.62, l * 0.38, 1); x.fillRect(i, 0, 7, h); x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(i, 0, 1, h); } noise(x, w, h, 300, 0.15); });
    T.bone = W(64, 64, (x, w, h) => { x.fillStyle = '#d0c4a2'; x.fillRect(0, 0, w, h); noise(x, w, h, 400, 0.12); for (let i = 0; i < 6; i++) { x.strokeStyle = 'rgba(90,70,40,0.35)'; x.lineWidth = 0.7; x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (Math.random() - 0.5) * 12; py += Math.random() * 8; x.lineTo(px, py); } x.stroke(); } });
    T.glow = W(256, 32, (x, w, h) => { // the scythe's edge: white hot at the edge, cooling across the bevel
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#a05030'); g.addColorStop(1, '#100604'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.5})`; x.fillRect(Math.random() * w, Math.random() * h * 0.6, 4 + Math.random() * 18, 1 + Math.random() * 3); }
    });
    return (TX = T);
  }
  // a dim room for the metal to reflect (there is no other environment map in the game): a lighter ceiling, a dark floor,
  // a couple of soft lights. It keeps steel looking like steel instead of flat grey
  function envCube() {
    const face = (top, mid, bot, spot) => SS.canvas(32, 32, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(0.5, mid); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (spot) { const r = x.createRadialGradient(spot[0] * w, spot[1] * h, 0, spot[0] * w, spot[1] * h, spot[2] * w); r.addColorStop(0, spot[3]); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); }
    });
    const side = (spot) => face('#7a736a', '#38332f', '#0e0c0b', spot);
    const t = new THREE.CubeTexture([side([0.3, 0.3, 0.35, 'rgba(255,240,220,0.9)']), side(null), face('#9a948a', '#9a948a', '#9a948a', [0.5, 0.5, 0.5, 'rgba(255,250,240,0.9)']), face('#0a0808', '#0a0808', '#0a0808', null), side([0.7, 0.35, 0.3, 'rgba(255,220,190,0.6)']), side(null)]);
    t.needsUpdate = true; return t;
  }

  // ---------------- materials ----------------
  let MM = null;
  function mats() {
    if (MM) return MM;
    const T = texs(), env = envCube();
    const std = (c, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: rough, metalness: metal }, extra || {}));
    const met = (c, map, rough, metal, extra) => std(c, rough, metal, Object.assign({ map: map || null, envMap: env, envMapIntensity: 0.5 }, extra || {}));
    MM = {
      iron: std(0x3a3c40, 0.5, 0.6), // the hooks the wall buys hang on
      coat: met(0xffffff, T.coat, 0.55, 0.35, { envMapIntensity: 0.3 }), edge: met(0xffffff, T.edge, 0.18, 1, { envMapIntensity: 0.9 }), edgeClean: met(0xffffff, T.edgeClean, 0.18, 1, { envMapIntensity: 0.9 }),
      satin: met(0xffffff, T.satin, 0.34, 0.92), knife: met(0xffffff, T.knife, 0.46, 0.55), damask: met(0xffffff, T.damask, 0.33, 0.9, { envMapIntensity: 0.75 }), blackIron: met(0x4a4c52, T.satin, 0.34, 0.92, { envMapIntensity: 0.6 }), kRed: std(0x4c0206, 0.2, 0.1, { emissive: 0x2a0103, envMap: env, envMapIntensity: 0.6 }), cord: std(0xffffff, 0.8, 0, { map: T.cord, bumpMap: T.cord, bumpScale: 0.004 }),
      cleaverSteel: met(0xffffff, T.cleaver, 0.38, 0.88), cleaverEdge: met(0xffffff, T.cleaverEdge, 0.18, 1, { envMapIntensity: 0.9 }),
      burnish: met(0x6a7076, T.satin, 0.2, 0.95), hamon: met(0xffffff, T.hamon, 0.14, 0.95, { envMapIntensity: 0.7 }),
      habaki: met(0xc08a42, null, 0.24, 1), shakudo: met(0x2a2622, null, 0.32, 0.9), gold: met(0xd8aa48, null, 0.28, 1), brass: met(0xc09a48, null, 0.3, 1),
      ito: std(0xffffff, 0.82, 0, { map: T.ito, bumpMap: T.itoBump, bumpScale: 0.006 }),
      axePaint: std(0xffffff, 0.45, 0.2, { map: T.paintRed }), barPaint: std(0xffffff, 0.5, 0.3, { map: T.paintBar }), paintBlack: std(0xffffff, 0.55, 0.35, { map: T.paintBlack }),
      fiberglass: std(0xffffff, 0.42, 0, { map: T.fiber }), rubber: std(0xffffff, 0.92, 0, { map: T.rubber, bumpMap: T.rubber, bumpScale: 0.006 }),
      ash: std(0xffffff, 0.62, 0, { map: T.ash }), hickory: std(0xffffff, 0.6, 0, { map: T.hickory }), walnut: std(0xffffff, 0.48, 0, { map: T.walnut }), charWood: std(0xffffff, 0.7, 0, { map: T.char }),
      tape: std(0xffffff, 0.88, 0, { map: T.tape, bumpMap: T.tape, bumpScale: 0.004 }), duct: std(0xffffff, 0.55, 0.2, { map: T.duct, bumpMap: T.duct, bumpScale: 0.003 }),
      leather: std(0xffffff, 0.72, 0, { map: T.leather, bumpMap: T.leather, bumpScale: 0.004 }),
      nail: met(0x7a6a5a, null, 0.55, 0.75), wire: met(0x6a6660, null, 0.55, 0.85),
      galv: met(0xffffff, T.galv, 0.68, 0.45, { envMapIntensity: 0.35 }), malleable: met(0xb0aaa4, T.iron, 0.6, 0.6), face: met(0xd0d4d8, T.satin, 0.4, 0.95), forged: met(0xffffff, T.iron, 0.6, 0.7),
      boneT: std(0xffffff, 0.72, 0, { map: T.bone }),
      ember: std(0x1c0c08, 0.4, 0.6, { emissive: 0xff5a1a, emissiveIntensity: 2.2, emissiveMap: T.glow }),
      hole: new THREE.MeshBasicMaterial({ color: 0x040404 }),
    };
    return MM;
  }

  // ---------------- shape builders ----------------
  // A geometry made of strips: each strip is a grid (rows x columns) with its own vertices, so the creases between strips stay
  // sharp while each strip is smooth along its rows. Rows advance along the piece; the columns go counter-clockwise round it
  // seen from where the rows are heading (that way the faces point outward). Each strip has a material index.
  class Build {
    constructor() { this.p = []; this.uv = []; this.ix = []; this.gr = []; this.wraps = []; this.keep = []; }
    strip(rows, mat, uvf, wrap) {
      const base = this.p.length / 3, nr = rows.length, nc = rows[0].length, s0 = this.ix.length;
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { const v = rows[r][c]; this.p.push(v.x, v.y, v.z); const t = uvf ? uvf(v, r, c, nr, nc) : [r / (nr - 1), c / (nc - 1)]; this.uv.push(t[0], t[1]); }
      for (let r = 0; r < nr - 1; r++) for (let c = 0; c < nc - 1; c++) { const a = base + r * nc + c, b = a + 1, d = a + nc, e = d + 1; this.ix.push(a, b, d, b, e, d); }
      this.gr.push([s0, this.ix.length - s0, mat || 0]); if (wrap) this.wraps.push([base, nr, nc]);
    }
    fan(pts, mat, uvf) { // a flat convex cap, its points counter-clockwise seen from the side it faces
      const base = this.p.length / 3, s0 = this.ix.length;
      for (const v of pts) { this.p.push(v.x, v.y, v.z); const t = uvf ? uvf(v) : [0, 0]; this.uv.push(t[0], t[1]); }
      for (let k = 1; k < pts.length - 1; k++) this.ix.push(base, base + k, base + k + 1);
      this.gr.push([s0, this.ix.length - s0, mat || 0]);
    }
    addGeo(geo, mtx, mat) { // an ordinary geometry (a sphere, an extruded shape), placed by a matrix; it keeps its own normals
      const g = geo.clone().applyMatrix4(mtx), P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal, base = this.p.length / 3, s0 = this.ix.length;
      for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
      if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.ix.push(base + i);
      this.gr.push([s0, this.ix.length - s0, mat || 0]); if (N) this.keep.push([base, N.array.slice()]);
      g.dispose();
    }
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setIndex(this.ix); g.computeVertexNormals();
      const N = g.attributes.normal;
      for (const [base, nr, nc] of this.wraps) for (let r = 0; r < nr; r++) { // the seam of a strip that wraps all the way round
        const a = base + r * nc, b = a + nc - 1, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1;
        N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l);
      }
      for (const [base, arr] of this.keep) N.array.set(arr, base * 3);
      const ms = [...new Set(this.gr.map((q) => q[2]))].sort((a, b) => a - b);
      if (ms.length > 1) { // one draw group per material
        const out = [];
        for (const m of ms) { const s0 = out.length; for (const [s, c, mm] of this.gr) if (mm === m) for (let k = s; k < s + c; k++) out.push(this.ix[k]); g.addGroup(s0, out.length - s0, m); }
        g.setIndex(out);
      }
      g.computeBoundingSphere(); return g;
    }
  }
  // sweep a cross-section along a path (V3[]). sec(i, t) gives the section at path point i: [a, b] pairs, counter-clockwise
  // (a along the frame's side axis, b along its up axis), the same count every time. sharp: every side gets its own vertices
  function sweep(B, path, sec, o = {}) {
    const mat = o.mat || 0, n = path.length, T = [], up = o.up || UP, us = o.us || 1, vs = o.vs || 1;
    for (let i = 0; i < n; i++) T.push(path[Math.min(n - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize());
    const side = new V3().crossVectors(up, T[0]); if (side.lengthSq() < 1e-8) side.set(1, 0, 0); side.normalize();
    const rings = [], dist = [0];
    for (let i = 0; i < n; i++) {
      if (i) {
        const ax = new V3().crossVectors(T[i - 1], T[i]), sn = ax.length();
        if (sn > 1e-7) side.applyAxisAngle(ax.divideScalar(sn), Math.atan2(sn, T[i - 1].dot(T[i])));
        side.addScaledVector(T[i], -side.dot(T[i])).normalize(); dist.push(dist[i - 1] + path[i].distanceTo(path[i - 1]));
      }
      const upv = new V3().crossVectors(T[i], side);
      rings.push(sec(i, i / (n - 1)).map(([a, b]) => path[i].clone().addScaledVector(side, a).addScaledVector(upv, b)));
    }
    const m = rings[0].length;
    if (o.sharp) for (let k = 0; k < m; k++) B.strip(rings.map((R) => [R[k], R[(k + 1) % m]]), mat, (v, r, c) => [dist[r] * us, ((k + c) / m) * vs]);
    else B.strip(rings.map((R) => R.concat([R[0]])), mat, (v, r, c, nr, nc) => [dist[r] * us, (c / (nc - 1)) * vs], true);
    const cm = o.capMat === undefined ? mat : o.capMat, cuv = (v) => [v.x * 20, v.y * 20];
    if (o.cap0 !== false) B.fan(rings[0].slice().reverse(), cm, cuv);
    if (o.cap1 !== false) B.fan(rings[n - 1], cm, cuv);
    return rings;
  }
  // a blade. Each station lists points across it from the spine to the edge, [y, z, half thickness], in the blade's plane
  // (x is the thickness). mats[k] is the material of the band from point k to k+1 (on both faces). Faces point outward when
  // the stations advance with the edge on the +y side of their heading. local: bands whose texture v runs 0..1 across the band
  // itself (the katana's temper line) instead of across the whole blade. ridge: a peaked spine
  function blade(B, st, mats, o = {}) {
    const n = st.length, m = st[0].length, spine = o.spine === undefined ? mats[0] : o.spine, local = o.local || [], R = o.ridge || 0;
    const P = st.map((row) => row.map(([y, z, t]) => [new V3(t, y, z), new V3(-t, y, z)]));
    const len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(st[i][0][0] - st[i - 1][0][0], st[i][0][1] - st[i - 1][0][1]));
    const L = len[n - 1] || 1, pl = o.planar, puv = pl ? (v) => [v.z * pl, v.y * pl] : null, acc = st.map((row) => { const a = [0]; for (let k = 1; k < m; k++) a.push(a[k - 1] + Math.hypot(row[k][0] - row[k - 1][0], row[k][1] - row[k - 1][1])); return a.map((q) => q / (a[m - 1] || 1)); });
    for (let k = 0; k < m - 1; k++) {
      const lv = local.includes(k);
      B.strip(P.map((row) => [row[k][0], row[k + 1][0]]), mats[k], puv || ((v, r, c) => [len[r] / L, lv ? c : acc[r][k + c]]));         // the +x face, spine toward edge
      B.strip(P.map((row) => [row[k + 1][1], row[k][1]]), mats[k], puv || ((v, r, c) => [len[r] / L, lv ? 1 - c : acc[r][k + 1 - c]])); // the -x face, edge toward spine
    }
    B.strip(P.map((row) => [row[m - 1][0], row[m - 1][1]]), mats[m - 2], (v, r) => [len[r] / L, 1]); // across the edge
    const back = (i) => { const [y, z] = st[i][0], [y1, z1] = st[i][1], l = Math.hypot(y - y1, z - z1) || 1; return new V3(0, y + ((y - y1) / l) * R, z + ((z - z1) / l) * R); };
    if (R) { B.strip(P.map((row, i) => [row[0][1], back(i)]), spine, (v, r) => [len[r] / L, 0]); B.strip(P.map((row, i) => [back(i), row[0][0]]), spine, (v, r) => [len[r] / L, 0]); }
    else B.strip(P.map((row) => [row[0][1], row[0][0]]), spine, (v, r) => [len[r] / L, 0]);
    const sec = (i) => P[i].map((q) => q[0]).concat(P[i].map((q) => q[1]).reverse(), R ? [back(i)] : []);
    if (o.cap0 !== false) B.fan(sec(0).reverse(), mats[0]);
    if (o.cap1) B.fan(sec(n - 1), mats[0]);
  }
  const oval = (rx, ry, n = 16, rot = 0) => { const o = []; for (let k = 0; k < n; k++) { const a = rot + (k / n) * PI * 2; o.push([Math.cos(a) * rx, Math.sin(a) * ry]); } return o; };
  const chamfered = (hx, hy, c) => [[hx, -hy + c], [hx, hy - c], [hx - c, hy], [-hx + c, hy], [-hx, hy - c], [-hx, -hy + c], [-hx + c, -hy], [hx - c, -hy]];
  const roundRect = (hx, hy, r, n = 3) => { const o = []; for (const [cx, cy, a0] of [[hx - r, -hy + r, -PI / 2], [hx - r, hy - r, 0], [-hx + r, hy - r, PI / 2], [-hx + r, -hy + r, PI]]) for (let k = 0; k <= n; k++) { const a = a0 + (k / n) * (PI / 2); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  const along = (z0, z1, n) => { const p = []; for (let i = 0; i <= n; i++) p.push(new V3(0, 0, z0 + ((z1 - z0) * i) / n)); return p; };
  const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const MX = (x, y, z, sx = 1, sy = 1, sz = 1, q = new THREE.Quaternion()) => new THREE.Matrix4().compose(new V3(x, y, z), q, new V3(sx, sy, sz));

  // ---------------- the weapons (the hand at the origin, the business end toward +z, edges toward +y) ----------------
  // each returns its geometry and the names of its materials (in the order of its material indices)
  const MODELS = {
    axe() { // a pick-head fire axe: a red head with a ground edge, a yellow fiberglass handle, a black rubber grip
      const B = new Build(), Y = new V3(0, 0, 1); // 0 fiberglass, 1 rubber, 2 red paint, 3 bare edge
      const hr = (z) => { const k = Math.min(1, Math.max(0, (z + 0.15) / 0.86)); return [0.0127 + k * 0.0024, 0.0166 + k * 0.0034]; };
      const hp = along(0.06, 0.701, 24);
      sweep(B, hp, (i) => { const [rx, ry] = hr(hp[i].z); return oval(rx, ry, 18); }, { mat: 0, us: 1.6, cap0: false });
      const gp = along(-0.152, 0.074, 22);
      sweep(B, gp, (i) => { const z = gp[i].z, [rx, ry] = hr(z), k = (1 + Math.pow(Math.max(0, (-0.112 - z) / 0.04), 1.6) * 0.3) * (z > 0.064 ? 1 - ((z - 0.064) / 0.01) * 0.07 : 1); return oval((rx + 0.0017) * k, (ry + 0.0017) * k, 18); }, { mat: 1, us: 14 });
      const hz = 0.662;
      sweep(B, [new V3(0, -0.034, hz), new V3(0, 0.034, hz)], () => roundRect(0.0178, 0.04, 0.008), { mat: 2, up: Y }); // the eye, round the handle
      const zh = -0.104, zt = 0.054, zm = (zh + zt) / 2, hw = (zt - zh) / 2, st = [];
      for (let i = 0; i <= 30; i++) { // the bit: thick at the eye, flaring to a long curved edge (bearded below), ground bright along it
        const t = i / 30, z = zh + (zt - zh) * (0.5 - 0.5 * Math.cos(t * PI)), az = (z - zm) / hw;
        const e = 0.176 - 0.03 * az * az, fl = z > 0.036 ? (z - 0.036) / (zt - 0.036) : z < -0.036 ? (-0.036 - z) / (-0.036 - zh) : 0, s = 0.03 + (e - 0.03) * Math.pow(fl, z < 0 ? 1.45 : 2.2);
        const ts = Math.max(0.0005, 0.0168 * (1 - 0.92 * Math.pow(fl, 0.75)));
        st.push([[s, hz + z, ts], [Math.max(s, e - 0.016), hz + z, Math.min(ts, 0.0029)], [e, hz + z, 0.0004]]);
      }
      blade(B, st, [2, 3], { cap0: true, cap1: true, planar: 7 });
      for (const [t0, t1, m] of [[0, 0.7, 2], [0.7, 1, 3]]) { // the pick, painted, its point ground bare
        const ts = [], pp = []; for (let i = 0; i <= 7; i++) { const t = t0 + ((t1 - t0) * i) / 7; ts.push(t); pp.push(new V3(0, -0.028 - t * 0.138, hz - t * t * 0.014)); }
        sweep(B, pp, (i) => { const k = 1 - ts[i] * 0.93; return chamfered(0.0152 * k, 0.018 * k, 0.0046 * k); }, { mat: m, sharp: true, up: Y, cap0: false, cap1: t1 === 1 });
      }
      return [B.build(), ['fiberglass', 'rubber', 'axePaint', 'edge']];
    },
    machete() { // a long machete: black-coated carbon steel with a fresh bright edge, hardwood scales on a full tang, brass rivets
      const B = new Build(), st = [], z0 = 0.048, z1 = 0.528; // 0 coating, 1 edge, 2 wood, 3 steel, 4 brass
      for (let i = 0; i <= 34; i++) {
        const t = i / 34, z = z0 + (z1 - z0) * (1 - Math.pow(1 - t, 1.7)), s = -0.0135 + 0.0175 * Math.pow(Math.max(0, (z - 0.43) / (z1 - 0.43)), 2.2);
        let e = 0.031 + 0.018 * ss(0.05, 0.36, z); if (z > 0.405) e -= (e - s) * Math.pow((z - 0.405) / (z1 - 0.405), 2.4); e = Math.max(e, s + 0.0004);
        const bw = Math.min(0.0065 * ss(0.05, 0.09, z), (e - s) * 0.5), tip = Math.pow(Math.max(0, (z - 0.49) / (z1 - 0.49)), 1.5), ts = (0.00135 - 0.0006 * ss(0.3, z1, z)) * (1 - 0.75 * tip);
        st.push([[s, z, ts], [e - bw, z, Math.min(ts, 0.00055)], [e, z, 0.00016]]);
      }
      blade(B, st, [0, 1]);
      handle(B, 0.046, -0.159, 0.0112, 0.0156, 0.0075, [2, 3, 4], [-0.118, -0.064, -0.012]);
      return [B.build(), ['coat', 'edge', 'walnut', 'satin', 'brass']];
    },
    cleaver() { // a heavy butcher's cleaver: a thick spine, a steep edge, the hanging hole, a riveted wooden handle
      const B = new Build(), st = []; // 0 steel, 1 edge, 2 wood, 3 bolster and rivets, 4 the hole
      for (let i = 0; i <= 18; i++) { const t = i / 18, z = 0.05 + t * 0.218, e = 0.103 + 0.006 * Math.sin(t * PI * 0.9) - Math.pow(Math.max(0, (t - 0.88) / 0.12), 2) * 0.013; st.push([[-0.0125, z, 0.0029], [e - 0.011, z, 0.0012], [e, z, 0.0003]]); }
      blade(B, st, [0, 1], { cap1: true });
      const q = new THREE.Quaternion();
      for (const sx of [-1, 1]) {
        B.addGeo(SS.geo('mHole', () => new THREE.CircleGeometry(0.0085, 20)), MX(sx * 0.0029, 0.0045, 0.243, 1, 1, 1, q.setFromAxisAngle(UP, (sx * PI) / 2)), 4);
        B.addGeo(SS.geo('mHoleRim', () => new THREE.TorusGeometry(0.0085, 0.0008, 4, 20)), MX(sx * 0.0026, 0.0045, 0.243, 1, 1, 1, q.setFromAxisAngle(UP, PI / 2)), 1);
      }
      handle(B, 0.052, -0.158, 0.0118, 0.0158, 0, [2, 3, 3], [-0.122, -0.068, -0.014]);
      return [B.build(), ['cleaverSteel', 'cleaverEdge', 'walnut', 'satin', 'hole']];
    },
    katana() { // the blade curving away from its edge, a misty temper line, a brass collar, an iron guard, a silk-wrapped grip
      const B = new Build(); // 0 burnished steel, 1 the polished face and its temper line, 2 brass, 3 iron, 4 dark bronze, 5 silk wrap, 6 gold
      const zb = 0.152, zy = 0.832, zt = 0.868, cv = (z) => -0.024 * Math.pow((z - zb) / (zt - zb), 2), st = [];
      for (let i = 0; i <= 42; i++) {
        const kis = i > 30, k = kis ? Math.sin((((i - 30) / 12) * PI) / 2) : 0, z = kis ? zy + (zt - zy) * k : zb + ((zy - zb) * i) / 30;
        const w = 0.031 - 0.0086 * Math.min(1, (z - zb) / (zy - zb)), s = cv(z) - w * 0.5, fk = Math.sqrt(Math.max(0, 1 - k * k)), ew = w * fk, q = (z - zb) / (zt - zb), th = (1 - 0.3 * q) * (0.15 + 0.85 * fk);
        st.push([[s, z, 0.0026 * th], [s + Math.max(0.0001, Math.min(w * 0.3, ew * 0.9)), z, 0.0035 * th], [s + Math.max(ew, 0.0003), z, 0.00025]]);
      }
      blade(B, st, [0, 1], { ridge: 0.0011, local: [1] });
      const s0 = -0.0155, hab = (k) => [[0.0052 * k, s0 - 0.0019], [0.0059 * k, s0 + 0.0093], [0.0027 * k, s0 + 0.0331], [-0.0027 * k, s0 + 0.0331], [-0.0059 * k, s0 + 0.0093], [-0.0052 * k, s0 - 0.0019]];
      sweep(B, [new V3(0, 0, 0.1389), new V3(0, 0, 0.184)], (i) => hab(i ? 1 : 1.12), { mat: 2, sharp: true }); // the habaki
      for (const z of [0.1302, 0.1378]) sweep(B, [new V3(0, 0, z - 0.0011), new V3(0, 0, z + 0.0011)], () => oval(0.0152, 0.0226, 20), { mat: 2 }); // washers
      const tsuba = SS.geo('mTsuba', () => { // the guard: an iron oval with two half-moon openings
        const sh = new THREE.Shape(); sh.absellipse(0, 0, 0.0365, 0.0405, 0, PI * 2, false, 0);
        for (const sx of [-1, 1]) { const h = new THREE.Path(); h.moveTo(sx * 0.0175, -0.0085); h.lineTo(sx * 0.0175, 0.0085); h.absarc(sx * 0.0175, 0, 0.0085, PI / 2, -PI / 2, sx > 0); sh.holes.push(h); }
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0042, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0007, bevelSegments: 1, curveSegments: 26 });
        g.translate(0, 0, -0.0021); const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 14, U.getY(i) * 14); return g;
      });
      B.addGeo(tsuba, MX(0, 0, 0.134), 3);
      sweep(B, along(0.1142, 0.1292, 2), (i) => oval(0.0138 + i * 0.0003, 0.0178 + i * 0.0003, 20), { mat: 4 }); // the collar
      sweep(B, along(-0.113, 0.1145, 34), (i, t) => { const k = 1 - 0.035 * Math.sin(PI * t); return oval(0.0124 * k, 0.0163 * k, 20); }, { mat: 5, us: 31, vs: 2, cap0: false, cap1: false }); // the wrapped grip
      const ks = [1.04, 1.06, 1.0, 0.82, 0.45];
      sweep(B, [-0.113, -0.119, -0.1245, -0.1285, -0.131].map((z) => new V3(0, 0, z)), (i) => oval(0.0124 * ks[i], 0.0163 * ks[i], 20), { mat: 4, cap0: false }); // the pommel cap
      for (const [sx, z] of [[1, 0.025], [-1, -0.03]]) B.addGeo(SS.geo('mMenuki', () => new THREE.SphereGeometry(1, 10, 6)), MX(sx * 0.0121, 0, z, 0.0022, 0.0055, 0.015), 6); // gold ornaments under the wrap
      return [B.build(), ['burnish', 'hamon', 'habaki', 'forged', 'shakudo', 'ito', 'gold']];
    },
    sledge() { // a ten-pound sledgehammer: a forged octagonal head painted black, bare striking faces, a hickory handle wedged in
      const B = new Build(); // 0 wood, 1 painted head, 2 faces, 3 steel wedge
      const hp = along(-0.152, 0.792, 30), hr = (z) => { const t = (z + 0.152) / 0.944, knob = 1 + Math.pow(Math.max(0, (-0.118 - z) / 0.034), 1.3) * 0.28; return [(0.0138 + t * 0.0022) * knob, (0.0178 + t * 0.003) * knob]; };
      sweep(B, hp, (i) => { const [rx, ry] = hr(hp[i].z); return oval(rx, ry, 18); }, { mat: 0, us: 1.1 });
      const hz = 0.755, L = 0.088, ys = [-L, -L + 0.003, -L + 0.011, -L + 0.016, L - 0.016, L - 0.011, L - 0.003, L], sc = [0.66, 0.84, 0.97, 1, 1, 0.97, 0.84, 0.66];
      sweep(B, ys.map((y) => new V3(0, y, hz)), (i) => chamfered(0.032 * sc[i], 0.032 * sc[i], 0.011 * sc[i]), { mat: 1, sharp: true, up: new V3(0, 0, 1), capMat: 2, us: 11, vs: 2 });
      B.addGeo(SS.geo('mWedge', () => new THREE.BoxGeometry(0.0016, 0.03, 0.002)), MX(0, 0, 0.7925), 3);
      return [B.build(), ['hickory', 'paintBlack', 'face', 'satin']];
    },
    bat() { // a wooden bat with old grip tape, nails hammered part way in and barbed wire wound round the barrel
      const B = new Build(); // 0 wood, 1 tape, 2 nails, 3 wire
      const prof = [[-0.146, 0.0175], [-0.144, 0.0198], [-0.139, 0.0212], [-0.133, 0.0205], [-0.126, 0.0168], [-0.118, 0.0136], [-0.1, 0.0126], [0, 0.0128], [0.1, 0.0133], [0.16, 0.0141], [0.22, 0.0162], [0.28, 0.0196], [0.34, 0.0245], [0.4, 0.0292], [0.46, 0.0322], [0.52, 0.0333], [0.6, 0.0335], [0.645, 0.0333], [0.665, 0.0322], [0.678, 0.0298], [0.687, 0.026], [0.693, 0.0205], [0.6965, 0.014], [0.698, 0.006]];
      const rAt = (z) => { for (let i = 1; i < prof.length; i++) if (z <= prof[i][0]) { const [za, ra] = prof[i - 1], [zb, rb] = prof[i]; return ra + ((rb - ra) * (z - za)) / (zb - za); } return prof[prof.length - 1][1]; };
      sweep(B, prof.map(([z]) => new V3(0, 0, z)), (i) => oval(prof[i][1], prof[i][1], 22), { mat: 0, us: 1 / 0.85 });
      const tp = along(-0.119, 0.138, 26);
      sweep(B, tp, (i) => { const z = tp[i].z, r = rAt(z) + 0.0011 + (z > 0.126 ? 0.0006 : 0); return oval(r, r, 22); }, { mat: 1, us: 1 / 0.03 });
      const rnd = srand(131), Z = new V3(0, 0, 1);
      for (let i = 0; i < 13; i++) { // nails, hammered part way in: the shank and the flat head stick out, a few of them bent
        const z = 0.44 + rnd() * 0.22, a = (i / 13) * PI * 2 + rnd() * 0.4, r = rAt(z), dir = new V3(Math.cos(a), Math.sin(a), (rnd() - 0.5) * 0.5).normalize();
        const out = 0.034 + rnd() * 0.022, bend = rnd() < 0.35 ? (rnd() - 0.5) * 0.9 : 0, p0 = new V3(Math.cos(a) * (r - 0.006), Math.sin(a) * (r - 0.006), z);
        const p1 = p0.clone().addScaledVector(dir, 0.006 + out * 0.55), d2 = dir.clone().applyAxisAngle(new V3(-Math.sin(a), Math.cos(a), 0), bend), p2 = p1.clone().addScaledVector(d2, out * 0.45);
        sweep(B, [p0, p1, p2], () => oval(0.00155, 0.00155, 6), { mat: 2, cap0: false, cap1: false });
        sweep(B, [p2, p2.clone().addScaledVector(d2, 0.0013)], () => oval(0.0039, 0.0039, 10), { mat: 2 });
      }
      const za = 0.43, zb = 0.63, turns = 3.3, hel = (t, ph, off) => { const ang = t * turns * PI * 2, z = za + (zb - za) * t, R = rAt(z) + 0.0024 + off * Math.cos(t * 60 + ph); return new V3(Math.cos(ang) * R, Math.sin(ang) * R, z + off * Math.sin(t * 60 + ph)); };
      for (const ph of [0, PI]) { const p = []; for (let i = 0; i <= 150; i++) p.push(hel(i / 150, ph, 0.0011)); sweep(B, p, () => oval(0.0008, 0.0008, 4), { mat: 3, cap0: false, cap1: false, up: Z }); } // two strands twisted together
      for (let i = 1; i < 16; i++) { // the barbs: short wires wound round the strands, their cut ends sticking out
        const t = i / 16, c = hel(t, 0, 0), rad = new V3(c.x, c.y, 0).normalize(), tan = hel(t + 0.002, 0, 0).sub(c).normalize();
        for (const [u, w] of [[1, 0.7], [1, -0.7], [-0.35, 1], [-0.35, -1]]) { const d = rad.clone().multiplyScalar(u).addScaledVector(tan, w).normalize(); sweep(B, [c, c.clone().addScaledVector(d, 0.009)], (k) => oval(0.0007 * (1 - k * 0.9), 0.0007 * (1 - k * 0.9), 4), { mat: 3, cap0: false, up: Z }); }
      }
      return [B.build(), ['ash', 'tape', 'nail', 'wire']];
    },
    crowbar() { // a hexagonal wrecking bar, red paint worn back to the steel, a gooseneck and claw at one end and a chisel at the other
      const B = new Build(), hx = oval(0.0108, 0.0108, 6, 0), hex = (sx, sy) => hx.map(([a, b]) => [a * sx, b * sy]); // 0 paint, 1 bare steel
      const cz = [], cp = []; for (let i = 0; i <= 6; i++) { const t = i / 6; cz.push(t); cp.push(new V3(0, 0.0068 * Math.pow(1 - t, 2), -0.138 + 0.05 * t)); }
      sweep(B, cp, (i) => hex(1 + 0.36 * Math.pow(1 - cz[i], 1.4), 0.17 + 0.83 * Math.pow(cz[i], 0.65)), { mat: 1, sharp: true, cap1: false }); // the chisel end
      const Rn = 0.058, arc = []; for (let i = 1; i <= 14; i++) { const th = (i / 14) * 0.84 * PI; arc.push(new V3(0, Rn * (1 - Math.cos(th)), 0.53 + Rn * Math.sin(th))); }
      sweep(B, [new V3(0, 0, -0.088), new V3(0, 0, 0.3), new V3(0, 0, 0.53)].concat(arc), (i) => { const k = i > 2 ? 1 - ((i - 2) / 14) * 0.08 : 1; return hex(k, k); }, { mat: 0, sharp: true, cap0: false, cap1: false, us: 2 }); // the bar and the gooseneck
      const th = 0.84 * PI, end = arc[arc.length - 1], dir = new V3(0, Math.sin(th), Math.cos(th)), claw = [];
      for (let i = 0; i <= 6; i++) claw.push(end.clone().addScaledVector(dir, (0.03 * i) / 6));
      sweep(B, claw, (i) => { const t = i / 6; return hex(0.92 + 0.55 * t, 0.92 - 0.62 * t); }, { mat: 1, sharp: true, cap0: false }); // the claw, flattening
      const ce = claw[claw.length - 1];
      for (const sx of [-1, 1]) { const pr = []; for (let i = 0; i <= 4; i++) pr.push(ce.clone().addScaledVector(dir, -0.004 + (0.024 * i) / 4).add(new V3(sx * (0.0058 + (0.0016 * i) / 4), 0, 0))); sweep(B, pr, (i) => hex(0.5 - 0.03 * i, 0.3 - 0.055 * i), { mat: 1, sharp: true }); } // split for pulling nails
      return [B.build(), ['barPaint', 'satin']];
    },
    pipe() { // a length of galvanised water pipe: a cap on one end, an elbow and a short threaded nipple on the other, the grip in duct tape
      const B = new Build(), r = 0.0134, Z = new V3(0, 0, 1); // 0 galvanised, 1 black iron fittings, 2 duct tape, 3 cut threads, 4 the dark inside
      sweep(B, along(-0.096, 0.5, 2), () => oval(r, r, 22), { mat: 0, us: 1 / 0.62, cap0: false, cap1: false });
      const cr = [0.0186, 0.0188, 0.0188, 0.0174, 0.0174, 0.0166, 0.0148, 0.012, 0.007];
      sweep(B, [-0.0855, -0.0865, -0.091, -0.092, -0.106, -0.111, -0.1145, -0.1165, -0.1175].map((z) => new V3(0, 0, z)), (i) => oval(cr[i], cr[i], 22), { mat: 1 }); // the end cap
      const ep = [new V3(0, 0, 0.4935), new V3(0, 0, 0.4995), new V3(0, 0, 0.5005)], er = [0.0188, 0.0188, 0.0175], Re = 0.03;
      for (let i = 1; i <= 10; i++) { const a = (i / 10) * (PI / 2); ep.push(new V3(0, Re * (1 - Math.cos(a)), 0.5005 + Re * Math.sin(a))); er.push(0.0175); }
      ep.push(new V3(0, 0.0355, 0.5305), new V3(0, 0.0362, 0.5305), new V3(0, 0.0422, 0.5305)); er.push(0.0175, 0.0188, 0.0188);
      sweep(B, ep, (i) => oval(er[i], er[i], 22), { mat: 1 }); // the elbow, beaded at both ends
      const nz = 0.5305; sweep(B, [new V3(0, 0.035, nz), new V3(0, 0.066, nz)], () => oval(r, r, 22), { mat: 0, cap0: false, cap1: false, up: Z });
      for (let i = 0; i < 9; i++) { // the threads cut on its end: sharp little ridges
        const y0 = 0.066 + i * 0.0019, lo = r - 0.0004, hi = r + 0.0005;
        sweep(B, [new V3(0, y0, nz), new V3(0, y0 + 0.00095, nz)], (k) => oval(k ? hi : lo, k ? hi : lo, 22), { mat: 3, up: Z, cap0: false, cap1: false });
        sweep(B, [new V3(0, y0 + 0.00095, nz), new V3(0, y0 + 0.0019, nz)], (k) => oval(k ? lo : hi, k ? lo : hi, 22), { mat: 3, up: Z, cap0: false, cap1: false });
      }
      const ye = 0.066 + 9 * 0.0019, toY = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -PI / 2);
      B.addGeo(SS.geo('mPipeEnd', () => new THREE.RingGeometry(0.0106, 0.013, 22)), MX(0, ye, nz, 1, 1, 1, toY), 3);
      B.addGeo(SS.geo('mPipeIn', () => new THREE.CircleGeometry(0.0106, 22)), MX(0, ye - 0.004, nz, 1, 1, 1, toY), 4);
      sweep(B, along(-0.084, 0.19, 2), () => oval(r + 0.0009, r + 0.0009, 22), { mat: 2, us: 1 / 0.035 }); // duct tape
      return [B.build(), ['galv', 'malleable', 'duct', 'satin', 'hole']];
    },
    scythe() { // a long snath stained black, a bone for a handle, iron rings, and a long forged blade whose edge glows like a coal
      const B = new Build(); // 0 snath, 1 bone, 2 iron, 3 the burning edge
      const sp = []; for (let i = 0; i <= 30; i++) { const z = -0.31 + (1.31 * i) / 30, k = Math.max(0, (z - 0.42) / 0.58); sp.push(new V3(0, -k * k * 0.034, z)); }
      sweep(B, sp, (i, t) => { const z = sp[i].z, rr = (0.0168 - 0.0024 * t) * (1 + Math.pow(Math.max(0, (-0.282 - z) / 0.028), 1.4) * 0.22); return oval(rr, rr, 16); }, { mat: 0, us: 1.2 });
      const nb = []; for (let i = 0; i <= 10; i++) nb.push(new V3(0.008 + (0.11 * i) / 10, 0, 0.47));
      sweep(B, nb, (i, t) => { const rr = 0.0078 + 0.0062 * (Math.exp(-Math.pow(t / 0.13, 2)) + Math.exp(-Math.pow((1 - t) / 0.14, 2))); return oval(rr, rr * 0.9, 12); }, { mat: 1, us: 6 }); // a bone for the other hand
      sweep(B, along(0.452, 0.488, 2), () => oval(0.0182, 0.0182, 16), { mat: 2 });
      for (let i = 0; i < 3; i++) { // vertebrae threaded on below the head
        const z = 0.84 + i * 0.036, k = Math.max(0, (z - 0.42) / 0.58), cy = -k * k * 0.034;
        B.addGeo(SS.geo('mVert', () => new THREE.TorusGeometry(0.0205, 0.0062, 6, 14)), MX(0, cy, z, 1, 1, 0.8), 1);
        B.addGeo(SS.geo('mVertP', () => new THREE.ConeGeometry(0.006, 0.026, 6).translate(0, 0.013, 0)), MX(0, cy - 0.024, z, 1, 1, 1, new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), PI + 0.35)), 1);
      }
      sweep(B, [new V3(0, -0.034, 0.945), new V3(0, -0.034, 0.99)], () => oval(0.0176, 0.0176, 16), { mat: 2 }); // the ring that holds the blade
      const Lb = 0.64, n = 34, st = []; let py = 0, pz = 0;
      for (let i = 0; i <= n; i++) { // the blade, built lying along +z with its edge toward +y, curving in toward the edge
        const t = i / n; if (i) { const ph = 0.95 * Math.pow((i - 0.5) / n, 1.35); py += Math.sin(ph) * (Lb / n); pz += Math.cos(ph) * (Lb / n); }
        const ph = 0.95 * Math.pow(t, 1.35), ny = Math.cos(ph), nz = -Math.sin(ph), w = 0.064 * Math.pow(1 - t, 0.8) + 0.0012, tip = Math.pow(t, 5);
        const at = (o, th) => [pz + nz * o - 0.034, 0.998 - (py + ny * o), th]; // ...then stood up: its length out along +y, its edge facing down the snath
        const rib = Math.min(0.0078, w * 0.32), bev = Math.min(0.008, w * 0.34);
        st.push([at(0, 0.0022 * (1 - 0.85 * tip)), at(rib, 0.0011 * (1 - 0.6 * tip)), at(w - bev, 0.0007 * (1 - 0.5 * tip)), at(w, 0.00025)]);
      }
      blade(B, st, [2, 2, 3], { ridge: 0.0008, local: [2], cap1: true });
      return [B.build(), ['charWood', 'boneT', 'forged', 'ember']];
    },
    knife() { // the one on V. A black blade that swells toward its point, sawn along the back, with three cuts right through it and red inside them; a ground
      // face of folded steel under a bright edge; a claw on the guard, a bow over the knuckles with four teeth on it, cord on the grip, a spike to end it
      const B = new Build(), Z0 = 0.02, Z1 = 0.206, FLAT = 0, GRIND = 1, EDGE = 2, IRON = 3, RED = 4, CORD = 5, lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k)), sst = (a, b, z) => { const k = Math.max(0, Math.min(1, (z - a) / (b - a))); return k * k * (3 - 2 * k); };
      const CUTS = [[0.05, 0.08, 0.0032], [0.088, 0.117, 0.0032], [0.125, 0.147, 0.0026]]; // the holes: from, to, half as high
      const saw = (z) => { if (z < 0.043 || z > 0.0925) return 0; const k = ((z - 0.043) / 0.0099) % 1; return k < 0.72 ? k / 0.72 : (1 - k) / 0.28; }; // (teeth that lean toward the hand)
      const spine = (z) => { let s = -0.0128 - 0.0022 * sst(0.095, 0.104, z); s += 0.0046 * saw(z); if (z > 0.135) s += 0.0188 * Math.pow((z - 0.135) / (Z1 - 0.135), 1.35); return s; }; // a step up, then the long clip down to the point
      const edge = (z) => { let e = 0.0195 - 0.0042 * sst(0.03, 0.068, z) + 0.0108 * sst(0.07, 0.134, z); if (z < 0.031) e -= 0.0062 * Math.pow(Math.sin(PI * Math.min(1, (z - Z0) / 0.011)), 0.8); if (z > 0.135) e -= (e - 0.0038) * Math.pow((z - 0.135) / (Z1 - 0.135), 2.3); return Math.max(e, spine(z) + 0.0003); }; // in, out again, and round to the point
      const zs = new Set(); for (let k = 0; k <= 60; k++) zs.add(Z0 + (Z1 - Z0) * (1 - Math.pow(1 - k / 60, 1.25))); for (let k = 0; k < 5; k++) { zs.add(0.043 + k * 0.0099 + 0.00001); zs.add(0.043 + (k + 0.72) * 0.0099); } for (const [a, b] of CUTS) for (let k = 0; k <= 12; k++) zs.add(a + (b - a) * (0.5 - 0.5 * Math.cos(PI * k / 12)));
      const Z = [...zs].sort((a, b) => a - b).filter((z, k, A) => !k || z - A[k - 1] > 0.00004), rows = [];
      for (const z of Z) {
        const s = spine(z), e = edge(z), wd = e - s, thin = 1 - 0.86 * sst(0.168, Z1, z), T = 0.0031 * thin, cy = lerp(-0.0012, 0.0004, (z - 0.05) / 0.09); let hh = 0; for (const [a, b, q] of CUTS) if (z >= a && z <= b) { const k = (z - a) / (b - a) * 2 - 1; hh = q * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(k), 2.6))); }
        const c = Math.min(Math.max(cy, s + wd * 0.2), s + wd * 0.44), g = Math.max(c + 0.0002 + hh, s + wd * lerp(0.6, 0.5, (z - 0.03) / 0.1)), sw = Math.min(0.0034, wd * 0.16);
        rows.push({ z, hh, p: [[s, z > 0.128 ? 0.0004 * thin : 0.0013], [s + sw, T], [c - hh, T], [c + hh, T], [g, T * 0.94], [e - Math.min(0.0015, wd * 0.16), Math.min(0.00055, T * 0.6)], [e, 0.00014]] });
      }
      const uv = (v) => [(v.z - Z0) / (Z1 - Z0), (v.y + 0.0155) / 0.043], V = (q, z, sx) => new V3(sx * q[1], q[0], z), mats = [GRIND, FLAT, -1, FLAT, GRIND, EDGE];
      for (let k = 0; k < 6; k++) {
        const put = (a, b, m) => { if (b <= a) return; const R = rows.slice(a, b + 1); B.strip(R.map((r) => [V(r.p[k], r.z, 1), V(r.p[k + 1], r.z, 1)]), m, uv); B.strip(R.map((r) => [V(r.p[k + 1], r.z, -1), V(r.p[k], r.z, -1)]), m, uv); };
        if (mats[k] >= 0) put(0, rows.length - 1, mats[k]);
        else for (const [a, b] of CUTS) { const i0 = rows.findIndex((r) => r.z >= a - 1e-7), i1 = rows.findIndex((r) => r.z >= b - 1e-7), R = rows.slice(i0, i1 + 1); /* the walls of the hole */ B.strip(R.map((r) => [V(r.p[2], r.z, 1), V(r.p[2], r.z, -1)]), RED, uv); B.strip(R.map((r) => [V(r.p[3], r.z, -1), V(r.p[3], r.z, 1)]), RED, uv); }
      }
      B.strip(rows.map((r) => [V(r.p[6], r.z, 1), V(r.p[6], r.z, -1)]), EDGE, uv); B.strip(rows.map((r) => [V(r.p[0], r.z, -1), V(r.p[0], r.z, 1)]), GRIND, uv);
      // the guard: a thick collar, and a claw that leans over the blade's back
      const zUp = new V3(0, 0, 1), gy = [-0.0165, -0.0155, -0.012, 0.018, 0.027, 0.0315, 0.0325], gs = [0.5, 0.9, 1, 1.05, 0.9, 0.7, 0.4]; sweep(B, gy.map((y) => new V3(0, y, 0.0165)), (i) => oval(0.0062 * gs[i], 0.0048 * gs[i], 12), { mat: IRON, up: zUp });
      const claw = []; for (let k = 0; k <= 10; k++) { const t = k / 10; claw.push(new V3(0, -0.0145 - 0.0215 * Math.sin(t * 1.25), 0.0165 + 0.0235 * t * t)); } sweep(B, claw, (i, t) => oval(0.0052 * (1 - 0.93 * t), 0.0046 * (1 - 0.93 * t), 10), { mat: IRON, up: new V3(1, 0, 0) });
      const eye = SS.geo('kEye', () => new THREE.SphereGeometry(1, 14, 10)); for (const sx of [-1, 1]) { B.addGeo(eye, MX(sx * 0.0052, 0.003, 0.0165, 0.0026, 0.0031, 0.0031), RED); }
      // the bow over the knuckles, and its teeth
      const bow = new THREE.CatmullRomCurve3([[0.0285, 0.0165], [0.043, 0.0125], [0.0505, -0.004], [0.0515, -0.03], [0.049, -0.058], [0.0405, -0.082], [0.024, -0.097], [0.006, -0.1005]].map(([y, z]) => new V3(0, y, z)), false, 'centripetal').getPoints(40);
      sweep(B, bow, (i, t) => { const w = 0.0062 - 0.0012 * Math.abs(t * 2 - 1); return oval(w, 0.0026 + 0.0006 * Math.sin(t * PI), 12); }, { mat: IRON, up: new V3(1, 0, 0).cross(new V3(0, 0, 1)).negate() });
      for (const [z, y, l] of [[0.0005, 0.0505, 0.0125], [-0.0205, 0.0535, 0.014], [-0.0415, 0.0525, 0.0135], [-0.0625, 0.0485, 0.0115]]) { const P = []; for (let k = 0; k <= 6; k++) { const t = k / 6; P.push(new V3(0, y - 0.0015 + l * t, z + 0.0055 * t * t)); } sweep(B, P, (i, t) => oval(0.0042 * Math.pow(1 - t, 0.8) + 0.0002, 0.0052 * Math.pow(1 - t, 0.8) + 0.0002, 10), { mat: GRIND + 5, up: zUp }); }
      // the grip: cord, a little fuller in the palm, with a groove for each finger; a steel ring at both ends
      const gp = along(0.0125, -0.088, 34); sweep(B, gp, (i, t) => { const sw = Math.sin(PI * t), gr = 0.0011 * Math.cos((gp[i].z + 0.006) / 0.0212 * 2 * PI); return oval(0.0104 + 0.0014 * sw, 0.0132 + 0.0014 * sw, 18).map(([a, b]) => [a, b > 0 ? b * (1 + gr / 0.0135) : b]); }, { mat: CORD, us: 40, vs: 2 });
      for (const z of [0.0105, -0.0865]) sweep(B, [z + 0.0022, z + 0.0014, z - 0.0014, z - 0.0022].map((q) => new V3(0, 0, q)), (i) => oval(0.0114 + (i % 3 ? 0.0012 : 0), 0.0142 + (i % 3 ? 0.0012 : 0), 18), { mat: IRON });
      const ps = [1.02, 1.1, 1.08, 0.78, 0.5, 0.46, 0.05]; sweep(B, [-0.088, -0.091, -0.0985, -0.1035, -0.106, -0.109, -0.1255].map((z) => new V3(0, 0, z)), (i) => oval(0.0108 * ps[i], 0.0132 * ps[i], 8), { mat: IRON, sharp: true });
      return [B.build(), ['knife', 'damask', 'edgeClean', 'blackIron', 'kRed', 'cord', 'burnish']];
    },
  };
  // a riveted handle for the machete and the cleaver: two hardwood scales on the tang (a steel line between them), a palm swell,
  // a steel bolster at the blade and (hook > 0) a butt that hooks down. m: [wood, steel, rivets]
  function handle(B, z0, z1, rx0, ry0, hook, m, rivets) {
    const hc = (z) => { const t = (z0 - z) / (z0 - z1), sw = Math.sin(PI * Math.min(1, t * 1.08)), fl = 1 + Math.pow(Math.max(0, (t - 0.82) / 0.18), 1.5) * (hook ? 0.45 : 0.18); return [hook && t > 0.78 ? Math.pow((t - 0.78) / 0.22, 2) * hook : 0, rx0 + 0.0014 * sw, (ry0 + 0.0016 * sw) * fl]; };
    const hp = []; for (let i = 0; i <= 22; i++) { const z = z0 + ((z1 - z0) * i) / 22; hp.push(new V3(0, hc(z)[0], z)); }
    sweep(B, hp, (i) => { const c = hc(hp[i].z); return oval(c[1], c[2], 18); }, { mat: m[0], us: 4 });
    const tp = []; for (let i = 0; i <= 22; i++) { const z = z1 + ((z0 - z1) * i) / 22, c = hc(z); tp.push([[c[0] - c[2] - 0.0007, z, 0.0015], [c[0] + c[2] + 0.0007, z, 0.0015]]); }
    blade(B, tp, [m[1]], { cap1: true }); // the tang, showing between the scales
    sweep(B, along(z0 - 0.014, z0 + 0.004, 1), () => oval(rx0 + 0.0011, ry0 + 0.0009, 18), { mat: m[1] }); // the bolster
    const rv = SS.geo('mRivet', () => new THREE.SphereGeometry(1, 10, 6));
    for (const z of rivets) { const c = hc(z); for (const sx of [-1, 1]) B.addGeo(rv, MX(sx * (c[1] - 0.0004), c[0], z, 0.0016, 0.0042, 0.0042), m[2]); }
  }
  const model = (type) => SS.geo('melee_' + type, () => (MODELS[type] || MODELS.machete)());

  SS.meleeMats = mats; // js/skins.js swaps these for a skin's
  SS.buildMelee = function (type) {
    if (SS.ODDMELEE && SS.ODDMELEE.K[type]) return SS.ODDMELEE.K[type].build(); // js/oddmelee.js
    if (type === 'chainsaw' && SS.buildChainsaw) return SS.buildChainsaw(mats()); // js/chainsaw.js (its chain runs, so it is not one mesh)
    const g = new THREE.Group(), k = SS.gunKit(g), M = mats(), [geo, names] = model(type);
    const mesh = new THREE.Mesh(geo, names.map((n) => M[n])); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
    const fore = ['machete', 'crowbar', 'cleaver'].includes(type) ? [-0.2, -0.32, -0.1] : [0, 0, -0.13];
    k.point('muzzle', 0, 0, 0.6); k.point('eject', 0.02, 0, 0);
    g.userData.sight = new V3(0, 0.1, 0); g.userData.fore = new V3(...fore); g.userData.mag = new V3(...fore);
    // where the two hands go on the handle (along it, from the origin): [right, left]. Long handles: the left hand higher
    // up toward the head; the bat and the short blades: the left hand right below the right; the katana: guard and pommel
    const HANDS = { axe: [0, 0.17], sledge: [0, 0.2], crowbar: [0, 0.16], pipe: [0, 0.16], scythe: [0, 0.2], bat: [0, -0.095], machete: [0, -0.095], cleaver: [0, -0.095], katana: [0.06, -0.06] };
    g.userData.hands = HANDS[type] || [0, 0.2];
    g.userData.type = type; g.userData.melee = true; g.userData.twoHanded = true; // every melee weapon is held with both hands
    return g;
  };
  // the knife you stab with (V): handle at the origin, the blade toward +z, its edge toward +y
  SS.buildKnife = function () { const M = mats(), [geo, names] = model('knife'), m = new THREE.Mesh(geo, names.map((n) => M[n])); m.castShadow = true; return m; };

  // ---------------- wall buys ----------------
  // where they hang is chosen the same way on every client (a seeded pick), so co-op players see them in the same places
  const seeded = (str) => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };

  class WallBuys {
    constructor(g) {
      this.g = g; this.list = []; this.near = null; this.clock = 0;
      const types = SS.WALLBUYS[g.map.id] || ['machete', 'bat']; const rnd = seeded('wall:' + g.map.id);
      const avoid = 'PG?FH';
      const cands = [];
      for (const prefer of g.indoor || g.map.theme.style === 'station' ? ['#'] : ['hjkg', '#']) { // (indoors only '#' is a wall you can see: Hadal Station's 'h' is glass)
        for (let r = 1; r < g.rows - 1; r++) for (let c = 1; c < g.cols - 1; c++) {
          const ch = g.tile(c, r); if (!'.,-='.includes(ch)) continue;
          if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => avoid.includes(g.tile(c + dc, r + dr)))) continue;
          for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (prefer.includes(g.tile(c + dc, r + dr)) && SOLID.includes(g.tile(c + dc, r + dr))) { cands.push({ c, r, dc, dr }); break; }
        }
        if (cands.length >= 6) break;
      }
      const start = g.start;
      for (const type of types) {
        let best = null;
        for (let k = 0; k < 60 && cands.length; k++) {
          const cnd = cands[Math.floor(rnd() * cands.length)];
          if (Math.hypot(cnd.c - start.c, cnd.r - start.r) < 3) continue;
          if (this.list.some((w) => Math.hypot(w.c - cnd.c, w.r - cnd.r) < 6)) continue;
          if (g.box && g.box.spots && g.box.spots.some((s) => Math.hypot(s.c - cnd.c, s.r - cnd.r) < 2)) continue;
          if (SS.WEAPONS[type].odd && !this.bare(cnd)) continue; // (nothing else on that piece of wall)
          best = cnd; break;
        }
        if (best) this.add(type, best);
      }
    }
    // is that piece of wall free: no window, no picture, no shelf in front of it
    bare({ c, r, dc, dr }) {
      if (!this.ray) { this.ray = new THREE.Raycaster(); this.ray.camera = new THREE.PerspectiveCamera(); } const R = this.ray, d = new V3(dc, 0, dr), at = new V3(), z = [];
      for (const [u, y] of [[0, 1.45], [-0.62, 1.8], [0.62, 1.8], [-0.62, 1.08], [0.62, 1.08], [0, 1.8]]) {
        at.set(c * S - dr * u, y, r * S + dc * u); R.set(at, d); R.near = 0; R.far = 1.4; const h = R.intersectObject(this.g.scene, true).find((q) => q.object.visible && !q.object.isSprite && !(q.object.isPoints)); if (!h) return false; z.push(h.distance);
      }
      const far = Math.max(...z), near = Math.min(...z); return far - near < 0.05 && Math.abs(near - S / 2) < 0.09;
    }
    add(type, { c, r, dc, dr }) {
      const g = this.g, d = SS.WEAPONS[type], M = mats();
      const x = c * S + dc * (S / 2 - 0.04), z = r * S + dr * (S / 2 - 0.04), ry = Math.atan2(-dc, -dr); // on the wall face, looking out into the room
      const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = ry; g.scene.add(root);
      const col = '#' + d.color.toString(16).padStart(6, '0');
      const tex = SS.tex(256, 160, (cx, w, h) => { // a chalk outline board: name and price
        cx.fillStyle = '#16110e'; cx.fillRect(0, 0, w, h);
        for (let i = 0; i < 300; i++) { cx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; cx.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        cx.strokeStyle = 'rgba(235,230,220,0.85)'; cx.lineWidth = 3; cx.setLineDash([10, 5]); cx.strokeRect(10, 10, w - 20, h - 20); cx.setLineDash([]);
        cx.fillStyle = col; cx.font = 'bold 22px Oswald, sans-serif'; cx.textAlign = 'center'; cx.fillText(d.name.toUpperCase(), w / 2, h - 34);
        cx.fillStyle = '#f0e8d8'; cx.font = 'bold 20px Oswald, sans-serif'; cx.fillText(`${d.price} POINTS`, w / 2, h - 12);
        cx.fillStyle = 'rgba(120,0,0,0.6)'; cx.beginPath(); cx.arc(w * 0.85, 26, 9, 0, 7); cx.fill();
      });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.875), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32, roughness: 0.9 }));
      board.position.set(0, 1.45, 0.015); root.add(board);
      const frame = new THREE.MeshStandardMaterial({ color: d.color, emissive: d.color, emissiveIntensity: 0.6, roughness: 0.5 });
      for (const [w, h, px, py] of [[1.46, 0.04, 0, 1.885], [1.46, 0.04, 0, 1.015], [0.04, 0.9, -0.71, 1.45], [0.04, 0.9, 0.71, 1.45]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), frame); f.position.set(px, py, 0.02); root.add(f); }
      const weapon = SS.buildMelee(type); // hung across the board
      const len = { axe: 0.85, machete: 0.6, bat: 0.85, crowbar: 0.8, cleaver: 0.4, katana: 0.95, sledge: 0.95, scythe: 1.45, chainsaw: 1.0, yoyo: 0.75, carousel: 1.0, encore: 1.15, shears: 1.0, stopsign: 1.05 }[type] || 0.8;
      const sc = Math.min(1.2, 1.15 / len), hang = new THREE.Group(); hang.position.set(0, 1.5, 0.07); hang.rotation.z = 0.5; root.add(hang); // tilted across the board
      weapon.scale.setScalar(sc); weapon.rotation.y = PI / 2; if (type === 'chainsaw') { weapon.rotation.z = PI; hang.position.y = 1.6; hang.rotation.z = 0.3; } /* (the saw hangs right way up, above its name) */ weapon.position.set(-len * sc * 0.42, 0, 0); hang.add(weapon);
      if (d.odd) { // the odd ones: their good side out, and in the middle of the board
        const L = { yoyo: [0, 1.1], carousel: [0, 1.15], encore: [-PI / 2, 1.05], shears: [0, 1.15], stopsign: [-PI / 2, 1.05] }[type]; weapon.position.set(0, 0, 0); weapon.scale.setScalar(1); weapon.rotation.set(0, PI / 2, L[0]); hang.rotation.z = 0.32; hang.position.set(0, 1.57, 0.05);
        const q = new THREE.Group(); q.add(weapon); q.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(q), s = bb.getSize(new V3()), k = L[1] / Math.max(s.x, s.y * 1.6), m = bb.getCenter(new V3()); weapon.scale.setScalar(k); weapon.position.set(-m.x * k, -m.y * k, -bb.min.z * k); hang.add(weapon);
      }
      for (const [px, py] of [[-0.35, 1.3], [0.3, 1.66]]) { const hook = new THREE.Mesh(SS.geo('wbHook', () => new THREE.TorusGeometry(0.025, 0.006, 4, 10, PI)), M.iron); hook.position.set(px, py, 0.04); hook.rotation.z = PI; root.add(hook); }
      const fx = new THREE.Vector3(c * S, 0, r * S); // where you stand to buy it
      this.list.push({ type, c, r, root, frame, board, pos: fx, hang, hy: hang.position.y, hz: hang.position.z, hr: hang.rotation.z, lean: 0, yT: -1, flash: 0 });
    }
    update(dt) {
      const g = this.g, p = g.player; this.clock += dt; this.near = null;
      for (const w of this.list) {
        if (!g.isOut() && Math.hypot(p.pos.x - w.pos.x, p.pos.z - w.pos.z) < 1.7) this.near = w;
        // it sways on its hooks, leans out to you when you come close, flies into your hands when you buy it, and is back on the wall a few seconds later
        w.lean += ((this.near === w && w.yT < 0 ? 1 : 0) - w.lean) * (1 - Math.exp(-6 * dt)); w.flash = Math.max(0, w.flash - dt);
        w.frame.emissiveIntensity = 0.45 + Math.sin(this.clock * 2.4 + w.c) * 0.2 + w.lean * 0.45 + w.flash * 2.4;
        const h = w.hang, L = (a, b, t) => a + (b - a) * t;
        if (w.yT >= 0) {
          w.yT += dt; const k = Math.min(1, w.yT / 0.38);
          if (k < 1) {
            const e = k * k, to = w.root.worldToLocal(new V3(p.pos.x, (p.pos.y || 0) + 1.3, p.pos.z));
            h.visible = true; h.position.set(L(0, to.x, e), L(w.hy + Math.sin(k * PI) * 0.12, to.y, e), L(w.hz, to.z, e)); h.rotation.z = w.hr + k * 5; h.scale.setScalar(1 - 0.75 * k);
          } else if (w.yT < 4) h.visible = false;
          else {
            const r = Math.min(1, (w.yT - 4) / 0.5); if (!h.visible) { h.visible = true; w.flash = 0.4; }
            h.position.set(0, w.hy, w.hz); h.rotation.z = w.hr; h.scale.setScalar(Math.max(0.01, r < 0.7 ? (r / 0.7) * 1.15 : 1.15 - 0.15 * ((r - 0.7) / 0.3)));
            if (r >= 1) w.yT = -1;
          }
        } else {
          h.position.set(0, w.hy + w.lean * 0.035, w.hz + w.lean * 0.08);
          h.rotation.z = w.hr + Math.sin(this.clock * 1.3 + w.c) * 0.03 * (1 - w.lean) + Math.sin(this.clock * 3.1) * 0.015 * w.lean;
        }
      }
    }
    prompt() {
      const w = this.near; if (!w) return '';
      const g = this.g, d = SS.WEAPONS[w.type], col = SS.css(d.color);
      if (g.player.weapons.some((x) => x && x.type === w.type)) return `<b style="color:${col}">${d.name}</b> <span>you already carry it</span>`;
      return g.points >= d.price ? `<kbd>E</kbd> Buy <b style="color:${col}">${d.name}</b> <span>${d.price} points · melee</span>` : `<b style="color:${col}">${d.name}</b> <span style="color:#ff6a5a">${d.price} points needed · you have ${g.points}</span>`;
    }
    interact() {
      const w = this.near, g = this.g; if (!w) return false;
      const d = SS.WEAPONS[w.type];
      if (g.player.weapons.some((x) => x && x.type === w.type)) { SS.Audio.deny(); g.toast('You already carry it'); return true; }
      if (g.points < d.price) { SS.Audio.deny(); g.toast(`You need ${d.price} points`); return true; }
      g.points -= d.price; if (SS.Prog) SS.Prog.ev(g, { k: 'wall' }); g.giveWeapon({ type: w.type, rar: 0 }); g.toast(d.name); SS.Audio.coin(); SS.Audio.swing(true, 0.5, 0);
      w.yT = 0; // off the wall and into your hands
      return true;
    }
  }
  SS.WallBuys = WallBuys;

  // ---------------- sounds ----------------
  Object.assign(SS.Audio, {
    swing(heavy, vol = 1, pan = 0) { // the whoosh through the air, heavier and lower for the big ones
      if (!this.ctx) return; const out = this.bus(pan, 0.15);
      this.whoosh(0, heavy ? 0.34 : 0.22, (heavy ? 0.34 : 0.26) * vol, out, heavy ? 350 : 700, heavy ? 1800 : 3600, heavy ? 1.6 : 1.3);
      this.burst(heavy ? 0.12 : 0.07, 0.08, 0.05 * vol, out, { type: 'highpass', f0: 5000, q: 0.7, atk: 0.01 });
    },
    meleeHit(kind, vol = 1, pan = 0) { // into flesh: a heavy chop, a blunt crack, or a slice
      if (!this.ctx) return; const out = this.bus(pan, 0.2);
      if (kind === 'm_blunt') { this.thump(0, 0.45 * vol, out, 110); this.burst(0, 0.06, 0.45 * vol, out, { color: 'pink', type: 'bandpass', f0: 900, f1: 300, q: 2 }); this.boneCrack(0.45 * vol, out); }
      else if (kind === 'm_heavy') { this.thump(0, 0.55 * vol, out, 80); this.sub(0, 90, 40, 0.2, 0.3 * vol, out, { drive: 4 }); this.burst(0, 0.08, 0.55 * vol, out, { color: 'pink', type: 'bandpass', f0: 650, f1: 200, q: 2.5 }); this.boneCrack(0.55 * vol, out); this.splat(0.35 * vol, out); }
      else { this.burst(0, 0.05, 0.4 * vol, out, { type: 'bandpass', f0: 3200, f1: 1400, q: 2, atk: 0.0005 }); this.burst(0.01, 0.1, 0.3 * vol, out, { color: 'pink', type: 'bandpass', f0: 1100, f1: 400, q: 5 }); this.splat(0.25 * vol, out); }
    },
    meleeWall(vol = 1, pan = 0) { // hitting stone or metal instead of a body: a bright knock that rings up the handle
      if (!this.ctx) return; const out = this.bus(pan, 0.3);
      this.burst(0, 0.03, 0.4 * vol, out, { type: 'bandpass', f0: 4200, q: 3, atk: 0.0003 }); this.clink(0, 0.12 * vol, out, 1900 * rand(0.9, 1.1), 0.25, [1, 2.7, 5.2]); this.thump(0, 0.3 * vol, out, 140);
    },
  });
})(window.SS);
