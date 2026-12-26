// DEAD HOURS — Off Duty: six boys in what they had on when it started. Day Off, Last Bus, Corner Store, Soundcheck, Away Game, Library Card.
// No costumes, no props: a shirt, trousers, sneakers, and six versions of the mod cut (a layered fringe, close at the sides, long in the nape).
// Sewn with the tools of js/oneoffs.js (SS.OOK) and js/nightwear.js (SS.NWK); the hair is cut with the tools of js/locks.js.
(function (SS) {
  'use strict';
  const KIT = SS.OOK, NW = SS.NWK; if (!KIT || !NW || !SS.Locks) return;
  const { P, geo, merge, mat, std, metal, put, tor, hoop, wire, rbox, both, roll, specks, C, FAB, LEG, ADORN } = KIT, { boots, silver, necklace } = NW, L = [];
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
  S.modpart = mod({ fringe: ['curtain', { low: 0.052, vol: 0.045 }], side: 0.055, nape: 0.14, top: 0.35 });
  S.modshag = mod({ fringe: ['choppy', { low: 0.032 }], side: 0.055, nape: 0.215, flare: 0.022, turn: -0.026, top: 0.6, n: 140 });
  S.modwave = mod({ fringe: ['soft', { low: 0.038, vol: 0.075 }], side: 0.055, nape: 0.15, wave: 0.016, turn: 0.004, top: 0.8, n: 165 });
  S.modair = mod({ fringe: ['wispy', { low: 0.03 }], nape: 0.17, turn: -0.018, flare: 0.012 });

  const E = (o) => { o.casual = true; o.body = 'm'; o.adorn = o.adorn || [o.id]; o.isNew = true; L.push(o); };
  const kicks = (J, k, c, lace, sole = 0x6a655d) => boots(J, 'od' + k, { c, h: 0.062, laces: lace, deep: 0.034, sole, tread: 0x3a3630, rough: 0.8 });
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
  E({ id: 'odcorner', name: 'Corner Store', price: 1100, top: [0x3a0c0e, 'tale_odflan'], legs: [0x0e0f13, 'jeans'], shoes: 0x120d0b, skin: 0xe6cab6, hair: [0x0a0706, 'modpart'], sleeves: 'long', plainSleeves: 'tale_odflansl', eyes: 0x3a2a1c, accent: 0x7a1c1e });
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

  SS.OUTFITS.push(...L);
  SS.COLLECTIONS.unshift({ id: 'casual', name: 'Off Duty', cls: 'cats', isNew: true, tip: 'Six boys in what they had on when it started. Nobody dressed for this.' });
  const col0 = SS.colOf; SS.colOf = (it) => (it.casual ? 'casual' : col0(it)); SS.OffDuty = L.map((o) => o.id);
})(window.SS);
