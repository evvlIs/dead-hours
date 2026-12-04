// DEAD HOURS — Kaltenberg: an original small town on Christmas Eve, dressed on top of the Nattmark city builder.
// The whole town went to midnight mass and never came home. Snow over everything; the market stalls shut under it; a
// giant tree nobody switched off; little houses with their trees still lit behind the glass; strings of red, green and
// yellow bulbs blinking out of time; a church whose clock stopped at two minutes to twelve; and under the snow the same
// metro, sewers and morgue, and a crypt below the church. Every model, texture, sound and layout here is original; the
// only borrowed tune is "Stille Nacht" (Franz Xaver Gruber, 1818), which is in the public domain.
(function (SS) {
  const V3 = THREE.Vector3, S = 2, WALL_H = 3.2, PI = Math.PI, rand = SS.rand, CH = 7.6;
  const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const COLS = [0xff2a1a, 0x2aff4a, 0xffb020]; // red, green, yellow bulbs
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // "Stille Nacht": [midi note, length in sixteenths]
  SS.SILENT_NIGHT = [[67, 3], [69, 1], [67, 2], [64, 6], [67, 3], [69, 1], [67, 2], [64, 6], [74, 4], [74, 2], [71, 6], [72, 4], [72, 2], [67, 6], [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6], [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6], [74, 4], [74, 2], [77, 3], [74, 1], [71, 2], [72, 6], [76, 6], [72, 3], [67, 1], [64, 2], [67, 3], [65, 1], [62, 2], [60, 12]];

  SS.yule = function (K) {
    const { game, sc, map, cols, rows, W, D, fx, och, zone, roofed, roofedAny, open, isWall, std, hash, quad, face } = K;
    const { speck, blot, cracks, drips, grime, tiles, bricks, planks, word } = SS.paint;
    const mobile = SS.mobile, A = SS.Audio, Y = {};
    const box = (...a) => K.box(...a), cyl = (...a) => K.cyl(...a), grp = (...a) => K.grp(...a), add = (...a) => K.add(...a);
    const BALL = () => SS.geo('yball', () => new THREE.SphereGeometry(1, 14, 10)), HEMI = () => SS.geo('yhemi', () => new THREE.SphereGeometry(1, 14, 7, 0, PI * 2, 0, PI / 2));
    const toW = (g, x, y, z) => { const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); return new V3(g.position.x + x * c + z * s, y, g.position.z - x * s + z * c); };
    const tall = (c, r) => zone(c, r) === 'church' && c >= 15 && c <= 26 && r >= 18 && r <= 24 && roofed(c, r); // the nave goes up to the vault
    Y.ceilH = (c, r) => (tall(c, r) ? CH : WALL_H);

    // ================= textures =================
    const snowBase = (x, s, tone) => {
      x.fillStyle = tone === 1 ? '#7c8492' : tone === 2 ? '#8a919e' : '#9ea6b4'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 22; i++) blot(x, rand(0, s), rand(0, s), rand(10, 34), pick(['235,240,250', '200,208,225', '70,80,100']), rand(0.06, 0.18));
      speck(x, s, s, 1800, 0.12, 0.7);
      x.strokeStyle = 'rgba(60,70,92,0.14)'; x.lineWidth = 1; // wind ripples
      for (let i = 0; i < 26; i++) { const px = rand(0, s), py = rand(0, s); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 8, py - 3, px + rand(14, 24), py + rand(-2, 2)); x.stroke(); }
    };
    const prints = (x, s, n, col = 'rgba(56,64,84,0.32)') => { for (let i = 0; i < n; i++) { const px = rand(0, s), py = rand(0, s); x.save(); x.translate(px, py); x.rotate(rand(0, 6.3)); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, 2.2, 4.2, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(0, 7, 1.8, 2.1, 0, 0, 7); x.fill(); x.restore(); } };
    const ruts = (x, s, vert) => { for (const p of [24, 40, 88, 104]) { const g = vert ? x.createLinearGradient(p - 7, 0, p + 7, 0) : x.createLinearGradient(0, p - 7, 0, p + 7); g.addColorStop(0, 'rgba(48,46,50,0)'); g.addColorStop(0.5, 'rgba(46,42,42,0.8)'); g.addColorStop(1, 'rgba(48,46,50,0)'); x.fillStyle = g; if (vert) x.fillRect(p - 7, 0, 14, s); else x.fillRect(0, p - 7, s, 14); } };
    const slush = (x, s, n) => { for (let i = 0; i < n; i++) blot(x, rand(0, s), rand(0, s), rand(8, 26), pick(['60,54,50', '40,38,40', '84,78,70']), rand(0.25, 0.5)); };
    const starPath = (x, cx, cy, r1, r2, n = 5, rot = -PI / 2) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * PI / n, r = i % 2 ? r2 : r1; if (i) x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); };
    const lancet = (c, wx, ww, wt, wb, i = 0) => { c.beginPath(); c.moveTo(wx + i, wb - i); c.lineTo(wx + i, wt + ww / 2); c.quadraticCurveTo(wx + ww / 2, wt - ww * 0.5 + i * 2, wx + ww - i, wt + ww / 2); c.lineTo(wx + ww - i, wb - i); c.closePath(); };
    const PANES = ['40,60,120', '110,30,30', '40,90,60', '130,110,50'];
    const panes = (x, lx, wx, ww, wt, wb, glow) => { // leaded stained glass: dark from outside, faint where candles burn behind it
      for (const [c, dim] of [[x, 0.35], [lx, glow]]) { c.save(); lancet(c, wx, ww, wt, wb); c.clip(); c.fillStyle = c === x ? '#07090e' : '#000'; c.fillRect(wx, wt - ww, ww, wb - wt + ww); for (let py = wt - ww; py < wb; py += 9) for (let px = wx; px < wx + ww; px += 8) { c.fillStyle = `rgba(${pick(PANES)},${rand(0.4, 1) * dim})`; c.fillRect(px, py, 7, 8); } c.restore(); }
      x.strokeStyle = '#2a2824'; x.lineWidth = 3; lancet(x, wx, ww, wt, wb); x.stroke();
    };
    const withLit = (kind, w, h, draw, k = 0.5, rough = 0.9, extra) => { // a texture with a matching glow map (lit windows, candles behind glass)
      const lit = SS.canvas(w, h, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }), lx = lit.getContext('2d');
      const t = SS.surf(kind, w, h, (x) => draw(x, lx, w, h));
      const e = new THREE.CanvasTexture(lit); e.wrapS = e.wrapT = THREE.RepeatWrapping;
      return std(0xffffff, t, rough, Object.assign({ emissive: 0xffffff, emissiveMap: e, emissiveIntensity: k }, extra));
    };
    const both = (x, lx, f) => { f(x); f(lx); };
    const room = (x, lx, wx, wy, ww, wh, rgb, a) => both(x, lx, (c) => { const g = c.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, `rgba(${rgb},${a * 0.35})`); g.addColorStop(1, `rgba(${rgb},${a})`); c.fillStyle = g; c.fillRect(wx, wy, ww, wh); });
    const BULB = ['255,40,30', '60,255,90', '255,190,40'];
    const winIn = (x, lx, wx, wy, ww, wh, kind, cold) => { // what you see through a lit window
      const cx = wx + ww * rand(0.35, 0.65);
      if (kind === 'tree') { // the Christmas tree in the front room, still lit, nobody home
        room(x, lx, wx, wy, ww, wh, '255,150,70', 0.75);
        const tw = ww * 0.6, ty = wy + wh * 0.12;
        both(x, lx, (c) => { c.fillStyle = '#050403'; c.beginPath(); c.moveTo(cx, ty); c.lineTo(cx - tw / 2, wy + wh); c.lineTo(cx + tw / 2, wy + wh); c.fill(); });
        for (let i = 0; i < 9; i++) { const f = rand(0.15, 1), py = ty + f * (wy + wh - ty), px = cx + rand(-0.45, 0.45) * tw * f, col = pick(BULB); both(x, lx, (c) => { c.fillStyle = `rgb(${col})`; c.fillRect(px - 0.8, py - 0.8, 1.6, 1.6); }); }
        both(x, lx, (c) => { c.fillStyle = '#ffd890'; starPath(c, cx, ty, 2.4, 1); c.fill(); });
      } else if (kind === 'arch') { // a carved candle arch on the sill
        room(x, lx, wx, wy, ww, wh, '255,160,80', 0.3);
        const rr = ww * 0.38, by = wy + wh - 1;
        both(x, lx, (c) => { c.fillStyle = '#060504'; c.beginPath(); c.arc(cx, by, rr, PI, 0); c.arc(cx, by, rr - 3, 0, PI, true); c.fill(); });
        for (let i = 0; i < 7; i++) { const a = PI + (i + 0.5) / 7 * PI, px = cx + Math.cos(a) * rr, py = by + Math.sin(a) * rr; both(x, lx, (c) => { c.fillStyle = '#d8c8a8'; c.fillRect(px - 0.6, py - 4, 1.2, 4); c.fillStyle = '#ffd070'; c.fillRect(px - 0.8, py - 6.5, 1.6, 2.5); }); }
      } else if (kind === 'star') { room(x, lx, wx, wy, ww, wh, '255,140,60', 0.28); both(x, lx, (c) => { c.fillStyle = 'rgba(255,224,160,0.95)'; starPath(c, wx + ww / 2, wy + wh * 0.42, ww * 0.26, ww * 0.11, 5); c.fill(); }); }
      else if (kind === 'figure') { // someone standing at the window, looking down at the street
        room(x, lx, wx, wy, ww, wh, cold ? '200,215,255' : '255,150,80', 0.7);
        both(x, lx, (c) => { c.fillStyle = '#000'; c.beginPath(); c.arc(cx, wy + wh * 0.38, ww * 0.15, 0, 7); c.fill(); c.beginPath(); c.moveTo(cx - ww * 0.34, wy + wh); c.quadraticCurveTo(cx - ww * 0.3, wy + wh * 0.56, cx, wy + wh * 0.55); c.quadraticCurveTo(cx + ww * 0.3, wy + wh * 0.56, cx + ww * 0.34, wy + wh); c.fill(); });
      } else room(x, lx, wx, wy, ww, wh, '130,170,255', 0.5); // a TV nobody switched off
    };
    const sill = (x, wx, wy, ww, wh) => { // snow on the sill and icicles under it
      x.fillStyle = 'rgba(222,228,238,0.85)'; x.fillRect(wx - 3, wy + wh, ww + 6, 2.5);
      x.fillStyle = 'rgba(200,214,230,0.7)'; for (let k = Math.floor(rand(0, 5)); k > 0; k--) { const px = wx + rand(-2, ww + 2), l = rand(3, 10); x.beginPath(); x.moveTo(px - 1.2, wy + wh + 2.5); x.lineTo(px + 1.2, wy + wh + 2.5); x.lineTo(px, wy + wh + 2.5 + l); x.fill(); }
    };
    // upper floors of a block: 4 bays x 4 floors on 8 m x 12 m
    const facadeY = (kind, wall) => withLit(kind === 'school' ? 'brick' : 'plaster', 256, 256, (x, lx, s) => {
      if (kind === 'school') bricks(x, s, s, 32, 10, ['#5a3022', '#4e2a1e', '#633628', '#46261c'], '#2a1a14'); else { x.fillStyle = wall; x.fillRect(0, 0, s, s); speck(x, s, s, 4000, 0.16, 0.4); }
      for (let fy = 0; fy < 4; fy++) {
        if (kind !== 'school') { x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, fy * 64 + 61, s, 3); x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(0, fy * 64 + 58, s, 3); }
        for (let bx = 0; bx < 4; bx++) {
          const hosp = kind === 'hosp', sch = kind === 'school', ww = hosp ? 54 : sch ? 26 : 28, wh = hosp ? 26 : sch ? 46 : 36;
          const wx = bx * 64 + (64 - ww) / 2, wy = fy * 64 + (hosp ? 18 : sch ? 8 : 12), r = Math.random();
          x.fillStyle = '#05060a'; x.fillRect(wx, wy, ww, wh);
          if (r < (hosp ? 0.07 : sch ? 0.06 : 0.14)) winIn(x, lx, wx, wy, ww, wh, hosp ? pick(['star', 'tv', 'figure']) : sch ? 'star' : pick(['tree', 'tree', 'arch', 'arch', 'star', 'figure', 'tv']), hosp);
          else if (r < 0.3) { x.fillStyle = pick(['#6a6252', '#5a5a52', '#4a3e34']); x.fillRect(wx + 1, wy + 1, ww - 2, wh - 2); x.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 4; i++) x.fillRect(wx + 3 + i * ww / 4, wy, 2, wh); }
          else if (r < 0.38) { x.fillStyle = 'rgba(150,170,190,0.35)'; for (let k = 0; k < 4; k++) { const p = wx + rand(0, ww); x.beginPath(); x.moveTo(p, wy); x.lineTo(p + rand(-6, 6), wy + rand(6, 20)); x.lineTo(p + rand(3, 9), wy); x.fill(); } }
          else if (r < 0.43 && !hosp) { x.fillStyle = '#3a2c20'; for (let k = 0; k < 3; k++) { x.save(); x.translate(wx + ww / 2, wy + 7 + k * (wh / 3)); x.rotate(rand(-0.25, 0.25)); x.fillRect(-ww / 2 - 3, -3, ww + 6, 6); x.restore(); } }
          else { const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, 'rgba(90,110,140,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh); }
          if (sch && Math.random() < 0.6) for (let k = 0; k < 3; k++) { x.fillStyle = 'rgba(235,235,228,0.8)'; starPath(x, wx + rand(5, ww - 5), wy + rand(6, wh - 6), 4, 1.6, 6); x.fill(); } // paper snowflakes taped to the glass
          x.strokeStyle = 'rgba(180,176,166,0.35)'; x.lineWidth = 2; x.strokeRect(wx, wy, ww, wh);
          if (!hosp) { x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.stroke(); }
          sill(x, wx, wy, ww, wh);
          if (Math.random() < 0.06) { x.fillStyle = 'rgba(70,0,0,0.75)'; x.fillRect(wx + rand(3, ww - 4), wy + wh + 2, 2, rand(8, 24)); }
        }
      }
      drips(x, s, s, 12, '0,0,0', 0.16);
    }, 0.6, 0.93);
    const SHUT = ['GESCHLOSSEN', 'HILFE', 'NEIN', 'WEG HIER', 'X', 'LAUF', 'ER SIEHT DICH'];
    const EXT = { // street level outside (8 m wide, 3.2 m tall)
      xYshop: (x, lx, w, h) => {
        x.fillStyle = '#26241f'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 4; i++) {
          const sx = i * 64 + 4, r = Math.random();
          if (r < 0.4) { x.fillStyle = pick(['#4a4640', '#3e3a34', '#524c46']); x.fillRect(sx, 18, 56, h - 18); x.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 20; y < h; y += 5) x.fillRect(sx, y, 56, 1); if (Math.random() < 0.55) word(x, pick(SHUT), sx + 28, rand(42, 78), 11, 'rgba(150,20,20,0.75)', rand(-0.2, 0.2)); }
          else if (r < 0.78) { // a shop window: a dusty winter village in the display, stencilled snow on the glass
            x.fillStyle = '#06070a'; x.fillRect(sx, 22, 56, h - 30);
            if (Math.random() < 0.45) {
              room(x, lx, sx, 22, 56, h - 30, '255,170,90', 0.5);
              both(x, lx, (c) => { c.fillStyle = '#0a0806'; for (let k = 0; k < 4; k++) { const hx = sx + 6 + k * 13, hy = h - 22; c.fillRect(hx, hy, 9, 12); c.beginPath(); c.moveTo(hx - 1, hy); c.lineTo(hx + 4.5, hy - 6); c.lineTo(hx + 10, hy); c.fill(); } });
              lx.fillStyle = '#ffd890'; x.fillStyle = '#ffd890'; for (let k = 0; k < 4; k++) if (Math.random() < 0.7) { lx.fillRect(sx + 9 + k * 13, h - 18, 2, 2); x.fillRect(sx + 9 + k * 13, h - 18, 2, 2); }
            }
            x.fillStyle = 'rgba(230,235,240,0.5)'; for (let k = 0; k < 6; k++) { starPath(x, sx + rand(4, 52), rand(26, 44), 4, 1.5, 6); x.fill(); }
            blot(x, sx + 2, h - 10, 14, '230,235,240', 0.5); blot(x, sx + 54, h - 10, 14, '230,235,240', 0.5);
            if (Math.random() < 0.35) word(x, pick(['FROHE WEIH', 'FROHES FEST', 'FROHE']), sx + 28, 34, 9, 'rgba(235,235,240,0.6)');
          } else { x.fillStyle = '#060606'; x.fillRect(sx + 14, 28, 28, h - 28); x.fillStyle = '#3a2a1c'; x.save(); x.translate(sx + 28, 64); x.rotate(0.7); x.fillRect(-26, -4, 52, 8); x.rotate(-1.4); x.fillRect(-26, -4, 52, 8); x.restore(); }
          if (Math.random() < 0.2) { x.strokeStyle = '#183a20'; x.lineWidth = 4; x.beginPath(); x.arc(sx + 28, 40, 8, 0, 7); x.stroke(); x.fillStyle = '#8a1410'; x.fillRect(sx + 25, 46, 6, 4); } // a wreath on the door
        }
        x.fillStyle = '#16140f'; x.fillRect(0, 0, w, 16); speck(x, w, h, 1500, 0.2); grime(x, w, h, 0.4);
      },
      xYhouse: (x, lx, w, h) => {
        planks(x, w, h, 16, ['#4a2420', '#42201c', '#52281f'], true);
        for (let b = 0; b < 4; b += 2) {
          const wx = b * 64 + 40, wy = 22, ww = 32, wh = 30, r = Math.random(); x.fillStyle = '#06070a'; x.fillRect(wx, wy, ww, wh);
          if (r < 0.72) winIn(x, lx, wx, wy, ww, wh, r < 0.58 ? 'tree' : 'figure');
          x.strokeStyle = 'rgba(225,220,205,0.6)'; x.lineWidth = 3; x.strokeRect(wx, wy, ww, wh); x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.moveTo(wx, wy + wh / 2); x.lineTo(wx + ww, wy + wh / 2); x.stroke();
          sill(x, wx, wy, ww, wh);
        }
        grime(x, w, h, 0.5);
      },
      xYchurch: (x, lx, w, h) => {
        bricks(x, w, h, 48, 16, ['#5a5850', '#545248', '#605e56', '#4e4c44'], '#2a2a26'); x.fillStyle = '#3a3832'; x.fillRect(0, h - 14, w, 14);
        for (let b = 0; b < 4; b += 2) panes(x, lx, b * 64 + 52, 24, 30, 76, 0.45);
        drips(x, w, h, 8, '0,0,0', 0.25); grime(x, w, h, 0.45);
      },
      xYmall: (x, lx, w, h) => {
        x.fillStyle = '#4a4a46'; x.fillRect(0, 0, w, h); speck(x, w, h, 1500, 0.2);
        for (let i = 0; i < 2; i++) {
          const sx = i * 128 + 8, wy = 18, ww = 112, wh = h - 30, lit = Math.random() < 0.45; x.fillStyle = '#05060a'; x.fillRect(sx, wy, ww, wh);
          if (lit) room(x, lx, sx, wy, ww, wh, '190,205,240', 0.32);
          for (let k = 0; k < 3; k++) { // mannequins in the display, some in Santa hats, all facing the street
            const mx = sx + 20 + k * 36; both(x, lx, (c) => { c.fillStyle = '#020203'; c.beginPath(); c.arc(mx, wy + 15, 5, 0, 7); c.fill(); c.fillRect(mx - 7, wy + 20, 14, 28); c.fillRect(mx - 4, wy + 48, 3, wh - 48); c.fillRect(mx + 1, wy + 48, 3, wh - 48); });
            if (Math.random() < 0.5) { x.fillStyle = '#7a0e0c'; x.beginPath(); x.moveTo(mx - 6, wy + 12); x.lineTo(mx + 6, wy + 12); x.lineTo(mx + 9, wy + 2); x.fill(); }
          }
          if (!lit && Math.random() < 0.5) cracks(x, w, h, 3, 'rgba(180,190,200,0.3)');
          x.strokeStyle = '#2a2a2a'; x.lineWidth = 3; x.strokeRect(sx, wy, ww, wh);
        }
        x.fillStyle = '#1a1a18'; x.fillRect(0, 0, w, 14); word(x, 'WEIHNACHTSVERKAUF', w / 2, 8, 9, 'rgba(170,40,30,0.55)'); grime(x, w, h, 0.45);
      },
    };
    const iChurch = (x, lx, w, h) => { // the nave wall, 4 m x 7.6 m: plaster, a tall window, a painted frieze, dark panelling
      x.fillStyle = '#5c564a'; x.fillRect(0, 0, w, h); speck(x, w, h, 2500, 0.12, 0.45);
      x.fillStyle = '#34302a'; lancet(x, 41, 46, 26, 156); x.fill(); panes(x, lx, 46, 36, 30, 150, 0.5);
      x.fillStyle = '#4a1e16'; x.fillRect(0, 160, w, 10); x.fillStyle = 'rgba(160,130,60,0.45)'; for (let i = 0; i < w; i += 12) { x.beginPath(); x.moveTo(i, 165); x.lineTo(i + 6, 161); x.lineTo(i + 12, 165); x.lineTo(i + 6, 169); x.fill(); }
      x.fillStyle = '#24170e'; x.fillRect(0, 214, w, h - 214); x.fillStyle = 'rgba(0,0,0,0.4)'; for (let i = 0; i < w; i += 16) x.fillRect(i, 214, 2, h - 214); x.fillStyle = '#3a2818'; x.fillRect(0, 212, w, 4);
      for (let i = 0; i < 4; i++) blot(x, rand(0, w), rand(0, 140), rand(10, 26), '60,44,20', 0.35); drips(x, w, h, 8, '40,30,16', 0.35); grime(x, w, h, 0.35);
    };
    const iMall = (x, w, h) => { // a shopfront in the arcade, its sign band wound with a dead garland
      x.fillStyle = '#4a4844'; x.fillRect(0, 0, w, h); x.fillStyle = '#121212'; x.fillRect(0, 0, w, 20);
      x.fillStyle = '#07080b'; x.fillRect(6, 26, w - 12, h - 36); const g = x.createLinearGradient(6, 26, w - 6, h - 10); g.addColorStop(0, 'rgba(120,140,170,0.14)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(6, 26, w - 12, h - 36);
      x.strokeStyle = '#2a2a2a'; x.lineWidth = 3; x.strokeRect(6, 26, w - 12, h - 36);
      x.strokeStyle = '#1e4a26'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= w; i += 4) x.lineTo(i, 12 + Math.sin(i / w * PI * 4) * 4); x.stroke();
      for (let i = 8; i < w; i += 16) { x.fillStyle = pick(['#5a0a08', '#0a4a14', '#6a5010']); x.fillRect(i, 13 + Math.sin(i / w * PI * 4) * 4, 3, 4); }
      if (Math.random() < 0.5) word(x, pick(['GESCHLOSSEN', 'ALLES MUSS RAUS', '-50%', 'BIS 14 UHR']), w / 2, 42, 10, 'rgba(200,40,30,0.7)');
      cracks(x, w, h, 3, 'rgba(180,190,200,0.25)'); grime(x, w, h, 0.4);
    };
    const iCrypt = (x, w, h) => { bricks(x, w, h, 32, 16, ['#3a342c', '#342e26', '#2e2a24'], '#141210'); x.fillStyle = '#060504'; x.beginPath(); x.moveTo(44, 112); x.lineTo(44, 66); x.arc(64, 66, 20, PI, 0); x.lineTo(84, 112); x.fill(); blot(x, 60, 98, 8, '170,160,140', 0.5); blot(x, 70, 100, 6, '150,140,120', 0.4); drips(x, w, h, 8, '20,30,16', 0.4); grime(x, w, h, 0.5); };
    const FL = { // floors, ceilings and roofs (4 m tiles)
      gYroadX: (x, s) => { snowBase(x, s, 1); ruts(x, s, false); slush(x, s, 6); },
      gYroadZ: (x, s) => { snowBase(x, s, 1); ruts(x, s, true); slush(x, s, 6); },
      gYroadI: (x, s) => { snowBase(x, s, 1); slush(x, s, 12); prints(x, s, 10); },
      gYwalk: (x, s) => { snowBase(x, s, 2); x.strokeStyle = 'rgba(40,40,46,0.22)'; x.lineWidth = 1.5; for (let i = 0; i < s; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, s); x.stroke(); } for (let j = 0; j < s; j += 42) { x.beginPath(); x.moveTo(0, j); x.lineTo(s, j); x.stroke(); } prints(x, s, 16); },
      gYcobble: (x, s) => { snowBase(x, s, 2); for (let k = 0; k < 4; k++) { const cx = rand(0, s), cy = rand(0, s), rr = rand(10, 22); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const px = cx + i * 8 + (j % 2) * 4, py = cy + j * 8; if (Math.hypot(px - cx, py - cy) > rr * rand(0.7, 1.1)) continue; x.fillStyle = pick(['#3a3a3c', '#323234', '#424044']); x.beginPath(); x.ellipse(px, py, 3.4, 3.1, rand(0, 3), 0, 7); x.fill(); } } prints(x, s, 24); },
      gYdeep: (x, s) => { snowBase(x, s, 0); prints(x, s, 3, 'rgba(70,80,100,0.25)'); },
      gYatrium: (x, s) => { tiles(x, s, s, 32, 32, ['#5a5850', '#2a2a28'], '#1a1a18', 1); for (let i = 0; i < 14; i++) blot(x, rand(0, s), rand(0, s), rand(16, 40), '170,178,192', 0.8); speck(x, s, s, 1200, 0.2, 0.8); x.strokeStyle = 'rgba(200,215,230,0.5)'; for (let i = 0; i < 14; i++) { const px = rand(0, s), py = rand(0, s); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(-6, 6), py + rand(-6, 6)); x.lineTo(px + rand(-6, 6), py + rand(-6, 6)); x.closePath(); x.stroke(); } },
      gYyard: (x, s) => { snowBase(x, s, 2); for (let i = 0; i < 5; i++) blot(x, rand(0, s), rand(0, s), rand(10, 24), '60,62,62', 0.5); prints(x, s, 8); },
      gYchurch: (x, s) => { tiles(x, s, s, 64, 32, ['#4a4640', '#44403a', '#504c44', '#3e3a34'], '#1e1c18', 2); cracks(x, s, s, 4, 'rgba(0,0,0,0.5)'); for (let i = 0; i < 5; i++) blot(x, rand(0, s), rand(0, s), rand(3, 7), '220,210,180', 0.5); },
      gYmall: (x, s) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = (i + j) % 2 ? '#8a8476' : '#1e2a24'; x.fillRect(i * 32, j * 32, 32, 32); } speck(x, s, s, 2000, 0.15); for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(10, 28), '20,16,12', 0.45); cracks(x, s, s, 3, 'rgba(0,0,0,0.5)'); },
      gYcrypt: (x, s) => { tiles(x, s, s, 64, 64, ['#2e2a24', '#2a2620', '#34302a'], '#100e0c', 3); for (let i = 0; i < 8; i++) blot(x, rand(0, s), rand(0, s), rand(8, 24), '10,8,6', 0.55); },
      cYchurch: (x, s) => { planks(x, s, s, 8, ['#2a1c14', '#24180f', '#30201a'], true); for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(0, s), rand(10, 26), '10,8,6', 0.5); },
      rYroof: (x, s) => { snowBase(x, s, 0); x.fillStyle = 'rgba(30,24,22,0.5)'; for (let j = 0; j < s; j += 16) for (let i = 0; i < s; i += 12) if (Math.random() < 0.07) x.fillRect(i + (j % 32 ? 6 : 0), j, 11, 5); },
      rYspire: (x, s) => { tiles(x, s, s, 12, 8, ['#1e2a28', '#1a2422', '#22302c'], '#0e1412', 1); drips(x, s, s, 10, '60,110,90', 0.25); for (let i = 0; i < 10; i++) blot(x, rand(0, s), rand(0, s), rand(6, 16), '170,180,195', 0.6); },
      rYeave: (x, s) => planks(x, s, s, 10, ['#2a1c14', '#24180f', '#30201a'], false),
    };
    const FK = { gYatrium: 'tile', gYchurch: 'stone', gYmall: 'tile', gYcrypt: 'stone', cYchurch: 'wood', rYroof: 'snow', rYspire: 'roof', rYeave: 'wood' };
    const surfM = (kind, w, h, draw, rough = 0.9, extra) => std(0xffffff, SS.surf(kind, w, h, draw), rough, extra);
    const FACS = ['#6e6a5e', '#5c6258', '#74604e', '#50545a'];
    const DEF = {
      xYshop: () => withLit('plaster', 256, 102, EXT.xYshop, 0.6), xYhouse: () => withLit('woodV', 256, 102, EXT.xYhouse, 0.65),
      xYchurch: () => withLit('stone', 256, 102, EXT.xYchurch, 0.4), xYmall: () => withLit('concrete', 256, 102, EXT.xYmall, 0.5),
      iYchurch: () => withLit('plaster', 128, 256, iChurch, 0.45, 0.88), iYmall: () => surfM('tile', 128, 128, iMall, 0.6), iYcrypt: () => surfM('brick', 128, 128, iCrypt, 0.9),
      fYhosp: () => facadeY('hosp', '#8e8c84'), fYschool: () => facadeY('school'),
      fYhouse: () => withLit('woodV', 256, 256, (x, lx, s) => { // only the strip under the eaves shows: plank walls, a small window in the gable
        planks(x, s, s, 16, ['#4a2420', '#42201c', '#52281f'], true);
        for (let b = 0; b < 2; b++) { const wx = b * 128 + 52, wy = 212, ww = 24, wh = 26; x.fillStyle = '#05060a'; x.fillRect(wx, wy, ww, wh); if (Math.random() < 0.6) winIn(x, lx, wx, wy, ww, wh, pick(['star', 'arch', 'figure'])); x.strokeStyle = 'rgba(225,220,205,0.6)'; x.lineWidth = 3; x.strokeRect(wx, wy, ww, wh); sill(x, wx, wy, ww, wh); }
        grime(x, s, s, 0.4);
      }, 0.65),
      fYchurch: () => withLit('stone', 256, 256, (x, lx, s) => { bricks(x, s, s, 48, 16, ['#5a5850', '#545248', '#605e56', '#4e4c44'], '#2a2a26'); for (let b = 0; b < 4; b++) { panes(x, lx, b * 64 + 20, 24, 132, 226, 0.5); sill(x, b * 64 + 20, 200, 24, 26); } drips(x, s, s, 14, '0,0,0', 0.25); }, 0.5),
      fYmall: () => withLit('concrete', 256, 256, (x, lx, s) => {
        x.fillStyle = '#5a5a56'; x.fillRect(0, 0, s, s); speck(x, s, s, 3000, 0.18); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < s; i += 32) x.fillRect(i, 0, 2, s);
        for (let i = 0; i < 2; i++) { const sx = i * 128 + 10, wy = 150, ww = 108, wh = 96; x.fillStyle = '#05060a'; x.fillRect(sx, wy, ww, wh); if (Math.random() < 0.4) winIn(x, lx, sx + 30, wy + 10, 48, wh - 10, 'figure', true); x.strokeStyle = '#2a2a2a'; x.lineWidth = 3; x.strokeRect(sx, wy, ww, wh); for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(sx + k * ww / 4, wy); x.lineTo(sx + k * ww / 4, wy + wh); x.stroke(); } sill(x, sx, wy, ww, wh); }
        drips(x, s, s, 12, '0,0,0', 0.25);
      }, 0.55),
      fYgallery: () => withLit('concrete', 256, 256, (x, lx, s) => { // the galleries round the atrium: dead shops on two floors, a rail in front
        x.fillStyle = '#4e4e4a'; x.fillRect(0, 0, s, s); speck(x, s, s, 2500, 0.18);
        for (const wy of [136, 200]) { for (let i = 0; i < 4; i++) { const sx = i * 64 + 4; x.fillStyle = '#05060a'; x.fillRect(sx, wy, 56, 46); if (Math.random() < 0.15) room(x, lx, sx, wy, 56, 46, '190,205,240', 0.35); x.strokeStyle = '#262626'; x.lineWidth = 2; x.strokeRect(sx, wy, 56, 46); } x.fillStyle = '#1a1a1a'; x.fillRect(0, wy + 46, s, 4); x.fillStyle = 'rgba(222,228,238,0.8)'; x.fillRect(0, wy + 45, s, 2); }
        drips(x, s, s, 10, '0,0,0', 0.25);
      }, 0.5),
      fYtower: () => surfM('stone', 256, 256, (x, s) => { bricks(x, s, s, 48, 16, ['#4e4c46', '#48463f', '#54524a'], '#24241f'); for (const ox of [60, 156]) { x.fillStyle = '#050505'; x.beginPath(); x.moveTo(ox, 96); x.lineTo(ox, 40); x.arc(ox + 20, 40, 20, PI, 0); x.lineTo(ox + 40, 96); x.fill(); x.fillStyle = '#1e1a16'; for (let y = 30; y < 96; y += 8) x.fillRect(ox + 2, y, 36, 3); } drips(x, s, s, 14, '0,0,0', 0.3); }, 0.9, { fog: false }),
      rYroof: () => surfM('snow', 128, 128, FL.rYroof, 0.8), rYeave: () => surfM('wood', 128, 128, FL.rYeave, 0.9),
      rYspire: () => surfM('roof', 128, 128, FL.rYspire, 0.6, { fog: false }),
    };
    for (let i = 0; i < 4; i++) DEF['fYapt' + i] = () => facadeY('apt', FACS[i]);
    for (const k in FL) if (!DEF[k]) DEF[k] = () => surfM(FK[k] || 'snow', 128, 128, FL[k], FK[k] ? 0.85 : 0.72);
    const MY = {};
    Y.mat = (key) => (DEF[key] ? MY[key] || (MY[key] = DEF[key]()) : null);

    // ================= what each tile is made of =================
    Y.interiorKey = (c, r) => { const z = zone(c, r); return z === 'church' ? 'iYchurch' : z === 'mall' ? 'iYmall' : z === 'crypt' ? 'iYcrypt' : null; };
    const run = (c, r, dc, dr) => { let n = 1; for (const s of [-1, 1]) for (let k = 1; k < 8 && game.floorType(c + dc * k * s, r + dr * k * s) === '='; k++) n++; return n; };
    Y.floorKey = (c, r) => {
      const z = zone(c, r);
      if (roofedAny(c, r)) return z === 'church' ? 'gYchurch' : z === 'mall' ? 'gYmall' : z === 'crypt' ? 'gYcrypt' : null;
      const ft = game.floorType(c, r);
      if (ft === '=') { const h = run(c, r, 1, 0), v = run(c, r, 0, 1); return h >= 5 && v >= 5 ? 'gYroadI' : h > v ? 'gYroadX' : 'gYroadZ'; } // tyre ruts run along the street
      if (ft === '-') return 'gYwalk';
      return z === 'market' || z === 'lane' ? 'gYcobble' : z === 'graveyard' || z === 'house' ? 'gYdeep' : z === 'mall' ? 'gYatrium' : z === 'lot' ? 'gYyard' : 'gYcobble';
    };
    Y.ceilKey = (c, r) => { const z = zone(c, r); return z === 'church' ? 'cYchurch' : z === 'crypt' ? 'cBrick' : z === 'mall' ? 'cTiles' : null; };
    Y.extKey = (c, r, nc, nr) => { const z = zone(c, r); return z === 'church' ? 'xYchurch' : z === 'mall' ? 'xYmall' : z === 'house' ? 'xYhouse' : z === 'hosp' || z === 'school' ? null : game.floorType(nc, nr) === '-' ? 'xYshop' : null; };
    Y.facKey = (c, r) => {
      const z = zone(c, r);
      if (z === 'church') return 'fYchurch'; if (z === 'house') return 'fYhouse'; if (z === 'hosp') return 'fYhosp'; if (z === 'school') return 'fYschool';
      if (z === 'mall') return DIR4.some(([dc, dr]) => open(c + dc, r + dr) && zone(c + dc, r + dr) === 'mall') ? 'fYgallery' : 'fYmall';
      return 'fYapt' + Math.floor(hash(Math.floor(c / 5), Math.floor(r / 5) + 7) * 4);
    };
    Y.height = (c, r) => { const z = zone(c, r); return z === 'church' ? WALL_H + 7 : z === 'mall' ? WALL_H + 6 : z === 'house' ? WALL_H + 2.4 : null; };
    Y.okey = (k, alongZ) => (k === 'gRoad' ? (alongZ ? 'gYroadZ' : 'gYroadX') : k === 'gWalk' ? 'gYwalk' : k); // the streets out of town
    Y.surface = (c, r) => { const z = zone(c, r); if (open(c, r)) return 'snow'; return z === 'church' || z === 'crypt' ? 'stone' : z === 'mall' ? 'tile' : z === 'house' || z === 'apt' ? 'wood' : null; };

    // ================= the church above the roofs, gable roofs under snow =================
    const roofQ = (key, p, uvs) => { const a = new V3(...p[0]), b = new V3(...p[1]), c = new V3(...p[2]), n = b.clone().sub(a).cross(c.clone().sub(b)).normalize(); quad(key, p, uvs || p.map((q) => [(q[0] + q[2]) / 4, q[1] / 4]), [n.x, n.y, n.z]); };
    const tq = (key, x0, x1, z0, z1, y0, y1, uS, vS) => { for (const [ax, az, bx, bz, nx, nz] of [[x0, z1, x1, z1, 0, 1], [x1, z0, x0, z0, 0, -1], [x1, z1, x1, z0, 1, 0], [x0, z0, x0, z1, -1, 0]]) { const U = (px, pz) => (px * nz - pz * nx) / uS; quad(key, [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [[U(ax, az), 0], [U(bx, bz), 0], [U(bx, bz), (y1 - y0) / vS], [U(ax, az), (y1 - y0) / vS]], [nx, 0, nz]); } };
    const eaves = []; // [a, b, house?] along every eave, for icicles and light strings
    const setClock = (t) => { if (!Y.clock) return; Y.clock.t = t; Y.clock.hr.rotation.z = -(t / 720) * PI * 2; Y.clock.mn.rotation.z = -((t % 60) / 60) * PI * 2; };
    Y.walls = () => {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { // above the doorways into the nave, the wall goes on up to the vault
        if (isWall(c, r) || och(c, r) === '#' || !roofedAny(c, r) || tall(c, r)) continue;
        for (const [dc, dr] of DIR4) if (tall(c + dc, r + dr)) face('iYchurch', c, r, dc, dr, WALL_H, CH, 4, CH);
      }
      for (const [c0, r0, c1, r1, rise] of map.roofs || []) {
        const x0 = c0 * S - 1, x1 = c1 * S + 1, z0 = r0 * S - 1, z1 = r1 * S + 1, zm = (z0 + z1) / 2, h0 = Y.height(c0, r0) + 0.35, top = h0 + rise, o = 0.5, yE = h0 - o * rise / (zm - z0);
        const church = zone(c0, r0) === 'church', gk = church ? 'fYchurch' : 'fYhouse';
        const N = [[x1 + o, yE, z0 - o], [x0 - o, yE, z0 - o], [x0 - o, top, zm], [x1 + o, top, zm]], So = [[x0 - o, yE, z1 + o], [x1 + o, yE, z1 + o], [x1 + o, top, zm], [x0 - o, top, zm]];
        roofQ('rYroof', N); roofQ('rYroof', So);
        roofQ('rYeave', N.map((p) => [p[0], p[1] - 0.06, p[2]]).reverse()); roofQ('rYeave', So.map((p) => [p[0], p[1] - 0.06, p[2]]).reverse());
        const gab = (pts) => roofQ(gk, pts, pts.map((q) => [(q[0] + q[2] + 1) / 8, (q[1] - WALL_H) / 12]));
        gab([[x0, h0 - 0.36, z0], [x0, h0 - 0.36, z1], [x0, top, zm], [x0, top, zm]]); gab([[x1, h0 - 0.36, z1], [x1, h0 - 0.36, z0], [x1, top, zm], [x1, top, zm]]);
        for (const z of [z0 - o, z1 + o]) eaves.push([new V3(x0 - o, yE - 0.06, z), new V3(x1 + o, yE - 0.06, z), !church]);
      }
      // the bell tower over the doors, a copper spire, and a clock that stopped at two minutes to twelve
      tq('fYtower', 38, 44, 32.85, 39, 10.2, 24, 6, 13.8);
      const ap = [41, 35, 35.925], b0 = 24;
      for (const [p, q] of [[[44, b0, 32.85], [38, b0, 32.85]], [[38, b0, 39], [44, b0, 39]], [[44, b0, 39], [44, b0, 32.85]], [[38, b0, 32.85], [38, b0, 39]]]) roofQ('rYspire', [p, q, ap, ap], [[0, 0], [1.5, 0], [0.75, 2.8], [0.75, 2.8]]);
      const darkM = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.6, metalness: 0.5, fog: false });
      const cr = new THREE.Group(); cr.position.set(41, 35, 35.925); sc.add(cr);
      for (const [w, h, y] of [[0.12, 1.6, 0.8], [0.8, 0.12, 1.1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), darkM); m.position.y = y; cr.add(m); }
      const dialTex = SS.tex(128, 128, (x, w, h) => {
        x.fillStyle = '#0a0a0a'; x.fillRect(0, 0, w, h); x.fillStyle = '#b8b2a0'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill();
        x.strokeStyle = '#1a1a1a'; x.lineWidth = 3; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 - PI / 2; x.lineWidth = i % 3 ? 2 : 5; x.beginPath(); x.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); x.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); x.stroke(); }
        speck(x, w, h, 400, 0.3); blot(x, 40, 90, 20, '60,50,30', 0.45); drips(x, w, h, 4, '40,30,20', 0.3);
      });
      const clk = new THREE.Group(); clk.position.set(41, 17.5, 32.8); clk.rotation.y = PI; sc.add(clk);
      clk.add(new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), new THREE.MeshStandardMaterial({ map: dialTex, emissive: 0xffffff, emissiveMap: dialTex, emissiveIntensity: 0.1, roughness: 0.8, fog: false })));
      const hand = (len, w) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.03).translate(0, len / 2 - 0.08, 0.03), darkM); clk.add(m); return m; };
      Y.clock = { hr: hand(0.72, 0.09), mn: hand(1.08, 0.055), t: 718 }; setClock(718);
    };

    // ================= props =================
    let MM = null;
    const M = () => MM || (MM = {
      snow: std(0xc6ced9, null, 0.9, { plain: true }), ice: std(0xb4cadc, null, 0.15, { transparent: true, opacity: 0.78, metalness: 0.2 }),
      stall: std(0x4e3420, null, 0.85), stallDark: std(0x2a1a10, null, 0.85), roof: std(0x2e1c12, null, 0.8), shutter: std(0x3e3428, null, 0.8),
      red: std(0x6a0c0a, null, 0.3, { metalness: 0.5 }), gold: std(0x8a6a22, null, 0.3, { metalness: 0.7 }), green: std(0x0e3a1e, null, 0.3, { metalness: 0.5 }), silver: std(0x8a9098, null, 0.25, { metalness: 0.8 }), blue: std(0x14285a, null, 0.3, { metalness: 0.5 }),
      ribbon: std(0x8a1410, null, 0.6), wrap: [0x5a1410, 0x14381e, 0x6a5420, 0x1e2a4a, 0x6a6458, 0x4a1a3a].map((c) => std(c, null, 0.8)),
      stone: std(0x5a5852, null, 0.9), stoneDark: std(0x3a3834, null, 0.9), iron: std(0x1e1e20, null, 0.5, { metalness: 0.6 }), pipe: std(0x6a6a60, null, 0.35, { metalness: 0.7 }),
      plaster: std(0xb8b2a4, null, 0.8), wax: std(0xd8d0b8, null, 0.7), redWax: std(0x7a1010, null, 0.4, { emissive: 0x200202 }), redGlass: std(0x6a0606, null, 0.2, { emissive: 0x3a0402 }),
      dirtySnow: std(0xffffff, SS.tex(128, 128, (x, w, h) => { // old, half-thawed snow: grey, gritty, streaked, and something red soaking through low down on one side
        x.fillStyle = '#9aa2ae'; x.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) blot(x, rand(0, w), rand(0, h), rand(6, 22), pick(['200,206,216', '110,116,128', '80,84,92']), rand(0.15, 0.4));
        speck(x, w, h, 1400, 0.3, 0.4); drips(x, w, h, 14, '50,50,56', 0.3);
        for (let i = 0; i < 4; i++) blot(x, w * 0.3 + rand(-10, 10), h * 0.78 + rand(-8, 8), rand(6, 14), '90,8,6', 0.55); drips(x, w * 0.6, h, 3, '80,6,4', 0.25);
      }), 0.95),
      hollow: new THREE.MeshBasicMaterial({ color: 0x000000 }), gore: std(0x3a0404, null, 0.3),
      straw: std(0x8a7038, null, 0.95), coal: std(0x0a0a0a, null, 0.6), carrot: std(0x8a3a10, null, 0.7), scarf: K.fab(0x6a1010, 'plaid'), coat: K.fab(0x5a0e0c), fur: K.fab(0x6a5038),
      cloth: std(0xd8d4c8, null, 0.9), needle: std(0x0e2214, null, 0.9), bark: std(0x2a1e16, null, 0.95), dirt: std(0x2a2018, null, 1), ginger: std(0x5a3014, null, 0.8),
      mannequin: std(0xc8beb0, null, 0.45), fence: std(0x8a8a82, null, 0.8), stand: std(0x6a0e0a, null, 0.5),
      flame: new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
    });
    const flames = [];
    const flameAt = (p, s = 1) => { const f = new THREE.Mesh(SS.geo('yflame', () => new THREE.ConeGeometry(0.018, 0.06, 6).translate(0, 0.03, 0)), M().flame); f.position.copy(p); f.scale.setScalar(s); f.userData.s = s; sc.add(f); flames.push(f); return f; };

    // ---- fir trees: jagged tiers of needles with snow (or dust) caught on them, in one mesh with vertex colours ----
    let firM = null;
    const firMat = () => firM || (firM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, map: (() => { // the needles: dark streaks hanging down each tier
      const t = SS.tex(64, 64, (x, w, h) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 140; i++) { const px = rand(0, w), py = rand(0, h), l = rand(5, 14); x.strokeStyle = `rgba(${Math.random() < 0.7 ? '20,20,20' : '255,255,255'},${rand(0.25, 0.6)})`; x.lineWidth = rand(0.6, 1.4); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(-2, 2), py + l); x.stroke(); } speck(x, w, h, 300, 0.3, 0.3); });
      t.repeat.set(10, 3); return t; })() }));
    const tiersOf = (H, R, base, n) => { const span = H - base, out = []; for (let i = 0; i < n; i++) { const yb = base + span * i / n * 0.9; out.push({ yb, th: Math.min(span * 1.8 / n, H - yb), R: R * (1 - i / n) + 0.12 }); } return out; };
    const radAt = (tiers, y) => { let m = 0; for (const t of tiers) if (y >= t.yb && y <= t.yb + t.th) m = Math.max(m, t.R * (1 - (y - t.yb) / t.th)); return m; };
    const firGeo = (key, H, R, base, n, snowAmt, dusty, v) => SS.geo(key, () => {
      const parts = [], col = new THREE.Color(), Sn = new THREE.Color(0.62, 0.66, 0.72), Du = new THREE.Color(0.17, 0.16, 0.14);
      tiersOf(H, R, base, n).forEach((t, i) => {
        const ph = i * 1.7 + v * 2.3, g = new THREE.ConeGeometry(t.R, t.th, 12, 3, true).translate(0, t.yb + t.th / 2, 0), p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          let x = p.getX(k), y = p.getY(k), z = p.getZ(k); const rr = Math.hypot(x, z), h = (y - t.yb) / t.th;
          if (rr > 1e-3) { const a = Math.atan2(z, x), s = 1 + 0.14 * Math.sin(5 * a + ph) + 0.08 * Math.sin(13 * a + ph * 2); x *= s; z *= s; if (h < 0.02) y -= t.th * 0.16 * (0.5 + 0.5 * Math.sin(9 * a + ph)); }
          p.setXYZ(k, x, y, z);
        }
        g.computeVertexNormals();
        const ng = g.toNonIndexed(), q = ng.attributes.position, cl = new Float32Array(q.count * 3);
        for (let k = 0; k < q.count; k++) {
          const a = Math.atan2(q.getZ(k), q.getX(k)), h = (q.getY(k) - t.yb) / t.th, nz = 0.5 + 0.5 * Math.sin(7 * a + ph * 1.8 + h * 4) * Math.sin(3 * a - ph);
          col.setRGB(0.025 + 0.02 * nz, 0.055 + 0.03 * (0.5 + 0.5 * Math.sin(a * 4 + ph)), 0.035); if (dusty) col.lerp(Du, 0.45);
          col.lerp(Sn, snowAmt * smooth(0.4, 0.68, nz) * (h > 0.9 ? 0.4 : 1));
          cl[k * 3] = col.r; cl[k * 3 + 1] = col.g; cl[k * 3 + 2] = col.b;
        }
        ng.setAttribute('color', new THREE.BufferAttribute(cl, 3)); parts.push(ng);
      });
      let n2 = 0; for (const g of parts) n2 += g.attributes.position.count;
      const out = new THREE.BufferGeometry();
      for (const [a, k] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { const arr = new Float32Array(n2 * k); let o = 0; for (const g of parts) { arr.set(g.attributes[a].array, o); o += g.attributes[a].array.length; } out.setAttribute(a, new THREE.BufferAttribute(arr, k)); }
      return out;
    });
    function fir(x, z, H, R, o = {}) {
      const base = o.base === undefined ? 0.35 : o.base, n = o.n || Math.max(4, Math.round(H * 0.9)), v = o.v === undefined ? Math.floor(Math.random() * 3) : o.v, sn = o.snow || 0;
      const m = new THREE.Mesh(firGeo(`yfir${H}_${R}_${base}_${n}_${sn}_${o.dusty ? 1 : 0}_${v}`, H, R, base, n, sn, o.dusty, v), firMat());
      m.position.set(x, 0, z); m.rotation.y = rand(0, 6); m.castShadow = true; m.receiveShadow = true;
      if (o.lie) { m.rotation.set(0, rand(0, 6), PI / 2 - 0.1, 'YXZ'); m.position.y = R * 0.6; } // knocked over into the snow
      sc.add(m);
      if (!o.lie) cyl(K.root, 0.05 + R * 0.04, 0.08 + R * 0.05, base + 0.6, M().bark, x, (base + 0.6) / 2, z, 8);
      return tiersOf(H, R, base, n);
    }
    const BAUB = () => [M().red, M().gold, M().silver, M().green, M().blue];
    const shardG = () => SS.geo('yshard', () => new THREE.TetrahedronGeometry(0.03));
    function baubles(x, z, tiers, n, size, broken = 0.25) {
      for (let i = 0; i < n; i++) {
        const t = tiers[Math.floor(Math.random() * Math.max(1, tiers.length - 1))], a = rand(0, PI * 2), rr = t.R * rand(0.8, 0.95), y = t.yb - 0.03 - size;
        const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, s = size * rand(0.8, 1.25), m = pick(BAUB());
        if (Math.random() < broken) { // shattered: half a shell still on its hook, the rest in pieces underneath
          add(K.root, SS.geo('yhalf', () => new THREE.SphereGeometry(1, 10, 6, 0, PI)), m, px, y, pz, rand(0, 6), rand(-1, 1)).scale.setScalar(s);
          for (let k = 0; k < 4; k++) add(K.root, shardG(), m, px + rand(-0.5, 0.5), 0.015, pz + rand(-0.5, 0.5), rand(0, 6), rand(0, 6));
        } else add(K.root, BALL(), m, px, y, pz).scale.setScalar(s);
      }
    }

    // ---- light strings: every bulb is collected here, then drawn as a few instanced meshes per colour and circuit ----
    const LB = []; for (let i = 0; i < 9; i++) LB.push([]);
    const deadB = [], wires = []; let deadP = 0.12, strandN = 0;
    const rc = () => Math.floor(Math.random() * 3);
    const bulbAt = (p, ci, circ) => { if (Math.random() < deadP) deadB.push(p); else LB[circ * 3 + ci].push(p); };
    function strandPath(pts, circ = rc(), gap = 0.3) {
      let acc = 0, k = strandN++;
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = a.distanceTo(b); wires.push(a, b); if (L < 1e-4) continue; while (acc <= L) { const p = a.clone().lerp(b, acc / L); p.y -= 0.03; bulbAt(p, k++ % 3, circ); acc += gap; } acc -= L; }
    }
    function strand(a, b, sag = 0, circ, gap) { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); } strandPath(pts, circ, gap); }
    function helix(x, z, tiers, H, base, turns, circ, ph = 0) {
      const pts = [], N = Math.round(turns * 28);
      for (let i = 0; i <= N; i++) { const t = i / N, y = base + 0.15 + t * (H - base - 0.5), a = ph + t * turns * PI * 2, rr = radAt(tiers, y) * 0.95 + 0.02; pts.push(new V3(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr)); }
      strandPath(pts, circ, 0.26);
    }

    // ---- the Christmas market: wooden huts round the town tree, shut for the night ----
    const STALLS = ['GLÜHWEIN', 'LEBKUCHEN', 'HEISSE MARONEN', 'KERZEN', 'KRIPPENFIGUREN', 'BRATWURST', 'SPIELZEUG', 'CHRISTSTOLLEN', 'PUNSCH', 'HOLZKUNST', 'BAUMSCHMUCK'];
    const signM = {};
    const stallSign = (w) => signM[w] || (signM[w] = std(0xffffff, SS.tex(256, 48, (x, W2, H2) => { x.fillStyle = '#2a1a0e'; x.fillRect(0, 0, W2, H2); x.strokeStyle = '#8a6a3a'; x.lineWidth = 3; x.strokeRect(3, 3, W2 - 6, H2 - 6); word(x, w, W2 / 2, H2 / 2 + 2, w.length > 11 ? 20 : 26, '#d8c49a', 0, 'Georgia, serif', 'bold'); speck(x, W2, H2, 300, 0.3); }), 0.8));
    const heartGeo = () => SS.geo('yheart', () => { const s = new THREE.Shape(); s.moveTo(0, -0.1); s.bezierCurveTo(-0.13, -0.02, -0.1, 0.09, 0, 0.04); s.bezierCurveTo(0.1, 0.09, 0.13, -0.02, 0, -0.1); return new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false }); });
    const icis = [], stallTops = [], treeLamps = [];
    function stall(x, z) {
      const g = grp(x, z, Math.atan2(40 - x, 12 - z)), m = M(); // every hut faces the tree
      box(g, 1.9, 0.12, 1.5, m.stallDark, 0, 0.06, 0); box(g, 1.9, 2.4, 0.08, m.stall, 0, 1.2, -0.72);
      for (const s of [-1, 1]) { box(g, 0.08, 2.4, 1.5, m.stall, s * 0.93, 1.2, 0); box(g, 0.08, 0.34, 1.0, m.stall, s * 0.93, 2.55, 0); }
      box(g, 1.78, 0.95, 0.08, m.stall, 0, 0.47, 0.7); box(g, 1.95, 0.06, 0.4, m.stallDark, 0, 0.98, 0.62);
      for (const s of [-1, 1]) { box(g, 2.2, 0.06, 1.05, m.roof, 0, 2.6, s * 0.45, 0, s * 0.42); box(g, 2.16, 0.07, 0.98, m.snow, 0, 2.66, s * 0.44, 0, s * 0.42); }
      add(g, SS.geo('ystsign', () => new THREE.PlaneGeometry(1.7, 0.32)), stallSign(pick(STALLS)), 0, 2.16, 0.77).castShadow = false;
      if (Math.random() < 0.7) box(g, 1.76, 1.25, 0.05, m.shutter, 0, 1.62, 0.71); // shut for the night, and for good
      else { // left open: the goods still out, under a skin of snow
        for (let i = 0; i < 7; i++) { const k = Math.random(); if (k < 0.4) add(g, heartGeo(), m.ginger, rand(-0.7, 0.7), rand(1.4, 2.0), 0.7); else if (k < 0.7) cyl(g, 0.04, 0.035, 0.1, m.wax, rand(-0.8, 0.8), 1.06, rand(0.5, 0.75), 8); else box(g, 0.14, 0.1, 0.12, pick(m.wrap), rand(-0.8, 0.8), 1.06, rand(0.5, 0.75), rand(0, 3)); }
        box(g, 1.85, 0.03, 0.36, m.snow, 0, 1.025, 0.64);
      }
      if (Math.random() < 0.7) strand(toW(g, -1.05, 2.36, 0.95), toW(g, 1.05, 2.36, 0.95), 0.1);
      for (let i = 0; i < 4; i++) { const p = toW(g, rand(-1, 1), 2.36, 0.95); icis.push([p.x, p.y, p.z, rand(0.08, 0.35)]); }
      stallTops.push(toW(g, 0, 2.5, 0.9));
    }
    const starGeo = () => SS.geo('ystar', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, rr = i % 2 ? 0.16 : 0.42; if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }).translate(0, 0, -0.03); });
    function presents(x, z, R, n, snowy, rmin = 0.35) {
      const m = M();
      for (let i = 0; i < n; i++) {
        const a = rand(0, PI * 2), rr = rand(rmin, R), w = rand(0.22, 0.5), h = rand(0.14, 0.4), d = rand(0.22, 0.48), wm = pick(m.wrap), g = grp(x + Math.cos(a) * rr, z + Math.sin(a) * rr, rand(0, 3));
        if (Math.random() < 0.2) { box(g, w, h * 0.8, d, wm, 0, h * 0.4, 0); box(g, w * 0.92, 0.01, d * 0.92, m.stallDark, 0, h * 0.8 + 0.002, 0); box(g, w + 0.02, 0.05, d + 0.02, wm, w * 0.85, 0.06, 0.15, 0.6, 0, 0.35); } // torn open, and empty
        else { box(g, w, h, d, wm, 0, h / 2, 0); box(g, w + 0.012, h + 0.012, 0.05, m.ribbon, 0, h / 2, 0); box(g, 0.05, h + 0.014, d + 0.012, m.ribbon, 0, h / 2, 0); if (snowy) box(g, w * 0.96, 0.05, d * 0.96, m.snow, 0, h + 0.03, 0); }
      }
    }
    function bigTree(x, z, mall) { // the town tree in the market (and the store's tree under the broken glass roof)
      const H = mall ? 8.5 : 11, R = mall ? 2.0 : 2.4, base = 1.7, tiers = fir(x, z, H, R, { base, n: mall ? 8 : 10, snow: mall ? 0.55 : 0.85, v: mall ? 1 : 0 });
      baubles(x, z, tiers, mall ? 40 : 56, 0.12, 0.3);
      helix(x, z, tiers, H, base, mall ? 5.5 : 6.5, 0); helix(x, z, tiers, H, base, mall ? 4 : 5, 2, PI);
      const st = add(K.root, starGeo(), std(0x8a6a22, null, 0.35, { metalness: 0.7, emissive: 0x2a1e06 }), x, H + 0.3, z, 0, 0, 0.55);
      if (mall) { st.position.set(x + 1.7, 0.05, z + 1.9); st.rotation.set(-PI / 2 + 0.12, 0, rand(0, 6)); } // the star came down
      presents(x, z, R * 0.95, mall ? 9 : 12, !mall);
      treeLamps.push(new V3(x, H * 0.45, z));
    }
    function homeTree(x, z, church) {
      const m = M();
      if (church) { // the parish tree by the altar: straw stars and real candles clipped to the branches
        const H = 3.2, tiers = fir(x, z, H, 1.0, { base: 0.3, n: 5 });
        cyl(K.root, 0.25, 0.3, 0.3, m.stallDark, x, 0.15, z, 10);
        for (let i = 0; i < 14; i++) {
          const t = pick(tiers), a = rand(0, PI * 2), rr = t.R * 0.85, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
          if (i % 2) add(K.root, starGeo(), m.straw, px, t.yb - 0.1, pz, -a + PI / 2).scale.setScalar(0.22);
          else { cyl(K.root, 0.012, 0.012, 0.1, m.wax, px, t.yb + 0.1, pz, 6); if (Math.random() < 0.5) flameAt(new V3(px, t.yb + 0.15, pz), 0.7); }
        }
        return;
      }
      const tiers = fir(x, z, 1.9, 0.7, { base: 0.28, n: 4, dusty: true }); // a living-room tree, gone dusty: nobody has been home for a long time
      cyl(K.root, 0.2, 0.24, 0.25, m.stand, x, 0.125, z, 10);
      baubles(x, z, tiers, 10, 0.045, 0.3);
      helix(x, z, tiers, 1.9, 0.28, 4, 2, rand(0, 6));
      presents(x, z, 0.65, 4, false, 0.32);
    }
    const snowmen = [];
    function snowman(x, z) { // built by children on the afternoon of the 24th; it has been out here too long
      const m = M(), g = grp(x, z, rand(0, 6)), sm = m.dirtySnow;
      add(g, BALL(), sm, 0, 0.45, 0).scale.set(0.52, 0.48, 0.52); add(g, BALL(), sm, 0, 1.16, 0).scale.set(0.37, 0.34, 0.37);
      for (const y of [1.03, 1.19, 1.34]) if (Math.random() < 0.8) add(g, BALL(), m.coal, 0, y, Math.sqrt(Math.max(0, 0.1369 - (y - 1.16) ** 2 * 1.184)) + 0.005).scale.setScalar(0.035);
      for (const s of [-1, 1]) cyl(g, 0.015, 0.02, 0.8, m.bark, s * 0.6, 1.3, 0, 5).rotation.z = s * (s > 0 ? 1.0 : 2.3); // one arm raised, one hanging
      cyl(g, 0.28, 0.31, 0.09, m.scarf, 0, 1.49, 0, 14); box(g, 0.1, 0.4, 0.04, m.scarf, 0.15, 1.31, 0.31, 0, 0.1, 0.2);
      const h = new THREE.Group(); h.position.set(x, 1.74, z); h.rotation.y = rand(0, 6); sc.add(h); // the head is its own: it turns when you are not looking
      const hm = (geo, mat, px, py, pz, s) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); if (s) o.scale.setScalar(s); o.castShadow = true; h.add(o); return o; };
      const on = (px, py) => Math.sqrt(Math.max(0, 0.0729 - px * px - py * py)); // a point on the face (the head is 27 cm across)
      hm(BALL(), sm, 0, 0, 0).scale.set(0.27, 0.255, 0.27);
      for (const s of [-1, 1]) hm(BALL(), m.hollow, s * 0.095, 0.065, on(s * 0.095, 0.065) - 0.012).scale.set(s > 0 ? 0.042 : 0.05, s > 0 ? 0.05 : 0.06, 0.03); // two hollows pushed in with a thumb, not the same size
      const st = hm(SS.geo('ystreak', () => new THREE.BoxGeometry(0.012, 0.13, 0.01)), m.gore, -0.095, -0.015, on(-0.095, -0.015) + 0.002); st.rotation.x = -0.25; // something ran from one of them
      const nose = hm(SS.geo('ynose', () => new THREE.ConeGeometry(0.035, 0.22, 8).rotateX(PI / 2).translate(0, 0, 0.11)), m.carrot, 0.01, 0, 0.24); nose.rotation.set(0.75, 0.2, 0); nose.scale.z = 0.7; // the carrot has slipped and hangs down
      hm(BALL(), m.hollow, 0, -0.115, on(0, -0.115) - 0.015).scale.set(0.085, 0.07, 0.04); // a mouth dug out wide open, as if it were screaming
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, px = Math.cos(a) * 0.09, py = -0.115 + Math.sin(a) * 0.075; hm(BALL(), m.coal, px, py, on(px, py) + 0.004, rand(0.012, 0.02)); } // ringed with bits of coal like teeth
      snowmen.push({ h, x, z });
    }
    // ---- the graveyard ----
    const NAMES = ['FAMILIE HOFER', 'ANNA BRANDT|1931 – 1999', 'JOSEF KRAMER|1940 – 2011', 'LENA WEBER|2016 – 24.12.', 'HIER RUHT|IN FRIEDEN', 'MARIA LANG|1952 – 2019', 'UNSER KIND|✝', 'KARL & ROSA|SEIDL'];
    let graveM = null;
    const gm = (i) => (graveM || (graveM = NAMES.map((n) => std(0xffffff, SS.tex(96, 80, (x, w, h) => { x.fillStyle = '#4a4842'; x.fillRect(0, 0, w, h); speck(x, w, h, 600, 0.25); n.split('|').forEach((l, k) => word(x, l, w / 2, 28 + k * 20, l.length > 12 ? 9 : 12, 'rgba(20,18,16,0.85)', 0, 'Georgia, serif', 'bold')); }), 0.9))))[i];
    function grave(x, z, c, r) {
      const m = M(), g = grp(x + rand(-0.2, 0.2), z - 0.3, rand(-0.12, 0.12)), st = grp(0, 0, 0, g);
      if (Math.random() < 0.3) st.rotation.z = rand(-0.18, 0.18); if (Math.random() < 0.2) st.rotation.x = rand(-0.15, 0.1);
      box(st, 0.72, 0.85, 0.16, m.stone, 0, 0.42, 0); cyl(st, 0.36, 0.36, 0.16, m.stone, 0, 0.85, 0, 16).rotation.x = PI / 2;
      add(st, SS.geo('ygplate', () => new THREE.PlaneGeometry(0.56, 0.46)), gm(Math.floor(hash(c, r) * NAMES.length)), 0, 0.56, 0.082).castShadow = false;
      add(st, BALL(), m.snow, 0, 1.2, 0).scale.set(0.3, 0.06, 0.09);
      add(g, HEMI(), m.snow, 0, 0, 0.75).scale.set(0.42, 0.16, 0.8);
      if (Math.random() < 0.4) { cyl(g, 0.05, 0.05, 0.13, m.redWax, 0.22, 0.065, 0.3, 8); flameAt(toW(g, 0.22, 0.14, 0.3), 0.8); } // a grave candle, still burning
    }
    function openGrave(x, z) { // freshly dug, in the snow, on Christmas Eve
      const m = M(); add(K.root, HEMI(), m.dirt, x + 1.35, 0, z - 0.1).scale.set(0.55, 0.4, 0.9);
      const s = grp(x + 1.0, z + 0.6, 0.5); box(s, 0.04, 1.0, 0.04, K.PM.wood, 0, 0.5, 0, 0, 0, 0.5); box(s, 0.22, 0.28, 0.02, m.iron, 0.26, 0.1, 0, 0, 0, 0.5);
      const t = grp(x - 1.4, z - 0.4, 0.3); box(t, 0.72, 0.16, 0.9, m.stone, 0, 0.08, 0); add(t, SS.geo('ygplate', () => new THREE.PlaneGeometry(0.56, 0.46)), gm(3), 0, 0.165, 0, 0, -PI / 2).castShadow = false; // the stone that was on it
    }
    // ---- St. Nikolaus: pews, the altar, the organ, candles, the crib ----
    function pew(x, z) {
      const m = M(), g = grp(x, z, 0);
      box(g, 1.98, 0.06, 0.42, m.stallDark, 0, 0.45, 0.05); box(g, 1.98, 0.5, 0.05, m.stallDark, 0, 0.8, -0.2); box(g, 1.98, 0.04, 0.14, m.stallDark, 0, 0.78, -0.3); box(g, 1.98, 0.08, 0.16, m.stallDark, 0, 0.12, 0.45);
      for (const s of [-1, 1]) box(g, 0.06, 0.95, 0.5, m.stallDark, s * 0.97, 0.47, -0.02);
      if (Math.random() < 0.5) { const k = Math.random(), px = rand(-0.7, 0.7); if (k < 0.35) box(g, 0.15, 0.04, 0.21, pick([m.ribbon, m.coal]), px, 0.5, 0.05, rand(0, 3)); else if (k < 0.55) box(g, 0.3, 0.2, 0.1, m.coal, px, 0.58, 0.05, rand(0, 3)); else if (k < 0.75) box(g, 0.08, 0.03, 0.2, m.ribbon, px, 0.49, 0.1, rand(0, 3)); else box(g, 0.08, 0.06, 0.16, m.coat, px, 0.03, 0.3, rand(0, 3)); } // a hymn book, a handbag, a glove, a child's shoe
    }
    function altar(x, z) {
      const m = M(), g = grp(x, z, 0);
      box(g, 3.2, 1.0, 1.0, m.stone, 0, 0.5, 0); box(g, 3.3, 0.08, 1.1, m.stoneDark, 0, 1.04, 0);
      box(g, 3.36, 0.02, 1.14, m.cloth, 0, 1.09, 0); box(g, 3.36, 0.5, 0.02, m.cloth, 0, 0.85, 0.57);
      box(g, 0.6, 0.004, 0.5, K.PM.stain, 0.6, 1.102, 0.1); box(g, 0.22, 0.42, 0.004, K.PM.stain, 0.75, 0.86, 0.582); // something spilled across the cloth and ran down the front
      for (const s of [-1, 1]) { cyl(g, 0.05, 0.09, 0.5, m.gold, s * 1.3, 1.35, -0.25, 10); cyl(g, 0.035, 0.035, 0.32, m.wax, s * 1.3, 1.76, -0.25, 8); }
      flameAt(toW(g, -1.3, 1.93, -0.25));
      add(g, SS.geo('ywreath', () => new THREE.TorusGeometry(0.28, 0.07, 6, 16).rotateX(PI / 2)), m.needle, 0, 1.17, 0.15); // the Advent wreath, all four candles burnt low
      for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2, h = 0.26 - i * 0.05, px = Math.cos(a) * 0.28, pz = 0.15 + Math.sin(a) * 0.28; cyl(g, 0.03, 0.03, h, m.redWax, px, 1.17 + h / 2, pz, 8); if (i < 2) flameAt(toW(g, px, 1.17 + h, pz), 0.8); }
      const cg = grp(41, 48.93, 0); cg.position.y = 5.4; cg.rotation.z = 0.2; box(cg, 0.14, 1.8, 0.06, m.stallDark, 0, 0, 0); box(cg, 1.0, 0.14, 0.06, m.stallDark, 0, 0.4, 0); // the cross over the back door hangs crooked
    }
    function organ(x, z) {
      const m = M(), g = grp(x, z, 0);
      box(g, 1.9, 0.95, 0.55, m.stallDark, 0, 0.47, 0.55); box(g, 1.2, 0.05, 0.25, m.cloth, 0, 0.82, 0.18); box(g, 1.0, 0.45, 0.3, m.stallDark, 0, 0.22, -0.4);
      for (let i = 0; i < 9; i++) { const h = 1.4 + Math.sin(i / 8 * PI) * 1.8; cyl(g, 0.07, 0.07, h, m.pipe, -0.84 + i * 0.21, 0.95 + h / 2, 0.72, 10); }
    }
    function votive(x, z) { // a rack of red votive glasses, half of them still lit
      const m = M(), g = grp(x, z, 0);
      for (const [y, d] of [[0.82, 0.1], [0.97, -0.1]]) box(g, 1.3, 0.04, 0.22, m.iron, 0, y, d);
      for (const s of [-1, 1]) box(g, 0.04, 0.95, 0.04, m.iron, s * 0.63, 0.47, 0);
      for (let i = 0; i < 20; i++) { const row = i < 10 ? 0 : 1, px = -0.54 + (i % 10) * 0.12, y = row ? 0.99 : 0.84, pz = row ? -0.1 : 0.1; cyl(g, 0.03, 0.028, 0.07, m.redGlass, px, y + 0.035, pz, 8); if (Math.random() < 0.55) flameAt(toW(g, px, y + 0.06, pz), 0.6); }
      box(g, 0.25, 0.25, 0.25, m.iron, 0.4, 0.12, 0.3); // the offering box, forced open
    }
    function nativity(x, z) { // the crib: the manger is empty
      const m = M(), g = grp(x, z, PI);
      box(g, 1.8, 1.3, 0.05, m.stall, 0, 0.65, -0.6); for (const s of [-1, 1]) box(g, 0.05, 1.1, 1.0, m.stall, s * 0.88, 0.55, -0.1);
      for (const s of [-1, 1]) box(g, 2.0, 0.05, 0.75, m.roof, 0, 1.42, -0.1 + s * 0.33, 0, s * 0.5);
      box(g, 1.7, 0.03, 1.0, m.straw, 0, 0.015, -0.1); box(g, 0.42, 0.22, 0.26, m.stall, 0, 0.2, 0); box(g, 0.36, 0.04, 0.2, m.straw, 0, 0.32, 0);
      const fig = (px, pz, h, ry, headless) => { const f = grp(px, pz, ry, g); add(f, SS.geo('yrobe', () => new THREE.CylinderGeometry(0.07, 0.16, 1, 10).translate(0, 0.5, 0)), m.plaster, 0, 0, 0).scale.set(1, h * 0.85, 1); if (!headless) add(f, BALL(), m.plaster, 0, h * 0.85 + 0.07, 0).scale.setScalar(0.075); };
      fig(-0.5, -0.15, 0.8, 0.3); fig(0.52, -0.2, 0.92, -0.3, true); add(g, BALL(), m.plaster, 0.75, 0.07, 0.45).scale.setScalar(0.075); fig(0.25, 0.42, 0.7, PI); // a head on the floor; a shepherd turned to the wall
    }
    // ---- the department store ----
    function teddy(p, x, y, z, fallen) {
      const m = M(), t = grp(x, z, rand(-0.5, 0.5), p); t.position.y = y; if (fallen) t.rotation.x = 1.4;
      add(t, BALL(), m.fur, 0, 0.12, 0).scale.set(0.11, 0.13, 0.09); add(t, BALL(), m.fur, 0, 0.3, 0.01).scale.setScalar(0.08);
      for (const s of [-1, 1]) { add(t, BALL(), m.fur, s * 0.06, 0.37, 0).scale.setScalar(0.03); if (s < 0 || Math.random() < 0.5) add(t, BALL(), m.coal, s * 0.03, 0.31, 0.075).scale.setScalar(0.012); }
    }
    function toyShelf(x, z, c, r) {
      const m = M(), g = grp(x, z, K.wallDir(c, r));
      for (const s of [-1, 1]) box(g, 0.05, 1.9, 0.5, m.iron, s * 0.85, 0.95, 0);
      for (const y of [0.2, 0.8, 1.4]) { box(g, 1.75, 0.04, 0.5, K.PM.woodPale, 0, y, 0); for (let i = 0; i < 4; i++) if (Math.random() < 0.7) { if (Math.random() < 0.55) { const h = rand(0.2, 0.4); box(g, rand(0.2, 0.34), h, 0.25, pick(m.wrap), -0.6 + i * 0.4, y + 0.02 + h / 2, 0, rand(-0.2, 0.2)); } else teddy(g, -0.6 + i * 0.4, y + 0.02, 0); } }
      if (Math.random() < 0.6) teddy(g, rand(-0.6, 0.6), 0.1, 0.55, true);
    }
    function mannequin(x, z) { // in a Santa coat, one arm gone, its head turned the wrong way
      const m = M(), g = grp(x, z, rand(0, 6));
      cyl(g, 0.22, 0.26, 0.04, m.iron, 0, 0.02, 0, 12);
      for (const s of [-1, 1]) cyl(g, 0.06, 0.05, 0.8, m.mannequin, s * 0.09, 0.44, 0, 8);
      cyl(g, 0.16, 0.17, 0.22, m.mannequin, 0, 0.92, 0, 10); cyl(g, 0.19, 0.14, 0.6, m.coat, 0, 1.32, 0, 10); cyl(g, 0.05, 0.05, 0.1, m.mannequin, 0, 1.66, 0, 8);
      cyl(g, 0.045, 0.04, 0.6, m.coat, -0.24, 1.32, 0, 8).rotation.z = -0.15;
      cyl(g, 0.045, 0.04, 0.6, m.mannequin, rand(0.4, 0.8), 0.05, rand(-0.5, 0.5), 8).rotation.set(PI / 2, rand(0, 3), 0);
      add(g, BALL(), m.mannequin, 0, 1.82, 0).scale.set(0.1, 0.13, 0.11);
      add(g, SS.geo('yhat', () => new THREE.ConeGeometry(0.11, 0.28, 10).translate(0, 0.14, 0)), m.coat, 0.02, 1.9, 0, 0, 0, -0.5); add(g, BALL(), m.cloth, 0.15, 2.03, 0).scale.setScalar(0.035);
    }
    function sarcophagus(x, z) { const m = M(), g = grp(x, z, Math.random() < 0.5 ? 0 : PI / 2); box(g, 0.95, 0.75, 2.0, m.stone, 0, 0.375, 0); box(g, 0.8, 0.01, 1.85, m.coal, 0, 0.755, 0); box(g, 1.05, 0.14, 2.1, m.stoneDark, 0.42, 0.83, 0.35, 0.22); } // the lid pushed aside
    function dinner(x, z, c, r) { // Christmas dinner, laid and never eaten
      K.table(x, z, c, r); const m = M(), g = grp(x, z, 0);
      add(g, BALL(), m.ginger, 0, 0.84, 0).scale.set(0.16, 0.09, 0.12);
      for (const s of [-1, 1]) cyl(g, 0.02, 0.02, 0.2, m.redWax, s * 0.3, 0.88, 0.15, 6);
      flameAt(new V3(x - 0.3, 0.99, z + 0.15), 0.8);
    }
    function sled(x, z) { const m = M(), g = grp(x, z, rand(-0.5, 0.5)); for (const s of [-1, 1]) { box(g, 0.04, 0.05, 1.1, m.iron, s * 0.22, 0.03, 0); for (const q of [-0.35, 0.35]) box(g, 0.04, 0.2, 0.04, K.PM.wood, s * 0.22, 0.13, q); } box(g, 0.5, 0.04, 0.9, K.PM.wood, 0, 0.24, 0); box(g, 0.46, 0.05, 0.86, m.snow, 0, 0.285, 0); box(g, 0.02, 0.02, 0.6, m.ribbon, 0.1, 0.05, 0.8, 0.3); }
    function fenceY(x, z, c, r, zn) {
      const m = M(), ax = ('f.'.includes(och(c - 1, r)) && 'f.'.includes(och(c + 1, r))) || och(c - 1, r) === 'f' || och(c + 1, r) === 'f';
      if (zn === 'house') { // a white picket fence, buried to the knees
        const g = grp(x, z, ax ? 0 : PI / 2); box(g, S, 0.06, 0.04, m.fence, 0, 0.35, 0); box(g, S, 0.06, 0.04, m.fence, 0, 0.8, 0);
        for (let i = 0; i < 9; i++) { box(g, 0.09, 1.05, 0.03, m.fence, -0.9 + i * 0.225, 0.52, 0.03, 0, 0, Math.random() < 0.1 ? rand(-0.3, 0.3) : 0); box(g, 0.1, 0.05, 0.05, m.snow, -0.9 + i * 0.225, 1.07, 0.03); }
        box(g, S, 0.05, 0.08, m.snow, 0, 0.84, 0); return;
      }
      const along = och(c, r + 1) === '^' || och(c, r - 1) === '^' ? true : ax;
      K.railing(x, z, along); box(grp(x, z, along ? 0 : PI / 2), S, 0.05, 0.08, m.snow, 0, 1.1, 0);
    }
    function clutter(x, z, c, r, zn) {
      const m = M();
      if (zn === 'church') { if (c < 20) votive(x, z); else nativity(x, z); return true; }
      if (zn === 'mall') { mannequin(x, z); return true; }
      if (zn === 'crypt') { sarcophagus(x, z); return true; }
      if (zn === 'house') { if (roofedAny(c, r)) dinner(x, z, c, r); else sled(x, z); return true; }
      if (zn === 'market') { const ry = Math.atan2(40 - x, 12 - z); K.bench(x, z, ry, K.PM.wood); const g = grp(x, z, ry); box(g, 1.6, 0.05, 0.4, m.snow, 0, 0.5, 0); box(g, 1.6, 0.04, 0.06, m.snow, 0, 0.97, -0.2); return true; }
      if (open(c, r) && zn !== 'hosp') { const ry = K.wallDir(c, r); K.bins(x, z, ry); const g = grp(x, z, ry); for (const s of [-1, 1]) box(g, 0.58, 0.06, 0.66, m.snow, s * 0.36, 1.06, 0); return true; }
      return false;
    }
    let altarDone = false;
    Y.prop = (ch, c, r, zn) => {
      const x = c * S, z = r * S;
      switch (ch) {
        case 'm': stall(x, z); return true;
        case 'X': bigTree(x, z, zn === 'mall'); return true;
        case 'C': homeTree(x, z, zn === 'church'); return true;
        case 'N': snowman(x, z); return true;
        case 'u': grave(x, z, c, r); return true;
        case 'l': if (zn === 'church') { pew(x, z); return true; } return false;
        case 't': if (zn === 'church') { if (!altarDone) { altarDone = true; altar(x + S / 2, z); } return true; } return false;
        case 's': if (zn === 'church') { organ(x, z); return true; } if (zn === 'mall') { toyShelf(x, z, c, r); return true; } return false;
        case 'x': return clutter(x, z, c, r, zn);
        case 'T': fir(x + rand(-0.2, 0.2), z + rand(-0.2, 0.2), pick([5, 6, 7]), pick([1.4, 1.7]), { snow: 0.8, base: 0.5 }); return true;
        case 'f': fenceY(x, z, c, r, zn); return true;
        case '^': if (zn === 'graveyard') openGrave(x, z); return false;
      }
      return false;
    };
    Y.carSnow = (g) => { // a cap of snow, or buried to the roof
      const m = M();
      if (Math.random() < 0.4) { add(g, HEMI(), m.snow, 0, 0, 0).scale.set(1.15, 1.32, 2.5); return; }
      add(g, BALL(), m.snow, 0, 1.44, -0.25).scale.set(0.78, 0.12, 1.0); add(g, BALL(), m.snow, 0, 0.93, 1.45).scale.set(0.82, 0.09, 0.72); add(g, BALL(), m.snow, 0, 0.93, -1.75).scale.set(0.82, 0.09, 0.45);
      add(g, HEMI(), m.snow, Math.random() < 0.5 ? 1.0 : -1.0, 0, rand(-1, 1)).scale.set(0.5, 0.45, 1.6);
    };
    Y.vehicleSnow = (g) => { const u = g.userData; if (u.len) box(g, u.Wd * 0.92, 0.12, u.len * 0.95, M().snow, 0, u.H - 0.1, 0); };
    Y.vsign = (kind) => (kind === 'bus' ? '14  BETRIEBSHOF' : kind === 'tram' ? '7  NICHT EINSTEIGEN' : 'KEIN HALT');
    Y.ladder = (c, r) => zone(c, r) === 'graveyard' || (zone(c, r) === 'house' && open(c, r));
    Y.secretKey = (c, r) => (zone(c, r) === 'mall' ? 'iYmall' : zone(c - 1, r) === 'crypt' ? 'iYcrypt' : null);
    Y.doorCol = (zn) => (zn === 'mall' ? std(0x5a1a14, null, 0.6) : zn === 'crypt' ? std(0x2a1a10, null, 0.8) : null);
    Y.balcony = (g) => { // snow on the slab and the rail; on some, a string of lights hung for the holidays
      const m = M(); box(g, 1.7, 0.05, 0.9, m.snow, 0, 0.165, 0); box(g, 1.72, 0.05, 0.07, m.snow, 0, 1.045, 0.43);
      if (Math.random() < 0.25) { g.updateMatrixWorld(true); const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(g.localToWorld(new V3(-0.82 + t * 1.64, 0.98 - Math.sin(t * PI * 2) ** 2 * 0.12, 0.45))); } strandPath(pts); }
    };

    // ================= dressing the town =================
    const bulbMeshes = [], UPV = new V3(0, 1, 0);
    const glowTex = () => SS.tex(32, 32, (x, w, h) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    function buildStrings() {
      const bg = SS.geo('ybulb', () => new THREE.SphereGeometry(0.035, 6, 4).scale(1, 1.5, 1)), m4 = new THREE.Matrix4(), gt = glowTex();
      for (let i = 0; i < 9; i++) {
        const list = LB[i]; if (!list.length) continue; const ci = i % 3, circ = Math.floor(i / 3);
        const mat = new THREE.MeshBasicMaterial({ color: COLS[ci] }), mesh = new THREE.InstancedMesh(bg, mat, list.length);
        list.forEach((p, k) => mesh.setMatrixAt(k, m4.makeTranslation(p.x, p.y, p.z))); mesh.frustumCulled = false; sc.add(mesh);
        const pm = new THREE.PointsMaterial({ color: COLS[ci], map: gt, size: 0.5, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
        const pts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(list), pm); pts.frustumCulled = false; sc.add(pts);
        bulbMeshes.push({ mat, pm, circ, base: new THREE.Color(COLS[ci]) });
      }
      if (deadB.length) { const mesh = new THREE.InstancedMesh(bg, std(0x2a1a14, null, 0.2, { metalness: 0.3 }), deadB.length); deadB.forEach((p, k) => mesh.setMatrixAt(k, m4.makeTranslation(p.x, p.y, p.z))); mesh.frustumCulled = false; sc.add(mesh); }
      if (wires.length) { const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: 0x0a0c08 })); l.frustumCulled = false; sc.add(l); }
    }
    let snowPts = null; const SN = mobile ? 700 : 1800, sp = new Float32Array(SN * 3), sv = new Float32Array(SN * 2);
    const roofTop = (x, z) => (game.isRoofed(x, z) ? Y.ceilH(Math.round(x / S), Math.round(z / S)) + 0.4 : 0); // no snow under a roof (the nave is taller)
    const snowAt = (i, cam, top) => { const x = cam.x + rand(-16, 16), z = cam.z + rand(-16, 16); let y = top ? rand(11, 15) : rand(0, 15); const rt = roofTop(x, z); if (y < rt) y = rand(rt, 15); sp[i * 3] = x; sp[i * 3 + 1] = y; sp[i * 3 + 2] = z; sv[i * 2] = rand(0.7, 1.4); sv[i * 2 + 1] = rand(0, 6.3); };
    Y.dress = () => {
      const m = M();
      // ---- strings of lights ----
      for (const [x0, x1] of [[2, 20], [74, 92]]) for (let x = x0; x < x1; x += 6) { strand(new V3(x, 6, 25.05), new V3(x + 3, 6, 32.95), 1.2); strand(new V3(x + 3, 6, 32.95), new V3(x + 6, 6, 25.05), 1.2); } // zig-zag over the main street
      const top = new V3(40, 10.3, 12); // from the top of the town tree out to the huts
      for (const p of stallTops) if (Math.random() < 0.6) { const d = p.clone().sub(top).setY(0).normalize().multiplyScalar(0.5); strand(top.clone().add(d), p, 1.0, 0, 0.35); }
      const at = new V3(82, 8.1, 44); // the store's tree to the galleries round the atrium
      for (const [x, z] of [[79.05, 41.6], [79.05, 46.4], [86.95, 41.6], [86.95, 46.4], [82, 41.05], [82, 46.95]]) strand(at, new V3(x, 6.8, z), 0.6, 1);
      for (const [a, b, house] of eaves) { // scalloped along the eaves of the houses; icicles under every eave
        if (house) { const n = Math.max(1, Math.round(a.distanceTo(b) / 2.5)); for (let i = 0; i < n; i++) strand(a.clone().lerp(b, i / n), a.clone().lerp(b, (i + 1) / n), 0.18, i % 2 ? 2 : 0); }
        for (let t = rand(0, 0.05); t < 1; t += rand(0.02, 0.1)) { const p = a.clone().lerp(b, t); icis.push([p.x, p.y, p.z, rand(0.1, 0.7)]); }
      }
      strand(new V3(38.6, 3.45, 32.8), new V3(43.4, 3.45, 32.8), 0.4, 2); // over the church doors
      deadP = 0.45;
      for (let x = 66; x < 114; x += 3) strand(new V3(x, 2.85, 11.08), new V3(x + 3, 2.85, 11.08), 0.3, 2); // the hospital corridor
      for (let z = 36; z < 56; z += 3) strand(new V3(13.08, 2.8, z), new V3(13.08, 2.8, z + 3), 0.25, 2); // the school corridor
      deadP = 0.9;
      for (const [x0, z0, x1, z1] of [[6, 26.3, 13, 25.6], [55, 32.4, 61, 31.8], [36, 9, 39, 7.6], [97, 32.5, 103, 33]]) { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new V3(x0 + (x1 - x0) * t + rand(-0.2, 0.2), 0.035, z0 + (z1 - z0) * t + rand(-0.3, 0.3))); } strandPath(pts, 2); } // pulled down, lying in the snow
      for (const [x, z] of [[24, 30.2], [92, 31]]) { // a big wire star from over the street, fallen
        const g = grp(x, z, rand(0, 6)), pts = [];
        for (let i = 0; i <= 10; i++) { const a = i * PI / 5, rr = i % 2 ? 0.35 : 0.9; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
        for (let i = 0; i < 10; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; box(g, Math.hypot(bx - ax, bz - az), 0.03, 0.03, m.iron, (ax + bx) / 2, 0.05, (az + bz) / 2, -Math.atan2(bz - az, bx - ax)); }
        strandPath(pts.map(([px, pz]) => toW(g, px, 0.08, pz)), 2, 0.12);
      }
      deadP = 0.12;
      // ---- the market gate ----
      const ag = grp(40, 24.4, 0);
      for (const s of [-1, 1]) { box(ag, 0.22, 5.2, 0.22, m.stallDark, s * 4.8, 2.6, 0); box(ag, 0.3, 0.06, 0.3, m.snow, s * 4.8, 5.23, 0); }
      box(ag, 9.8, 0.14, 0.18, m.stallDark, 0, 5.1, 0); box(ag, 9.8, 0.06, 0.24, m.snow, 0, 5.2, 0);
      const letters = [...'WEIHNACHTSMARKT'], dead = new Set([2, 11]);
      const archTex = SS.tex(512, 64, (x, w, h) => { x.fillStyle = '#140c08'; x.fillRect(0, 0, w, h); letters.forEach((L, i) => word(x, L, 32 + i * 32, h / 2 + 3, 40, dead.has(i) ? '#3a2a1a' : '#e8c070', 0, 'Georgia, serif')); });
      const archLit = SS.tex(512, 64, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); letters.forEach((L, i) => { if (!dead.has(i)) word(x, L, 32 + i * 32, h / 2 + 3, 40, '#ffb850', 0, 'Georgia, serif'); }); });
      Y.archM = new THREE.MeshStandardMaterial({ map: archTex, emissive: 0xffffff, emissiveMap: archLit, emissiveIntensity: 0.9, roughness: 0.8 });
      for (const s of [-1, 1]) { const b = new THREE.Mesh(SS.geo('yarch', () => new THREE.PlaneGeometry(9.2, 1.0)), Y.archM); b.position.set(40, 4.5, 24.4 + s * 0.1); b.rotation.y = s > 0 ? 0 : PI; sc.add(b); }
      strand(new V3(35.4, 5.02, 24.6), new V3(44.6, 5.02, 24.6), 0.05, 0);
      // ---- the department store's red sign, one letter dead ----
      const neon = [...'KAUFHAUS BRENNER'];
      const neonTex = (lit) => SS.tex(512, 64, (x, w, h) => { x.fillStyle = lit ? '#000' : '#0c0c0e'; x.fillRect(0, 0, w, h); if (lit) { x.shadowColor = '#ff2a1a'; x.shadowBlur = 12; } neon.forEach((L, i) => { if (!lit || i !== 6) word(x, L, 24 + i * 29.5, h / 2 + 2, 36, i === 6 ? '#3a1a1a' : lit ? '#ff6a5a' : '#a83a30'); }); });
      Y.neonM = new THREE.MeshStandardMaterial({ map: neonTex(false), emissive: 0xffffff, emissiveMap: neonTex(true), emissiveIntensity: 1.1, roughness: 0.6 });
      const nm = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.9), Y.neonM); nm.position.set(82, 4.4, 32.93); nm.rotation.y = PI; sc.add(nm);
      // ---- snow drifted against every wall, banks along the kerbs, icicles ----
      const drift = [], bank = [], q = new THREE.Quaternion(), e = new THREE.Euler();
      const put = (list, x, z, ry, sx, sy, sz) => list.push(new THREE.Matrix4().compose(new V3(x, 0, z), q.setFromEuler(e.set(0, ry, 0)).clone(), new V3(sx, sy, sz)));
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (!open(c, r) || och(c, r) === '^') continue; const ft = game.floorType(c, r);
        for (const [dc, dr] of DIR4) {
          const nc = c + dc, nr = r + dr, al = rand(-0.6, 0.6);
          if (K.solid(nc, nr) && ft !== '=' && Math.random() < 0.7) put(drift, c * S + (dc ? dc * 0.98 : al), r * S + (dr ? dr * 0.98 : al), dc ? PI / 2 : 0, rand(0.7, 1.2), rand(0.18, 0.42), rand(0.35, 0.6));
          if (ft === '-' && game.floorType(nc, nr) === '=') put(bank, c * S + dc * 0.85, r * S + dr * 0.85, dc ? PI / 2 : 0, rand(0.9, 1.2), rand(0.22, 0.38), rand(0.3, 0.42));
        }
        if (K.solid(c, r - 1) || K.solid(c, r + 1) || K.solid(c - 1, r) || K.solid(c + 1, r)) for (const [dc, dr] of DIR4) if (K.solid(c + dc, r + dr) && Math.random() < 0.3) for (let k = Math.floor(rand(3, 8)); k > 0; k--) { const al = rand(-0.95, 0.95); icis.push([c * S + (dc ? dc * 0.97 : al), WALL_H - 0.02, r * S + (dr ? dr * 0.97 : al), rand(0.08, 0.45)]); }
      }
      for (const [x, z, s] of [[18, 66.3, 1], [17.2, 67.2, 0.6], [98, 66.3, 1], [98.8, 67.1, 0.7]]) put(drift, x, z, 0, s, 0.25 * s, 0.8 * s); // blown down the metro stairs
      const dg = HEMI();
      if (drift.length) game.instanced(dg, m.snow, drift, false);
      if (bank.length) game.instanced(dg, std(0x8e939c, null, 0.9, { plain: true }), bank, false);
      for (const [x, z] of [[18, 66], [98, 66]]) for (let k = 0; k < 7; k++) icis.push([x + rand(-0.9, 0.9), WALL_H - 0.02, z + rand(-0.4, 0.9), rand(0.1, 0.5)]);
      if (icis.length) game.instanced(SS.geo('yicicle', () => new THREE.ConeGeometry(0.03, 1, 5).rotateX(PI).translate(0, -0.5, 0)), m.ice, icis.map(([x, y, z, l]) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion(), new V3(rand(0.6, 1.3), l, rand(0.6, 1.3)))), false);
      // ---- footprints: to the church door and no further, small ones to the tree, red ones out of a house ----
      const bootTex = SS.tex(32, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 21, 10, 18, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(16, 52, 9, 10, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) x.fillRect(rand(0, w), rand(0, h), 2, 2); for (let y = 6; y < 40; y += 6) x.fillRect(6, y, 20, 1.5); });
      const trails = { boot: [], child: [], blood: [] };
      const trail = (pts, kind, stride = 0.72) => { let side = 1, acc = 0; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; while (acc <= L) { trails[kind].push([ax + dx * acc - dz * side * 0.11, az + dz * acc + dx * side * 0.11, Math.atan2(-dx, -dz) + rand(-0.12, 0.12)]); side = -side; acc += kind === 'child' ? stride * 0.6 : stride; } acc -= L; } };
      trail([[36, 20.5], [38.5, 26], [41, 32.3]], 'boot');
      trail([[33, 23.5], [36, 19], [39.2, 15.2]], 'child'); box(K.root, 0.1, 0.03, 0.13, m.ribbon, 39.5, 0.03, 15.0, 0.6); // a red mitten where they stop
      trail([[100, 44.8], [100, 46.2], [106, 46.2], [106, 33.5], [105, 27.5]], 'blood');
      trail([[41, 50.8], [41, 53.5], [40.2, 56.6]], 'boot'); // out of the back door, to the open grave
      { const pts = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * PI * 3; pts.push([40 + Math.cos(a) * 2.9, 12 + Math.sin(a) * 2.9]); } trail(pts, 'boot', 0.8); } // round and round the tree
      trail([[57, 44.5], [62, 44], [66.3, 43.3]], 'boot');
      const fpG = SS.geo('yfoot', () => new THREE.PlaneGeometry(0.13, 0.3).rotateX(-PI / 2));
      for (const k in trails) { const list = trails[k]; if (!list.length) continue; const s = k === 'child' ? 0.6 : 1; game.instanced(fpG, new THREE.MeshStandardMaterial({ map: bootTex, color: k === 'blood' ? 0x5a0606 : 0x3a4458, transparent: true, opacity: k === 'blood' ? 0.85 : 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.9 }), list.map(([x, z, a]) => new THREE.Matrix4().compose(new V3(x, 0.012, z), new THREE.Quaternion().setFromAxisAngle(UPV, a), new V3(s, 1, s))), false); }
      // ---- blood in the snow, half covered again by fresh snow ----
      const deco = new THREE.Group(), plane = SS.geo('yplane', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2));
      const bloodM = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, roughness: 0.6, map: SS.tex(128, 128, (x, w, h) => {
        x.clearRect(0, 0, w, h); blot(x, 64, 64, 52, '150,40,50', 0.35); for (let i = 0; i < 7; i++) blot(x, 64 + rand(-30, 30), 64 + rand(-30, 30), rand(8, 22), '110,4,6', 0.9);
        x.fillStyle = 'rgba(100,0,4,0.9)'; for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(64 + rand(-55, 55), 64 + rand(-55, 55), rand(1, 3.5), 0, 7); x.fill(); }
        x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.6)'; for (let i = 0; i < 600; i++) x.fillRect(rand(0, w), rand(0, h), rand(1, 3), rand(1, 3));
      }) });
      const spots = game.floors.filter((t) => open(t.c, t.r) && ['street', 'market', 'graveyard', 'lot', 'house', 'lane'].includes(zone(t.c, t.r)));
      for (let i = 0; i < 14 && spots.length; i++) { const t = pick(spots), s = rand(1.0, 2.2), p = new THREE.Mesh(plane, bloodM); p.position.set(t.c * S + rand(-0.6, 0.6), 0.014, t.r * S + rand(-0.6, 0.6)); p.scale.set(s, 1, s); p.rotation.y = rand(0, 6); deco.add(p); }
      for (let i = 0; i < 4 && spots.length; i++) { const t = pick(spots); fx.decal('pool', new V3(t.c * S + rand(-0.5, 0.5), 0, t.r * S + rand(-0.5, 0.5)), UPV, rand(0.8, 1.4), undefined, rand(0, 6), true); }
      const dragM = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, roughness: 0.6, map: SS.tex(256, 32, (x, w, h) => {
        x.clearRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(100,4,6,0.9)'); g.addColorStop(0.7, 'rgba(100,4,6,0.5)'); g.addColorStop(1, 'rgba(120,30,40,0)'); x.fillStyle = g; x.fillRect(0, rand(6, h - 6), w * rand(0.6, 1), rand(1, 4)); }
        blot(x, 16, 16, 18, '90,2,4', 0.9); x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.5)'; for (let i = 0; i < 300; i++) x.fillRect(rand(0, w), rand(0, h), 2, 2);
      }) });
      const drag = new THREE.Mesh(plane, dragM); drag.position.set(48, 0.015, 56.5); drag.scale.set(8.1, 1, 0.55); drag.rotation.y = Math.atan2(-1, -8); deco.add(drag); // something dragged to the open grave
      // ---- the room behind the store's cracked wall: Christmas photographs of a family, every face scratched out ----
      const photoM = new THREE.MeshStandardMaterial({ roughness: 0.8, map: SS.tex(32, 40, (x, w, h) => { x.fillStyle = '#e8e4d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a2420'; x.fillRect(3, 3, w - 6, h - 12); x.fillStyle = '#0e2a14'; x.beginPath(); x.moveTo(6, 26); x.lineTo(10, 8); x.lineTo(14, 26); x.fill(); for (const px of [19, 25]) blot(x, px, 16, 3.5, '200,190,170', 0.8); x.strokeStyle = '#8a0000'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(16, 11); x.lineTo(28, 22); x.moveTo(28, 11); x.lineTo(16, 22); x.stroke(); }) });
      for (let i = 0; i < 36; i++) { const east = Math.random() < 0.5, p = new THREE.Mesh(SS.geo('yphoto', () => new THREE.PlaneGeometry(0.16, 0.2)), photoM); if (east) { p.position.set(90.97, rand(1.0, 2.4), rand(51.3, 56.7)); p.rotation.y = -PI / 2; } else { p.position.set(rand(85.3, 90.7), rand(1.0, 2.4), 56.97); p.rotation.y = PI; } p.rotation.z = rand(-0.3, 0.3); deco.add(p); }
      const chair = grp(89.6, 55.6, -PI * 0.75); box(chair, 0.42, 0.04, 0.42, K.PM.woodPale, 0, 0.45, 0); box(chair, 0.42, 0.45, 0.04, K.PM.woodPale, 0, 0.68, -0.2); for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(chair, 0.03, 0.45, 0.03, K.PM.woodPale, a, 0.22, b);
      // ---- broken ornaments in the streets, a living-room tree thrown out into the snow ----
      for (let i = 0; i < 40 && spots.length; i++) { const t = pick(spots); add(K.root, shardG(), pick(BAUB()), t.c * S + rand(-0.9, 0.9), 0.02, t.r * S + rand(-0.9, 0.9), rand(0, 6), rand(0, 6)); }
      fir(7, 26.4, 1.9, 0.7, { lie: true, dusty: true, base: 0.28, n: 4 });
      SS.mergeStatic(deco, sc);
      // ---- the forest all round the town, black against the snow cloud ----
      const trees = []; for (let i = 0; i < 170; i++) { const a = rand(0, PI * 2), rr = rand(165, 300), h = rand(16, 42); trees.push(new THREE.Matrix4().compose(new V3(W / 2 + Math.cos(a) * rr, 0, D / 2 + Math.sin(a) * rr), new THREE.Quaternion(), new V3(h * 0.28, h, h * 0.28))); }
      game.instanced(new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x05070a, fog: false }), trees, false);
      buildStrings();
      // ---- snowfall ----
      const cam = game.camera.position; for (let i = 0; i < SN; i++) snowAt(i, cam, false);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage));
      snowPts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd4dce8, map: glowTex(), size: 0.075, transparent: true, opacity: 0.85, depthWrite: false })); snowPts.frustumCulled = false; sc.add(snowPts);
    };

    // ================= lamps =================
    const lev = [1, 1, 1]; let master = 1, archK = 0.9, neonK = 1;
    Y.lamp = (c, r, zn, g, inside, wall) => {
      const m = M(), x = c * S, z = r * S;
      if (zn === 'church' && inside) { // an iron crown of candles hung from the vault
        const by = CH - 2.8; cyl(g, 0.012, 0.012, CH - by - 0.3, m.iron, 0, (CH + by + 0.3) / 2, 0, 4);
        add(g, SS.geo('yring', () => new THREE.TorusGeometry(0.7, 0.025, 6, 24).rotateX(PI / 2)), m.iron, 0, by, 0);
        for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, px = Math.cos(a) * 0.7, pz = Math.sin(a) * 0.7; cyl(g, 0.03, 0.03, 0.18, m.wax, px, by + 0.1, pz, 6); if (i % 3) flameAt(new V3(x + px, by + 0.2, z + pz)); }
        return { kind: 'candle', col: 0xffa850, by: by + 0.15, dist: 13, base: 1.6 };
      }
      if (zn === 'crypt') { // a chained lantern of smoked amber glass, a candle stub burning inside
        cyl(g, 0.01, 0.01, WALL_H - 2.55, m.iron, 0, (WALL_H + 2.55) / 2, 0, 4); box(g, 0.22, 0.26, 0.22, M().amber || (M().amber = std(0x5a3008, null, 0.25, { emissive: 0x6a3006, transparent: true, opacity: 0.8 })), 0, 2.35, 0);
        box(g, 0.25, 0.04, 0.25, m.iron, 0, 2.5, 0); box(g, 0.25, 0.04, 0.25, m.iron, 0, 2.2, 0); add(g, SS.geo('ylroof', () => new THREE.ConeGeometry(0.17, 0.14, 4)), m.iron, 0, 2.59, 0, PI / 4);
        return { kind: 'candle', col: 0xff9040, by: 2.3, dist: 8, base: 1.3 };
      }
      if (zn === 'graveyard') { box(g, 0.08, 1.1, 0.08, m.iron, 0, 0.55, 0); box(g, 0.2, 0.26, 0.2, m.redGlass, 0, 1.23, 0); add(g, SS.geo('ylroof', () => new THREE.ConeGeometry(0.17, 0.14, 4)), m.iron, 0, 1.43, 0, PI / 4); return { kind: 'candle', col: 0xff3018, by: 1.23, dist: 7, base: 0.9 }; } // a red grave lantern
      if (zn === 'mall' && inside) { box(g, 1.3, 0.07, 0.22, std(0x5a5c58, null, 0.6, { metalness: 0.4 }), 0, WALL_H - 0.42, 0); return { kind: 'tube', col: 0xd8e4ff, by: WALL_H - 0.5, dist: 10, base: 1.5 }; }
      if (!inside && game.floorType(c, r) !== '=' && !wall) { // an iron lamp post: a cap of snow, a wreath tied on with a red bow
        add(g, BALL(), m.snow, 0, 4.27, 0).scale.set(0.22, 0.07, 0.22);
        add(g, SS.geo('ypwreath', () => new THREE.TorusGeometry(0.2, 0.06, 6, 14).rotateX(PI / 2)), m.needle, 0, 2.5, 0); box(g, 0.12, 0.1, 0.04, m.ribbon, 0, 2.5, 0.25);
      }
      return null;
    };
    Y.lamps = (lamps, regAt) => { // the strings light the snow round them too: a few real lights that follow their circuits
      const mk = (pos, col, dist, base, drive) => lamps.push({ pos, col, kind: 'xmas', dist, base, drive, bulb: new THREE.Object3D(), dead: false, reg: regAt(pos.x, pos.z), ph: 0, off: 0, k: 1 });
      for (const p of treeLamps) mk(p, 0xff9050, 14, 1.7, () => lev[0] * master);
      mk(new V3(40, 4.3, 25.2), 0xffa050, 8, 0.8, () => archK);
      mk(new V3(82, 4.4, 32.2), 0xff3020, 7, 0.9, () => neonK * 0.8);
    };

    // ================= signs, notices, the sky =================
    Y.signs = (sign, names, ironM) => {
      const uSign = (x, w, h, name) => { x.fillStyle = '#123a7a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8ecf4'; x.fillRect(h * 0.14, h * 0.14, h * 0.72, h * 0.72); word(x, 'U', h * 0.5, h * 0.54, h * 0.58, '#123a7a'); word(x, 'U-BAHN  ' + name, w * 0.58, h * 0.53, h * 0.32, '#e8ecf4'); };
      for (const [x, z, name] of [[26.2, 3.4, names[0]], [66, 38.4, names[1]]]) { cyl(K.root, 0.05, 0.05, 3.2, ironM, x, 1.6, z, 8); for (const s of [-1, 1]) sign(1.9, 0.5, (c, w, h) => uSign(c, w, h, name), x, 3.0, z + s * 0.02, s > 0 ? 0 : PI, 0.4); }
      for (const [c, r] of [[9, 32], [49, 32]]) sign(1.4, 0.4, (x, w, h) => { x.fillStyle = '#0a3a1a'; x.fillRect(0, 0, w, h); word(x, 'AUSGANG  ↑', w / 2, h / 2 + 1, h * 0.5, '#d8f0d8'); }, c * S, 2.75, (r + 0.5) * S + 0.02, 0, 0.9);
      for (const [c0, c1, name] of [[2, 17, names[0]], [42, 57, names[1]]]) {
        for (const c of [c0 + 2, (c0 + c1) / 2, c1 - 2]) sign(2.4, 0.55, (x, w, h) => { x.fillStyle = '#16352a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8e0c8'; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8); word(x, name, w / 2, h / 2 + 1, h * 0.45, '#e8e0c8'); }, c * S, 2.3, 38 * S + 1.03, 0, 0.15);
        sign(2.6, 1.1, (x, w, h) => { x.fillStyle = '#050505'; x.fillRect(0, 0, w, h); x.font = `bold ${h * 0.11}px monospace`; x.fillStyle = '#ffb030'; x.textAlign = 'left'; ['ZUG     NACH', '23:41   MARKTPLATZ    FÄLLT AUS', '23:52   BRENNERPLATZ  FÄLLT AUS', '00:00   KIRCHBERG     FÄLLT AUS', '00:00   ---           FÄLLT AUS'].forEach((l, i) => x.fillText(l, 8, h * 0.18 + i * h * 0.19)); }, ((c0 + c1) / 2 + 3) * S, 2.3, 32 * S + 1.03, 0, 0.8);
      }
      sign(7, 0.9, (x, w, h) => { x.fillStyle = '#0c1c1c'; x.fillRect(0, 0, w, h); word(x, 'KRANKENHAUS KALTENBERG', w / 2, h / 2 + 2, h * 0.42, '#d8e0dc'); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(w * 0.7, 0, w * 0.06, h); }, 36.5 * S, WALL_H + 1.0, 12 * S + 1.05, 0, 0.3);
      sign(1.2, 1.2, (x, w, h) => { x.fillStyle = '#ff1e1e'; x.fillRect(w * 0.36, 4, w * 0.28, h - 8); x.fillRect(4, h * 0.36, w - 8, h * 0.28); }, 33.5 * S, WALL_H + 1.0, 12 * S + 1.05, 0, 0.9);
      sign(4, 0.6, (x, w, h) => { x.fillStyle = '#1a1210'; x.fillRect(0, 0, w, h); word(x, 'NOTAUFNAHME', w / 2, h / 2 + 1, h * 0.5, '#e8d8c8'); }, 32 * S - 1.05, 3.6, 6 * S, -PI / 2, 0.2);
      sign(5, 0.7, (x, w, h) => { x.fillStyle = '#2a1a12'; x.fillRect(0, 0, w, h); word(x, 'KIRCHBERG-SCHULE', w / 2, h / 2 + 1, h * 0.46, '#e0d4bc', 0, 'Special Elite, monospace', 'normal'); }, 7 * S, 2.95, 17 * S - 1.05, PI, 0.15);
      sign(3.2, 0.6, (x, w, h) => { x.fillStyle = '#e8e4d8'; x.fillRect(0, 0, w, h); word(x, 'OP-BEREICH', w / 2, h * 0.4, h * 0.36, '#b01010'); word(x, 'ZUTRITT NUR FÜR PERSONAL', w / 2, h * 0.78, h * 0.16, '#1a1a1a'); }, 54 * S, 2.75, 7 * S - 1.04, PI, 0.1);
      sign(1.8, 0.4, (x, w, h) => { x.fillStyle = '#d8d4c8'; x.fillRect(0, 0, w, h); word(x, 'PATHOLOGIE', w / 2, h / 2 + 1, h * 0.5, '#1a1a1a'); }, 60, 2.6, 63.04, 0, 0.05);
      sign(3.6, 0.55, (x, w, h) => { x.fillStyle = '#2a2622'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a7a5a'; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8); word(x, 'KATH. PFARRKIRCHE ST. NIKOLAUS', w / 2, h / 2 + 1, h * 0.28, '#c8b890', 0, 'Georgia, serif'); }, 41, 3.8, 32.93, PI, 0.08);
      sign(0.55, 0.75, (x, w, h) => { x.fillStyle = '#d8d2c0'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a4a2a'; x.fillRect(0, 0, w, h * 0.18); word(x, 'CHRISTMETTE', w / 2, h * 0.09, h * 0.08, '#f4eee0'); x.fillStyle = '#2a2a2a'; x.font = `${h * 0.065}px Georgia, serif`; x.textAlign = 'center'; ['Heiligabend', '23 Uhr', '', 'Kommt alle.', 'Niemand bleibt', 'allein.'].forEach((l, i) => x.fillText(l, w / 2, h * 0.3 + i * h * 0.1)); }, 37.3, 1.6, 32.94, PI, 0.03);
      cyl(K.root, 0.04, 0.04, 2.4, ironM, -4, 1.2, 25.8, 6); // the town sign at the west end
      sign(1.9, 0.75, (x, w, h) => { x.fillStyle = '#e0b820'; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12); word(x, 'Kaltenberg', w / 2, h * 0.45, h * 0.4, '#111', 0, 'Arial Narrow, sans-serif'); word(x, 'Landkreis Hohenau', w / 2, h * 0.78, h * 0.14, '#111', 0, 'Arial Narrow, sans-serif', 'normal'); blot(x, w * 0.8, h * 0.2, 30, '230,235,240', 0.7); }, -3.95, 2.15, 25.8, PI / 2, 0.08);
    };
    Y.papers = (paperTex) => [
      () => paperTex(['Alle Bewohner müssen', 'das Gebiet sofort', 'verlassen. Sammelpunkt:', 'U-Bahn Marktplatz,', 'Gleis 2, 23.00 Uhr.', '', 'All residents must leave', 'the area at once.'], 'EVAKUIERUNG'),
      () => paperTex(['Bleiben Sie im Haus.', 'Schließen Sie ab.', 'Öffnen Sie niemandem,', 'auch nicht der Familie.', '', 'Stay inside. Lock the', 'door. Open for no one.'], 'WARNUNG', '#7a5010'),
      () => SS.tex(128, 160, (x, w, h) => { x.fillStyle = '#e0dccc'; x.fillRect(0, 0, w, h); word(x, 'VERMISST', w / 2, 18, 20, '#1a1a1a'); x.fillStyle = '#2a2a2a'; x.fillRect(24, 34, 80, 80); blot(x, 64, 66, 22, '200,190,170', 0.8); x.fillStyle = '#7a0e0c'; x.beginPath(); x.moveTo(40, 52); x.lineTo(88, 52); x.lineTo(76, 36); x.fill(); x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(64, 106, 34, PI, 0); x.fill(); x.font = '10px sans-serif'; x.textAlign = 'center'; x.fillText('Lena, 7 Jahre', w / 2, 130); x.fillText('Zuletzt gesehen am', w / 2, 143); x.fillText('Weihnachtsmarkt', w / 2, 155); }),
      () => SS.tex(128, 160, (x, w, h) => { // a child's drawing: the tree, the family, and someone very tall standing with them
        x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, h); x.lineWidth = 3;
        x.fillStyle = '#2a8a3a'; x.beginPath(); x.moveTo(30, 54); x.lineTo(12, 120); x.lineTo(48, 120); x.fill(); x.fillStyle = '#e8c020'; starPath(x, 30, 52, 7, 3); x.fill(); for (let i = 0; i < 6; i++) { x.fillStyle = pick(['#d03a3a', '#3a5ad0', '#e8c020']); x.beginPath(); x.arc(rand(22, 38), rand(70, 115), 3, 0, 7); x.fill(); }
        x.strokeStyle = '#d03a3a'; for (const px of [62, 78, 92]) { x.beginPath(); x.arc(px, 96, 6, 0, 7); x.moveTo(px, 102); x.lineTo(px, 124); x.stroke(); }
        x.fillStyle = '#0a0a0a'; x.fillRect(106, 36, 10, 88); x.beginPath(); x.arc(111, 32, 8, 0, 7); x.fill(); x.strokeStyle = '#0a0a0a'; x.beginPath(); x.moveTo(106, 60); x.lineTo(92, 100); x.stroke();
        word(x, 'MEINE FAMILIE', w / 2, 20, 14, '#3a8a3a', -0.05, 'Special Elite, monospace', 'normal');
      }),
      () => paperTex(['Heiligabend, 23 Uhr', 'Christmette in', 'St. Nikolaus.', 'Die ganze Gemeinde', 'ist eingeladen.', '', 'Kommt alle.', 'Niemand bleibt allein.'], 'CHRISTMETTE', '#2a4a2a'),
    ];
    Y.GRAFFITI = ['ER KOMMT HEUTE NACHT', 'GEHT NICHT IN DIE KIRCHE', 'STILLE NACHT', 'SIE SINGEN UNTER DEM SCHNEE', 'NO ONE CAME HOME', 'ZÄHL DIE GLOCKEN NICHT', 'HE KNOWS WHERE YOU SLEEP', 'ALLE SIND IN DER KIRCHE'];
    Y.candleSpots = [[40, 15.6, 9], [74, 83, 7]]; // in the snow under the town tree; in the room below the sewer
    Y.skyTex = () => SS.tex(16, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#020304'); g.addColorStop(0.42, '#090b10'); g.addColorStop(0.5, '#0f1116'); g.addColorStop(0.56, '#0a0c10'); g.addColorStop(1, '#040506'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    Y.winTex = () => SS.tex(64, 96, (x, w, h) => { // a lit window with a tree in it, and someone standing there
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,160,90,0.5)'); g.addColorStop(1, 'rgba(255,110,50,0.85)'); x.fillStyle = g; x.fillRect(4, 4, w - 8, h - 8);
      x.fillStyle = '#0a0604'; x.beginPath(); x.moveTo(50, 34); x.lineTo(38, h - 4); x.lineTo(62, h - 4); x.fill(); for (let i = 0; i < 7; i++) { x.fillStyle = `rgb(${pick(BULB)})`; x.fillRect(rand(42, 58), rand(50, h - 8), 2, 2); }
      x.fillStyle = '#000'; x.beginPath(); x.arc(26, h * 0.36, 9, 0, 7); x.fill(); x.beginPath(); x.moveTo(6, h); x.quadraticCurveTo(8, h * 0.5, 26, h * 0.48); x.quadraticCurveTo(44, h * 0.5, 46, h); x.fill();
      x.strokeStyle = '#000'; x.lineWidth = 5; x.strokeRect(2, 2, w - 4, h - 4);
    });

    // ================= every frame =================
    let clock = 0, fault = 0, blackT = 0, squallK = 0, squallT = rand(40, 90), squallOn = 0, toll = null, tollWait = rand(150, 260), back = false, organT = 0, lastZ = '', audio = {};
    const TOWER = { x: 41, y: 20, z: 36 };
    const blackout = (d = rand(4, 9)) => { blackT = d; if (A.blackout) A.blackout(); };
    Y.audio = (a, loop) => { audio = a; a.gust = loop(0.35, 'bandpass', 600, 0.7); };
    Y.fog = (fogK) => { const f = sc.fog, q = squallK; f.far = 27 - q * 9 - fogK * 7; f.color.setRGB(0.06 + q * 0.03 - fogK * 0.035, 0.068 + q * 0.032 - fogK * 0.04, 0.088 + q * 0.034 - fogK * 0.055); };
    Y.event = (r, indoors, zHere, here) => { // now and then, something far away: a music box, the bell, sleigh bells, a choir that isn't there
      const cam = game.camera.position;
      if (r < 0.15) { const p = here(['apt', 'house', 'market', 'mall', 'school', 'hosp', 'lane', 'church']); if (p) { A.carolBox(p); return true; } }
      else if (r < 0.25) { A.bellAt(TOWER, 0.9); return true; }
      else if (r < 0.31) { A.sleighBells(); return true; }
      else if (r < 0.38) { if (Math.hypot(cam.x - 41, cam.z - 41) < 30) { A.choirHum({ x: 41, y: 2, z: 44 }); return true; } }
      else if (r < 0.44) { const p = here(['street', 'market', 'house', 'lot', 'graveyard', 'lane']); if (p) { A.snowSlide(p); return true; } }
      else if (r < 0.48) { A.dollLaugh(rand(-0.8, 0.8)); return true; }
      else if (r < 0.52 && !indoors) { blackout(); return true; }
      return false;
    };
    const fwd = new V3();
    Y.update = (dt, cam, under, indoors, zHere) => {
      clock += dt;
      // snow squalls blow through every minute or so
      squallT -= dt; if (squallT <= 0) { squallOn = squallOn ? 0 : 1; squallT = squallOn ? rand(10, 20) : rand(40, 90); }
      squallK += (squallOn - squallK) * Math.min(1, dt * 0.4);
      if (snowPts) {
        snowPts.visible = !under;
        if (!under) {
          const wind = 0.35 + squallK * 3.2;
          for (let i = 0; i < SN; i++) {
            const j = i * 3, ph = (sv[i * 2 + 1] += dt);
            sp[j + 1] -= sv[i * 2] * dt * (1 + squallK * 0.6); sp[j] += (Math.sin(ph * 1.3) * 0.3 + wind) * dt; sp[j + 2] += (Math.cos(ph * 0.9) * 0.25 + wind * 0.35) * dt;
            const y = sp[j + 1]; if (y < 0 || Math.abs(sp[j] - cam.x) > 16 || Math.abs(sp[j + 2] - cam.z) > 16 || (y < 8 && y < roofTop(sp[j], sp[j + 2]))) snowAt(i, cam, y < 8);
          }
          snowPts.geometry.attributes.position.needsUpdate = true;
        }
      }
      // the circuits: one steady, one blinking, one failing; and now and then the whole town goes dark
      lev[0] = 0.82 + 0.18 * Math.sin(clock * 1.1);
      lev[1] = Math.sin(clock * 1.7) > -0.3 ? 1 : 0.04;
      if (fault > 0) { fault -= dt; lev[2] = Math.random() < 0.5 ? 0.04 : 0.75; } else { lev[2] = 1; if (Math.random() < dt * 0.35) fault = rand(0.1, 1.4); }
      if (blackT > 0) { blackT -= dt; master = blackT > 0.5 ? 0 : Math.random() < 0.5 ? 1 : 0.1; } else master = 1;
      if (toll && toll.flash > 0) master *= 0.4 + 0.6 * Math.random();
      for (const b of bulbMeshes) { const k = lev[b.circ] * master; b.mat.color.copy(b.base).multiplyScalar(Math.max(0.05, k)); b.pm.opacity = 0.7 * k; }
      archK = master * (Math.random() < 0.03 ? 0.1 : 0.9); if (Y.archM) Y.archM.emissiveIntensity = archK;
      neonK = master * (Math.random() < 0.015 || clock % 7 < 0.25 ? 0.05 : 1.1); if (Y.neonM) Y.neonM.emissiveIntensity = neonK;
      for (const f of flames) f.scale.y = f.userData.s * (0.8 + Math.random() * 0.5);
      // the snowmen turn their heads to you while you are not looking
      game.camera.getWorldDirection(fwd);
      for (const s of snowmen) { const dx = cam.x - s.x, dz = cam.z - s.z, d = Math.hypot(dx, dz) || 1; if (d < 40 && (-fwd.x * dx - fwd.z * dz) / d < 0.2) s.h.rotation.y = Math.atan2(dx, dz); }
      // the church clock: stopped at 11:58 until it strikes twelve, then the lights go out and the hands crawl backwards
      if (!toll) { tollWait -= dt; if (tollWait <= 0 && !under) { toll = { n: 12, t: 0, flash: 0 }; back = false; setClock(720); } }
      else { toll.t -= dt; toll.flash -= dt; if (toll.t <= 0) { if (toll.n-- > 0) { A.bellAt(TOWER, 1.1, 82); toll.t = 2.8; toll.flash = 0.6; } else { toll = null; blackout(rand(6, 10)); tollWait = rand(200, 320); back = true; } } }
      if (back && Y.clock) { setClock(Y.clock.t - dt * 0.4); if (Y.clock.t < 662) back = false; }
      // the wind, and the organ that plays one chord when you walk into the church
      if (audio.gust && A.ctx) audio.gust.g.gain.setTargetAtTime(Math.max(0.0001, (under ? 0 : indoors ? 0.004 : 0.008 + squallK * 0.05) * SS.settings().ambience), A.ctx.currentTime, 0.8);
      organT -= dt; if (zHere === 'church' && lastZ !== 'church' && organT <= 0) { organT = 90; A.organ({ x: 41, y: 3, z: 47 }); } lastZ = zHere;
    };
    return Y;
  };

  // ======================= the sounds of Christmas Eve =======================
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  Object.assign(SS.Audio, {
    carolBox(pos) { // a music box somewhere in an empty flat playing "Stille Nacht", winding down and going out of tune
      if (!this.ctx) return; const c = this.ctx, out = this.bus(pos, 0.6), a = 0.04 * SS.settings().ambience * this.farVol(pos, 4, 32), N = SS.SILENT_NIGHT, stop = 14 + Math.floor(rand(0, 19));
      let t = c.currentTime + 0.05, u = 0.15, det = 1;
      for (let i = 0; i < Math.min(stop, N.length); i++) { const [m, d] = N[i]; this.tine(440 * Math.pow(2, (m + 12 - 69) / 12) * det, t, a, out, 1.3); t += d * u; u *= 1.02; det *= 0.9982; }
    },
    bellAt(pos, v = 1, f = 98) { // the church bell, heard from wherever you are
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime + 0.02, out = this.bus(pos, 0.9), a = v * SS.settings().ambience * this.farVol(pos, 20, 260);
      for (const [r, amp, d] of [[0.5, 0.45, 8], [1, 1, 6], [1.19, 0.5, 4.5], [1.5, 0.3, 3.5], [2, 0.4, 2.8], [2.52, 0.16, 2], [3.01, 0.12, 1.5]]) for (const det of [-2, 2]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * r; o.detune.value = det + rand(-2, 2); env(g, t, 0.004, 0.05 * amp * a, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.2); }
      this.burst(0.02, 0.06, 0.12 * a, out, { type: 'bandpass', f0: 1400, q: 0.8, atk: 0.0005 });
    },
    sleighBells() { // sleigh bells passing far off in the forest, slowing, stopping
      if (!this.ctx) return; const a = SS.settings().ambience, side = Math.random() < 0.5 ? -1 : 1, p = { x: this.lis.x + side * rand(40, 70), y: 2, z: this.lis.z + rand(-50, 50) }, out = this.bus(p, 0.9);
      let t = 0; for (let i = 0; i < 26; i++) { for (let k = 0; k < 3; k++) this.clink(t + k * 0.012, 0.03 * a * (1 - i / 30), out, rand(3800, 6200), 0.09, [1, 1.52, 2.4]); t += 0.16 * Math.pow(1.045, i); }
    },
    choirHum(pos) { // voices humming the first line of the carol inside the empty church, sinking flat at the end
      if (!this.ctx) return; const a = 0.022 * SS.settings().ambience * this.farVol(pos, 6, 40), out = this.bus(pos, 0.9);
      for (const [mul, det] of [[1, 0], [1.26, 0.006], [0.5, -0.004]]) { const f = 196 * mul * (1 + det); this.vox(rand(0, 0.3), 8, a, out, { f0: f, curve: [[0.25, f], [0.35, f * 1.122], [0.5, f], [0.62, f * 0.84], [1, f * 0.82]], form: [[300, 870, 2240], [320, 800, 2300]], bw: [80, 120, 180], breath: 0.25, atk: 1.2, rel: 2.5, bright: 2200, vib: [4.5, 0.02] }); }
    },
    snowSlide(pos) { // snow sliding off a roof and landing
      if (!this.ctx) return; const a = SS.settings().ambience * this.farVol(pos, 4, 35), out = this.bus(pos, 0.5);
      this.burst(0, 1.1, 0.12 * a, out, { color: 'pink', type: 'bandpass', f0: 1200, f1: 500, q: 0.8, atk: 0.3 }); this.burst(0.9, 0.5, 0.2 * a, out, { color: 'brown', type: 'lowpass', f0: 400, f1: 120, q: 0.7, atk: 0.01 }); this.thump(0.95, 0.18 * a, out, 70);
    },
    organ(pos) { // one long chord on the church organ, one pipe out of tune, sagging as the air runs out
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime + 0.05, out = this.bus(pos, 1), a = 0.016 * SS.settings().ambience;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out);
      for (const f of [65.4, 130.8, 155.6, 196, 239.5, 261.6, 311.1]) for (const type of ['square', 'sawtooth']) {
        const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = rand(-8, 8);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 1.4); g.gain.setValueAtTime(a, t + 5); g.gain.exponentialRampToValueAtTime(0.0001, t + 8);
        o.frequency.setValueAtTime(f, t + 5); o.frequency.linearRampToValueAtTime(f * 0.94, t + 8); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 8.1);
      }
    },
    blackout() { if (!this.ctx) return; const out = this.bus(0, 0.3), a = SS.settings().ambience; this.thump(0, 0.25 * a, out, 60); this.burst(0, 0.5, 0.05 * a, out, { type: 'bandpass', f0: 120, q: 6, atk: 0.005 }); this.clink(0.02, 0.04 * a, out, 2400, 0.05); }, // every string in town goes out at once
  });
})(window.SS);
