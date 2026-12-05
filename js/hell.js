// DEAD HOURS — Hellmouth: an original demonic outdoor map.
// Volcanic ash ground with glowing cracks, a river of lava under stone bridges, a ruined black temple with a
// horned idol and a ritual circle, impaled bodies, rune obelisks, bone piles, braziers, a blood-red sky with a
// blood moon and lightning, embers rising from the lava and ash falling. Also a gallows field of swinging gibbet cages,
// an ossuary walled with bones around a sacrificial altar, spiked barricades, a giant horned skull, a ribcage arched
// over the road, fire vents that erupt on a timer (the wall clock, so co-op players all see the same eruptions), a
// lava fall pouring out of the cliff, a cave that swallows the river, and a gate of horns beyond the temple.
(function (SS) {
  const V3 = THREE.Vector3, S = 2, WALL_H = 3.2, PI = Math.PI, rand = SS.rand, UP = new V3(0, 1, 0);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const surf = (kind, w, h, draw) => SS.surf(kind, w, h, draw, { sat: 0.9, grade: [1.02, 0.98, 0.96] }); // realistic, keeping hell's reds
  const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  const speck = (x, s, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const crack = (x, s, n, w0, w1, col, glow) => { // jagged random-walk cracks
    x.save(); if (glow) { x.shadowColor = glow; x.shadowBlur = 8; }
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let k = 0; k < n; k++) {
      let px = rand(0, s), py = rand(0, s), a = rand(0, PI * 2);
      x.strokeStyle = col(); x.lineWidth = rand(w0, w1); x.beginPath(); x.moveTo(px, py);
      for (let i = 0; i < 12; i++) { a += rand(-0.8, 0.8); px += Math.cos(a) * rand(5, 15); py += Math.sin(a) * rand(5, 15); x.lineTo(px, py); }
      x.stroke();
    }
    x.restore();
  };
  function glyph(x, cx, cy, r) { // an invented rune: a few strokes and sometimes a ring
    x.beginPath(); const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) { const a = rand(0, PI * 2), b = a + rand(1.5, 3); x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.lineTo(cx + Math.cos(b) * r * rand(0.3, 1), cy + Math.sin(b) * r * rand(0.3, 1)); }
    if (Math.random() < 0.5) { x.moveTo(cx + r * 0.45, cy); x.arc(cx, cy, r * 0.45, 0, PI * 2); }
    x.stroke();
  }
  // ---------- textures ----------
  const ashTex = () => surf('ground', 256, 256, (x, s) => {
    x.fillStyle = '#2a1c18'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 50; i++) blot(x, rand(0, s), rand(0, s), rand(10, 50), pick(['20,12,10', '60,30,20', '45,20,16', '10,6,6']), rand(0.25, 0.6));
    speck(x, s, 6000, 0.22, 0.3);
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(190,180,170,${rand(0.05, 0.22)})`; x.fillRect(rand(0, s), rand(0, s), 1, 1); }
    crack(x, s, 10, 0.8, 1.6, () => 'rgba(10,4,4,0.8)');
  });
  const glowCrackTex = (n = 7) => SS.tex(256, 256, (x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); crack(x, s, n, 1, 2.6, () => `rgba(255,${rand(70, 150) | 0},20,1)`, 'rgba(255,60,0,1)'); });
  const obsidianTex = () => surf('stone', 128, 128, (x, s) => {
    x.fillStyle = '#080505'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = pick(['#1a1312', '#130e0e', '#1d1514', '#171111']); x.fillRect((i * s) / 2 + 2, (j * s) / 2 + 2, s / 2 - 4, s / 2 - 4); }
    speck(x, s, 900, 0.15, 0.4);
    crack(x, s, 3, 0.6, 1.2, () => 'rgba(150,24,10,0.7)');
    const g = x.createLinearGradient(0, 0, s, s); g.addColorStop(0, 'rgba(120,80,140,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s);
  });
  const lavaTex = () => SS.tex(256, 256, (x, s) => {
    x.fillStyle = '#ff6a0a'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) blot(x, rand(0, s), rand(0, s), rand(10, 40), pick(['255,200,40', '255,150,20', '255,90,0']), rand(0.4, 0.8));
    for (let i = 0; i < 30; i++) { // dark cooling crust plates
      x.fillStyle = `rgba(${rand(40, 80) | 0},${rand(8, 20) | 0},6,${rand(0.55, 0.85)})`; x.beginPath();
      const cx = rand(0, s), cy = rand(0, s), r = rand(8, 22);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2, rr = r * rand(0.6, 1); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      x.fill();
    }
    crack(x, s, 14, 1, 2.5, () => 'rgba(255,240,150,0.9)', 'rgba(255,200,60,1)');
  });
  const basaltTex = () => surf('stone', 128, 128, (x, s) => {
    x.fillStyle = '#0c0808'; x.fillRect(0, 0, s, s);
    const n = 4, h = s / n;
    for (let r = 0; r < n; r++) { const off = r % 2 ? s / 4 : 0; for (let c = -1; c < 3; c++) { x.fillStyle = pick(['#241c1a', '#1a1414', '#2a201d', '#181212']); x.fillRect((c * s) / 2 + off + 2, r * h + 2, s / 2 - 4, h - 4); } }
    speck(x, s, 1600, 0.2, 0.35);
    for (let i = 0; i < 6; i++) blot(x, rand(0, s), rand(0, s), rand(6, 20), '70,0,0', 0.35); // old blood
  });
  const runeTex = (w = 128, h = 128, cols = 3, rowsN = 2) => SS.tex(w, h, (x) => { // emissive map: carved glyphs that glow
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ff3a10'; x.shadowColor = '#ff2000'; x.shadowBlur = 6; x.lineWidth = 2.2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) glyph(x, ((i + 0.5) * w) / cols + rand(-3, 3), ((j + 0.5) * h) / rowsN + rand(-4, 4), Math.min(w / cols, h / rowsN) * 0.28);
  });
  const sigilTex = () => SS.tex(512, 512, (x, s) => { // the ritual circle: rings, a seven-pointed star, runes
    x.clearRect(0, 0, s, s); const c = s / 2;
    x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 10;
    x.lineWidth = 7; x.beginPath(); x.arc(c, c, s * 0.46, 0, PI * 2); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.arc(c, c, s * 0.39, 0, PI * 2); x.stroke();
    x.beginPath(); x.arc(c, c, s * 0.14, 0, PI * 2); x.stroke();
    x.lineWidth = 4; x.beginPath();
    for (let i = 0; i <= 7; i++) { const a = -PI / 2 + (i * 3 * PI * 2) / 7, px = c + Math.cos(a) * s * 0.39, py = c + Math.sin(a) * s * 0.39; if (i) x.lineTo(px, py); else x.moveTo(px, py); }
    x.stroke();
    x.lineWidth = 2.5; for (let i = 0; i < 21; i++) { const a = (i / 21) * PI * 2; glyph(x, c + Math.cos(a) * s * 0.425, c + Math.sin(a) * s * 0.425, 9); }
  });
  const dotTex = (rgb) => SS.tex(32, 32, (x, s) => blot(x, s / 2, s / 2, s / 2, rgb, 1));
  const boneWallTex = () => surf('stone', 256, 256, (x, s) => { // an ossuary wall: rows of long-bone ends stacked between bands of skulls (tiles both ways)
    x.fillStyle = '#0d0907'; x.fillRect(0, 0, s, s);
    const tone = () => pick(['#cbbd9c', '#bfb08e', '#d4c7a6', '#b3a382', '#c6b48f', '#a89676']);
    const knob = (cx, cy, r, c) => { // the end of a long bone: two rounded knuckles (drawn three times so it wraps)
      for (const ox of [-s, 0, s]) for (const dx of [-r * 0.42, r * 0.42]) {
        const px = cx + ox + dx, g = x.createRadialGradient(px - r * 0.18, cy - r * 0.22, r * 0.08, px, cy, r * 0.7);
        g.addColorStop(0, '#e8dec6'); g.addColorStop(0.45, c); g.addColorStop(1, '#2a1e14');
        x.fillStyle = g; x.beginPath(); x.ellipse(px, cy, r * 0.6, r * 0.68, 0, 0, PI * 2); x.fill();
      }
    };
    const skull = (cx, cy, w, c) => {
      const h = w * 1.12, g = x.createRadialGradient(cx - w * 0.15, cy - h * 0.25, w * 0.05, cx, cy, w * 0.62);
      g.addColorStop(0, '#ebe2ca'); g.addColorStop(0.55, c); g.addColorStop(1, '#33261a');
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy - h * 0.08, w * 0.5, h * 0.44, 0, 0, PI * 2); x.fill(); // the cranium
      x.beginPath(); x.ellipse(cx, cy + h * 0.24, w * 0.31, h * 0.22, 0, 0, PI * 2); x.fill();                     // the jaw
      x.fillStyle = '#0a0604';
      for (const k of [-1, 1]) { x.beginPath(); x.ellipse(cx + k * w * 0.2, cy + h * 0.02, w * 0.14, h * 0.12, k * 0.3, 0, PI * 2); x.fill(); } // eye sockets
      x.beginPath(); x.moveTo(cx, cy + h * 0.1); x.lineTo(cx - w * 0.07, cy + h * 0.21); x.lineTo(cx + w * 0.07, cy + h * 0.21); x.fill(); // the nose
      x.fillRect(cx - w * 0.19, cy + h * 0.29, w * 0.38, h * 0.045);                                             // between the teeth
      for (let i = -3; i <= 3; i++) x.fillRect(cx + i * w * 0.055 - 0.35, cy + h * 0.25, 0.7, h * 0.13);
    };
    for (const y0 of [0, 128]) { // two identical 128 px bands, so it also tiles vertically
      for (let row = 0; row < 5; row++) for (let i = 0; i < 16; i++) knob(i * 16 + (row % 2) * 8 + rand(-1.5, 1.5), y0 + 8 + row * 14 + rand(-1, 1), rand(7, 8.2), tone());
      for (let i = 0; i < 8; i++) skull(i * 32 + 16 + rand(-1.5, 1.5), y0 + 90 + rand(-1.5, 1.5), rand(23, 26), tone());
      for (let i = 0; i < 16; i++) knob(i * 16 + 4 + rand(-1.5, 1.5), y0 + 110 + rand(-1, 1), rand(6.5, 7.2), tone());
      for (let i = 0; i < 16; i++) knob(i * 16 + 12 + rand(-1.5, 1.5), y0 + 122 + rand(-0.5, 0.5), rand(6, 6.5), tone());
    }
    for (let i = 0; i < 16; i++) blot(x, rand(0, s), rand(0, s), rand(10, 40), pick(['20,12,8', '60,10,4', '0,0,0']), rand(0.15, 0.4)); // grime, old blood
    speck(x, s, 1500, 0.15, 0.4);
  });
  const boneTex = () => surf('stone', 128, 128, (x, s) => { // weathered bone, for the giant skull and the ribs
    x.fillStyle = '#c4b594'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 34; i++) blot(x, rand(0, s), rand(0, s), rand(6, 30), pick(['232,222,198', '150,130,100', '118,98,70', '84,60,40']), rand(0.15, 0.4));
    speck(x, s, 1400, 0.12, 0.4);
    crack(x, s, 6, 0.5, 1.3, () => 'rgba(40,26,16,0.75)');
    for (let i = 0; i < 4; i++) blot(x, rand(0, s), rand(0, s), rand(8, 22), '70,10,4', 0.35);
  });
  const skullAtlas = () => SS.tex(64, 32, (x) => { // left half bone, right half the dark inside of a skull (sockets, nose, between the teeth)
    x.fillStyle = '#d6cbae'; x.fillRect(0, 0, 32, 32);
    x.save(); x.beginPath(); x.rect(0, 0, 32, 32); x.clip();
    for (let i = 0; i < 12; i++) blot(x, rand(0, 32), rand(0, 32), rand(3, 9), pick(['238,230,206', '162,142,110', '122,98,68']), rand(0.2, 0.45));
    x.restore();
    x.fillStyle = '#0b0604'; x.fillRect(32, 0, 32, 32);
  });
  const fallTex = () => SS.tex(128, 256, (x, w, h) => { // lava pouring down: long streaks of bright melt and dark crust, tiling top to bottom
    x.fillStyle = '#ff7410'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) {
      const cx = rand(0, w), len = rand(30, 150), cy = rand(0, h), wd = rand(1.5, 6), col = pick(['255,214,90', '255,170,40', '255,236,160', '150,30,4', '90,16,2', '200,60,6']), al = rand(0.4, 0.85);
      for (const oy of [-h, 0, h]) for (const ox of [-w, 0, w]) {
        const g = x.createLinearGradient(0, cy + oy - len / 2, 0, cy + oy + len / 2); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = g; x.fillRect(cx + ox - wd / 2, cy + oy - len / 2, wd, len);
      }
    }
  });
  const cliffTex = () => surf('stone', 128, 128, (x, s) => { // raw volcanic rock: dark, layered, cracked
    x.fillStyle = '#1e1614'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) blot(x, rand(0, s), rand(0, s), rand(6, 26), pick(['40,30,28', '12,8,8', '58,40,34', '28,20,18']), rand(0.3, 0.6));
    for (let i = 0; i < 7; i++) { x.fillStyle = `rgba(0,0,0,${rand(0.2, 0.45)})`; x.fillRect(0, rand(0, s), s, rand(1, 3)); } // strata
    speck(x, s, 2200, 0.2, 0.35);
    crack(x, s, 8, 0.8, 1.8, () => 'rgba(6,3,3,0.9)');
  });
  const flameTex = () => SS.tex(64, 64, (x, s) => { // tongues of flame for the fire vents (it tiles, so it can scroll up)
    x.fillStyle = '#000'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 46; i++) {
      const cx = rand(0, s), cy = rand(0, s), w = rand(4, 10), h = rand(14, 34), col = pick(['255,196,70', '255,128,24', '255,84,12', '255,232,150']);
      for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
        x.save(); x.translate(cx + ox, cy + oy); x.scale(w / h, 1);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, h / 2); g.addColorStop(0, `rgba(${col},0.9)`); g.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = g; x.beginPath(); x.arc(0, 0, h / 2, 0, PI * 2); x.fill(); x.restore();
      }
    }
  });
  const vortexTex = () => SS.tex(256, 256, (x, s) => { // the gate: a slow spiral of fire around a black heart
    x.fillStyle = '#000'; x.fillRect(0, 0, s, s); const c = s / 2;
    for (let arm = 0; arm < 5; arm++) for (let t = 0; t < 1; t += 0.006) {
      const a = arm * ((PI * 2) / 5) + t * 7.5, r = (0.05 + t * 0.42) * s;
      blot(x, c + Math.cos(a) * r, c + Math.sin(a) * r, 3 + t * 15, t < 0.3 ? '255,196,120' : t < 0.62 ? '255,104,28' : '190,26,8', (1 - t) * 0.2 + 0.05);
    }
    const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.13, 'rgba(0,0,0,0)'); g.addColorStop(0.82, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
  });

  function box(parent, w, h, d, mat, x, y, z, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Mesh(SS.geo(`hb${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function limb(parent, r0, r1, len, from, dir, mat, seg = 6) { // a tapered cylinder from a point along a direction; returns its end
    const d = dir.clone().normalize();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, seg).translate(0, len / 2, 0), mat);
    m.position.copy(from); m.quaternion.setFromUnitVectors(UP, d); m.castShadow = true; parent.add(m);
    return from.clone().addScaledVector(d, len);
  }
  function horn(parent, from, dir, r, n, len, bend, mat, axis = new V3(1, 0, 0)) { // a curling horn made of tapering segments (curling around axis)
    let p = from.clone(); const d = dir.clone().normalize();
    for (let i = 0; i < n; i++) { const rr = r * (1 - i / n); p = limb(parent, rr, rr * 0.8, len, p, d, mat, 8); d.applyAxisAngle(axis, bend).normalize(); }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.25, len, 8).translate(0, len / 2, 0), mat); tip.position.copy(p); tip.quaternion.setFromUnitVectors(UP, d); parent.add(tip);
  }
  // a real skull, not an egg: cranium, brow, cheekbones, jaw and teeth, with the sockets and the nose mapped to the dark half of skullAtlas
  const skullG = () => SS.geo('hellSkull', () => {
    const pos = [], nor = [], uv = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const add = (g0, hole, x, y, z, sx, sy, sz) => {
      const g = g0.index ? g0.toNonIndexed() : g0; g.applyMatrix4(m.compose(new V3(x, y, z), q.setFromEuler(e.set(0, 0, 0)), new V3(sx, sy, sz)));
      const Pa = g.attributes.position.array, Na = g.attributes.normal.array, Ua = g.attributes.uv.array;
      for (let i = 0; i < Pa.length; i++) { pos.push(Pa[i] * 1.25); nor.push(Na[i]); }
      for (let i = 0; i < Ua.length; i += 2) uv.push((hole ? 0.6 : 0.05) + Ua[i] * 0.34, 0.08 + Ua[i + 1] * 0.84);
    };
    // low-poly on purpose: there are a couple of hundred of these on the map (about 350 triangles each)
    const ball = (w, h) => new THREE.SphereGeometry(1, w, h);
    add(ball(10, 7), false, 0, 0.03, -0.012, 0.068, 0.067, 0.088);       // cranium
    add(ball(7, 5), false, 0, -0.018, 0.046, 0.054, 0.052, 0.046);       // the face
    for (const s of [-1, 1]) {
      add(ball(5, 3), false, s * 0.024, 0.024, 0.074, 0.024, 0.01, 0.016);   // brow arches
      add(ball(6, 4), true, s * 0.024, 0.006, 0.08, 0.017, 0.015, 0.007);    // eye sockets
    }
    add(ball(4, 3), true, 0, -0.026, 0.09, 0.008, 0.012, 0.005);         // the nose
    add(new THREE.BoxGeometry(1, 1, 1), true, 0, -0.058, 0.075, 0.044, 0.008, 0.01); // the dark line of the teeth
    add(new THREE.TorusGeometry(1, 0.3, 3, 6, PI).rotateX(PI / 2), false, 0, -0.072, 0.034, 0.031, 0.03, 0.036); // the lower jaw, a U
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    out.computeBoundingSphere(); return out;
  });
  // a cliff face along the map edge (dir +1 faces +x, -1 faces -x): a bumpy grid that leans back, with a jagged skyline,
  // optionally an arched hole at the bottom (a cave mouth), and kept tall over [z0, z1] (where lava pours over it)
  function cliffFace(x0, zc, width, top, dir, hole, keep) {
    const nz = Math.round(width / 0.6), ny = 22, pos = [], uv = [], idx = [], sky = [];
    for (let i = 0; i <= nz; i++) {
      const t = i / nz, z = zc - width / 2 + t * width, edge = Math.min(1, Math.min(t, 1 - t) * 4);
      let h = top * (0.3 + 0.7 * edge) + Math.sin(i * 0.9) * 1.1 + Math.sin(i * 0.37 + 1) * 1.6 + rand(-0.4, 0.4);
      if (keep && z > keep[0] && z < keep[1]) h = Math.max(h, keep[2]);
      sky.push(h);
    }
    const n2 = (a, b) => Math.sin(a * 1.7 + b * 0.6) * 0.5 + Math.sin(a * 0.5 - b * 1.3) * 0.7 + Math.sin(a * 3.1 + b * 2.3) * 0.25;
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= ny; j++) {
      const z = zc - width / 2 + (i / nz) * width, y = -1 + (j / ny) * (sky[i] + 1), d = (n2(z * 0.35, y * 0.35) + 1.5) * 0.45 + rand(0, 0.08) + (keep && z > keep[0] && z < keep[1] ? 0.6 : 0);
      pos.push(x0 - dir * (Math.max(0, y) * 0.22 + d), y, z); uv.push(z / 5, y / 5);
    }
    for (let i = 0; i < nz; i++) for (let j = 0; j < ny; j++) {
      const a = i * (ny + 1) + j, b = a + ny + 1, c = a + 1, d = b + 1;
      if (hole) { const zm = zc - width / 2 + ((i + 0.5) / nz) * width, ym = -1 + ((j + 0.5) / ny) * (sky[i] + 1), u = (zm - zc) / hole.w; if (Math.abs(u) < 1 && ym < hole.h * Math.sqrt(1 - u * u)) continue; }
      if (dir > 0) idx.push(a, c, b, c, d, b); else idx.push(a, b, c, c, b, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const boulderG = () => SS.geo('hellBoulder', () => { // a lumpy boulder (the same lump for the same corner, so faces stay joined)
    const g = new THREE.IcosahedronGeometry(1, 1), Pa = g.attributes.position, v = new V3();
    for (let i = 0; i < Pa.count; i++) { v.fromBufferAttribute(Pa, i); const k = 1 + 0.2 * Math.sin(v.x * 5.1 + v.y * 2.3) * Math.cos(v.z * 4.2 - v.x * 1.7) + 0.08 * Math.sin(v.y * 9 + v.z * 7); Pa.setXYZ(i, v.x * k, v.y * k * 0.85, v.z * k); }
    g.computeVertexNormals(); return g;
  });
  function taperTube(pts, r0, r1, segs = 20, radial = 6) { // a tube through points, tapering from r0 to r1 (ribs, spines)
    const curve = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curve, segs, 1, radial, false), Pa = g.attributes.position, c = new V3(), v = new V3();
    for (let i = 0; i <= segs; i++) {
      curve.getPointAt(i / segs, c); const r = r0 + (r1 - r0) * (i / segs);
      for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; v.fromBufferAttribute(Pa, k).sub(c).multiplyScalar(r).add(c); Pa.setXYZ(k, v.x, v.y, v.z); }
    }
    return g;
  }

  SS.hellKit = { box, limb, horn, skullG, skullAtlas, taperTube, boulderG, basaltTex, boneTex, dotTex, cliffTex }; // (Gehenna, in js/abyss.js, is built from the same parts)
  SS.buildHell = function (game) {
    const sc = game.scene, th = game.map.theme, cols = game.cols, rows = game.rows;
    const W = cols * S, D = rows * S, mobile = SS.mobile;
    const T = { update: () => {} };
    const root = new THREE.Group(); // static props: merged into a few big meshes at the end
    game.camera.far = 900; game.camera.updateProjectionMatrix();
    const tile = (c, r) => game.tile(c, r);
    const scan = (ch) => { const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (tile(c, r) === ch) out.push({ c, r }); return out; };
    const fire = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const flames = []; // small flames that flicker (candles)
    const gore = th.variant === 'gore', GT = SS.goreTex; // Gehenna, further down: meat for ash, blood for lava, flesh for stone, and the dark

    // ---------- ground: ash with glowing cracks, obsidian paths ----------
    const ash = gore ? GT.ground() : ashTex(), cracks = gore ? GT.veins() : glowCrackTex(); const rep = [(cols + 50) / 3, (rows + 50) / 3]; ash.repeat.set(...rep); cracks.repeat.set(...rep);
    const groundMat = std(0xffffff, ash, gore ? 0.55 : 0.95, { emissive: gore ? 0x9a0806 : 0xff5a1a, emissiveMap: cracks, emissiveIntensity: gore ? 0.45 : 0.9 }); // (Gehenna: veins under the meat, beating with the heart)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W + 100, D + 100), groundMat);
    ground.rotation.x = -PI / 2; ground.position.set(W / 2 - S / 2, 0, D / 2 - S / 2); ground.receiveShadow = true; sc.add(ground);
    const tilePlane = new THREE.PlaneGeometry(S, S).rotateX(-PI / 2), path = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if ('#hwnkB'.includes(tile(c, r))) continue;
      if (game.floorType(c, r) === '-') path.push(M4(c * S, 0.012, r * S, (Math.floor(Math.random() * 4) * PI) / 2));
    }
    game.instanced(tilePlane, std(0xffffff, obsidianTex(), 0.6, { metalness: 0.1 }), path, false);

    // ---------- the lava river (world-space UVs so every pool flows together) ----------
    const lt = gore ? GT.blood() : lavaTex(), lavaMat = gore ? std(0xffffff, lt, 0.1, { metalness: 0.25, emissive: 0x220000, emissiveIntensity: 1 }) : new THREE.MeshBasicMaterial({ map: lt }); // (blood does not glow: it is lit, and it shines)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!'wn'.includes(tile(c, r))) continue;
        let c1 = c; while (c1 + 1 < cols && 'wn'.includes(tile(c1 + 1, r))) c1++;
        const x0 = c * S - S / 2, x1 = c1 * S + S / 2, z0 = r * S - S / 2, z1 = r * S + S / 2;
        const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, 0.03, (z0 + z1) / 2);
        const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 7, -P.getZ(i) / 7);
        sc.add(new THREE.Mesh(g, lavaMat));
        c = c1;
      }
    }
    const lavaTiles = scan('w');
    const rockGeo = SS.geo('hellRock', () => new THREE.DodecahedronGeometry(1, 0));
    const rockMat = std(0x1c1412, null, 0.9), bankMat = gore ? std(0x1a0a08, null, 0.4) : std(0x1a1210, null, 0.9, { emissive: 0x4a0a00, emissiveIntensity: 0.7 });
    const bank = [];
    for (const t of lavaTiles) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if ('wn#'.includes(tile(t.c + dc, t.r + dr))) continue;
      for (let k = 0; k < 3; k++) {
        const along = rand(-0.9, 0.9), x = t.c * S + dc * (S / 2) + (dr ? along : 0), z = t.r * S + dr * (S / 2) + (dc ? along : 0);
        bank.push(M4(x, 0.02, z, rand(0, 6), rand(0.25, 0.45), rand(0.12, 0.25), rand(0.25, 0.45), rand(-0.3, 0.3), rand(-0.3, 0.3)));
      }
    }
    game.instanced(rockGeo, bankMat, bank, false);
    const lavaLights = [];
    if (lavaTiles.length) { // a few warm lights from the lava itself
      const sorted = lavaTiles.slice().sort((a, b) => a.c - b.c), n = mobile ? 1 : 3;
      for (let i = 0; i < n; i++) {
        const t = sorted[Math.floor(((i + 0.5) / n) * sorted.length)];
        const L = new THREE.PointLight(gore ? 0xa00c06 : 0xff5a14, 1.6, gore ? 12 : 15, 1.6); L.position.set(t.c * S, 0.9, t.r * S); sc.add(L); lavaLights.push(L);
      }
    }

    // ---------- stone bridges with skull posts ----------
    const stoneTex = basaltTex(), stone = std(0xffffff, stoneTex, 0.85), boneM = std(0xcfc3a5, null, 0.7), skullM = std(0xc8bca4, skullAtlas(), 0.75);
    for (const b of scan('n')) {
      const x = b.c * S, z = b.r * S;
      box(root, S + 0.04, 0.14, S + 0.02, stone, x, 0.02, z);
      for (const s of [-1, 1]) {
        if (tile(b.c + s, b.r) !== 'w') continue;
        box(root, 0.24, 0.5, S, stone, x + s * (S / 2 - 0.12), 0.32, z);
        if (tile(b.c, b.r - 1) !== 'n' || tile(b.c, b.r + 1) !== 'n') {
          const end = tile(b.c, b.r - 1) !== 'n' ? -1 : 1;
          box(root, 0.34, 0.9, 0.34, stone, x + s * (S / 2 - 0.12), 0.45, z + end * (S / 2 - 0.17));
          const sk = new THREE.Mesh(skullG(), skullM); sk.position.set(x + s * (S / 2 - 0.12), 1.04, z + end * (S / 2 - 0.17)); sk.scale.setScalar(1.3); sk.rotation.y = end > 0 ? 0 : PI; root.add(sk);
        }
      }
    }

    // ---------- the ruined black temple ----------
    const hTiles = scan('h'), wg = new THREE.BoxGeometry(S, WALL_H, S).translate(0, WALL_H / 2, 0);
    const plain = [], runed = [];
    for (const t of hTiles) (Math.random() < 0.3 ? runed : plain).push(M4(t.c * S, 0, t.r * S));
    const wallTex = basaltTex(); wallTex.repeat.set(1, 1.6);
    const runeWall = std(0x8a7c78, wallTex, 0.85, { emissive: 0xff3010, emissiveMap: runeTex(), emissiveIntensity: 1 });
    const fleshT = gore ? GT.fleshWall() : null, fleshWall = gore ? std(0xffffff, fleshT, 0.38, { emissive: 0xc0140a, emissiveMap: GT.wallVeins(), emissiveIntensity: 0.7 }) : null;
    if (fleshT) { fleshT.repeat.set(1, 1.6); fleshWall.bumpMap = fleshT; fleshWall.bumpScale = 0.025; } // (its own folds give it relief)
    if (gore) game.instanced(wg, fleshWall, plain.concat(runed)); // walls of living flesh, the veins glowing through
    else { game.instanced(wg, std(0x8a7c78, wallTex, 0.85), plain); game.instanced(wg, runeWall, runed); }
    const isH = (c, r) => tile(c, r) === 'h';
    for (const t of hTiles) {
      const x = t.c * S, z = t.r * S, horiz = isH(t.c - 1, t.r) || isH(t.c + 1, t.r), vert = isH(t.c, t.r - 1) || isH(t.c, t.r + 1);
      const end = !(isH(t.c - 1, t.r) && isH(t.c + 1, t.r)) && !(isH(t.c, t.r - 1) && isH(t.c, t.r + 1));
      if ((horiz && vert) || end) { // corners and broken ends: tall pillars with a horned skull on top
        const p = new THREE.Mesh(SS.geo('hPillar', () => new THREE.CylinderGeometry(0.58, 0.68, 4.6, 8).translate(0, 2.3, 0)), gore ? fleshWall : stone); p.position.set(x, 0, z); p.castShadow = true; root.add(p);
        box(root, 1.5, 0.3, 1.5, stone, x, 4.7, z, PI / 4);
        const sk = new THREE.Mesh(skullG(), skullM); sk.position.set(x, 5.1, z); sk.scale.setScalar(2.2); sk.rotation.y = rand(-0.35, 0.35); root.add(sk);
        for (const s of [-1, 1]) horn(root, new V3(x + s * 0.16, 5.15, z), new V3(s * 0.8, 0.6, -0.2), 0.07, 4, 0.18, 0.5, std(0x2a1a14, null, 0.5));
      } else if (Math.random() < 0.6) { // a broken course of blocks on top
        box(root, S * rand(0.4, 0.9), rand(0.3, 1.1), S * rand(0.5, 0.95), stone, x + rand(-0.3, 0.3), WALL_H + rand(0, 0.3), z + rand(-0.3, 0.3), rand(-0.12, 0.12));
      }
      if (Math.random() < 0.3) { const sp = new THREE.Mesh(SS.geo('hSpike', () => new THREE.ConeGeometry(0.12, 1.0, 6).translate(0, 0.5, 0)), stone); sp.position.set(x + rand(-0.6, 0.6), WALL_H, z + rand(-0.6, 0.6)); root.add(sp); }
    }

    // ---------- dead trees: black, twisted, clawing at the sky ----------
    const charred = std(0x140e0c, null, 0.95);
    function deadTree(x, z, sc0) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); g.scale.setScalar(sc0); root.add(g);
      let p = new V3(), d = new V3(rand(-0.15, 0.15), 1, rand(-0.15, 0.15)), r = 0.2; const tips = [];
      for (let i = 0; i < 3; i++) {
        p = limb(g, r, r * 0.75, rand(1.0, 1.4), p, d, charred); r *= 0.75;
        d = d.clone().add(new V3(rand(-0.45, 0.45), 0, rand(-0.45, 0.45))).normalize();
        if (i >= 1) tips.push([p.clone(), r]);
      }
      for (let k = 0; k < 5; k++) {
        const [bp, br] = pick(tips); let q = bp.clone(), rr = br * 0.85; const dir = new V3(rand(-1, 1), rand(0.2, 0.9), rand(-1, 1)).normalize();
        for (let j = 0; j < 3; j++) { q = limb(g, rr, rr * 0.6, rand(0.5, 0.9) * (1 - j * 0.2), q, dir, charred, 5); rr *= 0.6; dir.add(new V3(rand(-0.6, 0.6), rand(-0.3, 0.4), rand(-0.6, 0.6))).normalize(); }
      }
    }
    // ---------- impaled bodies ----------
    const Z = SS.zombieMats(), blood = std(0x4a0404, null, 0.25), wood = std(0x2a1a10, null, 0.9);
    function impaled(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
      const tilt = rand(-0.07, 0.07);
      const stake = new THREE.Mesh(SS.geo('stake', () => new THREE.CylinderGeometry(0.015, 0.07, 3.4, 7).translate(0, 1.7, 0)), wood); stake.rotation.z = tilt; stake.castShadow = true; g.add(stake);
      const tip = new THREE.Mesh(SS.geo('stakeTip', () => new THREE.ConeGeometry(0.03, 0.4, 6).translate(0, 0.2, 0)), blood); tip.position.set(-Math.sin(tilt) * 3.0, 3.0 * Math.cos(tilt), 0); tip.rotation.z = tilt; g.add(tip);
      const skin = pick(Z.skins), cloth = pick(Z.tops), legs = pick(Z.legs || Z.tops);
      const body = new THREE.Group(); body.position.set(-Math.sin(tilt) * 1.9, 1.9, 0); body.rotation.set(rand(-0.25, 0.25), 0, rand(-0.4, 0.4)); g.add(body);
      body.add(new THREE.Mesh(SS.geo('impT', () => new THREE.CylinderGeometry(0.17, 0.14, 0.62, 8)), cloth));
      const head = new THREE.Mesh(SS.geo('impH', () => new THREE.SphereGeometry(0.12, 10, 8)), skin); head.position.set(0, 0.34, 0.12); body.add(head);
      for (const s of [-1, 1]) {
        const a = new THREE.Mesh(SS.geo('impA', () => new THREE.CylinderGeometry(0.045, 0.04, 0.62, 6).translate(0, -0.31, 0)), skin); a.position.set(s * 0.21, 0.24, 0); a.rotation.set(rand(-0.3, 0.3), 0, s * rand(0.08, 0.45)); body.add(a);
        const l = new THREE.Mesh(SS.geo('impL', () => new THREE.CylinderGeometry(0.065, 0.05, 0.85, 6).translate(0, -0.42, 0)), legs); l.position.set(s * 0.09, -0.3, 0); l.rotation.set(rand(-0.15, 0.45), 0, s * rand(0, 0.2)); body.add(l);
      }
      const st = new THREE.Mesh(SS.geo('bstreak', () => new THREE.BoxGeometry(0.035, 1.7, 0.03).translate(0, 0.85, 0)), blood); st.position.set(0.035, 0.1, 0.02); st.rotation.z = tilt; g.add(st);
      game.fx.decal('pool', new V3(x, 0, z), UP, rand(0.9, 1.4), undefined, rand(0, 6), true);
    }
    // ---------- obelisks with burning runes ----------
    const obMat = std(0x0e0a0a, null, 0.3, { metalness: 0.4, emissive: 0xff2a10, emissiveMap: runeTex(128, 256, 4, 6), emissiveIntensity: 1 });
    function obelisk(x, z) {
      box(root, 1.1, 0.35, 1.1, stone, x, 0.175, z, rand(-0.2, 0.2));
      const shaft = new THREE.Mesh(SS.geo('obShaft', () => new THREE.CylinderGeometry(0.24, 0.4, 3.6, 4, 1).rotateY(PI / 4).translate(0, 2.15, 0)), obMat); shaft.position.set(x, 0, z); shaft.castShadow = true; root.add(shaft);
      const cap = new THREE.Mesh(SS.geo('obCap', () => new THREE.ConeGeometry(0.34, 0.7, 4).rotateY(PI / 4).translate(0, 4.3, 0)), stone); cap.position.set(x, 0, z); root.add(cap);
    }
    // ---------- bone piles ----------
    function bones(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      for (let i = 0; i < 3; i++) { const sk = new THREE.Mesh(skullG(), skullM); sk.position.set(rand(-0.35, 0.35), rand(0.08, 0.3), rand(-0.35, 0.35)); sk.rotation.set(rand(-0.6, 0.6), rand(0, 6), rand(-0.6, 0.6)); sk.scale.setScalar(rand(0.9, 1.2)); g.add(sk); }
      for (let i = 0; i < 11; i++) {
        const len = rand(0.25, 0.5), bn = new THREE.Mesh(SS.geo('bone' + Math.round(len * 20), () => new THREE.CylinderGeometry(0.022, 0.022, len, 5).rotateZ(PI / 2)), boneM);
        bn.position.set(rand(-0.45, 0.45), rand(0.03, 0.22), rand(-0.45, 0.45)); bn.rotation.set(rand(-0.4, 0.4), rand(0, 6), rand(-0.3, 0.3)); g.add(bn);
        for (const s of [-1, 1]) { const k = new THREE.Mesh(SS.geo('boneK', () => new THREE.SphereGeometry(0.035, 6, 5)), boneM); k.position.set(s * len / 2, 0, 0); bn.add(k); }
      }
    }
    // ---------- candles ----------
    const wax = std(0xd8ccb0, null, 0.6);
    function candle(x, z, h = rand(0.14, 0.3), y = 0) {
      const c = new THREE.Mesh(SS.geo('cndl' + Math.round(h * 50), () => new THREE.CylinderGeometry(0.04, 0.05, h, 8)), wax); c.position.set(x, y + h / 2, z); root.add(c);
      const f = new THREE.Mesh(SS.geo('cflame', () => new THREE.ConeGeometry(0.025, 0.09, 6).translate(0, 0.045, 0)), fire); f.position.set(x, y + h + 0.01, z); sc.add(f); flames.push(f);
    }

    // ---------- the idol: a horned demon on a throne at the back of the temple ----------
    const eyes = [];
    const idolMat = std(0x0e0908, null, 0.6, { metalness: 0.15, emissive: 0xff4a10, emissiveMap: glowCrackTex(10), emissiveIntensity: 0.9 });
    function idol(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); // faces +z (the temple entrance)
      box(g, 3.4, 0.5, 2.8, stone, 0, 0.25, 0); box(g, 2.8, 0.5, 2.3, stone, 0, 0.75, -0.1);
      box(g, 2.4, 0.6, 1.5, stone, 0, 1.3, -0.45);                                                     // throne seat
      box(g, 2.6, 3.4, 0.45, stone, 0, 2.7, -1.0);                                                     // throne back
      for (const s of [-1, 0, 1]) { const sp = new THREE.Mesh(SS.geo('thSpike', () => new THREE.ConeGeometry(0.2, 1.2, 6).translate(0, 0.6, 0)), stone); sp.position.set(s * 0.95, 4.4, -1.0); sp.scale.y = s ? 1 : 1.5; g.add(sp); }
      for (const s of [-1, 1]) {
        box(g, 0.6, 0.55, 1.3, idolMat, s * 0.46, 1.88, 0.0);                                         // thighs
        box(g, 0.48, 0.95, 0.5, idolMat, s * 0.5, 1.45, 0.6, 0, -0.08);                               // shins
        const hoof = new THREE.Mesh(SS.geo('hoof', () => new THREE.CylinderGeometry(0.2, 0.28, 0.25, 8)), std(0x0a0606, null, 0.4)); hoof.position.set(s * 0.5, 1.12, 0.68); g.add(hoof);
      }
      const torso = new THREE.Mesh(SS.geo('idTorso', () => new THREE.CylinderGeometry(0.62, 0.46, 1.5, 10)), idolMat); torso.position.set(0, 2.85, -0.35); torso.rotation.x = 0.1; torso.castShadow = true; g.add(torso);
      box(g, 1.35, 0.7, 0.7, idolMat, 0, 3.25, -0.25, 0, 0.1);                                        // chest
      for (let i = 0; i < 4; i++) box(g, 0.9 - i * 0.08, 0.06, 0.1, idolMat, 0, 2.95 - i * 0.18, 0.12 - i * 0.02); // ribs showing
      for (const s of [-1, 1]) {
        const sh = new THREE.Mesh(SS.geo('idSh', () => new THREE.SphereGeometry(0.36, 12, 10)), idolMat); sh.position.set(s * 0.82, 3.45, -0.3); g.add(sh);
        const el = limb(g, 0.22, 0.18, 1.0, new V3(s * 0.85, 3.4, -0.3), new V3(s * 0.15, -0.85, 0.5), idolMat, 8);
        const hd = limb(g, 0.17, 0.14, 0.8, el, new V3(-s * 0.1, -0.35, 0.95), idolMat, 8);
        const hand = new THREE.Mesh(SS.geo('idHand', () => new THREE.SphereGeometry(0.2, 10, 8)), idolMat); hand.position.copy(hd); g.add(hand);
        for (let k = 0; k < 4; k++) { const cl = new THREE.Mesh(SS.geo('idClaw', () => new THREE.ConeGeometry(0.045, 0.32, 6).translate(0, 0.16, 0)), boneM); cl.position.copy(hd).add(new V3((k - 1.5) * 0.08, -0.05, 0.12)); cl.quaternion.setFromUnitVectors(UP, new V3((k - 1.5) * 0.15, -0.7, 0.7).normalize()); g.add(cl); }
        // wings: torn membranes spread behind the throne
        const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.lineTo(1.2, 1.5); wing.lineTo(2.9, 2.2); wing.lineTo(2.5, 1.1); wing.lineTo(3.1, 0.3); wing.lineTo(2.2, 0.2); wing.lineTo(2.5, -0.8); wing.lineTo(1.5, -0.4); wing.lineTo(1.2, -1.4); wing.lineTo(0.6, -0.5); wing.lineTo(0, 0);
        const wm = new THREE.Mesh(new THREE.ShapeGeometry(wing), std(0x1a0c0a, null, 0.6, { side: THREE.DoubleSide, emissive: 0x3a0604, emissiveIntensity: 0.5 }));
        wm.position.set(s * 0.6, 3.5, -1.3); wm.scale.set(s, 1, 1); wm.rotation.y = s * -0.5; g.add(wm);
        for (const [a, b] of [[[0, 0], [2.9, 2.2]], [[0, 0], [3.1, 0.3]], [[0, 0], [2.5, -0.8]], [[0, 0], [1.2, -1.4]]]) { // wing bones
          const from = new V3(s * 0.6, 3.5, -1.3), to = new V3(s * 0.6 + s * b[0] * Math.cos(0.5), 3.5 + b[1], -1.3 - b[0] * Math.sin(0.5));
          limb(g, 0.06, 0.03, from.distanceTo(to), from, to.clone().sub(from), idolMat, 5);
        }
      }
      box(g, 0.32, 0.4, 0.32, idolMat, 0, 3.72, -0.3);                                                // neck
      const head = new THREE.Mesh(SS.geo('idHead', () => new THREE.SphereGeometry(0.42, 14, 12)), idolMat); head.position.set(0, 4.15, -0.2); head.scale.set(1, 1.1, 1.05); g.add(head);
      box(g, 0.5, 0.28, 0.48, idolMat, 0, 3.92, 0.12);                                                // snout and jaw
      box(g, 0.7, 0.1, 0.2, idolMat, 0, 4.3, 0.16, 0, -0.2);                                          // brow
      for (let i = 0; i < 6; i++) { const tth = new THREE.Mesh(SS.geo('idTooth', () => new THREE.ConeGeometry(0.03, 0.12, 5)), boneM); tth.position.set(-0.19 + i * 0.075, 3.75, 0.34); tth.rotation.x = PI; g.add(tth); }
      for (const s of [-1, 1]) {
        horn(g, new V3(s * 0.3, 4.4, -0.25), new V3(s * 0.9, 0.7, -0.2), 0.14, 6, 0.32, 0.38, std(0x2a1a14, null, 0.45));
        const e = new THREE.Mesh(SS.geo('idEye', () => new THREE.SphereGeometry(0.07, 10, 8)), new THREE.MeshBasicMaterial({ color: 0xff3a10 })); e.position.set(x + s * 0.16, 4.18, z + 0.18); sc.add(e);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex('255,60,10'), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.copy(e.position); halo.scale.setScalar(0.6); sc.add(halo); eyes.push(halo);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 6, 48), new THREE.MeshBasicMaterial({ color: 0xff3010 })); ring.position.set(x, 4.2, z - 0.85); sc.add(ring); eyes.push(ring); // a burning halo behind the head
      for (let i = 0; i < 9; i++) candle(x + rand(-1.5, 1.5), z + 1.25 + rand(-0.1, 0.12), rand(0.14, 0.34)); // candles on the bottom step
      game.fx.decal('pool', new V3(x, 0, z + 1.9), UP, 2.0, undefined, rand(0, 6), true);
    }

    // ---------- gibbets: iron cages hung from gallows, someone still inside; they sway and creak ----------
    const iron = std(0x1e1a18, null, 0.55, { metalness: 0.6 }), rope = std(0x2a2016, null, 1), steel = std(0x9a9ea2, null, 0.3, { metalness: 0.85 }), gibbets = [];
    function gibbet(x, z) {
      const yaw = (Math.floor(Math.random() * 4) * PI) / 2 + rand(-0.2, 0.2), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; root.add(g);
      box(g, 0.24, 4.7, 0.24, wood, -0.6, 2.35, 0, 0, 0, rand(-0.025, 0.025));                    // the post
      box(g, 1.5, 0.18, 0.2, wood, 0.02, 4.5, 0);                                                 // the arm
      box(g, 0.12, 1.1, 0.12, wood, -0.33, 4.05, 0, 0, 0, -PI / 4);                                // the brace
      for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(rockGeo, rockMat); m.position.set(-0.6 + rand(-0.35, 0.35), 0.04, rand(-0.35, 0.35)); m.scale.set(rand(0.16, 0.28), rand(0.1, 0.18), rand(0.16, 0.28)); m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6)); g.add(m); } // stones packed round its foot
      const pv = new V3(0.62, 4.41, 0).applyAxisAngle(UP, yaw).add(g.position), pivot = new THREE.Group(); pivot.position.copy(pv); sc.add(pivot);
      const k = new THREE.Group(), R = 0.36, top = -0.56, bot = -2.05;                            // the part that swings, merged into a few meshes below
      for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(SS.geo('gibLink', () => new THREE.TorusGeometry(0.032, 0.008, 4, 8)), iron); l.position.y = -0.04 - i * 0.066; l.rotation.y = i % 2 ? PI / 2 : 0; l.scale.y = 1.45; k.add(l); }
      for (const y of [top, (top + bot) / 2, bot]) { const m = new THREE.Mesh(SS.geo('gibRing', () => new THREE.TorusGeometry(R, 0.014, 4, 22).rotateX(PI / 2)), iron); m.position.y = y; k.add(m); }
      for (let i = 0; i < 10; i++) {
        const a = ((i + 0.5) / 10) * PI * 2, bx = Math.cos(a) * R, bz = Math.sin(a) * R;
        const bar = new THREE.Mesh(SS.geo('gibBar', () => new THREE.CylinderGeometry(0.011, 0.011, top - bot, 5)), iron); bar.position.set(bx, (top + bot) / 2, bz); bar.rotation.set(rand(-0.02, 0.02), 0, rand(-0.02, 0.02)); k.add(bar);
        limb(k, 0.01, 0.01, Math.hypot(R, 0.3), new V3(0, top + 0.3, 0), new V3(bx, -0.3, bz), iron, 4);   // the dome, up to the chain
      }
      for (let i = 0; i < 4; i++) box(k, 2 * R, 0.02, 0.05, iron, 0, bot, 0, (i * PI) / 4);              // straps across the floor
      // whoever was left in it: slumped against the bars, knees up, one arm hanging out
      const skin = pick(Z.skins), cl = pick(Z.tops);
      const torso = new THREE.Mesh(SS.geo('gibTorso', () => new THREE.CylinderGeometry(0.15, 0.12, 0.5, 8)), cl); torso.position.set(0, bot + 0.36, -0.08); torso.rotation.x = -0.35; k.add(torso);
      const hd = new THREE.Mesh(skullG(), skullM); hd.position.set(0, bot + 0.72, 0.03); hd.rotation.set(0.75, rand(-0.4, 0.4), rand(-0.3, 0.3)); hd.scale.setScalar(0.85); k.add(hd);
      for (const s of [-1, 1]) { const knee = limb(k, 0.06, 0.05, 0.42, new V3(s * 0.08, bot + 0.12, -0.04), new V3(s * 0.12, 0.6, 0.8), cl, 6); limb(k, 0.05, 0.04, 0.4, knee, new V3(s * 0.05, -1, 0.15), skin, 6); }
      const el = limb(k, 0.04, 0.035, 0.34, new V3(0.16, bot + 0.55, -0.05), new V3(0.85, -0.45, 0.04), skin, 6);
      limb(k, 0.035, 0.03, 0.34, el, new V3(0.2, -1, 0.02), skin, 6);                                               // out between the bars
      limb(k, 0.04, 0.035, 0.3, new V3(-0.16, bot + 0.55, -0.05), new V3(0.2, -0.8, 0.6), skin, 6);                   // the other in its lap
      for (let i = 0; i < 3; i++) { const h = rand(0.12, 0.35); box(k, 0.012, h, 0.012, blood, rand(-0.2, 0.2), bot - h / 2, rand(-0.2, 0.2)); } // still dripping
      SS.mergeStatic(k, pivot);
      game.fx.decal('pool', new V3(pv.x, 0, pv.z), UP, rand(0.6, 0.9), undefined, rand(0, 6), true);
      gibbets.push({ p: pivot, yaw, ph: rand(0, 6), amp: rand(0.04, 0.07), sp: rand(0.6, 0.95), cr: rand(1, 8) });
    }
    // ---------- spiked barricades: sharpened stakes lashed through a log, skulls on some of the points ----------
    function barricade(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = (Math.random() < 0.5 ? 0 : PI / 2) + rand(-0.3, 0.3); root.add(g);
      const log = new THREE.Mesh(SS.geo('bxLog', () => new THREE.CylinderGeometry(0.12, 0.14, 2.3, 8).rotateZ(PI / 2)), wood); log.position.y = 0.5; log.castShadow = true; g.add(log);
      const tips = [];
      for (let i = 0; i < 5; i++) {
        const px = -0.9 + i * 0.45 + rand(-0.04, 0.04);
        const lash = new THREE.Mesh(SS.geo('bxLash', () => new THREE.TorusGeometry(0.15, 0.022, 4, 10).rotateY(PI / 2)), rope); lash.position.set(px, 0.5, 0); g.add(lash);
        for (const s of [-1, 1]) {
          const a = 0.7 + rand(-0.12, 0.12), dir = new V3(rand(-0.1, 0.1), Math.cos(a), s * Math.sin(a)).normalize(), from = new V3(px, 0.5, 0).addScaledVector(dir, -0.75);
          const end = limb(g, 0.05, 0.045, 1.25 + rand(-0.12, 0.12), from, dir, wood, 6);
          tips.push([limb(g, 0.045, 0.004, 0.26, end, dir, Math.random() < 0.3 ? blood : wood, 6), dir]);
        }
      }
      for (let i = 0; i < 2; i++) { const [t, d] = tips.splice(Math.floor(Math.random() * tips.length), 1)[0], sk = new THREE.Mesh(skullG(), skullM); sk.position.copy(t).addScaledVector(d, -0.15); sk.rotation.set(rand(-0.3, 0.3), rand(0, 6), rand(-0.3, 0.3)); g.add(sk); } // spiked on the points
    }
    // ---------- the altar: a slab, someone on it, a knife in them, candles all round ----------
    function altar(x, z) {
      const yaw = Math.random() < 0.5 ? 0 : PI / 2, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; root.add(g);
      const at = (lx, lz) => new V3(lx, 0, lz).applyAxisAngle(UP, yaw).add(g.position);
      box(g, 1.55, 0.6, 0.82, stone, 0, 0.3, 0);
      box(g, 1.58, 0.1, 0.85, runeWall, 0, 0.42, 0);                                             // a band of burning runes
      box(g, 1.82, 0.14, 1.0, stone, 0, 0.67, 0);                                                // the slab
      const skin = pick(Z.skins), cl = pick(Z.tops), lg = pick(Z.legs || Z.tops), y0 = 0.74;
      const torso = new THREE.Mesh(SS.geo('altTorso', () => new THREE.CylinderGeometry(0.17, 0.15, 0.62, 8).rotateZ(PI / 2)), cl); torso.position.set(-0.12, y0 + 0.12, 0); torso.scale.set(1, 0.72, 1); g.add(torso);
      const head = new THREE.Mesh(SS.geo('altHead', () => new THREE.SphereGeometry(0.115, 12, 10)), skin); head.position.set(-0.56, y0 + 0.1, 0); g.add(head);
      const hips = new THREE.Mesh(SS.geo('altHips', () => new THREE.SphereGeometry(1, 10, 8)), lg); hips.position.set(0.22, y0 + 0.1, 0); hips.scale.set(0.15, 0.1, 0.16); g.add(hips);
      for (const s of [-1, 1]) {
        limb(g, 0.065, 0.045, 0.82, new V3(0.24, y0 + 0.08, s * 0.08), new V3(1, 0.02, s * 0.06), lg, 6);          // legs
        const el = limb(g, 0.045, 0.04, 0.3, new V3(-0.36, y0 + 0.12, s * 0.17), new V3(0.15, -0.3, s * 0.95), skin, 6);
        limb(g, 0.04, 0.032, 0.3, el, new V3(0.1, -1, s * 0.12), skin, 6);                                            // the arms hang over the edge
      }
      const wound = new THREE.Mesh(SS.geo('altWound', () => new THREE.SphereGeometry(1, 10, 6, 0, PI * 2, 0, PI / 2)), blood); wound.position.set(-0.12, y0 + 0.2, 0); wound.scale.set(0.13, 0.035, 0.1); g.add(wound);
      box(g, 0.025, 0.24, 0.05, steel, -0.1, y0 + 0.34, 0.02, 0, 0, 0.14);                      // the knife, standing in the chest
      box(g, 0.03, 0.024, 0.15, iron, -0.117, y0 + 0.46, 0.02, 0, 0, 0.14);
      box(g, 0.034, 0.13, 0.034, wood, -0.128, y0 + 0.54, 0.02, 0, 0, 0.14);
      for (let i = 0; i < 6; i++) { const h = rand(0.18, 0.5); box(g, rand(0.03, 0.07), h, 0.012, blood, rand(-0.7, 0.5), 0.64 - h / 2, (i % 2 ? 1 : -1) * 0.505); } // blood run down the sides
      for (const [lx, lz] of [[-0.82, -0.42], [-0.82, 0.42], [0.82, -0.42], [0.82, 0.42], [-0.7, 0.4], [0.7, -0.38]]) { const p = at(lx + rand(-0.04, 0.04), lz); candle(p.x, p.z, rand(0.1, 0.24), y0); }
      for (let i = 0; i < (mobile ? 5 : 9); i++) { const a = (i / (mobile ? 5 : 9)) * PI * 2 + rand(-0.15, 0.15), p = at(Math.cos(a) * rand(1.25, 1.5), Math.sin(a) * rand(0.95, 1.2)); candle(p.x, p.z, rand(0.14, 0.34)); }
      game.fx.decal('pool', new V3(x, 0, z), UP, 1.8, undefined, rand(0, 6), true);
    }

    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = tile(c, r), x = c * S, z = r * S;
      if (ch === 'T') deadTree(x + rand(-0.12, 0.12), z + rand(-0.12, 0.12), rand(0.9, 1.2));
      else if (ch === 'q') impaled(x, z);
      else if (ch === 'o') obelisk(x, z);
      else if (ch === 'x') bones(x, z);
      else if (ch === 'D') idol(x, z);
      else if (ch === 'C') gibbet(x, z);
      else if (ch === 'K') barricade(x, z);
      else if (ch === 'A') altar(x, z);
    }
    { // braziers: only the first few get a real light, so share them out: nearest the start first, taking turns across the river
      const st = game.start, dist = (t) => Math.hypot(t.c - st.c, t.r - st.r), mid = lavaTiles.length ? lavaTiles.reduce((a, t) => a + t.r, 0) / lavaTiles.length : rows / 2;
      const home = scan('L').filter((t) => t.r > mid === st.r > mid).sort((a, b) => dist(a) - dist(b)), away = scan('L').filter((t) => t.r > mid !== st.r > mid).sort((a, b) => dist(a) - dist(b));
      for (let i = 0; i < Math.max(home.length, away.length); i++) for (const t of [home[i], away[i]]) if (t) game.addLamp(t.c * S, t.r * S, th, false);
    }
    // ---------- the ritual circle ----------
    const sigils = [];
    for (const u of scan('u')) {
      const x = u.c * S, z = u.r * S;
      const sig = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigilTex(), color: 0xff2a10, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
      sig.position.set(x, 0.035, z); sc.add(sig); sigils.push(sig);
      game.fx.decal('pool', new V3(x, 0, z), UP, 1.3, undefined, 0, true);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2 - PI / 2; candle(x + Math.cos(a) * 2.3, z + Math.sin(a) * 2.3); }
    }
    // ---------- the ossuary: walls stacked from bones, capped with stone and a crest of skulls ----------
    const kTiles = scan('k');
    if (kTiles.length) {
      const BW = 3.0, bt = boneWallTex(); bt.repeat.set(1, 1.5);
      game.instanced(SS.geo('boneWall', () => new THREE.BoxGeometry(S, BW, S).translate(0, BW / 2, 0)), std(0xffffff, bt, 0.85), kTiles.map((t) => M4(t.c * S, 0, t.r * S)));
      game.instanced(SS.geo('boneCap', () => new THREE.BoxGeometry(S + 0.1, 0.18, S + 0.1).translate(0, 0.09, 0)), stone, kTiles.map((t) => M4(t.c * S, BW, t.r * S)));
      const crest = [];
      for (const t of kTiles) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (tile(t.c + dc, t.r + dr) === 'k') continue; // a row of skulls along every open edge, looking out
        for (let i = 0; i < 2; i++) { const al = -0.5 + i + rand(-0.08, 0.08); crest.push(M4(t.c * S + dc * 0.8 + (dr ? al : 0), BW + 0.3, t.r * S + dr * 0.8 + (dc ? al : 0), Math.atan2(dc, dr) + rand(-0.3, 0.3), 1, 1, 1, rand(-0.12, 0.08), rand(-0.1, 0.1))); }
      }
      game.instanced(skullG().clone(), skullM, crest, false);
    }

    // ---------- a giant horned skull, half sunk in the ash, its spine trailing off behind it ----------
    const bigBone = std(0x9c8f7a, boneTex(), 0.85), holeM = std(0x060302, null, 1, { plain: true }), hornM = std(0x2a1a14, null, 0.45), bigEyes = [];
    const bigB = scan('B');
    if (bigB.length) {
      const cx = (bigB.reduce((a, t) => a + t.c, 0) / bigB.length) * S, cz = (bigB.reduce((a, t) => a + t.r, 0) / bigB.length) * S;
      const yaw = Math.atan2(game.start.c * S - cx, game.start.r * S - cz), g = new THREE.Group(); g.position.set(cx, 0.05, cz); g.rotation.set(0, yaw, rand(-0.07, 0.07)); root.add(g);
      const ball = (mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(SS.geo('gsBall', () => new THREE.SphereGeometry(1, 26, 18)), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
      ball(bigBone, 0, 1.05, -0.35, 1.55, 1.35, 1.85);                // the cranium
      ball(bigBone, 0, 0.5, 0.85, 1.2, 0.85, 0.9);                    // the face
      const nose = new THREE.Mesh(SS.geo('gsNose', () => new THREE.ConeGeometry(1, 1, 3).rotateY(PI)), holeM); nose.position.set(0, 0.6, 1.745); nose.rotation.x = -0.12; nose.scale.set(0.24, 0.42, 0.22); g.add(nose); // the nose, a dark triangle
      for (const s of [-1, 1]) {
        ball(bigBone, s * 1.02, 0.62, 0.7, 0.42, 0.3, 0.62);          // cheekbones
        ball(holeM, s * 0.55, 1.0, 1.32, 0.42, 0.34, 0.17);           // eye sockets
        ball(bigBone, s * 0.56, 1.33, 1.12, 0.58, 0.15, 0.32).rotation.z = s * 0.16; // brow ridges over them, slanting down to the middle
        horn(g, new V3(s * 1.15, 1.7, -0.1), new V3(s * 0.55, 0.85, -0.45), 0.34, s > 0 ? 7 : 4, 0.5, 0.3, hornM); // (the left one snapped off)
      }
      const gone = Math.random() < 0.5 ? 1 : 6;
      for (let i = 0; i < 9; i++) { // the upper teeth, biting into the ash (one knocked out)
        if (i === gone) continue;
        const t = (i - 4) / 4, fang = Math.abs(i - 4) === 2, len = (fang ? 0.8 : 0.5) * rand(0.8, 1.15);
        const th = new THREE.Mesh(SS.geo(fang ? 'gsFang' : 'gsTooth', () => new THREE.ConeGeometry(fang ? 0.13 : 0.085, 1, 7).rotateX(PI)), bigBone); th.scale.set(1, len, 1); th.position.set(t * 0.75 + rand(-0.03, 0.03), 0.22 - len / 2, 1.66 - t * t * 0.19); th.rotation.set(rand(-0.12, 0.12), 0, rand(-0.14, 0.14) + (fang ? -t * 0.3 : 0)); th.castShadow = true; g.add(th);
      }
      const vb = [];
      for (let i = 0; i < 9; i++) { // the spine, sinking away into the ash
        const t = i / 8, sz = 1 - t * 0.55, lx = Math.sin(t * 2.2) * 0.7, lz = -2.25 - i * 0.62, ly = 0.22 * sz - t * 0.25, ry = Math.cos(t * 2.2) * 0.5, ribbed = i === 2 || i === 3 || i === 5;
        const body = new THREE.Mesh(SS.geo('gsVert', () => new THREE.CylinderGeometry(0.3, 0.3, 0.36, 10).rotateX(PI / 2)), bigBone); body.position.set(lx, ly, lz); body.scale.setScalar(sz); body.rotation.y = ry; body.castShadow = true; g.add(body);
        const sp = new THREE.Mesh(SS.geo('gsSpine', () => new THREE.ConeGeometry(0.12, 0.62, 6).translate(0, 0.31, 0)), bigBone); sp.position.set(lx, ly + 0.2 * sz, lz); sp.scale.setScalar(sz); sp.rotation.set(-0.5, ry, 0); g.add(sp);
        const tp = new THREE.Mesh(SS.geo('gsProc', () => new THREE.BoxGeometry(0.95, 0.1, 0.14)), bigBone); tp.position.set(lx, ly, lz); tp.scale.setScalar(sz); tp.rotation.y = ry; g.add(tp);
        if (ribbed) for (const s of [-1, 1]) g.add(new THREE.Mesh(taperTube([new V3(lx + s * 0.3, ly, lz), new V3(lx + s * 0.75, ly + 0.9 * sz, lz - 0.1), new V3(lx + s * 0.95, ly + 1.35 * sz, lz - 0.25)], 0.11 * sz, 0.04, 10, 6), bigBone)); // broken ribs
        vb.push([lx, lz, (ribbed ? 0.85 : 0.42) * sz]);
      }
      g.updateMatrixWorld(true);
      const bl = game.blockers || (game.blockers = []);
      for (const [lx, lz, r] of vb) { const p = g.localToWorld(new V3(lx, 0, lz)); bl.push({ x: p.x, z: p.z, r }); }
      for (const s of [-1, 1]) { // embers for eyes, deep in the sockets
        const p = g.localToWorld(new V3(s * 0.55, 0.96, 1.46));
        const e = new THREE.Mesh(SS.geo('gsEye', () => new THREE.SphereGeometry(0.05, 10, 8)), new THREE.MeshBasicMaterial({ color: 0xff3a10 })); e.position.copy(p); sc.add(e);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex('255,60,10'), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.copy(p); halo.userData.s = 0.55; halo.scale.setScalar(0.55); sc.add(halo); bigEyes.push(halo);
      }
    }

    // ---------- a ribcage over the road: something huge died here, and the road goes through it ----------
    const rT = scan('R');
    if (rT.length) {
      const c0 = Math.min(...rT.map((t) => t.c)), c1 = Math.max(...rT.map((t) => t.c)), r0 = Math.min(...rT.map((t) => t.r)), r1 = Math.max(...rT.map((t) => t.r));
      const xc = ((c0 + c1) / 2) * S, half = ((c1 - c0 + 1) * S) / 2 + 0.3, z0 = r0 * S - 0.55, z1 = r1 * S + 0.55, n = Math.max(2, Math.round(z1 - z0) + 1), bl = game.blockers || (game.blockers = []);
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), zz = z0 + (z1 - z0) * t, k = 1 - Math.pow(Math.abs(t - 0.5) * 2, 2) * 0.22, H = 5.0 * k, Wd = half * (0.9 + 0.1 * k);
        for (const s of [-1, 1]) {
          const pts = []; for (let j = 0; j <= 8; j++) { const a = (j / 8) * (PI / 2); pts.push(new V3(xc + s * Math.sin(a) * Wd * (1 + 0.1 * Math.sin(a * 2)), Math.cos(a) * (H + 0.35) - 0.35, zz + Math.sin(a) * (t - 0.5) * 0.5)); }
          const rib = new THREE.Mesh(taperTube(pts, 0.2, 0.085, 18, 7), bigBone); rib.castShadow = true; root.add(rib);
          bl.push({ x: xc + s * Wd, z: zz + (t - 0.5) * 0.5, r: 0.3 });
        }
      }
      for (let zz = z0 - 0.8; zz <= z1 + 0.81; zz += 0.46) { // the spine along the top
        const k = 1 - Math.pow(Math.abs((zz - (z0 + z1) / 2) / ((z1 - z0) / 2 + 0.8)), 2) * 0.22, y = 5.0 * k + 0.12;
        const v = new THREE.Mesh(SS.geo('rbVert', () => new THREE.CylinderGeometry(0.27, 0.27, 0.36, 10).rotateX(PI / 2)), bigBone); v.position.set(xc, y, zz); v.castShadow = true; root.add(v);
        const sp = new THREE.Mesh(SS.geo('rbSpine', () => new THREE.ConeGeometry(0.1, 0.55, 6).translate(0, 0.27, 0)), bigBone); sp.position.set(xc, y + 0.2, zz); sp.rotation.x = -0.45; root.add(sp);
        box(root, 0.9, 0.09, 0.13, bigBone, xc, y, zz);
      }
    }

    // ---------- fire vents: cracked craters that rumble, glow, then throw up a column of fire ----------
    // The timing runs on the wall clock, so every co-op player sees (and dodges) the same eruptions.
    const VW = 1.3, VB = 1.5, vents = [], flameT = flameTex(); flameT.repeat.set(2, 1);
    const fireGeo = (rb, rt) => { const g = new THREE.CylinderGeometry(rt, rb, 1, 14, 6, true).translate(0, 0.5, 0), Pa = g.attributes.position, C = new Float32Array(Pa.count * 3); for (let i = 0; i < Pa.count; i++) { const k = Math.pow(1 - Pa.getY(i), 1.4); C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = k; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }; // fades out toward the top
    const outerG = fireGeo(0.62, 0.26), innerG = fireGeo(0.34, 0.1), lickG = fireGeo(0.4, 0.05);
    const coreG = new THREE.CircleGeometry(0.55, 18).rotateX(-PI / 2); { const U = coreG.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 0.16, U.getY(i) * 0.16); }
    const puffTex = dotTex('255,150,50'), scorch = new THREE.MeshBasicMaterial({ map: dotTex('8,4,2'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    scan('V').forEach((t, i) => {
      const x = t.c * S, z = t.r * S;
      for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2 + rand(-0.2, 0.2), rr = rand(0.62, 0.8), m = new THREE.Mesh(rockGeo, k % 3 ? rockMat : bankMat); m.position.set(x + Math.cos(a) * rr, 0.05, z + Math.sin(a) * rr); m.scale.set(rand(0.22, 0.34), rand(0.14, 0.3), rand(0.22, 0.34)); m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6)); m.castShadow = true; root.add(m); } // a ring of broken rock
      const sc0 = new THREE.Mesh(SS.geo('ventScorch', () => new THREE.PlaneGeometry(3.2, 3.2).rotateX(-PI / 2)), scorch); sc0.position.set(x, 0.022, z); root.add(sc0);
      const core = new THREE.Mesh(coreG, new THREE.MeshBasicMaterial({ map: lt, color: 0x606060 })); core.position.set(x, 0.035, z); sc.add(core);
      const mk = (geo, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: flameT, vertexColors: true, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, 0.02, z); m.visible = false; sc.add(m); return m; };
      const spr = () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; sc.add(m); return m; };
      const base = spr(); base.position.set(x, 0.6, z); const puffs = []; for (let k = 0; k < (mobile ? 3 : 6); k++) puffs.push(spr());
      vents.push({ x, z, core, base, puffs, outer: mk(outerG, 0.85), inner: mk(innerG, 1), lick: mk(lickG, 0.9), per: 10 + (i % 3) * 1.6, off: (i * 3.7) % 11, st: -1, k: 0, fade: 0, hitT: 0, burned: new Set() });
    });
    const ventL = vents.length && !mobile ? new THREE.PointLight(0xff6a1a, 0, 11, 1.6) : null; if (ventL) sc.add(ventL);
    const ventWarn = (out, v) => { // a rumble building under the ground, steam spitting out
      SS.Audio.burst(0, VW + 0.25, 0.32 * v, out, { color: 'brown', type: 'lowpass', f0: 60, f1: 240, q: 0.9, atk: VW * 0.8 });
      for (let i = 0; i < 3; i++) SS.Audio.burst(rand(0.15, VW - 0.15), rand(0.12, 0.28), 0.05 * v, out, { type: 'highpass', f0: rand(2600, 4200), q: 0.5, atk: 0.02 });
    };
    const ventRoar = (out, v) => { // the column going up: a thump, a roar, a hiss over it, crackling
      SS.Audio.sub(0, 85, 36, 0.55, 0.32 * v, out);
      SS.Audio.burst(0, VB + 0.3, 0.45 * v, out, { color: 'brown', type: 'lowpass', f0: 950, f1: 260, q: 0.6, atk: 0.04, mid: [0.35, 0.75] });
      SS.Audio.burst(0, VB, 0.13 * v, out, { color: 'pink', type: 'bandpass', f0: 1900, f1: 650, q: 0.5, atk: 0.05 });
      for (let i = 0; i < 7; i++) SS.Audio.burst(rand(0.05, VB - 0.1), 0.02, 0.08 * v, out, { type: 'bandpass', f0: rand(1400, 3600), q: 2, atk: 0.001 });
    };
    function updateVents(dt, cam) {
      if (!vents.length) return;
      const now = Date.now() / 1000, p = game.player; let hot = null, hotD = 1e9;
      for (const v of vents) {
        const ph = (now + v.off) % v.per, a = v.per - VB - VW, st = ph < a ? 0 : ph < a + VW ? 1 : 2;
        v.k = st === 1 ? (ph - a) / VW : st === 2 ? (ph - a - VW) / VB : 0;
        if (st !== v.st) {
          const first = v.st < 0; v.st = st; if (st === 2) v.burned.clear();
          const d = Math.hypot(v.x - cam.x, v.z - cam.z);
          if (!first && st && d < 26 && SS.Audio.ctx) { const out = SS.Audio.bus({ x: v.x, y: 0.6, z: v.z }, 0.3); (st === 1 ? ventWarn : ventRoar)(out, 1 - d / 26); }
        }
        const k = v.k, rise = st === 2 ? Math.min(1, k / 0.1) : 0; v.fade = st === 2 ? Math.min(1, (1 - k) / 0.25) : 0;
        v.core.material.color.setScalar(st === 0 ? 0.36 + Math.sin(clock * 1.7 + v.x) * 0.06 : st === 1 ? 0.45 + k * 0.85 + Math.random() * 0.2 * k : 1.25 + Math.random() * 0.2);
        v.lick.visible = st === 1 && k > 0.3;
        if (v.lick.visible) { v.lick.scale.set(1, 0.3 + Math.random() * 0.6 * k, 1); v.lick.rotation.y += dt * 5; }
        v.outer.visible = v.inner.visible = st === 2; v.base.visible = st > 0;
        for (const m of v.puffs) m.visible = st === 2;
        if (st === 1) { v.base.material.opacity = 0.3 * k; v.base.scale.set(2.2, 1.4, 1); }
        if (st === 2) {
          const h = 4.8 * rise * (0.92 + Math.random() * 0.16), w = 0.9 + Math.random() * 0.15;
          v.outer.scale.set(w, h, w); v.inner.scale.set(1, h * 0.8, 1); v.outer.rotation.y += dt * 3.5; v.inner.rotation.y -= dt * 5;
          v.outer.material.opacity = 0.85 * v.fade; v.inner.material.opacity = v.fade;
          v.base.material.opacity = 0.75 * v.fade * (0.85 + Math.random() * 0.3); v.base.scale.set(3.4, 2.4, 1);
          v.puffs.forEach((m, j) => { const t = (k * 2.2 + j / v.puffs.length) % 1; m.position.set(v.x + Math.sin(j * 2.1 + clock * 3) * 0.3 * t, 0.4 + t * h, v.z + Math.cos(j * 1.7 + clock * 2.6) * 0.3 * t); m.scale.setScalar(0.9 + t * 1.9); m.material.opacity = (1 - t) * 0.7 * v.fade * rise; });
          if (rise > 0.6 && v.fade > 0.2) { // it burns whoever stands in it: you (each player checks their own), and on the host the dead too
            const dx = p.pos.x - v.x, dz = p.pos.z - v.z, d = Math.hypot(dx, dz);
            if (d < 1.05 && now - v.hitT > 0.3) { v.hitT = now; game.hurtPlayer(7, (dx / (d || 1)) * 7, (dz / (d || 1)) * 7); }
            if (game.isHost) for (const z of game.zombies) if (z.state !== 'dead' && !v.burned.has(z) && Math.hypot(z.pos.x - v.x, z.pos.z - v.z) < 1.25) { v.burned.add(z); game.applyWfx(z, 'burn', null); }
          }
        }
        if (st) { const dd = Math.hypot(v.x - cam.x, v.z - cam.z) - (st === 2 ? 8 : 0); if (dd < hotD) { hotD = dd; hot = v; } }
      }
      flameT.offset.y = -clock * 1.6;
      if (ventL) { if (hot) { ventL.position.set(hot.x, 1.4, hot.z); ventL.intensity = hot.st === 2 ? 3.2 * hot.fade * (0.8 + Math.random() * 0.4) : 1.1 * hot.k * (0.7 + Math.random() * 0.3); } else ventL.intensity = 0; }
    }

    // ---------- where the river comes from and where it goes: lava falling out of the cliff, a cave that swallows it ----------
    const boulders = [], noCliff = new Set(), glows = [], fallT = gore ? GT.fall() : fallTex(), fallT2 = fallT.clone(); fallT.repeat.set(2, 1.2); fallT2.needsUpdate = true; fallT2.repeat.set(1.3, 0.8);
    const fallMat = new THREE.MeshBasicMaterial({ map: fallT, side: THREE.DoubleSide, color: gore ? 0xa08080 : 0xffffff }), fallMat2 = new THREE.MeshBasicMaterial({ map: fallT2, side: THREE.DoubleSide, transparent: true, opacity: gore ? 0.45 : 0.35, blending: gore ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false });
    const cliffMat = std(0xffffff, cliffTex(), 0.95, { emissive: gore ? 0x6a0606 : 0xff4010, emissiveMap: gore ? GT.veins() : glowCrackTex(5), emissiveIntensity: gore ? 0.4 : 0.5 });
    const ends = (c, inward) => { const rs = []; for (let r = 0; r < rows; r++) if (tile(c, r) === '#' && 'wn'.includes(tile(c + inward, r))) rs.push(r); return rs; };
    const lavaStrip = (xa, xb, za, zb) => { const g = new THREE.PlaneGeometry(xb - xa, zb - za).rotateX(-PI / 2).translate((xa + xb) / 2, 0.03, (za + zb) / 2), Pa = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < Pa.count; i++) U.setXY(i, Pa.getX(i) / 7, -Pa.getZ(i) / 7); sc.add(new THREE.Mesh(g, lavaMat)); };
    const glow = (x, y, z, sx, sy, op) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(gore ? '170,14,8' : '255,110,30'), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, y, z); s.scale.set(sx, sy, 1); s.userData.op = op; sc.add(s); glows.push(s); };
    const west = ends(0, 1), east = ends(cols - 1, -1);
    if (west.length) {
      const za = west[0] * S - S / 2, zb = west[west.length - 1] * S + S / 2, zc = (za + zb) / 2, span = zb - za, H = 12;
      west.forEach((r) => noCliff.add(r * cols));
      lavaStrip(-4.5, S / 2, za, zb);
      const face = new THREE.Mesh(cliffFace(-1.8, zc, 36, H + 0.5, 1, null, [za - 1, zb + 1, H + 1.5]), cliffMat); face.receiveShadow = true; sc.add(face);
      const wd = span * 0.82, fg = new THREE.PlaneGeometry(wd, H, 6, 12), Pa = fg.attributes.position; // the falling sheet, leaning back toward the top and bowed a little
      for (let i = 0; i < Pa.count; i++) { const u = (Pa.getY(i) + H / 2) / H, zz = Pa.getX(i), bow = 0.35 * (1 - Math.pow((2 * zz) / wd, 2)); Pa.setXYZ(i, -0.6 - 3.0 * u * u + bow, u * H, zc + zz); }
      sc.add(new THREE.Mesh(fg, fallMat));
      const fg2 = fg.clone(); fg2.translate(0.12, 0, 0); sc.add(new THREE.Mesh(fg2, fallMat2)); // a faster, thinner layer over it
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) boulders.push(M4(rand(-2.8, -1.4), rand(0, 1.2), zc + s * (wd / 2 + rand(0.8, 5)), rand(0, 6), rand(0.9, 1.6), rand(0.9, 1.8), rand(0.9, 1.6)));
      glow(0.2, 0.9, zc, span + 5, 4.2, 0.6); glow(-3.2, H - 0.3, zc, span + 1, 2.4, 0.35);
    }
    if (east.length) {
      const za = east[0] * S - S / 2, zb = east[east.length - 1] * S + S / 2, zc = (za + zb) / 2, span = zb - za, xe = (cols - 1) * S;
      east.forEach((r) => noCliff.add(r * cols + cols - 1));
      lavaStrip(xe - S / 2, xe + 10, za, zb);
      const hw = span / 2 + 0.6, hh = 3.8, x0 = xe + 1.6;
      const face = new THREE.Mesh(cliffFace(x0, zc, 36, 11, -1, { w: hw, h: hh }), cliffMat); face.receiveShadow = true; sc.add(face); // the cliff, with the cave mouth in it
      const tun = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 18, 1, true, 0, PI).rotateZ(PI / 2), gore ? std(0xffffff, GT.fleshWall(), 0.4, { side: THREE.DoubleSide, emissive: 0x4a0404, emissiveIntensity: 0.6 }) : std(0x2a1a16, null, 1, { side: THREE.DoubleSide, emissive: 0x6a1404, emissiveIntensity: 0.6 })); // (Gehenna: a throat)
      tun.scale.set(1, hh, hw); tun.position.set(x0 + 4.5, 0, zc); sc.add(tun); // the inside of the tunnel, lit red from below
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) boulders.push(M4(xe + rand(1.4, 2.6), rand(0, 1.2), zc + s * (hw + rand(0.6, 5)), rand(0, 6), rand(0.9, 1.6), rand(0.9, 1.8), rand(0.9, 1.6)));
      const dark = new THREE.Mesh(new THREE.PlaneGeometry(span + 6, 9), new THREE.MeshBasicMaterial({ color: 0x000000 })); dark.position.set(xe + 9.5, 3.5, zc); dark.rotation.y = -PI / 2; sc.add(dark); // and nothing but dark inside
      glow(xe + 1.5, 0.9, zc, span + 2, 2.6, 0.5);
    }

    // ---------- beyond the temple: a gate of horned pillars, with something turning inside it ----------
    const idolT = scan('D')[0], gx = idolT ? idolT.c * S : W / 2, gz = -10;
    {
      const g = new THREE.Group(); g.position.set(gx, 0, gz); root.add(g);
      for (const s of [-1, 1]) {
        box(g, 3.6, 1.2, 3.6, stone, s * 5.4, 0.6, 0, PI / 8);                                                       // plinth
        const p = new THREE.Mesh(SS.geo('gatePillar', () => new THREE.CylinderGeometry(1.0, 1.4, 15, 8).translate(0, 7.5, 0)), gore ? fleshWall : runeWall); p.position.set(s * 5.4, 1.2, 0); p.castShadow = true; g.add(p);
        box(g, 3.0, 0.7, 3.0, stone, s * 5.4, 16.55, 0, PI / 8);                                                     // capital
        horn(g, new V3(s * 5.4, 16.9, 0), new V3(-s * 0.27, 1, 0), 0.95, 9, 1.2, s * 0.12, hornM, new V3(0, 0, 1));   // the horns meet, and cross, over the gate
      }
      const sk = new THREE.Mesh(skullG(), skullM); sk.position.set(0, 21.2, 0.7); sk.scale.setScalar(11); g.add(sk); // a skull for a keystone
    }
    const vt = gore ? GT.vortex() : vortexTex(), vt2 = vt.clone(); vt2.needsUpdate = true; vt.center.set(0.5, 0.5); vt2.center.set(0.5, 0.5);
    const portalMat = (map, op) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 8.4), portalMat(vt, 0.9)); portal.position.set(gx, 10.6, gz); portal.scale.set(1, 2.1, 1); sc.add(portal);
    const portal2 = new THREE.Mesh(portal.geometry, portalMat(vt2, 0.5)); portal2.position.set(gx, 10.6, gz - 0.3); portal2.scale.set(1.1, 2.2, 1); sc.add(portal2);

    // scattered bones and skulls on the ash
    const skulls = [];
    for (let i = 0; i < (mobile ? 18 : 44); i++) {
      const t = pick(game.floors); if (!t) break;
      skulls.push(M4(t.c * S + rand(-0.8, 0.8), 0.05, t.r * S + rand(-0.8, 0.8), rand(0, 6), 1, 1, 1, rand(-0.5, 0.5), rand(-0.5, 0.5)));
    }
    game.instanced(skullG().clone(), skullM, skulls, false);

    // ---------- the edge: jagged black rock, spires all around ----------
    const cliff = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (tile(c, r) !== '#' || noCliff.has(r * cols + c)) continue; // (not where the lava falls in or flows out)
      let ox = 0, oz = 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tile(c + dc, r + dr) !== '#') { ox -= dc; oz -= dr; } // lean away from open ground, so no rock juts into the field
      for (let k = 0; k < 2; k++) cliff.push(M4(c * S + (ox ? ox * 0.5 : rand(-0.6, 0.6)), rand(-0.2, 0.3), r * S + (oz ? oz * 0.5 : rand(-0.6, 0.6)), rand(0, 6), rand(0.85, 1.2), rand(1.4, 3.2), rand(0.85, 1.2), rand(-0.15, 0.15), rand(-0.15, 0.15)));
    }
    game.instanced(rockGeo, rockMat, cliff); game.instanced(boulderG(), rockMat, boulders);
    const spires = [];
    for (let i = 0; i < (mobile ? 50 : 100); i++) {
      const a = rand(0, PI * 2), x = W / 2 + Math.cos(a) * (W / 2 + rand(3, 30)), z = D / 2 + Math.sin(a) * (D / 2 + rand(3, 30));
      if (Math.hypot(x - gx, z - gz) < 13) continue; // keep the gate clear
      if (x > -S - 4 && x < W + 3 && z > -S - 4 && z < D + 3) continue; // (and the field: the ring cuts across its corners)
      spires.push(M4(x, -0.5, z, rand(0, 6), rand(1.5, 3.5), rand(4, 13), rand(1.5, 3.5), rand(-0.12, 0.12), rand(-0.12, 0.12)));
    }
    game.instanced(SS.geo('hSpire', () => new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0)), rockMat, spires, false);

    const G = gore && SS.buildAbyss ? SS.buildAbyss(game, { root, sc, scan, skullM, boneM, stone, Z: SS.zombieMats(), mobile, riverMat: lavaMat }) : null; // Gehenna's own horrors (js/abyss.js)
    SS.mergeStatic(root, sc);

    // ---------- sky: blood red, a blood moon, black clouds, burning mountains ----------
    const skyTex = SS.tex(16, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      const stops = gore ? [[0, '#000000'], [0.3, '#040000'], [0.44, '#140202'], [0.5, '#3a0604'], [0.53, '#120101'], [1, '#030000']] // Gehenna: black, a smear of blood on the horizon
        : [[0, '#0a0101'], [0.3, '#2a0404'], [0.44, '#6a0c06'], [0.5, '#b8280a'], [0.53, '#5a0a04'], [1, '#120202']];
      for (const [t, c] of stops) g.addColorStop(t, c);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), skyMat); sky.position.set(W / 2, 0, D / 2); sky.renderOrder = -10; sc.add(sky);
    const moonDir = new V3(-0.55, 0.42, -0.72).normalize();
    const moonTex = SS.tex(256, 256, (x, s) => {
      const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,140,110,1)'); g.addColorStop(0.27, 'rgba(220,40,20,1)'); g.addColorStop(0.31, 'rgba(150,10,6,0.85)'); g.addColorStop(0.5, 'rgba(120,8,4,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 12; i++) blot(x, s / 2 + rand(-s * 0.18, s * 0.18), s / 2 + rand(-s * 0.18, s * 0.18), rand(6, 18), '90,0,0', 0.5); // craters
    });
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: gore ? GT.wound() : moonTex, fog: false, depthWrite: false, transparent: true })); // (Gehenna has no moon: the sky is split open)
    moon.position.copy(moonDir).multiplyScalar(360).add(new V3(W / 2, 0, D / 2)); if (gore) moon.scale.set(52, 200, 1); else moon.scale.setScalar(130); sc.add(moon);
    const cloudTex = SS.tex(128, 64, (x, w, h) => { for (let i = 0; i < 16; i++) blot(x, rand(w * 0.15, w * 0.85), rand(h * 0.3, h * 0.7), rand(12, 26), pick(['20,2,2', '40,6,4', '10,0,0']), 0.7); });
    const clouds = [];
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false, transparent: true, opacity: rand(0.6, 0.9) }));
      const a = rand(0, 6.28), e = rand(0.1, 0.4); c.scale.set(rand(110, 180), rand(35, 60), 1); sc.add(c); clouds.push({ c, a, e, sp: rand(0.004, 0.01) });
    }
    // burning mountains: a jagged ring on the horizon and three volcanoes
    const ring = (R, hMax, col) => {
      const pos = [], seg = 120; let hp = rand(8, hMax), first = hp;
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * PI * 2, a1 = ((i + 1) / seg) * PI * 2, h1 = i === seg - 1 ? first : Math.max(5, Math.min(hMax, hp + rand(-7, 7) + (Math.random() < 0.1 ? 14 : 0)));
        const p = (a, h) => [W / 2 + Math.cos(a) * R, h, D / 2 + Math.sin(a) * R];
        pos.push(...p(a0, -2), ...p(a1, -2), ...p(a1, h1), ...p(a0, -2), ...p(a1, h1), ...p(a0, hp)); hp = h1;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, fog: false, side: THREE.DoubleSide })));
    };
    ring(330, 46, gore ? 0x0a0101 : 0x2a0606); ring(250, 26, gore ? 0x030000 : 0x120303);
    const glowTex = dotTex('255,90,20'), volcanoes = [];
    for (let i = 0; i < (gore ? 0 : 3); i++) {
      const a = moonDir.x < 0 ? rand(0.2, 1.4) + i * 1.9 : i * 2.1, R = rand(270, 310), h = rand(70, 110);
      const v = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.14, h * 0.95, h, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x160404, fog: false, side: THREE.DoubleSide })); // a volcano with an open crater
      v.position.set(W / 2 + Math.cos(a) * R, h / 2 - 4, D / 2 + Math.sin(a) * R); sc.add(v);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); gl.position.set(v.position.x, h - 6, v.position.z); gl.scale.set(60, 40, 1); sc.add(gl); volcanoes.push(gl);
    }

    // ---------- light: red moonlight with shadows, a hot ground glow, lightning ----------
    game.hemi.color.setHex(gore ? 0x8a2018 : 0xff7050); game.hemi.groundColor.setHex(gore ? 0x1a0202 : 0x3a0804);
    const moonL = new THREE.DirectionalLight(gore ? 0xb02a1a : 0xff5a3a, gore ? 0.62 : 1.05);
    moonL.position.copy(moonDir).multiplyScalar(60).add(new V3(W / 2, 14, D / 2)); moonL.target.position.set(W / 2, 0, D / 2);
    moonL.castShadow = SS.settings().shadows;
    const sh = moonL.shadow; sh.mapSize.setScalar(Math.min(2048, SS.qual().shadowSize * 2)); sh.bias = -0.0008;
    sh.camera.left = -W * 0.75; sh.camera.right = W * 0.75; sh.camera.top = D * 1.0; sh.camera.bottom = -D * 1.0; sh.camera.near = 1; sh.camera.far = 170;
    sc.add(moonL, moonL.target); game.sunLight = moonL;
    const flashL = new THREE.DirectionalLight(gore ? 0xff5a48 : 0xffd8d0, 0); flashL.position.set(W / 2 + 40, 90, D / 2 - 60); sc.add(flashL);
    const boltGeo = new THREE.BufferGeometry(), boltP = new Float32Array(26 * 3); boltGeo.setAttribute('position', new THREE.BufferAttribute(boltP, 3));
    const bolt = new THREE.Line(boltGeo, new THREE.LineBasicMaterial({ color: gore ? 0xff7a6a : 0xffe8e0, fog: false, transparent: true, opacity: 1 })); bolt.visible = false; bolt.frustumCulled = false; sc.add(bolt);
    const strike = () => {
      const a = rand(0, PI * 2), R = rand(160, 260); let x = W / 2 + Math.cos(a) * R, z = D / 2 + Math.sin(a) * R, y = 150;
      for (let i = 0; i < 26; i++) { boltP[i * 3] = x; boltP[i * 3 + 1] = y; boltP[i * 3 + 2] = z; x += rand(-9, 9); z += rand(-9, 9); y -= 6; }
      boltGeo.attributes.position.needsUpdate = true;
      const d = Math.min(3, R / 120), out = SS.Audio.ctx ? SS.Audio.bus(0, 0.6) : 0; // thunder rolls in after the flash
      if (out) { SS.Audio.noise(3.2, 0.2, 140, 'lowpass', d, out, 0.7, 50); SS.Audio.noise(0.5, 0.14, 700, 'lowpass', d, out, 0.7, 200); SS.Audio.tone(48, 1.6, 'sine', 0.12, 32, d + 0.05, out); }
    };

    // ---------- embers rising from the lava, ash drifting down ----------
    const N = gore ? (mobile ? 60 : 170) : mobile ? 220 : 650, ep = new Float32Array(N * 3), ev = [];
    for (let i = 0; i < N; i++) { ep[i * 3] = rand(-18, 18); ep[i * 3 + 1] = rand(0, 10); ep[i * 3 + 2] = rand(-18, 18); ev.push(rand(0.6, 1.6)); }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
    const embers = new THREE.Points(eg, new THREE.PointsMaterial({ map: dotTex(gore ? '190,24,12' : '255,140,40'), color: 0xffffff, size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    embers.frustumCulled = false; sc.add(embers);
    const NA = mobile ? 120 : 320, ap = new Float32Array(NA * 3);
    for (let i = 0; i < NA; i++) { ap[i * 3] = rand(-18, 18); ap[i * 3 + 1] = rand(0, 10); ap[i * 3 + 2] = rand(-18, 18); }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
    const ashP = new THREE.Points(ag, new THREE.PointsMaterial({ map: dotTex(gore ? '34,22,20' : '160,150,145'), color: 0xffffff, size: 0.09, transparent: true, depthWrite: false, opacity: 0.8 }));
    ashP.frustumCulled = false; sc.add(ashP);
    // smoke rising off the lava
    const smokeTex = dotTex(gore ? '46,10,8' : '60,30,28'), smokes = [];
    for (let i = 0; i < (mobile ? 4 : 9) && lavaTiles.length; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); sc.add(s);
      smokes.push({ s, t: rand(0, 6), life: rand(5, 8), x: 0, z: 0 });
    }
    const wrap = (P, i, cx, cz) => {
      const wx = P[i * 3] - cx, wz = P[i * 3 + 2] - cz;
      if (wx > 18) P[i * 3] -= 36; else if (wx < -18) P[i * 3] += 36;
      if (wz > 18) P[i * 3 + 2] -= 36; else if (wz < -18) P[i * 3 + 2] += 36;
    };

    let clock = 0, boltT = rand(4, 8), flash = 0, flashes = 0, bubbleT = 1;
    T.update = (dt) => {
      clock += dt;
      if (gore) lt.offset.set(-clock * 0.03, Math.sin(clock * 0.2) * 0.01); else lt.offset.set(clock * 0.018, clock * 0.03); // the lava (or the blood) flows
      const beat = G ? G.beat : 0;
      groundMat.emissiveIntensity = gore ? 0.28 + beat * 0.4 : 0.75 + Math.sin(clock * 0.9) * 0.2 + Math.sin(clock * 2.3) * 0.08;
      if (fleshWall) fleshWall.emissiveIntensity = 0.4 + beat * 0.9;
      obMat.emissiveIntensity = 0.75 + Math.sin(clock * 1.7) * 0.35; runeWall.emissiveIntensity = 0.7 + Math.sin(clock * 1.3 + 1) * 0.3;
      idolMat.emissiveIntensity = 0.8 + Math.sin(clock * 1.1) * 0.25;
      for (const s of sigils) { s.rotation.y += dt * 0.08; s.material.opacity = 0.62 + Math.sin(clock * 2.2) * 0.22; }
      for (const e of eyes) { const k = 0.85 + Math.sin(clock * 3) * 0.15 + Math.random() * 0.05; if (e.isSprite) e.scale.setScalar(0.6 * k); }
      for (const f of flames) f.scale.set(1, 0.75 + Math.random() * 0.5, 1);
      if (game.fires) for (const f of game.fires) { f.scale.y = f.scale.x * (0.8 + Math.random() * 0.45); f.rotation.y += dt * 3; } // brazier fires
      for (const L of lavaLights) L.intensity = (gore ? 0.75 : 1.4) + Math.sin(clock * 3 + L.position.x) * 0.25 + Math.random() * 0.15;
      for (const v of volcanoes) v.material.opacity = 0.7 + Math.sin(clock * 0.7 + v.position.x) * 0.25;
      for (const c of clouds) { c.a += c.sp * dt; c.c.position.set(W / 2 + Math.cos(c.a) * Math.cos(c.e) * 340, Math.sin(c.e) * 340, D / 2 + Math.sin(c.a) * Math.cos(c.e) * 340); }
      // embers and ash follow the camera
      const cam = game.camera.position, bx = Math.floor(cam.x / 36) * 36, bz = Math.floor(cam.z / 36) * 36;
      embers.position.set(bx, 0, bz); ashP.position.set(bx, 0, bz);
      for (let i = 0; i < N; i++) {
        let y = ep[i * 3 + 1] + dt * ev[i]; if (y > 10) y -= 10;
        ep[i * 3 + 1] = y; ep[i * 3] += Math.sin(clock * 2 + i) * dt * 0.4; ep[i * 3 + 2] += Math.cos(clock * 1.6 + i * 1.3) * dt * 0.4;
        wrap(ep, i, cam.x - bx, cam.z - bz);
      }
      eg.attributes.position.needsUpdate = true;
      for (let i = 0; i < NA; i++) {
        let y = ap[i * 3 + 1] - dt * 0.35; if (y < 0) y += 10;
        ap[i * 3 + 1] = y; ap[i * 3] += (Math.sin(clock * 0.8 + i) * 0.4 + 0.25) * dt; ap[i * 3 + 2] += Math.cos(clock * 0.7 + i * 2) * dt * 0.3;
        wrap(ap, i, cam.x - bx, cam.z - bz);
      }
      ag.attributes.position.needsUpdate = true;
      for (const m of smokes) {
        m.t += dt;
        if (m.t > m.life) { const t = pick(lavaTiles); m.t = 0; m.life = rand(5, 8); m.x = t.c * S + rand(-0.8, 0.8); m.z = t.r * S + rand(-0.8, 0.8); }
        const k = m.t / m.life; m.s.position.set(m.x + k * 1.5, 0.5 + k * 6, m.z); m.s.scale.setScalar(1.5 + k * 5); m.s.material.opacity = Math.sin(k * PI) * 0.35;
      }
      // gibbets sway and creak, the vents breathe fire, the lava falls, the gate turns
      for (const gb of gibbets) {
        gb.p.rotation.set(Math.sin(clock * gb.sp + gb.ph) * gb.amp, gb.yaw + Math.sin(clock * 0.31 + gb.ph) * 0.16, Math.sin(clock * gb.sp * 0.83 + gb.ph * 1.7) * gb.amp * 0.7);
        if ((gb.cr -= dt) <= 0) {
          gb.cr = rand(4, 10); const d = Math.hypot(gb.p.position.x - cam.x, gb.p.position.z - cam.z);
          if (d < 16 && SS.Audio.ctx) SS.Audio.creak(0, 0.08 * (1 - d / 16), SS.Audio.bus({ x: gb.p.position.x, y: 3.5, z: gb.p.position.z }, 0.35));
        }
      }
      updateVents(dt, cam);
      if (G) G.update(dt, cam, clock);
      fallT.offset.y = clock * 0.55; fallT2.offset.y = clock * 0.9;
      for (const gl of glows) gl.material.opacity = gl.userData.op * (0.8 + Math.sin(clock * 2.3 + gl.position.z) * 0.12 + Math.random() * 0.08);
      vt.rotation = clock * 0.2; vt2.rotation = -clock * 0.12; portal.material.opacity = 0.78 + Math.sin(clock * 0.8) * 0.14;
      for (const e of bigEyes) e.scale.setScalar(e.userData.s * (0.8 + Math.sin(clock * 1.3) * 0.2 + Math.random() * 0.05));
      // lightning: one or two flashes, a bolt far away, then thunder
      boltT -= dt;
      if (boltT <= 0) { boltT = gore ? rand(16, 34) : rand(7, 16); flashes = Math.random() < 0.6 ? 2 : 1; flash = 0.16; strike(); }
      if (flash > 0) {
        flash -= dt; const k = Math.max(0, flash / 0.16);
        flashL.intensity = 2.4 * k; skyMat.color.setScalar(1 + 1.6 * k); bolt.visible = k > 0.2; bolt.material.opacity = k;
        if (flash <= 0 && --flashes > 0) flash = 0.12;
      } else if (flashL.intensity) { flashL.intensity = 0; skyMat.color.setScalar(1); bolt.visible = false; }
      // the lava bubbles when you are close to it
      bubbleT -= dt;
      if (bubbleT <= 0 && lavaTiles.length && SS.Audio.ctx) {
        bubbleT = rand(0.25, 0.7);
        const t = pick(lavaTiles), x = t.c * S + rand(-0.8, 0.8), z = t.r * S + rand(-0.8, 0.8), d = Math.hypot(x - cam.x, z - cam.z);
        if (d < 14) { const out = SS.Audio.bus({ x, y: 0.2, z }, 0.3), v = 0.09 * (1 - d / 14); SS.Audio.bubble(rand(70, 150), 0, v, out); if (Math.random() < 0.4) SS.Audio.bubble(rand(150, 260), rand(0.05, 0.15), v * 0.6, out); }
      }
      moonL.castShadow = SS.settings().shadows;
    };
    return T;
  };
})(window.SS);
