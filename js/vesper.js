// DEAD HOURS - "Saint Vesper": an original American harbour city, October 1947, on the night its neon would not go out.
// Every sign in the city was bent by one glassblower, and he put something in the tubes. The power station burned down at
// midnight; the signs stayed lit. Whoever sleeps under them does not stay dead.
// One street level (Meridian Avenue, Halcyon Square and its theatre, Scarlet Row, the canal and its works, the lobby of the
// Grand Belvoir), two floors of the hotel above it, and below it the station, the service tunnels and the room where all the
// tubes go down to. The stairs between them are pairs of tiles (the map's links in js/data.js), so there is always a way round.
// The wet streets are real mirrors: the street-side of the city is drawn a second time upside down under ground that is part
// glass. Nothing here adds or removes a light while you play: a few real lights are handed to whichever signs are nearest.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, S = 2, WH = 3.2, PI = Math.PI, TAU = PI * 2;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const memo = new Map();
  const mode = { real: false }; // the rebuilt houses (js/rooms.js) want grain and rounded edges on everything (js/real.js)
  const std = (c, map, rough = 0.8, extra) => {
    let k = c + '|' + (map ? map.uuid : '-') + '|' + rough;
    if (extra) for (const q of Object.keys(extra).sort()) { const v = extra[q]; k += '|' + q + ':' + (v && typeof v === 'object' ? v.uuid || JSON.stringify(v) : v); }
    let m = memo.get(k); if (m) return m; const ex = Object.assign({ plain: true }, extra || {}), kind = ex.kind, grain = ex.grain; delete ex.kind; delete ex.grain; /* grain: which way the wood runs, 1 along x, 2 along z */ memo.set(k, (m = SS.std(c, map, rough, ex)));
    if (mode.real && !ex.transparent && !ex.emissiveMap && ex.emissive === undefined && rough >= 0.15) SS.realMat(m, { kind, grain }); return m;
  };
  const basic = (c, o) => { const k = 'b' + c + JSON.stringify(o || 0); let m = memo.get(k); if (!m) memo.set(k, (m = new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {})))); return m; };
  const geo = (k, f) => SS.geo('vs' + k, f);
  const once = (f) => { let v = null; return () => v || (v = f()); };
  const hsh = (c, r, k = 0) => (((c * 73856093) ^ (r * 19349663) ^ (k * 83492791)) >>> 0) % 997;
  const put = (m, p, x, y, z, ry = 0, sh = true) => { m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = sh; m.receiveShadow = true; p.add(m); return m; };
  const box = (p, w, h, d, mat, x, y, z, ry = 0, sh = true) => put(new THREE.Mesh(mode.real && SS.realLevel() > 1 ? geo(`r${w}_${h}_${d}`, () => SS.bevelBox(w, h, d)) : geo(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat), p, x, y, z, ry, sh);
  const cyl = (p, a, b, h, mat, x, y, z, seg = 10, sh = true) => (mode.real && seg >= 8 && SS.realLevel() > 1 && Math.max(a, b) > 0.05 && (seg = Math.max(seg, 18)), 0) || put(new THREE.Mesh(geo(`c${a}_${b}_${h}_${seg}`, () => new THREE.CylinderGeometry(a, b, h, seg)), mat), p, x, y, z, 0, sh);
  const ball = (p, r, mat, x, y, z, sx = 1, sy = 1, sz = 1, seg = 14) => { const m = put(new THREE.Mesh(geo(`s${r}_${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0))), mat), p, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const plane = (p, w, h, mat, x, y, z, ry = 0, rx = 0) => { const m = put(new THREE.Mesh(geo(`p${w}_${h}`, () => new THREE.PlaneGeometry(w, h)), mat), p, x, y, z, 0, false); m.rotation.set(rx, ry, 0, 'YXZ'); return m; };
  const bar = (p, mat, a, b, r, seg = 6) => { // a round bar from a to b
    const A = new V3(...a), B = new V3(...b), m = new THREE.Mesh(geo('bar' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg)), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize()); m.scale.set(r, A.distanceTo(B), r); m.castShadow = true; p.add(m); return m;
  };
  const grp = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
  const noise = (x, w, h, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const streaks = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { const px = rand(0, w), g = x.createLinearGradient(0, 0, 0, h * rand(0.4, 1)); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px, 0, rand(2, 9), h); } };
  const DECO = 'Oswald, "Bahnschrift", "Arial Narrow", sans-serif', SERIF = 'Georgia, "Times New Roman", serif', SCRIPT = '"Brush Script MT", "Segoe Script", "Snell Roundhand", cursive';
  const surf = (kind, w, h, draw, clean = 0.6) => SS.surf(kind, w, h, draw, { sat: 1, grade: [1, 1, 1], clean });

  // ======================= textures =======================
  // ---- the ground outdoors: its alpha says how much of the street is water (the city upside down shows through) ----
  const puddle = (x, s, dry, wet, n) => { // cut the alpha of what is painted: dry (nearly opaque), with pools
    const im = x.getImageData(0, 0, s, s), d = im.data, A = new Float32Array(s * s).fill(dry);
    for (let i = 0; i < n; i++) {
      const cx = rand(0, s), cy = rand(0, s), rx = rand(s * 0.06, s * 0.24), ry = rx * rand(0.35, 0.9), wob = rand(0, 6);
      for (let y = -rx * 1.4 | 0; y < rx * 1.4; y++) for (let q = -rx * 1.4 | 0; q < rx * 1.4; q++) {
        const a = Math.atan2(y, q), k = 1 + 0.22 * Math.sin(a * 3 + wob) + 0.1 * Math.sin(a * 7 + wob * 2), e = Math.hypot(q / rx, y / ry) / k; if (e > 1) continue;
        const id = (((cy + y | 0) % s + s) % s) * s + (((cx + q | 0) % s + s) % s), v = e < 0.75 ? wet : wet + (dry - wet) * (e - 0.75) / 0.25; if (v < A[id]) A[id] = v;
      }
    }
    for (let i = 0; i < s * s; i++) { const k = (dry - A[i]) / Math.max(0.01, dry - wet); d[i * 4 + 3] = A[i] * 255; d[i * 4] *= 1 - 0.5 * k; d[i * 4 + 1] *= 1 - 0.5 * k; d[i * 4 + 2] *= 1 - 0.42 * k; }
    x.putImageData(im, 0, 0);
  };
  const wetTex = (paint, dry, wet, n) => SS.tex(512, 512, (x, s) => { paint(x, s); puddle(x, s, dry, wet, n); });
  const GROUND = {
    road: () => wetTex((x, s) => {
      x.fillStyle = '#26262b'; x.fillRect(0, 0, s, s); for (let i = 0; i < 26; i++) blot(x, rand(0, s), rand(0, s), rand(20, 90), pick(['12,12,15', '48,48,54', '36,32,34']), 0.45); noise(x, s, s, 9000, 0.14);
      x.strokeStyle = 'rgba(6,6,8,0.8)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { let a = rand(0, s), b = rand(0, s); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 8; k++) x.lineTo(a += rand(-24, 24), b += rand(-24, 24)); x.stroke(); }
    }, 0.8, 0.22, 26),
    walk: () => wetTex((x, s) => {
      x.fillStyle = '#4a474c'; x.fillRect(0, 0, s, s); const n = 4, w = s / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 60 + rand(-9, 9) | 0; x.fillStyle = `rgb(${v + 6},${v + 2},${v + 6})`; x.fillRect(i * w + 2, j * w + 2, w - 4, w - 4); }
      for (let i = 0; i < 14; i++) blot(x, rand(0, s), rand(0, s), rand(16, 60), '16,14,18', 0.4); noise(x, s, s, 6000, 0.12); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(12,10,12,0.7)'; x.beginPath(); x.arc(rand(0, s), rand(0, s), rand(1.5, 4), 0, 7); x.fill(); }
    }, 0.88, 0.34, 16),
    cobble: () => wetTex((x, s) => {
      x.fillStyle = '#141316'; x.fillRect(0, 0, s, s); const n = 38, w = s / n;
      for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const v = 40 + rand(-12, 14) | 0, ox = (j % 2) * w / 2; x.fillStyle = `rgb(${v + 4},${v + 3},${v + 8})`; { const L = i * w * 2 + ox * 2, T = j * w, e = rand(0, 1); x.fillRect(L + 1.4 + e, T + 1.2, w * 2 - 3 - e, w - 2.6); x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(L + 3, T + 2, w * 2 - 8, 2); } }
      for (let i = 0; i < 12; i++) blot(x, rand(0, s), rand(0, s), rand(20, 70), '6,6,8', 0.45);
    }, 0.84, 0.26, 22),
  };
  const FLOORS = {
    carpet: () => surf('fabric', 256, 256, (x, s) => { x.fillStyle = '#4a0d16'; x.fillRect(0, 0, s, s); x.strokeStyle = '#a07a2e'; x.lineWidth = 3; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(i * 64 + 32, j * 64 + 64, 12 + k * 9, PI, 0); x.stroke(); } noise(x, s, s, 5000, 0.14, 0.3); for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), '14,2,4', 0.5); }),
    marble: () => surf('stone', 256, 256, (x, s) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { x.fillStyle = (i + j) % 2 ? '#1c1a1e' : '#b8ae9e'; x.fillRect(i * 128, j * 128, 128, 128); x.save(); x.beginPath(); x.rect(i * 128, j * 128, 128, 128); x.clip(); x.strokeStyle = (i + j) % 2 ? 'rgba(210,200,190,0.25)' : 'rgba(80,70,70,0.3)'; for (let k = 0; k < 7; k++) { let a = i * 128 + rand(0, 128), b = j * 128 + rand(0, 128); x.lineWidth = rand(0.5, 2); x.beginPath(); x.moveTo(a, b); for (let q = 0; q < 6; q++) x.lineTo(a += rand(-24, 24), b += rand(-24, 24)); x.stroke(); } x.restore(); } for (let i = 0; i < 5; i++) blot(x, rand(0, s), rand(0, s), rand(20, 50), '30,20,12', 0.35); }, 0.8),
    check: () => surf('floor', 256, 256, (x, s) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 2 ? '#7a1c22' : '#c6bfae'; x.fillRect(i * 32, j * 32, 32, 32); } noise(x, s, s, 3000, 0.15, 0.2); for (let i = 0; i < 7; i++) blot(x, rand(0, s), rand(0, s), rand(20, 50), '30,20,14', 0.4); }),
    wood: () => surf('wood', 256, 256, (x, s) => { x.fillStyle = '#120b07'; x.fillRect(0, 0, s, s); for (let j = 0; j < 16; j++) { let q = -rand(0, 80); while (q < s) { const w = rand(60, 130), v = rand(-10, 10) | 0; x.fillStyle = `rgb(${74 + v},${48 + v},${30 + v})`; x.fillRect(q, j * 16, w, 15); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(q + w - 1, j * 16, 1.5, 16); q += w; } } noise(x, s, s, 3000, 0.13, 0.3); for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(16, 50), '18,8,4', 0.45); }),
    dance: () => surf('wood', 256, 256, (x, s) => { x.fillStyle = '#120b07'; x.fillRect(0, 0, s, s); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const a = (i + j) % 2; for (let k = 0; k < 4; k++) { const v = rand(-8, 8) | 0; x.fillStyle = `rgb(${120 + v},${78 + v},${40 + v})`; if (a) x.fillRect(i * 32, j * 32 + k * 8, 32, 7.4); else x.fillRect(i * 32 + k * 8, j * 32, 7.4, 32); } } noise(x, s, s, 2400, 0.12, 0.3); for (let i = 0; i < 5; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), '26,10,4', 0.4); }, 0.85),
    concrete: () => surf('concrete', 256, 256, (x, s) => { x.fillStyle = '#454644'; x.fillRect(0, 0, s, s); for (let i = 0; i < 24; i++) blot(x, rand(0, s), rand(0, s), rand(14, 60), pick(['20,22,20', '84,84,78', '40,34,24']), 0.35); noise(x, s, s, 6000, 0.16); x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 2; x.strokeRect(1, 1, s - 2, s - 2); }),
    plat: () => surf('floor', 256, 256, (x, s) => { x.fillStyle = '#77736a'; x.fillRect(0, 0, s, s); noise(x, s, s, 9000, 0.25, 0.4); x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { x.strokeRect(i * 64, 0, 64, s); x.strokeRect(0, i * 64, s, 64); } for (let i = 0; i < 9; i++) blot(x, rand(0, s), rand(0, s), rand(14, 44), '24,20,14', 0.45); }),
    ballast: () => surf('ground', 256, 256, (x, s) => { x.fillStyle = '#1b1918'; x.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { const v = rand(26, 72) | 0; x.fillStyle = `rgb(${v + 6},${v + 2},${v})`; x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(2, 5), rand(2, 4), rand(0, 3), 0, 7); x.fill(); } }),
    black: () => surf('stone', 512, 512, (x, s) => { x.fillStyle = '#0d0a11'; x.fillRect(0, 0, s, s); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = rand(14, 26) | 0; x.fillStyle = `rgb(${v + 3},${v - 3},${v + 7})`; x.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); } x.strokeStyle = 'rgba(190,150,70,0.35)'; for (let i = 0; i < 14; i++) { let a = rand(0, s), b = rand(0, s); x.lineWidth = rand(0.5, 1.8); x.beginPath(); x.moveTo(a, b); for (let q = 0; q < 7; q++) x.lineTo(a += rand(-40, 40), b += rand(-40, 40)); x.stroke(); } }, 0.9),
  };
  const deco = (x, s, y, col) => { x.strokeStyle = col; x.lineWidth = 2; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, y + 16); x.lineTo(i * 32 + 16, y); x.lineTo(i * 32 + 32, y + 16); x.stroke(); x.beginPath(); x.moveTo(i * 32 + 8, y + 16); x.lineTo(i * 32 + 16, y + 8); x.lineTo(i * 32 + 24, y + 16); x.stroke(); } };
  const panelWall = (top, dado, trim, motif) => Object.assign(papered(top, dado, trim, motif), { rel: { type: 'panel', y: 0.64, dado, rail: 0 } });
  const papered = (top, dado, trim, motif) => surf('plaster', 256, 256, (x, s) => { // a papered wall over a wood dado, a gold line between them
    x.fillStyle = top; x.fillRect(0, 0, s, s); if (motif) motif(x, s); streaks(x, s, s * 0.6, 9, 0.22); noise(x, s, s, 1800, 0.08, 0.3);
    const y = s * 0.64; x.fillStyle = dado; x.fillRect(0, y, s, s - y); for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 3; x.strokeRect(i * 64 + 8, y + 14, 48, s - y - 26); x.strokeStyle = 'rgba(255,255,255,0.09)'; x.lineWidth = 1; x.strokeRect(i * 64 + 10, y + 16, 44, s - y - 30); }
    x.fillStyle = trim; x.fillRect(0, y - 4, s, 5); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, s - 10, s, 10); x.fillStyle = trim; x.fillRect(0, 0, s, 4);
    for (let i = 0; i < 3; i++) blot(x, rand(0, s), rand(0, s), rand(20, 60), '20,10,6', 0.35);
  });
  const damask = (col) => (x, s) => { x.fillStyle = col; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const a = i * 46 + (j % 2) * 23, b = j * 28 + 10; x.beginPath(); x.ellipse(a, b, 7, 12, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(a - 10, b + 4, 5, 2.4, 0.6, 0, 7); x.ellipse(a + 10, b + 4, 5, 2.4, -0.6, 0, 7); x.fill(); } };
  const stripes = (col) => (x, s) => { x.fillStyle = col; for (let i = 0; i < 16; i++) x.fillRect(i * 16, 0, 7, s * 0.64); };
  const brick = (base, mort, soot = 0.35) => surf('brick', 256, 256, (x, s) => { x.fillStyle = mort; x.fillRect(0, 0, s, s); for (let j = 0; j < 32; j++) for (let i = -1; i < 11; i++) { const v = rand(-16, 14) | 0; x.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.7 | 0},${base[2] + v * 0.6 | 0})`; x.fillRect(i * 25.6 + (j % 2) * 12.8 + 1, j * 8 + 1, 23.6, 6.4); } streaks(x, s, s, 12, soot * 0.7); for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(20, 70), '8,6,6', soot); });
  const subway = () => surf('floor', 256, 256, (x, s) => { x.fillStyle = '#6e6a5e'; x.fillRect(0, 0, s, s); for (let j = 0; j < 20; j++) for (let i = -1; i < 10; i++) { const v = rand(-8, 6) | 0, band = j === 5 || j === 6; x.fillStyle = band ? `rgb(${26 + v},${84 + v},${80 + v})` : `rgb(${206 + v},${200 + v},${182 + v})`; x.fillRect(i * 28 + (j % 2) * 14 + 0.8, j * 12.8 + 0.8, 26.4, 11.2); } streaks(x, s, s, 14, 0.3); for (let i = 0; i < 7; i++) blot(x, rand(0, s), rand(0, s), rand(16, 60), '40,30,16', 0.4); });
  const WALLS = {
    theatre: () => panelWall('#4c0e18', '#2a1610', '#b08a3a', damask('rgba(120,30,40,0.8)')), hotel: () => panelWall('#3d4a3c', '#2c1a10', '#b8923e', stripes('rgba(80,96,74,0.6)')), room: () => panelWall('#6a5f4a', '#3a2618', '#8a7440', damask('rgba(110,86,54,0.6)')),
    club: () => panelWall('#2c1238', '#140a16', '#a06ad0', (x, s) => { for (let i = 0; i < 12; i++) { const g = x.createLinearGradient(i * 21.3, 0, i * 21.3 + 21.3, 0); g.addColorStop(0, '#1a0922'); g.addColorStop(0.5, '#4a2060'); g.addColorStop(1, '#1a0922'); x.fillStyle = g; x.fillRect(i * 21.3, 0, 21.4, s * 0.64); } }),
    gold: () => panelWall('#8a7650', '#3a2414', '#d8b048', (x, s) => { deco(x, s, 20, 'rgba(230,200,120,0.5)'); deco(x, s, 70, 'rgba(230,200,120,0.3)'); }), wood: () => panelWall('#4a3a26', '#2e1c10', '#6a5028', stripes('rgba(60,44,28,0.7)')), pink: () => panelWall('#5a2434', '#2a1014', '#c07a50', damask('rgba(130,50,70,0.6)')),
    diner: () => surf('floor', 256, 256, (x, s) => { x.fillStyle = '#b8c4b8'; x.fillRect(0, 0, s, s); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const v = rand(-8, 6) | 0; x.fillStyle = j === 6 ? '#8a1c22' : j > 6 ? `rgb(${158 + v},${190 + v},${176 + v})` : `rgb(${206 + v},${202 + v},${184 + v})`; x.fillRect(i * 16 + 0.7, j * 16 + 0.7, 14.6, 14.6); } streaks(x, s, s, 9, 0.25); }),
    brick: () => brick([92, 48, 38], '#2a2422'), grim: () => brick([58, 54, 52], '#191817', 0.5), subway,
    black: () => surf('stone', 256, 256, (x, s) => { x.fillStyle = '#0b080e'; x.fillRect(0, 0, s, s); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const v = rand(13, 25) | 0; x.fillStyle = `rgb(${v + 4},${v - 2},${v + 8})`; x.fillRect(i * 128 + (j % 2) * 64 + 2, j * 64 + 2, 124, 60); } x.fillStyle = 'rgba(200,160,70,0.5)'; x.fillRect(0, 62, s, 3); x.fillRect(0, 190, s, 3); x.strokeStyle = 'rgba(200,160,70,0.4)'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(i * 64 + 32, 126, 18, 0, 7); x.moveTo(i * 64 + 32, 108); x.lineTo(i * 64 + 32, 144); x.stroke(); } }, 0.9),
  };
  // ---- the buildings: 16 m x 25.6 m of wall, 8 bays by 8 floors, some of the windows lit ----
  const facade = (o) => {
    const N = SS.mobile ? 512 : 1024, E = SS.canvas(N / 2, N / 2, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, N, N); }), e = E.getContext('2d'); e.scale(0.5, 0.5);
    const map = SS.tex(N, N, (x, s) => {
      x.fillStyle = o.wall; x.fillRect(0, 0, s, s); const b = s / 8;
      if (o.brick) for (let j = 0; j < 128; j++) for (let i = -1; i < 44; i++) { const v = rand(-10, 10) | 0; x.fillStyle = `rgba(${o.brick[0] + v},${o.brick[1] + v},${o.brick[2] + v},1)`; x.fillRect(i * s / 44 + (j % 2) * s / 88, j * s / 128, s / 44 - 1, s / 128 - 1); }
      if (o.pier) for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * b - b * 0.12, 0, i * b + b * 0.12, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.5, o.pier); g.addColorStop(1, 'rgba(0,0,0,0.35)'); x.fillStyle = g; x.fillRect(i * b - b * 0.12, 0, b * 0.24, s); if (!i) x.fillRect(s - b * 0.12, 0, b * 0.24, s); }
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const w = b * o.ww, h = b * o.wh, wx = i * b + (b - w) / 2, wy = j * b + (b - h) * 0.45, r = Math.random();
        x.fillStyle = o.sill; x.fillRect(wx - 4, wy - 5, w + 8, h + 12); x.fillStyle = '#07080d'; x.fillRect(wx, wy, w, h);
        const g = x.createLinearGradient(wx, wy, wx + w, wy + h); g.addColorStop(0, 'rgba(110,100,160,0.28)'); g.addColorStop(0.5, 'rgba(30,30,50,0.1)'); g.addColorStop(1, 'rgba(120,60,110,0.16)'); x.fillStyle = g; x.fillRect(wx, wy, w, h);
        if (r < o.lit) { // somebody left a light on: a lamp low behind a blind, a bare bulb, a curtain
          const c = pick(o.cols), k = Math.random(), bl = h * rand(0, 0.6), eg = e.createLinearGradient(0, wy, 0, wy + h); eg.addColorStop(0, `rgba(${c},${0.35 + k * 0.3})`); eg.addColorStop(1, `rgba(${c},${0.7 + k * 0.3})`); e.fillStyle = eg; e.fillRect(wx, wy, w, h);
          e.fillStyle = 'rgba(0,0,0,0.55)'; e.fillRect(wx, wy, w, bl); if (k > 0.5) { e.fillStyle = 'rgba(0,0,0,0.35)'; e.fillRect(wx, wy, w * 0.22, h); e.fillRect(wx + w * 0.78, wy, w * 0.22, h); } if (k < 0.12) { e.fillStyle = '#000'; e.beginPath(); e.arc(wx + w / 2, wy + h * 0.5, w * 0.13, 0, 7); e.fill(); e.fillRect(wx + w * 0.3, wy + h * 0.6, w * 0.4, h * 0.4); }
          x.fillStyle = `rgba(${c},0.3)`; x.fillRect(wx, wy, w, h);
        } else if (r > 0.94) { x.fillStyle = '#2c2218'; for (let k = 0; k < 3; k++) { x.save(); x.translate(wx + w / 2, wy + h * (0.2 + k * 0.3)); x.rotate(rand(-0.25, 0.25)); x.fillRect(-w * 0.6, -4, w * 1.2, 8); x.restore(); } }
        for (const q of [x, e]) { q.fillStyle = q === e ? '#000' : o.frame; q.fillRect(wx + w / 2 - 1.5, wy, 3, h); q.fillRect(wx, wy + h * 0.48, w, 3); }
        x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(wx - 4, wy + h + 7, w + 8, 5);
        if (o.spandrel) { x.strokeStyle = o.spandrel; x.lineWidth = 2; const sy = wy + h + 10; x.beginPath(); for (let k = 0; k < 3; k++) { x.moveTo(wx + k * w / 3, sy + b * 0.16); x.lineTo(wx + (k + 0.5) * w / 3, sy); x.lineTo(wx + (k + 1) * w / 3, sy + b * 0.16); } x.stroke(); }
      }
      streaks(x, s, s, 40, 0.14); noise(x, s, s, 9000, 0.09, 0.4); for (let i = 0; i < 12; i++) blot(x, rand(0, s), rand(0, s), rand(40, 160), '4,4,8', 0.3);
    });
    const em = new THREE.CanvasTexture(E); em.wrapS = em.wrapT = THREE.RepeatWrapping; em.anisotropy = 4;
    return SS.std(0xffffff, map, 0.9, { plain: true, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0.9 });
  };
  const WARM = ['255,190,110', '255,170,90', '255,214,150', '255,150,70'], ODD = ['255,60,70', '190,90,255', '90,190,255', '255,170,90'];
  const STYLE = {
    lime: { wall: '#4e4a4c', pier: 'rgba(120,112,112,0.55)', ww: 0.46, wh: 0.66, sill: '#5c5658', frame: '#17161a', lit: 0.2, cols: WARM, spandrel: 'rgba(170,150,110,0.45)' },
    brick: { wall: '#241a18', brick: [70, 40, 34], ww: 0.42, wh: 0.58, sill: '#6a6058', frame: '#1c1512', lit: 0.16, cols: WARM },
    deco: { wall: '#262a36', pier: 'rgba(90,96,120,0.6)', ww: 0.5, wh: 0.7, sill: '#363a48', frame: '#101218', lit: 0.18, cols: WARM.concat('140,200,255'), spandrel: 'rgba(120,130,170,0.5)' },
    scarlet: { wall: '#2a1218', brick: [64, 26, 34], ww: 0.44, wh: 0.6, sill: '#4a2a2c', frame: '#14080c', lit: 0.4, cols: ODD },
    works: { wall: '#1c1c1e', brick: [48, 42, 42], ww: 0.7, wh: 0.52, sill: '#3a3836', frame: '#26241f', lit: 0.07, cols: ['255,150,60', '150,200,190'] },
  };
  // ---- the street front of the buildings: twelve fronts, 4 m x 3.2 m each ----
  const FRONTS = ['tailor', 'radio', 'stone', 'shutter', 'hats', 'lobby', 'ads', 'broken', 'curtain', 'beads', 'brick', 'works'];
  const frontMat = () => {
    const W = 2048, H = 1536, w = 512, h = 512, E = SS.canvas(W / 2, H / 2, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); }), e = E.getContext('2d'); e.scale(0.5, 0.5);
    const map = SS.tex(W, H, (x) => {
      const pane = (a, b, c, d, col, k = 0.8) => { x.fillStyle = '#08080c'; x.fillRect(a, b, c, d); if (col) { const g = e.createLinearGradient(0, b, 0, b + d); g.addColorStop(0, `rgba(${col},${k})`); g.addColorStop(1, `rgba(${col},${k * 0.35})`); e.fillStyle = g; e.fillRect(a, b, c, d); } };
      const dark = (f) => { for (const q of [x, e]) { q.fillStyle = q === e ? '#000' : '#0a0809'; q.strokeStyle = q.fillStyle; f(q); } };
      const frame = (a, b, c, d, col, t = 8) => { x.strokeStyle = col; x.lineWidth = t; x.strokeRect(a, b, c, d); e.strokeStyle = '#000'; e.lineWidth = t; e.strokeRect(a, b, c, d); };
      const door = (a, col, glass) => { x.fillStyle = col; x.fillRect(a, 150, 110, 362); frame(a, 150, 110, 362, 'rgba(0,0,0,0.8)', 6); pane(a + 18, 172, 74, 190, glass, 0.5); x.fillStyle = '#b89040'; x.fillRect(a + 88, 370, 8, 40); };
      const mannequin = (cx, by, s, hat) => dark((q) => { q.beginPath(); q.ellipse(cx, by - 250 * s, 17 * s, 23 * s, 0, 0, 7); q.fill(); q.fillRect(cx - 7 * s, by - 232 * s, 14 * s, 24 * s); q.beginPath(); q.moveTo(cx - 46 * s, by - 206 * s); q.quadraticCurveTo(cx, by - 222 * s, cx + 46 * s, by - 206 * s); q.lineTo(cx + 34 * s, by - 90 * s); q.lineTo(cx + 44 * s, by); q.lineTo(cx - 44 * s, by); q.lineTo(cx - 34 * s, by - 90 * s); q.fill(); if (hat) { q.beginPath(); q.ellipse(cx, by - 264 * s, 34 * s, 7 * s, 0, 0, 7); q.fill(); q.fillRect(cx - 19 * s, by - 290 * s, 38 * s, 26 * s); } });
      FRONTS.forEach((id, i) => {
        const ox = (i % 4) * w, oy = Math.floor(i / 4) * h; for (const q of [x, e]) { q.save(); q.translate(ox, oy); q.beginPath(); q.rect(0, 0, w, h); q.clip(); }
        const base = { tailor: '#1d3a34', radio: '#3a1a18', hats: '#2a2238', broken: '#2a2622', lobby: '#4a4648', stone: '#454246', ads: '#33211d', shutter: '#3c3836', curtain: '#3a1220', beads: '#28122e', brick: '#33211d', works: '#26221f' }[id];
        x.fillStyle = base; x.fillRect(0, 0, w, h);
        if (['ads', 'brick', 'works', 'curtain'].includes(id)) for (let j = 0; j < 40; j++) for (let k = -1; k < 13; k++) { const v = rand(-10, 10) | 0, B = id === 'curtain' ? [66, 26, 36] : id === 'works' ? [46, 40, 38] : [74, 42, 35]; x.fillStyle = `rgb(${B[0] + v},${B[1] + v},${B[2] + v})`; x.fillRect(k * 42 + (j % 2) * 21, j * 12.8, 40, 11); }
        if (id === 'stone' || id === 'lobby') for (let j = 0; j < 6; j++) for (let k = -1; k < 3; k++) { const v = 66 + rand(-7, 7) | 0; x.fillStyle = `rgb(${v + 4},${v},${v + 3})`; x.fillRect(k * 256 + (j % 2) * 128 + 2, j * 86 + 2, 252, 82); }
        if (['tailor', 'radio', 'hats', 'broken'].includes(id)) {
          x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 430, w, 82); x.strokeStyle = 'rgba(210,170,80,0.5)'; x.lineWidth = 3; x.strokeRect(18, 444, 330, 54); x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(0, 0, w, 92); x.strokeStyle = 'rgba(210,170,80,0.7)'; x.strokeRect(10, 12, w - 20, 68);
          const T = { tailor: 'VAIL & DAUGHTERS · TAILORS', radio: 'RADIO · PHONOGRAPH · REPAIR', hats: 'MISS ORLA · MILLINERY', broken: 'CLOSING SALE' }[id]; x.fillStyle = '#d8b868'; x.font = `bold 34px ${DECO}`; x.textAlign = 'center'; x.fillText(T, w / 2, 58);
          pane(18, 110, 330, 320, id === 'broken' ? '120,14,20' : id === 'radio' ? '255,150,70' : id === 'hats' ? '230,150,220' : '255,206,130', id === 'broken' ? 0.4 : 0.95); door(384, base, id === 'broken' ? null : '255,190,110');
          if (id === 'tailor') { mannequin(90, 428, 1.05, 1); mannequin(200, 428, 1.12, 0); mannequin(296, 428, 0.98, 1); }
          if (id === 'radio') for (let k = 0; k < 6; k++) dark((q) => { const a = 34 + (k % 3) * 104, b = 250 + (k / 3 | 0) * 98; q.beginPath(); q.moveTo(a, b + 74); q.lineTo(a, b + 24); q.quadraticCurveTo(a + 42, b - 26, a + 84, b + 24); q.lineTo(a + 84, b + 74); q.fill(); if (q === e) { q.fillStyle = 'rgba(255,190,90,0.9)'; q.fillRect(a + 24, b + 44, 36, 9); } });
          if (id === 'hats') for (let k = 0; k < 5; k++) dark((q) => { const a = 58 + k * 62, b = 330 + (k % 2) * 40; q.fillRect(a - 3, b, 6, 100); q.beginPath(); q.ellipse(a, b, 34, 7, 0, 0, 7); q.fill(); q.beginPath(); q.ellipse(a, b - 6, 18, 22, 0, PI, 0); q.fill(); });
          if (id === 'broken') { x.fillStyle = 'rgba(150,170,200,0.35)'; for (let k = 0; k < 9; k++) { const p = rand(20, 340); x.beginPath(); x.moveTo(p, 110); x.lineTo(p + rand(-20, 20), 110 + rand(40, 190)); x.lineTo(p + rand(16, 40), 110); x.fill(); } mannequin(180, 428, 1.1, 0); }
          x.strokeStyle = 'rgba(255,255,255,0.09)'; x.lineWidth = 16; x.beginPath(); x.moveTo(80, 430); x.lineTo(190, 110); x.moveTo(130, 430); x.lineTo(240, 110); x.stroke(); frame(18, 110, 330, 320, '#8a6a2e', 7);
        } else if (id === 'shutter') { x.fillStyle = '#4a4644'; x.fillRect(20, 60, 472, 452); for (let y = 66; y < h; y += 14) { x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(20, y, 472, 4); x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(20, y + 5, 472, 2); } x.fillStyle = 'rgba(150,20,30,0.85)'; x.font = `bold 60px ${DECO}`; x.textAlign = 'center'; x.fillText('DO NOT SLEEP', w / 2, 300); x.fillRect(120, 306, 5, 60); x.fillRect(300, 306, 4, 90); }
        else if (id === 'lobby') { pane(176, 100, 160, 412, '255,190,100', 0.75); frame(176, 100, 160, 412, '#c09a48', 12); for (const q of [x, e]) { q.fillStyle = q === e ? '#000' : '#c09a48'; q.fillRect(251, 100, 10, 412); } x.strokeStyle = '#c09a48'; x.lineWidth = 5; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(256, 14); x.lineTo(256 + (k - 1.5) * 90, 92); x.stroke(); } for (const a of [60, 400]) { x.fillStyle = '#c09a48'; x.fillRect(a, 200, 52, 12); blot(e, a + 26, 160, 60, '255,200,120', 0.95); x.fillStyle = '#ffe2b0'; x.fillRect(a + 14, 140, 24, 60); } }
        else if (id === 'ads') { const P = [['#c8b488', '#7a1a1e', 'MARROW', 'COFFIN VARNISH', 'smooth to the end'], ['#2a4a5a', '#f0d890', 'ST. VESPER', 'GIN', 'it remembers you'], ['#d8cfae', '#1c1c22', 'MISSING', 'ODILE MARROW', 'last seen singing']]; P.forEach((p, k) => { const a = 20 + k * 164, b = 120 + (k % 2) * 30; x.save(); x.translate(a, b); x.rotate(rand(-0.03, 0.03)); x.fillStyle = p[0]; x.fillRect(0, 0, 146, 214); x.fillStyle = p[1]; x.textAlign = 'center'; x.font = `bold 27px ${DECO}`; x.fillText(p[2], 73, 38, 130); x.font = `bold 20px ${DECO}`; x.fillText(p[3], 73, 180, 130); x.font = `italic 14px ${SERIF}`; x.fillText(p[4], 73, 202, 130); x.beginPath(); x.ellipse(73, 98, 25, 32, 0, 0, 7); x.fill(); x.fillStyle = p[0]; if (k === 1) x.fillRect(66, 70, 14, 60); else { x.beginPath(); x.arc(64, 94, 4, 0, 7); x.arc(82, 94, 4, 0, 7); x.fill(); } x.restore(); }); x.fillStyle = 'rgba(20,14,12,0.6)'; for (let k = 0; k < 20; k++) x.fillRect(rand(0, w), rand(100, 380), rand(6, 26), rand(4, 14)); }
        else if (id === 'curtain') { for (const [a, c] of [[34, '255,60,90'], [292, '200,70,255']]) { pane(a, 120, 186, 230, c, 0.95); for (const q of [x, e]) for (let k = 0; k < 9; k++) { q.fillStyle = q === e ? 'rgba(0,0,0,0.3)' : 'rgba(110,20,40,0.7)'; q.fillRect(a + k * 21, 120, 10, 230); } frame(a, 120, 186, 230, '#1a0a0e', 10); x.fillStyle = '#6a5048'; x.fillRect(a - 12, 352, 210, 14); } dark((q) => { q.beginPath(); q.ellipse(384, 236, 20, 27, 0, 0, 7); q.fill(); q.beginPath(); q.moveTo(334, 350); q.quadraticCurveTo(340, 268, 384, 266); q.quadraticCurveTo(428, 268, 434, 350); q.fill(); }); }
        else if (id === 'beads') { pane(170, 130, 172, 382, '255,40,120', 0.8); for (const q of [x, e]) for (let k = 0; k < 17; k++) for (let y = 130; y < 500; y += 11) { q.fillStyle = q === e ? 'rgba(0,0,0,0.75)' : pick(['#c08a30', '#8a2a4a', '#4a2a6a']); q.beginPath(); q.arc(175 + k * 10.4 + Math.sin(y * 0.02 + k) * 3, y, 3.4, 0, 7); q.fill(); } frame(170, 130, 172, 382, '#b88a3a', 12); for (const a of [50, 420]) { x.fillStyle = '#b88a3a'; x.fillRect(a, 230, 40, 8); blot(e, a + 20, 200, 50, '255,60,120', 0.9); x.fillStyle = '#ff9ac0'; x.beginPath(); x.arc(a + 20, 205, 15, 0, 7); x.fill(); } }
        else if (id === 'works') { x.fillStyle = '#3a3029'; x.fillRect(90, 90, 332, 422); for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(90 + k * 56, 90, 4, 422); } x.strokeStyle = '#1a1512'; x.lineWidth = 16; x.strokeRect(98, 98, 316, 408); x.beginPath(); x.moveTo(98, 98); x.lineTo(414, 506); x.stroke(); x.fillStyle = '#6a5a40'; x.font = `bold 40px ${DECO}`; x.textAlign = 'center'; x.fillText('No. ' + (hsh(i, 3) % 40), 256, 66); }
        else if (id === 'stone') { x.fillStyle = '#121114'; x.fillRect(196, 210, 120, 130); x.fillStyle = '#8a7a58'; for (let k = 0; k < 6; k++) x.fillRect(204 + k * 20, 210, 6, 130); }
        for (let k = 0; k < 5; k++) blot(x, rand(0, w), rand(0, h), rand(30, 110), '4,3,4', 0.3); const g = x.createLinearGradient(0, h - 120, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)'); x.fillStyle = g; x.fillRect(0, h - 120, w, 120);
        x.restore(); e.restore();
      });
    });
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; const em = new THREE.CanvasTexture(E); em.anisotropy = 4;
    return SS.std(0xffffff, map, 0.7, { plain: true, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 1 });
  };
  const softTex = once(() => SS.tex(128, 128, (x, s) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.5)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.fillStyle = g; x.fillRect(0, 0, s, s); }));

  // ---- neon: every sign is a word or a picture bent in glass, all on one sheet; [id, w m, h m, colour, draw or text, font] ----
  const C = { red: '#ff2a3c', pink: '#ff3aa0', vio: '#a24aff', blue: '#3a8aff', cyan: '#2ff0ff', amb: '#ffa030', grn: '#3aff9a', wht: '#ffe8d0' };
  const T1 = (s, font = DECO, it = '') => ({ s, font, it }), V1 = (s) => ({ s, v: 1, font: DECO, it: '' });
  const NEON = [
    ['halcyon', 1.5, 9.4, C.red, V1('HALCYON')], ['halcyon2', 8.6, 1.7, C.amb, T1('Halcyon', SCRIPT)], ['belvoir', 1.7, 13, C.vio, V1('BELVOIR')], ['hotel', 3.4, 1.1, C.red, T1('HOTEL')], ['grand', 7.2, 1.3, C.amb, T1('The Grand Belvoir', SCRIPT)],
    ['automat', 4.4, 1.0, C.cyan, T1('AUTOMAT')], ['eat', 2.0, 1.1, C.red, T1('EAT')], ['pawn', 1.0, 3.6, C.amb, V1('PAWN')], ['balls', 1.0, 1.1, C.amb, 'balls'], ['bar', 1.0, 2.6, C.red, V1('BAR')], ['violet', 5.4, 1.4, C.vio, T1('Violet Hour', SCRIPT)], ['glass', 1.3, 1.9, C.pink, 'glass'],
    ['moth', 2.6, 2.0, C.cyan, 'moth'], ['moth2', 3.2, 0.7, C.amb, T1('MOTH & FLAME')], ['dance', 1.0, 4.4, C.pink, V1('DANCING')], ['tattoo', 2.6, 0.8, C.grn, T1('TATTOO')], ['eye', 1.9, 1.5, C.vio, 'eye'], ['odile', 3.0, 0.9, C.pink, T1('Madame Odile', SCRIPT)], ['rooms', 1.0, 3.2, C.blue, V1('ROOMS')],
    ['night', 3.8, 0.8, C.cyan, T1('OPEN ALL NIGHT')], ['marrow', 7.6, 1.5, C.red, T1('MARROW & SONS')], ['fish', 3.0, 1.5, C.cyan, 'fish'], ['station', 3.0, 0.8, C.blue, T1('MERIDIAN ST.')], ['arrow', 1.6, 0.9, C.red, 'arrow'], ['trust', 4.6, 0.9, C.wht, T1('ST. VESPER TRUST')], ['cola', 3.0, 1.2, C.red, T1('Nightjar Cola', SCRIPT)],
    ['cig', 3.6, 1.0, C.amb, T1('LAMPLIGHTERS')], ['moon', 2.4, 2.4, C.wht, 'moon'], ['notes', 1.6, 1.6, C.blue, 'notes'], ['loans', 2.2, 0.7, C.grn, T1('LOANS')], ['drugs', 1.0, 3.6, C.grn, V1('DRUGS')], ['stage', 2.4, 0.6, C.red, T1('STAGE DOOR')], ['nov', 2.6, 0.7, C.red, T1('NO VACANCY')], ['liq', 1.0, 3.6, C.red, V1('LIQUOR')], ['lucky', 2.4, 1.0, C.grn, T1('LUCKY 13')],
    ['down', 9.0, 1.7, C.red, T1('COME DOWN')], ['sing', 4.0, 1.3, C.red, T1('she is singing', SCRIPT)], ['awake', 1.0, 4.4, C.red, V1('AWAKE')],
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => ['g' + i, 1.15, 1.15, [C.amb, C.red, C.pink, C.cyan, C.grn, C.vio, C.wht][i], 'glyph' + i]),
  ];
  const neonDraw = (x, w, h, col, what) => { // the tube three times: its glow, the glass, the white-hot gas inside
    const path = (f) => { x.lineCap = x.lineJoin = 'round'; for (const [lw, c, b] of [[9, col, 26], [6, col, 10], [2.6, '#ffffff', 5]]) { x.lineWidth = lw; x.strokeStyle = c; x.shadowColor = col; x.shadowBlur = b; f(); } x.shadowBlur = 0; };
    const L = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a * w, b * h) : x.moveTo(a * w, b * h))); x.stroke(); }, O = (a, b, r, s = 0, e = 7) => { x.beginPath(); x.arc(a * w, b * h, r * h, s, e); x.stroke(); };
    if (what.s) {
      x.textAlign = 'center'; x.textBaseline = 'middle';
      if (what.v) { const n = what.s.length, st = h / (n + 0.5), fs = Math.min(st * 0.86, w * 0.9); x.font = `bold ${fs}px ${what.font}`; path(() => [...what.s].forEach((c, i) => x.strokeText(c, w / 2, st * (i + 0.8)))); }
      else { let fs = h * 0.66; x.font = `bold ${fs}px ${what.font}`; while (x.measureText(what.s).width > w * 0.9 && fs > 8) { fs *= 0.95; x.font = `bold ${fs}px ${what.font}`; } path(() => x.strokeText(what.s, w / 2, h * 0.53)); }
      return;
    }
    path(() => {
      if (what === 'glass') { L([0.12, 0.1], [0.88, 0.1], [0.5, 0.52], [0.12, 0.1]); L([0.5, 0.52], [0.5, 0.88]); L([0.25, 0.9], [0.75, 0.9]); O(0.62, 0.26, 0.045); L([0.62, 0.26], [0.86, 0.02]); }
      else if (what === 'moth') { for (const s of [-1, 1]) { const X = (a) => 0.5 + a * s; L([X(0.03), 0.3], [X(0.42), 0.1], [X(0.46), 0.34], [X(0.22), 0.54], [X(0.03), 0.5]); L([X(0.03), 0.54], [X(0.3), 0.62], [X(0.24), 0.88], [X(0.03), 0.66]); L([X(0.02), 0.24], [X(0.12), 0.06]); O(X(0.28), 0.3, 0.06); } L([0.5, 0.24], [0.5, 0.78]); }
      else if (what === 'eye') { x.beginPath(); x.moveTo(w * 0.06, h * 0.5); x.quadraticCurveTo(w * 0.5, -h * 0.02, w * 0.94, h * 0.5); x.quadraticCurveTo(w * 0.5, h * 1.02, w * 0.06, h * 0.5); x.stroke(); O(0.5, 0.5, 0.2); O(0.5, 0.5, 0.07); }
      else if (what === 'fish') { x.beginPath(); x.ellipse(w * 0.22, h * 0.5, w * 0.12, h * 0.3, 0, 0, 7); x.stroke(); O(0.18, 0.42, 0.05); L([0.34, 0.5], [0.8, 0.5]); for (let i = 0; i < 5; i++) L([0.42 + i * 0.08, 0.5 - 0.28 + i * 0.03], [0.4 + i * 0.08, 0.5 + 0.28 - i * 0.03]); L([0.8, 0.5], [0.94, 0.22], [0.9, 0.5], [0.94, 0.78], [0.8, 0.5]); }
      else if (what === 'arrow') { L([0.08, 0.36], [0.55, 0.36], [0.55, 0.14], [0.93, 0.5], [0.55, 0.86], [0.55, 0.64], [0.08, 0.64], [0.08, 0.36]); }
      else if (what === 'moon') { O(0.5, 0.5, 0.42, 0.9, 5.4); O(0.68, 0.46, 0.34, 1.35, 4.9); O(0.33, 0.44, 0.03); L([0.26, 0.64], [0.36, 0.68], [0.44, 0.62]); }
      else if (what === 'notes') { O(0.28, 0.78, 0.1); O(0.74, 0.7, 0.1); L([0.38, 0.78], [0.38, 0.2], [0.84, 0.1], [0.84, 0.7]); L([0.38, 0.32], [0.84, 0.22]); }
      else if (what === 'balls') { O(0.5, 0.28, 0.17); O(0.27, 0.68, 0.17); O(0.73, 0.68, 0.17); }
      else { // the seven signs: one circle each, and something in it
        const k = +what.slice(5), P = (a, r) => [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r]; O(0.5, 0.5, 0.42);
        if (k === 0) { L(P(-PI / 2, 0.42), P(PI / 2, 0.42)); O(0.5, 0.36, 0.13); } if (k === 1) { O(0.5, 0.5, 0.2, 0, PI); L([0.24, 0.36], [0.4, 0.36]); L([0.6, 0.36], [0.76, 0.36]); } if (k === 2) { L(P(-PI / 2, 0.36), P(PI / 6, 0.36), P(5 * PI / 6, 0.36), P(-PI / 2, 0.36)); O(0.5, 0.5, 0.08); }
        if (k === 3) for (let i = 0; i < 3; i++) { x.beginPath(); for (let q = 0; q <= 16; q++) x.lineTo((0.2 + q / 16 * 0.6) * w, (0.36 + i * 0.14 + Math.sin(q / 16 * TAU) * 0.04) * h); x.stroke(); } if (k === 4) { L([0.5, 0.14], [0.5, 0.86]); for (let i = 0; i < 3; i++) L([0.3, 0.3 + i * 0.14], [0.5, 0.44 + i * 0.14], [0.7, 0.3 + i * 0.14]); }
        if (k === 5) { L([0.26, 0.7], [0.26, 0.4], [0.38, 0.54], [0.5, 0.28], [0.62, 0.54], [0.74, 0.4], [0.74, 0.7], [0.26, 0.7]); } if (k === 6) { for (let i = 0; i < 7; i++) L([0.5, 0.5], P(i / 7 * TAU - PI / 2, 0.36)); O(0.5, 0.5, 0.14); }
      }
    });
  };
  const NUV = {}; let NTEX = null;
  const neonTex = () => {
    if (NTEX) return NTEX; const N = SS.mobile ? 1024 : 2048, M = N / 2048 * 100, list = NEON.map((n) => [n, Math.ceil(n[1] * M * (n[2] > 9 ? 0.75 : 1)), Math.ceil(n[2] * M * (n[2] > 9 ? 0.75 : 1))]).sort((a, b) => b[2] - a[2]);
    return (NTEX = SS.tex(N, N, (x) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, N, N); const free = []; let X = 4, Y = 4, row = 0;
      for (const [n, w, h] of list) { // shelves, tallest first; what is left beside a shorter one is used up by the small ones
        let at = null; for (const f of free) if (f[2] >= w + 6 && f[3] >= h + 6) { at = [f[0], f[1]]; f[1] += h + 8; f[3] -= h + 8; break; }
        if (!at) { if (X + w > N - 4) { X = 4; Y += row + 8; row = 0; } at = [X, Y]; row = Math.max(row, h); if (row - h > 40) free.push([X, Y + h + 8, w, row - h - 8]); X += w + 8; }
        if (at[1] + h > N) console.warn('neon sheet is full at', n[0]);
        x.save(); x.translate(at[0], at[1]); x.beginPath(); x.rect(-3, -3, w + 6, h + 6); x.clip(); neonDraw(x, w, h, n[3], n[4]); x.restore(); NUV[n[0]] = [at[0] / N, 1 - (at[1] + h) / N, (at[0] + w) / N, 1 - at[1] / N, n[1], n[2], n[3]];
      }
    }));
  };
  const VESPER = SS.VesperKit = { mode, panelWall, damask, stripes, brick, surf, std, basic, geo, box, cyl, ball, plane, bar, grp, noise, blot, streaks, DECO, SERIF, SCRIPT, GROUND, FLOORS, WALLS, STYLE, FRONTS, facade, frontMat, softTex, neonTex, NUV, NEON, hsh, once, C, DIRS, memo };
  void VESPER;
})(window.SS);
