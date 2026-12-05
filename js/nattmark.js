// DEAD HOURS — Nattmark: an original northern city at night, emptied in a single evening.
// Tall plastered apartment blocks over narrow cobbled streets, a hospital, a school, the harbour warehouses, and under the
// street a metro line, the sewers and the hospital morgue, reached by stairs, hatches and ladders. Almost silent: a door
// far away, a phone ringing in an empty flat, a train that never arrives, and something standing at the end of the corridor.
(function (SS) {
  const V3 = THREE.Vector3, S = 2, WALL_H = 3.2, PI = Math.PI, rand = SS.rand, UP = new V3(0, 1, 0);
  const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const MC = new Map(); // untextured materials are shared: the same colour and finish is one material (fewer draw calls after merging)
  const std = (c, map, rough = 0.85, extra) => { if (map) return SS.std(c, map, rough, extra); const k = c + '|' + rough + '|' + (extra ? JSON.stringify(extra) : ''); let m = MC.get(k); if (!m) MC.set(k, (m = SS.std(c, map, rough, extra))); return m; };
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  // ---------------- painting helpers ----------------
  const speck = (x, w, h, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const cracks = (x, w, h, n, col, lw = 1.2) => { x.strokeStyle = col; x.lineWidth = lw; for (let i = 0; i < n; i++) { let px = rand(0, w), py = rand(0, h); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += rand(-14, 14); py += rand(-14, 14); x.lineTo(px, py); } x.stroke(); } };
  const drips = (x, w, h, n, rgb, a) => { for (let i = 0; i < n; i++) { const sx = rand(0, w), sy = rand(0, h * 0.5), g = x.createLinearGradient(0, sy, 0, sy + h * 0.6); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(sx, sy, rand(2, 6), h * 0.6); } };
  const grime = (x, w, h, a) => { const g = x.createLinearGradient(0, h * 0.45, 0, h); g.addColorStop(0, 'rgba(18,14,8,0)'); g.addColorStop(1, `rgba(18,14,8,${a})`); x.fillStyle = g; x.fillRect(0, 0, w, h); };
  const tiles = (x, w, h, tw, th, cols, grout, gap = 1) => { if (grout) { x.fillStyle = grout; x.fillRect(0, 0, w, h); } for (let j = 0; j * th < h; j++) for (let i = 0; i * tw < w; i++) { x.fillStyle = pick(cols); x.fillRect(i * tw + gap, j * th + gap, tw - gap, th - gap); } };
  const bricks = (x, w, h, bw, bh, cols, mortar) => { x.fillStyle = mortar; x.fillRect(0, 0, w, h); for (let j = 0; j * bh < h; j++) for (let i = -1; i * bw < w + bw; i++) { x.fillStyle = pick(cols); x.fillRect(i * bw + (j % 2) * bw / 2 + 1, j * bh + 1, bw - 2, bh - 2); } };
  const planks = (x, w, h, n, cols, vertical) => { const sz = (vertical ? w : h) / n; for (let i = 0; i < n; i++) { x.fillStyle = pick(cols); if (vertical) x.fillRect(i * sz, 0, sz - 1, h); else x.fillRect(0, i * sz, w, sz - 1); } x.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < n * 2; i++) vertical ? x.fillRect(Math.floor(rand(0, n)) * sz, rand(0, h), sz - 1, 1) : x.fillRect(rand(0, w), Math.floor(rand(0, n)) * sz, 1, sz - 1); };
  const corrugated = (x, w, h, a, b) => { for (let i = 0; i < w; i += 8) { const g = x.createLinearGradient(i, 0, i + 8, 0); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a); x.fillStyle = g; x.fillRect(i, 0, 8, h); } drips(x, w, h, 10, '90,40,20', 0.35); };
  const word = (x, txt, px, py, size, col, rot = 0, font = 'Oswald, Arial Narrow, sans-serif', weight = 'bold') => { x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = col; x.font = `${weight} ${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 0, 0); x.restore(); };
  SS.paint = { speck, blot, cracks, drips, grime, tiles, bricks, planks, corrugated, word };

  // Upper floors of a block: 4 bays x 4 floors on 8 m x 12 m; the few lit windows glow through the emissive map
  function facade(kind, wall) {
    const lit = SS.canvas(256, 256, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); }), lx = lit.getContext('2d');
    const t = SS.surf('plaster', 256, 256, (x, s) => {
      if (kind === 'school') bricks(x, s, s, 32, 10, ['#5a3022', '#4e2a1e', '#633628', '#46261c'], '#2a1a14');
      else if (kind === 'ware') corrugated(x, s, s, '#2c363c', '#46525a');
      else if (kind === 'house') planks(x, s, s, 16, ['#4a2420', '#42201c', '#52281f'], true);
      else { x.fillStyle = wall; x.fillRect(0, 0, s, s); speck(x, s, s, 4000, 0.16, 0.4); }
      if (kind === 'ware') { x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, 0, s, 10); return; }
      for (let fy = 0; fy < 4; fy++) {
        if (kind === 'apt' || kind === 'hosp') { x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, fy * 64 + 61, s, 3); x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(0, fy * 64 + 58, s, 3); }
        if (kind === 'garage') { x.fillStyle = '#08090a'; x.fillRect(0, fy * 64 + 22, s, 26); x.fillStyle = '#5a5a56'; for (let i = 0; i < 4; i++) x.fillRect(i * 64 + 28, fy * 64 + 22, 8, 26); continue; }
        for (let bx = 0; bx < 4; bx++) {
          const hosp = kind === 'hosp', tall = kind === 'school', small = kind === 'house';
          const ww = hosp ? 54 : tall ? 26 : small ? 22 : 28, wh = hosp ? 26 : tall ? 46 : small ? 26 : 36;
          const wx = bx * 64 + (64 - ww) / 2, wy = fy * 64 + (hosp ? 18 : tall ? 8 : 12), r = Math.random();
          x.fillStyle = '#05060a'; x.fillRect(wx, wy, ww, wh);
          if (r < 0.04) { // a lit window: a weak lamp, or the blue of a TV nobody turned off
            const c = pick(['255,170,90', '255,150,70', '150,180,255']), g = lx.createLinearGradient(0, wy, 0, wy + wh);
            g.addColorStop(0, `rgba(${c},0.25)`); g.addColorStop(1, `rgba(${c},0.75)`); lx.fillStyle = g; lx.fillRect(wx, wy, ww, wh);
            x.fillStyle = `rgba(${c},0.35)`; x.fillRect(wx, wy, ww, wh);
          } else if (r < 0.22) { x.fillStyle = pick(['#6a6252', '#5a5a52', '#4a3e34']); x.fillRect(wx + 1, wy + 1, ww - 2, wh - 2); x.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 4; i++) x.fillRect(wx + 3 + i * ww / 4, wy, 2, wh); } // drawn curtains
          else if (r < 0.32) { x.fillStyle = 'rgba(150,170,190,0.35)'; for (let k = 0; k < 4; k++) { const p = wx + rand(0, ww); x.beginPath(); x.moveTo(p, wy); x.lineTo(p + rand(-6, 6), wy + rand(6, 20)); x.lineTo(p + rand(3, 9), wy); x.fill(); } } // smashed
          else if (r < 0.4) { x.fillStyle = '#3a2c20'; for (let k = 0; k < 3; k++) { x.save(); x.translate(wx + ww / 2, wy + 7 + k * (wh / 3)); x.rotate(rand(-0.25, 0.25)); x.fillRect(-ww / 2 - 3, -3, ww + 6, 6); x.restore(); } } // boarded up
          else { const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, 'rgba(90,110,140,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh); }
          x.strokeStyle = small ? 'rgba(220,215,200,0.55)' : 'rgba(180,176,166,0.35)'; x.lineWidth = 2; x.strokeRect(wx, wy, ww, wh);
          if (!hosp) { x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.stroke(); }
          x.fillStyle = 'rgba(210,205,190,0.16)'; x.fillRect(wx - 3, wy + wh, ww + 6, 3);
          if (Math.random() < 0.1) { x.fillStyle = 'rgba(70,0,0,0.75)'; x.fillRect(wx + rand(3, ww - 4), wy + wh, 2, rand(8, 24)); }
        }
      }
      drips(x, s, s, 12, '0,0,0', 0.16);
    });
    const e = new THREE.CanvasTexture(lit); e.wrapS = e.wrapT = THREE.RepeatWrapping;
    return std(0xffffff, t, 0.93, { emissive: 0xffffff, emissiveMap: e, emissiveIntensity: 0.5 });
  }

  // street level outside (8 m wide, 3.2 m tall; 4 bays of 2 m)
  const EXT = {
    xApt: (x, w, h) => {
      x.fillStyle = '#58544a'; x.fillRect(0, 0, w, h); speck(x, w, h, 2500, 0.18, 0.4);
      x.fillStyle = '#2a2824'; x.fillRect(0, h - 20, w, 20); speck(x, w, 20, 300, 0.2);
      for (let b = 0; b < 4; b++) {
        const bx = b * 64;
        if (Math.random() < 0.16) { // a stairwell door: worn wood, a little window, an intercom and the house number
          x.fillStyle = '#2a1c12'; x.fillRect(bx + 18, 16, 28, h - 16); x.fillStyle = '#07080a'; x.fillRect(bx + 23, 22, 18, 20);
          x.fillStyle = '#7a7a72'; x.fillRect(bx + 49, 42, 7, 12); x.fillStyle = '#c8c0a8'; x.fillRect(bx + 27, 6, 10, 7);
          x.fillStyle = '#1a1a1a'; x.font = 'bold 6px sans-serif'; x.fillText(String(Math.floor(rand(1, 60))), bx + 29, 12);
        } else {
          x.fillStyle = '#07080a'; x.fillRect(bx + 18, 18, 28, 36); x.strokeStyle = 'rgba(200,196,186,0.35)'; x.lineWidth = 2; x.strokeRect(bx + 18, 18, 28, 36);
          if (Math.random() < 0.6) { x.fillStyle = '#1c1c1c'; for (let i = 0; i < 4; i++) x.fillRect(bx + 21 + i * 7, 18, 2, 36); }
          x.fillStyle = '#050608'; x.fillRect(bx + 22, h - 16, 20, 9);
        }
      }
      drips(x, w, h, 8, '0,0,0', 0.22); grime(x, w, h, 0.5);
    },
    xShop: (x, w, h) => {
      x.fillStyle = '#26241f'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const sx0 = i * 64 + 4, r = Math.random();
        if (r < 0.45) { x.fillStyle = pick(['#4a4640', '#3e3a34', '#524c46']); x.fillRect(sx0, 18, 56, h - 18); x.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 20; y < h; y += 5) x.fillRect(sx0, y, 56, 1); if (Math.random() < 0.55) word(x, pick(['STÄNGT', 'HJÄLP', 'NEJ', 'BORTA', 'X', 'SPRING']), sx0 + 28, rand(42, 78), 13, 'rgba(150,20,20,0.75)', rand(-0.2, 0.2)); }
        else if (r < 0.8) { x.fillStyle = '#050608'; x.fillRect(sx0, 22, 56, h - 30); x.fillStyle = 'rgba(150,170,190,0.4)'; for (let k = 0; k < 4; k++) { const p = sx0 + rand(0, 56); x.beginPath(); x.moveTo(p, 22); x.lineTo(p + rand(-8, 8), 22 + rand(10, 40)); x.lineTo(p + rand(4, 10), 22); x.fill(); } }
        else { x.fillStyle = '#060606'; x.fillRect(sx0 + 14, 28, 28, h - 28); x.fillStyle = '#3a2a1c'; x.save(); x.translate(sx0 + 28, 64); x.rotate(0.7); x.fillRect(-26, -4, 52, 8); x.rotate(-1.4); x.fillRect(-26, -4, 52, 8); x.restore(); }
      }
      x.fillStyle = '#16140f'; x.fillRect(0, 0, w, 16); speck(x, w, h, 1500, 0.2); grime(x, w, h, 0.4);
    },
    xHosp: (x, w, h) => {
      x.fillStyle = '#86847c'; x.fillRect(0, 0, w, h); speck(x, w, h, 2000, 0.15, 0.4); x.fillStyle = '#4a4a46'; x.fillRect(0, h - 16, w, 16);
      for (let b = 0; b < 4; b++) { x.fillStyle = '#06070a'; x.fillRect(b * 64 + 6, 20, 52, 30); x.strokeStyle = 'rgba(230,230,220,0.4)'; x.lineWidth = 2; x.strokeRect(b * 64 + 6, 20, 52, 30); }
      drips(x, w, h, 10, '40,30,10', 0.25); grime(x, w, h, 0.45);
    },
    xSchool: (x, w, h) => {
      bricks(x, w, h, 32, 10, ['#5a3022', '#4e2a1e', '#633628'], '#2a1a14'); x.fillStyle = '#3a3a36'; x.fillRect(0, h - 14, w, 14);
      for (let b = 0; b < 4; b++) { x.fillStyle = '#06070a'; x.fillRect(b * 64 + 18, 12, 28, 52); x.strokeStyle = 'rgba(220,216,200,0.45)'; x.lineWidth = 2; x.strokeRect(b * 64 + 18, 12, 28, 52); x.beginPath(); x.moveTo(b * 64 + 18, 38); x.lineTo(b * 64 + 46, 38); x.stroke(); }
      grime(x, w, h, 0.45);
    },
    xWare: (x, w, h) => { corrugated(x, w, h, '#2a343a', '#44505a'); x.fillStyle = '#1e1e1c'; x.fillRect(0, h - 10, w, 10); if (Math.random() < 0.5) word(x, pick(['NORRGODS', 'LAGER 4', 'EJ INFART']), w / 2, 30, 14, 'rgba(220,210,180,0.45)'); grime(x, w, h, 0.5); },
    xGarage: (x, w, h) => { x.fillStyle = '#4e504e'; x.fillRect(0, 0, w, h); speck(x, w, h, 2000, 0.2); x.fillStyle = '#07080a'; x.fillRect(0, 22, w, 46); x.fillStyle = '#56585a'; for (let i = 0; i < 4; i++) x.fillRect(i * 64 + 28, 22, 8, 46); x.fillStyle = '#c8a018'; x.fillRect(0, h - 18, w, 4); grime(x, w, h, 0.5); },
    xHouse: (x, w, h) => { planks(x, w, h, 16, ['#4a2420', '#42201c', '#52281f'], true); for (let b = 0; b < 4; b += 2) { x.fillStyle = '#06070a'; x.fillRect(b * 64 + 40, 22, 32, 30); x.strokeStyle = 'rgba(225,220,205,0.6)'; x.lineWidth = 3; x.strokeRect(b * 64 + 40, 22, 32, 30); } grime(x, w, h, 0.5); },
    xBurnt: (x, w, h) => { planks(x, w, h, 16, ['#1a1410', '#141010', '#221a14'], true); for (let i = 0; i < 10; i++) blot(x, rand(0, w), rand(0, h), rand(10, 30), '0,0,0', 0.7); x.fillStyle = '#020202'; x.fillRect(40, 20, 34, 34); x.fillRect(160, 24, 30, 30); },
  };
  // inside walls (4 m wide, 3.2 m tall)
  const INT = {
    iApt: (x, w, h) => { x.fillStyle = '#6a5e48'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(40,30,20,0.35)'; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const px = i * 11 + (j % 2) * 5, py = j * 11; x.beginPath(); x.moveTo(px, py - 3); x.lineTo(px + 3, py); x.lineTo(px, py + 3); x.lineTo(px - 3, py); x.fill(); } x.fillStyle = 'rgba(255,240,200,0.07)'; x.fillRect(rand(10, 70), rand(20, 50), 30, 38); drips(x, w, h, 5, '60,44,20', 0.35); x.fillStyle = '#2a1c12'; x.fillRect(0, h - 7, w, 7); grime(x, w, h, 0.35); },
    iApt2: (x, w, h) => { x.fillStyle = '#4e5a52'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 10) { x.fillStyle = 'rgba(20,30,24,0.4)'; x.fillRect(i, 0, 3, h); } x.fillStyle = 'rgba(255,240,200,0.08)'; x.fillRect(rand(10, 80), rand(20, 50), 26, 34); drips(x, w, h, 6, '60,50,20', 0.35); x.fillStyle = '#1e1610'; x.fillRect(0, h - 7, w, 7); grime(x, w, h, 0.4); },
    iHall: (x, w, h) => { x.fillStyle = '#8a8470'; x.fillRect(0, 0, w, h * 0.6); x.fillStyle = '#2e3e34'; x.fillRect(0, h * 0.6, w, h * 0.4); x.fillStyle = '#111'; x.fillRect(0, h * 0.6 - 2, w, 3); speck(x, w, h, 900, 0.2); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(rand(0, w), rand(h * 0.55, h * 0.9), rand(10, 30), 2); } grime(x, w, h, 0.4); },
    iUpper: (x, w, h) => { x.fillStyle = '#7a7040'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) blot(x, i * 16 + 8, j * 16 + 8, 3, '70,60,20', 0.5); for (let i = 0; i < 5; i++) blot(x, rand(0, w), rand(0, h * 0.6), rand(12, 30), '70,50,10', 0.45); drips(x, w, h, 8, '60,40,10', 0.4); x.fillStyle = '#3a2a16'; for (let i = 0; i < 3; i++) x.fillRect(rand(0, w), rand(0, h), rand(8, 20), rand(10, 30)); grime(x, w, h, 0.5); },
    iHidden: (x, w, h) => { x.fillStyle = '#26221e'; x.fillRect(0, 0, w, h); speck(x, w, h, 1500, 0.25); x.strokeStyle = 'rgba(200,190,170,0.35)'; x.lineWidth = 1; for (let g = 0; g < 5; g++) { const gx = rand(4, w - 30), gy = rand(10, h - 30); for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(gx + i * 5, gy); x.lineTo(gx + i * 5, gy + 16); x.stroke(); } x.beginPath(); x.moveTo(gx - 2, gy + 12); x.lineTo(gx + 20, gy + 4); x.stroke(); } for (let i = 0; i < 3; i++) blot(x, rand(0, w), rand(h * 0.3, h * 0.8), 6, '60,0,0', 0.8); },
    iHosp: (x, w, h) => { x.fillStyle = '#7a8a7e'; x.fillRect(0, 0, w, h); const t0 = h * 0.5; for (let j = 0; j * 12 < h - t0; j++) for (let i = 0; i * 12 < w; i++) { x.fillStyle = pick(['#c4c8c0', '#bcc0b8', '#ccd0c6']); x.fillRect(i * 12 + 1, t0 + j * 12 + 1, 11, 11); } x.fillStyle = '#5a5a54'; x.fillRect(0, t0 - 4, w, 4); drips(x, w, h, 6, '40,36,20', 0.3); grime(x, w, h, 0.4); },
    iSchool: (x, w, h) => { x.fillStyle = '#9a9480'; x.fillRect(0, 0, w, h * 0.55); x.fillStyle = '#3e4a56'; x.fillRect(0, h * 0.55, w, h * 0.45); x.fillStyle = '#1a1a1a'; x.fillRect(0, h * 0.55, w, 2); speck(x, w, h, 800, 0.15); grime(x, w, h, 0.3); },
    iHouse: (x, w, h) => { planks(x, w, h, 10, ['#5a4632', '#4e3c2a', '#634e38'], true); grime(x, w, h, 0.5); },
    iBurnt: (x, w, h) => { x.fillStyle = '#141210'; x.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) blot(x, rand(0, w), rand(0, h), rand(8, 30), pick(['0,0,0', '40,30,20']), 0.7); cracks(x, w, h, 6, 'rgba(255,120,40,0.08)'); },
    iWare: (x, w, h) => { tiles(x, w, h, 32, 16, ['#4a4a48', '#444442', '#504e4a'], '#2e2e2c', 2); grime(x, w, h, 0.5); },
    iGarage: (x, w, h) => { x.fillStyle = '#4e4e4c'; x.fillRect(0, 0, w, h); speck(x, w, h, 1500, 0.2); for (let i = -h; i < w; i += 16) { x.fillStyle = '#c8a018'; x.beginPath(); x.moveTo(i, h * 0.72); x.lineTo(i + 8, h * 0.72); x.lineTo(i + 16, h * 0.8); x.lineTo(i + 8, h * 0.8); x.fill(); } x.fillStyle = '#111'; x.fillRect(0, h * 0.72, w, 1); grime(x, w, h, 0.5); },
    iStation: (x, w, h) => { tiles(x, w, h, 8, 6, ['#c8c0a8', '#bcb49c', '#d0c8b0'], '#6a665a', 1); x.fillStyle = '#16352a'; x.fillRect(0, h * 0.3, w, 12); x.fillStyle = '#0c1e18'; x.fillRect(0, h * 0.3 + 12, w, 2); drips(x, w, h, 10, '40,30,10', 0.3); grime(x, w, h, 0.55); },
    iTrack: (x, w, h) => { x.fillStyle = '#2e2e2c'; x.fillRect(0, 0, w, h); speck(x, w, h, 2000, 0.2); for (const y of [0.28, 0.33, 0.38]) { x.fillStyle = '#121212'; x.fillRect(0, h * y, w, 3); } drips(x, w, h, 10, '0,0,0', 0.3); },
    iMorgue: (x, w, h) => { tiles(x, w, h, 14, 14, ['#b8beb8', '#b0b6b0', '#c0c6c0'], '#5a605a', 1); drips(x, w, h, 6, '90,40,20', 0.3); for (let i = 0; i < 3; i++) blot(x, rand(0, w), rand(h * 0.6, h), rand(6, 14), '70,0,0', 0.5); grime(x, w, h, 0.4); },
    iSewer: (x, w, h) => { bricks(x, w, h, 24, 9, ['#3a2e26', '#332820', '#40342a'], '#18120e'); const g = x.createLinearGradient(0, h * 0.6, 0, h); g.addColorStop(0, 'rgba(30,50,20,0)'); g.addColorStop(1, 'rgba(30,50,20,0.7)'); x.fillStyle = g; x.fillRect(0, 0, w, h); drips(x, w, h, 10, '20,40,16', 0.4); },
    iMaint: (x, w, h) => { x.fillStyle = '#3e403e'; x.fillRect(0, 0, w, h); speck(x, w, h, 1500, 0.2); for (const [y, c] of [[0.25, '#5a2a1a'], [0.32, '#2a3a5a'], [0.39, '#4a4a2a']]) { x.fillStyle = c; x.fillRect(0, h * y, w, 6); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, h * y, w, 1); } drips(x, w, h, 8, '0,0,0', 0.3); },
  };
  // floors and ceilings (4 m tiles)
  const FLOOR = {
    gApt: (x, s) => { x.fillStyle = '#2a1c12'; x.fillRect(0, 0, s, s); for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { x.fillStyle = pick(['#4a3220', '#3e2a1a', '#523824', '#36241a']); x.save(); x.translate(i * 16 + (j % 2) * 8, j * 8); x.rotate((j % 2 ? 1 : -1) * 0.785); x.fillRect(-7, -2, 14, 4); x.restore(); } blot(x, rand(20, 100), rand(20, 100), 18, '0,0,0', 0.4); },
    gHall: (x, s) => { tiles(x, s, s, 32, 32, ['#4a4844', '#42403c', '#504e48'], '#22201e', 2); cracks(x, s, s, 4, 'rgba(0,0,0,0.5)'); },
    gUpper: (x, s) => { x.fillStyle = '#3a2420'; x.fillRect(0, 0, s, s); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) blot(x, i * 16 + 8, j * 16 + 8, 5, '80,50,30', 0.4); for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(0, s), rand(10, 24), '20,10,6', 0.6); speck(x, s, s, 1500, 0.15); },
    gHidden: (x, s) => { planks(x, s, s, 8, ['#2a2018', '#241a14', '#30241a'], false); speck(x, s, s, 2500, 0.25, 0.6); },
    gHosp: (x, s) => { x.fillStyle = '#5e6a62'; x.fillRect(0, 0, s, s); speck(x, s, s, 2500, 0.15); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 63, s, 2); x.fillRect(63, 0, 2, s); for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(8, 20), '30,30,20', 0.35); },
    gSchool: (x, s) => { tiles(x, s, s, 32, 32, ['#4a5058', '#444a52', '#50565e'], '#2a2e32', 1); speck(x, s, s, 1200, 0.15); },
    gHouse: (x, s) => planks(x, s, s, 8, ['#4a3828', '#423222', '#52402e'], false),
    gBurnt: (x, s) => { planks(x, s, s, 8, ['#1a1410', '#141010', '#201812'], false); for (let i = 0; i < 8; i++) blot(x, rand(0, s), rand(0, s), rand(8, 24), '0,0,0', 0.7); },
    gWare: (x, s) => { x.fillStyle = '#4a4a46'; x.fillRect(0, 0, s, s); speck(x, s, s, 3000, 0.2); for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(10, 28), '10,10,10', 0.5); cracks(x, s, s, 4, 'rgba(0,0,0,0.5)'); },
    gGarage: (x, s) => { x.fillStyle = '#464644'; x.fillRect(0, 0, s, s); speck(x, s, s, 3000, 0.2); x.fillStyle = '#b8a040'; x.fillRect(0, 0, 3, s); x.fillRect(0, s - 3, s * 0.4, 3); for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(0, s), rand(10, 26), '8,8,8', 0.55); },
    gStation: (x, s) => { x.fillStyle = '#8a8478'; x.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { x.fillStyle = pick(['#5a5448', '#a8a294', '#3a3630', '#7a5a4a', '#4a5a5a']); x.fillRect(rand(0, s), rand(0, s), 2, 2); } x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 63, s, 2); x.fillRect(63, 0, 2, s); grime(x, s, s, 0.3); },
    gPlatform: (x, s) => { tiles(x, s, s, 64, 32, ['#5a5a56', '#545450', '#60605a'], '#2a2a28', 2); speck(x, s, s, 2000, 0.2); },
    gTrack: (x, s) => { x.fillStyle = '#2a2826'; x.fillRect(0, 0, s, s); for (let i = 0; i < 3500; i++) { x.fillStyle = pick(['#4a4642', '#3a3632', '#1a1816', '#5a544e']); x.fillRect(rand(0, s), rand(0, s), rand(1, 4), rand(1, 4)); } },
    gMorgue: (x, s) => { tiles(x, s, s, 16, 16, ['#a8aea8', '#a0a6a0', '#b0b6b0'], '#4a504a', 1); for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(0, s), rand(6, 16), '80,10,10', 0.5); },
    gSewer: (x, s) => { x.fillStyle = '#26282a'; x.fillRect(0, 0, s, s); speck(x, s, s, 2500, 0.25); for (let i = 0; i < 12; i++) blot(x, rand(0, s), rand(0, s), rand(8, 30), pick(['30,50,26', '10,12,10']), 0.5); },
    gMaint: (x, s) => { x.fillStyle = '#343634'; x.fillRect(0, 0, s, s); speck(x, s, s, 2500, 0.22); cracks(x, s, s, 5, 'rgba(0,0,0,0.5)'); },
    gRoad: (x, s) => { x.fillStyle = '#1e1f22'; x.fillRect(0, 0, s, s); speck(x, s, s, 6000, 0.22, 0.45); for (let i = 0; i < 4; i++) { x.fillStyle = pick(['#15161a', '#262629']); x.fillRect(rand(0, s), rand(0, s), rand(20, 50), rand(16, 40)); } cracks(x, s, s, 6, 'rgba(4,4,6,0.85)', 1.4); },
    gWalk: (x, s) => { tiles(x, s, s, 64, 42, ['#4a4a48', '#42423f', '#4e4c48'], '#1e1e1c', 2); speck(x, s, s, 1800, 0.2, 0.45); cracks(x, s, s, 3, 'rgba(10,10,10,0.7)'); },
    gCobble: (x, s) => { x.fillStyle = '#121212'; x.fillRect(0, 0, s, s); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.fillStyle = pick(['#3a3a3a', '#323230', '#42403c', '#2c2c2c']); x.beginPath(); x.ellipse(i * 8 + 4 + (j % 2) * 4, j * 8 + 4, 3.4, 3.2, rand(0, 3), 0, 7); x.fill(); } speck(x, s, s, 800, 0.15); },
    gGravel: (x, s) => { x.fillStyle = '#2a2824'; x.fillRect(0, 0, s, s); for (let i = 0; i < 3000; i++) { x.fillStyle = pick(['#4a4640', '#3a3632', '#5a544c', '#1e1c1a']); x.fillRect(rand(0, s), rand(0, s), 2, 2); } },
    gDirt: (x, s) => { x.fillStyle = '#241e16'; x.fillRect(0, 0, s, s); speck(x, s, s, 2000, 0.2); x.strokeStyle = 'rgba(80,72,40,0.5)'; for (let i = 0; i < 90; i++) { const px = rand(0, s), py = rand(0, s); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(-3, 3), py - rand(3, 8)); x.stroke(); } },
    gYard: (x, s) => { tiles(x, s, s, 64, 64, ['#3e3e3a', '#383834', '#42423e'], '#1a1a18', 2); cracks(x, s, s, 6, 'rgba(0,0,0,0.6)'); for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(0, s), rand(10, 26), '10,10,10', 0.5); },
    cPlaster: (x, s) => { x.fillStyle = '#4a4640'; x.fillRect(0, 0, s, s); speck(x, s, s, 1500, 0.15); for (let i = 0; i < 3; i++) blot(x, rand(0, s), rand(0, s), rand(12, 34), '50,36,14', 0.45); cracks(x, s, s, 4, 'rgba(0,0,0,0.45)'); },
    cTiles: (x, s) => { tiles(x, s, s, 32, 32, ['#5a5a56', '#54544f', '#605e58'], '#2a2a28', 2); for (let i = 0; i < 3; i++) blot(x, rand(0, s), rand(0, s), rand(10, 20), '60,44,16', 0.5); x.fillStyle = '#0a0a0a'; x.fillRect(64 + 1, 32 + 1, 31, 31); },
    cConcrete: (x, s) => { x.fillStyle = '#2a2a28'; x.fillRect(0, 0, s, s); speck(x, s, s, 2000, 0.2); drips(x, s, s, 4, '0,0,0', 0.3); },
    cBrick: (x, s) => bricks(x, s, s, 24, 9, ['#2a221c', '#241e18', '#30261e'], '#100c0a'),
    cBurnt: (x, s) => { x.fillStyle = '#0a0908'; x.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) { x.fillStyle = '#16120e'; x.fillRect(0, i * 16, s, 6); } },
    cCorn: (x, s) => { x.fillStyle = '#26262a'; x.fillRect(0, 0, s, s); speck(x, s, s, 1200, 0.2); drips(x, s, s, 6, '0,0,0', 0.4); },
  };
  const ROUGH = { gHosp: 0.45, gSchool: 0.5, gStation: 0.4, gMorgue: 0.35, gSewer: 0.3, gRoad: 0.55, gWalk: 0.7, gCobble: 0.6, iStation: 0.5, iMorgue: 0.4, iHosp: 0.55, iSewer: 0.5 };

  SS.buildNattmark = function (game) {
    const sc = game.scene, map = game.map, cols = game.cols, rows = game.rows, mobile = SS.mobile, fx = game.fx;
    const W = cols * S, D = rows * S, T = { update: () => {}, dispose: () => {}, amb: 1 };
    const root = new THREE.Group(); // static props, merged at the end
    game.camera.far = 420; game.camera.updateProjectionMatrix();
    const orig = map.grid.map((r) => r.padEnd(cols, '#'));
    const och = (c, r) => (r < 0 || c < 0 || r >= rows || c >= cols ? '#' : orig[r][c]);
    const roofed = (c, r) => r >= 0 && c >= 0 && r < rows && c < cols && game.interior[r * cols + c] === 1;
    const isWall = (c, r) => 'hjkg'.includes(och(c, r));
    const zoneAt = (c, r) => { for (const [k, c0, r0, c1, r1] of map.zones) if (c >= c0 && c <= c1 && r >= r0 && r <= r1) return k; return 'street'; };
    const ZN = []; for (let r = 0; r < rows; r++) { ZN.push([]); for (let c = 0; c < cols; c++) ZN[r].push(zoneAt(c, r)); }
    const zone = (c, r) => (r < 0 || c < 0 || r >= rows || c >= cols ? 'street' : ZN[r][c]);
    const isBox = (c, r) => och(c, r) === 'g' && zone(c, r) === 'yard';           // shipping containers in the yard
    const solid = (c, r) => isWall(c, r) && !isBox(c, r);
    const roofedAny = (c, r) => roofed(c, r) || ('OQ'.includes(och(c, r)) && DIR4.some(([dc, dr]) => roofed(c + dc, r + dr)));
    const open = (c, r) => !isWall(c, r) && och(c, r) !== '#' && !roofedAny(c, r); // open sky over it
    const stairAt = {}; for (const [c1, r1, c2, r2, d] of map.links || []) { stairAt[c1 + ',' + r1] = d === 'u'; stairAt[c2 + ',' + r2] = d !== 'u'; }
    const isUp = (c, r) => stairAt[c + ',' + r] === true, isDown = (c, r) => stairAt[c + ',' + r] === false;
    const wallDir = (c, r) => (solid(c, r - 1) ? 0 : solid(c, r + 1) ? PI : solid(c - 1, r) ? PI / 2 : solid(c + 1, r) ? -PI / 2 : rand(0, PI * 2)); // back against a wall

    // ---------- materials ----------
    // what each wall, floor and ceiling is made of, for the weathering and the bump map
    const MATK = { xWare: 'concrete', xGarage: 'concrete', iHosp: 'tile', iSchool: 'tile', iMorgue: 'tile', iStation: 'tile', iWare: 'concrete', iGarage: 'concrete', iMaint: 'concrete', iSewer: 'brick', iTrack: 'concrete', gApt: 'wood', gUpper: 'wood', gHidden: 'wood', gHouse: 'wood', gBurnt: 'wood', gWare: 'concrete', gGarage: 'concrete', gPlatform: 'concrete', gMaint: 'concrete', gSewer: 'concrete', gTrack: 'ground', gRoad: 'asphalt', gWalk: 'concrete', gCobble: 'stone', gGravel: 'ground', gDirt: 'ground', gYard: 'concrete', cConcrete: 'concrete', cBrick: 'brick', cCorn: 'metal' };
    const kindOf = (key) => MATK[key] || (key[0] === 'g' ? 'floor' : key[0] === 'c' ? 'ceiling' : key[0] === 'i' ? 'wallpaper' : 'plaster');
    const MAT = {}, facs = ['#6e6a5e', '#5c6258', '#74604e', '#50545a'];
    const mat = (key) => {
      if (MAT[key]) return MAT[key];
      let m = Y && Y.mat(key); if (m) return (MAT[key] = m);
      if (key[0] === 'f') m = key.startsWith('fApt') ? facade('apt', facs[+key[4]]) : facade(key.slice(1).toLowerCase(), '#8e8c84');
      else if (EXT[key]) m = std(0xffffff, SS.surf(kindOf(key), 256, 102, EXT[key]), 0.9);
      else if (INT[key]) m = std(0xffffff, SS.surf(kindOf(key), 128, 128, INT[key]), ROUGH[key] || 0.88);
      else m = std(0xffffff, SS.surf(kindOf(key), 128, 128, FLOOR[key]), ROUGH[key] || 0.9, key === 'gSewer' ? { metalness: 0.15 } : undefined);
      return (MAT[key] = m);
    };
    // ---------- one merged mesh per material, from quads with world-space UVs ----------
    const Q = {};
    const quad = (key, p, uv, n) => { const q = Q[key] || (Q[key] = { P: [], U: [], N: [] }); for (const k of [0, 1, 2, 0, 2, 3]) { q.P.push(...p[k]); q.U.push(...uv[k]); q.N.push(...n); } };
    // a vertical face on the side of tile (c, r) towards (c+dc, r+dr), from y0 to y1, facing that neighbour; u runs left to right as you look at it
    const face = (key, c, r, dc, dr, y0, y1, uS, vS, vBase = 0, out = 0) => {
      const cx = c * S + dc * (S / 2 + out), cz = r * S + dr * (S / 2 + out), tx = -dr, tz = dc;
      const a = [cx - tx, cz - tz], b = [cx + tx, cz + tz], U = (p) => (p[0] * dr - p[1] * dc + 1) / uS;
      let p0 = [a[0], y0, a[1]], p1 = [b[0], y0, b[1]], p2 = [b[0], y1, b[1]], p3 = [a[0], y1, a[1]];
      let uv = [[U(a), (y0 - vBase) / vS], [U(b), (y0 - vBase) / vS], [U(b), (y1 - vBase) / vS], [U(a), (y1 - vBase) / vS]];
      if (-(b[1] - a[1]) * dc + (b[0] - a[0]) * dr < 0) { [p0, p1, p2, p3] = [p1, p0, p3, p2]; uv = [uv[1], uv[0], uv[3], uv[2]]; }
      quad(key, [p0, p1, p2, p3], uv, [dc, 0, dr]);
    };
    const flat = (key, x, z, y, down, uvs = 4, h = S / 2) => {
      const q = [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]], o = down ? [0, 1, 2, 3] : [0, 3, 2, 1];
      quad(key, o.map((k) => [q[k][0], y, q[k][1]]), o.map((k) => [q[k][0] / uvs, -q[k][1] / uvs]), [0, down ? -1 : 1, 0]);
    };
    const build = () => {
      for (const key in Q) {
        const q = Q[key], g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(q.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.N, 3));
        const m = new THREE.Mesh(g, mat(key)); m.receiveShadow = true; m.castShadow = key[0] === 'x' || key[0] === 'f'; sc.add(m);
      }
    };
    // a themed town (Kaltenberg at Christmas) dresses this same city: its hooks get the first word on every choice below
    const K = { game, sc, map, cols, rows, W, D, root, fx, och, zone, roofed, roofedAny, open, solid, isWall, isUp, isDown, stairAt, wallDir, std, hash, pick, quad, face, flat, build };
    const Y = map.theme && map.theme.yule && SS.yule ? SS.yule(K) : null;

    // ---------- what each tile is made of ----------
    const interiorKey = (c, r) => {
      if (Y) { const k = Y.interiorKey(c, r); if (k) return k; }
      switch (zone(c, r)) {
        case 'apt': return r === 6 ? 'iHall' : r < 6 ? 'iApt' : 'iApt2';
        case 'upper': return r === 5 ? 'iUpper' : c < 21 ? 'iApt2' : 'iApt';
        case 'hidden': return 'iHidden'; case 'hosp': return 'iHosp'; case 'school': return 'iSchool'; case 'house': return 'iHouse'; case 'burnt': return 'iBurnt';
        case 'ware': return 'iWare'; case 'garage': return 'iGarage'; case 'station': return 'iStation'; case 'track': return 'iTrack';
        case 'morgue': return 'iMorgue'; case 'sewer': return 'iSewer'; case 'maint': return 'iMaint'; default: return 'iHall';
      }
    };
    const floorKey = (c, r) => {
      if (Y) { const k = Y.floorKey(c, r); if (k) return k; }
      const z = zone(c, r), ft = game.floorType(c, r);
      if (roofedAny(c, r)) {
        switch (z) {
          case 'apt': return r === 6 ? 'gHall' : 'gApt'; case 'upper': return r === 5 ? 'gUpper' : 'gApt'; case 'hidden': return 'gHidden';
          case 'hosp': return 'gHosp'; case 'school': return 'gSchool'; case 'house': return 'gHouse'; case 'burnt': return 'gBurnt';
          case 'ware': return 'gWare'; case 'garage': return 'gGarage'; case 'station': return r >= 39 ? 'gPlatform' : 'gStation'; case 'track': return 'gTrack';
          case 'morgue': return 'gMorgue'; case 'sewer': return 'gSewer'; case 'maint': return 'gMaint'; default: return 'gHall';
        }
      }
      if (ft === '=') return 'gRoad'; if (ft === '-') return 'gWalk';
      return z === 'court' ? 'gGravel' : z === 'backyard' ? 'gDirt' : z === 'yard' || z === 'lot' ? 'gYard' : 'gCobble';
    };
    const ceilKey = (c, r) => { if (Y) { const k = Y.ceilKey(c, r); if (k) return k; } const z = zone(c, r); return z === 'sewer' ? 'cBrick' : z === 'burnt' ? 'cBurnt' : z === 'hosp' || z === 'school' ? 'cTiles' : 'ware garage station track morgue maint'.includes(z) ? 'cConcrete' : 'cPlaster'; };
    const extKey = (c, r, nc, nr) => {
      if (Y) { const k = Y.extKey(c, r, nc, nr); if (k) return k; }
      const z = zone(c, r);
      return z === 'hosp' ? 'xHosp' : z === 'school' ? 'xSchool' : z === 'ware' ? 'xWare' : z === 'garage' ? 'xGarage' : z === 'house' ? 'xHouse' : z === 'burnt' ? 'xBurnt' : game.floorType(nc, nr) === '-' ? 'xShop' : 'xApt';
    };
    const facKey = (c, r) => { if (Y) { const k = Y.facKey(c, r); if (k) return k; } const z = zone(c, r); return z === 'hosp' ? 'fHosp' : z === 'school' ? 'fSchool' : z === 'ware' ? 'fWare' : z === 'garage' ? 'fGarage' : z === 'house' ? 'fHouse' : 'fApt' + Math.floor(hash(Math.floor(c / 5), Math.floor(r / 5) + 7) * 4); };
    const height = (c, r) => {
      if (Y) { const k = Y.height(c, r); if (k) return k; }
      const z = zone(c, r);
      if (z === 'hosp') return WALL_H + 12; if (z === 'school') return WALL_H + 6; if (z === 'house') return WALL_H + 3; if (z === 'burnt') return WALL_H;
      if (z === 'ware') return WALL_H + 2.6; if (z === 'garage') return WALL_H + 3;
      if (z === 'sep') return WALL_H + (6 + Math.floor(hash(Math.floor(c / 6), 3) * 3)) * 3;
      return WALL_H + (4 + Math.floor(hash(Math.floor(c / 5), Math.floor(r / 5)) * 3)) * 3;
    };

    // ---------- walls, facades, doorway lintels ----------
    const posters = [], inside = [], watchSpots = [], balconies = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (solid(c, r)) {
        for (const [dc, dr] of DIR4) {
          const nc = c + dc, nr = r + dr; if (solid(nc, nr) || och(nc, nr) === '#') continue;
          if (roofedAny(nc, nr)) { face(interiorKey(nc, nr), c, r, dc, dr, 0, Y ? Y.ceilH(nc, nr) : WALL_H, 4, WALL_H); if (Math.random() < 0.25) inside.push({ c, r, dc, dr, z: zone(nc, nr) }); continue; }
          const ek = extKey(c, r, nc, nr), h = height(c, r);
          face(ek, c, r, dc, dr, 0, WALL_H, 8, WALL_H);
          if (h > WALL_H + 0.1) {
            const fk = facKey(c, r); face(fk, c, r, dc, dr, WALL_H, h, 8, 12, WALL_H);
            if (h >= WALL_H + 9) { watchSpots.push({ c, r, dc, dr, h }); if (fk.startsWith('fApt') && hash(c * 3 + dc, r * 5 + dr) < 0.22) balconies.push({ c, r, dc, dr, h }); }
            face('cCorn', c, r, dc, dr, h, h + 0.35, 4, 4); // the cornice: a dark band at the roofline
          }
          if (ek === 'xApt' || ek === 'xShop' || ek === 'xSchool') posters.push({ c, r, dc, dr, z: zone(nc, nr) });
        }
      } else if (roofedAny(c, r) && och(c, r) !== '#') { // a doorway or an archway onto open ground: lintel and the facade above
        for (const [dc, dr] of DIR4) {
          const nc = c + dc, nr = r + dr; if (!open(nc, nr)) continue;
          face(extKey(c, r, nc, nr), c, r, dc, dr, 2.5, WALL_H, 8, WALL_H);
          const h = height(c, r); if (h > WALL_H + 0.1) { face(facKey(c, r), c, r, dc, dr, WALL_H, h, 8, 12, WALL_H); face('cCorn', c, r, dc, dr, h, h + 0.35, 4, 4); }
        }
      }
    }
    if (Y) Y.walls();
    // shipping containers in the yard: ribbed steel boxes in faded colours
    const boxMats = [0x5a2a1e, 0x2a4a5a, 0x3e4a2a, 0x6a5a2a].map((col) => std(col, SS.surf('metal', 64, 64, (x, s) => { corrugated(x, s, s, 'rgba(0,0,0,0.35)', 'rgba(255,255,255,0.08)'); }), 0.7, { metalness: 0.3 }));
    const boxDone = new Set();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!isBox(c, r) || boxDone.has(c + ',' + r)) continue;
      let c1 = c; while (isBox(c1 + 1, r)) c1++;
      for (let k = c; k <= c1; k++) boxDone.add(k + ',' + r);
      const len = (c1 - c + 1) * S, m = new THREE.Mesh(new THREE.BoxGeometry(len - 0.1, 2.6, 2.3), pick(boxMats));
      m.position.set((c + c1) * S / 2, 1.3, r * S); m.rotation.y = rand(-0.03, 0.03); m.castShadow = true; m.receiveShadow = true; root.add(m);
      if (Math.random() < 0.6) { const m2 = m.clone(); m2.material = pick(boxMats); m2.position.y = 3.9; m2.rotation.y = rand(-0.08, 0.08); root.add(m2); }
    }
    // ---------- floors and ceilings ----------
    const water = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = och(c, r); if (isWall(c, r) || ch === '#') continue;
      const x = c * S, z = r * S;
      if ('wn'.includes(ch)) { water.push([x, z, ch === 'n']); continue; }
      if (!isDown(c, r)) flat(floorKey(c, r), x, z, 0.005, false);
      if (roofedAny(c, r) && !isUp(c, r)) flat(ceilKey(c, r), x, z, (Y ? Y.ceilH(c, r) : WALL_H) - 0.005, true);
    }
    build();

    // ---------- the streets keep going into the fog, between more blocks ----------
    const outer = new THREE.Group(), outerQ = (key, x0, x1, z0, z1, y0, y1, uS, vS, vBase) => { // four faces of a block outside the map
      const F = (ax, az, bx, bz, nx, nz) => {
        const U = (px, pz) => (px * nz - pz * nx) / uS;
        let p = [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], uv = [[U(ax, az), (y0 - vBase) / vS], [U(bx, bz), (y0 - vBase) / vS], [U(bx, bz), (y1 - vBase) / vS], [U(ax, az), (y1 - vBase) / vS]];
        if (-(bz - az) * nx + (bx - ax) * nz < 0) { p = [p[1], p[0], p[3], p[2]]; uv = [uv[1], uv[0], uv[3], uv[2]]; }
        quad(key, p, uv, [nx, 0, nz]);
      };
      F(x0, z1, x1, z1, 0, 1); F(x1, z0, x0, z0, 0, -1); F(x1, z1, x1, z0, 1, 0); F(x0, z0, x0, z1, -1, 0);
    };
    for (const k in Q) delete Q[k];
    const block = (x0, x1, z0, z1) => {
      const h = WALL_H + Math.floor(rand(4, 8)) * 3, f = 'fApt' + Math.floor(Math.random() * 4);
      outerQ(Math.random() < 0.5 ? 'xShop' : 'xApt', x0, x1, z0, z1, 0, WALL_H, 8, WALL_H, 0); outerQ(f, x0, x1, z0, z1, WALL_H, h, 8, 12, WALL_H); outerQ('cCorn', x0, x1, z0, z1, h, h + 0.35, 4, 4, 0);
    };
    const row = (from, to, place) => { let p = from; while (p < to - 3) { const w = Math.min(to - p, rand(8, 16)); place(p, p + w); p += w + (Math.random() < 0.15 ? rand(1.5, 3) : 0); } };
    const L = -S / 2, R = W - S / 2, Tz = -S / 2, mainZ0 = 13 * S - S / 2, mainZ1 = 16 * S + S / 2, nsX0 = 28 * S - S / 2, nsX1 = 31 * S + S / 2;
    row(L - 18, R + 18, (a, b) => { if (!(b > nsX0 && a < nsX1)) block(a, b, Tz - rand(10, 16), Tz); });                      // north
    row(Tz, 30 * S, (a, b) => { if (!(b > mainZ0 && a < mainZ1)) { block(L - rand(10, 16), L, a, b); block(R, R + rand(10, 16), a, b); } }); // west and east
    row(-90, L - 3, (a, b) => { block(a, b, mainZ0 - rand(12, 18), mainZ0); block(a, b, mainZ1, mainZ1 + rand(12, 18)); });              // the main street, west
    row(R + 3, R + 90, (a, b) => { block(a, b, mainZ0 - rand(12, 18), mainZ0); block(a, b, mainZ1, mainZ1 + rand(12, 18)); });           // and east
    row(-90, Tz - 3, (a, b) => { block(nsX0 - rand(12, 18), nsX0, a, b); block(nsX1, nsX1 + rand(12, 18), a, b); });                     // the cross street, north
    for (const [x0, x1, z0, z1, key] of [[-92, L, mainZ0 + S, mainZ1 - S, 'gRoad'], [R, R + 92, mainZ0 + S, mainZ1 - S, 'gRoad'], [nsX0 + S, nsX1 - S, -92, Tz, 'gRoad'],
      [-92, L, mainZ0, mainZ0 + S, 'gWalk'], [-92, L, mainZ1 - S, mainZ1, 'gWalk'], [R, R + 92, mainZ0, mainZ0 + S, 'gWalk'], [R, R + 92, mainZ1 - S, mainZ1, 'gWalk'], [nsX0, nsX0 + S, -92, Tz, 'gWalk'], [nsX1 - S, nsX1, -92, Tz, 'gWalk']]) {
      quad(Y ? Y.okey(key, x1 - x0 < z1 - z0) : key, [[x0, 0.004, z0], [x0, 0.004, z1], [x1, 0.004, z1], [x1, 0.004, z0]], [[x0 / 4, -z0 / 4], [x0 / 4, -z1 / 4], [x1 / 4, -z1 / 4], [x1 / 4, -z0 / 4]], [0, 1, 0]);
    }
    build();
    const dark = Y ? std(0x5a6270, null, 1) : std(0x0e0e10, null, 1), groundG = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2); // dark ground everywhere outside the map
    for (const [x0, x1, z0, z1] of [[-260, W + 260, -260, Tz], [-260, L, Tz, D + 260], [R, W + 260, Tz, D + 260], [L, R, D - S / 2, D + 260]]) { const g = new THREE.Mesh(groundG, dark); g.scale.set(x1 - x0, 1, z1 - z0); g.position.set((x0 + x1) / 2, -0.01, (z0 + z1) / 2); g.receiveShadow = true; sc.add(g); }
    // barricades where the streets leave: concrete blocks and a burnt-out bus
    const jersey = std(0xffffff, SS.surf('concrete', 64, 32, (x, w, h) => { x.fillStyle = '#7a7a74'; x.fillRect(0, 0, w, h); speck(x, w, h, 300, 0.2); for (let i = 0; i < w; i += 16) { x.fillStyle = (i / 16) % 2 ? '#a81e1e' : '#d8d8d0'; x.fillRect(i, 4, 16, 6); } }), 0.85);
    const across = (x, z, alongX, n) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.95, g = new THREE.Group(); g.position.set(x + (alongX ? o : 0), 0, z + (alongX ? 0 : o)); g.rotation.y = (alongX ? 0 : PI / 2) + rand(-0.2, 0.2); outer.add(g); addB(g, 1.9, 0.35, 0.6, jersey, 0, 0.175, 0); addB(g, 1.9, 0.5, 0.26, jersey, 0, 0.6, 0); } };
    const addB = (parent, w, h, d, m, x, y, z, ry = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(SS.geo(`nb${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
    across(L - 6, (mainZ0 + mainZ1) / 2, false, 4); across(R + 6, (mainZ0 + mainZ1) / 2, false, 4); across((nsX0 + nsX1) / 2, Tz - 6, true, 4);
    SS.mergeStatic(outer, sc);

    // ---------- props ----------
    const B = (w, h, d) => SS.geo(`nb${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
    const C = (rt, rb, h, seg = 10) => SS.geo(`nc${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
    const add = (parent, geom, m, x, y, z, ry = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(geom, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
    const box = (p, w, h, d, m, x, y, z, ry, rx, rz) => add(p, B(w, h, d), m, x, y, z, ry, rx, rz);
    const cyl = (p, rt, rb, h, m, x, y, z, seg) => add(p, C(rt, rb, h, seg), m, x, y, z);
    const grp = (x, z, ry = 0, parent = root) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); return g; };
    const fab = (col, k = 'plain', s = 1.2) => std(0xffffff, SS.fabricTex(col, k, s), 0.95);
    const PM = {
      wood: std(0x4a3426, null, 0.75), woodDark: std(0x2a1c14, null, 0.8), woodPale: std(0x7a6448, null, 0.8), metal: std(0x5a5e62, null, 0.5, { metalness: 0.6 }),
      dmetal: std(0x2a2c30, null, 0.5, { metalness: 0.6 }), rust: std(0x5a3424, null, 0.7, { metalness: 0.4 }), plastic: std(0x1a1a1c, null, 0.45), cream: std(0xc8c0a8, null, 0.6),
      green: std(0x23402e, null, 0.6, { metalness: 0.3 }), red: std(0x7a1612, null, 0.6), glass: std(0x0a0e14, null, 0.1, { metalness: 0.6 }), paper: std(0xd8d0bc, null, 0.9),
      sofa: [fab(0x4a3e30), fab(0x3a4438), fab(0x5a3028)], sheet: fab(0xb8b0a0), blanket: [fab(0x5a2a22, 'plaid'), fab(0x2a3a5a, 'plaid'), fab(0x6a6a5a)], stain: std(0x1e0806, null, 0.4),
      tile: std(0xc8c0a8, null, 0.5), concrete: std(0x5a5a56, null, 0.9), tire: std(0x0c0c0c, null, 0.95), chrome: std(0x8a8e92, null, 0.3, { metalness: 0.8 }), bin: std(0x1e3a26, null, 0.6), binLid: std(0x16281c, null, 0.6),
      crate: std(0x5a4a32, SS.surf('wood', 64, 64, (x, s) => { planks(x, s, s, 4, ['#6a5638', '#5a4a30', '#72603e'], false); x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 3; x.strokeRect(2, 2, s - 4, s - 4); x.beginPath(); x.moveTo(2, 2); x.lineTo(s - 2, s - 2); x.stroke(); }), 0.85),
    };
    if (Y) Object.assign(K, { B, C, add, box, cyl, grp, fab, PM, bench, bins, railing, table });
    // a TV with nothing on any channel: one animated noise texture shared by every screen in the city
    const tvCanvas = SS.canvas(64, 48, () => {}), tvCtx = tvCanvas.getContext('2d'), tvImg = tvCtx.createImageData(64, 48);
    const tvTex = new THREE.CanvasTexture(tvCanvas), tvMat = new THREE.MeshBasicMaterial({ map: tvTex, color: 0x9aa4b0 });
    const noiseTV = () => { const d = tvImg.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } tvCtx.putImageData(tvImg, 0, 0); tvTex.needsUpdate = true; };
    noiseTV();
    const tvs = [];

    function sofa(x, z, ry) { const g = grp(x, z, ry), m = pick(PM.sofa); box(g, 1.9, 0.42, 0.85, m, 0, 0.21, 0.05); box(g, 1.9, 0.55, 0.2, m, 0, 0.6, -0.33); for (const s of [-1, 1]) box(g, 0.18, 0.62, 0.85, m, s * 0.95, 0.31, 0.05); if (Math.random() < 0.6) box(g, 0.55, 0.14, 0.5, m, rand(-0.4, 0.6), 0.07, 0.75, rand(0, 3), 0, 0.2); box(g, 0.5, 0.01, 0.35, PM.stain, rand(-0.5, 0.5), 0.425, 0.1); }
    function tvSet(x, z, ry) { const g = grp(x, z, ry); box(g, 1.0, 0.5, 0.45, PM.woodDark, 0, 0.25, 0); box(g, 0.62, 0.5, 0.5, PM.plastic, 0, 0.75, 0); const s = add(g, SS.geo('ntvScr', () => new THREE.PlaneGeometry(0.48, 0.36)), tvMat, 0, 0.76, 0.252); s.castShadow = false; for (const k of [-1, 1]) { const a = cyl(g, 0.006, 0.006, 0.5, PM.chrome, k * 0.1, 1.2, -0.05, 4); a.rotation.z = k * 0.45; } g.updateMatrixWorld(true); tvs.push(new V3().setFromMatrixPosition(s.matrixWorld)); }
    function wardrobe(x, z, ry, c, r) {
      const g = grp(x, z, ry), kind = Math.floor(hash(c, r) * 3);
      if (kind === 0) { box(g, 1.1, 2.0, 0.6, PM.wood, 0, 1.0, 0); const d = box(g, 0.53, 1.85, 0.04, PM.woodDark, 0.27, 1.0, 0.32); d.rotation.y = -0.7; d.position.set(0.5, 1.0, 0.5); }
      else if (kind === 1) { box(g, 1.0, 1.9, 0.35, PM.woodPale, 0, 0.95, 0); for (let i = 0; i < 4; i++) { box(g, 0.96, 0.03, 0.33, PM.wood, 0, 0.3 + i * 0.45, 0.01); for (let k = 0; k < 7; k++) if (Math.random() < 0.75) box(g, 0.05, rand(0.2, 0.3), 0.22, pick([PM.red, PM.green, PM.cream, PM.woodDark]), -0.42 + k * 0.13, 0.45 + i * 0.45, 0.02, 0, 0, Math.random() < 0.2 ? 0.3 : 0); } }
      else { box(g, 0.7, 1.7, 0.65, PM.cream, 0, 0.85, 0); box(g, 0.02, 0.5, 0.02, PM.chrome, 0.28, 1.2, 0.34); box(g, 0.66, 0.01, 0.6, PM.dmetal, 0, 1.2, 0.33); } // an old fridge
    }
    function table(x, z, c, r) { const g = grp(x, z, rand(-0.3, 0.3)); box(g, 1.2, 0.05, 0.8, PM.wood, 0, 0.75, 0); for (const [a, b] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) box(g, 0.05, 0.74, 0.05, PM.wood, a, 0.37, b); for (let i = 0; i < 3; i++) { cyl(g, 0.12, 0.1, 0.02, PM.cream, rand(-0.4, 0.4), 0.785, rand(-0.25, 0.25), 14); } cyl(g, 0.035, 0.03, 0.09, PM.cream, rand(-0.3, 0.3), 0.82, rand(-0.2, 0.2), 8); for (let i = 0; i < 3; i++) { const ch = grp(0, 0, 0, g); const a = (i / 3) * PI * 2 + 0.5, fallen = Math.random() < 0.3; ch.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.6); ch.rotation.set(fallen ? PI / 2 : 0, -a + PI / 2, 0); if (fallen) ch.position.y = 0.22; box(ch, 0.42, 0.04, 0.42, PM.woodPale, 0, 0.45, 0); box(ch, 0.42, 0.45, 0.04, PM.woodPale, 0, 0.68, -0.2); for (const [p, q] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(ch, 0.03, 0.45, 0.03, PM.woodPale, p, 0.22, q); } }
    function bed(x, z, ry) { const g = grp(x, z, ry); box(g, 1.5, 0.35, 2.0, PM.wood, 0, 0.2, 0); box(g, 1.5, 0.8, 0.08, PM.wood, 0, 0.5, -1.0); box(g, 1.4, 0.18, 1.9, PM.sheet, 0, 0.46, 0.02); const b = new THREE.Mesh(SS.geo('nblanket', () => new THREE.SphereGeometry(1, 10, 8).scale(0.72, 0.13, 0.7)), pick(PM.blanket)); b.position.set(rand(-0.1, 0.2), 0.58, 0.35); b.rotation.y = rand(-0.4, 0.4); b.castShadow = true; g.add(b); for (const s of [-1, 1]) box(g, 0.55, 0.12, 0.35, PM.sheet, s * 0.35, 0.6, -0.75, rand(-0.2, 0.2)); if (Math.random() < 0.6) box(g, 0.6, 0.005, 0.5, PM.stain, rand(-0.3, 0.3), 0.56, rand(-0.3, 0.4)); }
    function desks(x, z) { const g = grp(x, z, 0); for (const s of [-1, 1]) { const dx = s * 0.45; box(g, 0.65, 0.04, 0.48, PM.woodPale, dx, 0.7, 0); box(g, 0.6, 0.66, 0.03, PM.metal, dx, 0.35, -0.22); box(g, 0.38, 0.04, 0.38, PM.woodPale, dx, 0.42, 0.45); box(g, 0.38, 0.38, 0.03, PM.woodPale, dx, 0.62, 0.64); for (const [p, q] of [[-0.16, 0.3], [0.16, 0.3], [-0.16, 0.6], [0.16, 0.6]]) box(g, 0.025, 0.42, 0.025, PM.metal, dx + p, 0.21, q); if (Math.random() < 0.5) box(g, 0.22, 0.03, 0.3, pick([PM.paper, PM.red, PM.green]), dx + rand(-0.1, 0.1), 0.735, rand(-0.1, 0.1), rand(-0.5, 0.5)); } }
    function bench(x, z, ry, mat) { const g = grp(x, z, ry); box(g, 1.7, 0.06, 0.45, mat, 0, 0.45, 0); box(g, 1.7, 0.4, 0.05, mat, 0, 0.75, -0.2); for (const s of [-1, 1]) box(g, 0.06, 0.45, 0.45, PM.dmetal, s * 0.75, 0.22, 0); }
    function bins(x, z, ry) { const g = grp(x, z, ry); for (const s of [-1, 1]) { box(g, 0.6, 1.0, 0.7, PM.bin, s * 0.36, 0.5, 0); const lid = box(g, 0.62, 0.05, 0.72, PM.binLid, s * 0.36, 1.02, 0); if (Math.random() < 0.5) { lid.rotation.x = -1.1; lid.position.set(s * 0.36, 1.25, -0.4); } } for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(SS.geo('nbag', () => new THREE.SphereGeometry(0.3, 8, 6).scale(1, 0.8, 1)), PM.plastic); b.position.set(rand(-0.9, 0.9), 0.22, rand(0.4, 0.8)); g.add(b); } }
    function crates(x, z) { const g = grp(x, z, rand(0, 6)); box(g, 0.9, 0.8, 0.9, PM.crate, -0.2, 0.4, -0.15, rand(-0.3, 0.3)); box(g, 0.8, 0.7, 0.8, PM.crate, 0.45, 0.35, 0.35, rand(-0.3, 0.3)); if (Math.random() < 0.6) box(g, 0.7, 0.6, 0.7, PM.crate, -0.1, 1.1, -0.1, rand(-0.4, 0.4)); }
    function drums(x, z) { for (let i = 0; i < 3; i++) cyl(root, 0.3, 0.3, 0.9, i % 2 ? PM.rust : PM.green, x + rand(-0.45, 0.45), 0.45, z + rand(-0.45, 0.45), 14); }
    function suitcases(x, z) { const g = grp(x, z, rand(0, 6)); for (let i = 0; i < 3; i++) box(g, 0.7, 0.22, 0.48, pick([PM.woodDark, PM.red, PM.green, PM.plastic]), rand(-0.3, 0.3), 0.11 + i * 0.22, rand(-0.15, 0.15), rand(-0.5, 0.5)); if (Math.random() < 0.6) box(g, 0.5, 0.2, 0.35, PM.sheet, 0.6, 0.1, 0.4, 0.4); }
    function pram(x, z) { const g = grp(x, z, rand(0, 6)); box(g, 0.45, 0.35, 0.8, PM.plastic, 0, 0.6, 0); const hood = new THREE.Mesh(SS.geo('nhood', () => new THREE.SphereGeometry(0.3, 10, 6, 0, PI * 2, 0, PI / 2).scale(0.75, 0.8, 0.9)), PM.plastic); hood.position.set(0, 0.75, -0.25); hood.rotation.x = -0.3; g.add(hood); for (const s of [-1, 1]) for (const q of [-0.3, 0.3]) { const w = cyl(g, 0.12, 0.12, 0.04, PM.tire, s * 0.24, 0.12, q, 12); w.rotation.z = PI / 2; } box(g, 0.03, 0.5, 0.03, PM.chrome, 0, 0.9, 0.5, 0, -0.5); box(g, 0.4, 0.03, 0.03, PM.chrome, 0, 1.12, 0.62); }
    function swing(x, z) { const g = grp(x, z, rand(-0.3, 0.3)); for (const s of [-1, 1]) for (const q of [-1, 1]) { const l = box(g, 0.06, 2.3, 0.06, PM.rust, s * 1.0, 1.1, q * 0.35); l.rotation.x = q * -0.3; } box(g, 2.1, 0.08, 0.08, PM.rust, 0, 2.2, 0); for (const s of [-0.45, 0.45]) { for (const q of [-0.18, 0.18]) box(g, 0.012, 1.6, 0.012, PM.dmetal, s + q, 1.4, 0); box(g, 0.45, 0.04, 0.2, PM.wood, s, 0.6, 0, s > 0 ? 0.3 : 0); } }
    function phoneBox(x, z) { const g = grp(x, z, wallDir(Math.round(x / S), Math.round(z / S))); box(g, 0.9, 0.12, 0.9, PM.dmetal, 0, 2.3, 0); for (const [a, b] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) box(g, 0.06, 2.3, 0.06, PM.dmetal, a, 1.15, b); const gl = std(0x8a9aa8, null, 0.1, { transparent: true, opacity: 0.18, metalness: 0.5 }); for (const s of [-1, 1]) box(g, 0.02, 1.9, 0.8, gl, s * 0.42, 1.2, 0); box(g, 0.8, 1.9, 0.02, gl, 0, 1.2, 0.42); box(g, 0.3, 0.45, 0.15, PM.plastic, 0, 1.4, -0.38); const cord = cyl(g, 0.008, 0.008, 0.7, PM.plastic, 0.1, 0.95, -0.3, 4); cord.rotation.z = 0.2; box(g, 0.06, 0.2, 0.06, PM.plastic, 0.16, 0.6, -0.28); }
    function pillar(x, z, kind) { const g = grp(x, z); if (kind === 'station') { box(g, 0.62, WALL_H, 0.62, PM.tile, 0, WALL_H / 2, 0); box(g, 0.64, 0.4, 0.64, std(0x16352a, null, 0.5), 0, 1.9, 0); } else { box(g, 0.55, WALL_H, 0.55, PM.concrete, 0, WALL_H / 2, 0); box(g, 0.56, 0.3, 0.56, std(0xc8a018, null, 0.7), 0, 0.9, 0); } }
    function ticket(x, z, ry) { const g = grp(x, z, ry); box(g, 0.8, 1.7, 0.5, PM.metal, 0, 0.85, 0); box(g, 0.5, 0.35, 0.02, PM.glass, 0, 1.3, 0.26); box(g, 0.3, 0.04, 0.03, PM.plastic, 0, 0.9, 0.26); box(g, 0.8, 0.12, 0.5, std(0x16352a, null, 0.5), 0, 1.76, 0); }
    function turnstile(x, z) { const g = grp(x, z, 0); for (let i = 0; i < 2; i++) { const dx = -0.5 + i; box(g, 0.25, 1.0, 0.7, PM.metal, dx, 0.5, 0); for (let k = 0; k < 3; k++) { const arm = box(g, 0.45, 0.03, 0.03, PM.chrome, dx + 0.32, 0.85, 0); arm.rotation.x = (k / 3) * PI * 2; } } }
    function sawhorse(x, z, ry) { const g = grp(x, z, ry); const stripe = std(0xffffff, SS.tex(64, 16, (x2, w, h) => { for (let i = -h; i < w; i += 12) { x2.fillStyle = (i / 12) % 2 ? '#c81e1e' : '#e8e8e0'; x2.beginPath(); x2.moveTo(i, h); x2.lineTo(i + 6, h); x2.lineTo(i + 6 + h, 0); x2.lineTo(i + h, 0); x2.fill(); } }), 0.7); box(g, 1.7, 0.22, 0.04, stripe, 0, 0.85, 0); for (const s of [-1, 1]) for (const q of [-1, 1]) { const l = box(g, 0.05, 0.95, 0.05, PM.wood, s * 0.75, 0.45, q * 0.18); l.rotation.x = q * 0.35; } }
    function railing(x, z, alongX) { const g = grp(x, z, alongX ? 0 : PI / 2); box(g, S, 0.05, 0.05, PM.green, 0, 1.05, 0); box(g, S, 0.04, 0.04, PM.green, 0, 0.5, 0); for (let i = 0; i < 9; i++) box(g, 0.03, 1.05, 0.03, PM.green, -0.95 + i * 0.237, 0.52, 0); }
    const chainTex = SS.tex(64, 64, (x2, s) => { x2.clearRect(0, 0, s, s); x2.strokeStyle = 'rgba(120,110,100,1)'; x2.lineWidth = 1.4; for (let i = -s; i < s * 2; i += 8) { x2.beginPath(); x2.moveTo(i, 0); x2.lineTo(i + s, s); x2.moveTo(i, s); x2.lineTo(i + s, 0); x2.stroke(); } }); chainTex.repeat.set(2, 2);
    const chainMat = new THREE.MeshStandardMaterial({ map: chainTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.5, color: 0x8a7a6a });
    function fence(x, z, alongX) { const g = grp(x, z, alongX ? 0 : PI / 2); for (const s of [-1, 1]) cyl(g, 0.045, 0.05, 2.5, PM.rust, s * 0.98, 1.25, 0, 6); add(g, SS.geo('nchain', () => new THREE.PlaneGeometry(S, 2.2)), chainMat, 0, 1.1, 0); for (const y of [2.3, 2.42]) box(g, S, 0.012, 0.012, PM.rust, 0, y, 0); }
    function machine(x, z) { const g = grp(x, z, wallDir(Math.round(x / S), Math.round(z / S))); box(g, 1.2, 1.0, 0.8, PM.green, 0, 0.5, 0); cyl(g, 0.25, 0.25, 0.9, PM.metal, 0.3, 1.2, 0, 12).rotation.z = PI / 2; for (let i = 0; i < 3; i++) box(g, 0.05, 0.6, 0.05, PM.dmetal, -0.4 + i * 0.2, 1.3, -0.3); }
    function gurney(x, z) { const g = grp(x, z, rand(-0.4, 0.4)); box(g, 0.7, 0.05, 1.9, PM.metal, 0, 0.8, 0); for (const [a, b] of [[-0.3, -0.85], [0.3, -0.85], [-0.3, 0.85], [0.3, 0.85]]) box(g, 0.03, 0.78, 0.03, PM.metal, a, 0.4, b); const body = new THREE.Mesh(SS.geo('nbody', () => new THREE.SphereGeometry(1, 12, 8).scale(0.28, 0.16, 0.9)), PM.sheet); body.position.set(0, 0.95, 0); g.add(body); box(g, 0.25, 0.005, 0.4, PM.stain, 0.05, 1.08, 0.2); }
    function workbench(x, z) { const g = grp(x, z, wallDir(Math.round(x / S), Math.round(z / S))); box(g, 1.8, 0.08, 0.7, PM.wood, 0, 0.9, 0); for (const [a, b] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]]) box(g, 0.06, 0.88, 0.06, PM.dmetal, a, 0.44, b); box(g, 0.2, 0.15, 0.15, PM.dmetal, 0.6, 1.02, 0.2); for (let i = 0; i < 4; i++) box(g, 0.25, 0.03, 0.05, PM.metal, rand(-0.6, 0.3), 0.955, rand(-0.25, 0.25), rand(0, 3)); }
    function teacherDesk(x, z) { const g = grp(x, z, 0); box(g, 1.5, 0.06, 0.75, PM.wood, 0, 0.76, 0); box(g, 0.5, 0.73, 0.7, PM.wood, 0.5, 0.37, 0); box(g, 0.04, 0.73, 0.7, PM.wood, -0.72, 0.37, 0); cyl(g, 0.05, 0.05, 0.12, PM.red, -0.4, 0.85, 0.1, 10); }
    function shelving(x, z, alongZ) { const g = grp(x, z, alongZ ? 0 : PI / 2); for (const s of [-1, 1]) for (const q of [-1, 1]) box(g, 0.06, 2.4, 0.06, std(0x2a4a8a, null, 0.6, { metalness: 0.4 }), s * 0.5, 1.2, q * 0.95); for (const y of [0.3, 1.1, 1.9]) { box(g, 1.04, 0.05, 1.9, std(0xc87a18, null, 0.6, { metalness: 0.4 }), 0, y, 0); if (Math.random() < 0.85) box(g, 0.8, 0.5, rand(0.6, 1.7), PM.crate, 0, y + 0.28, rand(-0.3, 0.3)); } }
    function car(c, r, horiz) {
      const g = new THREE.Group(), col = pick([0x3a3e44, 0x5a1c18, 0x1c2a40, 0x6a6a62, 0x2a3a2a, 0x7a6a3a, 0x2e2e30]), body = std(col, null, 0.5, { metalness: 0.3 });
      box(g, 1.75, 0.6, 4.3, body, 0, 0.62, 0); box(g, 1.6, 0.55, 2.1, body, 0, 1.17, -0.25); box(g, 1.62, 0.42, 1.95, PM.glass, 0, 1.17, -0.25);
      for (const s of [-1, 1]) for (const zz of [-1.35, 1.35]) { const w = cyl(g, 0.34, 0.34, 0.24, PM.tire, s * 0.86, 0.34, zz, 14); w.rotation.z = PI / 2; }
      box(g, 1.8, 0.16, 0.14, PM.chrome, 0, 0.45, 2.15); box(g, 1.8, 0.16, 0.14, PM.chrome, 0, 0.45, -2.15);
      if (Math.random() < 0.5) { const d = box(g, 0.06, 0.55, 1.0, body, 0.95, 0.85, 0.3); d.rotation.y = 0.9; d.position.x = 1.3; } // a door left open
      if (Math.random() < 0.45) { box(g, 1.3, 0.04, 1.6, PM.chrome, 0, 1.47, -0.25); for (let i = 0; i < 2; i++) box(g, 0.6, 0.3, 0.45, pick([PM.woodDark, PM.red, PM.green]), rand(-0.3, 0.3), 1.64, -0.6 + i * 0.6, rand(-0.3, 0.3)); } // luggage strapped on the roof
      g.position.set(horiz ? (c + 0.5) * S : c * S, 0, horiz ? r * S : (r + 0.5) * S); g.rotation.y = (horiz ? PI / 2 : 0) + (Math.random() < 0.5 ? PI : 0) + rand(-0.12, 0.12); root.add(g);
      if (Math.random() < 0.4) fx.decal(pick(['pool', 'smear']), new V3(g.position.x + rand(-1, 1), 0, g.position.z + rand(-1, 1)), UP, rand(1, 2), undefined, rand(0, 6), true);
      return g;
    }
    function vehicle(c0, r0, c1, r1, kind) { // a tram, a bus or metro cars over a run of tiles
      const alongX = r0 === r1, len = ((alongX ? c1 - c0 : r1 - r0) + 1) * S - 0.3, cx = (c0 + c1) * S / 2, cz = (r0 + r1) * S / 2;
      const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = alongX ? PI / 2 : 0; root.add(g);
      const H = kind === 'metro' ? 3.0 : 3.1, Wd = kind === 'metro' ? 2.7 : 2.4; g.userData = { len, H, Wd };
      const col = kind === 'tram' ? std(0x24382c, null, 0.6, { metalness: 0.2 }) : kind === 'bus' ? std(0x6a5a2a, null, 0.6, { metalness: 0.2 }) : std(0x7a8288, null, 0.4, { metalness: 0.5 });
      const cars = kind === 'metro' ? Math.max(1, Math.round(len / 10)) : 1, cl = len / cars;
      const winMat = std(0x0a0e12, null, 0.1, { metalness: 0.5, emissive: kind === 'metro' ? 0x10140a : 0x000000 });
      for (let k = 0; k < cars; k++) {
        const z0 = -len / 2 + cl * (k + 0.5);
        box(g, Wd, H - 0.5, cl - 0.25, col, 0, 0.35 + (H - 0.5) / 2, z0);
        box(g, Wd + 0.02, 0.7, cl - 0.6, winMat, 0, H - 1.0, z0);
        if (kind === 'tram') box(g, Wd + 0.03, 0.5, cl - 0.25, PM.cream, 0, 1.1, z0);
        if (kind === 'metro') { box(g, Wd + 0.03, 0.18, cl - 0.25, std(0x16352a, null, 0.5), 0, 0.9, z0); for (let d = 0; d < 3; d++) box(g, Wd + 0.04, 1.9, 0.9, std(0x020202), 0, 1.3, z0 - cl / 3 + d * cl / 3); } // doors standing open
        for (const zz of [z0 - cl / 3, z0 + cl / 3]) for (const s of [-1, 1]) { const w = cyl(g, 0.38, 0.38, 0.2, PM.tire, s * (Wd / 2 - 0.15), 0.38, zz, 12); w.rotation.z = PI / 2; }
      }
      if (kind === 'tram') { for (const s of [-1, 1]) { const p = box(g, 0.05, 1.0, 0.05, PM.dmetal, 0, H + 0.4, s * 0.4); p.rotation.x = s * 0.5; } box(g, 1.2, 0.05, 0.1, PM.dmetal, 0, H + 0.85, 0); } // pantograph
      const sign = SS.tex(128, 32, (x, w, h) => { x.fillStyle = '#0a0a0a'; x.fillRect(0, 0, w, h); word(x, Y ? Y.vsign(kind) : kind === 'bus' ? '14  EJ I TRAFIK' : kind === 'tram' ? '7  DEPÅN' : 'EJ I TRAFIK', w / 2, h / 2 + 1, 16, '#ffb040'); });
      for (const s of [-1, 1]) { const m = new THREE.Mesh(SS.geo('nvsign', () => new THREE.PlaneGeometry(1.4, 0.32)), new THREE.MeshBasicMaterial({ map: sign })); m.position.set(0, H - 0.3, s * (len / 2 + 0.01)); m.rotation.y = s > 0 ? 0 : PI; g.add(m); }
      return g;
    }
    function deadTree(x, z) {
      const g = grp(x + rand(-0.15, 0.15), z + rand(-0.15, 0.15), rand(0, 6)), bark = PM.woodDark;
      const limb = (from, dir, r0, r1, len) => { const d = dir.clone().normalize(), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 6).translate(0, len / 2, 0), bark); m.position.copy(from); m.quaternion.setFromUnitVectors(UP, d); m.castShadow = true; g.add(m); return from.clone().addScaledVector(d, len); };
      let p = new V3(), d = new V3(rand(-0.1, 0.1), 1, rand(-0.1, 0.1)), r = 0.16; const tips = [];
      for (let i = 0; i < 3; i++) { p = limb(p, d, r, r * 0.72, rand(1.1, 1.5)); r *= 0.72; d = d.clone().add(new V3(rand(-0.4, 0.4), 0, rand(-0.4, 0.4))).normalize(); if (i) tips.push([p.clone(), r]); }
      for (let k = 0; k < 6; k++) { const [bp, br] = pick(tips); let q = bp.clone(), rr = br * 0.8; const dir = new V3(rand(-1, 1), rand(0.1, 0.8), rand(-1, 1)).normalize(); for (let j = 0; j < 3; j++) { q = limb(q, dir, rr, rr * 0.6, rand(0.5, 1.0) * (1 - j * 0.2)); rr *= 0.6; dir.add(new V3(rand(-0.6, 0.6), rand(-0.4, 0.3), rand(-0.6, 0.6))).normalize(); } }
    }

    // the hospital furniture (beds, curtains, surgery tables, morgue drawers, wheelchairs) comes from the asylum set
    const HOSP = new Set(['hosp', 'morgue']);
    if (SS.dressHorror) SS.dressHorror(Object.create(game, { tile: { value: (c, r) => (HOSP.has(zone(c, r)) || '#hjkg'.includes(game.tile(c, r)) ? game.tile(c, r) : '.') } }));

    const vdone = new Set(), cdone = new Set();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = och(c, r), z = zone(c, r), x = c * S, zz = r * S; if (HOSP.has(z) && 'ytozre'.includes(ch)) continue;
      if (Y && Y.prop(ch, c, r, z)) continue;
      switch (ch) {
        case 'a': sofa(x, zz, wallDir(c, r)); break;
        case 'i': tvSet(x, zz, wallDir(c, r)); break;
        case 's': if (z === 'ware') shelving(x, zz, true); else if (z === 'school') { const g = grp(x, zz, wallDir(c, r)); for (let i = 0; i < 3; i++) box(g, 0.5, 1.8, 0.5, std(0x3a4a5a, null, 0.5, { metalness: 0.4 }), -0.52 + i * 0.52, 0.9, 0); } else wardrobe(x, zz, wallDir(c, r), c, r); break;
        case 'd': if (z === 'school') desks(x, zz); else if (z === 'hosp') { const g = grp(x, zz, wallDir(c, r)); box(g, 1.8, 1.05, 0.6, PM.woodPale, 0, 0.52, 0); box(g, 1.9, 0.05, 0.7, PM.cream, 0, 1.08, 0); for (let i = 0; i < 6; i++) box(g, 0.22, 0.003, 0.3, PM.paper, rand(-0.8, 0.8), 1.11, rand(-0.25, 0.25), rand(0, 3)); } else table(x, zz, c, r); break;
        case 'y': bed(x, zz, wallDir(c, r)); break;
        case 't': if (z === 'school') teacherDesk(x, zz); else workbench(x, zz); break;
        case 'o': ticket(x, zz, wallDir(c, r)); break;
        case 'p': if (z === 'station') pillar(x, zz, 'station'); else if (z === 'garage') pillar(x, zz, 'garage'); else phoneBox(x, zz); break;
        case 'e': swing(x, zz); break;
        case 'r': if (game.floorType(c, r) === '-' && Math.random() < 0.5) suitcases(x, zz); else pram(x, zz); break;
        case 'b': if (z === 'station') turnstile(x, zz); else if (game.floorType(c, r) === '=') { const g = grp(x, zz, PI / 2); box(g, 1.9, 0.35, 0.6, std(0x7a7a74, null, 0.85), 0, 0.175, 0); box(g, 1.9, 0.5, 0.26, std(0x7a7a74, null, 0.85), 0, 0.6, 0); } else sawhorse(x, zz, och(c - 1, r) === '^' || och(c + 1, r) === '^' ? PI / 2 : 0); break;
        case 'f': { const ax = 'f.'.includes(och(c - 1, r)) && 'f.'.includes(och(c + 1, r)) || och(c - 1, r) === 'f' || och(c + 1, r) === 'f'; if (z === 'yard' || z === 'ware') fence(x, zz, ax); else railing(x, zz, och(c, r + 1) === '^' || och(c, r - 1) === '^' ? true : ax); break; }
        case 'x':
          if (z === 'apt' || z === 'upper' || z === 'house' || z === 'burnt') suitcases(x, zz);
          else if (z === 'station') bench(x, zz, wallDir(c, r), std(0x5a3a24, null, 0.7));
          else if (z === 'morgue') gurney(x, zz);
          else if (z === 'ware') crates(x, zz);
          else if (z === 'yard') drums(x, zz);
          else if (z === 'maint') machine(x, zz);
          else if (z === 'hidden') { const g = grp(x, zz, 0); box(g, 1.0, 0.2, 1.9, PM.sheet, 0, 0.1, 0); for (let i = 0; i < 6; i++) cyl(g, 0.06, 0.06, 0.12, PM.metal, rand(-0.8, 0.8), 0.06, rand(-1, 1), 8); } // someone lived down here: a mattress, cans
          else if (z === 'school') { const g = grp(x, zz, wallDir(c, r)); box(g, 1.0, 1.0, 0.45, PM.woodPale, 0, 0.5, 0); }
          else if (z === 'hosp') { const g = grp(x, zz, wallDir(c, r)); box(g, 1.8, 0.05, 0.08, PM.dmetal, 0, 0.3, 0); for (let i = -1; i <= 1; i++) { box(g, 0.5, 0.06, 0.45, std(0x2a4a5a, null, 0.6), i * 0.58, 0.45, 0); box(g, 0.5, 0.45, 0.05, std(0x2a4a5a, null, 0.6), i * 0.58, 0.7, -0.2); box(g, 0.04, 0.42, 0.04, PM.dmetal, i * 0.58, 0.22, 0); } } // waiting room chairs
          else if (z === 'plaza' || z === 'court' && Math.random() < 0.3) bench(x, zz, wallDir(c, r), PM.wood);
          else bins(x, zz, wallDir(c, r));
          break;
        case 'T': deadTree(x, zz); break;
        case 'c': if (!cdone.has(c + ',' + r)) { const horiz = och(c + 1, r) === 'c'; cdone.add(c + ',' + r); cdone.add(horiz ? (c + 1) + ',' + r : c + ',' + (r + 1)); const g = car(c, r, horiz); if (Y) Y.carSnow(g); } break;
        case 'v': if (!vdone.has(c + ',' + r)) { let c1 = c, r1 = r; if (och(c + 1, r) === 'v') while (och(c1 + 1, r) === 'v') c1++; else while (och(c, r1 + 1) === 'v') r1++; for (let a = c; a <= c1; a++) for (let b = r; b <= r1; b++) vdone.add(a + ',' + b); const g = vehicle(c, r, c1, r1, z === 'track' ? 'metro' : r === r1 && game.floorType(c, r) === '=' ? 'tram' : 'bus'); if (Y && z !== 'track') Y.vehicleSnow(g); } break;
        default: break;
      }
    }
    // the metro: rails and sleepers along both tracks, a yellow line at the platform edge
    const railM = std(0x6a6a6e, null, 0.3, { metalness: 0.8 }), sleepers = [];
    for (const tz of [44 * S, 46 * S]) { for (const s of [-0.72, 0.72]) box(root, W - 2, 0.12, 0.08, railM, W / 2 - 1, 0.07, tz + s); for (let x = 1; x < W - 2; x += 0.75) sleepers.push(new THREE.Matrix4().makeTranslation(x, 0.03, tz)); }
    game.instanced(new THREE.BoxGeometry(0.22, 0.06, 2.3), std(0x2a2420, null, 0.9), sleepers, false);
    for (let c = 2; c < cols - 2; c++) if (zone(c, 43) === 'station' && !isWall(c, 43)) box(root, S, 0.012, 0.3, std(0xd8b818, null, 0.6), c * S, 0.012, 43 * S + 0.8);
    // tram rails down the main street
    for (const s of [-0.72, 0.72]) box(root, W, 0.03, 0.08, railM, W / 2 - 1, 0.015, 15 * S + s);
    // the sewer: dark water flowing slowly, steel grates across it
    const waterTex = SS.tex(128, 128, (x, s) => { x.fillStyle = '#10160f'; x.fillRect(0, 0, s, s); for (let i = 0; i < 30; i++) blot(x, rand(0, s), rand(0, s), rand(6, 22), pick(['30,44,28', '8,12,8', '50,60,40']), 0.5); });
    const waterMat = std(0xffffff, waterTex, 0.05, { metalness: 0.4 });
    for (const [x, z] of water) { const m = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-PI / 2), waterMat); m.position.set(x, -0.18, z); m.receiveShadow = true; sc.add(m); for (const s of [-1, 1]) box(root, S, 0.2, 0.06, std(0x26282a, null, 0.8), x, -0.08, z + s * 0.97); }
    const grate = new THREE.MeshStandardMaterial({ map: SS.tex(64, 64, (x, s) => { x.clearRect(0, 0, s, s); x.fillStyle = '#3a3c3e'; for (let i = 0; i < s; i += 8) x.fillRect(i, 0, 3, s); x.fillRect(0, 0, s, 4); x.fillRect(0, s - 4, s, 4); }), transparent: true, alphaTest: 0.5, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide });
    for (const [x, z, n] of water) if (n) { const m = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-PI / 2), grate); m.position.set(x, 0.02, z); root.add(m); }
    for (const zz of [35.6 * S, 38.4 * S]) { const p = cyl(root, 0.12, 0.12, 40, std(0x3a3e3a, null, 0.6, { metalness: 0.4 }), 29.5 * S, 2.6, zz, 10); p.rotation.z = PI / 2; }

    // ---------- stairs, hatches and ladders ----------
    const concrete = std(0x3a3a38, null, 0.9), black = new THREE.MeshBasicMaterial({ color: 0x000000 }), ironM = std(0x2a2a2c, null, 0.5, { metalness: 0.6 });
    const nosing = std(0x8a8270, null, 0.4, { metalness: 0.6 }), pitDark = std(0x080808, null, 1), stepM = [0x3a3a38, 0x2a2a28, 0x1c1c1b, 0x121211, 0x0a0a0a, 0x050505].map((col) => std(col, null, 0.95));
    for (const key in stairAt) {
      const [c, r] = key.split(',').map(Number), a = game.stairExit(c, r), up = stairAt[key], x = c * S, z = r * S, dc = a.dc, dr = a.dr;
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(dc, dr); root.add(g); // local +z faces the way out, -z runs into the stairs
      const ladder = (Y && Y.ladder(c, r)) || zone(c, r) === 'sewer' || zone(c, r) === 'backyard' || zone(c, r) === 'yard' || (zone(c, r) === 'morgue' && !up);
      if (!up) { // down: a pit with steps (or a ladder) going into the dark
        for (const s of [-1, 1]) { box(g, 0.1, 1.2, S, concrete, s * 0.95, -0.6, 0); box(g, 0.1, 1.6, S, pitDark, s * 0.95, -2.0, 0); } // walls fading into black
        box(g, S, 2.8, 0.1, pitDark, 0, -1.4, -0.95); box(g, S, 0.02, S, black, 0, -2.75, 0); // the far wall is lost in the dark
        box(g, S, 0.06, 0.12, std(0xb8a020, null, 0.6), 0, 0.03, 0.94); // a worn yellow edge on the top step
        if (ladder) { for (const s of [-0.25, 0.25]) box(g, 0.04, 2.6, 0.04, ironM, s, -1.3, -0.85); for (let i = 0; i < 8; i++) box(g, 0.5, 0.03, 0.03, ironM, 0, -0.1 - i * 0.33, -0.85); if (open(c, r) && !(Y && zone(c, r) === 'graveyard')) { const lid = cyl(root, 0.5, 0.5, 0.05, ironM, x + dc * 0.2 + rand(-0.3, 0.3), 0.03, z + dr * 0.2 + 0.6, 20); lid.rotation.y = rand(0, 6); } }
        else for (let i = 0; i < 6; i++) { box(g, 1.8, 0.42, 0.33, stepM[i], 0, -0.21 - i * 0.42, 0.83 - i * 0.33); box(g, 1.8, 0.035, 0.06, nosing, 0, -i * 0.42, 0.97 - i * 0.33); } // each step darker than the one above, a worn metal edge on each
        if (!open(c, r)) for (const s of [-1, 1]) box(g, 0.04, 0.9, 1.8, ironM, s * 0.9, 0.45, 0); // a railing along an indoor stairwell
      } else if (ladder) { // up a ladder into a shaft
        for (const s of [-0.25, 0.25]) box(g, 0.04, WALL_H + 1.5, 0.04, ironM, s, (WALL_H + 1.5) / 2, -0.85);
        for (let i = 0; i < 12; i++) box(g, 0.5, 0.03, 0.03, ironM, 0, 0.3 + i * 0.36, -0.85);
        box(g, S, 3, S, black, 0, WALL_H + 1.5, 0).material = std(0x050505, null, 1, { side: THREE.BackSide });
      } else { // up: steps rising towards the back wall, into a dark stairwell
        for (let i = 0; i < 6; i++) box(g, 1.8, 0.3 + i * 0.3, 0.33, concrete, 0, (0.3 + i * 0.3) / 2, 0.83 - i * 0.33);
        for (const s of [-1, 1]) box(g, 0.04, 0.9, 1.9, ironM, s * 0.9, 1.3, 0, 0, -0.55);
        if (roofedAny(c, r)) box(g, S, 3, S, black, 0, WALL_H + 1.5, 0).material = std(0x050505, null, 1, { side: THREE.BackSide });
        else box(g, 1.4, 1.9, 0.05, black, 0, 2.6, -0.97); // a black doorway at the top of the outside steps
      }
    }
    // metro signs at the street entrances, exit signs over the stairs underground
    const sign = (w, h, draw, x, y, z, ry, em = 0.6, parent = sc) => { const t = SS.tex(Math.round(w * 64), Math.round(h * 64), draw); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, t, 0.7, { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: em })); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
    const metroSign = (x, w, h, name) => { x.fillStyle = '#0e2a5a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8ecf4'; x.beginPath(); x.arc(h * 0.5, h * 0.5, h * 0.36, 0, 7); x.fill(); word(x, 'M', h * 0.5, h * 0.53, h * 0.5, '#0e2a5a'); word(x, 'METRO  ' + name, w * 0.58, h * 0.53, h * 0.38, '#e8ecf4'); };
    const names = (map.names && map.names.station) || ['CENTRALEN', 'VARVET'];
    if (Y) Y.signs(sign, names, ironM);
    else {
    for (const [c, r, name] of [[21, 19, names[0]], [34, 18, names[1]]]) { const post = cyl(root, 0.05, 0.05, 3.2, ironM, (c - 1) * S, 1.6, (r + 1) * S - 0.4, 8); post.castShadow = true; for (const s of [-1, 1]) sign(1.9, 0.5, (x, w, h) => metroSign(x, w, h, name), (c - 1) * S, 3.0, (r + 1) * S - 0.4 + s * 0.02, s > 0 ? 0 : PI, 0.4); }
    for (const [c, r] of [[9, 32], [49, 32]]) sign(1.4, 0.4, (x, w, h) => { x.fillStyle = '#0a3a1a'; x.fillRect(0, 0, w, h); word(x, 'UTGÅNG  ↑', w / 2, h / 2 + 1, h * 0.55, '#d8f0d8'); }, c * S, 2.75, (r + 0.5) * S + 0.02, 0, 0.9);
    // station names along the platform wall, and the board where every train is cancelled
    for (const [c0, c1, name] of [[2, 17, names[0]], [42, 57, names[1]]]) {
      for (const c of [c0 + 2, (c0 + c1) / 2, c1 - 2]) sign(2.4, 0.55, (x, w, h) => { x.fillStyle = '#16352a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8e0c8'; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8); word(x, name, w / 2, h / 2 + 1, h * 0.55, '#e8e0c8'); }, c * S, 2.3, 38 * S + 1.03, 0, 0.15);
      sign(2.6, 1.1, (x, w, h) => { x.fillStyle = '#050505'; x.fillRect(0, 0, w, h); x.font = `bold ${h * 0.13}px monospace`; x.fillStyle = '#ffb030'; x.textAlign = 'left'; ['TÅG     MOT          ', '23:41   CENTRALEN    INSTÄLLT', '23:52   VARVET       INSTÄLLT', '00:04   NORRBACKA    INSTÄLLT', '00:15   ---          INSTÄLLT'].forEach((l, i) => x.fillText(l, 8, h * 0.18 + i * h * 0.19)); }, ((c0 + c1) / 2 + 3) * S, 2.3, 32 * S + 1.03, 0, 0.8);
    }
    // the buildings say what they were
    sign(7, 0.9, (x, w, h) => { x.fillStyle = '#0c1c1c'; x.fillRect(0, 0, w, h); word(x, 'NATTMARKS LASARETT', w / 2, h / 2 + 2, h * 0.5, '#d8e0dc'); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(w * 0.7, 0, w * 0.08, h); }, 36.5 * S, WALL_H + 1.0, 12 * S + 1.05, 0, 0.3);
    sign(1.2, 1.2, (x, w, h) => { x.fillStyle = '#ff1e1e'; x.fillRect(w * 0.36, 4, w * 0.28, h - 8); x.fillRect(4, h * 0.36, w - 8, h * 0.28); }, 33.5 * S, WALL_H + 1.0, 12 * S + 1.05, 0, 0.9);
    sign(4, 0.6, (x, w, h) => { x.fillStyle = '#1a1210'; x.fillRect(0, 0, w, h); word(x, 'AKUTMOTTAGNING', w / 2, h / 2 + 1, h * 0.5, '#e8d8c8'); }, 32 * S - 1.05, 3.6, 6 * S, -PI / 2, 0.2);
    sign(5, 0.7, (x, w, h) => { x.fillStyle = '#2a1a12'; x.fillRect(0, 0, w, h); word(x, 'NATTMARKS SKOLA', w / 2, h / 2 + 1, h * 0.5, '#e0d4bc', 0, 'Special Elite, monospace', 'normal'); }, 7 * S, 2.95, 17 * S - 1.05, PI, 0.15);
    sign(4.5, 0.8, (x, w, h) => { x.fillStyle = '#26303a'; x.fillRect(0, 0, w, h); word(x, 'NORRGODS AB  ·  LAGER 4', w / 2, h / 2 + 1, h * 0.42, '#d8d4c4'); }, 41 * S, WALL_H + 1.2, 17 * S - 1.05, PI, 0.15);
    sign(3.2, 0.6, (x, w, h) => { x.fillStyle = '#e8e4d8'; x.fillRect(0, 0, w, h); word(x, 'OPERATION', w / 2, h * 0.4, h * 0.38, '#b01010'); word(x, 'OBEHÖRIGA ÄGA EJ TILLTRÄDE', w / 2, h * 0.78, h * 0.16, '#1a1a1a'); }, 54 * S, 2.75, 7 * S - 1.04, PI, 0.1);
    sign(1.6, 0.4, (x, w, h) => { x.fillStyle = '#d8d4c8'; x.fillRect(0, 0, w, h); word(x, 'BÅRHUS', w / 2, h / 2 + 1, h * 0.6, '#1a1a1a'); }, 36 * S - 1.04, 2.5, 33 * S, -PI / 2, 0.05);
    }

    // ---------- locked doors: pay to open (swing open, or roll up) ----------
    const doorMesh = {};
    for (const d of game.doors) {
      const x = d.c * S, z = d.r * S, alongX = solid(d.c - 1, d.r) && solid(d.c + 1, d.r), zn = zone(d.c, d.r);
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = alongX ? 0 : PI / 2; sc.add(g);
      const leaves = [], kind = zn === 'ware' ? 'roll' : 'swing';
      const col = (Y && Y.doorCol(zn)) || (zn === 'school' ? std(0x4a3020, null, 0.7) : zn === 'maint' ? std(0x3a3e40, null, 0.5, { metalness: 0.6 }) : std(0x7a7e78, null, 0.5, { metalness: 0.4 }));
      box(g, S, 0.7, 0.3, std(0x2e2e2c, null, 0.9), 0, WALL_H - 0.35, 0); // lintel
      if (kind === 'roll') { const p = box(g, S, 2.5, 0.08, std(0x5a646a, SS.surf('metal', 64, 64, (x2, s) => { for (let y = 0; y < s; y += 6) { x2.fillStyle = y % 12 ? '#5a646a' : '#3e464c'; x2.fillRect(0, y, s, 6); } }), 0.6, { metalness: 0.5 }), 0, 1.25, 0); leaves.push(p); }
      else for (const s of [-1, 1]) {
        const hinge = new THREE.Group(); hinge.position.set(s * 0.98, 0, 0); g.add(hinge);
        box(hinge, 0.96, 2.45, 0.07, col, -s * 0.48, 1.225, 0);
        if (zn !== 'maint' && zn !== 'crypt') { const w = cyl(hinge, 0.14, 0.14, 0.08, std(0x0a0e12, null, 0.1, { metalness: 0.6 }), -s * 0.48, 1.6, 0, 16); w.rotation.x = PI / 2; } // round windows
        else for (let i = -3; i < 4; i++) box(hinge, 0.12, 0.25, 0.075, i % 2 ? std(0xc8a018, null, 0.6) : std(0x111111, null, 0.6), -s * 0.48 + i * 0.12, 0.25, 0); // hazard stripes
        leaves.push(hinge);
      }
      const chain = box(g, 0.5, 0.05, 0.12, ironM, 0, 1.15, 0.06, 0, 0, 0.4); const lock = box(g, 0.1, 0.12, 0.06, std(0x8a7a3a, null, 0.4, { metalness: 0.7 }), 0, 1.05, 0.1);
      const light = new THREE.Mesh(SS.geo('ndlamp', () => new THREE.SphereGeometry(0.05, 8, 6)), new THREE.MeshBasicMaterial({ color: 0xff2010 })); light.position.set(0, WALL_H - 0.85, 0.18); g.add(light);
      doorMesh[d.i] = { g, leaves, kind, chain, lock, light, t: -1 };
    }
    // footsteps: what each part of the city is floored with
    const SURF = { apt: 'wood', upper: 'wood', house: 'wood', burnt: 'wood', hidden: 'wood', hosp: 'tile', school: 'tile', station: 'tile', morgue: 'tile', sewer: 'wet', court: 'gravel', backyard: 'dirt', yard: 'stone', lot: 'stone', ware: 'stone', garage: 'stone', track: 'gravel', maint: 'stone' };
    T.surface = (c, r) => (Y && Y.surface(c, r)) || SURF[zone(c, r)] || 'stone';
    if (Y) T.ceil = (x, z) => Y.ceilH(Math.round(x / S), Math.round(z / S)); // the nave is taller than a room
    T.openDoor = (d) => { const m = doorMesh[d.i]; if (!m) return; m.t = 0; m.chain.visible = m.lock.visible = false; m.light.material.color.setHex(0x30ff60); };

    // ---------- cracked walls: shoot, stab or hit them until they give way ----------
    const secretMesh = {};
    for (const s of game.secrets) {
      const k = (Y && Y.secretKey(s.c, s.r)) || (zone(s.c, s.r) === 'maint' || zone(s.c, s.r) === 'sewer' ? 'iSewer' : 'iApt');
      const crackTex = SS.tex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); cracks(x, w, h, 9, 'rgba(0,0,0,0.85)', 1.6); cracks(x, w, h, 5, 'rgba(0,0,0,0.6)', 2.5); blot(x, w / 2, h * 0.6, 26, '0,0,0', 0.35); });
      const m = new THREE.Mesh(new THREE.BoxGeometry(S, WALL_H, S), [mat(k), mat(k), mat(k), mat(k), mat(k), mat(k)]); m.position.set(s.c * S, WALL_H / 2, s.r * S); m.receiveShadow = true; m.castShadow = true; sc.add(m);
      const overlay = new THREE.Mesh(new THREE.BoxGeometry(S + 0.02, WALL_H - 0.02, S + 0.02), new THREE.MeshStandardMaterial({ map: crackTex, transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.9 })); overlay.position.copy(m.position); sc.add(overlay);
      secretMesh[s.i] = { m, overlay, draftT: 0, k };
    }
    T.crackSecret = (s, point, normal) => { fx.dirtBurst && fx.dirtBurst(point.clone().addScaledVector(normal, 0.05), 8); const sm = secretMesh[s.i]; if (sm) sm.overlay.material.opacity = Math.min(1, 0.4 + 0.6 * (1 - Math.max(0, s.hp) / 450)); };
    T.breakSecret = (s) => {
      const sm = secretMesh[s.i]; if (!sm) return; sc.remove(sm.m); sc.remove(sm.overlay);
      const p = new V3(s.c * S, 1.2, s.r * S);
      if (fx.dirtBurst) { fx.dirtBurst(p, 40); fx.dirtBurst(p.clone().setY(0.3), 30); }
      const rubble = new THREE.Group(); for (let i = 0; i < 14; i++) box(rubble, rand(0.15, 0.4), rand(0.1, 0.25), rand(0.15, 0.4), mat(sm.k), s.c * S + rand(-0.9, 0.9), rand(0.05, 0.15), s.r * S + rand(-0.9, 0.9), rand(0, 3), rand(0, 1), rand(0, 1)); sc.add(rubble);
    };

    // ---------- environmental storytelling: notices, posters, writing, drawings ----------
    const paperTex = (lines, head, col = '#b01010') => SS.tex(128, 160, (x, w, h) => {
      x.fillStyle = '#d8d2c0'; x.fillRect(0, 0, w, h); speck(x, w, h, 500, 0.15); x.fillStyle = col; x.fillRect(0, 0, w, 26); word(x, head, w / 2, 14, 15, '#f4eee0');
      x.fillStyle = '#2a2a2a'; x.font = '9px sans-serif'; x.textAlign = 'left'; lines.forEach((l, i) => x.fillText(l, 8, 44 + i * 13));
      x.strokeStyle = 'rgba(150,20,20,0.5)'; x.lineWidth = 2; x.beginPath(); x.arc(w - 26, h - 26, 15, 0, 7); x.stroke(); blot(x, rand(10, w), rand(40, h), 10, '120,90,40', 0.3);
    });
    const PAPERS = (Y && Y.papers(paperTex)) || [
      () => paperTex(['Alla boende ska lämna', 'området omedelbart.', 'Ta med legitimation.', 'Samling: Centralen,', 'perrong 2, kl 23.00.', '', 'All residents must leave', 'the area at once.'], 'EVAKUERING'),
      () => paperTex(['Stanna inomhus.', 'Lås dörren.', 'Öppna inte för någon,', 'inte ens för familj.', '', 'Stay inside. Lock the', 'door. Open for no one.'], 'VARNING', '#7a5010'),
      () => SS.tex(128, 160, (x, w, h) => { x.fillStyle = '#e0dccc'; x.fillRect(0, 0, w, h); word(x, 'SAKNAD', w / 2, 18, 20, '#1a1a1a'); x.fillStyle = '#2a2a2a'; x.fillRect(24, 34, 80, 80); blot(x, 64, 66, 22, '200,190,170', 0.8); x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(64, 106, 34, PI, 0); x.fill(); x.font = '10px sans-serif'; x.textAlign = 'center'; x.fillText('Elin, 7 år', w / 2, 130); x.fillText('Sågs senast vid skolan', w / 2, 144); }),
      () => SS.tex(128, 160, (x, w, h) => { x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, h); x.lineWidth = 3; x.strokeStyle = '#3a5ad0'; x.strokeRect(20, 80, 40, 40); x.beginPath(); x.moveTo(16, 82); x.lineTo(40, 58); x.lineTo(64, 82); x.stroke(); x.strokeStyle = '#d03a3a'; for (const px of [80, 96]) { x.beginPath(); x.arc(px, 96, 6, 0, 7); x.moveTo(px, 102); x.lineTo(px, 122); x.stroke(); } x.fillStyle = '#0a0a0a'; x.fillRect(108, 40, 10, 84); x.beginPath(); x.arc(113, 36, 8, 0, 7); x.fill(); x.strokeStyle = '#0a0a0a'; x.beginPath(); x.moveTo(108, 60); x.lineTo(92, 96); x.stroke(); word(x, 'MIN FAMILJ', w / 2, 20, 14, '#3a8a3a', -0.05, 'Special Elite, monospace', 'normal'); }), // a child's drawing: the family, and a tall black figure holding hands with them
    ];
    const GRAFFITI = (Y && Y.GRAFFITI) || ['VI VÄNTADE PÅ TÅGET', 'TITTA INTE PÅ DEM', 'DE ÄR I VÄGGARNA', 'IT WAS NEVER A SICKNESS', 'NO ONE IS COMING', 'HAN STÅR I KORRIDOREN', 'RÄKNA INTE DAGARNA', 'WHO TURNED OFF THE LIGHTS'];
    const writeTex = (t) => SS.tex(512, 96, (x, w, h) => { x.clearRect(0, 0, w, h); word(x, t, w / 2, h / 2, 40, pick(['rgba(120,6,6,0.85)', 'rgba(10,10,10,0.85)', 'rgba(220,210,190,0.7)']), rand(-0.05, 0.05), 'Special Elite, monospace', 'normal'); });
    const deco = new THREE.Group(), decoMat = new Map(), dmat = (t) => decoMat.get(t) || decoMat.set(t, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })).get(t);
    const onFace = (f, w, h, y, texture, alongOff = rand(-0.4, 0.4)) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dmat(texture)); m.position.set(f.c * S + f.dc * (S / 2 + 0.015) + -f.dr * alongOff, y, f.r * S + f.dr * (S / 2 + 0.015) + f.dc * alongOff); m.rotation.y = Math.atan2(f.dc, f.dr); m.rotation.z = rand(-0.06, 0.06); deco.add(m); return m; };
    const paperCache = PAPERS.map((p) => p());
    for (let i = 0; i < 26 && posters.length; i++) { const f = posters.splice(Math.floor(Math.random() * posters.length), 1)[0]; onFace(f, 0.5, 0.62, rand(1.3, 1.8), pick(paperCache)); if (Math.random() < 0.4) onFace(f, 0.5, 0.62, rand(1.2, 1.9), pick(paperCache), rand(-0.6, 0.6)); }
    for (let i = 0; i < 8 && posters.length; i++) { const f = posters.splice(Math.floor(Math.random() * posters.length), 1)[0]; onFace(f, 2.0, 0.4, rand(1.4, 2.2), writeTex(pick(GRAFFITI)), 0); }
    for (let i = 0; i < 14 && inside.length; i++) { const f = inside.splice(Math.floor(Math.random() * inside.length), 1)[0]; if (f.z === 'school' || f.z === 'apt' || f.z === 'upper') onFace(f, 0.5, 0.62, rand(1.0, 1.6), paperCache[3]); else onFace(f, 2.0, 0.4, rand(1.3, 2.1), writeTex(pick(GRAFFITI)), 0); }
    // the room that shouldn't exist: photographs of every flat in the block, candles, a chair facing the wall
    const photoM = new THREE.MeshStandardMaterial({ roughness: 0.8 }), photo = photoM.map = SS.tex(32, 40, (x, w, h) => { x.fillStyle = '#e8e4d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a3630'; x.fillRect(3, 3, w - 6, h - 12); blot(x, w / 2, h * 0.38, 7, '200,190,170', 0.6); x.fillStyle = '#7a0000'; if (Math.random() < 0.5) { x.fillRect(5, 8, w - 10, 2); x.fillRect(5, 14, w - 10, 2); } });
    for (const [c0, r0, c1, r1] of Y ? [] : [[18, 2, 19, 3]]) {
      for (let i = 0; i < 34; i++) { const wallN = Math.random() < 0.5, x = rand(c0 * S - 0.9, c1 * S + 0.9), z = wallN ? r0 * S - 0.98 : rand(r0 * S - 0.9, r1 * S + 0.9); const m = new THREE.Mesh(SS.geo('nphoto', () => new THREE.PlaneGeometry(0.16, 0.2)), photoM); if (wallN) m.position.set(x, rand(1.0, 2.4), z); else { m.position.set(c1 * S + 0.98, rand(1.0, 2.4), z); m.rotation.y = -PI / 2; } m.rotation.z = rand(-0.3, 0.3); deco.add(m); }
      const ch = grp(c0 * S + 0.6, r0 * S - 0.3, PI); box(ch, 0.42, 0.04, 0.42, PM.woodPale, 0, 0.45, 0); box(ch, 0.42, 0.45, 0.04, PM.woodPale, 0, 0.68, -0.2); for (const [p, q] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(ch, 0.03, 0.45, 0.03, PM.woodPale, p, 0.22, q);
    }
    const candles = [];
    for (const [cx, cz, n] of (Y && Y.candleSpots) || [[19 * S, 3 * S, 9], [37 * S, 41.5 * S, 7]]) for (let i = 0; i < n; i++) { const x = cx + rand(-0.8, 0.8), z = cz + rand(-0.6, 0.6), h = rand(0.08, 0.22); cyl(root, 0.025, 0.028, h, PM.cream, x, h / 2, z, 8); const f = new THREE.Mesh(SS.geo('nflame', () => new THREE.ConeGeometry(0.018, 0.06, 6).translate(0, 0.03, 0)), new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); f.position.set(x, h, z); sc.add(f); candles.push(f); }
    // balconies on the apartment blocks: a slab and a rusty railing, some with junk left on them
    const balc = new THREE.Group(), slab = std(0x55534c, null, 0.9), bar = std(0x2a2a2a, null, 0.6, { metalness: 0.5 });
    for (const b of balconies.slice(0, mobile ? 30 : 70)) {
      const floors = Math.floor((b.h - WALL_H) / 3);
      for (let k = 0; k < floors; k++) {
        if (Math.random() < 0.35) continue;
        const g = new THREE.Group(); g.position.set(b.c * S + b.dc * (S / 2 + 0.45), WALL_H + k * 3, b.r * S + b.dr * (S / 2 + 0.45)); g.rotation.y = Math.atan2(b.dc, b.dr); balc.add(g);
        box(g, 1.7, 0.14, 0.9, slab, 0, 0.07, 0); box(g, 1.7, 0.04, 0.04, bar, 0, 1.0, 0.43); for (const s of [-1, 1]) box(g, 0.04, 0.04, 0.9, bar, s * 0.83, 1.0, 0); for (let i = 0; i < 9; i++) box(g, 0.02, 0.9, 0.02, bar, -0.8 + i * 0.2, 0.55, 0.43);
        if (Math.random() < 0.3) box(g, 0.5, 0.6, 0.4, PM.crate, rand(-0.5, 0.5), 0.44, -0.1);
        if (Y) Y.balcony(g);
      }
    }
    if (Y) Y.dress();
    SS.mergeStatic(balc, sc); SS.mergeStatic(deco, sc);
    SS.mergeStatic(root, sc);

    // ---------- lights: a few lamps get a real light (the ones nearest you), the rest just glow or are dead ----------
    // regions (connected parts of the map, not counting stairs) so a lamp behind a wall or under the street doesn't light your room
    const region = new Int16Array(rows * cols).fill(-1); let nReg = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (region[r * cols + c] >= 0 || isWall(c, r) || och(c, r) === '#') continue;
      const st = [[c, r]]; region[r * cols + c] = nReg;
      while (st.length) { const [a, b] = st.pop(); for (const [dc, dr] of DIR4) { const na = a + dc, nb = b + dr; if (na < 0 || nb < 0 || na >= cols || nb >= rows || region[nb * cols + na] >= 0 || isWall(na, nb) || och(na, nb) === '#') continue; region[nb * cols + na] = nReg; st.push([na, nb]); } }
      nReg++;
    }
    const regAt = (x, z) => { const c = Math.round(x / S), r = Math.round(z / S); return r >= 0 && c >= 0 && r < rows && c < cols ? region[r * cols + c] : -1; };
    const surface = regAt(game.start.c * S, game.start.r * S);
    const lamps = [], bulbM = (col) => new THREE.MeshBasicMaterial({ color: col }), fixtures = new THREE.Group(); // fittings merge into one mesh; each bulb stays its own (it flickers)
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (och(c, r) !== 'L') continue;
      const x = c * S, z = r * S, zn = zone(c, r), inside2 = roofedAny(c, r), g = new THREE.Group(); g.position.set(x, 0, z); fixtures.add(g);
      let kind = 'bulb', col = 0xffb060, by = WALL_H - 0.9, dist = 9, base = 1.4;
      const wall = DIR4.find(([dc, dr]) => solid(c + dc, r + dr)), yl = Y && Y.lamp(c, r, zn, g, inside2, wall);
      if (yl) ({ kind, col, by, dist, base } = yl);
      else if (!inside2) {
        if (zn === 'yard') { kind = 'flood'; col = 0xdce6ff; dist = 16; base = 2.2; for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2, l = box(g, 0.04, 4.4, 0.04, ironM, Math.cos(a) * 0.3, 2.1, Math.sin(a) * 0.3); l.rotation.set(Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08); } box(g, 0.7, 0.45, 0.3, ironM, 0, 4.3, 0, 0, 0.4); by = 4.2; }
        else if (game.floorType(c, r) === '=') { kind = 'sodium'; col = 0xffa050; dist = 15; base = 1.9; by = 6.2; // hung on a wire across the street, between the facades
          const ew = game.floorType(c - 1, r) === '=' && game.floorType(c + 1, r) === '='; // an east-west street: the wire runs north-south
          const wire = box(g, ew ? 0.02 : 18, 0.02, ew ? 18 : 0.02, ironM, 0, 6.6, 0); wire.castShadow = false;
          box(g, 0.5, 0.2, 0.5, ironM, 0, 6.4, 0); cyl(g, 0.01, 0.01, 0.3, ironM, 0, 6.55, 0, 4);
        } else if (wall) { kind = c === 14 && !Y ? 'alarm' : 'wall'; col = kind === 'alarm' ? 0xff2010 : 0xffb060; dist = 9; base = kind === 'alarm' ? 2.0 : 1.4; by = 2.6; // a lantern on a wall bracket (a red emergency light in the alley)
          const [dc, dr] = wall; box(g, 0.08, 0.08, 0.5, ironM, dc * 0.7, 2.75, dr * 0.7).rotation.y = Math.atan2(dc, dr); g.userData.off = [dc * 0.55, dr * 0.55];
        } else { kind = 'sodium'; col = 0xffa050; dist = 13; base = 1.7; cyl(g, 0.07, 0.11, 3.8, ironM, 0, 1.9, 0, 8); box(g, 0.34, 0.5, 0.34, ironM, 0, 4.0, 0); by = 3.85; } // an old iron lamp post
      } else if ('hosp school garage ware station maint morgue'.includes(zn)) { kind = 'tube'; col = zn === 'morgue' ? 0xc8ffd8 : 0xd8e4ff; dist = 10; base = 1.5; by = WALL_H - 0.5; box(g, 1.3, 0.07, 0.22, std(0x5a5c58, null, 0.6, { metalness: 0.4 }), 0, WALL_H - 0.42, 0); }
      else if (zn === 'track') { kind = 'signal'; col = 0xff2010; dist = 7; base = 1.2; by = 2.2; }
      else if (zn === 'hidden') { kind = 'candle'; col = 0xffa040; dist = 6; base = 1.1; by = 0.4; }
      else if (zn === 'sewer') { kind = 'cage'; col = 0xffc060; dist = 8; base = 1.3; by = WALL_H - 0.4; }
      else { cyl(g, 0.006, 0.006, 0.8, PM.plastic, 0, WALL_H - 0.4, 0, 4); const sh = new THREE.Mesh(SS.geo('nshade', () => new THREE.ConeGeometry(0.22, 0.16, 12, 1, true)), std(0x3a2a1a, null, 0.6, { side: THREE.DoubleSide })); sh.position.y = WALL_H - 0.85; g.add(sh); }
      const off = g.userData.off || [0, 0];
      const bulb = new THREE.Mesh(kind === 'tube' ? SS.geo('ntube', () => new THREE.CylinderGeometry(0.035, 0.035, 1.2, 8).rotateZ(PI / 2)) : SS.geo('nbulb', () => new THREE.SphereGeometry(0.08, 10, 8)), bulbM(col));
      bulb.position.set(off[0], by, off[1]); if (kind === 'tube') g.rotation.y = Math.random() < 0.5 ? 0 : PI / 2; if (kind === 'signal') { const w = DIR4.find(([dc, dr]) => solid(c + dc, r + dr)) || [0, -1]; bulb.position.set(w[0] * 0.9, by, w[1] * 0.9); }
      g.add(bulb);
      const dead = kind !== 'alarm' && kind !== 'signal' && kind !== 'candle' && Math.random() < (kind === 'tube' ? 0.15 : 0.28); // many of the lights are dead
      if (dead) bulb.material.color.setHex(0x1a1a18);
      g.updateMatrixWorld(true); bulb.castShadow = false;
      lamps.push({ pos: new V3().setFromMatrixPosition(bulb.matrixWorld), col, kind, dist, base, bulb, dead, reg: regAt(x, z), ph: rand(0, 10), off: 0, k: 1 });
      sc.attach(bulb);
    }
    SS.mergeStatic(fixtures, sc);
    if (Y) Y.lamps(lamps, regAt);
    T.lamps = lamps; // (js/ambience.js puts moths round them)
    const lm = SS.settings().lampsMax, NL = Math.max(4, Math.min(12, lm && lm !== 'auto' ? +lm : SS.qual().lamps || 8));
    const pool = []; for (let i = 0; i < NL; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.8); sc.add(l); pool.push({ l, lamp: null }); }
    const moon = Y ? new THREE.DirectionalLight(0x8a9ac0, 0.16) : new THREE.DirectionalLight(0x7a88b0, 0.12); moon.position.set(W / 2 - 40, 60, -40); moon.target.position.set(W / 2, 0, D / 3); sc.add(moon, moon.target);
    // the sky: low cloud lit from below by nothing, a dead skyline
    const skyTex = Y ? Y.skyTex() : SS.tex(16, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#020203'); g.addColorStop(0.45, '#08090c'); g.addColorStop(0.5, '#101218'); g.addColorStop(0.56, '#08090c'); g.addColorStop(1, '#030304'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })); sky.position.set(W / 2, 0, D / 2); sky.renderOrder = -10; sc.add(sky);
    const far = []; for (let i = 0; i < 50; i++) { const a = rand(0, PI * 2), rr = rand(170, 260); far.push(new THREE.Matrix4().compose(new V3(W / 2 + Math.cos(a) * rr, 0, D / 2 + Math.sin(a) * rr), new THREE.Quaternion(), new V3(rand(14, 34), rand(30, 90), rand(14, 34)))); }
    game.instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x060709, fog: false }), far, false);

    // ---------- dust drifting through the dark ----------
    const DN = mobile ? 160 : 380, dp = new Float32Array(DN * 3), dv = new Float32Array(DN * 3);
    const dustAt = (i, cam) => { dp[i * 3] = cam.x + rand(-10, 10); dp[i * 3 + 1] = rand(0, 4); dp[i * 3 + 2] = cam.z + rand(-10, 10); dv[i * 3] = rand(-0.05, 0.05); dv[i * 3 + 1] = rand(-0.03, 0.03); dv[i * 3 + 2] = rand(-0.05, 0.05); };
    for (let i = 0; i < DN; i++) dustAt(i, game.camera.position);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3).setUsage(THREE.DynamicDrawUsage));
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x8a8a8a, size: 0.025, transparent: true, opacity: 0.5, depthWrite: false })); dust.frustumCulled = false; sc.add(dust);

    // ---------- figures: the one at the end of the corridor, faces in windows, someone far down the street ----------
    const shade = new THREE.MeshBasicMaterial({ color: 0x010101 });
    const figure = (tall = 1) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(SS.geo('nfBody', () => new THREE.CylinderGeometry(0.19, 0.15, 0.95, 8)), shade); body.position.set(0, 1.2, 0); g.add(body);
      const head = new THREE.Mesh(SS.geo('nfHead', () => new THREE.SphereGeometry(0.12, 8, 6)), shade); head.position.set(0, 1.8, 0.02); g.add(head);
      for (const s of [-1, 1]) { const arm = new THREE.Mesh(SS.geo('nfArm', () => new THREE.CylinderGeometry(0.04, 0.035, 0.85, 6).translate(0, -0.42, 0)), shade); arm.position.set(s * 0.22, 1.6, 0); arm.rotation.z = s * 0.05; g.add(arm); const leg = new THREE.Mesh(SS.geo('nfLeg', () => new THREE.CylinderGeometry(0.065, 0.05, 0.8, 6).translate(0, -0.4, 0)), shade); leg.position.set(s * 0.09, 0.8, 0); g.add(leg); }
      g.scale.set(1, tall, 1); g.visible = false; sc.add(g); return g;
    };
    const hall = figure(1.12); let hallT = rand(18, 30), hallLife = 0, lit = 0;
    const street = figure(); let streetT = rand(25, 45), streetLife = 0;
    const winTex = Y ? Y.winTex() : SS.tex(64, 96, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,160,90,0.5)'); g.addColorStop(1, 'rgba(255,110,50,0.85)'); x.fillStyle = g; x.fillRect(4, 4, w - 8, h - 8); x.fillStyle = '#000'; x.beginPath(); x.arc(w / 2, h * 0.36, 9, 0, 7); x.fill(); x.beginPath(); x.moveTo(w / 2 - 20, h); x.quadraticCurveTo(w / 2 - 18, h * 0.5, w / 2, h * 0.48); x.quadraticCurveTo(w / 2 + 18, h * 0.5, w / 2 + 20, h); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 5; x.strokeRect(2, 2, w - 4, h - 4); });
    const watchers = [];
    for (let i = 0; i < 9 && watchSpots.length; i++) {
      const s = watchSpots.splice(Math.floor(Math.random() * watchSpots.length), 1)[0], k = Math.floor(rand(0, Math.min(3, (s.h - WALL_H) / 3)));
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.15), new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0, depthWrite: false }));
      m.position.set(s.c * S + s.dc * (S / 2 + 0.03), WALL_H + k * 3 + 1.5, s.r * S + s.dr * (S / 2 + 0.03)); m.rotation.y = Math.atan2(s.dc, s.dr); m.visible = false; sc.add(m); watchers.push({ m, t: rand(8, 45), on: 0 });
    }

    // ---------- sound: almost nothing. wind between the blocks, a hum under the street, a TV hissing in an empty flat ----------
    const A = SS.Audio, audio = {};
    if (A.ctx) {
      const c = A.ctx, loop = (rate, type, f, q, gain) => { const s = c.createBufferSource(); s.buffer = A.nb; s.loop = true; s.playbackRate.value = rate; const bq = c.createBiquadFilter(); bq.type = type; bq.frequency.value = f; bq.Q.value = q; const g = c.createGain(); g.gain.value = 0.0001; s.connect(bq); bq.connect(g); g.connect(A.master); s.start(); return { s, g, f: bq }; };
      audio.wind = loop(0.5, 'bandpass', 320, 0.6); audio.hum = loop(0.3, 'lowpass', 90, 0.7); audio.tv = loop(1, 'highpass', 3000, 0.5);
      if (Y) Y.audio(audio, loop);
    }
    T.dispose = () => { try { for (const k in audio) { audio[k].g.gain.setTargetAtTime(0.0001, A.ctx.currentTime, 0.2); audio[k].s.stop(A.ctx.currentTime + 1); } } catch (e) { /* already stopped */ } };
    const here = (r) => { // somewhere 10-30 m from you, in a given kind of place
      const p = game.camera.position;
      for (let k = 0; k < 40; k++) { const t = pick(game.floors); if (!t || !r.includes(zone(t.c, t.r))) continue; const d = Math.hypot(t.c * S - p.x, t.r * S - p.z); if (d > 10 && d < 30) return { x: t.c * S, y: 1.6, z: t.r * S }; }
      return null;
    };
    let phone = null;

    // ---------- every frame ----------
    let clock = 0, lampT = 0, tvT = 0, oneT = rand(6, 12), fogK = 0;
    T.update = (dt) => {
      clock += dt;
      const cam = game.camera.position, who = game.spec && game.remotes[game.spec.id] ? game.remotes[game.spec.id].pos : game.player.pos;
      const reg = regAt(who.x, who.z), zHere = zone(Math.round(who.x / S), Math.round(who.z / S)), under = 'station track sewer maint morgue crypt'.includes(zHere), indoors = game.isRoofed(who.x, who.z);
      // fog closes in below the street
      fogK += ((under ? 1 : 0) - fogK) * Math.min(1, dt * 1.5);
      if (Y) Y.fog(fogK); else { sc.fog.far = 26 - fogK * 6; sc.fog.color.setRGB(0.031 - fogK * 0.012, 0.035 - fogK * 0.014, 0.047 - fogK * 0.02); }
      sc.background.copy(sc.fog.color);
      T.amb = 1 - fogK * 0.3 - (indoors && !under ? 0.15 : 0);
      // lamps: flicker, and hand the real lights to the nearest ones in your part of the map
      for (const L of lamps) {
        if (L.drive) { L.k = L.drive(); L.bulb.visible = L.k > 0.2; continue; } // Christmas lights run on their own circuits
        if (L.dead) { L.k = 0; continue; }
        L.ph += dt;
        if (L.kind === 'alarm' || L.kind === 'signal') { const s = Math.max(0, Math.sin(L.ph * (L.kind === 'alarm' ? 2.4 : 1.2))); L.k = L.kind === 'signal' ? 0.6 + 0.4 * s : 0.08 + 0.92 * s * s; }
        else if (L.kind === 'candle') L.k = 0.8 + Math.random() * 0.2;
        else if (L.kind === 'tube') { if (L.off > 0) { L.off -= dt; L.k = Math.random() < 0.3 ? 0.6 : 0.03; } else { L.k = 1; if (Math.random() < dt * 0.15) L.off = rand(0.1, 1.4); } }
        else { if (L.off > 0) { L.off -= dt; L.k = 0.03; } else { L.k = 0.85 + Math.sin(L.ph * 13) * Math.sin(L.ph * 4.3) * 0.12; if (Math.random() < dt * 0.05) L.off = rand(0.2, 3); } }
        L.bulb.visible = L.k > 0.2;
      }
      lampT -= dt;
      if (lampT <= 0) {
        lampT = 0.25;
        const ranked = lamps.filter((L) => !L.dead).map((L) => [L, Math.hypot(L.pos.x - cam.x, L.pos.z - cam.z) + (L.reg === reg ? 0 : 40)]).sort((a, b) => a[1] - b[1]).slice(0, NL).map((x) => x[0]);
        for (const P of pool) if (P.lamp && !ranked.includes(P.lamp)) P.lamp = null;
        for (const L of ranked) if (!pool.some((P) => P.lamp === L)) { const P = pool.find((p) => !p.lamp); if (P) { P.lamp = L; P.l.position.copy(L.pos); P.l.color.setHex(L.col); P.l.distance = L.dist; } }
      }
      for (const P of pool) P.l.intensity = P.lamp ? P.lamp.base * P.lamp.k : 0;
      for (const f of candles) f.scale.set(1, 0.8 + Math.random() * 0.5, 1);
      // the doors
      for (const i in doorMesh) {
        const m = doorMesh[i]; if (m.t < 0 || m.t > 2) continue; m.t += dt; const k = Math.min(1, m.t / (m.kind === 'roll' ? 1.6 : 0.9)), e = 1 - Math.pow(1 - k, 3);
        if (m.kind === 'roll') { m.leaves[0].scale.y = Math.max(0.05, 1 - e * 0.95); m.leaves[0].position.y = 1.25 + e * 1.2; } else m.leaves.forEach((h, j) => { h.rotation.y = (j ? -1 : 1) * e * 1.75; });
      }
      // static on every TV, and its hiss when you are near one
      tvT -= dt; if (tvT <= 0) { tvT = 0.07; noiseTV(); }
      if (audio.tv) {
        let nd = 99; for (const p of tvs) nd = Math.min(nd, Math.hypot(p.x - cam.x, p.z - cam.z));
        const amb = SS.settings().ambience, t = A.ctx.currentTime;
        audio.tv.g.gain.setTargetAtTime(Math.max(0.0001, 0.022 * amb * Math.max(0, 1 - nd / 6)), t, 0.2);
        audio.wind.g.gain.setTargetAtTime(Math.max(0.0001, (under ? 0 : indoors ? 0.006 : 0.014) * amb * (0.7 + Math.sin(clock * 0.13) * 0.3)), t, 0.6);
        audio.hum.g.gain.setTargetAtTime(Math.max(0.0001, (under ? 0.05 : 0.008) * amb), t, 0.6);
      }
      // dust
      for (let i = 0; i < DN; i++) {
        dp[i * 3] += dv[i * 3] * dt; dp[i * 3 + 1] += dv[i * 3 + 1] * dt; dp[i * 3 + 2] += dv[i * 3 + 2] * dt;
        if (Math.abs(dp[i * 3] - cam.x) > 10 || Math.abs(dp[i * 3 + 2] - cam.z) > 10 || dp[i * 3 + 1] < 0 || dp[i * 3 + 1] > 4) dustAt(i, cam);
      }
      dg.attributes.position.needsUpdate = true;
      // a phone rings in an empty flat; it stops when you get close
      if (phone) {
        phone.t -= dt;
        if (Math.hypot(phone.p.x - cam.x, phone.p.z - cam.z) < 3.5) { A.clink(0, 0.06, A.bus(phone.p, 0.6), 1600, 0.03, [1, 2.3]); phone = null; } // a click (someone picked up), then nothing
        else if (phone.t <= 0) { if (phone.n-- <= 0) phone = null; else { phone.t = 3; A.phone(phone.p); } }
      }
      // now and then, something far away
      oneT -= dt;
      if (oneT <= 0) {
        oneT = rand(7, 17);
        let r = Math.random();
        if (Y && !under) r = Y.event(r, indoors, zHere, here) ? -1 : Math.random();
        if (r < 0) { /* the town had its say */ }
        else if (under) { if (r < 0.3) A.trainRumble(); else if (r < 0.6) { const p = here(['station', 'track', 'sewer', 'maint']); if (p) A.drip(p); } else if (r < 0.8) { const p = here(['station', 'track', 'sewer', 'maint', 'morgue']); if (p) A.clank(0.4, p); } else { const p = here(['station', 'track', 'sewer']); if (p) A.whisper(0.2, p); } }
        else if (r < 0.22 && !phone) { const p = here(['apt', 'upper', 'house']); if (p) phone = { p, t: 0, n: Math.floor(rand(3, 7)) }; }
        else if (r < 0.45) { const p = here(['street', 'lane', 'court', 'plaza', 'backyard', 'apt', 'upper']); if (p) A.slam(0.5, p); }
        else if (r < 0.6 && indoors && 'apt upper house'.includes(zHere)) A.stepsAbove();
        else if (r < 0.75) { const p = here(['street', 'yard', 'lot', 'ware', 'garage']); if (p) A.clank(0.35, p); }
        else if (r < 0.85) A.howl();
        else A.scream();
      }
      // the one at the end of the corridor: stands there when you look down a long hall, gone when you come closer or shine a light on it
      const fwd = new V3(); game.camera.getWorldDirection(fwd);
      if (!hall.visible) {
        hallT -= dt;
        if (hallT <= 0 && !game.over) {
          hallT = 2;
          const pc = Math.round(who.x / S), pr = Math.round(who.z / S);
          for (const [c0, r0, c1, r1] of map.corridors || []) {
            const along = r0 === r1; if (along ? pr !== r0 || pc < c0 || pc > c1 : pc !== c0 || pr < r0 || pr > r1) continue;
            const dirS = along ? Math.sign(fwd.x) : Math.sign(fwd.z); if (Math.abs(along ? fwd.x : fwd.z) < 0.8) continue;
            for (let d = 11; d >= 6; d--) { // as far down the hall as the eye reaches
              const tc = along ? pc + dirS * d : pc, tr = along ? pr : pr + dirS * d; if (tc < c0 || tc > c1 || tr < r0 || tr > r1) continue;
              const x = tc * S, z = tr * S; if (!game.walk(tc, tr) || !game.clearLine(who.x, who.z, x, z)) continue;
              hall.position.set(x, 0, z); hall.rotation.y = Math.atan2(who.x - x, who.z - z); hall.visible = true; hallLife = rand(2.5, 4.5); lit = 0; hallT = rand(35, 70);
              A.presence(0.25, { x, y: 1.6, z }); break;
            }
            if (hall.visible) break;
          }
        }
      } else {
        hallLife -= dt; const toX = hall.position.x - cam.x, toZ = hall.position.z - cam.z, dd = Math.hypot(toX, toZ);
        if (fwd.x * toX / dd + fwd.z * toZ / dd > 0.985 && dd < 22) lit += dt; // the flashlight is on it
        hall.rotation.y = Math.atan2(cam.x - hall.position.x, cam.z - hall.position.z);
        if (hallLife <= 0 || dd < 9 || lit > 0.5) hall.visible = false;
      }
      // someone far down the main street, standing in the fog
      streetT -= dt;
      if (!street.visible && streetT <= 0 && !under) {
        streetT = rand(30, 60);
        for (const [x, z] of [[-14, 29], [W + 12, 29], [59, -14]]) { const d = Math.hypot(x - cam.x, z - cam.z); if (d > 18 && d < 40) { street.position.set(x + rand(-2, 2), 0, z + rand(-2, 2)); street.visible = true; streetLife = rand(4, 8); break; } }
      } else if (street.visible) { streetLife -= dt; street.rotation.y = Math.atan2(cam.x - street.position.x, cam.z - street.position.z); if (streetLife <= 0 || Math.hypot(street.position.x - cam.x, street.position.z - cam.z) < 14) street.visible = false; }
      for (const w of watchers) { // a silhouette in a lit window, then darkness again
        w.t -= dt;
        if (w.on > 0) { w.on -= dt; w.m.material.opacity = Math.min(1, w.on, 4.5 - w.on) * 0.9; if (w.on <= 0) { w.m.visible = false; w.t = rand(18, 50); } }
        else if (w.t <= 0 && !under) { w.on = rand(3, 6); w.m.visible = true; }
      }
      // a cold draft whistles through the cracked walls
      for (const s of game.secrets) { if (s.broken) continue; const sm = secretMesh[s.i]; sm.draftT -= dt; const d = Math.hypot(s.c * S - cam.x, s.r * S - cam.z); if (sm.draftT <= 0 && d < 9) { sm.draftT = rand(4, 8); A.draft(Math.max(0.1, 1 - d / 9), { x: s.c * S, y: 1.4, z: s.r * S }); } }
      if (Y) Y.update(dt, cam, under, indoors, zHere);
    };
    return T;
  };

  // ======================= sounds of the city =======================
  Object.assign(SS.Audio, {
    stairs(up, ladder) { // footsteps on concrete steps (or hands and boots on the rungs of a ladder), going up or down
      if (!this.ctx) return; const out = this.bus(0, 0.25);
      for (let i = 0; i < 4; i++) {
        const d = i * 0.11;
        if (ladder) { this.clink(d, 0.07, out, rand(900, 1200), 0.1, [1, 2.6, 4.3]); this.thump(d, 0.12, out, 160); }
        else { this.thump(d, 0.2, out, up ? 110 + i * 8 : 140 - i * 8); this.burst(d, 0.03, 0.1, out, { type: 'bandpass', f0: up ? 1900 + i * 150 : 2400 - i * 150, q: 1.2, atk: 0.001 }); }
      }
    },
    doorOpen(v = 1, pos) { // the chain drops, the latch clunks, the hinges groan
      if (!this.ctx) return; const out = this.bus(pos, 0.5);
      for (let i = 0; i < 6; i++) this.clink(i * rand(0.03, 0.05), rand(0.06, 0.12) * v, out, rand(1800, 3200), 0.07, [1, 2.4, 4.1]);
      this.clink(0.25, 0.3 * v, out, 1100, 0.12, [1, 2.7, 4.6]); this.thump(0.25, 0.45 * v, out, 90);
      this.creak(0.35, 0.25 * v, out); this.creak(0.75, 0.18 * v, out);
      this.burst(0.3, 0.9, 0.06 * v, out, { color: 'pink', type: 'bandpass', f0: 700, f1: 380, q: 3, atk: 0.1 });
    },
    crumble(v = 1, pos) { // a wall gives way: bricks and plaster coming down
      if (!this.ctx) return; const out = this.bus(pos, 0.5);
      this.burst(0, 1.2, 0.5 * v, out, { color: 'brown', type: 'lowpass', f0: 600, f1: 120, q: 0.7, atk: 0.003 }); this.sub(0, 60, 30, 0.8, 0.45 * v, out);
      for (let i = 0; i < 16; i++) { const d = rand(0.03, 1.1); this.burst(d, rand(0.03, 0.07), rand(0.15, 0.35) * v, out, { color: 'pink', type: 'bandpass', f0: rand(500, 2200), q: 2, atk: 0.001 }); if (Math.random() < 0.4) this.thump(d, 0.15 * v, out, rand(100, 180)); }
    },
    phone(pos) { // an old telephone bell: the clapper rattling between two small bells
      if (!this.ctx) return; const out = this.bus(pos, 0.7), v = 0.05 * SS.settings().ambience * this.farVol(pos, 4, 35);
      for (const d of [0, 0.5]) for (let i = 0; i < 9; i++) this.clink(d + i * 0.042, v, out, i % 2 ? 1460 : 1180, 0.16, [1, 2.76, 5.4]);
    },
    slam(v, pos) { if (!this.ctx) return; const out = this.bus(pos, 0.8), a = SS.settings().ambience * this.farVol(pos); this.thump(0, 0.3 * v * a, out, 75); this.burst(0, 0.3, 0.22 * v * a, out, { color: 'brown', type: 'lowpass', f0: 500, f1: 150, q: 0.8, atk: 0.001 }); this.clink(0.01, 0.04 * v * a, out, 900, 0.2, [1, 2.4]); }, // a door slammed somewhere
    clank(v, pos) { if (!this.ctx) return; const out = this.bus(pos, 0.8), a = SS.settings().ambience * this.farVol(pos); this.clink(0, 0.06 * v * a, out, rand(380, 520), 1.4, [1, 1.47, 2.09, 2.9]); this.burst(0, 0.05, 0.18 * v * a, out, { type: 'bandpass', f0: 1800, q: 3, atk: 0.0005 }); }, // metal struck far away
    drip(pos) { if (!this.ctx) return; const out = this.bus(pos, 0.6); this.bubble(rand(1100, 1900), 0, 0.05 * SS.settings().ambience, out); },
    howl() { if (!this.ctx) return; const out = this.bus({ x: this.lis.x + rand(-120, 120), y: 10, z: this.lis.z + rand(-120, 120) }, 0.95), a = SS.settings().ambience; this.vox(0, 2.4, 0.05 * a, out, { f0: 420, curve: [[0.35, 470], [1, 300]], form: [[400, 800, 2600], [350, 700, 2400]], bw: [100, 130, 200], breath: 0.5, atk: 0.4, rel: 1.4, bright: 3000, vib: [5, 0.03] }); }, // a dog, or something like one
    stepsAbove() { if (!this.ctx) return; const out = this.bus(0, 0.6), a = SS.settings().ambience, lp = this.filter('lowpass', 380, 0.7); lp.connect(out); for (let i = 0, d = 0; i < 5; i++, d += rand(0.45, 0.6)) { this.thump(d, 0.22 * a, lp, 70); this.burst(d, 0.08, 0.06 * a, lp, { color: 'brown', type: 'lowpass', f0: 300, q: 0.8, atk: 0.002 }); } }, // someone walking on the floor above
    trainRumble() { // a train that never arrives, somewhere down the tunnel
      if (!this.ctx) return; const a = SS.settings().ambience, out = this.bus(0, 0.5);
      this.burst(0, 9, 0.16 * a, out, { color: 'brown', type: 'lowpass', f0: 140, f1: 220, q: 0.8, atk: 4, rate: 0.5 });
      this.burst(1.5, 6, 0.03 * a, out, { color: 'pink', type: 'bandpass', f0: 600, q: 1.5, atk: 2.5 });
      this.burst(3.5, 1.6, 0.012 * a, this.bus(0, 0.6), { type: 'bandpass', f0: 2600, f1: 2200, q: 18, atk: 0.4 }); // the faint screech of wheels
    },
    presence(v, pos) { if (!this.ctx) return; const out = this.bus(pos, 0.6), a = SS.settings().ambience; this.sub(0, 55, 52, 2.2, 0.08 * v * a, out, { atk: 0.6 }); this.burst(0.2, 1.6, 0.03 * v * a, out, { color: 'pink', type: 'bandpass', f0: 900, f1: 400, q: 2, atk: 0.5 }); },
    draft(v, pos) { if (!this.ctx) return; const out = this.bus(pos, 0.5), a = SS.settings().ambience; this.burst(0, 1.8, 0.18 * v * a, out, { type: 'bandpass', f0: 780, f1: 840, q: 22, atk: 0.6 }); this.burst(0, 1.6, 0.07 * v * a, out, { color: 'pink', type: 'bandpass', f0: 2400, f1: 1800, q: 3, atk: 0.5 }); }, // wind whistling through a crack
  });
})(window.SS);
