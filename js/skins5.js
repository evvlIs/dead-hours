// DEAD HOURS — weapon skins, part five: the Grim Tales chest, to go with the characters (js/grimtales.js).
// Three Rares (Little Red's wool with something looking out of the woods, a gun baked out of gingerbread, a hundred years of
// briars), two Epics (glass on the stroke of midnight, the Rat Catcher's motley), two Legendaries that answer what you do
// (a frozen gun that thaws while you fire and freezes over when you stop; a magic mirror that cracks shot by shot and heals)
// and a Mythic, Once Upon a Time: a toy theatre bolted to the side of the gun, facing you, with a bony hand working it from
// above. Four little plays with paper puppets; after a kill the curtain falls and the next one starts.
// Nothing here adds a light: the glow is emissive and additive materials only.
(function (SS) {
  'use strict';
  const K = SS.SkinKit, MY = SS.Mythic, P2 = SS.SkinPack2; if (!K || !MY || !P2) return;
  const { P, SH, KILL, SND, NORM, osc, whisp, now, rnd, pick, rdir, mul32, env, CHARM_CSS, V0 } = K;
  const { U, M, mat, tex, tube, mergeG, GEO, kick, clamp, emblem: mEmblem } = MY.kit;
  const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;
  const up = (y) => new V3(0, y, 0);
  const wrap = (s, X, Y, r, fn) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { const px = X + dx, py = Y + dy; if (px > -r && px < s + r && py > -r && py < s + r) fn(px, py); } };

  // ======================= little pictures (drawn round (0, 0), about 24 px in radius) =======================
  const D = {
    eyes(x, f) { // two eyes, narrowed, close together
      for (const s of [-1, 1]) { x.save(); x.translate(s * 11, 0); x.rotate(s * 0.42); x.fillStyle = f; x.beginPath(); x.moveTo(-9, 1); x.quadraticCurveTo(0, -8, 10, -1); x.quadraticCurveTo(1, 7, -9, 1); x.fill(); x.fillStyle = 'rgba(0,0,0,0.92)'; x.beginPath(); x.ellipse(0.5, -0.6, 1.5, 4.2, 0, 0, TAU); x.fill(); x.restore(); }
    },
    gman(x, f, h) { // a gingerbread man, one foot bitten off
      x.fillStyle = f; x.strokeStyle = f; x.lineCap = 'round'; x.beginPath(); x.arc(0, -15, 9.5, 0, TAU); x.fill();
      x.lineWidth = 9; x.beginPath(); x.moveTo(-16, -3); x.lineTo(16, -3); x.stroke(); x.lineWidth = 13; x.beginPath(); x.moveTo(0, -4); x.lineTo(0, 8); x.stroke();
      x.lineWidth = 10; x.beginPath(); x.moveTo(-3, 8); x.lineTo(-9, 23); x.moveTo(3, 8); x.lineTo(7, 15); x.stroke();
      x.fillStyle = h; for (const [a, b, r] of [[-3.4, -17, 1.5], [3.4, -17, 1.5], [0, -1, 1.6], [0, 5, 1.6]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
      x.strokeStyle = h; x.lineWidth = 1.6; x.beginPath(); x.arc(0, -15, 5, 0.4, PI - 0.4); x.stroke();
    },
    gum(x, f) { x.fillStyle = f; x.beginPath(); x.moveTo(-15, 14); x.quadraticCurveTo(-14, -18, 0, -18); x.quadraticCurveTo(14, -18, 15, 14); x.quadraticCurveTo(0, 20, -15, 14); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.ellipse(-5, -7, 3, 6, 0.3, 0, TAU); x.fill(); },
    rose(x, f, h) {
      x.fillStyle = f; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; x.beginPath(); x.arc(Math.cos(a) * 11, Math.sin(a) * 11, 10, 0, TAU); x.fill(); } x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.fill();
      x.strokeStyle = h || 'rgba(0,0,0,0.4)'; x.lineWidth = 2; for (const [r, a0, a1] of [[14, 0.3, 2.4], [14, 3.2, 5.6], [9, 1.2, 3.8], [9, 4.2, 6.6], [4.5, 0, 4.6]]) { x.beginPath(); x.arc(0, 0, r, a0, a1); x.stroke(); }
    },
    briar(x, f) { // a barbed shoot
      x.strokeStyle = f; x.fillStyle = f; x.lineCap = 'round'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(-26, 12); x.bezierCurveTo(-12, -14, 6, 18, 27, -10); x.stroke();
      for (const [a, b, r] of [[-16, 0, -1.9], [-4, 1, 1.2], [8, 5, -1.7], [19, -2, 0.9]]) { x.save(); x.translate(a, b); x.rotate(r); x.beginPath(); x.moveTo(-3.4, 0); x.lineTo(3.4, 0); x.lineTo(1, -11); x.closePath(); x.fill(); x.restore(); }
    },
    clock(x, f, h) { // two minutes to midnight
      x.fillStyle = f; x.beginPath(); x.arc(0, 0, 27, 0, TAU); x.fill(); x.fillStyle = h; x.beginPath(); x.arc(0, 0, 23, 0, TAU); x.fill();
      x.strokeStyle = f; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r0 = i % 3 ? 19 : 16; x.lineWidth = i % 3 ? 1.6 : 3; x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * 21.5, Math.sin(a) * 21.5); x.stroke(); }
      x.lineCap = 'round'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(-0.8, -11); x.stroke(); x.lineWidth = 2.2; x.beginPath(); x.moveTo(0, 3); x.lineTo(-3.8, -18); x.stroke(); x.fillStyle = f; x.beginPath(); x.arc(0, 0, 2.6, 0, TAU); x.fill();
    },
    pumpkin(x, f, h) { x.fillStyle = f; for (const [a, r] of [[-13, 11], [13, 11], [-6, 14], [6, 14], [0, 15]]) { x.beginPath(); x.ellipse(a, 4, r * 0.75, r * 1.05, 0, 0, TAU); x.fill(); } x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 1.4; for (const a of [-9, 0, 9]) { x.beginPath(); x.ellipse(a * 0.7, 4, Math.abs(a) * 0.5 + 0.5, 14, 0, -PI / 2, PI / 2, a < 0); x.stroke(); } x.fillStyle = h; x.beginPath(); x.moveTo(-3, -9); x.quadraticCurveTo(-3, -18, 6, -21); x.lineTo(8, -17); x.quadraticCurveTo(2, -15, 3, -9); x.fill(); },
    shard(x, f) { x.fillStyle = f; x.beginPath(); x.moveTo(-9, -24); x.lineTo(15, -9); x.lineTo(6, 24); x.lineTo(-14, 5); x.closePath(); x.fill(); x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.moveTo(-9, -24); x.lineTo(1, 0); x.lineTo(-14, 5); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.moveTo(15, -9); x.lineTo(1, 0); x.lineTo(6, 24); x.closePath(); x.globalAlpha = 0.35; x.fill(); x.globalAlpha = 1; },
    apple(x, f, h) { // with a bite out of it
      x.save(); x.fillStyle = f; x.beginPath(); x.moveTo(0, -11); x.bezierCurveTo(-8, -18, -22, -14, -21, 2); x.bezierCurveTo(-20, 16, -9, 25, 0, 20); x.bezierCurveTo(9, 25, 20, 16, 21, 2); x.bezierCurveTo(22, -14, 8, -18, 0, -11); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.ellipse(-12, -3, 3, 6, 0.3, 0, TAU); x.fill();
      x.globalCompositeOperation = 'destination-out'; for (const [a, b, r] of [[21, -4, 6.5], [22, 5, 6.5], [17, 12, 5]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over';
      x.strokeStyle = h; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -11); x.quadraticCurveTo(1, -19, 5, -23); x.stroke(); x.restore();
    },
    page(x, f, h) { // a page torn out of a book
      x.fillStyle = f; x.beginPath(); x.moveTo(-17, -24); x.lineTo(17, -24); x.lineTo(17, 21); x.lineTo(11, 24); x.lineTo(6, 20); x.lineTo(0, 25); x.lineTo(-6, 21); x.lineTo(-11, 24); x.lineTo(-17, 20); x.closePath(); x.fill();
      x.strokeStyle = h; x.lineWidth = 1.8; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(i < 2 ? -3 : -13, -18 + i * 5.4); x.lineTo(i === 6 ? 2 : 13, -18 + i * 5.4); x.stroke(); } x.fillStyle = h; x.fillRect(-13, -20, 7.5, 8);
    },
    theend(x, f) { x.fillStyle = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 700 17px Georgia, serif'; x.fillText('The', 0, -12); x.font = '700 24px Georgia, serif'; x.fillText('END', 0, 7); x.strokeStyle = f; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-20, 22); x.quadraticCurveTo(-8, 17, 0, 22); x.quadraticCurveTo(8, 27, 20, 22); x.stroke(); },
    flame(x) { // (keeps its own colours: white in the middle)
      const g = x.createRadialGradient(0, 10, 1, 0, 4, 26); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0.12)'); x.fillStyle = g;
      x.beginPath(); x.moveTo(1, -28); x.bezierCurveTo(5, -14, 17, -4, 14, 12); x.bezierCurveTo(12, 26, -12, 26, -14, 12); x.bezierCurveTo(-16, 0, -4, -8, 1, -28); x.fill();
    },
    rat(x, f, h) { // running, nose to the right
      x.fillStyle = f; x.strokeStyle = f; x.beginPath(); x.ellipse(-3, 3, 15, 8.5, -0.06, 0, TAU); x.fill(); x.beginPath(); x.moveTo(5, -5); x.quadraticCurveTo(18, -6, 27, 4); x.quadraticCurveTo(18, 10, 6, 9); x.closePath(); x.fill();
      x.beginPath(); x.arc(9, -6, 5, 0, TAU); x.fill(); x.lineCap = 'round'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(-16, 3); x.bezierCurveTo(-24, -2, -24, -12, -31, -8); x.stroke();
      x.lineWidth = 3; for (const [a, b] of [[-10, -15], [-6, -2], [8, 4], [10, 15]]) { x.beginPath(); x.moveTo(a, 9); x.lineTo(b, 16); x.stroke(); } x.fillStyle = h; x.beginPath(); x.arc(17, 0, 1.7, 0, TAU); x.fill();
    },
  };
  const SPR = {};
  for (const [k, h] of [['eyes'], ['gman', '#5a3a1a'], ['gum'], ['rose', 'rgba(0,0,0,0.45)'], ['briar'], ['clock', 'rgba(0,0,0,0.55)'], ['pumpkin', 'rgba(60,90,40,1)'], ['shard'], ['apple', '#3a2a1a'], ['page', 'rgba(0,0,0,0.55)'], ['theend'], ['flame'], ['rat', '#000']]) SPR[k] = K.sprite((x, W) => D[k](x, W, h));
  SPR.ratL = K.sprite((x, W) => { x.scale(-1, 1); D.rat(x, W, '#000'); });
  SPR.abc = ['O', 'n', 'c', 'e', '&', 'Z'].map((ch) => K.sprite((x, W) => { x.fillStyle = W; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 46px Georgia, serif'; x.fillText(ch, 0, 2); }));
  const ABC = SPR.abc.slice(0, 5), ZED = SPR.abc[5], NOTE = P2.S.note;
  const badge = (draw) => (x) => { x.save(); x.translate(182, 20); x.scale(0.52, 0.52); x.shadowColor = 'rgba(0,0,0,0.85)'; x.shadowBlur = 4; draw(x); x.restore(); };

  // ======================= painting =======================
  const cells = (s, pts, ax, fn) => { // seamless cells: fn(px, py, distance to the edge, which cell)
    const h = s / 2; for (let py = 0; py < s; py++) for (let px = 0; px < s; px++) { let b1 = 1e9, b2 = 1e9, bi = 0; for (let i = 0; i < pts.length; i++) { let dx = Math.abs(px - pts[i][0]), dy = Math.abs(py - pts[i][1]); if (dx > h) dx = s - dx; if (dy > h) dy = s - dy; const q = dx * dx * ax + dy * dy; if (q < b1) { b2 = b1; b1 = q; bi = i; } else if (q < b2) b2 = q; } fn(px, py, Math.sqrt(b2) - Math.sqrt(b1), bi); }
  };
  const icing = (x, s, y, a, n, w, c) => { // a line of piped icing, looping
    x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; for (const dy of [-s, 0, s]) { x.beginPath(); for (let i = 0; i <= n * 12; i++) { const k = i / 12, X = (k / n) * s, Y = y + dy - Math.abs(Math.sin(k * PI)) * a; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); }
  };
  function woods(x, s, R, g) { // red wool with a dark wood cut into it, and somebody in there looking out
    if (!g) {
      P.soft(x, s, R, '#a81722', 20, 'rgba(240,80,70,0.22)', 'rgba(40,0,6,0.3)', 24, 70);
      x.lineWidth = 1; for (let k = -64; k < 64; k++) { x.strokeStyle = k % 2 ? 'rgba(255,150,140,0.09)' : 'rgba(0,0,0,0.13)'; x.beginPath(); x.moveTo(k * 4, 0); x.lineTo(k * 4 + s, s); x.stroke(); }
      P.noise(x, s, R, 2600, 0.12, '255,160,150', '20,0,0');
      const tree = (X, w, h, c) => { x.fillStyle = c; for (const dx of [-s, 0, s]) { x.fillRect(X + dx - w * 0.07, s - h, w * 0.14, h); for (let k = 0; k < 5; k++) { const y0 = s - h * (1 - k * 0.17), ww = w * (0.2 + k * 0.095); x.beginPath(); x.moveTo(X + dx, y0 - h * 0.08); x.lineTo(X + dx + ww, y0 + h * 0.17); x.lineTo(X + dx - ww, y0 + h * 0.17); x.closePath(); x.fill(); } } };
      for (let i = 0; i < 7; i++) tree(((i + R() * 0.7) * s) / 7, 58 + R() * 26, 165 + R() * 60, '#5c0a14'); for (let i = 0; i < 8; i++) tree(((i + R() * 0.6) * s) / 8, 56 + R() * 24, 112 + R() * 62, '#120308');
      x.fillStyle = '#14040a'; x.fillRect(0, s - 14, s, 14);
    } else P.fill(x, s, '#000');
    const E = mul32(91); for (const [X, Y, r] of [[36, 176, 17], [104, 206, 13], [172, 168, 16], [226, 204, 14], [140, 232, 11], [66, 230, 10]]) wrap(s, X, Y, 20, (px, py) => { x.save(); x.translate(px, py); x.rotate((E() - 0.5) * 0.2); x.scale(r / 24, r / 24); D.eyes(x, g ? '#ffd23a' : '#f2b620'); x.restore(); });
  }
  function wolf(x, s, R) { // his coat: long, grey, lying one way
    P.soft(x, s, R, '#4e4946', 16, 'rgba(150,140,130,0.22)', 'rgba(10,8,10,0.4)', 20, 60); x.lineCap = 'round';
    for (let i = 0; i < 2300; i++) { const X = R() * s, Y = R() * s, a = 0.35 + (R() - 0.5) * 0.7, L = 9 + R() * 17, v = R(); x.strokeStyle = v < 0.4 ? `rgba(190,180,168,${0.1 + R() * 0.32})` : v < 0.8 ? `rgba(18,14,16,${0.15 + R() * 0.35})` : `rgba(120,100,84,${0.1 + R() * 0.3})`; x.lineWidth = 0.8 + R() * 1.4; wrap(s, X, Y, L, (px, py) => { x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * L * 0.5, py + Math.sin(a) * L * 0.5 + 2, px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); }); }
  }
  function ginger(x, s, R) {
    P.soft(x, s, R, '#a5602a', 26, 'rgba(232,160,90,0.3)', 'rgba(70,30,6,0.34)', 14, 48); P.noise(x, s, R, 3200, 0.2, '240,190,130', '60,26,6');
    x.fillStyle = 'rgba(60,26,8,0.5)'; for (let i = 0; i < 60; i++) { const X = R() * s, Y = R() * s, r = 0.8 + R() * 1.8; wrap(s, X, Y, 4, (px, py) => { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }); }
    for (const y of [40, 168]) { icing(x, s, y + 2.5, 13, 8, 6, 'rgba(60,24,6,0.45)'); icing(x, s, y, 13, 8, 5.5, '#fbf6ee'); x.fillStyle = '#fbf6ee'; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc((i + 0.5) * s / 8, y + 9, 3, 0, TAU); x.fill(); } }
    const GC = ['#d8202c', '#2f9e44', '#f0b020', '#8a3ad0'];
    for (let i = 0; i < 4; i++) { const X = i * 64 + 32, Y = 104; wrap(s, X, Y, 16, (px, py) => { x.save(); x.translate(px, py + 1.5); x.scale(0.62, 0.62); x.fillStyle = 'rgba(50,20,4,0.45)'; D.gum(x, 'rgba(50,20,4,0.45)'); x.translate(0, -2.5); D.gum(x, GC[i]); x.restore(); }); SH.heart(x, i * 64, 232, 11, 0, '#fbf6ee'); SH.heart(x, i * 64, 232, 7, 0, '#c8303a'); if (i === 0) { SH.heart(x, s, 232, 11, 0, '#fbf6ee'); SH.heart(x, s, 232, 7, 0, '#c8303a'); } }
  }
  function briars(x, s, R, g) { // old wall, and a hundred years of briars
    if (!g) {
      P.base(x, s, R, '#6a6b74', 2600, 0.16); for (let j = 0; j < 6; j++) { const y = (j * s) / 6; x.fillStyle = 'rgba(12,12,16,0.75)'; x.fillRect(0, y - 1.5, s, 3); for (let i = 0; i < 4; i++) { const X = ((i + (j % 2) * 0.5) * s) / 4; x.fillRect(X - 1.5, y, 3, s / 6); } x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, y + 2, s, 1.5); }
      P.soft(x, s, R, 'rgba(0,0,0,0)', 18, 'rgba(70,96,48,0.5)', 'rgba(20,34,18,0.55)', 14, 44);
    } else P.fill(x, s, '#000');
    const V = mul32(33), stems = []; for (let i = 0; i < 9; i++) { let a = V() * TAU, X = V() * s, Y = V() * s; const pts = [[X, Y]]; for (let k = 0; k < 22; k++) { a += (V() - 0.5) * 0.9; X += Math.cos(a) * 11; Y += Math.sin(a) * 11; pts.push([X, Y, a]); } stems.push([pts, 3 + V() * 3]); }
    if (!g) P.tiled(x, s, () => { for (const [c, dy, k] of [['rgba(4,8,4,0.7)', 2.5, 1.6], ['#234a22', 0, 1.15], ['#5a9048', -1, 0.4]]) { x.strokeStyle = c; x.lineCap = 'round'; x.lineJoin = 'round'; for (const [pts, w] of stems) { x.lineWidth = w * k; x.beginPath(); pts.forEach(([X, Y], i) => (i ? x.lineTo(X, Y + dy) : x.moveTo(X, Y + dy))); x.stroke(); } }
      x.fillStyle = '#6a3a24'; for (const [pts] of stems) for (let i = 2; i < pts.length; i += 2) { const [X, Y, a] = pts[i], b = a + (i % 4 ? 1.5 : -1.5); x.beginPath(); x.moveTo(X + Math.cos(a) * 3, Y + Math.sin(a) * 3); x.lineTo(X - Math.cos(a) * 3, Y - Math.sin(a) * 3); x.lineTo(X + Math.cos(b) * 10, Y + Math.sin(b) * 10); x.closePath(); x.fill(); }
      for (const [pts] of stems) for (let i = 1; i < pts.length; i += 5) { const [X, Y, a] = pts[i]; SH.petal(x, X + Math.cos(a + 1.2) * 9, Y + Math.sin(a + 1.2) * 9, 8, (a || 0) + 2, '#2c5228'); } });
    for (const [pts] of stems) { const [X, Y] = pts[pts.length - 1], r = 11 + V() * 6; wrap(((s)), ((X % s) + s) % s, ((Y % s) + s) % s, 26, (px, py) => { x.save(); x.translate(px, py); x.scale(r / 24, r / 24); D.rose(x, g ? '#d0202e' : '#a30f22', g ? 'rgba(0,0,0,0.75)' : 'rgba(30,0,6,0.7)'); x.restore(); }); }
  }
  function dial(x, s, R, g) { // cut glass with a clock deep in it
    if (!g) {
      const pts = []; for (let i = 0; i < 18; i++) pts.push([R() * s, R() * s, R()]); const id = x.createImageData(s, s), d = id.data;
      cells(s, pts, 1.4, (px, py, e, bi) => { const k = pts[bi][2], v = 0.42 + k * 0.4 + ((px * (k > 0.5 ? 1 : -1) + py) % 64 + 64) % 64 / 64 * 0.14, l = e < 2.2 ? 0.5 : 0, o = (py * s + px) * 4; d[o] = 255 * Math.min(1, v * 0.66 + l); d[o + 1] = 255 * Math.min(1, v * 0.86 + l); d[o + 2] = 255 * Math.min(1, v * 1.06 + l); d[o + 3] = 255; });
      x.putImageData(id, 0, 0);
    } else P.fill(x, s, '#000');
    x.translate(s, 0); x.scale(-1, 1); /* (so the numerals read right on the side you see) */
    const c = g ? '#ffd880' : 'rgba(214,168,72,0.95)', N = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    x.save(); x.translate(s / 2, s / 2); x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 2.4; x.beginPath(); x.arc(0, 0, 100, 0, TAU); x.stroke(); x.lineWidth = 1.2; x.beginPath(); x.arc(0, 0, 70, 0, TAU); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 19px Georgia, serif'; for (let i = 0; i < 12; i++) { x.save(); x.rotate((i / 12) * TAU); x.fillText(N[i], 0, -85); x.restore(); } for (let i = 0; i < 60; i++) { x.save(); x.rotate((i / 60) * TAU); x.fillRect(-0.7, -99, 1.4, i % 5 ? 4 : 8); x.restore(); }
    const hand = (a, L, w) => { x.save(); x.rotate(a); x.beginPath(); x.moveTo(-w, 10); x.lineTo(-w * 0.5, -L * 0.6); x.lineTo(-w * 1.6, -L * 0.72); x.lineTo(0, -L); x.lineTo(w * 1.6, -L * 0.72); x.lineTo(w * 0.5, -L * 0.6); x.lineTo(w, 10); x.closePath(); x.fill(); x.restore(); }; hand(-0.035, 44, 4); hand(-0.21, 66, 3); x.beginPath(); x.arc(0, 0, 6, 0, TAU); x.fill(); x.restore();
    for (const [X, Y] of [[0, 0], [s, 0], [0, s], [s, s]]) { SH.star(x, X, Y, 26, 0, c, 8, 0.4); x.fillStyle = g ? '#000' : '#8fb0d0'; x.beginPath(); x.arc(X, Y, 7, 0, TAU); x.fill(); }
  }
  function motley(x, s, R) { // half red, half yellow, dagged where they meet, and a tune sewn along it
    const A = '#96141c', B = '#cf9a1c', h = s / 2; P.fill(x, s, A); x.fillStyle = B; x.fillRect(h, 0, h, h); x.fillRect(0, h, h, h);
    const dag = (c, X, Y, dx, dy) => { x.fillStyle = c; for (let i = 0; i < 8; i++) { x.beginPath(); const a = (i * h) / 8, b = ((i + 1) * h) / 8; if (dx) { x.moveTo(X, Y + a); x.lineTo(X + dx * 13, Y + (a + b) / 2); x.lineTo(X, Y + b); } else { x.moveTo(X + a, Y); x.lineTo(X + (a + b) / 2, Y + dy * 13); x.lineTo(X + b, Y); } x.closePath(); x.fill(); } };
    dag(A, h, 0, 1, 0); dag(B, h, h, 1, 0); dag(B, s, 0, 0, 0); dag(A, 0, h, 0, 1); dag(B, h, h, 0, 1); dag(B, 0, 0, 1, 0); dag(A, 0, h, 1, 0); dag(B, 0, 0, 0, 1); dag(A, h, 0, 0, 1);
    x.lineWidth = 1.4; x.setLineDash([5, 4]); for (const [c, X, Y] of [['rgba(255,220,130,0.5)', 0, 0], ['rgba(110,20,16,0.55)', h, 0], ['rgba(110,20,16,0.55)', 0, h], ['rgba(255,220,130,0.5)', h, h]]) { x.strokeStyle = c; x.strokeRect(X + 18, Y + 18, h - 24, h - 24); } x.setLineDash([]);
    for (const [X, Y, c] of [[70, 74, '#e6b63a'], [198, 74, '#6e0d14'], [70, 202, '#6e0d14'], [198, 202, '#e6b63a']]) { x.save(); x.translate(X, Y); x.scale(1.05, 1.05); P2.D.note(x, c); x.restore(); }
    P.noise(x, s, R, 2800, 0.13); P.soft(x, s, R, 'rgba(0,0,0,0)', 12, 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.2)', 20, 60);
  }
  function charred(x, s, R, g) { // burnt pine: long black scales, and the fire still in the gaps
    const C = mul32(17), pts = []; for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) pts.push([((i + 0.5 * (j % 2) + (C() - 0.5) * 0.7) * s) / 6, ((j + 0.5 + (C() - 0.5) * 0.7) * s) / 9, C()]);
    const id = x.createImageData(s, s), d = id.data;
    cells(s, pts, 0.36, (px, py, e, bi) => { const o = (py * s + px) * 4, k = pts[bi][2]; if (g) { const h = Math.max(0, 1 - e / (2.2 + k * 3.4)), w = h * h; d[o] = 255 * Math.min(1, h * 1.5); d[o + 1] = 255 * Math.min(1, w * (0.42 + k * 0.34)); d[o + 2] = 255 * w * h * 0.16; } else { const b = Math.min(1, e / 6), v = (15 + k * 15) * (0.35 + 0.65 * b) + (b < 1 && b > 0.5 ? 9 : 0); d[o] = v + 5; d[o + 1] = v + 1; d[o + 2] = v; } d[o + 3] = 255; });
    x.putImageData(id, 0, 0); if (!g) { x.lineWidth = 1; for (let i = 0; i < 260; i++) { const X = R() * s, Y = R() * s, L = 10 + R() * 40; x.strokeStyle = R() < 0.5 ? 'rgba(210,200,190,0.07)' : 'rgba(0,0,0,0.3)'; for (const dx of [-s, 0]) { x.beginPath(); x.moveTo(X + dx, Y); x.lineTo(X + dx + L, Y + (R() - 0.5) * 2); x.stroke(); } } P.noise(x, s, R, 2000, 0.12, '150,140,130', '0,0,0'); }
  }
  const scarlet = (x, s, R) => { P.soft(x, s, R, '#8e0a12', 14, 'rgba(230,60,30,0.32)', 'rgba(40,0,6,0.4)', 26, 80); for (let i = 0; i < 160; i++) { const X = R() * s, Y = R() * s; x.fillStyle = `rgba(255,200,120,${(R() * 0.22).toFixed(2)})`; x.fillRect(X, Y, 1.4, 1.4); } P.streaks(x, s, R, 'rgba(180,170,40,0.1)', 14); };
  const LINES = ['nce upon a time there were', 'more of us. We lived at the', 'edge of the wood, and every', 'night something counted us', 'through the window. It was', 'never in a hurry. It had a', 'very good voice for reading,', 'and it always stopped at the', 'same page, and it always said', 'the rest is for tomorrow. In', 'the morning there would be', 'one bed made, that nobody had', 'made, and the count was right.'];
  function story(x, s, R) { // the page the whole thing is printed on (turned round: on the side of the gun you see, a texture runs from the muzzle back)
    x.translate(s, 0); x.scale(-1, 1);
    P.fill(x, s, '#e2d3ae'); P.soft(x, s, R, 'rgba(0,0,0,0)', 20, 'rgba(255,246,220,0.3)', 'rgba(140,96,40,0.2)', 20, 70); P.noise(x, s, R, 2200, 0.08, '255,250,230', '90,60,20');
    x.fillStyle = 'rgba(38,24,14,0.86)'; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = '15px Georgia, serif'; LINES.forEach((t, i) => x.fillText(t, i < 3 ? 62 : 12, 26 + i * 18.4, i < 3 ? 184 : 234));
    x.fillStyle = '#8c1016'; x.fillRect(11, 11, 46, 52); x.strokeStyle = '#d8a840'; x.lineWidth = 2; x.strokeRect(13.5, 13.5, 41, 47); x.fillStyle = '#f0d48a'; x.font = '700 44px Georgia, serif'; x.textAlign = 'center'; x.fillText('O', 34, 52);
  }

  // ======================= the two that answer =======================
  // The Last Match: every shot is a match struck. Heat climbs with the shots and dies away when you stop. Cold, the wood is under
  // frost; hot, the frost is gone (it goes in patches) and the fire shows in the cracks. One heat for every gun that wears it.
  const HEAT = { v: 0, t: 0 }, UH = { uHeat: { value: 0 }, uFr: { value: null } };
  const burn = (k) => { HEAT.v = Math.min(1, HEAT.v + k); };
  const heatTick = (t) => { const dt = Math.min(0.1, Math.max(0, t - HEAT.t)); HEAT.t = t; HEAT.v = Math.max(0, HEAT.v - dt * (0.1 + HEAT.v * 0.16)); UH.uHeat.value += (HEAT.v - UH.uHeat.value) * Math.min(1, dt * 7); return UH.uHeat.value; };
  function frostTex() { // red: the frost, green: how long each patch of it lasts
    const s = 256, R = mul32(404); const A = SS.canvas(s, s, (x) => { P.soft(x, s, R, '#3a3a3a', 34, 'rgba(150,150,150,0.4)', 'rgba(0,0,0,0.45)', 16, 54); x.globalCompositeOperation = 'lighter'; P.frost(x, s, R, 'rgba(190,190,190,0.9)', 22); x.globalCompositeOperation = 'source-over'; P.noise(x, s, R, 1800, 0.3); }), B = SS.canvas(s, s, (x) => P.soft(x, s, R, '#808080', 60, 'rgba(255,255,255,0.4)', 'rgba(0,0,0,0.4)', 14, 50));
    return SS.tex(s, s, (x) => { const a = A.getContext('2d').getImageData(0, 0, s, s), b = B.getContext('2d').getImageData(0, 0, s, s); for (let i = 0; i < a.data.length; i += 4) { a.data[i + 1] = b.data[i]; a.data[i + 2] = 0; a.data[i + 3] = 255; } x.putImageData(a, 0, 0); });
  }
  function frosted(m) {
    m.onBeforeCompile = (sh) => {
      if (!UH.uFr.value) { UH.uFr.value = frostTex(); UH.uFr.value.wrapS = UH.uFr.value.wrapT = THREE.RepeatWrapping; }
      sh.uniforms.uHeat = UH.uHeat; sh.uniforms.uFr = UH.uFr;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHeat;\nuniform sampler2D uFr;\nfloat frK = 0.0;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{ vec4 fr = texture2D(uFr, vUv); float th = uHeat * 1.5 - 0.1; frK = clamp(fr.r * 1.5, 0.0, 1.0) * smoothstep(th - 0.2, th + 0.12, fr.g + 0.04); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.9, 1.0), frK * 0.92); }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, frK);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uHeat * (1.0 - frK); totalEmissiveRadiance += vec3(0.05, 0.09, 0.14) * frK * (1.0 - uHeat);');
    };
    m.customProgramCacheKey = () => 'tale-frost';
  }
  // Mirror, Mirror: the steel is a real mirror, and every shot breaks it a little more, outwards from where it was hit. Each piece then
  // sits at its own angle, so the reflection comes apart. Left alone it heals from the outside in.
  const CRACK = { v: 0, g: 0, t: 0 }, UK = { uCrack: { value: 0 }, uGlint: { value: 0 }, uCk: { value: null } };
  const strike = (k) => { CRACK.v = Math.min(1.05, CRACK.v + k); CRACK.g = 1; };
  const crackTick = (t) => { const dt = Math.min(0.1, Math.max(0, t - CRACK.t)); CRACK.t = t; CRACK.g *= Math.exp(-dt * 6); CRACK.v = Math.max(0, CRACK.v - dt * 0.11); UK.uCrack.value += (CRACK.v - UK.uCrack.value) * Math.min(1, dt * 16); UK.uGlint.value = CRACK.g; };
  function crackTex() { // red: the cracks, green: how far from the blow, blue: which piece
    const s = 256, R = mul32(777), pts = []; for (let i = 0; i < 34; i++) { const a = R() * TAU, d = Math.pow(R(), 0.8) * 124; pts.push([s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, 0.1 + R() * 0.9]); } for (const [a, b] of [[4, 6], [250, 120], [120, 250]]) pts.push([a, b, R()]);
    return SS.tex(s, s, (x) => { const id = x.createImageData(s, s), d = id.data, h = s / 2; cells(s, pts, 1, (px, py, e, bi) => { const o = (py * s + px) * 4, r = Math.hypot(px - h, py - h) / 182; d[o] = e < 4 ? 255 * (1 - Math.max(0, e - 2) / 2) : 0; d[o + 1] = r * 255; d[o + 2] = pts[bi][2] * 255; d[o + 3] = 255; }); x.putImageData(id, 0, 0); });
  }
  function mirrored(m) {
    m.onBeforeCompile = (sh) => {
      if (!UK.uCk.value) { UK.uCk.value = crackTex(); UK.uCk.value.wrapS = UK.uCk.value.wrapT = THREE.RepeatWrapping; UK.uCk.value.minFilter = THREE.LinearFilter; UK.uCk.value.generateMipmaps = false; }
      sh.uniforms.uCrack = UK.uCrack; sh.uniforms.uGlint = UK.uGlint; sh.uniforms.uCk = UK.uCk;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCrack;\nuniform float uGlint;\nuniform sampler2D uCk;\nfloat ckL = 0.0; float ckIn = 0.0; float ckId = 0.0;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{ vec4 ck = texture2D(uCk, vUv * 0.62 + vec2(0.08, 0.2)); ckIn = 1.0 - smoothstep(uCrack - 0.05, uCrack + 0.01, ck.g + 0.02); ckL = smoothstep(0.3, 0.75, ck.r) * ckIn; ckId = ck.b; diffuseColor.rgb *= 1.0 - ckIn * (0.08 + 0.34 * fract(ckId * 5.7)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.015, 0.014, 0.022), ckL * 0.94); }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.6, ckL);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (vec3(fract(ckId * 7.13), fract(ckId * 13.71), fract(ckId * 5.3)) - 0.5) * 0.62 * ckIn);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.55, 0.62, 1.0) * ckL * uGlint * 1.3;');
    };
    m.customProgramCacheKey = () => 'tale-mirror';
  }
  let HALL = null; const hall = () => {
    if (HALL) return HALL;
    const wall = (who) => SS.canvas(256, 256, (x) => {
      let g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5a5870'); g.addColorStop(0.55, '#24222e'); g.addColorStop(0.62, '#0a090e'); g.addColorStop(1, '#1c1a20'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      const win = (X, w) => { const p = new Path2D(`M${X - w} 176 L${X - w} 74 Q${X - w} 34 ${X} 12 Q${X + w} 34 ${X + w} 74 L${X + w} 176 Z`); x.save(); x.shadowColor = 'rgba(190,210,255,0.9)'; x.shadowBlur = 26; g = x.createLinearGradient(0, 12, 0, 176); g.addColorStop(0, '#f4f8ff'); g.addColorStop(1, '#8ea6dc'); x.fillStyle = g; x.fill(p); x.restore(); x.strokeStyle = '#0c0a12'; x.lineWidth = 5; x.beginPath(); x.moveTo(X, 12); x.lineTo(X, 176); for (const Y of [74, 108, 142]) { x.moveTo(X - w, Y); x.lineTo(X + w, Y); } x.stroke(); };
      win(38, 20); win(218, 20);
      if (who) { x.fillStyle = '#040306'; x.beginPath(); x.moveTo(92, 256); x.quadraticCurveTo(94, 128, 116, 112); x.quadraticCurveTo(104, 66, 128, 62); x.quadraticCurveTo(152, 66, 140, 112); x.quadraticCurveTo(162, 128, 164, 256); x.fill(); x.fillStyle = '#d8dcec'; x.beginPath(); x.ellipse(128, 90, 10, 15, 0, 0, TAU); x.fill(); x.fillStyle = '#060408'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(128 + s * 4, 87, 2.6, 3.6, 0, 0, TAU); x.fill(); } } else win(128, 26);
      for (const X of [76, 180]) { const q = x.createRadialGradient(X, 136, 1, X, 136, 15); q.addColorStop(0, 'rgba(255,246,220,1)'); q.addColorStop(0.3, 'rgba(255,200,130,0.7)'); q.addColorStop(1, 'rgba(200,120,80,0)'); x.fillStyle = q; x.fillRect(X - 30, 100, 60, 70); }
    }), flat = (up) => SS.canvas(256, 256, (x) => { if (up) { x.fillStyle = '#4a4860'; x.fillRect(0, 0, 256, 256); const q = x.createRadialGradient(128, 128, 6, 128, 128, 110); q.addColorStop(0, '#ffffff'); q.addColorStop(0.35, '#d4daf0'); q.addColorStop(1, 'rgba(100,104,140,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); } else for (let i = 0; i < 64; i++) { x.fillStyle = (i + (i >> 3)) % 2 ? '#2a2830' : '#08070a'; x.fillRect((i % 8) * 32, (i >> 3) * 32, 32, 32); } });
    HALL = new THREE.CubeTexture([wall(false), wall(true), flat(true), flat(false), wall(false), wall(true)]); HALL.needsUpdate = true; return HALL;
  };
  const gate = {}; const once = (k, ms, fn) => { const t = performance.now(), d = t - (gate[k] || 0); if (d > ms) { gate[k] = t; fn(Math.min(1.2, d / 1000)); } }; // (a shotgun asks for a colour per pellet)

  // ======================= the charms =======================
  const MC = {}, cmat = (k, color, r, m, extra) => MC[k] || (MC[k] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: r, metalness: m }, extra || {})));
  const shiny = (k, color, r, m, e = 0.6, extra) => cmat(k, color, r, m, Object.assign({ envMap: env(), envMapIntensity: e }, extra || {}));
  const pic = (k, w, h, fn) => MC['t' + k] || (MC['t' + k] = SS.tex(w, h, fn));
  const lathe = (k, pts, n = 16) => K.G('x_' + k, () => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n));
  const CH = K.charms;
  CH.redcape = ({ add, sph, chain, sw, C, G }) => { // a little red cape, hood up, and the wrong eyes in it
    const y = chain(C.brass(), 2), wool = cmat('x_wool', 0xa8101c, 0.85, 0, { side: THREE.DoubleSide }), g = new THREE.Group(); g.position.y = y - 0.002; sw.add(g);
    add(G('x_cape', () => { const q = new THREE.CylinderGeometry(0.0034, 0.0082, 0.0145, 22, 4, true, 0.35, TAU - 0.7), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + Math.sin(a * 9) * 0.07 * (0.5 - p.getY(i) / 0.0145); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } q.computeVertexNormals(); return q; }), wool, 0, -0.0145, 0, 0, 0, 0, 1, 1, 1, g);
    add(G('x_hood', () => new THREE.SphereGeometry(0.0054, 18, 14, 0.55 + PI / 2, TAU - 1.1)), wool, 0, -0.0048, 0, 0.12, 0, 0, 1, 1.16, 1.05, g); add(sph(0.0044, 14, 10), C.black(), 0, -0.0052, -0.0004, 0, 0, 0, 1, 1.1, 1, g); add(sph(0.003, 10, 8), C.black(), 0, -0.0145, 0, 0, 0, 0, 1.1, 2.1, 1.1, g);
    const eye = C.own('capeeye', 0xffc820), E = [-1, 1].map((s) => add(sph(0.00085, 8, 6), eye, s * 0.0016, -0.005, 0.0042, 0, 0, s * 0.45, 1.4, 0.75, 0.6, g)); add(sph(0.0009, 8, 6), C.gold(), 0, -0.0092, 0.0042, 0, 0, 0, 1, 1, 1, g);
    return (t) => { const k = t % 4.6 > 4.4 ? 0.06 : 0.75; for (const e of E) e.scale.y = k; g.rotation.y = Math.sin(t * 0.8) * 0.5; };
  };
  CH.gman = ({ add, chain, sw, C, G }) => { // a gingerbread man, one foot already gone
    const y = chain(C.gold(), 1), face = cmat('x_gman', 0xffffff, 0.75, 0, { map: pic('gman', 128, 128, (x) => { x.fillStyle = '#a5602a'; x.fillRect(0, 0, 128, 128); P.noise(x, 128, mul32(5), 900, 0.2, '240,190,130', '60,26,6'); x.translate(64, 64); x.scale(6.2, 6.2); x.strokeStyle = '#fbf6ee'; x.lineWidth = 0.75; x.lineCap = 'round'; for (const [a, b, c, d] of [[-6.6, 2.4, -6.2, 5], [6.6, 2.4, 6.2, 5], [-4.6, -6.4, -2, -5.8]]) { x.beginPath(); x.moveTo(a, -b); x.lineTo((a + c) / 2 + 0.5, -(b + d) / 2); x.lineTo(c, -d); x.stroke(); } x.beginPath(); x.arc(0, -6.6, 1.9, 0.35, PI - 0.35); x.stroke(); x.fillStyle = '#1a0c06'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 1.3, -7.8, 0.55, 0, TAU); x.fill(); } x.fillStyle = '#d8202c'; for (const v of [-2.6, -0.2]) { x.beginPath(); x.arc(0, v, 0.8, 0, TAU); x.fill(); } }) });
    const geo = G('x_gmanG', () => {
      const H = [[2.4, 9.8], [3.7, 7.4], [2.7, 5.1], [3.6, 4.9], [6.4, 5.4], [8.2, 4], [7.4, 2], [4.2, 1.5], [3.1, 0], [3.3, -3], [4.9, -7.4], [3.4, -9.4], [1.6, -8.2], [0, -4]], s = new THREE.Shape(), L = [[0, 10.4]].concat(H, [[-0.9, -4.6], [-2.2, -5.2], [-3, -4.4], [-3.9, -4.9], [-3.3, -3], [-3.1, 0], [-4.2, 1.5], [-7.4, 2], [-8.2, 4], [-6.4, 5.4], [-3.6, 4.9], [-2.7, 5.1], [-3.7, 7.4], [-2.4, 9.8]]);
      s.setFromPoints(new THREE.CatmullRomCurve3(L.map(([a, b]) => new V3(a, b, 0)), true, 'catmullrom', 0.5).getPoints(70).map((p) => new THREE.Vector2(p.x, p.y))); const g = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.3, bevelSegments: 2 }); g.translate(0, 0, -0.75); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 20.6 + 0.5, uv.getY(i) / 20.6 + 0.5); return g;
    }), g = new THREE.Group(); g.position.y = y - 0.0092; sw.add(g); add(geo, face, 0, 0, 0, 0, 0, 0, 0.00088, 0.00088, 0.00088, g);
    return (t) => { g.rotation.y = Math.sin(t * 1.3) * 0.6; g.rotation.z = Math.sin(t * 9) * 0.05 * Math.max(0, Math.sin(t * 0.9)); }; // (now and then it kicks)
  };
  CH.spindle = ({ add, sph, cy, sw, C }) => { // a spindle wound with gold, blood on the point
    const g = new THREE.Group(); g.position.y = -0.0135; sw.add(g); const wood = cmat('x_spinw', 0x5a3416, 0.55, 0), gold = shiny('x_spint', 0xd8a83a, 0.4, 0.7, 0.7);
    add(cy(0.00025, 0.00025, 0.006, 4), gold, 0, 0.0105, 0, 0, 0, 0, 1, 1, 1, g); add(lathe('spinS', [[0.0001, -0.0125], [0.0007, -0.0085], [0.0011, 0], [0.0009, 0.006], [0.0004, 0.0085], [0.0001, 0.0088]]), wood, 0, 0, 0, 0, 0, 0, 1, 1, 1, g);
    add(lathe('spinT', [[0.0006, -0.0052], [0.0022, -0.0038], [0.0036, -0.001], [0.0034, 0.0008], [0.0018, 0.004], [0.0007, 0.0056]], 20), gold, 0, 0, 0, 0, 0, 0, 1, 1, 1, g); for (let i = 0; i < 5; i++) add(K.G('x_spinR' + i, () => new THREE.TorusGeometry([0.0028, 0.0037, 0.0036, 0.0028, 0.0019][i], 0.0002, 4, 22)), wood, 0, -0.003 + i * 0.0017, 0, PI / 2 + 0.12, 0, 0, 1, 1, 1, g);
    add(cy(0.0046, 0.0042, 0.0014, 18), wood, 0, -0.0064, 0, 0, 0, 0, 1, 1, 1, g); add(sph(0.0009, 8, 6), C.ruby(), 0, -0.013, 0, 0, 0, 0, 1, 1.5, 1, g); return (t) => { g.rotation.y = t * 5; };
  };
  CH.slipper = ({ add, chain, sw, C, G }) => { // a glass slipper, the heel a splinter
    const y = chain(C.silver(), 2), g = new THREE.Group(); g.position.y = y - 0.0058; sw.add(g);
    add(G('x_slip', () => { const s = new THREE.Shape(); s.moveTo(-8.4, -4.2); s.quadraticCurveTo(-9.4, -2.2, -6.6, -1.2); s.quadraticCurveTo(-2.6, 0.2, 1.4, 3.6); s.quadraticCurveTo(4.6, 5.6, 7.6, 5.2); s.lineTo(8, 2.2); s.lineTo(6.6, -4.4); s.lineTo(5.9, -4.4); s.lineTo(5.6, 0.4); s.quadraticCurveTo(1.6, -0.6, -1.6, -3.8); s.quadraticCurveTo(-4.4, -5, -8.4, -4.2); const q = new THREE.ExtrudeGeometry(s, { depth: 3.4, bevelEnabled: true, bevelThickness: 0.9, bevelSize: 0.5, bevelSegments: 3, curveSegments: 12 }); q.translate(0, 0, -1.7); return q; }), C.ice(), 0, 0, 0, 0, 0, 0, 0.00098, 0.00098, 0.00098, g);
    add(K.G('gem', () => new THREE.OctahedronGeometry(0.0024)), C.gold(), -0.0052, -0.0002, 0, 0, 0, 0, 0.6, 0.6, 0.6, g); return (t) => { g.rotation.y = t * 0.9; };
  };
  CH.ratflute = ({ add, sph, sw, C, G }) => { // a rat hung up by its tail. It does not like it
    const fur = cmat('x_rat', 0x4a3c34, 0.85, 0), pink = cmat('x_ratp', 0xc88a80, 0.5, 0), g = new THREE.Group(); sw.add(g);
    add(G('x_rtail', () => tube([[0, 0, 0], [0.0012, -0.004, 0], [-0.0008, -0.008, 0], [0, -0.0115, 0]], 0.0005, 0.0011, 16, 6)), pink, 0, 0, 0, 0, 0, 0, 1, 1, 1, g);
    const b = new THREE.Group(); b.position.y = -0.011; g.add(b); add(sph(0.0036, 14, 10), fur, 0, -0.0042, 0, 0, 0, 0, 1, 1.5, 0.95, b); add(G('x_rhead', () => new THREE.ConeGeometry(0.0026, 0.0068, 12)), fur, 0, -0.0112, 0.0006, PI - 0.15, 0, 0, 1, 1, 1, b); add(sph(0.0007, 6, 5), pink, 0, -0.0146, 0.0002, 0, 0, 0, 1, 1, 1, b);
    for (const s of [-1, 1]) { add(sph(0.0016, 10, 8), pink, s * 0.0024, -0.0088, 0, 0, 0, 0, 0.9, 1, 0.35, b); add(sph(0.00055, 6, 5), C.glow(0xff3020), s * 0.0012, -0.0112, 0.0021, 0, 0, 0, 1, 1, 1, b); }
    const L = [[-1, -0.0066], [1, -0.0066], [-1, -0.0008], [1, -0.0008]].map(([s, y]) => add(G('x_rleg', () => new THREE.CylinderGeometry(0.0005, 0.0004, 0.0032, 5).translate(0, -0.0016, 0)), pink, s * 0.0024, y, 0.0014, 0, 0, s * 1.1, 1, 1, 1, b));
    return (t) => { const w = Math.max(0, Math.sin(t * 0.9)) ** 3; b.rotation.z = Math.sin(t * 13) * 0.35 * w; b.rotation.x = Math.sin(t * 9) * 0.2 * w; L.forEach((l, i) => { l.rotation.x = Math.sin(t * 17 + i * 1.7) * 0.8 * (0.15 + w); }); g.rotation.y = Math.sin(t * 0.6) * 0.7; };
  };
  CH.matchbox = ({ add, bx, cy, sph, chain, sw, C, G }) => { // a box with one match left in it, lit. It burns with your firing
    const y = chain(C.iron(), 1), lab = cmat('x_mbox', 0xffffff, 0.75, 0, { map: pic('mbox', 96, 128, (x) => { x.fillStyle = '#c8301c'; x.fillRect(0, 0, 96, 128); x.fillStyle = '#f0dca8'; x.fillRect(8, 8, 80, 112); x.fillStyle = '#1c2a4a'; x.fillRect(12, 12, 72, 104); SH.star(x, 48, 50, 24, 0, '#f0dca8', 5, 0.42); x.fillStyle = '#f0dca8'; x.textAlign = 'center'; x.font = '700 15px Georgia, serif'; x.fillText('LAST', 48, 92); x.fillText('MATCH', 48, 109); P.noise(x, 128, mul32(8), 600, 0.12); }) }), rough = cmat('x_mrough', 0x3a1c16, 1, 0), g = new THREE.Group(); g.position.y = y - 0.0072; sw.add(g);
    add(bx(0.0095, 0.0128, 0.0038), rough, 0, 0, 0, 0, 0, 0, 1, 1, 1, g); for (const s of [1, -1]) add(G('x_mlab', () => new THREE.PlaneGeometry(0.0095, 0.0128)), lab, 0, 0, s * 0.00195, 0, s < 0 ? PI : 0, 0, 1, 1, 1, g);
    const m = new THREE.Group(); m.position.set(0.0058, 0.0022, 0.0012); m.rotation.z = -0.5; g.add(m); add(bx(0.0008, 0.0095, 0.0008), cmat('x_mstick', 0xd8b888, 0.8, 0), 0, 0, 0, 0, 0, 0, 1, 1, 1, m); add(sph(0.0009, 8, 6), C.black(), 0, 0.0048, 0, 0, 0, 0, 1, 1.4, 1, m);
    const fg = G('x_mflame', () => new THREE.LatheGeometry([[0.0001, -0.0012], [0.0014, 0], [0.0019, 0.0016], [0.0014, 0.0042], [0.0005, 0.0072], [0.00005, 0.0095]].map(([a, b]) => new THREE.Vector2(a, b)), 10)), fl = new THREE.Group(); fl.position.y = 0.005; fl.rotation.z = 0.5; m.add(fl); const f1 = add(fg, C.glow(0xff7a18), 0, 0, 0, 0, 0, 0, 1, 1, 1, fl), f2 = add(fg, C.glow(0xffe08a), 0, 0.0003, 0.0004, 0, 0, 0, 0.55, 0.6, 0.55, fl);
    return (t) => { const h = heatTick(t), k = (0.55 + h * 0.9) * (1 + Math.sin(t * 14) * 0.09 + Math.sin(t * 25) * 0.06); f1.scale.set(0.7 + h * 0.5, k, 0.7 + h * 0.5); f2.scale.set(0.4 + h * 0.25, k * 0.6, 0.4 + h * 0.25); fl.rotation.x = Math.sin(t * 6) * 0.14; };
  };
  CH.handmirror = ({ add, cy, to, chain, sw, C, G }) => { // a hand mirror. Somebody else uses it
    const y = chain(C.gold(), 1), gold = C.gold(), g = new THREE.Group(); g.position.y = y - 0.0078; sw.add(g);
    add(to(0.0066, 0.0009, 30), gold, 0, 0, 0, 0, 0, 0, 0.86, 1.08, 1, g); const pane = shiny('x_pane', 0xe4ecf6, 0.03, 1, 1.7, { side: THREE.DoubleSide }); add(G('x_paneG', () => new THREE.CircleGeometry(0.0064, 30)), pane, 0, 0, 0, 0, 0, 0, 0.86, 1.08, 1, g);
    add(lathe('mhand', [[0.0001, -0.0092], [0.0011, -0.0084], [0.0007, -0.006], [0.0013, -0.003], [0.0008, 0]], 12), gold, 0, -0.0074, 0, 0, 0, 0, 1, 1, 1, g); for (const s of [-1, 1]) add(to(0.0014, 0.0004, 12, 4.4), gold, s * 0.0026, -0.0072, 0, 0, 0, s > 0 ? -0.6 : 1.4 + PI / 2, 1, 1, 1, g);
    const fm = MC.x_face || (MC.x_face = new THREE.MeshBasicMaterial({ map: pic('mface', 96, 120, (x) => { x.clearRect(0, 0, 96, 120); const q = x.createRadialGradient(48, 56, 6, 48, 56, 50); q.addColorStop(0, 'rgba(236,240,255,0.98)'); q.addColorStop(0.62, 'rgba(170,180,226,0.75)'); q.addColorStop(1, 'rgba(120,120,200,0)'); x.fillStyle = q; x.beginPath(); x.ellipse(48, 58, 34, 50, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(16,10,34,0.96)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(48 + s * 13, 48, 7, 9, s * 0.2, 0, TAU); x.fill(); } x.beginPath(); x.moveTo(26, 78); x.quadraticCurveTo(48, 104, 70, 78); x.quadraticCurveTo(48, 90, 26, 78); x.fill(); x.beginPath(); x.moveTo(48, 56); x.lineTo(44, 68); x.lineTo(52, 68); x.fill(); }), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    for (const s of [1, -1]) add(G('x_faceG', () => new THREE.PlaneGeometry(0.0098, 0.0124)), fm, 0, 0, s * 0.0003, 0, s < 0 ? PI : 0, 0, 1, 1, 1, g);
    return (t) => { crackTick(t); const k = t % 6.5; fm.opacity = Math.max(CRACK.g * 0.9, k < 3.6 ? 0 : k < 4.6 ? k - 3.6 : k < 5.7 ? 1 : Math.max(0, 6.5 - k) * 1.25) * 0.95; g.rotation.y = Math.sin(t * 0.7) * 0.42; };
  };
  Object.assign(CHARM_CSS, { redcape: '#b01020', gman: '#a5602a', spindle: '#d8a83a', slipper: '#cfe8ff', ratflute: '#4a3c34', matchbox: '#ff8a20', handmirror: '#e8c060' });

  // ======================= Once Upon a Time: the toy theatre =======================
  // Painted once, 256 px a scene: what is far away, what stands at the sides, and the two who act in it. All in cut paper.
  const cutout = (x, L, edge = 7) => { x.lineJoin = 'round'; x.lineCap = 'round'; for (const [p, , w] of L) { x.strokeStyle = x.fillStyle = '#efe2c2'; x.lineWidth = (w || 0) + edge; x.stroke(p); if (!w) x.fill(p); } for (const [p, c, w] of L) { if (w) { x.strokeStyle = c; x.lineWidth = w; x.stroke(p); } else { x.fillStyle = c; x.fill(p); } } };
  const pp = (d) => new Path2D(d), circ = (a, b, r, q = r) => { const p = new Path2D(); p.ellipse(a, b, r, q, 0, 0, TAU); return p; };
  const ACT = [ // (0, 0) is the ground between the feet; about 124 px tall
    [[pp('M22 -8 L34 -92'), '#6a4420', 5], [pp('M24 -96 L46 -104 Q50 -88 42 -78 L30 -84 Z'), '#c9ced6'], [pp('M-15 -14 L-15 0 L-4 0 L-4 -14 Z M4 -14 L4 0 L15 0 L15 -14 Z'), '#1a1012'], [pp('M-14 -92 Q-34 -50 -38 -12 Q0 -2 38 -12 Q34 -50 14 -92 Z'), '#b80f1c'], [pp('M-9 -86 L-14 -12 L14 -12 L9 -86 Z'), '#20141a'], [pp('M0 -128 Q-24 -120 -21 -98 Q-18 -80 0 -80 Q18 -80 21 -98 Q24 -120 0 -128 Z'), '#d0121f'], [circ(0, -99, 12, 14), '#f1dcc6'], [pp('M-12 -104 Q0 -118 12 -104 L12 -110 Q0 -122 -12 -110 Z'), '#3a1a10'], [circ(-4.5, -98, 1.8, 2.4), '#14080a'], [circ(4.5, -98, 1.8, 2.4), '#14080a']],
    [[pp('M26 -30 Q56 -34 52 -4'), '#34343e', 13], [pp('M-18 -34 L-22 0 L-4 0 L-4 -30 Z M6 -30 L8 0 L24 0 L22 -34 Z'), '#2c2c36'], [pp('M-20 -88 Q-30 -40 -22 -22 Q0 -14 26 -22 Q34 -56 20 -88 Z'), '#e8e0d0'], [pp('M-22 -78 L-52 -52 M20 -80 L46 -48'), '#3a3a46', 11], [pp('M-58 -58 L-50 -40 M-54 -60 L-44 -42 M42 -40 L54 -44 M46 -36 L54 -36'), '#ded8cc', 3], [pp('M-14 -122 L-10 -138 L0 -122 L12 -138 L18 -118 L16 -92 L-10 -84 L-40 -92 L-42 -98 L-16 -108 Z'), '#3c3c48'], [pp('M-18 -116 Q2 -140 24 -112 Q4 -122 -18 -116 Z'), '#f4eee2'], [pp('M-38 -92 L-34 -86 L-30 -91 L-26 -85 L-22 -90 L-18 -84'), '#fbf8f0', 2.4], [circ(-9, -106, 3.4), '#ffd02a']],
    [[pp('M-13 -40 L-16 0 L-3 0 L-1 -40 Z'), '#c8941a'], [pp('M1 -40 L3 0 L16 0 L13 -40 Z'), '#9a141c'], [pp('M-16 -88 L-20 -36 L0 -30 L0 -88 Z'), '#9a141c'], [pp('M0 -88 L0 -30 L20 -36 L16 -88 Z'), '#c8941a'], [pp('M-14 -80 L-34 -92 L-22 -100 M14 -80 L-4 -92'), '#c8941a', 7], [pp('M-44 -101 L-2 -95'), '#e8d8b0', 5], [circ(2, -102, 11, 13), '#e9cfae'], [pp('M-22 -108 L30 -112 L10 -128 L-8 -124 Z'), '#8c1018'], [pp('M14 -118 Q36 -134 40 -150'), '#f0c030', 4], [circ(-4, -102, 1.8), '#14080a']],
    [[pp('M18 -12 Q50 -10 48 -48 Q46 -66 58 -72'), '#c08a80', 6], [pp('M-20 -10 L-22 0 L-4 0 L-2 -10 Z M4 -10 L6 0 L24 0 L20 -12 Z'), '#c08a80'], [pp('M-18 -80 Q-34 -34 -20 -8 Q0 -2 20 -8 Q32 -40 14 -82 Z'), '#54463e'], [pp('M-14 -62 L-36 -54 M8 -60 L-22 -44'), '#54463e', 8], [circ(-2, -108, 12), '#c08a80'], [circ(16, -106, 11), '#c08a80'], [pp('M18 -98 Q20 -78 4 -76 Q-16 -72 -42 -84 Q-20 -104 2 -106 Q14 -106 18 -98 Z'), '#5e5048'], [circ(-9, -92, 3), '#ff3020'], [pp('M-12 -112 L-14 -128 L-4 -120 L4 -132 L10 -120 L20 -126 L18 -112 Z'), '#e8b830'], [circ(-42, -84, 3), '#c08a80']],
    [[pp('M-26 -8 L-34 -98'), '#5a5e66', 5], [pp('M-34 -98 L-42 -108 M-34 -98 L-28 -110'), '#5a5e66', 4], [pp('M-14 -14 L-14 0 L-3 0 L-3 -14 Z M3 -14 L3 0 L14 0 L14 -14 Z'), '#2a1a12'], [pp('M-13 -84 L-32 -12 L32 -12 L13 -84 Z'), '#24583a'], [pp('M-10 -78 L-18 -14 L18 -14 L10 -78 Z'), '#ead9b8'], [pp('M-13 -78 L-28 -56 M13 -78 L28 -54'), '#f0e6d2', 8], [circ(0, -98, 13, 14), '#efcfae'], [pp('M-15 -96 Q-16 -118 0 -118 Q16 -118 15 -96 Q8 -108 0 -108 Q-8 -108 -15 -96 Z'), '#d09a3a'], [pp('M-15 -96 L-19 -68 M15 -96 L19 -68'), '#d09a3a', 6], [circ(-5, -97, 1.8, 2.4), '#14080a'], [circ(5, -97, 1.8, 2.4), '#14080a']],
    [[pp('M32 -2 L24 -96 Q22 -106 32 -104'), '#4a2e18', 5], [pp('M-12 -92 Q-34 -40 -40 -2 L36 -2 Q34 -50 12 -92 Z'), '#1c1626'], [pp('M-14 -72 L-44 -60 M10 -72 L26 -62'), '#2a2236', 9], [pp('M-52 -66 L-42 -58 M-54 -58 L-42 -56 M-50 -50 L-42 -54'), '#93a87a', 3.4], [pp('M10 -108 Q12 -84 -4 -84 L-14 -80 L-10 -90 L-30 -88 Q-18 -98 -14 -110 Z'), '#93a87a'], [pp('M-34 -110 Q0 -100 32 -112 L14 -116 L2 -152 L-14 -114 Z'), '#120e1a'], [pp('M-15 -115 Q0 -110 15 -116'), '#a01822', 4], [circ(-9, -101, 2.2), '#ffe040']],
    [[pp('M-6 -40 L-10 0 M8 -40 L24 -8'), '#f0dcc4', 7], [circ(27, -6, 6, 3.6), '#bfe6ff'], [pp('M-10 -84 Q-46 -50 -44 -22 L-30 -30 L-18 -20 L-4 -28 L10 -18 L24 -28 L42 -20 Q40 -54 10 -84 Z'), '#8e93a6'], [pp('M-10 -82 L-8 -60 L8 -60 L10 -82 Z'), '#6b7088'], [pp('M-11 -80 L-34 -66 M11 -80 L36 -92'), '#f0dcc4', 6], [circ(0, -98, 12, 13), '#f0dcc4'], [circ(4, -118, 8), '#5a3a22'], [pp('M-13 -98 Q-12 -114 0 -114 Q14 -114 13 -96 Q4 -108 -13 -98 Z'), '#5a3a22'], [circ(-4, -98, 1.8, 2.4), '#14080a'], [circ(5, -98, 1.8, 2.4), '#14080a']],
    [[pp('M-7 -44 L-10 -2 M7 -44 L10 -2'), '#e6dcc4', 6], [pp('M-16 -88 L-24 -30 L-8 -44 L0 -40 L8 -44 L24 -30 L16 -88 Z'), '#16182a'], [pp('M-6 -84 L-5 -50 L5 -50 L6 -84 Z'), '#e6dcc4'], [pp('M-5 -78 L5 -78 M-5 -70 L5 -70 M-5 -62 L5 -62'), '#16182a', 2.6], [pp('M-15 -82 L-34 -66 L-50 -76 M15 -82 L28 -60'), '#16182a', 7], [pp('M-50 -76 L-60 -82 M-50 -76 L-61 -74'), '#e6dcc4', 3.4], [circ(0, -102, 13, 14), '#efe6d0'], [circ(-5, -103, 3.6, 4.2), '#0c0a12'], [circ(5, -103, 3.6, 4.2), '#0c0a12'], [pp('M-6 -92 L6 -92 M-3 -95 L-3 -89 M3 -95 L3 -89'), '#0c0a12', 1.8], [pp('M-20 -113 L20 -113 L20 -118 L13 -118 L14 -146 L-14 -146 L-13 -118 L-20 -118 Z'), '#0e1020'], [pp('M-13 -121 L13 -121'), '#a01822', 5]],
  ];
  const actTex = () => tex('th_act', 1024, 192, (x) => { ACT.forEach((L, i) => { x.save(); x.beginPath(); x.rect(i * 128, 0, 128, 192); x.clip(); x.translate(i * 128 + 64, 176); x.fillStyle = '#4a3018'; x.fillRect(-2.5, -20, 5, 40); cutout(x, L); x.restore(); }); });
  const sky = (x, a, b, c) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, a); g.addColorStop(0.7, b); g.addColorStop(1, c || b); x.fillStyle = g; x.fillRect(0, 0, 256, 256); };
  const moon = (x, X, Y, r, c = '#f6ecc6') => { const g = x.createRadialGradient(X, Y, r * 0.6, X, Y, r * 2.6); g.addColorStop(0, 'rgba(255,240,190,0.5)'); g.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); x.fillStyle = 'rgba(150,130,80,0.22)'; for (const [a, b, q] of [[-0.3, -0.2, 0.22], [0.3, 0.25, 0.3], [0.1, -0.5, 0.14]]) { x.beginPath(); x.arc(X + a * r, Y + b * r, q * r, 0, TAU); x.fill(); } };
  const pine = (x, X, Y, h, c) => { x.fillStyle = c; for (let k = 0; k < 5; k++) { const w = h * (0.1 + k * 0.055), y = Y - h + k * h * 0.17; x.beginPath(); x.moveTo(X, y - h * 0.1); x.lineTo(X + w, y + h * 0.17); x.lineTo(X - w, y + h * 0.17); x.closePath(); x.fill(); } x.fillRect(X - h * 0.025, Y - h * 0.16, h * 0.05, h * 0.18); };
  const backTex = () => tex('th_back', 1024, 256, (x) => {
    const at = (i, fn) => { x.save(); x.beginPath(); x.rect(i * 256, 0, 256, 256); x.clip(); x.translate(i * 256, 0); fn(mul32(60 + i)); x.restore(); };
    at(0, (R) => { sky(x, '#0a2030', '#2a6a68', '#5a8a78'); moon(x, 170, 74, 38); for (let i = 0; i < 16; i++) pine(x, i * 18 - 8 + R() * 10, 214, 80 + R() * 50, '#1c4a4c'); for (let i = 0; i < 12; i++) pine(x, i * 24 - 6 + R() * 12, 236, 90 + R() * 60, '#0e2c32'); x.fillStyle = '#08191e'; x.fillRect(0, 226, 256, 30); });
    at(1, (R) => { sky(x, '#1c1440', '#8a3c5c', '#e08a50'); moon(x, 64, 60, 24); for (const [c, h0] of [['#4a2450', 150], ['#241230', 112]]) for (let i = 0; i < 7; i++) { const w = 38 + R() * 16, X = i * 40 - 14, h = h0 - R() * 34; x.fillStyle = c; x.fillRect(X, 256 - h, w, h); x.beginPath(); x.moveTo(X - 5, 256 - h); x.lineTo(X + w / 2, 256 - h - 34 - R() * 18); x.lineTo(X + w + 5, 256 - h); x.closePath(); x.fill(); x.fillStyle = '#ffc85a'; for (let k = 0; k < 3; k++) if (R() < 0.65) x.fillRect(X + 7 + (k % 2) * 15, 256 - h + 12 + k * 18, 7, 9); } });
    at(2, (R) => { x.fillStyle = '#4a1c0c'; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 11; j++) for (let i = 0; i < 7; i++) { const v = R(); x.fillStyle = `rgb(${110 + v * 40},${46 + v * 20},${22 + v * 10})`; x.fillRect(i * 42 - (j % 2) * 20 + 2, j * 24 + 2, 38, 20); } const g = x.createRadialGradient(128, 186, 10, 128, 170, 120); g.addColorStop(0, 'rgba(255,220,110,0.95)'); g.addColorStop(0.5, 'rgba(255,120,30,0.5)'); g.addColorStop(1, 'rgba(255,90,10,0)'); x.fillStyle = '#1a0804'; x.beginPath(); x.moveTo(62, 256); x.lineTo(62, 150); x.quadraticCurveTo(128, 62, 194, 150); x.lineTo(194, 256); x.fill(); x.fillStyle = g; x.fillRect(0, 0, 256, 256); for (const [c, k] of [['#ff6a10', 1], ['#ffb030', 0.68], ['#fff0b0', 0.36]]) { x.fillStyle = c; x.beginPath(); x.moveTo(128 - 54 * k, 240); for (let i = 0; i <= 6; i++) x.quadraticCurveTo(128 - 54 * k + (i - 0.3) * 18 * k, 240 - (i % 2 ? 40 : 100) * k, 128 - 54 * k + i * 18 * k, 240 - (i % 2 ? 80 : 26) * k); x.lineTo(128 + 54 * k, 240); x.fill(); } });
    at(3, () => { sky(x, '#0a1034', '#30448c', '#6a78b8'); x.fillStyle = '#141a3c'; x.fillRect(66, 40, 124, 216); x.beginPath(); x.moveTo(56, 44); x.lineTo(128, -30); x.lineTo(200, 44); x.fill(); x.save(); x.translate(128, 104); x.scale(2.3, 2.3); D.clock(x, '#f4e6b8', '#2c2440'); x.restore(); x.fillStyle = '#c8bca0'; for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#8f88a8' : '#b4aec8'; x.fillRect(40 - i * 8, 196 + i * 10, 176 + i * 16, 10); } for (const [a, b] of [[24, 40], [226, 60], [34, 120], [236, 130]]) SH.star(x, a, b, 7, 0, '#fff4c8', 4, 0.25); });
  });
  const wingTex = () => tex('th_wing', 1024, 256, (x) => {
    const at = (i, fn) => { x.save(); x.beginPath(); x.rect(i * 256, 0, 256, 256); x.clip(); x.translate(i * 256, 0); fn(); x.restore(); }, both = (fn) => { fn(); x.save(); x.translate(256, 0); x.scale(-1, 1); fn(); x.restore(); };
    at(0, () => both(() => cutout(x, [[pp('M-10 256 L6 -10 L40 -10 Q30 90 50 256 Z'), '#0a1c1c'], [pp('M34 70 Q70 54 86 22 M36 96 Q66 96 88 78 M70 48 L92 50'), '#0a1c1c', 9], [pp('M-10 256 Q30 212 78 256 Z'), '#12302c'], [circ(24, 118, 4, 5), '#ffd23a'], [circ(38, 118, 4, 5), '#ffd23a']], 6)));
    at(1, () => both(() => cutout(x, [[pp('M-10 256 L-10 70 L24 34 L58 70 L52 70 L52 256 Z'), '#5a2a1c'], [pp('M-10 118 L52 118 M-10 176 L52 176 M22 70 L22 256'), '#d8a868', 5], [pp('M52 84 L78 84 L78 98'), '#2a1a18', 5], [pp('M68 98 L88 98 L84 128 L72 128 Z'), '#ffcf5a']], 6)));
    at(2, () => both(() => cutout(x, [[pp('M-10 256 L-10 -10 L46 -10 L46 256 Z'), '#a5602a'], [pp('M46 -10 Q58 6 46 22 Q58 38 46 54 Q58 70 46 86 Q58 102 46 118 Q58 134 46 150 Q58 166 46 182 Q58 198 46 214 Q58 230 46 256'), '#fbf6ee', 8], [circ(18, 40, 11), '#d8202c'], [circ(18, 104, 11), '#2f9e44'], [circ(18, 168, 11), '#f0b020'], [pp('M64 256 L64 150 Q64 122 84 126 Q94 130 90 144'), '#e8e0d8', 11]], 6)));
    at(3, () => both(() => cutout(x, [[pp('M-10 256 L-10 -10 L34 -10 L34 256 Z'), '#d8d2e4'], [pp('M8 -10 L8 256 M22 -10 L22 256'), '#a8a0c0', 4], [pp('M-10 -10 L96 -10 Q70 56 34 70 Q42 120 24 164 L-10 164 Z'), '#8c1220'], [pp('M34 70 Q46 84 40 104 M10 164 L12 178 M24 160 L28 174'), '#e0b040', 5]], 6)));
  });
  const prosTex = (g) => tex('th_pros' + (g ? 'g' : ''), 320, 340, (x) => { // the gilded front, the opening cut out of it
    const go = x.createLinearGradient(0, 0, 320, 340); go.addColorStop(0, '#f0c860'); go.addColorStop(0.4, '#a87a24'); go.addColorStop(0.7, '#e0b048'); go.addColorStop(1, '#8a6018');
    x.fillStyle = g ? '#7a5418' : go; x.beginPath(); x.moveTo(12, 336); x.lineTo(12, 80); x.quadraticCurveTo(12, 54, 40, 52); x.quadraticCurveTo(92, 50, 112, 24); x.quadraticCurveTo(160, -14, 208, 24); x.quadraticCurveTo(228, 50, 280, 52); x.quadraticCurveTo(308, 54, 308, 80); x.lineTo(308, 336); x.closePath(); x.fill();
    if (!g) { x.strokeStyle = '#5a3a0c'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#6a0e16'; x.fillRect(20, 298, 280, 32); x.strokeStyle = '#e8c060'; x.lineWidth = 2; x.strokeRect(24, 302, 272, 24); x.font = 'italic 700 20px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f0d48a'; x.fillText('Once upon a time', 160, 315); for (const X of [28, 292]) { x.strokeStyle = '#6a4610'; x.lineWidth = 3; for (let i = 0; i < 15; i++) { x.beginPath(); x.moveTo(X - 11, 92 + i * 14); x.lineTo(X + 11, 82 + i * 14); x.stroke(); } } for (const [a, b] of [[62, 72], [258, 72], [100, 60], [220, 60]]) SH.star(x, a, b, 8, 0, '#7a5414', 8, 0.5); }
    // the face over the arch: one half laughs, the other does not
    const half = (l, c, ink) => { x.save(); x.beginPath(); x.rect(l ? 120 : 160, 0, 40, 90); x.clip(); x.fillStyle = c; x.beginPath(); x.moveTo(160, 10); x.bezierCurveTo(196, 10, 190, 48, 178, 62); x.quadraticCurveTo(168, 76, 160, 78); x.quadraticCurveTo(152, 76, 142, 62); x.bezierCurveTo(130, 48, 124, 10, 160, 10); x.fill(); x.fillStyle = x.strokeStyle = ink; x.lineCap = 'round'; if (l) { x.beginPath(); x.moveTo(139, 40); x.quadraticCurveTo(147, 25, 156, 38); x.quadraticCurveTo(147, 34, 139, 40); x.fill(); x.beginPath(); x.moveTo(141, 50); x.quadraticCurveTo(148, 69, 160, 68); x.lineTo(160, 60); x.quadraticCurveTo(150, 60, 141, 50); x.fill(); } else { x.beginPath(); x.moveTo(164, 32); x.lineTo(181, 40); x.quadraticCurveTo(172, 46, 164, 38); x.closePath(); x.fill(); x.beginPath(); x.moveTo(160, 60); x.quadraticCurveTo(170, 54, 176, 68); x.quadraticCurveTo(168, 63, 160, 68); x.fill(); x.fillStyle = '#d02020'; x.beginPath(); x.ellipse(174, 51, 2.4, 5, 0, 0, TAU); x.fill(); } x.restore(); };
    half(true, g ? '#c8ac74' : '#f6ead0', '#1a0c06'); half(false, g ? '#1a0a0a' : '#2a1014', '#f0dcb0');
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(46, 292); x.lineTo(46, 118); x.quadraticCurveTo(50, 84, 160, 78); x.quadraticCurveTo(270, 84, 274, 118); x.lineTo(274, 292); x.closePath(); x.fill(); x.globalCompositeOperation = 'source-over';
  });
  const curtTex = () => tex('th_curt', 128, 256, (x) => { for (let i = 0; i < 128; i++) { const k = 0.5 + 0.5 * Math.sin((i / 128) * TAU * 5); x.fillStyle = `rgb(${80 + k * 118},${4 + k * 14},${10 + k * 18})`; x.fillRect(i, 0, 1, 256); } x.fillStyle = '#d8a840'; x.fillRect(0, 232, 128, 7); for (let i = 0; i < 26; i++) x.fillRect(i * 5, 238, 3, 18); });
  let CUE = 0; // counts kills: the theatre changes its scene on it
  function theatre(B) {
    const { F } = B, u = F.u, uh = F.u * F.mz, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run, k = F.k;
    const wood = mat('th_wood', { c: 0x2a0e12, r: 0.45, m: 0.1, env: 0.4 }), gold = M.gold(), bone = mat('th_bone', { c: 0xe2d8bc, r: 0.6, e: 0x2a2418, ei: 0.5 });
    const paperB = mat('th_backm', { basic: true, c: 0xe8e0d0, map: backTex() }), paperW = mat('th_wingm', { basic: true, c: 0xf4ece0, map: wingTex(), ds: true }), paperA = mat('th_actm', { basic: true, c: 0xffffff, map: actTex(), ds: true }); for (const m of [paperW, paperA]) m.alphaTest = 0.5;
    const pros = mat('th_prosm', { c: 0xffffff, map: prosTex(false), e: 0xffffff, emap: prosTex(true), ei: 0.55, r: 0.3, m: 0.55, env: 0.8, ds: true }); pros.alphaTest = 0.5; const velvet = mat('th_velv', { c: 0xffffff, map: curtTex(), e: 0xffffff, emap: curtTex(), ei: 0.3, r: 0.85, ds: true }), foot = mat('th_foot', { basic: true, c: 0xffd890 }), haze = mat('th_haze', { basic: true, c: 0xffc070, add: true, op: 0.5, map: tex('th_hazet', 64, 64, (x) => { const g = x.createRadialGradient(32, 64, 2, 32, 64, 50); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) });
    // the stage stands on a bracket on the near side of the gun and faces you
    const W = 0.046 * u, H = 0.041 * u, Dp = 0.024 * u, zs = z0 + run * (F.short ? 0.4 : 0.3), ys = my + 0.012 * u, side = B.ctx === 'menu', xs = F.sx(zs, my) + (side ? Dp * 0.62 : W * 0.62) + 0.004 * u, st = B.group(xs, ys, zs, 0, side ? PI / 2 : PI, 0); // (in the Shop it faces the front of the house)
    B.put(U.box(), gold, F.sx(zs, my) + 0.004 * u, my - 0.002 * u, zs + (side ? 0 : Dp * 0.3), 0, 0, 0, 0.016 * u, 0.006 * u, 0.012 * u);
    B.into = st; const th = 0.0016 * u, w2 = W * 1.12, h2 = H * 1.06;
    B.put(U.box(), wood, 0, -h2 / 2, 0, 0, 0, 0, w2, th, Dp); B.put(U.box(), wood, 0, h2 / 2, 0, 0, 0, 0, w2, th, Dp); for (const s of [-1, 1]) B.put(U.box(), wood, (s * w2) / 2, 0, 0, 0, 0, 0, th, h2, Dp); B.put(U.box(), wood, 0, 0, -Dp / 2, 0, 0, 0, w2, h2, th);
    for (const s of [-1, 1]) for (const q of [-1, 1]) B.put(U.sph(8, 6), gold, (s * w2) / 2, (q * h2) / 2, -Dp / 2, 0, 0, 0, 0.0022 * u);
    B.put(U.plane(), pros, 0, H * 0.075, Dp / 2 + 0.0004, 0, 0, 0, W * 1.42, H * 1.5, 1);
    for (let i = 0; i < 5; i++) B.put(U.sph(8, 6), foot, (i - 2) * W * 0.17, -H * 0.44, Dp * 0.44, 0, 0, 0, 0.0011 * u);
    // scenery and players: planes whose UVs pick the scene
    const cell = (key, n, i) => GEO('th_' + key + i, () => { const g = new THREE.PlaneGeometry(1, 1), v = g.attributes.uv; for (let q = 0; q < v.count; q++) v.setX(q, (v.getX(q) + i) / n); return g; });
    B.mesh(U.plane(), haze, 0, -H * 0.2, Dp * 0.36, 0, 0, 0, W * 0.96, H * 0.6, 1, st); // (first: the model's clock runs off the first mesh, and that one must never be hidden)
    const sc = []; for (let i = 0; i < 4; i++) { const g = B.group(0, 0, 0, 0, 0, 0, st); B.mesh(cell('c', 4, i), paperB, 0, 0, -Dp * 0.44, 0, 0, 0, W, H, 1, g); B.mesh(cell('c', 4, i), paperW, 0, 0, -Dp * 0.16, 0, 0, 0, W * 1.02, H * 1.02, 1, g); const p = [0, 1].map((q) => B.mesh(cell('a', 8, i * 2 + q), paperA, 0, 0, Dp * (q ? 0.02 : 0.14), 0, 0, 0, H * 0.5, H * 0.75, 1, g)); g.visible = i === 0; sc.push({ g, p }); }
    const cg = GEO('th_cg', () => new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0)), cur = [-1, 1].map((s) => B.mesh(cg, velvet, (s * W) / 2, 0.02 * H, Dp * 0.46, 0, s > 0 ? PI : 0, 0, W * 0.5, H, 1, st)); B.put(U.plane(), velvet, 0, H * 0.43, Dp * 0.48, 0, 0, 0, W, H * 0.16, 1);
    // the hand that works it, over the top from behind
    const hand = B.group(-W * 0.4, H * 0.6, Dp * 0.42, 0, 0, 0.12, st), bon = (L, r) => mergeG([[new THREE.CylinderGeometry(r * 0.74, r * 0.96, L, 7).translate(0, L / 2, 0)], [new THREE.SphereGeometry(r * 1.32, 8, 6)]]), seg = GEO('th_seg', () => bon(0.0092, 0.0014)), seg2 = GEO('th_seg2', () => bon(0.0084, 0.0012)), nail = GEO('th_nail', () => mergeG([[new THREE.SphereGeometry(0.0016, 8, 6)], [new THREE.ConeGeometry(0.0011, 0.0092, 7).translate(0, 0.0046, 0)]])), fing = [];
    B.into = hand; B.put(U.sph(10, 8), bone, 0, 0.001 * u, -0.008 * u, 0.2, 0, 0, 0.0105 * u, 0.0036 * u, 0.0078 * u); for (const s of [-1, 1]) B.put(U.cyl(8), bone, s * 0.003 * u, -0.007 * u, -0.021 * u, PI / 2 - 0.62, 0, 0, 0.0018 * u, 0.026 * u, 0.0018 * u); B.into = B.root;
    [-0.0084, -0.0028, 0.0028, 0.0084, 0.0112].forEach((X, i) => { const T = i === 4, a = B.group(X * u, 0.002 * u, T ? -0.008 * u : -0.002 * u, T ? 0.9 : 0.7, 0, T ? -0.75 : -X * 16, hand), b = B.group(0, 0.0092 * u, 0, 1.15, 0, 0, a), c = B.group(0, 0.0084 * u, 0, 0.75, 0, 0, b); a.scale.setScalar([0.92, 1.06, 1, 0.84, 0.8][i]); B.mesh(seg, bone, 0, 0, 0, 0, 0, 0, u, u, u, a); B.mesh(seg2, bone, 0, 0, 0, 0, 0, 0, u, u, u, b); B.mesh(nail, bone, 0, 0, 0, 0, 0, 0, u, u, u, c); fing.push([a, b, c, a.rotation.x]); });
    // a ruff of pages round the muzzle, and a ribbon to keep your place
    const paper = mat('th_page', { c: 0xffffff, map: tex('th_paget', 128, 128, (x, w, h, R) => { x.fillStyle = '#ece0c0'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(40,24,12,0.7)'; for (let i = 0; i < 12; i++) x.fillRect(10, 12 + i * 9, 60 + R() * 48, 3); }), r: 0.85, ds: true, e: 0x3a3426, ei: 0.5 });
    const ruff = B.mesh(GEO('th_ruff', () => { const n = 9, pos = [], uv = [], idx = []; for (let i = 0; i < n * 2; i++) { const a0 = (i / (n * 2)) * TAU, lay = i % 2; for (let q = 0; q <= 4; q++) for (let e = 0; e <= 1; e++) { const t = q / 4, a = a0 + (e - 0.5) * (0.62 - t * 0.12), r = 0.55 + t * (1.2 - lay * 0.2), z = -t * 0.55 + t * t * 0.9 + lay * 0.12; pos.push(Math.cos(a) * r, Math.sin(a) * r, z); uv.push(e, t); } const o = i * 10; for (let q = 0; q < 4; q++) idx.push(o + q * 2, o + q * 2 + 1, o + q * 2 + 2, o + q * 2 + 1, o + q * 2 + 3, o + q * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }), paper, 0, my, z1 - 0.002, 0, 0, 0, 0.0135 * uh, 0.0135 * uh, 0.0135 * uh);
    B.put(U.tor(0.2, 24, 6), gold, 0, my, z1 - 0.001, 0, 0, 0, 0.0092 * uh); const zr = z1 - 0.05 * k, rib = B.group(0, F.bt(zr), zr), silk = mat('th_silk', { c: 0xb0101c, r: 0.4, e: 0x400408, ei: 0.6, ds: true });
    const rg = GEO('th_rib', () => { const g = new THREE.PlaneGeometry(0.0068, 0.05, 1, 12).translate(0, -0.025, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, Math.sin(y * 150) * 0.0022); if (y < -0.049) p.setY(i, y + (Math.abs(p.getX(i)) > 0.001 ? 0 : 0.004)); } g.computeVertexNormals(); return g; }), r1 = B.mesh(rg, silk, 0, 0, 0, 0, PI / 2 - 0.4, 0, u * 0.9, u * 0.9, u * 0.9, rib);
    // gilded corners, as on a good binding
    for (const q of [0.62, 0.9]) { const z = z0 + run * q, x = F.sx(z, my); B.put(U.box(), gold, x + 0.0006, my + 0.004 * u, z, 0, 0, 0, 0.0014, 0.0085 * u, 0.0022 * u); }
    const S = { cue: CUE, i: Math.floor(B.R() * 4), t0: -9, sw: true, cur: 0, open: 1.6 }; sc.forEach((s, i) => { s.g.visible = i === S.i; });
    return (t, dt, sa) => {
      const kk = kick(sa, 7); if (S.first === undefined) S.first = t; const age = t - S.first, fade = B.root.parent && B.root.parent.userData.adsFade, ad = fade === undefined || fade === null ? 0 : clamp((1 - fade) / 0.85, 0, 1);
      st.position.y = ys - ad * 0.034 * u; st.scale.setScalar(1 - ad * 0.3); // (it ducks while you aim: you have to see what is coming)
      if (CUE !== S.cue && t - S.t0 > 2.2 && age > 1.5) { S.cue = CUE; S.t0 = t; S.sw = false; } // somebody has died: curtain
      const q = t - S.t0; let o = q < 0.28 ? 1 - q / 0.28 : q < 0.5 ? 0 : q < 1.15 ? (q - 0.5) / 0.65 : 1; if (age < 1.1) o = Math.max(0, age - 0.35) / 0.75; o = o * o * (3 - 2 * o);
      if (!S.sw && q > 0.3) { S.sw = true; S.i = (S.i + 1) % 4; sc.forEach((s, i) => { s.g.visible = i === S.i; }); }
      for (const c of cur) c.scale.x = W * (0.51 - 0.4 * o); velvet.emissiveIntensity = 0.3 + kk * 0.3;
      const [a, b] = sc[S.i].p, w = Math.sin(t * 1.1), hop = Math.abs(Math.sin(t * 4.4)); // they hop along their slots; at a shot the one jumps, and the other comes for it
      a.position.set(W * (0.17 + w * 0.09 + kk * 0.05), -H * 0.13 + hop * H * 0.02 + kk * H * 0.12, a.position.z); a.rotation.z = Math.sin(t * 4.4) * 0.07 + kk * 0.35; b.position.set(-W * (0.2 - w * 0.12 - kk * 0.16), -H * 0.13 + Math.abs(Math.sin(t * 3.1 + 1)) * H * 0.016, b.position.z); b.rotation.z = Math.sin(t * 3.1) * 0.06 - kk * 0.3; b.scale.setX(-H * 0.5); if (a.scale.x > 0 === false) a.scale.setX(H * 0.5);
      foot.color.setRGB(1, 0.82 + Math.sin(t * 11) * 0.03, 0.5 + kk * 0.4); haze.opacity = 0.34 + Math.sin(t * 9) * 0.03 + kk * 0.5; pros.emissiveIntensity = 0.55 + kk * 0.6;
      const pull = q < 0.9 ? Math.sin(Math.min(1, q / 0.9) * PI) : 0; fing.forEach(([f0, f1, f2, r0], i) => { const tap = Math.max(0, Math.sin(t * 5 - i * 0.75)) ** 6 * 0.24 * (Math.sin(t * 0.7) > 0.1 ? 1 : 0); f0.rotation.x = r0 - tap - pull * 0.55 + Math.sin(t * 1.3 + i) * 0.03; f1.rotation.x = 1.15 - pull * 0.4 - tap; f2.rotation.x = 0.75 - pull * 0.3; });
      const rs = 0.0135 * uh * (1 + kk * 0.42); ruff.scale.set(rs, rs, 0.0135 * uh * (1 - kk * 1.3)); ruff.rotation.z = Math.sin(t * 0.6) * 0.05 + kk * 0.12; rib.rotation.x = Math.sin(t * 1.6) * 0.14 - kk * 0.4; rib.rotation.z = Math.sin(t * 1.2) * 0.1; r1.rotation.y = PI / 2 - 0.4 + Math.sin(t * 0.8) * 0.2;
    };
  }

  // ======================= the skins =======================
  SS.SKIN_CATS.unshift({ id: 'tales', name: 'Grim Tales', icon: '❧', color: '#d8a24a', isNew: true, desc: 'Little Red\'s wool, a gun out of the oven, a hundred years of briars, glass at midnight. A mirror that breaks as you fire. And a very small theatre.' });
  for (const id of ['cosmic', 'puppy']) { const C = SS.SKIN_CATS.find((c) => c.id === id); if (C) C.isNew = false; } if (SS.WSKIN.inkblot) SS.WSKIN.inkblot.isNew = false; // ("new" means new)
  const SK = (id, name, cat, rar, o) => Object.assign({ id, name, cat, rar }, o);
  const DEF = [
    SK('bettersee', 'All the Better to See You', 'tales', 'rare', {
      desc: 'Little Red\'s wool, with the wood cut into it in black, and somebody in the wood looking out. They blink. Brass clasps, a grip of grey wolf, and a tiny red cape on the chain with its hood up and the wrong eyes in it. Kills tear red cloth, and the eyes come out to look.',
      body: { tex: woods, glow: true, r: 0.85, m: 0, e: 0xffffff, ei: 1.9, anim: (m, t, e0) => { const k = t % 3.7, b = k > 3.5 || (k > 3.1 && k < 3.2) ? 0.03 : 1; m.emissiveIntensity = e0 * b; } },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#b8904a'); P.filigree(x, s, R, 'rgba(70,40,10,0.5)', 1.2, 9); }, r: 0.3, m: 0.9, env: 0.9 },
      furn: { tex: (x, s, R) => wolf(x, s, R), r: 0.95, m: 0 },
      charm: 'redcape', flash: 0xffa848, tracer: 0xe8202a, kill: 'bigbad', snd: 'bettersee',
      aura: [{ icon: SPR.eyes, mode: 'blink', n: 3, col: [0xffd23a, 0xffb020], size: [0.02, 0.03], life: [1.8, 3], blend: 'add', a: 0.95 }, { icon: 2, mode: 'fall', n: 4, col: [0xa8101c, 0x7a0a14], size: [0.012, 0.018], life: [2, 3], blend: 'normal', a: 0.95 }],
      iconFx: badge((x) => D.eyes(x, '#ffd23a')),
    }),
    SK('runrun', 'Can\'t Catch Me', 'tales', 'rare', {
      desc: 'A gun out of the oven: gingerbread, piped icing, gumdrops for rivets and a candy cane grip. It smells wonderful. A gingerbread man kicks on the chain, one foot already eaten. Shots drop crumbs, and what you kill breaks like a biscuit.',
      body: { tex: ginger, r: 0.75, m: 0 }, parts: { tex: (x, s, R) => { P.base(x, s, R, '#f6efe4', 700, 0.05); P.sprinkles(x, s, R, 90); }, r: 0.3, m: 0, env: 0.3 }, furn: { tex: (x, s) => P.stripes(x, s, '#f8f2ea', '#c4141e', 4), r: 0.18, m: 0, env: 0.6 },
      charm: 'gman', flash: 0xffd8a0, tracer: 0xfff0d8, kill: 'crumble', snd: 'runrun',
      trail: { frame: 10, col: [0xa5602a, 0x7a4018, 0xfbf6ee], s: [0.014, 0.01], life: [0.5, 0.9], n: 7, add: false, grav: 4, drag: 1, spin: 8, a: 1, spread: 0.35 },
      aura: [{ icon: SPR.gum, mode: 'orbit', n: 4, col: [0xd8202c, 0x2f9e44, 0xf0b020, 0x8a3ad0], size: [0.012, 0.016], life: [1.8, 2.8], blend: 'normal', a: 1 }, { icon: 10, mode: 'fall', n: 6, col: [0xa5602a, 0x7a4018, 0xfbf6ee], size: [0.004, 0.007], life: [1.4, 2.4], blend: 'normal', a: 1 }],
      iconFx: badge((x) => D.gman(x, '#b06a30', '#fbf6ee')),
    }),
    SK('spindle', 'A Hundred Years', 'tales', 'rare', {
      desc: 'Castle wall, and a hundred years of briars grown over it: thorns, moss and roses that glow and dim as slowly as somebody asleep. The trim is wound with gold thread, and the spindle on the chain has blood on its point. Kills burst into thorn and flower. Nobody wakes up.',
      body: { tex: briars, glow: true, r: 0.9, m: 0, e: 0xffffff, ei: 1, anim: (m, t, e0) => { m.emissiveIntensity = e0 * (0.2 + 1.1 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.15), 1.6)); } },
      parts: { tex: (x, s, R) => { P.fins(x, s, '#d8ae52', '#8a6420', 40); P.noise(x, s, R, 900, 0.12); }, r: 0.35, m: 0.85, env: 0.9 }, furn: { tex: (x, s, R) => P.wood(x, s, R, '#33261a', '12,10,4'), r: 0.7, m: 0 },
      charm: 'spindle', flash: 0xffc0a0, tracer: 0xff5060, kill: 'briar', snd: 'spindle',
      aura: [{ icon: 2, mode: 'fall', n: 6, col: [0xb01428, 0x7a0a18, 0xd8405a], size: [0.013, 0.019], life: [2.2, 3.4], blend: 'normal', a: 0.95 }, { icon: ZED, mode: 'rise', n: 2, col: [0xf0e6d0], size: [0.012, 0.018], life: [2.4, 3.4], blend: 'normal', a: 0.8, speed: 0.03 }],
      iconFx: badge((x) => D.rose(x, '#c01830', 'rgba(30,0,6,0.7)')),
    }),
    SK('midnight', 'Stroke of Midnight', 'tales', 'epic', {
      desc: 'Cut glass with a clock deep inside it, two minutes to twelve. It ticks: every second the gilding catches the light, and every twelfth it strikes. Polished gold, midnight velvet and a glass slipper that keeps turning. Kills strike the hour, and for a moment everything is a pumpkin again.',
      body: { tex: dial, glow: true, r: 0.06, m: 0.25, e: 0xffffff, ei: 1, env: 1.2, anim: (m, t, e0) => { const k = t % 12; m.emissiveIntensity = e0 * (0.22 + 0.42 * Math.exp(-(t % 1) * 7) + (k < 1.8 ? 1.9 * Math.exp(-k * 2) : 0)); } },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#e6c05c'), r: 0.16, m: 1, env: 1.2 }, furn: { tex: (x, s, R) => { P.velvet(x, s, R, '#10183e'); P.lattice(x, s, 6, 4, SH.star, 'rgba(230,200,120,0.75)', 0, 4, 0.3); }, r: 0.9, m: 0 },
      charm: 'slipper', flash: 0xd8ecff, tracer: () => pick([0xd8ecff, 0xffe0a0]), kill: 'midnight', snd: 'midnight', gap: 110,
      trail: { frame: 1, col: [0xffffff, 0xffe0a0, 0xbfe0ff], s: [0.028, 0.006], life: [0.6, 1.2], n: 9, drag: 1.8, grav: 0.5, spin: 3, spread: 0.2 },
      aura: [{ icon: 1, mode: 'spark', n: 6, col: [0xffffff, 0xffe8b0], size: [0.012, 0.02], life: [0.6, 1.2], blend: 'add', a: 0.95, spin: 1 }, { icon: SPR.clock, mode: 'orbit', n: 2, col: [0xffd890], size: [0.02, 0.026], life: [2.4, 3.4], blend: 'normal', a: 0.95 }],
      iconFx: badge((x) => D.clock(x, '#ffe0a0', '#1a2450')),
    }),
    SK('ratcatcher', 'The Rat Catcher', 'tales', 'epic', {
      desc: 'Half red, half yellow, dagged where the halves meet, with his tune sewn into the cloth. The grip is a piece of the pipe. Every shot is a note, and the rat on the chain would like to be let down. Kills send the rats running, all of them the same way.',
      body: { tex: motley, r: 0.85, m: 0 }, parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#a88a4c'); P.noise(x, s, R, 700, 0.2, '200,180,120', '30,40,20'); }, r: 0.34, m: 0.85, env: 0.8 },
      furn: { tex: (x, s, R) => { P.wood(x, s, R, '#6a3c1a', '24,10,2'); P.tiled(x, s, () => { for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(220,180,110,0.5)'; x.beginPath(); x.arc(i * 64 + 32, 64, 11, 0, TAU); x.arc(i * 64 + 32, 192, 11, 0, TAU); x.fill(); x.fillStyle = '#0a0402'; for (const Y of [64, 192]) { x.beginPath(); x.arc(i * 64 + 32, Y, 8.5, 0, TAU); x.fill(); } } }); }, r: 0.35, m: 0, env: 0.3 },
      charm: 'ratflute', flash: 0xffd060, tracer: () => pick([0xff3030, 0xffc830]), kill: 'rats', snd: 'ratcatcher', gap: 120,
      trail: { frame: NOTE, col: [0xffd050, 0xff5040, 0xfff0d0], s: [0.034, 0.03], life: [0.7, 1.2], n: 5, drag: 1.6, grav: -0.4, a: 1, spread: 0.15 },
      aura: [{ icon: NOTE, mode: 'rise', n: 5, col: [0xffd050, 0xff5a48, 0xfff0d0], size: [0.016, 0.022], life: [1.6, 2.6], blend: 'add', a: 0.95, speed: 0.045 }],
      iconFx: badge((x) => { P2.D.note(x, '#ffd050'); }),
    }),
    SK('lastmatch', 'The Last Match', 'tales', 'legendary', {
      desc: 'Burnt wood under frost. Every shot is a match struck: fire, and the frost goes in patches, the cracks begin to glow and the whole gun burns; stop, and the cold comes straight back. A matchbox on the chain, one match alight, a grip knitted out of what was left. Kills go up in light, with snow falling round them, and somewhere a star comes down.',
      body: { tex: charred, glow: true, r: 0.8, m: 0.05, e: 0xffffff, ei: 1, anim: (m, t, e0) => { const h = heatTick(t); m.emissiveIntensity = e0 * (1.5 + h) * (0.88 + Math.sin(t * 11) * 0.07 + Math.sin(t * 27) * 0.05); } },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#6a5a50'); P.noise(x, s, R, 1200, 0.25, '190,120,80', '20,10,8'); }, r: 0.45, m: 0.75, env: 0.6 }, furn: { tex: (x, s, R) => P.knit(x, s, R, '#3c4660', '#a9b0c4'), r: 0.95, m: 0 }, post: (M2) => frosted(M2.body),
      charm: 'matchbox', flash: () => { once('hf', 40, () => burn(0.01)); return pick([0xffb050, 0xffd890]); }, tracer: () => { once('ht', 45, (d) => burn(0.05 + d * 0.32)); return pick([0xffb860, 0xffe0a0]); }, kill: 'lastmatch', snd: 'lastmatch', gap: 110,
      trail: [{ frame: 8, col: [0xffc060, 0xff8a20, 0xffe8b0], s: [0.022, 0.005], life: [0.4, 0.9], n: 8, drag: 1.4, grav: -0.5, spread: 0.2 }, { frame: 7, col: [0x4a4a52], s: [0.04, 0.12], life: [0.7, 1.2], n: 3, add: false, a: 0.3, drag: 1.4 }],
      aura: [{ icon: 1, mode: 'fall', n: 9, col: [0xffffff, 0xd8e8ff], size: [0.008, 0.014], life: [2, 3.2], blend: 'add', a: 0.85, spin: 1 }, { icon: 8, mode: 'rise', n: 4, col: [0xff9a30, 0xffc060], size: [0.005, 0.009], life: [0.9, 1.6], blend: 'add', a: 1, speed: 0.07 }],
      iconFx: badge((x) => { x.save(); x.shadowColor = '#ff8a20'; x.shadowBlur = 10; x.fillStyle = '#ffb040'; x.beginPath(); x.moveTo(1, -28); x.bezierCurveTo(5, -14, 17, -4, 14, 12); x.bezierCurveTo(12, 26, -12, 26, -14, 12); x.bezierCurveTo(-16, 0, -4, -8, 1, -28); x.fill(); x.fillStyle = '#fff0c0'; x.beginPath(); x.ellipse(0, 12, 6, 10, 0, 0, TAU); x.fill(); x.restore(); }),
    }),
    SK('mirrormirror', 'Mirror, Mirror', 'tales', 'legendary', {
      desc: 'The Queen\'s mirror, made into a gun. It is a real one, and every shot breaks it a little further, until your reflection is in forty pieces that no longer agree. Leave it alone and it heals. The grip is the red of the apple, the frame is gilded, and in the hand mirror on the chain there is a face now and then. It is not yours. Kills are seven years\' bad luck.',
      body: { tex: (x, s, R) => { P.soft(x, s, R, '#d4dbe6', 10, 'rgba(255,255,255,0.35)', 'rgba(110,116,150,0.22)', 40, 100); for (let i = 0; i < 26; i++) { const X = R() * s, Y = R() * s, r = 1 + R() * 5; x.fillStyle = `rgba(60,50,60,${(0.08 + R() * 0.2).toFixed(2)})`; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); } }, r: 0.03, m: 1, env: 1.7, anim: (m, t) => crackTick(t) },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#d8ac48'); P.filigree(x, s, R, 'rgba(70,36,6,0.65)', 1.6, 14); }, r: 0.24, m: 1, env: 1.2 }, furn: { tex: scarlet, r: 0.1, m: 0.05, env: 0.9 }, post: (M2) => { mirrored(M2.body); M2.body.envMap = hall(); },
      charm: 'handmirror', flash: () => { once('cf', 40, () => { CRACK.g = 1; }); return pick([0xe8f0ff, 0xc8c0ff]); }, tracer: () => { once('ct', 45, (d) => strike(0.045 + d * 0.24)); return pick([0xf0f6ff, 0xb8b0ff]); }, kill: 'badluck', snd: 'mirrormirror', gap: 90,
      trail: { frame: SPR.shard, col: [0xf0f6ff, 0xb8c4e8, 0xffffff], s: [0.024, 0.014], life: [0.6, 1.1], n: 6, add: false, grav: 3, drag: 0.8, spin: 9, a: 0.95, spread: 0.25 },
      aura: [{ icon: SPR.shard, mode: 'orbit', n: 5, col: [0xffffff, 0xc4d0f0], size: [0.012, 0.018], life: [1.8, 2.8], blend: 'add', a: 0.85, spin: 1 }, { icon: 1, mode: 'spark', n: 4, col: [0xffffff], size: [0.012, 0.02], life: [0.5, 1], blend: 'add', a: 0.95, spin: 1 }],
      iconFx: badge((x) => D.shard(x, '#eef4ff')),
    }),
  ];

  // ======================= kill effects =======================
  const cam = (g) => { const c = g && g.camera, r = new V3(1, 0, 0); if (c) r.setFromMatrixColumn(c.matrixWorld, 0).setY(0).normalize(); return r; }; // your right, along the floor
  Object.assign(KILL, {
    bigbad(F, p) {
      F.smoke(p, 10, 0x0a0608, 0.75);
      for (let i = 0; i < 16; i++) F.emit(false, p, rdir(rnd(1.2, 3)).add(up(1.4)), { life: rnd(1.2, 2.2), s0: rnd(0.07, 0.13), s1: 0.1, frame: 2, col: pick([0xa8101c, 0x7a0a14, 0xd0202c]), drag: 1.8, grav: 1.8, spin: rnd(-5, 5) });
      for (let i = 0; i < 6; i++) F.emit(true, new V3(p.x + rnd(-0.8, 0.8), p.y + rnd(-0.5, 0.7), p.z + rnd(-0.8, 0.8)), up(0.03), { life: rnd(1.3, 2.1), s0: 0.15, s1: 0.2, frame: SPR.eyes, col: pick([0xffd23a, 0xffb020]), drag: 1, rot: rnd(-0.15, 0.15), fadeIn: rnd(0.2, 0.5) });
    },
    crumble(F, p, sk, g) {
      for (let i = 0; i < 30; i++) F.emit(false, p, rdir(rnd(1.2, 3.6)).add(up(1.6)), { life: rnd(0.8, 1.5), s0: rnd(0.03, 0.08), frame: 10, col: pick([0xa5602a, 0x8a4c20, 0x7a4018, 0xc07a3a, 0xfbf6ee]), grav: 8, drag: 0.5, spin: rnd(-10, 10) });
      for (let i = 0; i < 8; i++) F.emit(false, p, rdir(rnd(1.2, 2.6)).add(up(2)), { life: rnd(1, 1.6), s0: 0.09, frame: SPR.gum, col: pick([0xd8202c, 0x2f9e44, 0xf0b020, 0x8a3ad0]), grav: 7, drag: 0.4, spin: rnd(-6, 6) });
      const r = cam(g).multiplyScalar(Math.random() < 0.5 ? 2.6 : -2.6); F.emit(false, new V3(p.x, p.y - 0.5, p.z), r.add(up(1.2)), { life: 1.7, s0: 0.3, s1: 0.26, frame: SPR.gman, col: 0xc07a3a, grav: 1.8, drag: 0.1, rot: 0, spin: r.x > 0 ? -1.2 : 1.2, fadeIn: 0.1 }); // (and one gets away)
    },
    briar(F, p) {
      F.glow(p, 0xff3050, 1.2, 0.4);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, e = rnd(-0.5, 1), d = new V3(Math.cos(a), e, Math.sin(a)); F.emit(false, p, d.multiplyScalar(rnd(2.2, 3.4)), { life: rnd(1, 1.5), s0: 0.06, s1: rnd(0.32, 0.46), frame: SPR.briar, col: pick([0x1d3a1c, 0x2c5228, 0x3a2a18]), drag: 5, a: 1 }); }
      for (let i = 0; i < 7; i++) F.emit(false, p, rdir(rnd(0.8, 1.7)).add(up(0.5)), { life: rnd(1.3, 2), s0: 0.03, s1: rnd(0.18, 0.28), frame: SPR.rose, col: pick([0xc01830, 0xe8405a, 0x8a0c20]), drag: 3, a: 1, rot: rnd(-1, 1), fadeIn: 0.2 });
      for (let i = 0; i < 10; i++) F.emit(false, p, rdir(rnd(0.6, 1.8)).add(up(1)), { life: rnd(1.6, 2.6), s0: 0.09, s1: 0.1, frame: 2, col: pick([0xb01428, 0xd8405a]), drag: 2, grav: 0.8, spin: rnd(-4, 4) });
      for (let i = 0; i < 3; i++) F.emit(true, new V3(p.x + 0.15 + i * 0.12, p.y + 0.5 + i * 0.16, p.z), new V3(0.1, 0.35, 0), { life: 1.9, s0: 0.08 + i * 0.04, s1: 0.12 + i * 0.05, frame: ZED, col: 0xf4ecd8, rot: 0.15, drag: 0.6, fadeIn: 0.1 + i * 0.16, a: 0.85 });
    },
    midnight(F, p, sk, g) {
      F.glow(p, 0xffe0a0, 2, 0.45); F.emit(true, p, up(0.25), { life: 1.7, s0: 0.35, s1: 0.95, frame: SPR.clock, col: 0xffd880, drag: 1, a: 0.95, rot: 0, fadeIn: 0.06 });
      const r = cam(g); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, d = r.clone().multiplyScalar(Math.sin(a)).add(up(Math.cos(a))); F.emit(true, p, d.multiplyScalar(2.3), { life: 1.3, s0: 0.17, s1: 0.04, frame: 1, col: 0xffffff, drag: 2.4, fadeIn: 0.03 + i * 0.03, spin: 2 }); } // twelve
      for (let i = 0; i < 26; i++) F.emit(true, p, rdir(rnd(1, 3)).add(up(1.2)), { life: rnd(1, 1.9), s0: rnd(0.03, 0.06), s1: 0.01, frame: 1, col: pick([0xffffff, 0xffe0a0, 0xbfe0ff]), drag: 1.3, grav: 1.4, spin: 3 });
      for (let i = 0; i < 2; i++) F.emit(false, p, r.clone().multiplyScalar(i ? -1.4 : 1.4).add(up(2.1)), { life: 1.8, s0: 0.24, s1: 0.22, frame: SPR.pumpkin, col: pick([0xe87a1a, 0xf09030]), grav: 5, drag: 0.3, spin: i ? 2 : -2, rot: 0 });
    },
    rats(F, p, sk, g) { // they all go the same way
      const r = cam(g), s = Math.random() < 0.5 ? 1 : -1, fr = s > 0 ? SPR.rat : SPR.ratL;
      for (let i = 0; i < 13; i++) F.emit(false, new V3(p.x + rnd(-0.6, 0.6), p.y - rnd(0.75, 0.95), p.z + rnd(-0.6, 0.6)), r.clone().multiplyScalar(s * rnd(1.8, 3.6)).add(new V3(rnd(-0.4, 0.4), rnd(0, 0.35), rnd(-0.4, 0.4))), { life: rnd(1.2, 2), s0: rnd(0.26, 0.38), frame: fr, col: pick([0x6a5a50, 0x84746a, 0x4a3e38, 0x9a8a7c]), drag: 0.15, grav: 0.35, rot: 0, fadeIn: rnd(0.04, 0.3) });
      for (let i = 0; i < 9; i++) F.emit(true, p, rdir(rnd(0.5, 1.2)).add(up(1.1)), { life: rnd(1.2, 2), s0: 0.1, s1: 0.15, frame: NOTE, col: pick([0xffd050, 0xff5040, 0xfff0d0]), drag: 1.2, grav: -0.4, rot: rnd(-0.3, 0.3), fadeIn: 0.1 }); F.glow(p, 0xffc040, 1.1, 0.3);
    },
    lastmatch(F, p) {
      burn(0.4); F.glow(p, 0xffa040, 3, 0.8); F.emit(true, p, up(0.7), { life: 1.5, s0: 0.35, s1: 0.8, frame: SPR.flame, col: 0xffb050, drag: 1, rot: 0, a: 1 }); F.emit(true, p, up(0.6), { life: 1.3, s0: 0.2, s1: 0.4, frame: SPR.flame, col: 0xfff0c0, drag: 1, rot: 0, a: 1 });
      for (let i = 0; i < 18; i++) F.emit(true, p, rdir(rnd(0.8, 2)).add(up(1.4)), { life: rnd(0.8, 1.6), s0: 0.05, s1: 0.012, frame: 8, col: pick([0xffc060, 0xff8a20, 0xffe8b0]), drag: 1.2, grav: -0.8 });
      for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, q = rnd(0.3, 1.3); F.emit(true, new V3(p.x + Math.cos(a) * q, p.y + rnd(0.5, 1.5), p.z + Math.sin(a) * q), new V3(rnd(-0.15, 0.15), -rnd(0.35, 0.7), rnd(-0.15, 0.15)), { life: rnd(1.6, 2.6), s0: rnd(0.04, 0.07), frame: 1, col: 0xffffff, drag: 0, spin: rnd(-2, 2), a: 0.9, fadeIn: 0.2 }); }
      for (let i = 0; i < 9; i++) F.emit(true, new V3(p.x + 1.2 - i * 0.05, p.y + 3.2 - i * 0.02, p.z), new V3(-1.5, -2.2, 0), { life: 1.15 - i * 0.04, s0: i ? 0.12 - i * 0.01 : 0.3, s1: 0.04, frame: i ? 8 : 1, col: i ? 0xffe0a0 : 0xffffff, drag: 0, spin: i ? 0 : 5, fadeIn: 0.1 + i * 0.03 }); // the star that comes down
    },
    badluck(F, p) {
      strike(0.3); F.glow(p, 0xd8e0ff, 2, 0.35);
      for (let i = 0; i < 26; i++) F.emit(i % 3 === 0, p, rdir(rnd(1.6, 4.4)).add(up(1.2)), { life: rnd(0.9, 1.6), s0: rnd(0.07, 0.17), s1: 0.06, frame: SPR.shard, col: pick([0xffffff, 0xc4d0f0, 0x9aa8d0]), drag: 0.8, grav: 6, spin: rnd(-9, 9) });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; F.emit(true, p, new V3(Math.cos(a) * 2, 0.5, Math.sin(a) * 2), { life: 1.4, s0: 0.2, s1: 0.03, frame: 1, col: 0xb8b0ff, drag: 2.2, spin: 4 }); } // seven
      F.emit(false, p, new V3(rnd(-0.4, 0.4), 2.2, rnd(-0.4, 0.4)), { life: 1.7, s0: 0.2, frame: SPR.apple, col: 0xd8141e, grav: 6, drag: 0.2, spin: rnd(-3, 3), rot: 0 });
    },
  });
  const fxTheEnd = (F, p) => { // it is written in the air, and the pages come down
    CUE++; F.glow(p, 0xffe0a0, 1.8, 0.4); F.emit(true, new V3(p.x, p.y + 0.3, p.z), up(0.4), { life: 2.2, s0: 0.4, s1: 0.78, frame: SPR.theend, col: 0xffe6b0, drag: 0.8, rot: 0, a: 1, fadeIn: 0.12 }); F.emit(false, new V3(p.x + 0.012, p.y + 0.29, p.z), up(0.4), { life: 2.2, s0: 0.41, s1: 0.8, frame: SPR.theend, col: 0x140806, drag: 0.8, rot: 0, a: 0.9, fadeIn: 0.12 });
    for (let i = 0; i < 12; i++) F.emit(false, p, rdir(rnd(1, 2.6)).add(up(2)), { life: rnd(1.8, 2.8), s0: rnd(0.12, 0.19), s1: 0.14, frame: SPR.page, col: pick([0xefe2c2, 0xe2d3ae, 0xd8c490]), drag: 2.4, grav: 1.5, spin: rnd(-3.5, 3.5) });
    for (let i = 0; i < 22; i++) F.emit(i % 2 === 0, p, rdir(rnd(0.8, 2.6)).add(up(1)), { life: rnd(1, 1.9), s0: rnd(0.05, 0.1), s1: 0.03, frame: pick(ABC), col: i % 2 ? 0x140806 : pick([0xffd890, 0xff6a50]), drag: 1.6, grav: 0.3, spin: rnd(-4, 4) });
    for (let i = 0; i < 9; i++) F.emit(false, p, rdir(rnd(1.2, 2.6)).add(up(1.2)), { life: rnd(0.7, 1.1), s0: rnd(0.05, 0.1), frame: 15, col: 0x0a0608, drag: 0.5, grav: 8, rot: 0 });
  };

  // ======================= sounds =======================
  const flute = (a, t0, f, d, v, o) => { osc(a, t0, f, d, v, o, { atk: 0.025, vib: [5.6, 0.008] }); osc(a, t0, f * 2, d, v * 0.2, o, { atk: 0.03 }); osc(a, t0, f * 3, d * 0.8, v * 0.06, o, { atk: 0.03 }); a.burst(t0, d, v * 0.7, o, { type: 'bandpass', f0: f * 2, q: 3, atk: 0.02 }); };
  const growl = (a, t0, d, v, o, f = 58) => a.vox(t0, d, v, o, { f0: f, f1: f * 0.8, form: [[320, 760, 2100], [420, 900, 2300]], fry: true, rough: 1, drive: 8, breath: 0.3, atk: d * 0.25, rel: d * 0.4, bright: 2200, chest: 0.4 });
  const crunch = (a, t0, v, o) => { for (let i = 0; i < 4; i++) a.burst(t0 + i * rnd(0.012, 0.022), 0.018, v * rnd(0.6, 1), o, { type: 'bandpass', f0: rnd(1600, 3400), q: 1.1, atk: 0.0008 }); };
  const bell = (a, t0, f, d, v, o) => { for (const [r, k, e] of [[0.5, 0.7, 1], [1, 1, 0.9], [1.19, 0.6, 0.7], [1.5, 0.4, 0.6], [2, 0.55, 0.5], [2.67, 0.25, 0.32], [4.1, 0.12, 0.18]]) osc(a, t0, f * r, d * e, v * k, o, { atk: 0.003 }); a.burst(t0, 0.03, v * 1.6, o, { type: 'bandpass', f0: f * 6, q: 1, atk: 0.0008 }); };
  const box = (a, notes, t0, dt, v, o) => notes.forEach((f, i) => { if (f) a.tine(f, now(a, t0 + i * dt), v, o, 1.1); }); // the music box
  const A4 = 440, n = (k) => A4 * Math.pow(2, k / 12), TUNE = [n(12), n(15), n(19), n(17), n(15), n(14), n(15), n(19), n(24)];
  Object.assign(SND, {
    bettersee: { fire(a, o) { growl(a, 0, 0.17, 0.05, o, rnd(60, 74)); }, kill(a, o) { a.burst(0, 0.16, 0.12, o, { type: 'bandpass', f0: 3000, f1: 900, q: 0.8, atk: 0.004 }); a.vox(0.16, 1.5, 0.075, o, { f0: 330, curve: [[0.22, 590], [0.6, 560], [1, 380]], form: [[420, 820, 2300], [560, 980, 2500], [400, 760, 2200]], breath: 0.2, atk: 0.14, rel: 0.6, bright: 3000, vib: [4.6, 0.012], chest: 0.12 }); }, equip(a, o) { growl(a, 0, 1.1, 0.09, o, 52); a.clack(1.12, 0.35, o, 1500); a.clack(1.15, 0.25, o, 2200); a.burst(0.3, 0.7, 0.03, o, { type: 'bandpass', f0: 900, f1: 1800, q: 1.6, atk: 0.3 }); } },
    runrun: { fire(a, o) { crunch(a, 0, 0.09, o); }, kill(a, o) { crunch(a, 0, 0.2, o); crunch(a, 0.07, 0.15, o); a.clack(0, 0.3, o, 1300); for (let i = 0; i < 5; i++) a.vox(0.24 + i * 0.1, 0.075, 0.075, o, { f0: 820 + (i % 2) * 90, f1: 760, form: [[420, 2400, 3300]], breath: 0.35, atk: 0.008, rel: 0.03, bright: 6000, chest: 0.02 }); }, equip(a, o) { a.clink(0, 0.16, o, 2100, 0.9, [1, 2, 3.01]); crunch(a, 0.45, 0.16, o); box(a, [n(15), n(19), n(22), n(27)], 0.6, 0.1, 0.05, o); } },
    spindle: { fire(a, o) { a.tine(pick([n(3), n(7), n(10), n(15)]), now(a), 0.05, o, 0.7); a.burst(0, 0.02, 0.03, o, { type: 'highpass', f0: 5000, atk: 0.0005 }); }, kill(a, o) { [n(22), n(19), n(15), n(12), n(10), n(7), n(3)].forEach((f, i) => a.tine(f, now(a, i * 0.055), 0.055, o, 1.2)); for (let i = 0; i < 7; i++) a.burst(i * 0.03, 0.05, 0.06, o, { type: 'bandpass', f0: rnd(500, 1400), q: 3, atk: 0.002 }); a.burst(0.5, 1, 0.04, o, { type: 'bandpass', f0: 420, f1: 780, q: 1.4, atk: 0.5 }); }, equip(a, o) { for (let i = 0; i < 16; i++) a.burst(i * 0.055, 0.05, 0.05, o, { color: 'pink', type: 'bandpass', f0: 420 + i * 22, q: 2.4, atk: 0.012 }); a.clink(0.95, 0.14, o, 5200, 0.4, [1, 2.7]); a.burst(1.05, 0.25, 0.05, o, { type: 'bandpass', f0: 1500, f1: 2600, q: 1.2, atk: 0.12 }); box(a, [n(15), n(10), n(7)], 1.2, 0.2, 0.05, o); } },
    midnight: { fire(a, o) { a.clink(0, 0.1, o, rnd(3800, 4400), 0.2, [1, 2.32, 4.25]); a.clack(0.005, 0.06, o, 3600); }, kill(a, o) { bell(a, 0, 196, 2.3, 0.055, o); a.shatter ? a.shatter(0, 0.1, o) : 0; for (let i = 0; i < 10; i++) a.clink(0.03 + Math.random() * 0.3, 0.05, o, rnd(2600, 6000), 0.2, [1, 2.3, 4.1]); }, equip(a, o) { for (let i = 0; i < 4; i++) a.clack(i * 0.24, 0.16, o, i % 2 ? 2500 : 3200); bell(a, 1, 196, 1.5, 0.05, o); box(a, [n(27), n(31), n(34)], 1.05, 0.12, 0.03, o); } },
    ratcatcher: { fire(a, o) { flute(a, 0, pick([n(3), n(5), n(8), n(10), n(12), n(15)]), 0.2, 0.05, o); }, kill(a, o) { [n(15), n(14), n(12), n(10), n(8), n(10), n(12)].forEach((f, i) => flute(a, i * 0.095, f, i === 6 ? 0.6 : 0.12, 0.05, o)); for (let i = 0; i < 9; i++) P2.squeak(a, rnd(0.1, 1), o, 0.014, rnd(2200, 3400)); }, equip(a, o) { [n(3), n(10), n(8), n(10), n(12), n(10), n(8), n(5), n(3)].forEach((f, i) => flute(a, i * 0.15, f, i === 8 ? 0.9 : 0.16, 0.05, o)); for (let i = 0; i < 4; i++) P2.squeak(a, 1.3 + i * 0.12, o, 0.012, rnd(2400, 3300)); } },
    lastmatch: { fire(a, o) { a.burst(0, 0.05, 0.09, o, { type: 'bandpass', f0: 2600, f1: 5200, q: 1.2, atk: 0.002 }); a.burst(0.03, 0.16, 0.05, o, { type: 'lowpass', f0: 1800, f1: 500, q: 0.8, atk: 0.02 }); }, kill(a, o) { a.burst(0, 0.08, 0.12, o, { type: 'bandpass', f0: 2600, f1: 6000, q: 1.2, atk: 0.003 }); a.burst(0.05, 0.9, 0.14, o, { color: 'pink', type: 'lowpass', f0: 1800, f1: 260, q: 0.7, atk: 0.05 }); for (const f of [n(-9), n(-5), n(-2)]) a.vox(0.25, 1.5, 0.03, o, { f0: f * 2, f1: f * 2, form: [[600, 1000, 2500], [560, 980, 2450]], breath: 0.3, atk: 0.3, rel: 0.7, bright: 3600, vib: [5, 0.01], chest: 0.08 }); a.tine(n(39), now(a, 0.9), 0.03, o, 1.4); }, equip(a, o) { for (const t0 of [0, 0.34]) a.burst(t0, 0.11, 0.08, o, { type: 'bandpass', f0: 2200, f1: 3600, q: 1.3, atk: 0.01 }); a.burst(0.72, 0.12, 0.13, o, { type: 'bandpass', f0: 2400, f1: 6000, q: 1.1, atk: 0.008 }); a.burst(0.8, 1.1, 0.12, o, { color: 'pink', type: 'lowpass', f0: 2200, f1: 380, q: 0.7, atk: 0.04 }); a.burst(0.2, 2, 0.035, o, { type: 'bandpass', f0: 500, f1: 900, q: 1.8, atk: 0.8 }); a.tine(n(27), now(a, 1.3), 0.035, o, 1.4); } },
    mirrormirror: { fire(a, o) { a.burst(0, 0.012, 0.1, o, { type: 'highpass', f0: 4200, q: 0.8, atk: 0.0004 }); for (let i = 0; i < 3; i++) a.clink(i * 0.016, 0.06, o, rnd(3200, 6400), 0.1, [1, 1.83, 3.6]); }, kill(a, o) { a.burst(0, 0.06, 0.2, o, { type: 'highpass', f0: 2600, q: 0.7, atk: 0.0006 }); for (let i = 0; i < 22; i++) a.clink(Math.pow(Math.random(), 1.7) * 0.7, rnd(0.04, 0.12), o, rnd(2200, 7200), rnd(0.08, 0.26), [1, 1.83, 3.6]); whisp(a, 0.35, 0.9, 0.05, o); osc(a, 0.1, n(3), 1.3, 0.012, o, { atk: 0.3, vib: [5, 0.01] }); }, equip(a, o) { for (const [k, t0] of [[3, 0], [10, 0.15], [15, 0.3], [18, 0.5]]) osc(a, t0, n(k), 1.7 - t0 * 0.5, 0.022, o, { atk: 0.35, vib: [4.5, 0.006] }); whisp(a, 0.5, 1.1, 0.07, o); a.clink(1.8, 0.08, o, 4600, 0.3, [1, 1.83, 3.6]); } },
  });
  const sndTheatre = {
    fire(a, o) { a.burst(0, 0.05, 0.08, o, { type: 'bandpass', f0: 2600, f1: 1200, q: 0.9, atk: 0.004 }); a.tine(pick(TUNE), now(a, 0.004), 0.045, o, 0.5); }, // a page turned, and one note of it
    kill(a, o) { a.thump(0, 0.42, o, 82); a.burst(0, 0.12, 0.16, o, { color: 'pink', type: 'lowpass', f0: 1500, f1: 260, q: 0.8, atk: 0.001 }); a.burst(0.1, 0.35, 0.06, o, { type: 'bandpass', f0: 1200, f1: 2600, q: 0.9, atk: 0.1 }); box(a, [n(24), n(19), n(15), n(12)], 0.2, 0.12, 0.05, o); for (let i = 0; i < 26; i++) a.burst(0.55 + Math.random() * 1.1, 0.014, rnd(0.02, 0.05), o, { type: 'bandpass', f0: rnd(900, 1900), q: 1.4, atk: 0.0008 }); }, // the book shuts; a very small audience claps
    equip(a, o) { for (let i = 0; i < 3; i++) a.thump(i * 0.27, 0.5, o, 120); a.burst(0.86, 0.6, 0.07, o, { type: 'bandpass', f0: 900, f1: 2400, q: 0.9, atk: 0.25 }); a.creak && a.creak(0.9, 0.03, o); box(a, TUNE, 1.2, 0.14, 0.05, o); }, // three knocks, and the curtain
  };
  Object.assign(NORM, { bettersee: [0.92, 0.9, 1.67], runrun: [4.8, 4.6, 1.64], spindle: [0.85, 1.17, 2.14], midnight: [1.52, 1.43, 1.58], ratcatcher: [1.4, 3.4, 2.9], lastmatch: [4.2, 2.4, 3.4], mirrormirror: [1.8, 2.3, 3.7] }); // (measured, like the rest)
  const LOUD = { theatre: [1.2, 1.53, 1.27] };

  for (const sk of DEF) { SS.WSKINS.push(sk); SS.WSKIN[sk.id] = sk; }
  MY.add({ id: 'theatre', name: 'Once Upon a Time', cat: 'tales', gap: 100,
    desc: 'A toy theatre, bolted to the side of the gun and facing you, with footlights, a red curtain and paper players on sticks. Something is working it from above, and it has long fingers. There are four plays: the girl and the wolf, the piper and the rats, the oven, and midnight. Shoot and they jump; kill something and the curtain comes down, and the next one begins. The gun is printed with the story. Read it if you like.',
    body: { tex: story, r: 0.8, m: 0, env: 0.1 }, parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#d8ae4c'); P.filigree(x, s, R, 'rgba(80,44,8,0.6)', 1.5, 12); }, r: 0.22, m: 1, env: 1.2 }, furn: { tex: (x, s, R) => { P.leather(x, s, R, '#4a0c14'); P.filigree(x, s, R, 'rgba(226,184,90,0.7)', 1.3, 9); }, r: 0.55, m: 0.05, env: 0.2 },
    flash: 0xffd890, tracer: () => pick([0xffe0a0, 0xff7a60]),
    trail: [{ frame: ABC[0], col: [0xffe0a0, 0xffb870], s: [0.034, 0.03], life: [0.7, 1.2], n: 3, drag: 1.6, spin: 3, spread: 0.2 }, { frame: ABC[1], col: [0xffe0a0, 0xff8a70], s: [0.034, 0.03], life: [0.7, 1.2], n: 3, drag: 1.6, spin: 3, spread: 0.2 }, { frame: ABC[4], col: [0xff8a70], s: [0.034, 0.03], life: [0.7, 1.2], n: 2, drag: 1.6, spin: 3, spread: 0.2 }, { frame: SPR.page, col: [0xefe2c2], s: [0.03, 0.03], life: [0.9, 1.4], n: 2, add: false, drag: 1.8, grav: 0.8, spin: 5, spread: 0.3 }],
    aura: [{ icon: ABC[0], mode: 'rise', n: 2, col: [0xffe0a0], size: [0.012, 0.017], life: [1.8, 2.8], blend: 'add', a: 0.9 }, { icon: ABC[2], mode: 'rise', n: 2, col: [0xffb870], size: [0.012, 0.017], life: [1.8, 2.8], blend: 'add', a: 0.9 }, { icon: ABC[3], mode: 'rise', n: 2, col: [0xffe0a0], size: [0.012, 0.017], life: [1.8, 2.8], blend: 'add', a: 0.9 }, { icon: SPR.page, mode: 'fall', n: 3, col: [0xefe2c2, 0xd8c490], size: [0.014, 0.02], life: [2.2, 3.2], blend: 'normal', a: 1 }],
    iconFx: mEmblem((x) => { x.save(); x.translate(182, 20); x.scale(0.5, 0.5); D.page(x, '#efe2c2', 'rgba(60,20,10,0.8)'); x.restore(); }),
  }, theatre, fxTheEnd, sndTheatre, LOUD.theatre);
  SS.SkinPack5 = { ids: DEF.map((d) => d.id).concat(['theatre']), HEAT, CRACK, burn, strike, cue: () => { CUE++; } };
})(window.SS);
