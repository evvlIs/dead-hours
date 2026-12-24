// DEAD HOURS - the faces of the living. One sculpted head (cheeks, a small nose, lips and a soft chin in a single skin, no parts
// stuck on), eyes, brows and mouth painted onto patches that lie on that same surface, a little colour in the cheeks, and blinking.
//   SS.Face.head(k)            the head: 'h' boy, 'f' girl, 'a' anime (js/gfx.js asks for it; the dead keep their own)
//   SS.Face.add(head, k, o)    eyes, brows and mouth on a head, in the outfit's colours
// Head space: the skull is centred at y 0.02, the face looks down +z, the eyes sit at y 0.017.
(function (SS) {
  'use strict';
  const K = SS.hairKit; if (!K) return;
  const { geo, mergeParts, P, HAIR, cap, tube } = Object.assign({ mergeParts: SS.mergeParts }, K), PI = Math.PI, V3 = THREE.Vector3;
  const G = (x, y, cx, cy, rx, ry = rx) => Math.exp(-((x - cx) * (x - cx)) / (rx * rx) - ((y - cy) * (y - cy)) / (ry * ry)), sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // low: how far the chin is below the middle; taper: how much the jaw narrows; fwd: the chin comes forward; nose, lips, cheeks, jaw: how much of each
  const F = {
    h: { low: 0.109, taper: 0.27, fwd: 0.013, nose: 0.0115, nw: 0.0088, lips: 0.0024, cheek: 0.002, sock: 0.0032, brow: 0.002, mouth: -0.0435 },
    f: { low: 0.102, taper: 0.31, fwd: 0.011, nose: 0.0084, nw: 0.0074, lips: 0.0032, cheek: 0.0034, sock: 0.0022, brow: 0.0004, mouth: -0.0405 },
    a: { low: 0.101, taper: 0.33, fwd: 0.01, nose: 0.007, nw: 0.006, lips: 0.0014, cheek: 0.003, sock: 0.0016, brow: 0, mouth: -0.0415 },
  };
  const wide = (f, uy) => { if (uy >= 0) return 0.097; const t = -uy; return 0.097 * (1 + 0.035 * Math.sin(Math.min(1, t / 0.55) * PI) - f.taper * Math.pow(sm(0.18, 1.08, t), 1.25)); };
  const relief = (f, x, y) => {
    const a = Math.abs(x), ty = y + 0.0125, ramp = sm(0.034, -0.012, y) * sm(-0.027, -0.015, y);
    return f.nose * (0.52 * ramp * Math.exp(-(x * x) / (f.nw * f.nw * 0.8)) + 0.62 * Math.exp(-(x * x) / (f.nw * f.nw * 1.25) - (ty * ty) / 0.00007)) + f.nose * 0.17 * G(a, y, f.nw * 1.15, -0.0165, 0.0042, 0.0042)
      + f.lips * (G(x, y, 0, f.mouth + 0.0035, 0.0125, 0.0042) + 1.1 * G(x, y, 0, f.mouth - 0.0055, 0.0105, 0.0046)) - 0.0012 * G(x, y, 0, f.mouth - 0.0135, 0.014, 0.0045) - 0.0008 * G(x, y, 0, f.mouth + 0.0125, 0.0035, 0.005)
      + f.cheek * G(a, y, 0.047, -0.021, 0.022, 0.019) - f.sock * G(a, y, 0.036, 0.016, 0.021, 0.015) + f.brow * G(a, y, 0.034, 0.046, 0.026, 0.008) + 0.0035 * G(x, y, 0, 0.02 - f.low + 0.022, 0.017, 0.012);
  };
  // the front of the face at (x, y): what the patches lie on
  const surf = (k, x, y) => { const f = F[k], uy = Math.max(-0.999, (y - 0.02) / (y < 0.02 ? f.low : 0.119)), ux = x / wide(f, uy), c = Math.max(0, 1 - ux * ux - uy * uy); return Math.sqrt(c) * 0.108 + (uy < 0 ? f.fwd * uy * uy : 0) + relief(f, x, y) * sm(0, 0.35, Math.sqrt(c)); };

  const skull = (k) => geo('livSkull' + k, () => {
    const f = F[k], NU = 76, NV = 58, pos = [], uv = [], idx = [];
    for (let j = 0; j <= NV; j++) {
      let t = j / NV; t = t - 0.1 * Math.sin((t - 0.53) * 2 * PI) / PI * 1; t = j === 0 ? 0 : j === NV ? 1 : t; const th = Math.min(1, Math.max(0, t)) * PI, uy = Math.cos(th), sr = Math.sin(th); // more rows across the face
      for (let i = 0; i <= NU; i++) {
        const w = (i / NU) * 2 * PI - PI, ph = w - 0.62 * Math.sin(w), ux = Math.sin(ph) * sr, uz = Math.cos(ph) * sr, x = ux * wide(f, uy), y = 0.02 + uy * (uy < 0 ? f.low : 0.119);
        let z = uz * 0.108 + (uy < 0 ? f.fwd * uy * uy : 0); if (uz > 0) z += relief(f, x, y) * sm(0, 0.35, uz); pos.push(x, y, z); uv.push(i / NU, 1 - j / NV);
      }
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; if (j) idx.push(a, b, a + 1); if (j < NV - 1) idx.push(a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; for (let j = 0; j <= NV; j++) { const a = j * (NU + 1), b = a + NU, v = new V3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } // (no seam at the back)
    return g;
  });
  // the head in one skin, with the ears, and its colour: warm cheeks, nose and lips, soft shade under the brow, the nose, the lip and the jaw
  const head = (k) => geo('livHead' + k, () => {
    const ear = geo('livEar', () => { const g = new THREE.SphereGeometry(1, 14, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(y, z); p.setXYZ(i, x * 0.008 - (r < 0.62 && x > 0 ? 0.004 * (1 - r / 0.62) : 0), y * 0.0265 * (y < 0 ? 0.92 : 1), z * 0.0165 * (y < 0 ? 0.76 + 0.24 * (1 + y) : 1)); } g.computeVertexNormals(); return g; });
    const g = mergeParts('livHeadM' + k, () => [P(skull(k)), P(ear, 0.0975, 0.006, -0.006, 0, 0.42, -0.1), P(ear, -0.0975, 0.006, -0.006, 0, PI - 0.42, 0.1)]), p = g.attributes.position, f = F[k], col = new Float32Array(p.count * 3), blush = k === 'h' ? 0.32 : 0.62;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(x), fr = sm(0.02, 0.07, z);
      const warm = fr * blush * (0.2 * G(a, y, 0.054, -0.02, 0.02, 0.016) + 0.13 * G(x, y, 0, -0.013, 0.012, 0.01) + 0.07 * G(x, y, 0, 0.02 - f.low + 0.014, 0.018, 0.012)) + (z < 0.02 && a > 0.09 ? 0.1 : 0), sh = fr * (0.13 * G(a, y, 0.034, 0.03, 0.022, 0.009) + 0.08 * G(x, y, 0, -0.0235, 0.0095, 0.0036) + 0.12 * G(x, y, 0, f.mouth - 0.0135, 0.012, 0.004) + 0.08 * G(a, y, 0.013, 0.006, 0.006, 0.02)) + 0.26 * sm(0.05 - f.low, 0.021 - f.low, y);
      col[i * 3] = 1 - sh * 0.8; col[i * 3 + 1] = Math.max(0.3, 1 - warm - sh); col[i * 3 + 2] = Math.max(0.3, 1 - warm * 0.85 - sh);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
  });

  // a patch on the face, w by h round (cx, cy); a pair of them shares one picture (the left half is the face's right side)
  const patch = (key, k, cx, cy, w, h, lift, pair, nx = 14, ny = 12) => geo('livP' + key + k, () => {
    const pos = [], uv = [], idx = [], nor = [], e = 0.0015;
    for (const s of pair ? [-1, 1] : [0]) { const b = pos.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, x = s * cx + (u - 0.5) * w, y = cy + (0.5 - v) * h, z = surf(k, x, y), n = new V3(-(surf(k, x + e, y) - surf(k, x - e, y)) / (2 * e), -(surf(k, x, y + e) - surf(k, x, y - e)) / (2 * e), 1).normalize(); pos.push(x + n.x * lift, y + n.y * lift, z + n.z * lift); nor.push(n.x, n.y, n.z); uv.push(pair ? (u + (s > 0 ? 1 : 0)) / 2 : u, 1 - v); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  });

  // ---------------- painting ----------------
  const hex = (c, l = 0, s = 1) => { const q = new THREE.Color(c), h = {}; q.getHSL(h); q.setHSL(h.h, Math.min(1, h.s * s), Math.min(0.97, Math.max(0.02, h.l + l))); return '#' + q.getHexString(); };
  const painted = (w, h, draw) => { const t = new THREE.CanvasTexture(SS.canvas(w, h, draw)); t.anisotropy = 8; return t; };
  // the eye's shape in a 256 square, out: which way the outer corner is
  const EY = { h: { w: 66, up: 44, dn: 31, iw: 36, ih: 39, lash: 8 }, f: { w: 73, up: 57, dn: 36, iw: 43, ih: 50, lash: 12 }, a: { w: 78, up: 74, dn: 44, iw: 50, ih: 64, lash: 14 } };
  function eye(x, k, out, iris, shut, ink) {
    const e = ink ? Object.assign({}, EY[k], { lash: EY[k].lash + 5 }) : EY[k], ix = -out * e.w, ox = out * e.w * 0.98, iy = 9, oy = k === 'h' ? 0 : -7, up = () => x.bezierCurveTo(ix + out * e.w * 0.36, -e.up * 1.22, ox - out * e.w * 0.42, -e.up * 1.3, ox, oy), dn = () => x.bezierCurveTo(ox - out * e.w * 0.3, e.dn * 1.28, ix + out * e.w * 0.5, e.dn * 1.36, ix, iy);
    x.lineCap = 'round'; x.lineJoin = 'round';
    if (shut) { x.strokeStyle = '#1a0e0e'; x.lineWidth = e.lash * 0.95; x.beginPath(); x.moveTo(ix, iy + 6); x.bezierCurveTo(ix + out * e.w * 0.5, e.dn * 1.15, ox - out * e.w * 0.45, e.dn * 1.15, ox, oy + 10); x.stroke(); if (k !== 'h') for (let i = 0; i < 3; i++) { x.lineWidth = 5 - i; const t = 0.62 + i * 0.17, a = ix + (ox - ix) * t, b = e.dn * (0.88 - i * 0.24); x.beginPath(); x.moveTo(a, b); x.lineTo(a + out * (9 + i * 4), b + 12); x.stroke(); } return; }
    if (ink) for (const [r, a] of [[1.5, 0.5], [1.12, 0.6]]) { const g = x.createRadialGradient(out * 8, -6, 20, out * 8, -6, e.w * r); g.addColorStop(0, `rgba(14,8,14,${a})`); g.addColorStop(0.55, `rgba(16,8,14,${a * 0.7})`); g.addColorStop(1, 'rgba(20,8,14,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); } // smudged liner all round
    // eyeshadow: only a breath of it
    { const g = x.createRadialGradient(0, -e.up * 0.3, 10, 0, -e.up * 0.3, e.w * 1.25); g.addColorStop(0, k === 'h' ? 'rgba(90,46,36,0.2)' : 'rgba(150,62,66,0.3)'); g.addColorStop(1, 'rgba(140,60,60,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); }
    x.save(); x.beginPath(); x.moveTo(ix, iy); up(); dn(); x.closePath(); x.fillStyle = '#f7f1ee'; x.fill(); x.clip();
    { const g = x.createLinearGradient(0, -e.up, 0, e.dn); g.addColorStop(0, 'rgba(70,50,70,0.62)'); g.addColorStop(0.42, 'rgba(120,96,110,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); }
    x.fillStyle = 'rgba(214,120,112,0.75)'; x.beginPath(); x.arc(ix, iy, 9, 0, 7); x.fill(); // the inner corner
    const cx = -out * 3, cy = k === 'h' ? -5 : -7; // the iris: dark at the top, lit from below
    x.fillStyle = hex(iris, -0.3); x.beginPath(); x.ellipse(cx, cy, e.iw, e.ih, 0, 0, 7); x.fill();
    { const g = x.createLinearGradient(0, cy - e.ih, 0, cy + e.ih); g.addColorStop(0, hex(iris, -0.24)); g.addColorStop(0.45, hex(iris, 0.02, 1.15)); g.addColorStop(1, hex(iris, 0.24, 1.2)); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, e.iw - 4.5, e.ih - 4.5, 0, 0, 7); x.fill(); }
    x.save(); x.beginPath(); x.ellipse(cx, cy, e.iw - 5, e.ih - 5, 0, 0, 7); x.clip(); for (let i = 0; i < 34; i++) { const a = (i / 34) * PI * 2; x.strokeStyle = i % 2 ? hex(iris, 0.3).replace('#', '#') + '55' : hex(iris, -0.2) + '55'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * e.iw * 0.45, cy + Math.sin(a) * e.ih * 0.45); x.lineTo(cx + Math.cos(a) * e.iw, cy + Math.sin(a) * e.ih); x.stroke(); } { const g = x.createRadialGradient(cx, cy + e.ih * 0.72, 2, cx, cy + e.ih * 0.72, e.iw * 0.8); g.addColorStop(0, hex(iris, 0.36) + 'c0'); g.addColorStop(1, hex(iris, 0.3) + '00'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); } x.restore();
    x.fillStyle = '#080506'; x.beginPath(); x.ellipse(cx, cy, e.iw * 0.45, e.ih * 0.47, 0, 0, 7); x.fill();
    { const g = x.createLinearGradient(0, -e.up, 0, -e.up + 38); g.addColorStop(0, 'rgba(20,8,14,0.75)'); g.addColorStop(1, 'rgba(20,8,14,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); } // the lid's shadow
    x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(cx - e.iw * 0.36, cy - e.ih * 0.36, e.iw * 0.27, e.ih * 0.25, -0.3, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.85)'; x.beginPath(); x.arc(cx + e.iw * 0.38, cy + e.ih * 0.4, e.iw * 0.12, 0, 7); x.fill();
    x.restore();
    // the lashes: thin at the nose, thick at the outer corner, with a flick for the girls
    x.fillStyle = '#160b0c'; x.beginPath(); x.moveTo(ix - out * 2, iy + 2); up(); if (k !== 'h') x.quadraticCurveTo(ox + out * 9, oy - 3, ox + out * (k === 'a' ? 17 : 20), oy - 17); else x.lineTo(ox + out * 5, oy - 2);
    { const q = e.lash; x.quadraticCurveTo(ox + out * 6, oy - 10 - q, ox - out * 5, oy - 16 - q); x.bezierCurveTo(ox - out * e.w * 0.42, -e.up * 1.16 - q * 1.05, ix + out * e.w * 0.4, -e.up * 1.08 - q * 0.75, ix - out * 2, iy + 2); } x.closePath(); x.fill();
    if (k !== 'h') for (const [t, l, w] of [[0.8, 15, 6], [0.62, 12, 5]]) { const a = ix + (ox - ix) * t, b = -e.up * (t > 0.7 ? 0.86 : 1.06) - 3; x.strokeStyle = '#160b0c'; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + out * 7, b - 4, a + out * 13, b - l); x.stroke(); }
    x.strokeStyle = ink ? '#0c0709' : k === 'h' ? 'rgba(70,34,26,0.5)' : 'rgba(92,38,34,0.6)'; x.lineWidth = ink ? 6 : 3; x.beginPath(); x.moveTo(ox, oy); x.bezierCurveTo(ox - out * e.w * 0.3, e.dn * 1.28, ix + out * e.w * 0.5, e.dn * 1.36, ix + out * 16, iy + 9); x.stroke();
    x.strokeStyle = 'rgba(84,38,30,0.55)'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(ix + out * 15, -e.up * 0.72); x.bezierCurveTo(ix + out * e.w * 0.55, -e.up * 1.34 - 13, ox - out * e.w * 0.4, -e.up * 1.36 - 14, ox + out * 3, oy - 25); x.stroke(); // the fold of the lid
  }
  const MT = {}, mat = (key, tex, o) => MT[key] || (MT[key] = (() => { const map = tex(); return new THREE.MeshStandardMaterial(Object.assign({ map, transparent: true, depthWrite: false, roughness: 0.4, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o && o(map))); })());
  const glow = (n) => (map) => ({ emissive: 0xffffff, emissiveMap: map, emissiveIntensity: n, roughness: 0.22 });
  const eyes = (k, iris, shut, ink) => mat(`e${k}${iris}${shut ? 's' : ''}${ink ? 'i' : ''}`, () => painted(512, 256, (x) => { for (const s of [-1, 1]) { x.save(); x.beginPath(); x.rect(s < 0 ? 0 : 256, 0, 256, 256); x.clip(); x.translate(s < 0 ? 128 : 384, 142); eye(x, k, s, iris, shut, ink); x.restore(); } }), glow(k === 'a' ? 0.3 : 0.16));
  const brows = (k, col) => mat(`b${k}${col}`, () => painted(512, 128, (x) => { const c = hex(col, new THREE.Color(col).getHSL({}).l > 0.5 ? -0.2 : -0.03); for (const s of [-1, 1]) { x.save(); x.translate(s < 0 ? 128 : 384, 64); x.fillStyle = c; x.globalAlpha = 0.94; const T = k === 'h' ? 13 : k === 'f' ? 8 : 6.5, W = k === 'h' ? 88 : 84; x.beginPath(); x.moveTo(-s * W, 14); x.bezierCurveTo(-s * W * 0.3, -T - 8, s * W * 0.35, -T - 18, s * W, 8); x.bezierCurveTo(s * W * 0.4, -10, -s * W * 0.2, T - 1, -s * W, 14 + T * 1.25); x.closePath(); x.fill(); x.globalAlpha = 0.35; x.strokeStyle = hex(col, -0.14); x.lineWidth = 1.6; for (let i = 0; i < 26; i++) { const t = i / 26, a = -s * W + s * W * 2 * t, b = 15 + T * 0.6 - Math.sin(t * PI * 0.94) * (22 + T * 0.4); x.beginPath(); x.moveTo(a, b + T * 0.4); x.lineTo(a + s * 9, b - T * 0.55); x.stroke(); } x.restore(); } }), () => ({ roughness: 0.85 }));
  const mouth = (k, col, paint) => mat(`m${k}${col}${paint ? 'p' : ''}`, () => painted(256, 128, (x) => {
    x.translate(128, 60); x.lineCap = 'round'; const f = k === 'f' || paint, W = f ? 62 : k === 'h' ? 66 : 40, c = !paint && new THREE.Color(col).getHSL({}).l < 0.16 ? 0xb0504c : col;
    if (k !== 'a' || paint) { x.fillStyle = hex(c, f ? 0 : 0.05, f ? 1.05 : 0.75); x.globalAlpha = paint ? 1 : f ? 0.92 : 0.5; x.filter = 'blur(1.6px)';
      x.beginPath(); x.moveTo(-W, -3); x.bezierCurveTo(-W * 0.6, -12, -20, f ? -25 : -17, -9, f ? -23 : -16); x.quadraticCurveTo(0, f ? -16 : -11, 9, f ? -23 : -16); x.bezierCurveTo(20, f ? -25 : -17, W * 0.6, -12, W, -3); x.quadraticCurveTo(0, 13, -W, -3); x.fill(); // upper lip
      x.fillStyle = hex(c, f ? 0.07 : 0.09, f ? 1.05 : 0.75); x.beginPath(); x.moveTo(-W * 0.86, 0); x.bezierCurveTo(-W * 0.5, f ? 35 : 25, W * 0.5, f ? 35 : 25, W * 0.86, 0); x.quadraticCurveTo(0, 12, -W * 0.86, 0); x.fill();
      if (f) { x.fillStyle = paint ? 'rgba(255,225,232,0.32)' : 'rgba(255,240,236,0.5)'; x.filter = 'blur(3px)'; x.beginPath(); x.ellipse(-5, 16, 19, 4, 0, 0, 7); x.fill(); } x.globalAlpha = 1; }
    x.filter = 'blur(0.7px)'; x.strokeStyle = 'rgba(66,20,20,0.92)'; x.lineWidth = f ? 4 : 5; x.beginPath(); x.moveTo(-W - 3, -10); x.quadraticCurveTo(-W * 0.72, 3, -W * 0.3, 4); x.quadraticCurveTo(0, k === 'a' ? 12 : 6, W * 0.3, 4); x.quadraticCurveTo(W * 0.72, 3, W + 3, -10); x.stroke(); // the corners turn up a little
    x.filter = 'none';
  }), () => ({ roughness: paint ? 0.2 : k === 'f' ? 0.3 : 0.6 }));

  // o: the materials buildHuman was given; only their colours are used
  const now = () => performance.now() / 1000;
  function add(hd, k, o) {
    const put = (g, mt, tag, order) => { const q = new THREE.Mesh(g, mt); q.userData[tag] = true; q.renderOrder = order || 0; hd.add(q); return q; }, iris = o.iris.color.getHex(), M = o.make || [], ink = M.includes('eyeliner'), lip = M.includes('bloodlips') ? 0x8a0410 : M.includes('darklips') ? (o.lips || 0x2a0a18) : 0;
    const E = put(patch('eye', k, 0.0374, 0.0145, k === 'h' ? 0.065 : 0.0705, k === 'h' ? 0.065 : 0.0705, 0.0007, true), eyes(k, iris, false, ink), 'eye'), A = E.material; let next = 0, seen = -9; put(patch('brow', k, k === 'h' ? 0.0375 : 0.038, k === 'h' ? 0.047 : 0.053, k === 'h' ? 0.05 : 0.046, k === 'h' ? 0.026 : 0.022, 0.0009, true), brows(k, o.hair.color.getHex()), 'brow'); put(patch('mouth', k, 0, F[k].mouth, k === 'a' ? 0.054 : 0.06, k === 'a' ? 0.027 : 0.03, 0.0007, false, 18, 12), mouth(k, lip || o.mouth.color.getHex(), !!lip), 'mouth'); E.userData.shutM = () => eyes(k, iris, true, ink);
    // a blink now and then. A picture taken once always has its eyes open
    E.onBeforeRender = () => { const t = now(); if (t - seen > 0.6 || t > next + 0.13) next = t + 1.6 + Math.random() * 3.8 * (Math.random() < 0.2 ? 0.1 : 1); seen = t; const m = t > next ? eyes(k, iris, true, ink) : A; if (E.material !== m && (E.material === A || m === A)) E.material = m; };
    return E;
  }
  SS.Face = { head, add, surf, F };

  // ---------------- hair that sits on these heads ----------------
  const D = (x, y, z) => new V3(x, y, z).normalize(), at = (d, m) => [d.x * 0.097 * m, 0.02 + d.y * 0.119 * m, d.z * 0.108 * m];
  // a lock lying on the scalp from one direction to another, lifted in the middle, ending in a point
  // (flat: wide across the scalp, thin off it, its strands running along it)
  const lock = (key, a, b, r, m0 = 1.06, m1 = 1.17, m2 = 1.1, bend = 0) => P(geo('livL' + key, () => {
    const N = 11, M = 8, C = [], pos = [], uv = [], idx = [], T = new V3(), O = new V3(), B = new V3(); for (let i = 0; i <= N; i++) { const t = i / N, d = a.clone().lerp(b, t); d.x += Math.sin(t * PI) * bend; d.normalize(); C.push(new V3(...at(d, t < 0.5 ? m0 + (m1 - m0) * Math.sin(t * PI) : m2 + (m1 - m2) * Math.sin(t * PI)))); }
    for (let i = 0; i <= N; i++) { const t = i / N, c = C[i], w = r * (t < 0.55 ? 0.72 + 0.28 * sm(0, 0.55, t) : Math.pow(Math.max(0, 1 - (t - 0.55) / 0.45), 0.72)), h = 0.0062 * Math.min(1, w / r + 0.1); T.subVectors(C[Math.min(N, i + 1)], C[Math.max(0, i - 1)]).normalize(); O.set(c.x / 0.0094, (c.y - 0.02) / 0.0142, c.z / 0.0117).normalize(); B.crossVectors(T, O).normalize(); O.crossVectors(B, T).normalize(); for (let j = 0; j <= M; j++) { const q = (j / M) * PI * 2, u = Math.cos(q) * w, v = Math.sin(q) * h - (u * u) * 4.2; pos.push(c.x + B.x * u + O.x * v, c.y + B.y * u + O.y * v, c.z + B.z * u + O.z * v); uv.push(0.13 + (j / M) * 0.3 + (key.length * 7 + a.x * 3) % 1, t * 0.9); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j, q = p + M + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }));
  // bangs: soft locks falling from the crown over the forehead, longer at the temples
  SS.softBangs = (n, len) => { const p = [], low = 0.088 - len * 0.98, N = n + 3; for (let i = 0; i < N; i++) { const t = (i / (N - 1)) * 2 - 1, lo = (low + 0.004 * ((i * 5) % 3) - Math.abs(t) * Math.abs(t) * 0.02 - 0.02) / 0.119, a = D(t * 0.4, 1, 0.16), b = D(t * 0.86, lo * 1.02, Math.sqrt(Math.max(0.1, 1 - t * t * 0.62))); p.push(lock(`bang${n}_${len}_${i}`, a, b, 0.0225, 1.05, 1.155, 1.13, (i % 2 ? 0.05 : -0.05))); } return p; };
  // a blunt fringe: the same locks, all cut at one height
  SS.softFringe = (low, tips, w) => { const p = [], N = Math.round(tips * 0.8), u = (low - 0.031) / 0.133, q = Math.sqrt(1 - u * u); for (let i = 0; i < N; i++) { const t = (i / (N - 1)) * 2 - 1, a = t * (w + 0.12); p.push(lock(`fr${low}_${N}_${w}_${i}`, D(t * 0.42, 1, 0.16), D(Math.sin(a) * q, u - ((i * 3) % 4) * 0.012, Math.cos(a) * q), 0.0215, 1.05, 1.165, 1.13, 0)); } return p; };
  // a fringe parted on one side and swept across the face. far: over one eye (emo), otherwise the eyes stay clear
  const SW = { far: [[0.66, 0.4, 0.75], [0.36, 0.45, 0.9], [0.08, 0.38, 1], [-0.17, 0.24, 1], [-0.4, 0.05, 1], [-0.62, -0.15, 0.86], [-0.8, -0.4, 0.68], [-0.95, -0.62, 0.42]], near: [[0.62, 0.44, 0.75], [0.34, 0.5, 0.9], [0.06, 0.48, 1], [-0.22, 0.42, 1], [-0.48, 0.34, 0.95], [-0.7, 0.18, 0.75], [-0.86, -0.06, 0.55], [-0.95, -0.35, 0.36]] };
  const sweepLock = (kind, i, lift = 0) => { const e = SW[kind][i], n = SW[kind].length - 1; return lock(`sw${kind}${i}_${lift}`, D(0.46 - i * 0.02, 1, 0.3 - (i / n) * 0.55), D(...e), 0.027, 1.07, 1.17 + (i % 2) * 0.012 + lift, 1.14 + lift, 0.1); };
  SS.swept = (kind) => [...SW[kind].map((e, i) => sweepLock(kind, i)), lock('swb1', D(0.42, 1, 0.12), D(0.95, 0.14, 0.45), 0.025, 1.06, 1.15, 1.12, 0.1), lock('swb2', D(0.42, 1, -0.05), D(1, -0.3, 0.2), 0.026, 1.06, 1.15, 1.12, 0.1)];
  // dyed strands, lying on top of the fringe
  SS.Face.streak = (bangs) => bangs ? mergeParts('livStreakB', () => [[-0.42, 0.052], [-0.27, 0.058]].map(([a, low], i) => { const u = (low - 0.034) / 0.133, q = Math.sqrt(1 - u * u); return lock('stb' + i, D(a * 0.6, 1, 0.2), D(Math.sin(a) * q, u, Math.cos(a) * q), 0.0125, 1.07, 1.2, 1.165, 0); })) : mergeParts('livStreakS', () => [sweepLock('far', 3, 0.03), sweepLock('far', 5, 0.03)]);
  // short hair, combed out from a whorl at the back of the crown: ends(a) is the hairline all the way round
  const crop = (key, m, o) => { const p = [], W = D(o.wx || 0.18, 1, -0.32); for (const [ring, n, r, m1] of o.rings) for (let i = 0; i < n; i++) { const a = ((i + (ring % 2) * 0.5) / n) * PI * 2, s = Math.sin(a + (o.swirl || 0)), c = Math.cos(a + (o.swirl || 0)), front = Math.max(0, c), y = (c > 0 ? o.back + (o.front - o.back) * sm(0, 0.8, c) : o.back + 0.15 * (1 + c)) + ring * 0.3 + ((i * 7) % 4) * 0.03, q = Math.sqrt(Math.max(0.05, 1 - Math.min(0.95, y) ** 2)); p.push(lock(`${key}${ring}_${i}`, D(W.x + s * 0.12, W.y, W.z + c * 0.12), D(s * q + front * (o.sweep || 0), y, c * q), r, 1.02, m1 + ((i * 5) % 3) * 0.012, m + ((i * 3) % 3) * 0.012, o.bend || 0)); } return p; };
  for (const k of ['short', 'undercut', 'slick', 'curly']) HAIR['z_' + k] = HAIR[k];
  HAIR.short = () => [cap(1.05, -0.78), ...crop('short', 1.075, { front: 0.27, back: 0.02, sweep: 0.36, swirl: 0.12, bend: 0.12, rings: [[0, 20, 0.024, 1.13], [1, 14, 0.026, 1.18], [2, 9, 0.026, 1.23]] })];
  HAIR.undercut = () => [cap(1.035, -0.85), ...crop('ucut', 1.12, { front: 0.4, back: 0.5, sweep: 0.55, swirl: 0.2, bend: 0.16, rings: [[0, 18, 0.022, 1.2], [1, 12, 0.024, 1.27]] })];
  HAIR.slick = () => { const p = [cap(1.055, -0.72)]; for (let i = 0; i < 13; i++) { const t = i / 6 - 1; p.push(lock('slk' + i, D(t * 0.82, 0.62 - t * t * 0.42, 0.72 - t * t * 0.42), D(t * 0.62, 0.05 - (i % 3) * 0.09, -1), 0.026, 1.06, 1.17 - Math.abs(t) * 0.05, 1.08, 0)); } return p; };
  HAIR.curly = () => { const p = [cap(1.1, -0.62)], n = 96; for (let i = 0; i < n; i++) { const a = i * 2.39996, e = 0.08 + Math.sqrt(i / n) * 1.5, d = D(Math.sin(a) * Math.sin(e), Math.cos(e) + 0.02, Math.cos(a) * Math.sin(e) - 0.3), m = 1.11 + ((i * 5) % 4) * 0.028, q = at(d, m), r = 0.019 + ((i * 7) % 5) * 0.0016; if (d.z > 0.45 && d.y < 0.5) continue; p.push(P(geo('livCurl', () => new THREE.TorusGeometry(0.52, 0.5, 8, 11)), q[0], q[1], q[2], d.y * -1.2 + i, i * 1.7, i * 0.9, r, r, r)); } return p; };
  K.forget('hair_short'); K.forget('hair_slick'); K.forget('hair_curly'); K.forget('hair_undercut');
})(window.SS);
