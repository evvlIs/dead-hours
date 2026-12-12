// DEAD HOURS — the third pack of weapon skins. A Mythic for the Puppy Dog collection, Sir Barksalot: a beagle puppy's
// head on the muzzle that barks every shot out of its mouth (ears flying up, eyes squeezed shut, a "WOOF!" popping up),
// pants with its tongue out between shots, tilts its head, blinks, wags its tail beside your sights and wears a red
// collar with a gold bone tag. And a new collection, Cosmic: Stardust, a brass Star Chart, a Nebula, a Lost Cosmonaut
// (his helmet hangs off the gun, and now and then the gold visor clears on what is left of him) and its own Mythic,
// Event Horizon: a black hole hanging in front of the muzzle, an accretion disk spinning round it, and a little solar
// system turning on the side. Built with the same kit as the others (js/skins.js, js/mythic.js, js/skins2.js).
// Nothing here adds a light: the glow is emissive and additive materials only.
(function (SS) {
  'use strict';
  const K = SS.SkinKit, MY = SS.Mythic, P2 = SS.SkinPack2; if (!K || !MY || !P2) return;
  const { P, SH, KILL, SND, NORM, osc, whisp, now, rnd, pick, rdir, env, CHARM_CSS } = K;
  const { U, M, mat, tex, tube, GEO, kick, beat, clamp, emblem: mEmblem } = MY.kit;
  const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, NOOP = () => {};
  const up = (y) => new V3(0, y, 0), V0 = new V3();

  // ======================= little pictures (drawn round (0, 0), about 24 px in radius) =======================
  const D = {
    woof(x, f, h, word = 'WOOF!', tc) { // a comic shout: a spiky burst with the word in it
      x.save(); x.rotate(-0.08); x.fillStyle = f; x.beginPath();
      for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, r = i % 2 ? 0.74 : 1; x.lineTo(Math.cos(a) * 30 * r, Math.sin(a) * 19 * r); }
      x.closePath(); x.fill(); x.lineWidth = 2.2; x.strokeStyle = h; x.stroke();
      x.font = `bold ${word.length > 4 ? 12 : 14}px Impact, "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (tc) { x.lineWidth = 2.4; x.strokeStyle = h; x.strokeText(word, 0, 1); }
      x.fillStyle = tc || h; x.fillText(word, 0, 1); x.restore();
    },
    planet(x, f, h) { // a ringed planet
      x.save(); x.rotate(-0.4);
      x.strokeStyle = f; x.lineWidth = 3.5; x.beginPath(); x.ellipse(0, 0, 27, 8, 0, PI, TAU); x.stroke();
      x.fillStyle = f; x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.fill();
      x.save(); x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.clip(); x.fillStyle = h; for (const [y0, hh] of [[-9, 2.5], [-3, 3.5], [4, 2]]) x.fillRect(-15, y0, 30, hh); x.restore();
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 6.5; x.beginPath(); x.ellipse(0, 0, 27, 8, 0, 0.25, PI - 0.25); x.stroke();
      x.strokeStyle = f; x.lineWidth = 3.5; x.beginPath(); x.ellipse(0, 0, 27, 8, 0, 0, PI); x.stroke();
      x.restore();
    },
    moon(x, f) { SH.moon(x, 2, 0, 22, -0.5, f); },
    comet(x, f) {
      x.save(); x.rotate(-0.7);
      const g = x.createLinearGradient(-30, 0, 10, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, f);
      x.fillStyle = g; x.beginPath(); x.moveTo(-31, 0); x.quadraticCurveTo(-8, -10, 10, -7.5); x.lineTo(10, 7.5); x.quadraticCurveTo(-8, 10, -31, 0); x.fill();
      x.fillStyle = f; x.beginPath(); x.arc(11, 0, 7.5, 0, TAU); x.fill(); x.restore();
    },
    helmet(x, f, h) { // a space helmet, the visor dark
      x.fillStyle = f; x.beginPath(); x.arc(0, -3, 20, 0, TAU); x.fill(); x.fillRect(-14, 12, 28, 10);
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(-14, 15, 28, 2);
      x.fillStyle = h; x.beginPath(); x.ellipse(1, -3, 14, 10.5, 0, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.ellipse(-5, -7, 5, 2.2, -0.5, 0, TAU); x.fill();
    },
    astro(x, f) { // an armillary sphere
      x.strokeStyle = f; x.lineWidth = 2.6; x.beginPath(); x.arc(0, 0, 21, 0, TAU); x.stroke();
      x.lineWidth = 2; for (const [a, b, r] of [[21, 7, 0], [21, 8, 0.45], [8, 21, 0]]) { x.beginPath(); x.ellipse(0, 0, a, b, r, 0, TAU); x.stroke(); }
      x.fillStyle = f; x.beginPath(); x.arc(0, 0, 5, 0, TAU); x.fill();
    },
  };
  // as sprites (the next free cells of the atlas)
  const SPR = {}; for (const [k, h] of [['woof', '#000'], ['planet', 'rgba(0,0,0,0.22)'], ['moon', null], ['comet', null], ['helmet', '#121418']]) SPR[k] = K.sprite((x, W) => D[k](x, W, h));
  const S2 = P2.S; // the Puppy Dog sprites (bone, ball, pup…)
  // the little picture in the corner of the Shop card
  const badge = (draw) => (x) => { x.save(); x.translate(182, 20); x.scale(0.5, 0.5); x.shadowColor = 'rgba(0,0,0,0.8)'; x.shadowBlur = 4; draw(x); x.restore(); };
  const mBadge = (draw) => mEmblem((x) => { x.save(); x.translate(182, 20); x.scale(0.5, 0.5); draw(x); x.restore(); });

  // ======================= painting =======================
  function stars(x, s, R, n, g, big = 0) { // a field of stars: pinpricks, a few brighter, and some with four points and a halo
    const it = []; for (let i = 0; i < n; i++) it.push([R() * s, R() * s, R(), R()]);
    P.tiled(x, s, () => { for (const [X, Y, b, c] of it) { const col = c < 0.15 ? '255,226,180' : c < 0.3 ? '180,200,255' : '255,255,255', r = 0.6 + b * b * 1.6; x.fillStyle = `rgba(${col},${(g ? 0.45 + b * 0.55 : 0.35 + b * 0.65).toFixed(2)})`; x.fillRect(X - r / 2, Y - r / 2, r, r); } });
    for (let i = 0; i < big; i++) {
      const X = R() * s, Y = R() * s, r = 4 + R() * 6;
      P.tiled(x, s, () => { const gr = x.createRadialGradient(X, Y, 0, X, Y, r * 1.6); gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(X - r * 2, Y - r * 2, r * 4, r * 4); SH.star(x, X, Y, r, 0, '#ffffff', 4, 0.18); });
    }
  }
  function clouds(x, s, R, cols, n, a, r0 = 20, r1 = 70) { // soft glowing clouds that add up where they overlap
    const it = []; for (let i = 0; i < n; i++) it.push([R() * s, R() * s, r0 + R() * (r1 - r0), cols[Math.floor(R() * cols.length)], 0.4 + R() * 0.6]);
    x.globalCompositeOperation = 'lighter';
    P.tiled(x, s, () => { for (const [X, Y, r, c, k] of it) { const gr = x.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, `rgba(${c},${(a * k).toFixed(3)})`); gr.addColorStop(0.5, `rgba(${c},${(a * k * 0.4).toFixed(3)})`); gr.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gr; x.fillRect(X - r, Y - r, r * 2, r * 2); } });
    x.globalCompositeOperation = 'source-over';
  }
  function well(x, s, c, n, w) { // a grid of space-time pulled down into a well in the middle of the tile
    const m = s / 2, pull = (px, py) => { const dx = m - px, dy = m - py, f = 0.55 * Math.exp(-(dx * dx + dy * dy) / (2 * 42 * 42)); return [px + dx * f, py + dy * f]; };
    x.strokeStyle = c; x.lineWidth = w;
    for (let i = 0; i < n; i++) { const v = (i / n) * s; for (const hz of [0, 1]) { x.beginPath(); for (let k = 0; k <= 48; k++) { const q = (k / 48) * s, [px, py] = hz ? pull(q, v) : pull(v, q); if (k) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); } }
  }
  function constellations(x, s, R, n, line, star) { // a few stars joined up with fine lines
    for (let c = 0; c < n; c++) {
      const pts = []; let px = R() * s, py = R() * s; const m = 4 + Math.floor(R() * 3);
      for (let i = 0; i < m; i++) { pts.push([px, py]); px += (R() - 0.5) * 64; py += (R() - 0.5) * 64; }
      P.tiled(x, s, () => { x.strokeStyle = line; x.lineWidth = 1; x.beginPath(); pts.forEach(([X, Y], i) => (i ? x.lineTo(X, Y) : x.moveTo(X, Y))); x.stroke(); for (const [X, Y] of pts) SH.star(x, X, Y, 4.5, 0, star, 4, 0.3); });
    }
  }
  const gingham = (x, s, R, c) => { P.fill(x, s, '#fbf4ec'); x.fillStyle = c; const w = s / 8; for (let i = 0; i < 8; i += 2) { x.fillRect(i * w, 0, w, s); x.fillRect(0, i * w, s, w); } P.noise(x, s, R, 1400, 0.1); };

  // ======================= materials for the charms =======================
  const MC = {};
  const cmat = (k, color, r, m, extra) => MC[k] || (MC[k] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: r, metalness: m }, extra || {})));
  const shiny = (k, color, r, m, e = 0.6, extra) => cmat(k, color, r, m, Object.assign({ envMap: env(), envMapIntensity: e }, extra || {}));

  // ======================= the charms =======================
  const CH = K.charms;
  CH.saturn = ({ add, sph, chain, sw, C, G }) => { // a ringed planet turning on a silver chain, a little moon going round it
    const y = chain(C.silver(), 2), py = y - 0.0044;
    const band = cmat('x_satband', 0xffffff, 0.55, 0.05, { map: new THREE.CanvasTexture(SS.canvas(16, 64, (x) => { const c = ['#f2dcae', '#d8a868', '#ecd2a0', '#c08850', '#f6e6c4', '#b87a48']; for (let i = 0; i < 16; i++) { x.fillStyle = c[(i * 7) % 6]; x.fillRect(0, i * 4, 16, 4); } })) });
    const ringM = cmat('x_satring', 0xf0e0c0, 0.45, 0.1, { side: THREE.DoubleSide, transparent: true, opacity: 0.85, emissive: 0x302010, emissiveIntensity: 0.4 });
    const pl = new THREE.Group(); pl.position.y = py; sw.add(pl);
    const ball = add(sph(0.0046, 18, 14), band, 0, 0, 0, 0, 0, 0, 1, 0.94, 1, pl);
    add(G('x_satringG', () => new THREE.RingGeometry(0.006, 0.0094, 40, 1)), ringM, 0, 0, 0, -PI / 2 + 0.42, 0, 0.25, 1, 1, 1, pl);
    const orb = new THREE.Group(); orb.rotation.z = 0.35; pl.add(orb);
    add(sph(0.0011, 8, 6), C.candy(0xd8dae4), 0.0118, 0, 0, 0, 0, 0, 1, 1, 1, orb);
    return (t) => { ball.rotation.y = t * 1.2; orb.rotation.y = t * 2.4; pl.rotation.z = Math.sin(t * 0.7) * 0.12; };
  };
  CH.astrolabe = ({ add, sph, cy, to, chain, sw, C }) => { // a brass armillary sphere: its rings turn round a little sun
    const y = chain(C.brass(), 2), brass = C.brass(), gold = C.gold();
    const g = new THREE.Group(); g.position.y = y - 0.0072; sw.add(g);
    add(to(0.0072, 0.00048, 32), brass, 0, 0, 0, 0, 0, 0, 1, 1, 1, g);
    add(cy(0.00028, 0.00028, 0.0166, 5), brass, 0, 0, 0, 0, 0, 0, 1, 1, 1, g);
    const r1 = new THREE.Group(); g.add(r1); add(to(0.0063, 0.00045, 32), gold, 0, 0, 0, PI / 2, 0, 0, 1, 1, 1, r1);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; add(sph(0.0005, 6, 4), gold, Math.cos(a) * 0.0063, 0, Math.sin(a) * 0.0063, 0, 0, 0, 1, 1, 1, r1); }
    const r2 = new THREE.Group(); r2.rotation.z = 0.41; g.add(r2); add(to(0.0055, 0.0004, 32), brass, 0, 0, 0, PI / 2, 0, 0, 1, 1, 1, r2);
    const r3 = new THREE.Group(); g.add(r3); add(to(0.0047, 0.00036, 28), gold, 0, 0, 0, 0, 0, 0, 1, 1, 1, r3);
    add(sph(0.0017, 12, 10), C.glow(0xffc860), 0, 0, 0, 0, 0, 0, 1, 1, 1, g);
    return (t) => { r1.rotation.y = t * 0.8; r2.rotation.y = -t * 1.25; r3.rotation.y = t * 1.7; g.rotation.y = Math.sin(t * 0.5) * 0.35; };
  };
  const crescentGeo = () => K.G('x_crescent', () => { // the moon: the outer circle less an inner one set off to the right
    const R0 = 0.0072, d = 0.0032, r = 0.006, a = 0.969, b = 1.4245, s = new THREE.Shape();
    s.absarc(0, 0, R0, a, TAU - a, false); s.absarc(d, 0, r, TAU - b, b, true);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.0018, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0005, bevelSegments: 2, curveSegments: 24 }); g.translate(0, 0, -0.0009); return g;
  });
  CH.crescent = ({ add, cy, chain, sw, C, starGeo }) => { // a crescent moon glowing lavender, a star swinging under its horn
    const y = chain(C.silver(), 2), moonM = cmat('x_moon', 0xf4eeff, 0.3, 0, { emissive: 0xa080ff, emissiveIntensity: 0.65 });
    const m = new THREE.Group(); m.position.y = y - 0.0074; sw.add(m);
    add(crescentGeo(), moonM, 0, 0, 0, 0, 0, 0.2, 1, 1, 1, m);
    const hang = new THREE.Group(); hang.position.set(0.0036, 0.0052, 0); m.add(hang);
    add(cy(0.00012, 0.00012, 0.0046, 4), C.silver(), 0, -0.0023, 0, 0, 0, 0, 1, 1, 1, hang);
    const star = add(starGeo(), C.glow(0xfff0b0), 0, -0.0058, 0, 0, 0, 0, 0.42, 0.42, 0.42, hang);
    return (t) => { m.rotation.z = Math.sin(t * 0.9) * 0.18; hang.rotation.z = Math.sin(t * 2.1) * 0.35; star.rotation.y = t * 2; star.scale.setScalar(0.42 * (1 + Math.max(0, Math.sin(t * 3.3)) * 0.18)); };
  };
  CH.helmet = ({ add, sph, cy, bx, chain, sw, C, G }) => { // a cosmonaut's helmet, drifting; every few seconds its gold visor clears on the skull inside
    const y = chain(C.steel(), 2), R0 = 0.0064;
    const suit = shiny('x_suit', 0xf2f0ea, 0.38, 0.05, 0.5, { side: THREE.DoubleSide }), lining = cmat('x_lining', 0x0a0a0c, 0.9, 0, { side: THREE.BackSide });
    const visor = shiny('x_visor', 0xffc860, 0.06, 1, 1.4, { transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide }), bone = cmat('x_skull', 0xe6dcc4, 0.6, 0);
    const h = new THREE.Group(); h.position.y = y - R0 - 0.0008; sw.add(h);
    const W0 = PI / 2 - 0.95, WL = 1.9, T0 = PI / 2 - 0.72, TL = 1.32; // the window in the shell: phi round from +z, theta down from the top
    add(G('x_hShell', () => new THREE.SphereGeometry(R0, 22, 16, W0 + WL, TAU - WL)), suit, 0, 0, 0, 0, 0, 0, 1, 1, 1, h);
    add(G('x_hTop', () => new THREE.SphereGeometry(R0, 10, 6, W0, WL, 0, T0)), suit, 0, 0, 0, 0, 0, 0, 1, 1, 1, h);
    add(G('x_hBot', () => new THREE.SphereGeometry(R0, 10, 6, W0, WL, T0 + TL, PI - T0 - TL)), suit, 0, 0, 0, 0, 0, 0, 1, 1, 1, h);
    add(sph(R0 * 0.96, 16, 12), lining, 0, 0, 0, 0, 0, 0, 1, 1, 1, h);
    add(G('x_hVisor', () => new THREE.SphereGeometry(R0 * 1.025, 16, 12, W0, WL, T0, TL)), visor, 0, 0, 0, 0, 0, 0, 1, 1, 1, h);
    add(cy(0.0049, 0.0054, 0.0022, 18), C.steel(), 0, -R0 * 0.92, 0, 0, 0, 0, 1, 1, 1, h); // the neck ring
    add(cy(0.0002, 0.0002, 0.0042, 4), C.steel(), 0.0048, 0.0068, -0.001, 0, 0, -0.5, 1, 1, 1, h); // the aerial
    const led = add(sph(0.00055, 6, 4), C.own('helmetLed', 0xff2a20), 0.0058, 0.0087, -0.001, 0, 0, 0, 1, 1, 1, h);
    // what is left of him
    add(sph(0.0041, 14, 12), bone, 0, 0.0004, 0.0004, 0, 0, 0, 0.92, 1, 0.95, h);
    for (const s of [-1, 1]) { add(sph(0.0011, 8, 6), C.black(), s * 0.0015, 0.0008, 0.0034, 0, 0, 0, 1, 1, 0.6, h); add(sph(0.00035, 6, 4), C.glow(0xff3a20), s * 0.0015, 0.0008, 0.0039, 0, 0, 0, 1, 1, 1, h); }
    add(sph(0.0005, 6, 4), C.black(), 0, -0.0005, 0.0039, 0, 0, 0, 0.8, 1.2, 0.6, h);
    for (let i = 0; i < 5; i++) add(bx(0.00055, 0.0009, 0.0005), bone, -0.0016 + i * 0.0008, -0.0021, 0.0033 - Math.abs(i - 2) * 0.0002, 0, 0, 0, 1, 1, 1, h);
    return (t) => {
      const p = t % 5.6; visor.opacity = p < 4 ? 1 : p < 4.4 ? 1 - ((p - 4) / 0.4) * 0.88 : p < 5.2 ? 0.12 : 0.12 + ((p - 5.2) / 0.4) * 0.88;
      h.rotation.y = 0.25 + Math.sin(t * 0.45) * 0.5; h.rotation.z = Math.sin(t * 0.31) * 0.2; led.material.color.setHex(t % 1.2 < 0.15 ? 0xff3020 : 0x300806);
    };
  };
  Object.assign(CHARM_CSS, { saturn: '#e8c890', astrolabe: '#c8a050', crescent: '#d8c8ff', helmet: '#f2f0ea' });

  // ======================= Mythic: Sir Barksalot (Puppy Dog) =======================
  const furTex = (k, c, l, d) => tex('bk_' + k, 128, 128, (x, w, h, R) => P2.fur(x, w, R, c, l, d, 1500, 1.2));
  const WORDS = ['WOOF!', 'ARF!', 'BORK!', 'YIP!'], WMAT = [];
  const wordMat = (i) => WMAT[i] || (WMAT[i] = new THREE.SpriteMaterial({ map: tex('bk_word' + i, 256, 128, (x, w, h) => { x.translate(w / 2, h / 2); x.scale(3.9, 3.2); D.woof(x, '#fff8fb', '#2a0a18', WORDS[i], '#ff4a98'); }), transparent: true, depthWrite: false }));
  function barksalot(B) {
    const { F } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
    const tan = mat('bk_tan', { c: 0xffffff, map: furTex('tan', '#d8964c', '#ffdca0', '#8a5020'), r: 0.92 });
    const cream = mat('bk_cream', { c: 0xffffff, map: furTex('cream', '#f8eedc', '#ffffff', '#c8b090'), r: 0.92 });
    const brown = mat('bk_brown', { c: 0xffffff, map: furTex('brown', '#6a3a1c', '#a8683a', '#301808'), r: 0.9 });
    const black = mat('bk_black', { c: 0x0c0809, r: 0.08, m: 0.1, env: 1.3 }); // eyes and nose, wet and shiny
    const shine = mat('bk_shine', { basic: true, c: 0xffffff });
    const mouth = mat('bk_mouth', { c: 0x8a2036, r: 0.5, ds: true }), tongueM = mat('bk_tongue', { c: 0xff7896, r: 0.3, e: 0x501020, ei: 0.5, env: 0.25 });
    const toothM = mat('bk_tooth', { c: 0xfffaf2, r: 0.3 }), blush = mat('bk_blush', { basic: true, c: 0xff6a9a, add: true, op: 0.45 });
    const collar = mat('bk_collar', { c: 0xe02a48, r: 0.4, m: 0.05, env: 0.3 }), gold = M.gold();
    const pawM = mat('bk_paw', { c: 0xff9ac0, e: 0xff4a90, ei: 0.7, r: 0.35 });
    // the head sits round the muzzle, the bore coming out between its jaws (head units: metres at uh = 1)
    const hz = z1 - 0.008 * uh, base = B.group(0, my, hz), hd = B.group(0, my, hz);
    base.scale.setScalar(uh); hd.scale.setScalar(uh);
    B.into = hd;
    B.put(U.sph(18, 14), tan, 0, 0.0055, -0.0125, 0, 0, 0, 0.0165, 0.0125, 0.0148); // the head
    for (const s of [1, -1]) B.put(U.sph(14, 10), tan, s * 0.0085, 0.0015, -0.0035, 0, 0, 0, 0.0075, 0.0068, 0.0078); // chubby cheeks
    B.put(U.sph(12, 10), cream, 0, 0.0112, -0.0028, 0, 0, 0, 0.0032, 0.0062, 0.0042); // a white blaze up the forehead
    B.put(U.sph(16, 12), cream, 0, 0.0042, 0.0032, 0, 0, 0, 0.0092, 0.0045, 0.0085); // the muzzle
    for (const s of [1, -1]) B.put(U.sph(12, 10), cream, s * 0.0042, 0.0012, 0.0078, 0, 0, 0, 0.0046, 0.0032, 0.0042); // the jowls
    B.put(U.sph(12, 10), black, 0, 0.0075, 0.0112, 0, 0, 0, 0.0034, 0.0024, 0.0026); // the nose
    B.put(U.sph(6, 4), shine, -0.0011, 0.0088, 0.0129, 0, 0, 0, 0.0007, 0.0005, 0.0004);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) B.put(U.sph(4, 3), black, s * (0.0034 + i * 0.0011), 0.0028 - i * 0.0003, 0.0115, 0, 0, 0, 0.0004); // whisker dots
    B.put(U.sph(12, 8), mouth, 0, 0.0006, 0.004, 0, 0, 0, 0.0062, 0.0018, 0.0065); // the roof of the mouth
    for (const s of [1, -1]) B.putDir(U.sph(10, 8), blush, s * 0.0132, 0.0022, 0.0029, s * 0.6, 0.1, 0.79, 0.0027, 0.002, 0.0005); // pink cheeks
    // big shiny eyes, two catchlights each (they blink, and squeeze shut when it barks)
    const eyes = [];
    for (const s of [1, -1]) {
      const e = B.group(s * 0.0068, 0.0098, -0.0008, 0, s * 0.32, 0, hd); B.into = e;
      B.put(U.sph(16, 12), black, 0, 0, 0, 0, 0, 0, 0.0033, 0.0036, 0.0028);
      B.put(U.sph(8, 6), shine, -0.0009, 0.0012, 0.0024, 0, 0, 0, 0.0011, 0.0011, 0.0006);
      B.put(U.sph(6, 4), shine, 0.001, -0.0011, 0.0025, 0, 0, 0, 0.0005, 0.0005, 0.0003);
      eyes.push(e);
    }
    // long floppy ears
    const ears = [];
    for (const s of [1, -1]) {
      const e = B.group(s * 0.0142, 0.0128, -0.0112, 0, 0, 0, hd); B.into = e;
      B.put(U.sph(14, 10), brown, s * 0.0021, -0.0072, 0.0002, 0, 0, s * 0.06, 0.0025, 0.0088, 0.0052);
      B.put(U.sph(16, 12), brown, s * 0.0027, -0.0182, 0.0012, 0.1, 0, s * 0.1, 0.003, 0.0105, 0.0074);
      ears.push(e);
    }
    // the lower jaw (it barks), little fangs and a tongue that hangs out when it pants
    const jaw = B.group(0, -0.0006, -0.004, 0, 0, 0, hd); B.into = jaw;
    B.put(U.sph(14, 10), cream, 0, -0.0032, 0.0105, 0, 0, 0, 0.0068, 0.003, 0.0068);
    B.put(U.sph(12, 8), mouth, 0, -0.0012, 0.0092, 0, 0, 0, 0.0058, 0.0018, 0.006);
    for (const s of [1, -1]) B.put(U.cone(6), toothM, s * 0.004, -0.0012, 0.0145, 0, 0, 0, 0.00065, 0.0016, 0.00065);
    const tg = B.group(0, 0.0002, 0.0062, 0, 0, 0, jaw); B.into = tg;
    B.put(U.sph(14, 10), tongueM, 0, 0, 0.0062, 0, 0, 0, 0.004, 0.001, 0.0074);
    // white paws tucked under its chin, a red collar with gold studs and a bone tag behind the head
    B.into = base;
    for (const s of [1, -1]) {
      B.put(U.sph(14, 10), cream, s * 0.0104, -0.0106, 0.0036, 0, 0, 0, 0.0047, 0.0034, 0.0064);
      for (const d of [-1, 0, 1]) B.put(U.sph(8, 6), cream, s * 0.0104 + d * 0.0026, -0.0111, 0.0094 - Math.abs(d) * 0.0007, 0, 0, 0, 0.0019, 0.0017, 0.0019);
    }
    const thr = clamp((F.tp(z1 - 0.004) - my) / uh + 0.0008, 0.0045, 0.0072);
    B.put(U.cyl(20, true), mouth, 0, 0, 0.0045, PI / 2, 0, 0, thr, 0.0085, thr); // (open-ended, both sides drawn)
    const zc = -0.0255, yc = 0.002, rc = 0.0118;
    B.put(U.tor(0.24, 30, 8), collar, 0, yc, zc, 0, 0, 0, rc, rc, rc * 1.5);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + PI / 8; B.put(U.sph(6, 4), gold, Math.cos(a) * rc * 1.24, yc + Math.sin(a) * rc * 1.24, zc, 0, 0, 0, 0.0011); }
    const tag = B.group(0, yc - rc * 1.25, zc + 0.001, 0, 0, 0, base); B.into = tag;
    B.put(U.tor(0.25, 12, 5), gold, 0, -0.0012, 0, 0, PI / 2, 0, 0.0016);
    B.put(U.box(), gold, 0, -0.0052, 0, 0, 0, 0, 0.0012, 0.0028, 0.0074);
    for (const sy of [1, -1]) for (const sz of [1, -1]) B.put(U.sph(8, 6), gold, 0, -0.0052 + sy * 0.0014, sz * 0.0037, 0, 0, 0, 0.0012, 0.0019, 0.0019);
    B.into = B.root;
    // a big pink paw print on the side that glows with a happy heartbeat
    const zr = z0 + run * 0.2, yr = my - 0.004 * u, side = (z, y) => F.sx(z, y) + 0.0012;
    B.put(U.cyl(20), pawM, side(zr, yr - 0.003 * u), yr - 0.003 * u, zr, 0, 0, PI / 2, 0.0062 * u, 0.0018, 0.0072 * u);
    for (const [dy, dz] of [[0.0048, -0.0078], [0.0082, -0.0029], [0.0082, 0.0029], [0.0048, 0.0078]]) B.put(U.cyl(14), pawM, side(zr + dz * u, yr + dy * u), yr + dy * u, zr + dz * u, 0, 0, PI / 2, 0.0026 * u, 0.0018, 0.0028 * u);
    // a tail beside the sights, never still
    const zt = F.s.z + 0.04 * k, et = F.edge(zt, 1); let tail = null;
    if (et) {
      B.noClear = true; tail = B.group(et[0] + 0.002, et[1] - 0.001, zt, 0, 0, -0.45); B.into = tail;
      const tp = [[0, 0, 0], [0, 0.007, -0.001], [0, 0.013, -0.003], [0, 0.018, -0.0065], [0, 0.0205, -0.011]];
      B.put(GEO('bkTail', () => tube(tp, 0.0034, 0.0017, 16, 8, 1)), tan, 0, 0, 0, 0, 0, 0, u, u, u);
      B.put(U.sph(10, 8), cream, 0, 0.0205 * u, -0.011 * u, 0, 0, 0, 0.0027 * u);
      B.into = B.root; B.noClear = false;
    }
    // what it says (a sprite, so it always faces you)
    const bub = new THREE.Sprite(wordMat(0)); bub.raycast = NOOP; bub.visible = false; bub.renderOrder = 3;
    bub.position.set(F.sx(z1 - 0.01, my) + 0.034 * uh, my + 0.004 * uh, z1 + 0.006 * uh); B.root.add(bub);
    const st = { prev: 99, bark: -9, idle: -1, shown: -9, word: 0, wag: 0 }, g = B.gun;
    return (t, dt, sa) => {
      const shot = sa < st.prev; st.prev = sa;
      if (st.idle < 0) st.idle = t + 1.2;
      if (shot) st.bark = t;
      else if (g.userData.shotT === undefined && t > st.idle) { st.bark = t; st.idle = t + 3.2 + Math.random() * 2.4; } // (in the Shop it yaps by itself)
      if (st.bark === t && t - st.shown > 0.55) { st.shown = t; st.word = (st.word + 1) % WORDS.length; bub.material = wordMat(st.word); }
      const ba = t - st.bark, kk = ba < 3 ? Math.exp(-ba * 7) : 0, pant = Math.sin(t * 9);
      jaw.rotation.x = 0.13 + pant * 0.04 + kk * 0.5;
      tg.rotation.x = 0.36 + pant * 0.08 - kk * 0.3;
      const tl = t % 6.5, tilt = tl > 5 ? Math.sin(((tl - 5) / 1.5) * PI) * 0.3 : 0; // the head tilt: "what was that?"
      hd.rotation.set(-kk * 0.14 + Math.sin(t * 1.3) * 0.03, 0, tilt + Math.sin(t * 0.9) * 0.04);
      ears.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.z = s * (0.04 + kk * 0.95 + Math.sin(t * 2.1 + i) * 0.05); e.rotation.x = -0.12 + kk * 0.6; });
      const bl = t % 3.7 < 0.12 ? 0.15 : 1; for (const e of eyes) e.scale.y = Math.min(bl, 1 - kk * 0.7);
      if (tail) { st.wag += dt * (11 + kk * 14); tail.rotation.z = -0.45 + Math.sin(st.wag) * 0.4; }
      tag.rotation.x = Math.sin(t * 2.6) * 0.25 + kk * 0.6 * Math.sin(ba * 18); tag.rotation.z = Math.sin(t * 1.9) * 0.15;
      pawM.emissiveIntensity = 0.45 + beat(t, 4.6) * 0.6 + kk * 0.6;
      const q = t - st.shown;
      if (q < 0.42) { const pop = q < 0.08 ? (q / 0.08) * 1.2 : q < 0.14 ? 1.2 - ((q - 0.08) / 0.06) * 0.2 : q > 0.34 ? 1 - (q - 0.34) / 0.08 : 1; bub.visible = true; bub.scale.set(0.05 * uh * pop, 0.025 * uh * pop, 1); }
      else bub.visible = false;
    };
  }

  // ======================= Mythic: Event Horizon (Cosmic) =======================
  const diskTex = () => tex('eh_disk', 256, 256, (x, w, h, R) => {
    const c = w / 2, g = x.createRadialGradient(c, c, c * 0.33, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.04, 'rgba(255,250,235,1)'); g.addColorStop(0.2, 'rgba(255,214,140,0.95)'); g.addColorStop(0.45, 'rgba(255,130,40,0.7)'); g.addColorStop(0.75, 'rgba(200,50,20,0.3)'); g.addColorStop(1, 'rgba(120,20,10,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const swirl = (n, style, lw) => { for (let i = 0; i < n; i++) { const a0 = R() * TAU, r0 = c * (0.4 + R() * 0.55), len = 0.6 + R() * 1.4; x.strokeStyle = style(R()); x.lineWidth = lw * (0.5 + R()); x.beginPath(); for (let k = 0; k <= 12; k++) { const q = k / 12, a = a0 + q * len, r = r0 * (1 - q * 0.22); x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.stroke(); } };
    x.globalCompositeOperation = 'destination-out'; swirl(26, (v) => `rgba(0,0,0,${(0.25 + v * 0.4).toFixed(2)})`, 2.5);
    x.globalCompositeOperation = 'lighter'; swirl(18, (v) => `rgba(255,236,200,${(0.15 + v * 0.3).toFixed(2)})`, 1.6);
    x.globalCompositeOperation = 'source-over';
  });
  const haloTex = () => tex('eh_halo', 256, 256, (x, w) => {
    const c = w / 2, g = x.createRadialGradient(c, c, c * 0.5, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.03, 'rgba(255,252,240,1)'); g.addColorStop(0.14, 'rgba(255,200,120,0.75)'); g.addColorStop(0.45, 'rgba(255,120,50,0.3)'); g.addColorStop(1, 'rgba(160,40,20,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
  });
  function horizon(B) {
    const { F } = B, u = F.u, uh = F.u * F.mz, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
    const voidM = mat('eh_void', { basic: true, c: 0x000000 });
    const diskM = mat('eh_disk', { basic: true, c: 0xffffff, map: diskTex(), add: true, op: 1, ds: true });
    const haloM = mat('eh_halo', { basic: true, c: 0xffffff, map: haloTex(), add: true, op: 0.85, ds: true });
    const rimM = mat('eh_rim', { basic: true, c: 0xfff0d0, add: true, op: 0.9 });
    const sunM = mat('eh_sun', { basic: true, c: 0xffc860 }), coronaM = mat('eh_corona', { basic: true, c: 0xff9a30, add: true, op: 0.35 });
    const orbitM = mat('eh_orbit', { basic: true, c: 0x8a7aff, add: true, op: 0.5 }), chrome = mat('eh_chrome', { c: 0x1a1826, r: 0.12, m: 1, env: 1.3 });
    // the black hole hangs in front of the muzzle: the shot falls into it and comes out the other side
    const zc = z1 + 0.02 * uh, hr = 0.0062 * uh;
    B.put(U.sph(24, 16), voidM, 0, my, zc, 0, 0, 0, hr);
    const tip = B.group(0, my, zc, -PI / 2 - 0.45, 0, 0); // the accretion disk, tipped toward you
    const disk = B.mesh(GEO('ehDisk', () => new THREE.RingGeometry(0.34, 1, 64, 3)), diskM, 0, 0, 0, 0, 0, 0, 0.021 * uh, 0.021 * uh, 1, tip);
    const halo = B.mesh(GEO('ehHalo', () => new THREE.RingGeometry(0.5, 1, 64, 2)), haloM, 0, my, zc, 0, 0, 0, 0.0135 * uh, 0.0135 * uh, 1); // the light bent round it
    B.mesh(U.tor(0.07, 48, 6), rimM, 0, my, zc, 0, 0, 0, hr * 1.06, hr * 1.06, hr * 1.06); // the photon ring
    // a little solar system turning on the side
    const zh = z0 + run * 0.3, yh = my - 0.002 * u, sx0 = F.sx(zh, yh), xh = sx0 + 0.011 * u;
    B.put(U.cyl(10), chrome, (sx0 + xh) / 2, yh, zh, 0, 0, PI / 2, 0.0018 * u, xh - sx0, 0.0018 * u);
    const orr = B.group(xh, yh, zh); B.into = orr;
    B.put(U.sph(16, 12), sunM, 0, 0, 0, 0, 0, 0, 0.0042 * u);
    const corona = B.mesh(U.sph(16, 12), coronaM, 0, 0, 0, 0, 0, 0, 0.0062 * u, 0.0062 * u, 0.0062 * u, orr);
    const planets = [[0.0105, 0.0016, 0x9a8a7a, 1.9], [0.0155, 0.0024, 0x3a8ad8, 1.25], [0.021, 0.0034, 0xe0b070, 0.8]].map(([r, pr, c, w], i) => {
      B.into = orr; B.put(U.tor(0.025, 64, 4), orbitM, 0, 0, 0, 0, PI / 2, 0, r * u);
      const g = B.group(0, 0, 0, i * 2.1, 0, 0, orr); B.into = g;
      B.put(U.sph(14, 10), mat('eh_pl' + i, { c, r: 0.5, m: 0.1, env: 0.3, e: c, ei: 0.25 }), 0, 0, r * u, 0, 0, 0, pr * u);
      if (i === 1) B.put(U.sph(8, 6), mat('eh_moon', { c: 0xd8dae4, r: 0.6 }), 0, 0.004 * u, r * u + 0.002 * u, 0, 0, 0, 0.0009 * u);
      if (i === 2) B.put(U.tor(0.12, 32, 4), mat('eh_plring', { c: 0xf0dcb0, r: 0.5, e: 0x806040, ei: 0.4 }), 0, 0, r * u, 1.2, 0, 0.3, pr * u * 1.8, pr * u * 1.8, pr * u * 0.4);
      return [g, w, i * 2.1];
    });
    B.into = B.root;
    const st = { a: 0, p: 0 };
    return (t, dt, sa) => {
      const kk = kick(sa, 5);
      st.a += dt * (1.6 + kk * 10); disk.rotation.z = -st.a; halo.rotation.z = st.a * 0.35;
      const pul = 1 + Math.sin(t * 2.2) * 0.03 - kk * 0.18; disk.scale.set(0.021 * uh * pul, 0.021 * uh * pul, 1); // it draws in when it feeds
      rimM.opacity = clamp(0.7 + 0.2 * Math.sin(t * 5) + kk * 0.5, 0, 1); haloM.opacity = clamp(0.75 + kk * 0.5, 0, 1);
      st.p += dt * (1 + kk * 6); for (const [g, w, a0] of planets) g.rotation.x = a0 + st.p * w;
      corona.scale.setScalar(0.0062 * u * (1 + Math.sin(t * 3.1) * 0.08 + kk * 0.2));
    };
  }

  // ======================= the skins =======================
  SS.SKIN_CATS.splice(SS.SKIN_CATS.findIndex((c) => c.id === 'neon') + 1, 0,
    { id: 'cosmic', name: 'Cosmic', icon: '☄', color: '#9aa8ff', isNew: true, desc: 'Stardust, a brass star chart, a nebula and a cosmonaut who never came home. And something out there that pulls.' });
  const PUP = SS.SKIN_CATS.find((c) => c.id === 'puppy'); if (PUP) PUP.isNew = true;
  const SK = (id, name, cat, rar, o) => Object.assign({ id, name, cat, rar }, o);
  const NEB = ['255,60,200', '130,70,255', '40,210,230', '255,130,90'];
  const DEF = [
    SK('stardust', 'Stardust', 'cosmic', 'rare', {
      desc: 'A clear night on a gun: deep blue, thick with stars that twinkle, a band of the Milky Way across it and silver trim. A ringed planet turns on its chain with a moon going round. Shots leave stardust; kills burst into a ring of stars.',
      body: { tex: (x, s, R, g) => { P.soft(x, s, R, g ? '#000' : '#0a0e26', 18, g ? 'rgba(0,0,0,0)' : 'rgba(90,110,220,0.22)', g ? 'rgba(0,0,0,0)' : 'rgba(0,0,8,0.4)', 20, 60); clouds(x, s, R, ['150,170,255', '200,180,255'], 10, g ? 0.12 : 0.18, 14, 40); stars(x, s, R, 320, g, 5); },
        glow: true, r: 0.3, m: 0.2, e: 0xffffff, ei: 1.1, env: 0.6, anim: (m, t, e0) => { m.emissiveIntensity = e0 * (0.72 + 0.28 * Math.sin(t * 2.7) * Math.sin(t * 1.3 + 1)); } },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#c8ccd8'); P.lattice(x, s, 6, 4, SH.star, 'rgba(255,255,255,0.5)', 0, 4, 0.3); }, r: 0.16, m: 1, env: 1.2 },
      furn: { tex: (x, s, R) => { P.velvet(x, s, R, '#0c1030'); P.lattice(x, s, 5, 5, SH.star, 'rgba(200,210,255,0.6)', 0, 4, 0.3); }, r: 0.9, m: 0 },
      charm: 'saturn', flash: 0xd0e0ff, tracer: 0xc8d8ff, kill: 'starburst', snd: 'stardust',
      trail: { frame: 1, col: [0xffffff, 0xc8d8ff, 0xffe8b0], s: [0.03, 0.008], life: [0.5, 1], n: 8, drag: 2, spin: 3, spread: 0.2 },
      aura: [{ icon: 1, mode: 'spark', n: 6, col: [0xffffff, 0xc8d8ff], size: [0.01, 0.016], life: [0.6, 1.2], blend: 'add', a: 0.9, spin: 1 },
        { icon: SPR.planet, mode: 'orbit', n: 3, col: [0xffd8a0, 0xa0c8ff, 0xffb0d0], size: [0.016, 0.022], life: [2, 3], blend: 'normal', a: 0.95 }],
      iconFx: badge((x) => D.planet(x, '#ffe0b0', 'rgba(0,0,0,0.25)')),
    }),
    SK('starchart', 'Star Chart', 'cosmic', 'rare', {
      desc: 'An old map of the heavens: midnight blue, the constellations picked out in gold leaf, the great circles of the sky ruled across it, brass fittings and a tooled leather grip. A brass armillary sphere turns its rings round a little sun. Kills draw a new constellation in the air.',
      body: { tex: (x, s, R, g) => {
        P.base(x, s, R, g ? '#000' : '#0e1838', 900, g ? 0 : 0.08); stars(x, s, R, 140, g, 0);
        for (let i = 0; i < 3; i++) { const cx = R() * s, cy = R() * s, r = 60 + R() * 80; P.tiled(x, s, () => { x.strokeStyle = g ? 'rgba(0,0,0,0)' : 'rgba(220,180,90,0.4)'; x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); }); }
        constellations(x, s, R, 6, g ? 'rgba(255,200,90,0.45)' : 'rgba(230,190,100,0.8)', g ? '#ffe0a0' : '#ffe6b0');
      }, glow: true, r: 0.45, m: 0.15, e: 0xffd890, ei: 1, env: 0.4, anim: 'breathe' },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#c8a050'); P.filigree(x, s, R, 'rgba(90,60,20,0.45)', 1, 8); }, r: 0.25, m: 0.95, env: 1.1 },
      furn: { tex: (x, s, R) => { P.leather(x, s, R, '#3a2414'); P.filigree(x, s, R, 'rgba(220,180,90,0.55)', 1, 8); }, r: 0.7, m: 0 },
      charm: 'astrolabe', flash: 0xffe0a0, tracer: 0xffd890, kill: 'constellation', snd: 'starchart',
      aura: [{ icon: 14, mode: 'blink', n: 5, col: [0xffe0a0, 0xffffff], size: [0.01, 0.016], life: [1.4, 2.4], blend: 'add', a: 0.9 }],
      iconFx: badge((x) => D.astro(x, '#e8c070')),
    }),
    SK('nebula', 'Nebula', 'cosmic', 'epic', {
      desc: 'A star nursery: clouds of magenta, violet and teal gas glowing and drifting slowly across the gun, new stars burning inside them, black chrome and a violet grip. A crescent moon glows on its chain, a star swinging under its horn. Shots leave a trail of glowing gas; kills bloom into a nebula.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, g ? '#000' : '#07040e', 800, g ? 0 : 0.05); clouds(x, s, R, NEB, 26, g ? 0.5 : 0.36); stars(x, s, R, 220, g, 4); },
        glow: true, r: 0.3, m: 0.2, e: 0xffffff, ei: 1.15, env: 0.5, anim: 'flow' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#1c1826'), r: 0.12, m: 1, env: 1.3 },
      furn: { tex: (x, s, R) => { P.velvet(x, s, R, '#2a0c40'); stars(x, s, R, 80, false, 0); }, r: 0.85, m: 0 },
      charm: 'crescent', flash: () => pick([0xff40c0, 0x40e0e8, 0xa060ff]), tracer: () => pick([0xff60d0, 0x60e8f0, 0xb080ff]), kill: 'nebula', snd: 'nebula', gap: 110,
      trail: [{ frame: 7, col: [0xff40c0, 0x8040ff, 0x40e0e8], s: [0.05, 0.14], life: [0.6, 1.1], n: 5, add: true, a: 0.35, drag: 1.2 }, { frame: 1, col: [0xffffff, 0xffc0f0], s: [0.025, 0.008], life: [0.5, 0.9], n: 5, drag: 2, spin: 3 }],
      aura: [{ icon: 7, mode: 'rise', n: 6, col: [0xff40c0, 0x8040ff, 0x40e0e8], size: [0.03, 0.05], life: [1.6, 2.6], blend: 'add', a: 0.35, speed: 0.02 },
        { icon: 14, mode: 'orbit', n: 4, col: [0xffffff, 0xffc0f0], size: [0.01, 0.014], life: [1.6, 2.4], blend: 'add', a: 0.9, spin: 1 }],
      iconFx: badge((x) => D.moon(x, '#d8c8ff')),
    }),
    SK('cosmonaut', 'Lost Cosmonaut', 'cosmic', 'legendary', {
      desc: 'A spacesuit that came home without anyone in it: white quilted panels, orange mission stripes, gold visor foil, frost in the seams and status lights still blinking. His helmet hangs off the gun, and every few seconds the gold visor clears on what is left of him. Shots crackle over the radio; kills float away in zero gravity.',
      body: { tex: (x, s, R, g) => {
        P.base(x, s, R, g ? '#000' : '#e6e4de', 1400, g ? 0 : 0.07);
        if (!g) {
          x.strokeStyle = 'rgba(110,108,100,0.4)'; x.lineWidth = 1.4;
          for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 32 + 16); x.lineTo(s, i * 32 + 16); x.stroke(); }
          for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const X = i * 64 + (j % 2) * 32; x.beginPath(); x.moveTo(X, j * 32 + 16); x.lineTo(X, j * 32 + 48); x.stroke(); }
          x.fillStyle = '#e2541a'; x.fillRect(0, 100, s, 16); x.fillStyle = '#1c2028'; x.fillRect(0, 116, s, 4); x.fillRect(0, 96, s, 2);
          P.tiled(x, s, () => { for (const [X, Y] of [[64, 196], [196, 44]]) { x.fillStyle = '#1a2240'; x.beginPath(); x.arc(X, Y, 17, 0, TAU); x.fill(); x.strokeStyle = '#d8a840'; x.lineWidth = 2.5; x.stroke(); SH.star(x, X, Y - 2, 8, 0, '#f2f0ea'); x.strokeStyle = '#e2541a'; x.lineWidth = 2; x.beginPath(); x.ellipse(X, Y, 13, 4.5, -0.4, 0, TAU); x.stroke(); } });
        }
        P.frost(x, s, R, g ? 'rgba(0,0,0,0)' : 'rgba(200,225,255,0.35)', 3);
        P.scatter(x, s, R, 10, 2.2, 3, SH.dot, (c) => (c < 0.5 ? (g ? '#40ff60' : '#30c050') : (g ? '#ff3020' : '#c02818')), false);
      }, glow: true, r: 0.55, m: 0.05, e: 0xffffff, ei: 1.3, env: 0.35, anim: (m, t, e0) => { m.emissiveIntensity = e0 * ((t * 0.9) % 1 < 0.55 ? 1 : 0.15); } },
      parts: { tex: (x, s, R) => { P.fill(x, s, '#d8a840'); P.scratches(x, s, R, 'rgba(255,240,200,0.55)', 70); P.scratches(x, s, R, 'rgba(90,60,10,0.35)', 40); P.noise(x, s, R, 900, 0.12); }, r: 0.16, m: 1, env: 1.4 },
      furn: { tex: (x, s, R) => P.cord(x, s, R, '#3a3c40', '#22242a', 8), r: 0.85, m: 0 },
      charm: 'helmet', flash: 0xfff0e0, tracer: 0xffffff, kill: 'zerog', snd: 'cosmonaut', gap: 140,
      trail: { frame: 10, col: [0xe8e6e0, 0xe2541a, 0xd8a840], s: [0.016, 0.016], life: [0.9, 1.5], n: 6, add: false, drag: 0.3, spin: 2, a: 1, spread: 0.15 },
      aura: [{ icon: 10, mode: 'rise', n: 6, col: [0xe8e6e0, 0xe2541a, 0xd8a840], size: [0.005, 0.009], life: [2, 3], blend: 'normal', a: 1, speed: 0.015, spin: 1 },
        { icon: 1, mode: 'spark', n: 3, col: [0xffffff, 0xc8e0ff], size: [0.01, 0.016], life: [0.6, 1.2], blend: 'add', a: 0.8, spin: 1 }],
      iconFx: badge((x) => D.helmet(x, '#f2f0ea', '#c89a30')),
    }),
  ];

  // ======================= kill effects =======================
  Object.assign(KILL, {
    starburst(F, p) {
      F.glow(p, 0xc8d8ff, 1.6, 0.4);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; F.emit(true, p, new V3(Math.cos(a) * 2.2, rnd(-0.2, 0.4), Math.sin(a) * 2.2), { life: rnd(0.8, 1.1), s0: 0.11, s1: 0.03, frame: 14, col: pick([0xffffff, 0xc8d8ff, 0xffe8b0]), drag: 2, a: 1, spin: rnd(-4, 4) }); }
      for (let i = 0; i < 16; i++) F.emit(true, p, rdir(rnd(0.6, 2.4)).add(up(0.5)), { life: rnd(0.8, 1.6), s0: rnd(0.05, 0.09), s1: 0.01, frame: 1, col: pick([0xffffff, 0xa8c0ff]), drag: 1.2, spin: rnd(-3, 3) });
      for (let i = 0; i < 3; i++) F.emit(false, p, rdir(rnd(0.4, 0.8)).add(up(0.8)), { life: rnd(1.6, 2.2), s0: 0.16, s1: 0.2, frame: SPR.planet, col: pick([0xffd8a0, 0xa0c8ff, 0xffb0d0]), drag: 1.4, grav: -0.2, rot: rnd(-0.4, 0.4), fadeIn: 0.15 });
    },
    constellation(F, p) { // stars come out one by one, joined up into a new constellation
      F.glow(p, 0xffd890, 1.2, 0.4);
      const pts = [], q = new V3(p.x + rnd(-0.4, 0.4), p.y + rnd(0.1, 0.5), p.z + rnd(-0.4, 0.4));
      for (let i = 0; i < 6; i++) { pts.push(q.clone()); q.add(new V3(rnd(-0.35, 0.35), rnd(-0.25, 0.3), rnd(-0.35, 0.35))); }
      pts.forEach((a, i) => {
        F.emit(true, a, up(0.05), { life: 1.8, s0: 0.14, s1: 0.1, frame: 14, col: 0xffe6a8, drag: 1, a: 1, rot: 0, fadeIn: 0.05 + i * 0.07 });
        F.emit(true, a, up(0.05), { life: 1.8, s0: 0.3, s1: 0.2, frame: 8, col: 0xffc860, drag: 1, a: 0.6, rot: 0, fadeIn: 0.05 + i * 0.07 });
        const b = pts[i + 1]; if (!b) return;
        for (let j = 1; j < 6; j++) F.emit(true, new V3().lerpVectors(a, b, j / 6), up(0.05), { life: 1.7, s0: 0.035, s1: 0.025, frame: 8, col: 0xffe0a0, drag: 1, a: 0.9, rot: 0, fadeIn: 0.08 + i * 0.07 + j * 0.012 });
      });
      for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(0.8, 1.8)), { life: rnd(0.6, 1), s0: 0.05, s1: 0.01, frame: 1, col: 0xffd890, drag: 1.5 });
    },
    nebula(F, p) {
      F.glow(p, 0xd060ff, 2, 0.5);
      for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(0.4, 1.2)).add(up(0.3)), { life: rnd(1.4, 2.2), s0: 0.3, s1: rnd(0.8, 1.2), frame: 7, col: pick([0xff40c0, 0x8040ff, 0x30d8e0, 0xff8a60]), drag: 1.2, a: 0.55, spin: rnd(-0.6, 0.6) });
      for (let i = 0; i < 22; i++) F.emit(true, p, rdir(rnd(0.5, 2.2)), { life: rnd(1, 1.8), s0: rnd(0.03, 0.06), s1: 0.01, frame: 1, col: pick([0xffffff, 0xffc0f0, 0xb0f0ff]), drag: 1.2, spin: rnd(-3, 3) });
      F.emit(true, p, V0, { life: 1.2, s0: 0.5, s1: 0.1, frame: 8, col: 0xffffff, a: 0.9, rot: 0 });
    },
    zerog(F, p) { // no gravity: what is left floats up and turns over, slowly, and keeps going
      F.glow(p, 0xfff0e0, 1, 0.3);
      for (let i = 0; i < 14; i++) F.emit(false, p, rdir(rnd(0.3, 0.9)).add(up(0.35)), { life: rnd(2, 2.8), s0: rnd(0.04, 0.08), frame: 10, col: pick([0xe8e6e0, 0xe2541a, 0xd8a840, 0x8a8c92]), drag: 0.15, spin: rnd(-2.5, 2.5) });
      F.emit(false, p, new V3(rnd(-0.2, 0.2), 0.45, rnd(-0.2, 0.2)), { life: 2.6, s0: 0.22, s1: 0.24, frame: SPR.helmet, col: 0xffffff, drag: 0.1, spin: rnd(-1, 1) });
      for (let i = 0; i < 6; i++) F.emit(false, p, rdir(rnd(0.2, 0.5)), { life: rnd(1.6, 2.4), s0: 0.12, s1: 0.4, frame: 7, col: 0xd8e8ff, drag: 0.8, a: 0.35 });
      for (let i = 0; i < 8; i++) F.emit(true, p, rdir(rnd(0.5, 1.2)), { life: rnd(1, 1.6), s0: 0.05, s1: 0.01, frame: 1, col: 0xffffff, drag: 0.5 });
    },
  });
  const fxBark = (F, p) => { // WOOF! and the goodest boy, paw prints running round, hearts and bones
    F.glow(p, 0xffb0d8, 2, 0.45);
    F.emit(false, new V3(p.x, p.y + 0.35, p.z), up(0.8), { life: 1.2, s0: 0.42, s1: 0.62, frame: SPR.woof, col: 0xffe0ee, drag: 1.6, rot: rnd(-0.2, 0.2), fadeIn: 0.05 });
    F.emit(false, p, up(1.1), { life: 1.7, s0: 0.26, s1: 0.4, frame: S2.pup, col: 0xf0d0a0, drag: 1.2, rot: 0, fadeIn: 0.12 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU * 1.5, r = 0.35 + i * 0.025; F.emit(false, new V3(p.x + Math.cos(a) * r, p.y - 0.85 + i * 0.03, p.z + Math.sin(a) * r), new V3(-Math.sin(a) * 0.4, 0.35, Math.cos(a) * 0.4), { life: 1 + i * 0.05, s0: 0.12, s1: 0.1, frame: 9, col: pick([0xffb0d8, 0xd8964c]), drag: 1.5, rot: -a, fadeIn: 0.05 + i * 0.03 }); }
    for (let i = 0; i < 14; i++) F.emit(true, p, rdir(rnd(1.2, 2.6)).add(up(1)), { life: rnd(1.1, 1.7), s0: 0.11, s1: 0.16, frame: 0, col: pick([0xff7ab8, 0xffb0d8, 0x9ad4ff]), drag: 1.6, grav: -0.3, rot: rnd(-0.3, 0.3) });
    for (let i = 0; i < 7; i++) F.emit(false, p, rdir(rnd(1.4, 2.8)).add(up(1.5)), { life: rnd(0.9, 1.4), s0: 0.09, frame: S2.bone, col: 0xf4ecd8, grav: 6, drag: 0.5, spin: rnd(-8, 8) });
    for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(1, 2.2)), { life: rnd(0.6, 1), s0: 0.06, s1: 0.01, frame: 1, col: 0xffffff, drag: 1.5 });
  };
  const fxHorizon = (F, p) => { // everything round it spirals in, the hole closes, and then the flash
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU, r = rnd(0.8, 1.2), y = rnd(-0.25, 0.25), c = Math.cos(a), s = Math.sin(a);
      F.emit(true, new V3(p.x + c * r, p.y + y, p.z + s * r), new V3(-c * r * 1.7 - s * 1.3, -y * 1.7, -s * r * 1.7 + c * 1.3), { life: 0.55, s0: 0.09, s1: 0.02, frame: 8, col: pick([0xffd8a0, 0xff9a40, 0xa080ff, 0xffffff]), drag: 0.4, a: 1 });
    }
    F.emit(false, p, V0, { life: 0.9, s0: 0.55, s1: 0.05, frame: 8, col: 0x000000, a: 1, rot: 0, fadeIn: 0.05 });
    F.emit(true, p, V0, { life: 1.2, s0: 0.2, s1: 2.2, frame: 8, col: 0xe0d0ff, a: 1, rot: 0, fadeIn: 0.5 });
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; F.emit(true, p, new V3(Math.cos(a) * 3.2, rnd(-0.15, 0.15), Math.sin(a) * 3.2), { life: 1.2, s0: 0.1, s1: 0.04, frame: 14, col: pick([0xffe8c0, 0xc0a0ff, 0xffffff]), drag: 1.8, a: 1, fadeIn: 0.5, spin: rnd(-4, 4) }); }
  };

  // ======================= sounds =======================
  const bark = (a, t0, o, v = 0.13, f = 620) => a.vox(t0, 0.12, v, o, { f0: f, curve: [[0.22, f * 1.28], [1, f * 0.74]], form: [[880, 1550, 3000], [680, 1300, 2800]], breath: 0.28, rough: 0.5, drive: 3, atk: 0.005, rel: 0.05, bright: 4800, chest: 0.12 });
  const tags = (a, t0, o, n = 4) => { for (let i = 0; i < n; i++) a.clink(t0 + i * 0.05, 0.05, o, rnd(4600, 5600), 0.1, [1, 2.7]); };
  const quindar = (a, t0, o, f = 2525, v = 0.03) => osc(a, t0, f, 0.22, v, o, { atk: 0.004 }); // the beep at the end of a transmission
  const breath = (a, t0, o, v = 0.05) => { a.burst(t0, 0.8, v, o, { type: 'bandpass', f0: 500, f1: 900, q: 1.4, atk: 0.45 }); a.burst(t0 + 0.85, 0.9, v * 0.9, o, { type: 'bandpass', f0: 900, f1: 450, q: 1.4, atk: 0.08 }); };
  const SOUNDS = {
    barksalot: {
      fire(a, o) { bark(a, 0, o, 0.12, rnd(560, 680)); },
      kill(a, o) { bark(a, 0, o, 0.14, 640); bark(a, 0.17, o, 0.14, 700); P2.squeak(a, 0.38, o, 0.05, 1500); tags(a, 0.05, o); [1568, 1975.5, 2349, 3136].forEach((f, i) => a.tine(f, now(a, 0.5 + i * 0.06), 0.035, o, 0.8)); },
      equip(a, o) { // a little whine, a howl, two barks and the tag
        a.vox(0, 0.4, 0.05, o, { f0: 900, curve: [[0.5, 1150], [1, 820]], form: [[900, 1700, 3100]], breath: 0.4, atk: 0.04, rel: 0.12, bright: 5200, chest: 0.03, vib: [7, 0.03] });
        a.vox(0.5, 0.9, 0.08, o, { f0: 520, curve: [[0.3, 780], [0.75, 740], [1, 560]], form: [[650, 1050, 2600], [480, 850, 2400], [420, 780, 2300]], breath: 0.22, atk: 0.08, rel: 0.25, bright: 3800, vib: [5.5, 0.025], chest: 0.12 });
        bark(a, 1.55, o, 0.13, 620); bark(a, 1.75, o, 0.13, 690); tags(a, 1.95, o);
      },
    },
    horizon: {
      fire(a, o) { a.sub(0, 95, 32, 0.24, 0.16, o, { drive: 6 }); a.whoosh(0, 0.2, 0.05, o, 2600, 280, 1); osc(a, 0, 1900, 0.12, 0.012, o, { to: 180 }); },
      kill(a, o) {
        a.whoosh(0, 0.62, 0.08, o, 220, 3200, 1.2); osc(a, 0, 70, 0.62, 0.05, o, { type: 'sawtooth', to: 620, glide: 0.6, lp: 1800 }); // sucked in…
        a.sub(0.62, 72, 24, 1.4, 0.26, o, { drive: 14 }); a.burst(0.62, 1.3, 0.12, o, { color: 'brown', type: 'lowpass', f0: 1400, f1: 180, q: 0.7, atk: 0.005 }); // …and out
        [2093, 2637, 3136, 4186].forEach((f, i) => a.tine(f, now(a, 0.7 + i * 0.07), 0.025, o, 1));
      },
      equip(a, o) { a.padNotes([55, 82.4, 110, 164.8], 0, 2.2, 0.05, o, 900); osc(a, 0, 40, 1.8, 0.05, o, { type: 'sawtooth', to: 160, glide: 1.7, lp: 700 }); a.whoosh(0.3, 1.5, 0.05, o, 300, 2600, 0.8); a.sub(1.85, 60, 30, 0.6, 0.2, o, { drive: 8 }); },
    },
  };
  Object.assign(SND, {
    stardust: {
      fire(a, o) { osc(a, 0, pick([2093, 2349, 2637, 3136]), 0.18, 0.02, o, { atk: 0.002 }); osc(a, 0, 3200, 0.08, 0.008, o, { to: 1200 }); }, // a twinkle
      kill(a, o) { a.whoosh(0, 0.5, 0.06, o, 3200, 600, 1.4); [1568, 2093, 2637, 3136, 4186].forEach((f, i) => a.tine(f, now(a, 0.12 + i * 0.06), 0.045, o, 1)); }, // a shooting star, and the stars ring
      equip(a, o) { for (let i = 0; i < 10; i++) a.tine(1046.5 * Math.pow(2, i / 7), now(a, i * 0.07), 0.035, o, 0.9); a.padNotes([261.6, 329.6, 392, 523.3], 0.6, 1.5, 0.035, o, 3000); },
    },
    starchart: {
      fire(a, o) { a.clack(0, 0.08, o, 3800); a.tine(pick([1046.5, 1318.5, 1568]), now(a, 0.01), 0.025, o, 0.5); }, // a tick of the clockwork, a chime
      kill(a, o) { for (let i = 0; i < 6; i++) a.clack(i * 0.08 * Math.pow(0.85, i), 0.1, o, 3600); for (const f of [523.3, 659.3, 784]) a.clink(0.4, 0.12, o, f, 1.4, [1, 2.0, 2.76, 5.4]); },
      equip(a, o) { for (let i = 0; i < 14; i++) a.clack(i * 0.04, rnd(0.08, 0.12), o, rnd(3000, 3800)); [784, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => a.tine(f, now(a, 0.65 + i * 0.12), 0.045, o, 1)); },
    },
    nebula: {
      fire(a, o) { a.burst(0, 0.18, 0.05, o, { type: 'bandpass', f0: 1200, f1: 4000, q: 3, atk: 0.01 }); osc(a, 0, pick([659.3, 784, 987.8]), 0.25, 0.012, o, { atk: 0.02, vib: [6, 0.01] }); },
      kill(a, o) { a.padNotes([220, 277.2, 329.6, 415.3], 0, 1.8, 0.06, o, 2400); a.burst(0, 1.4, 0.05, o, { type: 'highpass', f0: 5000, q: 0.6, atk: 0.3 }); osc(a, 0, 880, 1.2, 0.015, o, { curve: [[0.5, 1320], [1, 1100]], atk: 0.2, vib: [5, 0.02] }); },
      equip(a, o) { a.whoosh(0, 1.2, 0.05, o, 400, 3000, 0.9); a.padNotes([174.6, 220, 261.6, 329.6], 0.3, 1.9, 0.05, o, 2200); a.burst(0.3, 1.6, 0.03, o, { type: 'highpass', f0: 6000, q: 0.6, atk: 0.4 }); },
    },
    cosmonaut: {
      fire(a, o) { a.burst(0, 0.03, 0.06, o, { type: 'highpass', f0: 2500, q: 0.7, atk: 0.001 }); quindar(a, 0.02, o, 2525, 0.02); }, // a radio click and a beep
      kill(a, o) { a.burst(0, 0.5, 0.07, o, { type: 'bandpass', f0: 1800, q: 0.8, atk: 0.005 }); quindar(a, 0.55, o, 2525); quindar(a, 0.85, o, 2475); breath(a, 1.15, o, 0.04); }, // static, beep beep, and somebody still breathing
      equip(a, o) { a.burst(0, 0.5, 0.07, o, { type: 'highpass', f0: 3000, f1: 6000, q: 0.6, atk: 0.01 }); breath(a, 0.5, o, 0.05); quindar(a, 0.3, o); a.burst(2.1, 0.25, 0.05, o, { type: 'bandpass', f0: 1800, q: 0.8, atk: 0.005 }); },
    },
  });
  // loudness against the other skins, [fire, kill, equip] (measured like js/skins.js: the loudest quarter second, a shot 80 ms, against the middle of the others)
  const LOUD = { barksalot: [0.23, 0.67, 0.71], horizon: [0.3, 0.27, 0.62] };
  Object.assign(NORM, { stardust: [3.26, 1.56, 1.95], starchart: [1.7, 1.37, 1.92], nebula: [4.68, 1.6, 1.86], cosmonaut: [3.1, 9.65, 9.21] });

  for (const sk of DEF) { SS.WSKINS.push(sk); SS.WSKIN[sk.id] = sk; }
  // ---- the two Mythics ----
  MY.add({ id: 'barksalot', name: 'Sir Barksalot', cat: 'puppy', gap: 140,
    desc: 'A beagle puppy has moved onto the end of the gun and every shot is a bark: its jaw snaps open, its ears fly up, its eyes squeeze shut and a WOOF! pops out. Between shots it pants with its tongue out, blinks, tilts its head at you and never stops wagging its tail. A red collar with a gold bone tag, a glowing paw print on the side. Kills are the goodest boy.',
    body: { tex: (x, s, R, g) => { P2.fur(x, s, R, '#d8964c', '#ffdca0', '#8a5020', 2600, 0.6); P.scatter(x, s, R, 4, 22, 32, P2.T.spot, '#f8efe0', false); if (g) P.fill(x, s, '#000'); P.scatter(x, s, R, 9, 10, 14, SH.paw, g ? '#ff6aa8' : '#ff9ac8', true); P.scatter(x, s, R, 6, 6, 9, SH.heart, g ? '#ff4a90' : '#ff7ab0', true); },
      glow: true, r: 0.8, m: 0.02, e: 0xffffff, ei: 0.85, env: 0.25, anim: 'beat' },
    parts: { tex: (x, s, R) => P.brushed(x, s, R, '#f2c454'), r: 0.2, m: 1, env: 1.2 },
    furn: { tex: (x, s, R) => gingham(x, s, R, 'rgba(214,40,60,0.5)'), r: 0.9, m: 0 },
    flash: () => pick([0xffa0d0, 0xfff0e0]), tracer: () => pick([0xffa0d0, 0xa0d8ff]),
    trail: [{ frame: 9, col: [0xffb0d8, 0xd8964c, 0xffffff], s: [0.05, 0.045], life: [0.9, 1.5], n: 6, add: false, drag: 2, a: 0.95, spread: 0.12, grav: -0.15 }, { frame: 0, col: [0xff7ab8, 0xffb0d8], s: [0.035, 0.05], life: [0.6, 1], n: 3, drag: 2, v: [0, 0.4, 0], spread: 0.2 }],
    aura: [{ icon: 0, mode: 'rise', n: 5, col: [0xff8ac0, 0xffb0d8], size: [0.012, 0.018], life: [1.6, 2.4], blend: 'add', a: 0.9 }, { icon: 9, mode: 'orbit', n: 4, col: [0xd8964c, 0xffb0d8], size: [0.014, 0.02], life: [1.6, 2.4], blend: 'normal', a: 0.95 },
      { icon: 1, mode: 'spark', n: 4, col: [0xffffff], size: [0.012, 0.018], life: [0.8, 1.2], blend: 'add', a: 0.8, spin: 1 }],
    iconFx: mBadge((x) => P2.D.pup(x, '#e8b070', '#1a0a0a')),
  }, barksalot, fxBark, SOUNDS.barksalot, LOUD.barksalot);
  MY.add({ id: 'horizon', name: 'Event Horizon', cat: 'cosmic',
    desc: 'A black hole hangs in front of the muzzle, so black it looks cut out of the world, an accretion disk of white-hot gas spinning round it and the light of the far side bent into a ring. Every shot falls into it, and the disk draws in and spins faster. A little solar system turns on the side, and the steel is a grid of space-time sinking into a well. Kills are pulled in, and then the flash.',
    body: { tex: (x, s, R, g) => {
      P.base(x, s, R, g ? '#000' : '#06050c', 900, g ? 0 : 0.06); well(x, s, g ? '#7a4aff' : 'rgba(130,90,255,0.5)', 12, 1.1); stars(x, s, R, 240, g, 3);
      P.tiled(x, s, () => { const m = s / 2, gr = x.createRadialGradient(m, m, 4, m, m, 18); gr.addColorStop(0, g ? '#000' : '#000'); gr.addColorStop(0.35, g ? 'rgba(255,170,80,1)' : 'rgba(255,170,80,0.8)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = gr; x.beginPath(); x.arc(m, m, 18, 0, TAU); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(m, m, 5, 0, TAU); x.fill(); });
    }, glow: true, r: 0.25, m: 0.4, e: 0xffffff, ei: 1.1, env: 0.7, anim: (m, t, e0) => { m.emissiveIntensity = e0 * (0.8 + 0.2 * Math.sin(t * 1.6)); } },
    parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#1e1a2c'); P.scratches(x, s, R, 'rgba(160,130,255,0.18)', 30); }, r: 0.12, m: 1, env: 1.3 },
    furn: { tex: (x, s, R) => { P.base(x, s, R, '#05040a', 600, 0.05); clouds(x, s, R, NEB, 10, 0.25); stars(x, s, R, 90, false, 0); }, r: 0.8, m: 0 },
    flash: () => pick([0xffd8a0, 0xc0a0ff]), tracer: () => pick([0xffc880, 0xb090ff]),
    trail: [{ frame: 8, col: [0xffd8a0, 0xff9a40, 0xa080ff], s: [0.03, 0.006], life: [0.4, 0.8], n: 9, per: 1.6, spread: 0.12, drag: 2.5 }, { frame: 1, col: [0xffffff, 0xd0c0ff], s: [0.025, 0.006], life: [0.6, 1], n: 4, drag: 2, spin: 3 }],
    aura: [{ icon: 8, mode: 'inward', n: 10, col: [0xffd8a0, 0xff9a40, 0xa080ff], size: [0.006, 0.012], life: [0.9, 1.4], blend: 'add', a: 0.9 },
      { icon: 1, mode: 'spark', n: 4, col: [0xffffff, 0xd0c0ff], size: [0.01, 0.016], life: [0.6, 1.2], blend: 'add', a: 0.85, spin: 1 }],
    iconFx: mBadge((x) => { x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, 11, 0, TAU); x.fill(); x.strokeStyle = '#ffd08a'; x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, 26, 7, -0.2, 0, TAU); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 13, 0, TAU); x.stroke(); }),
  }, horizon, fxHorizon, SOUNDS.horizon, LOUD.horizon);
  SS.SkinPack3 = { ids: DEF.map((d) => d.id).concat(['barksalot', 'horizon']) };
})(window.SS);
