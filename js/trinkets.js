// Sixteen accessories: a headgear and a back item for every collection (their shop entries are in js/data.js, SS.GEAR and SS.BACK).
// Headgear is built in the head's space (face toward +z, eyes at y 0.022, crown at about 0.14); back items in the chest's
// (bz the back's surface, fz the chest's). Glowing parts are unlit materials, never lights.
(function (SS) {
  const K = SS.trinketKit; if (!K) return;
  const { GEAR_X, BACK_X, geo, mergeParts, E, P } = K;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const MC = {}; const mat = (k, f) => MC[k] || (MC[k] = f()); // every material is shared
  const std = (c, rough = 0.8, extra) => mat('s' + c + '|' + rough + '|' + (extra ? JSON.stringify(extra) : ''), () => SS.std(c, null, rough, extra));
  const metal = (c, rough = 0.35) => std(c, rough, { metalness: 0.85 });
  const texM = (k, w, h, draw, rough = 0.8, extra, rep) => mat('t' + k, () => { const t = SS.tex(w, h, draw); if (rep) t.repeat.set(rep[0], rep[1]); return SS.std(0xffffff, t, rough, extra); });
  const glow = (c, op = 0.8) => mat('g' + c + '|' + op, () => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  const put = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); me.scale.set(sx, sy, sz); me.castShadow = true; p.add(me); return me; };
  const grp = (p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(s); p.add(g); return g; };
  const tube = (k, pts, r, seg = 18, rs = 6) => geo('tk_' + k, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, rs, false));
  const now = () => performance.now() * 0.001;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const speckle = (x, w, h, n, cols) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 2)); } };
  // the shoulder straps every back item hangs from (the same shape the others use)
  const straps = (c) => { for (const s of [-1, 1]) put(c.root, geo('bkStrap', () => new THREE.TorusGeometry(0.124, 0.006, 4, 18, Math.PI).rotateY(Math.PI / 2).scale(3, 1, 1)), c.B.leather, s * 0.1, -0.01, 0, 0, 0, 0, 1, 1, c.fem ? 0.88 : 1); };

  // ======================= Headgear =======================

  // Ward 13: a halo traction brace. A steel ring round the head, four pins screwed into the skull (a little blood where they go in), struts down to pads on the shoulders
  GEAR_X.halobrace = (g) => {
    const st = metal(0xb8bcc0, 0.3), dark = metal(0x2a2a2e, 0.5), pad = std(0x1a1a1c, 0.7), blood = std(0x5a0808, 0.25);
    const ring = grp(g, 0, 0.062, 0.004, -0.08);
    put(ring, geo('tk_haloRing', () => new THREE.TorusGeometry(0.152, 0.0075, 8, 44).rotateX(Math.PI / 2).scale(1, 1, 1.08)), st);
    for (const a of [0.78, -0.78, Math.PI - 0.85, -(Math.PI - 0.85)]) {
      const pin = grp(ring, Math.sin(a) * 0.152, 0, Math.cos(a) * 0.164, 0, a, 0);
      put(pin, geo('tk_haloPin', () => new THREE.CylinderGeometry(0.0034, 0.0024, 0.05, 8).rotateX(Math.PI / 2)), st, 0, 0, -0.022);
      put(pin, geo('tk_haloNut', () => new THREE.CylinderGeometry(0.0095, 0.0095, 0.012, 6).rotateX(Math.PI / 2)), dark, 0, 0, 0.003);
      put(pin, geo('tk_haloBlood', () => new THREE.SphereGeometry(0.0065, 8, 6)), blood, 0, -0.002, -0.046, 0, 0, 0, 1, 1.6, 0.6);
    }
    for (const s of [-1, 1]) {
      put(g, geo('tk_haloStrut2', () => new THREE.CylinderGeometry(0.0052, 0.0052, 0.27, 8)), st, s * 0.165, -0.075, -0.02, 0, 0, s * 0.12);
      put(g, geo('tk_haloPad', () => new THREE.BoxGeometry(0.06, 0.014, 0.09)), pad, s * 0.18, -0.21, -0.02);
    }
  };

  // Menacing: a paper grocery bag over the head, eyeholes torn out, a smile scrawled on in marker that runs a little red
  GEAR_X.paperbag = (g) => {
    g.userData.hideHead = true; // the face and the hair are inside
    const kraft = (x, w, h) => {
      x.fillStyle = '#a8865a'; x.fillRect(0, 0, w, h); speckle(x, w, h, 500, ['rgba(70,45,20,0.18)', 'rgba(210,180,130,0.16)']);
      x.strokeStyle = 'rgba(70,50,30,0.3)'; x.lineWidth = 1; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(rnd(0, w), 0); x.lineTo(rnd(0, w), h); x.stroke(); }
      x.fillStyle = 'rgba(60,40,20,0.18)'; x.beginPath(); x.arc(rnd(0, w), rnd(0, h), rnd(8, 18), 0, 7); x.fill(); // a grease stain
    };
    const plain = texM('bag', 128, 128, kraft, 0.95);
    const face = texM('bagFace', 256, 256, (x, w, h) => {
      kraft(x, w, h);
      const hole = (cx, cy, r) => { x.fillStyle = '#050403'; x.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, rr = r * rnd(0.75, 1.15); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85); } x.fill(); };
      hole(w * 0.34, h * 0.43, 20); hole(w * 0.66, h * 0.42, 23);
      x.strokeStyle = '#0a0a0a'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * 0.16, h * 0.6); x.quadraticCurveTo(w * 0.5, h * 0.86, w * 0.86, h * 0.57); x.stroke();
      x.lineWidth = 3; for (let i = 0; i < 9; i++) { const u = 0.24 + i * 0.065, y = h * (0.62 + Math.sin(((u - 0.16) / 0.7) * Math.PI) * 0.12); x.beginPath(); x.moveTo(w * u, y - 10); x.lineTo(w * u, y + 9); x.stroke(); } // stitches across it, like teeth
      x.fillStyle = '#7a0a0e'; for (const [u, l] of [[0.84, 40], [0.2, 26], [0.55, 18]]) { x.fillRect(w * u - 2, h * 0.6, 4, l); x.beginPath(); x.arc(w * u, h * 0.6 + l, 3.5, 0, 7); x.fill(); }
    }, 0.95);
    const inside = std(0x1a120a, 0.95);
    const bag = geo('tk_bag', () => {
      const b = new THREE.BoxGeometry(0.26, 0.31, 0.25, 5, 6, 5), p = b.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 97 + y * 61 + z * 43) * 0.5 + Math.sin(x * 37 - y * 83 + z * 19) * 0.5;
        const k = 1 + n * 0.04 + (y < -0.1 ? (-0.1 - y) * 0.7 : 0); p.setXYZ(i, x * k, y + n * 0.007, z * k);
      }
      b.computeVertexNormals(); return b;
    });
    put(g, bag, [plain, plain, plain, inside, face, plain], 0, 0.012, 0.004);
  };

  // Carnival: an organ grinder's little red fez, tipped over one ear, its tassel swinging
  GEAR_X.fez = (g, add, tint) => {
    const felt = std(tint != null ? tint : 0x8a0e14, 0.92), blk = std(0x0c0c0c, 0.8), gold = metal(0xc8a040, 0.35);
    const hat = grp(g, 0.028, 0.128, 0.004, -0.14, 0, -0.24);
    put(hat, geo('tk_fez', () => new THREE.CylinderGeometry(0.05, 0.066, 0.078, 22)), felt, 0, 0.03, 0);
    put(hat, geo('tk_fezBand', () => new THREE.CylinderGeometry(0.0665, 0.0675, 0.012, 22, 1, true)), gold, 0, -0.004, 0);
    put(hat, geo('tk_fezBtn', () => new THREE.CylinderGeometry(0.008, 0.008, 0.006, 10)), blk, 0, 0.071, 0);
    const tas = grp(hat, 0, 0.071, 0);
    const swing = put(tas, tube('fezCord', [[0, 0, 0], [0.03, 0.002, 0], [0.052, -0.012, 0], [0.058, -0.04, 0]], 0.0022, 10, 4), blk);
    put(tas, geo('tk_fezTassel', () => new THREE.ConeGeometry(0.009, 0.036, 8)), blk, 0.058, -0.058, 0, Math.PI, 0, 0);
    swing.onBeforeRender = () => { const t = now(); tas.rotation.y = Math.sin(t * 1.9) * 0.7; tas.rotation.z = Math.sin(t * 3.1) * 0.08; };
  };

  // Gothic: a widow's black velvet pillbox pinned on at an angle, a birdcage veil over the eyes, a dead moth on a pearl hatpin
  GEAR_X.pillbox = (g) => {
    const vel = std(0x0c0a0e, 0.97), pearl = std(0xf0ece4, 0.2, { metalness: 0.1 }), moth = std(0x6a5a48, 0.95, { side: THREE.DoubleSide });
    const net = texM('veil', 64, 64, (x, w, h) => {
      x.clearRect(0, 0, w, h); x.strokeStyle = '#ffffff'; x.lineWidth = 1.5;
      for (let i = -64; i < 128; i += 10) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); x.beginPath(); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); }
      x.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(rnd(0, w), rnd(0, h), 2.2, 0, 7); x.fill(); } // chenille dots
    }, 0.9, { alphaTest: 0.5, side: THREE.DoubleSide, color: 0x0a0a0c }, [5, 3]);
    const hat = grp(g, -0.05, 0.122, 0.04, -0.3, 0, 0.36);
    put(hat, geo('tk_pill', () => new THREE.CylinderGeometry(0.05, 0.052, 0.034, 24)), vel);
    put(hat, geo('tk_pillPin', () => new THREE.CylinderGeometry(0.0012, 0.0012, 0.12, 5).rotateZ(Math.PI / 2)), metal(0x9a9aa0), 0.02, 0.008, 0.012);
    put(hat, geo('tk_pillPearl', () => new THREE.SphereGeometry(0.0075, 10, 8)), pearl, 0.08, 0.008, 0.012);
    const m = grp(hat, 0.03, 0.02, 0.03, 0, 0.4, 0);
    for (const s of [-1, 1]) put(m, geo('tk_mothW', () => new THREE.CircleGeometry(0.02, 8).scale(1, 0.62, 1).translate(0.018, 0, 0).rotateX(-Math.PI / 2)), moth, 0, 0.002, 0, 0, s < 0 ? Math.PI : 0, s * 0.25);
    put(m, geo('tk_mothB', () => new THREE.CylinderGeometry(0.0035, 0.002, 0.022, 6).rotateX(Math.PI / 2)), std(0x2a2018, 0.9), 0, 0.004, 0);
    put(g, geo('tk_veil', () => new THREE.SphereGeometry(0.14, 22, 12, Math.PI / 2 - 1.05, 2.1, 0.42, 1.12)), net, 0, 0.022, 0, 0, 0, 0, 1, 1, 1.07);
  };

  // Sinister: an iron cage locked over the head, twelve bars from a collar under the jaw to a hanging ring on top, a rusted padlock at the throat
  GEAR_X.headcage = (g) => {
    const iron = metal(0x2e2a26, 0.62), rust = std(0x5a3018, 0.9, { metalness: 0.3 });
    put(g, mergeParts('tk_cage', () => {
      const parts = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a) * 1.06;
        const pts = [[0.152, -0.13], [0.166, 0.0], [0.15, 0.12], [0.09, 0.2], [0.0, 0.226]].map(([r, y]) => V(sx * r, y, cz * r));
        parts.push(P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.0042, 5, false)));
      }
      for (const [r, y, t] of [[0.152, -0.13, 0.008], [0.165, 0.02, 0.0055], [0.122, 0.15, 0.005]]) parts.push(P(new THREE.TorusGeometry(r, t, 6, 40).rotateX(Math.PI / 2).scale(1, 1, 1.06), 0, y, 0));
      parts.push(P(new THREE.TorusGeometry(0.026, 0.005, 6, 16), 0, 0.252, 0));
      return parts;
    }), iron);
    put(g, geo('tk_lock', () => new THREE.BoxGeometry(0.036, 0.032, 0.014)), rust, 0, -0.152, 0.166);
    put(g, geo('tk_shackle', () => new THREE.TorusGeometry(0.011, 0.0035, 6, 12, Math.PI)), iron, 0, -0.136, 0.166);
  };

  // Nightmares: a satin sleep mask with eyes painted on it, wide open, so it looks awake while you sleep
  GEAR_X.sleepmask = (g) => {
    const satin = texM('sleepmask', 256, 64, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d8b8c0'); gr.addColorStop(0.45, '#f0d8dc'); gr.addColorStop(1, '#c8a4ae'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      for (const cx of [w * 0.375, w * 0.625]) {
        x.fillStyle = '#f6f0ea'; x.beginPath(); x.ellipse(cx, h * 0.5, 22, 15, 0, 0, 7); x.fill();
        x.strokeStyle = 'rgba(170,20,30,0.7)'; x.lineWidth = 1; for (let i = 0; i < 6; i++) { const a = rnd(0, 7); x.beginPath(); x.moveTo(cx + Math.cos(a) * 20, h * 0.5 + Math.sin(a) * 13); x.lineTo(cx + Math.cos(a) * 11, h * 0.5 + Math.sin(a) * 7); x.stroke(); }
        x.fillStyle = '#3a1a10'; x.beginPath(); x.arc(cx, h * 0.5, 9, 0, 7); x.fill(); x.fillStyle = '#050505'; x.beginPath(); x.arc(cx, h * 0.5, 3, 0, 7); x.fill();
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx - 3, h * 0.5 - 3, 1.6, 0, 7); x.fill();
        x.strokeStyle = '#140c0e'; x.lineWidth = 2.4; x.beginPath(); x.ellipse(cx, h * 0.5, 22, 15, 0, 0, 7); x.stroke();
        x.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const a = Math.PI + 0.25 + (i / 8) * (Math.PI - 0.5); x.beginPath(); x.moveTo(cx + Math.cos(a) * 22, h * 0.5 + Math.sin(a) * 15); x.lineTo(cx + Math.cos(a) * 30, h * 0.5 + Math.sin(a) * 22); x.stroke(); }
      }
      x.strokeStyle = '#f6eaec'; x.lineWidth = 2; for (const y of [3, h - 3]) { x.beginPath(); for (let u = 0; u <= w; u += 8) x.arc(u + 4, y, 4, 0, Math.PI, y > h / 2); x.stroke(); } // lace edging
    }, 0.42, { side: THREE.DoubleSide });
    put(g, geo('tk_sleepmask', () => {
      const m = new THREE.CylinderGeometry(0.119, 0.117, 0.058, 28, 1, true, -1.2, 2.4), p = m.attributes.position; // dips over the nose, narrows towards the ears
      for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.abs(p.getX(i)) / 0.112), y = p.getY(i); p.setY(i, y * (1 - 0.38 * k) + (y < 0 ? -(1 - k) * (1 - k) * 0.012 : (1 - k) * 0.003)); }
      m.computeVertexNormals(); return m;
    }), satin, 0, 0.026, 0.002, 0, 0, 0, 1, 1, 1.09);
    put(g, geo('tk_sleepstrap', () => new THREE.TorusGeometry(0.118, 0.004, 4, 24, Math.PI).rotateX(-Math.PI / 2).scale(1, 1, 1.07)), std(0x161214, 0.6), 0, 0.03, 0);
  };

  // Everyday: a headscarf tied over a head full of pink rollers, the knot on top at the front, some curlers peeking out
  GEAR_X.curlers = (g) => {
    const scarf = texM('scarf', 128, 128, (x, w, h) => { x.fillStyle = '#2a7a8a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2ece0'; for (let y = 0; y < h; y += 16) for (let u = (y / 16) % 2 ? 8 : 0; u < w; u += 16) { x.beginPath(); x.arc(u, y, 3.4, 0, 7); x.fill(); } }, 0.85, { side: THREE.DoubleSide }, [3, 2]);
    const pink = std(0xe890b0, 0.45), pin = metal(0xc8c8cc, 0.3);
    const sc = grp(g, 0, 0.03, -0.004, -0.38);
    put(sc, geo('tk_scarf', () => new THREE.SphereGeometry(0.13, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)), scarf, 0, 0, 0, 0, 0, 0, 1, 0.98, 1.08);
    for (const s of [-1, 1]) put(sc, geo('tk_scarfLobe', () => new THREE.SphereGeometry(1, 12, 8)), scarf, s * 0.026, 0.035, 0.128, 0.3, 0, s * 0.6, 0.03, 0.017, 0.02);
    put(sc, geo('tk_scarfLobe', () => new THREE.SphereGeometry(1, 12, 8)), scarf, 0, 0.034, 0.134, 0, 0, 0, 0.014, 0.014, 0.014);
    for (let i = 0; i < 6; i++) {
      const a = -0.9 + (i / 5) * 1.8; if (Math.abs(a) < 0.2) continue;
      put(g, geo('tk_curler', () => new THREE.CylinderGeometry(0.014, 0.014, 0.034, 10).rotateZ(Math.PI / 2)), pink, Math.sin(a) * 0.12, 0.068 - Math.abs(a) * 0.03, Math.cos(a) * 0.126, 0, a, 0);
      put(g, geo('tk_curlerPin', () => new THREE.CylinderGeometry(0.0016, 0.0016, 0.04, 4).rotateZ(Math.PI / 2)), pin, Math.sin(a) * 0.127, 0.074 - Math.abs(a) * 0.03, Math.cos(a) * 0.133, 0, a, 0);
    }
  };

  // Anime: three will-o'-wisps, little ghost flames circling the head, bobbing, each with a white-hot heart
  GEAR_X.wisps = (g) => {
    const orbit = grp(g, 0, 0.06, 0);
    const flame = geo('tk_wisp', () => new THREE.LatheGeometry([[0, -0.026], [0.015, -0.021], [0.02, -0.008], [0.017, 0.012], [0.011, 0.034], [0.006, 0.058], [0.002, 0.082], [0, 0.09]].map(([r, y]) => new THREE.Vector2(r, y)), 12));
    const tongue = geo('tk_wispTongue', () => new THREE.ConeGeometry(0.007, 0.05, 6).translate(0, 0.025, 0));
    const ws = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2, w = grp(orbit, Math.sin(a) * 0.23, 0, Math.cos(a) * 0.23);
      const o = put(w, flame, glow(0x4aa8ff, 0.55), 0, 0, 0, 0, 0, 0, 1.25, 1.25, 1.25); o.castShadow = false;
      put(w, flame, glow(0xbfe8ff, 0.85), 0, -0.006, 0, 0, 0, 0, 0.6, 0.6, 0.6).castShadow = false;
      for (const s of [-1, 1]) put(w, tongue, glow(0x6ab8ff, 0.6), s * 0.011, 0.012, 0, 0, 0, s * -0.45).castShadow = false;
      put(w, geo('tk_wispHalo', () => new THREE.SphereGeometry(0.04, 12, 8)), glow(0x2a6ad8, 0.14), 0, 0.006, 0).castShadow = false;
      ws.push(w);
    }
    ws[0].children[0].onBeforeRender = () => { const t = now(); orbit.rotation.y = t * 0.9; ws.forEach((w, i) => { w.position.y = Math.sin(t * 2.2 + i * 2.1) * 0.03; w.rotation.z = Math.sin(t * 5 + i) * 0.22 - 0.25; w.scale.y = 1 + Math.sin(t * 11 + i * 3) * 0.16 + Math.sin(t * 23 + i) * 0.07; }); };
  };

  // ======================= On the back =======================

  // Ward 13: a green oxygen cylinder strapped up the spine, a gauge reading near empty, a clear line over the shoulder to a mask at the chest
  BACK_X.oxygen = (c) => {
    const { root, bz, fz } = c;
    const green = std(0x2a5a3a, 0.45, { metalness: 0.4 }), steel = metal(0xb8bcc0, 0.3), blk = std(0x111111, 0.6);
    const line = std(0xb8d8d0, 0.2, { transparent: true, opacity: 0.75 });
    const label = texM('o2label', 128, 32, (x, w, h) => { x.fillStyle = '#ece8dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e4a2e'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText('OXYGEN', w * 0.5, 14); x.fillStyle = '#8a0a10'; x.font = 'bold 9px sans-serif'; x.fillText('WARD 13 · DO NOT REMOVE', w * 0.5, 27); speckle(x, w, h, 40, ['rgba(80,60,40,0.25)']); }, 0.6);
    const dial = texM('o2dial', 64, 64, (x, w, h) => { x.fillStyle = '#ece6d4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { const a = Math.PI * 0.8 + (i / 8) * Math.PI * 1.4; x.beginPath(); x.moveTo(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26); x.lineTo(32 + Math.cos(a) * 20, 32 + Math.sin(a) * 20); x.stroke(); } x.strokeStyle = '#c01010'; x.lineWidth = 5; x.beginPath(); x.arc(32, 32, 23, Math.PI * 0.8, Math.PI * 1.15); x.stroke(); x.strokeStyle = '#111'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(Math.PI * 0.95) * 22, 32 + Math.sin(Math.PI * 0.95) * 22); x.stroke(); }, 0.4);
    const tank = grp(root, 0.02, -0.15, bz - 0.07, 0, 0, -0.06);
    put(tank, geo('tk_o2', () => new THREE.CylinderGeometry(0.055, 0.055, 0.34, 18)), green);
    put(tank, geo('tk_o2Label', () => new THREE.CylinderGeometry(0.0565, 0.0565, 0.07, 18, 1, true)), label, 0, 0.04, 0);
    put(tank, geo('tk_o2Top', () => new THREE.SphereGeometry(0.055, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2)), green, 0, 0.17, 0);
    put(tank, geo('tk_o2Bot', () => new THREE.SphereGeometry(0.055, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), green, 0, -0.17, 0);
    put(tank, geo('tk_o2Neck', () => new THREE.CylinderGeometry(0.014, 0.018, 0.045, 10)), steel, 0, 0.24, 0);
    put(tank, geo('tk_o2Wheel', () => new THREE.TorusGeometry(0.02, 0.004, 5, 14).rotateX(Math.PI / 2)), blk, 0, 0.265, 0);
    put(tank, geo('tk_o2Reg', () => new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8).rotateZ(Math.PI / 2)), steel, 0.03, 0.245, 0);
    put(tank, geo('tk_o2Gauge', () => new THREE.CylinderGeometry(0.022, 0.022, 0.012, 18).rotateX(Math.PI / 2)), [steel, steel, dial], 0.05, 0.245, -0.012);
    put(root, tube('o2line', [[0.08, 0.1, bz - 0.07], [0.1, 0.16, bz - 0.03], [0.125, 0.15, 0.02], [0.125, 0.09, fz + 0.012], [0.08, -0.02, fz + 0.024], [0.05, -0.06, fz + 0.03]], 0.004, 24), line);
    put(root, geo('tk_o2Mask', () => new THREE.ConeGeometry(0.026, 0.035, 14, 1, true).rotateX(-Math.PI / 2)), std(0xd8ece4, 0.15, { transparent: true, opacity: 0.6, side: THREE.DoubleSide }), 0.05, -0.075, fz + 0.04, 0.4, 0, 0);
    straps(c);
  };

  // Menacing: a long-handled shovel slung across the back, the blade caked in grave dirt (and something darker)
  BACK_X.shovel = (c) => {
    const { root, bz } = c;
    const wood = texM('shovelWood', 32, 128, (x, w, h) => { x.fillStyle = '#6a4a2a'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(40,25,12,0.5)'; for (let i = 0; i < 9; i++) { x.lineWidth = rnd(0.5, 1.5); x.beginPath(); const u = rnd(0, w); x.moveTo(u, 0); x.bezierCurveTo(u + rnd(-4, 4), h * 0.3, u + rnd(-4, 4), h * 0.7, u, h); x.stroke(); } }, 0.85);
    const blade = texM('shovelBlade', 64, 64, (x, w, h) => { x.fillStyle = '#5a5a58'; x.fillRect(0, 0, w, h); speckle(x, w, h, 260, ['rgba(120,60,20,0.45)', 'rgba(70,40,20,0.5)', 'rgba(30,22,14,0.6)']); x.fillStyle = 'rgba(40,28,18,0.85)'; x.fillRect(0, h * 0.55, w, h * 0.45); x.fillStyle = 'rgba(90,8,10,0.7)'; x.beginPath(); x.ellipse(w * 0.6, h * 0.5, 12, 7, 0.4, 0, 7); x.fill(); }, 0.75, { metalness: 0.4, side: THREE.DoubleSide });
    const steel = metal(0x5a5a5e, 0.5);
    const sh = grp(root, 0, -0.1, bz - 0.045, 0, 0, 0.62);
    put(sh, geo('tk_shHandle', () => new THREE.CylinderGeometry(0.012, 0.013, 0.64, 10)), wood, 0, 0.05, 0);
    put(sh, geo('tk_shGrip', () => new THREE.TorusGeometry(0.03, 0.0065, 6, 14)), wood, 0, 0.405, 0);
    put(sh, geo('tk_shSocket', () => new THREE.CylinderGeometry(0.014, 0.024, 0.07, 10)), steel, 0, -0.29, 0);
    put(sh, geo('tk_shBlade', () => {
      const b = new THREE.PlaneGeometry(0.17, 0.2, 6, 6), p = b.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setY(i, y < 0 ? y - (1 - Math.abs(x) / 0.085) * 0.035 : y); p.setZ(i, x * x * 2.2); }
      b.computeVertexNormals(); return b;
    }), blade, 0, -0.42, 0, 0, Math.PI, 0);
    for (const y of [0.18, -0.16]) put(sh, geo('tk_shLoop', () => new THREE.TorusGeometry(0.018, 0.005, 4, 12).rotateX(Math.PI / 2)), c.B.leather, 0, y, 0.004);
    straps(c);
  };

  // Carnival: a wind-up cymbal monkey riding on the shoulder, grinning, clapping its cymbals, the key turning in its back
  BACK_X.monkey = (c) => {
    const { root } = c;
    const fur = std(0x5a3a22, 0.95), cream = std(0xe8d4b0, 0.7), red = std(0x9a1018, 0.7), gold = metal(0xd0a840, 0.3), wht = std(0xf4f0e8, 0.3), blk = std(0x080808, 0.3);
    const m = grp(root, 0.13, 0.17, -0.025, 0, 0, 0, 1.15);
    put(m, mergeParts('tk_monkeyBody', () => [E(0.04, 0.05, 0.036, 0, 0, 0), ...[-1, 1].map((s) => E(0.016, 0.016, 0.04, s * 0.024, -0.045, 0.03, 0.3))]), fur);
    put(m, geo('tk_monkeyVest', () => new THREE.CylinderGeometry(0.038, 0.042, 0.05, 14, 1, true, Math.PI * 0.18, Math.PI * 1.64)), red, 0, -0.005, 0, 0, Math.PI, 0, 1.02, 1, 0.98);
    const head = grp(m, 0, 0.07, 0.004);
    put(head, geo('tk_monkeyHead', () => new THREE.SphereGeometry(0.036, 14, 10)), fur);
    put(head, mergeParts('tk_monkeyFace', () => [E(0.026, 0.02, 0.014, 0, -0.008, 0.03), ...[-1, 1].map((s) => E(0.012, 0.014, 0.006, s * 0.036, 0.002, 0))]), cream);
    for (const s of [-1, 1]) { put(head, geo('tk_monkeyEye', () => new THREE.SphereGeometry(0.0085, 10, 8)), wht, s * 0.013, 0.006, 0.03); put(head, geo('tk_monkeyPupil', () => new THREE.SphereGeometry(0.0035, 8, 6)), blk, s * 0.013, 0.006, 0.0385); }
    put(head, geo('tk_monkeyGrin', () => new THREE.BoxGeometry(0.03, 0.007, 0.004)), wht, 0, -0.014, 0.043);
    put(head, geo('tk_monkeyFez', () => new THREE.CylinderGeometry(0.012, 0.016, 0.018, 12)), red, 0.006, 0.037, 0, 0, 0, -0.25);
    const arms = [-1, 1].map((s) => { const a = grp(m, s * 0.036, 0.02, 0.008); put(a, geo('tk_monkeyArm', () => new THREE.CylinderGeometry(0.008, 0.009, 0.05, 8).rotateX(Math.PI / 2).translate(0, 0, 0.025)), fur); put(a, geo('tk_cymbal', () => new THREE.CylinderGeometry(0.026, 0.026, 0.003, 18).rotateZ(Math.PI / 2)), gold, -s * 0.004, 0, 0.055); return a; });
    const key = grp(m, 0, 0.0, -0.04);
    put(key, geo('tk_keyStem', () => new THREE.CylinderGeometry(0.003, 0.003, 0.02, 6).rotateX(Math.PI / 2)), gold, 0, 0, -0.008);
    for (const s of [-1, 1]) put(key, geo('tk_keyBow', () => new THREE.TorusGeometry(0.009, 0.0028, 5, 10)), gold, s * 0.011, 0, -0.019, 0, Math.PI / 2, 0);
    arms[0].children[0].onBeforeRender = () => { const t = now(), clap = Math.pow(Math.max(0, Math.sin(t * 7)), 3); arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.y = -s * (0.3 + clap * 0.55); }); key.rotation.z = t * 3; head.rotation.z = Math.sin(t * 3.5) * 0.12; };
  };

  // Gothic: a black cello case on the back, a broad hard shell that looms over the shoulders, silver latches, a FRAGILE sticker and an old bloody handprint
  BACK_X.cello = (c) => {
    const { root, bz } = c;
    const shell = std(0x0e0c10, 0.38), silver = metal(0xc8c8cc, 0.25);
    const cs = grp(root, 0, -0.1, bz - 0.085, 0, 0, 0.1, 0.85);
    put(cs, geo('tk_cello', () => { // the outline of a cello, extruded with rounded edges
      const W = [[-0.38, 0], [-0.36, 0.1], [-0.3, 0.155], [-0.18, 0.17], [-0.07, 0.14], [-0.01, 0.118], [0.06, 0.13], [0.13, 0.13], [0.2, 0.09], [0.26, 0.052], [0.42, 0.046], [0.47, 0.06], [0.54, 0.055], [0.58, 0.028], [0.595, 0]];
      const w = (y) => { for (let i = 1; i < W.length; i++) if (y <= W[i][0]) { const [y0, a] = W[i - 1], [y1, b] = W[i], k = (y - y0) / (y1 - y0); return a + (b - a) * (0.5 - Math.cos(k * Math.PI) / 2); } return 0; };
      const sh = new THREE.Shape(), n = 48, ys = []; for (let i = 0; i <= n; i++) ys.push(-0.38 + (i / n) * 0.975);
      sh.moveTo(0, -0.38); ys.forEach((y) => sh.lineTo(w(y), y)); ys.slice().reverse().forEach((y) => sh.lineTo(-w(y), y));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.02, bevelSegments: 3, curveSegments: 4 });
      g.translate(0, 0, -0.03); g.computeVertexNormals(); return g;
    }), shell);
    for (const [x, y] of [[0.19, -0.18], [-0.19, -0.18], [0.15, 0.1], [-0.15, 0.1], [0.066, 0.34]]) put(cs, geo('tk_latch', () => new THREE.BoxGeometry(0.006, 0.02, 0.016)), silver, x, y, 0);
    const deco = (k, draw) => texM(k, 64, 64, draw, 0.6, { transparent: true, alphaTest: 0.3 });
    put(cs, geo('tk_celloDecal', () => new THREE.PlaneGeometry(0.1, 0.1)), deco('fragile', (x, w, h) => { x.fillStyle = '#e8d8a8'; x.fillRect(4, 18, 56, 28); x.fillStyle = '#9a1010'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText('FRAGILE', 32, 37); }), 0.04, 0.1, -0.0595, 0, Math.PI, 0.2);
    put(cs, geo('tk_celloDecal', () => new THREE.PlaneGeometry(0.1, 0.1)), deco('hand', (x, w, h) => { x.fillStyle = 'rgba(110,8,12,0.85)'; x.beginPath(); x.ellipse(32, 40, 13, 15, 0, 0, 7); x.fill(); for (let i = 0; i < 4; i++) { x.save(); x.translate(20 + i * 8, 26); x.rotate((i - 1.5) * 0.12); x.fillRect(-3, -20, 6, 20); x.restore(); } x.save(); x.translate(46, 42); x.rotate(-0.9); x.fillRect(-3, -16, 6, 16); x.restore(); x.fillRect(30, 54, 3, 10); }), -0.03, -0.2, -0.0595, 0, Math.PI, -0.3);
    straps(c);
  };

  // Sinister: an iron bell hung from a bracket that rises behind the head, swinging as you move, a strip of prayer paper tied to its rim
  BACK_X.bell = (c) => {
    const { root, bz } = c;
    const iron = metal(0x2a2826, 0.55), bronze = std(0x5a4a2a, 0.5, { metalness: 0.7, side: THREE.DoubleSide }), paper = std(0xe8dcc0, 0.9, { side: THREE.DoubleSide });
    put(root, tube('bellArm', [[0, -0.2, bz - 0.04], [0, 0.05, bz - 0.07], [0, 0.3, bz - 0.1], [0, 0.5, bz - 0.11], [0, 0.53, bz - 0.17], [0, 0.5, bz - 0.22]], 0.009, 26, 6), iron);
    put(root, geo('tk_bellPlate', () => new THREE.BoxGeometry(0.1, 0.16, 0.012)), iron, 0, -0.12, bz - 0.035);
    const sw = grp(root, 0, 0.49, bz - 0.22, 0, 0, 0, 1.4);
    const bell = put(sw, geo('tk_bell', () => new THREE.LatheGeometry([[0.004, 0], [0.026, -0.004], [0.036, -0.016], [0.04, -0.045], [0.046, -0.08], [0.062, -0.108], [0.07, -0.118], [0.066, -0.122]].map(([r, y]) => new THREE.Vector2(r, y)), 20)), bronze, 0, -0.012, 0);
    put(sw, geo('tk_bellLoop', () => new THREE.TorusGeometry(0.012, 0.004, 5, 10)), iron, 0, -0.004, 0);
    put(sw, geo('tk_bellClapper', () => new THREE.SphereGeometry(0.012, 10, 8)), iron, 0, -0.118, 0);
    put(sw, geo('tk_bellRod', () => new THREE.CylinderGeometry(0.002, 0.002, 0.1, 4)), iron, 0, -0.07, 0);
    put(sw, geo('tk_bellPaper', () => new THREE.PlaneGeometry(0.018, 0.09).translate(0, -0.045, 0)), paper, 0.064, -0.122, 0.01, 0, 0.3, 0.06);
    bell.onBeforeRender = () => { const t = now(); sw.rotation.x = Math.sin(t * 1.7) * 0.22; sw.rotation.z = Math.sin(t * 1.1 + 1) * 0.12; };
    straps(c);
  };

  // Nightmares: a crib mobile on a pole over the head, slowly turning: a moon, a star, a doll's head and an eye on threads
  BACK_X.mobile = (c) => {
    const { root, bz } = c;
    const wood = std(0xe8e0d0, 0.7), thread = std(0xd8d0c0, 0.9);
    put(root, tube('mobilePole', [[0.06, -0.18, bz - 0.04], [0.07, 0.1, bz - 0.06], [0.07, 0.36, bz - 0.07], [0.05, 0.53, bz - 0.03], [0.0, 0.585, 0.0]], 0.007, 26, 6), wood);
    const hub = grp(root, 0, 0.58, 0.0);
    put(hub, geo('tk_mobArms', () => new THREE.CylinderGeometry(0.003, 0.003, 0.26, 5).rotateZ(Math.PI / 2)), wood);
    put(hub, geo('tk_mobArms', () => new THREE.CylinderGeometry(0.003, 0.003, 0.26, 5).rotateZ(Math.PI / 2)), wood, 0, 0, 0, 0, Math.PI / 2, 0);
    const ends = [[0.13, 0], [-0.13, 0], [0, 0.13], [0, -0.13]], hang = [];
    const items = [
      (p) => put(p, geo('tk_mobMoon', () => new THREE.TorusGeometry(0.028, 0.011, 6, 16, Math.PI * 1.25)), std(0xe8d898, 0.6), 0, 0, 0, 0, 0, 0.6),
      (p) => put(p, geo('tk_mobStar', () => new THREE.OctahedronGeometry(0.026, 0)), std(0xa8c0e0, 0.6), 0, 0, 0, 0, 0, 0, 1, 1, 0.35),
      (p) => { put(p, geo('tk_mobDoll', () => new THREE.SphereGeometry(0.024, 12, 10)), std(0xf0e4dc, 0.4)); for (const s of [-1, 1]) put(p, geo('tk_mobDollEye', () => new THREE.SphereGeometry(0.0045, 6, 5)), std(0x080808, 0.2), s * 0.009, 0.004, 0.021); },
      (p) => { put(p, geo('tk_mobEye', () => new THREE.SphereGeometry(0.022, 12, 10)), std(0xf4f0ea, 0.25)); put(p, geo('tk_mobIris', () => new THREE.CircleGeometry(0.01, 12)), std(0x8a0a10, 0.3), 0, 0, 0.0222); put(p, geo('tk_mobPupil', () => new THREE.CircleGeometry(0.0045, 10)), std(0x050505, 0.3), 0, 0, 0.0226); },
    ];
    ends.forEach(([x, z], i) => {
      const len = 0.07 + i * 0.02, h = grp(hub, x, 0, z);
      put(h, geo('tk_mobThread', () => new THREE.CylinderGeometry(0.0012, 0.0012, 1, 3).translate(0, -0.5, 0)), thread, 0, 0, 0, 0, 0, 0, 1, len, 1);
      const o = grp(h, 0, -len - 0.022, 0); items[i](o); hang.push(h);
    });
    hub.children[0].onBeforeRender = () => { const t = now(); hub.rotation.y = t * 0.45; hang.forEach((h, i) => { h.rotation.x = Math.sin(t * 1.3 + i) * 0.12; h.rotation.y = Math.sin(t * 0.8 + i * 2) * 0.8; }); };
  };

  // Everyday: a guitar in a battered black gig bag, slung diagonally, covered in band stickers
  BACK_X.guitar = (c) => {
    const { root, bz } = c;
    const nylon = std(0x16161a, 0.92), zip = std(0x3a3a3e, 0.6);
    const gb = grp(root, 0.0, -0.1, bz - 0.06, 0, 0, -0.38);
    put(gb, geo('tk_gigbag', () => { // the outline of a guitar in its bag: round lower bout, a waist, the long neck, the headstock
      const W = [[-0.33, 0], [-0.31, 0.1], [-0.25, 0.15], [-0.15, 0.155], [-0.06, 0.12], [-0.01, 0.105], [0.05, 0.12], [0.1, 0.1], [0.15, 0.04], [0.18, 0.035], [0.36, 0.032], [0.4, 0.048], [0.5, 0.05], [0.54, 0.03], [0.55, 0]];
      const w = (y) => { for (let i = 1; i < W.length; i++) if (y <= W[i][0]) { const [y0, a] = W[i - 1], [y1, b] = W[i], k = (y - y0) / (y1 - y0); return a + (b - a) * (0.5 - Math.cos(k * Math.PI) / 2); } return 0; };
      const sh = new THREE.Shape(), n = 44, ys = []; for (let i = 0; i <= n; i++) ys.push(-0.33 + (i / n) * 0.88);
      sh.moveTo(0, -0.33); ys.forEach((y) => sh.lineTo(w(y), y)); ys.slice().reverse().forEach((y) => sh.lineTo(-w(y), y));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 3, curveSegments: 4 });
      g.translate(0, 0, -0.025); g.computeVertexNormals(); return g;
    }), nylon);
    put(gb, geo('tk_gigPocket', () => new THREE.BoxGeometry(0.15, 0.1, 0.02)), zip, 0, -0.17, -0.055);
    const sticker = (k, draw, x, y, r, s = 1) => put(gb, geo('tk_gigSticker', () => new THREE.PlaneGeometry(0.06, 0.06)), texM(k, 64, 64, draw, 0.5, { transparent: true, alphaTest: 0.3 }), x, y, k === 'stkCircle' ? -0.0662 : -0.0515, 0, Math.PI, r, s, s, 1);
    sticker('stkSkull', (x) => { x.fillStyle = '#f0ece0'; x.beginPath(); x.arc(32, 28, 20, 0, 7); x.fill(); x.fillRect(20, 40, 24, 14); x.fillStyle = '#111'; x.beginPath(); x.arc(24, 28, 6, 0, 7); x.arc(40, 28, 6, 0, 7); x.fill(); for (let i = 0; i < 4; i++) x.fillRect(22 + i * 6, 46, 2, 8); }, 0.05, -0.08, 0.3);
    sticker('stkCircle', (x) => { x.fillStyle = '#c01020'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.fillText('LOUD', 32, 38); }, -0.06, -0.24, -0.2, 0.9);
    sticker('stkTag', (x) => { x.fillStyle = '#e8d020'; x.fillRect(4, 20, 56, 24); x.fillStyle = '#111'; x.font = 'bold 10px monospace'; x.textAlign = 'center'; x.fillText('NO SLEEP', 32, 36); }, 0.02, 0.12, 1.5, 0.8);
    straps(c);
  };

  // Anime: a white booster pack with two thrusters under it, blue flames flickering, little light strips on the panels
  BACK_X.boosters = (c) => {
    const { root, bz } = c;
    const panel = texM('booster', 128, 128, (x, w, h) => { x.fillStyle = '#eceef2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#9aa0aa'; x.lineWidth = 2; x.strokeRect(10, 10, w - 20, h - 20); x.beginPath(); x.moveTo(10, 64); x.lineTo(w - 10, 64); x.stroke(); x.fillStyle = '#d01828'; x.fillRect(10, 70, w - 20, 8); x.fillStyle = '#2a2e36'; for (let i = 0; i < 5; i++) x.fillRect(30 + i * 15, 90, 8, 22); x.fillStyle = '#2a2e36'; x.font = 'bold 12px monospace'; x.fillText('UNIT-13', 16, 30); }, 0.45);
    const plast = std(0xe4e6ea, 0.45), dark = metal(0x2a2e36, 0.4);
    const bp = grp(root, 0, -0.13, bz - 0.06);
    put(bp, geo('tk_boostBox', () => new THREE.BoxGeometry(0.22, 0.26, 0.1)), [plast, plast, plast, plast, plast, panel]);
    for (const s of [-1, 1]) {
      put(bp, geo('tk_boostFin', () => new THREE.BoxGeometry(0.008, 0.12, 0.07)), plast, s * 0.12, 0.1, -0.01, 0, 0, s * -0.5);
      put(bp, geo('tk_boostStrip', () => new THREE.BoxGeometry(0.006, 0.16, 0.004)), glow(0x4ac8ff, 0.9), s * 0.085, 0.0, -0.052).castShadow = false;
      const th = grp(bp, s * 0.065, -0.15, -0.03, 0, 0, s * -0.15);
      put(th, geo('tk_boostNoz', () => new THREE.CylinderGeometry(0.024, 0.032, 0.05, 14, 1, true)), dark);
      const f1 = put(th, geo('tk_boostFlame', () => new THREE.ConeGeometry(0.026, 0.13, 12, 1, true).rotateX(Math.PI).translate(0, -0.065, 0)), glow(0x3a9aff, 0.6), 0, -0.022, 0);
      const f2 = put(th, geo('tk_boostCore', () => new THREE.ConeGeometry(0.013, 0.07, 10).rotateX(Math.PI).translate(0, -0.035, 0)), glow(0xd8f4ff, 0.9), 0, -0.022, 0);
      f1.castShadow = f2.castShadow = false;
      f1.onBeforeRender = () => { const t = now(), k = 0.85 + Math.sin(t * 31 + s) * 0.1 + Math.sin(t * 53) * 0.06; f1.scale.set(1, k, 1); f2.scale.set(1, 0.9 + (k - 0.85) * 1.5, 1); };
    }
    straps(c);
  };
})(window.SS);
