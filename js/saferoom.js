// DEAD HOURS — your own safe room: the cellar you come home to. It is a real place you walk around in (the same engine as a match, with
// nothing coming for you), and it fills up with what you have done.
//   The den: a hearth, your bed, the radio, the Book, your wardrobe, your pets, and a picture of every map (walk up to one and go there).
//   The hall: the heads of the seven named ones, your banner, a candle for every secret, what the tally says.
//   The armoury: every weapon on the wall in the skin you gave it, a workbench, and a lane to shoot in.
// SS.HOME is its map, SS.XMODES.home its rules (js/custom.js has SS.modeFor), SS.buildHome its walls (js/rooms.js does the building).
// In the save: SS.Save.data.home = { best: plates in thirty seconds, light, radio }
(function (SS) {
  'use strict';
  const K = SS.VesperKit, RM = SS.ModeRun; if (!K || !RM || !SS.Rooms) return;
  const { std, geo, box, cyl, ball, plane, bar, grp, noise, blot, surf, SERIF, SCRIPT } = K, V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick, PI = Math.PI, TAU = PI * 2, S = 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fmt = (n) => Math.round(n || 0).toLocaleString('en-US'), esc = (s) => String(s).replace(/[<>&"]/g, '');
  const save = () => { const s = SS.Save.data; if (!s.home || typeof s.home !== 'object') s.home = {}; return s.home; };

  // h wall  , floor  s armchair  y bed  W wardrobe  B radio table  R lectern  t workbench  N the counter of the lane (you shoot over it)  E crates
  SS.HOME = {
    id: 'home', name: 'The Safe Room', stars: 0, unlock: 0, hpMul: 1, home: true, desc: 'Under the chapel, behind a door that holds. Everything you brought back is down here.',
    theme: { style: 'home', wall: 'manor', floor: 'wood', fog: 0x120a08, fogNear: 8, fogFar: 60, sky: 0xd0a080, ambient: 1, lamp: 0xffa860 },
    grid: [
      '##########################################',
      '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
      '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
      '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
      '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
      '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
      '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
      '#hhhyyhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
      '#hhW,,,,,,Bhhhhhhhhhh,,,,,,hhhhhhhhhhhhhh#',
      '#hh,,,,s,s,h,,,,,,,hh,,,,,,N,,,,,,,,,,,,h#',
      '#hh,P,,,,,,,,,,,,,,,,,,tt,,N,,,,,,,,,,,,h#',
      '#hh,,,,,,,,h,,,,,,,hh,,,,,,N,,,,,,,,,,,,h#',
      '#hhR,,,,,,,hhhhhhhhhhE,,,,,hhhhhhhhhhhhhh#',
      '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
      '##########################################',
    ],
    low: { s: [0.9, 0.55], y: [0.7, null], W: [2.1, 0.8], B: [0.9, 0.6], R: [1.1, 0.4], t: [0.95, null], N: [1.02, null], E: [1.0, 0.7] },
    doors: [], stash: [], perkSpots: [],
  };
  if (SS.Sky && SS.Sky.CFG && !SS.Sky.CFG.home) SS.Sky.CFG.home = SS.Sky.CFG.mansion; // the same storm as over the manor, through one small window
  SS.XMODES.home = (o, net) => (net ? null : { id: 'home', name: 'The Safe Room', icon: '⌂', coins: 0, unranked: true, home: true, noBox: true, noWall: true, noForge: true, noMarket: true, hello: 'Nothing gets in here.', desc: '' });

  const LIGHTS = [['Amber', 0xffffff], ['Green', 0x74e8a0], ['Violet', 0xb088ff], ['Ice', 0x8cc8ff], ['Blood', 0xff5a4a]], RADIO = [['The old song', 'lobby'], ['Something calmer', 'game'], ['Off', 'off']];
  const BOSS = ['butcher', 'screamer', 'bloater', 'abom', 'bride', 'bearer', 'puppeteer'], KEEP = ['walker', 'runner', 'brute', 'spitter', 'stalker', 'bomber', 'riot'];
  const GUNS = ['pistol', 'revolver', 'smg', 'shotgun', 'dbarrel', 'rifle', 'battle', 'lmg', 'sniper'], MELEE = ['machete', 'bat', 'crowbar', 'pipe', 'cleaver', 'axe', 'katana', 'sledge', 'scythe', 'chainsaw', 'yoyo', 'carousel', 'encore', 'shears', 'stopsign'];

  const WALLS = {
    den: () => K.brick([84, 50, 38], '#241c18', 0.4),
    hall: () => K.panelWall('#2c1013', '#22140c', '#a07c34', K.damask('rgba(84,28,30,0.34)')),
    arm: () => K.brick([64, 60, 56], '#1c1a19', 0.5),
  };
  const FLOORS = {
    dirt: () => surf('ground', 256, 256, (x, s) => { x.fillStyle = '#2c241c'; x.fillRect(0, 0, s, s); for (let i = 0; i < 30; i++) blot(x, rand(0, s), rand(0, s), rand(16, 60), pick(['60,46,32', '16,12,10', '54,18,14']), 0.4); noise(x, s, s, 6000, 0.2, 0.4); }),
  };
  const MOODS = { den: [0xd8a884, 0x3a2016, 1.15, 0x140a08, 9, 60, 0.4], hall: [0xd8a89c, 0x341a18, 1.1, 0x140809, 9, 60, 0], arm: [0xc0b4a8, 0x2a221c, 1.2, 0x100c0a, 9, 60, 0], lane: [0xa89c8c, 0x241a14, 0.95, 0x0c0907, 9, 60, 0] };

  SS.buildHome = function (game) {
    const T = SS.Rooms(game, {
      base: 'den', level: () => 0, far: 120, moods: MOODS, say: {}, walls: WALLS, floors: FLOORS, moonCol: 0xb09ad0, moonDir: [-30, 60, -10], moonK: 0.1, noDirt: false,
      zones: [['nook', 4, 7, 5, 7], ['den', 3, 8, 11, 12], ['hall', 12, 9, 19, 11], ['arm', 20, 8, 27, 12], ['lane', 28, 9, 39, 11]],
      Z: {
        den: { h: 3.5, wall: 'den', up: 0x4a2c22, floor: 'wood', ceil: 'beams', ceilCol: 0x8a7050, mood: 'den', step: 'wood', casing: 0x2a1c12 }, nook: { h: 2.5, wall: 'den', floor: 'wood', ceil: 'beams', ceilCol: 0x6a543c, mood: 'den', step: 'wood', nogap: true },
        hall: { h: 3.9, wall: 'hall', up: 0x32151a, floor: 'carpet', ceil: 'coffer', ceilCol: 0x9a7a5a, mood: 'hall', step: 'wood' }, arm: { h: 3.4, wall: 'arm', up: 0x3c3834, floor: 'concrete', ceil: 'beams', ceilCol: 0x6a5e50, mood: 'arm', step: 'stone', casing: 0x2a1c12 }, lane: { h: 3.0, wall: 'arm', up: 0x3c3834, floor: 'dirt', ceil: 'slab', ceilCol: 0x5c564e, mood: 'lane', step: 'dirt', nogap: true },
      },
    });
    const { root, loose, dyn, mats: m, emit, pool, halo, put, wallAt, lit } = T, RY = SS.Rooms.RY, D = SS.Save.data, H = save(), sc = game.scene, spots = [], things = [], bye = [];
    T.moonAz = 0.6; T.candleCol = new THREE.Color(LIGHTS[(H.light || 0) % LIGHTS.length][1]);
    const spot = (o) => { spots.push(Object.assign({ r: 2.1 }, o)); return o; }, words = (w, h, f, o = {}) => { const t = SS.tex(w, h, (x) => { x.clearRect(0, 0, w, h); f(x, w, h); }); return new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.8, transparent: true, depthWrite: false }, o)); };
    const bright = (mat, k = 0.35) => { mat.emissive = new THREE.Color(0xffffff); mat.emissiveMap = mat.map; mat.emissiveIntensity = k; return mat; };

    // ================= the den =================
    { // the hearth
      const st = std(0x574a40, SS.tex(128, 128, (x, s) => { x.fillStyle = '#d0c8c0'; x.fillRect(0, 0, s, s); noise(x, s, s, 3000, 0.2, 0.4); K.streaks(x, s, s, 10, 0.5); for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(14, 40), '20,14,10', 0.4); }), 0.9), w = wallAt(8, 8, 0, -1), g = grp(root, w.x, 0, w.zz, RY(w.dc, w.dr)); for (const s of [-1, 1]) { box(g, 0.5, 1.5, 0.62, st, s * 1.15, 0.75, 0.31); box(g, 0.6, 0.16, 0.7, st, s * 1.15, 0.08, 0.33); } box(g, 2.8, 0.36, 0.64, st, 0, 1.42, 0.32); box(g, 3.1, 0.12, 0.8, m.woodD, 0, 1.66, 0.38); box(g, 1.7, 1.8, 0.4, st, 0, 2.6, 0.2); box(g, 1.9, 1.25, 0.05, m.black, 0, 0.62, 0.05); box(g, 2.0, 0.05, 1.1, st, 0, 0.03, 0.6);
      for (let i = 0; i < 5; i++) { const l = cyl(g, 0.06, 0.075, 0.9, m.woodD, rand(-0.2, 0.2), 0.14 + i * 0.07, 0.3, 7); l.rotation.set(0, rand(-0.5, 0.5), PI / 2 + rand(-0.15, 0.15)); } T.fire(w.x, 0.2, w.zz + 0.34, 0.4, { dx: 0, dz: 1, k: 3.2, far: 14, flat: 0.5 }); for (const s of [-1, 1]) { T.candle(g, s * 1.2, 1.72, 0.4, 0.2); T.candle(g, s * 1.05, 1.72, 0.46, 0.12); }
      const n = (D.prog && D.prog.keys) || 0; for (let i = 0; i < Math.min(12, n); i++) { const k = grp(g, -0.55 + i * 0.1, 1.5, 0.66); put(new THREE.Mesh(geo('hmKey', () => new THREE.TorusGeometry(0.022, 0.006, 5, 12)), m.gold), k, 0, 0, 0); box(k, 0.008, 0.07, 0.008, m.gold, 0, -0.055, 0); } // your chest keys on nails
      for (const [x, z, r] of [[-1.55, 1.85, 0.5], [1.55, 1.85, -0.5]]) { const c = grp(root, w.x + x, 0, w.zz + z + 0.2, PI + r); box(c, 0.86, 0.34, 0.8, m.velvet, 0, 0.3, 0.02); box(c, 0.8, 0.14, 0.7, m.velvet, 0, 0.5, 0.05); const b = box(c, 0.86, 0.85, 0.2, m.velvet, 0, 0.85, -0.38); b.rotation.x = -0.12; for (const s of [-1, 1]) { box(c, 0.16, 0.34, 0.8, m.velvet, s * 0.42, 0.6, 0.04); const a = cyl(c, 0.09, 0.09, 0.8, m.velvet, s * 0.42, 0.78, 0.04, 10); a.rotation.x = PI / 2; for (const q of [-0.3, 0.34]) cyl(c, 0.03, 0.02, 0.16, m.woodD, s * 0.36, 0.08, q, 6); } }
      spot({ x: w.x, z: w.zz, r: 2.3, text: () => `<kbd>E</kbd> Another candle light <span>${LIGHTS[(H.light || 0) % LIGHTS.length][0].toLowerCase()} now</span>`, act: () => { H.light = ((H.light || 0) + 1) % LIGHTS.length; SS.Save.save(); T.candleCol.setHex(LIGHTS[H.light][1]); const a = T.A(); if (a) a.flare ? a.flare(0.5) : a.uiClick(); } });
    }
    { // a rug with a story on it
      const t = SS.tex(512, 384, (x, w, h) => { x.fillStyle = '#3a0c10'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a07a34'; x.lineWidth = 7; x.strokeRect(16, 16, w - 32, h - 32); x.lineWidth = 2.5; x.strokeRect(34, 34, w - 68, h - 68); for (let i = 0; i < 60; i++) { const a = i / 60, p = a * (w + h - 60) * 2; let q = p, X, Y; if (q < w - 30) { X = 25 + q; Y = 25; } else if ((q -= w - 30) < h - 30) { X = w - 25; Y = 25 + q; } else if ((q -= h - 30) < w - 30) { X = w - 25 - q; Y = h - 25; } else { X = 25; Y = h - 25 - (q - w + 30); } x.fillStyle = i % 2 ? '#c89a48' : '#6a1a1c'; x.beginPath(); x.arc(X, Y, 5, 0, 7); x.fill(); }
        x.save(); x.translate(w / 2, h / 2); x.strokeStyle = '#b88a3c'; x.lineWidth = 4; for (const r of [120, 104, 44]) { x.beginPath(); x.ellipse(0, 0, r * 1.25, r, 0, 0, 7); x.stroke(); } for (let i = 0; i < 12; i++) { x.save(); x.scale(1.25, 1); x.rotate(i / 12 * TAU); x.fillStyle = i % 3 ? '#7a5a28' : '#d8aa54'; x.beginPath(); x.moveTo(-5, -92); x.lineTo(0, -52); x.lineTo(5, -92); x.lineTo(0, -100); x.fill(); x.restore(); } x.strokeStyle = '#e0b860'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.lineTo(-2, -86); x.moveTo(0, 0); x.lineTo(38, -34); x.stroke(); x.restore(); noise(x, w, h, 9000, 0.12, 0.3); for (let i = 0; i < 5; i++) blot(x, rand(0, w), rand(0, h), rand(20, 70), '10,2,4', 0.4); });
      const r = plane(root, 5.4, 4, std(0xffffff, t, 0.98), 15.6, 0.016, 21, 0); r.rotation.x = -PI / 2; r.castShadow = false;
    }
    { // the bed, in its hole in the wall
      const g = grp(root, 9, 0, 14, 0); box(g, 3.4, 0.24, 1.5, m.woodD, 0, 0.22, 0); box(g, 3.3, 0.22, 1.4, m.white, 0, 0.44, 0); box(g, 2.3, 0.1, 1.46, m.velvet, 0.5, 0.56, 0.02); for (let i = 0; i < 4; i++) { const f = cyl(g, 0.06, 0.07, 1.46, m.velvet, -0.55 + i * 0.68 + rand(-0.1, 0.1), 0.6, 0.02, 7); f.rotation.x = PI / 2; } const p = box(g, 0.62, 0.16, 0.95, m.cloth, -1.25, 0.62, 0); p.rotation.z = 0.12; box(g, 0.08, 1.0, 1.5, m.woodD, -1.7, 0.5, 0); T.candle(g, 1.75, 0.35, -0.5, 0.2); emit(12.3, 1.1, 14, 0xffa850, 0.9, 5, 'candle'); halo('candle', 10.75, 0.62, 13.5, 0.6, 0xffa850, 0.4);
      const y = words(256, 128, (x) => { x.strokeStyle = 'rgba(230,220,205,.75)'; x.lineWidth = 3; x.lineCap = 'round'; const n = Math.min(60, D.matches || 0); for (let i = 0; i < n; i++) { const c = i % 5, a = 10 + ((i / 5) | 0) % 6 * 41, b = 10 + ((i / 30) | 0) * 58; x.beginPath(); if (c < 4) { x.moveTo(a + c * 7, b + rand(-2, 2)); x.lineTo(a + c * 7 + rand(-2, 2), b + 34); } else { x.moveTo(a - 5, b + 28); x.lineTo(a + 27, b + 5); } x.stroke(); } }); plane(loose, 1.7, 0.85, y, 8.4, 1.45, 13.012, 0); // a scratch in the brick for every night you went out
      spot({ x: 9, z: 14.6, r: 2.2, text: () => `<b>${fmt(D.matches || 0)}</b> night${D.matches === 1 ? '' : 's'} out there <span>and you came back from every one</span>` });
    }
    { // the wardrobe
      const g = grp(root, 6, 0, 15.55, 0); box(g, 1.7, 2.3, 0.06, m.woodD, 0, 1.15, -0.36); for (const s of [-1, 1]) box(g, 0.06, 2.3, 0.7, m.wood, s * 0.84, 1.15, 0); box(g, 1.84, 0.14, 0.8, m.wood, 0, 2.34, 0); box(g, 1.7, 0.1, 0.7, m.wood, 0, 0.06, 0); bar(g, m.gold, [-0.8, 2.02, 0], [0.8, 2.02, 0], 0.016); const C = [0x4a1418, 0x1c1c22, 0x5a4a30, 0x24303a, 0x3a2440, 0x6a5a48, 0x14181a]; for (let i = 0; i < 8; i++) { const x = -0.68 + i * 0.19, c = grp(g, x, 1.98, 0, PI / 2 + rand(-0.18, 0.18)), q = std(C[i % C.length], null, 0.95); box(c, 0.4, 0.09, 0.08, q, 0, -0.09, 0); box(c, 0.36, rand(0.7, 1.15), 0.075, q, 0, -0.55, 0); for (const s of [-1, 1]) { const a = box(c, 0.09, 0.62, 0.08, q, s * 0.23, -0.42, 0); a.rotation.z = s * 0.12; } } for (const s of [-1, 1]) { const d = grp(g, s * 0.84, 1.17, 0.36, s * (s > 0 ? 1.9 : 2.3) * -1 + (s > 0 ? PI : -PI) * 0); d.rotation.y = s * 1.95; box(d, 0.82, 2.2, 0.05, m.wood, -s * 0.41, 0, 0); box(d, 0.6, 1.9, 0.02, m.woodD, -s * 0.41, 0, 0.03); }
      spot({ x: 6, z: 15.4, r: 2.4, text: () => '<kbd>E</kbd> Change clothes', act: () => leave('wardrobe') });
    }
    { // the radio on its table
      const g = grp(root, 22, 0, 15.6, -0.3); box(g, 1.1, 0.06, 0.6, m.wood, 0, 0.78, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.06, 0.76, 0.06, m.woodD, a * 0.48, 0.38, b * 0.24); const r = grp(g, 0, 0.82, 0.02), s = put(new THREE.Mesh(geo('hmRad', () => { const q = new THREE.Shape(); q.moveTo(-0.3, 0); q.lineTo(0.3, 0); q.lineTo(0.3, 0.24); q.absarc(0, 0.24, 0.3, 0, PI, false); q.lineTo(-0.3, 0); return new THREE.ExtrudeGeometry(q, { depth: 0.26, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 18 }).translate(0, 0, -0.13); }), m.wood), r, 0, 0, 0); s.castShadow = true; for (let i = -2; i <= 2; i++) box(r, 0.018, 0.36 - Math.abs(i) * 0.05, 0.02, m.woodD, i * 0.085, 0.3, 0.15); for (const q of [-1, 1]) { const k = cyl(r, 0.026, 0.026, 0.03, m.gold, q * 0.19, 0.06, 0.155, 12); k.rotation.x = PI / 2; }
      const dial = T.dial = new THREE.MeshBasicMaterial({ color: 0xffb050 }); const d = plane(dyn, 0.2, 0.045, dial, 22 - Math.sin(0.3) * 0.152 * 1, 0.88, 15.62 + Math.cos(0.3) * 0.155, -0.3); d.castShadow = false; T.lampRadio = halo('steady', 22, 0.95, 15.8, 0.35, 0xff9a40, 0.3); T.candle(g, -0.44, 0.81, 0.1, 0.22); emit(21.6, 1.35, 16.2, 0xffa850, 1.1, 6, 'candle');
      spot({ x: 22, z: 15.6, r: 2.1, text: () => `<kbd>E</kbd> Turn the dial <span>${RADIO[(H.radio || 0) % 3][0].toLowerCase()}</span>`, act: () => { H.radio = ((H.radio || 0) + 1) % 3; SS.Save.save(); const a = T.A(); if (a) { a.clack(0, 0.2, a.bus(0, 0.1), 900); a.burst(0.03, 0.4, 0.1, a.bus(0, 0.2), { color: 'pink', type: 'bandpass', f0: 1800, q: 0.8 }); } tune(); } });
    }
    const tune = T.tune = () => { SS.Music.setMode(RADIO[(H.radio || 0) % 3][1]); T.dial.color.setHex((H.radio || 0) % 3 === 2 ? 0x2a1608 : 0xffb050); };
    { // the Book, on a lectern
      const g = grp(root, 5.75, 0, 24.3, 2.36); cyl(g, 0.05, 0.09, 1.0, m.woodD, 0, 0.5, 0, 10); cyl(g, 0.26, 0.3, 0.06, m.woodD, 0, 0.03, 0, 14); const t = grp(g, 0, 1.08, 0); t.rotation.x = 0.5; box(t, 0.66, 0.04, 0.48, m.wood, 0, 0, 0); box(t, 0.66, 0.05, 0.04, m.wood, 0, 0.03, 0.24); box(t, 0.58, 0.05, 0.4, std(0x4a0c10, null, 0.8), 0, 0.045, 0); for (const s of [-1, 1]) { const p = box(t, 0.26, 0.045, 0.36, m.paper, s * 0.135, 0.075, 0); p.rotation.z = -s * 0.07; for (let i = 0; i < 6; i++) box(t, 0.17, 0.002, 0.006, m.black, s * 0.14, 0.106, -0.12 + i * 0.045, 0, false); } T.candle(g, 0.4, 0, -0.1, 1.15); emit(6.4, 1.6, 23.6, 0xffa850, 1.0, 5, 'candle'); halo('candle', 6.0, 1.3, 24.2, 0.6, 0xffa850, 0.35);
      spot({ x: 5.6, z: 24.4, r: 2.0, text: () => { const [a, b] = SS.Book ? SS.Book.total() : [0, 0]; return `<kbd>E</kbd> Read the Book of the Dead <span>${a} of ${b} pages</span>`; }, act: () => leave('book') });
    }
    // the door you came in by: three bars, and somebody on the other side
    const door = grp(dyn, 5.06, 0, 20, PI / 2); { const rust = std(0x4a4a48, SS.tex(256, 256, (x, s) => { x.fillStyle = '#b0aca4'; x.fillRect(0, 0, s, s); noise(x, s, s, 4000, 0.14, 0.4); for (let i = 0; i < 14; i++) blot(x, rand(0, s), rand(0, s), rand(10, 46), '110,48,20', 0.5); K.streaks(x, s, s, 20, 0.35); }), 0.6, { metalness: 0.45 }); box(door, 1.5, 2.5, 0.12, rust, 0, 1.25, 0); box(door, 1.86, 0.18, 0.2, m.iron, 0, 2.6, 0); for (const s of [-1, 1]) box(door, 0.18, 2.7, 0.2, m.iron, s * 0.86, 1.35, 0); for (const y of [0.5, 1.25, 2.0]) { box(door, 1.8, 0.13, 0.08, m.woodL, 0, y, 0.12, 0).rotation.z = rand(-0.05, 0.05); for (const s of [-1, 1]) cyl(door, 0.02, 0.02, 0.04, m.iron, s * 0.8, y, 0.17, 6).rotation.x = PI / 2; } const w = cyl(door, 0.2, 0.2, 0.04, m.iron, 0.32, 1.62, 0.12, 18); w.rotation.x = PI / 2; plane(door, 0.34, 0.09, new THREE.MeshBasicMaterial({ color: 0x1a0606 }), -0.34, 1.7, 0.066); for (let i = 0; i < 26; i++) ball(door, 0.014, m.iron, (i % 13) * 0.115 - 0.69, i < 13 ? 0.08 : 2.42, 0.065, 1, 1, 0.6, 5); }
    spot({ x: 5.2, z: 20, r: 2.2, text: () => '<kbd>E</kbd> Go back out <span>pick a map</span>', act: () => leave('play') });
    T.window(wallAt(3, 11, -1, 0), { y0: 2.25, y1: 3.0, w: 0.9, reach: 4, k: 0.4 });

    // ================= a picture of every map =================
    { // one sheet for all of them
      const N = SS.MAPS.length, C = Math.ceil(N / 2), G = Math.min(1.4, 14 / C), sw = Math.min(1, (G - 0.04) / 1.36), VR = Math.ceil(N / 5), cw = 256, ch = 176, cv = SS.canvas(cw * 5, ch * VR, (x, w, h) => { x.fillStyle = '#0c0807'; x.fillRect(0, 0, w, h); }), t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.62 }), x = cv.getContext('2d'); bye.push(() => t.dispose());
      SS.MAPS.forEach((M, i) => {
        const col = i % C, row = (i / C) | 0, X = 20.2 - col * G, y = row ? 1.28 : 2.2, W = 1.24 * sw, HH = 0.8, open = (D.bestWave || 0) >= M.unlock, best = (D.best || {})[M.id] || 0, u = i % 5, v = (i / 5) | 0, ox = u * cw, oy = v * ch;
        const g = grp(loose, X, y, 24.97, PI); box(g, W + 0.12, HH + 0.12, 0.05, best ? m.gold : m.woodD, 0, 0, 0); const pg = new THREE.PlaneGeometry(W, HH), uv = pg.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (ox + uv.getX(k) * cw) / (cw * 5), 1 - (oy + (1 - uv.getY(k)) * ch) / (ch * VR)); const p = new THREE.Mesh(pg, mat); p.position.set(0, 0, 0.03); g.add(p);
        const draw = (im) => { x.save(); x.beginPath(); x.rect(ox, oy, cw, ch); x.clip(); if (im && open) { const k = Math.max(cw / im.width, ch / im.height); x.drawImage(im, ox + (cw - im.width * k) / 2, oy + (ch - im.height * k) / 2, im.width * k, im.height * k); if (!best) { x.fillStyle = 'rgba(12,8,7,.55)'; x.fillRect(ox, oy, cw, ch); } } else { x.fillStyle = '#17100d'; x.fillRect(ox, oy, cw, ch); x.strokeStyle = '#3a2a22'; x.lineWidth = 3; for (let q = 0; q < 9; q++) { x.beginPath(); x.moveTo(ox + q * 34, oy); x.quadraticCurveTo(ox + q * 34 + 12, oy + 90, ox + q * 34 - 6, oy + ch); x.stroke(); } } const gr = x.createLinearGradient(0, oy + ch - 74, 0, oy + ch); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.9)'); x.fillStyle = gr; x.fillRect(ox, oy + ch - 74, cw, 74); x.textAlign = 'center'; x.fillStyle = open ? '#f2e4cc' : '#8a7866'; x.font = `600 ${M.name.length > 16 ? 21 : 25}px Oswald, sans-serif`; x.fillText(open ? M.name.toUpperCase() : `WAVE ${M.unlock}`, ox + cw / 2, oy + ch - 34); x.font = '400 19px Oswald, sans-serif'; x.fillStyle = best ? '#e8b850' : '#9a8874'; x.fillText(!open ? 'opens it' : best ? `best wave ${best}` : 'not yet', ox + cw / 2, oy + ch - 11); x.restore(); t.needsUpdate = true; };
        draw(null); const src = SS.Sky && SS.Sky.card(M.id, 2); if (src && open) { const im = new Image(); im.onload = () => draw(im); im.src = src; }
        things.push({ p: new V3(X, y, 24.95), n: new V3(0, 0, -1), text: () => (open ? `<kbd>E</kbd> Go to <b>${M.name}</b> <span>${best ? `best wave ${best}` : 'you have not been there'}</span>` : `<b>Under a cloth</b> <span>wave ${M.unlock} takes it off</span>`), act: open ? () => leave({ play: M.id }) : null });
      }); void N;
    }

    // ================= the hall =================
    const kills = (D.book && D.book.k) || {}; T.trophies = 0;
    BOSS.forEach((b, i) => {
      const w = wallAt(12 + i, 9, 0, -1), n = kills[b] || 0, Z = SS.ZOMBIES && SS.ZOMBIES[b], name = (SS.Book && (SS.Book.CH[2].pages.find((p) => p[0] === b) || [])[1]) || (Z && Z.name) || b, g = grp(loose, w.x, 2.05, w.zz + 0.02, 0);
      const shield = geo('hmShield', () => { const q = new THREE.Shape(); q.moveTo(-0.42, 0.5); q.quadraticCurveTo(0, 0.62, 0.42, 0.5); q.lineTo(0.42, 0); q.quadraticCurveTo(0.38, -0.42, 0, -0.66); q.quadraticCurveTo(-0.38, -0.42, -0.42, 0); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); });
      if (n) {
        T.trophies++; put(new THREE.Mesh(shield, m.wood), g, 0, 0, 0); const h = SS.buildZombie(b, false, 'mansion'), hd = h.J && h.J.head; if (hd) { hd.parent.remove(hd); if (h.J.veil) h.J.veil.parent.remove(h.J.veil); hd.position.set(0, 0, 0); hd.rotation.set(0, 0, 0); hd.scale.set(1, 1, 1); const wrap = new THREE.Group(); wrap.add(hd); wrap.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(wrap), sz = bx.getSize(new V3()), ce = bx.getCenter(new V3()), k = 0.62 / Math.max(sz.y, sz.x * 0.8); hd.position.sub(ce); wrap.scale.setScalar(k); wrap.position.set(w.x, 2.1, w.zz + 0.1 + sz.z * k * 0.5); wrap.rotation.set(0.1, (i - 3) * -0.03, (i % 3 - 1) * 0.05); wrap.traverse((q) => { q.userData.noCollide = true; if (q.isMesh) q.castShadow = false; }); dyn.add(wrap); }
      } else { const o = words(128, 192, (x) => { x.strokeStyle = 'rgba(220,205,180,.4)'; x.lineWidth = 3; x.setLineDash([9, 7]); x.beginPath(); x.moveTo(20, 24); x.quadraticCurveTo(64, 8, 108, 24); x.lineTo(108, 96); x.quadraticCurveTo(102, 146, 64, 178); x.quadraticCurveTo(26, 146, 20, 96); x.closePath(); x.stroke(); }); plane(g, 0.86, 1.28, o, 0, -0.06, 0.012); cyl(g, 0.012, 0.012, 0.07, m.iron, 0, 0.3, 0.03, 6).rotation.x = PI / 2; }
      const pl = words(320, 96, (x, W, h) => { x.fillStyle = n ? '#b08a3c' : '#4a3a28'; x.fillRect(4, 4, W - 8, h - 8); x.strokeStyle = 'rgba(30,16,6,.7)'; x.lineWidth = 3; x.strokeRect(10, 10, W - 20, h - 20); x.fillStyle = n ? '#241404' : '#17100a'; x.textAlign = 'center'; x.font = `600 ${name.length > 15 ? 29 : 33}px Oswald, sans-serif`; x.fillText(n ? name.toUpperCase() : 'STILL OUT THERE', W / 2, 46); x.font = '400 25px Oswald, sans-serif'; x.fillText(n ? `killed ${n === 1 ? 'once' : n + ' times'}` : 'nobody yet', W / 2, 78); }, { metalness: 0.35, roughness: 0.45 }); bright(pl, 0.18); plane(g, 0.72, 0.216, pl, 0, -0.86, 0.02);
      if (i % 2 === 0) { emit(w.x, 2.6, w.zz + 1.1, 0xffb868, 1.35, 6, 'candle'); const c = grp(loose, w.x + (i < 6 ? 1 : -1), 0, w.zz + 0.02); box(c, 0.1, 0.3, 0.05, m.gold, 0, 1.85, 0.03); bar(c, m.gold, [0, 1.8, 0.05], [0, 1.86, 0.2], 0.012); cyl(c, 0.045, 0.02, 0.03, m.gold, 0, 1.88, 0.2, 8); T.candle(c, 0, 1.89, 0.2, 0.16); halo('candle', w.x + (i < 6 ? 1 : -1), 2.1, w.zz + 0.22, 0.7, 0xffa850, 0.4); }
    });
    { // your banner
      const p = SS.Prestige ? SS.Prestige.level() : 0, P = SS.Prog && SS.Prog.data(), t = SS.canvas(256, 448, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, p ? '#0c0a0b' : '#3a0a0e'); g.addColorStop(0.5, p ? '#1a1614' : '#5c1016'); g.addColorStop(1, p ? '#0c0a0b' : '#3a0a0e'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h); x.lineTo(w / 2, h - 60); x.lineTo(0, h); x.fill(); x.strokeStyle = p ? '#d8a440' : '#a8843c'; x.lineWidth = 6; x.beginPath(); x.moveTo(12, 8); x.lineTo(12, h - 24); x.lineTo(w / 2, h - 80); x.lineTo(w - 12, h - 24); x.lineTo(w - 12, 8); x.stroke(); x.fillStyle = p ? '#e8b850' : '#d8b878'; x.textAlign = 'center'; x.font = `400 24px ${SERIF}`; x.fillText(P ? `RANK ${P.rank}` : '', w / 2, 300); if (p) { x.font = `700 44px ${SERIF}`; x.fillText(SS.Prestige.ROMAN[p], w / 2, 350); } noise(x, w, h, 5000, 0.1, 0.3); });
      const tx = new THREE.CanvasTexture(t); tx.encoding = THREE.sRGBEncoding; bye.push(() => tx.dispose()); const mt = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95, transparent: true, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.25 }), b = T.banner = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.36, 6, 10), mt); b.position.set(24.4, 1.85, 22.9); b.rotation.y = PI; b.userData.noCollide = true; dyn.add(b); bar(loose, m.gold, [23.55, 3.05, 22.88], [25.25, 3.05, 22.88], 0.025);
      if (P) { const svg = SS.Prog.emblem(P.rank, P.circle, 200).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), im = new Image(); im.onload = () => { if (game.disposed) return; t.getContext('2d').drawImage(im, 28, 44, 200, 200); tx.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
      spot({ x: 24.4, z: 22.9, r: 2.1, text: () => `<kbd>E</kbd> <b>${p ? `Prestige ${SS.Prestige.ROMAN[p]}` : P ? SS.Prog.rankName(P.rank) : ''}</b> <span>rank ${P ? P.rank : 1}</span>`, act: () => leave('contracts') });
    }
    { // a candle for every secret you have found
      const E = Object.keys((SS.EGGS || D.eggs) || {}), ids = SS.Book ? SS.Book.CH[3].pages.map((p) => p[0]) : E, got = D.eggs || {}, n = ids.filter((i) => got[i]).length, g = grp(root, 29, 0, 22.62, PI); for (const [y, d] of [[0.95, 0.42], [1.35, 0.3]]) { box(g, 3.2, 0.06, d, m.wood, 0, y, -(0.4 - d) / 2); box(g, 3.2, 0.1, 0.03, m.woodD, 0, y - 0.07, -(0.4 - d) / 2 + d / 2); } for (const s of [-1, 1]) box(g, 0.08, 1.36, 0.36, m.woodD, s * 1.5, 0.68, -0.02);
      ids.forEach((id, i) => { const up = i % 2, x = -1.35 + i * (2.7 / Math.max(1, ids.length - 1)), y = up ? 1.38 : 0.98, z = up ? -0.05 : 0.06, h = 0.16 + ((i * 7) % 5) * 0.035; if (got[id]) T.candle(g, x, y, z, h); else cyl(g, 0.022, 0.026, h * 0.9, m.wax, x, y + h * 0.45, z, 7, false); cyl(g, 0.05, 0.04, 0.02, m.gold, x, y + 0.01, z, 10); });
      if (n) { emit(29, 1.7, 21.9, 0xffa850, 0.5 + n * 0.09, 6, 'candle'); halo('candle', 29, 1.45, 22.6, 1.1, 0xffa850, 0.05 * n); } spot({ x: 29, z: 22.7, r: 2.0, text: () => `<b>${n}</b> of ${ids.length} secrets found <span>${n >= ids.length ? 'every candle is burning' : 'the rest are waiting for a light'}</span>` });
    }
    { // what the tally says
      const mb = D.rec || {}, nt = (D.nightly && D.nightly.tot) || [0, 0, 0], ch = D.chain && typeof D.chain === 'object' ? D.chain.n : 0, L = [['Killed', fmt(D.kills)], ['Nights out', fmt(D.matches)], ['Furthest', D.bestWave ? 'wave ' + D.bestWave : 'nowhere yet'], ['Most in one night', fmt(mb.kills)], ['Longest chain', fmt(ch)], ['Seals', nt[0] + nt[1] + nt[2] ? `${nt[2]} gold, ${nt[1]} silver` : 'none'], ['Ways out', SS.Ways ? `${SS.Ways.count()} of ${SS.Ways.total}` : '']];
      const b = words(640, 420, (x, w, h) => { x.fillStyle = '#141a17'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) blot(x, rand(0, w), rand(0, h), rand(40, 130), '190,200,190', 0.05); x.fillStyle = '#e8e2d2'; x.font = `44px ${SCRIPT}`; x.fillText('so far', 34, 58); x.strokeStyle = 'rgba(232,226,210,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(30, 74); x.lineTo(168, 69); x.stroke(); L.forEach(([a, v], i) => { const y = 120 + i * 46; x.globalAlpha = 0.75; x.font = "27px 'Special Elite', monospace"; x.textAlign = 'left'; x.fillText(a, 34, y); x.globalAlpha = 1; x.textAlign = 'right'; x.fillText(v, w - 34, y); x.globalAlpha = 0.2; x.beginPath(); x.moveTo(34, y + 11); x.lineTo(w - 34, y + 11 + rand(-2, 2)); x.stroke(); x.globalAlpha = 1; }); x.textAlign = 'left'; }, { transparent: false, depthWrite: true }); bright(b, 0.45);
      const g = grp(loose, 34.6, 1.85, 22.95, PI); box(g, 3.2, 2.14, 0.06, m.woodD, 0, 0, 0); plane(g, 3.02, 1.98, b, 0, 0, 0.035); box(g, 3.0, 0.05, 0.12, m.wood, 0, -1.05, 0.06); emit(34.6, 2.7, 21.7, 0xffc890, 1.1, 6, 'steady'); pool('steady', 34.6, 21.6, 1.6, 1.0, 0xffc890, 0.12);
    }

    // ================= the armoury =================
    const armory = grp(dyn, 0, 0, 0), take = (type) => () => { const p = game.player, i = p.weapons.findIndex((w) => w && w.type === type); if (i >= 0) { p.cur = i; } else { const slot = p.weapons.length > 1 && !p.weapons[1] ? 1 : p.cur; p.weapons[slot] = game.makeWeapon(type, 2); p.cur = slot; } p.reloadT = 0; p.switchT = 0.35; game.equipModel(); game.toast(SS.WEAPONS[type].name.toUpperCase()); const a = T.A(); if (a) { a.clack(0, 0.3, a.bus(0, 0.1), 900); a.thump(0.02, 0.2, a.bus(0, 0.1), 140); } };
    const hang = (type, x, y, z, ry, fitW, fitH, up) => {
      const o = grp(armory, x, y, z, ry), gun = SS.buildGun(type, SS.WEAPONS[type].wonder ? 0 : 2, SS.Skins ? SS.Skins.forType(D.equip.wskins || {}, type) : null, 'world'); gun.traverse((q) => { if (q.userData.skinAura) q.visible = false; q.userData.noCollide = true; q.castShadow = false; });
      const t = new THREE.Group(); t.add(gun); if (up) gun.rotation.x = -PI / 2; else gun.rotation.y = PI / 2; t.updateMatrixWorld(true); const bx = new THREE.Box3(); gun.traverse((q) => { if (q.isMesh && q.visible) bx.expandByObject(q); }); const sz = bx.getSize(new V3()), ce = bx.getCenter(new V3()), k = Math.min(2.1, fitW / Math.max(0.01, sz.x), fitH / Math.max(0.01, sz.y)); t.scale.setScalar(k); t.position.set(-ce.x * k, -ce.y * k, -bx.min.z * k + 0.05); o.add(t); return o;
    };
    const holder = (p, x, y, z, ry, s) => { const g = grp(p, x, y, z, ry); for (const q of [-1, 1]) { const b = cyl(g, 0.014, 0.014, 0.12, m.iron, q * s, -0.05, 0.06, 6); b.rotation.x = PI / 2; } };
    { // guns on the north wall, on boards
      const g = grp(root, 47, 0, 15.02, 0); const felt = std(0x1e2622, SS.tex(128, 128, (x, s) => { x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, s, s); noise(x, s, s, 4000, 0.2, 0.4); for (let i = 0; i < 5; i++) blot(x, rand(0, s), rand(0, s), rand(16, 40), '10,10,10', 0.3); }), 0.98); box(g, 11.4, 2.0, 0.05, felt, 0, 1.75, 0); for (const y of [0.75, 2.75]) box(g, 11.6, 0.1, 0.1, m.wood, 0, y, 0.02); for (const x of [-5.75, 5.75]) box(g, 0.1, 2.1, 0.1, m.wood, x, 1.75, 0.02); T.felt = felt;
      GUNS.forEach((k, i) => { const top = i < 5, x = top ? 42.4 + i * 2.3 : 43.6 + (i - 5) * 2.3, y = top ? 2.32 : 1.42; hang(k, x, y, 15.06, 0, 1.95, 0.72); holder(loose, x, y, 15.04, 0, 0.32); things.push({ p: new V3(x, y, 15.1), n: new V3(0, 0, 1), gun: k, text: () => `<kbd>E</kbd> Take the <b>${SS.WEAPONS[k].name}</b>`, act: take(k) }); });
    }
    { // blades on the south wall, standing
      const g = grp(root, 47.6, 0, 24.98, PI); box(g, 10.2, 1.9, 0.05, T.felt, 0, 1.6, 0); for (const y of [0.98, 2.2]) box(g, 10.2, 0.07, 0.09, m.wood, 0, y, 0.05);
      MELEE.forEach((k, i) => { const x = 52.22 - i * 0.66; hang(k, x, 1.62, 24.93, PI, 0.64, 1.5, true); things.push({ p: new V3(x, 1.6, 24.9), n: new V3(0, 0, -1), gun: k, text: () => `<kbd>E</kbd> Take the <b>${SS.WEAPONS[k].name}</b>`, act: take(k) }); });
    }
    { // what the Mystery Box gives: only what you have had in your hands, the rest in chalk
      const W = Object.keys(SS.WEAPONS).filter((k) => SS.WEAPONS[k].wonder), mast = D.mast || {}, per = 15, cw = 768, chh = 640;
      [[17, 0], [23, 1]].forEach(([z, s]) => {
        const L = W.slice(s * per, (s + 1) * per), pos = (i) => [z - ((i % 3) - 1) * 1.307, 2.78 - ((i / 3) | 0) * 0.5], had = (k) => mast[k] && mast[k].k > 0;
        const b = words(cw, chh, (x, w, h) => { x.fillStyle = '#1a1512'; x.fillRect(0, 0, w, h); noise(x, w, h, 7000, 0.12, 0.3); for (let i = 0; i < 9; i++) blot(x, rand(0, w), rand(0, h), rand(30, 90), '90,70,50', 0.12); L.forEach((k, i) => { const cx = (w * ((i % 3) + 0.5)) / 3, cy = 62 + ((i / 3) | 0) * 128, d = SS.WEAPONS[k], M = SS.MAPS.find((q) => q.id === (d.map || d.quest)); x.strokeStyle = 'rgba(226,216,198,.42)'; x.lineWidth = 2.5; x.setLineDash([8, 6]); x.strokeRect(cx - 112, cy - 48, 224, 92); x.setLineDash([]); x.textAlign = 'center'; if (!had(k)) { x.fillStyle = 'rgba(226,216,198,.5)'; x.font = `46px ${SCRIPT}`; x.fillText('?', cx, cy + 8); x.font = "17px 'Special Elite', monospace"; x.fillText(M ? M.name : d.odd ? 'any Mystery Box' : 'somewhere', cx, cy + 33, 210); } }); }, { transparent: false, depthWrite: true, roughness: 0.95 }); bright(b, 0.3);
        const g = grp(loose, 41.02, 1.78, z, PI / 2); box(g, 4.0, 2.7, 0.04, m.woodD, 0, 0, 0); plane(g, 3.92, 2.62, b, 0, 0, 0.022);
        L.forEach((k, i) => { const [zz, y] = pos(i), d = SS.WEAPONS[k], M = SS.MAPS.find((q) => q.id === (d.map || d.quest)); if (had(k)) hang(k, 41.05, y, zz, PI / 2, 1.14, 0.46); things.push({ p: new V3(41.1, y, zz), n: new V3(1, 0, 0), text: () => (had(k) ? `<kbd>E</kbd> Take <b>${d.name.replace(/^The /, 'the ')}</b> <span>${fmt(mast[k].k)} kills</span>` : `<b>?</b> <span>${M ? `there is one in ${M.name}` : d.odd ? 'any Mystery Box might have it' : 'somebody has one'}</span>`), act: had(k) ? take(k) : null }); });
      });
    }
    { // the workbench
      const g = grp(root, 47, 0, 20, 0); box(g, 3.7, 0.09, 1.1, m.woodL, 0, 0.9, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.12, 0.88, 0.12, m.woodD, a * 1.7, 0.44, b * 0.44); box(g, 3.4, 0.05, 0.9, m.woodD, 0, 0.3, 0); for (const [x, y, z, w, h, d, c] of [[-1.2, 0.45, 0.1, 0.5, 0.26, 0.36, 0x3a4428], [-0.55, 0.43, -0.1, 0.44, 0.22, 0.34, 0x3a4428], [0.9, 0.46, 0, 0.7, 0.28, 0.5, 0x5a2a18]]) box(g, w, h, d, std(c, null, 0.7), x, y, z, rand(-0.1, 0.1)); box(g, 0.24, 0.16, 0.2, m.iron, 1.45, 1.02, 0.3); box(g, 0.08, 0.12, 0.26, m.steel, 1.45, 1.15, 0.3); bar(g, m.steel, [1.3, 1.08, 0.46], [1.6, 1.08, 0.46], 0.012); for (let i = 0; i < 16; i++) { const s = cyl(g, 0.012, 0.012, 0.055, m.gold, rand(-1.5, 0.9), 0.972, rand(-0.42, 0.42), 7, false); s.rotation.set(PI / 2, 0, rand(0, 6)); } for (let i = 0; i < 6; i++) cyl(g, 0.02, 0.02, 0.07, std(0x8a1a14, null, 0.5), -0.3 + i * 0.05, 0.98, -0.3, 8, false); box(g, 0.6, 0.012, 0.4, m.cloth, 0.3, 0.95, 0.12, 0.2); cyl(g, 0.035, 0.045, 0.14, m.steel, -0.9, 1.02, -0.3, 10); T.candle(g, -1.6, 0.945, -0.35, 0.18);
      T.pendant(46, 20, { y: 2.5, k: 1.9, far: 11 }); T.pendant(50, 20, { y: 2.5, k: 1.7, far: 11 });
      const e = grp(root, 42.2, 0, 24, 0.2); for (const [x, y, z, s, r] of [[0, 0.35, 0, 0.7, 0], [0.1, 0.95, 0.02, 0.5, 0.4], [-0.55, 0.24, 0.35, 0.48, 0.7]]) { box(e, s, s, s, m.woodL, x, y, z, r); for (const q of [-1, 1]) box(e, s + 0.03, 0.06, s + 0.03, m.woodD, x, y + q * s * 0.4, z, r); }
      // the counter
      const c = grp(root, 54, 0, 20, 0); box(c, 0.7, 0.96, 5.96, m.woodD, 0, 0.48, 0); box(c, 0.9, 0.08, 6.0, m.wood, 0, 0.99, 0); for (let i = 0; i < 9; i++) box(c, 0.02, 0.86, 0.02, m.black, -0.36, 0.46, -2.7 + i * 0.67, 0, false);
    }
    // the lane: lamps, plates on chains, and the grating they come out of
    for (const x of [58, 65, 72, 78]) T.tube(x, 20, PI / 2, { k: 1.5, far: 11, ch: x === 72 ? 'flickA' : 'steady', col: 0xffe2b0 });
    const plateM = () => std(0x6a6a6c, null, 0.45, { metalness: 0.7 }), plates = T.plates = [[60, 18.4, 1.5, 0.24], [63.5, 21.4, 1.2, 0.24], [67, 19.4, 1.75, 0.22], [70.5, 21.6, 1.55, 0.2], [74, 18.6, 1.3, 0.2]].map(([x, z, y, r], i) => {
      const g = grp(dyn, x, 2.9, z, -PI / 2), L = 2.9 - y; for (const s of [-1, 1]) bar(g, m.iron, [s * r * 0.6, 0, 0], [s * r * 0.6, -L + r * 0.6, 0], 0.008); const d = cyl(g, r, r, 0.03, plateM(), 0, -L, 0, 24); d.rotation.x = PI / 2; const ring = put(new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.016, 6, 26), new THREE.MeshBasicMaterial({ color: 0x3a0a08 })), g, 0, -L, 0.022); ring.castShadow = false; g.traverse((q) => { q.userData.noCollide = true; }); return { g, x, y, z, r, L, a: 0, v: 0, ring, i, lit: 0 };
    });
    { const g = grp(root, 78.98, 0, 20, -PI / 2); box(g, 2.6, 2.4, 0.04, m.black, 0, 1.2, 0.0); for (let i = 0; i < 9; i++) cyl(g, 0.035, 0.035, 2.4, m.iron, -1.2 + i * 0.3, 1.2, 0.08, 7); for (const y of [0.3, 1.2, 2.1]) box(g, 2.6, 0.08, 0.06, m.iron, 0, y, 0.08); box(g, 2.9, 0.2, 0.2, m.iron, 0, 2.5, 0.06); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const b = ball(g, 0.3, m.cloth, s * (1.9 + (i % 3) * 0.42) - s * (i > 5 ? 0.1 : 0), 0.16 + ((i / 3) | 0) * 0.26, 0.3, 1.1, 0.5, 0.75, 8); b.rotation.y = rand(-0.2, 0.2); } }
    // the lever, and the bell
    const lever = grp(dyn, 52.9, 1.25, 16, -PI / 2), arm = grp(lever, 0, 0, 0.1); { box(loose, 0.06, 0.6, 0.34, m.iron, 52.94, 1.25, 16); bar(arm, m.steel, [0, 0, 0], [0, 0.42, 0.1], 0.02); ball(arm, 0.05, std(0x9a1414, null, 0.4), 0, 0.44, 0.11, 1, 1, 1, 10); arm.rotation.x = -0.7; const met = KEEP.filter((k) => (kills[k] || 0) > 0); T.keep = met.length ? met : ['walker']; T.ki = 0; let t = -1; T.steps.push((dt) => { if (t < 0) return; t += dt; arm.rotation.x = -0.7 + Math.sin(Math.min(1, t / 0.6) * PI) * 1.6; if (t > 0.6) { t = -1; arm.rotation.x = -0.7; } });
      const NM = (k) => ((SS.ZOMBIES && SS.ZOMBIES[k] && SS.ZOMBIES[k].name) || k).toLowerCase(); spot({ x: 52.8, z: 16, r: 2.0, text: () => { const n = game.zombies.filter((z) => z.state !== 'dead').length; return n >= 8 ? '<b>That is enough of them</b> <span>shoot some first</span>' : `<kbd>E</kbd> Let one in <span>${NM(T.keep[T.ki % T.keep.length])}</span>`; }, act: () => { if (game.zombies.filter((z) => z.state !== 'dead').length >= 8) return; t = 0; const k = T.keep[T.ki++ % T.keep.length]; game.spawnZombie(k, new V3(77.2, 0, 20 + rand(-1.6, 1.6))); const a = T.A(); if (a) { const b = a.bus({ x: 76, y: 1, z: 20 }, 0.4); a.creak(0, 0.4, b); a.clack(0.3, 0.3, b, 500); a.clack(0, 0.3, a.bus(0, 0.1), 700); } } }); }
    { box(loose, 0.06, 0.34, 0.2, m.woodD, 52.96, 1.75, 24); const b = put(new THREE.Mesh(geo('hmBell', () => new THREE.LatheGeometry([[0.001, 0.2], [0.05, 0.195], [0.075, 0.15], [0.085, 0.06], [0.125, 0]].map(([a, c]) => new THREE.Vector2(a, c)), 18)), std(0xb08a3c, null, 0.3, { metalness: 0.8, side: THREE.DoubleSide })), dyn, 52.75, 1.6, 24); b.userData.noCollide = true; T.bell = b; bar(loose, m.iron, [52.95, 1.86, 24], [52.75, 1.82, 24], 0.012);
      spot({ x: 52.8, z: 24, r: 2.0, text: () => (T.run ? `<b>${Math.ceil(T.run.t)}</b> <span>${T.run.n} hit</span>` : `<kbd>E</kbd> Thirty seconds <span>${H.best ? `your best: ${H.best} plates` : 'hit the plate that glows'}</span>`), act: () => { if (!T.run) begin(); } }); }
    const next = () => { let i; do i = (Math.random() * plates.length) | 0; while (plates[i].lit); plates.forEach((q) => (q.lit = 0)); plates[i].lit = 1; }, begin = () => { T.run = { t: 30, n: 0 }; next(); const a = T.A(); if (a) a.bell(); game.message('THIRTY SECONDS', 'Hit the plate that glows.', true); };
    T.ping = (q, w) => { q.v += 9 + rand(0, 4); const a = T.A(); if (a) a.clink(0, 0.34, a.bus({ x: q.x, y: q.y, z: q.z }, 0.35), 620 + q.i * 90, 0.9, [1, 2.32, 4.25, 6.63]); if (game.fx && game.fx.spark) game.fx.spark(new V3(q.x - 0.05, q.y, q.z), new V3(-1, 0, 0)); if (T.run && q.lit) { T.run.n++; game.hitmark(false); next(); } void w; };
    T.steps.push((dt) => {
      for (const q of plates) { q.v += (-q.a * 34 - q.v * 1.1) * dt; q.a += q.v * dt; q.g.rotation.z = 0; q.g.children.length && q.g.rotation.set(0, -PI / 2, 0); q.g.rotateX(q.a * 0.12); q.ring.material.color.setHex(q.lit ? 0xff3a1c : 0x3a0a08); }
      if (T.run) { T.run.t -= dt; if (T.run.t <= 0) { const n = T.run.n, best = H.best || 0; T.run = null; plates.forEach((q) => (q.lit = 0)); if (n > best) { H.best = n; SS.Save.save(); } game.message(`${n} PLATE${n === 1 ? '' : 'S'}`, n > best ? (best ? `A new best. It was ${best}.` : 'That is the number to beat.') : `Your best is ${best}.`, true); const a = T.A(); if (a) a.bell(); } }
    });

    // ================= company =================
    const own = ((D.owned && D.owned.pets) || []).filter((i) => i !== 'none' && i !== D.equip.pet && SS.petOf && SS.petOf(i)).sort(() => Math.random() - 0.5).slice(0, SS.mobile ? 4 : 7), P0 = [[15.4, 17.4, 0.9], [18.4, 18.1, -0.9], [17, 20.6, 0], [12.6, 16.4, 0.6], [10, 18.6, 1.2], [9.4, 22.6, 2.2], [20.6, 22.4, -2.4], [13.2, 21.6, 0.4], [20.4, 18.6, -1], [15.2, 23, 3], [7.6, 21.4, 1.4]];
    if (SS.LobbyPet) own.forEach((id, i) => { const s = [0, 1, 2].map((k) => P0[(i * 2 + k * 4) % P0.length]); try { const p = new SS.LobbyPet(sc, id, s, 1.05); p.m.root.userData.noCollide = true; T.steps.push((dt) => p.update(dt, Math.atan2(game.player.pos.x - p.x, game.player.pos.z - p.z))); bye.push(() => { if (p.dispose) p.dispose(); else sc.remove(p.m.root); }); spots.push({ get x() { return p.x; }, get z() { return p.z; }, r: 1.5, pet: 1, text: () => `<kbd>E</kbd> Pet <b>${SS.petOf(id).name}</b>`, act: () => p.cheer() }); } catch (e) { console.error(e); } });
    own.slice(0, 3).forEach((id, i) => { const [x, z] = P0[i], g = grp(root, x, 0, z + 0.05, rand(0, 6)); const b = put(new THREE.Mesh(geo('hmBask', () => new THREE.TorusGeometry(0.36, 0.09, 8, 20).rotateX(PI / 2)), m.woodL), g, 0, 0.08, 0); b.scale.set(1.15, 1, 1); cyl(g, 0.4, 0.36, 0.05, m.cloth, 0, 0.04, 0, 18); });

    // ================= what you are looking at =================
    const fwd = new V3(), to = new V3(); let cur = null;
    const seek = () => { const p = game.player, cam = game.camera; cur = null; if (game.over || game.isOut()) return; cam.getWorldDirection(fwd); let b = 0.4, bd = 9; for (const q of things) { const dx = q.p.x - p.pos.x, dz = q.p.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 2.7 || q.n.x * dx + q.n.z * dz > 0) continue; to.copy(q.p).sub(cam.position); const l = to.length(), a = Math.acos(clamp(to.dot(fwd) / l, -1, 1)); if (a < b) { b = a; cur = q; } } if (cur) return; for (const q of spots) { const dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz); if (d > q.r || d >= bd) continue; if (d > 0.5 && (dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw)) / d < (q.pet ? 0.7 : 0.35)) continue; bd = d; cur = q; } };
    T.use = { near: () => !!cur, prompt: () => (cur ? cur.text() : ''), act: () => { if (cur && cur.act) cur.act(); } };
    const leave = T.leave = (to2) => { if (T.gone) return; T.gone = 1; game.held = true; game.firing = false; const a = T.A(); if (a) a.creak(0, 0.3, a.bus(0, 0.2)); if (game.opts.onEnd) game.opts.onEnd({ home: to2 || '' }); };

    let crk = 1, knock = rand(20, 45), kt = -1; const doorX = door.position.x;
    T.steps.push((dt) => {
      seek(); const p = game.player.pos, a = T.A(), t = T.clock; { const q = T.banner.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(t * 1.3 + q.getY(i) * 2.2 + q.getX(i)) * 0.02 * (1.2 - q.getY(i)) * 0.6); q.needsUpdate = true; }
      if (a && (crk -= dt) <= 0) { crk = rand(0.05, 0.5); const d = Math.hypot(p.x - 16, p.z - 15.4), v = clamp(1 - d / 13, 0, 1); if (v > 0.05) a.burst(0, rand(0.01, 0.05), 0.1 * v * v, a.bus({ x: 16, y: 0.4, z: 15.4 }, 0.15), { type: 'bandpass', f0: rand(900, 3400), q: 1.4 }); }
      if ((knock -= dt) <= 0) { knock = rand(35, 90); kt = 0; if (a) { const b = a.bus({ x: 4.6, y: 1.4, z: 20 }, 0.4), n = 2 + ((Math.random() * 3) | 0); for (let i = 0; i < n; i++) { a.thump(i * 0.34, 0.5, b, 70); a.clack(i * 0.34 + 0.02, 0.12, b, 420); } } } if (kt >= 0) { kt += dt; door.position.x = doorX + Math.max(0, Math.sin(kt * 18.5)) * 0.018 * Math.max(0, 1.3 - kt); if (kt > 1.4) { kt = -1; door.position.x = doorX; } }
      const lp = SS.Music.lp; if (lp && SS.Music.bus) { const d = Math.hypot(p.x - 22, p.z - 15.6); lp.frequency.value = clamp(5200 - d * 210, 700, 5200); }
    });
    T.finish(); T.spots = spots; T.things = things;
    const dis = T.dispose; T.dispose = () => { dis(); for (const f of bye) f(); if (SS.Music.lp) SS.Music.lp.frequency.value = 18000; document.body.classList.remove('home'); };
    return T;
  };

  // ====================================================================================================================
  // The rules of the house: nothing comes, nothing hurts, nothing runs out
  // ====================================================================================================================
  RM.R.home = class extends RM.Rule {
    start() { const g = this.g, p = g.player; document.body.classList.add('home'); g.screamT = 1e9; if (g.hap) g.hap.on = false; g.phase = 'break'; p.yaw = -PI / 2; p.pitch = 0; g.camFx.lastYaw = p.yaw; g.town.tune(); }
    waves() { return true; }
    hurt() { return 0; }
    shot(w, hits, e) { // the plates: does the first bullet pass through one?
      if (!e) return; const g = this.g, o = g.camera.position, d = new V3(e[0] - o.x, e[1] - o.y, e[2] - o.z), L = d.length(); d.divideScalar(L || 1); if (d.x < 0.1) return; for (const q of g.town.plates) { const t = (q.x - o.x) / d.x; if (t <= 0 || t > L + 0.2) continue; const y = o.y + d.y * t, z = o.z + d.z * t; if (Math.hypot(y - q.y, z - q.z) < q.r * 1.08) { g.town.ping(q, w); break; } }
    }
    update() { const g = this.g; for (const w of g.player.weapons) if (w && w.max) w.reserve = w.max; g.player.hp = g.player.maxHp; g.phaseT = 9; }
    num() { return ''; }
    left() { return ' '; }
    dispose() { document.body.classList.remove('home'); }
  };
  SS.Home = { save };
})(window.SS);
