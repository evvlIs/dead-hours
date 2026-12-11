// DEAD HOURS — "The Mourning Belle": a stern-wheel paddle steamer drifting down a drowned bayou at night, and the one map
// that never stands still. The boat is the map: the open bow with its bell and the landing stage swung up on its derrick,
// the boiler room with the furnace doors glowing, the guards running down both sides under the boiler deck, the grand
// saloon between them (a bar, a player piano that plays to nobody, card tables, chandeliers), and the engine room at the
// stern, where the pitman arms drive the wheel. The swamp slides past on both sides: cypress and moss, knees in the black
// water, fireflies, a drowned church, a flooded graveyard, a burned wreck, a shack on stilts, lanterns strung across the
// river, and the dead standing waist-deep in the water, watching the boat go by. The dead climb out of the river and over
// the rails. The boat stands still and the world moves past it: the bayou is a loop of stretches that drift by and come
// round again, dressed differently each time. No light is added mid-match: the lanterns hand a few real lights between
// them, and the searchlight on the pilothouse and the furnace glow are built with the map.
(function (SS) {
  const V3 = THREE.Vector3, V2 = THREE.Vector2, rand = SS.rand, pick = SS.pick, S = 2, PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const many = () => (SS.mobile ? 0.55 : 1);
  const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // the boat in metres: a tile is 2 m, the main deck is y = 0 and the bow points down +x
  const WATER = -1.0, ROOF = 3.3, ROOF_T = 0.26, UPPER = ROOF + ROOF_T;           // the river; the boiler deck over the guards
  const X0 = 1, Z0 = 1, Z1 = 23, ZC = 12, XB = 70, BOW = 79.6, RX1 = 65;          // stern, port and starboard rails, where the bow starts to curve, its stem; the boiler deck's front
  const WX = -4.4, WY = 2.0, WR = 3.4, WZ = 8.4, RC = 0.8, LP = 9.6;               // the paddle wheel (shaft, radius, half its width), its cranks and pitman arms
  const STACK_X = 61.5, STACK_Z = [8.8, 15.2], STACK_TOP = 19.6;                   // the chimneys
  const MOON_AZ = Math.atan2(-0.5, 0.85), MOON_EL = 0.36;                          // (js/skies.js hangs the same moon there)
  const SPEED = 3.2, CH = 48, NCH = 7, SPARE = 2, RIVER = 30, BACK = -128;          // how fast the swamp slides by; the river in stretches; half its width; where a stretch goes round again

  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const plain = (c, rough = 0.6, extra) => SS.std(c, null, rough, Object.assign({ plain: true }, extra || {}));
  const basic = (c, extra) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, extra || {}));
  const geo = (key, fn) => SS.geo('bay' + key, fn);
  function mesh(p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o;
  }
  const box = (p, w, h, d, m, x, y, z, ry = 0, cast = true) => mesh(p, geo(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), m, x, y, z, 0, ry, 0, cast);
  const cyl = (p, rt, rb, h, m, x, y, z, seg = 12, cast = true) => mesh(p, geo(`c${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), m, x, y, z, 0, 0, 0, cast);
  const ball = (p, r, m, x, y, z, seg = 10) => mesh(p, geo(`s${r}_${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.7)))), m, x, y, z);
  const _m4 = new THREE.Matrix4(), _o = new V3(), _up = new V3(0, 1, 0), _upX = new V3(1, 0, 0), _d = new V3();
  function aimZ(o, d) { // turn o so its +z runs along d (in its parent's space), keeping its +y upright
    _m4.lookAt(d, _o.set(0, 0, 0), Math.abs(d.y) > 0.999 * d.length() ? _upX : _up); o.quaternion.setFromRotationMatrix(_m4); return o;
  }
  function beam(p, a, b, w, h, m, cast = true) { // a timber from a to b
    const d = _d.subVectors(b, a), L = d.length(), o = mesh(p, geo('unit', () => new THREE.BoxGeometry(1, 1, 1)), m, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, 0, 0, 0, cast);
    aimZ(o, d); o.scale.set(w, h, L); return o;
  }
  function rod(p, a, b, r, m, seg = 6, cast = false) { // a round rod (a rope, a pipe, a wire) from a to b
    const d = _d.subVectors(b, a), L = d.length(), o = mesh(p, geo(`rod${r}_${seg}`, () => new THREE.CylinderGeometry(r, r, 1, seg, 1, true)), m, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, 0, 0, 0, cast);
    o.quaternion.setFromUnitVectors(_up, d.normalize()); o.scale.y = L; return o;
  }
  // an upright quad from (ax, az) to (bx, bz), facing to the right of that direction; u runs along it (metres / uLen)
  function face(p, ax, az, bx, bz, y0, y1, m, uLen = 2, vLen = 0, u0 = 0, cast = false) {
    const L = Math.hypot(bx - ax, bz - az), u1 = u0 + L / uLen, v1 = vLen ? (y1 - y0) / vLen : 1, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, 0, u1, 0, u1, v1, u0, v1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
    return mesh(p, g, m, 0, 0, 0, 0, 0, 0, cast);
  }
  // a band standing along a line of V2 (x, z), facing to the right of the way it runs; smooth where the line turns gently
  function ribbon(pts, y0, y1, uLen = 4, closed = false) {
    const n = pts.length, seg = closed ? n : n - 1, P = [], N = [], U = [], I = [], sn = [];
    for (let i = 0; i < seg; i++) { const a = pts[i], b = pts[(i + 1) % n], dx = b.x - a.x, dz = b.y - a.y, l = Math.hypot(dx, dz) || 1; sn.push([-dz / l, dx / l]); }
    const nAt = (i, end) => {
      const j = end ? i + 1 : i - 1; if (!closed && (j < 0 || j >= seg)) return sn[i];
      const s = sn[i], o = sn[(j + seg) % seg]; if (s[0] * o[0] + s[1] * o[1] < 0.8) return s;
      const x = s[0] + o[0], z = s[1] + o[1], l = Math.hypot(x, z); return [x / l, z / l];
    };
    let d = 0;
    for (let i = 0; i < seg; i++) {
      const a = pts[i], b = pts[(i + 1) % n], L = a.distanceTo(b), na = nAt(i, false), nb = nAt(i, true), v = P.length / 3;
      P.push(a.x, y0, a.y, b.x, y0, b.y, b.x, y1, b.y, a.x, y1, a.y);
      N.push(na[0], 0, na[1], nb[0], 0, nb[1], nb[0], 0, nb[1], na[0], 0, na[1]);
      U.push(d / uLen, 0, (d + L) / uLen, 0, (d + L) / uLen, 1, d / uLen, 1);
      I.push(v, v + 1, v + 2, v, v + 2, v + 3); d += L;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    return g;
  }
  // a flat band lying on the water along a line: the inner edge on the line, the outer edge w off to one side (side +1: right)
  function flatBand(pts, y, w, uLen, side, a0 = 1, a1 = 0, fade = 0) {
    const P = [], U = [], C = [], I = []; let d = 0, total = 0;
    for (let i = 1; i < pts.length; i++) total += pts[i].distanceTo(pts[i - 1]);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], tx = q.x - o.x, tz = q.y - o.y, l = Math.hypot(tx, tz) || 1;
      const nx = (-tz / l) * side, nz = (tx / l) * side, ww = typeof w === 'function' ? w(d / total) : w;
      if (i > 0) d += p.distanceTo(pts[i - 1]);
      const f = fade ? 1 - smooth((d / total - (1 - fade)) / fade) : 1;
      P.push(p.x, y, p.y, p.x + nx * ww, y, p.y + nz * ww); U.push(d / uLen, 0, d / uLen, 1); C.push(a0 * f, a0 * f, a0 * f, a1 * f, a1 * f, a1 * f);
      if (i > 0) { const a = (i - 1) * 2; if (side > 0) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } // (wound to face up either way)
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    return g;
  }

  // ---------------- painting ----------------
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  const grit = (x, w, h, n = 400, a = 0.12) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } };
  const streaks = (x, w, h, n, rgb, a, top = 0) => { for (let i = 0; i < n; i++) { const sx = rand(0, w), g = x.createLinearGradient(0, top, 0, h); g.addColorStop(0, `rgba(${rgb},${a * rand(0.4, 1)})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(sx, top, rand(1, 4), rand((h - top) * 0.2, h - top)); } };
  const deckTex = () => SS.surf('wood', 256, 256, (x, s) => { // boards running fore and aft, tar in the seams, damp and old blood soaked in
    for (let i = 0; i < 8; i++) {
      const y = i * 32, t = rand(0.78, 1.1); x.fillStyle = `rgb(${(96 * t) | 0},${(84 * t) | 0},${(66 * t) | 0})`; x.fillRect(0, y, s, 32);
      for (let k = 0; k < 26; k++) { x.strokeStyle = `rgba(${rand(30, 60) | 0},${rand(24, 44) | 0},${rand(16, 30) | 0},${rand(0.15, 0.4)})`; x.lineWidth = rand(0.5, 1.4); const yy = y + rand(2, 30); x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(s * 0.3, yy + rand(-2, 2), s * 0.6, yy + rand(-2, 2), s, yy + rand(-1, 1)); x.stroke(); }
      x.fillStyle = 'rgba(12,9,6,0.92)'; x.fillRect(0, y, s, 2);
      const e = rand(20, 230); x.fillRect(e, y, 2, 32);
      x.fillStyle = 'rgba(26,22,18,0.85)'; for (const ny of [y + 9, y + 23]) { x.fillRect(e - 6, ny, 2.5, 2.5); x.fillRect(e + 5, ny, 2.5, 2.5); }
    }
    for (let i = 0; i < 7; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), '18,24,18', rand(0.18, 0.35));
    for (let i = 0; i < 3; i++) blot(x, rand(0, s), rand(0, s), rand(8, 22), '70,8,6', rand(0.35, 0.65));
  }, { sat: 0.8 });
  const hullTex = () => SS.surf('wood', 512, 128, (x, w, h) => { // white paint on lapped boards, peeling, green with river slime toward the waterline
    x.fillStyle = '#d8d2c2'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(60,50,40,0.5)'; x.fillRect(0, i * 21 + 18, w, 2); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, i * 21 + 20, w, 1); }
    for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(${rand(70, 110) | 0},${rand(56, 80) | 0},${rand(40, 56) | 0},${rand(0.5, 0.9)})`; x.beginPath(); x.ellipse(rand(0, w), rand(0, h * 0.8), rand(4, 26), rand(2, 7), 0, 0, 7); x.fill(); }
    const g = x.createLinearGradient(0, h * 0.4, 0, h); g.addColorStop(0, 'rgba(40,60,30,0)'); g.addColorStop(0.55, 'rgba(36,52,26,0.8)'); g.addColorStop(1, 'rgba(14,20,12,0.97)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    streaks(x, w, h, 40, '90,40,20', 0.4); streaks(x, w, h, 30, '30,40,20', 0.4, h * 0.3);
    x.fillStyle = '#1a1210'; x.fillRect(0, 0, w, 7); // the rub rail
  }, { sat: 0.85 });
  // the stateroom fronts along the guards: one room a tile, board-and-batten, a louvred door and a window each (some still lit)
  const cabinTex = (glow) => SS.tex(1024, 424, (x, w, h) => {
    x.fillStyle = glow ? '#000' : '#a49c8a'; x.fillRect(0, 0, w, h);
    if (!glow) { for (let i = 0; i < w; i += 16) { x.fillStyle = 'rgba(60,50,40,0.35)'; x.fillRect(i, 0, 2, h); x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(i + 2, 0, 1, h); } grit(x, w, h, 900, 0.1); }
    for (let k = 0; k < 4; k++) {
      const ox = k * 256, lit = [0.9, 0, 0.45, 0][k];
      if (!glow) {
        x.fillStyle = '#8e8674'; x.fillRect(ox + 40, 110, 102, 270); x.strokeStyle = 'rgba(40,30,20,0.6)'; x.lineWidth = 3; x.strokeRect(ox + 40, 110, 102, 270);
        for (let y = 124; y < 236; y += 9) { x.fillStyle = 'rgba(30,24,18,0.55)'; x.fillRect(ox + 50, y, 82, 4); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(ox + 50, y + 4, 82, 1.5); }
        x.strokeRect(ox + 52, 252, 78, 112); x.fillStyle = '#8a6a2a'; x.beginPath(); x.arc(ox + 128, 262, 5, 0, 7); x.fill();
        x.fillStyle = '#6a5422'; x.fillRect(ox + 78, 96, 26, 10); x.fillStyle = '#1a1408'; x.font = 'bold 9px Georgia, serif'; x.fillText(String(11 + k * 2), ox + 84, 105);
        x.fillStyle = '#141816'; x.fillRect(ox + 44, 66, 94, 30);
        x.fillStyle = '#10140f'; x.fillRect(ox + 168, 150, 64, 90);
        x.fillStyle = '#e8e2d0'; x.fillRect(ox + 162, 144, 76, 6); x.fillRect(ox + 162, 240, 76, 8); x.fillRect(ox + 162, 144, 6, 104); x.fillRect(ox + 232, 144, 6, 104); x.fillRect(ox + 197, 150, 4, 90);
        if (k === 3) { x.fillStyle = 'rgba(10,8,6,0.9)'; x.beginPath(); x.moveTo(ox + 176, 156); x.lineTo(ox + 214, 200); x.lineTo(ox + 190, 236); x.lineTo(ox + 226, 168); x.closePath(); x.fill(); } // a broken pane
      }
      if (lit) {
        const g = x.createRadialGradient(ox + 200, 196, 4, ox + 200, 196, 60); g.addColorStop(0, `rgba(255,170,80,${lit})`); g.addColorStop(1, `rgba(140,60,20,${lit * 0.4})`);
        x.fillStyle = g; x.fillRect(ox + 168, 150, 64, 90);
        if (!glow) { x.fillStyle = 'rgba(120,40,30,0.5)'; x.fillRect(ox + 168, 150, 14, 90); x.fillRect(ox + 218, 150, 14, 90); }
        x.fillStyle = `rgba(255,190,110,${lit * 0.5})`; x.fillRect(ox + 48, 70, 86, 22); // the transom
      }
    }
    if (!glow) { const g = x.createLinearGradient(0, h * 0.75, 0, h); g.addColorStop(0, 'rgba(40,34,24,0)'); g.addColorStop(1, 'rgba(40,34,24,0.55)'); x.fillStyle = g; x.fillRect(0, 0, w, h); streaks(x, w, h, 30, '80,60,40', 0.25); }
  });
  // the saloon's walls: white and gilt once, yellowed and grimed now; a stateroom door in each bay, a fan of leaded glass over it
  const saloonTex = (glow) => SS.tex(1024, 424, (x, w, h) => {
    x.fillStyle = glow ? '#000' : '#8e8674'; x.fillRect(0, 0, w, h);
    const fan = ['#6a1c12', '#8a6420', '#1c3a26', '#6a1c12', '#8a6420', '#1c3a26', '#6a1c12'];
    for (let k = 0; k < 4; k++) {
      const ox = k * 256, cx = ox + 128;
      if (!glow) {
        x.fillStyle = '#7a6232'; x.fillRect(ox, 0, 10, h); x.fillRect(ox + 246, 0, 10, h);
        x.fillStyle = '#3e2c1e'; x.fillRect(ox, 330, 256, 94); x.strokeStyle = '#6a5228'; x.lineWidth = 3; x.strokeRect(ox + 20, 342, 216, 66); // the wainscot, dark wood
        x.fillStyle = '#5a4630'; x.fillRect(ox, 326, 256, 6);
        x.fillStyle = '#9a907c'; x.fillRect(cx - 54, 130, 108, 250); x.strokeStyle = '#7a6232'; x.lineWidth = 5; x.strokeRect(cx - 54, 130, 108, 250);
        x.lineWidth = 2; x.strokeStyle = '#5a4a2a'; x.strokeRect(cx - 40, 150, 80, 90); x.strokeRect(cx - 40, 262, 80, 100); x.fillStyle = '#8a6a2a'; x.beginPath(); x.arc(cx + 38, 260, 5, 0, 7); x.fill();
      }
      x.save(); x.beginPath(); x.moveTo(cx - 54, 124); x.quadraticCurveTo(cx - 54, 50, cx, 30); x.quadraticCurveTo(cx + 54, 50, cx + 54, 124); x.closePath(); x.clip();
      x.fillStyle = glow ? '#000' : '#141210'; x.fillRect(cx - 60, 24, 120, 106);
      for (let i = 0; i < 7; i++) { const a0 = PI + (i / 7) * PI, a1 = PI + ((i + 1) / 7) * PI; x.fillStyle = fan[(i + k) % fan.length]; x.globalAlpha = glow ? 0.35 : 0.9; x.beginPath(); x.moveTo(cx, 124); x.arc(cx, 124, 110, a0, a1); x.closePath(); x.fill(); }
      x.globalAlpha = glow ? 0.3 : 0.9; x.fillStyle = '#1a2a4a'; x.beginPath(); x.arc(cx, 124, 30, PI, TAU); x.fill();
      x.globalAlpha = 1; x.strokeStyle = glow ? '#000' : '#0e0c0a'; x.lineWidth = 3;
      for (let i = 1; i < 7; i++) { const a = PI + (i / 7) * PI; x.beginPath(); x.moveTo(cx + Math.cos(a) * 30, 124 + Math.sin(a) * 30); x.lineTo(cx + Math.cos(a) * 120, 124 + Math.sin(a) * 120); x.stroke(); }
      x.beginPath(); x.arc(cx, 124, 30, PI, TAU); x.stroke(); x.beginPath(); x.arc(cx, 124, 66, PI, TAU); x.stroke();
      if (k === 2) { x.fillStyle = glow ? '#000' : '#0a0908'; x.beginPath(); x.moveTo(cx + 10, 60); x.lineTo(cx + 40, 96); x.lineTo(cx + 22, 118); x.lineTo(cx + 34, 80); x.closePath(); x.fill(); } // one pane gone
      x.restore();
      if (!glow) { x.strokeStyle = '#7a6232'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx - 58, 128); x.quadraticCurveTo(cx - 58, 46, cx, 24); x.quadraticCurveTo(cx + 58, 46, cx + 58, 128); x.stroke(); }
    }
    if (!glow) {
      grit(x, w, h, 1200, 0.14); streaks(x, w, h, 40, '50,40,24', 0.4); // (the blood and the writing come from the game's own decals, so they do not repeat)
      for (let i = 0; i < 10; i++) blot(x, rand(0, w), rand(0, h * 0.6), rand(20, 60), '40,46,26', rand(0.2, 0.4)); // mildew
      const g = x.createLinearGradient(0, h * 0.62, 0, h); g.addColorStop(0, 'rgba(40,48,28,0)'); g.addColorStop(0.08, 'rgba(40,48,28,0.55)'); g.addColorStop(1, 'rgba(30,36,20,0.6)'); x.fillStyle = g; x.fillRect(0, 0, w, h); // a tide line: the river has been in here
    }
  });
  const boardTex = (rgb) => SS.surf('woodV', 128, 128, (x, s) => { // painted boards and battens, standing
    x.fillStyle = `rgb(${rgb})`; x.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 16) { x.fillStyle = 'rgba(50,40,30,0.4)'; x.fillRect(i, 0, 2, s); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(i + 2, 0, 2, s); }
    streaks(x, s, s, 14, '70,56,40', 0.35); grit(x, s, s, 200, 0.12);
  });
  const carpetTex = () => SS.surf('fabric', 256, 256, (x, s) => { // a red saloon carpet, gold medallions, worn to the threads down the middle
    x.fillStyle = '#5a1012'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const cx = 64 + i * 128, cy = 64 + j * 128; x.strokeStyle = '#a07a2a'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy, 44, 30, 0, 0, 7); x.stroke(); x.beginPath(); x.ellipse(cx, cy, 18, 12, 0, 0, 7); x.stroke(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; x.beginPath(); x.arc(cx + Math.cos(a) * 54, cy + Math.sin(a) * 38, 5, 0, 7); x.stroke(); } }
    x.strokeStyle = '#2a0606'; x.lineWidth = 8; x.strokeRect(4, 4, s - 8, s - 8);
    for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(16, 50), '20,10,6', rand(0.25, 0.5));
    for (let i = 0; i < 2; i++) blot(x, rand(0, s), rand(0, s), rand(10, 26), '30,0,0', 0.7);
  }, { sat: 0.9 });
  const ceilTex = () => SS.surf('wood', 128, 128, (x, s) => { // the underside of the boiler deck: boards fore and aft, a joist across, smoked dark
    x.fillStyle = '#2e261e'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(${rand(20, 50) | 0},${rand(16, 40) | 0},${rand(10, 28) | 0},0.6)`; x.fillRect(0, i * 16, s, 15); }
    x.fillStyle = '#16110c'; x.fillRect(54, 0, 20, s); x.fillStyle = 'rgba(255,220,160,0.08)'; x.fillRect(54, 0, 3, s);
    grit(x, s, s, 200, 0.15);
  });
  const ornateTex = () => SS.tex(256, 256, (x, s) => { // the saloon ceiling: white plaster, gilt ribs, a rose for each chandelier
    x.fillStyle = '#857c68'; x.fillRect(0, 0, s, s);
    x.strokeStyle = '#8a6a30'; x.lineWidth = 6; x.strokeRect(6, 6, s - 12, s - 12); x.lineWidth = 2; x.strokeRect(22, 22, s - 44, s - 44);
    x.beginPath(); x.arc(s / 2, s / 2, 46, 0, 7); x.stroke(); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; x.beginPath(); x.ellipse(s / 2 + Math.cos(a) * 30, s / 2 + Math.sin(a) * 30, 12, 5, a, 0, 7); x.stroke(); }
    for (let i = 0; i < 7; i++) blot(x, rand(0, s), rand(0, s), rand(20, 70), '50,40,22', rand(0.3, 0.55)); // water coming through
    grit(x, s, s, 400, 0.14);
  });
  const trimTex = () => SS.tex(512, 96, (x, w, h) => { // gingerbread: white scrollwork arches hanging under the deck edges (cut out)
    x.clearRect(0, 0, w, h); x.strokeStyle = '#c4bca8'; x.fillStyle = '#c4bca8'; x.lineCap = 'round';
    x.fillRect(0, 0, w, 14);
    for (let k = 0; k < 4; k++) {
      const ox = k * 128; x.lineWidth = 7; x.beginPath(); x.moveTo(ox, 14); x.quadraticCurveTo(ox + 4, 80, ox + 64, 84); x.quadraticCurveTo(ox + 124, 80, ox + 128, 14); x.stroke();
      x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.arc(ox + 64 + s * 34, 40, 14, 0, 7); x.stroke(); x.beginPath(); x.arc(ox + 64 + s * 34, 40, 5, 0, 7); x.fill(); }
      x.beginPath(); x.moveTo(ox + 64, 14); x.lineTo(ox + 64, 70); x.stroke(); x.beginPath(); x.arc(ox + 64, 74, 7, 0, 7); x.fill();
    }
  });
  const bracketTex = () => SS.tex(256, 128, (x, w, h) => { // the scroll brackets either side of a column top (cut out)
    x.clearRect(0, 0, w, h); x.strokeStyle = '#ece6d4'; x.fillStyle = '#ece6d4'; x.lineCap = 'round'; x.lineWidth = 9;
    x.fillRect(0, 0, w, 12); x.fillRect(w / 2 - 7, 0, 14, h);
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(w / 2 + s * 7, h - 6); x.quadraticCurveTo(w / 2 + s * 30, 20, w / 2 + s * 120, 12); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(w / 2 + s * 44, 44, 16, 0, 7); x.stroke(); x.beginPath(); x.arc(w / 2 + s * 44, 44, 5, 0, 7); x.fill(); x.lineWidth = 9; }
  });
  const spindleTex = () => SS.tex(256, 64, (x, w, h) => { // the rail's balusters (cut out)
    x.clearRect(0, 0, w, h); x.fillStyle = '#e8e2d2';
    for (let i = 0; i < 8; i++) { const cx = i * 32 + 16; x.fillRect(cx - 3, 0, 6, h); x.beginPath(); x.ellipse(cx, h * 0.35, 6, 9, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(cx, h * 0.75, 5, 6, 0, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(60,50,40,0.5)'; for (let i = 0; i < 40; i++) x.fillRect(rand(0, w), rand(0, h), 2, rand(2, 10));
  });
  const crownTex = () => SS.tex(512, 128, (x, w, h) => { // the feathered crown on top of a chimney (cut out)
    x.clearRect(0, 0, w, h); x.fillStyle = '#1a1816'; x.fillRect(0, h - 40, w, 40);
    for (let i = 0; i < 16; i++) { const cx = i * 32 + 16; x.beginPath(); x.moveTo(cx - 15, h - 38); x.quadraticCurveTo(cx - 14, 30, cx, 2); x.quadraticCurveTo(cx + 14, 30, cx + 15, h - 38); x.fill(); }
    x.fillStyle = '#a88a3a'; x.fillRect(0, h - 26, w, 6);
  });
  const stackTex = () => SS.surf('metal', 128, 256, (x, w, h) => { // sheet iron, riveted rings, soot and rust running down
    x.fillStyle = '#1a1816'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, y, w, 2); for (let i = 0; i < w; i += 8) { x.fillStyle = 'rgba(120,110,90,0.35)'; x.fillRect(i + 2, y + 4, 2, 2); } }
    streaks(x, w, h, 20, '110,50,20', 0.35); grit(x, w, h, 300, 0.15);
  });
  const paintTex = (rgb) => SS.surf('wood', 128, 128, (x, s) => { // planks in old paint
    x.fillStyle = `rgb(${rgb})`; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(20,10,6,0.6)'; x.fillRect(0, i * 32, s, 2); }
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${rand(50, 80) | 0},${rand(36, 52) | 0},${rand(24, 36) | 0},${rand(0.4, 0.8)})`; x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(3, 14), rand(2, 5), 0, 0, 7); x.fill(); }
    streaks(x, s, s, 14, '20,30,10', 0.4);
  });
  const brickTex = () => SS.surf('brick', 256, 128, (x, w, h) => { // the furnace setting: fire brick, black with soot toward the doors
    x.fillStyle = '#2a1a14'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) { const t = rand(0.7, 1.1); x.fillStyle = `rgb(${(120 * t) | 0},${(56 * t) | 0},${(36 * t) | 0})`; x.fillRect(c * 32 - (r % 2) * 16 + 2, r * 16 + 2, 28, 12); }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(10,8,6,0.85)'); g.addColorStop(1, 'rgba(10,8,6,0.35)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    grit(x, w, h, 300, 0.2);
  });
  const nameTex = (text, sub) => SS.tex(1024, 160, (x, w, h) => { // a name board: gold letters on black, a thin gold line round it
    x.fillStyle = '#0c0a08'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b8903e'; x.lineWidth = 5; x.strokeRect(10, 10, w - 20, h - 20);
    x.font = `bold ${sub ? 78 : 64}px "Pirata One", Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const g = x.createLinearGradient(0, 30, 0, 120); g.addColorStop(0, '#ffe8a0'); g.addColorStop(0.5, '#c8962e'); g.addColorStop(1, '#7a5418'); x.fillStyle = g; x.fillText(text, w / 2, sub ? 66 : h / 2 + 2);
    if (sub) { x.font = 'italic 24px Georgia, serif'; x.fillStyle = '#a88a4a'; x.fillText(sub, w / 2, 128); }
    grit(x, w, h, 600, 0.15);
  });
  const windowsTex = (glow) => SS.tex(512, 128, (x, w, h) => { // the cabins up on the boiler deck: tall windows, a few still lit
    x.fillStyle = glow ? '#000' : '#cec8b8'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const wx = i * 64 + 16, lit = [0, 0.8, 0, 0, 0.35, 0, 0.9, 0][i];
      if (!glow) { x.fillStyle = '#0e1210'; x.fillRect(wx, 26, 32, 70); x.fillStyle = '#e8e2d2'; x.fillRect(wx - 4, 22, 40, 5); x.fillRect(wx - 4, 96, 40, 6); }
      if (lit) { x.fillStyle = `rgba(255,170,80,${lit})`; x.fillRect(wx, 26, 32, 70); }
    }
    if (!glow) { grit(x, w, h, 500, 0.1); streaks(x, w, h, 20, '70,56,40', 0.3); }
  });
  const furnaceTex = (glow) => SS.tex(256, 128, (x, w, h) => { // one firebox front: iron doors, the fire showing through the draught slots and round the edges
    x.fillStyle = glow ? '#000' : '#201c1a'; x.fillRect(0, 0, w, h);
    if (!glow) for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(140,120,100,0.4)'; x.beginPath(); x.arc(rand(0, w), rand(0, h), 1.5, 0, 7); x.fill(); }
    if (glow) { x.fillStyle = '#ff7a20'; x.fillRect(64, 22, 128, 4); x.fillRect(64, 98, 128, 4); x.fillRect(126, 22, 4, 80); }
    else { x.fillStyle = '#141210'; x.fillRect(66, 24, 124, 76); x.strokeStyle = '#3a342e'; x.lineWidth = 3; x.strokeRect(66, 24, 124, 76); x.beginPath(); x.moveTo(128, 24); x.lineTo(128, 100); x.stroke(); }
    for (let k = 0; k < 6; k++) { x.fillStyle = glow ? '#ffb040' : '#0a0806'; x.fillRect(78 + k * 18 + (k > 2 ? 8 : 0), 70, 9, 18); }
    if (glow) { const g = x.createLinearGradient(0, 108, 0, h); g.addColorStop(0, '#ff5a10'); g.addColorStop(1, '#8a1a04'); x.fillStyle = g; x.fillRect(70, 110, 116, 14); }
  });
  const signTex = (name, cost) => SS.tex(512, 160, (x, w, h) => { // a painted board: what is behind it, and the price
    x.fillStyle = '#16100c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b8903e'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e8d8b0'; x.font = 'bold 46px Georgia, serif'; x.fillText(name.toUpperCase(), w / 2, 62);
    x.fillStyle = '#d8a848'; x.font = 'bold 36px Georgia, serif'; x.fillText(`$${cost}`, w / 2, 118); grit(x, w, h, 400, 0.15);
  });
  const glassTex = () => SS.tex(128, 256, (x, w, h) => { // frosted glass, a gilt line etched round it and a lily in the middle
    x.fillStyle = '#c8d4d0'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8d8a0'; x.lineWidth = 3; x.strokeRect(10, 10, w - 20, h - 20);
    x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, h - 30); x.lineTo(w / 2, 90); x.stroke();
    for (const s of [-1, 1]) { x.beginPath(); x.ellipse(w / 2 + s * 16, 100, 10, 30, s * 0.5, 0, 7); x.stroke(); }
    x.beginPath(); x.ellipse(w / 2, 86, 9, 28, 0, 0, 7); x.stroke(); grit(x, w, h, 200, 0.12);
  });
  const rollTex = () => SS.tex(64, 256, (x, w, h) => { // a player piano's paper roll, punched for a song nobody remembers
    x.fillStyle = '#d8ccb0'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a140c';
    for (let i = 0; i < 70; i++) x.fillRect(rand(4, w - 6), rand(0, h), 3, rand(4, 18));
  });
  const glowTex = () => SS.tex(64, 64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
  const smokeTex = () => SS.tex(128, 128, (x, s) => { for (let i = 0; i < 16; i++) blot(x, s / 2 + rand(-22, 22), s / 2 + rand(-22, 22), rand(20, 40), '255,255,255', rand(0.12, 0.28)); });
  const beamTex = () => SS.tex(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.25, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const pennantTex = () => SS.tex(128, 32, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#0e0c0c'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h * 0.4); x.lineTo(w * 0.86, h * 0.5); x.lineTo(w, h * 0.62); x.lineTo(0, h); x.fill(); x.fillStyle = '#8a1010'; x.fillRect(0, h * 0.42, w * 0.7, 3); });
  // the swamp
  const barkTex = () => SS.surf('woodV', 128, 256, (x, w, h) => { // cypress bark: long fibrous strips, grey over red-brown
    x.fillStyle = '#4a4038'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${rand(90, 140) | 0},${rand(80, 120) | 0},${rand(70, 100) | 0},${rand(0.2, 0.6)})`; x.lineWidth = rand(1, 4); const sx = rand(0, w); x.beginPath(); x.moveTo(sx, 0); x.bezierCurveTo(sx + rand(-6, 6), h * 0.3, sx + rand(-6, 6), h * 0.6, sx + rand(-8, 8), h); x.stroke(); }
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(20,14,10,0.6)'; x.lineWidth = rand(1, 2); const sx = rand(0, w); x.beginPath(); x.moveTo(sx, rand(0, h)); x.lineTo(sx + rand(-3, 3), rand(0, h)); x.stroke(); }
  }, { sat: 0.7 });
  const mossTex = () => SS.tex(64, 256, (x, w, h) => { // Spanish moss: grey-green strands hanging in a long beard (cut out)
    x.clearRect(0, 0, w, h); x.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const sx = w / 2 + rand(-22, 22) * (1 - i / 80), len = rand(h * 0.35, h * 0.98); x.strokeStyle = `rgb(${rand(96, 136) | 0},${rand(112, 146) | 0},${rand(92, 118) | 0})`; x.lineWidth = rand(1.2, 2.6);
      x.beginPath(); x.moveTo(sx, 0); let px = sx; for (let y = 0; y < len; y += 12) { px += rand(-3, 3); x.lineTo(px, y); } x.stroke();
    }
  });
  const leafTex = () => SS.tex(128, 128, (x, s) => { // a clump of cypress foliage: feathery sprays (cut out)
    x.clearRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { const cx = s / 2 + rand(-48, 48), cy = s / 2 + rand(-40, 40); if (Math.hypot(cx - s / 2, (cy - s / 2) * 1.25) > 56) continue; x.strokeStyle = `rgb(${rand(36, 58) | 0},${rand(50, 72) | 0},${rand(36, 50) | 0})`; x.lineWidth = 1.6; const a = rand(0, TAU); for (let k = -5; k <= 5; k++) { x.beginPath(); x.moveTo(cx + Math.cos(a) * k * 2, cy + Math.sin(a) * k * 2); x.lineTo(cx + Math.cos(a) * k * 2 + Math.cos(a + 1.3) * 7, cy + Math.sin(a) * k * 2 + Math.sin(a + 1.3) * 7); x.stroke(); } }
  });
  const treeLineTex = () => SS.tex(1024, 256, (x, w, h) => { // the far bank: a black wall of trees and moss against the fog (cut out)
    x.clearRect(0, 0, w, h); x.fillStyle = '#000';
    for (let i = 0; i < 30; i++) { const cx = rand(0, w), top = rand(h * 0.05, h * 0.45), tw = rand(6, 16); x.fillRect(cx - tw / 2, top, tw, h - top); x.beginPath(); x.ellipse(cx, top, rand(30, 70), rand(10, 24), 0, 0, 7); x.fill(); for (let k = 0; k < 6; k++) { const mx = cx + rand(-50, 50); x.fillRect(mx, top, rand(2, 5), rand(20, 70)); } }
    x.fillRect(0, h * 0.62, w, h * 0.38);
    for (let i = 0; i < 300; i++) x.fillRect(rand(0, w), rand(h * 0.4, h * 0.65), rand(2, 8), rand(4, 30));
  });
  const mudTex = () => SS.surf('ground', 256, 256, (x, s) => { x.fillStyle = '#1e1c14'; x.fillRect(0, 0, s, s); for (let i = 0; i < 30; i++) blot(x, rand(0, s), rand(0, s), rand(10, 40), pick(['44,48,24', '30,26,16', '52,58,30']), rand(0.3, 0.7)); grit(x, s, s, 600, 0.2); });
  const reedTex = () => SS.tex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const sx = rand(4, w - 4); x.strokeStyle = `rgb(${rand(50, 80) | 0},${rand(64, 90) | 0},${rand(36, 50) | 0})`; x.lineWidth = rand(1, 2.5); x.beginPath(); x.moveTo(sx, h); x.quadraticCurveTo(sx + rand(-6, 6), h * 0.5, sx + rand(-14, 14), rand(0, h * 0.4)); x.stroke(); if (Math.random() < 0.25) { x.fillStyle = '#3a2a18'; x.fillRect(sx - 2, rand(h * 0.2, h * 0.4), 4, 14); } } });
  const lilyTex = () => SS.tex(128, 128, (x, s) => { x.clearRect(0, 0, s, s); for (let i = 0; i < 9; i++) { const cx = rand(20, s - 20), cy = rand(20, s - 20), r = rand(8, 16); x.fillStyle = `rgb(${rand(36, 56) | 0},${rand(64, 84) | 0},${rand(34, 46) | 0})`; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, 0.3, TAU - 0.1); x.closePath(); x.fill(); if (Math.random() < 0.3) { x.fillStyle = '#e8e0f0'; x.beginPath(); x.arc(cx + 3, cy - 3, 3, 0, 7); x.fill(); } } });
  const foamTex = () => SS.tex(256, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(255,255,255,${rand(0.15, 0.6)})`; x.lineWidth = rand(1, 3); const y = rand(0, h), x0 = rand(0, w); x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + rand(8, 50), y + rand(-3, 3)); x.stroke(); } for (let i = 0; i < 60; i++) blot(x, rand(0, w), rand(0, h), rand(4, 12), '255,255,255', rand(0.2, 0.5)); });
  const mistTex = () => SS.tex(256, 256, (x, s) => { for (let i = 0; i < 26; i++) blot(x, rand(30, s - 30), rand(30, s - 30), rand(30, 70), '200,220,210', rand(0.05, 0.14)); });
  const stoneTex = () => SS.surf('stone', 64, 64, (x, s) => { x.fillStyle = '#8a8a80'; x.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) blot(x, rand(0, s), rand(0, s), rand(6, 20), pick(['40,56,30', '60,60,50']), rand(0.3, 0.6)); grit(x, s, s, 200, 0.2); });
  // ripples on black water as a normal map: sines whose wavelengths fit the tile, so it repeats without a seam
  function waterNormals() {
    const N = 256, hgt = new Float32Array(N * N), waves = [];
    for (let i = 0; i < 14; i++) waves.push([Math.round(rand(1, 9)) * (Math.random() < 0.5 ? -1 : 1), Math.round(rand(2, 14)), rand(0, TAU), rand(0.3, 1) / (1 + i * 0.25)]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [kx, ky, ph, a] of waves) v += Math.sin(((kx * x + ky * y) / N) * TAU + ph) * a; hgt[y * N + x] = v; }
    const c = document.createElement('canvas'); c.width = c.height = N; const cx = c.getContext('2d'), img = cx.createImageData(N, N), d = img.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const hx = hgt[y * N + ((x + 1) % N)] - hgt[y * N + ((x + N - 1) % N)], hy = hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x];
      let nx = -hx * 0.9, ny = -hy * 0.9, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const j = (y * N + x) * 4; d[j] = (nx * 0.5 + 0.5) * 255; d[j + 1] = (ny * 0.5 + 0.5) * 255; d[j + 2] = (nz * 0.5 + 0.5) * 255; d[j + 3] = 255;
    }
    cx.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }

  // ---------------- the boat's own sounds ----------------
  const bellTone = (A, f, t, v, out, parts) => { // a struck bronze bell: detuned partials, each with its own long ring
    const c = A.ctx;
    for (const [r, a, d] of parts) for (const det of [-2, 2]) {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * r; o.detune.value = det + rand(-2, 2);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * a), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.1);
    }
  };
  Object.assign(SS.Audio, {
    bayBell(pos, v = 1) { // the ship's bell on the bow
      if (!this.ctx) return; const out = this.bus(pos, 0.6), k = v * this.farVol(pos, 12, 110);
      bellTone(this, 392, this.ctx.currentTime, 0.15 * k, out, [[0.5, 0.45, 6], [1, 1, 5], [1.19, 0.4, 3.4], [1.5, 0.28, 2.6], [2, 0.32, 2.2], [2.52, 0.18, 1.6], [3.01, 0.1, 1.2]]);
      this.thump(0, 0.22 * k, out, 320);
    },
    bayWhistle(pos, v = 1, dur = 2.6) { // the steam whistle: four chimes at once, a minor chord, breath and flutter in it
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, out = this.bus(pos, 0.8), k = v * this.farVol(pos, 30, 200);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * k, t + 0.16); g.gain.setValueAtTime(0.05 * k, t + dur - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(out);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 3; lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 0.1);
      for (const f of [233.1, 277.2, 349.2, 415.3]) {
        const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.92, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.2); o.frequency.setValueAtTime(f, t + dur - 0.4); o.frequency.exponentialRampToValueAtTime(f * 0.95, t + dur);
        lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + dur + 0.1);
      }
      this.burst(0, dur, 0.05 * k, out, { color: 'pink', type: 'bandpass', f0: 1700, q: 0.7, atk: 0.12 });
      this.burst(0, 0.25, 0.08 * k, out, { color: 'white', type: 'highpass', f0: 3000, q: 0.5, atk: 0.01 }); // the valve kicking open
    },
    bayChuff(pos, v = 1) { // the exhaust out of the chimneys, one beat of the engines
      if (!this.ctx) return; const out = this.bus(pos, 0.5), k = v * this.farVol(pos, 8, 70);
      this.burst(0, 0.34, 0.2 * k, out, { color: 'brown', type: 'bandpass', f0: 360, f1: 150, q: 0.8, atk: 0.012 });
      this.burst(0.01, 0.22, 0.05 * k, out, { color: 'white', type: 'highpass', f0: 2400, q: 0.5, atk: 0.006 });
    },
    bayPaddle(pos, v = 1) { // a bucket of the wheel slapping into the water
      if (!this.ctx) return; const out = this.bus(pos, 0.3), k = v * this.farVol(pos, 6, 50);
      this.burst(0, 0.08, 0.16 * k, out, { color: 'pink', type: 'lowpass', f0: 700, atk: 0.003 });
      this.burst(0.03, 0.5, 0.07 * k, out, { color: 'white', type: 'bandpass', f0: 2600, f1: 900, q: 0.6, atk: 0.02 });
    },
    baySplash(pos, v = 1) { // something heavy coming up out of the river
      if (!this.ctx) return; const out = this.bus(pos, 0.3), k = v * this.farVol(pos, 4, 40);
      this.thump(0, 0.3 * k, out, 90);
      this.burst(0, 0.7, 0.16 * k, out, { color: 'white', type: 'bandpass', f0: 1800, f1: 600, q: 0.5, atk: 0.01 });
      for (let i = 0; i < 6; i++) this.burst(0.3 + i * rand(0.06, 0.14), 0.05, 0.05 * k, out, { type: 'bandpass', f0: rand(1800, 3200), q: 4, atk: 0.002 });
    },
    bayFrog(pos, v = 1) { // a bullfrog in the reeds: a low, buzzing jug-o-rum, two or three times
      if (!this.ctx) return; const c = this.ctx, out = this.bus(pos, 0.5), k = v * this.farVol(pos, 10, 70), n = pick([2, 3, 3, 4]);
      for (let i = 0; i < n; i++) {
        const t = c.currentTime + i * rand(0.55, 0.75), o = c.createOscillator(), g = c.createGain(), bp = c.createBiquadFilter(), am = c.createOscillator(), ag = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(rand(88, 104), t); o.frequency.linearRampToValueAtTime(rand(70, 82), t + 0.42);
        bp.type = 'bandpass'; bp.frequency.value = 260; bp.Q.value = 2.5; am.frequency.value = 28; ag.gain.value = 0.5;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06 * k, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
        am.connect(ag); ag.connect(g.gain); o.connect(bp); bp.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5); am.start(t); am.stop(t + 0.5);
      }
    },
    bayOwl(pos, v = 1) { // an owl somewhere in the cypress, asking
      if (!this.ctx) return; const out = this.bus(pos, 0.8), k = v * this.farVol(pos, 20, 120);
      [[0, 0.32], [0.42, 0.3], [0.9, 0.5], [1.7, 0.3], [2.1, 0.55]].forEach(([d, l], i) => { this.tone(i === 2 || i === 4 ? 360 : 400, l, 'sine', 0.025 * k, i === 4 ? 300 : 370, d, out); this.burst(d, l, 0.008 * k, out, { color: 'pink', type: 'bandpass', f0: 800, q: 1.2, atk: 0.05 }); });
    },
    bayGator(pos, v = 1) { // a bellow that comes up through the hull more than through the air
      if (!this.ctx) return; const out = this.bus(pos, 0.6), k = v * this.farVol(pos, 15, 90);
      this.sub(0, 48, 36, 1.8, 0.28 * k, out, { atk: 0.25, drive: 5 });
      this.burst(0, 1.6, 0.14 * k, out, { color: 'brown', type: 'lowpass', f0: 200, q: 1, atk: 0.3 });
    },
  });

  // ---------------- soft billboards (smoke, steam, spray): each one its own place, size, fade and spin, one draw call ----------------
  function billboards(n, tex, color, additive) {
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); g.instanceCount = n;
    const mk = (k) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage);
    const off = mk(3), sz = mk(1), al = mk(1), rot = mk(1);
    g.setAttribute('aOff', off); g.setAttribute('aSize', sz); g.setAttribute('aAlpha', al); g.setAttribute('aRot', rot);
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, color: { value: new THREE.Color(color) } }]),
      vertexShader: `attribute vec3 aOff; attribute float aSize; attribute float aAlpha; attribute float aRot; varying vec2 vUv; varying float vA;
        #include <fog_pars_vertex>
        void main() {
          vUv = uv; vA = aAlpha; float c = cos(aRot), s = sin(aRot);
          vec4 mvPosition = modelViewMatrix * vec4(aOff, 1.0); mvPosition.xy += vec2(c * position.x - s * position.y, s * position.x + c * position.y) * aSize;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 color; varying vec2 vUv; varying float vA;
        #include <fog_pars_fragment>
        void main() {
          vec4 t = texture2D(map, vUv); gl_FragColor = vec4(color * t.rgb, t.a * vA);
          #include <fog_fragment>
        }`,
      transparent: true, depthWrite: false, fog: true, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    mat.uniforms.map.value = tex; // (after the merge, which would have copied it)
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.noCollide = true; m.renderOrder = 3;
    return { m, off, sz, al, rot, n, flush() { off.needsUpdate = sz.needsUpdate = al.needsUpdate = rot.needsUpdate = true; } };
  }
  // a cloud of glowing points (fireflies, embers, will-o'-wisps), coloured one by one
  function glowPoints(n, size, tex, fog = true) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog }));
    p.frustumCulled = false; p.userData.noCollide = true; p.renderOrder = 4;
    return { p, pos, col, n, flush() { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; } };
  }

  // ======================= the map =======================
  SS.buildBayou = function (game) {
    const sc = game.scene, cols = game.cols, rows = game.rows, mobile = SS.mobile;
    const T = { update: () => {}, noDirt: true };
    const root = new THREE.Group();                                                        // the boat's fixed parts: merged at the end
    const live = new THREE.Group(); live.userData.noCollide = true; sc.add(live);          // the parts that move (never in anyone's way)
    game.camera.far = 420; game.camera.updateProjectionMatrix();
    const tile = (c, r) => game.tile(c, r);
    const scan = (ch) => { const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (tile(c, r) === ch) out.push({ c, r, x: c * S, z: r * S }); return out; };
    const doorAt = {}; for (const d of game.doors) doorAt[d.r * cols + d.c] = d;
    const solidT = (c, r) => '#hjkg'.includes(tile(c, r)) && !doorAt[r * cols + c];   // (a door that can be bought counts as open)
    const B = { climb: new Map() }; game.bayou = B;
    const lanterns = [];                                                                   // every flame on board: the few real lights go to the nearest
    const glowT = glowTex(), dotT = SS.tex(32, 32, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
    // a face standing on the deck: centred at (cx, cz), looking out along (nx, nz), half its length either side
    const faceN = (p, cx, cz, nx, nz, half, y0, y1, m, uLen = 2, vLen = 0, phase = 0, cast = false) => {
      const dx = nz, dz = -nx, ax = cx - dx * half, az = cz - dz * half;
      return face(p, ax, az, cx + dx * half, cz + dz * half, y0, y1, m, uLen, vLen, (ax * dx + az * dz + phase) / uLen, cast);
    };

    const merged = (parent, build) => { const t = new THREE.Group(); build(t); SS.mergeStatic(t, parent); return parent; };

    // ---------- materials ----------
    const M = {
      deck: std(0xffffff, deckTex(), 0.88),
      hull: std(0xffffff, hullTex(), 0.8, { side: THREE.DoubleSide }),
      white: std(0xb4ac9a, null, 0.7),
      board: std(0xffffff, boardTex('160,152,136'), 0.8),
      jamb: std(0x4a2e1a, null, 0.6),
      cabin: std(0xc4bcb0, cabinTex(false), 0.8, { emissive: 0xffffff, emissiveMap: cabinTex(true), emissiveIntensity: 0.9 }),
      saloon: std(0x948c7e, saloonTex(false), 0.8, { emissive: 0xffffff, emissiveMap: saloonTex(true), emissiveIntensity: 0.5 }),
      ceil: std(0xffffff, ceilTex(), 0.9),
      ornate: std(0x8e8678, ornateTex(), 0.85),
      carpet: std(0xb0a69c, carpetTex(), 0.95),
      trim: new THREE.MeshStandardMaterial({ map: trimTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }),
      bracket: new THREE.MeshStandardMaterial({ map: bracketTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }),
      spindle: new THREE.MeshStandardMaterial({ map: spindleTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }),
      rail: std(0x3a2416, null, 0.5),
      iron: std(0x26242a, null, 0.5, { metalness: 0.7 }),
      boiler: std(0x34302c, null, 0.55, { metalness: 0.6 }),
      brass: std(0xb8903e, null, 0.35, { metalness: 0.85 }),
      wood: std(0x6a4a2e, null, 0.8),
      dark: std(0x2a1c12, null, 0.75),
      mahog: std(0x4a1c10, null, 0.35),
      felt: std(0x1a4a2a, null, 1),
      brick: std(0xffffff, brickTex(), 0.95),
      stack: std(0xffffff, stackTex(), 0.6, { metalness: 0.4 }),
      crown: new THREE.MeshStandardMaterial({ map: crownTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }),
      rope: std(0x8a7a5a, null, 0.95),
      canvas: std(0xcfc6b0, null, 0.95),
      gold: std(0xc8a040, null, 0.3, { metalness: 0.9 }),
      red: std(0x7a1a14, null, 0.8),
      pine: std(0xffffff, paintTex('150,120,84'), 0.85),
      glass: new THREE.MeshStandardMaterial({ color: 0x0e1614, roughness: 0.08, metalness: 0.7 }),
    };

    // ---------- the outline of the main deck: straight sides, a stern square across, the bow drawn to a point ----------
    const PTS = [new V2(X0, Z1), new V2(XB, Z1)], NB = 14, bowAt = (s) => [XB + (BOW - XB) * s, (ZC - Z0) * (1 - s * s)];
    for (let i = 1; i <= NB; i++) { const [x, w] = bowAt(Math.sin((i / NB) * PI / 2)); PTS.push(new V2(x, ZC + w)); }
    for (let i = NB - 1; i >= 0; i--) { const [x, w] = bowAt(Math.sin((i / NB) * PI / 2)); PTS.push(new V2(x, ZC - w)); }
    PTS.push(new V2(X0, Z0));
    B.outline = PTS;
    // the nearest point on the rail (not the stern: the wheel is there) and the way out over the side from it
    B.rail = (x, z) => {
      let best = null, bd = 1e9;
      for (let i = 0; i < PTS.length - 1; i++) {
        const a = PTS[i], b = PTS[i + 1], ex = b.x - a.x, ez = b.y - a.y, L = ex * ex + ez * ez, t = clamp(((x - a.x) * ex + (z - a.y) * ez) / L, 0, 1);
        const px = a.x + ex * t, pz = a.y + ez * t, d = (x - px) ** 2 + (z - pz) ** 2;
        if (d < bd) { const l = Math.sqrt(L); bd = d; best = { x: px, z: pz, nx: -ez / l, nz: ex / l, d: 0 }; }
      }
      best.d = Math.sqrt(bd); return best;
    };

    // ---------- the hull and the main deck ----------
    const hull = new THREE.Mesh(ribbon(PTS, -1.9, 0.12, 8, true), M.hull); hull.receiveShadow = true; root.add(hull);
    const shape = new THREE.Shape(PTS.map((p) => new V2(p.x, -p.y)));
    shape.holes.push(new THREE.Path([new V2(15, -7), new V2(53, -7), new V2(53, -17), new V2(15, -17)])); // the saloon has a carpet
    M.deck.map.repeat.set(1 / 1.6, 1 / 1.6);
    const deck = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-PI / 2), M.deck); deck.receiveShadow = true; root.add(deck);
    M.carpet.map.repeat.set(38 / 2.4, 10 / 2.4);
    mesh(root, new THREE.PlaneGeometry(38, 10).rotateX(-PI / 2), M.carpet, 34, 0.004, 12, 0, 0, 0, false);
    // the rail round it: white balusters between a varnished cap and a bottom board, a post every two metres
    mesh(root, ribbon(PTS, 0.12, 0.98, 2, true), M.spindle, 0, 0, 0, 0, 0, 0, true);
    for (let i = 0; i < PTS.length; i++) {
      const a = PTS[i], b = PTS[(i + 1) % PTS.length];
      beam(root, new V3(a.x, 1.02, a.y), new V3(b.x, 1.02, b.y), 0.1, 0.07, M.rail);
      beam(root, new V3(a.x, 0.17, a.y), new V3(b.x, 0.17, b.y), 0.06, 0.1, M.white, false);
    }
    let run = 0;
    for (let i = 0; i < PTS.length; i++) {
      const a = PTS[i], b = PTS[(i + 1) % PTS.length], L = a.distanceTo(b);
      for (let k = Math.ceil(run / 2) * 2; k < run + L; k += 2) { const t = (k - run) / L; box(root, 0.09, 0.96, 0.09, M.white, lerp(a.x, b.x, t), 0.6, lerp(a.y, b.y, t)); }
      run += L;
    }

    // ---------- the boiler deck over the guards: a smoked plank ceiling, white posts with scrollwork, gingerbread between ----------
    const RX0 = -0.2, RZ0 = 0.6, RZ1 = 23.4, RL = RX1 - RX0, RW = RZ1 - RZ0, RCX = (RX0 + RX1) / 2;
    M.ceil.map.repeat.set(RL / 1.6, RW / 1.6);
    mesh(root, new THREE.PlaneGeometry(RL, RW).rotateX(PI / 2), M.ceil, RCX, ROOF, ZC, 0, 0, 0, false);
    const topM = std(0xd8d0c0, deckTex(), 0.9); topM.map.repeat.set(RL / 1.6, RW / 1.6);
    mesh(root, new THREE.PlaneGeometry(RL, RW).rotateX(-PI / 2), topM, RCX, UPPER, ZC, 0, 0, 0, false);
    faceN(root, RCX, RZ0, 0, -1, RL / 2, ROOF, UPPER, M.white); faceN(root, RCX, RZ1, 0, 1, RL / 2, ROOF, UPPER, M.white);
    faceN(root, RX1, ZC, 1, 0, RW / 2, ROOF, UPPER, M.white); faceN(root, RX0, ZC, -1, 0, RW / 2, ROOF, UPPER, M.white);
    const CZ = [1.32, 22.68];
    for (let x = 1; x <= RX1; x += 4) for (const z of CZ) {
      cyl(root, 0.06, 0.075, ROOF - 0.2, M.white, x, 0.12 + (ROOF - 0.2) / 2, z, 8);
      box(root, 0.17, 0.16, 0.17, M.white, x, 0.2, z); box(root, 0.18, 0.1, 0.18, M.white, x, ROOF - 0.05, z);
      mesh(root, geo('bracket', () => new THREE.PlaneGeometry(1.6, 0.8)), M.bracket, x, ROOF - 0.4, z, 0, 0, 0, true);
    }
    for (const [z, nz] of [[CZ[0], -1], [CZ[1], 1]]) { const dx = nz, a = nz < 0 ? RX1 : RX0; face(root, a, z, nz < 0 ? RX0 : RX1, z, ROOF - 0.62, ROOF, M.trim, 16, 0, (a * dx - dx) / 16, true); }
    face(root, RX1 - 0.02, CZ[1], RX1 - 0.02, CZ[0], ROOF - 0.62, ROOF, M.trim, 16, 0, 0, true);

    // ---------- the cabins: staterooms along both guards, the grand saloon between them ----------
    const inSaloon = (c, r) => c >= 8 && c <= 26 && r >= 4 && r <= 8;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (tile(c, r) !== 'h') continue;
      for (const [dc, dr] of DIR4) {
        const nc = c + dc, nr = r + dr; if (solidT(nc, nr)) continue;
        const m = inSaloon(nc, nr) ? M.saloon : dr && (r === 3 || r === 9) ? M.cabin : dr ? M.jamb : M.board;
        faceN(root, c * S + dc, r * S + dr, dc, dr, 1, 0, ROOF, m, 8, 0, 1);
      }
    }
    M.board.map.repeat.set(4, 1); // (the walls run 8 m to a picture: a board-and-batten face repeats every 2 m)
    // the saloon's ceiling: white plaster and gilt, a rose over every chandelier
    M.ornate.map.repeat.set(38 / 7.5, 10 / 7.5); M.ornate.map.offset.set(-0.0333, -0.1667);
    mesh(root, new THREE.PlaneGeometry(38, 10).rotateX(PI / 2), M.ornate, 34, ROOF - 0.012, 12, 0, 0, 0, false);

    // ---------- every flame on board: hung on chains under the boiler deck, on the tables, on the bar ----------
    const addLantern = (x, y, z, kind, o = {}) => {
      const L = { pos: new V3(x, y, z), col: new THREE.Color(o.col || 0xffb060), base: o.base || 1.1, dist: o.dist || 10, k: 1, ph: rand(0, 100), gutter: Math.random() < 0.22, kind, size: o.size || 1, noLight: !!o.noLight, prio: o.prio || 0, glow: o.glow || 1 };
      if (kind === 'hang') {
        rod(root, new V3(x, o.top || ROOF, z), new V3(x, y + 0.2, z), 0.009, M.iron, 4);
        mesh(root, geo('lnCap', () => new THREE.ConeGeometry(0.11, 0.1, 8)), M.iron, x, y + 0.16, z, 0, 0, 0, false);
        cyl(root, 0.085, 0.085, 0.035, M.iron, x, y - 0.15, z, 8, false);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; box(root, 0.014, 0.3, 0.014, M.iron, x + Math.cos(a) * 0.075, y, z + Math.sin(a) * 0.075, 0, false); }
      } else if (kind === 'lamp') { // a brass oil lamp, its glass chimney glowing
        cyl(root, 0.045, 0.07, 0.07, M.brass, x, y - 0.13, z, 10, false); cyl(root, 0.05, 0.04, 0.05, M.brass, x, y - 0.07, z, 10, false);
      }
      lanterns.push(L); return L;
    };

    // ---------- the grand saloon: the bar, the player piano, the card tables and five chandeliers ----------
    const NN = scan('N');
    if (NN.length) {
      const x0 = Math.min(...NN.map((t) => t.x)) - 1, x1 = Math.max(...NN.map((t) => t.x)) + 1, zw = NN[0].z - 1, len = x1 - x0, cx = (x0 + x1) / 2;
      box(root, len - 0.4, 1.0, 0.42, M.mahog, cx, 0.5, zw + 0.21);                                     // the back bar
      box(root, len - 0.3, 0.05, 0.5, M.mahog, cx, 1.02, zw + 0.25, 0, false);
      for (const y of [1.55, 2.0]) box(root, len - 0.6, 0.04, 0.22, M.mahog, cx, y, zw + 0.11, 0, false);
      for (const sx of [x0 + 0.35, x1 - 0.35]) box(root, 0.12, 2.3, 0.2, M.mahog, sx, 1.15, zw + 0.1, 0, false);
      mesh(root, new THREE.PlaneGeometry(len - 1.0, 0.9), M.glass, cx, 1.78, zw + 0.012, 0, 0, 0, false);  // the mirror, gone black
      const bottleM = [0x2e4a22, 0x6a3a14, 0x2a1a10, 0x7a8a86].map((c) => std(c, null, 0.12, { metalness: 0.3, plain: true }));
      for (let i = 0; i < 34; i++) {
        const y = i < 12 ? 1.57 : i < 24 ? 2.02 : 1.05, z = i < 24 ? zw + 0.12 : zw + 0.3, h = rand(0.22, 0.3);
        cyl(root, 0.034, 0.036, h, pick(bottleM), x0 + 0.5 + rand(0, len - 1.0), y + h / 2, z, 7, false);
      }
      box(root, len - 0.9, 1.04, 0.5, M.mahog, cx - 0.25, 0.52, zw + 1.55);                              // the counter
      box(root, len - 0.6, 0.06, 0.74, M.mahog, cx - 0.2, 1.07, zw + 1.55);
      box(root, 0.5, 1.04, 1.12, M.mahog, x1 - 0.55, 0.52, zw + 1.0);                                    // its end, back to the wall
      rod(root, new V3(x0 + 0.3, 0.17, zw + 1.92), new V3(x1 - 0.85, 0.17, zw + 1.92), 0.025, M.brass, 8);
      for (let i = 0; i < 5; i++) cyl(root, 0.03, 0.026, 0.09, bottleM[3], cx - 2 + i * 0.9 + rand(-0.2, 0.2), 1.145, zw + 1.5 + rand(-0.15, 0.15), 8, false); // glasses left standing
      addLantern(cx - 1.4, 1.27, zw + 1.6, 'lamp', { col: 0xffa850, base: 0.8, dist: 7 });
    }
    // the player piano against the port wall: nobody at it, the keys going down by themselves
    let piano = null;
    const UU = scan('U')[0];
    if (UU) {
      const px = UU.x, pz = UU.z - 1;
      box(root, 1.58, 1.34, 0.6, M.mahog, px, 0.67, pz + 0.3); box(root, 1.64, 0.05, 0.66, M.mahog, px, 1.365, pz + 0.33, 0, false);
      box(root, 1.5, 0.09, 0.34, M.mahog, px, 0.72, pz + 0.77); box(root, 1.36, 0.022, 0.2, std(0xe8e0c8, null, 0.4, { plain: true }), px, 0.776, pz + 0.82, 0, false);
      for (let i = 0; i < 26; i++) if (![2, 6].includes(i % 7)) box(root, 0.016, 0.024, 0.11, M.dark, px - 0.66 + i * 0.052 + 0.026, 0.797, pz + 0.77, 0, false);
      for (const s of [-1, 1]) cyl(root, 0.04, 0.05, 0.68, M.mahog, px + s * 0.7, 0.34, pz + 0.86, 8);
      const rollM = new THREE.MeshBasicMaterial({ map: rollTex(), color: 0x9a8c72 });
      mesh(root, geo('roll', () => new THREE.PlaneGeometry(0.9, 0.34)), rollM, px, 1.1, pz + 0.603, 0, 0, 0, false);
      cyl(root, 0.19, 0.19, 0.05, M.mahog, px, 0.5, pz + 1.4, 14); cyl(root, 0.03, 0.04, 0.48, M.dark, px, 0.25, pz + 1.4, 6);
      const keys = [];
      const keyM = std(0xf0e8d0, null, 0.4, { plain: true });
      for (let i = 0; i < 12; i++) { const k = box(live, 0.046, 0.024, 0.2, keyM, px - 0.6 + i * 0.105, 0.79, pz + 0.82, 0, false); keys.push({ m: k, t: 0 }); }
      piano = { x: px, z: pz + 0.9, keys, rollM };
      addLantern(px + 0.6, 1.56, pz + 0.3, 'lamp', { col: 0xffb868, base: 0.6, dist: 6 });
    }
    // card tables, the game abandoned halfway: cards face down, chips, an overturned chair or two
    const cardB = std(0xffffff, SS.tex(32, 48, (x, w, h) => { x.fillStyle = '#f0e8dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a1010'; x.fillRect(3, 3, w - 6, h - 6); x.strokeStyle = '#f0e8dc'; for (let i = -h; i < w + h; i += 5) { x.beginPath(); x.moveTo(i, 3); x.lineTo(i + h, h); x.stroke(); } }), 0.6, { plain: true });
    const cardF = std(0xffffff, SS.tex(32, 48, (x, w, h) => { x.fillStyle = '#f0e8dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#101010'; x.beginPath(); x.moveTo(w / 2, 12); x.bezierCurveTo(w / 2 + 14, 24, w / 2 + 6, 34, w / 2, 28); x.bezierCurveTo(w / 2 - 6, 34, w / 2 - 14, 24, w / 2, 12); x.fill(); x.fillRect(w / 2 - 1, 26, 2, 9); x.font = 'bold 9px Georgia'; x.fillText('A', 3, 10); }), 0.6, { plain: true });
    const chipM = [0x8a1010, 0xe8e0d0, 0x1a2a6a].map((c) => std(c, null, 0.4, { plain: true }));
    const chairM = std(0x2a1c12, null, 0.75);
    const chair = (cx, cz, ry, fallen) => {
      const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; root.add(g);
      const p = new THREE.Group(); g.add(p); if (fallen) { p.rotation.x = -PI / 2; p.position.y = 0.2; }
      box(p, 0.42, 0.04, 0.42, chairM, 0, 0.46, 0);
      for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) cyl(p, 0.018, 0.022, 0.46, chairM, lx, 0.23, lz, 6);
      for (const lx of [-0.17, 0.17]) cyl(p, 0.016, 0.018, 0.5, chairM, lx, 0.72, -0.19, 6);
      box(p, 0.38, 0.09, 0.03, chairM, 0, 0.93, -0.19); box(p, 0.34, 0.03, 0.02, chairM, 0, 0.7, -0.19);
      g.traverse((o) => { o.userData.noCollide = true; });
    };
    for (const t of scan('Y')) {
      const x = t.x, z = t.z;
      cyl(root, 0.74, 0.74, 0.06, M.mahog, x, 0.76, z, 22); cyl(root, 0.66, 0.66, 0.012, M.felt, x, 0.795, z, 22, false);
      cyl(root, 0.07, 0.1, 0.7, M.dark, x, 0.38, z, 8); for (const a of [0, PI / 2]) box(root, 0.9, 0.05, 0.09, M.dark, x, 0.04, z, a);
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + rand(-0.35, 0.35), cx = x + Math.cos(a) * 1.02, cz = z + Math.sin(a) * 1.02; chair(cx, cz, Math.atan2(-Math.cos(a), -Math.sin(a)), Math.random() < 0.22); }
      for (let i = 0; i < 7; i++) mesh(root, geo('card', () => new THREE.PlaneGeometry(0.07, 0.1).rotateX(-PI / 2)), Math.random() < 0.3 ? cardF : cardB, x + rand(-0.45, 0.45), 0.803 + i * 0.0007, z + rand(-0.45, 0.45), 0, rand(0, TAU), 0, false);
      for (let i = 0; i < 3; i++) { const n = 2 + Math.floor(rand(0, 7)); cyl(root, 0.022, 0.022, 0.0045 * n, pick(chipM), x + rand(-0.4, 0.4), 0.8 + 0.00225 * n, z + rand(-0.4, 0.4), 10, false); }
      addLantern(x + rand(-0.2, 0.2), 0.96, z + rand(-0.2, 0.2), 'lamp', { col: 0xffa850, base: 0.55, dist: 5.5, size: 0.8 });
    }
    // five chandeliers down the middle, swaying a little with the boat
    const chands = [];
    for (const x of [19, 26.5, 34, 41.5, 49]) {
      const g = new THREE.Group(); g.position.set(x, ROOF - 0.015, ZC); live.add(g);
      const gm = new THREE.MeshBasicMaterial({ color: 0xffd8a0 });
      merged(g, (g) => {
      rod(g, new V3(0, 0, 0), new V3(0, -0.66, 0), 0.012, M.brass, 5);
      mesh(g, geo('chRing', () => new THREE.TorusGeometry(0.52, 0.022, 6, 28).rotateX(PI / 2)), M.brass, 0, -0.8, 0, 0, 0, 0, false);
      mesh(g, geo('chBowl', () => new THREE.SphereGeometry(0.17, 12, 6, 0, TAU, PI / 2, PI / 2)), M.brass, 0, -0.72, 0, 0, 0, 0, false);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU, ex = Math.cos(a) * 0.52, ez = Math.sin(a) * 0.52;
        rod(g, new V3(0, -0.74, 0), new V3(ex, -0.8, ez), 0.01, M.brass, 4);
        mesh(g, geo('chCup', () => new THREE.CylinderGeometry(0.05, 0.03, 0.05, 8)), M.brass, ex, -0.77, ez, 0, 0, 0, false);
        const gl = mesh(g, geo('chGlobe', () => new THREE.SphereGeometry(0.055, 10, 8)), gm, ex, -0.69, ez, 0, 0, 0, false); gl.scale.y = 1.3;
        for (let k = 0; k < 2; k++) { const b = (i + k / 2) / 6 * TAU + 0.26; mesh(g, geo('chDrop', () => new THREE.ConeGeometry(0.018, 0.08, 5).rotateX(PI)), M.glass, Math.cos(b) * 0.5, -0.87, Math.sin(b) * 0.5, 0, 0, 0, false); }
      }
      });
      const L = addLantern(x, ROOF - 0.72, ZC, 'chand', { col: 0xffc880, base: 1.35, dist: 11, glow: 1.6 });
      chands.push({ g, gm, L, ph: rand(0, TAU) });
    }

    // ---------- the engine room: two long-stroke engines, their pitman arms running aft to the cranks on the wheel shaft ----------
    const AXY = 1.55, steel = std(0xb0b4b8, null, 0.25, { metalness: 0.9 }), eng = [];
    for (const [z, ph] of [[2, 0], [22, PI / 2]]) {
      box(root, 7.8, 0.5, 1.2, M.dark, 6.9, 0.25, z);                                                     // the timber bed
      for (const dy of [-0.24, 0.24]) box(root, 4.7, 0.08, 0.14, M.iron, 6.2, AXY + dy, z);               // the crosshead guides
      for (const gx of [3.9, 8.45]) box(root, 0.16, AXY + 0.3 - 0.5, 0.3, M.iron, gx, (0.5 + AXY + 0.3) / 2, z);
      mesh(root, geo('engCyl', () => new THREE.CylinderGeometry(0.42, 0.42, 2.0, 18).rotateZ(PI / 2)), M.iron, 9.4, AXY, z);
      for (const hx of [8.42, 10.38]) mesh(root, geo('engHead', () => new THREE.CylinderGeometry(0.5, 0.5, 0.08, 18).rotateZ(PI / 2)), M.iron, hx, AXY, z, 0, 0, 0, false);
      box(root, 1.8, AXY - 0.9, 0.7, M.iron, 9.4, 0.5 + (AXY - 0.9) / 2, z);
      box(root, 1.5, 0.36, 0.46, M.iron, 9.4, AXY + 0.58, z);                                             // the steam chest
      // live steam from the boilers: a lagged pipe up to the ceiling, aft along the guard and down into the chest
      const zb = z < ZC ? 8.25 : 15.75, path = [[9.4, AXY + 0.74, z], [9.4, 3.06, z], [56.2, 3.06, z], [56.2, 3.06, zb], [57.4, 2.98, zb]];
      for (let i = 1; i < path.length; i++) { rod(root, new V3(...path[i - 1]), new V3(...path[i]), 0.1, M.canvas, 8, false); if (i < path.length - 1) ball(root, 0.13, M.canvas, ...path[i], 8).castShadow = false; }
      for (let x = 14; x < 56; x += 6) mesh(root, geo('flange', () => new THREE.CylinderGeometry(0.14, 0.14, 0.05, 10).rotateZ(PI / 2)), M.iron, x, 3.06, z, 0, 0, 0, false);
      const xh = new THREE.Group(); live.add(xh);
      box(xh, 0.34, 0.36, 0.32, M.iron, 0, 0, 0, 0, false);
      mesh(xh, geo('pRod', () => new THREE.CylinderGeometry(0.045, 0.045, 4.3, 8).rotateZ(PI / 2).translate(2.15, 0, 0)), steel, 0, 0, 0, 0, 0, 0, false);
      const pit = mesh(live, geo('unit', () => new THREE.BoxGeometry(1, 1, 1)), M.wood, 0, 0, 0, 0, 0, 0, true);
      eng.push({ z, ph, xh, pit, n: null });
    }
    // the wheel: red spokes on five flanges, sixteen buckets, the cranks on the shaft ends; cylinder timbers carry it off the stern
    const wheel = new THREE.Group(); wheel.position.set(WX, WY, ZC); live.add(wheel);
    {
      const wt = new THREE.Group(), wheelM = std(0x6a1612, null, 0.75), bucketM = std(0x3a2a1c, null, 0.9);
      mesh(wt, geo('shaft', () => new THREE.CylinderGeometry(0.2, 0.2, 21, 10).rotateX(PI / 2)), M.iron, 0, 0, 0);
      for (const fz of [-WZ, -WZ / 2, 0, WZ / 2, WZ]) {
        mesh(wt, geo('whub', () => new THREE.CylinderGeometry(0.45, 0.45, 0.32, 14).rotateX(PI / 2)), M.iron, 0, 0, fz);
        for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; box(wt, 0.1, WR - 0.3, 0.12, wheelM, Math.cos(a) * (WR / 2), Math.sin(a) * (WR / 2), fz).rotation.z = a - PI / 2; }
        for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU, rr = WR - 0.45; box(wt, 2 * rr * Math.sin(PI / 16) + 0.06, 0.1, 0.1, wheelM, Math.cos(a) * rr * Math.cos(PI / 16), Math.sin(a) * rr * Math.cos(PI / 16), fz).rotation.z = a + PI / 2; }
      }
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; box(wt, 0.08, 0.95, 2 * WZ + 0.4, bucketM, Math.cos(a) * (WR - 0.48), Math.sin(a) * (WR - 0.48), 0).rotation.z = a - PI / 2; }
      for (const [cz, ca] of [[2 - ZC, 0], [22 - ZC, PI / 2]]) { // the cranks: port on the dead line, starboard a quarter turn on
        const arm = box(wt, RC + 0.4, 0.34, 0.16, M.iron, Math.cos(ca) * RC / 2, Math.sin(ca) * RC / 2, cz + (cz < 0 ? 0.25 : -0.25)); arm.rotation.z = ca;
        mesh(wt, geo('cpin', () => new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8).rotateX(PI / 2)), steel, Math.cos(ca) * RC, Math.sin(ca) * RC, cz);
      }
      SS.mergeStatic(wt, wheel);
    }
    for (const z of [2.6, 21.4]) {
      box(root, 7.6, 0.5, 0.5, M.dark, -2.1, -0.05, z);                                                  // the cylinder timber, out past the stern
      box(root, 0.5, WY - 0.45, 0.5, M.dark, WX, 0.2 + (WY - 0.45) / 2, z);
      box(root, 0.74, 0.52, 0.62, M.iron, WX, WY, z);                                                      // the bearing the shaft turns in
      beam(root, new V3(WX + 2.3, 0.2, z), new V3(WX + 0.3, WY - 0.3, z), 0.24, 0.24, M.dark);
    }

    // ---------- the boiler room: four boilers on a brick setting, their fire doors glowing toward the bow ----------
    const JJ = scan('j'), fire = {};
    if (JJ.length) {
      const x0 = Math.min(...JJ.map((t) => t.x)) - 1, x1 = Math.max(...JJ.map((t) => t.x)) + 1, z0 = Math.min(...JJ.map((t) => t.z)) - 1, z1 = Math.max(...JJ.map((t) => t.z)) + 1;
      const bx = (x0 + x1) / 2, bz = (z0 + z1) / 2, bw = x1 - x0, bd = z1 - z0;
      M.brick.map.repeat.set(bw / 2, 0.8);
      box(root, bw, 1.25, bd, M.brick, bx, 0.625, bz); // the brick setting the fires burn in, waist high; the boilers lie on it
      const shellZ = [0, 1, 2, 3].map((i) => z0 + (bd * (i + 0.5)) / 4);
      for (const z of shellZ) {
        mesh(root, geo('shell', () => new THREE.CylinderGeometry(0.95, 0.95, bw - 0.6, 20).rotateZ(PI / 2)), M.boiler, bx - 0.25, 2.05, z);
        for (const dx of [-1.8, 0, 1.8]) mesh(root, geo('shellBand', () => new THREE.CylinderGeometry(0.975, 0.975, 0.08, 20).rotateZ(PI / 2)), M.iron, bx - 0.25 + dx, 2.05, z, 0, 0, 0, false);
        // its round head toward the bow: a riveted rim, a ring of stays, the manhole plate, the water glass
        mesh(root, geo('shellRim', () => new THREE.TorusGeometry(0.91, 0.045, 6, 28).rotateY(PI / 2)), M.iron, x1 - 0.55, 2.05, z, 0, 0, 0, false);
        mesh(root, geo('shellStay', () => new THREE.TorusGeometry(0.5, 0.025, 5, 22).rotateY(PI / 2)), M.iron, x1 - 0.55, 2.05, z, 0, 0, 0, false);
        box(root, 0.06, 0.3, 0.44, M.iron, x1 - 0.53, 2.42, z, 0, false);
        cyl(root, 0.022, 0.022, 0.5, M.brass, x1 - 0.48, 1.62, z + 0.6, 8, false);
        for (const y of [1.4, 1.86]) cyl(root, 0.035, 0.035, 0.04, M.brass, x1 - 0.48, y, z + 0.6, 8, false);
      }
      mesh(root, geo('sdrum', () => new THREE.CylinderGeometry(0.34, 0.34, bd - 0.4, 14).rotateX(PI / 2)), M.boiler, x0 + 0.45, 2.93, bz, 0, 0, 0, false);
      for (const z of [bz - 2, bz + 2]) cyl(root, 0.07, 0.09, 0.3, M.brass, x0 + 0.45, 3.15, z, 8, false); // the safety valves
      fire.m = new THREE.MeshStandardMaterial({ color: 0x6a6662, map: furnaceTex(false), emissive: 0xffffff, emissiveMap: furnaceTex(true), emissiveIntensity: 1.4, roughness: 0.85, metalness: 0.2 });
      for (const z of shellZ.slice(1, 3)) mesh(root, geo('fireDoor', () => new THREE.PlaneGeometry(1.4, 0.7).rotateY(PI / 2)), fire.m, x1 + 0.012, 0.58, z, 0, 0, 0, false);
      fire.glow = mesh(live, geo('fireGlow', () => new THREE.PlaneGeometry(4.5, 6).rotateX(-PI / 2)), new THREE.MeshBasicMaterial({ map: glowT, color: 0xff5a10, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }), x1 + 1.7, 0.014, bz, 0, 0, 0, false);
      fire.light = new THREE.PointLight(0xff7a30, 1.4, 11, 1.6); fire.light.position.set(x1 + 1.2, 0.8, bz); sc.add(fire.light);
      fire.at = { x: x1 + 0.5, y: 0.6, z: bz };
    }
    // the chimneys: up through the boiler deck, feathered crowns, a gilt bell hung between them on the spreader bar
    M.stack.map.repeat.set(3, 8);
    for (const z of STACK_Z) {
      mesh(root, geo('stack', () => new THREE.CylinderGeometry(0.55, 0.6, STACK_TOP - 2.9, 18, 1, true)), M.stack, STACK_X, (STACK_TOP + 2.9) / 2, z, 0, 0, 0, true);
      for (let y = 6; y < STACK_TOP - 1; y += 4) mesh(root, geo('stackBand', () => new THREE.CylinderGeometry(0.62, 0.62, 0.12, 18)), M.iron, STACK_X, y, z, 0, 0, 0, false);
      mesh(root, geo('crown', () => new THREE.CylinderGeometry(1.05, 0.58, 1.5, 18, 1, true)), M.crown, STACK_X, STACK_TOP + 0.6, z, 0, 0, 0, true);
      for (const [gx, gz] of [[3.6, 0], [-3.2, 0], [0, z < ZC ? -4.2 : 4.2]]) rod(root, new V3(STACK_X, 14, z), new V3(STACK_X + gx, UPPER + 0.1, z + gz), 0.018, M.iron, 4);
    }
    rod(root, new V3(STACK_X, 16.8, STACK_Z[0]), new V3(STACK_X, 16.8, STACK_Z[1]), 0.05, M.iron, 6);
    const emblem = SS.tex(128, 128, (x, s) => { x.clearRect(0, 0, s, s); const g = x.createLinearGradient(0, 20, 0, 110); g.addColorStop(0, '#ffe8a0'); g.addColorStop(0.5, '#c8962e'); g.addColorStop(1, '#6a4a14'); x.fillStyle = g; x.beginPath(); x.moveTo(64, 14); x.quadraticCurveTo(40, 16, 38, 48); x.quadraticCurveTo(36, 86, 18, 100); x.lineTo(110, 100); x.quadraticCurveTo(92, 86, 90, 48); x.quadraticCurveTo(88, 16, 64, 14); x.fill(); x.beginPath(); x.arc(64, 108, 9, 0, 7); x.fill(); x.fillRect(60, 2, 8, 14); x.strokeStyle = '#4a3010'; x.lineWidth = 2; x.beginPath(); x.moveTo(24, 92); x.lineTo(104, 92); x.stroke(); });
    mesh(root, geo('emblem', () => new THREE.PlaneGeometry(1.9, 1.9).rotateY(PI / 2)), new THREE.MeshStandardMaterial({ map: emblem, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.3, metalness: 0.8 }), STACK_X, 15.7, ZC, 0, 0, 0, true);

    // ---------- freight: cordwood for the fires, coffins going downriver, barrels ----------
    const logs = [];
    for (const t of scan('X')) for (let ly = 0; ly < 6; ly++) for (const lz of [-0.5, 0.5]) for (let i = 0; i < 9; i++) {
      const m4 = new THREE.Matrix4().compose(new V3(t.x - 0.84 + i * 0.21 + (ly % 2) * 0.05, 0.1 + ly * 0.19, t.z + lz + rand(-0.05, 0.05)), new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, rand(0, TAU), 0)), new V3(rand(0.85, 1.1), 1, rand(0.85, 1.1)));
      logs.push(m4);
    }
    const logIM = game.instanced(geo('log', () => new THREE.CylinderGeometry(0.1, 0.1, 0.95, 7)), std(0x5a4632, null, 0.9), logs, true); if (logIM) logIM.userData.noCollide = true; // (a stack fills its tile)
    const coffinGeo = geo('coffin', () => { const s = new THREE.Shape([new V2(1.0, 0.2), new V2(0.45, 0.3), new V2(-1.0, 0.16), new V2(-1.0, -0.16), new V2(0.45, -0.3), new V2(1.0, -0.2)]); return new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }).rotateX(-PI / 2); });
    const coffinIn = geo('coffinIn', () => new THREE.ShapeGeometry(new THREE.Shape([new V2(0.9, 0.16), new V2(0.42, 0.25), new V2(-0.9, 0.12), new V2(-0.9, -0.12), new V2(0.42, -0.25), new V2(0.9, -0.16)])).rotateX(-PI / 2));
    const coffin = (x, y, z, ry, open) => {
      mesh(root, coffinGeo, M.pine, x, y, z, 0, ry, 0, true);
      const lid = mesh(root, coffinGeo, M.pine, x, y + 0.4, z, 0, ry, 0, true); lid.scale.set(1.02, 0.12, 1.02);
      if (open) { lid.position.x += Math.sin(ry) * 0.32; lid.position.z += Math.cos(ry) * 0.32; lid.rotation.y += 0.35; lid.rotation.z = 0.1; mesh(root, coffinIn, M.dark, x, y + 0.403, z, 0, ry, 0, false); } // (shoved aside: nobody inside)
    };
    for (const t of scan('C')) { coffin(t.x, 0, t.z - 0.42, 0, false); coffin(t.x, 0, t.z + 0.42, PI, Math.random() < 0.3); coffin(t.x + rand(-0.15, 0.15), 0.45, t.z + rand(-0.1, 0.1), rand(-0.2, 0.2) + (Math.random() < 0.5 ? PI : 0), Math.random() < 0.4); }
    const barrelGeo = geo('barrel', () => new THREE.LatheGeometry([0, 0.42, 0.84].map((y, i) => new V2(i === 1 ? 0.31 : 0.26, y)).concat([new V2(0, 0.84)]).reverse().concat([new V2(0, 0)]).reverse(), 12));
    for (const t of scan('E')) {
      mesh(root, barrelGeo, M.wood, t.x - 0.35, 0, t.z - 0.3, 0, rand(0, TAU), 0, true); mesh(root, barrelGeo, M.wood, t.x + 0.38, 0, t.z - 0.2, 0, rand(0, TAU), 0, true);
      mesh(root, barrelGeo, M.wood, t.x + 0.45, 0.3, t.z + 0.45, 0, 0, PI / 2, true);
      for (const [hx, hz] of [[-0.35, -0.3], [0.38, -0.2]]) for (const hy of [0.12, 0.72]) mesh(root, geo('hoop', () => new THREE.TorusGeometry(0.285, 0.014, 4, 16).rotateX(PI / 2)), M.iron, t.x + hx, hy, t.z + hz, 0, 0, 0, false);
    }

    // ---------- the bow: the bell, the derrick with the landing stage swung up, the capstan, the jackstaff ----------
    const bronze = std(0x8a6a2a, null, 0.32, { metalness: 0.85, side: THREE.DoubleSide });
    let bell = null;
    const VV = scan('V')[0];
    if (VV) {
      const bx = VV.x, bz = VV.z;
      for (const s of [-1, 1]) { box(root, 0.11, 2.05, 0.11, M.white, bx, 1.02, bz + s * 0.32); beam(root, new V3(bx - 0.5, 0.06, bz + s * 0.32), new V3(bx - 0.04, 1.25, bz + s * 0.32), 0.07, 0.07, M.white); }
      box(root, 0.16, 0.14, 0.8, M.white, bx, 2.1, bz); box(root, 0.62, 0.06, 0.86, M.dark, bx - 0.15, 0.03, bz, 0, false);
      const piv = new THREE.Group(); piv.position.set(bx, 2.0, bz); live.add(piv);
      merged(piv, (t) => {
        const prof = [[0.02, 0], [0.09, -0.02], [0.12, -0.07], [0.13, -0.16], [0.15, -0.27], [0.19, -0.36], [0.24, -0.42], [0.25, -0.44]].map(([r, y]) => new V2(r, y));
        mesh(t, geo('bell', () => new THREE.LatheGeometry(prof, 20)), bronze, 0, -0.03, 0);
        rod(t, new V3(0, -0.05, 0), new V3(0, -0.36, 0), 0.012, M.iron); ball(t, 0.045, M.iron, 0, -0.38, 0, 8);
        box(t, 0.5, 0.05, 0.05, M.iron, 0.26, 0.03, 0, 0, false); rod(t, new V3(0.5, 0.03, 0), new V3(0.5, -1.1, 0), 0.011, M.rope);
      });
      bell = { piv, a: 0, v: 0, pos: new V3(bx, 1.7, bz), q: [] };
    }
    const AA = scan('A')[0];
    if (AA) {
      const mx = AA.x, mz = AA.z, top = 11.5;
      cyl(root, 0.12, 0.17, top, M.wood, mx, top / 2, mz, 10); ball(root, 0.16, M.gold, mx, top + 0.1, mz, 10); cyl(root, 0.3, 0.34, 0.3, M.iron, mx, 0.15, mz, 10);
      const tip = new V3(84.5, 9.5, mz);
      beam(root, new V3(mx + 0.15, 7.0, mz), tip, 0.2, 0.2, M.wood); rod(root, new V3(mx, top - 0.25, mz), tip, 0.022, M.rope, 4);
      for (const s of [-1, 1]) rod(root, new V3(mx, top - 0.4, mz), new V3(mx - 6, UPPER + 0.2, mz + s * 7), 0.018, M.rope, 4); // its shrouds, back to the boiler deck
      // the landing stage: a long gangway hung off the bow, its foot on the deck by the mast
      const sa = (25 * PI) / 180, SL = 12, foot = new V3(mx + 0.6, 0.3, mz), end = new V3(foot.x + Math.cos(sa) * SL, foot.y + Math.sin(sa) * SL, mz);
      const st = new THREE.Group(); st.position.copy(foot); st.rotation.z = sa; root.add(st);
      box(st, SL, 0.1, 1.7, M.pine, SL / 2, 0, 0);
      for (const s of [-1, 1]) {
        box(st, SL, 0.24, 0.08, M.white, SL / 2, 0.1, s * 0.85); box(st, SL, 0.06, 0.07, M.rail, SL / 2, 0.95, s * 0.85, 0, false);
        for (let k = 0; k <= SL; k++) box(st, 0.05, 0.85, 0.05, M.white, k, 0.5, s * 0.85, 0, false);
        rod(root, tip, new V3(end.x - 0.4, end.y + 0.05, mz + s * 0.85), 0.018, M.rope, 4);
      }
      for (let k = 0.5; k < SL; k += 0.5) box(st, 0.05, 0.03, 1.6, M.dark, k, 0.065, 0, 0, false);
      addLantern(mx + 0.42, 3.0, mz, 'hang', { top: 3.4, base: 1.2, dist: 11 }); box(root, 0.5, 0.05, 0.05, M.iron, mx + 0.22, 3.4, mz, 0, false);
    }
    const KK = scan('K')[0];
    if (KK) {
      const cx = KK.x, cz = KK.z;
      cyl(root, 0.5, 0.56, 0.14, M.iron, cx, 0.07, cz, 16); cyl(root, 0.3, 0.36, 0.62, M.wood, cx, 0.45, cz, 12); cyl(root, 0.42, 0.4, 0.16, M.iron, cx, 0.84, cz, 16);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; box(root, 0.08, 0.6, 0.06, M.iron, cx + Math.cos(a) * 0.33, 0.45, cz + Math.sin(a) * 0.33, -a, false); }
      for (const y of [0.3, 0.42]) mesh(root, geo('hawser', () => new THREE.TorusGeometry(0.37, 0.045, 6, 20).rotateX(PI / 2)), M.rope, cx, y, cz, 0, 0, 0, false);
    }
    cyl(root, 0.04, 0.065, 6.6, M.white, 79.05, 3.3, ZC, 8); ball(root, 0.08, M.gold, 79.05, 6.66, ZC, 8);
    box(root, 0.36, 0.04, 0.04, M.iron, 79.2, 6.3, ZC, 0, false); addLantern(79.36, 6.05, ZC, 'hang', { top: 6.3, base: 1.0, dist: 12, prio: -4 });
    // pennants: one off the jackstaff, a big one off the flagstaff at the stern, both streaming aft in the wind of the boat's going
    const flags = [], flagM = new THREE.MeshStandardMaterial({ map: pennantTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
    const flag = (x, y, z, w, h) => {
      const g = new THREE.PlaneGeometry(w, h, 12, 1).translate(w / 2, 0, 0), m = new THREE.Mesh(g, flagM); m.position.set(x, y, z); m.rotation.y = PI; m.userData.noCollide = true; live.add(m);
      flags.push({ g, w, base: g.attributes.position.array.slice(), ph: rand(0, 9) }); return m;
    };
    flag(79.0, 6.45, ZC, 1.6, 0.42);
    cyl(root, 0.05, 0.07, 5.2, M.white, -0.05, UPPER + 2.6, ZC, 8); ball(root, 0.09, M.gold, -0.05, UPPER + 5.24, ZC, 8);
    flag(-0.12, UPPER + 4.6, ZC, 2.6, 0.9);

    // ---------- up top: the boiler deck and its cabin, the hurricane roof, the skylights, the texas and the pilothouse ----------
    const railLoop = (x0, z0, x1, z1, y, h) => {
      const P = [new V2(x0, z0), new V2(x1, z0), new V2(x1, z1), new V2(x0, z1)];
      mesh(root, ribbon(P, y, y + h, 2, true), M.spindle, 0, 0, 0, 0, 0, 0, false);
      for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; beam(root, new V3(a.x, y + h + 0.03, a.y), new V3(b.x, y + h + 0.03, b.y), 0.09, 0.06, M.rail, false); }
    };
    railLoop(RX0 + 0.12, RZ0 + 0.12, RX1 - 0.12, RZ1 - 0.12, UPPER, 0.85);
    const winM = std(0xffffff, windowsTex(false), 0.8, { emissive: 0xffffff, emissiveMap: windowsTex(true), emissiveIntensity: 0.85 });
    const CY = 6.26, cabinBox = (x0, x1, z0, z1, y0, y1, m, uLen) => {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      faceN(root, cx, z0, 0, -1, (x1 - x0) / 2, y0, y1, m, uLen); faceN(root, cx, z1, 0, 1, (x1 - x0) / 2, y0, y1, m, uLen);
      faceN(root, x0, cz, -1, 0, (z1 - z0) / 2, y0, y1, m, uLen); faceN(root, x1, cz, 1, 0, (z1 - z0) / 2, y0, y1, m, uLen);
    };
    cabinBox(8, 56, 4.5, 19.5, UPPER, CY, winM, 8);
    for (let x = 8; x <= 56; x += 4) for (const z of [3.7, 20.3]) { cyl(root, 0.05, 0.06, CY - UPPER, M.white, x, (UPPER + CY) / 2, z, 8, false); mesh(root, geo('bracket', () => new THREE.PlaneGeometry(1.6, 0.8)), M.bracket, x, CY - 0.4, z, 0, 0, 0, false); }
    box(root, 52, 0.2, 17, M.white, 32, CY + 0.1, ZC);                                                     // the hurricane roof
    for (const [z, nz] of [[3.5, -1], [20.5, 1]]) faceN(root, 32, z + nz * 0.01, 0, nz, 26, CY - 0.5, CY, M.trim, 16);
    railLoop(6.15, 3.6, 57.85, 20.4, CY + 0.2, 0.7);
    cabinBox(12, 52, 9.5, 14.5, CY + 0.2, CY + 0.9, winM, 4); box(root, 40.6, 0.1, 5.6, M.white, 32, CY + 0.95, ZC, 0, false); // the skylights down the middle
    const TY = CY + 0.2, TY1 = TY + 2.2;                                                                    // the texas: the officers' cabins
    cabinBox(30, 47, 8, 16, TY, TY1, winM, 8); box(root, 17.6, 0.16, 8.6, M.white, 38.5, TY1 + 0.08, ZC); railLoop(30.1, 8.1, 46.9, 15.9, TY1 + 0.16, 0.6);
    // the pilothouse: glass all round, the big wheel half sunk in the floor, a lamp left burning
    const PY = TY1 + 0.16, PY1 = PY + 2.4, phx = 44, pglass = new THREE.MeshStandardMaterial({ color: 0x1a2622, roughness: 0.06, metalness: 0.6, transparent: true, opacity: 0.55 });
    box(root, 5.0, 1.0, 5.0, M.white, phx, PY + 0.5, ZC);
    for (const [cx, cz, ry] of [[phx + 2.5, ZC, PI / 2], [phx - 2.5, ZC, -PI / 2], [phx, ZC + 2.5, 0], [phx, ZC - 2.5, PI]]) mesh(root, geo('pGlass', () => new THREE.PlaneGeometry(5, 1.15)), pglass, cx, PY + 1.6, cz, 0, ry, 0, false);
    for (const [cx, cz] of [[-2.45, -2.45], [2.45, -2.45], [-2.45, 2.45], [2.45, 2.45]]) box(root, 0.12, 1.45, 0.12, M.white, phx + cx, PY + 1.72, ZC + cz, 0, false);
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { box(root, 0.05, 1.15, 0.05, M.white, phx + i, PY + 1.6, ZC + s * 2.48, 0, false); box(root, 0.05, 1.15, 0.05, M.white, phx + s * 2.48, PY + 1.6, ZC + i, 0, false); }
    box(root, 5.0, 0.28, 5.0, M.white, phx, PY + 2.3, ZC); box(root, 5.9, 0.14, 5.9, M.white, phx, PY1 + 0.07, ZC);
    for (const [cz, nz] of [[ZC - 2.95, -1], [ZC + 2.95, 1]]) faceN(root, phx, cz + nz * 0.01, 0, nz, 2.95, PY1 - 0.42, PY1, M.trim, 4);
    for (const [cx, nx] of [[phx - 2.95, -1], [phx + 2.95, 1]]) faceN(root, cx + nx * 0.01, ZC, nx, 0, 2.95, PY1 - 0.42, PY1, M.trim, 4);
    ball(root, 0.2, M.gold, phx, PY1 + 0.45, ZC, 10); cyl(root, 0.05, 0.08, 0.3, M.gold, phx, PY1 + 0.22, ZC, 8);
    merged(root, (t) => { // the pilot's wheel, taller than a man, its lower half down through the floor
      const wx = phx - 1.0, wy = PY + 0.35;
      mesh(t, geo('pWheel', () => new THREE.TorusGeometry(1.05, 0.05, 6, 30).rotateY(PI / 2)), M.mahog, wx, wy, ZC);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, ca = Math.cos(a), sa = Math.sin(a); rod(t, new V3(wx, wy, ZC), new V3(wx, wy + sa * 1.35, ZC + ca * 1.35), 0.03, M.mahog, 6); }
      cyl(t, 0.16, 0.16, 0.2, M.brass, wx, wy, ZC, 12).rotation.z = PI / 2;
    });
    addLantern(phx + 1.4, PY + 1.25, ZC, 'globe', { col: 0xffb868, noLight: true, size: 1.2, glow: 0.8 });
    // the name board across the front of the boiler deck
    const nt = nameTex('THE MOURNING BELLE', 'BAYOU MAIL PACKET');
    mesh(root, new THREE.PlaneGeometry(9, 1.4).rotateY(PI / 2), std(0xffffff, nt, 0.5, { emissive: 0x4a3214, emissiveMap: nt }), RX1 - 0.02, UPPER + 0.72, ZC, 0, 0, 0, false);
    for (const s of [-1, 1]) box(root, 0.1, 1.5, 0.1, M.white, RX1 - 0.12, UPPER + 0.75, ZC + s * 4.3, 0, false);
    // the running lights on the front corners of the boiler deck: red to port, green to starboard
    for (const [z, col] of [[RZ0 + 0.2, 0xff2a1a], [RZ1 - 0.2, 0x2aff5a]]) { box(root, 0.3, 0.42, 0.06, M.dark, RX1 - 0.25, UPPER + 0.62, z + (z < ZC ? 0.12 : -0.12), 0, false); addLantern(RX1 - 0.12, UPPER + 0.62, z, 'run', { col, noLight: true, glow: 1.4, size: 0.9 }); }

    // ---------- the searchlight on the pilothouse roof, sweeping the banks ----------
    const SLP = new V3(phx, PY1 + 0.75, ZC);
    box(root, 0.5, 0.06, 0.5, M.iron, SLP.x, PY1 + 0.17, ZC, 0, false); cyl(root, 0.05, 0.07, 0.42, M.iron, SLP.x, PY1 + 0.4, ZC, 8, false);
    const slHead = new THREE.Group(); slHead.position.copy(SLP); live.add(slHead);
    merged(slHead, (t) => {
      mesh(t, geo('slDrum', () => new THREE.CylinderGeometry(0.27, 0.32, 0.6, 14).rotateZ(PI / 2)), M.iron, -0.02, 0, 0, 0, 0, 0, false);
      mesh(t, geo('slLens', () => new THREE.CircleGeometry(0.25, 16).rotateY(PI / 2)), new THREE.MeshBasicMaterial({ color: 0xf4f8ff }), 0.29, 0, 0, 0, 0, 0, false);
    });
    const spot = new THREE.SpotLight(0xe8f0ff, 3.2, 150, 0.11, 0.4, 1.2); spot.position.copy(SLP); sc.add(spot, spot.target);
    const beamM = new THREE.MeshBasicMaterial({ map: beamTex(), color: 0xb8c8e8, transparent: true, opacity: 0.085, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const cone = new THREE.Mesh(geo('slBeam', () => new THREE.ConeGeometry(6.6, 60, 24, 1, true).translate(0, -30, 0)), beamM); cone.position.copy(SLP); cone.renderOrder = 5; cone.userData.noCollide = true; sc.add(cone);
    const lens = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xe8f0ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); lens.scale.setScalar(2.6); sc.add(lens);
    const slDir = new V3(1, 0, 0);

    // ---------- the paid ways through: picket gates across the guards, the saloon's double doors ----------
    const doorMesh = {}, glassM = std(0xffffff, glassTex(), 0.25, { emissive: 0xffb870, emissiveIntensity: 0.12 });
    for (const d of game.doors) {
      const alongX = solidT(d.c - 1, d.r) || solidT(d.c + 1, d.r), saloonDoor = inSaloon(d.c - 1, d.r) || inSaloon(d.c + 1, d.r);
      const g = new THREE.Group(); g.position.set(d.c * S, 0, d.r * S); g.rotation.y = alongX ? 0 : PI / 2; live.add(g);
      const fr = new THREE.Group(); fr.position.copy(g.position); fr.rotation.copy(g.rotation); root.add(fr);
      const leaves = [];
      for (const s of [-1, 1]) {
        const h = new THREE.Group(); h.position.x = s * 0.98; g.add(h); leaves.push(h);
        merged(h, (t) => {
          const o = -s * 0.48;
          if (saloonDoor) {
            box(t, 0.94, 2.36, 0.07, M.mahog, o, 1.18, 0, 0, false);
            for (const zz of [0.04, -0.04]) mesh(t, geo('dGlass', () => new THREE.PlaneGeometry(0.6, 1.25)), glassM, o, 1.55, zz, 0, zz > 0 ? 0 : PI, 0, false);
            ball(t, 0.035, M.brass, -s * 0.84, 1.05, 0.06, 6); ball(t, 0.035, M.brass, -s * 0.84, 1.05, -0.06, 6);
          } else {
            for (const y of [0.28, 1.08]) box(t, 0.94, 0.09, 0.05, M.white, o, y, 0, 0, false);
            for (let k = 0; k < 6; k++) box(t, 0.07, 1.25, 0.035, M.white, -s * (0.08 + k * 0.16), 0.68, 0.04, 0, false);
            box(t, 0.09, 1.3, 0.07, M.white, -s * 0.02, 0.66, 0, 0, false);
          }
        });
      }
      const sm = (() => { const tx = signTex(d.name, d.cost); return std(0xffffff, tx, 0.7, { emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.22 }); })();
      if (saloonDoor) {
        box(fr, 2.0, ROOF - 2.42, 0.3, M.board, 0, (ROOF + 2.42) / 2, 0, 0, false);
        for (const zz of [0.16, -0.16]) mesh(fr, geo('dSign', () => new THREE.PlaneGeometry(1.5, 0.47)), sm, 0, 2.86, zz, 0, zz > 0 ? 0 : PI, 0, false);
      } else {
        for (const s of [-1, 1]) box(fr, 0.1, 2.5, 0.1, M.white, s * 1.0, 1.25, 0);
        box(fr, 2.1, 0.1, 0.12, M.white, 0, 2.5, 0, 0, false);
        for (const zz of [0.05, -0.05]) mesh(fr, geo('dSign', () => new THREE.PlaneGeometry(1.5, 0.47)), sm, 0, 2.12, zz, 0, zz > 0 ? 0 : PI, 0, false);
      }
      doorMesh[d.i] = { leaves, t: d.open ? 1 : -1 };
      if (d.open) { leaves[0].rotation.y = 1.6; leaves[1].rotation.y = -1.6; }
    }
    T.openDoor = (d) => { const m = doorMesh[d.i]; if (m && m.t < 0) { m.t = 0; if (SS.Audio.creak) try { SS.Audio.creak(0, 0.5, SS.Audio.bus({ x: d.c * S, y: 1.2, z: d.r * S }, 0.3)); } catch (e) { /* (no sound is fine) */ } } };

    // ---------- the lanterns along the guards, in the engine room, under the front of the boiler deck ----------
    for (const z of [2.9, 21.1]) for (const x of [6, 14, 22, 30, 38, 46, 57, 63]) addLantern(x, 2.62, z, 'hang');
    for (const [x, z] of [[4.5, 12], [4, 7], [4, 17]]) addLantern(x, 2.7, z, 'hang', { base: 1.2 });
    for (const z of [3.4, 20.6]) addLantern(RX1 - 0.4, 2.62, z, 'hang', { base: 1.25, dist: 12 });
    // the flames themselves: one draw call for every globe, one for every halo
    const GL = lanterns.filter((L) => L.kind !== 'chand');
    const globeIM = new THREE.InstancedMesh(geo('globe', () => new THREE.SphereGeometry(0.07, 10, 8)), new THREE.MeshBasicMaterial({ color: 0xffffff }), GL.length);
    { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3();
      GL.forEach((L, i) => { const k = L.kind === 'lamp' ? [0.55, 1.5, 0.55] : L.kind === 'run' ? [1.3, 1.3, 1.3] : [1, 1.3, 1]; m4.compose(L.pos, q, s.set(k[0] * L.size, k[1] * L.size, k[2] * L.size)); globeIM.setMatrixAt(i, m4); globeIM.setColorAt(i, L.col); L.gi = i; }); }
    globeIM.instanceMatrix.needsUpdate = true; globeIM.instanceColor.needsUpdate = true; globeIM.castShadow = false; globeIM.frustumCulled = false; globeIM.userData.noCollide = true; sc.add(globeIM);
    const halo = glowPoints(lanterns.length, 1.15, glowT, false); sc.add(halo.p);
    const _c = new THREE.Color();
    // a few real lights, handed to the flames nearest you
    const lm = SS.settings().lampsMax, NL = lm === '0' ? 0 : Math.max(3, Math.min(6, lm && lm !== 'auto' ? +lm : SS.qual().lamps || 4));
    const pool = []; for (let i = 0; i < NL; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.8); sc.add(l); pool.push({ l, L: null }); }

    // ---------- the moon, low over the trees ahead and to port ----------
    const moonDir = new V3(Math.cos(MOON_EL) * Math.cos(MOON_AZ), Math.sin(MOON_EL), Math.cos(MOON_EL) * Math.sin(MOON_AZ)), mc = new V3(40, 0, ZC);
    game.hemi.color.setHex(0x5a7a6a); game.hemi.groundColor.setHex(0x0a100c);
    const moonL = new THREE.DirectionalLight(0xb8d0c0, 0.62); moonL.position.copy(moonDir).multiplyScalar(80).add(mc); moonL.target.position.copy(mc);
    moonL.castShadow = SS.settings().shadows;
    { const sh = moonL.shadow; sh.mapSize.setScalar(Math.min(2048, SS.qual().shadowSize * 2)); sh.bias = -0.0008; Object.assign(sh.camera, { left: -70, right: 70, top: 60, bottom: -60, near: 1, far: 260 }); sh.camera.updateProjectionMatrix(); }
    sc.add(moonL, moonL.target); game.sunLight = moonL;

    // ---------- smoke and sparks out of the chimneys ----------
    const SN = Math.round(110 * many()), smoke = billboards(SN, smokeTex(), 0x3a3c38, false); sc.add(smoke.m);
    const sm = []; for (let i = 0; i < SN; i++) { sm.push({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, t: 1, max: 1, s0: 1, s1: 1, a: 0, r: 0, vr: 0 }); smoke.al.array[i] = 0; }
    let smI = 0;
    const puff = (z, k) => {
      const p = sm[smI]; smI = (smI + 1) % SN;
      Object.assign(p, { x: STACK_X + rand(-0.25, 0.25), y: STACK_TOP + 1.25, z: z + rand(-0.25, 0.25), vx: rand(-0.3, 0.3), vy: rand(2.4, 3.6) * k, vz: rand(-0.4, 0.4), t: 0, max: rand(6, 9.5), s0: rand(0.9, 1.4), s1: rand(5.5, 9), a: rand(0.32, 0.5) * Math.min(1.3, k), r: rand(0, TAU), vr: rand(-0.3, 0.3) });
    };
    const EN = Math.round(70 * many()), embers = glowPoints(EN, 0.16, dotT, true); sc.add(embers.p);
    const em = []; for (let i = 0; i < EN; i++) em.push({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, t: 9, max: 1 });
    let emI = 0;
    const spark = (z) => { const p = em[emI]; emI = (emI + 1) % EN; Object.assign(p, { x: STACK_X + rand(-0.3, 0.3), y: STACK_TOP + 1.3, z: z + rand(-0.3, 0.3), vx: rand(-1, 0.5), vy: rand(3, 6), vz: rand(-0.8, 0.8), t: 0, max: rand(1.2, 2.8) }); };

    SS.mergeStatic(root, sc); // (the boat's fixed parts: a few dozen draw calls for all of it)

    // ======================= the river =======================
    // black water, rippled: the moon and the lanterns glitter in it, and the ripples slide aft as the boat goes
    const wn = waterNormals(); wn.repeat.set(60, 60);
    const water = mesh(sc, new THREE.PlaneGeometry(480, 480).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x0b1511, roughness: 0.2, metalness: 0.55, normalMap: wn, normalScale: new V2(0.55, 0.55) }), 60, WATER, ZC, 0, 0, 0, false);
    water.userData.noCollide = true;
    // foam: the bow wave peeling off both sides, and the wheel's wake churning out behind
    const foamM = new THREE.MeshBasicMaterial({ map: foamTex(), color: 0x7a8a84, vertexColors: true, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
    const sideRun = (sgn) => {
      const out = [];
      for (let i = NB; i >= 0; i--) { const [x, w] = bowAt(Math.sin((i / NB) * PI / 2)); out.push(new V2(x, ZC + sgn * w)); }
      for (let x = XB - 3; x > X0 + 0.5; x -= 3) out.push(new V2(x, ZC + sgn * (ZC - Z0)));
      out.push(new V2(X0, ZC + sgn * (ZC - Z0))); return out;
    };
    for (const sgn of [-1, 1]) { const f = mesh(sc, flatBand(sideRun(sgn), WATER + 0.02, (t) => 0.7 + 2.6 * (1 - smooth(t / 0.16)), 6, -sgn, 1, 0, 0.1), foamM, 0, 0, 0, 0, 0, 0, false); f.userData.noCollide = true; f.renderOrder = 2; }
    const wakeM = new THREE.MeshBasicMaterial({ map: foamTex(), color: 0x8a9a94, vertexColors: true, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    const wl = []; for (let x = WX + 2.2; x > -92; x -= 4) wl.push(new V2(x, ZC));
    for (const s of [-1, 1]) { const w = mesh(sc, flatBand(wl, WATER + 0.018, (t) => 8.8 + t * 8, 10, s, 0.85, 0.3, 0.92), wakeM, 0, 0, 0, 0, 0, 0, false); w.userData.noCollide = true; w.renderOrder = 2; }
    // spray off the wheel, and the splash when something comes up out of the water
    const SPN = Math.round(220 * many()), spP = new Float32Array(SPN * 3), spV = new Float32Array(SPN * 3);
    for (let i = 0; i < SPN; i++) spP[i * 3 + 1] = -50;
    const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.BufferAttribute(spP, 3).setUsage(THREE.DynamicDrawUsage));
    const spray = new THREE.Points(spG, new THREE.PointsMaterial({ color: 0x9aaaa4, size: 0.09, map: dotT, transparent: true, opacity: 0.75, depthWrite: false }));
    spray.frustumCulled = false; spray.userData.noCollide = true; sc.add(spray);
    let spI = 0;
    const splash = (x, y, z, n, k = 1, vx = 0) => {
      for (let i = 0; i < n; i++) {
        const j = spI * 3; spI = (spI + 1) % SPN; const a = rand(0, TAU), r = rand(0.2, 1.1) * k;
        spP[j] = x + rand(-0.25, 0.25); spP[j + 1] = y; spP[j + 2] = z + rand(-0.25, 0.25); spV[j] = Math.cos(a) * r + vx; spV[j + 1] = rand(1.4, 3.8) * k; spV[j + 2] = Math.sin(a) * r;
      }
    };
    B.splash = splash;

    // ---------- the banks going by: stretches of swamp, each dressed its own way, coming round again and again ----------
    const barkM = std(0xffffff, barkTex(), 0.95); barkM.map.repeat.set(2, 3);
    const leafM = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95, color: 0x8a9a80 });
    const mossM = new THREE.MeshStandardMaterial({ map: mossTex(), alphaTest: 0.3, side: THREE.DoubleSide, roughness: 1, color: 0xa8b4a0 });
    const mudM = std(0xffffff, mudTex(), 0.55); mudM.map.repeat.set(1, 5);
    const reedM = new THREE.MeshStandardMaterial({ map: reedTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9, color: 0xa0a890 });
    const lilyM = new THREE.MeshStandardMaterial({ map: lilyTex(), alphaTest: 0.4, roughness: 0.45, color: 0xb0b8a0 });
    const lineM = new THREE.MeshBasicMaterial({ map: treeLineTex(), alphaTest: 0.5, color: 0x050806, side: THREE.DoubleSide });
    const mistM = new THREE.MeshBasicMaterial({ map: mistTex(), color: 0x8aa098, transparent: true, opacity: 0.5, depthWrite: false });
    const charM = std(0x1c1612, null, 0.95, { side: THREE.DoubleSide }), stoneM = std(0x8a8a80, null, 0.9), tinM = std(0x5a4a3a, null, 0.6, { metalness: 0.5, side: THREE.DoubleSide }), churchM = std(0xb8b4a8, null, 0.9);
    const figM = std(0x0b0d0b, null, 0.9, { plain: true }), ghostWin = new THREE.MeshBasicMaterial({ color: 0x3e6a32 }), warmWin = new THREE.MeshBasicMaterial({ color: 0xc8782c }), flameT = SS.tex(64, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h * 0.72, 2, w / 2, h * 0.62, h * 0.5); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.35, 'rgba(255,150,50,0.75)'); g.addColorStop(1, 'rgba(255,60,10,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(w / 2, 0); x.quadraticCurveTo(w, h * 0.62, w / 2, h); x.quadraticCurveTo(0, h * 0.62, w / 2, 0); x.fill(); });
    const leafV = geo('leafV', () => new THREE.PlaneGeometry(1, 0.7)), leafH = geo('leafH', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2));
    const mossG = geo('moss', () => new THREE.PlaneGeometry(0.8, 1).translate(0, -0.5, 0)), kneeG = geo('knee', () => new THREE.ConeGeometry(0.15, 0.8, 6).translate(0, 0.4, 0));
    const trunkGeo = (k) => geo('trunk' + k, () => { // a bald cypress: a swollen, fluted foot, then straight up
      const H = 10 + k * 2, pts = [];
      for (let i = 0; i <= 12; i++) { const y = (i / 12) * H, f = Math.pow(Math.max(0, 1 - y / 2.8), 2.4); pts.push(new V2(0.24 + 0.08 * (1 - y / H) + f, y)); }
      pts.push(new V2(0.02, H + 0.05));
      const g = new THREE.LatheGeometry(pts, 10), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), fl = 1 + (0.24 * Math.max(0, 1 - y / 3.2) + 0.04) * Math.sin(a * (5 + k) + k); p.setX(i, x * fl); p.setZ(i, z * fl); }
      g.computeVertexNormals(); return g;
    });
    const cypress = (p, x, y0, z, k, s, bare) => {
      const H = (10 + k * 2) * s;
      mesh(p, trunkGeo(k), barkM, x, y0, z, 0, rand(0, TAU), 0, true).scale.setScalar(s);
      const nb = bare ? 3 : 4 + Math.floor(rand(0, 3));
      for (let i = 0; i < nb; i++) {
        const a = rand(0, TAU), hy = y0 + H * rand(0.5, 0.9), L = rand(1.6, 3.2) * s, b0 = new V3(x, hy, z), b1 = new V3(x + Math.cos(a) * L, hy + rand(0.3, 1.4) * s, z + Math.sin(a) * L);
        rod(p, b0, b1, 0.09 * s, barkM, 5, true);
        if (!bare) {
          for (let j = 0; j < 2; j++) mesh(p, leafV, leafM, b1.x + rand(-0.4, 0.4), b1.y + rand(0, 0.4), b1.z + rand(-0.4, 0.4), rand(-0.3, 0.3), rand(0, PI), 0, true).scale.setScalar(rand(2.2, 3.4) * s);
          mesh(p, leafH, leafM, b1.x, b1.y + 0.25, b1.z, 0, rand(0, PI), 0, true).scale.setScalar(rand(2.4, 3.6) * s);
        }
        if (Math.random() < 0.85) { const t = rand(0.4, 0.85); mesh(p, mossG, mossM, lerp(b0.x, b1.x, t), lerp(b0.y, b1.y, t), lerp(b0.z, b1.z, t), 0, rand(0, PI), 0, true).scale.set(rand(0.8, 1.4), rand(1.8, 3.8), 1); }
      }
      if (!bare) mesh(p, leafH, leafM, x, y0 + H + 0.1, z, 0, rand(0, PI), 0, true).scale.setScalar(rand(3, 4.4) * s);
      if (y0 < WATER) for (let i = 0; i < 5; i++) { const a = rand(0, TAU), r = rand(1.3, 3.2) * s; mesh(p, kneeG, barkM, x + Math.cos(a) * r, WATER - 0.2, z + Math.sin(a) * r, rand(-0.2, 0.2), rand(0, TAU), rand(-0.2, 0.2), false).scale.setScalar(rand(0.6, 1.5)); }
    };
    // somebody standing out there (built facing +z), and where its eyes are
    const figure = (p, x, y, z, ry, s = 1) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); p.add(g);
      mesh(g, geo('fBody', () => new THREE.CylinderGeometry(0.19, 0.15, 0.95, 8)), figM, 0, 1.22, 0, 0, 0, 0, false);
      mesh(g, geo('fLegs', () => new THREE.CylinderGeometry(0.15, 0.1, 0.8, 8)), figM, 0, 0.4, 0, 0, 0, 0, false);
      mesh(g, geo('fHead', () => new THREE.SphereGeometry(0.12, 8, 6)), figM, 0, 1.82, 0.02, 0, 0, 0, false);
      mesh(g, geo('fHair', () => new THREE.CylinderGeometry(0.13, 0.16, 0.42, 8, 1, true)), figM, 0, 1.68, -0.02, 0.08, 0, 0, false); // long wet hair down the back
      for (const sd of [-1, 1]) mesh(g, geo('fArm', () => new THREE.CylinderGeometry(0.045, 0.035, 0.84, 6).translate(0, -0.42, 0)), figM, sd * 0.22, 1.64, 0, rand(-0.1, 0.1), 0, sd * 0.06, false);
      return g;
    };
    const eyesOf = (x, y, z, ry, s = 1) => [x + Math.sin(ry) * 0.11 * s, y + 1.83 * s, z + Math.cos(ry) * 0.11 * s];
    const glowCloud = (list, size) => { // fixed glows riding with a stretch: lantern halos, eyes, windows
      if (!list.length) return null; const c = glowPoints(list.length, size, glowT, true); c.p.renderOrder = 4;
      list.forEach(([x, y, z, col, k], i) => { c.pos[i * 3] = x; c.pos[i * 3 + 1] = y; c.pos[i * 3 + 2] = z; _c.setHex(col).multiplyScalar(k); c.col[i * 3] = _c.r; c.col[i * 3 + 1] = _c.g; c.col[i * 3 + 2] = _c.b; });
      c.flush(); return c;
    };
    const extLights = [], ST = [];
    const types = ['church', 'graves', 'wreck', 'shack', 'lanterns', 'bonfire', 'barge', '', ''];
    for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
    for (let n = 0; n < NCH + SPARE; n++) {
      const grp = new THREE.Group(); grp.userData.noCollide = true; sc.add(grp);
      const t = new THREE.Group(), big = [], small = [], st = { grp, turners: [], fires: [], type: types[n] };
      const amp = [rand(-4, 8), rand(-4, 8)], bank = (sgn, lx) => sgn * (RIVER + amp[sgn < 0 ? 0 : 1] * Math.sin((PI * (lx + CH / 2)) / CH));
      const nW = Math.round(3 * many() + 0.4), nL = Math.round(7 * many());
      for (const sgn of [-1, 1]) {
        const line = []; for (let i = 0; i <= 16; i++) { const lx = -CH / 2 + (i / 16) * CH; line.push(new V2(lx, bank(sgn, lx))); }
        mesh(t, flatBand(line, -0.86, 46, 8, sgn), mudM, 0, 0, 0, 0, 0, 0, false);                         // the swamp floor
        mesh(t, ribbon(sgn > 0 ? line.slice().reverse() : line, -1.12, -0.86, 4), mudM, 0, 0, 0, 0, 0, 0, false); // its edge, where the water laps
        for (let i = 0; i < nW; i++) { const lx = rand(-CH / 2 + 2, CH / 2 - 2), b = Math.abs(bank(sgn, lx)); cypress(t, lx, WATER - 0.5, sgn * rand(19, b - 1.5), Math.floor(rand(0, 3)), rand(0.8, 1.15), Math.random() < 0.2); }
        for (let i = 0; i < nL; i++) { const lx = rand(-CH / 2 + 1, CH / 2 - 1), b = Math.abs(bank(sgn, lx)); cypress(t, lx, -0.9, sgn * rand(b + 1, b + 26), Math.floor(rand(0, 3)), rand(0.85, 1.3), Math.random() < 0.12); }
        for (let i = 0; i < Math.round(14 * many()); i++) { const lx = rand(-CH / 2, CH / 2), z = bank(sgn, lx) + sgn * rand(-1.5, 1), a = rand(0, PI), sc2 = rand(0.8, 1.4); for (const r2 of [a, a + PI / 2]) mesh(t, geo('reed', () => new THREE.PlaneGeometry(1.6, 1.4).translate(0, 0.7, 0)), reedM, lx, WATER - 0.05, z, 0, r2, 0, false).scale.setScalar(sc2); }
        for (let i = 0; i < Math.round(12 * many()); i++) { const lx = rand(-CH / 2, CH / 2), b = Math.abs(bank(sgn, lx)); mesh(t, geo('lily', () => new THREE.PlaneGeometry(2.6, 2.6).rotateX(-PI / 2)), lilyM, lx, WATER + 0.012 + i * 0.0004, sgn * rand(b - 9, b - 0.5), 0, rand(0, TAU), 0, false); }
        for (let i = 0; i < 6; i++) { const lx = rand(-CH / 2, CH / 2), z = bank(sgn, lx) + sgn * rand(1, 6); for (const r2 of [0, PI / 2]) mesh(t, leafV, leafM, lx, -0.3, z, 0, r2 + rand(0, 1), 0, false).scale.setScalar(rand(2, 3.2)); }
        for (let i = 0; i < 2; i++) mesh(t, geo('tline', () => new THREE.PlaneGeometry(52, 22)), lineM, -12 + i * 26 + rand(-3, 3), 10, sgn * rand(62, 70), 0, rand(-0.15, 0.15), 0, false);
      }
      for (let i = 0; i < 2; i++) mesh(t, geo('mist', () => new THREE.PlaneGeometry(30, 22).rotateX(-PI / 2)), mistM, rand(-14, 14), rand(-0.5, -0.2), (Math.random() < 0.5 ? -1 : 1) * rand(16, 40), 0, rand(0, TAU), 0, false);
      // the set piece, on one bank or the other
      const side = Math.random() < 0.5 ? -1 : 1, px = rand(-9, 9), pb = Math.abs(bank(side, px)), toRiver = side > 0 ? PI : 0;
      const piece = (x, y, z, rx, ry, rz) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); t.add(g); return g; };
      const at = (g, x, y, z) => { g.updateMatrixWorld(true); return new V3(x, y, z).applyMatrix4(g.matrixWorld); };
      switch (st.type) {
        case 'church': { // a chapel gone into the river up to its windows, leaning, a green light still on inside
          const g = piece(px, WATER - 0.9, side * (pb - 5), rand(-0.05, 0.05), toRiver + PI / 2 + rand(-0.4, 0.4), rand(0.06, 0.12) * (Math.random() < 0.5 ? -1 : 1));
          box(g, 8, 4.6, 5, churchM, 0, 2.3, 0);
          for (const [zz, a] of [[1.35, -PI / 4], [-1.35, (-3 * PI) / 4]]) mesh(g, geo('chRoof', () => new THREE.PlaneGeometry(8.6, 3.9)), M.dark, 0, 5.75, zz, a, 0, 0, true);
          for (const s of [-1, 1]) mesh(g, geo('chGable', () => new THREE.ShapeGeometry(new THREE.Shape([new V2(-2.5, 0), new V2(2.5, 0), new V2(0, 2.4)]))), churchM, s * 4.01, 4.6, 0, 0, s * PI / 2, 0, false);
          box(g, 1.9, 9, 1.9, churchM, 4.9, 4.5, 0); mesh(g, geo('spire', () => new THREE.ConeGeometry(1.4, 4.2, 4)), M.dark, 4.9, 11.1, 0, 0, PI / 4, 0, true);
          box(g, 0.12, 1.2, 0.12, M.iron, 4.9, 13.7, 0, 0, false); box(g, 0.12, 0.12, 0.7, M.iron, 4.9, 13.9, 0, 0, false);
          for (const s of [-1, 1]) for (const wx of [-2.6, 0, 2.6]) { mesh(g, geo('chWin', () => new THREE.PlaneGeometry(0.9, 1.9)), ghostWin, wx, 2.6, s * 2.51, 0, s > 0 ? 0 : PI, 0, false); const p = at(g, wx, 2.6, s * 2.9); big.push([p.x, p.y, p.z, 0x6aff7a, 0.3]); }
          break;
        }
        case 'graves': { // a graveyard the river took: stones and crosses standing in the water, candles burning on a few
          const gz = side * (pb - 2);
          for (let i = 0; i < 18; i++) {
            const x = px + rand(-7, 7), z = gz + rand(-5, 5), wet = Math.abs(z) < Math.abs(bank(side, x)), y0 = (wet ? WATER - 0.25 : -0.86) - rand(0, 0.35), ry = toRiver + rand(-0.4, 0.4), tl = rand(-0.28, 0.28);
            if (Math.random() < 0.65) { const g = piece(x, y0, z, rand(-0.15, 0.15), ry, tl); box(g, 0.56, 0.9, 0.14, stoneM, 0, 0.45, 0); mesh(g, geo('stoneTop', () => new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2)), stoneM, 0, 0.9, 0, 0, 0, 0, false); }
            else { const g = piece(x, y0, z, rand(-0.15, 0.15), ry, tl); box(g, 0.12, 1.3, 0.12, stoneM, 0, 0.65, 0); box(g, 0.7, 0.12, 0.12, stoneM, 0, 0.95, 0); }
            if (Math.random() < 0.3) big.push([x, y0 + 1.05, z, 0xffb050, 0.55]);
          }
          for (let i = 0; i < 10; i++) { const x = px - 6 + i * 1.3, z = gz - side * 4.5, y0 = WATER - 0.4 - i * 0.04; box(t, 0.05, 1.5, 0.05, M.iron, x, y0 + 0.75, z, 0, false); if (i) box(t, 1.3, 0.04, 0.04, M.iron, x - 0.65, y0 + 1.35, z, 0, false); }
          for (let i = 0; i < 3; i++) { const x = px + rand(-6, 6), z = gz + rand(-3, 1) * side, ry = toRiver + rand(-0.3, 0.3); figure(t, x, WATER - 0.9, z, ry); small.push(eyesOf(x, WATER - 0.9, z, ry).concat([0xd8ff70, 1])); }
          break;
        }
        case 'wreck': { // a steamboat like this one, burned to the waterline and left where it sank
          const g = piece(px, WATER - 0.8, side * (pb - 7), rand(-0.04, 0.04), rand(-0.4, 0.4), side * 0.14), hp = [];
          for (let i = 0; i <= 8; i++) { const s = Math.sin((i / 8) * PI / 2); hp.push(new V2(8 + 3.5 * s, 3 * (1 - s * s))); }
          for (let i = 7; i >= 0; i--) { const s = Math.sin((i / 8) * PI / 2); hp.push(new V2(8 + 3.5 * s, -3 * (1 - s * s))); }
          hp.push(new V2(-11, -3), new V2(-11, 3));
          mesh(g, ribbon(hp, -1.2, 1.1, 4, true), charM, 0, 0, 0, 0, 0, 0, true);
          for (let i = 0; i < 9; i++) { const x = -9 + i * 2.2; if (Math.random() < 0.7) box(g, 0.24, 0.08, rand(2.5, 6), charM, x, 1.0, rand(-0.6, 0.6), rand(-0.2, 0.2), false); if (i > 2 && i < 7) for (const s of [-1, 1]) beam(g, new V3(x, 1.0, s * 2.9), new V3(x + rand(-0.3, 0.3), 1.0 + rand(1.5, 3), s * rand(1.6, 2.6)), 0.14, 0.14, charM); }
          cyl(g, 0.45, 0.45, 7, std(0x141210, null, 0.8), 2, 4.2, -1.2, 12).rotation.set(0.35, 0, 0.25);
          mesh(g, geo('wrStack', () => new THREE.CylinderGeometry(0.45, 0.45, 7, 12)), std(0x141210, null, 0.8), -3, 0.8, 1.5, PI / 2 - 0.1, 0.6, 0, true);
          mesh(g, geo('wrWheel', () => new THREE.TorusGeometry(2.4, 0.12, 5, 20, PI * 1.2)), charM, -12.3, 0, 0, 0, 0, 0.4, true); // (what is left of its wheel)
          for (let i = 0; i < 4; i++) { const p = at(g, rand(-6, 6), 1.2, rand(-1.5, 1.5)); big.push([p.x, p.y, p.z, 0xff5a10, 0.35]); }
          break;
        }
        case 'shack': { // a shack on stilts out over the water, the lamp lit on its porch, nobody home
          const sx = px, sz = side * (pb - 4.5), y = 1.3, fr = side > 0 ? -1 : 1;
          for (const dx of [-2.6, 0, 2.6]) for (const dz of [-2.1, 0, 2.1]) cyl(t, 0.08, 0.1, y + 2.2, M.wood, sx + dx, y - (y + 2.2) / 2 + 0.05, sz + dz, 6, false);
          box(t, 6, 0.12, 4.8, M.pine, sx, y, sz);
          box(t, 4, 2.6, 3.2, M.pine, sx - 0.7, y + 1.36, sz - fr * 0.6);
          box(t, 4.8, 0.08, 4.4, tinM, sx - 0.7, y + 2.95, sz - fr * 0.3, 0, true).rotation.x = fr * 0.16;
          const fz = sz - fr * 0.6 + fr * 1.61;
          mesh(t, geo('shWin', () => new THREE.PlaneGeometry(0.8, 0.6)), warmWin, sx - 1.6, y + 1.6, fz, 0, fr > 0 ? 0 : PI, 0, false);
          mesh(t, geo('shDoor', () => new THREE.PlaneGeometry(0.85, 1.9)), M.dark, sx + 0.2, y + 1.0, fz, 0, fr > 0 ? 0 : PI, 0, false);
          for (const dx of [-2.9, 2.9]) box(t, 0.08, 1.0, 0.08, M.wood, sx + dx, y + 0.5, sz + fr * 2.3, 0, false);
          box(t, 6, 0.06, 0.06, M.wood, sx, y + 0.95, sz + fr * 2.3, 0, false);
          const ch = piece(sx + 1.6, y + 0.06, sz + fr * 1.6, 0, rand(0, TAU), 0); box(ch, 0.5, 0.05, 0.5, M.wood, 0, 0.45, 0); box(ch, 0.5, 0.7, 0.05, M.wood, 0, 0.8, -0.24); for (const s of [-1, 1]) mesh(ch, geo('rocker', () => new THREE.TorusGeometry(0.5, 0.025, 4, 10, PI * 0.5).rotateZ(PI * 1.25).rotateY(PI / 2)), M.wood, s * 0.22, 0.52, 0, 0, 0, 0, false);
          const lp = new V3(sx + 2.4, y + 2.1, sz + fr * 1.7); box(t, 0.06, 0.06, 0.5, M.iron, lp.x, lp.y + 0.3, lp.z - fr * 0.2, 0, false); ball(t, 0.09, warmWin, lp.x, lp.y, lp.z, 8).castShadow = false;
          big.push([lp.x, lp.y, lp.z, 0xffa040, 1.2]); extLights.push({ st, local: lp.clone(), pos: lp.clone(), col: 0xffa040, base: 1.3, dist: 12, k: 1, ph: rand(0, 9), prio: 6 });
          const pg = piece(sx + 3.6, WATER + 0.05, sz + fr * 2.6, 0, rand(-0.3, 0.3), 0); mesh(pg, geo('pirogue', () => new THREE.SphereGeometry(0.5, 10, 6).scale(4, 0.5, 0.9)), M.wood, 0, 0, 0, 0, 0, 0, false);
          break;
        }
        case 'lanterns': { // a line strung right across the river, high up: lanterns, and cages
          const zA = bank(-1, px) - 2, zB = bank(1, px) + 2, top = 28, ropeAt = (u) => new V3(px, top - 4.2 * (1 - (2 * u - 1) ** 2), lerp(zA, zB, u));
          for (const z of [zA, zB]) { cyl(t, 0.22, 0.42, top + 1, barkM, px, -0.9 + (top + 1) / 2, z, 8, true); }
          for (let i = 0; i < 12; i++) rod(t, ropeAt(i / 12), ropeAt((i + 1) / 12), 0.035, M.rope, 4);
          for (let i = 1; i < 12; i++) {
            const p = ropeAt(i / 12);
            if (i % 3 === 0) { // a cage, empty
              const cy = p.y - 2.2; rod(t, p, new V3(p.x, cy + 0.7, p.z), 0.012, M.iron, 4);
              for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; box(t, 0.03, 1.4, 0.03, M.iron, p.x + Math.cos(a) * 0.36, cy, p.z + Math.sin(a) * 0.36, 0, false); }
              for (const yy of [-0.7, 0.7]) mesh(t, geo('cageRing', () => new THREE.TorusGeometry(0.36, 0.025, 4, 14).rotateX(PI / 2)), M.iron, p.x, cy + yy, p.z, 0, 0, 0, false);
            } else { rod(t, p, new V3(p.x, p.y - 0.55, p.z), 0.01, M.iron, 4); ball(t, 0.12, warmWin, p.x, p.y - 0.65, p.z, 8).castShadow = false; big.push([p.x, p.y - 0.65, p.z, 0xffa850, 1.4]); }
          }
          break;
        }
        case 'bonfire': { // a fire on the bank, and the ones standing round it, watching the boat
          const fx = px, fz = side * (pb + 3.5), base = new V3(fx, -0.86, fz);
          for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; beam(t, new V3(fx + Math.cos(a) * 0.7, -0.86, fz + Math.sin(a) * 0.7), new V3(fx + Math.cos(a) * 0.1, 0.4, fz + Math.sin(a) * 0.1), 0.12, 0.12, charM); }
          for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ball(t, rand(0.14, 0.22), stoneM, fx + Math.cos(a) * 0.95, -0.82, fz + Math.sin(a) * 0.95, 6).castShadow = false; }
          const fl = billboards(18, flameT, 0xffa050, true); fl.m.renderOrder = 6; grp.add(fl.m);
          const parts = []; for (let i = 0; i < 18; i++) parts.push({ t: rand(0, 1), max: rand(0.6, 1.1), x: 0, z: 0, s: 1, r: rand(0, TAU) });
          st.fires.push({ fl, parts, base });
          big.push([fx, 0.2, fz, 0xff7a30, 1.6]); extLights.push({ st, local: new V3(fx, 0.7, fz), pos: new V3(), col: 0xff7a30, base: 2.4, dist: 22, k: 1, ph: rand(0, 9), prio: 12, fire: true });
          for (let i = 0; i < 5; i++) { const x = fx + rand(-4, 4), z = fz - side * rand(1.6, 3.2), ry = toRiver + rand(-0.25, 0.25); figure(t, x, -0.86, z, ry, rand(0.95, 1.08)); small.push(eyesOf(x, -0.86, z, ry).concat([0xd8ff70, 1])); }
          break;
        }
        case 'barge': { // a scow full of coffins, run aground and settling, more of them floating off downriver
          const g = piece(px, WATER - 0.3, side * (pb - 6), rand(-0.08, 0.08), rand(-0.5, 0.5), side * rand(0.05, 0.12));
          box(g, 13, 1.0, 4.6, charM, 0, 0, 0);
          for (let i = 0; i < 6; i++) { const cx = -5 + (i % 3) * 3.4, cz = i < 3 ? -1.1 : 1.1; mesh(g, coffinGeo, M.pine, cx, 0.5, cz, 0, PI / 2 + rand(-0.15, 0.15), 0, true); if (Math.random() < 0.6) mesh(g, coffinGeo, M.pine, cx, 0.9, cz, 0, PI / 2 + rand(-0.3, 0.3), 0, true).scale.set(1.02, 0.12, 1.02); }
          for (let i = 0; i < 4; i++) mesh(t, coffinGeo, M.pine, px + rand(-10, 10), WATER - 0.22, side * (pb - rand(8, 14)), rand(-0.12, 0.12), rand(0, TAU), rand(-0.12, 0.12), false);
          box(g, 0.1, 3, 0.1, M.wood, 6, 2, 2); const lp = at(g, 6.3, 3.2, 2); ball(t, 0.09, warmWin, lp.x, lp.y, lp.z, 8).castShadow = false;
          big.push([lp.x, lp.y, lp.z, 0xffa850, 1.1]); extLights.push({ st, local: lp.clone(), pos: lp.clone(), col: 0xffa850, base: 1.0, dist: 10, k: 1, ph: rand(0, 9), prio: 2 });
          break;
        }
        default: break;
      }
      // the ones out in the water, waist deep, who turn to watch the boat go by (on their own, to turn)
      for (let i = 0; i < Math.round((st.type ? 2 : 4) * many() + 0.3); i++) {
        const sgn = Math.random() < 0.5 ? -1 : 1, lx = rand(-CH / 2 + 3, CH / 2 - 3), b = Math.abs(bank(sgn, lx)), z = sgn * rand(17, b - 2);
        const g = new THREE.Group(), s = rand(0.92, 1.06); g.position.set(lx, WATER - 0.95, z); grp.add(g); merged(g, (t2) => figure(t2, 0, 0, 0, 0, s));
        st.turners.push({ g, s });
      }
      SS.mergeStatic(t, grp);
      st.big = glowCloud(big, 1.3); st.small = glowCloud(small, 0.16);
      if (st.big) grp.add(st.big.p); if (st.small) grp.add(st.small.p);
      st.flick = big.map((b, i) => ({ i, col: b[3], k: b[4], ph: rand(0, 9) }));
      grp.visible = false; ST.push(st);
    }
    // seven stretches out at once, two waiting; they slide aft and the one gone furthest comes round to the front
    const slots = [];
    for (let i = 0; i < NCH; i++) { const st = ST[i]; st.grp.visible = true; st.grp.position.set(BACK + CH / 2 + i * CH, 0, ZC); st.grp.rotation.y = Math.random() < 0.5 ? 0 : PI; slots.push(st); }
    const spares = ST.slice(NCH);

    // ---------- the gator that comes up alongside and keeps pace for a while ----------
    const gator = new THREE.Group(); gator.visible = false; gator.userData.noCollide = true; sc.add(gator);
    merged(gator, (t) => {
      const gm = std(0x1c2016, null, 0.5);
      mesh(t, geo('gSnout', () => new THREE.SphereGeometry(0.3, 12, 6).scale(2.8, 0.34, 0.85)), gm, 0.7, 0, 0);
      for (const s of [-1, 1]) { mesh(t, geo('gBrow', () => new THREE.SphereGeometry(0.085, 8, 6)), gm, 0, 0.05, s * 0.15); mesh(t, geo('gNose', () => new THREE.SphereGeometry(0.045, 6, 4)), gm, 1.45, 0.07, s * 0.05); }
      for (let i = 0; i < 6; i++) mesh(t, geo('gScute', () => new THREE.SphereGeometry(0.07, 6, 4).scale(1.6, 0.7, 1)), gm, -0.5 - i * 0.42, 0.02, (i % 2 ? 1 : -1) * 0.12);
      for (const s of [-1, 1]) mesh(t, geo('gEye', () => new THREE.SphereGeometry(0.03, 6, 4)), new THREE.MeshBasicMaterial({ color: 0xff8a20, fog: false }), 0.05, 0.1, s * 0.15);
    });
    const gV = new THREE.Mesh(flatBand([new V2(1.6, 0), new V2(-6, 0)], 0.005, (t) => 0.1 + t * 1.6, 2, 1, 0.5, 0, 0.6), foamM); gV.userData.noCollide = true; gator.add(gV);
    const gV2 = new THREE.Mesh(flatBand([new V2(1.6, 0), new V2(-6, 0)], 0.005, (t) => 0.1 + t * 1.6, 2, -1, 0.5, 0, 0.6), foamM); gV2.userData.noCollide = true; gator.add(gV2);
    const G8 = { on: false, t: 0, life: 0, next: rand(40, 80), side: 1 };

    // the ones standing out in the water: their eyes, in one draw call for all of them
    const turners = []; for (const st of ST) for (const w of st.turners) turners.push(w);
    const eyes = glowPoints(Math.max(2, turners.length * 2), 0.13, dotT, true); sc.add(eyes.p);
    turners.forEach((w) => { w.blink = rand(2, 9); w.st = ST.find((s) => s.turners.includes(w)); });

    // ======================= sound: the boat working, the river, the swamp at night =======================
    const Au = SS.Audio, Music = SS.Music, loops = {};
    if (Au && Au.ctx && Au.nb) {
      const c = Au.ctx, loop = (rate, type, f, q) => { const s = c.createBufferSource(); s.buffer = Au.nb; s.loop = true; s.playbackRate.value = rate; const bq = c.createBiquadFilter(); bq.type = type; bq.frequency.value = f; bq.Q.value = q; const g = c.createGain(); g.gain.value = 0.0001; s.connect(bq); bq.connect(g); g.connect(Au.master); s.start(); return { s, g, f: bq }; };
      loops.engine = loop(0.4, 'lowpass', 140, 0.8);  // the engines and the fires, under everything
      loops.water = loop(0.8, 'bandpass', 520, 0.5);  // the river running along the hull
      loops.wheel = loop(0.6, 'lowpass', 420, 0.6);   // the wheel churning it up
      loops.night = loop(1, 'bandpass', 4300, 7);     // insects in the trees
    }
    T.dispose = () => { try { for (const k in loops) { loops[k].g.gain.setTargetAtTime(0.0001, Au.ctx.currentTime, 0.2); loops[k].s.stop(Au.ctx.currentTime + 1); } } catch (e) { /* already stopped */ } };
    // the player piano's waltz (in A minor, three to the bar): melody [note, beats] a bar at a time, then the chords under it
    const BEAT = 60 / 92, BARS = [[76, 2, 72, 1], [71, 1, 72, 1, 76, 1], [77, 2, 74, 1], [72, 3], [71, 2, 68, 1], [69, 1, 71, 1, 74, 1], [72, 1, 71, 1, 69, 1], [64, 3], [81, 2, 77, 1], [76, 1, 74, 1, 72, 1], [74, 2, 77, 1], [76, 3], [77, 1, 76, 1, 74, 1], [72, 1, 71, 1, 68, 1], [69, 2, 64, 1], [69, 3]];
    const CHORD = 'Am Am Dm Am E7 E7 Am E7 F F Dm Am Dm E7 Am Am'.split(' '), CHN = { Am: [45, [57, 60, 64]], Dm: [50, [57, 62, 65]], E7: [40, [56, 62, 64]], F: [41, [57, 60, 65]] };
    const MEL = []; BARS.forEach((b, bar) => { let at = bar * 3; for (let i = 0; i < b.length; i += 2) { MEL.push([at, b[i]]); at += b[i + 1]; } });
    const keyQ = []; let pBeat = 0, pNext = 0, pianoOn = false;
    const pianoTick = () => {
      if (!piano || !Au || !Au.ctx || !Music || !Music.piano) return;
      const c = Au.ctx, d = Math.hypot(Au.lis.x - piano.x, Au.lis.z - piano.z);
      if (d > 32) { pianoOn = false; return; }
      if (!pianoOn) { pianoOn = true; pNext = c.currentTime + 0.1; }
      const amb = SS.settings().ambience === undefined ? 1 : SS.settings().ambience;
      while (pNext < c.currentTime + 0.25) {
        const b = pBeat % 48, bar = (b / 3) | 0, ch = CHN[CHORD[bar]], out = Au.bus({ x: piano.x, y: 1, z: piano.z }, 0.3);
        out.gain.value = 0.9 * amb * Au.farVol({ x: piano.x, z: piano.z }, 3, 30);
        if (b % 3 === 0) Music.piano(ch[0], pNext, 0.11, out);
        else for (const m of ch[1]) if (Math.random() > 0.04) Music.piano(m + (Math.random() < 0.04 ? 0.3 : 0), pNext + rand(0, 0.012), 0.045, out);
        for (const [at, m] of MEL) if (at === b && Math.random() > 0.035) { Music.piano(m + (Math.random() < 0.06 ? rand(-0.35, 0.35) : 0), pNext + rand(0, 0.01), 0.1, out); keyQ.push([pNext, m]); }
        pNext += BEAT * (1 + rand(-0.03, 0.06)); pBeat++; // (the roll drags)
      }
    };

    // ======================= the dead come up out of the river and over the rail =======================
    const climb = (z, dt) => {
      const r = z.root, t = clamp(z.st / 1.5, 0, 1);
      let c = B.climb.get(z);
      if (!c) {
        const R = B.rail(z.pos.x, z.pos.z);
        c = R.d > 2.6 ? { skip: true } : { ord: r.rotation.order, out: new V3(R.x + R.nx * 0.6, 0, R.z + R.nz * 0.6), face: Math.atan2(-R.nx, -R.nz), wet: false };
        B.climb.set(z, c);
      }
      if (c.skip) return;
      if (!c.wet) { c.wet = true; splash(c.out.x, WATER, c.out.z, 26, 1.1); if (Au && Au.baySplash) Au.baySplash({ x: c.out.x, y: WATER, z: c.out.z }, 0.9); }
      let y, p, lean, arms;
      if (t < 0.4) { const u = smooth(t / 0.4); y = lerp(-2.6, -0.95, u); p = 0; lean = 0.1; arms = -2.7; }                       // up out of the water, reaching for the rail
      else if (t < 0.7) { const u = smooth((t - 0.4) / 0.3); y = lerp(-0.95, 0.72, u); p = 0.45 * u; lean = lerp(0.3, 0.95, u); arms = lerp(-2.7, -1.0, u); } // hauling itself up and over
      else { const u = smooth((t - 0.7) / 0.3); y = lerp(0.72, 0, u); p = lerp(0.45, 1, u); lean = lerp(0.95, 0, u); arms = lerp(-1.0, -0.3, u); } // down onto the deck
      r.position.set(lerp(c.out.x, z.pos.x, p), y, lerp(c.out.z, z.pos.z, p));
      if (t > 0.3 && t < 0.85 && Math.random() < dt * 16) splash(r.position.x + rand(-0.3, 0.3), r.position.y + rand(0.4, 1.4), r.position.z + rand(-0.3, 0.3), 1, 0.15); // the river running off it
      if (z.crawler || z.quad) return; // (those come over on their bellies: just the path)
      r.rotation.order = 'YXZ'; r.rotation.y = c.face; r.rotation.x = lean; z.face = c.face;
      const J = z.J; if (J && J.shL && J.shR) { J.shL.rotation.set(arms, 0, 0.25); J.shR.rotation.set(arms, 0, -0.25); if (J.elL && J.elR) J.elL.rotation.x = J.elR.rotation.x = -0.2; }
    };

    // ======================= every frame =======================
    const _a = new V3(), _b = new V3(), _v = new V3(), _w = new V3(), _down = new V3(0, -1, 0);
    let clock = 0, lampT = 0, lastWave = null, slapN = null, smokeAcc = 0, sprayAcc = 0, whistleT = 4, frogT = rand(2, 6), owlT = rand(20, 45), fogN = 0.5;
    const chuff = (e) => { const k = e.z < ZC ? 0 : 1; if (Au && Au.bayChuff) Au.bayChuff({ x: STACK_X, y: STACK_TOP, z: STACK_Z[k] }, 0.9); for (let i = 0; i < 3; i++) puff(STACK_Z[k], 1.3); spark(STACK_Z[k]); spark(STACK_Z[k]); };
    T.amb = 1; T.lamps = lanterns; B.lanterns = lanterns;
    T.surface = () => 'wood';
    T.ceil = () => ROOF - 0.01;
    T.update = (dt) => {
      dt = Math.min(dt, 0.1); clock += dt;
      const cam = game.camera.position, au = Au && Au.ctx;
      // the swamp slides past; the stretch gone furthest aft comes round to the front, dressed another way
      for (let i = 0; i < slots.length; i++) {
        let st = slots[i]; st.grp.position.x -= SPEED * dt;
        if (st.grp.position.x < BACK) {
          const nx = st.grp.position.x + NCH * CH; st.grp.visible = false; spares.push(st);
          st = spares.splice(Math.floor(Math.random() * (spares.length - 1)), 1)[0];
          st.grp.position.set(nx, 0, ZC); st.grp.rotation.y = Math.random() < 0.5 ? 0 : PI; st.grp.visible = true; slots[i] = st;
        }
        st.grp.updateMatrixWorld();
      }
      wn.offset.x += (SPEED * dt) / 8; foamM.map.offset.x -= (SPEED * dt) / 6; wakeM.map.offset.x -= ((SPEED + 2.2) * dt) / 10;
      // the wheel, the cranks, the pitman arms and crossheads; a beat of the engines up the chimneys twice a turn, a slap for every bucket
      wheel.rotation.z -= 1.3 * dt; const th = wheel.rotation.z;
      for (const e of eng) {
        const a = th + e.ph, px = WX + RC * Math.cos(a), py = WY + RC * Math.sin(a), xc = px + Math.sqrt(LP * LP - (py - AXY) * (py - AXY));
        e.xh.position.set(xc, AXY, e.z);
        _a.set(px, py, e.z); _b.set(xc, AXY, e.z); e.pit.position.addVectors(_a, _b).multiplyScalar(0.5); aimZ(e.pit, _w.subVectors(_b, _a)); e.pit.scale.set(0.18, 0.34, LP);
        const q = Math.floor(a / PI); if (e.n !== null && q !== e.n) chuff(e); e.n = q;
      }
      const sq = Math.floor(-th / (TAU / 16)); if (slapN !== null && sq !== slapN && Au && Au.bayPaddle) Au.bayPaddle({ x: WX + 1.5, y: WATER, z: ZC + rand(-7, 7) }, 0.7); slapN = sq;
      // smoke and sparks
      smokeAcc += dt * 5; while (smokeAcc > 1) { smokeAcc--; puff(STACK_Z[Math.random() < 0.5 ? 0 : 1], 0.8); }
      for (let i = 0; i < SN; i++) {
        const p = sm[i], j = i * 3; p.t += dt;
        if (p.t >= p.max) { smoke.al.array[i] = 0; smoke.off.array[j + 1] = -50; continue; }
        p.vx += (-SPEED * 0.95 - p.vx) * Math.min(1, dt * 0.6); p.vy *= 1 - dt * 0.3; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt;
        const u = p.t / p.max;
        smoke.off.array[j] = p.x; smoke.off.array[j + 1] = p.y; smoke.off.array[j + 2] = p.z; smoke.sz.array[i] = lerp(p.s0, p.s1, Math.sqrt(u)); smoke.rot.array[i] = p.r;
        smoke.al.array[i] = p.a * smooth(p.t / 0.35) * (1 - smooth((u - 0.4) / 0.6));
      }
      smoke.flush();
      if (Math.random() < dt * 1.5) spark(STACK_Z[Math.random() < 0.5 ? 0 : 1]);
      for (let i = 0; i < EN; i++) {
        const p = em[i], j = i * 3; p.t += dt;
        if (p.t >= p.max) { embers.pos[j + 1] = -50; continue; }
        p.vx += (-SPEED - p.vx) * Math.min(1, dt * 0.8); p.vy -= 0.8 * dt; p.x += p.vx * dt + rand(-0.03, 0.03); p.y += p.vy * dt; p.z += p.vz * dt;
        embers.pos[j] = p.x; embers.pos[j + 1] = p.y; embers.pos[j + 2] = p.z;
        const f = (1 - p.t / p.max) * (0.6 + Math.random() * 0.4); embers.col[j] = f; embers.col[j + 1] = f * 0.45; embers.col[j + 2] = f * 0.12;
      }
      embers.flush();
      // spray off the buckets coming up behind the wheel, and every splash and drip
      sprayAcc += dt * 40 * many(); while (sprayAcc > 1) { sprayAcc--; splash(WX - rand(2.6, 3.4), WATER + 0.1, ZC + rand(-8, 8), 1, 0.9, -1.5); }
      for (let i = 0; i < SPN; i++) { const j = i * 3; if (spP[j + 1] < WATER - 1) continue; spV[j + 1] -= 9.8 * dt; spP[j] += (spV[j] - SPEED * 0.2) * dt; spP[j + 1] += spV[j + 1] * dt; spP[j + 2] += spV[j + 2] * dt; if (spP[j + 1] < WATER) spP[j + 1] = -50; }
      spG.attributes.position.needsUpdate = true;
      // the searchlight sweeping the banks
      const sa = 1.1 * Math.sin(clock * 0.21) + 0.4 * Math.sin(clock * 0.53);
      slDir.set(Math.cos(sa), -0.18, Math.sin(sa)).normalize();
      spot.target.position.copy(SLP).addScaledVector(slDir, 60); spot.target.updateMatrixWorld();
      cone.quaternion.setFromUnitVectors(_down, slDir); slHead.rotation.set(0, -sa, -0.18);
      lens.position.copy(SLP).addScaledVector(slDir, 0.36); _v.subVectors(cam, SLP).normalize(); lens.material.opacity = 0.12 + 0.88 * Math.pow(Math.max(0, _v.dot(slDir)), 10);
      // the fires under the boilers
      if (fire.light) { const f = 0.75 + Math.sin(clock * 9.3) * 0.1 + Math.sin(clock * 23.1) * 0.06 + Math.random() * 0.12; fire.light.intensity = 1.5 * f; fire.m.emissiveIntensity = 1.3 * f; fire.glow.material.opacity = 0.28 * f; }
      // the lanterns: flicker, now and then one gutters; the halos fade into the fog
      const far = sc.fog ? sc.fog.far : 80;
      for (const L of lanterns) {
        L.ph += dt;
        if (L.kind === 'run') L.k = 1;
        else if (L.off > 0) { L.off -= dt; L.k = 0.35 + Math.random() * 0.2; }
        else { L.k = 0.88 + Math.sin(L.ph * 11) * Math.sin(L.ph * 3.7) * 0.1 + (Math.random() - 0.5) * 0.04; if (L.gutter && Math.random() < dt * 0.08) L.off = rand(0.2, 1.4); }
      }
      for (const ch of chands) {
        ch.g.rotation.z = Math.sin(clock * 0.8 + ch.ph) * 0.028; ch.g.rotation.x = Math.sin(clock * 0.63 + ch.ph * 1.7) * 0.02;
        ch.L.pos.set(ch.g.position.x + Math.sin(ch.g.rotation.z) * 0.72, ROOF - 0.72, ch.g.position.z - Math.sin(ch.g.rotation.x) * 0.72);
        ch.gm.color.setHex(0xffd8a0).multiplyScalar(0.6 + 0.45 * ch.L.k);
      }
      for (const L of GL) { _c.setHex(L.col).multiplyScalar(0.55 + 0.55 * L.k); globeIM.setColorAt(L.gi, _c); }
      globeIM.instanceColor.needsUpdate = true;
      lanterns.forEach((L, i) => {
        const j = i * 3, d = Math.hypot(L.pos.x - cam.x, L.pos.y - cam.y, L.pos.z - cam.z), f = clamp(1.25 - d / far, 0.1, 1) * L.k * L.glow * 0.55;
        halo.pos[j] = L.pos.x; halo.pos[j + 1] = L.pos.y; halo.pos[j + 2] = L.pos.z; _c.setHex(L.col).multiplyScalar(f); halo.col[j] = _c.r; halo.col[j + 1] = _c.g; halo.col[j + 2] = _c.b;
      });
      halo.flush();
      // the few real lights go to the flames nearest you (a fire on the bank pulls harder)
      for (const E of extLights) { E.ph += dt; E.k = E.fire ? 0.8 + Math.sin(E.ph * 9) * 0.12 + Math.random() * 0.15 : 0.9 + Math.sin(E.ph * 7) * 0.06; if (E.st.grp.visible) E.st.grp.localToWorld(E.pos.copy(E.local)); }
      lampT -= dt;
      if (lampT <= 0) {
        lampT = 0.25;
        const cand = [];
        for (const L of lanterns) if (!L.noLight) cand.push([L, Math.hypot(L.pos.x - cam.x, L.pos.y - cam.y, L.pos.z - cam.z) - L.prio]);
        for (const E of extLights) if (E.st.grp.visible) cand.push([E, Math.hypot(E.pos.x - cam.x, E.pos.z - cam.z) - E.prio * 2]);
        cand.sort((x, y) => x[1] - y[1]); const want = cand.slice(0, NL).map((x) => x[0]);
        for (const P of pool) if (P.L && !want.includes(P.L)) P.L = null;
        for (const L of want) if (!pool.some((P) => P.L === L)) { const P = pool.find((q) => !q.L); if (P) { P.L = L; P.l.color.setHex(L.col); P.l.distance = L.dist; } }
      }
      for (const P of pool) { if (P.L) { P.l.position.copy(P.L.pos); P.l.intensity = P.L.base * P.L.k; } else P.l.intensity = 0; }
      // the bonfires on the banks
      for (const st of slots) for (const F of st.fires) {
        for (let i = 0; i < F.parts.length; i++) {
          const p = F.parts[i], j = i * 3; p.t += dt;
          if (p.t >= p.max) { p.t = 0; p.max = rand(0.5, 1.0); p.x = rand(-0.35, 0.35); p.z = rand(-0.35, 0.35); p.s = rand(0.7, 1.2); p.r = rand(-0.3, 0.3); }
          const u = p.t / p.max;
          F.fl.off.array[j] = F.base.x + p.x * (1 - u); F.fl.off.array[j + 1] = F.base.y + 0.25 + u * 1.6; F.fl.off.array[j + 2] = F.base.z + p.z * (1 - u);
          F.fl.sz.array[i] = p.s * (1 - u * 0.6); F.fl.al.array[i] = Math.sin(u * PI) * 0.8; F.fl.rot.array[i] = p.r;
        }
        F.fl.flush();
      }
      // the ones in the water turn their heads to follow you, and blink
      let ne = 0;
      for (const w of turners) {
        if (!w.st.grp.visible) continue;
        w.g.getWorldPosition(_v); const yaw = Math.atan2(cam.x - _v.x, cam.z - _v.z); w.g.rotation.y = yaw - w.st.grp.rotation.y;
        w.blink -= dt; if (w.blink < -0.14) w.blink = rand(2, 9); const on = w.blink > 0 ? 1 : 0, hy = _v.y + 1.83 * w.s;
        for (const sd of [-1, 1]) { const j = ne * 3; eyes.pos[j] = _v.x + Math.sin(yaw) * 0.11 + Math.cos(yaw) * sd * 0.045; eyes.pos[j + 1] = hy; eyes.pos[j + 2] = _v.z + Math.cos(yaw) * 0.11 - Math.sin(yaw) * sd * 0.045; eyes.col[j] = 0.85 * on; eyes.col[j + 1] = on; eyes.col[j + 2] = 0.45 * on; ne++; }
      }
      for (let i = ne; i < eyes.n; i++) eyes.pos[i * 3 + 1] = -50;
      eyes.flush();
      // the gator
      if (!G8.on) { G8.next -= dt; if (G8.next <= 0) { G8.on = true; G8.t = 0; G8.life = rand(25, 45); G8.side = Math.random() < 0.5 ? -1 : 1; gator.position.set(rand(15, 55), WATER - 0.3, ZC + G8.side * rand(15, 19)); gator.visible = true; if (Math.random() < 0.6 && Au && Au.bayGator) Au.bayGator({ x: gator.position.x, y: WATER, z: gator.position.z }, 1); } }
      else { G8.t += dt; gator.position.x -= 0.35 * dt; gator.position.z += Math.sin(G8.t * 0.3) * 0.15 * dt; gator.position.y = WATER - 0.3 + 0.3 * smooth(G8.t / 2.5) * (1 - smooth((G8.t - G8.life) / 2.5)); if (G8.t > G8.life + 2.5) { G8.on = false; gator.visible = false; G8.next = rand(50, 110); } }
      // the chandeliers, the doors, the flags, the bell
      for (const i in doorMesh) { const m = doorMesh[i]; if (m.t < 0 || m.t >= 1) continue; m.t = Math.min(1, m.t + dt / 0.9); const e = 1 - Math.pow(1 - m.t, 3); m.leaves[0].rotation.y = 1.6 * e; m.leaves[1].rotation.y = -1.6 * e; }
      for (const f of flags) { const a = f.g.attributes.position, b = f.base; for (let i = 0; i < a.count; i++) { const x = b[i * 3], u = x / f.w; a.array[i * 3 + 2] = b[i * 3 + 2] + Math.sin(x * 3.2 - clock * 7 + f.ph) * 0.12 * u * (f.w / 1.6); a.array[i * 3 + 1] = b[i * 3 + 1] - u * u * 0.06 * f.w; } a.needsUpdate = true; }
      if (game.wave !== lastWave) { if (lastWave !== null && bell) for (let i = 0; i < 2; i++) bell.q.push(clock + 0.4 + i * 1.1); lastWave = game.wave; }
      if (bell) { while (bell.q.length && clock >= bell.q[0]) { bell.q.shift(); bell.v += (Math.random() < 0.5 ? 1 : -1) * 2.4; if (Au && Au.bayBell) Au.bayBell(bell.pos, 1); } bell.v += (-16 * bell.a - 1.1 * bell.v) * dt; bell.a += bell.v * dt; bell.piv.rotation.z = bell.a; }
      // the piano: its roll turning, its keys going down by themselves
      if (piano) {
        piano.rollM.map.offset.y -= dt * 0.03; pianoTick();
        const now = au ? Au.ctx.currentTime : 0; while (keyQ.length && now >= keyQ[0][0]) { const k = piano.keys[keyQ.shift()[1] % 12]; if (k) k.t = 0.16; }
        for (const k of piano.keys) { k.t -= dt; k.m.rotation.x = k.t > 0 ? 0.09 : 0; }
      }
      // the dead coming over the side
      for (const z of game.zombies) if (z.state === 'rise' && z.root) climb(z, dt);
      for (const [z, c] of B.climb) if (z.state !== 'rise' || !game.zombies.includes(z)) { if (!c.skip) { z.root.rotation.order = c.ord; z.root.rotation.z = 0; } B.climb.delete(z); }
      // fog banks rolling over the river
      fogN += ((0.5 + 0.5 * Math.sin(clock * 0.037) * Math.sin(clock * 0.013 + 1.3)) - fogN) * Math.min(1, dt);
      if (sc.fog) { sc.fog.far = lerp(46, 96, fogN); sc.fog.near = lerp(3, 10, fogN); }
      T.amb = 0.85 + 0.15 * fogN;
      moonL.castShadow = SS.settings().shadows;
      // sound
      if (au && !game.over) {
        whistleT -= dt; if (whistleT <= 0) { whistleT = rand(70, 130); Au.bayWhistle({ x: STACK_X, y: 17, z: ZC }, 1, rand(2.2, 3.2)); }
        frogT -= dt; if (frogT <= 0) { frogT = rand(3, 9); const s = Math.random() < 0.5 ? -1 : 1; Au.bayFrog({ x: cam.x + rand(-30, 30), y: -0.8, z: ZC + s * rand(24, 40) }, rand(0.5, 1)); }
        owlT -= dt; if (owlT <= 0) { owlT = rand(25, 60); Au.bayOwl({ x: cam.x + rand(-40, 40), y: 12, z: ZC + (Math.random() < 0.5 ? -1 : 1) * rand(35, 55) }, 0.8); }
        const amb = SS.settings().ambience === undefined ? 1 : SS.settings().ambience, t = Au.ctx.currentTime;
        if (loops.engine) {
          const de = Math.min(Math.hypot(cam.x - 7, cam.z - ZC), Math.hypot(cam.x - 60, cam.z - ZC)), rail = Math.min(Math.abs(cam.z - Z0), Math.abs(cam.z - Z1));
          loops.engine.g.gain.setTargetAtTime(0.05 * amb * clamp(1 - de / 32, 0.15, 1), t, 0.3);
          loops.water.g.gain.setTargetAtTime(0.016 * amb * (0.6 + 0.4 * clamp(1 - rail / 6, 0, 1)), t, 0.3);
          loops.wheel.g.gain.setTargetAtTime(0.045 * amb * clamp(1 - Math.abs(cam.x - WX) / 45, 0.1, 1), t, 0.3);
          loops.night.g.gain.setTargetAtTime(0.006 * amb * (0.7 + 0.3 * Math.sin(clock * 0.2)), t, 0.6);
        }
      }
    };
    return T;
  };

  // ---------------- the little lives of the place: fireflies along the banks, cold lights over the water, moths at the lanterns ----------------
  SS.AMBIENCE = SS.AMBIENCE || {};
  SS.AMBIENCE.bayou = function (A, g) {
    const Bo = g.bayou; if (!Bo) return;
    const nF = Math.round(160 * many()), F = A.cloud(nF, 0.13), fd = new Float32Array(nF * 4);
    const putF = (i, first) => { const j = i * 3, s = Math.random() < 0.5 ? -1 : 1; F.pos[j] = first ? rand(-70, 150) : rand(150, 175); F.pos[j + 1] = rand(-0.6, 3.5); F.pos[j + 2] = ZC + s * rand(20, 46); fd[i * 4] = rand(0, 9); fd[i * 4 + 1] = rand(0.5, 1.6); fd[i * 4 + 2] = rand(-0.4, 0.4); fd[i * 4 + 3] = rand(0.2, 0.6); };
    for (let i = 0; i < nF; i++) putF(i, true);
    const nW = 9, W = A.cloud(nW, 0.6), wd = new Float32Array(nW * 3);
    const putW = (i, first) => { const j = i * 3, s = Math.random() < 0.5 ? -1 : 1; W.pos[j] = first ? rand(-40, 140) : rand(140, 160); W.pos[j + 1] = rand(-0.6, 0.4); W.pos[j + 2] = ZC + s * rand(15, 27); wd[j] = rand(0, 9); wd[j + 1] = rand(0.4, 2.2); wd[j + 2] = W.pos[j + 1]; };
    for (let i = 0; i < nW; i++) putW(i, true);
    const Ls = (Bo.lanterns || []).filter((L) => L.kind === 'hang'), nM = Ls.length * 3, Mo = nM ? A.cloud(nM, 0.035, { color: 0xffe6c0 }) : null, md = new Float32Array(nM * 3);
    for (let i = 0; i < nM; i++) { md[i * 3] = rand(0, TAU); md[i * 3 + 1] = rand(2.5, 6) * (Math.random() < 0.5 ? -1 : 1); md[i * 3 + 2] = rand(0.15, 0.4); }
    A.every((dt, cam, t) => {
      for (let i = 0; i < nF; i++) {
        const j = i * 3, k = i * 4; F.pos[j] += (-SPEED + fd[k + 2]) * dt; F.pos[j + 1] += Math.sin(t * fd[k + 1] + fd[k]) * 0.25 * dt; F.pos[j + 2] += Math.sin(t * fd[k + 3] + fd[k]) * 0.3 * dt;
        if (F.pos[j] < -80) putF(i, false);
        const b = Math.max(0, Math.sin(t * fd[k + 1] * 1.7 + fd[k])), f = b * b * b * b; F.col[j] = 0.75 * f; F.col[j + 1] = f; F.col[j + 2] = 0.3 * f;
      }
      F.flush();
      for (let i = 0; i < nW; i++) {
        const j = i * 3; W.pos[j] += (-SPEED + wd[j + 1]) * dt; W.pos[j + 1] = wd[j + 2] + Math.sin(t * 0.9 + wd[j]) * 0.25;
        if (W.pos[j] < -60) putW(i, false);
        const f = 0.45 + 0.35 * Math.sin(t * 1.3 + wd[j]) + 0.2 * Math.sin(t * 5.1 + wd[j] * 2); W.col[j] = 0.45 * f; W.col[j + 1] = f; W.col[j + 2] = 0.8 * f;
      }
      W.flush();
      if (Mo) {
        for (let i = 0; i < nM; i++) {
          const L = Ls[(i / 3) | 0], j = i * 3; md[j] += md[j + 1] * dt;
          Mo.pos[j] = L.pos.x + Math.cos(md[j]) * md[j + 2]; Mo.pos[j + 1] = L.pos.y + Math.sin(md[j] * 1.7) * 0.12; Mo.pos[j + 2] = L.pos.z + Math.sin(md[j]) * md[j + 2];
          const f = L.k > 0.6 ? 1 : 0.3; Mo.col[j] = Mo.col[j + 1] = Mo.col[j + 2] = f;
        }
        Mo.flush();
      }
    });
  };
})(window.SS);
