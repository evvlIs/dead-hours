// DEAD HOURS — more weapon skins. Three for Gothic (an emo broken heart, a coffin that knocks, a haunted music box), three for
// Sinister (a voodoo doll, a set of chattering teeth, hands pressing out of the dark) and a whole new collection, Puppy Dog:
// a Dalmatian, a game of fetch, a royal corgi and the goodest boy. Each has its own painted textures, a charm that moves,
// an aura, a kill effect, a muzzle flash and tracer and three sounds, built with the same kit as the others (js/skins.js).
// Nothing here adds a light: the glow is emissive and additive sprites only.
(function (SS) {
  'use strict';
  const K = SS.SkinKit; if (!K) return;
  const { P, SH, KILL, SND, NORM, osc, whisp, now, rnd, pick, rdir, mul32, env, CHARM_CSS } = K;
  const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;

  // ======================= little pictures =======================
  // Each one is drawn round (0, 0) about 24 px in radius. f is the fill; h the colour of holes and details (null: cut out).
  const cut = (x, h, fn) => { x.save(); if (h) { x.fillStyle = h; x.strokeStyle = h; } else { x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.strokeStyle = '#000'; } fn(); x.restore(); };
  const D = {
    bone(x, f) { x.fillStyle = f; x.save(); x.rotate(-0.5); x.fillRect(-15, -5, 30, 10); for (const [px, py] of [[-16, -6], [-16, 6], [16, -6], [16, 6]]) { x.beginPath(); x.arc(px, py, 7.5, 0, TAU); x.fill(); } x.restore(); },
    tooth(x, f) {
      x.fillStyle = f; x.beginPath(); x.moveTo(-14, -18); x.quadraticCurveTo(0, -26, 14, -18); x.quadraticCurveTo(17, -4, 11, 4); x.lineTo(8, 22); x.quadraticCurveTo(5, 26, 3, 20); x.lineTo(0, 8);
      x.lineTo(-3, 20); x.quadraticCurveTo(-5, 26, -8, 22); x.lineTo(-11, 4); x.quadraticCurveTo(-17, -4, -14, -18); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.2)'; x.beginPath(); x.ellipse(6, -8, 3, 8, 0.25, 0, TAU); x.fill();
    },
    bheart(x, f) { // a heart broken in two along a jagged crack, the halves pulled a little apart
      const Z = [[1, -15], [-4, -6], [4, 1], [-3, 9], [0, 26]];
      for (const s of [-1, 1]) {
        x.save(); x.beginPath(); x.moveTo(s * 40, -40); x.lineTo(Z[0][0], -40); for (const [zx, zy] of Z) x.lineTo(zx, zy); x.lineTo(Z[4][0], 40); x.lineTo(s * 40, 40); x.closePath(); x.clip();
        x.translate(s * 2.6, s * 0.8); x.rotate(s * 0.08); SH.heart(x, 0, 1, 24, 0, f); x.restore();
      }
    },
    hand(x, f) { // an open hand, fingers up, pressed flat
      x.fillStyle = f; x.strokeStyle = f; x.lineCap = 'round'; x.beginPath(); x.ellipse(0, 9, 11, 13, 0, 0, TAU); x.fill();
      for (const [bx, len, a, w] of [[-7.6, 17, -0.2, 5.4], [-2.5, 22, -0.06, 5.8], [2.8, 21, 0.05, 5.6], [7.9, 16, 0.2, 5]]) { x.lineWidth = w; x.beginPath(); x.moveTo(bx, 2); x.lineTo(bx + Math.sin(a) * len, 2 - Math.cos(a) * len); x.stroke(); }
      x.lineWidth = 6; x.beginPath(); x.moveTo(-8, 12); x.lineTo(-19, 1); x.stroke(); x.lineWidth = 10; x.beginPath(); x.moveTo(0, 18); x.lineTo(0, 30); x.stroke();
      x.strokeStyle = 'rgba(0,0,0,0.16)'; x.lineWidth = 1.2; for (const [bx, a] of [[-7.6, -0.2], [-2.5, -0.06], [2.8, 0.05], [7.9, 0.2]]) { x.beginPath(); x.moveTo(bx + Math.sin(a) * 9 - 2, 2 - Math.cos(a) * 9); x.lineTo(bx + Math.sin(a) * 9 + 2, 2 - Math.cos(a) * 9); x.stroke(); }
    },
    button(x, f, h) {
      x.fillStyle = f; x.beginPath(); x.arc(0, 0, 22, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.arc(0, 0, 16, 0, TAU); x.fill(); x.fillStyle = f; x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.fill();
      cut(x, h, () => { for (const [px, py] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { x.beginPath(); x.arc(px, py, 3.2, 0, TAU); x.fill(); } });
    },
    ball(x, f, h) { x.fillStyle = f; x.beginPath(); x.arc(0, 0, 22, 0, TAU); x.fill(); cut(x, h, () => { x.lineWidth = 2.6; x.beginPath(); x.arc(-31, 0, 22, -0.95, 0.95); x.stroke(); x.beginPath(); x.arc(31, 0, 22, PI - 0.95, PI + 0.95); x.stroke(); }); },
    lily(x, f) { for (let k = 0; k < 6; k++) { const a = (k * TAU) / 6; SH.petal(x, Math.sin(a) * 12, -Math.cos(a) * 12, 14, a, f); } x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(0, 0, 4, 0, TAU); x.fill(); },
    note(x, f) { // two beamed quavers
      x.fillStyle = f; for (const px of [-10, 10]) { const dy = px > 0 ? 4 : 0; x.beginPath(); x.ellipse(px - 5, 14 - dy, 7, 5, -0.4, 0, TAU); x.fill(); x.fillRect(px + 0.5, -18 - dy, 3, 32); }
      x.beginPath(); x.moveTo(-9.5, -18); x.lineTo(13.5, -22); x.lineTo(13.5, -14); x.lineTo(-9.5, -10); x.closePath(); x.fill();
    },
    coffin(x, f, h) { x.fillStyle = f; x.beginPath(); x.moveTo(-8, -26); x.lineTo(8, -26); x.lineTo(15, -12); x.lineTo(9, 26); x.lineTo(-9, 26); x.lineTo(-15, -12); x.closePath(); x.fill(); x.fillStyle = h || 'rgba(0,0,0,0.85)'; x.fillRect(-1.8, -16, 3.6, 22); x.fillRect(-7, -10, 14, 3.6); },
    pup(x, f, h) { // a puppy's face: floppy ears, big eyes, a nose and its tongue out
      const ink = h || '#000';
      x.fillStyle = f; for (const s of [-1, 1]) { x.save(); x.translate(s * 15, -6); x.rotate(s * 0.35); x.beginPath(); x.ellipse(0, 9, 7.5, 14, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,0.32)'; x.fill(); x.restore(); }
      x.fillStyle = f; x.beginPath(); x.ellipse(0, 2, 16, 15, 0, 0, TAU); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.14)'; x.beginPath(); x.ellipse(6, -1, 5, 5, 0, 0, TAU); x.fill();
      x.fillStyle = ink; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 6, 0, 3.4, 0, TAU); x.fill(); } x.beginPath(); x.ellipse(0, 7, 4, 3, 0, 0, TAU); x.fill();
      x.fillStyle = f; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 6 - 1, -1.2, 1.2, 0, TAU); x.fill(); }
      x.strokeStyle = ink; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-5, 11); x.quadraticCurveTo(-2.5, 14, 0, 10.5); x.quadraticCurveTo(2.5, 14, 5, 11); x.stroke();
      x.fillStyle = 'rgba(0,0,0,0.12)'; x.beginPath(); x.ellipse(0, 16, 3.2, 4, 0, 0, TAU); x.fill();
    },
    crown(x, f) { x.fillStyle = f; x.beginPath(); x.moveTo(-18, 12); x.lineTo(-20, -10); x.lineTo(-9, 0); x.lineTo(0, -16); x.lineTo(9, 0); x.lineTo(20, -10); x.lineTo(18, 12); x.closePath(); x.fill(); for (const px of [-20, 0, 20]) { x.beginPath(); x.arc(px, px ? -11 : -17, 3, 0, TAU); x.fill(); } x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(-18, 6, 36, 3); },
    spot(x, f) { x.fillStyle = f; x.beginPath(); x.ellipse(0, 0, 22, 17, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(11, 7, 12, 0, TAU); x.fill(); x.beginPath(); x.arc(-10, -6, 11, 0, TAU); x.fill(); },
  };
  // the same pictures as tile shapes: (ctx, x, y, size, angle, fill, detail)
  const T = {}; for (const k in D) T[k] = (x, X, Y, r, a, f, h) => { x.save(); x.translate(X, Y); x.rotate(a); x.scale(r / 24, r / 24); D[k](x, f, h || '#000'); x.restore(); };
  // and as sprites (cells 16 and up of the atlas)
  const S = {}; for (const k of ['bone', 'tooth', 'bheart', 'hand', 'button', 'ball', 'lily', 'note', 'coffin', 'pup']) S[k] = K.sprite((x, W) => D[k](x, W, null));
  // the little picture in the corner of the Shop card
  const emblem = (k, f, h) => (x) => { x.save(); x.translate(182, 20); x.scale(0.5, 0.5); x.shadowColor = 'rgba(0,0,0,0.8)'; x.shadowBlur = 4; D[k](x, f, h); x.restore(); };

  // ======================= painting =======================
  const checker = (x, s, n, c1, c2) => { P.fill(x, s, c1); x.fillStyle = c2; const w = s / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if ((i + j) % 2) x.fillRect(i * w, j * w, w, w); };
  function fur(x, s, R, c, light, dark, n = 2600, ang = 0.5) { // short strokes all leaning one way, light and dark
    P.fill(x, s, c); x.lineWidth = 1.3; x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const px = R() * s, py = R() * s, a = ang + (R() - 0.5) * 0.6, L = 4 + R() * 7, l = R() < 0.5, al = 0.12 + R() * 0.3;
      x.strokeStyle = l ? light : dark; x.globalAlpha = al;
      const ox = px < 12 ? [0, s] : px > s - 12 ? [0, -s] : [0], oy = py < 12 ? [0, s] : py > s - 12 ? [0, -s] : [0];
      for (const dx of ox) for (const dy of oy) { x.beginPath(); x.moveTo(px + dx, py + dy); x.lineTo(px + dx + Math.cos(a) * L, py + dy + Math.sin(a) * L); x.stroke(); }
    }
    x.globalAlpha = 1;
  }
  function stitched(x, s, R) { // a quilt of pale patches, every seam crossed with thick black stitches
    const pal = ['#cdbba2', '#b9998a', '#d6cab6', '#a88e7e', '#c4a890', '#9e8c7c'], n = 4, w = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { x.fillStyle = pal[Math.floor(R() * pal.length)]; x.fillRect(i * w, j * w, w, w); }
    P.noise(x, s, R, 1800, 0.13); P.splatter(x, s, R, 'rgba(80,8,8,0.32)', 3);
    x.strokeStyle = '#160c08'; x.lineWidth = 2.2; x.lineCap = 'round';
    const X = (px, py) => { for (const dx of px === 0 ? [0, s] : [0]) for (const dy of py === 0 ? [0, s] : [0]) { x.beginPath(); x.moveTo(px + dx - 3.5, py + dy - 3.5); x.lineTo(px + dx + 3.5, py + dy + 3.5); x.moveTo(px + dx + 3.5, py + dy - 3.5); x.lineTo(px + dx - 3.5, py + dy + 3.5); x.stroke(); } };
    for (let k = 0; k < n; k++) for (let t = 5; t < s; t += 11) { X(k * w, t); X(t, k * w); }
  }
  function teeth(x, s, g) { // rows of teeth in the gums, an upper row and a lower one with the dark of the throat between
    const tooth = (cx, y0, w, h, d) => { x.beginPath(); x.moveTo(cx - w / 2, y0); x.lineTo(cx - w / 2, y0 + d * h * 0.55); x.quadraticCurveTo(cx - w / 2, y0 + d * h, cx, y0 + d * h); x.quadraticCurveTo(cx + w / 2, y0 + d * h, cx + w / 2, y0 + d * h * 0.55); x.lineTo(cx + w / 2, y0); x.closePath(); x.fill(); };
    const fang = (cx, y0, w, h, d) => { x.beginPath(); x.moveTo(cx - w / 2, y0); x.quadraticCurveTo(cx - w * 0.4, y0 + d * h * 0.7, cx, y0 + d * h); x.quadraticCurveTo(cx + w * 0.4, y0 + d * h * 0.7, cx + w / 2, y0); x.closePath(); x.fill(); };
    const w = s / 9;
    for (let r = 0; r < 4; r++) {
      const y0 = r * 64, off = (r % 2) * w / 2;
      x.fillStyle = g ? '#ff1828' : '#1a0206'; x.fillRect(0, y0 + 26, s, 12);
      for (let i = -1; i <= 9; i++) {
        const cx = i * w + w / 2 + off, k = ((i % 9) + 9) % 9;
        x.fillStyle = g ? '#000' : '#e6dcc2'; (k % 4 === 1 ? fang : tooth)(cx, y0 + 6, w * 0.86, k % 4 === 1 ? 27 : 22, 1); (k % 4 === 3 ? fang : tooth)(cx + w / 2, y0 + 58, w * 0.86, k % 4 === 3 ? 26 : 21, -1);
        if (!g) { x.fillStyle = 'rgba(120,90,40,0.25)'; x.fillRect(cx + w * 0.18, y0 + 8, 2, 14); }
      }
    }
  }

  // ======================= materials for the charms =======================
  const MC = {};
  const mat = (k, color, r, m, extra) => MC[k] || (MC[k] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: r, metalness: m }, extra || {})));
  const shiny = (k, color, r, m, e = 0.6) => mat(k, color, r, m, { envMap: env(), envMapIntensity: e });
  const UPY = new V3(0, 1, 0);

  // ======================= the charms =======================
  // Each gets the kit of the charm builder (js/skins.js: add, sph, bx, cy, to, chain, sw, C, G…) and returns its own update, or nothing.
  const CH = K.charms;
  const coffinGeo = (d) => K.G('x_coffin' + d, () => { const s = new THREE.Shape(); [[-0.0026, 0.0085], [0.0026, 0.0085], [0.0046, 0.0035], [0.003, -0.0085], [-0.003, -0.0085], [-0.0046, 0.0035]].forEach(([px, py], i) => (i ? s.lineTo(px, py) : s.moveTo(px, py))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); });
  const halfHeart = (side) => K.G('x_hh' + side, () => { // one half of a broken heart, the crack the same on both so they fit together
    const s = new THREE.Shape(); s.moveTo(0, -0.0085); s.bezierCurveTo(side * 0.0125, 0.0005, side * 0.0072, 0.0105, 0, 0.0042);
    for (const [px, py] of [[-0.0012, 0.0018], [0.0008, -0.0008], [-0.001, -0.0034], [0.0006, -0.006], [0, -0.0085]]) s.lineTo(px, py);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.0026, bevelEnabled: true, bevelThickness: 0.0009, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -0.0013); return g;
  });
  const cone = (k, r, h, n = 8) => K.G('x_cone' + k, () => new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0));
  class Seam extends THREE.Curve { // the seam of a tennis ball: one closed curve that winds round the sphere
    getPoint(t, out = new V3()) { const a = t * TAU, A = 0.75, B = 0.25; return out.set(A * Math.cos(a) + B * Math.cos(3 * a), A * Math.sin(a) - B * Math.sin(3 * a), 2 * Math.sqrt(A * B) * Math.sin(2 * a)).multiplyScalar(0.00625); }
  }

  CH.brokenheart = ({ add, bx, cy, to, chain, C }) => { // a broken heart hung on a safety pin; now and then the halves come apart
    let y = chain(C.chrome(), 1); const pin = C.chrome();
    add(bx(0.0034, 0.0016, 0.0012), pin, 0, y - 0.0004); add(cy(0.00035, 0.00035, 0.012, 5), pin, -0.0011, y - 0.0064); add(cy(0.00035, 0.00035, 0.0115, 5), pin, 0.0011, y - 0.0066, 0, 0, 0, 0.06); add(to(0.0012, 0.0004, 8), pin, 0, y - 0.0124);
    y -= 0.0136; const pink = shiny('x_pinkheart', 0xff2a8a, 0.2, 0.1, 0.8);
    const L = add(halfHeart(-1), pink, 0, y - 0.0085, 0, 0, 0, 0, 0.9, 0.9, 0.9), R = add(halfHeart(1), pink, 0, y - 0.0085, 0, 0, 0, 0, 0.9, 0.9, 0.9);
    return (t) => { const p = t % 2.8, o = p > 1.7 && p < 2.4 ? Math.sin(((p - 1.7) / 0.7) * PI) : 0; L.position.x = -o * 0.0019; R.position.x = o * 0.0019; L.rotation.z = o * 0.28; R.rotation.z = -o * 0.28; };
  };
  CH.coffin = ({ add, sph, bx, chain, sw, C }) => { // a little coffin whose lid creaks open on two red eyes, and shuts again
    const y = chain(C.iron(), 2), wood = shiny('x_cofwood', 0x2a1810, 0.42, 0.1, 0.4), sil = C.silver();
    const box = new THREE.Group(); box.position.y = y - 0.0098; sw.add(box);
    add(coffinGeo(0.0028), wood, 0, 0, -0.0014, 0, 0, 0, 1, 1, 1, box);
    for (const s of [-1, 1]) add(sph(0.00072, 6, 5), C.glow(0xff2414), s * 0.0012, 0.0045, 0.0015, 0, 0, 0, 1, 0.7, 1, box);
    for (const s of [-1, 1]) for (const hy of [0.0015, -0.0045]) add(bx(0.0007, 0.0016, 0.0016), sil, s * (hy > 0 ? 0.0045 : 0.0036), hy, 0, 0, 0, s * 0.1, 1, 1, 1, box);
    const hinge = new THREE.Group(); hinge.position.set(-0.0046, 0, 0.0016); box.add(hinge);
    add(coffinGeo(0.0008), wood, 0.0046, 0, 0, 0, 0, 0, 1, 1, 1, hinge);
    add(bx(0.0009, 0.0074, 0.0005), sil, 0.0046, 0.0008, 0.001, 0, 0, 0, 1, 1, 1, hinge); add(bx(0.0044, 0.0009, 0.0005), sil, 0.0046, 0.0032, 0.001, 0, 0, 0, 1, 1, 1, hinge);
    return (t) => { const p = t % 5.2, o = p < 3.4 ? 0 : p < 4 ? (p - 3.4) / 0.6 : p < 4.6 ? 1 : Math.max(0, 1 - (p - 4.6) / 0.15); hinge.rotation.y = -o * 0.95 + (o > 0 && o < 1 ? Math.sin(t * 50) * 0.03 : 0); };
  };
  CH.ballerina = ({ add, sph, cy, to, chain, sw, C }) => { // a music box: a porcelain ballerina turning under a gilt arch, the key turning behind
    const y = chain(C.gold(), 2), gold = C.gold(), por = shiny('x_porcelain', 0xf6f0ee, 0.22, 0, 0.5), c0 = y - 0.0085;
    const tutu = mat('x_tutu', 0xffd6e8, 0.6, 0, { side: THREE.DoubleSide, emissive: 0x402030, emissiveIntensity: 0.35 }), lac = shiny('x_lacquer', 0x120a10, 0.18, 0.3, 0.9);
    add(to(0.0075, 0.0005, 16, PI), gold, 0, c0, 0);
    add(cy(0.0082, 0.0082, 0.0012, 18), gold, 0, c0 - 0.0006); add(cy(0.0076, 0.0078, 0.0034, 18), lac, 0, c0 - 0.0029); add(cy(0.0082, 0.0082, 0.0008, 18), gold, 0, c0 - 0.005);
    const fig = new THREE.Group(); fig.position.y = c0; sw.add(fig);
    add(cy(0.00045, 0.0003, 0.0034, 6), por, 0, 0.0017, 0, 0, 0, 0, 1, 1, 1, fig);
    add(cy(0.00042, 0.0003, 0.003, 6), por, 0, 0.0036, -0.0012, -1.25, 0, 0, 1, 1, 1, fig);
    add(cy(0.0006, 0.0034, 0.0008, 16, true), tutu, 0, 0.0038, 0, 0, 0, 0, 1, 1, 1, fig);
    add(sph(0.0009, 8, 6), por, 0, 0.0046, 0, 0, 0, 0, 0.8, 1.3, 0.7, fig); add(sph(0.00068, 8, 6), por, 0, 0.0061, 0, 0, 0, 0, 1, 1, 1, fig);
    add(sph(0.00036, 6, 4), mat('x_hairdk', 0x1a1012, 0.6, 0), 0, 0.0066, -0.0003, 0, 0, 0, 1, 1, 1, fig);
    for (const s of [-1, 1]) add(cy(0.00022, 0.00022, 0.0026, 5), por, s * 0.0009, 0.0059, 0, 0, 0, -s * 0.55, 1, 1, 1, fig);
    const key = new THREE.Group(); key.position.set(0, c0 - 0.0029, -0.0078); sw.add(key);
    add(cy(0.00035, 0.00035, 0.002, 6), gold, 0, 0, -0.001, PI / 2, 0, 0, 1, 1, 1, key); for (const s of [-1, 1]) add(to(0.0011, 0.00035, 10), gold, s * 0.0011, 0, -0.0022, 0, 0, 0, 1, 1, 1, key);
    return (t) => { fig.rotation.y = t * 2.4; fig.position.y = c0 + Math.sin(t * 4.8) * 0.0002; key.rotation.z = -t * 0.9; };
  };
  CH.voodoo = ({ add, sph, cy, bx, chain, sw, C }) => { // a burlap voodoo doll: one button eye, one stitched X, a sewn grin and pins stuck in it. It twitches.
    const y = chain(C.iron(), 2), burlap = mat('x_burlap', 0xa88458, 0.95, 0), thread = mat('x_thread', 0x140a08, 0.9, 0);
    const doll = new THREE.Group(); doll.position.y = y - 0.0008; sw.add(doll); const hy = -0.0052;
    add(cy(0.00022, 0.00022, 0.0012, 4), thread, 0, -0.0006, 0, 0, 0, 0, 1, 1, 1, doll);
    add(sph(0.0042, 12, 10), burlap, 0, hy, 0, 0, 0, 0, 1, 0.95, 0.85, doll);
    add(cy(0.0013, 0.0013, 0.0005, 12), shiny('x_btnred', 0x8a0a14, 0.3, 0.1, 0.6), -0.0016, hy + 0.0006, 0.0034, PI / 2, 0, 0, 1, 1, 1, doll);
    for (const a of [0.785, -0.785]) add(bx(0.0026, 0.00045, 0.0004), thread, 0.0016, hy + 0.0006, 0.0035, 0, 0, a, 1, 1, 1, doll);
    for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; add(bx(0.0003, 0.0011, 0.0003), thread, Math.sin(a) * 0.0024, hy - 0.0016 + (1 - Math.cos(a)) * 0.0009, 0.0034 - Math.abs(a) * 0.0006, 0, 0, a * 0.4, 1, 1, 1, doll); }
    add(sph(0.0034, 10, 8), burlap, 0, hy - 0.0068, 0, 0, 0, 0, 0.85, 1.2, 0.7, doll);
    for (const s of [-1, 1]) { add(cy(0.0011, 0.0011, 0.0046, 8), burlap, s * 0.0042, hy - 0.0058, 0, 0, 0, s * 1.15, 1, 1, 1, doll); add(cy(0.0012, 0.0011, 0.005, 8), burlap, s * 0.0016, hy - 0.0118, 0, 0, 0, s * 0.15, 1, 1, 1, doll); }
    add(bx(0.006, 0.0004, 0.0004), thread, 0, hy - 0.0062, 0.0024, 0, 0, 0.08, 1, 1, 1, doll);
    for (const [px, py, pz, dx, dy, col] of [[0.0011, hy - 0.0055, 0.0021, 0.35, 0.45, 0xd01010], [-0.0012, hy - 0.0084, 0.0021, -0.45, -0.2, 0x101010], [0.0005, hy + 0.0022, 0.0032, 0.15, 0.7, 0xe8e0d0]]) {
      const d = new V3(dx, dy, 1).normalize(), m = add(cy(0.00016, 0.00016, 0.007, 4), C.steel(), px + d.x * 0.0022, py + d.y * 0.0022, pz + d.z * 0.0022, 0, 0, 0, 1, 1, 1, doll);
      m.quaternion.setFromUnitVectors(UPY, d); add(sph(0.0007, 6, 5), C.candy(col), px + d.x * 0.0057, py + d.y * 0.0057, pz + d.z * 0.0057, 0, 0, 0, 1, 1, 1, doll);
    }
    return (t) => { const r = mul32(Math.floor(t * 1.4) + 3)(), f = (t * 1.4) % 1; doll.rotation.z = r < 0.3 && f < 0.25 ? Math.sin(t * 70) * 0.14 : Math.sin(t * 1.7) * 0.05; doll.rotation.y = Math.sin(t * 0.9) * 0.35; };
  };
  CH.dentures = ({ add, sph, cy, to, bx, chain, sw, C }) => { // wind-up chattering teeth on little orange feet
    const y = chain(C.steel(), 2), gum = shiny('x_gum', 0xc83a50, 0.3, 0, 0.5), enamel = shiny('x_enamel', 0xf2ead2, 0.2, 0, 0.6), foot = C.candy(0xff9a20);
    const jaw = new THREE.Group(); jaw.position.y = y - 0.0072; sw.add(jaw);
    const row = (par, d) => {
      add(to(0.0045, 0.0013, 12, PI), gum, 0, 0, 0, PI / 2, 0, 0, 1, 1, 1, par);
      for (let i = 0; i < 8; i++) { const a = 0.22 + (i * (PI - 0.44)) / 7, fg = d < 0 && (i === 1 || i === 6); add(bx(0.0013, fg ? 0.0034 : 0.0022, 0.0011), enamel, Math.cos(a) * 0.0046, d * (fg ? 0.0018 : 0.0012), Math.sin(a) * 0.0046, 0, PI / 2 - a, 0, 1, 1, 1, par); }
    };
    const upper = new THREE.Group(), lower = new THREE.Group(); upper.position.y = 0.003; lower.position.y = -0.0008; jaw.add(upper, lower); row(upper, -1); row(lower, 1);
    for (const s of [-1, 1]) add(sph(0.0016, 8, 6), foot, s * 0.0026, -0.0028, 0.0022, 0, 0, 0, 0.9, 0.45, 1.5, jaw);
    const key = new THREE.Group(); key.position.set(0, 0.0004, -0.0016); jaw.add(key);
    add(cy(0.0003, 0.0003, 0.0018, 5), C.steel(), 0, 0, -0.0009, PI / 2, 0, 0, 1, 1, 1, key); for (const s of [-1, 1]) add(to(0.001, 0.0003, 8), C.steel(), s * 0.001, 0, -0.0019, 0, 0, 0, 1, 1, 1, key);
    return (t) => { const on = t % 3.2 < 1.7; upper.rotation.x = on ? -Math.abs(Math.sin(t * 21)) * 0.6 : -0.04; jaw.position.x = on ? Math.sin(t * 42) * 0.0003 : 0; key.rotation.z = on ? -t * 6 : key.rotation.z; };
  };
  CH.hand = ({ add, sph, cy, to, chain, sw, C }) => { // a pale hand on a chain, shackled at the wrist; its fingers curl in and slowly open again
    const y = chain(C.iron(), 3), skin = mat('x_paleskin', 0xd6d0c8, 0.55, 0, { emissive: 0x1a2030, emissiveIntensity: 0.45 }), nail = shiny('x_blacknail', 0x0a0a0c, 0.15, 0.3, 0.8);
    const hand = new THREE.Group(); hand.position.y = y - 0.0006; sw.add(hand);
    add(to(0.0021, 0.0005, 12), C.iron(), 0, -0.0012, 0, PI / 2, 0, 0, 1, 1, 1, hand);
    add(cy(0.0016, 0.0018, 0.005, 10), skin, 0, -0.0026, 0, 0, 0, 0, 1, 1, 0.72, hand);
    add(sph(0.0034, 10, 8), skin, 0, -0.0082, 0, 0, 0, 0, 0.92, 1.05, 0.4, hand);
    const fingers = [];
    [[-0.0021, 0.0038], [-0.0007, 0.0048], [0.0007, 0.0046], [0.0021, 0.0035]].forEach(([fx, L]) => {
      const k = new THREE.Group(); k.position.set(fx, -0.0112, 0); hand.add(k);
      add(cy(0.00058, 0.00062, L * 0.55, 6), skin, 0, -L * 0.275, 0, 0, 0, 0, 1, 1, 1, k);
      const m = new THREE.Group(); m.position.y = -L * 0.55; k.add(m);
      add(cy(0.00045, 0.00056, L * 0.45, 6), skin, 0, -L * 0.225, 0, 0, 0, 0, 1, 1, 1, m);
      add(cone('nail', 0.0005, 0.0016, 5), nail, 0, -L * 0.42, 0.00035, PI, 0, 0, 1, 1, 0.5, m);
      fingers.push({ k, m });
    });
    const th = new THREE.Group(); th.position.set(0.0029, -0.007, 0.0004); th.rotation.z = 0.55; hand.add(th);
    add(cy(0.0006, 0.00065, 0.0034, 6), skin, 0, -0.0017, 0, 0, 0, 0, 1, 1, 1, th);
    return (t) => {
      const c = 0.5 + 0.5 * Math.sin(t * 0.8), tw = Math.sin(t * 13 + 2) > 0.96 ? 0.3 : 0, q = c * 0.9 + tw;
      fingers.forEach((f, i) => { f.k.rotation.x = q * (0.75 + i * 0.05); f.m.rotation.x = q * 1.15; }); th.rotation.x = q * 0.6; hand.rotation.y = Math.sin(t * 0.5) * 0.45;
    };
  };
  CH.bonetag = ({ add, cy, bx, to, sw, C, heartGeo }) => { // a red collar loop and a gold bone-shaped tag
    add(to(0.0034, 0.0011, 16), mat('x_collar', 0xc0141c, 0.5, 0.05), 0, -0.0034); add(to(0.0014, 0.0004, 10), C.gold(), 0, -0.0078, 0, 0, PI / 2, 0);
    const tag = new THREE.Group(); tag.position.y = -0.0092; sw.add(tag); const g = C.gold();
    add(bx(0.0084, 0.0026, 0.0012), g, 0, -0.0026, 0, 0, 0, 0, 1, 1, 1, tag);
    for (const s of [-1, 1]) for (const u of [-1, 1]) add(cy(0.0017, 0.0017, 0.0012, 12), g, s * 0.0044, -0.0026 + u * 0.0013, 0, PI / 2, 0, 0, 1, 1, 1, tag);
    add(heartGeo(), C.candy(0xc0141c), 0, -0.0026, 0.0008, 0, 0, 0, 0.17, 0.17, 0.17, tag);
    return (t) => { tag.rotation.y = Math.sin(t * 2.4) * 0.45; tag.rotation.z = Math.sin(t * 3.1) * 0.08; };
  };
  CH.tennisball = ({ add, sph, cy, sw }) => { // a tennis ball on a stub of rope toy, bouncing
    const rope = [mat('x_ropeR', 0xd82828, 0.9, 0), mat('x_ropeW', 0xf2efe6, 0.9, 0), mat('x_ropeB', 0x2858c8, 0.9, 0)];
    for (let i = 0; i < 5; i++) add(cy(0.00085, 0.00085, 0.0021, 8), rope[i % 3], 0, -0.0011 - i * 0.002, 0, 0, i * 0.5, i % 2 ? 0.08 : -0.08);
    const felt = mat('x_felt', 0xd4ec3a, 0.95, 0, { emissive: 0x3a4a00, emissiveIntensity: 0.35 }), seam = mat('x_seam', 0xf6f6ee, 0.7, 0), y0 = -0.0166;
    const ball = new THREE.Group(); ball.position.y = y0; sw.add(ball);
    add(sph(0.0062, 16, 12), felt, 0, 0, 0, 0, 0, 0, 1, 1, 1, ball); add(K.G('x_seam', () => new THREE.TubeGeometry(new Seam(), 64, 0.00032, 4, true)), seam, 0, 0, 0, 0.4, 0, 0, 1, 1, 1, ball);
    return (t) => { ball.rotation.y = t * 1.5; ball.position.y = y0 - Math.abs(Math.sin(t * 3.2)) * 0.0012; };
  };
  CH.corgi = ({ add, sph, cy, chain, sw, C }) => { // a corgi's head, big ears up, tongue out, a crown on at an angle
    const y = chain(C.gold(), 2), orange = mat('x_corgiO', 0xe0893a, 0.75, 0), white = mat('x_corgiW', 0xfaf4ea, 0.75, 0), pinkI = C.candy(0xffa0b8), hy = y - 0.0078;
    const head = new THREE.Group(); head.position.y = hy; sw.add(head); const ears = [];
    add(sph(0.0068, 14, 12), orange, 0, 0, 0, 0, 0, 0, 1.12, 0.95, 0.92, head);
    add(sph(0.0042, 12, 10), white, 0, -0.0026, 0.0036, 0, 0, 0, 1.1, 0.8, 0.9, head); add(sph(0.002, 8, 6), white, 0, 0.0022, 0.0052, 0, 0, 0, 0.6, 1.6, 0.5, head);
    for (const s of [-1, 1]) {
      const ear = new THREE.Group(); ear.position.set(s * 0.0042, 0.0048, -0.0004); ear.rotation.z = -s * 0.32; head.add(ear); ears.push(ear);
      add(cone('corgiEar', 0.0028, 0.0078, 4), orange, 0, 0, 0, 0, PI / 4, 0, 1, 1, 0.45, ear); add(cone('corgiEarIn', 0.0017, 0.0055, 4), pinkI, 0, 0.0004, 0.0005, 0, PI / 4, 0, 1, 1, 0.3, ear);
      add(sph(0.0009, 8, 6), C.black(), s * 0.0026, 0.0008, 0.0058, 0, 0, 0, 1, 1, 1, head); add(sph(0.0003, 4, 3), C.glow(0xffffff), s * 0.0024, 0.0011, 0.0066, 0, 0, 0, 1, 1, 1, head);
    }
    add(sph(0.0009, 8, 6), C.black(), 0, -0.0012, 0.0076, 0, 0, 0, 1.3, 0.9, 1, head);
    add(sph(0.0012, 8, 6), pinkI, 0.0006, -0.005, 0.0056, 0.3, 0, 0, 0.8, 1.3, 0.4, head);
    const crown = new THREE.Group(); crown.position.set(0.0016, 0.0062, 0.0004); crown.rotation.z = -0.3; head.add(crown);
    add(cy(0.0024, 0.0022, 0.0014, 12, true), C.gold(), 0, 0, 0, 0, 0, 0, 1, 1, 1, crown);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; add(cone('crownPt', 0.0006, 0.0016, 5), C.gold(), Math.cos(a) * 0.0021, 0.0006, Math.sin(a) * 0.0021, 0, 0, 0, 1, 1, 1, crown); }
    add(K.G('x_gemC', () => new THREE.OctahedronGeometry(0.0006)), C.glow(0xff2040), 0, 0.0001, 0.0024, 0, 0, 0, 1, 1, 1, crown);
    return (t) => { head.rotation.z = Math.sin(t * 1.3) * 0.25; ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 7 + i * 2) > 0.9 ? 0.45 : 0; }); };
  };
  CH.puppy = ({ add, sph, to, chain, sw, C, heartGeo }) => { // a puppy's head: floppy ears that bounce, tongue out, a heart tag on a blue collar
    const y = chain(C.rosegold(), 2), cream = mat('x_pupC', 0xf6ead4, 0.8, 0), brown = mat('x_pupB', 0x9a6438, 0.8, 0), hy = y - 0.0074;
    const head = new THREE.Group(); head.position.y = hy; sw.add(head); const ears = [];
    add(sph(0.0066, 14, 12), cream, 0, 0, 0, 0, 0, 0, 1.08, 0.98, 0.95, head);
    add(sph(0.0036, 12, 10), cream, 0, -0.0024, 0.0042, 0, 0, 0, 1.15, 0.8, 0.85, head);
    add(sph(0.0026, 10, 8), brown, 0.0026, 0.0012, 0.0045, 0, 0, 0, 1, 1, 0.5, head);
    for (const s of [-1, 1]) {
      const ear = new THREE.Group(); ear.position.set(s * 0.0056, 0.0036, 0); head.add(ear); ears.push(ear);
      add(sph(0.0032, 10, 8), brown, s * 0.0008, -0.0042, 0, 0, 0, 0, 0.55, 1.25, 0.35, ear);
      add(sph(0.0012, 10, 8), C.black(), s * 0.0025, 0.0008, 0.0057, 0, 0, 0, 1, 1, 1, head); add(sph(0.00045, 6, 4), C.glow(0xffffff), s * 0.0025 - 0.0003, 0.0013, 0.0068, 0, 0, 0, 1, 1, 1, head);
    }
    add(sph(0.001, 8, 6), C.black(), 0, -0.0012, 0.0077, 0, 0, 0, 1.3, 0.9, 1, head);
    const tongue = add(sph(0.0013, 8, 6), C.candy(0xff7aa0), 0, -0.005, 0.0055, 0.4, 0, 0, 0.8, 1.4, 0.4, head);
    add(to(0.0044, 0.0008, 16), mat('x_pupCollar', 0x5ab0ff, 0.4, 0.1), 0, -0.0058, 0, PI / 2, 0, 0, 1, 1, 1, head);
    const tag = add(heartGeo(), C.lovegem(), 0, -0.0088, 0.0034, 0, 0, 0, 0.45, 0.45, 0.45, head);
    return (t) => {
      head.rotation.z = Math.sin(t * 1.8) * 0.18; head.position.y = hy + Math.abs(Math.sin(t * 3.6)) * 0.0006;
      ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.15 + Math.sin(t * 3.6 + i * 0.4) * 0.22); });
      tongue.scale.y = 1.4 + Math.sin(t * 9) * 0.15; tag.scale.setScalar(0.45 * (1 + Math.pow(Math.max(0, Math.sin(t * 3.5)), 6) * 0.25));
    };
  };
  Object.assign(CHARM_CSS, { brokenheart: '#ff2a8a', coffin: '#3a2418', ballerina: '#ffd6e8', voodoo: '#a88458', dentures: '#f2ead2', hand: '#d6d0c8', bonetag: '#f0c050', tennisball: '#d4ec3a', corgi: '#e0893a', puppy: '#f6ead4' });

  // ======================= the skins =======================
  SS.SKIN_CATS.splice(SS.SKIN_CATS.findIndex((c) => c.id === 'cute') + 1, 0,
    { id: 'puppy', name: 'Puppy Dog', icon: '🐾', color: '#f0b070', desc: 'Dalmatian spots, a game of fetch, a royal corgi and the goodest boy. Still bites.' });
  const SK = (id, name, cat, rar, o) => Object.assign({ id, name, cat, rar }, o);
  const DEF = [
    // ---------------- Gothic ----------------
    SK('heartache', 'Heartache', 'gothic', 'rare', {
      desc: 'Black and hot pink checks covered in broken white hearts, studded chrome, striped arm-warmer grips and a broken heart on a safety pin that keeps coming apart. Kills hit like a power chord.',
      body: { tex: (x, s, R) => { checker(x, s, 8, '#0b0a0d', '#d81e72'); P.noise(x, s, R, 900, 0.1); P.scatter(x, s, R, 8, 9, 14, T.bheart, '#f4eef2', true); P.scatter(x, s, R, 10, 2, 4, SH.star, 'rgba(255,255,255,0.8)', true); }, r: 0.3, m: 0.1, env: 0.5 },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#c4c4cc'); P.lattice(x, s, 6, 5, SH.diamond, 'rgba(255,255,255,0.55)'); }, r: 0.18, m: 0.95, env: 1.1 },
      furn: { tex: (x, s, R) => { P.fill(x, s, '#0c0a0e'); x.fillStyle = '#e0267a'; for (let k = 0; k < 8; k++) x.fillRect(0, k * 32, s, 16); P.noise(x, s, R, 1600, 0.13); }, r: 0.85, m: 0 },
      charm: 'brokenheart', flash: 0xff3a9a, tracer: 0xff3a9a, kill: 'heartbreak', snd: 'heartache',
      aura: [{ icon: S.bheart, mode: 'fall', n: 6, col: [0xff2a8a, 0xf4eef2, 0x0c0a0e], size: [0.016, 0.024], life: [2, 3], blend: 'normal', a: 0.95 }],
      iconFx: emblem('bheart', '#ff2a8a'),
    }),
    SK('sixfeet', 'Six Feet Under', 'gothic', 'epic', {
      desc: 'Black coffin planks hammered shut with silver nails, and something inside still knocking: the cracks between the planks flare red, twice, then go dark. A coffin charm opens on two red eyes. Kills bury them in grave dirt and lilies.',
      body: { tex: (x, s, R, g) => {
        P.wood(x, s, R, '#24150e', '8,4,2'); P.noise(x, s, R, 800, 0.08); if (g) P.fill(x, s, '#000');
        x.fillStyle = g ? '#ff3020' : '#050302'; for (let k = 0; k < 4; k++) x.fillRect(0, k * 64 - 1.5, s, 3);
        P.scatter(x, s, R, 3, 12, 16, T.coffin, g ? '#000' : 'rgba(170,170,186,0.75)', true, g ? '#000' : 'rgba(30,18,12,0.95)');
        if (!g) for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) for (const ny of [8, 56]) { x.fillStyle = '#a4a4ae'; x.beginPath(); x.arc(i * 64 + 32, k * 64 + ny, 2.6, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.arc(i * 64 + 32.6, k * 64 + ny + 0.6, 1.1, 0, TAU); x.fill(); }
      }, glow: true, r: 0.5, m: 0.15, e: 0xff2a18, ei: 1.3, env: 0.35,
      anim: (m, t, e0) => { const p = t % 3.4, k = p < 0.14 ? 1 - p / 0.14 : p > 0.32 && p < 0.46 ? 1 - (p - 0.32) / 0.14 : 0; m.emissiveIntensity = e0 * (0.3 + 0.12 * Math.sin(t * 1.3) + k * 1.5); } }, // knock, knock
      parts: { tex: (x, s, R) => { P.soft(x, s, R, '#8c8a94', 20, 'rgba(255,255,255,0.08)', 'rgba(20,24,10,0.35)', 6, 24); P.noise(x, s, R, 900, 0.1); }, r: 0.35, m: 0.9, env: 0.8 },
      furn: { tex: (x, s, R) => { P.velvet(x, s, R, '#24082c'); P.lattice(x, s, 6, 5, SH.cross, 'rgba(190,190,205,0.75)'); }, r: 0.9, m: 0 },
      charm: 'coffin', flash: 0xff4030, tracer: 0xe8e0ff, kill: 'burial', snd: 'sixfeet', gap: 120,
      aura: [{ icon: S.lily, mode: 'fall', n: 5, col: [0xf4f0e8, 0xe8e0f0], size: [0.018, 0.026], life: [2.4, 3.4], blend: 'normal', a: 0.95, spin: 1 },
        { icon: 7, mode: 'rise', n: 4, col: [0x2a2018], size: [0.035, 0.05], life: [1.8, 2.6], blend: 'normal', a: 0.4 }],
      iconFx: emblem('coffin', '#3a2418', '#c8c8d4'),
    }),
    SK('lastwaltz', 'The Last Waltz', 'gothic', 'legendary', {
      desc: 'A haunted music box: black lacquer and gilt scrollwork, staves of glowing notes that drift along it as it plays, a cracked porcelain grip and a ballerina who never stops turning. Shots leave notes in the air; kills wind it down, one slow note at a time.',
      body: { tex: (x, s, R, g) => {
        P.base(x, s, R, '#0a080b', 700, 0.06); P.filigree(x, s, R, g ? '#000' : 'rgba(200,160,80,0.35)', 1, 8); if (g) P.fill(x, s, '#000');
        x.fillStyle = g ? 'rgba(255,230,190,0.16)' : 'rgba(210,205,225,0.6)'; for (let k = 0; k < 4; k++) for (let l = 0; l < 5; l++) x.fillRect(0, k * 64 + 14 + l * 7, s, 1.2);
        P.scatter(x, s, R, 16, 7, 10, T.note, g ? '#ffe6b8' : '#ece4f4', true);
      }, glow: true, r: 0.14, m: 0.3, e: 0xffffff, ei: 1.1, env: 0.9,
      anim: (m, t, e0) => { m.map.offset.x = t * 0.035; m.emissiveIntensity = e0 * (0.75 + 0.25 * Math.sin(t * 2.2)); } },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#e2b860'); P.filigree(x, s, R, 'rgba(90,60,20,0.5)', 1, 10); }, r: 0.22, m: 1, env: 1.2 },
      furn: { tex: (x, s, R) => { P.base(x, s, R, '#efe9e4', 500, 0.04); P.soft(x, s, R, '#efe9e4', 8, 'rgba(255,200,210,0.25)', 'rgba(120,110,120,0.12)', 20, 50); P.cracks(x, s, R, 'rgba(40,30,36,0.7)', 7, 1.4); }, r: 0.2, m: 0, env: 0.6 },
      charm: 'ballerina', flash: 0xffe8c0, tracer: 0xffe0b0, kill: 'waltz', snd: 'lastwaltz', gap: 140,
      trail: { frame: S.note, col: [0xffe8c0, 0xffffff, 0xe0c8ff], s: [0.06, 0.045], life: [0.8, 1.4], n: 6, add: true, grav: -0.3, drag: 1.5, a: 0.85, spread: 0.2 },
      aura: [{ icon: S.note, mode: 'rise', n: 5, col: [0xffe6b8, 0xffffff], size: [0.018, 0.026], life: [1.6, 2.4], blend: 'add', a: 0.85 },
        { icon: 1, mode: 'orbit', n: 5, col: [0xffd890, 0xe0c8ff], size: [0.012, 0.018], life: [1.6, 2.4], blend: 'add', a: 0.85, spin: 1 }],
      iconFx: emblem('note', '#ffe6b8'),
    }),
    // ---------------- Sinister ----------------
    SK('stitched', 'Stitched Smile', 'sinister', 'rare', {
      desc: 'Pale patches of something like skin, sewn together with thick black stitches and a few odd buttons, a rusty frame and a burlap grip. A voodoo doll hangs off it, full of pins. It twitches.',
      body: { tex: (x, s, R) => { stitched(x, s, R); P.scatter(x, s, R, 5, 6, 9, T.button, '#7a0a12', false, '#1a0808'); }, r: 0.7, m: 0.05 },
      parts: { tex: (x, s, R) => P.rust(x, s, R), r: 0.85, m: 0.4 },
      furn: { tex: (x, s, R) => { P.fill(x, s, '#8a6c46'); x.fillStyle = 'rgba(40,26,12,0.5)'; for (let i = 0; i < s; i += 4) { x.fillRect(i, 0, 1.2, s); x.fillRect(0, i, s, 1.2); } P.noise(x, s, R, 2200, 0.18, '230,200,150', '30,20,8'); }, r: 0.95, m: 0 },
      charm: 'voodoo', flash: 0xffd0a0, tracer: 0xd0a070, kill: 'stitches', snd: 'stitched',
      aura: [{ icon: S.button, mode: 'fall', n: 5, col: [0x8a0a10, 0x141010, 0xe0d8c8], size: [0.012, 0.018], life: [2, 3], blend: 'normal', a: 1, spin: 1 }],
      iconFx: emblem('button', '#8a0a14', '#1a0808'),
    }),
    SK('mouthful', 'Mouthful', 'sinister', 'epic', {
      desc: 'Wet gums full of teeth, rows and rows of them, the throat between them glowing red as it breathes. Yellowed enamel, raw sinew and a set of wind-up chattering teeth that never stop. Kills spit teeth.',
      body: { tex: (x, s, R, g) => { P.soft(x, s, R, '#7a1424', 30, 'rgba(220,90,110,0.35)', 'rgba(30,0,6,0.4)', 8, 30); P.noise(x, s, R, 900, 0.08); if (g) P.fill(x, s, '#000'); teeth(x, s, g); }, glow: true, r: 0.22, m: 0.05, e: 0xff1020, ei: 0.9, env: 0.5, anim: 'breathe' },
      parts: { tex: (x, s, R) => P.bone(x, s, R), r: 0.5, m: 0 },
      furn: { tex: (x, s, R) => P.sinew(x, s, R), r: 0.4, m: 0 },
      charm: 'dentures', flash: 0xff4040, tracer: 0xffe0d0, kill: 'teeth', snd: 'mouthful', gap: 110,
      aura: [{ icon: S.tooth, mode: 'fall', n: 5, col: [0xf2ead2, 0xe0d4b0], size: [0.012, 0.018], life: [1.8, 2.6], blend: 'normal', a: 1, spin: 1 },
        { icon: 15, mode: 'drip', n: 3, col: [0xd8a0a8], size: [0.01, 0.014], life: [1.6, 2.4], blend: 'normal', a: 0.7 }],
      iconFx: emblem('tooth', '#f2ead2'),
    }),
    SK('faceless', 'The Faceless', 'sinister', 'legendary', {
      desc: 'Black, and under the black, pale hands pressing out from the inside, palms flat, glowing cold when they push. Black iron, grave cloth and a severed hand on a chain that slowly closes its fingers. Every shot leaves a breath of pale smoke; kills bring hands up out of the floor.',
      body: { tex: (x, s, R, g) => { P.soft(x, s, R, '#0e0c0f', 24, 'rgba(60,56,66,0.35)', 'rgba(0,0,0,0.5)', 14, 50); P.noise(x, s, R, 1200, 0.07); if (g) P.fill(x, s, '#000'); P.scatter(x, s, R, 9, 14, 22, T.hand, g ? '#8a96b0' : '#bdb6b0', false); P.mist(x, s, R, g ? 'rgba(0,0,0,0)' : 'rgba(180,170,170,0.1)', 10); },
        glow: true, r: 0.4, m: 0.1, e: 0xc8d4ff, ei: 1.1, env: 0.4,
        anim: (m, t, e0) => { const k = Math.pow(Math.max(0, Math.sin(t * 0.7)), 3), tw = Math.sin(t * 17) > 0.93 ? 0.4 : 0; m.emissiveIntensity = e0 * (0.22 + k * 0.95 + tw); } },
      parts: { tex: (x, s, R) => { P.base(x, s, R, '#18171a', 1600, 0.16); P.scratches(x, s, R, 'rgba(200,200,210,0.18)', 30); }, r: 0.5, m: 0.8, env: 0.5 },
      furn: { tex: (x, s, R) => P.cord(x, s, R, '#2a2628', '#141214', 7), r: 0.9, m: 0 },
      charm: 'hand', flash: 0xe0e8ff, tracer: 0xd8e0ff, kill: 'hands', snd: 'faceless', gap: 160,
      trail: { frame: 7, col: [0xd8dce8, 0x9aa0b0], s: [0.08, 0.22], life: [0.6, 1.1], n: 8, add: false, drag: 1.5, a: 0.3, spread: 0.12 },
      aura: [{ icon: S.hand, mode: 'blink', n: 4, col: [0xd8d4cc, 0xb8b4b0], size: [0.022, 0.032], life: [1.6, 2.6], blend: 'normal', a: 0.9 },
        { icon: 7, mode: 'rise', n: 5, col: [0x0a080c], size: [0.04, 0.07], life: [1.6, 2.6], blend: 'normal', a: 0.45 },
        { icon: 8, mode: 'inward', n: 8, col: [0xc8d4ff], size: [0.008, 0.014], life: [0.9, 1.4], blend: 'add', a: 0.9 }],
      iconFx: emblem('hand', '#d6d0c8'),
    }),
    // ---------------- Puppy Dog ----------------
    SK('dalmatian', 'Dalmatian', 'puppy', 'rare', {
      desc: 'White with black spots, a red leather collar with gold studs and a gold bone tag that jingles on every shot. Kills throw bones. Woof.',
      body: { tex: (x, s, R) => { P.base(x, s, R, '#f4f1ea', 600, 0.05); P.scatter(x, s, R, 20, 5, 13, T.spot, '#121012', false); }, r: 0.45, m: 0.02, env: 0.3 },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#e4b84a'), r: 0.22, m: 0.95, env: 1 },
      furn: { tex: (x, s, R) => { P.leather(x, s, R, '#b0141a'); P.lattice(x, s, 5, 3.5, SH.dot, '#f0c860'); }, r: 0.6, m: 0 },
      charm: 'bonetag', flash: 0xfff0e0, tracer: 0xff5050, kill: 'bones', snd: 'dalmatian',
      aura: [{ icon: 9, mode: 'rise', n: 5, col: [0x141214, 0xf4f1ea], size: [0.014, 0.022], life: [1.6, 2.4], blend: 'normal', a: 0.95 }],
      iconFx: emblem('bone', '#f0c050'),
    }),
    SK('fetch', 'Fetch!', 'puppy', 'rare', {
      desc: 'Golden retriever fur, tennis-ball felt and a red, white and blue rope-toy grip, with a tennis ball bouncing off it. Every shot squeaks. Kills throw balls for someone to fetch.',
      body: { tex: (x, s, R) => fur(x, s, R, '#d29a4c', '#ffe2a8', '#7a4a1a', 2800, 0.6), r: 0.85, m: 0 },
      parts: { tex: (x, s, R) => { P.fill(x, s, '#cfe83a'); P.noise(x, s, R, 3000, 0.18, '255,255,220', '90,110,0'); x.strokeStyle = '#f6f6ee'; x.lineWidth = 5; for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i <= 64; i++) { const px = (i / 64) * s, py = k * 128 + 64 + Math.sin((i / 64) * TAU) * 28; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); } }, r: 0.95, m: 0 },
      furn: { tex: (x, s, R) => { const cols = ['#d82828', '#f2efe6', '#2858c8'], n = 6, w = s / n; for (let k = -n; k < 2 * n; k++) { x.fillStyle = cols[((k % 3) + 3) % 3]; x.beginPath(); x.moveTo(k * w, 0); x.lineTo(k * w + w, 0); x.lineTo(k * w + w - s, s); x.lineTo(k * w - s, s); x.closePath(); x.fill(); } P.noise(x, s, R, 2000, 0.16); }, r: 0.9, m: 0 },
      charm: 'tennisball', flash: 0xe8ff60, tracer: 0xd8ff40, kill: 'fetch', snd: 'fetch',
      aura: [{ icon: S.ball, mode: 'rise', n: 4, col: [0xd8f040], size: [0.012, 0.018], life: [1.4, 2.2], blend: 'normal', a: 1, spin: 1 },
        { icon: 1, mode: 'spark', n: 4, col: [0xffffff, 0xfff0b0], size: [0.012, 0.018], life: [0.8, 1.4], blend: 'add', a: 0.8, spin: 1 }],
      iconFx: emblem('ball', '#d4ec3a', '#f6f6ee'),
    }),
    SK('corgi', 'Corgi Royale', 'puppy', 'epic', {
      desc: 'Corgi orange with white patches and a pattern of little gold crowns that shine, royal gold trim, a red velvet grip and a corgi head with a crown on at an angle. Kills get the zoomies.',
      body: { tex: (x, s, R, g) => { fur(x, s, R, '#d9822f', '#ffdcaa', '#7a3a0a', 2400, 0.5); P.scatter(x, s, R, 5, 22, 34, T.spot, '#f6efe4', false); if (g) P.fill(x, s, '#000'); P.lattice(x, s, 4, 8, T.crown, g ? '#ffd060' : '#f2c040', 0); }, glow: true, r: 0.7, m: 0.05, e: 0xffc040, ei: 0.8, anim: 'breathe' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#f0c050'), r: 0.2, m: 1, env: 1.2 },
      furn: { tex: (x, s, R) => { P.velvet(x, s, R, '#7a0a1a'); P.lattice(x, s, 5, 6, T.crown, 'rgba(240,192,80,0.85)', 0); }, r: 0.9, m: 0 },
      charm: 'corgi', flash: 0xffb040, tracer: 0xffc050, kill: 'zoomies', snd: 'corgi', gap: 120,
      aura: [{ icon: 0, mode: 'rise', n: 5, col: [0xff8ab8, 0xffb070], size: [0.014, 0.02], life: [1.4, 2.2], blend: 'normal', a: 0.95 },
        { icon: 14, mode: 'orbit', n: 4, col: [0xffd040], size: [0.012, 0.016], life: [1.6, 2.4], blend: 'add', a: 0.9, spin: 1 }],
      iconFx: emblem('crown', '#f2c040'),
    }),
    SK('goodboy', 'Good Boy', 'puppy', 'legendary', {
      desc: 'Soft cream with paw prints and hearts that glow pink and blue with a happy heartbeat, rose gold, a baby-blue plush grip and a puppy with floppy ears and a heart tag. Every shot leaves little paw prints in the air; kills are the best boy ever.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, '#f7eedc', 500, 0.05); if (g) P.fill(x, s, '#000'); P.scatter(x, s, R, 9, 9, 13, SH.paw, g ? '#ff9ad0' : '#ffb8dc', true); P.scatter(x, s, R, 7, 7, 10, SH.heart, g ? '#80c8ff' : '#9ad4ff', true); P.scatter(x, s, R, 5, 9, 12, T.bone, g ? '#000' : '#e8d8b8', false); },
        glow: true, r: 0.5, m: 0.02, e: 0xffffff, ei: 0.9, env: 0.3, anim: 'beat' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#f0b4a0', 0.05), r: 0.2, m: 0.95, env: 1.2 },
      furn: { tex: (x, s, R) => P.fluff(x, s, R, '#a8d6ff'), r: 0.95, m: 0 },
      charm: 'puppy', flash: () => pick([0xffa0d0, 0xa0d8ff]), tracer: () => pick([0xffa0d0, 0xa0d8ff]), kill: 'goodboy', snd: 'goodboy', gap: 130,
      trail: { frame: 9, col: [0xffb0d8, 0xa0d8ff, 0xffffff], s: [0.045, 0.04], life: [0.9, 1.5], n: 7, add: false, drag: 2, a: 0.9, spread: 0.1, grav: -0.2 },
      aura: [{ icon: 0, mode: 'orbit', n: 5, col: [0xff8ac0, 0x9ad4ff], size: [0.012, 0.018], life: [1.6, 2.4], blend: 'add', a: 0.9 },
        { icon: 9, mode: 'rise', n: 4, col: [0xffb8dc, 0xa8d6ff], size: [0.014, 0.02], life: [1.6, 2.4], blend: 'normal', a: 0.95 },
        { icon: 1, mode: 'spark', n: 4, col: [0xffffff], size: [0.012, 0.018], life: [0.8, 1.2], blend: 'add', a: 0.8, spin: 1 }],
      iconFx: emblem('pup', '#f6ead4'),
    }),
  ];

  // ======================= kill effects =======================
  Object.assign(KILL, {
    heartbreak(F, p) {
      F.glow(p, 0xff2a8a, 1.3, 0.35);
      for (let i = 0; i < 6; i++) { const d = rdir(1); d.y = Math.abs(d.y) + 0.6; F.emit(false, p, d.multiplyScalar(rnd(1, 2)), { life: rnd(1.3, 2), s0: 0.2, s1: 0.24, frame: S.bheart, col: pick([0xff2a8a, 0xe01860, 0x0c0a0e, 0xf4eef2]), drag: 1.8, grav: 1.4, spin: rnd(-2, 2) }); }
      for (let i = 0; i < 10; i++) F.emit(false, new V3(p.x + rnd(-0.15, 0.15), p.y + 0.25, p.z + rnd(-0.15, 0.15)), new V3(0, -rnd(0.2, 0.6), 0), { life: rnd(0.9, 1.5), s0: 0.05, s1: 0.07, frame: 15, col: 0x0a080c, grav: 3, drag: 0.6, rot: 0 }); // eyeliner tears
      for (let i = 0; i < 14; i++) F.emit(true, p, rdir(rnd(1.5, 3)), { life: rnd(0.5, 0.9), s0: 0.06, s1: 0.01, frame: 1, col: pick([0xff6ab8, 0xffffff]), drag: 1.8, grav: 1 });
    },
    burial(F, p) {
      F.smoke(p, 8, 0x2a2018, 0.7);
      for (let i = 0; i < 26; i++) F.emit(false, new V3(p.x + rnd(-0.4, 0.4), p.y + rnd(0.8, 1.4), p.z + rnd(-0.4, 0.4)), new V3(rnd(-0.2, 0.2), rnd(-1, 0), rnd(-0.2, 0.2)), { life: rnd(0.7, 1.1), s0: rnd(0.04, 0.09), frame: 10, col: pick([0x2a1c12, 0x3a2818, 0x1a120c]), grav: 9, drag: 0.2, spin: rnd(-6, 6) }); // a shovelful of grave dirt
      for (let i = 0; i < 9; i++) F.emit(false, p, rdir(rnd(0.6, 1.4)).add(new V3(0, 1, 0)), { life: rnd(1.8, 2.8), s0: 0.12, s1: 0.14, frame: S.lily, col: pick([0xf4f0e8, 0xe8e0f0]), drag: 2, grav: 0.5, spin: rnd(-2, 2) });
      F.emit(true, p, new V3(0, 0.9, 0), { life: 1.7, s0: 0.3, s1: 0.5, frame: 6, col: 0xd8d0ff, drag: 0.5, a: 0.7, rot: 0, fadeIn: 0.2 });
    },
    waltz(F, p) {
      F.glow(p, 0xffe0b0, 1.4, 0.4);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = 0.35; F.emit(true, new V3(p.x + Math.cos(a) * r, p.y - 0.3 + (i / 16) * 0.6, p.z + Math.sin(a) * r), new V3(-Math.sin(a) * 1.4, 0.6, Math.cos(a) * 1.4), { life: rnd(1.2, 1.8), s0: 0.13, s1: 0.1, frame: S.note, col: pick([0xffe6b8, 0xffffff, 0xe0c8ff]), drag: 1.2, grav: -0.3, rot: rnd(-0.3, 0.3) }); }
      F.emit(true, p, new V3(0, 1.1, 0), { life: 1.8, s0: 0.35, s1: 0.55, frame: 6, col: 0xf0e0ff, drag: 0.5, a: 0.75, rot: 0, fadeIn: 0.15 });
      for (let i = 0; i < 12; i++) F.emit(true, p, rdir(rnd(0.8, 2)).add(new V3(0, 0.6, 0)), { life: rnd(0.8, 1.4), s0: 0.07, s1: 0.02, frame: 1, col: 0xffd890, drag: 1.5, spin: rnd(-3, 3) });
    },
    stitches(F, p, sk, g) {
      if (g && g.fx) g.fx.bleed(p, new V3(0, 1, 0), 14, 2, 0.02);
      for (let i = 0; i < 12; i++) F.emit(false, p, rdir(rnd(1.5, 3.2)).add(new V3(0, 1.4, 0)), { life: rnd(0.9, 1.5), s0: rnd(0.07, 0.1), frame: S.button, col: pick([0x8a0a14, 0x141010, 0xe8dcc8, 0x2a4a8a]), grav: 7, drag: 0.5, spin: rnd(-8, 8) });
      for (let i = 0; i < 10; i++) F.emit(false, p, rdir(rnd(0.6, 1.6)).add(new V3(0, 0.6, 0)), { life: rnd(1.2, 1.9), s0: 0.09, s1: 0.11, frame: 12, col: 0x140a08, drag: 2, grav: 0.8, rot: PI / 4 + rnd(-0.2, 0.2) }); // loose stitches
      F.smoke(p, 7, 0xe8dcc0, 0.45); // stuffing
    },
    teeth(F, p, sk, g) {
      if (g && g.fx) g.fx.bleed(p, new V3(0, 1, 0), 22, 3, 0.025);
      for (let i = 0; i < 18; i++) F.emit(false, p, rdir(rnd(1.6, 3.6)).add(new V3(0, 1.6, 0)), { life: rnd(0.8, 1.4), s0: rnd(0.06, 0.1), frame: S.tooth, col: pick([0xf2ead2, 0xe0d4b0, 0xd8c8a0]), grav: 8, drag: 0.4, spin: rnd(-10, 10) });
      for (let i = 0; i < 10; i++) F.emit(false, p, rdir(rnd(1, 2.5)).add(new V3(0, 1, 0)), { life: rnd(0.6, 1), s0: rnd(0.04, 0.07), frame: 15, col: pick([0x6a0404, 0x8a0a0a]), grav: 9, drag: 0.4, rot: 0 });
    },
    hands(F, p) {
      F.glow(p, 0xb8c8ff, 1.6, 0.45); const b = new V3(p.x, p.y - 0.9, p.z);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + rnd(-0.2, 0.2), r = rnd(0.25, 0.5); F.emit(false, new V3(b.x + Math.cos(a) * r, b.y, b.z + Math.sin(a) * r), new V3(Math.cos(a) * 0.15, rnd(1.6, 2.4), Math.sin(a) * 0.15), { life: rnd(1, 1.5), s0: 0.16, s1: 0.32, frame: S.hand, col: pick([0xd8d4cc, 0xc8c4bc, 0xb8b4b0]), drag: 2.2, rot: rnd(-0.35, 0.35), fadeIn: 0.15 }); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; F.emit(false, b, new V3(Math.cos(a) * 2.4, 0.3, Math.sin(a) * 2.4), { life: rnd(0.9, 1.4), s0: 0.3, s1: 0.8, frame: 7, col: 0x08060a, drag: 2.2, a: 0.7 }); }
      for (let i = 0; i < 14; i++) F.emit(true, p, rdir(rnd(0.5, 1.2)), { life: rnd(0.8, 1.3), s0: 0.05, s1: 0.01, frame: 8, col: 0xc8d4ff, drag: 1, grav: -0.5 });
    },
    bones(F, p) {
      for (let i = 0; i < 10; i++) F.emit(false, p, rdir(rnd(1.4, 3)).add(new V3(0, 1.6, 0)), { life: rnd(0.9, 1.5), s0: 0.1, frame: S.bone, col: pick([0xf4f0e6, 0xe8dcc8]), grav: 6, drag: 0.5, spin: rnd(-8, 8) });
      for (let i = 0; i < 8; i++) F.emit(false, p, rdir(rnd(0.6, 1.4)).add(new V3(0, 0.8, 0)), { life: rnd(1.2, 1.8), s0: 0.1, s1: 0.13, frame: 9, col: pick([0x121012, 0xf4f1ea]), drag: 2, grav: -0.3, rot: rnd(-0.4, 0.4) });
    },
    fetch(F, p) {
      F.glow(p, 0xe0ff60, 1, 0.25);
      for (let i = 0; i < 7; i++) F.emit(false, p, rdir(rnd(1.5, 2.8)).add(new V3(0, 2.6, 0)), { life: rnd(1.1, 1.6), s0: 0.11, frame: S.ball, col: 0xd8f040, grav: 7.5, drag: 0.3, spin: rnd(-6, 6) });
      for (let i = 0; i < 8; i++) F.emit(true, p, rdir(rnd(0.8, 1.6)).add(new V3(0, 0.8, 0)), { life: rnd(0.9, 1.4), s0: 0.08, s1: 0.11, frame: 0, col: pick([0xff7ab8, 0xffb0d8]), drag: 2, grav: -0.4, rot: 0 });
    },
    zoomies(F, p) { // paw prints running round and round, up into the air
      const b = new V3(p.x, p.y - 0.85, p.z);
      for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU * 1.6, r = 0.35 + i * 0.02; F.emit(false, new V3(b.x + Math.cos(a) * r, b.y + i * 0.035, b.z + Math.sin(a) * r), new V3(-Math.sin(a) * 0.5, 0.45, Math.cos(a) * 0.5), { life: 0.9 + i * 0.05, s0: 0.12, s1: 0.1, frame: 9, col: pick([0xe0893a, 0xfaf4ea]), drag: 1.5, rot: -a, fadeIn: 0.05 + i * 0.03 }); }
      for (let i = 0; i < 10; i++) F.emit(true, p, rdir(rnd(1, 2.2)).add(new V3(0, 1, 0)), { life: rnd(0.9, 1.5), s0: 0.1, s1: 0.04, frame: 14, col: 0xffd040, drag: 1.5, spin: rnd(-3, 3) });
      for (let i = 0; i < 8; i++) F.emit(false, p, rdir(rnd(0.8, 1.6)).add(new V3(0, 0.9, 0)), { life: rnd(1.1, 1.7), s0: 0.1, s1: 0.14, frame: 0, col: pick([0xff8ab8, 0xffb070]), drag: 2, grav: -0.3, rot: 0 });
    },
    goodboy(F, p) {
      F.glow(p, 0xffb0d8, 1.8, 0.45);
      F.emit(false, p, new V3(0, 1.1, 0), { life: 1.6, s0: 0.3, s1: 0.5, frame: S.pup, col: 0xf6ead4, drag: 1.2, rot: 0, fadeIn: 0.1 });
      for (let i = 0; i < 16; i++) F.emit(true, p, rdir(rnd(1.4, 3)).add(new V3(0, 1, 0)), { life: rnd(1.1, 1.8), s0: 0.12, s1: 0.18, frame: 0, col: pick([0xff7ab8, 0xffb0d8, 0x9ad4ff]), drag: 1.6, grav: -0.3, rot: rnd(-0.3, 0.3) });
      for (let i = 0; i < 8; i++) F.emit(false, p, rdir(rnd(1.4, 2.8)).add(new V3(0, 1.4, 0)), { life: rnd(0.9, 1.4), s0: 0.09, frame: S.bone, col: 0xf4ecd8, grav: 6, drag: 0.5, spin: rnd(-8, 8) });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; F.emit(false, new V3(p.x + Math.cos(a) * 0.5, p.y - 0.8, p.z + Math.sin(a) * 0.5), new V3(0, 0.3, 0), { life: 1.3, s0: 0.1, s1: 0.12, frame: 9, col: pick([0xffb0d8, 0x9ad4ff]), drag: 1, rot: -a, fadeIn: 0.05 + i * 0.04 }); }
    },
  });

  // ======================= sounds =======================
  function chord(a, t0, root, dur, vol, out, o = {}) { // a distorted power chord: root, fifth and octave on pairs of detuned saws through a drive
    const lp = a.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp || 2600; lp.Q.value = 0.7; lp.connect(a.drive(o.drive || 14, out, 0.5));
    for (const [r, v] of [[1, 1], [1.5, 0.8], [2, 0.55]]) for (const det of [-7, 7]) osc(a, t0, root * r, dur, vol * v, lp, { type: 'sawtooth', det, atk: 0.004, to: o.bend ? root * r * o.bend : undefined, glide: o.glide });
  }
  const giggle = (a, t0, o, v = 0.05) => { for (let i = 0; i < 4; i++) a.vox(t0 + i * 0.11, 0.08, v, o, { f0: 640 - i * 25, f1: 580 - i * 25, form: [[700, 1800, 3000], [600, 1700, 2900]], breath: 0.5, atk: 0.008, rel: 0.04, bright: 5000, chest: 0.02 }); };
  const woof = (a, t0, o, v = 0.14, f = 360) => a.vox(t0, 0.16, v, o, { f0: f, curve: [[0.3, f * 1.17], [1, f * 0.72]], form: [[700, 1300, 2600], [500, 1100, 2400]], breath: 0.3, rough: 0.6, drive: 4, atk: 0.008, rel: 0.08, bright: 3800, chest: 0.25 });
  const yip = (a, t0, o, v = 0.12) => a.vox(t0, 0.1, v, o, { f0: 760, curve: [[0.3, 900], [1, 600]], form: [[900, 1700, 3200], [700, 1500, 3000]], breath: 0.25, rough: 0.3, atk: 0.006, rel: 0.05, bright: 5000, chest: 0.05 });
  const squeak = (a, t0, o, v = 0.05, f = 1300) => osc(a, t0, f, 0.12, v, o, { type: 'triangle', curve: [[0.3, f * 1.65], [1, f * 1.15]], vib: [32, 0.05] });
  const MINOR = [880, 1046.5, 1318.5, 1174.7, 987.8, 830.6];
  Object.assign(SND, {
    heartache: {
      fire(a, o) { a.burst(0, 0.02, 0.08, o, { type: 'highpass', f0: 3000, q: 0.7, atk: 0.001 }); chord(a, 0, 82.4, 0.16, 0.012, o, { lp: 1100 }); }, // a palm-muted chug
      kill(a, o) { a.burst(0, 0.03, 0.1, o, { type: 'highpass', f0: 2500, atk: 0.001 }); chord(a, 0, 82.4, 1.3, 0.02, o, { lp: 3200 }); chord(a, 0.34, 98, 1.2, 0.017, o, { lp: 3000, bend: 0.94, glide: 1.1 }); a.burst(0.34, 1.2, 0.05, o, { type: 'highpass', f0: 5000, q: 0.5, atk: 0.002 }); },
      equip(a, o) { [[0, 82.4, 0.15], [0.18, 82.4, 0.15], [0.36, 98, 0.15], [0.54, 110, 0.15], [0.72, 130.8, 1.1]].forEach(([t0, f, d]) => chord(a, t0, f, d, 0.018, o, { lp: d > 0.5 ? 3200 : 1600 })); a.burst(0.72, 1.1, 0.05, o, { type: 'highpass', f0: 5000, q: 0.5, atk: 0.002 }); },
    },
    sixfeet: {
      fire(a, o) { a.clink(0, 0.08, o, rnd(1900, 2300), 0.06, [1, 2.4, 5.1]); a.clack(0, 0.12, o, 650); }, // a nail into wood
      kill(a, o) {
        osc(a, 0, 90, 0.7, 0.03, o, { type: 'sawtooth', curve: [[0.3, 140], [0.6, 95], [1, 120]], lp: 1400, vib: [23, 0.08] }); a.burst(0, 0.7, 0.04, o, { type: 'bandpass', f0: 900, f1: 1400, q: 6, atk: 0.1 }); // the lid creaks
        a.thump(0.72, 0.6, o, 70); a.clack(0.72, 0.3, o, 500); a.sub(0.72, 60, 35, 0.6, 0.25, o); // and slams
        for (const [r, v, d] of [[1, 0.025, 1.5], [2.4, 0.012, 1.0], [3.9, 0.006, 0.7]]) osc(a, 0.85, 196 * r, d, v, o, { atk: 0.002 }); // a bell, far off
      },
      equip(a, o) { osc(a, 0, 90, 0.8, 0.03, o, { type: 'sawtooth', curve: [[0.4, 150], [1, 100]], lp: 1300, vib: [21, 0.08] }); a.padNotes([65.4, 77.8, 98], 0.5, 1.6, 0.05, o, 900); a.thump(0.5, 0.4, o, 80); for (const t0 of [1.2, 1.45]) a.thump(t0, 0.35, o, 120); },
    },
    lastwaltz: {
      fire(a, o) { a.tine(pick(MINOR), now(a), 0.05, o, 0.8); },
      kill(a, o) { // the music box winding down: each note later and a little flatter than the one before
        let t = 0; [1318.5, 1174.7, 1046.5, 987.8, 880, 830.6, 880].forEach((f, i) => { a.tine(f * (1 - i * 0.01), now(a, t), 0.06, o, 1.1); t += 0.11 * Math.pow(1.18, i); });
        a.vox(0.2, 1.4, 0.02, o, { f0: 440, f1: 415, form: [[800, 1150, 2900], [700, 1100, 2800]], breath: 0.6, atk: 0.4, rel: 0.6, bright: 3500, vib: [5, 0.015] });
      },
      equip(a, o) { for (let i = 0; i < 8; i++) a.clack(i * 0.07, 0.12, o, 3200 + (i % 2) * 400); [880, 1046.5, 1318.5, 1046.5, 987.8, 1174.7, 987.8, 830.6].forEach((f, i) => a.tine(f, now(a, 0.62 + i * 0.16), 0.055, o, 1)); },
    },
    stitched: {
      fire(a, o) { a.burst(0, 0.012, 0.08, o, { type: 'highpass', f0: 4000, q: 0.8, atk: 0.0005 }); a.clink(0.005, 0.03, o, rnd(6000, 7000), 0.03, [1, 2.2]); }, // a needle
      kill(a, o) { let t = 0; while (t < 0.45) { const d = rnd(0.008, 0.02); a.burst(t, d, rnd(0.08, 0.16), o, { type: 'bandpass', f0: rnd(1800, 3600), q: rnd(1, 3), atk: 0.001 }); t += d * rnd(0.5, 1); } a.burst(0.45, 0.3, 0.12, o, { color: 'pink', type: 'lowpass', f0: 900, q: 0.5, atk: 0.02 }); giggle(a, 0.6, o); },
      equip(a, o) { for (const t0 of [0, 0.22]) { a.burst(t0, 0.06, 0.08, o, { type: 'bandpass', f0: 5200, f1: 2600, q: 3, atk: 0.003 }); a.clink(t0 + 0.05, 0.08, o, 3600, 0.08, [1, 1.7]); } giggle(a, 0.5, o, 0.06); }, // snip, snip
    },
    mouthful: {
      fire(a, o) { a.clack(0, 0.18, o, rnd(2000, 2600)); a.clack(0.03, 0.1, o, rnd(1700, 2100)); },
      kill(a, o) { a.thump(0, 0.45, o, 110); a.clack(0, 0.4, o, 1500); a.burst(0.01, 0.22, 0.16, o, { color: 'pink', type: 'bandpass', f0: 900, f1: 300, q: 2, atk: 0.003 }); for (let i = 0; i < 5; i++) a.clack(0.12 + i * rnd(0.04, 0.07), rnd(0.12, 0.2), o, rnd(1200, 2400)); a.gush(0.3, 0.06, o, 0.1, 600); for (let i = 0; i < 3; i++) a.bubble(rnd(300, 600), 0.15 + i * 0.1, 0.05, o); }, // chomp, crunch
      equip(a, o) { for (let i = 0; i < 16; i++) a.clack(i * 0.045, rnd(0.12, 0.2), o, rnd(2200, 2800)); a.clack(0.8, 0.3, o, 1400); a.vox(0.85, 0.5, 0.05, o, { f0: 95, f1: 80, form: [[500, 900, 2400]], fry: true, rough: 1, drive: 8, atk: 0.02, rel: 0.2, bright: 2200, catchAt: 0.5 }); },
    },
    faceless: {
      fire(a, o) { a.thump(0, 0.18, o, 95); a.burst(0, 0.08, 0.04, o, { color: 'brown', type: 'lowpass', f0: 400, atk: 0.003 }); }, // a knock from inside
      kill(a, o) { whisp(a, 0, 1.4, 0.09, o); whisp(a, 0.1, 1.2, 0.07, o); a.vox(0, 1.0, 0.05, o, { f0: 150, curve: [[0.6, 165], [1, 120]], form: [[600, 1000, 2500], [400, 800, 2300]], breath: 0.95, atk: 0.85, rel: 0.06, bright: 3000 }); a.sub(1.0, 55, 30, 0.8, 0.3, o, { atk: 0.01 }); }, // a breath drawn in backwards, then cut off
      equip(a, o) { whisp(a, 0, 1.6, 0.06, o); a.padNotes([55, 58.3, 77.8], 0, 2, 0.05, o, 500); for (const t0 of [0.3, 0.55, 1.2, 1.45]) a.thump(t0, 0.3, o, 70); },
    },
    dalmatian: {
      fire(a, o) { a.clink(0, 0.07, o, rnd(4800, 5600), 0.12, [1, 2.7, 5.2]); }, // the tag
      kill(a, o) { woof(a, 0, o); for (let i = 0; i < 3; i++) a.clink(0.05 + i * 0.05, 0.05, o, rnd(4600, 5600), 0.1, [1, 2.7]); },
      equip(a, o) { woof(a, 0, o, 0.12); woof(a, 0.24, o, 0.13, 380); for (let i = 0; i < 5; i++) a.clink(0.5 + i * 0.05, 0.06, o, rnd(4600, 5600), 0.12, [1, 2.7]); },
    },
    fetch: {
      fire(a, o) { squeak(a, 0, o, 0.03, 1500); },
      kill(a, o) { squeak(a, 0, o); squeak(a, 0.16, o, 0.05, 1400); [0.35, 0.62, 0.82, 0.96, 1.05].forEach((t0, i) => a.thump(t0, 0.3 * (1 - i * 0.15), o, 160)); }, // squeak-squeak, and the ball bounces away
      equip(a, o) { squeak(a, 0, o, 0.05, 1200); [0.3, 0.55, 0.74, 0.88].forEach((t0, i) => a.thump(t0, 0.3 * (1 - i * 0.18), o, 170)); woof(a, 1.0, o, 0.1, 420); },
    },
    corgi: {
      fire(a, o) { a.clack(0, 0.06, o, rnd(1400, 1800)); a.clack(0.04, 0.04, o, rnd(1400, 1800)); }, // little paws on a hard floor
      kill(a, o) { yip(a, 0, o); yip(a, 0.15, o, 0.11); [523.3, 659.3, 784].forEach((f, i) => osc(a, 0.32 + i * 0.08, f, i === 2 ? 0.35 : 0.08, 0.025, o, { type: 'square', lp: 2400 })); },
      equip(a, o) { [392, 523.3, 659.3, 784].forEach((f, i) => osc(a, i * 0.12, f, i === 3 ? 0.6 : 0.1, 0.03, o, { type: 'square', lp: 2200, vib: i === 3 ? [6, 0.01] : undefined })); yip(a, 0.85, o); }, // a royal fanfare
    },
    goodboy: {
      fire(a, o) { osc(a, 0, 620, 0.06, 0.02, o, { to: 880 }); a.tine(pick([1568, 1760, 2093]), now(a), 0.03, o, 0.5); }, // boop
      kill(a, o) { a.vox(0, 0.14, 0.14, o, { f0: 520, curve: [[0.25, 640], [1, 380]], form: [[800, 1500, 2900], [600, 1200, 2600]], breath: 0.3, rough: 0.4, drive: 3, atk: 0.006, rel: 0.06, bright: 4500, chest: 0.15 }); squeak(a, 0.2, o, 0.04, 1400); [1568, 1975.5, 2349, 3136].forEach((f, i) => a.tine(f, now(a, 0.3 + i * 0.05), 0.04, o, 0.8)); }, // arf!
      equip(a, o) { for (let i = 0; i < 6; i++) a.burst(i * 0.13, 0.08, 0.05, o, { color: 'pink', type: 'bandpass', f0: i % 2 ? 1400 : 1000, q: 1.2, atk: 0.02 }); a.vox(0.85, 0.9, 0.08, o, { f0: 480, curve: [[0.3, 720], [0.8, 680], [1, 520]], form: [[600, 1000, 2500], [450, 800, 2400], [400, 750, 2300]], breath: 0.2, atk: 0.08, rel: 0.3, bright: 3600, vib: [5.5, 0.02], chest: 0.15 }); for (let i = 0; i < 4; i++) a.clink(1.75 + i * 0.05, 0.05, o, rnd(4600, 5600), 0.12, [1, 2.7]); }, // panting, then awoo
    },
  });
  // loudness against the other skins, [fire, kill, equip] (measured like js/skins.js: the loudest quarter second, a shot 80 ms, against the middle of the others)
  Object.assign(NORM, { heartache: [2.27, 2.81, 2.81], sixfeet: [2.31, 0.68, 1.27], lastwaltz: [0.82, 1.57, 1.75], stitched: [5.44, 2.29, 1.97], mouthful: [1.95, 1.31, 3.24],
    faceless: [0.62, 0.61, 1.61], dalmatian: [3.02, 2, 2.4], fetch: [3.55, 1.61, 1.64], corgi: [4.97, 1.02, 1.4], goodboy: [1.45, 1.98, 2.7] });

  for (const sk of DEF) { SS.WSKINS.push(sk); SS.WSKIN[sk.id] = sk; }
  SS.SkinPack2 = { ids: DEF.map((d) => d.id), D, T, S, fur, woof, yip, squeak }; // (the pictures, sprites and voices, for js/skins3.js)
})(window.SS);
