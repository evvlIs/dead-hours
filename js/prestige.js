// DEAD HOURS — Prestige: you reach rank 50, and you give it all back.
// It grew out of the old Circles (js/progress.js still keeps the number as P.circle; prestige = circle - 1, ten of them).
// Every one costs you your rank and pays for good: a black and gold emblem whose clock lights one more hour, a black and gold
// name everybody sees (menu, room, over your head, on the boards), two chest keys, coins, 10% more XP and coins, and one thing
// that is never sold and never in a chest.
//   SS.Prestige.level()            yours, 0 to 10            SS.Prestige.emblem(rank, p, size)   the emblem (js/progress.js asks)
//   SS.Prestige.name(text, p)      a name as HTML             SS.Prestige.paint(x, text, cx, cy, px, p)   a name on a canvas
//   SS.Prestige.up()               do it                      SS.Prestige.html() / bind(body, api)        its part of the rank page
(function (SS) {
  'use strict';
  const K = SS.SkinKit, TK = SS.trinketKit, GR = SS.GRIM, PG = SS.Prog; if (!K || !TK || !GR || !PG) return;
  const { P, SH, KILL, SND, rnd, osc } = K, { GEAR_X, BACK_X } = TK, { FAB, MASK, ADORN } = GR, PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3;
  const $ = (id) => document.getElementById(id), fmt = (n) => Math.round(n).toLocaleString('en-US'), now = () => performance.now() / 1000;
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'], MAX = 10, INK = '#0a0909', GOLD = '#e8b850';

  // ====================================================================================================================
  // What each one leaves you with
  // ====================================================================================================================
  const REWARDS = [null,
    { kind: 'wskins', id: 'prkintsugi' }, { kind: 'gear', id: 'prhalo' }, { kind: 'wskins', id: 'probit' }, { kind: 'back', id: 'prlongcase' }, { kind: 'outfits', id: 'prmidnight' },
    { kind: 'outfits', id: 'prbaron' }, { kind: 'wskins', id: 'prblacksun' }, { kind: 'gear', id: 'prcrown' }, { kind: 'wskins', id: 'prlastlight' }, { kind: 'wskins', id: 'preleventh' }];
  const coinsFor = (p) => 1000 + 500 * p, KEYS = 2;

  // ---------- weapon skins ----------
  const lacquer = (x, s, R, c = INK) => { P.fill(x, s, c); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,240,210,${(R() * 0.035).toFixed(3)})`; x.fillRect(0, R() * s, s, 0.6 + R() * 1.6); } };
  const gold = () => ({ tex: (x, s, R) => { P.brushed(x, s, R, '#d8a43c', 0.09); P.scratches(x, s, R, 'rgba(70,40,6,0.35)', 16); }, r: 0.22, m: 1, env: 1.15 });
  const hide = (c = '#131114') => ({ tex: (x, s, R) => P.leather(x, s, R, c), r: 0.55, m: 0.04 });
  // veins that branch and close on themselves at the edge of the tile
  const veins = (x, s, R, c, n, w) => { const L = []; const go = (X, Y, a, len, w0, d) => { const pts = [[X, Y]]; for (let i = 0; i < len; i++) { a += (R() - 0.5) * 1.1; X += Math.cos(a) * 13; Y += Math.sin(a) * 13; pts.push([X, Y]); if (d < 2 && R() < 0.24) go(X, Y, a + (R() < 0.5 ? 0.9 : -0.9), len * 0.55, w0 * 0.62, d + 1); } L.push([pts, w0]); }; for (let i = 0; i < n; i++) go(R() * s, R() * s, R() * TAU, 9 + R() * 7, w, 0); P.tiled(x, s, () => { x.strokeStyle = c; x.lineJoin = x.lineCap = 'round'; for (const [p, q] of L) { x.lineWidth = q; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } }); };
  const face = (x, r, c, hand, h = 11, m = 0) => { x.strokeStyle = c; x.lineWidth = r * 0.07; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = i % 3 ? 0.82 : 0.68; x.lineWidth = r * (i % 3 ? 0.05 : 0.11); x.beginPath(); x.moveTo(Math.sin(a) * r * q, -Math.cos(a) * r * q); x.lineTo(Math.sin(a) * r * 0.92, -Math.cos(a) * r * 0.92); x.stroke(); } x.strokeStyle = hand; x.lineCap = 'round'; for (const [a, l, w] of [[((h + m / 60) / 12) * TAU, 0.46, 0.13], [(m / 60) * TAU, 0.72, 0.08]]) { x.lineWidth = r * w; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.sin(a) * r * l, -Math.cos(a) * r * l); x.stroke(); } };
  const NOTICE = ['IN LOVING MEMORY', 'SUDDENLY, AT HOME', 'NO FLOWERS', 'AGED 31 YEARS', 'AGAIN', 'WAVE 24', 'THE BUTCHER', 'NOT EXPECTED BACK', 'SURVIVED BY NO ONE', 'SEE PAGE 6', 'REST'];
  const obit = (x, s, R, c, c2) => { x.textBaseline = 'top'; for (let k = 0; k < 3; k++) { const X = k * (s / 3) + 5, w = s / 3 - 10; let y = 4 + k * 9; x.fillStyle = c2; x.fillRect(X - 5, 0, 1, s); while (y < s - 14) { x.fillStyle = c; const t = NOTICE[Math.floor(R() * NOTICE.length)]; x.font = '700 9px Georgia, serif'; x.fillText(t, X, y, w); y += 13; const n = 2 + Math.floor(R() * 4); for (let i = 0; i < n && y < s - 8; i++) { x.fillStyle = c2; x.fillRect(X, y, w * (i === n - 1 ? 0.4 + R() * 0.4 : 0.94 + R() * 0.06), 1.5); y += 4.4; } if (R() < 0.3 && y < s - 44) { SH.skull(x, X + w / 2, y + 17, 14, 0, c, '#0a0909'); y += 36; } y += 6; x.fillStyle = c2; x.fillRect(X + w * 0.3, y, w * 0.4, 0.8); y += 6; } } };
  const badge = (fn) => (x) => { x.save(); x.translate(182, 20); x.shadowColor = 'rgba(0,0,0,0.85)'; x.shadowBlur = 4; fn(x); x.restore(); };
  const SK = (id, name, rar, p, o) => Object.assign({ id, name, cat: 'prestige', rar, prestige: p, sided: true, snd: 'deadhour', aura: [] }, o);
  const DEF = [
    SK('prkintsugi', 'Kintsugi', 'epic', 1, { desc: 'It was broken into thirty pieces, and somebody put it back together with gold. It is stronger where it broke.',
      body: { tex: (x, s, R) => { lacquer(x, s, R); veins(x, s, K.mul32(99), '#5a3608', 3, 6); veins(x, s, K.mul32(99), '#eec060', 3, 3.6); veins(x, s, K.mul32(99), '#fff0c0', 3, 1.1); }, r: 0.12, m: 0.2, env: 1, glow: false },
      parts: gold(), furn: hide(), charm: 'goldcross', flash: 0xffd080, tracer: 0xffc860, kill: 'gilt', aura: [{ icon: 10, mode: 'fall', n: 5, col: [0xffd878, 0xc89030], size: [0.003, 0.006], life: [1.4, 2.4], blend: 'add', a: 0.9 }], iconFx: badge((x) => { x.fillStyle = GOLD; x.font = '900 22px Georgia, serif'; x.textAlign = 'center'; x.fillText('I', 0, 8); }) }),
    SK('probit', 'Obituary', 'epic', 3, { desc: 'The death notices, printed in gold on black, and every name in them is yours. The paper has been wrong about you so far.',
      body: { tex: (x, s, R, g) => { if (g) P.fill(x, s, '#000'); else { P.fill(x, s, '#0d0c0c'); P.noise(x, s, R, 1600, 0.07); } obit(x, s, R, g ? '#5a3c0c' : '#e2b452', g ? '#20160a' : 'rgba(200,160,84,0.42)'); }, r: 0.5, m: 0.12, env: 0.4, glow: true, ei: 0.8 },
      parts: gold(), furn: hide('#171213'), charm: 'hornskull', flash: 0xffdca0, tracer: 0xffd890, kill: 'grave', iconFx: badge((x) => { x.fillStyle = '#111'; x.fillRect(-13, -15, 26, 31); x.fillStyle = GOLD; x.fillRect(-10, -12, 20, 4); for (let i = 0; i < 5; i++) x.fillRect(-10, -4 + i * 4, i % 2 ? 14 : 20, 1.6); }) }),
    SK('prblacksun', 'Black Sun', 'legendary', 7, { desc: 'It comes up at midnight, it gives no light, and everything that grows turns toward it. Every kill is a small eclipse.',
      body: { tex: (x, s, R, g) => { if (g) P.fill(x, s, '#000'); else lacquer(x, s, R, '#0b0a0c'); const L = [[0.27, 0.28, 46], [0.77, 0.74, 54], [0.8, 0.2, 24], [0.24, 0.8, 27]]; P.tiled(x, s, () => { for (const [a, b, r] of L) { x.save(); x.translate(a * s, b * s); for (let i = 0; i < 32; i++) { x.rotate(TAU / 32); x.fillStyle = i % 2 ? '#e8b850' : '#8a5a18'; x.beginPath(); x.moveTo(-r * 0.06, -r * 0.64); x.lineTo(0, -r * (i % 4 === 1 ? 1.08 : i % 2 ? 0.92 : 0.8)); x.lineTo(r * 0.06, -r * 0.64); x.fill(); } x.fillStyle = g ? '#c06a10' : '#f0c870'; x.beginPath(); x.arc(0, 0, r * 0.6, 0, TAU); x.fill(); x.fillStyle = g ? '#000' : '#040304'; x.beginPath(); x.arc(0, 0, r * 0.555, 0, TAU); x.fill(); x.restore(); } }); }, r: 0.18, m: 0.3, env: 0.9, glow: true, ei: 0.75, anim: 'breathe' },
      parts: gold(), furn: { tex: (x, s, R) => P.velvet(x, s, R, '#120d12'), r: 0.9, m: 0 }, charm: 'goldcross', flash: 0xffb040, tracer: 0xffa830, kill: 'prsun', aura: [{ icon: 8, mode: 'orbit', n: 5, col: [0xffb040, 0xffe0a0], size: [0.006, 0.011], life: [1.6, 2.6], blend: 'add', a: 0.8 }], iconFx: badge((x) => { x.fillStyle = GOLD; for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); x.beginPath(); x.moveTo(-2, -9); x.lineTo(0, -16); x.lineTo(2, -9); x.fill(); } x.beginPath(); x.arc(0, 0, 9, 0, TAU); x.fill(); x.fillStyle = '#060406'; x.beginPath(); x.arc(0, 0, 7.6, 0, TAU); x.fill(); }) }),
    SK('prlastlight', 'Last Light', 'legendary', 9, { desc: 'One candle for everybody who went in with you. They burn down while you hold it, and then there is one more.',
      body: { tex: (x, s, R, g) => { if (g) P.fill(x, s, '#000'); else { const q = x.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#0a090a'); q.addColorStop(0.5, '#1a1208'); q.addColorStop(1, '#0a090a'); x.fillStyle = q; x.fillRect(0, 0, s, s); } const L = []; for (let i = 0; i < 40; i++) L.push([(i % 10 + 0.5) * s / 10 + (R() - 0.5) * 9, Math.floor(i / 10) * s / 4 + 34 + R() * 20, 12 + R() * 20, 3 + R() * 1.6]); P.tiled(x, s, () => { for (const [X, Y, h, w] of L) { const f = x.createRadialGradient(X, Y - 5, 0, X, Y - 5, 17); f.addColorStop(0, g ? 'rgba(255,150,40,0.7)' : 'rgba(255,190,90,0.5)'); f.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = f; x.fillRect(X - 17, Y - 22, 34, 34); if (!g) { x.fillStyle = '#cda25a'; x.fillRect(X - w / 2, Y, w, h); x.fillStyle = '#8a6224'; x.fillRect(X + w * 0.15, Y, w * 0.35, h); } x.fillStyle = '#ffeab0'; x.beginPath(); x.ellipse(X, Y - 5, 1.7, 5, 0, 0, TAU); x.fill(); } }); }, r: 0.4, m: 0.1, env: 0.4, glow: true, ei: 1.1, anim: 'flicker' },
      parts: gold(), furn: hide('#100c0a'), charm: 'goldcross', flash: 0xffb050, tracer: 0xffc070, kill: 'prcandles', aura: [{ icon: 15, mode: 'rise', n: 6, col: [0xffb040, 0xffe0a0], size: [0.006, 0.011], life: [0.7, 1.3], blend: 'add', a: 0.9 }], iconFx: badge((x) => { x.fillStyle = '#d8b068'; x.fillRect(-4, -2, 8, 17); x.fillStyle = '#ffd880'; x.beginPath(); x.ellipse(0, -9, 3.6, 7, 0, 0, TAU); x.fill(); }) }),
    SK('preleventh', 'The Eleventh Hour', 'legendary', 10, { desc: 'Molten gold, still running, and every clock in it stands at eleven. You did this ten times. Nobody can tell you what comes at twelve.',
      body: { tex: (x, s, R, g) => { if (g) P.fill(x, s, '#000'); else lacquer(x, s, R, '#0c0808'); veins(x, s, K.mul32(5), g ? '#7a2204' : '#8a2c06', 3, 9); veins(x, s, K.mul32(5), g ? '#ff7a10' : '#f0a830', 3, 4.4); veins(x, s, K.mul32(5), g ? '#ffd070' : '#fff0c0', 3, 1.5); const L = [[0.25, 0.25, 26], [0.75, 0.72, 32], [0.72, 0.22, 16], [0.22, 0.76, 18]]; P.tiled(x, s, () => { for (const [a, b, r] of L) { x.save(); x.translate(a * s, b * s); x.fillStyle = '#080506'; x.beginPath(); x.arc(0, 0, r * 1.08, 0, TAU); x.fill(); face(x, r, g ? '#d88a20' : '#f0c060', g ? '#ff3010' : '#ff4a28'); x.restore(); } }); }, r: 0.16, m: 0.25, env: 0.9, glow: true, ei: 1.15, anim: 'surge' },
      parts: gold(), furn: { tex: (x, s, R, g) => { lacquer(x, s, R, '#100a0a'); veins(x, s, R, g ? '#401004' : '#6a2008', 4, 3); }, r: 0.4, m: 0.1 }, charm: 'hornskull', flash: 0xff7020, tracer: 0xff8a30, kill: 'midnight', aura: [{ icon: 8, mode: 'rise', n: 8, col: [0xff6a10, 0xffc050], size: [0.005, 0.01], life: [0.8, 1.7], blend: 'add', a: 1 }, { icon: 10, mode: 'fall', n: 4, col: [0xffd878], size: [0.003, 0.005], life: [1.2, 2], blend: 'add', a: 0.9 }], iconFx: badge((x) => { x.fillStyle = '#0a0606'; x.beginPath(); x.arc(0, 0, 15, 0, TAU); x.fill(); face(x, 13, '#f0c060', '#ff4a28'); }) }),
  ];
  for (const k of DEF) SS.WSKIN[k.id] = k; // (known to every gun, but in no chest)
  Object.assign(KILL, {
    prsun(F, p) { F.glow(p, 0xffa030, 2.2, 0.5); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, q = 1.5 + (i % 4 === 1 ? 1.1 : 0); F.emit(true, p, new V3(Math.cos(a) * q, Math.sin(a) * q, (Math.random() - 0.5) * 0.4), { life: rnd(0.6, 1.1), s0: 0.1, s1: 0.02, frame: 8, col: i % 2 ? 0xffc050 : 0xff7a18, drag: 1.6 }); } F.smoke(p, 6, 0x0a0708, 0.7); },
    prcandles(F, p) { for (let i = 0; i < 16; i++) F.emit(true, new V3(p.x + rnd(-0.7, 0.7), p.y - 0.9, p.z + rnd(-0.7, 0.7)), new V3(0, rnd(0.6, 1.9), 0), { life: rnd(1, 1.9), s0: 0.13, s1: 0.03, frame: 15, col: i % 3 ? 0xffb040 : 0xfff0c0, drag: 1.1, rot: 0, fadeIn: i * 0.02 }); F.glow(p, 0xffa040, 1.5, 0.6); },
  });

  // ---------- things to wear ----------
  const MC = {}, mat = (k, f) => MC[k] || (MC[k] = f()), geo = (k, f) => SS.geo('pr_' + k, f);
  const std = (c, r = 0.6, m = 0, e) => mat('s' + [c, r, m, e ? JSON.stringify(e) : ''], () => SS.std(c, null, r, Object.assign({ metalness: m, plain: true }, e || {})));
  const goldM = () => mat('gold', () => SS.std(0xe4b04a, null, 0.24, { metalness: 0.9, plain: true, envMap: K.env(), envMapIntensity: 0.9, emissive: 0x2a1a04 })), blackM = () => mat('blk', () => SS.std(0x0c0b0d, null, 0.16, { metalness: 0.25, plain: true, envMap: K.env(), envMapIntensity: 0.8 }));
  const lit = (c, op) => mat('l' + c + op, () => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const put = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = !m.transparent; p.add(o); return o; };
  const grp = (p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); p.add(g); return g; };
  const box = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1)), cyl = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 26)), ball = () => geo('ball', () => new THREE.SphereGeometry(1, 16, 12)), cone = () => geo('cone', () => new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0)), ring = (t) => geo('ring' + t, () => new THREE.TorusGeometry(1, t, 8, 48));

  SS.COLLECTIONS.unshift({ id: 'prestige', name: 'Prestige', cls: 'prestige', tip: 'Black and gold, and never for sale. You get to rank 50 and you give it back.' });
  SS.OUTFITS.push(
    { id: 'prmidnight', name: 'Midnight Mass', price: 0, prestige: true, earned: 'Prestige V', body: 'f', top: [0x0c0a0c, 'tale_prvein:#e8b850'], legs: [0x0c0a0c, 'plain'], skirt: 0x050406, skirtLen: 0.86, skirtPat: 'tale_prveinskirt:#e8b850', shoes: 0x09080a, skin: 0xe4cdbe, hair: [0xe6e0d4, 'longstraight'], sleeves: 'long', plainSleeves: true, gloves: 0x0c0b0e, eyes: 0xd8a040, lips: 0x3a0c12, mask: 'prveil', adorn: ['eyeliner', 'prwatch', 'prclaws'] },
    { id: 'prbaron', name: 'The Late Baron', price: 0, prestige: true, earned: 'Prestige VI', body: 'm', top: [0x0c0b0d, 'tale_prbrocade:#d8a840'], legs: [0x0c0b0d, 'plain'], shoes: 0x09080a, skin: 0x2a2220, hair: [0x0c0a0a, 'slick'], sleeves: 'long', plainSleeves: true, gloves: 0x0c0b0e, eyes: 0xf0b838, mask: 'prbaron', adorn: ['prwatch', 'prboards'] },
  );
  SS.GEAR.push({ id: 'prhalo', name: 'Black Halo', price: 0, icon: '☀️', prestige: true, earned: 'Prestige II' }, { id: 'prcrown', name: 'Crown of Hours', price: 0, icon: '👑', prestige: true, earned: 'Prestige VIII' });
  SS.BACK.push({ id: 'prlongcase', name: 'The Long Case', price: 0, icon: '🕰️', prestige: true, earned: 'Prestige IV' });
  Object.assign(SS.MASK_ZONE, { prveil: 'face', prbaron: 'top' });

  const crackle = (x, s, c, n, w) => { x.strokeStyle = c; x.lineJoin = x.lineCap = 'round'; const go = (X, Y, a, len, q, d) => { x.lineWidth = q; x.beginPath(); x.moveTo(X, Y); const kids = []; for (let i = 0; i < len; i++) { a += (Math.random() - 0.5) * 1.0; X += Math.cos(a) * s * 0.045; Y += Math.sin(a) * s * 0.045; x.lineTo(X, Y); if (d < 2 && Math.random() < 0.3) kids.push([X, Y, a + (Math.random() < 0.5 ? 1 : -1)]); } x.stroke(); for (const k of kids) go(k[0], k[1], k[2], len * 0.5, q * 0.6, d + 1); }; for (let i = 0; i < n; i++) go(Math.random() * s, Math.random() * s, Math.random() * TAU, 9, w, 0); };
  Object.assign(FAB, {
    tale_prvein(x, s, A) { crackle(x, s, 'rgba(120,74,14,0.8)', 6, 4.6); x.globalAlpha = 1; crackle(x, s, A, 7, 2.2); crackle(x, s, '#ffe6a4', 4, 0.9); SS.rollHalf(x, s); },
    tale_prveinskirt(x, s, A) { x.fillStyle = 'rgba(5,4,5,0.72)'; x.fillRect(0, 0, s, s); for (let i = 0; i < 12; i++) { const g = x.createLinearGradient(i * s / 12, 0, (i + 1) * s / 12, 0); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.5, 'rgba(255,240,220,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = g; x.fillRect(i * s / 12, 0, s / 12, s); } x.strokeStyle = A; x.lineCap = 'round'; for (let i = 0; i < 11; i++) { let X = (i + 0.5) * s / 11, Y = s; x.lineWidth = 2.1; x.beginPath(); x.moveTo(X, Y); const top = s * (0.2 + Math.random() * 0.45); while (Y > top) { X += (Math.random() - 0.5) * s * 0.055; Y -= s * 0.05; x.lineTo(X, Y); } x.stroke(); x.lineWidth = 1; for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(X, Y); let a = X, b = Y; for (let j = 0; j < 4; j++) { a += (k ? 1 : -1) * Math.random() * 9; b -= s * 0.028; x.lineTo(a, b); } x.stroke(); } } x.fillStyle = A; x.fillRect(0, s * 0.965, s, s * 0.018); },
    tale_prbrocade(x, s, A) { const u = s / 5; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { x.save(); x.translate((i + (j % 2) * 0.5) * u, j * u * 0.86); x.scale(u / 60, u / 60); x.strokeStyle = A; x.globalAlpha = 0.72; x.lineWidth = 1.7; for (const q of [-1, 1]) { x.beginPath(); x.moveTo(0, 24); x.bezierCurveTo(q * 24, 16, q * 22, -10, q * 6, -6); x.bezierCurveTo(q * -2, -3, q * 6, 8, q * 11, 3); x.stroke(); x.beginPath(); x.moveTo(0, -4); x.bezierCurveTo(q * 10, -16, q * 6, -24, 0, -27); x.stroke(); } x.globalAlpha = 0.9; SH.skull(x, 0, 12, 7, 0, A, '#0c0b0d'); x.restore(); } SS.rollHalf(x, s); },
  });
  if (SS.CUTS) { const c = SS.CUTS.CUT; Object.assign(c, { tale_prvein: c.tale_gown, tale_prbrocade: { weave: 'silk', fit: 'coat', tails: 0.5, cuff: 'strap', sew(t) { t.lapels(46, 22, { col: 0x060507 }); for (const x of [57, 71]) t.btns(x, [48, 60, 72, 84], 0.0066, 0xe2ac3a, { metal: 1, dome: 1, h: 0.7 }); t.belt(96, 8, 0.005, 0x060608, 0xe2ac3a); } } }); if (SS.CUTS.SKIRT) SS.CUTS.SKIRT.tale_prveinskirt = [14, 0.013, 's']; }

  // a porcelain half mask, black, mended with gold; a fringe of fine chain hangs from it over the mouth
  MASK.prveil = (h) => {
    put(h, geo('half', () => { const q = new THREE.SphereGeometry(0.1175, 40, 14, PI / 2 - 1.05, 2.1, PI * 0.28, PI * 0.27), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); a.setXYZ(i, x * 0.99, y * 1.04 + 0.004, z * 0.985 + 0.0045 + 0.006 * Math.exp(-((x / 0.014) ** 2)) * (y < 0.03 ? 1 : 0.3)); } q.computeVertexNormals(); return q; }), mat('halfM', () => { const t = SS.tex(512, 192, (x) => { x.clearRect(0, 0, 512, 192); x.save(); x.beginPath(); x.moveTo(8, 6); x.quadraticCurveTo(256, 40, 504, 6); x.quadraticCurveTo(506, 150, 372, 186); x.quadraticCurveTo(286, 178, 256, 128); x.quadraticCurveTo(226, 178, 140, 186); x.quadraticCurveTo(6, 150, 8, 6); x.fillStyle = '#0c0a0d'; x.fill(); x.clip(); crackle(x, 420, '#d8a23c', 7, 3.4); crackle(x, 420, '#ffe0a0', 3, 1.2); x.strokeStyle = '#e8b850'; x.lineWidth = 7; x.stroke(); x.restore(); for (const X of [172, 340]) { x.strokeStyle = '#e8b850'; x.lineWidth = 6; x.beginPath(); x.ellipse(X, 96, 46, 22, 0, 0, TAU); x.stroke(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(X, 96, 43, 19, 0, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over'; } }); return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.2, metalness: 0.35, envMap: K.env(), envMapIntensity: 0.6 }); }));
    for (let i = 0; i < 13; i++) { const t = (i - 6) / 6, a = t * 0.72, L = 0.05 - Math.abs(t) * 0.018 + (i % 2) * 0.006; put(h, cyl(), goldM(), Math.sin(a) * 0.112, -0.022 - L / 2 + Math.abs(t) * 0.012, Math.cos(a) * 0.108 + 0.004, 0.06, 0, 0, 0.0011, L, 0.0011); put(h, ball(), goldM(), Math.sin(a) * 0.113, -0.024 - L + Math.abs(t) * 0.012, Math.cos(a) * 0.109 + 0.004, 0, 0, 0, 0.0028); }
  };
  const faceM = () => mat('hatF', () => { const t = SS.tex(128, 128, (x) => { x.fillStyle = '#efe4c8'; x.fillRect(0, 0, 128, 128); x.translate(64, 64); face(x, 54, '#1a1210', '#a01414', 11, 57); }); return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35, roughness: 0.3 }); });
  // a silk hat with a clock for a hatband, and a gold jaw
  MASK.prbaron = (h) => {
    const g = grp(h, 0, 0.1, -0.006, -0.08, 0, 0.05), f = mat('felt', () => SS.std(0x100e11, null, 0.42, { metalness: 0.15, side: THREE.DoubleSide, plain: true }));
    put(g, geo('hatc', () => new THREE.LatheGeometry([[0.104, 0], [0.1, 0.05], [0.099, 0.11], [0.108, 0.17], [0.112, 0.186], [0.106, 0.19], [0, 0.191]].map(([a, b]) => new THREE.Vector2(a, b)), 36)), f, 0, 0, 0, 0, 0, 0, 1, 1, 1.06);
    put(g, geo('hatb', () => { const q = new THREE.RingGeometry(0.1, 0.172, 48, 4).rotateX(-PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = (Math.hypot(x, z) - 0.1) / 0.072; p.setXYZ(i, x, t * t * 0.03 * Math.abs(Math.sin(Math.atan2(x, z))), z * 1.06); } q.computeVertexNormals(); return q; }), f);
    put(g, geo('hatn', () => new THREE.CylinderGeometry(0.1015, 0.1045, 0.034, 36, 1, true).scale(1, 1, 1.06)), goldM(), 0, 0.019, 0); put(g, cyl(), std(0x0a0808, 0.3), 0, 0.03, 0.112, PI / 2, 0, 0, 0.034, 0.008, 0.034); put(g, ring(0.09), goldM(), 0, 0.03, 0.1165, 0, 0, 0, 0.034);
    put(g, geo('hatf', () => new THREE.CircleGeometry(0.031, 28)), faceM(), 0, 0.03, 0.1175);
    // his own jaw went missing; this one was made to measure
    put(h, geo('jaw', () => { const q = new THREE.SphereGeometry(0.1165, 30, 10, PI / 2 - 1.2, 2.4, PI * 0.565, PI * 0.29), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * 0.97, a.getY(i) * 1.12, a.getZ(i) + 0.007); q.computeVertexNormals(); return q; }), mat('jawM', () => { const m = goldM().clone(); m.side = THREE.DoubleSide; return m; }));
    for (let i = 0; i < 8; i++) { const a = (i - 3.5) * 0.115; put(h, box(), goldM(), Math.sin(a) * 0.1125, -0.024, Math.cos(a) * 0.1155 + 0.006, 0.05, a, 0, 0.0105, 0.017, 0.006); }
  };
  Object.assign(ADORN, {
    prwatch(J) { // a watch on a long chain. It is right twice a day
      const g = grp(J.chest, 0, 0, 0); const pts = Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = PI * t; return new V3(Math.cos(a) * 0.076, 0.112 - Math.sin(a) * 0.12, 0.104 + Math.sin(a) * 0.036); });
      for (let i = 0; i < 40; i++) { const t = i / 39, k = t * 14, q = Math.min(13, Math.floor(k)), p = pts[q].clone().lerp(pts[q + 1], k - q); put(g, ring(0.3), goldM(), p.x, p.y, p.z, i % 2 ? PI / 2 : 0, 0.4, 0, 0.0036); }
      const w = grp(g, 0, -0.028, 0.146, -0.1); put(w, cyl(), goldM(), 0, 0, 0, PI / 2, 0, 0, 0.024, 0.009, 0.024); put(w, geo('hatf', () => new THREE.CircleGeometry(0.031, 28)), faceM(), 0, 0, 0.0052, 0, 0, 0, 0.64);
    },
    prclaws(J) { for (const n of ['handL', 'handR']) if (J[n]) for (let i = 0; i < 4; i++) put(J[n], cone(), goldM(), (n === 'handL' ? 1 : -1) * 0.004, -0.088 + Math.abs(i - 1.5) * 0.004, (i - 1.5) * 0.0165 + 0.004, PI, 0, 0, 0.006, 0.026, 0.006); },
    prboards(J) { for (const s of [-1, 1]) { const n = s < 0 ? J.shL : J.shR; if (!n) continue; const g = grp(n, s * 0.004, 0.045, 0, 0, 0, s * -0.12); put(g, ball(), blackM(), 0, 0, 0, 0, 0, 0, 0.068, 0.018, 0.07); put(g, ring(0.09), goldM(), 0, 0.001, 0, PI / 2, 0, 0, 0.066); for (let i = 0; i < 11; i++) { const a = (i / 10) * PI - PI / 2; put(g, cyl(), goldM(), s * Math.cos(a) * 0.064, -0.026, Math.sin(a) * 0.066, 0, 0, 0, 0.0036, 0.05, 0.0036); } } },
  });

  GEAR_X.prhalo = (g) => { // it hangs behind the head and turns, one ray for every hour
    const h = grp(g, 0, 0.075, -0.115, 0.1), r = grp(h); put(r, ring(0.055), blackM(), 0, 0, 0, 0, 0, 0, 0.158); put(r, ring(0.02), goldM(), 0, 0, 0.004, 0, 0, 0, 0.17); put(r, ring(0.022), goldM(), 0, 0, 0.004, 0, 0, 0, 0.146);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, big = i % 2 === 0; put(r, cone(), big ? goldM() : blackM(), Math.sin(a) * 0.168, Math.cos(a) * 0.168, 0, 0, 0, -a, big ? 0.0085 : 0.006, big ? (i % 6 ? 0.06 : 0.092) : 0.036, 0.004); }
    put(h, geo('hgl', () => new THREE.RingGeometry(0.1, 0.25, 40)), mat('hglM', () => new THREE.MeshBasicMaterial({ map: SS.tex(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 24, 64, 64, 64); q.addColorStop(0, '#000'); q.addColorStop(0.4, '#6a3a08'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), 0, 0, -0.006);
    r.children[0].onBeforeRender = () => { r.rotation.z = -now() * 0.24; };
  };
  GEAR_X.prcrown = (g) => { // twelve spikes, and a candle on every one of them
    const h = grp(g, 0, 0.096, -0.004, -0.07); put(h, geo('crb', () => new THREE.CylinderGeometry(0.122, 0.116, 0.036, 40, 1, true).scale(1, 1, 1.07)), mat('crM', () => { const m = blackM().clone(); m.side = THREE.DoubleSide; return m; }), 0, 0.012, 0); for (const y of [-0.006, 0.03]) put(h, geo('crr' + y, () => new THREE.TorusGeometry(y > 0 ? 0.1225 : 0.1165, 0.0034, 6, 48).rotateX(PI / 2).scale(1, 1, 1.07)), goldM(), 0, y, 0);
    const F = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, L = i % 3 ? 0.048 : 0.078, q = grp(h, Math.sin(a) * 0.123, 0.03, Math.cos(a) * 0.131, Math.cos(a) * 0.16, 0, -Math.sin(a) * 0.16); put(q, cone(), goldM(), 0, 0, 0, 0, 0, 0, 0.0088, L, 0.0088); put(q, cyl(), std(0xe8dcc0, 0.6), 0, L + 0.006, 0, 0, 0, 0, 0.0036, 0.02, 0.0036); F.push(put(q, ball(), lit(0xffb040, 0.95), 0, L + 0.026, 0, 0, 0, 0, 0.0042, 0.0098, 0.0042)); F.push(put(q, ball(), lit(0xff7a18, 0.2), 0, L + 0.026, 0, 0, 0, 0, 0.014)); if (!(i % 3)) put(h, ball(), std(0x9a0c14, 0.08, 0.2, { emissive: 0x4a0206 }), Math.sin(a) * 0.121, 0.012, Math.cos(a) * 0.1295, 0, 0, 0, 0.0085); }
    F[0].onBeforeRender = () => { const t = now(); F.forEach((f, i) => { if (i % 2) return; f.scale.y = 0.0098 * (1 + Math.sin(t * 9 + i * 2.1) * 0.14 + Math.sin(t * 23 + i) * 0.08); }); };
  };
  BACK_X.prlongcase = (c) => { // a grandfather clock on two straps. It keeps the real time, and at full height it is a coffin
    for (const s of [-1, 1]) put(c.root, geo('strap', () => new THREE.TorusGeometry(0.124, 0.006, 4, 18, PI).rotateY(PI / 2).scale(3, 1, 1)), c.B.leather, s * 0.1, -0.01, 0, 0, 0, 0, 1, 1, c.fem ? 0.88 : 1);
    const g = grp(c.root, 0, -0.06, c.bz - 0.085, 0, PI, 0), B = blackM(), G = goldM(); put(g, box(), B, 0, -0.06, 0, 0, 0, 0, 0.2, 0.42, 0.09); put(g, box(), B, 0, -0.29, 0, 0, 0, 0, 0.25, 0.06, 0.115); put(g, box(), B, 0, 0.245, 0, 0, 0, 0, 0.25, 0.22, 0.115); put(g, geo('ped', () => { const s = new THREE.Shape(); s.moveTo(-0.14, 0); s.lineTo(0, 0.075); s.lineTo(0.14, 0); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.115, bevelEnabled: false }).translate(0, 0, -0.0575); }), B, 0, 0.355, 0); for (const y of [0.132, 0.352, -0.262, -0.322]) put(g, box(), G, 0, y, 0, 0, 0, 0, 0.258, 0.007, 0.122); for (const s of [-1, 0, 1]) put(g, ball(), G, s * 0.12, s ? 0.37 : 0.445, 0, 0, 0, 0, 0.013);
    put(g, geo('dial', () => new THREE.CircleGeometry(0.092, 40)), mat('dialM', () => { const t = SS.tex(256, 256, (x) => { x.fillStyle = '#efe4c8'; x.fillRect(0, 0, 256, 256); x.translate(128, 128); x.fillStyle = '#1a1210'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 25px Georgia, serif'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { x.save(); x.rotate((i / 12) * TAU); x.translate(0, -98); x.fillText(n, 0, 0); x.restore(); }); x.strokeStyle = '#1a1210'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 118, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, 78, 0, TAU); x.stroke(); SH.skull(x, 0, 34, 17, 0, '#8a1a14', '#efe4c8'); }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }); }), 0, 0.243, 0.0585); put(g, ring(0.05), G, 0, 0.243, 0.059, 0, 0, 0, 0.094);
    const hand = (L, w) => { const q = grp(g, 0, 0.243, 0.062); put(q, box(), std(0x120c0a, 0.4), 0, L / 2 - 0.006, 0, 0, 0, 0, w, L, 0.002); return q; }, H = hand(0.05, 0.007), M = hand(0.078, 0.0045);
    put(g, box(), mat('glassBk', () => SS.std(0x1a0c06, null, 0.3, { emissive: 0x3a1a04, plain: true })), 0, -0.06, 0.0405, 0, 0, 0, 0.13, 0.34, 0.012); for (const s of [-1, 1]) { put(g, box(), G, s * 0.068, -0.06, 0.047, 0, 0, 0, 0.005, 0.346, 0.006); put(g, box(), G, 0, -0.06 + s * 0.172, 0.047, 0, 0, 0, 0.14, 0.005, 0.006); }
    const pn = grp(g, 0, 0.1, 0.049); put(pn, box(), G, 0, -0.12, 0, 0, 0, 0, 0.0035, 0.24, 0.002); put(pn, cyl(), G, 0, -0.25, 0, PI / 2, 0, 0, 0.03, 0.005, 0.03); put(pn, cyl(), G, 0, -0.02, -0.002, PI / 2, 0, 0, 0.005, 0.006, 0.005);
    M.children[0].onBeforeRender = () => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60; M.rotation.z = -(m / 60) * TAU; H.rotation.z = -((d.getHours() % 12 + m / 60) / 12) * TAU; pn.rotation.z = Math.sin(now() * PI) * 0.13; };
  };

  // ====================================================================================================================
  // The emblem and the name
  // ====================================================================================================================
  let uid = 0;
  function emblem(rank, p, size, kit) { // kit: { SHAPE, GLYPH, TGLYPH, tierOf, svg } of js/progress.js
    const { SHAPE, GLYPH, TGLYPH, tierOf, svg } = kit, t = tierOf(rank), pips = ((rank - 1) % 5) + 1, id = 'prs' + uid++, top = p >= MAX, H = top ? '#ff5a2a' : '#ffdf96';
    let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0bc"/><stop offset=".45" stop-color="#d8a23c"/><stop offset="1" stop-color="#6a4210"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2320"/><stop offset="1" stop-color="#080607"/></linearGradient><radialGradient id="${id}g"><stop offset=".55" stop-color="${top ? '#ff4a10' : '#f0a830'}" stop-opacity=".5"/><stop offset="1" stop-color="#f0a830" stop-opacity="0"/></radialGradient></defs>`;
    if (p >= 5) s += `<circle r="50" fill="url(#${id}g)"/>`;
    s += `<circle r="45" fill="url(#${id}b)" stroke="url(#${id})" stroke-width="2.4"/><circle r="34.5" fill="#0b0808" stroke="url(#${id})" stroke-width="1.2"/>`; // the clock: ten hours, and as many of them lit as you have been back
    for (let i = 0; i < 10; i++) { const on = i < p, a = i * 36; s += `<path d="M0,-43.6L3,-39.8L0,-36L-3,-39.8Z" transform="rotate(${a})" fill="${on ? H : '#2e2418'}"${on ? ` stroke="${top ? '#ffd8a0' : '#fff6d8'}" stroke-width=".5"` : ''}/>`; }
    if (t >= 8) { const h = '<path d="M-11,-19C-17,-27 -15,-34 -7,-37C-10,-32 -9,-27 -4,-22Z" fill="#0c0909" stroke="' + `url(#${id})` + '" stroke-width="1.3"/>'; s += h + `<g transform="scale(-1,1)">${h}</g>`; }
    s += `<g transform="scale(.76)"><path d="${SHAPE[t]}" fill="url(#${id}b)" stroke="url(#${id})" stroke-width="3.4"/><path d="${SHAPE[t]}" fill="none" stroke="#e8b850" stroke-opacity=".35" stroke-width="1.2" transform="scale(.84)"/>${GLYPH[TGLYPH[t]]('#e8b850', '#fff0bc', '#120d0b')}</g>`;
    for (let i = 0; i < pips; i++) s += `<path d="M0,-2.7L2.7,0L0,2.7L-2.7,0Z" transform="translate(${((i - (pips - 1) / 2) * 6.6).toFixed(1)},31)" fill="#f0c868" stroke="#2a1a06" stroke-width=".8"/>`;
    const w = 13 + ROMAN[p].length * 4.4; s += `<path d="M${-w / 2 - 4},44.5L${-w / 2},38.4H${w / 2}L${w / 2 + 4},44.5L${w / 2},50H${-w / 2}Z" fill="${top ? '#5a0a08' : '#120c0a'}" stroke="url(#${id})" stroke-width="1.2"/><text y="47.9" text-anchor="middle" font-size="9.6" font-weight="700" font-family="Cinzel, Georgia, serif" fill="#ffe6a8">${ROMAN[p]}</text>`;
    return svg(s, size, 'pg-emb pr-emb');
  }
  const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const clean = (p) => Math.max(0, Math.min(MAX, Math.floor(+p) || 0));
  const name = (text, p) => (clean(p) ? `<span class="prn${p >= MAX ? ' top' : ''}">${esc(text)}</span>` : esc(text));
  // the same on a canvas: a black plate, gold letters, a gold hair line above and below
  function paint(x, text, cx, cy, px, p) {
    const w = x.measureText(text).width, g = x.createLinearGradient(0, cy - px * 0.6, 0, cy + px * 0.6); g.addColorStop(0, '#fff2c4'); g.addColorStop(0.5, '#e4ac40'); g.addColorStop(1, '#9a6418');
    x.save(); x.shadowBlur = 0; x.fillStyle = 'rgba(8,6,6,0.88)'; x.fillRect(cx - w / 2 - 12, cy - px * 0.72, w + 24, px * 1.44); x.fillStyle = p >= MAX ? '#ff5a2a' : '#d8a23c'; x.fillRect(cx - w / 2 - 12, cy - px * 0.72, w + 24, 1.6); x.fillRect(cx - w / 2 - 12, cy + px * 0.72 - 1.6, w + 24, 1.6); if (p >= MAX) { x.shadowColor = '#ff4a10'; x.shadowBlur = 12; } x.fillStyle = g; x.fillText(text, cx, cy); x.restore();
  }

  // ====================================================================================================================
  // Doing it
  // ====================================================================================================================
  const level = () => clean((PG.data().circle || 1) - 1), can = () => PG.data().rank >= PG.MAX_RANK && level() < MAX;
  const own = (r) => (r.kind === 'wskins' ? SS.Save.data.owned.wskins : SS.Save.data.owned[r.kind]).includes(r.id);
  const item = (r) => (r.kind === 'wskins' ? SS.WSKIN[r.id] : (r.kind === 'gear' ? SS.GEAR : r.kind === 'back' ? SS.BACK : SS.OUTFITS).find((x) => x.id === r.id));
  const KIND = { wskins: 'Weapon skin', gear: 'Headgear', back: 'On your back', outfits: 'Outfit' };
  // whoever went down the old Circles gets what those are worth now
  function catchUp() { const p = level(); let n = 0; for (let i = 1; i <= p; i++) if (!own(REWARDS[i])) { SS.Save.data.owned[REWARDS[i].kind].push(REWARDS[i].id); n++; } if (n) SS.Save.save(); return n; }
  function up() {
    if (!can()) return 0; const D = PG.data(), p = level() + 1; D.circle++; D.rank = 1; D.xp = 0; D.keys = (D.keys || 0) + KEYS; SS.Save.data.coins += coinsFor(p); catchUp(); SS.Save.save(); return p;
  }
  const pic = (r) => (r.kind === 'wskins' ? `<img data-pric="${r.id}" alt="">` : `<img data-look="${r.kind}:${r.id}" alt="">`);
  const pics = (el) => { if (SS.Pics) SS.Pics.fill(el); el.querySelectorAll('[data-pric]').forEach((im) => SS.Skins.iconLater(im.dataset.pric, (u) => { im.src = u; im.classList.add('on'); })); };

  // its part of the rank page (js/progress.js)
  function html() {
    const p = level(), D = PG.data(), ready = can(), next = REWARDS[p + 1];
    return `<h2>Prestige</h2><section class="pr${ready ? ' ready' : ''}"><div class="pr-top">${PG.emblem(ready ? 1 : D.rank, Math.min(MAX, p + (ready || !p ? 1 : 0)) + 1, 104)}<div><small>${p ? `Prestige ${ROMAN[p]} of X` : ready ? 'Rank 50 reached' : 'Not yet'}</small><h3>${ready ? `Prestige ${ROMAN[p + 1]} is waiting` : p >= MAX ? 'There is nothing after this' : `Rank 50, and then you give it back`}</h3>
      <p>${p >= MAX ? 'Ten times to the top and ten times back down. Your name burns now.' : `You go back to rank 1. You keep everything you own, and you get <b>${item(next).name}</b>, <b>${fmt(coinsFor(p + 1))} ¢</b>, <b>${KEYS} chest keys</b>, ${p ? 'another ' : ''}<b>10% ${p ? '' : 'more '}XP and coins</b> for good, and ${p ? 'one more hour lit on your emblem' : 'a black and gold emblem and name that everybody sees'}.`}</p>
      ${ready ? `<button class="btn go" id="pgDescend">Prestige</button>` : p >= MAX ? '' : `<p class="pr-far">${PG.MAX_RANK - D.rank} rank${PG.MAX_RANK - D.rank === 1 ? '' : 's'} to go</p>`}</div></div>
      <div class="pr-road" id="prRoad">${REWARDS.slice(1).map((r, i) => `<div class="pr-it${i + 1 <= p ? ' got' : i === p ? ' next' : ''}" data-pr="${i + 1}"><i>${ROMAN[i + 1]}</i><span>${pic(r)}</span><b>${item(r).name}</b><small>${KIND[r.kind]}</small></div>`).join('')}</div></section>`;
  }
  function bind(body, api) {
    pics(body); const b = $('pgDescend'), road = $('prRoad'), nx = road && (road.querySelector('.next') || road.lastElementChild);
    if (nx) requestAnimationFrame(() => { road.scrollLeft = Math.max(0, nx.offsetLeft - road.clientWidth / 2 + nx.offsetWidth / 2); });
    if (b) b.addEventListener('click', () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Give back rank 50?'; SS.Audio.uiClick(); return; } const was = PG.emblem(PG.data().rank, PG.data().circle, 220), p = up(); if (!p) return; ceremony(p, was, () => { api.refreshTop(); api.rerender(); }); });
  }
  // the old emblem breaks along the middle and falls away; the new one is behind it
  function ceremony(p, was, done) {
    const r = REWARDS[p], el = document.createElement('div'); el.id = 'prFx'; el.className = p >= MAX ? 'top' : '';
    el.innerHTML = `<div class="px-in"><div class="px-em"><div class="px-new">${PG.emblem(1, p + 1, 220)}</div><div class="px-old l">${was}</div><div class="px-old r">${was}</div>${Array.from({ length: 26 }, (_, i) => `<i style="--a:${(i / 26 * 360).toFixed(0)}deg;--d:${(90 + (i * 53) % 130)}px;--t:${(0.7 + (i % 5) * 0.16).toFixed(2)}s"></i>`).join('')}</div>
      <h2>Prestige ${ROMAN[p]}</h2><p>${p === 1 ? 'Your name is black and gold now. Everybody sees it.' : p >= MAX ? 'Ten times. It is all lit.' : 'Back to the bottom, a little heavier.'}</p>
      <div class="px-get"><span>${pic(r)}</span><div><b>${item(r).name}</b><small>${KIND[r.kind]}, in your Wardrobe</small><small>+${fmt(coinsFor(p))} ¢ · ${KEYS} chest keys · ${p * 10}% more XP and coins</small></div></div><button class="btn go">Carry on</button></div>`;
    document.body.appendChild(el); pics(el); if (SS.Audio.ctx) { SS.Audio.prestige(p); } const btn = el.querySelector('button'), end = () => { if (!el.isConnected || el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => el.remove(), 420); done(); };
    btn.addEventListener('click', end); const ready = performance.now() + 900; const key = (e) => { if (!el.isConnected) { removeEventListener('keydown', key, true); return; } if (e.key !== 'Escape' && e.key !== 'Enter') return; e.preventDefault(); e.stopImmediatePropagation(); if (performance.now() > ready) { removeEventListener('keydown', key, true); end(); } }; addEventListener('keydown', key, true); setTimeout(() => btn.focus({ preventScroll: true }), 1600);
  }
  Object.assign(SS.Audio, {
    prestige(p) { // a pane of something breaking, and then a bell for every hour that is lit
      if (!this.ctx) return; const o = this.bus(0, 0.85); this.whoosh(0, 0.75, 0.2, o, 300, 2600, 0.8); this.burst(0.72, 0.5, 0.5, o, { type: 'highpass', f0: 3000, f1: 1200, q: 0.5, atk: 0.002 }); for (let i = 0; i < 9; i++) this.clink(0.72 + i * 0.045 + Math.random() * 0.03, 0.14, o, 2200 + Math.random() * 2600, 0.4, [1, 2.7, 4.1]);
      this.sub(0.72, 70, 30, 1.9, 0.6, o, { drive: 3 }); for (let i = 0; i < p; i++) this.clink(1.35 + i * 0.34, 0.34, o, 147, 2.6, [1, 2.0, 2.41, 3.0, 4.18]); this.padNotes && this.padNotes([110, 164.8, 220, 277.2], 1.2, 4, 0.1, o, 1200);
    },
  });

  SS.Prestige = { MAX, ROMAN, REWARDS, level, can, up, catchUp, emblem, name, paint, clean, html, bind, item, ceremony, skins: () => DEF.filter((k) => SS.Save.data.owned.wskins.includes(k.id)) };
})(window.SS);
