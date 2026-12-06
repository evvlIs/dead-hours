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

  // ---------------- the midway's own sounds ----------------
  const bellTone = (A, f, t, v, out, parts) => { // a struck metal bell: detuned partials, each with its own long ring
    const c = A.ctx;
    for (const [r, a, d] of parts) for (const det of [-2, 2]) {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * r; o.detune.value = det + rand(-2, 2);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * a), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.1);
    }
  };
  Object.assign(SS.Audio, {
    jolt(pos) { // a coffin lid bangs open, bones rattle and the skeleton shrieks in your face
      if (!this.ctx) return; const out = this.bus(pos, 0.3), v = this.farVol(pos, 3, 22);
      this.clack(0, 0.7 * v, out, 800, 0.08); this.thump(0, 0.6 * v, out, 100); this.creak(0.02, 0.2 * v, out);
      for (let i = 0; i < 9; i++) this.clink(0.04 + i * rand(0.02, 0.045), rand(0.05, 0.12) * v, out, rand(1300, 2600), 0.03, [1, 1.7]);
      this.vox(0.06, 0.85, 0.2 * v, out, { f0: rand(560, 680), curve: [[0.2, rand(980, 1120)], [1, rand(400, 480)]], form: [[750, 1150, 2700], [850, 1250, 2900]], bw: [140, 180, 240], breath: 0.7, rough: 0.7, atk: 0.02, rel: 0.35, drive: 12, bright: 5000, vib: [7, 0.06], jitter: 0.12 });
    },
    duckPing(pos) { // a bullet knocks a tin duck off its perch: a bright ping and a rattle
      if (!this.ctx) return; const out = this.bus(pos, 0.25);
      this.clink(0, 0.4, out, 2400, 0.35, [1, 2.76, 5.4]); this.clack(0, 0.3, out, 3200, 0.03);
      for (let i = 0; i < 3; i++) this.clink(0.45 + i * 0.12, 0.12 / (i + 1), out, rand(1800, 2600), 0.08, [1, 2.3]);
    },
    strikerHit(pos) { // the mallet comes down on the pad and the puck goes up the wire
      if (!this.ctx) return; const out = this.bus(pos, 0.3), v = this.farVol(pos, 4, 30);
      this.thump(0, 0.9 * v, out, 85); this.clack(0, 0.5 * v, out, 1100, 0.06);
      this.whoosh(0.03, 0.55, 0.12 * v, out, 900, 3400, 2); this.burst(0.03, 0.5, 0.06 * v, out, { type: 'bandpass', f0: 5200, f1: 7800, q: 6 }); // the puck singing up the wire
    },
    strikerBell(pos) { // DING: the bell at the top, then the crowd that is not there
      if (!this.ctx) return; const out = this.bus(pos, 0.55), v = this.farVol(pos, 5, 50), t = this.ctx.currentTime;
      bellTone(this, 880, t, 0.16 * v, out, [[1, 1, 3.2], [2.4, 0.5, 1.8], [3.9, 0.3, 1.1], [5.4, 0.15, 0.7], [0.5, 0.35, 2.6]]);
      this.clack(0, 0.6 * v, out, 3600, 0.02);
      for (let i = 0; i < 18; i++) this.burst(0.3 + i * 0.08, 0.5, 0.012 * v, out, { color: 'pink', type: 'bandpass', f0: rand(700, 1400), q: 2, atk: 0.1 }); // a ghost of applause
    },
    strikerFail(pos, p) { // short: a dull clack and a sad slide on the calliope
      if (!this.ctx) return; const out = this.bus(pos, 0.3), v = this.farVol(pos, 4, 30), t = this.ctx.currentTime;
      this.clack(0, 0.4 * v, out, 1400, 0.05);
      if (this.calliope) [392, 370, 349, 262].forEach((f, i) => this.calliope(f * (0.8 + p * 0.3), t + 0.15 + i * 0.28, i === 3 ? 0.8 : 0.24, 0.07 * v, out));
    },
    vesna(pos, kind) { // the fortune machine wakes: a shimmer, a low hum, a card dropping into the slot
      if (!this.ctx) return; const out = this.bus(pos, 0.6), v = this.farVol(pos, 4, 30), t = this.ctx.currentTime;
      const curse = kind === 'curse', root = curse ? 110 : 146.8;
      this.padNotes(curse ? [root, root * 1.06, root * 1.41] : [root, root * 1.26, root * 1.5, root * 2], 0, 2.4, 0.06 * v, out, curse ? 700 : 1600);
      for (let i = 0; i < 10; i++) this.tine((curse ? 880 : 1320) * Math.pow(2, (curse ? -i : i) / 12 * (i % 3 + 1)), t + 0.1 + i * 0.09, 0.03 * v, out, 0.8);
      this.clack(1.9, 0.3 * v, out, 2600, 0.03); this.burst(1.9, 0.12, 0.05 * v, out, { type: 'bandpass', f0: 2400, q: 1 });
      if (curse) this.vox(0.4, 1.6, 0.08 * v, out, { f0: 150, curve: [[1, 110]], form: [[500, 900, 2400]], bw: [120, 160, 220], breath: 0.5, rough: 0.4, atk: 0.3, rel: 0.8, drive: 4, bright: 2200, vib: [4, 0.03] }); // she laughs
    },
  });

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
  // the door is cut clean through these two faces: on a 4.6 m (clown) or 5.2 m (skull) board a 2 m x 2.6 m doorway is the mouth
  const archMouth = (x, s, x0, x1, top) => { const r = (x1 - x0) / 2; x.beginPath(); x.moveTo(x0, s); x.lineTo(x0, top + r * 0.55); x.ellipse((x0 + x1) / 2, top + r * 0.55, r, r * 0.55, 0, Math.PI, 0); x.lineTo(x1, s); x.closePath(); };
  const clownTex = () => SS.tex(256, 256, (x, s) => { // a giant painted clown face, the funhouse door its gaping mouth, a ruff round the bottom
    const m0 = s * 0.283, m1 = s * 0.717, top = s * 0.435;
    x.fillStyle = '#c81a2a'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(s / 2 + sx * 92, 62, 44, 34, sx * 0.5, 0, 7); x.fill(); } // tufts of red hair
    x.fillStyle = '#e8e0d0'; x.beginPath(); x.ellipse(s / 2, s * 0.42, s * 0.42, s * 0.4, 0, 0, 7); x.fill();
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#e8c020' : '#30b0a0'; x.beginPath(); const a = 8 + i * 20.5; x.moveTo(a, s); x.lineTo(a + 10, s * 0.76); x.lineTo(a + 21, s); x.fill(); } // the ruff
    x.fillStyle = '#1a0a10'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(s / 2 + sx * 46, 66, 22, 27, 0, 0, 7); x.fill(); }
    x.strokeStyle = '#3a4ab8'; x.lineWidth = 5; for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(s / 2 + sx * 46, 28); x.lineTo(s / 2 + sx * 46, 36); x.moveTo(s / 2 + sx * 46, 96); x.lineTo(s / 2 + sx * 46, 106); x.stroke(); }
    x.fillStyle = '#e01a1a'; x.beginPath(); x.arc(s / 2, 92, 16, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.arc(s / 2 - 5, 87, 4, 0, 7); x.fill();
    x.fillStyle = '#c81a2a'; x.beginPath(); x.moveTo(26, 112); x.quadraticCurveTo(s / 2, 150, s - 26, 112); x.quadraticCurveTo(s - 40, 150, m1 + 14, s * 0.62); x.lineTo(m1 + 14, s); x.lineTo(m0 - 14, s); x.lineTo(m0 - 14, s * 0.62); x.quadraticCurveTo(40, 150, 26, 112); x.fill(); // the grin, run down both sides of the door
    x.globalCompositeOperation = 'destination-out'; archMouth(x, s, m0, m1, top); x.fill(); x.globalCompositeOperation = 'source-over'; // the open mouth is the door
    x.fillStyle = '#f0e8d0'; for (let i = 0; i < 6; i++) { const tx = m0 + 6 + i * ((m1 - m0 - 12) / 6), ty = top + 6 + Math.abs(i - 2.5) * 3; x.beginPath(); x.moveTo(tx, ty - 6); x.lineTo(tx + 14, ty - 6); x.lineTo(tx + 7, ty + 10); x.fill(); } // teeth hanging over your head
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(60,50,40,${Math.random() * 0.25})`; x.fillRect(rand(0, s), rand(0, s), 2, 2); }
    for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(90,70,50,0.35)'; x.fillRect(rand(40, s - 40), rand(20, 100), rand(2, 4), rand(20, 50)); } // rust runs
    x.globalCompositeOperation = 'destination-out'; archMouth(x, s, m0, m1, top + 12); x.fill(); x.globalCompositeOperation = 'source-over';
  });
  const signTex = (text, bg, fg) => SS.tex(256, 64, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 4; x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    let fs = 38; x.font = `bold ${fs}px Georgia, serif`; while (x.measureText(text).width > w - 26 && fs > 12) { fs--; x.font = `bold ${fs}px Georgia, serif`; } // long names shrink to fit the board
    x.fillText(text, w / 2, h / 2 + 2);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.3})`; x.fillRect(rand(0, w), rand(0, h), 2, 2); }
  });
  const ghostTex = () => surf('woodV', 128, 128, (x, s) => { // the ghost train: black boards, painted bats round a green moon, slime running down
    x.fillStyle = '#0e0c16'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(${rand(20, 40) | 0},${rand(18, 30) | 0},${rand(40, 60) | 0},0.9)`; x.fillRect(i * 16 + 1, 0, 14, s); }
    x.fillStyle = 'rgba(150,255,120,0.55)'; x.beginPath(); x.arc(rand(30, 98), rand(24, 50), 13, 0, 7); x.fill();
    x.fillStyle = '#050407'; for (let i = 0; i < 4; i++) { const bx = rand(10, s - 10), by = rand(14, s - 40); x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx - 7, by - 6, bx - 13, by - 1); x.quadraticCurveTo(bx - 7, by - 2, bx, by + 3); x.quadraticCurveTo(bx + 7, by - 2, bx + 13, by - 1); x.quadraticCurveTo(bx + 7, by - 6, bx, by); x.fill(); }
    for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(90,200,60,0.7)'; const dx = rand(0, s), len = rand(10, 40); x.fillRect(dx, 0, 3, len); x.beginPath(); x.arc(dx + 1.5, len, 2.6, 0, 7); x.fill(); }
    noise(x, s, s, 700, 0.12);
  });
  const HOARD = [['#a81e24', '#e8dcc0'], ['#2a3a8a', '#e8c040'], ['#30806a', '#ece2cc']];
  const hoardTex = (k) => surf('woodV', 128, 128, (x, s) => { // the painted hoardings between the zones: wide stripes, a gold band, rust and peeling paint
    const [a, b] = HOARD[k % HOARD.length];
    for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect((i * s) / 4, 0, s / 4, s); x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect((i * s) / 4, 0, 1.5, s); }
    x.fillStyle = '#c8a040'; x.fillRect(0, 10, s, 7); x.fillRect(0, s - 18, s, 7);
    for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(${rand(60, 90) | 0},${rand(40, 60) | 0},30,${rand(0.3, 0.6)})`; x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(2, 9), rand(4, 14), 0, 0, 7); x.fill(); }
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(60,30,20,0.4)'; x.fillRect(rand(0, s), rand(20, s - 30), 2, rand(10, 40)); }
    noise(x, s, s, 700, 0.14);
  });
  const POSTERS = [ // original bills pasted on the hoardings
    ['SEE THE', 'HEADLESS BRIDE', '#2a0a14', '#f0d8a0', 'LIVE · NIGHTLY'], ['THE HUMAN', 'CANNONBALL', '#1a2a5a', '#ffd040', 'FIRED AT DUSK'],
    ['MADAME VESNA', 'SEES ALL', '#3a1450', '#e8c0ff', 'YOUR FATE · 500'], ["DEAD MAN'S", 'TUNNEL', '#0a1a10', '#8aff6a', 'IF YOU DARE'],
    ['LAST SHOW', 'TONIGHT', '#5a0a0a', '#ffe8c0', 'NO REFUNDS'], ['TEST YOUR', 'STRENGTH', '#2a1a0a', '#ffb040', 'RING THE BELL'],
    ['THE GREAT', 'ZAMBINIS', '#0a2a3a', '#f0f0e0', 'ACROBATS OF THE AIR'], ['WIN A', 'TIN DUCK', '#3a3a0a', '#fff070', 'FIVE SHOTS · 10c'],
  ];
  const posterTex = (k) => SS.tex(128, 192, (x, w, h) => {
    const [l1, l2, bg, fg, l3] = POSTERS[k % POSTERS.length];
    x.fillStyle = '#d8ccb0'; x.fillRect(0, 0, w, h); x.fillStyle = bg; x.fillRect(5, 5, w - 10, h - 10);
    x.strokeStyle = fg; x.lineWidth = 2; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = fg; x.textAlign = 'center'; x.font = 'bold 15px Georgia, serif'; x.fillText(l1, w / 2, 40);
    let fs = 24; x.font = `bold ${fs}px Georgia, serif`; while (x.measureText(l2).width > w - 24 && fs > 10) { fs--; x.font = `bold ${fs}px Georgia, serif`; } x.fillText(l2, w / 2, 72);
    x.beginPath(); x.arc(w / 2, 118, 24, 0, 7); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(w / 2 - 8, 112, 5, 0, 7); x.arc(w / 2 + 8, 112, 5, 0, 7); x.fill(); x.fillRect(w / 2 - 10, 126, 20, 4); // a grinning face
    x.fillStyle = fg; x.font = 'bold 11px Georgia, serif'; x.fillText(l3, w / 2, 166);
    for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(rand(0, w), rand(0, h), rand(8, 26), rand(6, 20)); } // torn away in places
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(60,40,20,${Math.random() * 0.2})`; x.fillRect(rand(0, w), rand(0, h), 2, 2); }
  });
  const gateTex = (name, cost) => SS.tex(256, 80, (x, w, h) => { // the board over a paid gate: its name and the price of a ticket
    x.fillStyle = '#3a0a12'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8c040'; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8);
    x.fillStyle = '#f0e0b0'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let fs = 30; x.font = `bold ${fs}px Georgia, serif`; while (x.measureText(name.toUpperCase()).width > w - 30 && fs > 12) { fs--; x.font = `bold ${fs}px Georgia, serif`; }
    x.fillText(name.toUpperCase(), w / 2, 30); x.fillStyle = '#ffd040'; x.font = 'bold 22px Georgia, serif'; x.fillText(`★ ${cost} ★`, w / 2, 60);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.3})`; x.fillRect(rand(0, w), rand(0, h), 2, 2); }
  });
  const skullTex = (glow) => SS.tex(256, 256, (x, s) => { // the ghost train's front: a huge grinning skull, the door cut through as its mouth
    x.clearRect(0, 0, s, s); if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); }
    const m0 = s * 0.308, m1 = s * 0.692, top = s * 0.5;
    if (!glow) {
      x.fillStyle = '#d8d0b8'; x.beginPath(); x.ellipse(s / 2, s * 0.32, s * 0.44, s * 0.31, 0, 0, 7); x.fill(); x.fillRect(m0 - 26, s * 0.44, m1 - m0 + 52, s * 0.56); // the cranium, the jaw down both sides of the door
      x.fillStyle = '#b8ae94'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(s / 2 + sx * 74, s * 0.47, 26, 12, sx * 0.3, 0, 7); x.fill(); } // cheekbones
      x.fillStyle = '#1a1210'; x.beginPath(); x.moveTo(s / 2, s * 0.35); x.lineTo(s / 2 - 12, s * 0.45); x.lineTo(s / 2 + 12, s * 0.45); x.fill();
      x.strokeStyle = 'rgba(40,30,20,0.6)'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); let px = rand(40, s - 40), py = rand(10, 70); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += rand(-14, 14); py += rand(4, 12); x.lineTo(px, py); } x.stroke(); }
      x.clearRect(m0, top, m1 - m0, s - top); // the mouth: the door
      x.fillStyle = '#d8d0b8'; for (let i = 0; i < 6; i++) x.fillRect(m0 + 3 + i * ((m1 - m0) / 6), top, (m1 - m0) / 6 - 6, s * 0.06); // teeth along the top of it
    }
    x.fillStyle = glow ? '#60ff50' : '#050404'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(s / 2 + sx * 48, s * 0.25, 28, 30, 0, 0, 7); x.fill(); }
    if (glow) { x.fillStyle = '#d0ffc0'; for (const sx of [-1, 1]) { x.beginPath(); x.arc(s / 2 + sx * 48, s * 0.25, 9, 0, 7); x.fill(); } }
  });
  const scaleTex = () => SS.tex(128, 1024, (x, w, h) => { // the high striker's board: hot at the top, every rung insults you
    const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#2a6a2a'); g.addColorStop(0.5, '#d8a020'); g.addColorStop(1, '#c81e24'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1a0a06'; x.fillRect(w / 2 - 5, 0, 10, h);
    const L = ['GOOD GRIEF', 'WET NOODLE', 'LIGHTWEIGHT', 'NOT BAD', 'TOUGH COOKIE', 'BRUISER', 'IRON ARM', 'STRONGMAN', 'TITAN'];
    x.textAlign = 'center'; x.textBaseline = 'middle';
    L.forEach((t, i) => { const y = h - 60 - i * ((h - 120) / (L.length - 1)); x.fillStyle = '#f0e8d0'; x.fillRect(0, y + 40, w, 3); x.fillStyle = '#1a0a06'; x.fillRect(8, y - 13, w - 16, 26); x.fillStyle = '#ffe8a0'; let fs = 15; x.font = `bold ${fs}px Georgia, serif`; while (x.measureText(t).width > w - 22 && fs > 9) { fs--; x.font = `bold ${fs}px Georgia, serif`; } x.fillText(t, w / 2, y + 1); });
    noise(x, w, h, 1600, 0.18);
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
    const doorAt = new Set(game.doors.map((d) => d.r * cols + d.c)); // paid gates are '#' until they open: no rail round them
    const SOLIDS = '#hjkg', solidT = (c, r) => SOLIDS.includes(tile(c, r));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (tile(c, r) !== '#' || doorAt.has(r * cols + c)) continue;
      for (const [dc, dr] of DIRS) {
        const nc = c + dc, nr = r + dr;
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || solidT(nc, nr) || doorAt.has(nr * cols + nc)) continue;
        const ex = c * S + dc * (S / 2 - 0.1), ez = r * S + dr * (S / 2 - 0.1), along = dc === 0;
        posts.push(M4(ex + (along ? -0.9 : 0), 0.6, ez + (along ? 0 : -0.9)));
        for (const y of [0.55, 1.15]) rails.push(M4(ex, y, ez, along ? 0 : Math.PI / 2)); // the rail runs along the edge
        for (let i = 0; i < 3; i++) addBulb(ex + (along ? -0.66 + i * 0.66 : 0), 1.25 + Math.sin(i * 1.4) * 0.03, ez + (along ? 0 : -0.66 + i * 0.66), edgeN++);
        if ((c * 7 + r * 3) % 11 === 0) { // a life ring hung on the rail
          const ring = new THREE.Mesh(SS.geo('lifering', () => new THREE.TorusGeometry(0.32, 0.09, 8, 16)), std(0xe0e0d8, stripeTex('#e8e4dc', '#c81e24', 8), 0.7));
          ring.position.set(ex - dc * 0.08, 0.85, ez - dr * 0.08); ring.rotation.y = along ? 0 : Math.PI / 2; root.add(ring);
        }
      }
    }
    game.instanced(SS.geo('crPost', () => new THREE.BoxGeometry(0.12, 1.2, 0.12)), railMat, posts);
    game.instanced(SS.geo('crRail', () => new THREE.BoxGeometry(0.07, 0.07, S).rotateY(Math.PI / 2)), railMat, rails);

    // ---------- buildings: every connected run of wall tiles is one building ----------
    // j the big top, h the funhouse (or the ghost train: map.rides), k the arcade, g the painted hoardings between the zones
    const wallGeo = new THREE.BoxGeometry(S, WALL_H, S).translate(0, WALL_H / 2, 0);
    const WALL = { bigtop: std(0xffffff, stripeTex('#c81e2a', '#ece2cc', 8), 0.9), funhouse: std(0xffffff, dotsTex('#4a2a6a', ['#e8c020', '#30b0a0', '#e04080']), 0.8), arcade: std(0xffffff, boothTex(), 0.8), ghost: std(0xffffff, ghostTex(), 0.85) };
    const comps = [], seenT = new Uint8Array(cols * rows), KIND = { j: 'bigtop', h: 'funhouse', k: 'arcade', g: 'hoard' };
    for (const ch of 'jhkg') for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (tile(c, r) !== ch || seenT[r * cols + c]) continue;
      const list = [], q = [[c, r]]; seenT[r * cols + c] = 1;
      while (q.length) {
        const [a, b] = q.pop(); list.push({ c: a, r: b });
        for (const [dc, dr] of DIRS) { const na = a + dc, nb = b + dr; if (tile(na, nb) === ch && !seenT[nb * cols + na]) { seenT[nb * cols + na] = 1; q.push([na, nb]); } }
      }
      const bb = bbox(list), ride = (game.map.rides || []).find(([rc, rr]) => rc > bb.c0 && rc < bb.c1 && rr > bb.r0 && rr < bb.r1);
      comps.push({ ch, tiles: list, b: bb, kind: ride ? ride[2] : KIND[ch] });
    }
    const doorsOf = (b, ch) => { // the gaps in a building's outline (open doorways and paid gates), and which way each one faces
      const out = [];
      for (let r = b.r0; r <= b.r1; r++) for (let c = b.c0; c <= b.c1; c++) {
        const eR = r === b.r0 || r === b.r1, eC = c === b.c0 || c === b.c1;
        if (!(eR || eC) || (eR && eC) || tile(c, r) === ch) continue;
        const gate = doorAt.has(r * cols + c); if (!gate && !game.walk(c, r)) continue;
        out.push({ c, r, gate, dir: r === b.r1 ? [0, 1] : r === b.r0 ? [0, -1] : c === b.c1 ? [1, 0] : [-1, 0] });
      }
      return out;
    };
    const gold = std(0xd8a838, null, 0.35, { metalness: 0.7 }), dark = std(0x1a1418, null, 0.7), bone = std(0xd8ccb0, null, 0.7);
    const flags = [], scares = [], eyes = [], gallery = [];
    let trapeze = null;
    const hoardMats = HOARD.map((_, k) => std(0xffffff, hoardTex(k), 0.85)), posterMats = POSTERS.map((_, k) => std(0xffffff, posterTex(k), 0.8, { transparent: true, alphaTest: 0.4 }));
    let posterN = 0;
    const hoardings = (tiles) => { // tall painted board fences: one colour per run, bills pasted on, bulbs along the top
      const byMat = HOARD.map(() => []);
      for (const t of tiles) {
        const k = ((t.c * 3 + t.r * 5) >> 2) % HOARD.length; byMat[k].push(M4(t.c * S, 0, t.r * S));
        for (const [dc, dr] of DIRS) {
          const nc = t.c + dc, nr = t.r + dr; if (!game.walk(nc, nr) && !doorAt.has(nr * cols + nc)) continue;
          if (doorAt.has(nr * cols + nc)) continue;
          const ex = t.c * S + dc * (S / 2 + 0.02), ez = t.r * S + dr * (S / 2 + 0.02), along = dc === 0;
          for (let i = 0; i < 3; i++) addBulb(ex + (along ? -0.66 + i * 0.66 : 0), WALL_H - 0.12, ez + (along ? 0 : -0.66 + i * 0.66), edgeN++);
          if ((t.c * 7 + t.r * 11 + dc * 3 + dr) % 3 === 0) { // a bill pasted on this face
            const p = new THREE.Mesh(SS.geo('cposter', () => new THREE.PlaneGeometry(0.95, 1.42)), posterMats[posterN++ % posterMats.length]);
            p.position.set(t.c * S + dc * (S / 2 + 0.012), rand(1.3, 1.6), t.r * S + dr * (S / 2 + 0.012)); p.rotation.set(0, Math.atan2(dc, dr), rand(-0.06, 0.06)); root.add(p);
          }
        }
      }
      byMat.forEach((list, k) => { if (list.length) game.instanced(wallGeo, hoardMats[k], list); });
      const capM = []; for (const t of tiles) capM.push(M4(t.c * S, WALL_H + 0.05, t.r * S));
      game.instanced(SS.geo('chcap', () => new THREE.BoxGeometry(S + 0.08, 0.1, S + 0.08)), gold, capM, false); // a gilded cap along the top
    };
    const coffin = (x, z, ry) => { // a coffin on its end against the wall; a skeleton waits inside to jump out at you
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; sc.add(g);
      const wood = std(0x2a1a14, null, 0.8);
      box(g, 0.75, 2.0, 0.08, wood, 0, 1.0, -0.22); for (const s of [-1, 1]) box(g, 0.06, 2.0, 0.42, wood, s * 0.36, 1.0, 0); box(g, 0.75, 0.08, 0.42, wood, 0, 0.04, 0);
      const lid = box(g, 0.75, 2.0, 0.06, wood, -0.36, 1.0, 0.25); lid.geometry = SS.geo('ccoffinLid', () => new THREE.BoxGeometry(0.75, 2.0, 0.06).translate(0.375, 0, 0)); lid.position.set(-0.375, 1.0, 0.24);
      const sk = new THREE.Group(); sk.position.set(0, 0.05, -0.05); g.add(sk); // hinged at the feet: it pitches forward out of the box
      for (const s of [-1, 1]) { const leg = cyl(sk, 0.03, 0.03, 0.85, bone, s * 0.08, 0.45, 0, 6); leg.castShadow = false; }
      box(sk, 0.22, 0.06, 0.12, bone, 0, 0.92, 0); for (let i = 0; i < 4; i++) box(sk, 0.3 - i * 0.03, 0.03, 0.16, bone, 0, 1.1 + i * 0.09, 0); // pelvis and ribs
      cyl(sk, 0.02, 0.02, 0.5, bone, 0, 1.2, -0.05, 6);
      for (const s of [-1, 1]) { const arm = cyl(sk, 0.025, 0.022, 0.62, bone, s * 0.2, 1.18, 0.08, 6); arm.rotation.x = -0.9; arm.rotation.z = s * 0.25; }
      const skull = new THREE.Mesh(SS.geo('cskull', () => new THREE.SphereGeometry(0.12, 12, 10).scale(1, 1.05, 1.1)), bone); skull.position.set(0, 1.58, 0.02); sk.add(skull);
      const eyeM = new THREE.MeshBasicMaterial({ color: 0x60ff50 });
      for (const s of [-1, 1]) { const e = new THREE.Mesh(SS.geo('cseye', () => new THREE.SphereGeometry(0.028, 8, 6)), eyeM); e.position.set(s * 0.045, 1.6, 0.13); sk.add(e); }
      sk.rotation.x = -0.12; // leaning back in the box
      scares.push({ g, sk, lid, x: g.position.x, z: g.position.z, t: -1, cd: 0, eyeM });
    };
    for (const B of comps) {
      const { ch, tiles, b, kind } = B;
      if (kind === 'hoard') { hoardings(tiles); continue; }
      const mat = WALL[kind];
      game.instanced(wallGeo, mat, tiles.map((t) => M4(t.c * S, 0, t.r * S)));
      const x0 = b.c0 * S - S / 2, x1 = b.c1 * S + S / 2, z0 = b.r0 * S - S / 2, z1 = b.r1 * S + S / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const doors = doorsOf(b, ch);
      for (const d of doors) { const lin = box(root, d.dir[0] ? 0.5 : S, 0.6, d.dir[0] ? S : 0.5, mat, d.c * S, WALL_H - 0.3, d.r * S); lin.castShadow = false; } // a lintel over every doorway
      const main = (kind === 'bigtop' || kind === 'ghost' ? doors.find((d) => d.gate) : doors.find((d) => !d.gate)) || doors[0] || { c: (b.c0 + b.c1) / 2, r: b.r1, dir: [0, 1] };
      const dx = main.c * S, dz = main.r * S, [fx, fz] = main.dir, face = Math.atan2(fx, fz);
      if (kind === 'bigtop') { // a long striped big top: one canvas over the whole ring, a scalloped valance, pennants on the king pole
        const rx = (x1 - x0) / 2 + 0.6, rz = (z1 - z0) / 2 + 0.6, TH = 6.4;
        const canvas = std(0xffffff, stripeTex('#c81e2a', '#ece2cc', 16), 0.9, { side: THREE.DoubleSide }); canvas.map.repeat.set(3, 1);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1, TH, 48, 1, true), canvas); cone.scale.set(rx, 1, rz); cone.position.set(cx, WALL_H + TH / 2, cz); cone.castShadow = true; root.add(cone);
        const val = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.6, 48, 1, true), std(0xffffff, stripeTex('#e8c040', '#2a3a8a', 32), 0.85, { side: THREE.DoubleSide })); val.scale.set(rx, 1, rz); val.position.set(cx, WALL_H - 0.25, cz); root.add(val);
        for (let i = 0; i < 110; i++) { const a = (i / 110) * Math.PI * 2; addBulb(cx + Math.cos(a) * (rx + 0.05), WALL_H + 0.05, cz + Math.sin(a) * (rz + 0.05), i); }
        for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; for (let i = 1; i < 11; i++) { const t = i / 11; addBulb(cx + Math.cos(a) * (rx + 0.06) * (1 - t), WALL_H + TH * t + 0.06, cz + Math.sin(a) * (rz + 0.06) * (1 - t), k + i); } } // strings of lights up the seams
        cyl(root, 0.09, 0.12, 2.6, gold, cx, WALL_H + TH + 1.1, cz, 8);
        const flag = new THREE.Mesh(SS.geo('cflag', () => new THREE.PlaneGeometry(1.4, 0.7).translate(0.7, 0, 0)), std(0xc81e2a, null, 0.8, { side: THREE.DoubleSide })); flag.position.set(cx, WALL_H + TH + 2.0, cz); sc.add(flag); flags.push(flag);
        for (const s of [-1, 1]) { // smaller pennants at both ends
          const px = cx + s * rx * 0.62, py = WALL_H + TH * 0.38; cyl(root, 0.05, 0.06, 1.6, gold, px, py + 0.8, cz, 6);
          const f2 = new THREE.Mesh(SS.geo('cflag2', () => new THREE.PlaneGeometry(0.9, 0.45).translate(0.45, 0, 0)), std(0x2a3a8a, null, 0.8, { side: THREE.DoubleSide })); f2.position.set(px, py + 1.4, cz); sc.add(f2); flags.push(f2);
        }
        // inside: a ring curb in the sawdust, a tipped-over podium, a trapeze hanging still, a cannon for the human cannonball
        const R0 = Math.min(rx, rz) * 0.55;
        const curb = new THREE.Mesh(new THREE.TorusGeometry(R0, 0.14, 6, 40), std(0xc81e2a, null, 0.7)); curb.rotation.x = Math.PI / 2; curb.position.set(cx, 0.1, cz); root.add(curb);
        const pod = cyl(root, 0.5, 0.6, 0.5, std(0xffffff, stripeTex('#2a3a8a', '#e8c040', 12), 0.8), cx + 2.2, 0.5, cz - 0.6, 16); pod.rotation.z = Math.PI / 2;
        cyl(root, 0.45, 0.55, 0.6, std(0xffffff, stripeTex('#c81e2a', '#e8c040', 12), 0.8), cx - 2.4, 0.3, cz + 0.5, 16);
        for (const s of [-1, 1]) { const rope = cyl(root, 0.012, 0.012, 3.6, dark, cx + s * 0.62, 2.6 + 1.8, cz + 1, 4); rope.castShadow = false; }
        box(root, 1.3, 0.06, 0.06, gold, cx, 2.6, cz + 1, 0, false); trapeze = { x: cx, y: 2.63, z: cz + 1 };
        const can = new THREE.Group(); can.position.set(x1 - 4.2, 0, cz + 1.5); can.rotation.y = -2.2; root.add(can);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.6, 16), std(0x3a4a8a, null, 0.4, { metalness: 0.5 })); barrel.position.set(0, 1.4, 0.4); barrel.rotation.x = 0.75; can.add(barrel);
        for (const z of [-0.3, 0.6]) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 16), gold); band.position.set(0, 1.4 + z * Math.cos(0.75), 0.4 + z * Math.sin(0.75)); band.rotation.x = 0.75 + Math.PI / 2; can.add(band); }
        box(can, 1.0, 0.5, 1.6, std(0xc81e2a, null, 0.7), 0, 0.45, 0);
        for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 16), gold); wh.rotation.z = Math.PI / 2; wh.position.set(s * 0.58, 0.45, 0); can.add(wh); }
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), std(0xffffff, signTex('BIG TOP', '#2a1a40', '#f0c040'), 0.7));
        sign.position.set(dx + fx * 1.9, WALL_H + 0.7, dz + fz * 1.9); sign.rotation.y = face; root.add(sign);
      } else if (kind === 'funhouse') { // the funhouse: flat roof with a striped parapet, a giant clown face over every door
        box(root, x1 - x0 + 0.2, 0.3, z1 - z0 + 0.2, dark, cx, WALL_H + 0.15, cz);
        for (let i = 0; i < Math.round((x1 - x0) / 0.8); i++) for (const z of [z0, z1]) box(root, 0.4, 0.5, 0.25, i % 2 ? gold : std(0x30b0a0, null, 0.7), x0 + 0.4 + i * 0.8, WALL_H + 0.55, z);
        for (const d of doors) {
          const ddx = d.c * S, ddz = d.r * S, [ffx, ffz] = d.dir;
          const face0 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), std(0xffffff, clownTex(), 0.75, { transparent: true, alphaTest: 0.3 }));
          face0.position.set(ddx + ffx * 1.14, 2.35, ddz + ffz * 1.14); face0.rotation.y = Math.atan2(ffx, ffz); root.add(face0);
          for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, px = Math.cos(a) * 2.3, py = Math.sin(a) * 2.35; addBulb(ddx + ffx * 1.18 + (ffz ? px : 0), 2.35 + py, ddz + ffz * 1.18 + (ffx ? px : 0), i * 2 + 1); }
        }
        const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), std(0x1a1020, null, 0.9)); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, WALL_H - 0.01, cz); root.add(ceil);
        const mirror = std(0xb8c8d8, null, 0.05, { metalness: 1 }); // inside: warped mirrors on the walls
        for (const it of tiles) for (const [ddc, ddr] of DIRS) {
          if (!game.interior[(it.r + ddr) * cols + it.c + ddc] || (it.c * 5 + it.r) % 2) continue;
          const m = new THREE.Mesh(SS.geo('cmirror', () => { const g = new THREE.PlaneGeometry(1.2, 2.2, 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 1.2) * Math.PI) * 0.12); g.computeVertexNormals(); return g; }), mirror);
          m.position.set(it.c * S + ddc * 1.02, 1.3, it.r * S + ddr * 1.02); m.rotation.y = Math.atan2(ddc, ddr); root.add(m);
        }
      } else if (kind === 'ghost') { // the ghost train: a haunted castle front, a skull over the door, a dark ride inside
        const stone = std(0x2a2638, null, 0.9);
        box(root, x1 - x0 + 0.2, 0.3, z1 - z0 + 0.2, dark, cx, WALL_H + 0.15, cz);
        for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.9) for (const z of [z0 + 0.15, z1 - 0.15]) box(root, 0.45, 0.55, 0.3, stone, x, WALL_H + 0.57, z); // battlements
        for (let z = z0 + 0.3; z < z1 - 0.1; z += 0.9) for (const x of [x0 + 0.15, x1 - 0.15]) box(root, 0.3, 0.55, 0.45, stone, x, WALL_H + 0.57, z);
        const tx = fz ? x0 + 1.2 : (fx > 0 ? x1 - 1.2 : x0 + 1.2), tz = fz ? (fz > 0 ? z1 - 1.2 : z0 + 1.2) : z0 + 1.2; // a crooked tower on the front corner
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 3.6, 12), stone); tower.position.set(tx, WALL_H + 1.8, tz); tower.rotation.z = 0.05; tower.castShadow = true; root.add(tower);
        const tr = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.6, 12), std(0x2a1040, null, 0.7)); tr.position.set(tx + 0.1, WALL_H + 4.9, tz); tr.rotation.z = 0.1; root.add(tr);
        const win = new THREE.Mesh(SS.geo('cgwin', () => new THREE.PlaneGeometry(0.35, 0.6)), new THREE.MeshBasicMaterial({ color: 0x70ff50 })); win.position.set(tx + fx * 1.0, WALL_H + 2.2, tz + fz * 1.0); win.rotation.y = face; sc.add(win); eyes.push({ m: win, ph: rand(0, 6), win: true });
        const skull = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), std(0xffffff, skullTex(false), 0.8, { transparent: true, alphaTest: 0.3, emissive: 0xffffff, emissiveMap: skullTex(true), emissiveIntensity: 1 }));
        skull.position.set(dx + fx * 1.04, 2.6, dz + fz * 1.04); skull.rotation.y = face; sc.add(skull); B.skull = skull;
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.9), new THREE.MeshBasicMaterial({ map: signTex("DEAD MAN'S TUNNEL", '#0a140a', '#70ff50') }));
        sign.position.set(dx + fx * 1.1, 5.65, dz + fz * 1.1); sign.rotation.y = face; root.add(sign);
        const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), std(0x08060c, null, 0.95)); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, WALL_H - 0.01, cz); root.add(ceil);
        // the track: a loop of rails round the inside, sleepers every few steps
        const ix0 = (b.c0 + 1) * S, ix1 = (b.c1 - 1) * S, iz0 = (b.r0 + 1) * S, iz1 = (b.r1 - 1) * S, railM = std(0x6a6a70, null, 0.4, { metalness: 0.7 }), sleeper = std(0x2a1a10, null, 0.9);
        for (const [ax, az, bx, bz] of [[ix0, iz0, ix1, iz0], [ix1, iz0, ix1, iz1], [ix1, iz1, ix0, iz1], [ix0, iz1, ix0, iz0]]) {
          const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = Math.cos(ang), nz = -Math.sin(ang);
          for (const s of [-0.32, 0.32]) { const rl = box(root, 0.05, 0.05, len + 0.64, railM, mx + nx * s, 0.05, mz + nz * s, ang, false); rl.receiveShadow = false; }
          for (let t = 0; t <= len; t += 0.7) box(root, 0.9, 0.03, 0.14, sleeper, ax + (bx - ax) * (t / len), 0.015, az + (bz - az) * (t / len), ang, false);
        }
        // coffins against the inner walls; eyes glowing in the dark
        const spots = [];
        for (let r = b.r0 + 1; r < b.r1; r++) for (let c = b.c0 + 1; c < b.c1; c++) {
          if (tile(c, r) !== ',') continue;
          const w = DIRS.find(([ddc, ddr]) => tile(c + ddc, r + ddr) === ch && !(r + ddr === main.r && c + ddc === main.c));
          if (w && DIRS.filter(([ddc, ddr]) => tile(c + ddc, r + ddr) === ch).length === 1) spots.push({ c, r, w });
        }
        spots.sort((p, q) => ((p.c * 7 + p.r * 13) % 11) - ((q.c * 7 + q.r * 13) % 11));
        const used = [];
        for (const s of spots) {
          if (used.length >= 4 || used.some((u) => Math.hypot(u.c - s.c, u.r - s.r) < 3)) continue; used.push(s);
          coffin(s.c * S + s.w[0] * 0.72, s.r * S + s.w[1] * 0.72, Math.atan2(-s.w[0], -s.w[1]));
        }
        const eyeMats = [new THREE.MeshBasicMaterial({ color: 0xff2a1a }), new THREE.MeshBasicMaterial({ color: 0x70ff50 }), new THREE.MeshBasicMaterial({ color: 0xffd040 })];
        for (const it of tiles) for (const [ddc, ddr] of DIRS) {
          if (!game.interior[(it.r + ddr) * cols + it.c + ddc] || (it.c * 3 + it.r * 7) % 4) continue;
          const pair = new THREE.Group(); pair.position.set(it.c * S + ddc * 1.01, rand(1.2, 2.6), it.r * S + ddr * 1.01); pair.rotation.y = Math.atan2(ddc, ddr); sc.add(pair);
          const em = pick(eyeMats); for (const s of [-1, 1]) { const e = new THREE.Mesh(SS.geo('cgeye', () => new THREE.SphereGeometry(0.035, 8, 6).scale(1.3, 0.7, 0.4)), em); e.position.x = s * 0.08; pair.add(e); }
          eyes.push({ m: pair, ph: rand(0, 20) });
        }
      } else { // the arcade: a peaked false front with a lit sign, dead cabinets along one wall, a shooting gallery at the back
        box(root, x1 - x0 + 0.2, 0.3, z1 - z0 + 0.2, dark, cx, WALL_H + 0.15, cz);
        const front = new THREE.Mesh(new THREE.PlaneGeometry(fx ? z1 - z0 : x1 - x0, 1.6), WALL.arcade); front.position.set(cx + fx * ((x1 - x0) / 2 + 0.02), WALL_H + 0.8, cz + fz * ((z1 - z0) / 2 + 0.02)); front.rotation.y = face; root.add(front);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: signTex('ARCADE', '#1a0a20', '#ff4aa0') }));
        sign.position.set(cx + fx * ((x1 - x0) / 2 + 0.05), WALL_H + 0.8, cz + fz * ((z1 - z0) / 2 + 0.05)); sign.rotation.y = face; root.add(sign);
        const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), std(0x2a1a14, null, 0.9)); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, WALL_H - 0.01, cz); root.add(ceil);
        // the back wall (opposite the main door): the shooting gallery, a counter and a belt of tin ducks that still goes round
        const bx = fx ? (fx > 0 ? x0 + S + 0.06 : x1 - S - 0.06) : cx, bz = fz ? (fz > 0 ? z0 + S + 0.06 : z1 - S - 0.06) : cz, side = fx ? z1 - z0 - 2 * S : x1 - x0 - 2 * S;
        const g2 = new THREE.Group(); g2.position.set(bx, 0, bz); g2.rotation.y = face; root.add(g2); // local +z points into the room
        const back = new THREE.Mesh(new THREE.PlaneGeometry(side, 1.6), std(0xffffff, stripeTex('#1a3a6a', '#2a5a9a', 10, false), 0.8)); back.position.set(0, 1.6, 0.01); g2.add(back);
        box(g2, side, 1.0, 0.5, std(0xffffff, boothTex(), 0.8), 0, 0.5, 1.4); // the counter
        box(g2, side, 0.06, 0.6, gold, 0, 1.03, 1.4);
        const ducksG = new THREE.Group(); ducksG.position.copy(g2.position); ducksG.rotation.y = face; sc.add(ducksG);
        const tin = std(0xe8c020, null, 0.4, { metalness: 0.5 }), tinR = std(0xc81e24, null, 0.4, { metalness: 0.5 });
        for (let i = 0; i < 9; i++) {
          const d = new THREE.Group(); ducksG.add(d);
          box(d, 0.3, 0.2, 0.03, i % 3 ? tin : tinR, 0, 0.1, 0); const hd = new THREE.Mesh(SS.geo('cgduckH', () => new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12).rotateX(Math.PI / 2)), i % 3 ? tin : tinR); hd.position.set(0.12, 0.26, 0); d.add(hd);
          gallery.push({ d, u: i / 9, half: side / 2 - 0.3, y: 1.55 });
        }
        for (let i = 0; i < 4; i++) { // dead cabinets in a row along a side wall, starting by the door
          const ca = new THREE.Group(); root.add(ca);
          if (fx) { ca.position.set(fx < 0 ? x0 + S + 1.2 + i * 1.1 : x1 - S - 1.2 - i * 1.1, 0, z0 + S + 0.36); ca.rotation.y = 0; }
          else { ca.position.set(x0 + S + 0.36, 0, fz < 0 ? z0 + S + 1.2 + i * 1.1 : z1 - S - 1.2 - i * 1.1); ca.rotation.y = Math.PI / 2; }
          box(ca, 0.7, 1.7, 0.6, std(0x1a1a30, null, 0.6), 0, 0.85, 0);
          const scr = new THREE.Mesh(SS.geo('cscr', () => new THREE.PlaneGeometry(0.5, 0.4)), new THREE.MeshBasicMaterial({ color: pick([0x1a3a2a, 0x2a1a3a, 0x3a2a1a]) })); scr.position.set(0, 1.3, 0.31); ca.add(scr);
        }
      }
    }

    // ---------- the paid gates: a picket gate in red and cream, chained and padlocked, the price on a board above ----------
    const gates = {}, gateWood = [std(0xa81e24, null, 0.7), std(0xe8dcc0, null, 0.7)], iron = std(0x2a2a2e, null, 0.5, { metalness: 0.6 });
    for (const d of game.doors) {
      const alongX = solidT(d.c - 1, d.r) || solidT(d.c + 1, d.r);
      const g = new THREE.Group(); g.position.set(d.c * S, 0, d.r * S); g.rotation.y = alongX ? 0 : Math.PI / 2; sc.add(g);
      const leaves = [];
      for (const s of [-1, 1]) {
        const hinge = new THREE.Group(); hinge.position.set(s * 0.98, 0, 0); g.add(hinge);
        for (const y of [0.35, 1.45]) box(hinge, 0.96, 0.09, 0.06, gateWood[0], -s * 0.48, y, 0);
        for (let i = 0; i < 5; i++) {
          const px = -s * (0.09 + i * 0.19); box(hinge, 0.12, 1.7, 0.05, gateWood[i % 2], px, 0.9, 0.02);
          const tip = new THREE.Mesh(SS.geo('cgtip', () => new THREE.ConeGeometry(0.085, 0.2, 4).rotateY(Math.PI / 4)), gateWood[i % 2]); tip.position.set(px, 1.85, 0.02); hinge.add(tip);
        }
        leaves.push(hinge);
      }
      for (const s of [-1, 1]) { const post = cyl(g, 0.07, 0.08, 2.3, gold, s * 1.0, 1.15, 0, 8); post.castShadow = false; }
      const chain = box(g, 1.3, 0.035, 0.035, iron, 0, 1.1, 0.07); chain.rotation.z = 0.06;
      const lock = box(g, 0.13, 0.16, 0.07, std(0x8a7a3a, null, 0.4, { metalness: 0.7 }), 0, 1.02, 0.11);
      const signM = new THREE.MeshBasicMaterial({ map: gateTex(d.name, d.cost), side: THREE.DoubleSide });
      const sign = new THREE.Mesh(SS.geo('cgsign', () => new THREE.PlaneGeometry(1.9, 0.6)), signM); sign.position.set(0, 2.45, 0); g.add(sign);
      g.updateMatrixWorld(true);
      for (let i = 0; i < 8; i++) { const p = new V3(-0.95 + i * (1.9 / 7), 2.82, 0); g.localToWorld(p); addBulb(p.x, p.y, p.z, i); } // a row of bulbs on top of the board
      gates[d.i] = { g, leaves, chain, lock, t: -1 };
    }
    T.openDoor = (d) => { const m = gates[d.i]; if (!m) return; m.t = 0; m.chain.visible = m.lock.visible = false; };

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
      for (const d of DIRS) { const n = tile(c + d[0], r + d[1]), ft = game.floorType(c + d[0], r + d[1]); const s = n === '#' || 'cxwhjkogERYU'.includes(n) ? -1 : ft === '-' ? 3 : 2; if (s > bs) { bs = s; best = d; } }
      return best;
    };
    let stallN = 0; const crateTop = {};
    for (const it of items) {
      const x = it.c * S, z = it.r * S;
      if (it.ch === 'L') continue; // (lamps below, nearest the start first: only so many of them get a real light)
      if (it.ch === 'c') {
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
        g.updateMatrixWorld(true); crateTop[it.r * cols + it.c] = new V3(-0.25, 1.345, 0.05).applyMatrix4(g.matrixWorld); // where something small can sit on the stack
      }
    }

    // lamp posts: the ones nearest the start first (only so many of them get a real light)
    for (const l of scan('L').sort((a, b) => Math.hypot(a.c - game.start.c, a.r - game.start.r) - Math.hypot(b.c - game.start.c, b.r - game.start.r))) game.addLamp(l.c * S, l.r * S, th, false);
    const awayFromWall = (c, r) => { const w = DIRS.find(([dc, dr]) => solidT(c + dc, r + dr)); return w ? [-w[0], -w[1]] : [0, 1]; };
    const glowTex = SS.tex(64, 64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });

    // ---------- ticket booths (E): striped kiosks with a barred window ----------
    const boothM = std(0xffffff, stripeTex('#c81e2a', '#ece2cc', 6), 0.85), ticketM = new THREE.MeshBasicMaterial({ map: signTex('TICKETS', '#2a0a12', '#ffd040') });
    for (const t of scan('E')) {
      const [fx, fz] = awayFromWall(t.c, t.r), g = new THREE.Group(); g.position.set(t.c * S - fx * 0.15, 0, t.r * S - fz * 0.15); g.rotation.y = Math.atan2(fx, fz); root.add(g);
      box(g, 1.5, 2.3, 1.4, boothM, 0, 1.15, 0);
      const win = new THREE.Mesh(SS.geo('ctwin', () => new THREE.PlaneGeometry(0.9, 0.7)), new THREE.MeshBasicMaterial({ color: 0x0a0608 })); win.position.set(0, 1.45, 0.705); g.add(win);
      for (let i = 0; i < 5; i++) box(g, 0.025, 0.7, 0.025, gold, -0.36 + i * 0.18, 1.45, 0.73, 0, false);
      box(g, 1.1, 0.06, 0.3, dark, 0, 1.08, 0.82);
      const roof = new THREE.Mesh(SS.geo('ctroof', () => new THREE.ConeGeometry(1.15, 0.9, 4).rotateY(Math.PI / 4)), std(0x2a3a8a, null, 0.7)); roof.position.y = 2.75; g.add(roof);
      const knob = new THREE.Mesh(SS.geo('ctball', () => new THREE.SphereGeometry(0.1, 10, 8)), gold); knob.position.y = 3.25; g.add(knob);
      const sign = new THREE.Mesh(SS.geo('ctsign', () => new THREE.PlaneGeometry(1.3, 0.32)), ticketM); sign.position.set(0, 2.0, 0.71); g.add(sign);
      g.updateMatrixWorld(true); for (let i = 0; i < 6; i++) { const p = new V3(-0.65 + i * 0.26, 2.22, 0.74); g.localToWorld(p); addBulb(p.x, p.y, p.z, i); }
    }

    // ---------- ghost train cars (R): stopped on the track where the power died ----------
    const carM = std(0x7a1018, null, 0.5, { metalness: 0.3 }), demonM = std(0xffffff, SS.tex(64, 64, (x, s) => {
      x.fillStyle = '#7a1018'; x.fillRect(0, 0, s, s); x.fillStyle = '#ffd040'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(s / 2 + sx * 13, 24, 8, 5, sx * 0.4, 0, 7); x.fill(); }
      x.fillStyle = '#0a0406'; x.beginPath(); x.moveTo(12, 38); x.quadraticCurveTo(s / 2, 62, s - 12, 38); x.quadraticCurveTo(s / 2, 48, 12, 38); x.fill();
      x.fillStyle = '#f0e8d0'; for (const fx of [22, 38]) { x.beginPath(); x.moveTo(fx, 41); x.lineTo(fx + 4, 41); x.lineTo(fx + 2, 50); x.fill(); }
      x.fillStyle = '#3a0408'; for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(s / 2 + sx * 20, 12); x.lineTo(s / 2 + sx * 30, 0); x.lineTo(s / 2 + sx * 14, 8); x.fill(); }
    }), 0.6);
    for (const t of scan('R')) {
      const g = new THREE.Group(); g.position.set(t.c * S, 0, t.r * S); g.rotation.y = rand(-0.2, 0.2) + (t.c * 7 % 2 ? Math.PI : 0); root.add(g);
      box(g, 0.95, 0.45, 1.35, carM, 0, 0.42, 0); box(g, 0.95, 0.6, 0.12, carM, 0, 0.88, -0.6); box(g, 0.8, 0.1, 0.5, dark, 0, 0.68, -0.25);
      const bar = cyl(g, 0.025, 0.025, 0.9, gold, 0, 0.98, 0.2, 8); bar.rotation.z = Math.PI / 2;
      const face = new THREE.Mesh(SS.geo('crface', () => new THREE.PlaneGeometry(0.9, 0.5)), demonM); face.position.set(0, 0.45, 0.68); g.add(face);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const w = cyl(g, 0.12, 0.12, 0.08, dark, a * 0.5, 0.12, b * 0.45, 10); w.rotation.z = Math.PI / 2; }
    }

    // ---------- the strongman's high striker (Y): hit the pad, the puck flies up the wire; ring the bell ----------
    let striker = null;
    for (const t of scan('Y')) {
      const x = t.c * S, z = t.r * S, nd = game.doors.slice().sort((a, b) => Math.hypot(a.c - t.c, a.r - t.r) - Math.hypot(b.c - t.c, b.r - t.r))[0];
      const face = nd ? Math.atan2(nd.c - t.c, nd.r - t.r) : 0;
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face; sc.add(g);
      const red = std(0xa81e24, null, 0.6), cream = std(0xe8dcc0, null, 0.7);
      box(g, 1.4, 0.22, 1.2, red, 0, 0.11, 0); box(g, 1.44, 0.05, 1.24, gold, 0, 0.24, 0);
      const pad = new THREE.Group(); pad.position.set(0, 0.28, 0.3); g.add(pad); box(pad, 0.5, 0.08, 0.36, std(0x2a2a2e, null, 0.5, { metalness: 0.5 }), 0, 0.04, 0.05);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.56, 4.3, 0.1), [cream, cream, cream, cream, std(0xffffff, scaleTex(), 0.7), cream]); board.position.set(0, 2.4, -0.3); board.castShadow = true; g.add(board);
      for (const s of [-1, 1]) box(g, 0.07, 4.4, 0.16, red, s * 0.32, 2.45, -0.28);
      const wire = cyl(g, 0.012, 0.012, 4.1, std(0x8a8a90, null, 0.3, { metalness: 0.8 }), 0, 2.35, -0.14, 6); wire.castShadow = false;
      const puck = new THREE.Mesh(SS.geo('cspuck', () => new THREE.CylinderGeometry(0.075, 0.075, 0.12, 12)), std(0xd02020, null, 0.4, { plain: true })); puck.position.set(0, 0.45, -0.14); g.add(puck);
      const bellM = std(0xd8a838, null, 0.25, { metalness: 0.9, emissive: 0x3a2000, emissiveIntensity: 0.4 });
      const bell = new THREE.Mesh(SS.geo('csbell', () => new THREE.SphereGeometry(0.24, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)), bellM); bell.position.set(0, 4.62, -0.14); g.add(bell);
      box(g, 0.08, 0.3, 0.08, gold, 0, 4.75, -0.28);
      const top = new THREE.Mesh(SS.geo('cstop', () => new THREE.PlaneGeometry(2.0, 0.55)), new THREE.MeshBasicMaterial({ map: signTex('TEST YOUR STRENGTH', '#2a0a12', '#ffd040') })); top.position.set(0, 5.25, -0.25); g.add(top);
      const mal = new THREE.Group(); mal.position.set(0.62, 0.24, 0.45); mal.rotation.z = 0.35; g.add(mal); // the mallet, leaning on the base
      cyl(mal, 0.028, 0.032, 1.1, std(0x8a6a40, null, 0.7), 0, 0.55, 0, 8);
      const head = new THREE.Mesh(SS.geo('csmh', () => new THREE.CylinderGeometry(0.11, 0.11, 0.34, 12).rotateZ(Math.PI / 2)), std(0x5a3a20, null, 0.6)); head.position.y = 1.12; mal.add(head);
      g.updateMatrixWorld(true);
      for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const p = new V3(s * 0.4, 0.5 + i * 0.36, -0.2); g.localToWorld(p); addBulb(p.x, p.y, p.z, i * 2 + (s > 0 ? 1 : 0)); }
      striker = { g, puck, bell, bellM, pad, mal, x, z, ry: face, base: 0.45, top: 4.5 };
    }

    // ---------- the fortune teller (U): Madame Vesna, an automaton in a glass case, hands over a crystal ball ----------
    let teller = null;
    for (const t of scan('U')) {
      const [fx, fz] = awayFromWall(t.c, t.r), face = Math.atan2(fx, fz);
      const g = new THREE.Group(); g.position.set(t.c * S - fx * 0.35, 0, t.r * S - fz * 0.35); g.rotation.y = face; sc.add(g);
      const wood = std(0x4a1a2a, null, 0.6), glass = new THREE.MeshStandardMaterial({ color: 0xc8d8ff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.3, depthWrite: false });
      box(g, 1.3, 1.0, 0.95, wood, 0, 0.5, 0); box(g, 1.36, 0.06, 1.0, gold, 0, 1.02, 0);
      for (let i = 0; i < 3; i++) box(g, 1.0 - i * 0.2, 0.04, 0.02, gold, 0, 0.3 + i * 0.12, 0.48, 0, false); // carved bands
      box(g, 0.3, 0.04, 0.02, dark, 0, 0.82, 0.48, 0, false); // the card slot
      for (const s of [-1, 1]) for (const zz of [-1, 1]) box(g, 0.06, 1.3, 0.06, gold, s * 0.62, 1.7, zz * 0.44);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.28, 0.86), glass); gl.position.y = 1.7; g.add(gl);
      box(g, 1.4, 0.12, 1.02, wood, 0, 2.4, 0);
      const dome = new THREE.Mesh(SS.geo('czdome', () => new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)), wood); dome.scale.set(1.1, 0.6, 0.8); dome.position.y = 2.46; g.add(dome);
      const sign = new THREE.Mesh(SS.geo('czsign', () => new THREE.PlaneGeometry(1.4, 0.36)), new THREE.MeshBasicMaterial({ map: signTex('MADAME VESNA', '#2a0a30', '#e8c0ff') })); sign.position.set(0, 2.66, 0.5); g.add(sign);
      const robe = std(0x4a1a6a, null, 0.7), skin = std(0xd8c0a8, null, 0.45, { plain: true });
      cyl(g, 0.16, 0.3, 0.62, robe, 0, 1.36, -0.15, 14);
      const head = new THREE.Group(); head.position.set(0, 1.86, -0.15); g.add(head);
      head.add(new THREE.Mesh(SS.geo('czhead', () => new THREE.SphereGeometry(0.12, 14, 12)), skin));
      const turban = new THREE.Mesh(SS.geo('czturb', () => new THREE.SphereGeometry(0.15, 14, 10)), std(0xc8a040, null, 0.5)); turban.scale.set(1, 0.7, 1); turban.position.y = 0.1; head.add(turban);
      const jewel = new THREE.Mesh(SS.geo('czjew', () => new THREE.SphereGeometry(0.025, 8, 6)), new THREE.MeshBasicMaterial({ color: 0xff3060 })); jewel.position.set(0, 0.12, 0.14); head.add(jewel);
      const eyeM = new THREE.MeshBasicMaterial({ color: 0x1a0a20 }); for (const s of [-1, 1]) { const e = new THREE.Mesh(SS.geo('czeye', () => new THREE.SphereGeometry(0.018, 8, 6)), eyeM); e.position.set(s * 0.045, 0.01, 0.105); head.add(e); }
      const hands = [];
      for (const s of [-1, 1]) {
        const arm = cyl(g, 0.04, 0.05, 0.4, robe, s * 0.2, 1.45, 0.0, 8); arm.rotation.x = -1.0; arm.rotation.z = s * -0.3;
        const hd = new THREE.Mesh(SS.geo('czhand', () => new THREE.SphereGeometry(0.045, 8, 6)), skin); hd.position.set(s * 0.14, 1.32, 0.2); g.add(hd); hands.push(hd);
      }
      cyl(g, 0.05, 0.08, 0.2, gold, 0, 1.12, 0.18, 10);
      const ballM = new THREE.MeshBasicMaterial({ color: 0xb080ff, transparent: true, opacity: 0.85 });
      const ball = new THREE.Mesh(SS.geo('czball', () => new THREE.SphereGeometry(0.11, 16, 12)), ballM); ball.position.set(0, 1.32, 0.18); g.add(ball);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xb080ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(0.7); halo.position.copy(ball.position); g.add(halo);
      teller = { g, head, ball, ballM, halo, hands, x: g.position.x, z: g.position.z, ry: face };
    }

    // ---------- five tin ducks hidden round the pier (eggs.js counts them) ----------
    const ducks = [], duckTin = std(0xe8c020, null, 0.35, { metalness: 0.55, emissive: 0x3a2800, emissiveIntensity: 0.7 }), duckRed = std(0xc81e24, null, 0.4, { plain: true }), duckDark = new THREE.MeshBasicMaterial({ color: 0x0a0806 });
    for (const sp of game.map.ducks || []) {
      let x, y, z;
      if (sp === 'trapeze') { if (!trapeze) continue; ({ x, y, z } = trapeze); }
      else if (crateTop[sp[1] * cols + sp[0]]) ({ x, y, z } = crateTop[sp[1] * cols + sp[0]]); // on top of a stack of crates
      else { x = sp[0] * S; y = sp[2]; z = sp[1] * S; }
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rand(0, 6.28); sc.add(g);
      const body = new THREE.Mesh(SS.geo('cduckB', () => new THREE.SphereGeometry(0.1, 12, 8).scale(1.4, 0.8, 0.55)), duckTin); body.position.y = 0.1; g.add(body);
      const head = new THREE.Mesh(SS.geo('cduckH', () => new THREE.SphereGeometry(0.06, 10, 8)), duckTin); head.position.set(0.1, 0.2, 0); g.add(head);
      const beak = new THREE.Mesh(SS.geo('cduckK', () => new THREE.ConeGeometry(0.025, 0.07, 6).rotateZ(-Math.PI / 2)), duckRed); beak.position.set(0.17, 0.19, 0); g.add(beak);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(SS.geo('cduckE', () => new THREE.SphereGeometry(0.012, 6, 4)), duckDark); e.position.set(0.13, 0.22, s * 0.045); g.add(e); }
      for (const s of [-1, 1]) { const tg = new THREE.Mesh(SS.geo('cduckT', () => new THREE.RingGeometry(0.022, 0.042, 16)), duckRed); tg.position.set(-0.02, 0.1, s * 0.057); tg.rotation.y = s > 0 ? 0 : Math.PI; g.add(tg); } // a bullseye on each side
      box(g, 0.03, 0.05, 0.03, duckTin, 0, -0.01, 0, 0, false);
      if (y < 0) { const pl = box(sc, 0.9, 0.05, 0.28, std(0x5a5248, null, 0.95), x, y - 0.05, z, rand(-0.4, 0.4)); pl.rotation.z = 0.1; } // a broken board down in the hole holds it up
      ducks.push({ g, x, y: y + 0.12, z, pop: -1 });
    }

    // ---------- the way in: a lit arch over the end of the pier, behind the start ----------
    {
      const st = game.start, ax = st.c * S, az = st.r * S + S / 2 - 0.15, half = 9;
      const postM = std(0xffffff, stripeTex('#c81e2a', '#ece2cc', 8, false), 0.7);
      for (const s of [-1, 1]) {
        cyl(root, 0.28, 0.34, 6.4, postM, ax + s * half, 3.2, az, 12);
        const cap = new THREE.Mesh(SS.geo('cacap', () => new THREE.SphereGeometry(0.42, 12, 8)), gold); cap.position.set(ax + s * half, 6.6, az); root.add(cap);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(half, 0.18, 8, 48, Math.PI), gold); arch.scale.set(1, 0.3, 1); arch.position.set(ax, 5.6, az); root.add(arch);
      const archTex = SS.tex(512, 96, (x, w, h) => {
        x.fillStyle = '#1a0a24'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8c040'; x.lineWidth = 5; x.strokeRect(5, 5, w - 10, h - 10);
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 50px Georgia, serif'; x.lineWidth = 6; x.strokeStyle = '#8a0a14'; x.strokeText('MIDWAY OF THE DAMNED', w / 2, h / 2 + 3); x.fillStyle = '#ffd860'; x.fillText('MIDWAY OF THE DAMNED', w / 2, h / 2 + 3);
        for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.3})`; x.fillRect(rand(0, w), rand(0, h), 2, 2); }
      });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.05), new THREE.MeshBasicMaterial({ map: archTex, side: THREE.DoubleSide })); sign.position.set(ax, 5.15, az); sign.rotation.y = Math.PI; root.add(sign);
      for (let i = 0; i <= 44; i++) { const a = (i / 44) * Math.PI; addBulb(ax + Math.cos(a) * half, 5.6 + Math.sin(a) * half * 0.3 + 0.2, az - 0.05, i); }
      for (const s of [-1, 1]) for (let i = 0; i < 14; i++) addBulb(ax + s * (half - 0.36), 0.5 + i * 0.4, az - 0.2, i + (s > 0 ? 1 : 0));
    }
    // what eggs.js drives: knock a duck off its perch, swing the mallet, ask Madame Vesna
    let strike = null, fortune = null;
    Object.assign(T, {
      striker, teller, ducks, trapeze,
      popDuck(i) { const d = ducks[i]; if (!d || d.pop >= 0 || !d.g.visible) return; d.pop = 0; d.vy = 3.2; SS.Audio.duckPing && SS.Audio.duckPing(d); },
      hideDuck(i) { const d = ducks[i]; if (d) d.g.visible = false; },
      strike(p) { if (!striker) return; strike = { t: 0, p: Math.max(0.08, Math.min(1, p)), rung: false }; SS.Audio.strikerHit && SS.Audio.strikerHit({ x: striker.x, y: 1, z: striker.z }); },
      fortune(kind) { if (!teller) return; fortune = { t: 0, kind }; SS.Audio.vesna && SS.Audio.vesna({ x: teller.x, y: 1.5, z: teller.z }, kind); },
    });

    // ---------- string lights strung between the lamp posts across the midway ----------
    const wires = [], lampsL = scan('L');
    const pairs = [];
    for (let i = 0; i < lampsL.length; i++) for (let j = i + 1; j < lampsL.length; j++) {
      const a = lampsL[i], b = lampsL[j], d = Math.hypot(a.c - b.c, a.r - b.r);
      if (d < 3 || d > 9) continue;
      let clear = true; // never string a wire through a hoarding, a building or the carousel canopy
      for (let k = 1; k < 12 && clear; k++) { const t = k / 12, c = Math.round(a.c + (b.c - a.c) * t), r = Math.round(a.r + (b.r - a.r) * t); if (solidT(c, r) || doorAt.has(r * cols + c) || tile(c, r) === 'o') clear = false; }
      if (clear) pairs.push([a, b, d]);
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
    const wheelAt = new V3(W + 18, 0, 12); // off the wheel dock, the corner of the pier it used to load from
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
      flags.forEach((f, i) => { f.rotation.y = Math.sin(clock * 1.3 + i) * 0.4 + 0.6; });
      const ease = (t) => (t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
      for (const k in gates) { // a bought gate swings open
        const m = gates[k]; if (m.t < 0 || m.t >= 1) continue;
        m.t = Math.min(1, m.t + dt / 0.9); const e = ease(m.t);
        m.leaves[0].rotation.y = 1.6 * e; m.leaves[1].rotation.y = -1.6 * e;
      }
      // the coffins in the ghost train: walk too close and the lid bangs open and a skeleton lunges out
      const who = [game.player.pos, ...Object.values(game.remotes).map((r) => r.pos)];
      for (const s of scares) {
        if (s.t < 0) {
          s.cd -= dt; if (s.cd > 0) continue;
          if (who.some((p) => p && Math.hypot(p.x - s.x, p.z - s.z) < 2.6)) { s.t = 0; SS.Audio.jolt && SS.Audio.jolt({ x: s.x, y: 1.4, z: s.z }); }
          continue;
        }
        s.t += dt;
        const k = s.t < 0.18 ? s.t / 0.18 : s.t < 2.6 ? 1 : s.t < 3.4 ? 1 - (s.t - 2.6) / 0.8 : 0;
        s.lid.rotation.y = -1.9 * ease(Math.min(1, k * 1.3));
        s.sk.rotation.x = -0.12 + 0.67 * k + (k === 1 ? Math.sin(s.t * 26) * 0.03 : 0);
        s.eyeM.color.setHex(k > 0.5 ? 0xff3020 : 0x60ff50);
        if (s.t >= 3.4) { s.t = -1; s.cd = 9; }
      }
      for (const e of eyes) { // eyes in the dark blink; the tower window gutters
        if (e.win) { e.m.visible = Math.sin(clock * 9 + e.ph) > -0.85 || Math.sin(clock * 1.3 + e.ph) > 0.4; continue; }
        e.m.visible = (clock + e.ph) % 5 > 0.18; e.m.rotation.z = Math.sin(clock * 0.4 + e.ph) * 0.15;
      }
      for (const gd of gallery) { gd.u = (gd.u + dt * 0.06) % 1; gd.d.position.set(-gd.half + gd.u * gd.half * 2, gd.y, 0.55); gd.d.rotation.x = gd.u > 0.96 ? (gd.u - 0.96) * 25 : 0; } // the shooting gallery belt
      for (const d of ducks) { // a hit duck spins up off its perch and drops into the dark
        if (d.pop < 0 || !d.g.visible) continue;
        d.pop += dt; d.vy -= 9 * dt; d.g.position.y += d.vy * dt; d.g.rotation.x += dt * 14; d.g.rotation.y += dt * 6;
        if (d.pop > 1.1) d.g.visible = false;
      }
      if (teller) { // Madame Vesna sways over her ball; when she reads your fortune the ball flares the colour of what she saw
        teller.head.rotation.y = Math.sin(clock * 0.6) * 0.35; teller.head.rotation.z = Math.sin(clock * 0.45) * 0.07;
        teller.hands.forEach((h, i) => { h.position.y = 1.32 + Math.sin(clock * 1.4 + i * 2) * 0.02; });
        let glow = 0.55 + Math.sin(clock * 2.1) * 0.15, col = 0xb080ff;
        if (fortune) {
          fortune.t += dt; const f = fortune.t;
          col = { gift: 0x60ff80, ammo: 0xffd040, cash: 0x60c0ff, curse: 0xff2a2a }[fortune.kind] || 0xb080ff;
          glow = f < 2.6 ? 1 + Math.sin(f * 20) * 0.25 : glow;
          teller.head.rotation.x = f < 2.6 ? 0.35 * Math.min(1, f * 3) : 0;
          if (f > 2.8) fortune = null;
        }
        teller.ballM.color.setHex(col); teller.halo.material.color.setHex(col);
        teller.halo.material.opacity = Math.min(1, glow); teller.halo.scale.setScalar(0.55 + glow * 0.4);
      }
      if (striker) { // the puck flies up the wire as high as the blow was good, rings the bell or falls short, and slides back
        const st = striker;
        if (strike) {
          strike.t += dt; const t = strike.t, peak = st.base + (st.top - st.base) * strike.p, up = 0.5 + strike.p * 0.25;
          st.puck.position.y = t < up ? st.base + (peak - st.base) * ease(t / up) : t < up + 0.35 ? peak : Math.max(st.base, peak - (peak - st.base) * Math.pow((t - up - 0.35) / 0.9, 2));
          st.pad.position.y = 0.28 - Math.max(0, 0.06 - t * 0.3);
          if (!strike.rung && t >= up) { strike.rung = true; const at = { x: st.x, y: 4.6, z: st.z }; if (strike.p >= 1) SS.Audio.strikerBell && SS.Audio.strikerBell(at); else SS.Audio.strikerFail && SS.Audio.strikerFail(at, strike.p); }
          const ring = strike.p >= 1 && t >= up ? Math.max(0, 1 - (t - up) / 2.5) : 0;
          st.bell.rotation.z = Math.sin(t * 30) * 0.12 * ring; st.bellM.emissiveIntensity = 0.4 + ring * 3;
          if (t > up + 1.4) { strike = null; st.puck.position.y = st.base; st.bell.rotation.z = 0; st.bellM.emissiveIntensity = 0.4; }
        }
      }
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
