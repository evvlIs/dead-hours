// DEAD HOURS — weapon skins. 36 finishes in nine collections (Gothic, Sinister, Cute, Spectral, Neon, Toxic, Frostbite, Infernal, Midway). Each one has
// its own painted textures (some glow, some move), a charm that swings off the gun, an aura of little sprites around it,
// its own muzzle-flash and tracer colour, a kill effect, and three sounds: a layer on every shot, a sting on every kill
// and a flourish when you put it on. Skins come out of chests in the Shop (1000 ¢: one skin from that collection you do
// not own yet, Rare, Epic or Legendary) and are put on in the Wardrobe, on every weapon at once or weapon by weapon.
// The wonder weapons keep their own look.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, NOOP = () => {};
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const mul32 = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const G = (k, fn) => SS.geo('wsk_' + k, fn);
  const TC = new THREE.Color(), TQ = new THREE.Quaternion(), TP = new V3(), TS3 = new V3(), TU = new V3(), V2 = new THREE.Vector2(), V0 = new V3(), UPV = new V3(0, 0.35, 0);
  const rdir = (s = 1) => { const v = new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); if (v.lengthSq() < 1e-4) v.set(0, 1, 0); return v.normalize().multiplyScalar(s); };
  const ATTR = [['position', 3], ['size', 1], ['alpha', 1], ['frame', 1], ['rot', 1], ['tint', 3]];

  // ======================= rarity and collections =======================
  SS.SKIN_RARITY = {
    rare: { id: 'rare', name: 'Rare', color: 0x4a9cff, css: '#4a9cff', w: 70 },
    epic: { id: 'epic', name: 'Epic', color: 0xb45aff, css: '#b45aff', w: 24 },
    legendary: { id: 'legendary', name: 'Legendary', color: 0xffb02a, css: '#ffb02a', w: 6 },
  };
  SS.SKIN_CATS = [
    { id: 'gothic', name: 'Gothic', icon: '✝', color: '#a58ad0', desc: 'Black velvet, widow lace, rosaries and stained glass.' },
    { id: 'sinister', name: 'Sinister', icon: '☠', color: '#e0262d', desc: 'Bad omens, a butcher, eyes that follow you and a soul-eater.' },
    { id: 'cute', name: 'Cute', icon: '♥', color: '#ff8ac8', desc: 'Bubblegum, macarons, kitties and love hearts. Still deadly.' },
    { id: 'spectral', name: 'Spectral', icon: '☾', color: '#8fdcff', desc: 'Cold wraith steel, séance candles, ectoplasm and a banshee.' },
    { id: 'neon', name: 'Neon', icon: '◆', color: '#ff48d8', desc: 'Synthwave grids, arcade pixels, live circuits and a glitch.' },
    { id: 'toxic', name: 'Toxic', icon: '☢', color: '#8aff3a', desc: 'Hazard stripes, sewer sludge, biohazards and a meltdown.' },
    { id: 'frost', name: 'Frostbite', icon: '❄', color: '#9ad8ff', desc: 'Frost ferns, a snowfall, glacier ice and the coldest thing there is.' },
    { id: 'infernal', name: 'Infernal', icon: '♆', color: '#ff7a20', desc: 'Live embers, brimstone, runes from a devil\'s forge and molten lava.' },
    { id: 'carnival', name: 'Midway', icon: '★', color: '#ffd040', desc: 'Circus stripes, old tickets, a funhouse and a grinning jester.' },
  ];
  SS.SKIN_PRICE = 1000;

  // ======================= texture painting =======================
  // Every texture is one 256 px tile that repeats without seams (shapes near an edge are drawn again on the other side).
  // A painter gets a seeded random source, so the colour map and the glow map of one surface put things in the same places.
  const SH = { // small shapes: (ctx, x, y, size, angle, fill, ...)
    dot(x, X, Y, r, a, f) { x.fillStyle = f; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); },
    cross(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.fillRect(-r * 0.15, -r, r * 0.3, r * 2); x.fillRect(-r * 0.6, -r * 0.58, r * 1.2, r * 0.3); x.restore(); },
    heart(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.scale(r / 10, r / 10); x.fillStyle = f; x.beginPath(); x.moveTo(0, 9); x.bezierCurveTo(-15, -1, -8, -13, 0, -5); x.bezierCurveTo(8, -13, 15, -1, 0, 9); x.fill(); x.restore(); },
    star(x, X, Y, r, a, f, k = 5, inner = 0.45) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); for (let i = 0; i < k * 2; i++) { const rr = i % 2 ? r * inner : r, an = (i / (k * 2)) * TAU - PI / 2; x.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } x.closePath(); x.fill(); x.restore(); },
    diamond(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); x.moveTo(0, -r); x.lineTo(r * 0.62, 0); x.lineTo(0, r); x.lineTo(-r * 0.62, 0); x.closePath(); x.fill(); x.restore(); },
    petal(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); x.moveTo(0, -r); x.quadraticCurveTo(r * 0.8, -r * 0.2, 0, r); x.quadraticCurveTo(-r * 0.8, -r * 0.2, 0, -r); x.fill(); x.restore(); },
    drop(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); x.moveTo(0, -r); x.bezierCurveTo(r * 0.2, -r * 0.4, r * 0.75, 0, r * 0.62, r * 0.4); x.arc(0, r * 0.35, r * 0.62, 0.08, PI - 0.08); x.bezierCurveTo(-r * 0.75, 0, -r * 0.2, -r * 0.4, 0, -r); x.fill(); x.restore(); },
    paw(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); x.ellipse(0, r * 0.28, r * 0.46, r * 0.38, 0, 0, TAU); x.fill(); for (const [tx, ty, ta] of [[-0.56, -0.18, -0.4], [-0.2, -0.55, -0.1], [0.2, -0.55, 0.1], [0.56, -0.18, 0.4]]) { x.beginPath(); x.ellipse(tx * r, ty * r, r * 0.17, r * 0.23, ta, 0, TAU); x.fill(); } x.restore(); },
    skull(x, X, Y, r, a, f, hole = 'rgba(0,0,0,0.9)') {
      x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); x.arc(0, -r * 0.15, r * 0.72, 0, TAU); x.fill(); x.fillRect(-r * 0.42, r * 0.3, r * 0.84, r * 0.45);
      x.fillStyle = hole; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * 0.3, -r * 0.1, r * 0.2, r * 0.24, 0, 0, TAU); x.fill(); }
      x.beginPath(); x.moveTo(0, r * 0.12); x.lineTo(-r * 0.09, r * 0.3); x.lineTo(r * 0.09, r * 0.3); x.fill(); for (let i = -1; i <= 1; i++) x.fillRect(i * r * 0.2 - r * 0.03, r * 0.42, r * 0.06, r * 0.33); x.restore();
    },
    eye(x, X, Y, r, a, f, iris = '#d0a020') { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * 0.95, r, 0); x.quadraticCurveTo(0, r * 0.95, -r, 0); x.fill(); x.fillStyle = iris; x.beginPath(); x.arc(0, 0, r * 0.4, 0, TAU); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.ellipse(0, 0, r * 0.12, r * 0.3, 0, 0, TAU); x.fill(); x.restore(); },
    trefoil(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; for (let k = 0; k < 3; k++) { const a0 = -PI / 2 + k * TAU / 3 - PI / 6, a1 = a0 + PI / 3; x.beginPath(); x.arc(0, 0, r, a0, a1); x.arc(0, 0, r * 0.3, a1, a0, true); x.closePath(); x.fill(); } x.beginPath(); x.arc(0, 0, r * 0.18, 0, TAU); x.fill(); x.restore(); },
    biohaz(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.strokeStyle = f; x.lineWidth = r * 0.15; for (let k = 0; k < 3; k++) { const an = -PI / 2 + k * TAU / 3; x.beginPath(); x.arc(Math.cos(an) * r * 0.42, Math.sin(an) * r * 0.42, r * 0.45, 0, TAU); x.stroke(); } x.beginPath(); x.arc(0, 0, r * 0.3, 0, TAU); x.stroke(); x.restore(); },
    sigil(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.strokeStyle = f; x.lineWidth = Math.max(1, r * 0.09); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.beginPath(); for (let i = 0; i <= 5; i++) { const an = -PI / 2 + (i * 2 * TAU) / 5; x.lineTo(Math.cos(an) * r * 0.92, Math.sin(an) * r * 0.92); } x.stroke(); x.restore(); },
    moon(x, X, Y, r, a, f) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); x.arc(0, 0, r, 0.895, 5.388); x.arc(r * 0.45, 0, r * 0.8, 4.93, 1.35, true); x.closePath(); x.fill(); x.restore(); },
    bat(x, X, Y, r, a, f) {
      x.save(); x.translate(X, Y); x.rotate(a); x.scale(r / 10, r / 10); x.fillStyle = f; x.beginPath();
      x.moveTo(0, -3); x.lineTo(1.5, -5.5); x.lineTo(2.2, -2.5); x.quadraticCurveTo(6, -6, 10, -4); x.quadraticCurveTo(8, -1, 9, 2); x.quadraticCurveTo(6, 0, 5, 3); x.quadraticCurveTo(3, 1, 1.5, 4); x.lineTo(0, 3);
      x.lineTo(-1.5, 4); x.quadraticCurveTo(-3, 1, -5, 3); x.quadraticCurveTo(-6, 0, -9, 2); x.quadraticCurveTo(-8, -1, -10, -4); x.quadraticCurveTo(-6, -6, -2.2, -2.5); x.lineTo(-1.5, -5.5); x.closePath(); x.fill(); x.restore();
    },
    ghost(x, X, Y, r, a, f, eyes = 'rgba(0,0,0,0.85)') {
      x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); x.arc(0, -r * 0.2, r * 0.62, PI, 0); x.lineTo(r * 0.62, r * 0.8);
      x.quadraticCurveTo(r * 0.41, r * 0.55, r * 0.2, r * 0.8); x.quadraticCurveTo(0, r * 0.55, -r * 0.2, r * 0.8); x.quadraticCurveTo(-r * 0.41, r * 0.55, -r * 0.62, r * 0.8); x.closePath(); x.fill();
      x.fillStyle = eyes; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * 0.22, -r * 0.22, r * 0.1, r * 0.16, 0, 0, TAU); x.fill(); } x.beginPath(); x.ellipse(0, r * 0.12, r * 0.09, r * 0.13, 0, 0, TAU); x.fill(); x.restore();
    },
    kitty(x, X, Y, r, a, f, ink = '#3a2a4a') {
      x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.beginPath(); x.ellipse(0, 0, r, r * 0.8, 0, 0, TAU); x.fill();
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * 0.9, -r * 0.2); x.lineTo(s * r * 0.7, -r * 1.05); x.lineTo(s * r * 0.25, -r * 0.7); x.fill(); }
      x.fillStyle = ink; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * 0.38, -r * 0.05, r * 0.11, 0, TAU); x.fill(); }
      x.fillStyle = '#ff7ab0'; x.beginPath(); x.arc(0, r * 0.15, r * 0.07, 0, TAU); x.fill();
      x.strokeStyle = ink; x.lineWidth = Math.max(1, r * 0.06); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * 0.5, r * 0.18); x.lineTo(s * r * 1.05, r * 0.08); x.moveTo(s * r * 0.5, r * 0.28); x.lineTo(s * r * 1.05, r * 0.34); x.stroke(); }
      x.restore();
    },
    snowflake(x, X, Y, r, a, f) { // six arms, two pairs of branches on each
      x.save(); x.translate(X, Y); x.rotate(a); x.strokeStyle = f; x.lineCap = 'round'; x.lineWidth = Math.max(1, r * 0.13);
      for (let k = 0; k < 6; k++) { x.save(); x.rotate((k * TAU) / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r); for (const t of [0.45, 0.72]) { x.moveTo(0, -r * t); x.lineTo(r * 0.28, -r * (t + 0.2)); x.moveTo(0, -r * t); x.lineTo(-r * 0.28, -r * (t + 0.2)); } x.stroke(); x.restore(); }
      x.restore();
    },
    rune(x, X, Y, r, a, f) { // one of six angular runes (which one follows from where it sits, so both passes of a texture agree)
      const L = [[[0, -1, 0, 1], [0, -0.3, 0.6, -0.9], [0, 0.2, -0.6, -0.3]], [[-0.5, -1, -0.5, 1], [-0.5, -1, 0.5, -0.2], [0.5, -0.2, -0.5, 0.4]], [[0, -1, 0, 1], [-0.6, -0.6, 0.6, 0.6], [-0.6, 0.6, 0.6, -0.6]],
        [[-0.6, 1, 0, -1], [0, -1, 0.6, 1], [-0.3, 0.2, 0.3, 0.2]], [[-0.5, -1, 0.5, -1], [0.5, -1, -0.5, 1], [-0.5, 1, 0.5, 1]], [[0, -1, 0, 1], [0, -1, 0.6, -0.5], [0.6, -0.5, 0, 0], [0, 0, 0.6, 0.6]]][Math.abs(Math.floor(X * 13.7 + Y * 7.3)) % 6];
      x.save(); x.translate(X, Y); x.rotate(a); x.strokeStyle = f; x.lineCap = 'round'; x.lineWidth = Math.max(1, r * 0.17); x.beginPath(); for (const [a1, b1, a2, b2] of L) { x.moveTo(a1 * r, b1 * r); x.lineTo(a2 * r, b2 * r); } x.stroke(); x.restore();
    },
    ticket(x, X, Y, r, a, f, ink = '#8a1018') { // a fairground ticket: notched ends, a printed border, ADMIT ONE
      x.save(); x.translate(X, Y); x.rotate(a); const w = r * 2, h = r * 1.05, n = h * 0.18;
      x.fillStyle = f; x.beginPath(); x.moveTo(-w / 2, -h / 2); x.lineTo(w / 2, -h / 2); x.arc(w / 2, 0, n, -PI / 2, PI / 2, true); x.lineTo(w / 2, h / 2); x.lineTo(-w / 2, h / 2); x.arc(-w / 2, 0, n, PI / 2, -PI / 2, true); x.closePath(); x.fill();
      x.strokeStyle = ink; x.lineWidth = Math.max(0.8, r * 0.06); x.strokeRect(-w / 2 + r * 0.24, -h / 2 + r * 0.14, w - r * 0.48, h - r * 0.28);
      x.fillStyle = ink; x.font = `bold ${Math.max(5, Math.round(r * 0.36))}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ADMIT ONE', 0, 0, w - r * 0.7); x.restore();
    },
  };
  const P = { // whole-tile patterns
    fill(x, s, c) { x.fillStyle = c; x.fillRect(0, 0, s, s); },
    noise(x, s, R, n, a, light = '255,255,255', dark = '0,0,0') { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${R() < 0.5 ? light : dark},${(a * R()).toFixed(3)})`; x.fillRect(R() * s, R() * s, 1 + R() * 2, 1 + R() * 2); } },
    base(x, s, R, c, n = 1400, a = 0.14) { P.fill(x, s, c); P.noise(x, s, R, n, a); },
    brushed(x, s, R, c, a = 0.07) { P.fill(x, s, c); for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${(a * (0.4 + R())).toFixed(3)})`; x.fillRect(0, R() * s, s, 1); } P.noise(x, s, R, 500, 0.08); },
    tiled(x, s, fn) { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { x.save(); x.translate(dx, dy); fn(); x.restore(); } },
    scatter(x, s, R, n, r0, r1, shape, fill, upright, ...extra) {
      const it = [];
      for (let i = 0; i < n; i++) { const px = R() * s, py = R() * s, r = r0 + R() * (r1 - r0), a = upright ? (R() - 0.5) * 0.6 : R() * TAU, c = R(); it.push([px, py, r, a, typeof fill === 'function' ? fill(c) : fill]); }
      P.tiled(x, s, () => { for (const [px, py, r, a, f] of it) shape(x, px, py, r, a, f, ...extra); });
    },
    lattice(x, s, n, r, shape, fill, a = 0, ...extra) { P.tiled(x, s, () => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) shape(x, (i + 0.5 + (j % 2) * 0.5) * s / n, (j + 0.5) * s / n, r, a, fill, ...extra); }); },
    stripes(x, s, c1, c2, n) { P.fill(x, s, c1); x.fillStyle = c2; const w = s / n; for (let k = -n; k < 2 * n; k++) { x.beginPath(); x.moveTo(k * w, 0); x.lineTo(k * w + w / 2, 0); x.lineTo(k * w + w / 2 - s, s); x.lineTo(k * w - s, s); x.closePath(); x.fill(); } },
    cord(x, s, R, c1, c2, n) { P.fill(x, s, c1); x.fillStyle = c2; const w = s / n; for (let k = -n; k < 2 * n; k++) { x.beginPath(); x.moveTo(k * w, 0); x.lineTo(k * w + w * 0.2, 0); x.lineTo(k * w + w * 0.2 - s, s); x.lineTo(k * w - s, s); x.closePath(); x.fill(); } P.noise(x, s, R, 900, 0.12); },
    grid(x, s, c, n, w, vertical = true, horizontal = true) { x.fillStyle = c; for (let i = 0; i <= n; i++) { const p = (i / n) * s; if (horizontal) x.fillRect(0, p - w / 2, s, w); if (vertical) x.fillRect(p - w / 2, 0, w, s); } },
    bands(x, s, c, n, w) { x.fillStyle = c; for (let i = 0; i < n; i++) x.fillRect(((i + 0.5) / n) * s - (s / n) * w / 2, 0, (s / n) * w, s); },
    fins(x, s, c1, c2, n) { P.fill(x, s, c1); x.fillStyle = c2; for (let i = 0; i < n; i++) x.fillRect((i / n) * s, 0, (s / n) * 0.45, s); },
    scanlines(x, s, c) { x.fillStyle = c; for (let y = 0; y < s; y += 4) x.fillRect(0, y, s, 2); },
    filigree(x, s, R, c, w, n) { // curling engraved scrollwork with little leaves
      const paths = [];
      for (let i = 0; i < n; i++) {
        let px = R() * s, py = R() * s, a = R() * TAU, r = 6 + R() * 14; const pts = [[px, py]], lw = w * (0.6 + R() * 0.8);
        for (let k = 0; k < 40; k++) { a += 0.22 + k * 0.004; r *= 0.975; px += Math.cos(a) * r * 0.25; py += Math.sin(a) * r * 0.25; pts.push([px, py]); }
        const leaves = []; for (let k = 0; k < 3; k++) leaves.push([px + (R() - 0.5) * 20, py + (R() - 0.5) * 20, R() * 3]);
        paths.push({ pts, lw, leaves });
      }
      x.strokeStyle = c; x.lineCap = 'round';
      P.tiled(x, s, () => { for (const p of paths) { x.lineWidth = p.lw; x.beginPath(); p.pts.forEach(([X, Y], k) => (k ? x.lineTo(X, Y) : x.moveTo(X, Y))); x.stroke(); x.lineWidth = p.lw * 0.8; for (const [X, Y, a] of p.leaves) { x.beginPath(); x.ellipse(X, Y, 4, 1.6, a, 0, TAU); x.stroke(); } } });
    },
    lace(x, s, c, n = 4) { // a lace net: a fine diamond mesh, rings of picots and solid centres
      x.strokeStyle = c; x.fillStyle = c; const st = s / n;
      P.tiled(x, s, () => {
        x.lineWidth = 0.8; for (let i = -2 * n; i <= 4 * n; i++) { x.beginPath(); x.moveTo(i * st / 2, 0); x.lineTo(i * st / 2 + s, s); x.moveTo(i * st / 2, 0); x.lineTo(i * st / 2 - s, s); x.stroke(); }
        x.lineWidth = 2.2;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const cx = (i + 0.5) * st, cy = (j + 0.5) * st; x.beginPath(); x.arc(cx, cy, st * 0.3, 0, TAU); x.stroke(); x.beginPath(); x.arc(cx, cy, st * 0.12, 0, TAU); x.fill();
          for (let k = 0; k < 8; k++) { const a = k * TAU / 8; x.beginPath(); x.arc(cx + Math.cos(a) * st * 0.3, cy + Math.sin(a) * st * 0.3, st * 0.06, 0, TAU); x.stroke(); }
        }
      });
    },
    cracks(x, s, R, c, n, w) {
      const segs = [];
      for (let i = 0; i < n; i++) { let px = R() * s, py = R() * s, a = R() * TAU; const k = 6 + Math.floor(R() * 8), path = [[px, py]]; for (let j = 0; j < k; j++) { a += (R() - 0.5) * 1.4; const L = 6 + R() * 12; px += Math.cos(a) * L; py += Math.sin(a) * L; path.push([px, py]); } segs.push(path); }
      x.strokeStyle = c; x.lineCap = 'round'; x.lineJoin = 'round';
      P.tiled(x, s, () => { for (const path of segs) for (let j = 1; j < path.length; j++) { x.lineWidth = w * (1 - j / path.length) + 0.6; x.beginPath(); x.moveTo(path[j - 1][0], path[j - 1][1]); x.lineTo(path[j][0], path[j][1]); x.stroke(); } });
    },
    circuit(x, s, R, c, n, w) { // traces that run square and turn, with a pad at both ends
      const ps = [], g = s / 16;
      for (let i = 0; i < n; i++) {
        let px = Math.floor(R() * 16) * g, py = Math.floor(R() * 16) * g, d = Math.floor(R() * 4); const path = [[px, py]], k = 3 + Math.floor(R() * 5);
        for (let j = 0; j < k; j++) { const L = (1 + Math.floor(R() * 3)) * g; if (R() < 0.4) d = (d + (R() < 0.5 ? 1 : 3)) % 4; px += [L, 0, -L, 0][d]; py += [0, L, 0, -L][d]; path.push([px, py]); }
        ps.push(path);
      }
      x.strokeStyle = c; x.fillStyle = c; x.lineCap = 'square';
      P.tiled(x, s, () => { for (const path of ps) { x.lineWidth = w; x.beginPath(); path.forEach(([X, Y], k) => (k ? x.lineTo(X, Y) : x.moveTo(X, Y))); x.stroke(); for (const [X, Y] of [path[0], path[path.length - 1]]) { x.beginPath(); x.arc(X, Y, w * 1.8, 0, TAU); x.fill(); } } });
    },
    pixels(x, s, R, pal, cell, density) { for (let j = 0; j < s / cell; j++) for (let i = 0; i < s / cell; i++) { const r = R(), c = R(); if (r < density) { x.fillStyle = pal[Math.floor(c * pal.length)]; x.fillRect(i * cell, j * cell, cell, cell); } } },
    glitch(x, s, R, pal) { // rows of torn, shifted, mis-coloured blocks
      const it = []; let y = 0;
      while (y < s) { const h = 2 + Math.floor(R() * 14), n = Math.floor(R() * 4); for (let k = 0; k < n; k++) it.push([R() * s, y, 10 + R() * 90, h, pal[Math.floor(R() * pal.length)]]); y += h; }
      P.tiled(x, s, () => { for (const [X, Y, W, H, f] of it) { x.fillStyle = f; x.fillRect(X, Y, W, H); } });
    },
    stained(x, s, R, pal, lead, lw) { // stained glass: cells of jewel colour between lead lines, brighter in the middle
      const n = 16, pts = [];
      for (let i = 0; i < n; i++) { const px = R() * s, py = R() * s; TC.set(pal[Math.floor(R() * pal.length)]); pts.push([px, py, TC.r * 255, TC.g * 255, TC.b * 255, 0.7 + R() * 0.3]); }
      TC.set(lead); const L = [TC.r * 255, TC.g * 255, TC.b * 255], id = x.createImageData(s, s), d = id.data, half = s / 2;
      for (let py = 0; py < s; py++) for (let px = 0; px < s; px++) {
        let b1 = 1e9, b2 = 1e9, bi = 0;
        for (let i = 0; i < n; i++) { let dx = Math.abs(px - pts[i][0]), dy = Math.abs(py - pts[i][1]); if (dx > half) dx = s - dx; if (dy > half) dy = s - dy; const q = dx * dx + dy * dy; if (q < b1) { b2 = b1; b1 = q; bi = i; } else if (q < b2) b2 = q; }
        const o = (py * s + px) * 4, edge = Math.sqrt(b2) - Math.sqrt(b1), p = pts[bi];
        if (edge < lw) { d[o] = L[0]; d[o + 1] = L[1]; d[o + 2] = L[2]; } else { const k = p[5] * (0.72 + 0.28 * Math.min(1, edge / 20)); d[o] = p[2] * k; d[o + 1] = p[3] * k; d[o + 2] = p[4] * k; }
        d[o + 3] = 255;
      }
      x.putImageData(id, 0, 0);
    },
    wood(x, s, R, c, dark) { P.fill(x, s, c); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${dark},${(0.12 + R() * 0.3).toFixed(2)})`; x.lineWidth = 0.5 + R() * 1.5; const y = R() * s, a1 = R() * 10 - 5, a2 = R() * 10 - 5; for (const dy of [-s, 0, s]) { x.beginPath(); x.moveTo(0, y + dy); x.bezierCurveTo(s * 0.3, y + dy + a1, s * 0.6, y + dy + a2, s, y + dy); x.stroke(); } } },
    leather(x, s, R, c) { P.fill(x, s, c); for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${(0.08 * R()).toFixed(3)})`; x.beginPath(); x.arc(R() * s, R() * s, 1 + R() * 2.2, 0, TAU); x.fill(); } },
    soft(x, s, R, c, n, light, dark, r0, r1) { P.fill(x, s, c); for (let i = 0; i < n; i++) { const px = R() * s, py = R() * s, r = r0 + R() * (r1 - r0), l = R() < 0.5; P.tiled(x, s, () => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, l ? light : dark); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }); } },
    velvet(x, s, R, c) { P.soft(x, s, R, c, 26, 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.14)', 20, 70); P.noise(x, s, R, 2400, 0.06); },
    flesh(x, s, R, c) { P.soft(x, s, R, c, 36, 'rgba(160,50,50,0.35)', 'rgba(20,0,0,0.4)', 8, 38); P.cracks(x, s, R, 'rgba(30,0,6,0.55)', 9, 1.6); P.noise(x, s, R, 900, 0.1); },
    rust(x, s, R) { P.soft(x, s, R, '#5a4038', 44, 'rgba(170,80,24,0.8)', 'rgba(120,52,18,0.7)', 6, 30); P.noise(x, s, R, 1800, 0.35, '200,110,50', '40,18,8'); },
    bone(x, s, R) { P.fill(x, s, '#d6cab0'); for (let i = 0; i < 50; i++) { const y = R() * s, a = 0.15 + R() * 0.3, d1 = R() * 12 - 6; x.strokeStyle = `rgba(120,96,64,${a.toFixed(2)})`; x.lineWidth = 1; for (const dy of [-s, 0, s]) { x.beginPath(); x.moveTo(0, y + dy); x.bezierCurveTo(s * 0.3, y + dy + d1, s * 0.6, y + dy - d1, s, y + dy); x.stroke(); } } P.noise(x, s, R, 900, 0.1); },
    sinew(x, s, R) { P.fill(x, s, '#5a1818'); for (let i = 0; i < 60; i++) { const y = R() * s, a = 0.2 + R() * 0.3, l = R() < 0.5, w = 1 + R() * 2; x.strokeStyle = l ? `rgba(200,120,110,${a.toFixed(2)})` : `rgba(30,0,0,${a.toFixed(2)})`; x.lineWidth = w; for (const dy of [-s, 0, s]) { x.beginPath(); x.moveTo(0, y + dy); x.lineTo(s, y + dy); x.stroke(); } } },
    satin(x, s, R, c) { P.fill(x, s, c); for (let i = 0; i < 26; i++) { const y = R() * s, h = 6 + R() * 20, a = R() * 0.14; for (const dy of [-s, 0, s]) { const g = x.createLinearGradient(0, y + dy - h, 0, y + dy + h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, y + dy - h, s, h * 2); } } P.noise(x, s, R, 500, 0.04); },
    fluff(x, s, R, c) { P.fill(x, s, c); x.lineWidth = 1; for (let i = 0; i < 2600; i++) { x.strokeStyle = `rgba(${R() < 0.5 ? '255,255,255' : '150,140,185'},${(0.28 * R()).toFixed(3)})`; const px = R() * s, py = R() * s, a = R() * TAU, L = 2 + R() * 4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); } },
    sprinkles(x, s, R, n) { const pal = ['#ff6aa0', '#ffd040', '#6ad0ff', '#ffffff', '#b080ff', '#ff9a40'], it = []; for (let i = 0; i < n; i++) it.push([R() * s, R() * s, R() * TAU, pal[Math.floor(R() * pal.length)]]); P.tiled(x, s, () => { for (const [X, Y, a, f] of it) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = f; x.fillRect(-4, -1.3, 8, 2.6); x.restore(); } }); },
    mist(x, s, R, c, n) { const it = []; for (let i = 0; i < n; i++) it.push([R() * s, R() * s, 14 + R() * 40, R() * TAU, 1 + R() * 3]); x.strokeStyle = c; x.lineCap = 'round'; P.tiled(x, s, () => { for (const [X, Y, r, a, w] of it) { x.lineWidth = w; x.beginPath(); x.arc(X, Y, r, a, a + 2 + w * 0.3); x.stroke(); } }); },
    streaks(x, s, R, c, n) { const it = []; for (let i = 0; i < n; i++) it.push([R() * s, R() * s, 30 + R() * 90, 1 + R() * 3, (R() - 0.5) * 30]); x.strokeStyle = c; x.lineCap = 'round'; P.tiled(x, s, () => { for (const [X, Y, L, w, b] of it) { x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.bezierCurveTo(X + L * 0.3, Y + b, X + L * 0.6, Y - b, X + L, Y); x.stroke(); } }); },
    drips(x, s, R, c, n) { const it = []; for (let i = 0; i < n; i++) it.push([R() * s, R() * s, 14 + R() * 50, 2.5 + R() * 4]); x.strokeStyle = c; x.fillStyle = c; x.lineCap = 'round'; P.tiled(x, s, () => { for (const [X, Y, L, w] of it) { x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y + L); x.stroke(); x.beginPath(); x.arc(X, Y + L, w * 0.9, 0, TAU); x.fill(); } }); },
    splatter(x, s, R, c, n) {
      const it = [];
      for (let i = 0; i < n; i++) { const r = 6 + R() * 16, pts = [], sats = []; for (let k = 0; k < 14; k++) pts.push(r * (0.55 + R() * 0.5)); for (let k = 0; k < 10; k++) sats.push([R() * TAU, r * (1 + R() * 1.4), 0.8 + R() * 2.4]); it.push([R() * s, R() * s, pts, sats]); }
      x.fillStyle = c;
      P.tiled(x, s, () => { for (const [X, Y, pts, sats] of it) { x.beginPath(); pts.forEach((rr, k) => { const a = (k / pts.length) * TAU; x.lineTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr); }); x.fill(); for (const [a, d, r] of sats) { x.beginPath(); x.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d, r, 0, TAU); x.fill(); } } });
    },
    scratches(x, s, R, c, n) { const it = []; for (let i = 0; i < n; i++) it.push([R() * s, R() * s, R() * TAU, 6 + R() * 22, 0.5 + R()]); x.strokeStyle = c; x.lineCap = 'round'; P.tiled(x, s, () => { for (const [X, Y, a, L, w] of it) { x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); x.stroke(); } }); },
    glyphs(x, s, R, c, n) { // moons, stars and letters, as on a talking board
      const it = [], AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; for (let i = 0; i < n; i++) it.push([R() * s, R() * s, 8 + R() * 8, (R() - 0.5) * 0.6, Math.floor(R() * 3), AB[Math.floor(R() * 26)]]);
      P.tiled(x, s, () => { for (const [X, Y, r, a, k, ch] of it) { if (k === 0) SH.moon(x, X, Y, r, a, c); else if (k === 1) SH.star(x, X, Y, r * 0.8, a, c); else { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = c; x.font = `${Math.round(r * 1.8)}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 0, 0); x.restore(); } } });
    },
  };
  Object.assign(P, {
    frost(x, s, R, c, n) { // frost ferns: crystals that branch, and branch again
      const segs = [], grow = (px, py, a, L, d) => { const ex = px + Math.cos(a) * L, ey = py + Math.sin(a) * L; segs.push([px, py, ex, ey, d]); if (d > 0) for (let k = 1; k <= 3; k++) { const t = k / 4, bx = px + (ex - px) * t, by = py + (ey - py) * t; grow(bx, by, a + 0.9, L * 0.42, d - 1); grow(bx, by, a - 0.9, L * 0.42, d - 1); } };
      for (let i = 0; i < n; i++) grow(R() * s, R() * s, R() * TAU, 18 + R() * 26, 2);
      x.strokeStyle = c; x.lineCap = 'round';
      P.tiled(x, s, () => { for (const [a1, b1, a2, b2, d] of segs) { x.lineWidth = 0.5 + d * 0.55; x.beginPath(); x.moveTo(a1, b1); x.lineTo(a2, b2); x.stroke(); } });
    },
    harlequin(x, s, cols, n, line) { // diamonds in two pairs of colours, a thin trim round each (n even, so the tile meets itself)
      const w = s / n, dia = (cx, cy, f) => { x.fillStyle = f; x.beginPath(); x.moveTo(cx, cy - w / 2); x.lineTo(cx + w / 2, cy); x.lineTo(cx, cy + w / 2); x.lineTo(cx - w / 2, cy); x.closePath(); x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = 1.4; x.stroke(); } };
      for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) { const p = (((i + j) % 2) + 2) % 2; dia(i * w, j * w, cols[p]); dia((i + 0.5) * w, (j + 0.5) * w, cols[2 + p]); }
    },
    hypno(x, s, c1, c2, n) { // rings that pull you in (round, so the tile still meets itself at the edges)
      const id = x.createImageData(s, s), d = id.data, A = new THREE.Color(c1), B = new THREE.Color(c2);
      for (let py = 0; py < s; py++) for (let px = 0; px < s; px++) { const r = Math.hypot(px + 0.5 - s / 2, py + 0.5 - s / 2) / (s / 2), k = Math.sin(r * n * PI) > 0 ? A : B, o = (py * s + px) * 4; d[o] = k.r * 255; d[o + 1] = k.g * 255; d[o + 2] = k.b * 255; d[o + 3] = 255; }
      x.putImageData(id, 0, 0);
    },
    knit(x, s, R, c1, c2) { // a Nordic knit: rows of V stitches, bands of little diamonds and dots in the second colour
      const st = s / 32; P.fill(x, s, '#000');
      for (let cy = 0; cy < 32; cy++) for (let cx = 0; cx < 32; cx++) {
        const r = cy % 16, on = r === 1 || r === 7 || (r >= 3 && r <= 5 && Math.abs((cx % 8) - 4) + Math.abs(r - 4) <= 1) || (r === 11 && cx % 4 === 0) || (r === 14 && cx % 4 === 2), X = cx * st, Y = cy * st;
        x.fillStyle = on ? c2 : c1;
        x.beginPath(); x.moveTo(X, Y); x.lineTo(X + st * 0.5, Y + st * 0.55); x.lineTo(X + st * 0.5, Y + st); x.lineTo(X, Y + st * 0.45); x.fill();
        x.beginPath(); x.moveTo(X + st, Y); x.lineTo(X + st * 0.5, Y + st * 0.55); x.lineTo(X + st * 0.5, Y + st); x.lineTo(X + st, Y + st * 0.45); x.fill();
      }
      P.noise(x, s, R, 900, 0.08);
    },
  });
  const STAINED = ['#b01828', '#1c3cb0', '#d8a020', '#6a1a9a', '#1a8a4a', '#c85a10', '#2a78c8'];
  const ICE = ['#bfe8ff', '#8fd0f8', '#e8f8ff', '#6ab4e8', '#d0f0ff', '#a0dcff'];
  const CRUST = ['#1c1210', '#241612', '#140c0a', '#2a1a14'];
  const PIX = ['#ff3a3a', '#3aff6a', '#3a7aff', '#ffe03a', '#ff3ad0', '#3ae8ff', '#ffffff'];
  const GLITCH = ['#ff00e0', '#00f0ff', '#00ff70', '#ffffff', '#2a00ff'];

  // ======================= the skins =======================
  // body: the slide / receiver / blade (replaces the steel), parts: small metal and trim (replaces the parkerized bits),
  // furn: grips, stocks, handles (replaces polymer and wood). tex(ctx, size, random, glowPass) paints one tile; glow: true
  // also paints a glow map with the same call. anim: beat / breathe / surge / flicker / blink / flow / hue / glitch.
  // aura layers: icon (sprite atlas cell, or 'bat'), mode (rise, fall, orbit, flap, glitch, spark, drip, blink, inward),
  // n sprites, colours, size and life ranges (metres, seconds), blend add/normal, a (opacity).
  const S = (id, name, cat, rar, o) => Object.assign({ id, name, cat, rar }, o);
  SS.WSKINS = [
    // ---------------- Gothic ----------------
    S('rosary', 'Black Rosary', 'gothic', 'rare', {
      desc: 'Black lacquer strewn with little silver crosses, a crucifix on a string of jet beads, and pale crosses rising off it.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#0e0c10', 900, 0.1); P.scatter(x, s, R, 12, 5, 8, SH.cross, '#b8b8c8', true); }, r: 0.22, m: 0.4, env: 0.7 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#9a9aa8'), r: 0.22, m: 0.95, env: 1 },
      furn: { tex: (x, s, R) => P.leather(x, s, R, '#151116'), r: 0.65, m: 0.05 },
      charm: 'rosary', flash: 0xd8d0ff, tracer: 0xd8d0ff, kill: 'crosses', snd: 'rosary',
      aura: [{ icon: 12, mode: 'rise', n: 6, col: [0xd8d8f0], size: [0.016, 0.026], life: [1.6, 2.6], blend: 'add', a: 0.55 }],
    }),
    S('lace', "Widow's Lace", 'gothic', 'rare', {
      desc: 'Deep plum under black widow lace, black velvet on the grip, a black rose, and dark petals that keep falling.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#3a1240', 700, 0.08); P.lace(x, s, 'rgba(8,4,10,0.92)', 4); }, r: 0.5, m: 0.25, env: 0.4 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#2e2a34'), r: 0.3, m: 0.85, env: 0.8 },
      furn: { tex: (x, s, R) => P.velvet(x, s, R, '#160a18'), r: 0.95, m: 0 },
      charm: 'rose', flash: 0xc070ff, tracer: 0xb060ff, kill: 'petals', snd: 'lace',
      aura: [{ icon: 2, mode: 'fall', n: 8, col: [0x2a0628, 0x4a0c40, 0x12040f], size: [0.018, 0.028], life: [2.2, 3.4], blend: 'normal', a: 0.9 }],
    }),
    S('cathedral', 'Cathedral', 'gothic', 'epic', {
      desc: 'Stained glass lit from inside, gilded tracery and carved oak, motes of jewel-coloured light. Kills shatter into glass and a choir sings.',
      body: { tex: (x, s, R, g) => P.stained(x, s, R, STAINED, g ? '#000' : '#1a120a', 2.5), glow: true, r: 0.12, m: 0.1, e: 0xffffff, ei: 0.55, env: 0.5 },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#c8a050'); P.filigree(x, s, R, 'rgba(90,60,20,0.6)', 1.4, 14); }, r: 0.28, m: 0.95, env: 1 },
      furn: { tex: (x, s, R) => P.wood(x, s, R, '#3a2414', '20,10,4'), r: 0.55, m: 0 },
      charm: 'goldcross', flash: 0xffd890, tracer: 0xffc860, kill: 'shards', snd: 'cathedral', gap: 160,
      aura: [{ icon: 8, mode: 'rise', n: 10, col: [0xff4040, 0x4070ff, 0xffd040, 0xb050ff, 0x40d070], size: [0.012, 0.02], life: [1.6, 2.6], blend: 'add', a: 0.9 },
        { icon: 1, mode: 'rise', n: 4, col: [0xfff0c0], size: [0.02, 0.032], life: [1.2, 2], blend: 'add', a: 0.8, spin: 1 }],
    }),
    S('nocturne', 'Nocturne', 'gothic', 'legendary', {
      desc: 'Black velvet and silver filigree set with crimson gems that beat like a heart, a ruby with bat wings, bats circling, petals falling. Kills scatter the bats and a bell tolls.',
      body: { tex: (x, s, R, g) => { P.velvet(x, s, R, '#0b080b'); if (g) P.fill(x, s, '#000'); P.filigree(x, s, R, g ? '#000' : 'rgba(205,205,220,0.85)', 1.3, 18); P.scatter(x, s, R, 9, 4, 7, SH.diamond, g ? '#ff2a48' : '#7a0818'); }, glow: true, r: 0.35, m: 0.45, e: 0xff1030, ei: 1.3, env: 0.6, anim: 'beat' },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#b4b4c4'); P.filigree(x, s, R, 'rgba(60,60,80,0.55)', 1, 12); }, r: 0.2, m: 0.95, env: 1.1 },
      furn: { tex: (x, s, R) => P.velvet(x, s, R, '#2c0610'), r: 0.9, m: 0 },
      charm: 'batgem', flash: 0xff2040, tracer: 0xff1838, kill: 'bats', snd: 'nocturne', gap: 120,
      aura: [{ icon: 'bat', mode: 'flap', n: 5, col: [0x0c060c], size: [0.035, 0.05], life: [1.4, 2.2], blend: 'normal', a: 0.95 },
        { icon: 2, mode: 'fall', n: 7, col: [0x9a0a1e, 0x5a0614], size: [0.016, 0.024], life: [2, 3], blend: 'normal', a: 0.9 },
        { icon: 8, mode: 'orbit', n: 6, col: [0xff2040], size: [0.012, 0.018], life: [1.5, 2.5], blend: 'add', a: 0.9 }],
    }),
    // ---------------- Sinister ----------------
    S('omen', 'Bad Omen', 'sinister', 'rare', {
      desc: 'Charcoal scratched with red sigils, a crow feather tied on, and black feathers drifting down around it.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#1c1a1a', 1400, 0.12); P.scatter(x, s, R, 7, 10, 16, SH.sigil, 'rgba(150,20,16,0.85)'); P.scratches(x, s, R, 'rgba(160,30,20,0.5)', 26); }, r: 0.62, m: 0.35, env: 0.4 },
      parts: { tex: (x, s, R) => P.base(x, s, R, '#1a1a1c', 1800, 0.2), r: 0.55, m: 0.75, env: 0.5 },
      furn: { tex: (x, s, R) => P.cord(x, s, R, '#151212', '#050404', 10), r: 0.85, m: 0 },
      charm: 'feather', flash: 0xff3020, tracer: 0xff2a1a, kill: 'feathers', snd: 'omen',
      aura: [{ icon: 2, mode: 'fall', n: 6, col: [0x0a0a0c, 0x16141a], size: [0.024, 0.036], life: [2.4, 3.6], blend: 'normal', a: 0.95 }],
    }),
    S('butcher', "Butcher's Hand", 'sinister', 'rare', {
      desc: 'Brushed stainless sprayed with old blood, a rusty meat hook, and a slow red drip that never stops.',
      body: { tex: (x, s, R) => { P.brushed(x, s, R, '#a4a4a4', 0.08); P.splatter(x, s, R, 'rgba(110,6,6,0.9)', 7); }, r: 0.32, m: 0.85, env: 0.9 },
      parts: { tex: (x, s, R) => P.rust(x, s, R), r: 0.85, m: 0.4 },
      furn: { tex: (x, s, R) => { P.cord(x, s, R, '#4a3a2e', '#2a1e16', 8); P.splatter(x, s, R, 'rgba(90,4,4,0.8)', 4); }, r: 0.8, m: 0 },
      charm: 'hook', flash: 0xff5020, tracer: 0xff3020, kill: 'gore', snd: 'butcher',
      aura: [{ icon: 15, mode: 'drip', n: 4, col: [0x7a0606, 0x9a0a0a], size: [0.012, 0.018], life: [1.6, 2.4], blend: 'normal', a: 1 }],
    }),
    S('watcher', 'The Watcher', 'sinister', 'epic', {
      desc: 'Raw red hide full of yellow eyes that glow and blink, bone fittings, an eyeball on a chain that looks around. Something always watches.',
      body: { tex: (x, s, R, g) => { P.flesh(x, s, R, '#4a0c10'); if (g) P.fill(x, s, '#000'); P.scatter(x, s, R, 9, 7, 12, SH.eye, g ? '#000' : '#e8dcc0', true, g ? '#ffd040' : '#c89a18'); }, glow: true, r: 0.45, m: 0.05, e: 0xffc830, ei: 0.9, anim: 'blink' },
      parts: { tex: (x, s, R) => P.bone(x, s, R), r: 0.6, m: 0 },
      furn: { tex: (x, s, R) => P.sinew(x, s, R), r: 0.5, m: 0 },
      charm: 'eyeball', flash: 0xffe060, tracer: 0xffd040, kill: 'eyes', snd: 'watcher', gap: 110,
      aura: [{ icon: 13, mode: 'blink', n: 5, col: [0xffffff], size: [0.022, 0.034], life: [1.8, 2.8], blend: 'normal', a: 1 },
        { icon: 7, mode: 'rise', n: 4, col: [0x3a080c], size: [0.04, 0.06], life: [1.6, 2.4], blend: 'normal', a: 0.35 }],
    }),
    S('soulreaver', 'Soulreaver', 'sinister', 'legendary', {
      desc: 'Black iron split by cracks of hellfire and carved with skulls, a horned skull with burning eyes, souls drawn in from the dark. Kills tear a soul loose and it screams.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#0e0b0b', 1600, 0.16); if (g) P.fill(x, s, '#000'); P.scatter(x, s, R, 6, 9, 13, SH.skull, g ? '#000' : 'rgba(46,34,30,0.95)', true, g ? '#000' : 'rgba(0,0,0,0.9)'); P.cracks(x, s, R, g ? '#ff5a20' : '#c02808', 12, 2.6); }, glow: true, r: 0.5, m: 0.6, e: 0xff3010, ei: 1.5, env: 0.4, anim: 'breathe' },
      parts: { tex: (x, s, R) => P.bone(x, s, R), r: 0.55, m: 0 },
      furn: { tex: (x, s, R, g) => { P.base(x, s, R, '#0a0807', 1800, 0.18); if (g) P.fill(x, s, '#000'); P.scatter(x, s, R, 40, 0.8, 1.8, SH.dot, g ? '#ff6020' : '#3a1006'); }, glow: true, r: 0.9, m: 0, e: 0xff4010, ei: 1, anim: 'breathe' },
      charm: 'hornskull', flash: 0xff2a10, tracer: 0xff2008, kill: 'souls', snd: 'soulreaver', gap: 170,
      aura: [{ icon: 5, mode: 'rise', n: 4, col: [0xff4a20], size: [0.026, 0.04], life: [1.6, 2.4], blend: 'add', a: 0.8 },
        { icon: 7, mode: 'rise', n: 7, col: [0x1a0606], size: [0.04, 0.07], life: [1.6, 2.6], blend: 'normal', a: 0.45 },
        { icon: 8, mode: 'inward', n: 10, col: [0xff3010, 0xff8040], size: [0.01, 0.016], life: [0.8, 1.3], blend: 'add', a: 1 }],
    }),
    // ---------------- Cute ----------------
    S('bubblegum', 'Bubblegum', 'cute', 'rare', {
      desc: 'Candy pink with white polka dots, baby-blue grips, a puffy heart charm and bubbles floating off it. Pop.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#ff9ec8', 300, 0.05); P.lattice(x, s, 5, 7, SH.dot, '#fff4fa'); }, r: 0.3, m: 0.05, env: 0.5 },
      parts: { tex: (x, s, R) => P.base(x, s, R, '#fbf2f8', 300, 0.04), r: 0.25, m: 0.05, env: 0.5 },
      furn: { tex: (x, s, R) => { P.base(x, s, R, '#9ad0ff', 300, 0.04); P.lattice(x, s, 4, 5, SH.star, '#ffffff'); }, r: 0.45, m: 0 },
      charm: 'heart', flash: 0xff80c0, tracer: 0xff80c8, kill: 'bubbles', snd: 'bubblegum',
      aura: [{ icon: 11, mode: 'rise', n: 8, col: [0xffc0e0, 0xffffff, 0xc0e8ff], size: [0.012, 0.026], life: [1.4, 2.4], blend: 'normal', a: 0.9 }],
    }),
    S('macaron', 'Mint Macaron', 'cute', 'rare', {
      desc: 'Mint and cream stripes with sprinkles, gold trim, a strawberry macaron dangling off it and a little sparkle.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#a6f2d6', 300, 0.04); P.bands(x, s, '#fff6e6', 4, 0.35); P.sprinkles(x, s, R, 40); }, r: 0.38, m: 0.05, env: 0.4 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#e8c878', 0.05), r: 0.25, m: 0.95, env: 1 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#fbeedb', 600, 0.06), r: 0.6, m: 0 },
      charm: 'macaron', flash: 0x80ffd0, tracer: 0x90ffd8, kill: 'sprinkles', snd: 'macaron',
      aura: [{ icon: 1, mode: 'rise', n: 7, col: [0xb0ffe0, 0xffffff, 0xffc0e0], size: [0.014, 0.024], life: [1.2, 2.2], blend: 'add', a: 0.85, spin: 1 }],
    }),
    S('kitty', 'Kitty Kawaii', 'cute', 'epic', {
      desc: 'Lavender with kitty faces and paw prints, fluffy white grips and a little cat head that bobs. Kills leave paw prints in the air, and a meow.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#c4a6ff', 300, 0.04); P.lattice(x, s, 3, 15, SH.kitty, '#fff8ff', 0, '#4a3a6a'); P.scatter(x, s, R, 10, 5, 7, SH.paw, 'rgba(255,190,225,0.9)', true); }, r: 0.42, m: 0.05, env: 0.4 },
      parts: { tex: (x, s, R) => P.base(x, s, R, '#ff9ecb', 300, 0.04), r: 0.3, m: 0.05, env: 0.5 },
      furn: { tex: (x, s, R) => P.fluff(x, s, R, '#f6f2ff'), r: 0.95, m: 0 },
      charm: 'cat', flash: 0xd0a0ff, tracer: 0xe0a8ff, kill: 'paws', snd: 'kitty', gap: 130,
      aura: [{ icon: 9, mode: 'rise', n: 6, col: [0xffb0e0, 0xffffff, 0xd8b8ff], size: [0.018, 0.028], life: [1.6, 2.6], blend: 'normal', a: 0.95 },
        { icon: 0, mode: 'rise', n: 5, col: [0xff6aa8, 0xff9ec8], size: [0.014, 0.022], life: [1.4, 2.2], blend: 'normal', a: 0.95 }],
    }),
    S('lovestruck', 'Lovestruck', 'cute', 'legendary', {
      desc: 'Pearl that shimmers through every pastel, glowing hearts, rose-gold trim and a winged heart that flutters. Every shot plucks a harp; kills burst into hearts and confetti.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#fff4fa', 300, 0.03); if (g) P.fill(x, s, '#000'); P.streaks(x, s, R, g ? '#000' : 'rgba(255,190,230,0.35)', 10); P.scatter(x, s, R, 11, 6, 10, SH.heart, g ? '#ff4a9a' : '#ff7ab8', true); }, glow: true, r: 0.22, m: 0.3, e: 0xff5aa8, ei: 0.8, env: 0.9, anim: 'hue' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#f0b4a4', 0.05), r: 0.2, m: 0.95, env: 1.1 },
      furn: { tex: (x, s, R) => P.satin(x, s, R, '#fff0f6'), r: 0.4, m: 0.1, env: 0.4 },
      charm: 'wingheart', flash: 0xff60b0, tracer: 'rainbow', kill: 'hearts', snd: 'lovestruck', gap: 110,
      aura: [{ icon: 0, mode: 'rise', n: 10, col: [0xff3a8a, 0xff7ab8, 0xffb0d8], size: [0.016, 0.03], life: [1.6, 2.6], blend: 'add', a: 0.9 },
        { icon: 1, mode: 'orbit', n: 6, col: [0xffffff, 0xffe0f0, 0xe0f0ff], size: [0.014, 0.022], life: [1.2, 2], blend: 'add', a: 0.9, spin: 1 }],
    }),
    // ---------------- Spectral ----------------
    S('wraith', 'Wraith Steel', 'spectral', 'rare', {
      desc: 'Cold blue-grey steel fogged with frost, grey grave-wraps and a little ghost hanging on. Mist curls off it.',
      body: { tex: (x, s, R) => { P.brushed(x, s, R, '#8492a4', 0.07); P.mist(x, s, R, 'rgba(210,235,255,0.22)', 12); }, r: 0.28, m: 0.85, env: 1 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#c4ccd8', 0.05), r: 0.2, m: 0.95, env: 1.1 },
      furn: { tex: (x, s, R) => P.cord(x, s, R, '#525a64', '#30363e', 9), r: 0.85, m: 0 },
      charm: 'ghost', flash: 0xa0d8ff, tracer: 0xa8dcff, kill: 'mist', snd: 'wraith',
      aura: [{ icon: 7, mode: 'rise', n: 6, col: [0x9ec8ea, 0xc8e4f8], size: [0.03, 0.05], life: [1.8, 2.8], blend: 'add', a: 0.3 }],
    }),
    S('seance', 'Séance', 'spectral', 'rare', {
      desc: 'Old dark wood written over with pale glowing moons, stars and letters, tarnished brass and a candle that never goes out.',
      body: { tex: (x, s, R, g) => { P.wood(x, s, R, '#3a2618', '20,12,6'); if (g) P.fill(x, s, '#000'); P.glyphs(x, s, R, g ? '#ffd8a0' : '#d8c8a0', 14); }, glow: true, r: 0.55, m: 0, e: 0xffc070, ei: 0.7, anim: 'flicker' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#8a6a30', 0.08), r: 0.42, m: 0.85, env: 0.7 },
      furn: { tex: (x, s, R) => { P.base(x, s, R, '#e8dcc0', 700, 0.06); P.drips(x, s, R, 'rgba(255,250,235,0.7)', 8); }, r: 0.5, m: 0 },
      charm: 'candle', flash: 0xffb050, tracer: 0xffc070, kill: 'candle', snd: 'seance',
      aura: [{ icon: 8, mode: 'rise', n: 6, col: [0xffb050, 0xff8a30], size: [0.008, 0.014], life: [1.2, 2], blend: 'add', a: 1 },
        { icon: 7, mode: 'rise', n: 4, col: [0x5a5058], size: [0.03, 0.05], life: [1.6, 2.6], blend: 'normal', a: 0.25 }],
    }),
    S('ecto', 'Ectoplasm', 'spectral', 'epic', {
      desc: 'Glowing green slime that drips, a jar of live ectoplasm, ghosts circling it. Kills set a ghost free with a long moan.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#2f9a6a', 600, 0.1); if (g) P.fill(x, s, '#000'); P.mist(x, s, R, g ? 'rgba(120,255,190,0.5)' : 'rgba(170,255,210,0.35)', 14); P.drips(x, s, R, g ? '#80ffc0' : '#6af0b0', 9); }, glow: true, r: 0.12, m: 0, e: 0x40ffa0, ei: 0.9, env: 0.5, anim: 'breathe' },
      parts: { tex: (x, s, R) => P.base(x, s, R, '#18221e', 1400, 0.14), r: 0.5, m: 0.7, env: 0.5 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#24583e', 800, 0.1), r: 0.3, m: 0 },
      charm: 'jar', flash: 0x80ffb0, tracer: 0x70ffa8, kill: 'ghost', snd: 'ecto', gap: 120,
      aura: [{ icon: 6, mode: 'orbit', n: 4, col: [0xa0ffd0], size: [0.026, 0.04], life: [2, 3], blend: 'add', a: 0.65 },
        { icon: 15, mode: 'drip', n: 4, col: [0x60ffb0], size: [0.01, 0.016], life: [1.6, 2.4], blend: 'add', a: 0.9 }],
    }),
    S('banshee', "Banshee's Lament", 'spectral', 'legendary', {
      desc: 'Pale silver with ghost-light flowing through it, a veiled spirit that sways on its chain, wisps that never settle. Kills raise the banshee, and she screams.',
      body: { tex: (x, s, R, g) => { P.brushed(x, s, R, '#c4ccd6', 0.05); if (g) P.fill(x, s, '#000'); P.streaks(x, s, R, g ? '#70e8ff' : 'rgba(150,230,255,0.55)', 16); }, glow: true, r: 0.22, m: 0.8, e: 0x60e0ff, ei: 1.1, env: 1, anim: 'flow' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#dde4ee', 0.04), r: 0.16, m: 0.95, env: 1.2 },
      furn: { tex: (x, s, R) => P.satin(x, s, R, '#e2eef6'), r: 0.5, m: 0.05, env: 0.4 },
      charm: 'banshee', flash: 0xc0f0ff, tracer: 0x90e8ff, kill: 'banshee', snd: 'banshee', gap: 140,
      aura: [{ icon: 7, mode: 'orbit', n: 8, col: [0x80e0ff, 0xc0f4ff], size: [0.03, 0.05], life: [1.6, 2.6], blend: 'add', a: 0.35 },
        { icon: 6, mode: 'rise', n: 3, col: [0xd0f6ff], size: [0.03, 0.044], life: [1.8, 2.8], blend: 'add', a: 0.6 },
        { icon: 1, mode: 'rise', n: 5, col: [0xc0ffff, 0xffffff], size: [0.012, 0.02], life: [1, 1.8], blend: 'add', a: 0.9, spin: 1 }],
    }),
    // ---------------- Neon ----------------
    S('synthwave', 'Synthwave', 'neon', 'rare', {
      desc: 'Midnight purple under a glowing pink and cyan grid, chrome trim and a neon ring. The tracers come out pink and cyan in turn.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#1c0a30', 500, 0.08); if (g) P.fill(x, s, '#000'); P.grid(x, s, '#ff3ad0', 4, 2.4, false, true); P.grid(x, s, '#30e0ff', 4, 2.4, true, false); }, glow: true, r: 0.3, m: 0.3, e: 0xffffff, ei: 0.9, env: 0.5 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#d0d0e0', 0.04), r: 0.08, m: 1, env: 1.3 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#0c0a12', 800, 0.1), r: 0.6, m: 0.1 },
      charm: 'neonring', flash: 0xff40d0, tracer: 'synth', kill: 'neon', snd: 'synthwave',
      aura: [{ icon: 8, mode: 'rise', n: 8, col: [0xff40d0, 0x40e0ff], size: [0.009, 0.016], life: [1.2, 2], blend: 'add', a: 1 }],
    }),
    S('arcade', 'Arcade', 'neon', 'rare', {
      desc: 'Glowing 8-bit pixels on black, joystick-red grips and a gold coin charm. Every kill pays out.',
      body: { tex: (x, s, R, g) => { P.fill(x, s, g ? '#000' : '#0a0a0c'); P.pixels(x, s, R, PIX, 8, 0.16); }, glow: true, r: 0.35, m: 0.1, e: 0xffffff, ei: 0.7 },
      parts: { tex: (x, s, R) => P.base(x, s, R, '#ffd020', 300, 0.05), r: 0.35, m: 0.2, env: 0.4 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#d42222', 300, 0.06), r: 0.35, m: 0.05, env: 0.3 },
      charm: 'coin', flash: 0xffe040, tracer: 0xffe040, kill: 'pixels', snd: 'arcade',
      aura: [{ icon: 10, mode: 'rise', n: 8, col: [0xff4040, 0x40ff60, 0x4080ff, 0xffe040], size: [0.008, 0.013], life: [1, 1.8], blend: 'add', a: 1 }],
    }),
    S('overclock', 'Overclock', 'neon', 'epic', {
      desc: 'A live circuit board with data racing through its traces, heat-sink grips and a glowing chip. Sparks jump off it; kills short-circuit.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#0a2c1c', 900, 0.1); if (g) P.fill(x, s, '#000'); P.circuit(x, s, R, g ? '#50f0ff' : '#c8a040', 22, 2); }, glow: true, r: 0.4, m: 0.3, e: 0x40e0ff, ei: 1.1, anim: 'flow' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#c8ccd4', 0.05), r: 0.1, m: 1, env: 1.2 },
      furn: { tex: (x, s) => P.fins(x, s, '#16161c', '#2a2c34', 12), r: 0.45, m: 0.7, env: 0.5 },
      charm: 'chip', flash: 0x60e0ff, tracer: 0x60e8ff, kill: 'zap', snd: 'overclock', gap: 100,
      aura: [{ icon: 8, mode: 'spark', n: 7, col: [0x80f0ff, 0xffffff], size: [0.008, 0.016], life: [0.05, 0.14], blend: 'add', a: 1 },
        { icon: 10, mode: 'rise', n: 5, col: [0x40e0ff], size: [0.006, 0.01], life: [1, 1.6], blend: 'add', a: 0.9 }],
    }),
    S('glitch', 'Glitch.exe', 'neon', 'legendary', {
      desc: 'Corrupted from the inside: RGB that tears and jumps, a cube that cannot hold still, every flash a different colour. Kills de-rez into pixels.',
      body: { tex: (x, s, R, g) => { P.fill(x, s, '#050508'); P.glitch(x, s, R, GLITCH); P.scanlines(x, s, g ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.35)'); }, glow: true, r: 0.3, m: 0.2, e: 0xffffff, ei: 0.95, anim: 'glitch' },
      parts: { tex: (x, s, R) => { P.base(x, s, R, '#08080a', 600, 0.1); P.grid(x, s, 'rgba(255,0,200,0.6)', 2, 1.2, false, true); }, r: 0.3, m: 0.6, env: 0.6 },
      furn: { tex: (x, s, R) => { P.base(x, s, R, '#18181c', 600, 0.1); P.scanlines(x, s, 'rgba(0,0,0,0.4)'); }, r: 0.6, m: 0.1 },
      charm: 'glitchcube', flash: 'glitch', tracer: 'glitch', kill: 'derez', snd: 'glitch', gap: 90,
      aura: [{ icon: 10, mode: 'glitch', n: 14, col: [0xff00ff, 0x00ffff, 0x00ff60, 0xffffff], size: [0.008, 0.026], life: [0.06, 0.22], blend: 'add', a: 1 },
        { icon: 8, mode: 'spark', n: 4, col: [0xff00ff, 0x00ffff], size: [0.01, 0.018], life: [0.05, 0.12], blend: 'add', a: 1 }],
    }),
    // ---------------- Toxic ----------------
    S('hazmat', 'Hazmat', 'toxic', 'rare', {
      desc: 'Yellow and black hazard stripes, rubber grips and a radiation tag. Every shot clicks like a Geiger counter.',
      body: { tex: (x, s) => P.stripes(x, s, '#e8c020', '#151515', 4), r: 0.5, m: 0.25, env: 0.3 },
      parts: { tex: (x, s, R) => P.base(x, s, R, '#141414', 900, 0.1), r: 0.5, m: 0.5, env: 0.4 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#d6b020', 600, 0.08), r: 0.85, m: 0 },
      charm: 'tag', flash: 0xd0ff40, tracer: 0xd0ff50, kill: 'gas', snd: 'hazmat',
      aura: [{ icon: 8, mode: 'rise', n: 5, col: [0xb0ff40], size: [0.008, 0.014], life: [1.2, 2], blend: 'add', a: 0.9 }],
    }),
    S('sludge', 'Sludge', 'toxic', 'rare', {
      desc: 'Dredged out of the sewer: olive muck that never dries, rusted fittings and a leaking barrel. It drips.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#3a4220', 1200, 0.14); P.splatter(x, s, R, 'rgba(70,90,20,0.8)', 8); P.drips(x, s, R, 'rgba(110,140,30,0.9)', 7); }, r: 0.25, m: 0.1, env: 0.4 },
      parts: { tex: (x, s, R) => P.rust(x, s, R), r: 0.85, m: 0.4 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#2a2a18', 1600, 0.18), r: 0.7, m: 0 },
      charm: 'barrel', flash: 0xa0c040, tracer: 0x90b030, kill: 'sludge', snd: 'sludge',
      aura: [{ icon: 15, mode: 'drip', n: 5, col: [0x6a8a20, 0x4a6a10], size: [0.012, 0.02], life: [1.6, 2.6], blend: 'normal', a: 1 }],
    }),
    S('biohazard', 'Biohazard', 'toxic', 'epic', {
      desc: 'Black composite stamped with glowing biohazard marks that breathe, a vial of something alive and toxic bubbles. Kills burst into a gas cloud.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#0e110e', 1000, 0.1); if (g) P.fill(x, s, '#000'); P.lattice(x, s, 3, 22, SH.biohaz, g ? '#70ff40' : '#3a8a20'); }, glow: true, r: 0.45, m: 0.3, e: 0x60ff40, ei: 1, env: 0.4, anim: 'breathe' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#2a302a', 0.06), r: 0.35, m: 0.85, env: 0.7 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#142014', 900, 0.1), r: 0.8, m: 0 },
      charm: 'vial', flash: 0x60ff40, tracer: 0x60ff40, kill: 'biohaz', snd: 'biohazard', gap: 110,
      aura: [{ icon: 11, mode: 'rise', n: 8, col: [0x80ff60, 0xc0ff80], size: [0.01, 0.02], life: [1.2, 2.2], blend: 'add', a: 0.8 },
        { icon: 7, mode: 'rise', n: 5, col: [0x3a6a1a], size: [0.035, 0.06], life: [1.6, 2.6], blend: 'normal', a: 0.35 }],
    }),
    S('meltdown', 'Meltdown', 'toxic', 'legendary', {
      desc: 'Lead-black casing split by cracks of reactor green that surge and flare, a live core spinning in its cage, sparks and fallout. Kills go critical.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#121612', 1400, 0.14); if (g) P.fill(x, s, '#000'); P.cracks(x, s, R, g ? '#a0ff50' : '#4aa020', 14, 2.8); }, glow: true, r: 0.45, m: 0.6, e: 0x80ff40, ei: 1.6, env: 0.5, anim: 'surge' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#3a3c32', 0.07), r: 0.35, m: 0.85, env: 0.7 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#0a0c0a', 1400, 0.12), r: 0.7, m: 0.2 },
      charm: 'core', flash: 0xa0ff60, tracer: 0x90ff40, kill: 'meltdown', snd: 'meltdown', gap: 100,
      aura: [{ icon: 8, mode: 'rise', n: 12, col: [0xa0ff40, 0x60ff20, 0xe0ffa0], size: [0.008, 0.016], life: [1, 1.8], blend: 'add', a: 1 },
        { icon: 7, mode: 'rise', n: 6, col: [0x283818], size: [0.04, 0.06], life: [1.6, 2.6], blend: 'normal', a: 0.4 },
        { icon: 8, mode: 'spark', n: 5, col: [0xe0ffa0, 0xffffff], size: [0.01, 0.018], life: [0.05, 0.12], blend: 'add', a: 1 }],
    }),
    // ---------------- Frostbite ----------------
    S('rime', 'Rime', 'frost', 'rare', {
      desc: 'Cold steel grown over with feathery frost, grey wool on the grip and an icicle that never melts. Your breath fogs off it.',
      body: { tex: (x, s, R) => { P.brushed(x, s, R, '#8a9cb0', 0.07); P.frost(x, s, R, 'rgba(240,250,255,0.75)', 9); }, r: 0.3, m: 0.75, env: 1 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#d8e4ee', 0.05), r: 0.18, m: 0.95, env: 1.1 },
      furn: { tex: (x, s, R) => P.fluff(x, s, R, '#6a7078'), r: 0.95, m: 0 },
      charm: 'icicle', flash: 0xc8ecff, tracer: 0xc8f0ff, kill: 'frost', snd: 'rime',
      aura: [{ icon: 7, mode: 'rise', n: 5, col: [0xe0f4ff, 0xc8e8ff], size: [0.03, 0.05], life: [1.6, 2.6], blend: 'add', a: 0.25 }],
    }),
    S('snowfall', 'Snowfall', 'frost', 'rare', {
      desc: 'Midnight blue under a flurry of snowflakes, a red and white knitted grip, a silver snowflake that turns and snow that keeps falling. Kills burst into snow and sleigh bells.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#13234a', 600, 0.08); P.scatter(x, s, R, 18, 4, 9, SH.snowflake, 'rgba(240,248,255,0.92)'); }, r: 0.4, m: 0.2, env: 0.5 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#d8dce6', 0.05), r: 0.16, m: 1, env: 1.2 },
      furn: { tex: (x, s, R) => P.knit(x, s, R, '#b01822', '#f2ece0'), r: 0.95, m: 0 },
      charm: 'snowflake', flash: 0xe8f4ff, tracer: 0xffffff, kill: 'snow', snd: 'snowfall',
      aura: [{ icon: 1, mode: 'fall', n: 9, col: [0xffffff, 0xe0f0ff], size: [0.01, 0.018], life: [2.2, 3.4], blend: 'add', a: 0.9, spin: 1 }],
    }),
    S('glacier', 'Glacier', 'frost', 'epic', {
      desc: 'Clear blue ice cut into facets and lit from inside, frosted silver and a cluster of crystals that glints. Kills shatter like a frozen lake.',
      body: { tex: (x, s, R, g) => { P.stained(x, s, R, ICE, g ? '#000' : '#eef9ff', 1.6); if (!g) P.frost(x, s, R, 'rgba(255,255,255,0.35)', 5); }, glow: true, r: 0.06, m: 0.2, e: 0x9adcff, ei: 0.45, env: 1.2, anim: 'breathe' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#e4eef6', 0.04), r: 0.14, m: 1, env: 1.3 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#3a5878', 700, 0.08), r: 0.4, m: 0.1, env: 0.5 },
      charm: 'crystal', flash: 0x9adcff, tracer: 0x90d8ff, kill: 'iceshards', snd: 'glacier', gap: 120,
      aura: [{ icon: 1, mode: 'orbit', n: 6, col: [0xc8f0ff, 0xffffff], size: [0.012, 0.02], life: [1.4, 2.2], blend: 'add', a: 0.9, spin: 1 },
        { icon: 7, mode: 'fall', n: 4, col: [0xc8e8ff], size: [0.03, 0.05], life: [1.8, 2.6], blend: 'add', a: 0.2 }],
    }),
    S('zero', 'Absolute Zero', 'frost', 'legendary', {
      desc: 'Black ice split by blue frost that creeps and pulses, a star of ice spinning round a cold blue heart, snowflakes circling. Kills freeze solid and shatter, and the air rings.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#070c16', 1200, 0.12); if (g) P.fill(x, s, '#000'); P.frost(x, s, R, g ? '#7ae8ff' : 'rgba(120,200,255,0.8)', 8); P.cracks(x, s, R, g ? '#c0f6ff' : '#5ab0e8', 6, 1.6); }, glow: true, r: 0.18, m: 0.55, e: 0x50d8ff, ei: 1.4, env: 0.9, anim: 'surge' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#c8d4e4', 0.05), r: 0.12, m: 1, env: 1.3 },
      furn: { tex: (x, s, R, g) => { P.base(x, s, R, '#0c1424', 1000, 0.1); if (g) P.fill(x, s, '#000'); P.scatter(x, s, R, 10, 3, 6, SH.snowflake, g ? '#60d0ff' : '#5a7ea8'); }, glow: true, r: 0.6, m: 0.1, e: 0x40c0ff, ei: 0.8, anim: 'breathe' },
      charm: 'icecore', flash: 0x80e0ff, tracer: 0x70d8ff, kill: 'freeze', snd: 'zero', gap: 110,
      aura: [{ icon: 1, mode: 'orbit', n: 8, col: [0xa8ecff, 0xffffff], size: [0.012, 0.022], life: [1.4, 2.4], blend: 'add', a: 0.95, spin: 1 },
        { icon: 7, mode: 'fall', n: 5, col: [0x80c8f0], size: [0.035, 0.055], life: [1.6, 2.6], blend: 'add', a: 0.22 },
        { icon: 8, mode: 'spark', n: 4, col: [0xc0f4ff, 0xffffff], size: [0.008, 0.014], life: [0.06, 0.14], blend: 'add', a: 1 }],
    }),
    // ---------------- Infernal ----------------
    S('cinder', 'Cinder', 'infernal', 'rare', {
      desc: 'Charred black and still burning: embers glow and flicker all over it, a coal smoulders in a little iron cage, sparks drift up.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#14100e', 1600, 0.16); if (g) P.fill(x, s, '#000'); P.cracks(x, s, R, g ? '#ff6a1a' : '#5a1a08', 5, 1.2); P.scatter(x, s, R, 60, 0.8, 2.2, SH.dot, g ? '#ffa040' : '#6a2008'); }, glow: true, r: 0.85, m: 0.1, e: 0xff6a20, ei: 1, anim: 'flicker' },
      parts: { tex: (x, s, R) => P.base(x, s, R, '#2a2624', 1600, 0.16), r: 0.6, m: 0.7, env: 0.4 },
      furn: { tex: (x, s, R) => P.wood(x, s, R, '#1a120c', '0,0,0'), r: 0.9, m: 0 },
      charm: 'brazier', flash: 0xff8a30, tracer: 0xff9a40, kill: 'embers', snd: 'cinder',
      aura: [{ icon: 8, mode: 'rise', n: 9, col: [0xff8a30, 0xffb050, 0xff5a10], size: [0.006, 0.012], life: [1, 1.8], blend: 'add', a: 1, speed: 0.09 }],
    }),
    S('brimstone', 'Brimstone', 'infernal', 'rare', {
      desc: 'Sulphur-yellow rock crusted in soot, scorched iron and a little black pitchfork. It smells of struck matches; kills go up in yellow smoke.',
      body: { tex: (x, s, R) => { P.soft(x, s, R, '#b89a2a', 40, 'rgba(240,220,90,0.5)', 'rgba(70,50,10,0.55)', 8, 34); P.cracks(x, s, R, 'rgba(40,26,8,0.8)', 10, 1.8); P.splatter(x, s, R, 'rgba(26,20,14,0.55)', 5); P.noise(x, s, R, 1400, 0.18); }, r: 0.9, m: 0, env: 0.2 },
      parts: { tex: (x, s, R) => P.rust(x, s, R), r: 0.85, m: 0.4 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#1e1812', 1800, 0.2), r: 0.9, m: 0 },
      charm: 'pitchfork', flash: 0xffd040, tracer: 0xffc830, kill: 'sulfur', snd: 'brimstone',
      aura: [{ icon: 7, mode: 'rise', n: 5, col: [0xc8b040, 0x8a7a28], size: [0.03, 0.05], life: [1.8, 2.8], blend: 'normal', a: 0.3 }],
    }),
    S('hellforged', 'Hellforged', 'infernal', 'epic', {
      desc: 'Black iron hammered on a devil\'s anvil and cut with runes that glow like a forge being worked, a red-hot iron seal hanging off it. Kills burst into hellfire with an anvil strike.',
      body: { tex: (x, s, R, g) => { P.brushed(x, s, R, '#1e1c1c', 0.08); P.scratches(x, s, R, 'rgba(255,255,255,0.05)', 30); if (g) P.fill(x, s, '#000'); P.lattice(x, s, 4, 9, SH.rune, g ? '#ff7a20' : '#8a2a08'); }, glow: true, r: 0.42, m: 0.8, e: 0xff5a10, ei: 1.3, env: 0.6, anim: 'breathe' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#4a4644', 0.07), r: 0.35, m: 0.9, env: 0.7 },
      furn: { tex: (x, s, R) => P.cord(x, s, R, '#2a1610', '#120806', 9), r: 0.85, m: 0 },
      charm: 'seal', flash: 0xff6a20, tracer: 0xff6a20, kill: 'hellfire', snd: 'hellforged', gap: 120,
      aura: [{ icon: 8, mode: 'rise', n: 8, col: [0xff7a20, 0xffb040], size: [0.008, 0.014], life: [1, 1.8], blend: 'add', a: 1 },
        { icon: 7, mode: 'rise', n: 4, col: [0x2a1410], size: [0.04, 0.06], life: [1.6, 2.4], blend: 'normal', a: 0.35 }],
    }),
    S('inferno', 'Inferno', 'infernal', 'legendary', {
      desc: 'Molten rock that keeps flowing: black crust floating on glowing lava, a skull burning with a living flame, fire licking up off it all. Kills erupt, and something down below roars.',
      body: { tex: (x, s, R, g) => P.stained(x, s, R, g ? ['#000000'] : CRUST, g ? '#ff7018' : '#ff8a20', 3.2), glow: true, r: 0.7, m: 0.2, e: 0xff5010, ei: 1.8, env: 0.3, anim: 'flow' },
      parts: { tex: (x, s, R) => P.base(x, s, R, '#1a1412', 1600, 0.16), r: 0.5, m: 0.8, env: 0.5 },
      furn: { tex: (x, s, R, g) => { P.base(x, s, R, '#120c0a', 1600, 0.16); if (g) P.fill(x, s, '#000'); P.cracks(x, s, R, g ? '#ff6a10' : '#7a2808', 8, 1.8); }, glow: true, r: 0.85, m: 0, e: 0xff5010, ei: 1.1, anim: 'surge' },
      charm: 'flameskull', flash: 0xff6a10, tracer: 0xff5a10, kill: 'inferno', snd: 'inferno', gap: 130,
      aura: [{ icon: 2, mode: 'rise', n: 10, col: [0xff5a10, 0xff9a30, 0xffd060], size: [0.014, 0.026], life: [0.6, 1.1], blend: 'add', a: 0.9, speed: 0.08 },
        { icon: 8, mode: 'rise', n: 8, col: [0xffa040, 0xff6010], size: [0.006, 0.012], life: [1, 1.8], blend: 'add', a: 1, speed: 0.1 },
        { icon: 7, mode: 'rise', n: 5, col: [0x1a0c08], size: [0.04, 0.07], life: [1.6, 2.6], blend: 'normal', a: 0.4 }],
    }),
    // ---------------- Midway ----------------
    S('bigtop', 'Big Top', 'carnival', 'rare', {
      desc: 'Circus-tent stripes in red and cream with little gold stars, gold trim and a red balloon on a string. Every kill honks.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#c41a22', 400, 0.06); P.bands(x, s, '#f4ead4', 4, 0.5); P.scatter(x, s, R, 10, 3, 5, SH.star, '#f2c250', true); }, r: 0.45, m: 0.05, env: 0.4 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#e2b84a', 0.05), r: 0.25, m: 0.95, env: 1 },
      furn: { tex: (x, s, R) => P.base(x, s, R, '#f4ead4', 500, 0.06), r: 0.6, m: 0 },
      charm: 'balloon', flash: 0xffd040, tracer: 0xff4040, kill: 'confetti', snd: 'bigtop',
      aura: [{ icon: 14, mode: 'rise', n: 5, col: [0xffd040, 0xffffff], size: [0.01, 0.016], life: [1.2, 2], blend: 'add', a: 0.9, spin: 1 }],
    }),
    S('admitone', 'Admit One', 'carnival', 'rare', {
      desc: 'A drift of old cream and yellow tickets printed ADMIT ONE over and over on carnival red, red velvet-rope grips, brass, and a ticket stub that flutters. Kills throw a handful of tickets.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#a81c26', 900, 0.1); P.scatter(x, s, R, 22, 18, 25, SH.ticket, (c) => (c < 0.55 ? '#f2e6c8' : '#f2d27a'), true, '#9a1420'); P.noise(x, s, R, 900, 0.1, '255,250,230', '90,60,20'); }, r: 0.8, m: 0, env: 0.2 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#b08d3c', 0.07), r: 0.3, m: 0.9, env: 0.9 },
      furn: { tex: (x, s, R) => P.velvet(x, s, R, '#7a0a14'), r: 0.9, m: 0 },
      charm: 'ticket', flash: 0xffe0a0, tracer: 0xffd080, kill: 'tickets', snd: 'admitone',
      aura: [{ icon: 10, mode: 'fall', n: 5, col: [0xe8d8b0, 0xc8303a], size: [0.008, 0.012], life: [2, 3], blend: 'normal', a: 0.9, spin: 1 }],
    }),
    S('funhouse', 'Funhouse', 'carnival', 'epic', {
      desc: 'Black and white rings that pull you in, glowing magenta and always moving, mirror-chrome trim and a pinwheel that never stops. Kills spin away in a spiral.',
      body: { tex: (x, s, R, g) => P.hypno(x, s, g ? '#000000' : '#f2f0f4', g ? '#ff30c8' : '#0c0a10', 6), glow: true, r: 0.25, m: 0.15, e: 0xff40d0, ei: 0.8, env: 0.5, anim: 'flow' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#e8eaf0', 0.03), r: 0.05, m: 1, env: 1.5 },
      furn: { tex: (x, s) => P.stripes(x, s, '#1a1a22', '#ff40d0', 6), r: 0.5, m: 0.05 },
      charm: 'pinwheel', flash: 0xff50d8, tracer: 0xff50d8, kill: 'spiral', snd: 'funhouse', gap: 120,
      aura: [{ icon: 14, mode: 'orbit', n: 6, col: [0xff40d0, 0xffffff, 0x40e0ff], size: [0.01, 0.018], life: [1.4, 2.2], blend: 'add', a: 0.9, spin: 1 },
        { icon: 11, mode: 'rise', n: 4, col: [0xffffff, 0xffb0f0], size: [0.012, 0.02], life: [1.2, 2], blend: 'normal', a: 0.8 }],
    }),
    S('jester', 'Grinning Jester', 'carnival', 'legendary', {
      desc: 'Harlequin diamonds in violet, green and gold that glow and shift colour, a jester\'s cap whose bells bounce, stars and confetti all round it. Every tracer a different colour; kills burst into confetti, and somebody laughs.',
      body: { tex: (x, s, R, g) => { P.harlequin(x, s, g ? ['#000', '#000', '#5a2ab0', '#2ab050'] : ['#3a1260', '#164a26', '#6a2ad0', '#22a050'], 4, g ? '#ffd040' : '#e8c050'); if (!g) P.noise(x, s, R, 500, 0.06); }, glow: true, r: 0.3, m: 0.3, e: 0xffffff, ei: 0.9, env: 0.7, anim: 'hue' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#f2c250', 0.05), r: 0.2, m: 1, env: 1.2 },
      furn: { tex: (x, s, R) => P.velvet(x, s, R, '#2a0a3a'), r: 0.9, m: 0 },
      charm: 'jesterhat', flash: 0xd060ff, tracer: 'jester', kill: 'jester', snd: 'jester', gap: 110,
      aura: [{ icon: 14, mode: 'orbit', n: 7, col: [0xffd040, 0xb060ff, 0x40e070], size: [0.012, 0.02], life: [1.4, 2.4], blend: 'add', a: 0.95, spin: 1 },
        { icon: 10, mode: 'fall', n: 8, col: [0xff4080, 0xffd040, 0x40c0ff, 0x60ff80, 0xb060ff], size: [0.006, 0.01], life: [1.6, 2.6], blend: 'normal', a: 1, spin: 1 }],
    }),
  ];
  SS.WSKIN = {}; for (const k of SS.WSKINS) SS.WSKIN[k.id] = k;

  // ======================= materials =======================
  let ENV = null;
  function env() { // a soft studio reflection so polished skins (silver, chrome, gold, lacquer) read as polished
    if (ENV) return ENV;
    const face = (top, bot, spot) => SS.canvas(64, 64, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (spot) { const r = x.createRadialGradient(w * spot[0], h * spot[1], 0, w * spot[0], h * spot[1], w * 0.4); r.addColorStop(0, 'rgba(255,250,240,0.9)'); r.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); }
    });
    const side = (sp) => face('#8a8690', '#151218', sp);
    ENV = new THREE.CubeTexture([side([0.3, 0.3]), side(null), face('#d8d4dc', '#d8d4dc', [0.5, 0.5]), face('#0a080a', '#0a080a'), side([0.7, 0.35]), side(null)]);
    ENV.needsUpdate = true; return ENV;
  }
  const TSZ = 256;
  function texOf(fn, seed, glow) { const R = mul32(seed), t = SS.tex(TSZ, TSZ, (x, s) => fn(x, s, R, glow)); t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  const MATS = {};
  function skinMats(id) {
    if (MATS[id]) return MATS[id];
    const sk = SS.WSKIN[id], seed = hash(id), out = { anim: [] };
    ['body', 'parts', 'furn'].forEach((slot, i) => {
      const sp = sk[slot], sd = seed + (i + 1) * 7919;
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texOf(sp.tex, sd, false), roughness: sp.r, metalness: sp.m });
      if (sp.glow) { m.emissive.setHex(sp.e || 0xffffff); m.emissiveMap = texOf(sp.tex, sd, true); m.emissiveIntensity = sp.ei || 1; }
      if (sp.env) { m.envMap = env(); m.envMapIntensity = sp.env; }
      if (sp.opacity !== undefined) { m.transparent = true; m.opacity = sp.opacity; m.depthWrite = sp.opacity > 0.7; } // ghost and ice (Mythic)
      m.userData.ei = m.emissiveIntensity; m.userData.anim = sp.anim || null; m.name = 'skin_' + id + '_' + slot;
      out[slot] = m; if (sp.anim) out.anim.push(m);
    });
    // dark: the skin's trim, deep in shadow, for slots, ports, serrations and bores, so even the recesses wear the skin
    const dk = out.parts.clone(); dk.color.multiplyScalar(0.3); dk.emissive.setHex(0); dk.emissiveMap = null; dk.emissiveIntensity = 0; dk.userData = { ei: 0, anim: null }; dk.name = 'skin_' + id + '_dark';
    if (dk.envMap) dk.envMapIntensity *= 0.5;
    out.dark = dk;
    if (out.anim.length) out.hook = () => { const t = performance.now() / 1000; for (const m of out.anim) animMat(m, t); };
    if (sk.post) sk.post(out); // (Mythic skins finish their own materials)
    return (MATS[id] = out);
  }
  function animMat(m, t) { // idempotent for a given time: safe to run from every mesh that wears the material
    const a = m.userData.anim, e0 = m.userData.ei;
    if (typeof a === 'function') a(m, t, e0);
    else if (a === 'beat') { const b = Math.pow(Math.max(0, Math.sin(t * 4.2)), 8) + Math.pow(Math.max(0, Math.sin(t * 4.2 - 0.7)), 10) * 0.6; m.emissiveIntensity = e0 * (0.45 + b * 1.1); }
    else if (a === 'breathe') m.emissiveIntensity = e0 * (0.65 + 0.35 * Math.sin(t * 1.8));
    else if (a === 'surge') { const k = Math.sin(t * 2.3) * 0.5 + Math.sin(t * 5.7) * 0.25 + Math.sin(t * 13.1) * 0.12; m.emissiveIntensity = e0 * (0.75 + k * 0.6); }
    else if (a === 'flicker') m.emissiveIntensity = e0 * (0.78 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23) * 0.08 - (Math.sin(t * 61) > 0.97 ? 0.3 : 0));
    else if (a === 'blink') { const p = (t * 0.45) % 1; m.emissiveIntensity = p > 0.93 ? e0 * 0.04 : e0 * (0.85 + 0.15 * Math.sin(t * 3)); }
    else if (a === 'flow') { m.map.offset.set(t * 0.05, t * 0.11); m.emissiveIntensity = e0 * (0.85 + 0.15 * Math.sin(t * 2.5)); }
    else if (a === 'hue') { m.color.setHSL((t * 0.07) % 1, 0.55, 0.86); m.emissiveIntensity = e0 * (0.7 + 0.3 * Math.sin(t * 2)); }
    else if (a === 'glitch') {
      const f = Math.floor(t * 9), r = mul32(f * 31 + 7)();
      if (r < 0.3) { m.map.offset.set(((r * 7919) % 1) * 0.5, 0); m.emissive.setHex([0xff40ff, 0x40ffff, 0x60ff80, 0xffffff][f % 4]); m.emissiveIntensity = e0 * 1.4; }
      else { m.map.offset.set(0, 0); m.emissive.setHex(0xffffff); m.emissiveIntensity = e0; }
    }
  }
  // which melee material is which part of the weapon
  const MSLOT = {};
  for (const n of ['edge', 'edgeClean', 'satin', 'cleaverSteel', 'cleaverEdge', 'burnish', 'hamon', 'knife', 'face', 'forged', 'galv', 'malleable', 'coat']) MSLOT[n] = 'body';
  for (const n of ['ash', 'hickory', 'walnut', 'charWood', 'tape', 'duct', 'leather', 'ito', 'rubber', 'fiberglass', 'boneT']) MSLOT[n] = 'furn';
  for (const n of ['axePaint', 'barPaint', 'paintBlack', 'habaki', 'shakudo', 'gold', 'brass', 'nail', 'wire']) MSLOT[n] = 'parts';
  MSLOT.ember = 'body'; MSLOT.hole = 'dark';

  // Guns are boxes and cylinders, each with its own 0..1 UVs, so a pattern would stretch along a long slide and shrink on
  // a small part. Skinned parts get UVs projected from the gun's own space instead (by the side each face looks at):
  // one even 10 cm tile everywhere, continuous from part to part.
  const UVC = new Map(), TILE = 0.1;
  function boxUV(geo, mw, sided) { // sided: logos and words read the right way round on both sides of the gun
    const key = geo.uuid + (sided ? '|s|' : '|') + mw.elements.map((v) => Math.round(v * 1e4)).join(',');
    let out = UVC.get(key); if (out) return out;
    out = geo.clone(); if (!out.attributes.normal) out.computeVertexNormals();
    const pos = out.attributes.position, nor = out.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(mw), p = new V3(), n = new V3(), uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mw); n.fromBufferAttribute(nor, i).applyMatrix3(nm);
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); let u, v;
      if (ax >= ay && ax >= az) { u = sided && n.x < 0 ? -p.z : p.z; v = p.y; } else if (ay >= az) { u = p.z; v = p.x; } else { u = p.x; v = p.y; }
      uv[i * 2] = u / TILE; uv[i * 2 + 1] = v / TILE;
    }
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    UVC.set(key, out); return out;
  }

  // ======================= sprites: the aura around a gun and the kill effects =======================
  let ATLAS = null;
  const XSPR = []; // more sprites (cells 16 to 63), painted by other files through SkinKit.sprite before the atlas is first used
  function atlas() { // white sprites four to a row (16 rows), tinted per sprite; the first 16: heart, sparkle, petal, bat (two frames), skull, ghost, smoke, glow, paw, pixel, bubble, cross, eye, star, drop
    if (ATLAS) return ATLAS;
    const c = SS.canvas(256, 1024, (x) => {
      const W = '#ffffff', cell = (i, fn) => { x.save(); x.translate((i % 4) * 64 + 32, Math.floor(i / 4) * 64 + 32); fn(); x.restore(); };
      const glowC = (r, a0) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,255,255,${a0})`); g.addColorStop(0.25, `rgba(255,255,255,${a0 * 0.3})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); };
      cell(0, () => SH.heart(x, 0, 2, 24, 0, W));
      cell(1, () => { glowC(26, 0.9); SH.star(x, 0, 0, 28, 0, W, 4, 0.16); });
      cell(2, () => { SH.petal(x, 0, 0, 25, 0.5, W); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-8, -18); x.quadraticCurveTo(2, 0, 8, 18); x.stroke(); });
      cell(3, () => SH.bat(x, 0, 0, 28, 0, W));
      cell(4, () => { x.scale(0.5, 1.15); SH.bat(x, 0, 0, 28, 0, W); });
      cell(5, () => SH.skull(x, 0, 2, 26, 0, W, 'rgba(0,0,0,1)'));
      cell(6, () => SH.ghost(x, 0, 0, 27, 0, W, 'rgba(0,0,0,0.9)'));
      cell(7, () => { for (let i = 0; i < 7; i++) { const px = rnd(-8, 8), py = rnd(-8, 8), r = rnd(12, 20), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); } });
      cell(8, () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,0.8)'); g.addColorStop(0.5, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); });
      cell(9, () => SH.paw(x, 0, 2, 26, 0, W));
      cell(10, () => { x.fillStyle = W; x.fillRect(-20, -20, 40, 40); });
      cell(11, () => { x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 3; x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.arc(0, 0, 24, 0, TAU); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.ellipse(-9, -9, 6, 4, -0.7, 0, TAU); x.fill(); });
      cell(12, () => SH.cross(x, 0, 0, 26, 0, W));
      cell(13, () => SH.eye(x, 0, 0, 28, 0, W, '#8a8a8a'));
      cell(14, () => SH.star(x, 0, 2, 27, 0, W));
      cell(15, () => SH.drop(x, 0, 0, 24, 0, W));
      XSPR.forEach((fn, k) => cell(16 + k, () => fn(x, W)));
    });
    ATLAS = new THREE.CanvasTexture(c); ATLAS.minFilter = THREE.LinearMipmapLinearFilter; return ATLAS;
  }
  const VS = `attribute float size; attribute float alpha; attribute float frame; attribute float rot; attribute vec3 tint;
    uniform float uH; varying float vA; varying float vF; varying float vR; varying vec3 vT;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = size * projectionMatrix[1][1] * uH * 0.5 / max(0.001, -mv.z); vA = alpha; vF = frame; vR = rot; vT = tint; }`;
  const FS = `uniform sampler2D uMap; varying float vA; varying float vF; varying float vR; varying vec3 vT;
    void main() { if (vA < 0.004) discard; vec2 p = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + 0.5;
      if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
      float f = floor(vF + 0.5); vec2 uv = vec2((mod(f, 4.0) + p.x) / 4.0, 1.0 - (floor(f / 4.0) + p.y) / 16.0);
      vec4 t = texture2D(uMap, uv); float a = t.a * vA; if (a < 0.01) discard; gl_FragColor = vec4(t.rgb * vT, a); }`;
  function pointMat(add) { return new THREE.ShaderMaterial({ uniforms: { uMap: { value: atlas() }, uH: { value: innerHeight } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }); }
  const AMAT = {};
  const amat = (add) => AMAT[add ? 'a' : 'n'] || (AMAT[add ? 'a' : 'n'] = pointMat(add));
  function pointsGeo(n) { const g = new THREE.BufferGeometry(); for (const [k, w] of ATTR) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * w), w).setUsage(THREE.DynamicDrawUsage)); return g; }

  // ---- the aura: a few sprites living in the gun's own space (so they stay with it), "up" taken from the world ----
  function spawn(st, geo, i, U) {
    const L = st.L, c = st.c, h = st.h, A = geo.attributes, P3 = A.position.array, T = A.tint.array, V = st.vel, B = st.base;
    st.life[i] = 0; st.max[i] = rnd(L.life[0], L.life[1]); st.s0[i] = rnd(L.size[0], L.size[1]) * st.mul; st.ph[i] = Math.random() * TAU;
    TC.setHex(pick(L.col)); T[i * 3] = TC.r; T[i * 3 + 1] = TC.g; T[i * 3 + 2] = TC.b;
    A.frame.array[i] = L.icon === 'bat' ? 3 : L.icon; A.rot.array[i] = L.spin ? Math.random() * TAU : 0;
    let x = c.x + rnd(-1, 1) * h.x, y = c.y + rnd(-1, 1) * h.y, z = c.z + rnd(-1, 1) * h.z, vx = 0, vy = 0, vz = 0;
    switch (L.mode) {
      case 'rise': { const sp = L.speed || 0.05; vx = U.x * sp + rnd(-0.008, 0.008); vy = U.y * sp; vz = U.z * sp + rnd(-0.008, 0.008); break; }
      case 'fall': { const up = h.y + 0.02 + rnd(0, 0.04); x = c.x + rnd(-1, 1) * h.x + U.x * up; y = c.y + U.y * up; z += U.z * up; vx = -U.x * 0.035; vy = -U.y * 0.035; vz = -U.z * 0.035; break; }
      case 'orbit': { B[i * 3] = Math.random() * TAU; B[i * 3 + 1] = Math.max(h.x, h.y) + rnd(0.012, 0.03); B[i * 3 + 2] = (Math.random() < 0.5 ? -1 : 1) * rnd(1.4, 2.4); vz = rnd(-0.02, 0.02); break; }
      case 'flap': { x = c.x + rnd(-0.5, 0.5) * h.x; y = c.y + rnd(-0.5, 0.5) * h.y; const d = rdir(rnd(0.06, 0.11)); vx = d.x + U.x * 0.03; vy = d.y + U.y * 0.03; vz = d.z * 0.6 + U.z * 0.03; break; }
      case 'glitch': case 'spark': { x = c.x + rnd(-1.05, 1.05) * h.x; y = c.y + rnd(-1.05, 1.05) * h.y; break; }
      case 'drip': { x = c.x + rnd(-0.8, 0.8) * h.x; y = st.min.y; z = c.z + rnd(-0.8, 0.8) * h.z; break; }
      case 'blink': { const a = Math.random() * TAU; x = c.x + Math.cos(a) * (h.x + rnd(0.015, 0.035)); y = c.y + Math.sin(a) * (h.y + rnd(0.015, 0.035)); break; }
      case 'inward': { const d = rdir(1), R0 = rnd(0.1, 0.16), m = st.max[i]; x = c.x + d.x * R0; y = c.y + d.y * R0; z = c.z + d.z * R0 * 1.5; vx = -d.x * R0 / m; vy = -d.y * R0 / m; vz = -d.z * R0 * 1.5 / m; break; }
    }
    P3[i * 3] = x; P3[i * 3 + 1] = y; P3[i * 3 + 2] = z; V[i * 3] = vx; V[i * 3 + 1] = vy; V[i * 3 + 2] = vz;
  }
  function tickLayer(pts, st, renderer) {
    const now = performance.now(), dt = Math.min(0.05, (now - st.last) / 1000); if (dt < 0.004) return; st.last = now;
    renderer.getDrawingBufferSize(V2); pts.material.uniforms.uH.value = V2.y;
    pts.matrixWorld.decompose(TP, TQ, TS3); TU.set(0, 1, 0).applyQuaternion(TQ.invert());
    const geo = pts.geometry, A = geo.attributes, L = st.L, P3 = A.position.array, Sz = A.size.array, Al = A.alpha.array, F = A.frame.array, Ro = A.rot.array, V = st.vel, B = st.base, c = st.c;
    const fade = (st.gun.userData.adsFade === undefined ? 1 : st.gun.userData.adsFade) * (L.a || 1);
    for (let i = 0; i < st.n; i++) {
      st.life[i] += dt; if (st.life[i] >= st.max[i]) spawn(st, geo, i, TU);
      const k = st.life[i] / st.max[i], i3 = i * 3; let a = Math.min(1, k / 0.15) * Math.min(1, (1 - k) / 0.35), s = st.s0[i];
      switch (L.mode) {
        case 'orbit': { B[i3] += B[i3 + 2] * dt; P3[i3] = c.x + Math.cos(B[i3]) * B[i3 + 1]; P3[i3 + 1] = c.y + Math.sin(B[i3]) * B[i3 + 1]; P3[i3 + 2] += V[i3 + 2] * dt; if (L.spin) Ro[i] += dt * 1.5; break; }
        case 'fall': { const sw = Math.cos(st.life[i] * 2.6 + st.ph[i]) * 0.02; P3[i3] += (V[i3] + sw) * dt; P3[i3 + 1] += V[i3 + 1] * dt; P3[i3 + 2] += V[i3 + 2] * dt; Ro[i] += dt * 1.6; break; }
        case 'flap': { P3[i3] += V[i3] * dt; P3[i3 + 1] += V[i3 + 1] * dt; P3[i3 + 2] += V[i3 + 2] * dt; F[i] = 3 + (Math.floor(st.life[i] * 14 + st.ph[i]) % 2); s *= 0.6 + 0.4 * Math.min(1, k * 3); break; }
        case 'glitch': { a = k < 0.85 ? 1 : 0; P3[i3] += rnd(-0.002, 0.002); P3[i3 + 1] += rnd(-0.002, 0.002); if (Math.random() < 0.15) s *= 1.6; break; }
        case 'spark': { a = 1 - k; s *= 1 - k * 0.5; break; }
        case 'drip': {
          if (k < 0.45) { s *= 0.3 + (k / 0.45) * 0.7; a = 1; }
          else { const fk = (k - 0.45) * st.max[i] * 0.5; P3[i3] -= TU.x * fk * dt; P3[i3 + 1] -= TU.y * fk * dt; P3[i3 + 2] -= TU.z * fk * dt; a = Math.min(1, (1 - k) / 0.3); }
          break;
        }
        case 'blink': { if ((k > 0.5 && k < 0.56) || (k > 0.72 && k < 0.76)) a *= 0.05; break; }
        default: { P3[i3] += V[i3] * dt; P3[i3 + 1] += V[i3 + 1] * dt; P3[i3 + 2] += V[i3 + 2] * dt; if (L.spin) Ro[i] += dt * 1.2; s *= 0.75 + 0.25 * k; }
      }
      Sz[i] = s; Al[i] = a * fade;
    }
    for (const [k] of ATTR) A[k].needsUpdate = true;
  }
  function auraLayer(L, box, mul, gun) {
    const n = SS.mobile ? Math.max(2, Math.ceil(L.n * 0.6)) : L.n, geo = pointsGeo(n);
    const pts = new THREE.Points(geo, amat(L.blend === 'add')); pts.frustumCulled = false; pts.renderOrder = 2; pts.raycast = NOOP;
    const st = { L, n, c: box.getCenter(new V3()), h: box.getSize(new V3()).multiplyScalar(0.5), min: box.min.clone(), mul, gun, last: 0,
      life: new Float32Array(n), max: new Float32Array(n), vel: new Float32Array(n * 3), s0: new Float32Array(n), ph: new Float32Array(n), base: new Float32Array(n * 3) };
    const up = new V3(0, 1, 0);
    for (let i = 0; i < n; i++) { spawn(st, geo, i, up); st.life[i] = st.max[i] * Math.random(); }
    pts.onBeforeRender = (r) => tickLayer(pts, st, r);
    pts.userData.skinAura = true;
    return pts;
  }

  // ======================= charms =======================
  const CM = {};
  const cm = (k, make) => CM[k] || (CM[k] = make());
  const std = (color, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra || {}));
  const C = {
    silver: () => cm('silver', () => std(0xd8d8e4, 0.16, 1, { envMap: env(), envMapIntensity: 1.3 })),
    chrome: () => cm('chrome', () => std(0xe8eaf0, 0.08, 1, { envMap: env(), envMapIntensity: 1.5 })),
    gold: () => cm('gold', () => std(0xf2c250, 0.2, 1, { envMap: env(), envMapIntensity: 1.3 })),
    goldDark: () => cm('goldDark', () => std(0xb88a28, 0.35, 1, { envMap: env(), envMapIntensity: 1 })),
    rosegold: () => cm('rosegold', () => std(0xf2b4a2, 0.2, 1, { envMap: env(), envMapIntensity: 1.3 })),
    brass: () => cm('brass', () => std(0xb08d3c, 0.3, 0.9, { envMap: env(), envMapIntensity: 1 })),
    iron: () => cm('iron', () => std(0x3c3a38, 0.55, 0.8, { envMap: env(), envMapIntensity: 0.5 })),
    steel: () => cm('steel', () => std(0x9a9ca2, 0.3, 0.9, { envMap: env(), envMapIntensity: 0.9 })),
    jet: () => cm('jet', () => std(0x0c0a0e, 0.12, 0.4, { envMap: env(), envMapIntensity: 0.9 })),
    black: () => cm('black', () => new THREE.MeshBasicMaterial({ color: 0x060406 })),
    bone: () => cm('bone', () => std(0xe2d6ba, 0.6, 0)),
    blackrose: () => cm('blackrose', () => std(0x1c0618, 0.45, 0.1, { emissive: 0x2a0418, emissiveIntensity: 0.5 })),
    stem: () => cm('stem', () => std(0x0c2a0c, 0.7, 0)),
    feather: () => cm('feather', () => std(0x0a0a10, 0.35, 0.2, { envMap: env(), envMapIntensity: 0.6 })),
    quill: () => cm('quill', () => std(0x6a6a70, 0.5, 0)),
    sclera: () => cm('sclera', () => std(0xf2ead6, 0.25, 0, { envMap: env(), envMapIntensity: 0.4 })),
    vein: () => cm('vein', () => new THREE.MeshBasicMaterial({ color: 0xa01010 })),
    ruby: () => cm('ruby', () => std(0x8a0010, 0.08, 0.3, { emissive: 0xff1030, emissiveIntensity: 0.9, envMap: env(), envMapIntensity: 1 })),
    lovegem: () => cm('lovegem', () => std(0xff6ab0, 0.15, 0.2, { emissive: 0xff3a90, emissiveIntensity: 0.7, envMap: env(), envMapIntensity: 0.8 })),
    feathers: () => cm('feathers', () => std(0xffffff, 0.6, 0, { emissive: 0xfff0f8, emissiveIntensity: 0.25 })),
    ghost: () => cm('ghost', () => std(0xeef6ff, 0.5, 0, { emissive: 0x9ad0ff, emissiveIntensity: 0.35, transparent: true, opacity: 0.88, side: THREE.DoubleSide })),
    spirit: () => cm('spirit', () => new THREE.MeshBasicMaterial({ color: 0xbff2ff, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false })),
    glass: () => cm('glass', () => std(0xc8e8f0, 0.05, 0.1, { transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, envMap: env(), envMapIntensity: 1 })),
    wax: () => cm('wax', () => std(0xf0e4c8, 0.6, 0, { emissive: 0x402a10, emissiveIntensity: 0.4 })),
    cork: () => cm('cork', () => std(0x8a6a40, 0.9, 0)),
    candy: (c) => cm('candy' + c, () => std(c, 0.22, 0.05, { envMap: env(), envMapIntensity: 0.6 })),
    glow: (c) => cm('glow' + c, () => new THREE.MeshBasicMaterial({ color: c })),
    own: (k, c) => cm('own' + k, () => new THREE.MeshBasicMaterial({ color: c })), // one that animates (shared by every copy of that charm)
    trefoil: () => cm('trefoil', () => new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(SS.canvas(64, 64, (x) => SH.trefoil(x, 32, 32, 27, 0, '#141414'))), transparent: true, depthWrite: false })),
    ice: () => cm('ice', () => std(0xd8f2ff, 0.05, 0.1, { transparent: true, opacity: 0.82, emissive: 0x3aa8e0, emissiveIntensity: 0.3, envMap: env(), envMapIntensity: 1.4 })),
    pin: (c) => cm('pin' + c, () => std(c, 0.35, 0.1, { side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.3 })),
    ticket: () => cm('ticket', () => std(0xffffff, 0.8, 0, { map: new THREE.CanvasTexture(SS.canvas(128, 64, (x) => SH.ticket(x, 64, 32, 56, 0, '#c8202a', '#f2e6c8'))), alphaTest: 0.5, side: THREE.DoubleSide })),
  };
  const heartGeo = () => G('heart', () => { const s = new THREE.Shape(); s.moveTo(0, -0.0085); s.bezierCurveTo(-0.0125, 0.0005, -0.0072, 0.0105, 0, 0.0042); s.bezierCurveTo(0.0072, 0.0105, 0.0125, 0.0005, 0, -0.0085); const g = new THREE.ExtrudeGeometry(s, { depth: 0.0026, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.001, bevelSegments: 2, curveSegments: 10 }); g.center(); return g; });
  const wingGeo = () => G('wing', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.005, 0.007, 0.013, 0.011, 0.02, 0.0095); s.lineTo(0.0165, 0.0058); s.lineTo(0.0195, 0.004); s.lineTo(0.0148, 0.0012); s.lineTo(0.0168, -0.0016); s.lineTo(0.0112, -0.0018); s.lineTo(0.012, -0.0048); s.bezierCurveTo(0.0075, -0.0038, 0.003, -0.0025, 0, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.0008, bevelEnabled: false, curveSegments: 6 }); });
  const batWing = () => G('batwing', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.005, 0.0055); s.quadraticCurveTo(0.012, 0.0085, 0.018, 0.0065); s.quadraticCurveTo(0.0152, 0.0028, 0.0162, -0.0012); s.quadraticCurveTo(0.0125, 0.0008, 0.0105, -0.0028); s.quadraticCurveTo(0.0078, -0.0002, 0.0048, -0.0038); s.quadraticCurveTo(0.0026, -0.0012, 0, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.0007, bevelEnabled: false, curveSegments: 5 }); });
  const starGeo = () => G('star', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.0015 : 0.0036, a = (i / 10) * TAU + PI / 2, px = Math.cos(a) * r, py = Math.sin(a) * r; if (i) s.lineTo(px, py); else s.moveTo(px, py); } return new THREE.ExtrudeGeometry(s, { depth: 0.0005, bevelEnabled: false }); });
  const CHARM_CSS = { rosary: '#c8c8d8', rose: '#3a0c34', goldcross: '#f0c050', batgem: '#ff2040', feather: '#18161c', hook: '#9a9ca2', eyeball: '#f0e8d0', hornskull: '#e0d4b8', heart: '#ff7ab8', macaron: '#ffa0c8', cat: '#f6f2ff', wingheart: '#ff60b0',
    ghost: '#e8f4ff', candle: '#ffb050', jar: '#60ffb0', banshee: '#c0f0ff', neonring: '#ff40d0', coin: '#f0c050', chip: '#40e0ff', glitchcube: '#ff00ff', tag: '#e8c020', barrel: '#4a8a20', vial: '#70ff40', core: '#a0ff60',
    icicle: '#c8ecff', snowflake: '#e8f4ff', crystal: '#9adcff', icecore: '#60d8ff', brazier: '#ff8a30', pitchfork: '#ffc030', seal: '#ff6010', flameskull: '#ff5a10',
    balloon: '#e8202a', ticket: '#c8202a', pinwheel: '#ff40d0', jesterhat: '#b060ff' };
  const XCHARM = {}; // charms other files add (SkinKit.charms)
  // A charm hangs from its root (its flat side faces the gun's +x side, the one you see in first person) and swings
  function charm(kind) {
    const root = new THREE.Group(), sw = new THREE.Group(); root.add(sw); root.rotation.y = PI / 2;
    const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, par = sw) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); par.add(m); return m; };
    const sph = (r, a = 10, b = 8) => G(`s${r}_${a}`, () => new THREE.SphereGeometry(r, a, b));
    const bx = (w, h, d) => G(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
    const cy = (r1, r2, h, n = 12, open = false) => G(`c${r1}_${r2}_${h}_${n}_${open}`, () => new THREE.CylinderGeometry(r1, r2, h, n, 1, open));
    const to = (r, t, n = 12, arc = TAU) => G(`t${r}_${t}_${n}_${arc.toFixed(3)}`, () => new THREE.TorusGeometry(r, t, 5, n, arc));
    const chain = (mat, n = 3) => { for (let i = 0; i < n; i++) add(to(0.0026, 0.0007, 8), mat, 0, -0.0026 - i * 0.0046, 0, 0, i % 2 ? PI / 2 : 0, 0, 1, 1.35, 1); return -0.0024 - n * 0.0046; };
    let y = 0, upd = null;
    if (XCHARM[kind]) upd = XCHARM[kind]({ add, sph, bx, cy, to, chain, sw, C, G, heartGeo, starGeo, batWing, wingGeo }) || null;
    else switch (kind) {
      case 'rosary': { const jet = C.jet(), sil = C.silver(); for (let i = 0; i < 5; i++) add(sph(0.0021, 8, 6), jet, 0, -0.0028 - i * 0.0043); y = -0.024; add(bx(0.0024, 0.015, 0.0018), sil, 0, y - 0.0068); add(bx(0.009, 0.0024, 0.0018), sil, 0, y - 0.0035); break; }
      case 'rose': { y = chain(C.silver(), 2); const pet = sph(0.0042, 8, 6), red = C.blackrose(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(pet, red, Math.cos(a) * 0.0028, y - 0.0065, Math.sin(a) * 0.0028, Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6, 1, 0.55, 1); } add(sph(0.0028, 8, 6), red, 0, y - 0.0052); add(cy(0.0006, 0.0006, 0.012, 5), C.stem(), 0, y - 0.016); add(sph(0.0022, 6, 4), C.stem(), 0.0018, y - 0.016, 0, 0, 0, 0.8, 1, 0.35, 0.6); break; }
      case 'goldcross': { const gold = C.gold(); y = chain(gold, 3); add(bx(0.0032, 0.021, 0.0024), gold, 0, y - 0.0105); add(bx(0.0125, 0.0032, 0.0024), gold, 0, y - 0.0065); add(G('gem', () => new THREE.OctahedronGeometry(0.0024)), C.glow(0xff2030), 0, y - 0.0065, 0.0016); break; }
      case 'batgem': {
        const sil = C.silver(); y = chain(sil, 2); const gem = add(G('gemL', () => new THREE.OctahedronGeometry(0.0052)), C.ruby(), 0, y - 0.007, 0, 0, 0, 0, 1, 1.35, 0.8);
        const wr = add(batWing(), sil, 0.0015, y - 0.006, 0, 0, 0, 0.15), wl = add(batWing(), sil, -0.0015, y - 0.006, 0, 0, 0, -0.15, -1, 1, 1);
        upd = (t) => { const f = Math.sin(t * 3.2) * 0.35; wr.rotation.y = f; wl.rotation.y = -f; gem.rotation.y = t * 0.8; }; break;
      }
      case 'feather': { y = chain(C.iron(), 2); add(sph(0.016, 10, 8), C.feather(), 0, y - 0.017, 0, 0, 0, 0.12, 0.3, 1, 0.07); add(cy(0.0004, 0.0004, 0.036, 4), C.quill(), 0, y - 0.017, 0, 0, 0, 0.12); break; }
      case 'hook': { const m = C.steel(); add(to(0.0022, 0.0007, 8), m, 0, -0.0006); add(cy(0.0009, 0.0009, 0.014, 6), m, 0, -0.009); add(to(0.0055, 0.001, 14, PI + 0.5), m, 0.0055, -0.016, 0, 0, 0, PI); add(G('hookTip', () => new THREE.ConeGeometry(0.0011, 0.004, 6)), m, 0.0104, -0.0125, 0, 0, 0, -0.45); break; }
      case 'eyeball': {
        y = chain(C.iron(), 3); const eye = new THREE.Group(); eye.position.set(0, y - 0.0068, 0); sw.add(eye);
        add(sph(0.0066, 14, 10), C.sclera(), 0, 0, 0, 0, 0, 0, 1, 1, 1, eye);
        add(G('iris', () => new THREE.CircleGeometry(0.0031, 14)), C.glow(0xe0b020), 0, 0, 0.0063, 0, 0, 0, 1, 1, 1, eye);
        add(G('pupil', () => new THREE.CircleGeometry(0.0013, 10)), C.black(), 0, 0, 0.00645, 0, 0, 0, 0.55, 1.4, 1, eye);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; add(cy(0.0002, 0.0002, 0.005, 3), C.vein(), Math.cos(a) * 0.0045, Math.sin(a) * 0.0045, 0.0035, 0, 0, a + PI / 2, 1, 1, 1, eye); }
        upd = (t) => { const r = mul32(Math.floor(t * 0.9) + 7); eye.rotation.y = (r() - 0.5) * 1.6; eye.rotation.x = (r() - 0.5) * 1.0; }; break; // it darts from look to look
      }
      case 'hornskull': {
        y = chain(C.iron(), 3); const b = C.bone(); add(sph(0.0074, 12, 10), b, 0, y - 0.008, 0, 0, 0, 0, 1, 1.08, 1); add(bx(0.0085, 0.0038, 0.0068), b, 0, y - 0.0148, 0.0008);
        for (const s of [-1, 1]) { add(G('horn', () => new THREE.ConeGeometry(0.0019, 0.011, 7)), C.black(), s * 0.0062, y - 0.0012, 0, 0, 0, -s * 0.75); add(sph(0.0017, 6, 5), C.glow(0xff3a10), s * 0.0028, y - 0.0085, 0.0062); }
        break;
      }
      case 'heart': { y = chain(C.silver(), 2); const h = add(heartGeo(), C.candy(0xff7ab8), 0, y - 0.009, 0, 0, 0, 0, 0.85, 0.85, 0.85); upd = (t) => { const s = 0.85 * (1 + Math.pow(Math.max(0, Math.sin(t * 3.5)), 6) * 0.12); h.scale.set(s, s, s); }; break; }
      case 'macaron': { y = chain(C.gold(), 2); const sh = C.candy(0xffa6c8), cr = C.candy(0xfff4e4); add(sph(0.0072, 14, 8), sh, 0, y - 0.0058, 0, 0, 0, 0, 1, 0.42, 1); add(sph(0.0072, 14, 8), sh, 0, y - 0.0122, 0, 0, 0, 0, 1, 0.42, 1); add(cy(0.0066, 0.0066, 0.0024, 16), cr, 0, y - 0.009); break; }
      case 'cat': {
        y = chain(C.candy(0xff9ec8), 2); const head = new THREE.Group(), hy = y - 0.0078; head.position.set(0, hy, 0); sw.add(head); const fur = C.candy(0xfaf6ff);
        add(sph(0.0072, 14, 10), fur, 0, 0, 0, 0, 0, 0, 1.12, 0.94, 0.9, head);
        for (const s of [-1, 1]) { add(G('ear', () => new THREE.ConeGeometry(0.0028, 0.0052, 4)), fur, s * 0.0046, 0.0062, 0, 0, 0, -s * 0.38, 1, 1, 0.6, head); add(sph(0.0011, 6, 5), C.black(), s * 0.0027, 0.0006, 0.0062, 0, 0, 0, 1, 1.2, 1, head); add(sph(0.0012, 6, 5), C.glow(0xffb0d0), s * 0.0045, -0.0018, 0.0056, 0, 0, 0, 1, 0.6, 0.5, head); }
        add(sph(0.0007, 6, 4), C.glow(0xff6aa8), 0, -0.0008, 0.0066, 0, 0, 0, 1, 1, 1, head);
        upd = (t) => { head.rotation.z = Math.sin(t * 2.6) * 0.28; head.position.y = hy + Math.abs(Math.sin(t * 2.6)) * 0.0008; }; break;
      }
      case 'wingheart': {
        y = chain(C.rosegold(), 2); const h = add(heartGeo(), C.lovegem(), 0, y - 0.009, 0, 0, 0, 0, 0.8, 0.8, 0.8), wm = C.feathers();
        const wr = add(wingGeo(), wm, 0.004, y - 0.007, -0.0004), wl = add(wingGeo(), wm, -0.004, y - 0.007, -0.0004, 0, 0, 0, -1, 1, 1);
        upd = (t) => { const f = Math.sin(t * 7) * 0.55; wr.rotation.y = f; wl.rotation.y = -f; h.rotation.y = Math.sin(t * 1.3) * 0.3; }; break;
      }
      case 'ghost': {
        y = chain(C.silver(), 2); const gm = C.ghost(); add(G('ghTop', () => new THREE.SphereGeometry(0.0066, 12, 8, 0, TAU, 0, PI / 2)), gm, 0, y - 0.0072); add(cy(0.0066, 0.0074, 0.0085, 12, true), gm, 0, y - 0.0115);
        for (const s of [-1, 1]) add(sph(0.0011, 6, 5), C.black(), s * 0.0024, y - 0.0068, 0.0062, 0, 0, 0, 1, 1.5, 1); add(sph(0.001, 6, 5), C.black(), 0, y - 0.0098, 0.0066, 0, 0, 0, 1, 1.3, 1);
        upd = (t) => { sw.position.y = Math.sin(t * 2) * 0.0008; }; break;
      }
      case 'candle': {
        y = chain(C.brass(), 2); add(cy(0.0048, 0.004, 0.0016, 12), C.brass(), 0, y - 0.0008); add(cy(0.0046, 0.0046, 0.013, 12, true), C.glass(), 0, y - 0.008); add(cy(0.0034, 0.0034, 0.008, 10), C.wax(), 0, y - 0.0105); add(cy(0.0048, 0.0042, 0.0016, 12), C.brass(), 0, y - 0.0152);
        const fl = add(sph(0.0018, 8, 6), C.glow(0xffb040), 0, y - 0.0048, 0, 0, 0, 0, 1, 2.1, 1); upd = (t) => { const k = 1 + Math.sin(t * 17) * 0.12 + Math.sin(t * 29) * 0.08; fl.scale.set(1 / k, 2.1 * k, 1 / k); }; break;
      }
      case 'jar': {
        y = chain(C.brass(), 2); add(cy(0.0054, 0.0054, 0.0022, 14), C.brass(), 0, y - 0.0011); add(cy(0.005, 0.005, 0.013, 14, true), C.glass(), 0, y - 0.0088);
        const goo = add(cy(0.0042, 0.0042, 0.0095, 12), C.glow(0x60ffa8), 0, y - 0.0105); add(cy(0.0052, 0.0052, 0.0012, 14), C.glass(), 0, y - 0.0154);
        upd = (t) => { goo.scale.y = 1 + Math.sin(t * 3.1) * 0.06; }; break;
      }
      case 'banshee': {
        y = chain(C.silver(), 2); const sp = new THREE.Group(), sy = y - 0.006; sp.position.y = sy; sw.add(sp); const m = C.spirit();
        add(sph(0.0058, 12, 10), m, 0, 0, 0, 0, 0, 0, 1, 1.1, 1, sp);
        const tail = add(G('bTail', () => new THREE.ConeGeometry(0.0062, 0.022, 12, 1, true).rotateZ(PI).translate(0, -0.011, 0)), m, 0, -0.002, 0, 0, 0, 0, 1, 1, 1, sp);
        for (const s of [-1, 1]) add(sph(0.0012, 6, 5), C.black(), s * 0.0022, 0.0006, 0.0053, 0, 0, 0, 1, 1.6, 1, sp); add(sph(0.0013, 6, 5), C.black(), 0, -0.0024, 0.0054, 0, 0, 0, 0.8, 1.6, 1, sp);
        upd = (t) => { tail.rotation.z = Math.sin(t * 2.3) * 0.25; tail.rotation.x = Math.sin(t * 1.7) * 0.2; sp.position.y = sy + Math.sin(t * 1.4) * 0.001; }; break;
      }
      case 'neonring': { y = chain(C.chrome(), 2); const r = add(to(0.0068, 0.0012, 24), C.glow(0xff40d0), 0, y - 0.0068), tri = add(cy(0.0034, 0.0034, 0.001, 3), C.glow(0x40e0ff), 0, y - 0.0068, 0, PI / 2, 0, 0); upd = (t) => { r.rotation.y = Math.sin(t * 1.2) * 0.5; tri.rotation.y = t * 1.8; }; break; }
      case 'coin': {
        y = chain(C.gold(), 2); const coin = new THREE.Group(); coin.position.y = y - 0.0072; sw.add(coin);
        add(cy(0.0068, 0.0068, 0.0014, 20), C.gold(), 0, 0, 0, PI / 2, 0, 0, 1, 1, 1, coin); add(to(0.0058, 0.0005, 20), C.goldDark(), 0, 0, 0.0007, 0, 0, 0, 1, 1, 1, coin);
        add(starGeo(), C.goldDark(), 0, 0, 0.0006, 0, 0, 0, 1, 1, 1, coin); add(starGeo(), C.goldDark(), 0, 0, -0.0006, 0, PI, 0, 1, 1, 1, coin);
        upd = (t) => { coin.rotation.y = t * 2.2; }; break;
      }
      case 'chip': {
        y = chain(C.chrome(), 2); const cy0 = y - 0.0068; add(bx(0.011, 0.011, 0.0022), C.black(), 0, cy0);
        for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { add(bx(0.0016, 0.003, 0.0006), C.gold(), -0.0042 + i * 0.0028, cy0 + s * 0.0068, 0); add(bx(0.003, 0.0016, 0.0006), C.gold(), s * 0.0068, cy0 - 0.0042 + i * 0.0028, 0); }
        const core = add(bx(0.0054, 0.0054, 0.0006), C.own('chip', 0x40e0ff), 0, cy0, 0.0012); upd = (t) => { const k = 0.7 + 0.3 * Math.sin(t * 6); core.material.color.setRGB(0.25 * k, 0.88 * k, k); }; break;
      }
      case 'glitchcube': {
        y = chain(C.silver(), 2); const c0 = y - 0.0068, m = C.own('glitch', 0xff00ff), cube = add(bx(0.0075, 0.0075, 0.0075), m, 0, c0);
        upd = (t) => { const f = Math.floor(t * 8), r = mul32(f + 99); m.color.setHex([0xff00ff, 0x00ffff, 0x00ff70, 0xffffff][f % 4]); if (r() < 0.35) { cube.position.set((r() - 0.5) * 0.004, c0 + (r() - 0.5) * 0.004, 0); cube.scale.set(1 + r() * 0.6, 1 - r() * 0.4, 1); } else { cube.position.set(0, c0, 0); cube.scale.set(1, 1, 1); } cube.rotation.set(t * 0.7, t * 1.1, 0); }; break;
      }
      case 'tag': { y = chain(C.chrome(), 2); add(cy(0.0074, 0.0074, 0.0012, 20), C.candy(0xe8c020), 0, y - 0.0074, 0, PI / 2, 0, 0); for (const s of [-1, 1]) add(G('trefoil', () => new THREE.CircleGeometry(0.0062, 20)), C.trefoil(), 0, y - 0.0074, s * 0.00065, 0, s < 0 ? PI : 0, 0); break; }
      case 'barrel': {
        y = chain(C.iron(), 2); add(cy(0.0048, 0.0048, 0.011, 14), C.candy(0x3a6a1a), 0, y - 0.0068); for (const dy of [-0.0035, 0.0035]) add(to(0.0049, 0.0006, 14), C.black(), 0, y - 0.0068 + dy, 0, PI / 2, 0, 0);
        add(G('bTop', () => new THREE.CircleGeometry(0.0042, 14)), C.glow(0x9aff40), 0, y - 0.0012, 0, -PI / 2, 0, 0); add(sph(0.0022, 8, 6), C.glow(0x9aff40), 0.0035, y - 0.0012, 0, 0, 0, 0, 1, 0.4, 1); break;
      }
      case 'vial': {
        y = chain(C.chrome(), 2); add(cy(0.0024, 0.0028, 0.003, 10), C.cork(), 0, y - 0.0015); add(cy(0.0032, 0.0032, 0.014, 12, true), C.glass(), 0, y - 0.01); add(G('vialB', () => new THREE.SphereGeometry(0.0032, 12, 6, 0, TAU, PI / 2, PI / 2)), C.glass(), 0, y - 0.017);
        const lm = C.own('vial', 0x70ff40); add(cy(0.0026, 0.0026, 0.011, 10), lm, 0, y - 0.0118); add(sph(0.0026, 10, 6), lm, 0, y - 0.0172, 0, 0, 0, 0, 1, 0.6, 1);
        upd = (t) => { const k = 0.75 + 0.25 * Math.sin(t * 2.2); lm.color.setRGB(0.44 * k, k, 0.25 * k); }; break;
      }
      case 'core': {
        y = chain(C.chrome(), 2); const c0 = y - 0.0078, cm0 = C.own('core', 0xb0ff60), core = add(sph(0.0042, 12, 10), cm0, 0, c0);
        const r1 = add(to(0.0072, 0.0007, 24), C.chrome(), 0, c0), r2 = add(to(0.0064, 0.0007, 24), C.chrome(), 0, c0, PI / 2), r3 = add(to(0.0056, 0.0006, 24), C.glow(0x60ff20), 0, c0, 0, PI / 2);
        upd = (t) => { r1.rotation.set(t * 1.3, t * 0.7, 0); r2.rotation.set(PI / 2 + t * 0.9, 0, t * 1.1); r3.rotation.set(t * 1.7, PI / 2, t * 0.5); const k = 0.8 + 0.2 * Math.sin(t * 9) + 0.1 * Math.sin(t * 23); cm0.color.setRGB(0.69 * k, k, 0.38 * k); const s = 1 + 0.08 * Math.sin(t * 9); core.scale.set(s, s, s); }; break;
      }
      // ---- Frostbite ----
      case 'icicle': { y = chain(C.silver(), 2); const ice = C.ice(), ic = (k, r, h) => G('icicle' + k, () => new THREE.ConeGeometry(r, h, 7).rotateZ(PI).translate(0, -h / 2, 0)); add(ic(0, 0.0032, 0.022), ice, 0, y); add(ic(1, 0.0019, 0.012), ice, 0.0027, y + 0.0004, 0, 0, 0, 0.16); add(ic(2, 0.0016, 0.009), ice, -0.0025, y + 0.0004, 0, 0, 0, -0.14); break; }
      case 'snowflake': {
        const sil = C.silver(); y = chain(sil, 2); const fl = new THREE.Group(); fl.position.y = y - 0.0085; sw.add(fl);
        for (let k = 0; k < 6; k++) { const arm = new THREE.Group(); arm.rotation.z = (k / 6) * TAU; fl.add(arm); add(bx(0.0011, 0.0078, 0.0008), sil, 0, 0.0039, 0, 0, 0, 0, 1, 1, 1, arm); for (const s of [-1, 1]) add(bx(0.0007, 0.0028, 0.0007), sil, s * 0.0009, 0.0055, 0, 0, 0, -s * 0.9, 1, 1, 1, arm); }
        add(G('flakeGem', () => new THREE.OctahedronGeometry(0.0015)), C.glow(0xbfe8ff), 0, 0, 0, 0, 0, 0, 1, 1, 1, fl);
        upd = (t) => { fl.rotation.y = t * 1.3; }; break;
      }
      case 'crystal': {
        y = chain(C.silver(), 2); const ice = C.ice(), body = G('crys', () => new THREE.CylinderGeometry(0.0014, 0.0018, 0.012, 6).translate(0, -0.006, 0)), tip = G('crysTip', () => new THREE.ConeGeometry(0.0018, 0.004, 6).rotateZ(PI).translate(0, -0.014, 0));
        for (const [rz, sc] of [[0, 1], [0.45, 0.7], [-0.5, 0.75], [0.2, 0.55]]) { add(body, ice, 0, y, 0, rz * 0.3, 0, rz, sc, sc, sc); add(tip, ice, 0, y, 0, rz * 0.3, 0, rz, sc, sc, sc); }
        const glint = add(sph(0.0016, 8, 6), C.glow(0xffffff), 0.0006, y - 0.008, 0.0022); upd = (t) => { glint.scale.setScalar(0.2 + Math.pow(Math.max(0, Math.sin(t * 1.7)), 12) * 1.2); }; break;
      }
      case 'icecore': {
        y = chain(C.chrome(), 2); const c0 = y - 0.0082, heart = C.own('icecore', 0x60d8ff), core = add(sph(0.0034, 12, 10), heart, 0, c0);
        const star = new THREE.Group(); star.position.y = c0; sw.add(star); const ice = C.ice(), sp = G('iceSpike', () => new THREE.ConeGeometry(0.0014, 0.0075, 5).translate(0, 0.0058, 0));
        for (let k = 0; k < 6; k++) add(sp, ice, 0, 0, 0, 0, 0, (k / 6) * TAU, 1, 1, 1, star); for (const s of [-1, 1]) add(sp, ice, 0, 0, 0, s * PI / 2, 0, 0, 1, 1, 1, star);
        upd = (t) => { star.rotation.y = t * 0.9; star.rotation.z = t * 0.4; const k = 0.75 + 0.25 * Math.sin(t * 3.3); heart.color.setRGB(0.35 * k, 0.85 * k, k); core.scale.setScalar(0.9 + 0.12 * Math.sin(t * 3.3)); }; break;
      }
      // ---- Infernal ----
      case 'brazier': {
        const ir = C.iron(); y = chain(ir, 2); const c0 = y - 0.0075;
        for (const dy of [0.0048, -0.0048]) add(to(0.0048, 0.0006, 14), ir, 0, c0 + dy, 0, PI / 2);
        for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; add(cy(0.00045, 0.00045, 0.0098, 4), ir, Math.cos(a) * 0.0048, c0, Math.sin(a) * 0.0048); }
        const coal = C.own('coal', 0xff6a20), lump = add(G('coal', () => new THREE.DodecahedronGeometry(0.0033)), coal, 0, c0 - 0.001);
        upd = (t) => { const k = 0.7 + 0.18 * Math.sin(t * 7) + 0.12 * Math.sin(t * 17.3); coal.color.setRGB(k, 0.38 * k, 0.1 * k); lump.rotation.y = t * 0.3; }; break;
      }
      case 'pitchfork': {
        const m = C.jet(); y = chain(C.iron(), 2); add(sph(0.0012, 8, 6), C.glow(0xffc030), 0, y - 0.0004); add(cy(0.0006, 0.0006, 0.016, 6), m, 0, y - 0.008); add(bx(0.0078, 0.0011, 0.0011), m, 0, y - 0.0162);
        for (const s of [-1, 0, 1]) { add(cy(0.0005, 0.0005, 0.0068, 5), m, s * 0.0035, y - 0.0196); add(G('tine', () => new THREE.ConeGeometry(0.0009, 0.0022, 5).rotateZ(PI)), m, s * 0.0035, y - 0.0241); }
        break;
      }
      case 'seal': {
        y = chain(C.iron(), 2); const sl = new THREE.Group(); sl.position.y = y - 0.0075; sw.add(sl); const hot = C.own('seal', 0xff6010);
        add(cy(0.0068, 0.0068, 0.0016, 20), C.iron(), 0, 0, 0, PI / 2, 0, 0, 1, 1, 1, sl);
        for (const s of [-1, 1]) { add(to(0.0054, 0.0006, 20), hot, 0, 0, s * 0.0009, 0, 0, 0, 1, 1, 1, sl); add(starGeo(), hot, 0, 0, s * 0.0009, 0, s < 0 ? PI : 0, 0, 1.2, 1.2, 1, sl); }
        upd = (t) => { const k = 0.6 + 0.4 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.8), 2); hot.color.setRGB(k, 0.36 * k, 0.06 * k); }; break;
      }
      case 'flameskull': {
        y = chain(C.iron(), 3); const b = C.bone(), sk = y - 0.0105; add(sph(0.0066, 12, 10), b, 0, sk, 0, 0, 0, 0, 1, 1.05, 1); add(bx(0.0074, 0.0034, 0.006), b, 0, sk - 0.0062, 0.0008);
        for (const s of [-1, 1]) add(sph(0.0016, 6, 5), C.glow(0xff8a20), s * 0.0024, sk - 0.0006, 0.0056); add(sph(0.0009, 6, 4), C.black(), 0, sk - 0.0032, 0.0062);
        const fl = new THREE.Group(); fl.position.y = sk + 0.004; sw.add(fl); const fg = G('flame', () => new THREE.ConeGeometry(0.0044, 0.012, 8).translate(0, 0.006, 0));
        const f1 = add(fg, C.glow(0xff5a10), 0, 0, 0, 0, 0, 0, 1, 1, 1, fl), f2 = add(fg, C.glow(0xffc040), 0, 0, 0.0008, 0, 0, 0, 0.55, 0.7, 0.55, fl);
        upd = (t) => { const k = 1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 23) * 0.08; f1.scale.set(1 / k, k, 1 / k); f2.scale.set(0.55, 0.7 * (2 - k), 0.55); fl.rotation.y = t * 2; f1.rotation.z = Math.sin(t * 7) * 0.12; }; break;
      }
      // ---- Midway ----
      case 'balloon': { // a balloon tied on: it floats up instead of hanging
        add(cy(0.00025, 0.00025, 0.022, 3), C.glow(0xe8e4dc), 0, 0.011); const bl = new THREE.Group(); bl.position.y = 0.0285; sw.add(bl); const red = C.candy(0xe8202a);
        add(sph(0.0062, 14, 12), red, 0, 0, 0, 0, 0, 0, 1, 1.2, 1, bl); add(G('bKnot', () => new THREE.ConeGeometry(0.0012, 0.0018, 6)), red, 0, -0.0078, 0, 0, 0, 0, 1, 1, 1, bl);
        add(sph(0.0014, 6, 5), C.glow(0xffc0c0), -0.0024, 0.0028, 0.0042, 0, 0, 0, 1, 1.4, 0.5, bl);
        upd = (t) => { bl.position.y = 0.0285 + Math.sin(t * 1.6) * 0.0008; bl.rotation.z = Math.sin(t * 1.1) * 0.15; }; break;
      }
      case 'ticket': { add(to(0.0022, 0.0006, 10), C.brass(), 0, -0.0024); const tk = add(G('ticketP', () => new THREE.PlaneGeometry(0.02, 0.0105)), C.ticket(), 0, -0.0098, 0, 0, 0, 0.12); upd = (t) => { tk.rotation.y = Math.sin(t * 3.1) * 0.35; }; break; }
      case 'pinwheel': {
        y = chain(C.chrome(), 2); add(cy(0.0005, 0.0005, 0.01, 5), C.chrome(), 0, y - 0.005); const pw = new THREE.Group(); pw.position.set(0, y - 0.012, 0.0008); sw.add(pw);
        const blade = G('pwBlade', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.0072, 0.0012); s.quadraticCurveTo(0.0068, 0.0058, 0.0012, 0.0072); s.lineTo(0, 0); return new THREE.ShapeGeometry(s); });
        [0xff40d0, 0xffffff, 0x40e0ff, 0x18141c].forEach((c, k) => add(blade, C.pin(c), 0, 0, 0, 0, 0, (k * PI) / 2, 1, 1, 1, pw)); add(sph(0.0011, 8, 6), C.chrome(), 0, 0, 0.0004, 0, 0, 0, 1, 1, 1, pw);
        upd = (t) => { pw.rotation.z = -t * 6; }; break;
      }
      case 'jesterhat': {
        y = chain(C.gold(), 2); const hat = new THREE.Group(); hat.position.y = y - 0.0062; sw.add(hat); const bells = [], cols = [0x6a2ad0, 0x22a050, 0x6a2ad0];
        add(G('jBand', () => new THREE.CylinderGeometry(0.0052, 0.0056, 0.0026, 14)), C.gold(), 0, -0.0034, 0, 0, 0, 0, 1, 1, 1, hat);
        add(G('jDome', () => new THREE.SphereGeometry(0.0052, 14, 8, 0, TAU, 0, PI / 2)), C.candy(0x6a2ad0), 0, -0.0022, 0, 0, 0, 0, 1, 0.8, 1, hat);
        [-1, 0, 1].forEach((s, k) => { const arm = new THREE.Group(); arm.position.set(s * 0.0026, 0.0006, 0); arm.rotation.z = -s * 0.9; hat.add(arm); add(G('jHorn', () => new THREE.ConeGeometry(0.0022, 0.009, 8).translate(0, 0.0045, 0)), C.candy(cols[k]), 0, 0, 0, 0, 0, 0, 1, 1, 1, arm); bells.push(add(sph(0.0013, 8, 6), C.gold(), 0, 0.0094, 0, 0, 0, 0, 1, 1, 1, arm)); });
        upd = (t) => { bells.forEach((b, k) => { b.position.y = 0.0094 + Math.abs(Math.sin(t * 5 + k * 1.3)) * 0.0007; }); hat.rotation.z = Math.sin(t * 2.4) * 0.12; }; break;
      }
    }
    const ph = Math.random() * TAU; let first = null;
    root.traverse((o) => { o.raycast = NOOP; o.castShadow = false; o.receiveShadow = false; if (o.isMesh && !first) first = o; });
    if (first) first.onBeforeRender = () => { const t = performance.now() / 1000; sw.rotation.z = Math.sin(t * 2.1 + ph) * 0.2; sw.rotation.x = Math.sin(t * 1.55 + ph) * 0.1; if (upd) upd(t); };
    return root;
  }

  // ======================= putting a skin on a weapon =======================
  // ctx: 'vm' (first person: smaller sprites, they are right in front of you), 'world' (in someone's hands), 'menu'
  function apply(g, id, ctx, A) {
    const sk = SS.WSKIN[id]; if (!sk) return g;
    const M = skinMats(id), swap = new Map();
    g.updateMatrixWorld(true);
    const meshes = []; g.traverse((o) => { if (o.isMesh) meshes.push(o); });
    if (g.userData.melee) { const MM = SS.meleeMats ? SS.meleeMats() : {}; for (const n in MM) if (MSLOT[n]) swap.set(MM[n], M[MSLOT[n]]); }
    else {
      // the slide or receiver wears the skin's main pattern: on most guns that is the steel, but on the rifles the
      // parkerized receiver is the bigger part, so there it goes on that too and the trim keeps to the small bits
      const m = SS.gunMats(), bb = new THREE.Box3(), sz = new V3(); let sa = 0, pa = 0;
      for (const o of meshes) if (o.material === m.steel || o.material === m.park) { bb.setFromObject(o).getSize(sz); const a = sz.x * sz.y + sz.y * sz.z + sz.x * sz.z; if (o.material === m.steel) sa += a; else pa += a; }
      swap.set(m.steel, M.body); swap.set(m.park, pa > sa * 0.6 ? M.body : M.parts); swap.set(m.poly, M.furn); swap.set(m.polyTan, M.furn); swap.set(m.wood, M.furn);
      // the rest of the gun too: rubber pads and panels, brass trim and inlays, the shells on the saddle, and every dark slot and port
      swap.set(m.rubber, M.furn); swap.set(m.brass, M.parts); swap.set(m.shellRed, M.parts); swap.set(m.black, M.dark);
    }
    for (const o of meshes) {
      let hit = false;
      if (Array.isArray(o.material)) { const arr = o.material.map((m) => { const n = swap.get(m); if (n) { hit = true; return n; } return m; }); if (hit) o.material = arr; }
      else { const n = swap.get(o.material); if (n) { o.material = n; hit = true; } }
      if (!hit) continue;
      o.geometry = boxUV(o.geometry, o.matrixWorld, sk.sided);
      if (M.hook) o.onBeforeRender = M.hook;
    }
    if (sk.model && SS.Mythic && !g.userData.melee) SS.Mythic.build(g, sk, ctx); // Mythic: a model of its own round the gun (js/mythic.js)
    const box = new THREE.Box3().setFromObject(g);
    if (sk.charm) {
      const ch = charm(sk.charm);
      if (g.userData.melee) ch.position.set(0.012, 0.004, box.min.z + 0.016);
      else { const ay = A ? A.accentY : box.max.y - 0.015, az = A ? A.accentZ - A.accentLen / 2 : (box.min.z + box.max.z) / 2; ch.position.set(0.028, ay - 0.012, az); }
      g.add(ch);
    }
    const mul = ctx === 'vm' ? 0.5 : ctx === 'world' ? 1.6 : 1, aura = new THREE.Group(); aura.userData.skinAura = true;
    for (const L of sk.aura) aura.add(auraLayer(L, box, mul, g));
    g.add(aura);
    g.userData.skin = id;
    return g;
  }
  // free the per-gun sprite buffers when a skinned gun is thrown away (the rest is shared and cached)
  function free(g) { if (!g) return; g.traverse((o) => { if (o.isPoints && o.userData.skinAura) o.geometry.dispose(); }); }

  // ======================= kill effects (world space, pooled) =======================
  const KILL = {
    crosses(F, p) { F.glow(p, 0xc8c8ff, 1.1, 0.35); for (let i = 0; i < 8; i++) F.emit(true, p, rdir(rnd(0.8, 1.6)).add(new V3(0, 1.2, 0)), { life: rnd(1, 1.6), s0: 0.14, s1: 0.2, frame: 12, col: 0xe8e8ff, drag: 1.6, grav: -0.4, rot: rnd(-0.3, 0.3) }); F.smoke(p, 5, 0x18161c, 0.45); },
    petals(F, p) { for (let i = 0; i < 16; i++) F.emit(false, p, rdir(rnd(1, 2.4)).add(new V3(0, 0.8, 0)), { life: rnd(1.6, 2.6), s0: 0.1, s1: 0.12, frame: 2, col: pick([0x2a0628, 0x4a0c40, 0x6a1050]), drag: 1.8, grav: 0.9, spin: rnd(-4, 4) }); },
    shards(F, p) { F.glow(p, 0xffe0a0, 1.6, 0.4); for (let i = 0; i < 22; i++) F.emit(true, p, rdir(rnd(2, 4.5)), { life: rnd(0.7, 1.2), s0: rnd(0.05, 0.1), s1: 0.02, frame: 10, col: pick([0xff3030, 0x3060ff, 0xffc020, 0xa040ff, 0x30c060]), drag: 1.2, grav: 4, spin: rnd(-8, 8) }); for (let i = 0; i < 8; i++) F.emit(true, p, new V3(rnd(-0.3, 0.3), rnd(0.6, 1.4), rnd(-0.3, 0.3)), { life: rnd(1, 1.6), s0: 0.12, s1: 0.06, frame: 1, col: 0xfff0c0, spin: 2 }); },
    bats(F, p) { F.glow(p, 0xff2040, 1.3, 0.35); for (let i = 0; i < 12; i++) F.emit(false, p, rdir(rnd(1.5, 3)).add(new V3(0, 1.2, 0)), { life: rnd(1.2, 2), s0: 0.16, s1: 0.22, frame: 3, flap: true, col: 0x0c060c, drag: 0.6, grav: -0.5, rot: 0 }); for (let i = 0; i < 10; i++) F.emit(false, p, rdir(rnd(0.6, 1.4)).add(new V3(0, 0.6, 0)), { life: rnd(1.8, 2.6), s0: 0.08, frame: 2, col: pick([0x9a0a1e, 0x5a0614]), drag: 1.6, grav: 0.7, spin: rnd(-4, 4) }); },
    feathers(F, p) { for (let i = 0; i < 14; i++) F.emit(false, p, rdir(rnd(0.8, 2)).add(new V3(0, 1, 0)), { life: rnd(2, 3), s0: 0.13, s1: 0.15, frame: 2, col: pick([0x08080a, 0x16141a]), drag: 2.4, grav: 0.6, spin: rnd(-3, 3) }); F.smoke(p, 4, 0x101012, 0.4); },
    gore(F, p, sk, g) { if (g && g.fx) g.fx.bleed(p, new V3(0, 1, 0), 36, 4, 0.03); for (let i = 0; i < 14; i++) F.emit(false, p, rdir(rnd(1.5, 3.5)).add(new V3(0, 1.5, 0)), { life: rnd(0.6, 1.1), s0: rnd(0.05, 0.09), frame: 15, col: pick([0x6a0404, 0x8a0808]), grav: 9, drag: 0.4, rot: 0 }); },
    eyes(F, p) { F.glow(p, 0xffd040, 1.2, 0.3); for (let i = 0; i < 9; i++) F.emit(false, p, rdir(rnd(1, 2.2)).add(new V3(0, 0.8, 0)), { life: rnd(1.1, 1.7), s0: 0.1, s1: 0.16, frame: 13, col: 0xffffff, drag: 2.2, grav: -0.2, rot: 0 }); F.smoke(p, 5, 0x2a0608, 0.5); },
    souls(F, p) { F.glow(p, 0xff3010, 1.8, 0.45); for (let i = 0; i < 3; i++) F.emit(true, new V3(p.x + rnd(-0.2, 0.2), p.y, p.z + rnd(-0.2, 0.2)), new V3(rnd(-0.3, 0.3), rnd(1.4, 2.2), rnd(-0.3, 0.3)), { life: rnd(1.2, 1.7), s0: 0.22, s1: 0.4, frame: 5, col: 0xff4a20, drag: 0.6, rot: 0 }); F.smoke(p, 10, 0x1a0404, 0.7); for (let i = 0; i < 14; i++) F.emit(true, p, rdir(rnd(1.5, 3)), { life: rnd(0.4, 0.8), s0: 0.05, s1: 0.01, frame: 8, col: pick([0xff6020, 0xffa040]), grav: -1, drag: 1.5 }); },
    bubbles(F, p) { for (let i = 0; i < 18; i++) F.emit(false, p, rdir(rnd(0.8, 2)).add(new V3(0, 0.9, 0)), { life: rnd(0.8, 1.6), s0: rnd(0.06, 0.14), s1: rnd(0.1, 0.2), frame: 11, col: pick([0xffb0d8, 0xffffff, 0xb0e0ff]), drag: 2, grav: -0.6, rot: 0 }); },
    sprinkles(F, p) { for (let i = 0; i < 28; i++) F.emit(true, p, rdir(rnd(1.5, 3.5)).add(new V3(0, 1.5, 0)), { life: rnd(0.9, 1.5), s0: 0.05, frame: 10, col: pick([0xff6aa0, 0xffd040, 0x6ad0ff, 0xffffff, 0xb080ff, 0x80ffd0]), grav: 5, drag: 0.8, spin: rnd(-10, 10) }); for (let i = 0; i < 6; i++) F.emit(true, p, rdir(0.6), { life: rnd(0.6, 1), s0: 0.14, s1: 0.04, frame: 1, col: 0xffffff, spin: 3 }); },
    paws(F, p) { for (let i = 0; i < 10; i++) F.emit(false, p, rdir(rnd(0.8, 1.6)).add(new V3(0, 1, 0)), { life: rnd(1.2, 1.8), s0: 0.12, s1: 0.16, frame: 9, col: pick([0xffb0e0, 0xffffff, 0xd8b8ff]), drag: 2, grav: -0.4, rot: rnd(-0.4, 0.4) }); for (let i = 0; i < 8; i++) F.emit(false, p, rdir(rnd(0.6, 1.4)).add(new V3(0, 1.2, 0)), { life: rnd(1, 1.6), s0: 0.09, s1: 0.13, frame: 0, col: pick([0xff6aa8, 0xff9ec8]), drag: 2, grav: -0.5, rot: rnd(-0.3, 0.3) }); },
    hearts(F, p) { F.glow(p, 0xff60b0, 1.6, 0.4); for (let i = 0; i < 16; i++) F.emit(true, p, rdir(rnd(1.4, 3)).add(new V3(0, 1, 0)), { life: rnd(1.1, 1.8), s0: 0.14, s1: 0.22, frame: 0, col: pick([0xff3a8a, 0xff7ab8, 0xffb0d8]), drag: 1.6, grav: -0.3, rot: rnd(-0.3, 0.3) }); for (let i = 0; i < 30; i++) F.emit(true, p, rdir(rnd(1.5, 4)).add(new V3(0, 1.4, 0)), { life: rnd(1, 1.7), s0: 0.04, frame: 10, col: TC.setHSL(Math.random(), 1, 0.6).getHex(), grav: 4.5, drag: 0.9, spin: rnd(-10, 10) }); for (let i = 0; i < 8; i++) F.emit(true, p, rdir(0.5), { life: rnd(0.6, 1.1), s0: 0.16, s1: 0.04, frame: 1, col: 0xffffff, spin: 3 }); },
    mist(F, p) { for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(0.4, 1)).add(new V3(0, 0.4, 0)), { life: rnd(1.2, 2), s0: 0.25, s1: 0.8, frame: 7, col: pick([0x6a90b0, 0x90b8d8]), drag: 1.5, a: 0.5, spin: rnd(-1, 1) }); },
    candle(F, p) { F.smoke(p, 6, 0x3a3438, 0.6); for (let i = 0; i < 8; i++) F.emit(true, p, new V3(rnd(-0.4, 0.4), rnd(0.8, 1.6), rnd(-0.4, 0.4)), { life: rnd(1, 1.6), s0: 0.06, s1: 0.02, frame: 8, col: pick([0xffb050, 0xff8a30]), drag: 0.8 }); },
    ghost(F, p) { F.glow(p, 0x60ffb0, 1.3, 0.35); F.emit(true, p, new V3(0, 1.3, 0), { life: 1.8, s0: 0.35, s1: 0.6, frame: 6, col: 0xa0ffd0, drag: 0.3, a: 0.85, rot: 0 }); for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(1, 2)).add(new V3(0, 1, 0)), { life: rnd(0.8, 1.3), s0: 0.06, frame: 15, col: 0x60ffb0, grav: 6, drag: 0.6, rot: 0 }); },
    banshee(F, p) { F.glow(p, 0x90e8ff, 2.2, 0.5); F.emit(true, p, new V3(0, 2.2, 0), { life: 1.4, s0: 0.5, s1: 1.1, frame: 6, col: 0xd0f6ff, drag: 0.8, a: 0.9, rot: 0 }); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; F.emit(true, new V3(p.x, p.y - 0.6, p.z), new V3(Math.cos(a) * 3, 0.2, Math.sin(a) * 3), { life: rnd(0.8, 1.2), s0: 0.3, s1: 0.7, frame: 7, col: 0x80e0ff, drag: 2.2, a: 0.45 }); } for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(1, 2.5)).add(new V3(0, 1, 0)), { life: rnd(0.7, 1.2), s0: 0.08, s1: 0.02, frame: 1, col: 0xffffff, spin: 4 }); },
    neon(F, p) { F.glow(p, 0xff40d0, 1.4, 0.3); for (let i = 0; i < 18; i++) F.emit(true, p, rdir(rnd(2, 4)), { life: rnd(0.6, 1.1), s0: 0.07, s1: 0.02, frame: 10, col: i % 2 ? 0xff40d0 : 0x40e0ff, drag: 1.4, rot: 0 }); },
    pixels(F, p) { for (let i = 0; i < 24; i++) F.emit(true, p, rdir(rnd(1.5, 3.5)).add(new V3(0, 1.5, 0)), { life: rnd(0.8, 1.3), s0: 0.08, frame: 10, col: pick([0xff4040, 0x40ff60, 0x4080ff, 0xffe040, 0xff40d0]), grav: 6, drag: 0.6, rot: 0 }); for (let i = 0; i < 4; i++) F.emit(true, p, new V3(rnd(-0.5, 0.5), rnd(1.5, 2.5), rnd(-0.5, 0.5)), { life: 1, s0: 0.14, frame: 14, col: 0xffe040, drag: 1, spin: 4 }); },
    zap(F, p) { F.glow(p, 0x60e0ff, 1.6, 0.25); for (let i = 0; i < 24; i++) F.emit(true, p, rdir(rnd(3, 7)), { life: rnd(0.15, 0.4), s0: 0.05, s1: 0.01, frame: 8, col: pick([0x80f0ff, 0xffffff, 0x40a0ff]), drag: 3, grav: 3 }); },
    derez(F, p) { for (let i = 0; i < 36; i++) F.emit(true, new V3(p.x + rnd(-0.3, 0.3), p.y + rnd(-1, 0.7), p.z + rnd(-0.3, 0.3)), new V3(rnd(-0.1, 0.1), rnd(0.8, 2.4), rnd(-0.1, 0.1)), { life: rnd(0.7, 1.3), s0: rnd(0.04, 0.1), s1: 0.01, frame: 10, col: pick([0xff00ff, 0x00ffff, 0x00ff70, 0xffffff]), rot: 0 }); },
    gas(F, p, sk, g) { if (g && g.fx) g.fx.gasCloud(p, 14); for (let i = 0; i < 6; i++) F.emit(true, p, rdir(rnd(0.3, 0.8)), { life: rnd(1, 1.6), s0: 0.05, frame: 8, col: 0xb0ff40, drag: 1, a: 0.8 }); },
    sludge(F, p) { for (let i = 0; i < 18; i++) F.emit(false, p, rdir(rnd(1.5, 3.2)).add(new V3(0, 1.6, 0)), { life: rnd(0.7, 1.2), s0: rnd(0.06, 0.11), frame: 15, col: pick([0x4a6a10, 0x6a8a20, 0x3a4a10]), grav: 9, drag: 0.4, rot: 0 }); F.smoke(p, 4, 0x2a3010, 0.5); },
    biohaz(F, p, sk, g) { if (g && g.fx) g.fx.gasCloud(p, 22); for (let i = 0; i < 12; i++) F.emit(true, p, rdir(rnd(0.5, 1.2)).add(new V3(0, 0.8, 0)), { life: rnd(1, 1.8), s0: rnd(0.05, 0.1), s1: 0.12, frame: 11, col: pick([0x80ff60, 0xc0ff80]), drag: 1.5, grav: -0.4, a: 0.8, rot: 0 }); },
    meltdown(F, p, sk, g) { F.glow(p, 0xa0ff60, 2.6, 0.5); if (g && g.fx) g.fx.gasCloud(p, 20); for (let i = 0; i < 30; i++) F.emit(true, p, rdir(rnd(2, 6)), { life: rnd(0.4, 0.9), s0: 0.06, s1: 0.01, frame: 8, col: pick([0xa0ff40, 0xe0ffa0, 0x60ff20]), drag: 1.8, grav: 2 }); for (let i = 0; i < 10; i++) F.emit(false, p, rdir(rnd(1.5, 3)).add(new V3(0, 1.4, 0)), { life: rnd(0.7, 1.2), s0: 0.08, frame: 15, col: 0x4aa020, grav: 9, drag: 0.4, rot: 0 }); F.smoke(p, 8, 0x1a2410, 0.8); },
    // ---- Frostbite ----
    frost(F, p) { F.glow(p, 0xc8ecff, 1.2, 0.35); for (let i = 0; i < 12; i++) F.emit(true, p, rdir(rnd(0.4, 1.1)).add(new V3(0, 0.3, 0)), { life: rnd(1.2, 2), s0: 0.25, s1: 0.7, frame: 7, col: pick([0xc8e8ff, 0xe8f6ff]), drag: 1.6, a: 0.45, spin: rnd(-1, 1) }); for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(0.8, 1.8)), { life: rnd(0.8, 1.4), s0: 0.08, s1: 0.03, frame: 1, col: 0xffffff, drag: 1.4, grav: 0.4, spin: 3 }); },
    snow(F, p) { F.emit(true, p, V0, { life: 0.6, s0: 0.6, s1: 1.4, frame: 7, col: 0xe8f4ff, a: 0.5, rot: 0 }); for (let i = 0; i < 26; i++) F.emit(true, p, rdir(rnd(1, 2.6)).add(new V3(0, 1.4, 0)), { life: rnd(1.6, 2.6), s0: rnd(0.05, 0.09), frame: 1, col: pick([0xffffff, 0xe0f0ff]), drag: 2.2, grav: 0.8, spin: rnd(-2, 2) }); },
    iceshards(F, p) { F.glow(p, 0x9adcff, 1.6, 0.35); for (let i = 0; i < 24; i++) F.emit(true, p, rdir(rnd(2, 4.5)), { life: rnd(0.7, 1.2), s0: rnd(0.04, 0.09), s1: 0.02, frame: 10, col: pick([0xbfe8ff, 0x8fd0f8, 0xffffff, 0x6ab4e8]), drag: 1.1, grav: 5, spin: rnd(-10, 10) }); for (let i = 0; i < 6; i++) F.emit(true, p, rdir(0.6), { life: rnd(0.6, 1), s0: 0.14, s1: 0.04, frame: 1, col: 0xffffff, spin: 3 }); },
    freeze(F, p) {
      F.glow(p, 0x50d8ff, 2.4, 0.5);
      for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; F.emit(true, new V3(p.x, p.y - 0.7, p.z), new V3(Math.cos(a) * 3.2, 0.1, Math.sin(a) * 3.2), { life: rnd(0.8, 1.2), s0: 0.25, s1: 0.6, frame: 7, col: 0x90dcff, drag: 2.4, a: 0.45 }); } // a ring of cold rolling out across the floor
      for (let i = 0; i < 30; i++) F.emit(true, p, rdir(rnd(2, 5)), { life: rnd(0.6, 1.2), s0: rnd(0.05, 0.1), s1: 0.02, frame: 10, col: pick([0xc0f0ff, 0x70d0ff, 0xffffff]), drag: 1, grav: 5, spin: rnd(-10, 10) });
      for (let i = 0; i < 12; i++) F.emit(true, p, rdir(rnd(0.8, 1.8)).add(new V3(0, 0.8, 0)), { life: rnd(1.4, 2.2), s0: 0.08, s1: 0.12, frame: 14, col: 0xffffff, drag: 2, grav: 0.3, spin: rnd(-2, 2) });
    },
    // ---- Infernal ----
    embers(F, p) { F.glow(p, 0xff7a20, 1.2, 0.3); for (let i = 0; i < 26; i++) F.emit(true, p, rdir(rnd(1, 2.6)).add(new V3(0, 1.6, 0)), { life: rnd(1, 1.8), s0: 0.05, s1: 0.015, frame: 8, col: pick([0xff8a30, 0xffb050, 0xff5a10]), drag: 1.2, grav: -0.6 }); F.smoke(p, 6, 0x1a1210, 0.6); },
    sulfur(F, p) { for (let i = 0; i < 12; i++) F.emit(false, p, rdir(rnd(0.4, 1)).add(new V3(0, 0.7, 0)), { life: rnd(1.4, 2.2), s0: 0.3, s1: 0.9, frame: 7, col: pick([0xc8b040, 0x9a8a30, 0x6a5a20]), drag: 1.4, a: 0.6, spin: rnd(-1, 1) }); for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(1, 2.4)).add(new V3(0, 1, 0)), { life: rnd(0.6, 1.1), s0: 0.05, s1: 0.01, frame: 8, col: pick([0xffd040, 0xff9a20]), drag: 1.4, grav: -0.4 }); },
    hellfire(F, p) { F.glow(p, 0xff6a10, 2, 0.4); for (let i = 0; i < 16; i++) F.emit(true, new V3(p.x + rnd(-0.25, 0.25), p.y - 0.6, p.z + rnd(-0.25, 0.25)), new V3(rnd(-0.3, 0.3), rnd(1.8, 3.2), rnd(-0.3, 0.3)), { life: rnd(0.5, 0.9), s0: rnd(0.2, 0.35), s1: 0.05, frame: 2, col: pick([0xff5a10, 0xff9a30, 0xffd060]), drag: 0.8, rot: 0 }); for (let i = 0; i < 16; i++) F.emit(true, p, rdir(rnd(2, 4)), { life: rnd(0.3, 0.7), s0: 0.05, s1: 0.01, frame: 8, col: pick([0xffa040, 0xffe080]), drag: 1.5, grav: 3 }); F.smoke(p, 6, 0x1a0c08, 0.7); },
    inferno(F, p) {
      F.glow(p, 0xff5010, 2.8, 0.55);
      for (let i = 0; i < 24; i++) F.emit(true, new V3(p.x + rnd(-0.35, 0.35), p.y - 0.8, p.z + rnd(-0.35, 0.35)), new V3(rnd(-0.4, 0.4), rnd(2.2, 4), rnd(-0.4, 0.4)), { life: rnd(0.5, 1), s0: rnd(0.25, 0.45), s1: 0.06, frame: 2, col: pick([0xff4a10, 0xff8a20, 0xffc850]), drag: 0.7, rot: 0 }); // a column of flame
      F.emit(true, p, new V3(0, 1.6, 0), { life: 1.4, s0: 0.3, s1: 0.5, frame: 5, col: 0xff6a20, drag: 0.6, a: 0.9, rot: 0 });
      for (let i = 0; i < 12; i++) F.emit(false, p, rdir(rnd(1.5, 3)).add(new V3(0, 1.6, 0)), { life: rnd(0.7, 1.2), s0: 0.07, frame: 15, col: pick([0xff6a10, 0xffa030]), grav: 9, drag: 0.4, rot: 0 });
      F.smoke(p, 10, 0x140a06, 0.9);
    },
    // ---- Midway ----
    confetti(F, p) { F.glow(p, 0xffd040, 1.1, 0.25); for (let i = 0; i < 36; i++) F.emit(false, p, rdir(rnd(1.5, 4)).add(new V3(0, 2, 0)), { life: rnd(1.4, 2.2), s0: 0.045, frame: 10, col: pick([0xff3040, 0xffd040, 0x40a0ff, 0x60e070, 0xff60c0, 0xffffff]), grav: 2.2, drag: 1.4, spin: rnd(-12, 12) }); },
    tickets(F, p) { F.glow(p, 0xffe0a0, 0.9, 0.25); for (let i = 0; i < 14; i++) F.emit(false, p, rdir(rnd(1, 2.6)).add(new V3(0, 1.8, 0)), { life: rnd(1.8, 2.8), s0: 0.09, s1: 0.08, frame: 10, col: pick([0xc8202a, 0xe8d8b0, 0xd84050]), grav: 1.2, drag: 2, spin: rnd(-6, 6) }); },
    spiral(F, p) { F.glow(p, 0xff40d0, 1.6, 0.35); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU * 2, r = 0.2 + i * 0.02; F.emit(true, new V3(p.x + Math.cos(a) * r, p.y + (i / 24) * 0.8 - 0.3, p.z + Math.sin(a) * r), new V3(-Math.sin(a) * 2.2 + Math.cos(a), 0.5, Math.cos(a) * 2.2 + Math.sin(a)), { life: rnd(0.8, 1.3), s0: 0.08, s1: 0.02, frame: i % 3 ? 14 : 1, col: pick([0xff40d0, 0xffffff, 0x40e0ff]), drag: 1.2, spin: 4 }); } },
    jester(F, p) {
      F.glow(p, 0xb060ff, 1.8, 0.4);
      for (let i = 0; i < 40; i++) F.emit(false, p, rdir(rnd(1.5, 4.2)).add(new V3(0, 2.2, 0)), { life: rnd(1.5, 2.4), s0: 0.045, frame: 10, col: pick([0xb060ff, 0x40e070, 0xffd040, 0xff4080, 0x40c0ff]), grav: 2.2, drag: 1.4, spin: rnd(-12, 12) });
      for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(1, 2.5)).add(new V3(0, 1, 0)), { life: rnd(0.9, 1.5), s0: 0.12, s1: 0.04, frame: 14, col: pick([0xffd040, 0xffffff]), drag: 1.5, spin: rnd(-3, 3) });
      F.emit(true, p, new V3(0, 1.4, 0), { life: 1.2, s0: 0.3, s1: 0.45, frame: 5, col: 0xd8b0ff, drag: 0.6, a: 0.85, rot: 0 });
    },
  };
  class SkinFX {
    constructor(game) { this.game = game; this.scene = game.scene; this.v2 = new THREE.Vector2(); this.sys = [this.mk(true), this.mk(false)]; }
    mk(add) {
      const n = SS.mobile ? 240 : 480, geo = pointsGeo(n), mat = pointMat(add), pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false; pts.renderOrder = 3; pts.raycast = NOOP; this.scene.add(pts);
      return { pts, geo, mat, n, i: 0, dirty: false, on: new Uint8Array(n), vel: new Float32Array(n * 3), life: new Float32Array(n), max: new Float32Array(n), s0: new Float32Array(n), s1: new Float32Array(n),
        grav: new Float32Array(n), drag: new Float32Array(n), spin: new Float32Array(n), flap: new Uint8Array(n), a0: new Float32Array(n), fin: new Float32Array(n) };
    }
    emit(add, p, v, o) {
      const S = this.sys[add ? 0 : 1], i = S.i, A = S.geo.attributes; S.i = (i + 1) % S.n;
      A.position.array[i * 3] = p.x; A.position.array[i * 3 + 1] = p.y; A.position.array[i * 3 + 2] = p.z; S.vel[i * 3] = v.x; S.vel[i * 3 + 1] = v.y; S.vel[i * 3 + 2] = v.z;
      S.life[i] = 0; S.max[i] = o.life; S.s0[i] = o.s0; S.s1[i] = o.s1 === undefined ? o.s0 : o.s1; S.grav[i] = o.grav || 0; S.drag[i] = o.drag || 0; S.spin[i] = o.spin || 0; S.flap[i] = o.flap ? 1 : 0; S.a0[i] = o.a === undefined ? 1 : o.a; S.fin[i] = o.fadeIn || 0.08;
      A.frame.array[i] = o.frame; A.rot.array[i] = o.rot === undefined ? Math.random() * TAU : o.rot;
      TC.setHex(o.col); A.tint.array[i * 3] = TC.r; A.tint.array[i * 3 + 1] = TC.g; A.tint.array[i * 3 + 2] = TC.b;
      A.size.array[i] = o.s0; A.alpha.array[i] = 0; S.on[i] = 1; S.dirty = true;
    }
    glow(p, col, size, life) { this.emit(true, p, V0, { life, s0: size * 0.5, s1: size, frame: 8, col, a: 0.9, fadeIn: 0.04, rot: 0 }); }
    smoke(p, n, col, size) { for (let i = 0; i < n; i++) this.emit(false, new V3(p.x + rnd(-0.15, 0.15), p.y + rnd(-0.2, 0.2), p.z + rnd(-0.15, 0.15)), rdir(rnd(0.2, 0.5)).add(UPV), { life: rnd(1, 1.8), s0: size * 0.5, s1: size * 1.4, frame: 7, col, drag: 1.4, a: 0.55, spin: rnd(-1, 1) }); }
    kill(id, p) { const sk = SS.WSKIN[id], f = sk && KILL[sk.kill]; if (f) f(this, p, sk, this.game); }
    update(dt) {
      const r = this.game.renderer; if (r) { r.getDrawingBufferSize(this.v2); for (const S of this.sys) S.mat.uniforms.uH.value = this.v2.y; }
      for (const S of this.sys) {
        if (!S.dirty) continue;
        const A = S.geo.attributes, P3 = A.position.array, Sz = A.size.array, Al = A.alpha.array, F = A.frame.array, Ro = A.rot.array, V = S.vel; let any = false;
        for (let i = 0; i < S.n; i++) {
          if (!S.on[i]) continue;
          S.life[i] += dt; const k = S.life[i] / S.max[i];
          if (k >= 1) { S.on[i] = 0; Al[i] = 0; Sz[i] = 0; continue; }
          any = true; const i3 = i * 3, dr = Math.max(0, 1 - S.drag[i] * dt);
          V[i3] *= dr; V[i3 + 1] = (V[i3 + 1] - S.grav[i] * dt) * dr; V[i3 + 2] *= dr;
          P3[i3] += V[i3] * dt; P3[i3 + 1] += V[i3 + 1] * dt; P3[i3 + 2] += V[i3 + 2] * dt;
          Sz[i] = S.s0[i] + (S.s1[i] - S.s0[i]) * k; Al[i] = S.a0[i] * Math.min(1, k / S.fin[i]) * Math.min(1, (1 - k) / 0.4);
          Ro[i] += S.spin[i] * dt; if (S.flap[i]) F[i] = 3 + (Math.floor(S.life[i] * 16 + i) % 2);
        }
        for (const [k] of ATTR) A[k].needsUpdate = true;
        S.dirty = any;
      }
    }
    dispose() { for (const S of this.sys) { this.scene.remove(S.pts); S.geo.dispose(); S.mat.dispose(); } }
  }
  SS.SkinFX = SkinFX;

  // ======================= sounds =======================
  // Built from the engine's own parts (js/audio.js). fire: a short layer on top of the gunshot, kill: a sting where the
  // zombie dies, equip: a flourish when you put the skin on. Shot and kill sounds are baked into samples like the gore.
  const EPS = 0.0001, ramp = (p, t, v) => p.exponentialRampToValueAtTime(Math.max(EPS * 2, v), t);
  const adsr = (p, t, a, peak, d, hold = 0) => { p.setValueAtTime(EPS, t); ramp(p, t + Math.max(0.0004, a), peak); if (hold > 0) p.setValueAtTime(Math.max(EPS * 2, peak), t + a + hold); ramp(p, t + a + hold + Math.max(0.005, d), EPS); };
  function osc(a, t0, f, dur, vol, out, o = {}) { // one oscillator voice: glide, pitch curve, vibrato, a lowpass for the buzzy waves
    const c = a.ctx, t = c.currentTime + t0, s = c.createOscillator(), g = c.createGain();
    s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
    if (o.curve) for (const [k, fr] of o.curve) s.frequency.linearRampToValueAtTime(fr, t + dur * k);
    if (o.det) s.detune.value = o.det;
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = f * o.vib[1]; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + dur + 0.1); }
    const atk = o.atk === undefined ? 0.005 : o.atk;
    adsr(g.gain, t, atk, vol, Math.max(0.01, dur - atk));
    let dst = out; if (o.lp) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp; lp.Q.value = 0.6; lp.connect(out); dst = lp; }
    s.connect(g); g.connect(dst); s.start(t); s.stop(t + dur + 0.1);
  }
  function crush(a, out, steps) { // a bit-crusher: boosted into a staircase and back down, so quiet sounds crunch too instead of rounding to silence
    const c = a.ctx, pre = c.createGain(), w = c.createWaveShaper(), post = c.createGain(), n = 1024, cv = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; cv[i] = Math.round(x * steps) / steps; }
    w.curve = cv; pre.gain.value = 12; post.gain.value = 1 / 12; pre.connect(w); w.connect(post); post.connect(out); return pre;
  }
  function whisp(a, t0, dur, vol, o) { for (let t = t0; t < t0 + dur;) { const d = rnd(0.05, 0.12); a.burst(t, d, vol * rnd(0.5, 1), o, { color: 'white', type: 'bandpass', f0: rnd(1800, 4200), f1: rnd(1400, 3600), q: rnd(2, 5), atk: d * 0.3 }); t += d * rnd(0.7, 1.3); } }
  function geiger(a, t0, dur, n, vol, o) { for (let i = 0; i < n; i++) a.burst(t0 + Math.random() * dur, 0.003, vol * rnd(0.5, 1), o, { type: 'highpass', f0: 2500, q: 0.7, atk: 0.0002 }); }
  function meow(a, t0, d, v, o) { a.vox(t0, d, v, o, { f0: 600, curve: [[0.3, 820], [1, 480]], form: [[500, 1500, 3000], [900, 1700, 3200], [620, 1200, 2800]], breath: 0.25, atk: 0.03, rel: d * 0.4, bright: 5200, vib: [6, 0.03], chest: 0.05 }); }
  const now = (a, dt = 0) => a.ctx.currentTime + dt;
  const SND = {
    rosary: {
      fire(a, o) { a.clink(0, 0.12, o, rnd(4800, 5600), 0.14, [1, 2.76, 5.4]); },
      kill(a, o) { const f = rnd(840, 900); for (const [r, v, d] of [[1, 0.06, 1.4], [2.0, 0.03, 0.9], [2.76, 0.025, 0.7], [5.4, 0.012, 0.4]]) osc(a, 0, f * r, d, v, o, { atk: 0.002 }); a.clink(0, 0.1, o, f * 2, 0.1); },
      equip(a, o) { for (let i = 0; i < 8; i++) a.clink(i * rnd(0.03, 0.06), rnd(0.06, 0.12), o, rnd(2800, 4200), 0.05); a.clink(0.42, 0.18, o, 5200, 0.3, [1, 2.76, 5.4]); },
    },
    lace: {
      fire(a, o) { a.burst(0, 0.16, 0.05, o, { color: 'pink', type: 'bandpass', f0: 2200, f1: 900, q: 1.4, atk: 0.05 }); osc(a, 0, 659, 0.16, 0.012, o, { to: 620, atk: 0.02 }); },
      kill(a, o) { [440, 523.3, 659.3, 880, 1046.5].forEach((f, i) => a.tine(f, now(a, i * 0.07), 0.07, o, 0.9)); a.burst(0, 0.5, 0.03, o, { color: 'pink', type: 'bandpass', f0: 3000, f1: 1500, q: 1, atk: 0.1 }); },
      equip(a, o) { for (let i = 0; i < 3; i++) a.burst(i * 0.09, 0.12, 0.06, o, { color: 'pink', type: 'bandpass', f0: rnd(2500, 4000), q: 0.7, atk: 0.03 }); a.tine(1318.5, now(a, 0.3), 0.06, o, 1.2); a.tine(987.8, now(a, 0.42), 0.05, o, 1.2); },
    },
    cathedral: {
      fire(a, o) { a.clink(0, 0.1, o, rnd(3200, 3600), 0.18, [1, 2, 3.01]); osc(a, 0, pick([1046.5, 1318.5, 1568]), 0.3, 0.014, o, { atk: 0.004 }); },
      kill(a, o) { for (const f of [261.6, 329.6, 392]) a.vox(0, 1.3, 0.045, o, { f0: f, f1: f, form: [[730, 1090, 2440], [700, 1150, 2500]], breath: 0.25, atk: 0.12, rel: 0.6, bright: 4200, vib: [5, 0.012], chest: 0.1, jitter: 0.01 }); a.padNotes([130.8, 196], 0, 1.4, 0.03, o, 1500); },
      equip(a, o) { a.padNotes([130.8, 196, 261.6, 329.6, 392], 0, 1.8, 0.05, o, 2200); a.sub(0, 65, 60, 1.6, 0.18, o, { atk: 0.1 }); a.clink(0.05, 0.12, o, 3400, 0.4, [1, 2, 3.01]); },
    },
    nocturne: {
      fire(a, o) { a.sub(0, 120, 70, 0.2, 0.16, o); osc(a, 0, 220, 0.14, 0.02, o, { type: 'sawtooth', to: 200, lp: 1200 }); osc(a, 0.02, rnd(3800, 4400), 0.04, 0.008, o, { to: 3000 }); },
      kill(a, o) {
        for (const [r, v, d] of [[0.5, 0.03, 2.2], [1, 0.05, 2.0], [1.2, 0.025, 1.5], [1.5, 0.02, 1.2], [2, 0.025, 1.0], [2.52, 0.012, 0.7], [3, 0.01, 0.5]]) osc(a, 0, 110 * r, d, v, o, { atk: 0.003, det: rnd(-3, 3) });
        a.burst(0, 0.05, 0.12, o, { type: 'bandpass', f0: 1600, q: 0.8, atk: 0.0005 });
        for (let i = 0; i < 12; i++) a.burst(0.15 + i * 0.03 + Math.random() * 0.01, 0.018, 0.04, o, { color: 'pink', type: 'bandpass', f0: rnd(1200, 2200), q: 1.5, atk: 0.003 }); // wings
      },
      equip(a, o) { a.padNotes([110, 164.8, 220, 261.6], 0, 2.0, 0.05, o, 1400); osc(a, 0, 440, 1.6, 0.02, o, { atk: 0.003 }); osc(a, 0, 1056, 1.0, 0.008, o, { atk: 0.003 }); a.sub(0, 55, 50, 1.8, 0.2, o, { atk: 0.2 }); },
    },
    omen: {
      fire(a, o) { a.thump(0, 0.18, o, 85); a.burst(0.01, 0.06, 0.04, o, { color: 'pink', type: 'bandpass', f0: 650, q: 4, atk: 0.005 }); },
      kill(a, o) { for (const t0 of [0, 0.36]) a.vox(t0, 0.28, 0.09, o, { f0: rnd(480, 560), f1: rnd(360, 400), form: [[950, 1500, 2700], [700, 1200, 2400]], breath: 0.5, rough: 0.9, fry: true, atk: 0.015, rel: 0.12, drive: 9, bright: 4200 }); }, // caw, caw
      equip(a, o) { a.padNotes([55, 58.3, 82.4], 0, 1.8, 0.05, o, 500); a.sub(0, 48, 40, 1.6, 0.22, o, { atk: 0.3 }); whisp(a, 0.4, 0.8, 0.05, o); },
    },
    butcher: {
      fire(a, o) { a.burst(0, 0.07, 0.07, o, { color: 'pink', type: 'bandpass', f0: 900, f1: 300, q: 3, atk: 0.002 }); a.bubble(rnd(500, 800), 0.02, 0.04, o); },
      kill(a, o) { a.clack(0, 0.55, o, 1700); a.thump(0, 0.5, o, 90); a.burst(0.01, 0.16, 0.2, o, { color: 'pink', type: 'bandpass', f0: 1100, f1: 200, q: 5, atk: 0.001 }); a.gush(0.35, 0.08, o, 0.05, 700); for (let i = 0; i < 3; i++) a.bubble(rnd(400, 700), rnd(0.1, 0.35), 0.05, o); },
      equip(a, o) { for (const t0 of [0, 0.3]) { a.burst(t0, 0.24, 0.06, o, { type: 'bandpass', f0: 3500, f1: 6500, q: 4, atk: 0.04 }); a.clink(t0 + 0.2, 0.08, o, 4200, 0.2, [1, 1.53]); } }, // a blade on the steel, twice
    },
    watcher: {
      fire(a, o) { a.burst(0, 0.03, 0.07, o, { type: 'bandpass', f0: 1200, q: 3, atk: 0.001 }); a.bubble(rnd(800, 1000), 0.01, 0.035, o); },
      kill(a, o) { whisp(a, 0, 1.0, 0.07, o); a.sub(0, 62, 44, 0.16, 0.18, o); a.sub(0.19, 56, 40, 0.18, 0.13, o); },
      equip(a, o) { for (const t0 of [0, 0.62]) { a.sub(t0, 62, 44, 0.16, 0.24, o); a.sub(t0 + 0.19, 56, 40, 0.18, 0.17, o); } whisp(a, 0.3, 1.0, 0.06, o); },
    },
    soulreaver: {
      fire(a, o) { a.vox(0, 0.2, 0.05, o, { f0: 75, f1: 62, form: [[500, 900, 2400]], fry: true, rough: 1, drive: 12, atk: 0.01, rel: 0.1, bright: 2400 }); a.sub(0, 85, 40, 0.2, 0.18, o); },
      kill(a, o) { a.vox(0, 0.95, 0.06, o, { f0: 900, curve: [[0.2, 1150], [1, 280]], form: [[800, 1200, 2800], [500, 900, 2400]], breath: 0.6, rough: 0.5, drive: 6, atk: 0.03, rel: 0.4, bright: 5000 }); a.whoosh(0, 0.9, 0.1, o, 3200, 300, 1.2); a.sub(0.1, 60, 30, 1.0, 0.28, o, { drive: 4 }); },
      equip(a, o) { for (let i = 0; i < 10; i++) a.clink(i * rnd(0.035, 0.06), rnd(0.08, 0.14), o, rnd(1800, 3200), 0.07); a.padNotes([55, 82.4, 110], 0.2, 1.8, 0.05, o, 700); a.sub(0.2, 50, 40, 1.6, 0.22, o, { atk: 0.3 }); },
    },
    bubblegum: {
      fire(a, o) { a.bubble(rnd(600, 900), 0, 0.1, o); a.burst(0, 0.006, 0.04, o, { type: 'highpass', f0: 3000, atk: 0.0003 }); },
      kill(a, o) { for (let i = 0; i < 6; i++) a.bubble(rnd(500, 1100), i * rnd(0.04, 0.08), 0.1, o); osc(a, 0.3, 1800, 0.1, 0.03, o, { to: 2600 }); },
      equip(a, o) { osc(a, 0, 300, 0.32, 0.04, o, { to: 900, atk: 0.05 }); a.bubble(700, 0.34, 0.16, o); a.burst(0.34, 0.01, 0.08, o, { type: 'highpass', f0: 2500, atk: 0.0003 }); },
    },
    macaron: {
      fire(a, o) { a.tine(pick([1568, 1760, 2093, 2349]), now(a), 0.05, o, 0.5); },
      kill(a, o) { [1318.5, 1568, 1975.5, 2637].forEach((f, i) => a.tine(f, now(a, i * 0.05), 0.06, o, 0.8)); a.burst(0, 0.5, 0.02, o, { type: 'highpass', f0: 6000, atk: 0.05 }); },
      equip(a, o) { for (const f of [1046.5, 1318.5, 1568]) a.tine(f, now(a), 0.06, o, 1.4); a.tine(2093, now(a, 0.18), 0.07, o, 1.4); },
    },
    kitty: {
      fire(a, o) { osc(a, 0, 1400, 0.05, 0.03, o, { to: 2000 }); osc(a, 0.05, 2000, 0.06, 0.025, o, { to: 1500 }); },
      kill(a, o) { meow(a, 0, 0.45, 0.08, o); },
      equip(a, o) { meow(a, 0, 0.5, 0.09, o); for (let i = 0; i < 4; i++) a.clink(0.5 + i * 0.05, 0.08, o, rnd(4000, 6000), 0.2, [1, 2.4]); },
    },
    lovestruck: {
      fire(a, o) { const f = pick([523.3, 587.3, 659.3, 784, 880, 1046.5]); a.tine(f, now(a), 0.06, o, 1.0); osc(a, 0, f, 0.6, 0.012, o, { atk: 0.004 }); },
      kill(a, o) { [2093, 1760, 1568, 1318.5, 1174.7, 1046.5, 880, 784].forEach((f, i) => a.tine(f, now(a, i * 0.04), 0.06, o, 1.0)); a.burst(0, 0.6, 0.02, o, { type: 'highpass', f0: 6000, atk: 0.1 }); },
      equip(a, o) { [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093].forEach((f, i) => a.tine(f, now(a, i * 0.035), 0.055, o, 1.2)); for (const f of [1046.5, 1318.5, 1568]) a.tine(f, now(a, 0.45), 0.05, o, 1.6); },
    },
    wraith: {
      fire(a, o) { a.whoosh(0, 0.18, 0.05, o, 2600, 900, 1); },
      kill(a, o) { a.burst(0, 1.2, 0.1, o, { color: 'pink', type: 'bandpass', f0: 500, f1: 380, q: 8, atk: 0.3 }); osc(a, 0, 300, 1.2, 0.02, o, { curve: [[0.3, 420], [1, 250]], vib: [5, 0.03], atk: 0.25 }); },
      equip(a, o) { a.burst(0, 0.7, 0.08, o, { color: 'pink', type: 'bandpass', f0: 1200, f1: 700, q: 0.8, atk: 0.3 }); osc(a, 0.1, 196, 0.9, 0.025, o, { atk: 0.3, vib: [4, 0.02] }); },
    },
    seance: {
      fire(a, o) { a.burst(0, 0.08, 0.035, o, { type: 'bandpass', f0: 2600, f1: 1800, q: 2.5, atk: 0.02 }); },
      kill(a, o) { for (const t0 of [0, 0.22]) { a.thump(t0, 0.45, o, 140); a.clack(t0, 0.2, o, 900); } whisp(a, 0.55, 0.7, 0.05, o); }, // knock, knock
      equip(a, o) { a.burst(0, 0.08, 0.18, o, { type: 'highpass', f0: 2800, q: 0.7, atk: 0.003 }); a.burst(0.06, 0.6, 0.08, o, { color: 'pink', type: 'bandpass', f0: 500, f1: 900, q: 0.9, atk: 0.06 }); whisp(a, 0.5, 0.7, 0.05, o); }, // a match struck
    },
    ecto: {
      fire(a, o) { osc(a, 0, 700, 0.16, 0.035, o, { to: 920, vib: [7, 0.03], atk: 0.02 }); },
      kill(a, o) { osc(a, 0, 330, 1.1, 0.05, o, { to: 220, vib: [5, 0.04], atk: 0.2 }); osc(a, 0.1, 495, 1.0, 0.025, o, { to: 330, vib: [5.5, 0.04], atk: 0.2 }); a.whoosh(0, 0.9, 0.06, o, 400, 1500, 1); },
      equip(a, o) { osc(a, 0, 300, 1.1, 0.05, o, { to: 900, vib: [6.5, 0.03], atk: 0.1 }); a.bubble(500, 0.2, 0.05, o); a.bubble(700, 0.5, 0.05, o); },
    },
    banshee: {
      fire(a, o) { osc(a, 0, 1150, 0.2, 0.022, o, { to: 1500, vib: [9, 0.02], atk: 0.02 }); a.whoosh(0, 0.15, 0.03, o, 3000, 1500, 1); },
      kill(a, o) { a.vox(0, 1.3, 0.075, o, { f0: 880, curve: [[0.15, 1250], [0.6, 1150], [1, 480]], form: [[800, 1150, 2900], [350, 2000, 2800]], breath: 0.7, rough: 0.3, bright: 6000, vib: [7, 0.04], atk: 0.05, rel: 0.6 }); a.whoosh(0, 1.1, 0.08, o, 600, 3500, 0.8); },
      equip(a, o) { osc(a, 0, 600, 1.5, 0.04, o, { curve: [[0.4, 1100], [1, 700]], vib: [6, 0.03], atk: 0.15 }); a.burst(0.2, 1.2, 0.03, o, { type: 'highpass', f0: 6000, atk: 0.3 }); },
    },
    synthwave: {
      fire(a, o) { osc(a, 0, 1400, 0.1, 0.025, o, { type: 'square', to: 280, lp: 4000 }); },
      kill(a, o) { [523.3, 659.3, 784, 1046.5].forEach((f, i) => osc(a, i * 0.065, f, 0.09, 0.03, o, { type: 'square', lp: 5000 })); a.sub(0, 110, 60, 0.3, 0.15, o); },
      equip(a, o) { a.padNotes([261.6, 329.6, 392, 523.3], 0, 1.1, 0.06, o, 3200); osc(a, 0, 200, 0.5, 0.02, o, { type: 'sawtooth', to: 1600, lp: 5000 }); },
    },
    arcade: {
      fire(a, o) { osc(a, 0, 880, 0.05, 0.025, o, { type: 'square', to: 1320, lp: 6000 }); },
      kill(a, o) { osc(a, 0, 987.8, 0.07, 0.035, o, { type: 'square', lp: 7000, atk: 0.001 }); osc(a, 0.07, 1318.5, 0.28, 0.035, o, { type: 'square', lp: 7000, atk: 0.001 }); }, // ka-ching
      equip(a, o) { [523.3, 659.3, 784, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => osc(a, i * 0.05, f, 0.06, 0.03, o, { type: 'square', lp: 7000, atk: 0.001 })); },
    },
    overclock: {
      fire(a, o) { a.burst(0, 0.06, 0.07, o, { type: 'bandpass', f0: 3200, f1: 800, q: 2, atk: 0.001 }); osc(a, 0, 1800, 0.06, 0.012, o, { type: 'sawtooth', to: 400, lp: 6000 }); },
      kill(a, o) { for (let i = 0; i < 9; i++) a.burst(Math.random() * 0.45, 0.012, 0.12, o, { type: 'highpass', f0: 2200, atk: 0.0004 }); osc(a, 0, 120, 0.45, 0.035, o, { type: 'sawtooth', lp: 2000 }); a.sub(0, 90, 45, 0.3, 0.18, o); },
      equip(a, o) { osc(a, 0, 60, 1.0, 0.035, o, { type: 'sawtooth', to: 120, lp: 1500, atk: 0.2 }); osc(a, 0, 120, 1.0, 0.018, o, { type: 'square', to: 240, lp: 2500, atk: 0.2 }); for (let i = 0; i < 5; i++) a.burst(0.9 + Math.random() * 0.15, 0.01, 0.1, o, { type: 'highpass', f0: 2500, atk: 0.0004 }); },
    },
    glitch: {
      fire(a, o) { const cr = crush(a, o, 5); osc(a, 0, rnd(300, 1200), 0.07, 0.05, cr, { type: 'square', to: rnd(150, 2400) }); a.burst(0, 0.03, 0.04, cr, { type: 'highpass', f0: 1500, atk: 0.001 }); },
      kill(a, o) { const cr = crush(a, o, 4); osc(a, 0, 1200, 0.6, 0.05, cr, { type: 'square', to: 80 }); for (let i = 0; i < 8; i++) a.burst(i * 0.07, 0.02, 0.08, cr, { type: 'bandpass', f0: rnd(500, 4000), q: 2, atk: 0.001 }); },
      equip(a, o) { const cr = crush(a, o, 5); for (let i = 0; i < 6; i++) osc(a, i * 0.06, rnd(200, 1600), 0.05, 0.04, cr, { type: 'square' }); osc(a, 0.4, 100, 0.5, 0.04, cr, { type: 'square', to: 1600 }); a.tine(1318.5, now(a, 0.95), 0.05, o, 1); },
    },
    hazmat: {
      fire(a, o) { geiger(a, 0, 0.12, 4, 0.14, o); },
      kill(a, o) { a.burst(0, 0.7, 0.09, o, { type: 'highpass', f0: 4000, atk: 0.02 }); geiger(a, 0, 0.6, 12, 0.14, o); },
      equip(a, o) { a.burst(0, 0.26, 0.08, o, { type: 'bandpass', f0: 2000, f1: 5200, q: 3, atk: 0.01 }); a.clack(0.27, 0.3, o, 2000); geiger(a, 0.35, 0.5, 8, 0.12, o); },
    },
    sludge: {
      fire(a, o) { a.bubble(rnd(260, 340), 0, 0.1, o); a.bubble(rnd(400, 500), 0.03, 0.06, o); },
      kill(a, o) { a.gush(0.5, 0.12, o, 0, 380); a.thump(0, 0.3, o, 100); for (let i = 0; i < 5; i++) a.bubble(rnd(200, 450), rnd(0.05, 0.5), 0.07, o); },
      equip(a, o) { for (let i = 0; i < 3; i++) { a.bubble(rnd(180, 260), i * 0.18, 0.12, o); a.burst(i * 0.18, 0.08, 0.06, o, { color: 'brown', type: 'lowpass', f0: 400, atk: 0.005 }); } }, // glug, glug, glug
    },
    biohazard: {
      fire(a, o) { a.burst(0, 0.1, 0.045, o, { type: 'highpass', f0: 5000, atk: 0.003 }); a.bubble(rnd(900, 1300), 0.01, 0.04, o); a.bubble(rnd(900, 1300), 0.05, 0.03, o); },
      kill(a, o) { a.burst(0, 0.8, 0.08, o, { type: 'highpass', f0: 3500, atk: 0.03 }); a.gush(0.6, 0.08, o, 0.1, 500); for (let i = 0; i < 6; i++) a.bubble(rnd(300, 800), rnd(0.1, 0.7), 0.06, o); },
      equip(a, o) { a.gush(0.45, 0.1, o, 0, 600); geiger(a, 0.2, 0.6, 9, 0.12, o); },
    },
    meltdown: {
      fire(a, o) { geiger(a, 0, 0.1, 8, 0.12, o); osc(a, 0, 120, 0.12, 0.018, o, { type: 'sawtooth', lp: 900 }); },
      kill(a, o) { geiger(a, 0, 0.9, 40, 0.12, o); a.sub(0, 70, 30, 0.9, 0.35, o, { drive: 5 }); a.burst(0, 0.6, 0.18, o, { color: 'brown', type: 'lowpass', f0: 300, atk: 0.005 }); a.burst(0.1, 0.8, 0.06, o, { type: 'highpass', f0: 4000, atk: 0.05 }); },
      equip(a, o) { osc(a, 0, 55, 1.4, 0.04, o, { type: 'sawtooth', to: 110, lp: 1200, atk: 0.3 }); for (let i = 0; i < 3; i++) { osc(a, 0.5 + i * 0.24, 880, 0.11, 0.025, o, { type: 'square', lp: 4000 }); osc(a, 0.62 + i * 0.24, 660, 0.11, 0.025, o, { type: 'square', lp: 4000 }); } geiger(a, 0, 1.2, 20, 0.1, o); },
    },
    // ---- Frostbite ----
    rime: {
      fire(a, o) { a.clink(0, 0.08, o, rnd(5200, 6200), 0.08, [1, 2.4]); a.burst(0, 0.012, 0.05, o, { type: 'highpass', f0: 5000, atk: 0.0004 }); },
      kill(a, o) { a.burst(0, 0.05, 0.07, o, { type: 'highpass', f0: 2400, q: 0.7, atk: 0.0006 }); for (let i = 0; i < 8; i++) a.clink(0.02 + i * rnd(0.02, 0.05), rnd(0.07, 0.11), o, rnd(3800, 6400), 0.12, [1, 2.4]); a.burst(0.05, 0.5, 0.05, o, { color: 'pink', type: 'bandpass', f0: 5000, f1: 2500, q: 1, atk: 0.05 }); }, // the crust cracks
      equip(a, o) { for (let i = 0; i < 14; i++) a.burst(i * rnd(0.02, 0.04), 0.006, rnd(0.04, 0.08), o, { type: 'highpass', f0: rnd(3500, 6000), atk: 0.0003 }); a.tine(1568, now(a, 0.42), 0.06, o, 1.2); a.tine(2349, now(a, 0.5), 0.05, o, 1.2); },
    },
    snowfall: {
      fire(a, o) { for (let i = 0; i < 3; i++) a.clink(i * 0.025, 0.05, o, rnd(3400, 4200), 0.12, [1, 1.52, 2.43]); }, // sleigh bells
      kill(a, o) { for (let i = 0; i < 12; i++) a.clink(i * rnd(0.02, 0.04), rnd(0.02, 0.035), o, rnd(3200, 4400), 0.14, [1, 1.52, 2.43]); [1568, 1318.5, 1174.7, 1046.5].forEach((f, i) => a.tine(f, now(a, 0.1 + i * 0.09), 0.08, o, 1.0)); },
      equip(a, o) { for (let i = 0; i < 16; i++) a.clink(i * rnd(0.03, 0.05), rnd(0.04, 0.08), o, rnd(3200, 4400), 0.14, [1, 1.52, 2.43]); a.padNotes([261.6, 329.6, 392], 0.1, 1.5, 0.04, o, 2600); },
    },
    glacier: {
      fire(a, o) { a.clink(0, 0.1, o, rnd(2800, 3300), 0.16, [1, 2.76, 5.4]); osc(a, 0, 1760, 0.2, 0.01, o, { atk: 0.003 }); },
      kill(a, o) { a.burst(0, 0.08, 0.18, o, { type: 'highpass', f0: 1800, q: 0.7, atk: 0.0006 }); for (let i = 0; i < 14; i++) a.clink(Math.random() * 0.4, rnd(0.05, 0.1), o, rnd(2400, 5200), 0.1, [1, 2.76]); a.sub(0, 90, 45, 0.4, 0.2, o); }, // it shatters
      equip(a, o) { osc(a, 0, 70, 1.1, 0.04, o, { type: 'sawtooth', to: 55, lp: 400, atk: 0.2 }); [1318.5, 1975.5, 2637].forEach((f, i) => a.tine(f, now(a, 0.5 + i * 0.12), 0.05, o, 1.4)); }, // the ice groans, then rings
    },
    zero: {
      fire(a, o) { a.whoosh(0, 0.14, 0.05, o, 4000, 1500, 1.2); a.clink(0, 0.06, o, rnd(4400, 5200), 0.1, [1, 2.76]); a.sub(0, 110, 70, 0.12, 0.1, o); },
      kill(a, o) { a.sub(0, 70, 28, 0.9, 0.3, o, { drive: 4 }); a.burst(0, 0.7, 0.08, o, { type: 'bandpass', f0: 4000, f1: 1200, q: 1.2, atk: 0.02 }); for (let i = 0; i < 12; i++) a.clink(0.05 + Math.random() * 0.4, rnd(0.04, 0.08), o, rnd(3000, 6000), 0.1, [1, 2.76]); for (const f of [1046.5, 1568, 2093]) osc(a, 0.15, f, 1.1, 0.012, o, { atk: 0.01 }); }, // flash-frozen solid
      equip(a, o) { a.whoosh(0, 0.8, 0.08, o, 500, 4000, 1); a.padNotes([130.8, 196, 293.7], 0, 1.8, 0.04, o, 1800); [2093, 2637, 3136].forEach((f, i) => a.tine(f, now(a, 0.6 + i * 0.1), 0.05, o, 1.4)); },
    },
    // ---- Infernal ----
    cinder: {
      fire(a, o) { for (let i = 0; i < 4; i++) a.burst(Math.random() * 0.12, 0.004, rnd(0.06, 0.12), o, { type: 'highpass', f0: rnd(2000, 4000), atk: 0.0003 }); }, // a crackle
      kill(a, o) { a.whoosh(0, 0.5, 0.1, o, 300, 1500, 1); for (let i = 0; i < 14; i++) a.burst(Math.random() * 0.7, 0.004, rnd(0.06, 0.14), o, { type: 'highpass', f0: rnd(1800, 4000), atk: 0.0003 }); a.thump(0, 0.3, o, 110); },
      equip(a, o) { a.burst(0, 0.08, 0.18, o, { type: 'highpass', f0: 2800, q: 0.7, atk: 0.003 }); a.burst(0.06, 1.0, 0.1, o, { color: 'brown', type: 'lowpass', f0: 600, atk: 0.2 }); for (let i = 0; i < 10; i++) a.burst(0.2 + Math.random() * 0.9, 0.004, rnd(0.05, 0.1), o, { type: 'highpass', f0: rnd(2000, 4000), atk: 0.0003 }); }, // a match, then the coals catch
    },
    brimstone: {
      fire(a, o) { a.thump(0, 0.16, o, 70); a.burst(0, 0.1, 0.03, o, { type: 'highpass', f0: 4500, atk: 0.01 }); },
      kill(a, o) { a.burst(0, 0.6, 0.06, o, { type: 'highpass', f0: 4000, atk: 0.05 }); a.whoosh(0, 0.6, 0.08, o, 200, 900, 1); for (let i = 0; i < 5; i++) a.bubble(rnd(150, 300), rnd(0.05, 0.5), 0.07, o); }, // a hiss and a sulphur pit's blurp
      equip(a, o) { a.sub(0, 45, 40, 1.4, 0.22, o, { atk: 0.2, drive: 3 }); a.burst(0.2, 1.0, 0.05, o, { type: 'highpass', f0: 4000, atk: 0.3 }); a.thump(1.0, 0.4, o, 60); },
    },
    hellforged: {
      fire(a, o) { a.clink(0, 0.12, o, rnd(1700, 1900), 0.18, [1, 2.71, 5.1]); a.sub(0, 120, 70, 0.12, 0.1, o); },
      kill(a, o) { a.clink(0, 0.22, o, 1200, 0.5, [1, 2.71, 5.1]); a.thump(0, 0.4, o, 80); a.whoosh(0.05, 0.5, 0.08, o, 300, 1400, 1); a.vox(0.08, 0.7, 0.06, o, { f0: 70, f1: 50, form: [[500, 900, 2400]], fry: true, rough: 1, drive: 10, atk: 0.04, rel: 0.3, bright: 2200 }); }, // the anvil rings, something below growls
      equip(a, o) { for (const t0 of [0, 0.32, 0.64]) { a.clink(t0, 0.2, o, rnd(1500, 1800), 0.3, [1, 2.71, 5.1]); a.thump(t0, 0.25, o, 90); } a.burst(0.95, 0.8, 0.1, o, { type: 'highpass', f0: 3000, atk: 0.01 }); }, // three hammer blows, then the quench
    },
    inferno: {
      fire(a, o) { a.burst(0, 0.14, 0.12, o, { color: 'brown', type: 'bandpass', f0: 500, f1: 200, q: 0.8, atk: 0.005 }); a.sub(0, 100, 55, 0.14, 0.12, o); },
      kill(a, o) { a.sub(0, 60, 25, 1.0, 0.32, o, { drive: 6 }); a.burst(0, 1.0, 0.2, o, { color: 'brown', type: 'lowpass', f0: 500, atk: 0.02 }); a.whoosh(0, 0.8, 0.1, o, 200, 1800, 0.9); a.vox(0.05, 0.9, 0.06, o, { f0: 110, curve: [[0.3, 140], [1, 70]], form: [[600, 1000, 2500], [500, 850, 2300]], breath: 0.5, rough: 0.9, fry: true, drive: 9, atk: 0.06, rel: 0.4, bright: 2600 }); }, // a roar of flame
      equip(a, o) { a.burst(0, 1.4, 0.12, o, { color: 'brown', type: 'bandpass', f0: 200, f1: 900, q: 0.8, atk: 0.5 }); a.sub(0, 40, 70, 1.4, 0.24, o, { atk: 0.4, drive: 3 }); for (let i = 0; i < 12; i++) a.burst(0.3 + Math.random() * 1.1, 0.004, rnd(0.05, 0.1), o, { type: 'highpass', f0: rnd(2000, 4000), atk: 0.0003 }); },
    },
    // ---- Midway ----
    bigtop: {
      fire(a, o) { a.bubble(rnd(900, 1200), 0, 0.06, o); a.burst(0, 0.005, 0.05, o, { type: 'highpass', f0: 3000, atk: 0.0003 }); },
      kill(a, o) { for (const t0 of [0, 0.2]) { osc(a, t0, 410, 0.16, 0.04, o, { type: 'sawtooth', to: 380, lp: 2400, atk: 0.01 }); osc(a, t0, 615, 0.16, 0.025, o, { type: 'square', to: 570, lp: 2400, atk: 0.01 }); } }, // honk honk
      equip(a, o) { for (let i = 0; i < 14; i++) a.thump(i * 0.045, 0.12 + i * 0.012, o, 180); a.thump(0.7, 0.45, o, 90); a.burst(0.7, 0.9, 0.1, o, { type: 'highpass', f0: 5000, atk: 0.003 }); }, // a drum roll and a crash
    },
    admitone: {
      fire(a, o) { a.clack(0, 0.1, o, 3200); },
      kill(a, o) { a.clink(0, 0.12, o, 2800, 0.5, [1, 2.4, 4.1]); a.clack(0, 0.2, o, 1800); for (let i = 0; i < 6; i++) a.burst(0.1 + i * 0.05, 0.03, 0.05, o, { color: 'pink', type: 'bandpass', f0: rnd(1500, 3000), q: 1.5, atk: 0.003 }); }, // ka-ching, then paper fluttering
      equip(a, o) { for (let i = 0; i < 5; i++) a.burst(i * 0.035, 0.03, 0.08, o, { type: 'bandpass', f0: rnd(2500, 4500), q: 2, atk: 0.002 }); a.clink(0.3, 0.14, o, 2800, 0.6, [1, 2.4, 4.1]); }, // a ticket torn off the roll
    },
    funhouse: {
      fire(a, o) { osc(a, 0, 300, 0.14, 0.03, o, { type: 'triangle', curve: [[0.4, 700], [1, 420]] }); }, // boing
      kill(a, o) { [784, 740, 698.5, 659.3, 622.3, 587.3].forEach((f, i) => osc(a, i * 0.09, f, 0.12, 0.06, o, { type: 'triangle', vib: [9, 0.03], atk: 0.01 })); osc(a, 0.5, 200, 0.5, 0.04, o, { type: 'sawtooth', to: 60, lp: 1200 }); }, // a wobbly way down
      equip(a, o) { osc(a, 0, 400, 0.45, 0.035, o, { curve: [[0.5, 1600], [1, 800]], vib: [5, 0.02] }); osc(a, 0.5, 1600, 0.4, 0.03, o, { to: 300 }); }, // slide whistles
    },
    jester: {
      fire(a, o) { a.clink(0, 0.06, o, rnd(3600, 4400), 0.14, [1, 1.52, 2.43]); a.clink(0.03, 0.05, o, rnd(3600, 4400), 0.14, [1, 1.52, 2.43]); }, // the bells on the hat
      kill(a, o) { for (let i = 0; i < 4; i++) a.vox(i * 0.15, 0.12, 0.16, o, { f0: 330 - i * 20, f1: 300 - i * 20, form: [[750, 1150, 2600], [700, 1100, 2500]], breath: 0.4, atk: 0.01, rel: 0.05, bright: 4000, chest: 0.05 }); for (let i = 0; i < 6; i++) a.clink(i * 0.1, 0.02, o, rnd(3600, 4400), 0.14, [1, 1.52, 2.43]); }, // ha-ha-ha-ha
      equip(a, o) { for (let i = 0; i < 10; i++) a.clink(i * rnd(0.03, 0.05), rnd(0.04, 0.08), o, rnd(3400, 4400), 0.14, [1, 1.52, 2.43]); [523.3, 659.3, 784, 1046.5].forEach((f, i) => osc(a, 0.4 + i * 0.09, f, i === 3 ? 0.4 : 0.1, 0.03, o, { type: 'square', lp: 5000, atk: 0.003 })); }, // jingle and ta-da
    },
  };
  // the recipes come out at very different levels; these even them out (measured: a shot layer sits under the gunshot,
  // a kill sting and an equip flourish above it) — [fire, kill, equip]
  const NORM = { rosary: [1.45, 1.92, 1.93], lace: [9.83, 0.48, 2.57], cathedral: [1.58, 3.94, 1.22], nocturne: [0.75, 2.6, 1.25], omen: [0.67, 2.36, 1.17], butcher: [3.17, 0.61, 4.04],
    watcher: [3.49, 1.81, 1.13], soulreaver: [0.68, 0.85, 1.15], bubblegum: [1.24, 2.43, 0.62], macaron: [1.91, 0.53, 1.3], kitty: [4.04, 2.4, 0.5], lovestruck: [1.45, 0.59, 0.35],
    wraith: [4.72, 10, 9.12], seance: [10, 0.64, 1.23], ecto: [3.49, 5.44, 3.48], banshee: [5.49, 3.87, 5.43], synthwave: [4.11, 1.8, 2.15], arcade: [4.05, 7.18, 6.94],
    overclock: [4.83, 1.45, 2.15], glitch: [2.16, 4.95, 3.98], hazmat: [1.05, 2.57, 2.87], sludge: [1.32, 1.03, 2.24], biohazard: [2.02, 2.86, 3.03], meltdown: [1.21, 0.65, 2.84],
    rime: [1.93, 4.18, 2.06], snowfall: [2.65, 0.7, 2.92], glacier: [1.67, 0.87, 2.04], zero: [0.9, 0.58, 1.65], cinder: [2.06, 1.23, 1.9], brimstone: [0.67, 3, 0.55],
    hellforged: [0.75, 0.66, 0.8], inferno: [0.85, 0.47, 0.65], bigtop: [2.18, 5.24, 0.61], admitone: [3.79, 2.41, 2.21], funhouse: [3.66, 5.2, 5.36], jester: [2.18, 0.74, 3.77] };
  const KIND = { fire: 0, kill: 1, equip: 2 };
  const AU = SS.Audio;
  AU.skinSnd = function (id, kind, vol = 1, pan = 0) {
    if (!this.ctx) return; const sk = SS.WSKIN[id], set = sk && SND[sk.snd]; if (!set || !set[kind]) return;
    const out = this.bus(pan, kind === 'fire' ? 0.12 : 0.35); out.gain.value = vol * (NORM[id] ? NORM[id][KIND[kind]] : 1);
    try { set[kind](this, out); } catch (e) { /* a sound never breaks the game */ }
  };
  if (AU.wrapBaked) AU.wrapBaked('skinSnd', { key: (id, kind) => 'sk_' + id + '_' + kind, vol: (id, kind, vol = 1) => vol, pan: (id, kind, vol, pan = 0) => pan,
    sec: (id, kind) => (kind === 'fire' ? 0.9 : 2.6), n: (id, kind) => (kind === 'fire' ? 3 : 2), max: 5, gap: 0.03, sr: 44100, make: (id, kind) => function () { AU._skinSnd(id, kind, 1, 0); } });

  // ======================= the shop card picture of a skin =======================
  const ICONS = {}, IQ = []; let iqT = 0;
  function icon(id) {
    if (ICONS[id]) return ICONS[id];
    const sk = SS.WSKIN[id], M = skinMats(id), RR = SS.SKIN_RARITY[sk.rar];
    const c = SS.canvas(200, 100, (x) => {
      const pat = (tex, sc) => { const p = x.createPattern(tex.image, 'repeat'); if (p && p.setTransform && window.DOMMatrix) p.setTransform(new DOMMatrix().scale(sc)); return p; };
      const body = new Path2D('M14 30 L148 30 L154 36 L188 36 L188 46 L154 46 L148 52 L92 52 L88 60 L72 60 L68 52 L14 52 Z');
      const grip = new Path2D('M40 50 L70 50 L62 92 L32 92 Z'), guard = new Path2D('M68 52 Q72 70 90 64 L88 58 Q76 62 74 52 Z');
      x.save(); x.shadowColor = RR.css; x.shadowBlur = sk.rar === 'rare' ? 8 : 16; x.fillStyle = pat(M.furn.map, 0.4) || '#333'; x.fill(grip); x.fillStyle = pat(M.body.map, 0.4) || '#555'; x.fill(body); x.restore();
      if (M.body.emissiveMap) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.8; x.fillStyle = pat(M.body.emissiveMap, 0.4); x.fill(body); x.restore(); }
      x.fillStyle = pat(M.parts.map, 0.4) || '#888'; x.fill(guard); x.fillRect(150, 38, 38, 3); x.fillRect(22, 25, 12, 5); x.fillRect(120, 25, 10, 5);
      x.strokeStyle = 'rgba(0,0,0,0.75)'; x.lineWidth = 1.5; x.stroke(body); x.stroke(grip);
      const g = x.createLinearGradient(0, 30, 0, 52); g.addColorStop(0, 'rgba(255,255,255,0.3)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fill(body);
      x.strokeStyle = 'rgba(225,225,235,0.85)'; x.lineWidth = 1; x.beginPath(); x.moveTo(36, 52); x.lineTo(34, 66); x.stroke();
      x.fillStyle = CHARM_CSS[sk.charm] || RR.css; x.beginPath(); x.arc(34, 70, 4.5, 0, TAU); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.5)'; x.stroke();
      if (sk.iconFx) { x.save(); sk.iconFx(x); x.restore(); }
    });
    return (ICONS[id] = c.toDataURL());
  }
  function pumpIcons() { iqT = 0; const t0 = performance.now(); while (IQ.length && performance.now() - t0 < 14) { const [id, cb] = IQ.shift(); try { cb(icon(id)); } catch (e) { /* a picture is not worth a crash */ } } if (IQ.length) iqT = setTimeout(pumpIcons, 16); }

  SS.SkinKit = { P, SH, KILL, SND, NORM, osc, crush, whisp, geiger, meow, now, rnd, pick, rdir, G, TC, V0, UPV, env, skinMats, mul32, hash, STAINED, ICE, CRUST, PIX, GLITCH, CHARM_CSS,
    C, charms: XCHARM, sprite: (fn) => { if (ATLAS) throw new Error('sprites must be added before the atlas is built'); if (XSPR.length >= 48) throw new Error('the sprite atlas is full'); XSPR.push(fn); return 15 + XSPR.length; } };

  // ======================= the public side =======================
  let rbN = 0, syN = 0, jsN = 0;
  const GL = [0xff40ff, 0x40ffff, 0x60ff80], JST = [0xb060ff, 0x40e070, 0xffd040], LAST = {};
  SS.Skins = {
    mats: skinMats, apply, free, icon,
    // the picture, made a few at a time so opening the Shop never stalls
    iconLater(id, cb) { if (ICONS[id]) { cb(ICONS[id]); return; } IQ.push([id, cb]); if (!iqT) iqT = setTimeout(pumpIcons, 0); },
    // which skin a weapon wears: its own choice, then "every melee weapon", then "every weapon"; "none" means bare
    forType(map, type) {
      const d = SS.WEAPONS[type]; if (!d || d.wonder || !map) return null;
      let v = map[type]; if (v === undefined && d.melee) v = map.melee; if (v === undefined) v = map.all;
      return v && v !== 'none' && SS.WSKIN[v] ? v : null;
    },
    // a skin map from another player: only known weapons and known skins get through
    clean(ws) {
      const out = {}; if (!ws || typeof ws !== 'object') return out;
      for (const k in ws) { if (k !== 'all' && k !== 'melee' && !(SS.WEAPONS[k] && !SS.WEAPONS[k].wonder)) continue; const v = ws[k]; if (v === 'none' || (typeof v === 'string' && SS.WSKIN[v])) out[k] = v; }
      return out;
    },
    ids(...maps) { const s = new Set(); for (const m of maps) if (m) for (const k in m) if (SS.WSKIN[m[k]]) s.add(m[k]); return [...s]; },
    flash(id) { const f = SS.WSKIN[id].flash; return typeof f === 'function' ? f() : f === 'glitch' ? pick(GL) : f; },
    tracer(id) {
      const t = SS.WSKIN[id].tracer;
      if (typeof t === 'function') return t();
      if (t === 'rainbow') return TC.setHSL((rbN++ * 0.137) % 1, 1, 0.62).getHex();
      if (t === 'synth') return syN++ % 2 ? 0xff40d0 : 0x40e0ff;
      if (t === 'glitch') return pick(GL);
      if (t === 'jester') return JST[jsN++ % 3];
      return t;
    },
    trail(id, game, a, ends) {
      const TT = SS.WSKIN[id] && SS.WSKIN[id].trail, F = game && game.skinFx; if (!TT || !F) return;
      const t = performance.now(), fast = t - (LAST['t' + id] || 0) < 110; LAST['t' + id] = t; // automatic fire: half as many, so the pool lasts
      for (const T of Array.isArray(TT) ? TT : [TT]) for (const e of ends) {
        const b = Array.isArray(e) ? TS3.set(e[0], e[1], e[2]) : e, d = a.distanceTo(b), n = Math.ceil(Math.min(T.n || 10, Math.ceil(d * (T.per || 1.2))) * (fast ? 0.5 : 1));
        for (let i = 0; i < n; i++) {
          const k = Math.random(), p = new V3().lerpVectors(a, b, k), v = rdir(T.spread || 0.3); if (T.v) v.add(TU.set(T.v[0], T.v[1], T.v[2]));
          F.emit(T.add !== false, p, v, { life: rnd(T.life[0], T.life[1]) * (0.6 + 0.4 * k), s0: T.s[0], s1: T.s[1], frame: T.frame, col: pick(T.col), drag: T.drag || 1.5, grav: T.grav || 0, spin: T.spin ? rnd(-T.spin, T.spin) : 0, a: T.a || 0.9, flap: T.flap });
        }
      }
    },
    fireSound(id, vol = 1, pan = 0) { const sk = SS.WSKIN[id]; if (!sk || !AU.ctx) return; const t = performance.now(); if (t - (LAST[id] || 0) < (sk.gap || 90)) return; LAST[id] = t; AU.skinSnd(id, 'fire', vol, pan); },
    killSound(id, vol = 1, pan = 0) { if (!SS.WSKIN[id] || !AU.ctx) return; const t = performance.now(); if (t - (LAST['k' + id] || 0) < 140) return; LAST['k' + id] = t; AU.skinSnd(id, 'kill', vol, pan); },
    equipSound(id, vol = 1) { if (!AU.ctx || !SS.WSKIN[id]) return; (AU._skinSnd || AU.skinSnd).call(AU, id, 'equip', vol, 0); },
    prebake(ids) { if (!AU.ctx || !AU.prebake) return; for (const id of ids) if (SS.WSKIN[id]) { AU.prebake('skinSnd', id, 'fire'); AU.prebake('skinSnd', id, 'kill'); } },
    // one of each material the given skins use (and the sprite shader), for the loading screen to compile
    warm(ids) {
      const g = new THREE.Group(), geo = G('warmBox', () => new THREE.BoxGeometry(0.001, 0.001, 0.001));
      for (const id of ids || []) { if (!SS.WSKIN[id]) continue; const M = skinMats(id); for (const k of ['body', 'parts', 'furn']) g.add(new THREE.Mesh(geo, M[k])); if (SS.WSKIN[id].charm) g.add(charm(SS.WSKIN[id].charm)); if (SS.Mythic && SS.WSKIN[id].model) g.add(SS.Mythic.warm(id)); }
      for (const k in CM) g.add(new THREE.Mesh(geo, CM[k]));
      const pg = G('warmPts', () => pointsGeo(1)); g.add(new THREE.Points(pg, amat(true)), new THREE.Points(pg, amat(false)));
      return g;
    },
    // a chest: one skin from the collection you do not have yet; the odds share out over the rarities still left in it
    roll(cat, owned) {
      const left = SS.WSKINS.filter((k) => k.cat === cat && !owned.includes(k.id)); if (!left.length) return null;
      const by = {}; for (const k of left) (by[k.rar] = by[k.rar] || []).push(k);
      const rars = Object.keys(by), tot = rars.reduce((a, r) => a + SS.SKIN_RARITY[r].w, 0);
      let x = Math.random() * tot; for (const r of rars) { x -= SS.SKIN_RARITY[r].w; if (x <= 0) return pick(by[r]); }
      return pick(by[rars[rars.length - 1]]);
    },
    // the odds of each rarity in a chest right now
    odds(cat, owned) {
      const left = SS.WSKINS.filter((k) => k.cat === cat && !owned.includes(k.id)), rars = [...new Set(left.map((k) => k.rar))], tot = rars.reduce((a, r) => a + SS.SKIN_RARITY[r].w, 0), out = {};
      for (const r of Object.keys(SS.SKIN_RARITY)) { const p = (SS.SKIN_RARITY[r].w / tot) * 100; out[r] = rars.includes(r) ? (p < 2 ? Math.round(p * 10) / 10 : Math.round(p)) : 0; }
      return out;
    },
  };
})(window.SS);
