// DEAD HOURS — Off Duty: twelve people in what they had on when it started.
// Six boys (Day Off, Last Bus, Corner Store, Soundcheck, Away Game, Library Card): six versions of the mod cut (a layered fringe, close at the sides, long in the nape).
// Six girls (Snooze Button, Missed Call, Window Seat, Night Class, Thrift Store, Rain Check): six heads of long, unbrushed hair.
// No costumes: a shirt, trousers, sneakers.
// Sewn with the tools of js/oneoffs.js (SS.OOK) and js/nightwear.js (SS.NWK); the hair is cut with the tools of js/locks.js.
(function (SS) {
  'use strict';
  const KIT = SS.OOK, NW = SS.NWK; if (!KIT || !NW || !SS.Locks) return;
  const { P, geo, merge, mat, std, metal, put, tor, hoop, wire, rbox, both, roll, specks, grp, bead, every, C, FAB, LEG, SK, ADORN } = KIT, { boots, silver, necklace, print } = NW, L = [];
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- the mod cut, six ways ----------
  const S = SS.Locks.S, { V, mane, bangs, crop, wisps, jit, from, CROWN } = SS.Locks.kit;
  // o: { side, nape: how long there, fringe: [kind, options], top: how high it stands, wave, turn (out: -), n }
  const mod = (o) => (H) => {
    H.scalp({ vol: 1.06 }); const w = o.wave || 0.005, side = o.side || 0.045, nape = o.nape || 0.15;
    mane(H, { n: 27, layers: 3, len: (A, l, q) => { const a = Math.abs(A), t = Math.max(0, Math.min(1, (a - 1.75) / 0.6)); return lerp(side, nape, t * t * (3 - 2 * t)) * [1, 0.66, 0.36][l]; }, step: 0, uneven: 0.42, vol: 0.052, flare: o.flare || 0.006, wave: w, freq: 11, tip: 0.3, fray: 0.42, turn: o.turn === undefined ? -0.01 : o.turn, drift: 0.035 }); // close over the ears, long behind them
    crop(H, o.n || 120, { r: 0.0125, seg: 7, low: 0.36, tip: 0.3, fray: 0.4, dark: 0.28, flow: (d, a, q) => jit(from(CROWN)(d).add(V(o.lean || 0, -0.15, 0)), q, 0.6), len: (d, a, q) => 0.075 + q * 0.035, lift: (d, a, q) => ((o.top || 0.5) + q * 0.3) * (d.z > 0.1 ? 1 : 0.34) * (d.y > 0.8 ? 1 : 0.6), sag: 0.62, lie: 1.15, skip: (d) => d.z > 0.7 }); // the layers on top
    bangs(H, o.fringe[0], Object.assign({ vol: 0.06 }, o.fringe[1])); wisps(H, 6, { len: 0.055 });
  };
  S.modcut = mod({ fringe: ['soft', { low: 0.034 }] });
  S.modsweep = mod({ fringe: ['near', { vol: 0.055 }], lean: 0.35, nape: 0.13, top: 0.6 });
  S.modheavy = mod({ fringe: ['soft', { low: 0.026, vol: 0.05, lean: -0.1 }], side: 0.07, nape: 0.16, flare: 0.014, turn: -0.022, top: 0.45, n: 135 });
  S.modshag = mod({ fringe: ['choppy', { low: 0.032 }], side: 0.055, nape: 0.215, flare: 0.022, turn: -0.026, top: 0.6, n: 140 });
  S.modwave = mod({ fringe: ['soft', { low: 0.038, vol: 0.075 }], side: 0.055, nape: 0.15, wave: 0.016, turn: 0.004, top: 0.8, n: 165 });
  S.modschool = mod({ fringe: ['near', { vol: 0.06, flip: true }], lean: -0.3, side: 0.05, nape: 0.12, top: 0.5 });
  S.modrain = mod({ fringe: ['choppy', { low: 0.024, vol: 0.02, lean: 0.1 }], side: 0.065, nape: 0.19, top: 0.12, turn: 0.004 });
  S.modlong = mod({ fringe: ['choppy', { low: 0.03, vol: 0.065, lean: 0.14 }], side: 0.1, nape: 0.27, flare: 0.026, turn: -0.03, top: 0.7, n: 150 });
  S.modair = mod({ fringe: ['wispy', { low: 0.03 }], nape: 0.17, turn: -0.018, flare: 0.012 });

  // the others went to the same barber: nobody has a parting down the middle any more
  for (const [id, k] of Object.entries({ blazer: 'modschool', oocloud: 'modrain', biker: 'modlong' })) { const o = SS.OUTFITS.find((q) => q.id === id); if (o) o.hair = [o.hair[0], k]; }

  const E = (o) => { o.casual = true; o.body = 'm'; o.adorn = o.adorn || [o.id]; o.isNew = true; L.push(o); };
  const kicks = (J, k, c, lace, sole = 0x6a655d) => boots(J, 'od' + k, { c, h: 0.062, laces: lace, deep: 0.034, sole, tread: 0x3a3630, rough: 0.8, wide: 1.12 });
  const wrist = (J, m, s0, h) => both(J, 'el', (j, s) => { if (s === s0) put(j, geo('odwr' + h, () => new THREE.CylinderGeometry(0.0335, 0.0315, h, 26, 1, true)), m, 0, -0.2, 0); });
  const watch = (J, s0) => both(J, 'el', (j, s) => { if (s !== s0) return; put(j, geo('odwst', () => new THREE.CylinderGeometry(0.034, 0.0325, 0.017, 26, 1, true)), std(0x0c0a09, 0.6), 0, -0.198, 0); put(j, rbox(0.007, 0.024, 0.026, 0.003), silver(), s * 0.0345, -0.198, 0); put(j, rbox(0.002, 0.018, 0.02, 0.001), std(0x05070a, 0.15), s * 0.0382, -0.198, 0); });

  // DAY OFF: he had plans. They were to do nothing
  C.tale_odtee = { weave: 'cotton', fit: 'shirt', cuff: 'hem', nk: 'snug', sew(t) { t.crew({ wide: 0.005, low: 0.003 }); t.pocket(74, 36, 93, 56, { flap: 0 }); } };
  FAB.tale_odtee = (x, s) => { specks(x, s, 160, '110,100,120', 0.05, 2); roll(x); };
  E({ id: 'oddayoff', name: 'Day Off', price: 900, top: [0x0c0c0f, 'tale_odtee'], legs: [0x18202e, 'jeans'], shoes: 0x0c0b0d, skin: 0xe2c4ae, hair: [0x080709, 'modcut'], sleeves: 'short', eyes: 0x4a3020, accent: 0x8a8a92 });
  ADORN.oddayoff = (J) => { kicks(J, 'a', 0x0c0b0d, 0x9a968e); wrist(J, std(0x0a090b, 0.6), 1, 0.014); };

  // LAST BUS: it did not come. He is still wearing what he waited in
  C.tale_odzip = { weave: 'knit', fit: 'fleece', cuff: 'rib', nk: 'hood', sew(t) { t.hood({ strings: 0x5a5a60 }); t.zip(64, 46, 118, { open: 0.5 }); t.both([[41, 80], [38, 108]], [[58, 80], [58, 108]], 0.005, { puff: 0.005 }); } };
  FAB.tale_odzip = (x, s) => { specks(x, s, 420, '150,150,160', 0.07, 1.6); specks(x, s, 260, '0,0,0', 0.12, 2); roll(x); };
  FAB.tale_odjog = (x, s) => { specks(x, s, 420, '150,150,160', 0.06, 1.6); specks(x, s, 200, '0,0,0', 0.12, 2); }; LEG.tale_odjog = ['knit', 'track'];
  E({ id: 'odlastbus', name: 'Last Bus', price: 1000, top: [0x1e2024, 'tale_odzip'], legs: [0x0d0d10, 'tale_odjog'], shoes: 0x3a3834, skin: 0xd8b498, hair: [0x20130c, 'modsweep'], sleeves: 'long', plainSleeves: 'tale_odzip', eyes: 0x5a3a20, accent: 0x7a7a82 });
  ADORN.odlastbus = (J) => { kicks(J, 'b', 0x2a2926, 0x6a665e); };

  // CORNER STORE: out for milk since Tuesday
  const check = (x, s, a, b) => { const d = s / 8; x.fillStyle = a; for (let i = 0; i < 8; i++) { x.fillRect(i * d, 0, d * 0.46, s); x.fillRect(0, i * d, s, d * 0.46); } x.fillStyle = b; for (let i = 0; i < 8; i++) { x.fillRect(i * d + d * 0.7, 0, d * 0.05, s); x.fillRect(0, i * d + d * 0.7, s, d * 0.05); } };
  FAB.tale_odflansl = (x, s) => { check(x, s, 'rgba(0,0,0,0.42)', 'rgba(210,196,170,0.24)'); specks(x, s, 200, '0,0,0', 0.1, 2); roll(x); };
  FAB.tale_odflan = (x, s) => { FAB.tale_odflansl(x, s); const u = s / 128; x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, 14 * u, s); x.fillRect(114 * u, 0, 14 * u, s); }; // open, over a black tee (the drawing's edges meet at the front)
  C.tale_odflan = { weave: 'wool', fit: 'jacket', cuff: 'button', nk: 'snug', sew(t) { t.crew({ wide: 0.002, low: 0.003, col: 0x0b0b0d }); t.fall({ point: 0.04, gap: 0.62, len: 0.05 }); t.band([[47, 6], [49, 127]], [[52, 6], [53.5, 127]], 0.007); t.band([[76, 6], [74.5, 127]], [[81, 6], [79, 127]], 0.007); t.btns(78.6, [30, 50, 70, 90, 110], 0.0045, 0x1a1512, { up: 0.007 }); t.pocket(26, 34, 44, 54, { btn: 0x1a1512 }); t.pocket(84, 34, 102, 54, { btn: 0x1a1512 }); } };
  E({ id: 'odcorner', name: 'Corner Store', price: 1100, top: [0x3a0c0e, 'tale_odflan'], legs: [0x0e0f13, 'jeans'], shoes: 0x120d0b, skin: 0xe6cab6, hair: [0x0a0706, 'modheavy'], sleeves: 'long', plainSleeves: 'tale_odflansl', eyes: 0x3a2a1c, accent: 0x7a1c1e });
  ADORN.odcorner = (J) => { kicks(J, 'c', 0x120d0b, 0x8a2226); };

  // SOUNDCHECK: the band was going to be good
  C.tale_odband = { weave: 'cotton', fit: 'shirt', cuff: 'rib', nk: 'snug', sew(t) { t.crew({ wide: 0.005, low: 0.003 }); } };
  FAB.tale_odband = (x, s) => { specks(x, s, 260, '150,140,150', 0.06, 2.4); roll(x); };
  E({ id: 'odsound', name: 'Soundcheck', price: 1100, top: [0x100e12, 'tale_odband'], legs: [0x0c0c0f, 'cargo'], shoes: 0x0a090b, skin: 0xead2c4, hair: [0x09070a, 'modshag'], sleeves: 'long', sleeveColor: 0x101013, sleevePat: 'stripes:#2c2a2f', eyes: 0x5a6a70, accent: 0x6a6670 });
  ADORN.odsound = (J) => { kicks(J, 'd', 0x0a090b, 0xa8a49c, 0x8a867e); put(J.head, merge('odhoop', () => [P(tor(0.0072, 0.0012, 20, 6), 0, 0, 0, 0, 1.2, 0)]), silver(), 0.1005, -0.026, 0.008); };

  // AWAY GAME: nobody told the other team
  C.tale_odtrack = { weave: 'silk', fit: 'hoodie', cuff: 'rib', sew(t) { t.stand(0.038, { gap: 0.2 }); t.zip(64, 6, 118, { open: 16 }); for (const x of [26, 32, 102, 96]) t.strap([[x, 12], [x, 118]], 2.6, 0.0016, { col: 0x5a564a }); } };
  FAB.tale_odtrack = (x, s) => { const g = x.createLinearGradient(0, 0, s, 0); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.1)'); x.fillStyle = g; x.fillRect(0, 0, s, s); };
  FAB.tale_odtracksl = (x, s) => { FAB.tale_odtrack(x, s); x.fillStyle = '#46433a'; for (const u of [0.44, 0.53]) x.fillRect(u * s, 0, s * 0.032, s); };
  E({ id: 'odaway', name: 'Away Game', price: 1100, top: [0x03100b, 'tale_odtrack'], legs: [0x131419, 'jeans'], shoes: 0x3a3832, skin: 0xc89c7c, hair: [0x0d0907, 'modwave'], sleeves: 'long', plainSleeves: 'tale_odtracksl', eyes: 0x4a2e18, accent: 0x2a6a50 });
  ADORN.odaway = (J) => { kicks(J, 'e', 0x3a3832, 0x123a2a); };

  // LIBRARY CARD: eleven books overdue, and he has read them all
  C.tale_odknit = { weave: 'knit', fit: 'knit', cuff: 'rib', nk: 'crew', sew(t) { t.crew({ wide: 0.009, low: 0.002 }); } };
  FAB.tale_odknit = (x, s) => { for (let i = 0; i < 32; i++) { x.fillStyle = i % 4 ? 'rgba(255,240,214,0.05)' : 'rgba(0,0,0,0.26)'; for (let j = 0; j < 64; j++) x.fillRect(i * s / 32 + (j % 2) * s / 160, j * s / 64, s / 44, s / 90); } roll(x); };
  E({ id: 'odlibrary', name: 'Library Card', price: 1200, top: [0x2a221a, 'tale_odknit'], legs: [0x0c0c0f, 'plain'], shoes: 0x14100e, skin: 0xe8cebc, hair: [0x4a3c2c, 'modair'], hair2: 0x120c08, hairMix: 'roots', sleeves: 'long', plainSleeves: 'tale_odknit', eyes: 0x4a5a48, accent: 0x8a7458 });
  ADORN.odlibrary = (J) => {
    kicks(J, 'f', 0x14100e, 0x5a4c3a); watch(J, 1); const m = metal(0x3a3632, 0.3);
    put(J.head, merge('odspec', () => [-1, 1].flatMap((s) => [P(hoop(0.0275, 0.0013, 34, 6), s * 0.0385, 0.022, 0.1185, Math.PI / 2, 0, s * -0.22), P(wire('odarm' + s, [[s * 0.064, 0.027, 0.112], [s * 0.088, 0.027, 0.075], [s * 0.102, 0.022, 0.0]], 0.0012, 14, 5))]).concat([P(wire('odbri', [[-0.0125, 0.025, 0.122], [0, 0.029, 0.125], [0.0125, 0.025, 0.122]], 0.0013, 10, 5))])), m);
  };

  // ==================== the girls ====================
  // ---------- long hair, six ways, and nobody has had time to brush it ----------
  const { dir, D, fall, gather, bundle, braid, bun, spike, band, locks, line, rnd, cat } = SS.Locks.kit, two = (f) => { f(-1); f(1); };
  // loose layers over the top, so that none of it lies flat: n of them, up how steeply
  const airy = (H, n, up, o = {}) => crop(H, n, { r: o.r || 0.0125, seg: 7, low: o.low || 0.42, tip: 0.3, fray: 0.42, dark: 0.28, flow: (d, a, q) => jit(from(CROWN)(d).add(V(o.lean || 0, -0.3, 0)), q, o.mess || 0.7), len: (d, a, q) => (o.len || 0.085) * (0.8 + q * 0.5), lift: (d, a, q) => up * (0.7 + q * 0.5), sag: 0.5, lie: 1.1, skip: (d, a) => d.z > 0.72 || (o.skip && o.skip(d, a)) });
  // hair pulled back: locks that run to the tie at T(d), a little loose on the way
  const comb = (H, n, T, up = 0.2) => crop(H, n, { r: 0.0115, seg: 6, low: 0.05, tip: 0.45, fray: 0.3, dark: 0.2, flow: (d, a, q) => jit(T(d).clone().sub(d), q, 0.22), len: (d, a, q) => Math.min(0.1, 0.1 * d.distanceTo(T(d))) * (0.8 + q * 0.4), lift: (d, a, q) => up * (0.5 + q), sag: 0, lie: 1.3, skip: (d) => d.z > 0.25 });
  const down = (o) => (A, l) => (Math.abs(A) > 1.9 ? o[0] : o[1]) * [1, 0.7, 0.4][l]; // [behind, in front], in three layers
  S.odlayers = (H) => { H.scalp({ vol: 1.07 }); mane(H, { n: 28, layers: 3, len: down([0.47, 0.33]), step: 0, uneven: 0.3, vol: 0.1, flare: 0.026, tip: 0.32, fray: 0.42, wave: 0.009, freq: 8, turn: -0.024, over: 1.25, drift: 0.04 }); airy(H, 110, 0.7, { mess: 0.9 }); bangs(H, 'soft', { low: 0.036, vol: 0.06, w: 1.06 }); locks(H, 0.17, { wave: 0.008 }); wisps(H, 10, { len: 0.075 }); };
  S.odwaves = (H) => { H.scalp({ vol: 1.08 }); mane(H, { n: 29, layers: 3, len: down([0.52, 0.42]), step: 0, uneven: 0.32, vol: 0.13, flare: 0.04, belly: 0.02, tip: 0.34, fray: 0.42, wave: 0.023, freq: 9.5, seg: 25, part: 0.26, over: 1.25, drift: 0.05 }); airy(H, 80, 0.55, { lean: -0.25, len: 0.1 }); bangs(H, 'near', { vol: 0.075 }); wisps(H, 14, { len: 0.09 }); };
  S.odbun = (H) => { const c = dir(0, 0.8, -0.6); H.scalp({ vol: 1.06 }); gather(H, c, { vol: 0.07, n: 36 }); bun(H, V(0.004, 0.15, -0.088), V(0.15, 0.8, -0.6), 0.057, { n: 12, wisps: 4 }); bun(H, V(-0.014, 0.172, -0.07), V(-0.5, 0.7, 0.2), 0.034, { n: 6 }); for (let i = 0; i < 7; i++) { const a = i * 0.93 + 0.4, q = rnd(i * 7 + 3), x = Math.sin(a), z = Math.cos(a), b = V(x * 0.044, 0.165 + q * 0.014, -0.086 + z * 0.044); H.lock(cat([b, b.clone().add(V(x * 0.02, 0.012, z * 0.02)), b.clone().add(V(x * 0.036, -0.016, z * 0.036)), b.clone().add(V(x * (0.034 + q * 0.012), -0.05 - q * 0.03, z * 0.034))], 9), 0.011, { tip: 0.4, fray: 0.45, out: () => V(x, 0.4, z).normalize(), kind: 'bun' }); } // what would not stay in it
    comb(H, 80, () => c, 0.24); airy(H, 40, 0.34, { len: 0.065, r: 0.0115, low: 0.5, skip: (d) => d.z < -0.05 }); bangs(H, 'wispy', { low: 0.03, vol: 0.05 }); two((s) => { for (let i = 0; i < 5; i++) H.lock(fall(dir(s * 0.4, 1, 0.25), D(s * (0.94 + i * 0.085), 0.05), 1.05, 1.13 + (i % 2) * 0.02, [0.21, 0.17, 0.13, 0.1, 0.15][i] * (s > 0 ? 1.12 : 1), { front: true, wave: 0.013, freq: 11, ph: i * 1.7 + s }), 0.0072, { tip: 0.35, fray: 0.45, kind: 'side' }); for (let i = 0; i < 4; i++) H.lock(fall(D(s * (2.5 + i * 0.16), -0.42), D(s * (2.5 + i * 0.16), -0.5), 1.02, 1.05, 0.06 + rnd(i + s) * 0.05, { wave: 0.008, ph: i }), 0.0055, { tip: 0.3, fray: 0.5 }); }); wisps(H, 18, { len: 0.075 }); };
  S.odtails = (H) => { H.scalp({ vol: 1.06 }); two((s) => { gather(H, dir(s * 0.6, -0.52, -0.62), { vol: 0.065, n: 32, only: (A) => A * s >= -0.03 || Math.abs(A) > 3.12 }); for (const [k, w] of [[0, 1], [1, 0.72]]) bundle(H, [V(s * 0.068, -0.052, -0.068), V(s * (0.106 + k * 0.012), -0.078, -0.056), V(s * (0.142 + k * 0.02), -0.16, -0.008 + k * 0.012), V(s * (0.134 + k * 0.022), -0.25, 0.072), V(s * (0.128 + k * 0.03), -0.36 + k * 0.05, 0.106)], { n: 18, R: 0.039 * w, wave: 0.02, freq: 12, uneven: 0.42, tip: 0.3, rest: 1, ph: s + k * 2 }); band(H, V(s * 0.079, -0.06, -0.068), V(s, -0.7, 0.1), 0.017); }); { const T = [dir(-0.62, -0.78, -0.5), dir(0.62, -0.78, -0.5)]; comb(H, 100, (d) => T[d.x > 0 ? 1 : 0]); } airy(H, 50, 0.4, { len: 0.07, skip: (d) => d.z < 0 }); bangs(H, 'choppy', { low: 0.034, vol: 0.065 }); locks(H, 0.13, { wave: 0.01 }); wisps(H, 14, { len: 0.075 }); };
  S.odbraid = (H) => { H.scalp({ vol: 1.07 }); gather(H, dir(-0.34, -0.5, -0.88), { vol: 0.075, n: 36 }); braid(H, [[-0.036, -0.036, -0.1], [-0.086, -0.082, -0.088], [-0.13, -0.138, -0.022], [-0.132, -0.186, 0.07], [-0.11, -0.255, 0.13], [-0.094, -0.34, 0.147], [-0.09, -0.42, 0.146]].map(([x, y, z]) => V(x, y, z)), { w: 0.034, taper: 0.28, out: (p) => V(-0.4, 0.12, p.z > 0.05 ? 1 : p.z * 6).normalize(), tuft: 0.085 }); { const T = dir(-0.34, -0.5, -0.88); comb(H, 90, () => T); } airy(H, 50, 0.42, { len: 0.075, skip: (d) => d.z < 0 }); bangs(H, 'near', { vol: 0.055, flip: true }); two((s) => { for (let i = 0; i < 4; i++) H.lock(fall(dir(s * 0.35, 1, 0.3), D(s * (0.92 + i * 0.08), 0.05), 1.05, 1.13 + (i % 2) * 0.02, 0.13 + i * 0.028, { front: true, wave: 0.012, freq: 10, ph: i * 2 }), 0.0075, { tip: 0.3, fray: 0.45, kind: 'side' }); }); wisps(H, 15, { len: 0.085 }); };
  S.odclaw = (H) => { H.scalp({ vol: 1.07 }); mane(H, { a0: 1.25, n: 27, layers: 3, len: down([0.44, 0.36]), step: 0, uneven: 0.3, vol: 0.075, flare: 0.022, tip: 0.36, fray: 0.4, wave: 0.012, freq: 9, turn: -0.03, over: 1.5, root: (A) => D(A, 0.42) }); gather(H, dir(0, 0.36, -0.93), { vol: 0.075, n: 32, only: (A) => Math.abs(A) < 1.85 }); for (let i = 0; i < 14; i++) { const x = i / 13 - 0.5, q = rnd(i * 5 + 2), k = Math.min(1, 0.35 + Math.abs(x) * 1.7), w = (i % 2) * 0.006; H.lock(cat([V(x * 0.05, 0.028, -0.112), V(x * 0.07, 0.07, -0.13), V(x * 0.08, 0.104 + w, -0.128), V(x * 0.15, 0.118 + w, -0.136), V(x * 0.21, 0.104 + w - k * 0.01, -0.152), V(x * 0.25, 0.1 - k * (0.05 + q * 0.03), -0.16), V(x * 0.26, 0.09 - k * (0.11 + q * 0.05), -0.152)], 17), 0.0135, { sh: 0.82 + q * 0.3, tip: 0.5, fray: 0.42, out: (p) => V(p.x * 4, 0.3, -1).normalize() }); } airy(H, 26, 0.3, { len: 0.06, low: 0.55, skip: (d) => d.z < -0.2 }); bangs(H, 'wispy', { low: 0.034, vol: 0.05 }); locks(H, 0.24, { wave: 0.012 }); wisps(H, 12, { len: 0.075 }); };

  // ---------- what they share ----------
  const G = (o) => { o.casual = true; o.body = 'f'; o.adorn = o.adorn || [o.id]; o.isNew = true; L.push(o); };
  // knitted warmers, pushed down over the shoe: c the wool
  const warm = (J, c, o = {}) => both(J, 'kn', (j, s) => put(j, geo('odwarm' + s + (o.y || ''), () => { const nu = 144, nv = 44, y0 = o.y || -0.1, y1 = -0.402, g = new THREE.CylinderGeometry(1, 1, 1, nu, nv, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), t = 0.5 - p.getY(i), low = t * t, sag = Math.sin(t * 27 + Math.sin(a + s) * 1.1 + Math.sin(2 * a + 1) * 0.5), r = lerp(0.0575, 0.076, Math.pow(t, 1.6)) + 0.007 * Math.max(0, -Math.cos(a)) * (1 - t) + sag * lerp(0.0012, 0.0062, low) + Math.cos(a * 36) * 0.0011 - 0.006 * Math.max(0, 1 - t * 22) - 0.007 * Math.max(0, (t - 0.965) * 28); p.setXYZ(i, Math.sin(a) * r, lerp(y0, y1, t) + Math.sin(a * 2 + s) * 0.004 * low, Math.cos(a) * r * 1.05 + 0.006 * low); } g.computeVertexNormals(); return g; }), mat('odwool' + c, () => SS.std(c, null, 0.96, { plain: true, side: THREE.DoubleSide }))));
  const plats = (J, k, c, lace, o = {}) => boots(J, 'od' + k, Object.assign({ c, h: 0.1, laces: lace, deep: 0.05, sole: 0x0a090a, tread: 0x26232a, rough: 0.5, wide: 1.12 }, o));
  const tie = (J, s0, c) => both(J, 'el', (j, s) => { if (s === s0) for (const y of [-0.194, -0.203]) put(j, geo('odtie', () => new THREE.TorusGeometry(0.0305, 0.0026, 7, 28).rotateX(Math.PI / 2)), std(c, 0.8), 0, y, 0, y < -0.2 ? 0.1 : -0.06); }); // the hair ties nobody ever has just one of
  const rings = (J) => put(J.head, merge('odrings', () => [-1, 1].map((s) => P(tor(0.0085, 0.0012, 22, 6), s * 0.1, -0.03, 0.01, 0, 1.2, 0))), silver());

  // SNOOZE BUTTON: nine more minutes, since Monday
  C.tale_odbig = { weave: 'knit', fit: 'fleece', cuff: 'rib', nk: 'hood', sew(t) { t.hood({ strings: 0x55525a }); t.pouch(); } };
  FAB.tale_odbig = FAB.tale_odzip;
  G({ id: 'odsnooze', name: 'Snooze Button', price: 1100, low: 0.1, top: [0x2b2a2f, 'tale_odbig'], legs: [0x0b0a0d, 'leggings'], shoes: 0x100f11, skin: 0xf0d8ca, hair: [0x0a080a, 'odbun'], sleeves: 'long', plainSleeves: 'tale_odbig', eyes: 0x5a4030, lips: 0xb07a74, accent: 0x7a7680 });
  ADORN.odsnooze = (J) => { warm(J, 0x2b2a2f); plats(J, 'g', 0x100f11, 0x55525a, { h: 0.07 }); tie(J, 1, 0x4a1420); };

  // MISSED CALL: thirty-one of them. Then the lines went down
  C.tale_odbaby = { weave: 'cotton', fit: 'tee', cuff: 'hem', nk: 'snug', sew(t) { t.crew({ wide: 0.004, low: 0.003 }); } };
  FAB.tale_odbaby = FAB.tale_odtee; LEG.tale_odbaggy = ['denim', 'baggy'];
  FAB.tale_odbaggy = (x, s) => { const g = x.createLinearGradient(0, 0, s, 0); for (const [a, c] of [[0, 'rgba(190,200,220,0.1)'], [0.22, 'rgba(0,0,0,0)'], [0.5, 'rgba(0,0,0,0.2)'], [0.78, 'rgba(0,0,0,0)'], [1, 'rgba(190,200,220,0.1)']]) g.addColorStop(a, c); x.fillStyle = g; x.fillRect(0, 0, s, s); specks(x, s, 420, '170,180,200', 0.08, 1.6); };
  G({ id: 'odmissed', name: 'Missed Call', price: 1000, low: 0.1, top: [0x0c0b0e, 'tale_odbaby'], legs: [0x1a212c, 'tale_odbaggy'], shoes: 0x0d0c0e, skin: 0xe8c4ac, hair: [0x1c100b, 'odlayers'], sleeves: 'short', eyes: 0x5a3620, lips: 0xa8625a, accent: 0x7a8aa0 });
  ADORN.odmissed = (J) => {
    plats(J, 'h', 0x0d0c0e, 0x8a8680, { h: 0.07, sole: 0x6a655d, tread: 0x3a3630 }); rings(J); tie(J, -1, 0x0a090b);
    print(J, 'odmc', 0.268, 0.265, (x) => { x.fillStyle = '#8e8a94'; x.textAlign = 'center'; x.font = 'italic 34px Georgia, serif'; x.fillText('call me back', 256, 142); }, () => false);
    const g = grp(J.hips, -0.078, -0.072, -0.126, 0.16, 0.14, -0.08), sc = mat('odscr', () => new THREE.MeshBasicMaterial({ color: 0x05060a })); put(g, rbox(0.046, 0.09, 0.01, 0.004), std(0x4a1a22, 0.5), 0, 0.02, 0.0008); put(g, rbox(0.038, 0.08, 0.001, 0.0004), sc, 0, 0.02, -0.0052); put(g, bead(), silver(), 0.013, 0.053, 0.0048, 0, 0, 0, 0.0035); // the phone in her back pocket
    const on = new THREE.Color(0x4a6a94), off = new THREE.Color(0x05060a); every(g.children[1], (t) => { const k = t % 9; sc.color.copy(k > 6.2 && k < 8.4 && (k * 1.6) % 1 < 0.72 ? on : off); }); // it still lights up. There is no network
  };

  // WINDOW SEAT: she saw all of it from the café. She finished her coffee
  C.tale_odcardi = { weave: 'knit', fit: 'knit', cuff: 'rib', nk: 'snug', sew(t) { t.crew({ wide: 0.001, low: 0.003, col: 0x15130f }); t.band([[43.5, 6], [50, 24], [58, 48], [60.4, 62], [60.4, 119]], [[49.5, 6], [55.4, 23], [63, 46], [66.2, 60], [66.2, 119]], 0.0055); t.band([[78.5, 6], [72.6, 23], [65, 46], [61.8, 60], [61.8, 119]], [[84.5, 6], [78, 24], [70, 48], [67.6, 62], [67.6, 119]], 0.007); t.btns(64.7, [54, 68, 82, 96], 0.0068, 0x8a6a46, { up: 0.0078 }); t.ribs(0.028, 0.068, 0.003, 0.0065); } };
  FAB.tale_odcardisl = (x, s) => { const w = s / 26; for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(0,0,0,0.34)'; x.fillRect(i * w, 0, w * 0.3, s); x.strokeStyle = 'rgba(255,232,200,0.1)'; x.lineWidth = s / 190; for (let j = -1; j < 64; j++) { const y = j * s / 64; x.beginPath(); x.moveTo(i * w + w * 0.34, y); x.lineTo(i * w + w * 0.66, y + s / 70); x.lineTo(i * w + w * 0.97, y); x.stroke(); } } roll(x); }; // ribs, stitch by stitch
  FAB.tale_odcardi = (x, s) => { FAB.tale_odcardisl(x, s); const u = s / 128; x.fillStyle = '#16140f'; for (const q of [0, 1]) { x.save(); if (q) { x.translate(s, 0); x.scale(-1, 1); } x.beginPath(); x.moveTo(0, 0); x.lineTo(18 * u, 0); x.lineTo(12 * u, 24 * u); x.lineTo(4 * u, 48 * u); x.lineTo(0, 62 * u); x.fill(); x.restore(); } }; // a tee where it is open
  SK.tale_odrobe = [13, 0.013, 's']; FAB.tale_odrobe = (x, s) => { for (let i = 0; i < 64; i++) { x.fillStyle = 'rgba(0,0,0,0.38)'; x.fillRect(i * s / 64, 0, s / 180, s); x.fillStyle = 'rgba(255,240,220,0.05)'; x.fillRect((i + 0.45) * s / 64, 0, s / 150, s); } }; // corduroy
  G({ id: 'odwindow', name: 'Window Seat', price: 1200, low: 0.1, top: [0x2e2018, 'tale_odcardi'], legs: [0x0c0b0c, 'plain'], skirt: 0x17120f, skirtLen: 0.52, skirtPat: 'tale_odrobe', shoes: 0x120e0b, skin: 0xecccb4, hair: [0x160d08, 'odbraid'], sleeves: 'long', plainSleeves: 'tale_odcardisl', eyes: 0x5a4a2a, lips: 0xa05c50, accent: 0x9a7a54 });
  ADORN.odwindow = (J) => { plats(J, 'i', 0x120e0b, 0x4a3a2a, { h: 0.13, tread: 0x2a2018, rough: 0.42 }); watch(J, -1); rings(J); };

  // NIGHT CLASS: the lesson was called off. The school was not
  C.tale_odstrp = { weave: 'cotton', fit: 'shirt', cuff: 'rib', nk: 'snug', sew(t) { t.crew({ wide: 0.005, low: 0.003 }); } };
  FAB.tale_odstrp = (x, s) => { x.fillStyle = '#3d3a42'; for (let i = 0; i < 9; i++) x.fillRect(0, (i + 0.35) * s / 9, s, s / 24); specks(x, s, 200, '0,0,0', 0.1, 2); roll(x); };
  SK.tale_odplaid = [18, 0.013, 'k']; FAB.tale_odplaid = (x, s) => { check(x, s, 'rgba(0,0,0,0.4)', 'rgba(200,200,210,0.26)'); specks(x, s, 160, '0,0,0', 0.1, 2); };
  G({ id: 'odclass', name: 'Night Class', price: 1200, low: 0.1, top: [0x0e0d11, 'tale_odstrp'], legs: [0x0b0a0d, 'plain'], skirt: 0x232228, skirtLen: 0.3, skirtPat: 'tale_odplaid', shoes: 0x0b0a0c, skin: 0xf2dcd0, hair: [0x3c3b42, 'odtails'], hair2: 0x0a090c, hairMix: 'roots', sleeves: 'long', plainSleeves: 'tale_odstrp', eyes: 0x5a6470, lips: 0x9a5a5e, accent: 0x8a8894 });
  ADORN.odclass = (J) => { warm(J, 0x16151a, { y: -0.13 }); plats(J, 'j', 0x0b0a0c, 0x3d3a42, { h: 0.09, deep: 0.056 }); tie(J, 1, 0x2a2830); };

  // THRIFT STORE: four dollars for the jacket. It has outlived the shop
  C.tale_odjean = { weave: 'denim', fit: 'jacket', cuff: 'button', nk: 'snug', sew(t) { t.crew({ wide: 0.002, low: 0.003, col: 0x0d0c0e }); t.fall({ point: 0.036, gap: 0.62, len: 0.05 }); t.band([[46, 6], [48.5, 127]], [[51.5, 6], [53.5, 127]], 0.006); t.band([[76.5, 6], [74.5, 127]], [[82, 6], [79.5, 127]], 0.006); t.btns(79, [28, 48, 68, 88, 108], 0.005, 0x8a8478, { metal: 1, up: 0.0065 }); t.pocket(25, 34, 43, 52, { btn: 0x8a8478 }); t.pocket(85, 34, 103, 52, { btn: 0x8a8478 }); t.both([[30, 56], [38, 120]], [[31.4, 56], [39.4, 120]], 0.0022); } };
  FAB.tale_odjeansl = (x, s) => { specks(x, s, 520, '190,190,196', 0.1, 1.7); specks(x, s, 260, '0,0,0', 0.14, 2.4); roll(x); };
  FAB.tale_odjean = (x, s) => { FAB.tale_odjeansl(x, s); const u = s / 128; x.fillStyle = '#0e0d0f'; x.fillRect(0, 0, 14 * u, s); x.fillRect(114 * u, 0, 14 * u, s); };
  G({ id: 'odthrift', name: 'Thrift Store', price: 1200, low: 0.1, top: [0x232830, 'tale_odjean'], legs: [0x1c1b17, 'cargo'], shoes: 0x14120f, skin: 0xc99a78, hair: [0x120c0a, 'odclaw'], sleeves: 'long', plainSleeves: 'tale_odjeansl', eyes: 0x4a2c18, lips: 0x8a4a40, accent: 0x9a8a6a });
  ADORN.odthrift = (J) => {
    plats(J, 'k', 0x14120f, 0x7a6a4a, { h: 0.08, tread: 0x3a3428 }); rings(J); const g = grp(J.head, 0, 0.066, -0.147, 0.08), sh = std(0x2c1608, 0.22);
    put(g, merge('odclip', () => [-1, 1].flatMap((s) => [P(rbox(0.011, 0.062, 0.011, 0.005), s * 0.013, 0, 0, 0, 0, s * 0.1)].concat([0, 1, 2, 3, 4].map((i) => P(wire('odtooth' + s + i, [[s * 0.013, 0, 0], [s * 0.032, 0, 0.004], [s * 0.043, 0, 0.022], [s * 0.04, 0, 0.038]], 0.0036, 10, 6), 0, -0.024 + i * 0.012, 0)))).concat([P(rbox(0.016, 0.03, 0.02, 0.005), 0, 0.012, -0.008)])), sh); // half of it is in a claw clip, more or less
  };

  // RAIN CHECK: they said they would do it another time
  C.tale_odparka = { weave: 'canvas', fit: 'coat', tails: 0.36, gap: 0.2, cuff: 'strap', nk: 'hood', mirror: true, sew(t) { t.hood({ strings: 0x4a4a42 }); t.zip(64, 48, 118, { open: 6, col: 0x5a5a56 }); t.band([[68, 47], [68, 127]], [[75, 47], [75, 127]], 0.0055); for (const y of [54, 74, 94, 114]) t.btn(72, y, 0.0062, 0x5a5a56, { metal: 1, up: 0.006 }); t.pocket(30, 88, 52, 112, { btn: 0x5a5a56, puff: 0.007 }); t.pocket(78, 88, 100, 112, { btn: 0x5a5a56, puff: 0.007 }); } };
  FAB.tale_odparka = (x, s) => { specks(x, s, 320, '170,176,150', 0.06, 2); specks(x, s, 240, '0,0,0', 0.12, 2.4); roll(x); };
  G({ id: 'odrain', name: 'Rain Check', price: 1300, low: 0.1, top: [0x1f231a, 'tale_odparka'], legs: [0x0f1014, 'jeans'], shoes: 0x0f0e0d, skin: 0xeed2c0, hair: [0x09080b, 'odwaves'], hair2: 0x24050a, hairMix: 'under', sleeves: 'long', plainSleeves: 'tale_odparka', eyes: 0x4a5a40, lips: 0x9a4a4a, accent: 0x7a8468 });
  ADORN.odrain = (J) => { plats(J, 'l', 0x0f0e0d, 0x4a4a42, { h: 0.07 }); rings(J); };

  SS.OUTFITS.push(...L);
  SS.COLLECTIONS.unshift({ id: 'casual', name: 'Off Duty', cls: 'cats', isNew: true, tip: 'Six boys and six girls in what they had on when it started. Nobody dressed for this.' });
  const col0 = SS.colOf; SS.colOf = (it) => (it.casual ? 'casual' : col0(it)); SS.OffDuty = L.map((o) => o.id);
})(window.SS);
