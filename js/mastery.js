// DEAD HOURS — weapon mastery: every weapon learns your hands.
// Kills with a weapon raise its level (1 to 10, each level pays coins and XP). Five goals per weapon uncover five camos that are
// that weapon's own (its own colour runs through all of them), and once all five are done and the weapon is at level 10 the sixth
// comes out: The Dead Hour, which runs. Mastery camos are never in a chest: they are played for.
//   SS.Mastery.kill(g, z, head)      one kill of yours (js/game.js credit())
//   SS.Mastery.camos(type)           the goals of a weapon: { id, name, text, have, goal, done, sk }
//   SS.Mastery.render(body, api)     the Mastery page
// In the save: SS.Save.data.mast[type] = { k kills, h headshots, b bosses, p the level already paid }
(function (SS) {
  'use strict';
  if (!SS.SkinKit) return;
  const { P, SH, KILL, SND, rnd, osc, mul32 } = SS.SkinKit, V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;
  const $ = (id) => document.getElementById(id), fmt = (n) => Math.round(n).toLocaleString('en-US');
  const LV = [0, 10, 25, 45, 70, 100, 140, 190, 250, 320], MAX = LV.length, ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const pay = (lv) => 25 + 15 * lv, payXP = (lv) => 40 * lv;

  // the colour of every weapon
  const HUE = { pistol: '#c22a22', revolver: '#d08a2c', smg: '#2a9c8a', shotgun: '#c0561e', rifle: '#6a9a3a', lmg: '#8c46c0', dbarrel: '#d8ae48', sniper: '#3f80d0', battle: '#a8b434',
    machete: '#3cab6c', bat: '#d86a90', crowbar: '#cc2c5c', pipe: '#58b4c6', cleaver: '#e04040', axe: '#e8702a', katana: '#a060e8', sledge: '#8496b0', scythe: '#b4d0f0', chainsaw: '#ecc428', yoyo: '#ff5a4a', carousel: '#e8b85a', encore: '#ff7a3a', shears: '#e87a90', stopsign: '#e02a24' };
  const hex = (c) => parseInt(c.slice(1), 16);
  const rgb = (c, a) => `rgba(${(hex(c) >> 16) & 255},${(hex(c) >> 8) & 255},${hex(c) & 255},${a})`;
  const types = () => Object.keys(SS.WEAPONS), hasCamo = (t) => !SS.WEAPONS[t].wonder;
  const label = (t) => SS.WEAPONS[t].name;

  // ====================================================================================================================
  // The camos
  // ====================================================================================================================
  const tallies = (x, s, R, c, n) => { // four strokes and one across, scratched by somebody counting
    for (let i = 0; i < n; i++) {
      const X = R() * s, Y = R() * s, h = 12 + R() * 8, a = (R() - 0.5) * 0.5;
      P.tiled(x, s, () => { x.save(); x.translate(X, Y); x.rotate(a); x.strokeStyle = c; x.lineCap = 'round'; for (let k = 0; k < 4; k++) { x.lineWidth = 1.5; x.beginPath(); x.moveTo(k * 5, -h / 2 + (k % 2)); x.lineTo(k * 5 + 1.2, h / 2 - (k % 3)); x.stroke(); } x.lineWidth = 1.9; x.beginPath(); x.moveTo(-5, h * 0.32); x.lineTo(20, -h * 0.34); x.stroke(); x.restore(); });
    }
  };
  const moth = (x, X, Y, r, a, c, eye) => { // pinned open: two pairs of wings, an eye on each
    x.save(); x.translate(X, Y); x.rotate(a); x.scale(r / 10, r / 10);
    for (const s of [-1, 1]) {
      x.fillStyle = c; x.beginPath(); x.moveTo(0, -1); x.bezierCurveTo(s * 4, -9, s * 11, -9, s * 10, -3); x.bezierCurveTo(s * 9, 0, s * 4, 1.4, 0, 1); x.fill();
      x.beginPath(); x.moveTo(0, 0.5); x.bezierCurveTo(s * 4, 1, s * 8, 2, s * 6.5, 6.4); x.bezierCurveTo(s * 5, 9, s * 1.4, 6, 0, 3); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(s * 6.4, -4.2, 1.9, 0, TAU); x.fill(); x.fillStyle = eye; x.beginPath(); x.arc(s * 6.4, -4.2, 1.05, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 0.35; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(s * 0.6, -0.4); x.lineTo(s * (9.4 - k * 1.6), -6.5 + k * 2.5); x.stroke(); }
    }
    x.fillStyle = '#17100c'; x.beginPath(); x.ellipse(0, 1, 0.9, 4.2, 0, 0, TAU); x.fill(); x.strokeStyle = '#17100c'; x.lineWidth = 0.4; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -3); x.quadraticCurveTo(s * 1.4, -6.5, s * 3, -7.4); x.stroke(); }
    x.fillStyle = '#d8d8e0'; x.beginPath(); x.arc(0, -0.6, 0.55, 0, TAU); x.fill(); x.restore();
  };
  const dial = (x, X, Y, r, a, face, ink, hand, glow) => { // a small clock, stopped (or not) at midnight
    x.save(); x.translate(X, Y); x.rotate(a);
    if (!glow) { x.fillStyle = face; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.strokeStyle = ink; x.lineWidth = r * 0.09; x.stroke(); }
    x.strokeStyle = glow ? hand : ink; for (let i = 0; i < 12; i++) { const b = (i / 12) * TAU, q = i % 3 ? 0.8 : 0.66; x.lineWidth = r * (i % 3 ? 0.05 : 0.1); x.beginPath(); x.moveTo(Math.sin(b) * r * q, -Math.cos(b) * r * q); x.lineTo(Math.sin(b) * r * 0.9, -Math.cos(b) * r * 0.9); x.stroke(); }
    x.strokeStyle = hand; x.lineCap = 'round'; x.lineWidth = r * 0.12; x.beginPath(); x.moveTo(0, r * 0.12); x.lineTo(-r * 0.03, -r * 0.42); x.stroke(); x.lineWidth = r * 0.07; x.beginPath(); x.moveTo(0, r * 0.16); x.lineTo(r * 0.03, -r * 0.7); x.stroke();
    x.fillStyle = hand; x.beginPath(); x.arc(0, 0, r * 0.09, 0, TAU); x.fill(); x.restore();
  };
  const dials = (x, s, R, ...o) => { const L = []; for (const [n, a, b] of [[3, 34, 42], [6, 15, 23], [14, 6, 11]]) for (let i = 0; i < n; i++) for (let q = 0; q < 30; q++) { // big ones first, the rest where there is room
      const r = a + R() * (b - a), X = R() * s, Y = R() * s; let ok = true; for (const l of L) { let dx = Math.abs(X - l[0]), dy = Math.abs(Y - l[1]); dx = Math.min(dx, s - dx); dy = Math.min(dy, s - dy); if (dx * dx + dy * dy < (r + l[2] + 2) ** 2) { ok = false; break; } }
      if (ok) { L.push([X, Y, r, (R() - 0.5) * 0.7]); break; } }
    P.tiled(x, s, () => { for (const [X, Y, r, a] of L) dial(x, X, Y, r, a, ...o); }); };

  // [id, name, rarity, what it takes, the skin]
  const CAMO = [
    { id: 'tally', name: 'Tally', rar: 'rare', stat: 'k', goal: 25, text: (n) => `${n} kills`, about: 'Bare steel, and somebody has been keeping count on it.',
      make: (c, t) => ({
        body: { tex: (x, s, R) => { P.brushed(x, s, R, '#77787c', 0.1); P.scratches(x, s, R, 'rgba(20,18,18,0.3)', 34); x.fillStyle = c; x.fillRect(0, s * 0.4, s, s * 0.13); for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(112,113,118,0.85)'; x.fillRect(R() * s, s * 0.39 + R() * s * 0.15, 1 + R() * 9, 0.8 + R() * 2.4); } tallies(x, s, R, 'rgba(18,14,14,0.85)', 9); }, r: 0.42, m: 0.75, env: 0.7 },
        parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#3a3a3e'); P.scratches(x, s, R, 'rgba(210,210,220,0.3)', 26); }, r: 0.4, m: 0.85, env: 0.7 },
        furn: { tex: (x, s, R) => { P.cord(x, s, R, '#6a6252', rgb(c, 0.55), 14); P.noise(x, s, R, 1200, 0.2); }, r: 0.95, m: 0 }, flash: 0xffd090, tracer: 0xffe0b0 }) },
    { id: 'earth', name: 'Six Feet', rar: 'rare', stat: 'k', goal: 75, text: (n) => `${n} kills`, about: 'Wet earth in layers, with roots, and what the roots go round.',
      make: (c) => ({
        body: { tex: (x, s, R) => { const L = ['#2e2218', '#3c2a1a', '#241a14', '#4a3522', '#1c1512']; let y = 0, i = 0; while (y < s) { const h = 22 + R() * 34; x.fillStyle = L[i++ % 5]; x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo((k / 8) * s, y + Math.sin((k / 8) * TAU + i) * 4); x.lineTo(s, s); x.lineTo(0, s); x.fill(); y += h; } P.noise(x, s, R, 2600, 0.24, '170,130,90'); P.cracks(x, s, R, 'rgba(150,118,80,0.75)', 9, 3); P.scatter(x, s, R, 7, 5, 8, SH.skull, '#cdbf9c', true); P.scatter(x, s, R, 16, 1.5, 3, SH.dot, rgb(c, 0.9)); }, r: 0.96, m: 0 },
        parts: { tex: (x, s, R) => P.rust(x, s, R), r: 0.85, m: 0.4 }, furn: { tex: (x, s, R) => { P.wood(x, s, R, '#4a3626', '20,12,6'); P.cracks(x, s, R, 'rgba(10,6,4,0.7)', 6, 2); }, r: 0.85, m: 0 }, flash: 0xffb870, tracer: 0xffc890, kill: 'grave' }) },
    { id: 'bone', name: 'Scrimshaw', rar: 'epic', stat: 'h', goal: 40, text: (n) => `${n} headshot kills`, about: 'Yellowed ivory, cut with a needle on a long voyage. The name of the weapon is in there.',
      make: (c, t) => ({
        body: { tex: (x, s, R) => { P.bone(x, s, R); P.filigree(x, s, R, 'rgba(52,34,22,0.7)', 1.1, 9); P.scatter(x, s, R, 6, 11, 17, SH.skull, 'rgba(60,40,26,0.78)', true, '#e4d9c0'); const n = label(t).toUpperCase(); x.save(); x.font = 'italic 700 15px "IM Fell English", Georgia, serif'; x.fillStyle = c; for (let i = 0; i < 3; i++) { x.save(); x.translate(R() * s * 0.4, 40 + i * 84); x.rotate(-0.05); x.fillText(n + ' · ' + n, 0, 0); x.restore(); } x.restore(); }, r: 0.46, m: 0, env: 0.35 },
        parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#8a6a34'); P.filigree(x, s, R, 'rgba(30,16,4,0.6)', 1, 7); }, r: 0.34, m: 0.9, env: 0.9 },
        furn: { tex: (x, s, R) => { P.leather(x, s, R, '#2c1c14'); P.scatter(x, s, R, 8, 4, 6, SH.cross, rgb(c, 0.75), true); }, r: 0.7, m: 0.04 }, flash: 0xffe8c0, tracer: 0xfff0d0, kill: 'crosses' }) },
    { id: 'moth', name: 'Moth Cabinet', rar: 'epic', stat: 'k', goal: 160, text: (n) => `${n} kills`, about: 'Velvet from the inside of a glass case, and everything that was pinned to it.',
      make: (c) => ({
        body: { tex: (x, s, R) => { P.velvet(x, s, R, '#15101a'); const L = []; for (let i = 0; i < 13; i++) L.push([R() * s, R() * s, 12 + R() * 13, (R() - 0.5) * 1.6, R()]); P.tiled(x, s, () => { for (const [X, Y, r, a, k] of L) moth(x, X, Y, r, a, k < 0.4 ? c : k < 0.75 ? '#b8a888' : '#6a5a50', k < 0.4 ? '#f4e8c8' : c); }); }, r: 0.8, m: 0.05, env: 0.2 },
        parts: { tex: (x, s, R) => P.brushed(x, s, R, '#a88a4c'), r: 0.3, m: 0.92, env: 1 }, furn: { tex: (x, s, R) => P.wood(x, s, R, '#2a1812', '0,0,0'), r: 0.4, m: 0, env: 0.4 }, flash: 0xf0d8b0, tracer: hex(c), kill: 'moths',
        aura: [{ icon: 2, mode: 'orbit', n: 3, col: [0xb8a888, hex(c)], size: [0.012, 0.018], life: [2.2, 3.4], blend: 'normal', a: 0.8 }] }) },
    { id: 'gilt', name: 'Gravegilt', rar: 'legendary', stat: 'b', goal: 3, text: (n) => `${n} boss kills`, about: 'Gold leaf over black lacquer, off somebody\'s coffin. It is coming away.',
      make: (c) => ({
        body: { tex: (x, s, R) => { P.base(x, s, R, '#0d0a0c', 900, 0.1); const L = []; for (let i = 0; i < 46; i++) { const p = []; const r = 9 + R() * 22; for (let k = 0; k < 9; k++) p.push(r * (0.55 + R() * 0.6)); L.push([R() * s, R() * s, p, R()]); } P.tiled(x, s, () => { for (const [X, Y, p, k] of L) { x.fillStyle = rgb(c, 0.9); x.beginPath(); p.forEach((r, i) => { const a = (i / 9) * TAU; x.lineTo(X + Math.cos(a) * (r + 1.8), Y + Math.sin(a) * (r + 1.8)); }); x.fill(); x.fillStyle = k < 0.3 ? '#f4d684' : k < 0.7 ? '#d9ae4c' : '#b8862e'; x.beginPath(); p.forEach((r, i) => { const a = (i / 9) * TAU; x.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); }); x.fill(); } }); P.cracks(x, s, R, 'rgba(16,8,8,0.8)', 8, 1.6); }, r: 0.2, m: 0.85, env: 1.2 },
        parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#d8ac4a'); P.filigree(x, s, R, 'rgba(70,34,6,0.55)', 1.2, 10); }, r: 0.18, m: 1, env: 1.3 }, furn: { tex: (x, s, R) => { P.base(x, s, R, '#0f0a0c', 700, 0.08); P.scatter(x, s, R, 9, 5, 9, SH.cross, '#c89a3c', true); }, r: 0.25, m: 0.3, env: 0.8 },
        flash: 0xffd060, tracer: 0xffd878, kill: 'gilt', aura: [{ icon: 8, mode: 'fall', n: 7, col: [0xffd878, 0xe8b040], size: [0.004, 0.008], life: [1.6, 2.6], blend: 'add', a: 0.9 }] }) },
    { id: 'hour', name: 'The Dead Hour', rar: 'mythic', stat: 'all', goal: 6, text: () => 'the other five camos and level 10', about: 'A hundred little clocks in black enamel. They all say midnight. Then they start.',
      make: (c) => ({
        body: { tex: (x, s, R, g) => { if (g) { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); } else { P.base(x, s, R, '#0a080c', 700, 0.08); } dials(x, s, mul32(1961), '#131018', '#b08a48', g ? c : '#f0e2c0', g); }, glow: true, r: 0.2, m: 0.55, env: 1, e: 0xffffff, ei: 1.5, anim: tick },
        parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#b8904a'); x.fillStyle = 'rgba(40,20,4,0.65)'; for (let i = 0; i < 16; i++) x.fillRect((i / 16) * s, 0, s / 40, s * 0.1); P.scatter(x, s, R, 6, 13, 20, gear, 'rgba(60,34,8,0.75)'); }, r: 0.24, m: 1, env: 1.2, anim: turn },
        furn: { tex: (x, s, R, g) => { if (g) { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); } else P.velvet(x, s, R, '#120a12'); x.font = '700 20px Cinzel, Georgia, serif'; x.fillStyle = g ? c : '#a8884c'; x.textAlign = 'center'; const N = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) x.fillText(N[(j * 3 + i) % 12], (i + 0.5 + (j % 2) * 0.25) * s / 3, (j + 0.7) * s / 4); }, glow: true, r: 0.9, m: 0, ei: 0.9, anim: tick },
        flash: hex(c), tracer: hex(c), kill: 'midnight', snd: 'deadhour', gap: 240,
        trail: { frame: 8, col: [hex(c), 0xf0e2c0], s: [0.02, 0.004], life: [0.35, 0.8], n: 9, drag: 2.4, spread: 0.12, a: 0.9 },
        aura: [{ icon: 8, mode: 'orbit', n: 6, col: [hex(c), 0xf0e2c0], size: [0.007, 0.013], life: [2, 3], blend: 'add', a: 0.95 }, { icon: 14, mode: 'rise', n: 4, col: [0xf0e2c0], size: [0.006, 0.01], life: [1.4, 2.2], blend: 'add', a: 0.7 }] }) },
  ];
  function gear(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); for (let i = 0; i < 40; i++) { const q = Math.floor(i / 2) % 2 ? r : r * 0.78, b = (i / 40) * TAU; x.lineTo(Math.cos(b) * q, Math.sin(b) * q); } x.fill(); x.fillStyle = '#b8904a'; x.beginPath(); x.arc(0, 0, r * 0.4, 0, TAU); x.fill(); x.restore(); }
  // one second: everything jumps on by a twelfth of a turn, the hands flare and die down again
  function tick(m, t, e0) { const n = Math.floor(t), f = t - n, k = f < 0.09 ? 1 - Math.pow(1 - f / 0.09, 3) : 1; if (m.map) m.map.offset.y = ((n - 1 + k) / 12) % 1; if (m.emissiveMap && m.emissiveMap !== m.map) m.emissiveMap.offset.copy(m.map.offset); m.emissiveIntensity = e0 * (0.3 + 1.5 * Math.exp(-f * 4.2)); }
  function turn(m, t) { m.map.offset.x = (t * 0.04) % 1; }

  // what a kill looks like
  Object.assign(KILL, {
    grave(F, p) { F.smoke(p, 7, 0x3a2a1c, 0.6); for (let i = 0; i < 18; i++) F.emit(false, new V3(p.x, p.y - 0.8, p.z), new V3(rnd(-1.4, 1.4), rnd(2, 4.2), rnd(-1.4, 1.4)), { life: rnd(0.7, 1.2), s0: rnd(0.05, 0.1), frame: 15, col: SS.pick([0x3a2818, 0x281a10, 0x54402a]), grav: 9, drag: 0.4 }); },
    moths(F, p) { F.glow(p, 0xf0d8b0, 1, 0.3); for (let i = 0; i < 14; i++) F.emit(false, p, new V3(rnd(-1.6, 1.6), rnd(0.8, 2.6), rnd(-1.6, 1.6)), { life: rnd(1.4, 2.4), s0: 0.12, s1: 0.16, frame: 3, flap: true, col: SS.pick([0xb8a888, 0x8a7862, 0xe0d4b8]), drag: 0.9, grav: -0.4, rot: 0 }); },
    gilt(F, p) { F.glow(p, 0xffd060, 1.7, 0.4); for (let i = 0; i < 30; i++) F.emit(true, p, new V3(rnd(-2, 2), rnd(0.6, 3.4), rnd(-2, 2)), { life: rnd(1.1, 2.1), s0: rnd(0.03, 0.07), s1: 0.02, frame: 10, col: SS.pick([0xffd878, 0xffc040, 0xfff0c0]), grav: 1.8, drag: 1.8, spin: rnd(-9, 9) }); },
    midnight(F, p, sk, g) { // a clock face standing in the air, both hands straight up, and then it falls to pieces
      const c = sk.flash, q = g && g.player ? Math.atan2(g.player.pos.x - p.x, g.player.pos.z - p.z) : 0, rx = Math.cos(q), rz = -Math.sin(q), at = (a, r) => new V3(p.x + rx * Math.sin(a) * r, p.y + 0.25 + Math.cos(a) * r, p.z + rz * Math.sin(a) * r);
      F.glow(p, c, 2, 0.5);
      for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU, big = i % 3 === 0; F.emit(true, at(a, 0.85), new V3(rx * Math.sin(a) * 0.12, Math.cos(a) * 0.12, rz * Math.sin(a) * 0.12), { life: big ? 1.35 : 0.9, s0: big ? 0.13 : 0.06, s1: 0.02, frame: 8, col: big ? 0xf0e2c0 : c, drag: 0.4, grav: big ? 0.25 : 0, rot: 0 }); }
      for (let i = 1; i <= 12; i++) { F.emit(true, at(0.03, i * 0.058), new V3(0, 0, 0), { life: 1.2, s0: 0.07, s1: 0.03, frame: 8, col: 0xffffff, rot: 0 }); if (i < 8) F.emit(true, at(-0.05, i * 0.058), new V3(0, 0, 0), { life: 1.2, s0: 0.09, s1: 0.04, frame: 8, col: c, rot: 0 }); }
    },
  });
  SND.deadhour = {
    fire(a, o) { a.clack(0, 0.3, o, rnd(2300, 2600)); a.clink(0.002, 0.05, o, 4200, 0.05, [1, 2.3]); },
    kill(a, o) { a.clink(0, 0.3, o, 392, 1.9, [1, 2.0, 2.41, 3.0, 4.18]); a.clack(0.02, 0.2, o, 1500); osc(a, 0, 98, 1.5, 0.12, o, { atk: 0.01 }); },
    equip(a, o) { for (let i = 0; i < 9; i++) a.clack(i * 0.07, 0.14 + i * 0.012, o, 1700 + i * 60); [0.8, 1.35].forEach((t) => a.clink(t, 0.26, o, 523, 1.4, [1, 2.0, 2.41, 3.0])); },
  };

  // every camo exists once per weapon, in that weapon's colour (drawn the first time somebody looks at it)
  const camoId = (id, t) => `mx_${id}_${t}`;
  for (const t of types()) if (hasCamo(t)) for (const C of CAMO) {
    const id = camoId(C.id, t); SS.WSKIN[id] = Object.assign({ id, name: C.name, cat: 'mastery', rar: C.rar, desc: C.about, aura: [], mastery: t }, C.make(HUE[t] || '#b83030', t));
  }

  // ====================================================================================================================
  // Counting
  // ====================================================================================================================
  const store = () => SS.Save.data.mast || (SS.Save.data.mast = {});
  const rec = (t) => store()[t] || { k: 0, h: 0, b: 0, p: 1 };
  const levelOf = (k) => { let l = 1; while (l < MAX && k >= LV[l]) l++; return l; };
  function camos(t) {
    if (!hasCamo(t)) return []; const r = rec(t), L = []; let n = 0;
    for (const C of CAMO) {
      if (C.stat === 'all') { const lv = levelOf(r.k); L.push({ C, id: C.id, name: C.name, text: C.text(), have: n + (lv >= MAX ? 1 : 0), goal: C.goal, done: n >= 5 && lv >= MAX, sk: camoId(C.id, t), last: true }); continue; }
      const have = Math.min(C.goal, r[C.stat] || 0), done = have >= C.goal; if (done) n++; L.push({ C, id: C.id, name: C.name, text: C.text(C.goal), have, goal: C.goal, done, sk: camoId(C.id, t) });
    }
    return L;
  }
  const owns = (sk) => { const s = SS.WSKIN[sk]; if (!s || !s.mastery) return false; const c = camos(s.mastery).find((x) => x.sk === sk); return !!(c && c.done); };

  // ---------- the thin line under the weapon's name ----------
  let hudKey = '';
  function hud(g, force) {
    const w = g.weapon, box = $('wName'); if (!w || !box) return; let el = $('wMast');
    if (!el) { el = document.createElement('div'); el.id = 'wMast'; el.innerHTML = '<b></b><i><s></s></i>'; box.after(el); }
    const r = rec(w.type), lv = levelOf(r.k), a = LV[lv - 1], b = lv < MAX ? LV[lv] : a, pc = lv < MAX ? Math.round(((r.k - a) / (b - a)) * 100) : 100, key = w.type + lv + '|' + pc;
    if (key === hudKey && !force) return; hudKey = key; el.firstChild.textContent = ROM[lv]; el.querySelector('s').style.transform = `scaleX(${pc / 100})`; el.classList.toggle('max', lv >= MAX);
  }
  const M = SS.Mastery = {
    LV, MAX, ROM, CAMO, HUE, camos, levelOf, owns, camoId, label, rec,
    level: (t) => levelOf(rec(t).k),
    total() { let n = 0, of = 0; for (const t of types()) for (const c of camos(t)) { of++; if (c.done) n++; } return [n, of]; },
    start(g) { g.mastK = {}; hudKey = ''; },
    update(g) { hud(g); },
    kill(g, z, head) {
      const p = g.player, w = g.weapon; if (g.mode.unranked || !w || p.knifeT > 0 || !SS.WEAPONS[w.type]) return; const t = w.type, S = store(), r = S[t] || (S[t] = { k: 0, h: 0, b: 0, p: 1 });
      const was = camos(t).map((c) => c.done), l0 = levelOf(r.k); r.k++; if (head) r.h++; if (z.boss) r.b++; if (g.mastK) g.mastK[t] = (g.mastK[t] || 0) + 1;
      const l1 = levelOf(r.k); let news = false;
      if (l1 > l0 && l1 > (r.p || 1)) { // a level: paid once, whatever happens to the save afterwards
        r.p = l1; const c = pay(l1); SS.Save.data.coins += c; if (g.pg) { g.pg.coins += c; SS.Prog.addXP(g, payXP(l1), 'other', true); } news = true;
        SS.Prog.feat('mast', `<i class="ft-lv">${ROM[l1]}</i>`, l1 >= MAX ? 'WEAPON MASTERED' : 'WEAPON LEVEL', `${label(t)} ${ROM[l1]}`, `+${c} ¢ · +${payXP(l1)} XP`); SS.Audio.pgMedal(l1 >= MAX ? 3 : 1);
      }
      camos(t).forEach((c, i) => { if (!c.done || was[i]) return; news = true; const f = () => { SS.Prog.feat('camo', SS.Skins.has(c.sk) ? `<img src="${SS.Skins.icon(c.sk)}" alt="">` : `<i class="ft-lv">✦</i>` /* (its picture takes a tenth of a second to paint: not in the middle of a fight) */, c.last ? 'FULL MASTERY' : 'CAMO UNLOCKED', c.name, `${label(t)} · put it on under Mastery`); if (c.last) SS.Audio.pgRank(); else SS.Audio.pgContract(); }; if (c.last) setTimeout(f, 1500); else f(); (g.unl || (g.unl = [])).push(c.sk); });
      if (news) SS.Save.save(); hud(g);
    },
    // what is closest, for the results screen: only weapons used this match
    near(used) {
      const L = []; for (const t in used || {}) {
        const r = rec(t), lv = levelOf(r.k), next = camos(t).filter((c) => !c.done && !c.last).sort((a, b) => b.have / b.goal - a.have / a.goal)[0];
        if (next) L.push({ kind: 'mast', k: next.have / next.goal, icon: `<img src="${SS.Skins.icon(next.sk)}" alt="">`, title: next.name, sub: `${label(t)} camo`, left: `${next.goal - next.have} more ${{ k: 'kill', h: 'headshot kill', b: 'boss kill' }[next.C.stat]}${next.goal - next.have === 1 ? '' : 's'}`, go: 'mastery', arg: t });
        else if (lv < MAX) L.push({ kind: 'mast', k: (r.k - LV[lv - 1]) / (LV[lv] - LV[lv - 1]), icon: `<b class="so-lv">${ROM[lv + 1]}</b>`, title: `${label(t)} ${ROM[lv + 1]}`, sub: `Weapon level · +${pay(lv + 1)} ¢`, left: `${LV[lv] - r.k} more kills`, go: 'mastery', arg: t });
      }
      return L;
    },

    // ---------- the page ----------
    render(body, api) {
      const T = types(), map = SS.Save.data.equip.wskins, cur = api.sel && SS.WEAPONS[api.sel] ? api.sel : T[0], r = rec(cur), lv = levelOf(r.k), a = LV[lv - 1], b = lv < MAX ? LV[lv] : a, L = camos(cur), W = SS.WEAPONS[cur], [n, of] = M.total();
      const groups = [['Guns', T.filter((t) => !SS.WEAPONS[t].wonder && !SS.WEAPONS[t].melee)], ['Blades and bats', T.filter((t) => SS.WEAPONS[t].melee)], ['Wonder weapons', T.filter((t) => SS.WEAPONS[t].wonder)]];
      const row = (t) => { const q = rec(t), l = levelOf(q.k), C = camos(t), d = C.filter((c) => c.done).length; if (SS.WEAPONS[t].wonder && !q.k) return `<button class="mt-w none" data-mt="${t}"><b>${ROM[1]}</b><span>Not found yet</span></button>`; return `<button class="mt-w${t === cur ? ' on' : ''}${l >= MAX ? ' max' : ''}" data-mt="${t}"><b>${ROM[l]}</b><span>${label(t)}</span>${C.length ? `<i>${C.map((c) => `<u class="${c.done ? 'on' : ''}"></u>`).join('')}</i>` : ''}</button>`; };
      const worn = SS.Skins.forType(map, cur);
      body.innerHTML = `<div class="mt"><nav class="mt-list">${groups.map(([h, l]) => `<h4>${h}</h4>${l.map(row).join('')}`).join('')}</nav>
        <section class="mt-one" style="--mc:${HUE[cur] || '#c070ff'}"><header><div class="mt-num">${ROM[lv]}</div><div><h3>${W.wonder && !r.k ? 'Not found yet' : label(cur)}</h3><p>${lv >= MAX ? `Mastered. ${fmt(r.k)} kills.` : `${fmt(r.k)} kill${r.k === 1 ? '' : 's'} · ${b - r.k} more to level ${ROM[lv + 1]} (+${pay(lv + 1)} ¢)`}</p><div class="mt-bar"><i style="width:${lv < MAX ? (((r.k - a) / (b - a)) * 100).toFixed(1) : 100}%"></i></div></div></header>
        ${L.length ? `<div class="mt-camos">${L.map((c) => { const on = worn === c.sk; return `<button class="mt-c r-${c.C.rar}${c.done ? ' done' : ''}${on ? ' on' : ''}${c.last ? ' last' : ''}" data-camo="${c.sk}"><img data-look="gun:${cur}|${c.sk}" alt=""><b>${c.name}</b><span>${c.done ? (on ? 'On your weapon' : 'Put it on') : c.text}</span>${c.done ? '' : `<i><s style="width:${((c.have / c.goal) * 100).toFixed(1)}%"></s></i><em>${c.have} / ${c.goal}</em>`}</button>`; }).join('')}</div>
        <p class="tip mt-say" id="mtSay">${worn && SS.WSKIN[worn].mastery ? SS.WSKIN[worn].desc : 'Hover a camo to see it on the weapon. The last one runs.'}</p>${worn && map[cur] !== undefined && SS.WSKIN[worn].mastery ? '<button class="btn small" data-bare>Take it off</button>' : ''}`
        : `<p class="tip">Wonder weapons keep their own look, so there are no camos for them. Their levels pay coins and XP like any other.</p>`}
        <p class="mt-sum">${n} of ${of} camos earned</p></section></div>`;
      if (SS.Pics) SS.Pics.fill(body);
      body.querySelectorAll('[data-mt]').forEach((e) => e.addEventListener('click', () => api.pick(e.dataset.mt)));
      const say = $('mtSay'), s0 = say && say.innerHTML;
      body.querySelectorAll('[data-camo]').forEach((e) => { const sk = e.dataset.camo;
        e.addEventListener('mouseenter', () => { api.show(cur, sk); say.textContent = SS.WSKIN[sk].desc; }); e.addEventListener('mouseleave', () => { api.show(cur, worn); say.innerHTML = s0; });
        e.addEventListener('click', () => { SS.Audio.init(); if (!owns(sk)) { api.show(cur, sk); SS.Audio.deny(); e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); return; } map[cur] = sk; SS.Save.save(); SS.Skins.equipSound(sk, 0.6); api.changed(); }); });
      const bare = body.querySelector('[data-bare]'); if (bare) bare.addEventListener('click', () => { delete map[cur]; SS.Save.save(); api.changed(); });
    },
  };
})(window.SS);
