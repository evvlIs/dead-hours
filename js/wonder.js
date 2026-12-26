// DEAD HOURS — wonder weapons: one per map, only from the Mystery Box.
// Detailed animated models, unique shots (homing ghost orbs, chain lightning, thorn roots, an atomizer ray,
// petal blades, ricocheting saw blades, an electric field, a burning skull), status effects and their sounds.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand, UP = new V3(0, 1, 0), FWD = new V3(0, 0, 1);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (n) => Math.round(n * 100) / 100;
  const arr = (v) => [r2(v.x), r2(v.y), r2(v.z)];
  const vec = (a) => new V3(a[0], a[1], a[2]);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rndDir = () => new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();

  // ---------------- shared textures and materials ----------------
  let GT = null;
  const glowTex = () => GT || (GT = new THREE.CanvasTexture(SS.canvas(64, 64, (x, s) => {
    const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.85)'); g.addColorStop(0.45, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
  })));
  const halo = (color, size, opacity = 0.85) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(size); return s;
  };
  const join = (L) => { // several small shapes as one: [[geometry, colour], ...]
    let n = 0; const G = L.map(([g, c]) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return [q, new THREE.Color(c === undefined ? 0xffffff : c)]; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2), out = new THREE.BufferGeometry(); let o = 0;
    for (const [q, c] of G) { const a = q.attributes, m = a.position.count; P.set(a.position.array, o * 3); N.set(a.normal.array, o * 3); if (a.uv) U.set(a.uv.array, o * 2); for (let i = o; i < o + m; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; } o += m; }
    for (const [k, v, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) out.setAttribute(k, new THREE.BufferAttribute(v, s));
    return out;
  };
  const planetMats = {}, planetMat = (c) => planetMats[c] || (planetMats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.1, emissive: c, emissiveIntensity: 0.25 }));
  const board = () => new THREE.CanvasTexture(SS.canvas(192, 64, (x, w, h) => { // the last departure of the day, in amber dots
    x.fillStyle = '#070503'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff9a28'; x.font = 'bold 30px sans-serif'; x.textBaseline = 'middle'; x.fillText('終電', 8, 24); x.font = 'bold 26px monospace'; x.fillText('00:13', 92, 25); x.fillStyle = '#ff4a28'; x.font = 'bold 15px sans-serif'; x.fillText('通過します', 10, 51); x.fillStyle = '#5a3410'; x.fillText('▶▶▶', 128, 51);
    x.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < w; i += 3) x.fillRect(i, 0, 1, h); for (let i = 0; i < h; i += 3) x.fillRect(0, i, w, 1);
  }));
  const starChart = () => new THREE.CanvasTexture(SS.canvas(256, 128, (x, w, h) => { // the club's own star chart
    x.fillStyle = '#141c42'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(200,170,90,.55)'; x.lineWidth = 1; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(0, i * h / 4); x.lineTo(w, i * h / 4); x.stroke(); } for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(i * w / 8, 0); x.lineTo(i * w / 8, h); x.stroke(); }
    for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(255,248,225,' + (0.3 + Math.random() * 0.7) + ')'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 0.5 + Math.random() * 1.2, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(255,230,160,.9)'; x.lineWidth = 1.4; for (let k = 0; k < 5; k++) { let px = 20 + k * 48, py = 25 + Math.random() * 70; x.beginPath(); x.moveTo(px, py); for (let i = 0; i < 4; i++) { px += 6 + Math.random() * 10; py = Math.max(8, Math.min(h - 8, py + (Math.random() - 0.5) * 44)); x.lineTo(px, py); x.fillStyle = '#fff2c0'; x.fillRect(px - 1.5, py - 1.5, 3, 3); } x.stroke(); }
    x.strokeStyle = '#c8a24a'; x.lineWidth = 4; x.strokeRect(0, 2, w, h - 4);
  }));
  const ticketTex = () => new THREE.CanvasTexture(SS.canvas(48, 256, (x, w, h) => { for (let i = 0; i < 4; i++) { const y = i * 64; x.fillStyle = '#e8dcc0'; x.fillRect(0, y, w, 63); x.fillStyle = '#7a3a2a'; x.font = 'bold 11px sans-serif'; x.fillText('黄昏', 5, y + 16); x.fillText('→ 終', 5, y + 32); x.fillStyle = '#2a2420'; x.font = '8px monospace'; x.fillText('00.13', 5, y + 46); x.fillStyle = '#1a1614'; x.beginPath(); x.arc(37, y + 44, 5, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, y + 62, w, 2); } }));
  let WM = null;
  function wmats() {
    if (WM) return WM;
    const m = SS.gunMats();
    const std = (color, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra || {}));
    const solid = (color) => new THREE.MeshBasicMaterial({ color });
    const add = (color, opacity = 0.45) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const dial = new THREE.CanvasTexture(SS.canvas(64, 64, (x, s) => { // an old milliamp gauge
      x.fillStyle = '#efe6cf'; x.fillRect(0, 0, s, s);
      x.strokeStyle = '#1a1410'; x.lineWidth = 1.5;
      for (let i = 0; i <= 10; i++) { const a = PI * 1.15 + (i / 10) * PI * 0.7; x.beginPath(); x.moveTo(32 + Math.cos(a) * 18, 40 + Math.sin(a) * 18); x.lineTo(32 + Math.cos(a) * (i % 5 ? 23 : 26), 40 + Math.sin(a) * (i % 5 ? 23 : 26)); x.stroke(); }
      x.strokeStyle = '#b01010'; x.lineWidth = 4; x.beginPath(); x.arc(32, 40, 24, PI * 1.67, PI * 1.85); x.stroke();
      x.fillStyle = '#1a1410'; x.font = 'bold 9px serif'; x.fillText('mA', 25, 54);
    }));
    const sakura = new THREE.CanvasTexture(SS.canvas(128, 128, (x, s) => { // fan paper: pink wash with falling blossoms
      const g = x.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2); g.addColorStop(0, '#ffd8e8'); g.addColorStop(0.6, '#f490b8'); g.addColorStop(1, '#d8487e');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 22; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.85)' : 'rgba(214,60,120,.55)'; const px = Math.random() * s, py = Math.random() * s; for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; x.beginPath(); x.ellipse(px + Math.cos(a) * 3, py + Math.sin(a) * 3, 3, 1.6, a, 0, PI * 2); x.fill(); } }
      x.strokeStyle = 'rgba(60,20,30,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(10, 120); x.quadraticCurveTo(50, 70, 118, 40); x.stroke(); // a branch
    }));
    WM = {
      steel: m.steel, black: m.black, rubber: m.rubber, park: m.park,
      brass: std(0xc8a24a, 0.32, 0.7), brassDark: std(0x7a5c28, 0.45, 0.6), ebony: std(0x2a1a12, 0.42, 0.05, { map: m.wood.map }),
      glass: new THREE.MeshStandardMaterial({ color: 0xbfe8e0, transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0.4, depthWrite: false }),
      ghost: solid(0xb8fff0), ghostAdd: add(0x5effc8, 0.42),
      copper: std(0xc8784a, 0.32, 0.7), steelDark: std(0x2c3036, 0.4, 0.6), bakelite: std(0x2c1810, 0.35, 0.1), ceramic: std(0xe8e2d4, 0.25, 0.05),
      hazard: std(0xd8a818, 0.5, 0.2), wireRed: std(0x8a1010, 0.5, 0.1), elec: solid(0xc8ecff), elecAdd: add(0x58b8ff, 0.4),
      bark: std(0x3b2818, 0.92, 0.0), vine: std(0x2d5422, 0.8, 0.0), leaf: std(0x3f7f2c, 0.7, 0.0, { side: THREE.DoubleSide }), moss: std(0x4a6a24, 1, 0),
      thorn: std(0x6a5a3a, 0.6, 0.0), seed: solid(0xb8ff6a), seedAdd: add(0x7dff3a, 0.4),
      chrome: std(0xd0d6de, 0.22, 0.6, { emissive: 0x15171a }), red: std(0xb3201c, 0.35, 0.35), redBakelite: std(0x8a1410, 0.3, 0.1), atom: solid(0xb6ff8a), atomAdd: add(0x5aff3a, 0.5),
      lacquer: std(0x9e1418, 0.22, 0.15), blackLacquer: std(0x120808, 0.2, 0.2), gold: std(0xe0b450, 0.3, 0.7), cord: std(0x16101a, 0.8, 0.0), ray: std(0xe8e4d8, 0.6, 0.0),
      paper: new THREE.MeshStandardMaterial({ map: sakura, transparent: true, opacity: 0.92, side: THREE.DoubleSide, roughness: 0.85 }), white: std(0xf4f0e8, 0.45, 0.0),
      petal: solid(0xffc0dc), petalAdd: add(0xff6aa8, 0.45),
      rust: std(0x6e3c22, 0.85, 0.45), blade: std(0xd4d9e0, 0.25, 0.6, { emissive: 0x101214 }), blood: std(0x5c0606, 0.25, 0.1), redPaint: std(0x8c1c12, 0.5, 0.2), redGlow: solid(0xff3020),
      cream: std(0xddd3bb, 0.5, 0.05), leather: std(0x5a3220, 0.8, 0.0), leatherDark: std(0x2a1810, 0.85, 0.0), dial: new THREE.MeshBasicMaterial({ map: dial }),
      plasma: solid(0xd8f0ff), plasmaAdd: add(0x4aa0ff, 0.5), lamp: solid(0xff2a1a),
      bone: std(0xcab994, 0.75, 0.0), boneDark: std(0x9c8a6c, 0.8, 0.0), teeth: std(0xe8dfc8, 0.5, 0.0), obsidian: std(0x150f0e, 0.25, 0.35), horn: std(0x2a1a14, 0.45, 0.1), socket: solid(0x050101),
      lava: solid(0xff7a1a), lavaAdd: add(0xff5a10, 0.55), fire: add(0xff8a20, 0.7),
      polymer: std(0xd6dce2, 0.42, 0.1), polyDark: std(0x2a3036, 0.5, 0.2), ice: solid(0xd8f6ff), iceAdd: add(0x6adfff, 0.45),
      barn: std(0x6a4a30, 0.88, 0.0, { map: m.wood.map }), shingle: std(0x3a2c26, 0.95, 0.0), shingle2: std(0x4a362c, 0.95, 0.0), twine: std(0x9a7a44, 0.95, 0.0), amber: solid(0xffa020), strawV: std(0xffffff, 0.9, 0.0, { vertexColors: true }),
      enamel: std(0x1c2f56, 0.25, 0.3), blackDS: std(0x101114, 0.5, 0.3, { side: THREE.DoubleSide }), board: new THREE.MeshBasicMaterial({ map: board() }), tickets: std(0xffffff, 0.9, 0.0, { map: ticketTex(), side: THREE.DoubleSide }),
      navy: std(0x18204a, 0.4, 0.2), chart: std(0xffffff, 0.7, 0.0, { map: starChart() }), starGlass: std(0x101c40, 0.05, 0.6, { emissive: 0x2a4aa0, emissiveIntensity: 0.5 }), sunM: solid(0xffdc80), gold2: std(0xe0b450, 0.35, 0.6, { side: THREE.DoubleSide }),
      flesh: std(0x8e1a1e, 0.24, 0.05), fleshDark: std(0x4e0c12, 0.28, 0.05), vein: std(0x3a0a26, 0.3, 0.05), gristle: std(0xb08a78, 0.45, 0.0),
      frostLabel: std(0xffffff, 0.6, 0.0, { map: new THREE.CanvasTexture(SS.canvas(64, 32, (x, w, h) => { x.fillStyle = '#e8eef2'; x.fillRect(0, 0, w, h); for (let i = -h; i < w; i += 10) { x.fillStyle = '#d0a018'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 5, 0); x.lineTo(i + 5 + 8, 8); x.lineTo(i + 8, 8); x.fill(); } x.fillStyle = '#0a2a44'; x.font = 'bold 13px sans-serif'; x.fillText('-196°C', 9, 26); })) }),
    };
    return WM;
  }
  // a toothed saw blade, lying flat (used for the Ripper and its projectiles)
  const sawGeo = (R, n) => () => {
    const s = new THREE.Shape();
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * PI * 2, a1 = ((i + 0.55) / n) * PI * 2, a2 = ((i + 1) / n) * PI * 2;
      if (i === 0) s.moveTo(Math.cos(a0) * R * 0.84, Math.sin(a0) * R * 0.84);
      s.lineTo(Math.cos(a1) * R, Math.sin(a1) * R); s.lineTo(Math.cos(a2) * R * 0.84, Math.sin(a2) * R * 0.84);
    }
    const hole = new THREE.Path(); hole.absarc(0, 0, R * 0.14, 0, PI * 2, true); s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }).rotateX(-PI / 2).translate(0, -0.002, 0);
  };

  // ======================= the guns =======================
  SS.buildWonder = function (type) {
    if (SS.ODD && SS.ODD.guns[type]) return SS.ODD.guns[type](); // js/oddguns.js
    const g = new THREE.Group(), k = SS.gunKit(g), W = wmats();
    const { box, cyl, cylY, cylX, sph, guard } = k;
    const anim = [];
    let sight = [0, 0.11, -0.05], fore = [0, 0, 0.25], mag = [0, 0.04, 0.1];
    const mesh = (geom, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = g) => { const o = new THREE.Mesh(geom, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o; };
    const ball = (r, sx, sy, sz, x, y, z, mat, parent, seg = 14) => { const o = mesh(SS.geo(`wb${r}_${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7)))), mat, x, y, z, 0, 0, 0, parent); o.scale.set(sx, sy, sz); return o; };
    const torus = (R, r, x, y, z, mat, rx = 0, ry = 0, rz = 0, arc = PI * 2, parent) => mesh(SS.geo(`wt${R}_${r}_${arc.toFixed(2)}`, () => new THREE.TorusGeometry(R, r, 6, 18, arc)), mat, x, y, z, rx, ry, rz, parent);
    const cone = (r, h, x, y, z, mat, rx = 0, ry = 0, rz = 0, parent, seg = 8) => mesh(SS.geo(`wc${r}_${h}_${seg}`, () => new THREE.ConeGeometry(r, h, seg)), mat, x, y, z, rx, ry, rz, parent);
    const aim = (o, dir) => { o.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); return o; };
    const own = (mat) => mat.clone(); // per-gun copy for materials that animate
    switch (type) {
      // ---------- Hollow Manor: a brass blunderbuss with a ghost trapped in a glass lantern ----------
      case 'wraith': {
        k.grip(W.ebony, -0.036, -0.036, { rake: 0.32, w: 0.032, h: 0.1, d: 0.044 });                                      // carved grip
        for (let i = 0; i < 3; i++) { const ly = -0.03 + i * 0.022; box(0.035, 0.005, 0.05, 0, -0.036 + ly * Math.cos(0.32), -0.037 + ly * Math.sin(0.32), W.brass, 0.32); } // bands round the grip
        k.stock(W.ebony, { w: 0.038, zf: -0.085, zb: -0.295, yt: 0.056, ytb: 0.066, yb: 0.012, ybb: -0.004 });                                      // stock
        box(0.041, 0.042, 0.05, 0, 0.034, -0.105, W.brass, -0.04);                                     // brass collar
        box(0.042, 0.072, 0.018, 0, 0.027, -0.3, W.brass, -0.04);                                      // butt plate
        cylX(0.015, 0.042, 0, 0.034, -0.2, W.brass, 16);                                                // medallions with ghost gems
        for (const s of [-1, 1]) sph(0.007, s * 0.022, 0.034, -0.2, W.ghost);
        box(0.044, 0.05, 0.13, 0, 0.048, 0.0, W.brass);                                                // receiver
        box(0.046, 0.012, 0.13, 0, 0.026, 0.0, W.ebony);
        box(0.008, 0.026, 0.014, 0, 0.083, -0.05, W.brassDark, -0.6);                                  // hammer
        guard(0.018, 0, 0.012, 0.03); k.trig(0.026, 0.012, W.brass);
        // the lantern: a glass chamber, brass caps and cage, a ghost light swirling inside
        cyl(0.05, 0.016, 0, 0.05, 0.085, W.brass, 20); cyl(0.05, 0.016, 0, 0.05, 0.235, W.brass, 20);
        cyl(0.042, 0.135, 0, 0.05, 0.16, W.glass, 20);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.26; box(0.005, 0.005, 0.14, Math.cos(a) * 0.046, 0.05 + Math.sin(a) * 0.046, 0.16, W.brassDark); }
        const core = ball(0.019, 1, 1, 1, 0, 0.05, 0.16, W.ghost);
        const hl = ball(0.032, 1, 1, 1.5, 0, 0.05, 0.16, own(W.ghostAdd));
        const wisps = [0, 1, 2].map(() => ball(0.006, 1, 1, 1, 0, 0.05, 0.16, W.ghost));
        anim.push((dt, t) => {
          const s = 1 + Math.sin(t * 5) * 0.12 + Math.sin(t * 13) * 0.05; core.scale.setScalar(s); hl.scale.set(s * 1.1, s * 1.1, s * 1.6);
          hl.material.opacity = 0.32 + Math.sin(t * 7) * 0.1;
          wisps.forEach((w, i) => { const a = t * (2.4 + i * 0.9) + i * 2.1; w.position.set(Math.cos(a) * 0.03, 0.05 + Math.sin(a * 1.3) * 0.027, 0.16 + Math.sin(a * 0.8) * 0.05); });
        });
        // barrel, rings and a flared bell
        cyl(0.014, 0.28, 0, 0.05, 0.38, W.brass, 16);
        for (const z of [0.27, 0.38, 0.49]) cyl(0.019, 0.012, 0, 0.05, z, W.brassDark, 16);
        cyl(0.017, 0.07, 0, 0.05, 0.555, W.brass, 20, 0.042);
        mesh(SS.geo('wgBell', () => new THREE.CircleGeometry(0.037, 20)), own(W.ghostAdd), 0, 0.05, 0.587);
        // sighting rib over the lantern
        box(0.006, 0.005, 0.5, 0, 0.112, 0.24, W.brass);
        for (const z of [0.04, 0.3, 0.46]) box(0.004, 0.032, 0.004, 0, 0.096, z, W.brass);
        sph(0.0045, 0, 0.118, 0.485, W.ghost);
        for (const s of [-1, 1]) box(0.005, 0.012, 0.008, s * 0.006, 0.12, -0.01, W.brass);
        box(0.03, 0.034, 0.11, 0, 0.022, 0.33, W.ebony);                                               // carved fore-grip
        for (let i = 0; i < 5; i++) torus(0.006, 0.0016, 0.036, 0.012 - i * 0.0105, 0.2, W.brassDark, 0, i % 2 ? PI / 2 : 0, PI / 2); // a little chain
        sight = [0, 0.124, -0.03]; fore = [0, 0.0, 0.33]; mag = [0, 0.05, 0.16];
        k.point('muzzle', 0, 0.05, 0.6); k.point('eject', 0.03, 0.06, 0.0);
        break;
      }
      // ---------- Juniper Court: a car battery, a porch rail and forty feet of Christmas lights ----------
      case 'blownfuse': {
        const HU = [0xff3a24, 0x38e060, 0xffc23a, 0x4a90ff], BM = HU.map((c) => solid2(c)), GM = HU.map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })), green = new THREE.MeshStandardMaterial({ color: 0x17452a, roughness: 0.85 }), flex = new THREE.MeshStandardMaterial({ color: 0x12301e, roughness: 0.6 }), tape = new THREE.MeshStandardMaterial({ color: 0x8c9298, roughness: 0.42, metalness: 0.35 }), paint = new THREE.MeshStandardMaterial({ color: 0xcfcabc, roughness: 0.6 });
        function solid2(c) { return new THREE.MeshBasicMaterial({ color: c }); }
        k.grip(W.ebony, -0.036, -0.026, { rake: 0.3, w: 0.032, h: 0.1, d: 0.044 }); k.stock(W.ebony, { w: 0.03, zf: -0.05, zb: -0.28, yt: 0.046, ytb: 0.05, yb: 0.01, ybb: -0.03 }); for (const z of [-0.1, -0.125]) box(0.034, 0.05, 0.014, 0, 0.024, z, tape); // the rail off a porch, gaffer tape
        box(0.06, 0.06, 0.15, 0, 0.022, 0.06, W.black); box(0.064, 0.01, 0.154, 0, 0.055, 0.06, W.black); for (let i = 0; i < 6; i++) cylY(0.007, 0.006, -0.015 + (i % 2) * 0.03, 0.062, 0.02 + (i >> 1) * 0.036, W.rubber, 10); box(0.001, 0.036, 0.11, 0.031, 0.022, 0.06, W.red); box(0.001, 0.01, 0.09, 0.0316, 0.03, 0.06, paint); // the battery
        for (const [s, M] of [[-1, W.wireRed], [1, W.steelDark]]) { cylY(0.008, 0.016, s * 0.021, 0.066, 0.118, W.brassDark, 12); box(0.013, 0.011, 0.036, s * 0.021, 0.074, 0.124, M, -0.3); const c = new THREE.CatmullRomCurve3([new V3(s * 0.021, 0.075, 0.138), new V3(s * 0.05, 0.078, 0.2), new V3(s * 0.05, 0.03, 0.31), new V3(s * 0.02, 0.03, 0.42)]); mesh(new THREE.TubeGeometry(c, 20, 0.0055, 7), M, 0, 0, 0); } // jump leads
        cyl(0.015, 0.34, 0, 0.045, 0.3, W.steelDark, 16); cyl(0.02, 0.02, 0, 0.045, 0.15, tape, 16); cyl(0.02, 0.02, 0, 0.045, 0.45, tape, 16); box(0.032, 0.03, 0.12, 0, 0.018, 0.29, paint); guard(0.016, 0, 0.012, 0.03); k.trig(0.024, 0.012, W.steelDark);
        torus(0.05, 0.013, 0, 0.045, 0.5, green); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; cone(0.005, 0.03, Math.cos(a) * 0.052, 0.045 + Math.sin(a) * 0.052, 0.503 + (i % 3) * 0.006 - 0.006, green, (i % 3 - 1) * 0.5, 0, a + (i % 2 ? 0.9 : -2.2), undefined, 5); } for (const s of [-1, 1]) ball(0.012, 1.5, 0.8, 0.6, s * 0.015, 0.098, 0.512, W.red); // the wreath off a front door
        const cp = []; for (let i = 0; i <= 60; i++) { const q = i / 60, a = q * PI * 2 * 6.5; cp.push(new V3(Math.cos(a) * 0.026, 0.045 + Math.sin(a) * 0.026, 0.165 + q * 0.27)); } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 150, 0.0024, 5), flex, 0, 0, 0);
        const L = []; const lamp = (x, y, z, i, s = 1) => { ball(0.0075 * s, 1, 1.35, 1, x, y, z, BM[i % 4], undefined, 8); L.push([ball(0.017 * s, 1, 1, 1, x, y, z, GM[i % 4], undefined, 8), i]); }; for (let i = 0; i < 20; i++) { const q = i / 20, a = q * PI * 2 * 6.5; lamp(Math.cos(a) * 0.034, 0.045 + Math.sin(a) * 0.034, 0.165 + q * 0.27, i); } for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + 0.2; lamp(Math.cos(a) * 0.052, 0.045 + Math.sin(a) * 0.052, 0.518, i, 1.1); } for (let i = 0; i < 4; i++) lamp(-0.041, 0.015 + (i % 2) * 0.02, -0.01 + i * 0.04, i);
        const arc = torus(0.034, 0.002, 0, 0.045, 0.505, own(W.elec)), hz = ball(0.036, 1, 1, 0.4, 0, 0.045, 0.505, own(W.elecAdd)); const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, r = i % 2 ? 0.007 : 0.017; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } mesh(new THREE.ExtrudeGeometry(st, { depth: 0.004, bevelEnabled: false }), W.gold, 0, 0.121, 0.5); box(0.006, 0.05, 0.008, 0, 0.082, -0.005, W.steelDark); torus(0.006, 0.0016, 0, 0.112, -0.005, W.steelDark); for (let i = 0; i < 9; i++) lamp(0.034 * (i % 2 ? 1 : -1), 0.057, -0.01 + i * 0.017, i, 0.9);
        anim.push((dt, t) => { GM.forEach((M, i) => { const on = Math.max(0, Math.sin(t * 7 - i * PI / 2)); M.opacity = 0.1 + on * 0.5; BM[i].color.setHex(HU[i]).multiplyScalar(0.35 + on * 0.9); }); arc.visible = Math.random() < 0.7; arc.rotation.z = rand(0, 6); hz.material.opacity = rand(0.12, 0.4); hz.scale.set(rand(0.8, 1.1), rand(0.8, 1.1), 0.4); });
        sight = [0, 0.112, -0.03]; fore = [0, -0.002, 0.29]; mag = [0, 0.02, 0.07]; k.point('muzzle', 0, 0.045, 0.54); k.point('eject', 0.04, 0.06, 0.02);
        break;
      }
      // ---------- Slackwater: the blue light off the motel porch ----------
      case 'buglamp': {
        const uv = own(new THREE.MeshBasicMaterial({ color: 0x9a60ff })), uvA = own(new THREE.MeshBasicMaterial({ color: 0x7a3cff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })), cage = new THREE.MeshStandardMaterial({ color: 0x20282a, roughness: 0.45, metalness: 0.6 }), sea = new THREE.MeshStandardMaterial({ color: 0x2c6a68, roughness: 0.5, metalness: 0.25 }), wing = own(new THREE.MeshBasicMaterial({ color: 0xc8b0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false })), crisp = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1 });
        k.grip(W.ebony, -0.036, -0.03, { rake: 0.3, w: 0.032, h: 0.1, d: 0.044 }); k.stock(W.ebony, { w: 0.026, zf: -0.05, zb: -0.2, yt: 0.03, ytb: 0.026, yb: 0.002, ybb: -0.022 }); guard(0.014, 0, 0.01, 0.03); k.trig(0.022, 0.01, W.steelDark);
        box(0.058, 0.062, 0.13, 0, 0.022, 0.05, W.black); box(0.061, 0.007, 0.133, 0, 0.0555, 0.05, W.polyDark); for (let i = 0; i < 6; i++) cylY(0.0062, 0.005, -0.014 + (i % 2) * 0.028, 0.061, 0.004 + (i >> 1) * 0.026, W.red, 10); for (const s of [-1, 1]) torus(0.012, 0.002, s * 0.02, 0.066, -0.01, W.rubber, 0, 0, 0); box(0.001, 0.034, 0.09, 0.0296, 0.02, 0.05, W.red); for (const s of [-1, 1]) cylY(0.007, 0.014, s * 0.018, 0.066, 0.09, W.brassDark, 10); // the car battery
        for (const [s, M] of [[-1, W.wireRed], [1, W.steelDark]]) mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(s * 0.018, 0.072, 0.09), new V3(s * 0.05, 0.09, 0.13), new V3(s * 0.052, 0.05, 0.17), new V3(s * 0.03, 0.045, 0.2)]), 16, 0.0045, 6), M, 0, 0, 0);
        cyl(0.044, 0.02, 0, 0.045, 0.19, sea, 22); cyl(0.036, 0.014, 0, 0.045, 0.206, cage, 22); cyl(0.044, 0.016, 0, 0.045, 0.45, sea, 22); cyl(0.034, 0.012, 0, 0.045, 0.463, cage, 22); // the two caps of the lamp, laid on its side
        for (const [x, y] of [[-0.011, 0.045], [0.011, 0.045]]) cyl(0.009, 0.236, x, y, 0.325, uv, 10); const hz = cyl(0.037, 0.236, 0, 0.045, 0.325, uvA, 16); // the tubes
        for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; cyl(0.0009, 0.25, Math.cos(a) * 0.039, 0.045 + Math.sin(a) * 0.039, 0.32, cage, 5); } for (let i = 0; i < 5; i++) torus(0.039, 0.001, 0, 0.045, 0.225 + i * 0.05, cage); // the grid that does the killing
        for (let i = 0; i < 9; i++) { const a = i * 2.3; ball(0.0035, 1, 0.7, 1.6, Math.cos(a) * 0.04, 0.045 + Math.sin(a) * 0.04, 0.23 + (i * 0.047) % 0.2, crisp, undefined, 6); }
        torus(0.016, 0.0028, 0, 0.104, 0.33, W.steel, 0, PI / 2); box(0.006, 0.014, 0.012, 0, 0.09, 0.33, W.steel); box(0.014, 0.005, 0.15, 0, -0.004, 0.32, W.ebony); for (const z of [0.25, 0.39]) box(0.01, 0.014, 0.012, 0, 0.004, z, W.steelDark); cone(0.03, 0.05, 0, 0.045, 0.492, W.brassDark, PI / 2, 0, 0, undefined, 18); torus(0.013, 0.002, 0, 0.045, 0.516, uv);
        const wg = SS.geo('wBugWing', () => { const s = new THREE.Shape(); s.moveTo(0, 0.002); s.quadraticCurveTo(0.01, 0.014, 0.02, 0.009); s.quadraticCurveTo(0.018, -0.004, 0.006, -0.01); s.lineTo(0, -0.003); return new THREE.ShapeGeometry(s, 4).rotateX(-PI / 2); }), M = [0, 1, 2].map((i) => { const o = new THREE.Group(); g.add(o); const w = [1, -1].map((s) => { const q = mesh(wg, wing, 0, 0, 0, 0, 0, 0, o); q.scale.x = s; q.castShadow = false; return q; }); ball(0.0022, 0.7, 0.7, 2.4, 0, 0, 0, W.black, o, 6); return { o, w, p: i * 2.1 }; });
        anim.push((dt, t) => { uv.color.setHex(0x9a60ff).multiplyScalar(0.92 + Math.sin(t * 5) * 0.06); uvA.opacity = 0.42 + Math.sin(t * 5) * 0.06; hz.scale.setScalar(1); for (const m of M) { const a = t * 2.1 + m.p; m.o.position.set(Math.cos(a) * 0.064, 0.05 + Math.sin(a) * 0.05, 0.33 + Math.sin(t * 1.3 + m.p) * 0.09); m.o.rotation.set(Math.sin(a) * 0.4, -a, 0); const f = Math.sin(t * 40 + m.p) * 0.9; m.w[0].rotation.z = f; m.w[1].rotation.z = -f; } });
        sight = [0, 0.112, -0.03]; fore = [0, -0.008, 0.31]; mag = [0, 0.02, 0.05]; k.point('muzzle', 0, 0.045, 0.53); k.point('eject', 0.04, 0.05, 0.02);
        break;
      }
      // ---------- Midnight School: a lab-built tesla coil gun ----------
      case 'coil': {
        box(0.05, 0.07, 0.2, 0, 0.045, 0.0, W.steelDark);                                              // receiver
        box(0.052, 0.012, 0.2, 0, 0.083, 0.0, W.copper);
        for (let i = 0; i < 5; i++) box(0.053, 0.004, 0.012, 0, 0.058, -0.07 + i * 0.03, W.black);    // vents
        k.grip(W.bakelite, -0.03, -0.045, { w: 0.034 });                                  // grip
        guard(0.018, 0, 0.006, 0.03); k.trig(0.026, 0.006, W.copper);
        k.stock(W.bakelite, { w: 0.04, zf: -0.1, zb: -0.28, yt: 0.065, ytb: 0.068, yb: 0.02, ybb: -0.006 }); box(0.044, 0.08, 0.014, 0, 0.03, -0.285, W.rubber);
        // battery pack (the fore-grip) with hazard stripes and terminals
        box(0.046, 0.05, 0.1, 0, -0.015, 0.15, W.hazard);
        for (let i = 0; i < 4; i++) box(0.047, 0.051, 0.007, 0, -0.015, 0.115 + i * 0.024, W.black, 0.6);
        for (const s of [-1, 1]) cylY(0.006, 0.014, s * 0.013, 0.016, 0.125, s < 0 ? W.wireRed : W.copper);
        // copper rod, three coils on ceramic insulators
        cyl(0.008, 0.38, 0, 0.05, 0.31, W.copper, 12);
        const glows = [];
        [0.17, 0.28, 0.39].forEach((z0, ci) => {
          for (let j = 0; j < 7; j++) torus(0.024 - ci * 0.002, 0.0038, 0, 0.05, z0 + j * 0.0085, W.copper);
          cyl(0.03 - ci * 0.002, 0.008, 0, 0.05, z0 - 0.012, W.ceramic, 16);
          glows.push(cyl(0.029 - ci * 0.002, 0.062, 0, 0.05, z0 + 0.026, own(W.elecAdd), 16));
        });
        // forked electrode muzzle with a live arc
        for (const s of [-1, 1]) { box(0.005, 0.005, 0.07, s * 0.014, 0.05, 0.53, W.copper, 0, s * 0.25); sph(0.007, s * 0.022, 0.05, 0.565, W.copper); }
        const arc = box(0.044, 0.0025, 0.0025, 0, 0.05, 0.565, W.elec);
        const spark = ball(0.012, 1.8, 1, 1, 0, 0.05, 0.565, own(W.elecAdd));
        // a vacuum tube on the left side
        const tg = new THREE.Group(); tg.position.set(-0.042, 0.082, -0.02); tg.rotation.set(-0.5, 0, 0.35); g.add(tg);
        mesh(SS.geo('wgTube', () => new THREE.CylinderGeometry(0.014, 0.014, 0.06, 14)), W.glass, 0, 0.03, 0, 0, 0, 0, tg);
        mesh(SS.geo('wgTubeCap', () => new THREE.CylinderGeometry(0.016, 0.016, 0.014, 14)), W.black, 0, 0, 0, 0, 0, 0, tg);
        const fil = mesh(SS.geo('wgFil', () => new THREE.CylinderGeometry(0.003, 0.003, 0.045, 6)), own(W.elec), 0, 0.03, 0, 0, 0, 0, tg);
        // a gauge on the right side
        cylX(0.016, 0.008, 0.028, 0.05, -0.02, W.ceramic, 18); torus(0.016, 0.002, 0.032, 0.05, -0.02, W.copper, 0, PI / 2, 0);
        const needle = new THREE.Group(); needle.position.set(0.033, 0.05, -0.02); g.add(needle);
        mesh(SS.geo('wgNeedle', () => new THREE.BoxGeometry(0.0015, 0.013, 0.002).translate(0, 0.006, 0)), W.black, 0, 0, 0, 0, 0, 0, needle);
        for (const [s, mat] of [[-1, W.wireRed], [1, W.black]]) cyl(0.003, 0.14, s * 0.019, 0.014, 0.21, mat, 6); // wires
        // sights
        box(0.016, 0.014, 0.012, 0, 0.096, -0.07, W.steelDark); torus(0.005, 0.0016, 0, 0.108, -0.07, W.steelDark);
        box(0.004, 0.03, 0.004, 0, 0.086, 0.45, W.steelDark); sph(0.003, 0, 0.103, 0.45, W.elec);
        anim.push((dt, t) => {
          glows.forEach((gl, i) => { gl.material.opacity = 0.18 + 0.22 * Math.max(0, Math.sin(t * 9 - i * 1.4)) + Math.random() * 0.06; });
          arc.visible = Math.random() < 0.6; arc.rotation.x = rand(-0.4, 0.4); spark.scale.set(rand(1.2, 2), rand(0.7, 1.2), 1); spark.material.opacity = rand(0.2, 0.55);
          fil.material.color.setHSL(0.56, 1, rand(0.6, 0.95)); needle.rotation.x = -0.6 + Math.sin(t * 3) * 0.25 + rand(-0.05, 0.05);
        });
        sight = [0, 0.108, -0.09]; fore = [0, -0.02, 0.15]; mag = [0, -0.015, 0.15];
        k.point('muzzle', 0, 0.05, 0.575); k.point('eject', 0.03, 0.06, 0.02);
        break;
      }
      // ---------- Black Forest: a living weapon of braided roots around a glowing seed ----------
      case 'thorn': {
        const root = (r, len, x, y, z, rx, ry, rz) => mesh(SS.geo(`wr${r}_${len}`, () => new THREE.CylinderGeometry(r * 0.75, r, len, 7).rotateX(PI / 2)), W.bark, x, y, z, rx, ry, rz);
        root(0.024, 0.62, 0, 0.05, 0.12, 0.02, 0.03, 0);
        root(0.014, 0.58, 0.016, 0.062, 0.1, -0.03, -0.06, 0.4);
        root(0.013, 0.55, -0.015, 0.035, 0.12, 0.05, 0.05, -0.3);
        root(0.011, 0.3, 0.0, 0.074, -0.05, 0.12, 0, 0);
        root(0.019, 0.11, 0, -0.035, -0.04, PI / 2 - 0.32, 0, 0);                                     // grip: a curled root
        for (let i = -1; i <= 1; i++) torus(0.02, 0.0032, 0, -0.035 - 0.949 * i * 0.035, -0.04 + 0.315 * i * 0.035, W.vine, PI / 2 - 0.32);
        root(0.027, 0.2, 0, 0.03, -0.26, -0.15, 0, 0); sph(0.03, 0, 0.022, -0.36, W.bark);          // stock and burl
        guard(0.018, 0, 0.012, 0.03); cone(0.004, 0.02, 0, 0.012, 0.026, W.thorn, PI * 0.9);
        // the seed pod held in a cage of roots
        const pod = ball(0.033, 1, 1, 1.35, 0, 0.06, 0.12, W.seed);
        const podGlow = ball(0.05, 1, 1, 1.3, 0, 0.06, 0.12, own(W.seedAdd));
        for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + 0.3; root(0.0055, 0.11, Math.cos(a) * 0.043, 0.06 + Math.sin(a) * 0.043, 0.12, 0, 0, 0); }
        // thorns everywhere
        for (const [x, y, z] of [[0.02, 0.07, -0.1], [-0.022, 0.06, -0.05], [0.024, 0.04, 0.03], [-0.02, 0.075, 0.22], [0.02, 0.07, 0.27], [0.0, 0.08, 0.33], [-0.024, 0.04, 0.36], [0.022, 0.03, 0.2], [0.0, 0.02, 0.25], [0.0, 0.01, -0.15], [0.02, 0.05, -0.22], [-0.02, 0.04, -0.3], [0.028, 0.04, -0.27], [-0.026, 0.055, 0.06]]) {
          aim(cone(0.0045, 0.03, x, y, z, W.thorn), new V3(x * 30, (y - 0.05) * 30, rand(-0.4, 0.4)));
        }
        const leaves = [];
        for (const [x, y, z, ry, rz] of [[0.032, 0.062, 0.38, 0.5, 0.3], [-0.032, 0.05, 0.4, -0.5, -0.4], [0.026, 0.035, -0.12, 0.8, 0.2], [-0.028, 0.07, 0.02, -0.7, 0.5], [0.03, 0.075, 0.24, 0.3, 0.6]]) {
          const lf = ball(0.032, 0.42, 0.07, 1, x, y, z, W.leaf); lf.rotation.set(0.2, ry, rz); leaves.push([lf, rz]);
        }
        for (let i = 0; i < 6; i++) ball(0.011, 1, 0.55, 1, (i % 2 ? 1 : -1) * 0.02, 0.07 - (i % 3) * 0.02, -0.2 + i * 0.1, W.moss);
        // muzzle: a flower of bark petals around a glowing throat
        for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; aim(cone(0.011, 0.05, Math.cos(a) * 0.026, 0.05 + Math.sin(a) * 0.026, 0.455, W.bark), new V3(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.8)); }
        const throat = ball(0.017, 1, 1, 1, 0, 0.05, 0.445, own(W.seedAdd));
        sph(0.008, 0, 0.088, -0.05, W.bark); cone(0.004, 0.026, 0, 0.09, 0.4, W.seed);               // sights: a knot and a glowing thorn
        anim.push((dt, t) => {
          const s = 1 + Math.sin(t * 3.2) * 0.07; pod.scale.set(s, s, s * 1.35); podGlow.scale.set(s * 1.1, s * 1.1, s * 1.45);
          podGlow.material.opacity = 0.28 + Math.sin(t * 3.2) * 0.12; throat.material.opacity = 0.3 + Math.sin(t * 4.1 + 1) * 0.12;
          for (const [lf, rz] of leaves) lf.rotation.z = rz + Math.sin(t * 1.7 + rz * 5) * 0.08;
        });
        sight = [0, 0.1, -0.06]; fore = [0, 0.02, 0.3]; mag = [0, 0.06, 0.12];
        k.point('muzzle', 0, 0.05, 0.48); k.point('eject', 0.03, 0.06, 0.1);
        break;
      }
      // ---------- Quarantine Town: a 1950s atomic ray gun ----------
      case 'atomizer': {
        ball(0.048, 1, 0.92, 1.35, 0, 0.055, -0.03, W.chrome, g, 22);                                   // chrome bulb
        cyl(0.018, 0.03, 0, 0.055, -0.1, W.chrome, 18, 0.03);                                         // tail
        sph(0.008, 0, 0.055, -0.118, W.atom);
        k.shape([[-0.045, 0.08], [-0.1, 0.08], [-0.124, 0.135, 0.006], [-0.102, 0.135, 0.004]], 0.004, W.red, { b: 0.0012 }); // swept tail fins
        for (const s of [-1, 1]) k.shape([[-0.045, 0.03], [-0.1, 0.03], [-0.122, 0.078, 0.006], [-0.1, 0.078, 0.004]], 0.004, W.red, { b: 0.0012, y: 0.055, rz: s * (-PI / 2 + 0.35) });
        k.grip(W.redBakelite, -0.035, -0.035, { h: 0.09, d: 0.044 });                              // grip with chrome bands
        for (let i = 0; i < 3; i++) { const ly = -0.03 + i * 0.024; box(0.035, 0.006, 0.05, 0, -0.035 + ly * Math.cos(0.3), -0.036 + ly * Math.sin(0.3), W.chrome, 0.3); }
        guard(0.018, 0, 0.012, 0.03); k.trig(0.026, 0.012, W.red);
        cyl(0.016, 0.26, 0, 0.055, 0.17, W.chrome, 18);                                                // barrel
        const rings = [];
        [[0.09, 0.042], [0.15, 0.036], [0.21, 0.03]].forEach(([z, r]) => { cyl(r, 0.006, 0, 0.055, z, W.chrome, 24); rings.push(torus(r - 0.008, 0.0025, 0, 0.055, z + 0.012, own(W.atomAdd))); });
        box(0.004, 0.004, 0.22, 0, 0.073, 0.18, W.red);
        cyl(0.02, 0.05, 0, 0.055, 0.325, W.chrome, 18, 0.007);                                        // emitter
        sph(0.009, 0, 0.055, 0.352, W.atom); const tipGlow = ball(0.02, 1, 1, 1, 0, 0.055, 0.352, own(W.atomAdd));
        // the atom: a glass globe with a glowing nucleus and three electrons
        cylY(0.012, 0.012, 0, 0.083, 0.0, W.chrome, 14);
        ball(0.024, 1, 1, 1, 0, 0.104, 0.0, W.glass, g, 18);
        const nuc = sph(0.008, 0, 0.104, 0.0, W.atom);
        const orbit = [[PI / 2, 0], [PI / 2, PI / 3], [PI / 2, -PI / 3]];
        orbit.forEach(([rx, ry]) => torus(0.017, 0.0008, 0, 0.104, 0.0, own(W.atomAdd), rx, ry, 0));
        const el = orbit.map(() => sph(0.0035, 0, 0.104, 0, W.atom));
        torus(0.008, 0.0016, 0, 0.13, 0.27, W.chrome); cylY(0.002, 0.05, 0, 0.097, 0.27, W.chrome, 6); // ring sight
        for (const s of [-1, 1]) box(0.004, 0.03, 0.006, s * 0.005, 0.115, -0.06, W.chrome);
        anim.push((dt, t) => {
          el.forEach((e, i) => { const a = t * 6 + i * 2.1, ry = orbit[i][1]; const lx = Math.cos(a) * 0.017, lz = Math.sin(a) * 0.017; e.position.set(lx * Math.cos(ry), 0.104 + lz * Math.sin(ry) * 0.9, -lx * Math.sin(ry) * 0.2 + lz * 0.4); });
          nuc.scale.setScalar(1 + Math.sin(t * 12) * 0.15);
          rings.forEach((r, i) => { r.material.opacity = 0.3 + 0.3 * Math.max(0, Math.sin(t * 6 - i * 1.2)); });
          tipGlow.material.opacity = 0.35 + Math.sin(t * 9) * 0.15;
        });
        sight = [0, 0.13, -0.08]; fore = [0, 0.02, 0.17]; mag = [0, 0.104, 0.0];
        k.point('muzzle', 0, 0.055, 0.365); k.point('eject', 0.03, 0.06, 0.0);
        break;
      }
      // ---------- Sakura Shrine: a lacquered war fan that throws blades of blossom ----------
      case 'kitsune': {
        box(0.04, 0.05, 0.22, 0, 0.05, 0.02, W.lacquer);
        box(0.042, 0.007, 0.22, 0, 0.078, 0.02, W.gold); box(0.042, 0.006, 0.22, 0, 0.024, 0.02, W.gold);
        box(0.03, 0.1, 0.04, 0, -0.035, -0.04, W.ray, 0.3);                                            // ray-skin grip
        for (let i = 0; i < 5; i++) box(0.032, 0.012, 0.042, 0, -0.075 + i * 0.02, -0.052 + i * 0.0065, W.cord, 0.3 + (i % 2 ? 0.5 : -0.5)); // cord wrap
        box(0.034, 0.014, 0.046, 0, -0.088, -0.067, W.gold, 0.3);
        guard(0.018, 0, 0.012, 0.03); k.trig(0.026, 0.012, W.gold);
        k.stock(W.lacquer, { w: 0.034, zf: -0.08, zb: -0.258, yt: 0.064, ytb: 0.066, yb: 0.022, ybb: 0.006 }); box(0.036, 0.062, 0.014, 0, 0.036, -0.262, W.gold, -0.05);
        cyl(0.046, 0.006, 0, 0.05, 0.134, W.blackLacquer, 24); torus(0.046, 0.0022, 0, 0.05, 0.137, W.gold); // round guard
        // a fox mask on the left of the stock
        const fox = new THREE.Group(); fox.position.set(-0.021, 0.045, -0.15); fox.rotation.y = -PI / 2; g.add(fox);
        ball(0.026, 1, 1.15, 0.4, 0, 0, 0, W.white, fox, 16);
        for (const s of [-1, 1]) cone(0.009, 0.024, s * 0.016, 0.03, 0, W.white, 0, 0, -s * 0.35, fox);
        for (const s of [-1, 1]) mesh(SS.geo('wgSlit', () => new THREE.BoxGeometry(0.012, 0.0025, 0.002)), W.red, s * 0.01, 0.006, 0.011, 0, 0, s * 0.3, fox);
        mesh(SS.geo('wgMark', () => new THREE.BoxGeometry(0.003, 0.012, 0.002)), W.red, 0, 0.019, 0.011, 0, 0, 0, fox);
        ball(0.009, 0.9, 0.7, 1, 0, -0.012, 0.01, W.white, fox); ball(0.003, 1, 1, 1, 0, -0.012, 0.019, W.black, fox);
        // the war fan: lacquer ribs and sakura paper, open in front of the gun
        const fan = new THREE.Group(); fan.position.set(0, 0.045, 0.15); g.add(fan);
        const paper = mesh(SS.geo('wgFanPaper', () => new THREE.RingGeometry(0.05, 0.2, 28, 1, PI + 0.42, PI - 0.84).rotateX(-PI / 2)), W.paper, 0, 0, 0, 0, 0, 0, fan);
        for (let i = 0; i < 9; i++) {
          const a = -(PI / 2 - 0.42) + (i / 8) * (PI - 0.84), outer = i === 0 || i === 8;
          mesh(SS.geo(outer ? 'wgRibO' : 'wgRib', () => new THREE.BoxGeometry(outer ? 0.007 : 0.0035, outer ? 0.006 : 0.003, 0.205)), outer ? W.blackLacquer : W.lacquer, Math.sin(a) * 0.1, 0.002, Math.cos(a) * 0.1, 0, a, 0, fan);
          if (outer) mesh(SS.geo('wgRibTip', () => new THREE.BoxGeometry(0.009, 0.008, 0.02)), W.gold, Math.sin(a) * 0.2, 0.002, Math.cos(a) * 0.2, 0, a, 0, fan);
        }
        mesh(SS.geo('wgRivet', () => new THREE.CylinderGeometry(0.009, 0.009, 0.014, 12)), W.gold, 0, 0.002, 0, 0, 0, 0, fan);
        const crystal = mesh(SS.geo('wgCrystal', () => new THREE.OctahedronGeometry(0.016, 0)), W.petal, 0, 0.072, 0.15); crystal.scale.set(1, 1.6, 1);
        const cGlow = ball(0.03, 1, 1.4, 1, 0, 0.072, 0.15, own(W.petalAdd));
        box(0.003, 0.04, 0.003, 0, -0.11, -0.072, W.gold); const tassel = cone(0.009, 0.035, 0, -0.145, -0.072, W.red, PI);
        for (const s of [-1, 1]) box(0.005, 0.014, 0.008, s * 0.006, 0.09, -0.06, W.gold);
        anim.push((dt, t) => {
          crystal.rotation.y += dt * 2.2; cGlow.material.opacity = 0.32 + Math.sin(t * 4) * 0.14;
          paper.scale.set(1 + Math.sin(t * 2) * 0.015, 1, 1 + Math.sin(t * 2) * 0.015); tassel.rotation.z = Math.sin(t * 2.3) * 0.25;
        });
        sight = [0, 0.1, -0.07]; fore = [0, 0.012, 0.09]; mag = [0, 0.072, 0.15];
        k.point('muzzle', 0, 0.045, 0.33); k.point('eject', 0.03, 0.06, 0.02);
        break;
      }
      // ---------- Slaughterhouse 9: a butcher's motor saw that launches its blades ----------
      case 'bonesaw': {
        box(0.06, 0.07, 0.17, 0, 0.055, 0.02, W.rust);                                                 // motor housing
        for (let i = 0; i < 6; i++) box(0.05, 0.012, 0.005, 0, 0.096, -0.04 + i * 0.022, W.steelDark);
        for (const sx of [-1, 1]) for (const z of [-0.05, 0.09]) sph(0.004, sx * 0.031, 0.08, z, W.steelDark);
        cylX(0.016, 0.012, 0.035, 0.06, -0.03, W.steelDark, 16); box(0.004, 0.004, 0.024, 0.046, 0.06, -0.03, W.black); // pull start
        cyl(0.008, 0.08, -0.035, 0.078, -0.02, W.steelDark, 10); cyl(0.011, 0.02, -0.035, 0.078, -0.066, W.black, 10); // exhaust
        k.grip(W.rubber, -0.03, -0.045);                                   // grip
        guard(0.018, 0, 0.012, 0.03); k.trig(0.026, 0.012, W.redPaint);
        for (const s of [-1, 1]) box(0.004, 0.004, 0.2, s * 0.02, 0.05, -0.16, W.steelDark);         // skeleton stock
        box(0.05, 0.065, 0.012, 0, 0.042, -0.262, W.rubber);
        cyl(0.022, 0.08, 0, -0.005, 0.08, W.redPaint, 14); cyl(0.008, 0.01, 0, -0.005, 0.125, W.black, 10); // fuel tank
        box(0.03, 0.022, 0.16, 0, 0.035, 0.17, W.steelDark);                                           // arm
        cylY(0.012, 0.03, 0, 0.035, 0.3, W.steelDark);
        const blade = new THREE.Group(); blade.position.set(0, 0.035, 0.3); g.add(blade);
        mesh(SS.geo('wgSaw', sawGeo(0.085, 24)), W.blade, 0, 0, 0, 0, 0, 0, blade);
        for (let i = 0; i < 5; i++) { const a = rand(0, PI * 2), r = rand(0.03, 0.07); mesh(SS.geo('wgSmear', () => new THREE.CircleGeometry(0.013, 8).rotateX(-PI / 2)), W.blood, Math.cos(a) * r, 0.0025, Math.sin(a) * r, 0, 0, 0, blade).scale.set(rand(0.6, 1.4), 1, rand(0.6, 1.6)); }
        mesh(SS.geo('wgNut', () => new THREE.CylinderGeometry(0.012, 0.012, 0.012, 6)), W.steel, 0, 0.006, 0, 0, 0, 0, blade);
        mesh(SS.geo('wgGuard', () => new THREE.CylinderGeometry(0.096, 0.096, 0.026, 24, 1, true, PI / 2, PI)), new THREE.MeshStandardMaterial({ color: 0x6e3c22, roughness: 0.85, metalness: 0.45, side: THREE.DoubleSide }), 0, 0.04, 0.3);
        mesh(SS.geo('wgGuardTop', () => new THREE.CircleGeometry(0.096, 24, 0, PI).rotateX(-PI / 2)), W.rust, 0, 0.053, 0.3);
        box(0.003, 0.036, 0.003, 0.1, 0.022, 0.3, W.steel); torus(0.012, 0.0024, 0.1, -0.006, 0.3, W.steel, 0, PI / 2, -PI / 2, PI * 1.35); // meat hook
        for (let i = 0; i < 6; i++) torus(0.007, 0.0018, -0.034, 0.03 - Math.sin((i / 5) * PI) * 0.02, -0.02 + i * 0.022, W.steelDark, 0, i % 2 ? PI / 2 : 0, PI / 2); // chain
        box(0.026, 0.07, 0.03, 0, -0.012, 0.2, W.rubber, -0.15);                                       // fore grip
        for (const s of [-1, 1]) box(0.004, 0.022, 0.006, s * 0.006, 0.112, -0.04, W.steelDark);
        box(0.004, 0.068, 0.004, 0, 0.087, 0.215, W.steelDark); sph(0.003, 0, 0.121, 0.215, W.redGlow);
        anim.push((dt) => { blade.rotation.y -= dt * 30; });
        sight = [0, 0.122, -0.07]; fore = [0, -0.02, 0.2]; mag = [0, -0.005, 0.08];
        k.point('muzzle', 0, 0.035, 0.39); k.point('eject', 0.03, 0.08, 0.0);
        break;
      }
      // ---------- Ward 13: an electroshock machine with two paddles ----------
      case 'therapy': {
        box(0.07, 0.08, 0.17, 0, 0.05, 0.02, W.cream);
        for (const s of [-1, 1]) for (const yy of [-1, 1]) box(0.006, 0.006, 0.172, s * 0.035, 0.05 + yy * 0.04, 0.02, W.chrome);
        for (const z of [-0.03, 0.08]) { box(0.074, 0.084, 0.014, 0, 0.05, z, W.leather); box(0.012, 0.016, 0.016, 0.038, 0.05, z, W.brass); }
        for (const z of [0.0, 0.045]) { cylX(0.011, 0.01, 0.04, 0.068, z, W.bakelite, 14); box(0.002, 0.007, 0.0015, 0.0455, 0.072, z, W.white); }
        const lamp = sph(0.007, 0.036, 0.028, 0.1, own(W.lamp));
        const gauge = new THREE.Group(); gauge.position.set(0, 0.098, -0.045); gauge.rotation.x = -0.6; g.add(gauge);
        mesh(SS.geo('wgGaugeBody', () => new THREE.CylinderGeometry(0.023, 0.023, 0.012, 20)), W.chrome, 0, 0, 0, 0, 0, 0, gauge);
        mesh(SS.geo('wgGaugeFace', () => new THREE.CircleGeometry(0.019, 20).rotateX(-PI / 2)), W.dial, 0, 0.0065, 0, 0, 0, 0, gauge);
        const needle = new THREE.Group(); needle.position.set(0, 0.007, 0.003); gauge.add(needle);
        mesh(SS.geo('wgGNeedle', () => new THREE.BoxGeometry(0.0013, 0.0008, 0.016).translate(0, 0, -0.008)), W.black, 0, 0, 0, 0, 0, 0, needle);
        cyl(0.013, 0.12, 0, 0.1, 0.08, W.glass, 14); cyl(0.0148, 0.012, 0, 0.1, 0.02, W.chrome, 14); cyl(0.0148, 0.012, 0, 0.1, 0.14, W.chrome, 14);
        const plasma = cyl(0.005, 0.1, 0, 0.1, 0.08, W.plasma, 8); const pGlow = cyl(0.011, 0.1, 0, 0.1, 0.08, own(W.plasmaAdd), 10);
        k.grip(W.bakelite, -0.03, -0.045); guard(0.018, 0, 0.01, 0.03); k.trig(0.026, 0.01, W.brass);
        k.stock(W.leather, { w: 0.04, zf: -0.07, zb: -0.228, yt: 0.07, ytb: 0.072, yb: 0.016, ybb: 0.006 }); box(0.044, 0.07, 0.03, 0, 0.04, -0.24, W.leatherDark);
        for (const s of [-1, 1]) {
          cyl(0.009, 0.15, s * 0.026, 0.045, 0.18, W.bakelite, 10);
          cyl(0.024, 0.008, s * 0.026, 0.045, 0.26, W.chrome, 20); cyl(0.019, 0.003, s * 0.026, 0.045, 0.265, W.copper, 20);
          for (let i = 0; i < 8; i++) torus(0.007, 0.0017, s * 0.026, 0.021, 0.105 + i * 0.011, s < 0 ? W.wireRed : W.black);
        }
        const arc = box(0.05, 0.002, 0.002, 0, 0.045, 0.27, W.plasma); const arcGlow = ball(0.014, 1.9, 0.7, 0.7, 0, 0.045, 0.27, own(W.plasmaAdd));
        for (const s of [-1, 1]) box(0.004, 0.04, 0.006, s * 0.006, 0.112, -0.06, W.chrome);
        box(0.052, 0.004, 0.006, 0, 0.07, 0.23, W.chrome); box(0.004, 0.06, 0.004, 0, 0.1, 0.23, W.chrome); sph(0.003, 0, 0.13, 0.23, W.plasma);
        let blink = 0;
        anim.push((dt, t) => {
          needle.rotation.y = Math.sin(t * 2.1) * 0.7 + Math.sin(t * 13) * 0.08;
          plasma.scale.set(rand(0.6, 1.4), 1, rand(0.6, 1.4)); pGlow.material.opacity = rand(0.3, 0.6);
          arc.visible = Math.random() < 0.55; arc.rotation.x = rand(-0.5, 0.5); arcGlow.material.opacity = rand(0.15, 0.5);
          blink += dt; lamp.material.color.setHex(Math.sin(blink * 5) > 0 ? 0xff2a1a : 0x401010);
        });
        sight = [0, 0.134, -0.08]; fore = [0, -0.005, 0.1]; mag = [0, 0.1, 0.08];
        k.point('muzzle', 0, 0.045, 0.28); k.point('eject', 0.04, 0.06, 0.02);
        break;
      }
      // ---------- Ravenmoor: a cryogenic lance from the lab under the city ----------
      case 'cryo': {
        k.shape([[-0.09, 0.016], [0.15, 0.016], [0.15, 0.058, 0.006], [0.128, 0.084, 0.01], [-0.07, 0.084, 0.01], [-0.09, 0.068, 0.012]], 0.05, W.polymer, { b: 0.006 }); // white lab-grade body
        box(0.052, 0.012, 0.24, 0, 0.022, 0.03, W.polyDark);
        for (const s of [-1, 1]) { box(0.002, 0.008, 0.18, s * 0.026, 0.066, 0.03, own(W.iceAdd)); }    // cyan status strips
        mesh(SS.geo('wgLabel', () => new THREE.PlaneGeometry(0.06, 0.03)), W.frostLabel, 0.0262, 0.04, -0.02, 0, PI / 2, 0); // "-196°C" warning label
        k.grip(W.polyDark, -0.03, -0.045); guard(0.018, 0, 0.012, 0.03); k.trig(0.026, 0.012, W.steelDark);
        k.shape([[-0.085, 0.08], [-0.285, 0.086, 0.01], [-0.29, 0.012, 0.01], [-0.12, 0.022, 0.02], [-0.085, 0.032]], 0.03, W.polymer, { b: 0.005, holes: [[[-0.105, 0.066], [-0.265, 0.07], [-0.268, 0.03], [-0.125, 0.038]]], hr: 0.008 }); box(0.044, 0.08, 0.014, 0, 0.05, -0.29, W.polyDark); // skeletal stock
        // the cryo canister on the left side: frosted glass, a swirling white core, steel caps and hoses
        cyl(0.024, 0.13, -0.05, 0.05, 0.05, W.glass, 16);
        for (const z of [-0.018, 0.118]) cyl(0.027, 0.012, -0.05, 0.05, z, W.steel, 16);
        const core = cyl(0.014, 0.12, -0.05, 0.05, 0.05, own(W.iceAdd), 10);
        const swirl = [0, 1, 2].map(() => ball(0.006, 1, 1, 1, -0.05, 0.05, 0.05, W.ice));
        torus(0.03, 0.004, -0.03, 0.05, 0.13, W.polyDark, 0, PI / 2, 0, PI);                           // coolant hose into the barrel
        // barrel: steel with frost-rimmed cooling fins, ending in a glowing nozzle
        cyl(0.012, 0.24, 0, 0.055, 0.27, W.steel, 14);
        for (let i = 0; i < 6; i++) { cyl(0.024, 0.004, 0, 0.055, 0.17 + i * 0.03, W.steel, 18); torus(0.024, 0.0018, 0, 0.055, 0.17 + i * 0.03, W.ice); }
        cyl(0.016, 0.03, 0, 0.055, 0.405, W.steelDark, 14, 0.022); const nozzle = torus(0.017, 0.003, 0, 0.055, 0.42, own(W.iceAdd)); const mist = ball(0.02, 1, 1, 1.4, 0, 0.055, 0.43, own(W.iceAdd));
        box(0.018, 0.04, 0.1, 0, 0.005, 0.18, W.polyDark);                                             // fore grip
        torus(0.009, 0.0016, 0, 0.11, 0.25, own(W.iceAdd)); cylY(0.002, 0.03, 0, 0.09, 0.25, W.steelDark, 6); // holo ring sight
        for (const s of [-1, 1]) box(0.004, 0.022, 0.006, s * 0.006, 0.097, -0.06, W.steelDark);
        anim.push((dt, t) => {
          swirl.forEach((w, i) => { const a = t * (3 + i) + i * 2.1; w.position.set(-0.05 + Math.cos(a) * 0.012, 0.05 + Math.sin(a) * 0.012, 0.05 + Math.sin(a * 0.7) * 0.05); });
          core.material.opacity = 0.35 + Math.sin(t * 4) * 0.12; nozzle.material.opacity = 0.4 + Math.sin(t * 7) * 0.2; mist.scale.set(1 + Math.sin(t * 5) * 0.2, 1, 1.4 + Math.random() * 0.3);
        });
        sight = [0, 0.11, -0.07]; fore = [0, -0.01, 0.18]; mag = [-0.05, 0.05, 0.05];
        k.point('muzzle', 0, 0.055, 0.44); k.point('eject', 0.03, 0.06, 0.02);
        break;
      }
      // ---------- Hellmouth: a bone-and-obsidian demon gun with a burning skull ----------
      case 'hellfire': {
        box(0.042, 0.06, 0.24, 0, 0.05, 0.03, W.obsidian);
        for (const s of [-1, 1]) for (const [y, z, rx] of [[0.06, -0.04, 0.4], [0.045, 0.03, -0.3], [0.058, 0.1, 0.5], [0.04, 0.12, -0.6]]) box(0.002, 0.003, 0.05, s * 0.0215, y, z, W.lava, rx);
        for (let i = 0; i < 6; i++) { const z = -0.17 + i * 0.058; box(0.018, 0.009, 0.026, 0, 0.0845, z, W.boneDark); aim(cone(0.0035, 0.012, 0, 0.093, z - 0.004, W.boneDark), new V3(0, 1, -0.6)); } // a spine along the top
        k.stock(W.obsidian, { w: 0.036, zf: -0.08, zb: -0.276, yt: 0.066, ytb: 0.07, yb: 0.02, ybb: 0.0 }); box(0.04, 0.07, 0.014, 0, 0.035, -0.28, W.bone);
        for (const s of [-1, 1]) { // curling horns sweeping back from the stock
          const p = new V3(s * 0.02, 0.06, -0.25), d = new V3(s * 0.4, 0.5, -0.75).normalize();
          for (let i = 0; i < 4; i++) {
            const r = 0.012 * (1 - i * 0.2), len = 0.042;
            aim(mesh(SS.geo(`wgHorn${i}`, () => new THREE.CylinderGeometry(r * 0.78, r, len, 8)), W.horn, p.x + d.x * len / 2, p.y + d.y * len / 2, p.z + d.z * len / 2), d);
            p.addScaledVector(d, len); d.applyAxisAngle(new V3(1, 0, 0), 0.6).normalize();
          }
          aim(cone(0.006, 0.03, p.x + d.x * 0.015, p.y + d.y * 0.015, p.z + d.z * 0.015, W.horn), d);
        }
        k.grip(W.leatherDark, -0.03, -0.045);
        for (let i = 0; i < 4; i++) { const ly = -0.036 + i * 0.022; box(0.035, 0.004, 0.052, 0, -0.03 + ly * Math.cos(0.3), -0.046 + ly * Math.sin(0.3), W.bone, 0.3); }
        sph(0.012, 0, -0.082, -0.062, W.bone);
        torus(0.018, 0.0028, 0, 0.012, 0.03, W.bone, 0, PI / 2, PI, PI); aim(cone(0.004, 0.02, 0, 0.01, 0.028, W.bone), new V3(0, -1, -0.4));
        cyl(0.012, 0.22, 0, 0.05, 0.24, W.obsidian, 12); const core = cyl(0.0085, 0.2, 0, 0.05, 0.24, own(W.lava), 10);
        for (let i = 0; i < 5; i++) { const z = 0.15 + i * 0.035, R = 0.031 - i * 0.0018; torus(R, 0.0034, 0, 0.05, z, W.bone, 0, 0, -PI / 2 + 0.3, PI - 0.2); torus(R, 0.0034, 0, 0.05, z, W.bone, 0, 0, PI / 2 - 0.1, PI - 0.2); }
        // the skull
        const skull = new THREE.Group(); skull.position.set(0, 0.055, 0.37); g.add(skull);
        ball(0.042, 0.95, 0.9, 1.1, 0, 0.008, -0.005, W.bone, skull, 18);
        ball(0.03, 0.85, 0.6, 0.9, 0, -0.022, 0.012, W.bone, skull);
        const eyes = [];
        for (const s of [-1, 1]) { ball(0.0105, 1, 0.9, 0.6, s * 0.016, 0.0, 0.034, W.socket, skull); eyes.push(ball(0.0055, 1, 1, 1, s * 0.016, 0.0, 0.037, W.lava, skull)); cone(0.007, 0.032, s * 0.026, 0.036, -0.006, W.horn, -0.4, 0, -s * 0.6, skull); }
        cone(0.006, 0.012, 0, -0.016, 0.041, W.socket, PI, 0, 0, skull, 3);
        for (let i = 0; i < 6; i++) mesh(SS.geo('wgTooth', () => new THREE.BoxGeometry(0.004, 0.007, 0.004)), W.teeth, -0.0125 + i * 0.005, -0.03, 0.036, 0, 0, 0, skull);
        const jaw = new THREE.Group(); jaw.position.set(0, -0.034, 0.0); skull.add(jaw);
        mesh(SS.geo('wgJaw', () => new THREE.BoxGeometry(0.042, 0.012, 0.04)), W.bone, 0, -0.006, 0.014, 0, 0, 0, jaw);
        for (let i = 0; i < 6; i++) mesh(SS.geo('wgTooth', () => new THREE.BoxGeometry(0.004, 0.007, 0.004)), W.teeth, -0.0125 + i * 0.005, 0.002, 0.032, 0, 0, 0, jaw);
        const mouth = ball(0.013, 1, 1, 1, 0, -0.03, 0.026, own(W.lavaAdd), skull);
        const flames = [[-0.02, 0.026, -0.035], [0.02, 0.026, -0.035], [0, 0.036, -0.03]].map(([x, y, z]) => cone(0.015, 0.055, x, y, z, own(W.fire), -0.7, 0, 0, skull));
        for (const s of [-1, 1]) box(0.004, 0.04, 0.006, s * 0.006, 0.105, -0.07, W.bone);
        cone(0.004, 0.03, 0, 0.11, 0.37, W.bone);
        anim.push((dt, t) => {
          for (const f of flames) { f.scale.set(rand(0.8, 1.1), rand(0.75, 1.35), rand(0.8, 1.1)); f.material.opacity = rand(0.45, 0.8); }
          const e = 1 + Math.sin(t * 6) * 0.25; for (const ey of eyes) ey.scale.setScalar(e);
          jaw.rotation.x = 0.06 + Math.max(0, Math.sin(t * 2.6)) * 0.18; mouth.material.opacity = 0.4 + Math.sin(t * 7) * 0.15;
          core.material.color.setHSL(0.06, 1, 0.45 + Math.sin(t * 4) * 0.1);
        });
        sight = [0, 0.127, -0.09]; fore = [0, 0.0, 0.2]; mag = [0, 0.05, 0.2];
        k.point('muzzle', 0, 0.03, 0.42); k.point('eject', 0.03, 0.06, 0.0);
        break;
      }
      // ---------- Nattmark: a shortwave radio set that screams static, with a horn speaker bolted on ----------
      case 'deadair': {
        const grille = W.grille || (W.grille = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.4, map: SS.tex(64, 64, (x, s) => { x.fillStyle = '#2a2620'; x.fillRect(0, 0, s, s); x.fillStyle = '#0a0908'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(4 + i * 8, 4 + j * 8, 2.4, 0, 7); x.fill(); } }) }));
        const band = W.band || (W.band = new THREE.MeshBasicMaterial({ map: SS.tex(128, 32, (x, w, h) => { x.fillStyle = '#ffb44a'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a1a00'; x.font = 'bold 9px monospace'; for (let i = 0; i < 9; i++) { x.fillRect(6 + i * 14, 4, 1, i % 2 ? 6 : 10); x.fillText(String(6 + i), 3 + i * 14, 26); } x.fillStyle = '#c00000'; x.fillRect(70, 2, 2, h - 4); }) }));
        const hornMat = W.hornMat || (W.hornMat = new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.35, metalness: 0.8, side: THREE.DoubleSide }));
        box(0.092, 0.1, 0.22, 0, 0.06, 0.05, W.bakelite);                                              // the set: dark bakelite case
        box(0.094, 0.012, 0.222, 0, 0.115, 0.05, W.cream); box(0.094, 0.01, 0.222, 0, 0.006, 0.05, W.cream); // cream trim
        mesh(SS.geo('wgGrille', () => new THREE.PlaneGeometry(0.07, 0.07)), grille, 0, 0.06, 0.161);   // speaker grille on the front
        for (const s of [-1, 1]) { // a tuning dial and two knobs on each side, the left one with the glowing frequency band
          mesh(SS.geo('wgBand', () => new THREE.PlaneGeometry(0.11, 0.026)), band, s * 0.047, 0.08, 0.05, 0, s * PI / 2, 0);
          for (const z of [0.0, 0.11]) { cylX(0.012, 0.012, s * 0.052, 0.035, z, W.cream, 14); cylX(0.005, 0.016, s * 0.054, 0.035, z, W.chrome, 8); }
        }
        // the valve on top, glowing orange inside a little cage
        cylY(0.016, 0.006, 0, 0.122, -0.01, W.steelDark, 14);
        const valve = cylY(0.011, 0.045, 0, 0.145, -0.01, W.glass, 12); valve.scale.set(1, 1, 1);
        const fil = cylY(0.004, 0.03, 0, 0.142, -0.01, own(W.fire), 6);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + 0.4; cylY(0.0018, 0.05, Math.cos(a) * 0.017, 0.147, -0.01 + Math.sin(a) * 0.017, W.steelDark, 4); }
        // carrying handle and the telescopic antenna, bent back
        for (const z of [-0.04, 0.1]) cylY(0.004, 0.03, 0.03, 0.135, z, W.chrome, 6);
        cyl(0.005, 0.15, 0.03, 0.15, 0.03, W.rubber, 8);
        const ant = new THREE.Group(); ant.position.set(-0.035, 0.115, -0.05); ant.rotation.set(-0.75, 0, 0.25); g.add(ant);
        for (let i = 0; i < 4; i++) { const seg = mesh(SS.geo(`wgAnt${i}`, () => new THREE.CylinderGeometry(0.0035 - i * 0.0006, 0.0038 - i * 0.0006, 0.07, 6)), W.chrome, 0, 0.035 + i * 0.065, 0, 0, 0, 0, ant); seg.castShadow = true; }
        const tip = ball(0.006, 1, 1, 1, 0, 0.29, 0, own(W.lamp), ant);
        // the horn speaker: a flared brass bell bolted to the front, static shimmering inside
        cyl(0.024, 0.03, 0, 0.06, 0.175, W.steelDark, 16);
        mesh(SS.geo('wgHorn', () => new THREE.CylinderGeometry(0.066, 0.022, 0.14, 22, 1, true).rotateX(PI / 2)), hornMat, 0, 0.06, 0.26);
        torus(0.066, 0.004, 0, 0.06, 0.33, W.brassDark);
        const snow = ball(0.05, 1, 1, 0.25, 0, 0.06, 0.3, own(W.ghostAdd)); snow.material.color.setHex(0xffffff);
        for (const a of [0, PI / 2, PI, PI * 1.5]) box(0.004, 0.004, 0.12, Math.cos(a) * 0.04, 0.06 + Math.sin(a) * 0.04, 0.25, W.steelDark); // brackets
        // pistol grip with a coiled cord into the set
        k.grip(W.rubber, -0.035, -0.03, { w: 0.03, d: 0.044 }); guard(0.018, 0, 0.012, 0.03); k.trig(0.026, 0.012, W.chrome);
        for (let i = 0; i < 5; i++) torus(0.009, 0.0022, 0.03, -0.01 + i * 0.008, -0.08, W.cord, 0, PI / 2, 0);
        anim.push((dt, t) => {
          const hiss = Math.random(); snow.material.opacity = 0.12 + hiss * 0.3; snow.scale.set(0.9 + hiss * 0.2, 0.9 + Math.random() * 0.2, 0.25);
          fil.material.opacity = 0.55 + Math.sin(t * 9) * 0.15 + Math.random() * 0.1;
          tip.visible = Math.sin(t * 4) > -0.2;
        });
        sight = [0, 0.16, -0.06]; fore = [0, 0.0, 0.15]; mag = [0.05, 0.06, 0.05];
        k.point('muzzle', 0, 0.06, 0.33); k.point('eject', 0.05, 0.08, 0.0);
        break;
      }
      // ---------- Kaltenberg: a cracked walnut music box on a pistol grip, a snow globe on its side and a frosted brass horn ----------
      case 'silentnight': {
        const walnut = W.walnut || (W.walnut = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05, map: SS.tex(64, 64, (x, s) => { x.fillStyle = '#4a2a18'; x.fillRect(0, 0, s, s); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? '30,14,6' : '110,64,34'},0.5)`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); const y0 = Math.random() * s; x.moveTo(0, y0); x.bezierCurveTo(s * 0.3, y0 + rand(-6, 6), s * 0.6, y0 + rand(-6, 6), s, y0 + rand(-4, 4)); x.stroke(); } x.strokeStyle = '#d8c070'; x.lineWidth = 1; x.strokeRect(4, 4, s - 8, s - 8); }) }));
        box(0.07, 0.07, 0.16, 0, 0.05, 0.04, walnut);                                                  // the box, inlaid with a thin brass line
        box(0.064, 0.002, 0.15, 0, 0.0855, 0.04, W.blackLacquer);                                       // velvet-dark inside
        const drum = cylX(0.011, 0.05, 0, 0.083, 0.0, W.brass, 14);                                    // the pinned brass drum that turns as it plays
        for (let i = 0; i < 9; i++) box(0.0035, 0.0015, 0.04, -0.02 + i * 0.005, 0.0862, 0.035, W.steel); // the comb's teeth
        const lid = box(0.072, 0.006, 0.16, -0.052, 0.12, 0.04, walnut, 0, 0, 1.05);                    // the lid hangs open to the left, out of the sight line
        mesh(SS.geo('wsnMirror', () => new THREE.PlaneGeometry(0.06, 0.14)), W.chrome, -0.048, 0.121, 0.04, 0, -PI / 2, -0.52); lid.castShadow = false;
        box(0.0722, 0.0016, 0.09, 0, 0.04, 0.02, W.socket, 0.35);                                       // a crack running across both sides
        box(0.074, 0.074, 0.012, 0, 0.05, 0.095, W.red);                                               // a red ribbon round it, tied in a bow on the right
        for (const s of [-1, 1]) torus(0.011, 0.003, 0.039, 0.05 + s * 0.008, 0.095, W.red, 0, PI / 2, s * 0.6);
        // the snow globe on the left side: a tiny fir in a storm that never settles
        const globe = ball(0.028, 1, 1, 1, -0.058, 0.05, 0.03, W.glass, undefined, 16);
        cone(0.012, 0.032, -0.058, 0.048, 0.03, W.vine); cylY(0.003, 0.008, -0.058, 0.03, 0.03, W.bark); cylY(0.02, 0.008, -0.058, 0.024, 0.03, walnut, 16);
        const glow = ball(0.024, 1, 1, 1, -0.058, 0.05, 0.03, own(W.iceAdd), undefined, 12); globe.renderOrder = 2;
        const flakes = [0, 1, 2, 3, 4].map(() => ball(0.0025, 1, 1, 1, -0.058, 0.05, 0.03, W.white, undefined, 6));
        // the crank on the right
        const crank = new THREE.Group(); crank.position.set(0.04, 0.05, -0.01); g.add(crank);
        mesh(SS.geo('wsnAxle', () => new THREE.CylinderGeometry(0.003, 0.003, 0.014, 6).rotateZ(PI / 2)), W.brass, 0.004, 0, 0, 0, 0, 0, crank);
        mesh(SS.geo('wsnArm', () => new THREE.BoxGeometry(0.004, 0.034, 0.006)), W.brass, 0.012, 0.015, 0, 0, 0, 0, crank); ball(0.006, 1, 1.4, 1, 0.017, 0.032, 0, W.ebony, crank, 8);
        // the horn: a brass tube from the comb, frosted rings, icicles under it, a frosted bell at the end
        cyl(0.011, 0.22, 0, 0.05, 0.23, W.brass, 14); cyl(0.013, 0.05, 0, 0.05, 0.36, W.brass, 18, 0.032);
        for (let i = 0; i < 4; i++) torus(0.0125, 0.0022, 0, 0.05, 0.16 + i * 0.045, W.ice);
        for (let i = 0; i < 5; i++) cone(0.0035, rand(0.018, 0.034), 0, 0.03, 0.15 + i * 0.04, W.ice, PI);
        const bell = torus(0.031, 0.003, 0, 0.05, 0.384, own(W.iceAdd));
        box(0.004, 0.008, 0.004, 0, 0.066, 0.31, W.brassDark); box(0.012, 0.006, 0.004, 0, 0.092, -0.035, W.brassDark); // front bead, rear notch
        // a wooden pistol grip
        k.grip(walnut, -0.035, -0.03, { w: 0.03, d: 0.044 }); guard(0.018, 0, 0.012, 0.03); k.trig(0.026, 0.012, W.steelDark);
        anim.push((dt, t) => {
          drum.rotation.x = t * 2.2; crank.rotation.x = -t * 2.2;
          flakes.forEach((f, i) => { const a = t * (1.3 + i * 0.4) + i * 1.7; f.position.set(-0.058 + Math.cos(a) * 0.016, 0.05 + Math.sin(a * 1.3) * 0.016, 0.03 + Math.sin(a) * 0.016); });
          glow.material.opacity = 0.12 + Math.sin(t * 1.7) * 0.06; bell.material.opacity = 0.35 + Math.sin(t * 2.4) * 0.15;
        });
        sight = [0, 0.11, -0.07]; fore = [0, -0.01, 0.17]; mag = [0.05, 0.05, -0.01];
        k.point('muzzle', 0, 0.05, 0.39); k.point('eject', 0.03, 0.09, 0.0);
        break;
      }
      // ---------- Hadal Station: a speargun with a deep-sea lure growing out of the back of it, a ring of teeth round the muzzle ----------
      case 'lure': {
        const hide = W.hide || (W.hide = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1, map: SS.tex(64, 64, (x, s) => { x.fillStyle = '#1e1a22'; x.fillRect(0, 0, s, s); for (let i = 0; i < 30; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(80,200,190,.25)' : 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 0, 7); x.fill(); } }) }));
        cyl(0.018, 0.4, 0, 0.04, 0.11, W.steelDark, 14);                                                // the barrel tube
        cyl(0.021, 0.05, 0, 0.04, 0.3, hide, 14); cyl(0.021, 0.07, 0, 0.04, -0.06, hide, 14);          // skin grown over both ends
        box(0.034, 0.055, 0.12, 0, 0.035, -0.15, W.polyDark);                                           // the butt
        box(0.006, 0.006, 0.5, 0, 0.066, 0.17, W.chrome);                                               // the spear in its track
        cone(0.008, 0.04, 0, 0.066, 0.44, W.chrome, PI / 2); for (const s of [-1, 1]) cone(0.003, 0.018, s * 0.006, 0.066, 0.41, W.chrome, -PI / 2, 0, s * 0.5); // the barbed head
        for (const s of [-1, 1]) { box(0.005, 0.005, 0.22, s * 0.024, 0.05, 0.2, W.rubber); box(0.02, 0.004, 0.004, s * 0.012, 0.068, 0.09, W.rubber); } // the bands, drawn back
        for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; cone(0.004, 0.022, Math.cos(a) * 0.022, 0.04 + Math.sin(a) * 0.022, 0.335, W.teeth, PI / 2 - 0.5 * 0, 0, 0); } // teeth round the muzzle
        // the lure: a stalk of pale flesh curling up over the gun, a light hanging off the end of it
        const stalk = new THREE.Group(); stalk.position.set(-0.03, 0.06, -0.06); g.add(stalk);
        const pts = [[0, 0, 0], [-0.005, 0.07, 0.03], [-0.01, 0.12, 0.1], [-0.012, 0.13, 0.19]];
        for (let i = 0; i < 3; i++) { const a = new V3(...pts[i]), b = new V3(...pts[i + 1]), d = b.clone().sub(a); const m = mesh(SS.geo(`wlStalk${i}`, () => new THREE.CylinderGeometry(0.0045 - i * 0.001, 0.0055 - i * 0.001, 1, 6)), W.bone, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, 0, 0, 0, stalk); m.scale.y = d.length(); aim(m, d); }
        const bulbCore = ball(0.011, 1, 1, 1, -0.012, 0.105, 0.2, W.ice, stalk, 10);
        const bulbGlow = ball(0.026, 1, 1, 1, -0.012, 0.105, 0.2, own(W.iceAdd), stalk, 12);
        mesh(SS.geo('wlHang', () => new THREE.CylinderGeometry(0.002, 0.002, 0.024, 4)), W.bone, -0.012, 0.119, 0.195, 0, 0, 0, stalk); // the thread it hangs from
        k.grip(W.rubber, -0.035, -0.03, { w: 0.03, d: 0.044 }); guard(0.018, 0, 0.012, 0.03); k.trig(0.026, 0.012, W.chrome);
        anim.push((dt, t) => {
          const p = 0.75 + Math.sin(t * 3.1) * 0.2 + Math.sin(t * 11) * 0.05; bulbGlow.scale.setScalar(p); bulbGlow.material.opacity = 0.25 + p * 0.25; bulbCore.scale.setScalar(0.85 + p * 0.2);
          stalk.rotation.x = Math.sin(t * 1.3) * 0.06; stalk.rotation.z = Math.sin(t * 0.9) * 0.08;
        });
        sight = [0, 0.1, -0.08]; fore = [0, 0.0, 0.2]; mag = [0, 0.04, 0.05];
        k.point('muzzle', 0, 0.05, 0.46); k.point('eject', 0.03, 0.06, 0.0);
        break;
      }
      // ---------- The Mourning Belle: a riverboat's three-chime steam whistle bolted to a little copper boiler on a pistol grip ----------
      case 'banshee': {
        cyl(0.038, 0.2, 0, 0.05, 0.02, W.copper, 20);                                                     // the boiler
        ball(0.038, 1, 1, 0.5, 0, 0.05, -0.08, W.copper, undefined, 18); ball(0.038, 1, 1, 0.5, 0, 0.05, 0.12, W.copper, undefined, 18); // its domed ends
        for (const z of [-0.06, 0.02, 0.1]) k.ring(0.0385, 0.0025, 0, 0.05, z, W.brassDark);                // riveted bands
        for (const z of [-0.035, 0.065]) k.ring(0.04, 0.004, 0, 0.05, z, W.leather);                      // the straps it rides your arm on
        box(0.05, 0.032, 0.06, 0, 0.004, 0.075, W.steelDark);                                             // the firebox under its front
        const coals = box(0.03, 0.014, 0.004, 0, 0.004, 0.106, own(W.lavaAdd));                           // the fire showing through the door
        cylX(0.016, 0.01, -0.04, 0.072, 0.0, W.brass, 18);                                                // the pressure gauge on the left
        mesh(SS.geo('wbsDial', () => new THREE.CircleGeometry(0.0135, 20)), W.dial, -0.0456, 0.072, 0.0, 0, -PI / 2, 0);
        const needle = box(0.0012, 0.011, 0.0015, -0.0462, 0.074, 0.0, W.redGlow);
        cylY(0.007, 0.022, 0, 0.096, -0.055, W.brass, 10); ball(0.009, 1, 0.7, 1, 0, 0.109, -0.055, W.brass, undefined, 10); // the safety valve
        cylY(0.006, 0.05, 0, 0.105, 0.03, W.copper, 10);                                                  // the steam pipe up to the whistle
        box(0.06, 0.03, 0.03, 0, 0.13, 0.04, W.brassDark);                                                // the manifold the three chimes sit on
        const lever = new THREE.Group(); lever.position.set(0, 0.147, 0.03); g.add(lever);                // the pull lever (the trigger works it)
        mesh(SS.geo('wbsLever', () => new THREE.BoxGeometry(0.005, 0.005, 0.09).translate(0, 0, -0.045)), W.steelDark, 0, 0, 0, 0, 0, 0, lever);
        torus(0.006, 0.0018, 0, 0.0, -0.09, W.steelDark, 0, PI / 2, 0, PI * 2, lever);
        for (const [x, y, len] of [[-0.017, 0.128, 0.2], [0.017, 0.128, 0.16], [0, 0.153, 0.13]]) {      // the three chimes: one pipe each, a slot cut round its foot
          cyl(0.012, len, x, y, 0.055 + len / 2, W.brass, 14);
          k.ring(0.0122, 0.0022, x, y, 0.068, W.socket);
          k.ring(0.0128, 0.0016, x, y, 0.055 + len, W.brassDark);
        }
        k.grip(W.ebony, -0.035, -0.03, { w: 0.03, d: 0.044 }); guard(0.018, 0, 0.012, 0.03); k.trig(0.026, 0.012, W.brass);
        const puffs = [0, 1, 2, 3].map((i) => { const p = ball(0.012, 1, 1, 1, 0, 0.12, -0.055, own(W.ghostAdd), undefined, 8); p.material.color.setHex(0xe8f4ee); p.userData.ph = i / 4; return p; });
        anim.push((dt, t) => {
          coals.material.opacity = 0.45 + Math.sin(t * 9) * 0.1 + Math.random() * 0.12;
          needle.rotation.x = 0.4 + Math.sin(t * 1.3) * 0.2 + Math.sin(t * 17) * 0.04;
          for (const p of puffs) { const u = (t * 0.7 + p.userData.ph) % 1; p.position.set(Math.sin(u * 9 + p.userData.ph * 6) * 0.01, 0.12 + u * 0.09, -0.055 - u * 0.03); p.scale.setScalar(0.6 + u * 2.2); p.material.opacity = 0.32 * (1 - u); } // it leaks
          lever.rotation.x = Math.max(0, Math.sin(t * 0.8)) > 0.98 ? -0.12 : 0;
        });
        sight = [0, 0.175, -0.07]; fore = [0, 0.0, 0.16]; mag = [0.05, 0.06, 0.0];
        k.point('muzzle', 0, 0.135, 0.29); k.point('eject', 0.04, 0.11, -0.05);
        break;
      }
      // ---------- Midway of the Damned: a candy-striped helium tank with a clown horn for a barrel and balloons tied to the back ----------
      case 'partycrash': {
        const white = W.white, red = W.red;
        cyl(0.036, 0.2, 0, 0.05, 0.03, red, 20);                                                        // the tank, in candy stripes
        for (let i = 0; i < 5; i++) cyl(0.0362, 0.018, 0, 0.05, -0.05 + i * 0.04, white, 20);
        ball(0.036, 1, 1, 0.55, 0, 0.05, -0.07, red, undefined, 18); ball(0.036, 1, 1, 0.55, 0, 0.05, 0.13, red, undefined, 18); // domed ends
        k.ring(0.037, 0.003, 0, 0.05, -0.068, W.brass); k.ring(0.037, 0.003, 0, 0.05, 0.128, W.brass);
        const gauge = cylY(0.016, 0.014, 0, 0.093, 0.02, W.brass, 18); gauge.castShadow = false;            // a pressure gauge on top
        mesh(SS.geo('wpcDial', () => new THREE.CircleGeometry(0.0135, 20)), W.dial, 0, 0.1005, 0.02, -PI / 2, 0, 0);
        const needle = box(0.0015, 0.001, 0.011, 0, 0.101, 0.024, W.redGlow); cylY(0.004, 0.014, 0, 0.08, 0.02, W.brass, 8);
        const wheel = new THREE.Group(); wheel.position.set(0.045, 0.05, 0.1); g.add(wheel);              // the valve wheel on the right
        torus(0.014, 0.0025, 0, 0, 0, W.red, 0, PI / 2, 0, PI * 2, wheel); for (let i = 0; i < 3; i++) mesh(SS.geo('wpcSpoke', () => new THREE.BoxGeometry(0.002, 0.026, 0.002)), W.brass, 0, 0, 0, i * PI / 3, 0, 0, wheel);
        cylX(0.004, 0.012, 0.038, 0.05, 0.1, W.brass, 8);
        cyl(0.011, 0.1, 0, 0.05, 0.19, W.brass, 14); k.ring(0.012, 0.002, 0, 0.05, 0.17, W.brassDark);   // the brass neck
        cyl(0.012, 0.06, 0, 0.05, 0.27, W.brass, 22, 0.042); k.ring(0.042, 0.003, 0, 0.05, 0.3, W.brassDark); // the horn's bell: the muzzle
        const bulb = ball(0.019, 1, 1, 1.2, 0, 0.083, 0.2, W.redBakelite, undefined, 14); cylY(0.006, 0.018, 0, 0.066, 0.2, W.black, 8); // the honk bulb
        const balloons = [];                                                                               // three balloons on strings, tied to the back
        stringMat = stringMat || new THREE.MeshBasicMaterial({ color: 0xe8e0d0 });
        for (let i = 0; i < 3; i++) {
          const a = (i - 1) * 0.55, top = new V3(Math.sin(a) * 0.055, 0.15 + (i % 2) * 0.02, -0.11 - (i % 2) * 0.015), base = new V3(0, 0.07, -0.09);
          const s = mesh(SS.geo('wpcStr', () => new THREE.CylinderGeometry(0.0012, 0.0012, 1, 4).translate(0, 0.5, 0)), stringMat, base.x, base.y, base.z); s.scale.y = top.distanceTo(base); aim(s, top.clone().sub(base));
          const b = ball(0.024, 1, 1.2, 1, top.x, top.y + 0.026, top.z, balloonMat(PARTY[i * 2]), undefined, 14); b.castShadow = false; balloons.push({ b, s, top, base, ph: i * 2.1 });
        }
        k.grip(W.redBakelite, -0.03, -0.02, { w: 0.03 }); guard(0.018, 0, 0.012, 0.02); k.trig(0.016, 0.012, W.steelDark);
        box(0.024, 0.05, 0.026, 0, 0.0, 0.17, W.redBakelite, 0.2);                                          // a front handle
        box(0.004, 0.008, 0.004, 0, 0.096, 0.29, W.brassDark);                                              // front bead
        anim.push((dt, t) => {
          for (const B of balloons) { const sx = Math.sin(t * 1.6 + B.ph) * 0.012, sy = Math.sin(t * 2.3 + B.ph) * 0.006; B.b.position.set(B.top.x + sx, B.top.y + 0.026 + sy, B.top.z); const tip = new V3(B.top.x + sx, B.top.y + sy, B.top.z); B.s.scale.y = tip.distanceTo(B.base); aim(B.s, tip.sub(B.base)); }
          needle.rotation.y = -0.6 + Math.sin(t * 3) * 0.15; wheel.rotation.x = Math.sin(t * 0.7) * 0.2; bulb.scale.y = 1.2 - Math.max(0, Math.sin(t * 1.3)) * 0.05;
        });
        sight = [0, 0.118, -0.06]; fore = [0, 0.0, 0.17]; mag = [0, 0.05, -0.07];
        k.point('muzzle', 0, 0.05, 0.31); k.point('eject', 0.04, 0.06, 0.0);
        break;
      }
      // ---------- Saint Vesper: a glassblower's torch, a rack of dead tubes on top, and one that is lit bent round the barrel ----------
      case 'glassblower': {
        const pink = neonMat(0xff3a7a), blue = neonMat(0x3ab8ff), amber = neonMat(0xffb040);
        cyl(0.026, 0.17, 0, 0.045, 0.0, W.brass, 20); ball(0.026, 1, 1, 0.6, 0, 0.045, -0.085, W.brass, undefined, 18); k.ring(0.027, 0.003, 0, 0.045, -0.06, W.brassDark); k.ring(0.027, 0.003, 0, 0.045, 0.07, W.brassDark); // the gas bottle
        cyl(0.013, 0.17, 0, 0.045, 0.17, W.steelDark, 16); cyl(0.017, 0.045, 0, 0.045, 0.275, W.copper, 18, 0.024); k.ring(0.024, 0.0025, 0, 0.045, 0.297, W.brassDark); // the torch and its nozzle
        const glow = ball(0.0125, 1, 1, 1.4, 0, 0.045, 0.285, amber, undefined, 12); glow.castShadow = false;
        const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * PI * 9; pts.push(new V3(Math.cos(a) * 0.024, 0.045 + Math.sin(a) * 0.024, 0.1 + i / 60 * 0.14)); } // the lit one, wound round the barrel
        const coil = mesh(SS.geo('wgbCoil', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 110, 0.0036, 7)), pink, 0, 0, 0); coil.castShadow = false;
        const loop = [[0, 0.069, 0.1], [0, 0.092, 0.07], [0, 0.098, 0.0], [0, 0.09, -0.06], [0, 0.07, -0.08]].map((q) => new V3(...q)); const back = mesh(SS.geo('wgbLoop', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop), 30, 0.0036, 7)), pink, 0, 0, 0); back.castShadow = false;
        for (let i = 0; i < 3; i++) { const x = 0.036, y = 0.028 + i * 0.017, t = cyl(0.0052, 0.12, x, y, 0.0, i === 1 ? blue : W.glass, 10); t.castShadow = false; for (const z of [-0.062, 0.062]) cyl(0.0058, 0.01, x, y, z, W.black, 10); } box(0.006, 0.056, 0.008, 0.029, 0.045, 0.04, W.brassDark); box(0.006, 0.056, 0.008, 0.029, 0.045, -0.04, W.brassDark); // spare tubes in a rack
        const wheel = new THREE.Group(); wheel.position.set(-0.034, 0.045, 0.03); g.add(wheel); torus(0.014, 0.0025, 0, 0, 0, W.red, 0, PI / 2, 0, PI * 2, wheel); cylX(0.0035, 0.014, -0.028, 0.045, 0.03, W.brass, 8); // the gas tap
        k.grip(W.ebony, -0.03, -0.02, { w: 0.03 }); guard(0.018, 0, 0.012, 0.02); k.trig(0.016, 0.012, W.steelDark); cyl(0.017, 0.07, 0, 0.022, 0.15, W.ebony, 14);
        anim.push((dt, t) => { const f = Math.random() < 0.02 ? 0.35 : 1; pink.color.setRGB(1, 0.24, 0.5).multiplyScalar((1.25 + Math.sin(t * 40) * 0.08) * f); blue.color.setRGB(0.24, 0.72, 1).multiplyScalar(1.1 + Math.sin(t * 3) * 0.2); glow.scale.setScalar(0.9 + Math.sin(t * 17) * 0.12); wheel.rotation.x = Math.sin(t * 0.8) * 0.3; });
        sight = [0, 0.106, -0.06]; fore = [0, 0.012, 0.15]; mag = [0.036, 0.045, 0.0];
        k.point('muzzle', 0, 0.045, 0.305); k.point('eject', 0.04, 0.06, 0.0);
        break;
      }
      // ---------- Scarecrow Hollow: a birdhouse nailed to the end of a farm gun, straw coming out of its seams, and something awake inside ----------
      case 'rookery': {
        const R = W.rust, B = W.barn, hz = 0.18;
        k.stock(B, { w: 0.036, zf: -0.075, zb: -0.28, yt: 0.056, ytb: 0.062, yb: 0.014, ybb: -0.008 }); box(0.04, 0.074, 0.012, 0, 0.026, -0.284, R, -0.04);
        k.grip(B, -0.034, -0.035, { w: 0.032 }); guard(0.018, 0, 0.01, 0.018); k.trig(0.014, 0.01, W.steelDark);
        box(0.042, 0.048, 0.15, 0, 0.038, -0.004, R); box(0.0435, 0.009, 0.15, 0, 0.026, -0.004, W.steelDark);              // a rusted receiver
        for (const z of [-0.06, -0.02, 0.02]) for (const s of [-1, 1]) cylX(0.0035, 0.004, s * 0.0215, 0.046, z, W.steelDark, 6); // rivets
        box(0.084, 0.076, 0.15, 0, 0.054, hz, B); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) box(0.002, 0.0015, 0.15, s * 0.0422, 0.041 + i * 0.026, hz, W.socket); // the birdhouse, plank by plank
        box(0.088, 0.008, 0.158, 0, 0.0135, hz, W.bark);
        for (const s of [-1, 1]) { box(0.07, 0.007, 0.184, s * 0.0272, 0.1125, hz + 0.004, W.bark, 0, 0, -s * 0.72); for (let i = 0; i < 4; i++) box(0.068, 0.0035, 0.0445, s * 0.0288, 0.1172, hz - 0.062 + i * 0.044, i % 2 ? W.shingle : W.shingle2, 0.05, 0, -s * 0.72); } // a shingled roof
        cyl(0.0052, 0.188, 0, 0.1405, hz + 0.004, R, 8);
        mesh(SS.geo('wrkGable', () => { const s = new THREE.Shape(); s.moveTo(-0.042, 0); s.lineTo(0.042, 0); s.lineTo(0, 0.04); return new THREE.ExtrudeGeometry(s, { depth: 0.146, bevelEnabled: false }); }), B, 0, 0.092, hz - 0.073);
        cyl(0.0265, 0.006, 0, 0.062, hz + 0.0755, R, 26); const hole = mesh(SS.geo('wrkHole', () => new THREE.CircleGeometry(0.0225, 26)), W.socket, 0, 0.062, hz + 0.0791); hole.castShadow = false; // the round door: the muzzle
        cyl(0.0036, 0.034, 0, 0.026, hz + 0.088, B, 8);                                                                       // the perch
        const eyes = []; for (const [x, y] of [[-0.0075, 0.066], [0.0075, 0.066]]) { const e = ball(0.0032, 1, 1, 0.5, x, y, hz + 0.0797, own(W.amber), undefined, 8); e.castShadow = false; eyes.push(e); } // what looks out of it
        for (const s of [-1, 1]) { box(0.0015, 0.026, 0.06, s * 0.0425, 0.056, hz, W.socket); for (let i = 0; i < 5; i++) cylY(0.0011, 0.03, s * 0.0438, 0.056, hz - 0.024 + i * 0.012, W.steelDark, 5); for (const z of [-0.012, 0.012]) { const e = ball(0.0032, 0.5, 1, 1, s * 0.0434, 0.058, hz + z, own(W.amber), undefined, 8); e.castShadow = false; eyes.push(e); } } // wired windows
        const straw = mesh(SS.geo('wrkStraw', () => { // straw out of every seam
          const L = [], q = (x, y, z, dx, dy, dz) => { const h = 0.02 + Math.random() * 0.026, g0 = new THREE.CylinderGeometry(0.0004, 0.0009, h, 4).translate(0, h / 2, 0), d = new V3(dx + rand(-0.5, 0.5), dy + rand(-0.5, 0.5), dz + rand(-0.4, 0.4)).normalize(); g0.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d))); g0.translate(x, y, z); L.push([g0, pick([0xd8b050, 0xc09030, 0xe8cc78, 0xa87828])]); };
          for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; q(s * 0.041, 0.017, hz + rand(-0.07, 0.07), s * 0.8, -0.7, 0); }
          for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; q(s * 0.05, 0.094, hz + rand(-0.08, 0.085), s, -0.5, 0); }
          for (let i = 0; i < 14; i++) { const a = rand(0, 6.28); q(Math.cos(a) * 0.022, 0.062 + Math.sin(a) * 0.022, hz + 0.077, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 1.2); }
          for (let i = 0; i < 20; i++) q(rand(-0.018, 0.018), rand(0.02, 0.06), -0.078, 0, 0.3, -0.2);
          return join(L);
        }), W.strawV, 0, 0, 0); straw.castShadow = false;
        for (const z of [0.066, 0.074, 0.082]) torus(0.031, 0.002, 0, 0.046, z, W.twine);                                         // bound on with twine
        const vane = new THREE.Group(); vane.position.set(0, 0.142, hz - 0.06); g.add(vane); mesh(SS.geo('wrkVane', () => new THREE.CylinderGeometry(0.0014, 0.0014, 0.03, 6).translate(0, 0.015, 0)), R, 0, 0, 0, 0, 0, 0, vane); // a weathercock: a crow
        mesh(SS.geo('wrkCrow2', () => { const s = new THREE.Shape(); s.moveTo(-0.026, 0.002); s.lineTo(-0.012, 0.006); s.quadraticCurveTo(-0.004, 0.016, 0.006, 0.014); s.quadraticCurveTo(0.012, 0.021, 0.018, 0.016); s.lineTo(0.026, 0.0135); s.lineTo(0.018, 0.0115); s.quadraticCurveTo(0.012, 0, 0, 0); s.lineTo(-0.026, 0.002); return new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }).rotateY(-PI / 2).translate(0.001, 0, 0); }), W.steelDark, 0, 0.028, 0, 0, 0, 0, vane);
        const crank = new THREE.Group(); crank.position.set(0.0235, 0.036, 0.03); g.add(crank);                                      // a crank that rattles the box
        mesh(SS.geo('wclAxle', () => new THREE.CylinderGeometry(0.003, 0.003, 0.012, 6).rotateZ(PI / 2)), R, 0.004, 0, 0, 0, 0, 0, crank); mesh(SS.geo('wclArm', () => new THREE.BoxGeometry(0.004, 0.03, 0.006)), R, 0.01, 0.013, 0, 0, 0, 0, crank); ball(0.006, 1, 1.4, 1, 0.015, 0.028, 0, B, crank, 8);
        cylY(0.0009, 0.03, -0.044, -0.004, hz + 0.05, W.twine, 5); for (let i = 0; i < 3; i++) cone(0.0019, 0.017, -0.044 + (i - 1) * 0.004, -0.026, hz + 0.05 + (i === 1 ? 0.003 : 0), W.boneDark, PI + (i === 1 ? -0.3 : 0.1), 0, (i - 1) * 0.5, undefined, 6); // a crow's foot on a string
        box(0.022, 0.02, 0.07, 0, 0.0, hz - 0.01, B); box(0.004, 0.009, 0.004, 0, 0.148, hz + 0.09, W.boneDark);
        anim.push((dt, t) => { const bl = Math.sin(t * 0.9) > 0.96 || Math.sin(t * 2.3) > 0.985 ? 0.08 : 1; eyes.forEach((e, i) => { e.scale.y = bl; e.material.color.setRGB(1, 0.6 + Math.sin(t * 3 + i) * 0.08, 0.12); }); vane.rotation.y = Math.sin(t * 0.7) * 0.7 + Math.sin(t * 2.9) * 0.12; crank.rotation.x = Math.sin(t * 0.8) * 0.5; });
        sight = [0, 0.158, -0.05]; fore = [0, -0.004, 0.165]; mag = [0, 0.05, 0.16];
        k.point('muzzle', 0, 0.062, 0.29); k.point('eject', 0.05, 0.06, 0.12);
        break;
      }
      // ---------- Tasogare Crossing: a stationmaster's signal lamp on a length of crossing barrier, and a departure board that always says the same thing ----------
      case 'lasttrain': {
        const E = W.enamel, K = W.black;
        k.grip(W.ebony, -0.032, -0.035, { w: 0.032 }); guard(0.018, 0, 0.012, 0.015); k.trig(0.011, 0.012, W.chrome);
        box(0.044, 0.05, 0.16, 0, 0.044, -0.01, E); box(0.0455, 0.006, 0.16, 0, 0.03, -0.01, W.brass); box(0.036, 0.006, 0.15, 0, 0.072, -0.01, K); // railway-blue enamel, a brass line
        for (const z of [-0.07, 0.055]) for (const s of [-1, 1]) cylX(0.0036, 0.004, s * 0.0225, 0.056, z, W.brass, 10);
        k.stock(W.ebony, { w: 0.03, zf: -0.09, zb: -0.25, yt: 0.058, ytb: 0.06, yb: 0.026, ybb: 0.004 }); box(0.034, 0.064, 0.01, 0, 0.032, -0.254, W.brass, -0.04);
        for (let i = 0; i < 8; i++) cyl(0.0155, 0.0225, 0, 0.045, 0.08 + i * 0.0225, i % 2 ? K : W.hazard, 20);                          // the barrier: black and yellow
        cyl(0.037, 0.075, 0, 0.05, 0.292, K, 26); k.ring(0.0372, 0.0028, 0, 0.05, 0.258, W.brass); k.ring(0.0372, 0.0028, 0, 0.05, 0.322, W.brass); // the lamp
        for (let i = 0; i < 5; i++) torus(0.0385, 0.0016, 0, 0.05, 0.27 + i * 0.01, W.steelDark);                                              // cooling fins
        mesh(SS.geo('wltHood', () => new THREE.CylinderGeometry(0.047, 0.039, 0.05, 26, 1, true, PI * 0.62, PI * 1.76).rotateX(PI / 2).rotateZ(PI)), W.blackDS, 0, 0.05, 0.352); // a hood over the glass
        const lens = ball(0.033, 1, 1, 0.42, 0, 0.05, 0.327, own(W.lamp), undefined, 22); lens.castShadow = false; for (const R of [0.012, 0.022]) torus(R, 0.0012, 0, 0.05, 0.341 - R * 0.12, W.redBakelite); const lensH = mesh(SS.geo('wltGlow', () => new THREE.CircleGeometry(0.05, 24)), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xff5030, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }), 0, 0.05, 0.346); lensH.castShadow = false;
        torus(0.026, 0.0032, 0, 0.088, 0.292, W.steel, 0, PI / 2, 0, PI); cylX(0.005, 0.02, 0, 0.114, 0.292, W.ebony, 10);                                 // its carrying handle
        const pair = []; box(0.128, 0.009, 0.007, 0, 0.09, 0.19, K); cylY(0.004, 0.03, 0, 0.073, 0.19, K, 8);                                  // the two crossing lamps, ringing back and forth
        for (const s of [-1, 1]) { cyl(0.0185, 0.004, s * 0.053, 0.09, 0.194, K, 24); cyl(0.0125, 0.014, s * 0.053, 0.09, 0.2, K, 20); const l = ball(0.0105, 1, 1, 0.55, s * 0.053, 0.09, 0.206, own(W.lamp), undefined, 14); l.castShadow = false; pair.push(l); const bk = ball(0.004, 1, 1, 0.5, s * 0.053, 0.09, 0.1865, own(W.lamp), undefined, 8); bk.castShadow = false; pair.push(bk); }
        box(0.066, 0.026, 0.012, 0, 0.09, 0.03, K); const board = mesh(SS.geo('wltBoard', () => new THREE.PlaneGeometry(0.06, 0.02)), W.board, 0, 0.09, 0.0236, 0, PI, 0); board.castShadow = false; for (const s of [-1, 1]) cylY(0.0026, 0.02, s * 0.024, 0.074, 0.03, K, 6); // the departure board, facing whoever holds it
        const bell = ball(0.017, 1, 0.8, 1, -0.034, 0.066, 0.07, W.brass, undefined, 18); cylX(0.0024, 0.016, -0.026, 0.066, 0.07, W.steelDark, 6); const clap = new THREE.Group(); clap.position.set(-0.03, 0.052, 0.07); g.add(clap); ball(0.004, 1, 1, 1, -0.004, -0.006, 0, W.steelDark, clap, 8); // the crossing's bell
        mesh(SS.geo('wltTix', () => { const q = []; for (let i = 0; i <= 14; i++) { const a = i / 14; q.push(new V3(0.024 + a * 0.02 + Math.sin(a * 5) * 0.004, 0.04 - a * a * 0.075, -0.03 + Math.sin(a * 7) * 0.006)); } const P = [], I = [], U = []; q.forEach((p, i) => { P.push(p.x, p.y, p.z - 0.009, p.x, p.y, p.z + 0.009); U.push(0, i / 14, 1, i / 14); if (i) { const b = i * 2; I.push(b - 2, b - 1, b, b - 1, b + 1, b); } }); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); return G; }), W.tickets, 0, 0, 0); // a strip of punched tickets out of the side
        box(0.026, 0.022, 0.08, 0, 0.018, 0.17, W.ebony); box(0.004, 0.008, 0.004, 0, 0.1, 0.19, W.brass);
        anim.push((dt, t) => { const on = Math.sin(t * 5.5) > 0; pair.forEach((l, i) => l.material.color.setRGB(on === (i < 2) ? 1.3 : 0.16, on === (i < 2) ? 0.16 : 0.02, on === (i < 2) ? 0.1 : 0.02)); const p = 0.8 + Math.sin(t * 2.2) * 0.2; lens.material.color.setRGB(1.15 * p, 0.2 * p, 0.12 * p); lensH.material.opacity = 0.42 * p; clap.rotation.z = Math.sin(t * 11) * 0.25; bell.rotation.z = Math.sin(t * 11) * 0.03; });
        sight = [0, 0.122, -0.06]; fore = [0, 0.006, 0.17]; mag = [0.03, 0.03, -0.03];
        k.point('muzzle', 0, 0.05, 0.38); k.point('eject', 0.045, 0.02, -0.03);
        break;
      }
      // ---------- Hoshikawa Academy: the astronomy club's telescope with the brass orrery from the science lab screwed on top, still turning ----------
      case 'orrery': {
        const T = W.white, BR = W.brass;
        k.grip(W.ebony, -0.034, -0.03, { w: 0.032 }); guard(0.018, 0, 0.012, 0.02); k.trig(0.016, 0.012, W.steelDark);
        box(0.034, 0.03, 0.15, 0, 0.018, 0.02, W.steelDark); box(0.036, 0.004, 0.15, 0, 0.031, 0.02, BR);
        cyl(0.0275, 0.27, 0, 0.055, 0.14, T, 30); cyl(0.031, 0.075, 0, 0.055, 0.305, W.navy, 30); k.ring(0.0312, 0.0024, 0, 0.055, 0.343, BR); k.ring(0.0288, 0.0024, 0, 0.055, 0.264, BR); k.ring(0.0285, 0.0024, 0, 0.055, 0.02, BR); // the tube
        const chart = mesh(SS.geo('worChart', () => new THREE.CylinderGeometry(0.0279, 0.0279, 0.11, 30, 1, true).rotateX(PI / 2)), W.chart, 0, 0.055, 0.19); chart.castShadow = false;       // a star chart pasted round it
        const lens = mesh(SS.geo('worLens', () => new THREE.CircleGeometry(0.0285, 28)), own(W.starGlass), 0, 0.055, 0.338); lens.castShadow = false; const star = mesh(SS.geo('worStar', () => new THREE.CircleGeometry(0.026, 20)), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xbfd0ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.055, 0.3395); star.castShadow = false;
        cyl(0.018, 0.03, 0, 0.055, -0.008, W.black, 22, 0.024); cyl(0.0125, 0.04, 0, 0.055, -0.04, BR, 20); cyl(0.0165, 0.018, 0, 0.055, -0.066, W.black, 22, 0.014); mesh(SS.geo('worEye', () => new THREE.CircleGeometry(0.0115, 18)), W.starGlass, 0, 0.055, -0.0756, 0, PI, 0); // the eyepiece
        for (const s of [-1, 1]) { cylX(0.0095, 0.012, s * 0.03, 0.036, 0.0, BR, 18); cylX(0.0105, 0.004, s * 0.037, 0.036, 0.0, W.black, 18); }                                 // focus wheels
        cyl(0.007, 0.09, -0.032, 0.083, 0.12, T, 16); cyl(0.0088, 0.016, -0.032, 0.083, 0.168, W.black, 16); cyl(0.0078, 0.012, -0.032, 0.083, 0.072, W.black, 16); for (const z of [0.1, 0.14]) box(0.016, 0.004, 0.006, -0.024, 0.077, z, BR, 0, 0, -0.8); // a finder scope
        cylY(0.0045, 0.028, 0, 0.096, 0.12, BR, 10); cylY(0.013, 0.004, 0, 0.0845, 0.12, BR, 20); const sun = ball(0.0095, 1, 1, 1, 0, 0.114, 0.12, own(W.sunM), undefined, 16); sun.castShadow = false; // the orrery
        const arms = [[0.021, 0.0032, 0xb8a890, 1.9], [0.034, 0.0052, 0x4a90e0, 1.2], [0.048, 0.0044, 0xd8583a, 0.8], [0.066, 0.0078, 0xe0b878, 0.45]].map(([r, s, c, sp], i) => { const a = new THREE.Group(); a.position.set(0, 0.104 + i * 0.0026, 0.12); g.add(a); const rod = mesh(SS.geo('worRod' + i, () => new THREE.CylinderGeometry(0.0009, 0.0009, r, 5).rotateZ(PI / 2).translate(r / 2, 0, 0)), BR, 0, 0, 0, 0, 0, 0, a); rod.castShadow = false; mesh(SS.geo('worPin' + i, () => new THREE.CylinderGeometry(0.0008, 0.0008, 0.009, 5)), BR, r, 0.004, 0, 0, 0, 0, a); ball(s, 1, 1, 1, r, 0.0085, 0, planetMat(c), a, 14); if (i === 3) mesh(SS.geo('worRing', () => new THREE.RingGeometry(0.0102, 0.0142, 26).rotateX(-PI / 2 + 0.35)), W.gold2, r, 0.0085, 0, 0, 0, 0, a); a.userData.sp = sp; a.userData.ph = i * 1.7; return a; });
        box(0.028, 0.022, 0.085, 0, 0.014, 0.2, W.ebony); mesh(SS.geo('worBadge', () => new THREE.CircleGeometry(0.009, 5)), W.gold2, 0.0176, 0.02, 0.05, 0, PI / 2, 0);             // the school's star
        box(0.0035, 0.007, 0.0035, 0, 0.0895, 0.335, BR);
        anim.push((dt, t) => { for (const a of arms) a.rotation.y = a.userData.ph + t * a.userData.sp; sun.material.color.setRGB(1, 0.86 + Math.sin(t * 4) * 0.06, 0.5); const p = 0.55 + Math.sin(t * 1.7) * 0.2; star.material.opacity = p; star.rotation.z = t * 0.4; });
        sight = [0, 0.142, -0.06]; fore = [0, 0.004, 0.2]; mag = [0, 0.055, -0.05];
        k.point('muzzle', 0, 0.055, 0.35); k.point('eject', 0.04, 0.06, 0.0);
        break;
      }
      // ---------- Gehenna: a heart that has not stopped, in what is left of its ribs, a windpipe for a barrel and a hand round the end of it ----------
      case 'undertow': {
        const F = W.flesh, D = W.fleshDark, Bn = W.bone, Bd = W.boneDark;
        k.grip(Bd, -0.034, -0.045, { w: 0.03 }); for (let i = 0; i < 4; i++) box(0.0325, 0.006, 0.05, 0, -0.012 - i * 0.017, -0.038 - i * 0.0055, W.leatherDark, 0.3); guard(0.018, 0, 0.01, 0.008); k.trig(0.004, 0.01, Bn); // bone, wrapped in hide
        const heart = new THREE.Group(); heart.position.set(0, 0.048, 0.03); g.add(heart);                                                // the heart
        const H1 = ball(0.034, 0.95, 1.05, 1.25, 0, 0, 0, F, heart, 22), H2 = ball(0.024, 1, 1, 1.1, 0.014, 0.014, -0.03, F, heart, 18), H3 = ball(0.022, 1, 1, 1.1, -0.015, 0.012, -0.028, D, heart, 18); void [H1, H2, H3];
        const vein = mesh(SS.geo('wutVein', () => { const L = [], v = (pts, r) => L.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new V3(...q))), 18, r, 5), 0xffffff]); for (let i = 0; i < 9; i++) { const a = i * 0.7, q = []; for (let j = 0; j < 6; j++) { const u = j / 5, e = -1.1 + u * 2.1, b = a + Math.sin(u * 4 + i) * 0.4; q.push([Math.cos(b) * Math.cos(e) * 0.0335, Math.sin(b) * Math.cos(e) * 0.0368, Math.sin(e) * 0.044]); } v(q, 0.0016 - (i % 3) * 0.0003); } return join(L); }), W.vein, 0, 0, 0, 0, 0, 0, heart); vein.castShadow = false;
        for (const [pts, r, m] of [[[[0.012, 0.075, 0.0], [0.02, 0.1, 0.02], [0.012, 0.098, 0.07], [0.004, 0.07, 0.11]], 0.0075, F], [[[-0.014, 0.072, 0.0], [-0.03, 0.09, 0.0], [-0.034, 0.07, 0.06], [-0.016, 0.052, 0.12]], 0.006, W.vein], [[[0.02, 0.02, 0.03], [0.036, 0.004, 0.07], [0.03, 0.016, 0.14], [0.012, 0.036, 0.19]], 0.005, D], [[[0, 0.05, -0.02], [0.004, 0.056, -0.06], [-0.004, 0.04, -0.1], [0, 0.03, -0.135]], 0.009, D]]) mesh(SS.geo('wutT' + r, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new V3(...q))), 26, r, 10)), m, 0, 0, 0); // arteries into the barrel
        for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -0.032 + i * 0.0245, r = 0.0445 - Math.abs(i - 2.4) * 0.003; mesh(SS.geo('wutRib' + i + s, () => { const q = []; for (let j = 0; j <= 10; j++) { const a = PI * (0.5 - (j / 10) * 0.86); q.push(new V3(s * Math.cos(a) * r, 0.05 + Math.sin(a) * r * 1.08, z + Math.sin(j / 10 * PI) * 0.01)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 16, 0.0034 - i * 0.0002, 7); }), i % 2 ? Bn : Bd, 0, 0, 0); } // the ribs
        for (let i = 0; i < 13; i++) { const z = -0.06 + i * 0.0225; ball(0.0085, 1.15, 0.9, 1, 0, 0.0985 - (i > 7 ? (i - 7) * 0.003 : 0), z, i % 2 ? Bn : Bd, undefined, 10); cone(0.0034, 0.014, 0, 0.108 - (i > 7 ? (i - 7) * 0.003 : 0), z - 0.002, Bn, -0.45, 0, 0, undefined, 6); } // the spine along the top
        cyl(0.0165, 0.22, 0, 0.05, 0.215, D, 18); for (let i = 0; i < 10; i++) torus(0.0178, 0.0036, 0, 0.05, 0.12 + i * 0.0205, i % 2 ? Bd : W.gristle);                  // the windpipe
        const maw = mesh(SS.geo('wutMaw', () => new THREE.CircleGeometry(0.0155, 20)), W.socket, 0, 0.05, 0.3262); maw.castShadow = false; const wet = mesh(SS.geo('wutWet', () => new THREE.TorusGeometry(0.0145, 0.0042, 8, 22)), F, 0, 0.05, 0.3245);
        const fingers = [];                                                                                                                // a hand that will not let go of it
        for (let i = 0; i < 5; i++) { const a = i === 4 ? PI * 1.42 : PI * (0.12 + i * 0.235), f = new THREE.Group(); f.position.set(Math.cos(a) * 0.022, 0.05 + Math.sin(a) * 0.022, 0.262); f.rotation.z = a - PI / 2; g.add(f); const q = mesh(SS.geo('wutF1', () => new THREE.CylinderGeometry(0.0034, 0.0042, 0.036, 8).rotateX(PI / 2).translate(0, 0, 0.018)), Bn, 0, 0, 0, 0, 0, 0, f); ball(0.0046, 1, 1, 1, 0, 0, 0.037, Bd, f, 8); const tip = new THREE.Group(); tip.position.set(0, 0, 0.038); tip.rotation.x = 0.75; f.add(tip); mesh(SS.geo('wutF2', () => new THREE.CylinderGeometry(0.0026, 0.0034, 0.026, 8).rotateX(PI / 2).translate(0, 0, 0.013)), Bn, 0, 0, 0, 0, 0, 0, tip); mesh(SS.geo('wutF3', () => new THREE.ConeGeometry(0.0027, 0.015, 7).rotateX(PI / 2).translate(0, 0, 0.033)), W.horn, 0, 0, 0, 0, 0, 0, tip); q.castShadow = false; fingers.push([f, tip, i]); }
        k.stock(Bd, { w: 0.022, zf: -0.1, zb: -0.25, yt: 0.05, ytb: 0.062, yb: 0.02, ybb: 0.0 }); ball(0.018, 0.9, 1.5, 0.7, 0, 0.032, -0.252, Bn, undefined, 14);           // a shoulder blade
        box(0.02, 0.018, 0.07, 0, 0.018, 0.2, Bd);
        anim.push((dt, t) => { const b = (t * 1.25) % 1, p = Math.exp(-b * 9) + Math.exp(-Math.abs(b - 0.22) * 16) * 0.6; heart.scale.set(1 + p * 0.1, 1 + p * 0.07, 1 + p * 0.06); wet.scale.setScalar(1 + p * 0.12); for (const [f, tip, i] of fingers) { f.rotation.x = Math.sin(t * 1.1 + i * 1.3) * 0.05 - p * 0.05; tip.rotation.x = 0.75 + Math.sin(t * 0.9 + i) * 0.12 + p * 0.12; } });
        sight = [0, 0.13, -0.07]; fore = [0, 0.008, 0.2]; mag = [0, 0.05, 0.03];
        k.point('muzzle', 0, 0.05, 0.335); k.point('eject', 0.045, 0.05, 0.03);
        break;
      }
      // ---------- the Midway's secret: a lacquered steam organ with a rank of brass pipes, a punched roll turning in a glass window ----------
      case 'calliope': {
        const lacq = W.lacquer, gold = W.gold;
        box(0.07, 0.07, 0.2, 0, 0.045, 0.02, lacq);                                                         // the organ case
        for (const z of [-0.075, 0.115]) box(0.074, 0.074, 0.008, 0, 0.045, z, gold);                       // gilded end frames
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) torus(0.012, 0.0018, s * 0.0352, 0.045, -0.04 + i * 0.05, gold, 0, PI / 2, 0); // scrollwork medallions
        const win = mesh(SS.geo('wclWin', () => new THREE.PlaneGeometry(0.05, 0.034)), W.glass, 0.0355, 0.05, 0.03, 0, PI / 2, 0); win.renderOrder = 2; // a window onto the music roll
        const roll = cylX(0.012, 0.05, 0.022, 0.05, 0.03, W.cream, 12);
        const pipes = [];                                                                                      // a rank of brass pipes up the left side, short to tall
        for (let i = 0; i < 6; i++) {
          const h = 0.04 + i * 0.011, z = -0.06 + i * 0.03, x = -0.03;
          cylY(0.0075, h, x, 0.08 + h / 2, z, W.brass, 12); box(0.009, 0.004, 0.005, x, 0.088, z + 0.0075, W.socket); // the mouth of the pipe
          pipes.push(ball(0.007, 1, 1, 1, x, 0.08 + h + 0.003, z, own(W.lavaAdd), undefined, 8));
        }
        for (let i = 0; i < 5; i++) cylY(0.0048, 0.025 + i * 0.007, 0.03, 0.08 + (0.025 + i * 0.007) / 2, -0.04 + i * 0.03, W.brassDark, 10); // a smaller rank on the right
        cyl(0.012, 0.12, 0, 0.045, 0.18, W.brass, 14); cyl(0.013, 0.06, 0, 0.045, 0.26, W.brass, 22, 0.036); torus(0.036, 0.0028, 0, 0.045, 0.29, gold); // the horn: the muzzle
        const crank = new THREE.Group(); crank.position.set(0.04, 0.03, -0.04); g.add(crank);
        mesh(SS.geo('wclAxle', () => new THREE.CylinderGeometry(0.003, 0.003, 0.012, 6).rotateZ(PI / 2)), W.brass, 0.004, 0, 0, 0, 0, 0, crank);
        mesh(SS.geo('wclArm', () => new THREE.BoxGeometry(0.004, 0.03, 0.006)), W.brass, 0.01, 0.013, 0, 0, 0, 0, crank); ball(0.006, 1, 1.4, 1, 0.015, 0.028, 0, W.ebony, crank, 8);
        for (const s of [-1, 1]) torus(0.006, 0.0015, s * 0.036, 0.08, -0.07, W.brass, 0, 0, PI / 2); // strap rings
        k.grip(W.ebony, -0.03, -0.03, { w: 0.03 }); guard(0.018, 0, 0.012, 0.01); k.trig(0.008, 0.01, W.steelDark);
        box(0.004, 0.008, 0.004, 0, 0.092, 0.11, gold);
        anim.push((dt, t) => {
          roll.rotation.x = t * 3; crank.rotation.x = -t * 3;
          pipes.forEach((p, i) => { const on = Math.sin(t * 5 - i * 0.9) > 0.55; p.material.opacity = on ? 0.75 : 0.15; p.scale.setScalar(on ? 1.4 : 1); });
        });
        sight = [0, 0.1, -0.06]; fore = [0, -0.005, 0.16]; mag = [0.04, 0.05, 0.03];
        k.point('muzzle', 0, 0.045, 0.3); k.point('eject', 0.04, 0.08, 0.0);
        break;
      }
    }
    g.userData.sight = new V3(...sight); g.userData.fore = new V3(...fore); g.userData.mag = new V3(...mag);
    g.userData.type = type; g.userData.wonder = true;
    g.userData.tick = (dt, t) => { for (const f of anim) f(dt, t); };
    return g;
  };

  // ======================= glow particles: one draw call, per-particle size and color =======================
  class Glow {
    constructor(scene, max = 900) {
      this.max = max; this.q = [];
      this.P = new Float32Array(max * 3); this.C = new Float32Array(max * 4); this.S = new Float32Array(max);
      const geo = this.geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('col', new THREE.BufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('size', new THREE.BufferAttribute(this.S, 1).setUsage(THREE.DynamicDrawUsage));
      geo.setDrawRange(0, 0);
      this.mat = new THREE.ShaderMaterial({
        uniforms: { map: { value: glowTex() }, scale: { value: 800 } },
        vertexShader: 'attribute float size; attribute vec4 col; uniform float scale; varying vec4 vC;\nvoid main() { vC = col; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(size * scale / max(0.05, -mv.z), 0.0, 300.0); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform sampler2D map; varying vec4 vC;\nvoid main() { float a = texture2D(map, gl_PointCoord).a * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, a); }',
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      this.pts = new THREE.Points(geo, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 6; scene.add(this.pts);
      this.cc = {};
    }
    col(hex) { return this.cc[hex] || (this.cc[hex] = new THREE.Color(hex)); }
    emit(p, v, life, size, hex, o) {
      if (this.q.length >= this.max) this.q.shift();
      const c = this.col(hex);
      this.q.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, life, max: life, s0: size, s1: o && o.s1 !== undefined ? o.s1 : size * 0.25, r: c.r, g: c.g, b: c.b, a: (o && o.a) || 1, grav: (o && o.g) || 0, drag: (o && o.drag) || 0 });
    }
    update(dt, cam, h) {
      this.mat.uniforms.scale.value = h / (2 * Math.tan((cam.fov * PI) / 360));
      const P = this.P, C = this.C, S = this.S; let i = 0;
      this.q = this.q.filter((q) => (q.life -= dt) > 0);
      for (const q of this.q) {
        if (q.grav) q.vy -= 9.8 * q.grav * dt;
        if (q.drag) { const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy *= d; q.vz *= d; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        const k = q.life / q.max, fade = Math.min(1, k * 2.2) * Math.min(1, (1 - k) * 14 + 0.25);
        P[i * 3] = q.x; P[i * 3 + 1] = q.y; P[i * 3 + 2] = q.z;
        C[i * 4] = q.r; C[i * 4 + 1] = q.g; C[i * 4 + 2] = q.b; C[i * 4 + 3] = q.a * fade;
        S[i] = q.s1 + (q.s0 - q.s1) * k; i++;
      }
      this.geo.setDrawRange(0, i);
      for (const n of ['position', 'col', 'size']) this.geo.attributes[n].needsUpdate = true;
    }
  }

  // ======================= the shots =======================
  // speed m/s, gravity, lifetime, radius, homing strength, damage at wave 1 (scales with the wave)
  const KIND = {
    orb:   { speed: 13, grav: 0, life: 3.2, r: 0.3, color: 0x7affd4, home: 3.4, boom: { r: 2.7, dmg: 260, n: 46, light: 5 } },
    thorn: { speed: 21, grav: 0.6, life: 2.6, r: 0.2, color: 0x9dff5a, boom: { r: 3.3, dmg: 210, n: 34, light: 3, f: 'slow' } },
    petal: { speed: 30, grav: 0, life: 1.15, r: 0.32, color: 0xff8fc8, pierce: 3, dmg: 135 },
    saw:   { speed: 23, grav: 0, life: 2.8, r: 0.36, color: 0xffb070, pierce: 8, bounce: 4, dmg: 165 },
    field: { speed: 24, grav: 0.45, life: 2.2, r: 0.18, color: 0x6ab8ff, dmg: 100 },
    skull: { speed: 18, grav: 0, life: 3.0, r: 0.34, color: 0xff6a1a, home: 1.2, dmg: 240, boom: { r: 3.4, dmg: 280, n: 64, light: 7, f: 'burn' } },
    frost: { speed: 26, grav: 0, life: 2.4, r: 0.22, color: 0x9fe8ff, boom: { r: 3.0, dmg: 190, n: 54, light: 4, f: 'freeze' } },
    balloon: { speed: 15, grav: -0.03, life: 2.6, r: 0.3, color: 0xff5aa8, home: 0.9, dmg: 30, boom: { r: 3.3, dmg: 330, n: 50, light: 5, f: 'stun' } }, // ties itself on; the pop is what hurts
    tube: { speed: 24, grav: 0.55, life: 2.6, r: 0.2, color: 0xff4a8a, dmg: 150 },
    note: { speed: 19, grav: 0, life: 2.4, r: 0.22, color: 0xffd040, home: 4.2, dmg: 150 },
    crow: { speed: 11, grav: 0, life: 5.2, r: 0.2, color: 0xffa838, dmg: 70, peck: 30 },
    sun: { speed: 17, grav: 0, life: 0.95, r: 0.3, color: 0xffd890, dmg: 90, boom: { r: 3.8, dmg: 330, n: 80, light: 8, f: 'stun' } },
    pool: { speed: 18, grav: 0.6, life: 2.4, r: 0.22, color: 0xd01020, dmg: 90 },
  };
  const COLORS = { crow: 0xffa838, train: 0xff4a30, sun: 0xffd890, pool: 0xd01020, tube: 0xff4a8a, orb: 0x7affd4, chain: 0x8fd0ff, thorn: 0x9dff5a, ray: 0x6aff4a, petal: 0xff8fc8, saw: 0xffb070, field: 0x6ab8ff, skull: 0xff6a1a, frost: 0x9fe8ff, wave: 0xe8dcb8, steam: 0xe8f4ee, balloon: 0xff5aa8, note: 0xffd040 };
  Object.defineProperty(KIND, 'quiet', { value: { hook: 1, claw: 1, photo: 1 } }); // (no muzzle flash)
  SS.WKIND = KIND; SS.WCOLORS = COLORS; // (js/oddguns.js adds its own)
  const PARTY = [0xff4a8a, 0x4ad0ff, 0xffd040, 0x7aff5a, 0xb070ff, 0xff8a3a];
  const neonMats = {}, neonMat = (c) => neonMats[c] || (neonMats[c] = new THREE.MeshBasicMaterial({ color: c, fog: false })), NEONS = [0xff2a6a, 0x3ac0ff, 0xb050ff, 0xffa030, 0x40ffa0, 0xff4030];
  const balloonMats = {}, balloonMat = (c) => balloonMats[c] || (balloonMats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.22, metalness: 0.05, emissive: c, emissiveIntensity: 0.3 }));
  let stringMat = null, noteMat = null;

  let PG = null; // projectile geometries and materials
  function pgeo() {
    if (PG) return PG;
    const W = wmats();
    PG = {
      orb: new THREE.SphereGeometry(0.075, 14, 10), orbIn: new THREE.SphereGeometry(0.13, 14, 10),
      seed: new THREE.DodecahedronGeometry(0.07, 0), seedCore: new THREE.SphereGeometry(0.035, 8, 6), spike: new THREE.ConeGeometry(0.012, 0.06, 5),
      petal: new THREE.SphereGeometry(1, 10, 6).scale(0.07, 0.012, 0.17),
      saw: sawGeo(0.11, 18)(), bolt: new THREE.CylinderGeometry(0.012, 0.012, 0.13, 8).rotateX(PI / 2), boltTip: new THREE.ConeGeometry(0.016, 0.04, 8).rotateX(PI / 2).translate(0, 0, 0.08),
      skull: new THREE.SphereGeometry(0.11, 16, 12), jaw: new THREE.BoxGeometry(0.11, 0.03, 0.1), eye: new THREE.SphereGeometry(0.026, 8, 6), flame: new THREE.ConeGeometry(0.06, 0.24, 8),
      root: new THREE.ConeGeometry(0.07, 1, 6).translate(0, 0.5, 0), beam: new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), dome: new THREE.SphereGeometry(1, 20, 10, 0, PI * 2, 0, PI / 2),
      ring: new THREE.RingGeometry(0.85, 1, 48).rotateX(-PI / 2),
      orbMat: new THREE.MeshBasicMaterial({ color: 0xd8fff4 }), orbAdd: new THREE.MeshBasicMaterial({ color: 0x5effc8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }),
      rootMat: new THREE.MeshStandardMaterial({ color: 0x3b2a18, roughness: 0.9 }), W,
      iceShell: new THREE.CylinderGeometry(0.36, 0.42, 1.95, 9, 1).translate(0, 0, 0), // the block of ice around a frozen zombie
      iceMat: new THREE.MeshStandardMaterial({ color: 0xaee8ff, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.2, emissive: 0x2a6a88, emissiveIntensity: 0.5, depthWrite: false, flatShading: true }),
      iceThaw: new THREE.MeshStandardMaterial({ color: 0xaee8ff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.2, emissive: 0x2a6a88, emissiveIntensity: 0.3, depthWrite: false, flatShading: true }),
    };
    return PG;
  }

  // ======================= The Rookery: every crow in the air, drawn as one =======================
  const crowGeo = () => SS.geo('wCrowB', () => { // it faces +z
    const K = 0x101016, K2 = 0x1a1a24, L = [], s = (r, sx, sy, sz, x, y, z, c, rx = 0) => L.push([new THREE.SphereGeometry(r, 10, 8).scale(sx, sy, sz).rotateX(rx).translate(x, y, z), c]);
    s(0.055, 0.95, 0.9, 2, 0, 0, 0, K, -0.12); s(0.036, 1, 1, 1.15, 0, 0.034, 0.115, K); s(0.04, 0.95, 1, 1.3, 0, 0.012, 0.075, K2, -0.4);
    L.push([new THREE.ConeGeometry(0.0135, 0.075, 6).rotateX(PI / 2).translate(0, 0.028, 0.178), 0x2c2a28]);
    for (let i = -2; i <= 2; i++) L.push([new THREE.BoxGeometry(0.022, 0.004, 0.13).translate(0, 0, -0.06).rotateY(i * 0.13).translate(0, -0.012 - Math.abs(i) * 0.002, -0.095), i % 2 ? K2 : K]); // the tail, fanned
    for (const x of [-1, 1]) { s(0.0075, 1, 1, 1, x * 0.029, 0.043, 0.132, 0xffa030); L.push([new THREE.CylinderGeometry(0.003, 0.003, 0.05, 4).rotateX(0.9).translate(x * 0.018, -0.055, -0.03), 0x2c2a28]); }
    return join(L);
  });
  const wingGeo = () => SS.geo('wCrowW', () => { // one wing, out along +x, ragged at the end
    const s = new THREE.Shape(); s.moveTo(0, 0.05); s.quadraticCurveTo(0.12, 0.09, 0.2, 0.055); s.lineTo(0.31, 0.03); s.lineTo(0.255, 0.01); s.lineTo(0.3, -0.022); s.lineTo(0.235, -0.024); s.lineTo(0.262, -0.062); s.lineTo(0.195, -0.052); s.lineTo(0.2, -0.09); s.lineTo(0.14, -0.07); s.quadraticCurveTo(0.06, -0.095, 0, -0.06); s.lineTo(0, 0.05);
    const g = new THREE.ShapeGeometry(s, 5).rotateX(PI / 2); return join([[g, 0x14141c]]);
  });
  let crowMat = null; const crowM = () => crowMat || (crowMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.2, side: THREE.DoubleSide, emissive: 0x10101c, emissiveIntensity: 0.55 }));
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new V3(), _p = new V3(), _e = new THREE.Euler();
  class Flock {
    constructor(scene) {
      this.b = new THREE.InstancedMesh(crowGeo(), crowM(), 40); this.w = new THREE.InstancedMesh(wingGeo(), crowM(), 80);
      for (const m of [this.b, this.w]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; m.userData.noCollide = m.userData.noFuse = true; scene.add(m); }
    }
    draw(L) {
      const n = Math.min(40, L.length); this.b.visible = this.w.visible = n > 0; this.b.count = n; this.w.count = n * 2; if (!n) return;
      for (let i = 0; i < n; i++) {
        const p = L[i], v = p.look, yaw = Math.atan2(v.x, v.z), pitch = -Math.atan2(v.y, Math.hypot(v.x, v.z)) * 0.8 + (p.dip || 0), k = p.size, fl = Math.sin(p.fl) * (p.on ? 0.75 : 0.95) + 0.12;
        _q.setFromEuler(_e.set(pitch, yaw, p.bank || 0, 'YXZ')); _m.compose(p.pos, _q, _s.set(k, k, k)); this.b.setMatrixAt(i, _m);
        for (const s of [1, -1]) { _p.set(s * 0.03 * k, 0.02 * k, 0.02 * k).applyQuaternion(_q).add(p.pos); _q2.setFromEuler(_e.set(0, 0, s * fl, 'YXZ')).premultiply(_q); this.w.setMatrixAt(i * 2 + (s < 0 ? 1 : 0), _m.compose(_p, _q2, _s.set(k * s, k, k * (1 - Math.max(0, -fl) * 0.25)))); }
      }
      this.b.instanceMatrix.needsUpdate = this.w.instanceMatrix.needsUpdate = true;
    }
  }
  // ======================= The Last Train: three lit cars, a level crossing and its rails, all made of light =======================
  let TM = null;
  function trainKit() {
    if (TM) return TM;
    const tex = new THREE.CanvasTexture(SS.canvas(1024, 256, (x, W, H) => { // 0-760: the side of a car; 768-1016: its face; the last column: plain white
      x.fillStyle = '#05080f'; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2c4468'); g.addColorStop(0.5, '#141f34'); g.addColorStop(1, '#0a101c'); x.fillStyle = g; x.fillRect(0, 0, 760, H); x.fillStyle = '#a02a20'; x.fillRect(0, 158, 760, 12); x.fillStyle = '#6a86b0'; x.fillRect(0, 0, 760, 4); x.fillRect(0, 226, 760, 3);
      const lit = (a, b, w, h) => { const q = x.createLinearGradient(0, b, 0, b + h); q.addColorStop(0, '#fff2c8'); q.addColorStop(1, '#d8a050'); x.fillStyle = q; x.fillRect(a, b, w, h); };
      const who = (a, b, h) => { x.fillStyle = '#0a0a10'; x.beginPath(); x.arc(a, b, h * 0.13, 0, 7); x.fill(); x.fillRect(a - h * 0.2, b + h * 0.13, h * 0.4, h); }; // the passengers, standing very still
      for (let i = 0; i < 3; i++) { const a = 96 + i * 236; x.fillStyle = '#0c1422'; x.fillRect(a, 34, 96, 192); lit(a + 8, 46, 36, 96); lit(a + 52, 46, 36, 96); x.save(); x.beginPath(); x.rect(a + 8, 46, 80, 96); x.clip(); who(a + 26, 78, 62); if (i !== 1) who(a + 70, 84, 58); x.restore(); }
      for (const a of [14, 204, 440, 676]) { const w = a === 14 || a === 676 ? 70 : 116; lit(a, 52, w, 72); x.save(); x.beginPath(); x.rect(a, 52, w, 72); x.clip(); for (let j = 0; j < w / 30; j++) if (Math.random() < 0.75) who(a + 14 + j * 28 + Math.random() * 6, 84 + Math.random() * 10, 56); x.restore(); }
      x.fillStyle = '#101a2c'; x.fillRect(768, 0, 248, H); x.fillStyle = '#a02a20'; x.fillRect(768, 158, 248, 12); lit(784, 44, 96, 80); lit(904, 44, 96, 80); x.save(); x.beginPath(); x.rect(784, 44, 96, 80); x.clip(); who(832, 78, 64); x.restore(); x.fillStyle = '#ff9a28'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.fillText('終電', 892, 30); // nobody is ever seen getting off
      for (const a of [808, 976]) { const q = x.createRadialGradient(a, 196, 2, a, 196, 30); q.addColorStop(0, '#ffffff'); q.addColorStop(0.35, '#fff4d0'); q.addColorStop(1, 'rgba(255,220,150,0)'); x.fillStyle = q; x.fillRect(a - 32, 164, 64, 64); }
      x.fillStyle = '#ffffff'; x.fillRect(1018, 0, 6, H);
    })); tex.anisotropy = 4;
    const quad = (Q, a, b, c, d, u0, v0, u1, v1) => { for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) { Q.P.push(...p); Q.U.push(u, v); } };
    const geo = (Q) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q.U, 2)); return g; };
    const CAR = 6.6, GAP = 0.4, w = 1.02, y0 = 0.22, y1 = 2.5, T = { P: [], U: [] }, R = { P: [], U: [] }, su = 760 / 1024, f0 = 768 / 1024, f1 = 1016 / 1024, wu = 1021 / 1024;
    for (let i = 0; i < 3; i++) { // it runs along +z, its nose at 0
      const a = -i * (CAR + GAP), b = a - CAR;
      quad(T, [w, y0, a], [w, y0, b], [w, y1, b], [w, y1, a], 0, 0.06, su, 1); quad(T, [-w, y0, b], [-w, y0, a], [-w, y1, a], [-w, y1, b], 0, 0.06, su, 1);
      quad(T, [-w, y0, a], [w, y0, a], [w, y1, a], [-w, y1, a], f0, 0.06, f1, 1); quad(T, [w, y0, b], [-w, y0, b], [-w, y1, b], [w, y1, b], f0, 0.06, f1, 1); quad(T, [-w, y1, a], [w, y1, a], [w, y1, b], [-w, y1, b], 0.01, 0.985, 0.7, 0.999);
    }
    for (const x of [-0.6, 0.6]) quad(R, [x - 0.035, 0.05, -13], [x + 0.035, 0.05, -13], [x + 0.035, 0.05, 13], [x - 0.035, 0.05, 13], wu, 0.5, wu, 0.5); for (let z = -12.8; z < 13; z += 0.8) quad(R, [-0.95, 0.04, z], [0.95, 0.04, z], [0.95, 0.04, z + 0.13], [-0.95, 0.04, z + 0.13], wu, 0.5, wu, 0.5);
    const mat = (col, k) => new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, head: { value: 0 }, k: { value: k }, col: { value: new THREE.Color(col) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float head; varying vec2 vU; varying float vS;\nvoid main() { vU = uv; vS = position.z + head; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, vS, 1.0); }',
      fragmentShader: 'uniform sampler2D map; uniform float k; uniform vec3 col; varying vec2 vU; varying float vS;\nvoid main() { float a = smoothstep(13.0, 7.5, abs(vS)) * k; if (a < 0.004) discard; gl_FragColor = vec4(texture2D(map, vU).rgb * col, a); }' });
    const post = [], put = (g, c) => post.push([g, c]); for (let i = 0; i < 9; i++) put(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 10).translate(0, 0.125 + i * 0.25, 0), i % 2 ? 0x14120c : 0xe0b020); // a crossing post in black and yellow, the crossed boards, two lamps
    for (const s of [-1, 1]) { put(new THREE.BoxGeometry(0.9, 0.13, 0.025).rotateZ(s * 0.55).translate(0, 2.35, 0.05 + s * 0.013), 0xe8c030); put(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 20).rotateX(PI / 2).translate(s * 0.3, 1.72, 0.03), 0x101010); } put(new THREE.BoxGeometry(0.7, 0.05, 0.05).translate(0, 1.72, 0), 0x202020);
    TM = { train: geo(T), rail: geo(R), mat, len: CAR * 3 + GAP * 2, post: join(post), postM: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 }), lamp: new THREE.CircleGeometry(0.115, 18).translate(0, 0, 0.055), warm: [mat(0xffffff, 1), mat(0xffffff, 1)] };
    return TM;
  }
  // ======================= The Orrery's planets, The Undertow's hands =======================
  const PLANETS = [[0.75, 0.075, 5.2, 0xc8b8a0], [1.35, 0.12, 3.7, 0x5aa0f0], [2.05, 0.1, 2.7, 0xe8603c], [2.9, 0.19, 1.9, 0xe8c080]]; // how far out, how big, how fast, what colour
  const orbitGeo = () => SS.geo('wOrbit', () => join(PLANETS.map(([r]) => [new THREE.RingGeometry(r - 0.008, r + 0.008, 72).rotateX(-PI / 2), 0xffffff])));
  let poolTex = null, handMat = null, bloodMat = null;
  const poolT = () => poolTex || (poolTex = new THREE.CanvasTexture(SS.canvas(256, 256, (x, s) => { // blood with a ragged edge and a slow whirl in it
    x.translate(s / 2, s / 2); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * PI * 2, r = 104 + Math.sin(a * 5) * 7 + Math.sin(a * 11 + 1) * 5 + Math.sin(a * 17 + 2) * 3; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); for (let i = 0; i < 16; i++) { const a = Math.random() * 7, r = 108 + Math.random() * 14; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 1.5 + Math.random() * 4, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'source-atop'; for (let k = 0; k < 7; k++) { x.strokeStyle = k % 2 ? 'rgba(90,30,30,.5)' : 'rgba(150,80,80,.45)'; x.lineWidth = 5 + Math.random() * 7; x.beginPath(); for (let i = 0; i < 60; i++) { const a = k * 0.9 + i * 0.085, r = 6 + i * 1.8; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); }
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, 'rgba(30,0,4,.95)'); g.addColorStop(1, 'rgba(30,0,4,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 60, 0, 7); x.fill();
  })));
  const handGeo = () => SS.geo('wHand', () => { // an arm out of the floor, the fingers wide open
    const L = [], A = 0x5a1216, B = 0x7a2220, limb = (a, b, r0, r1, c) => { const d = new V3().subVectors(b, a), h = d.length(); L.push([new THREE.CylinderGeometry(r1, r0, h, 7).translate(0, h / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()))).translate(a.x, a.y, a.z), c]); L.push([new THREE.SphereGeometry(r1, 7, 5).translate(b.x, b.y, b.z), c]); };
    const e = new V3(0.03, 0.34, 0), w = new V3(0, 0.62, 0.02); limb(new V3(0, -0.15, 0), e, 0.055, 0.042, A); limb(e, w, 0.044, 0.028, A); L.push([new THREE.SphereGeometry(0.045, 8, 6).scale(1, 1.15, 0.5).translate(0, 0.67, 0.02), B]);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.024, k = new V3(x * 1.6, 0.76 - Math.abs(i - 1.4) * 0.008, 0.035), t = new V3(x * 2.3, 0.815 - Math.abs(i - 1.4) * 0.016, 0.085); limb(new V3(x, 0.7, 0.02), k, 0.0115, 0.0095, B); limb(k, t, 0.0095, 0.005, A); }
    const k = new V3(0.075, 0.69, 0.045), t = new V3(0.092, 0.735, 0.075); limb(new V3(0.032, 0.645, 0.025), k, 0.013, 0.0105, B); limb(k, t, 0.0105, 0.006, A); return join(L);
  });
  const handM = () => handMat || (handMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05, emissive: 0x2a0204, emissiveIntensity: 0.6 }));
  const bloodM = () => bloodMat || (bloodMat = new THREE.MeshStandardMaterial({ map: poolT(), color: 0x8a0a10, roughness: 0.07, metalness: 0.25, emissive: 0x2c0004, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));

  class Wonder {
    // everything this map's wonder weapon is made of, once, while the match is loading: its first shot must not stutter
    warm(type) {
      const W = new THREE.Group(), d = SS.WEAPONS[type], add = (o) => { o.frustumCulled = false; W.add(o); }; if (!d) return W;
      const kind = d.wonder; if (KIND[kind]) W.add(this.makeMesh(kind)); const k1 = (geo, m) => add(new THREE.Mesh(geo, m));
      if (kind === 'crow') { this.flock = this.flock || new Flock(this.g.scene); for (const m of [this.flock.b, this.flock.w]) { const i = new THREE.InstancedMesh(m.geometry, m.material, 1); i.setMatrixAt(0, _m.makeScale(0.001, 0.001, 0.001)); add(i); } }
      if (kind === 'train') { const T = trainKit(); k1(T.train, T.warm[0]); k1(T.rail, T.warm[1]); k1(T.post, T.postM); }
      if (kind === 'pool') { k1(new THREE.CircleGeometry(1, 40), bloodM()); const i = new THREE.InstancedMesh(handGeo(), handM(), 1); i.setMatrixAt(0, _m.makeScale(0.001, 0.001, 0.001)); add(i); }
      if (kind === 'sun') for (const p of PLANETS) k1(SS.geo('wPlanet', () => new THREE.SphereGeometry(1, 16, 12)), planetMat(p[3]));
      W.traverse((o) => { o.frustumCulled = false; }); return W;
    }
    constructor(g) {
      this.g = g; this.glow = new Glow(g.scene, SS.mobile ? 500 : 900); this.proj = []; this.fx = []; this.v2 = new THREE.Vector2();
    }
    mul() { const g = this.g, w = g.weapon; return (1 + 0.12 * Math.max(0, g.wave - 1)) * (g.fury > 0 ? 2 : 1) * (w && w.forged && SS.WEAPONS[w.type].wonder ? 1.75 : 1); } // (forged in The Witching Hour: far harder)
    alive() { return this.g.zombies.filter((z) => z.state !== 'dead' && !z.hidden && z.state !== 'rise'); }
    center(z) { return new V3(z.pos.x, 1.0 * (z.scale || 1), z.pos.z); }
    vol(pos) { const p = this.g.camera.position; return clamp(1.25 - Math.hypot(pos.x - p.x, pos.z - p.z) / 30, 0.06, 1); }
    // flash the shared light in the shot's color
    flash(pos, hex, k = 4, t = 0.1) { const fx = this.g.fx; fx.flashLight.color.setHex(hex); fx.flashLight.position.copy(pos); fx.flashLight.intensity = k; fx.flashT = Math.max(fx.flashT, t); }
    burst(pos, hex, n, speed = 3, size = 0.22, life = 0.5, grav = 0) {
      for (let i = 0; i < n; i++) this.glow.emit(pos, rndDir().multiplyScalar(rand(0.3, 1) * speed), rand(life * 0.5, life), rand(size * 0.5, size), hex, { g: grav, drag: 2.5 });
    }
    // damage a zombie (only the shooter does this; the host applies it and any status effect)
    hit(z, dmg, point, dir, f, part, dist, quiet) {
      const g = this.g; if (!z || z.state === 'dead') return;
      if (!part) part = point.y / (z.scale || 1) > 1.5 ? 'head' : 'body';
      g.dealDamage(z, Math.round(dmg), part, point, dir, dist !== undefined ? dist : point.distanceTo(g.player.pos), f);
      if (quiet) return; // field ticks: no points, no hit sounds
      g.addPoints(10); g.hitmark(z.state === 'dead');
      const now = performance.now(); if (now - (this.hmT || 0) > 90) { this.hmT = now; SS.Audio.hitmark(); }
    }

    // ---- firing (the local player) ----
    fire(d, mz) {
      const g = this.g, cam = g.camera, fwd = new V3(0, 0, -1).applyQuaternion(cam.quaternion), kind = d.wonder;
      const aim = g.rayWall(cam.position, fwd, 60), dir = aim.point.clone().sub(mz);
      if (dir.lengthSq() < 0.01 || dir.normalize().dot(fwd) < 0.2) dir.copy(fwd);
      let x = null;
      if (kind === 'chain') x = this.chain(cam.position, fwd, mz, true).map(arr);
      else if (kind === 'ray') x = arr(this.ray(cam.position, fwd, mz, true));
      else if (kind === 'wave' || kind === 'steam') { this.wave(mz, fwd, true, kind); g.shake = Math.max(g.shake, 0.3); }
      else if (kind === 'petal') for (let i = -2; i <= 2; i++) this.spawn('petal', mz, dir.clone().applyAxisAngle(UP, i * 0.1), true, i);
      else if (kind === 'crow') this.crows(mz, dir, true);
      else if (kind === 'train') x = this.crossing(cam.position, fwd);
      else if (SS.ODD && SS.ODD.kinds[kind]) x = SS.ODD.kinds[kind].fire(this, mz, dir, fwd); // the odd guns (js/oddguns.js)
      else this.spawn(kind, mz, dir, true);
      if (!KIND.quiet[kind]) this.muzzle(mz, dir, COLORS[kind]);
      if (g.net) g.net.send({ t: 'wf', by: g.myId, k: kind, m: arr(mz), d: arr(dir), x });
    }
    remote(m) { // another player's shot: same visuals, no damage
      const mz = vec(m.m), dir = vec(m.d), kind = m.k;
      SS.Audio.shot('w_' + kind, this.vol(mz), { x: mz.x, y: mz.y, z: mz.z });
      if (kind === 'chain' && m.x) { const pts = m.x.map(vec); for (let i = 1; i < pts.length; i++) { this.bolt(pts[i - 1], pts[i], this.hue(i - 1)); this.zapFx(pts[i]); } }
      else if (kind === 'ray' && m.x) this.beam(mz, vec(m.x), COLORS.ray);
      else if (kind === 'wave' || kind === 'steam') this.wave(mz, dir, false, kind);
      else if (kind === 'petal') for (let i = -2; i <= 2; i++) this.spawn('petal', mz, dir.clone().applyAxisAngle(UP, i * 0.1), false, i);
      else if (kind === 'crow') this.crows(mz, dir, false);
      else if (kind === 'train') { if (m.x) this.train(m.x, false); }
      else if (SS.ODD && SS.ODD.kinds[kind]) SS.ODD.kinds[kind].remote(this, mz, dir, m);
      else if (KIND[kind]) { const p = this.spawn(kind, mz, dir, false); if (p) p.by = m.by; }
      if (!KIND.quiet[kind]) this.muzzle(mz, dir, COLORS[kind] || 0xffffff);
    }
    muzzle(mz, dir, hex) {
      this.flash(mz, hex, 3.5, 0.06);
      for (let i = 0; i < 10; i++) this.glow.emit(mz, dir.clone().multiplyScalar(rand(1, 4)).add(rndDir().multiplyScalar(0.8)), rand(0.12, 0.25), rand(0.05, 0.14), hex, { drag: 4 });
    }

    // ---- instant shots ----
    firstTarget(origin, fwd, range) {
      const g = this.g, wall = g.rayWall(origin, fwd, range), hb = [];
      for (const z of this.alive()) hb.push(...z.hit);
      g.rc.set(origin, fwd); g.rc.far = wall.dist;
      const it = g.rc.intersectObjects(hb, false).find((i) => i.object.zref && i.distance > 0.3);
      if (it) return { z: it.object.zref, wall };
      let best = 0.965, z0 = null; // nothing under the crosshair: the zombie closest to the aim line
      for (const z of this.alive()) {
        const c = this.center(z), d = c.clone().sub(origin), L = d.length(); if (L > range) continue;
        const dot = d.normalize().dot(fwd); if (dot > best && g.rayWall(origin, d, L).dist >= L - 0.6) { best = dot; z0 = z; }
      }
      return { z: z0, wall };
    }
    get moth() { return this.g.map.id === 'slackwater'; } // (The Bug Lamp fires moths instead of ghost lights)
    hue(n) { return this.g.map.id === 'juniper' ? [0xff4a30, 0x40f070, 0xffc840, 0x5a98ff, 0xff6ad8][n % 5] : COLORS.chain; } // (Blown Fuse: every jump another colour)
    chain(origin, fwd, mz, mine) { // Detention Coil: a bolt that jumps from zombie to zombie
      const g = this.g, pts = [mz.clone()], { z: first, wall } = this.firstTarget(origin, fwd, 32);
      if (!first) { pts.push(wall.point.clone()); this.bolt(mz, wall.point, COLORS.chain); this.zapFx(wall.point); return pts; }
      const seen = new Set(); let cur = first, from = mz.clone(), dmg = 320 * this.mul();
      for (let n = 0; cur && n < 6; n++) {
        seen.add(cur); const c = this.center(cur);
        this.bolt(from, c, this.hue(n)); this.zapFx(c); pts.push(c.clone());
        if (mine) this.hit(cur, dmg, c, c.clone().sub(from).normalize(), 'stun', 'body');
        dmg *= 0.85; from = c;
        let next = null, nd = 7.5;
        for (const z of this.alive()) {
          if (seen.has(z)) continue; const zc = this.center(z), d = zc.distanceTo(c);
          if (d < nd && g.rayWall(c, zc.clone().sub(c).normalize(), d).dist >= d - 0.5) { nd = d; next = z; }
        }
        cur = next;
      }
      return pts;
    }
    ray(origin, fwd, mz, mine) { // Atomizer: a piercing ray that goes through everything alive
      const g = this.g, wall = g.rayWall(origin, fwd, 45), hb = [];
      for (const z of this.alive()) hb.push(...z.hit);
      g.rc.set(origin, fwd); g.rc.far = wall.dist; const seen = new Set();
      for (const it of g.rc.intersectObjects(hb, false)) {
        const z = it.object.zref; if (!z || seen.has(z) || it.distance < 0.3) continue; seen.add(z);
        if (mine) this.hit(z, 380 * this.mul(), it.point, fwd, null, it.object.part === 'head' ? 'head' : 'body', 2);
        this.burst(it.point, COLORS.ray, 14, 2.5, 0.2, 0.5);
      }
      this.beam(mz, wall.point, COLORS.ray);
      if (wall.hit) { this.burst(wall.point, COLORS.ray, 16, 3, 0.25); g.fx.decal('hole', wall.point, wall.normal, 0.2); }
      return wall.point;
    }
    // Dead Air: a wall of static rolls out in a cone; everything it touches convulses (stunned) and comes apart.
    // The Banshee Whistle ('steam') blasts the same cone full of scalding steam: they reel back blind for longer.
    wave(mz, fwd, mine, kind = 'wave') {
      const g = this.g, R = 17, half = 0.42, f2 = new V3(fwd.x, 0, fwd.z).normalize(), hit = [], steam = kind === 'steam';
      for (const z of this.alive()) {
        const c = this.center(z), d = c.clone().sub(mz), L = Math.hypot(d.x, d.z);
        if (L > R) continue;
        if (L > 1.4 && new V3(d.x, 0, d.z).normalize().dot(f2) < Math.cos(half)) continue;
        if (g.rayWall(mz, d.clone().normalize(), d.length()).dist < d.length() - 0.6) continue; // walls stop it
        hit.push([z, c, L]);
      }
      for (const [z, c, L] of hit) {
        if (mine) this.hit(z, (steam ? 250 : 240) * this.mul() * (1 - 0.45 * L / R), c, f2, steam ? 'scald' : 'stun', 'body', L);
        if (steam) this.scaldFx(c, z.scale || 1); else this.staticFx(c, z.scale || 1);
      }
      if (steam) this.steamFx(mz, fwd); else this.waveFx(mz, fwd);
    }
    steamFx(mz, fwd) { // a cone of steam rolling out of the whistle, a ring of it torn off the mouth, scalding droplets
      const g = this.g, P = pgeo(), dir = fwd.clone().normalize(), side = new V3().crossVectors(dir, UP).normalize(), up2 = new V3().crossVectors(side, dir).normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
      for (let i = 0; i < 64; i++) {
        const a = rand(0, PI * 2), s = 0.42 * Math.sqrt(Math.random()), v = dir.clone().addScaledVector(side, Math.cos(a) * Math.tan(s)).addScaledVector(up2, Math.sin(a) * Math.tan(s)).normalize().multiplyScalar(rand(7, 22));
        v.y += rand(0.4, 1.6);
        this.glow.emit(mz.clone().addScaledVector(dir, rand(0.05, 0.4)), v, rand(0.55, 1.1), rand(0.2, 0.5), Math.random() < 0.7 ? 0xcfe2da : 0xffffff, { drag: 2.4, s1: rand(1.0, 1.8), a: 0.26 });
      }
      for (let i = 0; i < 26; i++) this.glow.emit(mz.clone(), dir.clone().multiplyScalar(rand(8, 16)).add(rndDir().multiplyScalar(2.5)), rand(0.3, 0.6), rand(0.03, 0.05), 0xffffff, { g: 0.6, drag: 0.6, a: 0.8 });
      for (let i = 0; i < 2; i++) {
        const m = new THREE.Mesh(P.ring, new THREE.MeshBasicMaterial({ color: 0xe8f4ee, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        m.quaternion.copy(q); m.position.copy(mz); g.scene.add(m); let t = -i * 0.06;
        this.fx.push({ update: (dt) => {
          t += dt; if (t < 0) return; const k = Math.min(1, t / 0.35), d = 0.2 + k * 3.5;
          m.position.copy(mz).addScaledVector(dir, d); m.scale.setScalar(0.12 + d * 0.45); m.material.opacity = (1 - k) * 0.35;
          if (k >= 1) { g.scene.remove(m); m.material.dispose(); return false; }
        } });
      }
      this.flash(mz, 0xe8fff4, 3, 0.06);
    }
    scaldFx(c, s) { // the steam boiling off a body it caught
      for (let i = 0; i < 16; i++) this.glow.emit(new V3(c.x + rand(-0.3, 0.3) * s, rand(0.3, 1.8) * s, c.z + rand(-0.3, 0.3) * s), new V3(rand(-0.6, 0.6), rand(0.6, 1.6), rand(-0.6, 0.6)), rand(0.5, 0.9), rand(0.12, 0.25), 0xe8f4ee, { drag: 1.5, s1: rand(0.4, 0.7), a: 0.35 });
    }
    waveFx(mz, fwd) { // rings of distortion racing outward, and a storm of white specks inside the cone
      const g = this.g, P = pgeo(), dir = fwd.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
      for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(P.ring, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : COLORS.wave, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        m.quaternion.copy(q); m.position.copy(mz); g.scene.add(m); let t = -i * 0.045;
        this.fx.push({ update: (dt) => {
          t += dt; if (t < 0) return; const k = Math.min(1, t / 0.55), d = 0.3 + k * 15;
          m.position.copy(mz).addScaledVector(dir, d); m.scale.setScalar(0.15 + d * Math.tan(0.42) * (0.85 + Math.random() * 0.3));
          m.material.opacity = (1 - k) * (0.5 + Math.random() * 0.35);
          if (k >= 1) { g.scene.remove(m); m.material.dispose(); return false; }
        } });
      }
      for (let i = 0; i < 90; i++) {
        const a = rand(0, PI * 2), s = rand(0, 0.42), side = new V3().crossVectors(dir, UP).normalize(), up2 = new V3().crossVectors(side, dir).normalize();
        const v = dir.clone().addScaledVector(side, Math.cos(a) * Math.tan(s)).addScaledVector(up2, Math.sin(a) * Math.tan(s)).normalize().multiplyScalar(rand(10, 26));
        this.glow.emit(mz.clone().addScaledVector(dir, rand(0.1, 0.6)), v, rand(0.25, 0.6), rand(0.03, 0.09), Math.random() < 0.7 ? 0xffffff : COLORS.wave, { drag: 1.2 });
      }
      this.flash(mz, 0xe8e0ff, 4, 0.08);
    }
    staticFx(c, s) { // a body full of static: white sparks crawling over it
      for (let i = 0; i < 26; i++) this.glow.emit(new V3(c.x + rand(-0.3, 0.3) * s, rand(0.2, 1.8) * s, c.z + rand(-0.3, 0.3) * s), rndDir().multiplyScalar(rand(0.5, 2.5)), rand(0.12, 0.35), rand(0.04, 0.11), Math.random() < 0.8 ? 0xffffff : 0xb8c0d0, { drag: 3 });
    }
    bolt(a, b, hex) { // a jagged flickering lightning line with a glow core
      const g = this.g, n = Math.max(6, Math.round(a.distanceTo(b) * 3)), geo = new THREE.BufferGeometry(), P = new Float32Array((n + 1) * 3);
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      const mat = new THREE.LineBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
      const line = new THREE.Line(geo, mat); line.frustumCulled = false; g.scene.add(line);
      const jag = () => { for (let i = 0; i <= n; i++) { const k = i / n, w = i === 0 || i === n ? 0 : 0.18; const p = a.clone().lerp(b, k); P[i * 3] = p.x + rand(-w, w); P[i * 3 + 1] = p.y + rand(-w, w); P[i * 3 + 2] = p.z + rand(-w, w); } geo.attributes.position.needsUpdate = true; };
      jag();
      for (let i = 0; i <= n; i += 2) this.glow.emit(a.clone().lerp(b, i / n), rndDir().multiplyScalar(0.2), rand(0.12, 0.22), rand(0.12, 0.22), hex);
      let t = 0, j = 0;
      this.fx.push({ update: (dt) => { t += dt; j -= dt; if (j <= 0) { j = 0.035; jag(); } mat.opacity = Math.max(0, 1 - t / 0.24); if (t > 0.24) { g.scene.remove(line); geo.dispose(); mat.dispose(); return false; } } });
    }
    zapFx(p) {
      this.burst(p, COLORS.chain, 10, 3, 0.16, 0.3); this.g.fx.spark(p, UP);
      SS.Audio.zap(this.vol(p) * 0.6, { x: p.x, y: p.y, z: p.z });
    }
    beam(a, b, hex) {
      const g = this.g, P = pgeo(), len = Math.max(0.1, a.distanceTo(b)), mid = a.clone().add(b).multiplyScalar(0.5), q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
      const mk = (col, op, w) => { const m = new THREE.Mesh(P.beam, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.copy(mid); m.quaternion.copy(q); m.scale.set(w, len, w); g.scene.add(m); return m; };
      const core = mk(0xf0ffe8, 1, 0.022), outer = mk(hex, 0.45, 0.08);
      for (let d = 0.5; d < len; d += 0.7) this.glow.emit(a.clone().lerp(b, d / len), rndDir().multiplyScalar(0.35), rand(0.25, 0.5), rand(0.14, 0.26), hex, { drag: 2 });
      let t = 0;
      this.fx.push({ update: (dt) => {
        t += dt; const k = 1 - t / 0.32;
        if (k <= 0) { for (const m of [core, outer]) { g.scene.remove(m); m.material.dispose(); } return false; }
        core.material.opacity = k; outer.material.opacity = 0.45 * k; outer.scale.x = outer.scale.z = 0.08 + (1 - k) * 0.14;
      } });
    }

    // ---- The Rookery: five crows a shot. Each picks a zombie, goes for its eyes, and when it drops picks the next ----
    crows(mz, dir, mine) { for (let i = 0; i < 5; i++) { const p = this.spawn('crow', mz, dir.clone().applyAxisAngle(UP, (i - 2) * 0.24).add(new V3(0, 0.05 + (i % 2) * 0.16, 0)), mine, i); if (!p) return; p.look = p.vel.clone(); p.fl = i * 1.3; p.seek = 0.12 + i * 0.03; p.size = 0.3; } this.feathers(mz, 5); }
    crowPick(p) {
      let best = null, bs = 1e9; const g = this.g;
      for (const z of this.alive()) {
        const dx = z.pos.x - p.pos.x, dz = z.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 15) continue; let n = 0; for (const q of this.proj) if (q !== p && q.kind === 'crow' && (q.tg === z || q.on === z)) n++;
        const s = d + n * (z.boss ? 0.6 : 3.2) + (p.t < 0.6 && dx * p.vel.x + dz * p.vel.z < 0 ? 6 : 0); if (s < bs && g.clearLine(p.pos.x, p.pos.z, z.pos.x, z.pos.z)) { bs = s; best = z; }
      }
      return best;
    }
    crowStep(p, dt) {
      const g = this.g, C = p.C, gone = (z) => !z || z.state === 'dead' || z.hidden || !g.zombies.includes(z); p.t += dt; p.fl += dt * (p.on ? 30 : p.vel.y > 1 ? 24 : 17); p.size = Math.min(1.25, p.size + dt * 5); const left = C.life - p.t;
      if (left <= 0) { p.on = null; p.vel.y += 14 * dt; p.vel.setLength(9); p.pos.addScaledVector(p.vel, dt); p.look.lerp(p.vel, 0.2); p.bank = 0; p.dip = 0; p.size = 1.25 * clamp((left + 1.1) / 0.7, 0, 1); if (left < -1.1) return this.remove(p); return; } // enough: up and away
      if (p.on && gone(p.on)) { p.on = null; p.tg = null; p.seek = 0; p.vel.set(rand(-1, 1), 1.4, rand(-1, 1)).setLength(6); }
      if (p.on) { // at its head: in, out, in again
        const z = p.on, s = z.scale || 1, a = p.idx * 1.257 + p.t * 2.2, jab = Math.max(0, Math.sin(p.t * 13 + p.idx)), r = (0.42 - jab * 0.2) * s; _p.set(z.pos.x + Math.cos(a) * r, (z.crawler ? 0.55 : 1.62) * s + Math.sin(p.t * 5 + p.idx * 2) * 0.1 + (z.root ? Math.max(0, z.root.position.y) : 0), z.pos.z + Math.sin(a) * r);
        p.pos.lerp(_p, 1 - Math.exp(-dt * 14)); p.look.set(z.pos.x - p.pos.x, -0.1, z.pos.z - p.pos.z); p.bank = Math.sin(p.t * 9 + p.idx) * 0.25; p.dip = jab * 0.5;
        if ((p.pk -= dt) <= 0) { p.pk = 0.42; const pt = new V3(z.pos.x + (p.pos.x - z.pos.x) * 0.4, p.pos.y, z.pos.z + (p.pos.z - z.pos.z) * 0.4), d = p.look.clone().normalize(); g.fx.bleed(pt, d.negate(), 5, 2.2); if (p.mine) this.hit(z, C.peck * this.mul(), pt, p.look.clone().normalize(), 'peck', 'head', 3, true); if (Math.random() < 0.3) SS.Audio.wBoom('peck', this.vol(p.pos) * 0.6, { x: p.pos.x, y: p.pos.y, z: p.pos.z }); }
        return;
      }
      if ((p.seek -= dt) <= 0 || (p.tg && gone(p.tg))) { p.tg = this.crowPick(p); p.seek = 0.28; }
      const old = Math.atan2(p.vel.x, p.vel.z);
      if (p.tg) { const z = p.tg, to = new V3(z.pos.x - p.pos.x, (z.crawler ? 0.55 : 1.6) * (z.scale || 1) - p.pos.y, z.pos.z - p.pos.z), L = to.length(); if (L < 0.62 * (z.scale || 1) + 0.15) { p.on = z; p.pk = 0.42; const pt = p.pos.clone(); g.fx.bleed(pt, to.clone().normalize(), 8, 3); if (p.mine) this.hit(z, C.dmg * this.mul(), pt, to.normalize(), 'peck', 'head', 3); this.feathers(pt, 1); return; } p.vel.lerp(to.setLength(C.speed), clamp(dt * (4 + 6 / Math.max(0.6, L)), 0, 1)); }
      else { const c = this.g.player.pos, w = p.t * 1.6 + p.idx * 1.257; p.vel.lerp(_p.set(c.x + Math.cos(w) * 3.4 - p.pos.x, 2.1 + Math.sin(w * 1.7) * 0.25 - p.pos.y, c.z + Math.sin(w) * 3.4 - p.pos.z).setLength(C.speed * 0.75), clamp(dt * 3, 0, 1)); } // nobody to eat: it circles you
      const sp = clamp(p.vel.length(), 5, C.speed); p.vel.setLength(sp); const dir = p.vel.clone().normalize(), w = g.rayWall(p.pos, dir, sp * dt + 0.2);
      if (w.hit && w.normal) { p.vel.addScaledVector(w.normal, -1.6 * Math.min(0, p.vel.dot(w.normal)) + 1); if (Math.abs(w.normal.y) < 0.5) p.vel.y += 2.5; } else p.pos.addScaledVector(p.vel, dt);
      p.pos.y = Math.max(0.25, p.pos.y); let da = Math.atan2(p.vel.x, p.vel.z) - old; da = Math.atan2(Math.sin(da), Math.cos(da)); p.bank = (p.bank || 0) * 0.9 - clamp(da / Math.max(dt, 0.004) * 0.12, -0.9, 0.9) * 0.1; p.dip = 0; p.look.lerp(p.vel, 0.35);
      if (Math.random() < dt * 14) this.glow.emit(p.pos, rndDir().multiplyScalar(0.15), 0.3, 0.05, 0xff9a30, { drag: 2 });
    }
    feathers(pos, n) { // black feathers rocking down
      const g = this.g, geo = SS.geo('wFeath', () => { const s = new THREE.Shape(); s.moveTo(0, -0.09); s.quadraticCurveTo(0.028, -0.02, 0.012, 0.07); s.lineTo(0, 0.09); s.quadraticCurveTo(-0.022, 0.02, 0, -0.09); return join([[new THREE.ShapeGeometry(s, 4), 0x14141c]]); }); if ((this.nF || 0) > 24) return;
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, crowM()); m.position.copy(pos).add(rndDir().multiplyScalar(0.12)); m.scale.setScalar(rand(0.7, 1.1)); g.scene.add(m); this.nF = (this.nF || 0) + 1; const v = rndDir().multiplyScalar(0.9); let t = rand(0, 3), l = rand(1.6, 2.4); this.fx.push({ update: (dt) => { t += dt; l -= dt; v.multiplyScalar(Math.exp(-dt * 2)); m.position.x += (v.x + Math.sin(t * 3) * 0.35) * dt; m.position.z += (v.z + Math.cos(t * 2.3) * 0.25) * dt; if (m.position.y > 0.03) m.position.y += (v.y - 0.75) * dt; m.rotation.set(m.position.y > 0.03 ? 1.2 + Math.sin(t * 3) * 0.6 : -PI / 2, t * 0.8, Math.cos(t * 3) * 0.5); if (l < 0.3) m.scale.multiplyScalar(0.85); if (l <= 0) { g.scene.remove(m); this.nF--; return false; } } }); }
    }
    // ---- The Last Train: where you aim, a level crossing lays itself across the floor, rings, and the train comes through. It stops for nobody ----
    crossing(origin, fwd) {
      const g = this.g, { z, wall } = this.firstTarget(origin, fwd, 26), f = new V3(fwd.x, 0, fwd.z); if (f.lengthSq() < 1e-4) f.set(0, 0, 1); f.normalize(); const P = g.player.pos, q = z ? new V3(z.pos.x, 0, z.pos.z) : wall.point.clone().addScaledVector(f, -0.6);
      const d = clamp((q.x - P.x) * f.x + (q.z - P.z) * f.z, 2.6, 24); this.side = -(this.side || -1); const x = [r2(P.x + f.x * d), r2(P.z + f.z * d), r2(Math.atan2(-f.z * this.side, f.x * this.side))]; this.train(x, true); return x;
    }
    train(x, mine) { // x: where the middle of the crossing is, and which way the train runs
      const g = this.g, T = trainKit(), at = new V3(x[0], 0, x[1]), grp = new THREE.Group(), L = new V3(Math.sin(x[2]), 0, Math.cos(x[2])), N = new V3(L.z, 0, -L.x), V = 34; grp.position.copy(at); grp.rotation.y = x[2]; grp.userData.noCollide = grp.userData.noFuse = true;
      const tm = T.mat(0xc8dcff, 0), rm = T.mat(0xff6a40, 0), tr = new THREE.Mesh(T.train, tm), rl = new THREE.Mesh(T.rail, rm); tr.frustumCulled = rl.frustumCulled = false; tr.renderOrder = 5; rl.renderOrder = 4; grp.add(rl, tr); tm.uniforms.head.value = -13;
      const eye = g.player.pos, near = (eye.x - at.x) * N.x + (eye.z - at.z) * N.z > 0 ? 1 : -1, posts = [], lamps = []; // the posts stand on your side of it and look at you
      for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(near * 1.55, 0, s * 2.9); p.rotation.y = near > 0 ? PI / 2 : -PI / 2; p.scale.y = 0.01; p.add(new THREE.Mesh(T.post, T.postM)); for (const q of [-1, 1]) { const lm = new THREE.Mesh(T.lamp, new THREE.MeshBasicMaterial({ color: 0x300604, fog: false })), h = halo(0xff3a20, 0.9, 0); lm.position.set(q * 0.3, 1.72, 0); h.position.set(q * 0.3, 1.72, 0.1); p.add(lm, h); lamps.push([lm, h, q]); } grp.add(p); posts.push(p); }
      const beam = halo(0xfff0d0, 3.4, 0); grp.add(beam); g.scene.add(grp); const pos = { x: at.x, y: 1, z: at.z }; SS.Audio.wBoom('crossing', this.vol(at), pos);
      let t = 0, rang = false; const seen = new Set(), IN = 0.5, OUT = IN + (26 + T.len) / V;
      this.fx.push({ update: (dt) => {
        t += dt; const up = clamp(t / 0.16, 0, 1), dn = clamp((OUT + 0.45 - t) / 0.25, 0, 1), k = Math.min(up, dn), on = (t * 4.2) % 1 < 0.5; for (const p of posts) p.scale.y = Math.max(0.01, k * (1 + Math.sin(Math.min(1, t / 0.3) * PI) * 0.12));
        for (const [lm, h, q] of lamps) { const l = on === q > 0 ? 1 : 0; lm.material.color.setRGB(l ? 1.3 : 0.18, l ? 0.2 : 0.02, l ? 0.12 : 0.02); h.material.opacity = l * 0.9 * k; } rm.uniforms.k.value = 0.55 * k * (0.8 + Math.random() * 0.2);
        const head = -13 + Math.max(0, t - IN) * V; tm.uniforms.head.value = head; tm.uniforms.k.value = t < IN ? 0 : (0.82 + Math.random() * 0.12) * dn; beam.position.set(0, 1.0, head + 0.3); beam.material.opacity = t > IN && Math.abs(head) < 12.5 ? 0.85 * clamp((12.5 - Math.abs(head)) / 4, 0, 1) : 0;
        if (t > IN && !rang) { rang = true; SS.Audio.wBoom('train', this.vol(at), pos); this.flash(new V3(at.x, 1.4, at.z), 0xcfe0ff, 6, 0.3); const d = Math.abs((eye.x - at.x) * N.x + (eye.z - at.z) * N.z); g.shake = Math.max(g.shake, clamp(0.9 - d / 16, 0.1, 0.7)); }
        if (t > IN && t < OUT) { // everything it runs into
          for (let i = 0; i < 3; i++) { const s = clamp(head - rand(0, T.len), -12, 12), q = Math.random() < 0.5 ? -1.05 : 1.05; this.glow.emit(new V3(at.x + L.x * s + N.x * q, rand(0.1, 2.4), at.z + L.z * s + N.z * q), L.clone().multiplyScalar(rand(4, 12)).add(new V3(0, rand(0, 1), 0)), rand(0.25, 0.5), rand(0.05, 0.12), pick([0xffe8b0, 0x9ab8ff, 0xff7040]), { drag: 1.5 }); }
          for (const z of this.alive()) { if (seen.has(z)) continue; const dx = z.pos.x - at.x, dz = z.pos.z - at.z, s = dx * L.x + dz * L.z, d = Math.abs(dx * N.x + dz * N.z); if (d > 1.12 + 0.35 * (z.scale || 1) || Math.abs(s) > 12 || s > head + 0.4 || s < head - T.len - 0.4) continue; seen.add(z); const c = this.center(z); g.fx.bleed(c, L, 22, 7); this.burst(c, 0xffe0b0, 14, 5, 0.2, 0.35); SS.Audio.wBoom('struck', this.vol(c), { x: c.x, y: 1, z: c.z }); if (mine) this.hit(z, 560 * this.mul(), c, L.clone().add(new V3(0, 0.35, 0)).normalize(), 'daze', 'body', 2); }
        }
        if (t > OUT + 0.5) { g.scene.remove(grp); tm.dispose(); rm.dispose(); beam.material.dispose(); for (const [lm, h] of lamps) { lm.material.dispose(); h.material.dispose(); } return false; }
      } });
    }
    // ---- The Orrery: a small sun hangs where it bursts, its planets go round it through everything in the way, and it pulls ----
    orrery(at, mine) {
      const g = this.g, DUR = 4.4, R = 5.6, pos = new V3(at.x, clamp(at.y, 0.95, 1.35), at.z), grp = new THREE.Group(); grp.position.copy(pos); grp.userData.noCollide = grp.userData.noFuse = true; grp.rotation.set(0.12, 0, 0.09);
      const sm = new THREE.MeshBasicMaterial({ color: 0xfff0c0, fog: false }), sun = new THREE.Mesh(SS.geo('wPlanet', () => new THREE.SphereGeometry(1, 16, 12)), sm), h1 = halo(0xffc860, 1.9, 0.9), h2 = halo(0x6a80ff, 5.5, 0.22), om = new THREE.MeshBasicMaterial({ color: 0xc8d4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), orb = new THREE.Mesh(orbitGeo(), om); grp.add(sun, h1, h2, orb);
      const P = PLANETS.map(([r, s, w, c], i) => { const m = new THREE.Mesh(SS.geo('wPlanet', () => new THREE.SphereGeometry(1, 16, 12)), planetMat(c)); grp.add(m); if (i === 3) { const q = new THREE.Mesh(SS.geo('wRingS', () => new THREE.RingGeometry(1.35, 2, 34).rotateX(-PI / 2 + 0.4)), wmats().gold2); m.add(q); } return { m, r, s, w, c, a: rand(0, 6.28), at: new V3() }; });
      g.scene.add(grp); SS.Audio.wBoom('sun', this.vol(pos), { x: pos.x, y: pos.y, z: pos.z }); this.ring(pos, 0xffd890, 2.9); this.flash(pos, 0xffe0a0, 6, 0.2); let t = 0, core = 0; const cd = new Map(), wp = new V3();
      this.fx.push({ update: (dt) => {
        t += dt; const k = clamp(t / 0.4, 0, 1), e = 1 - Math.pow(1 - k, 3), end = clamp((DUR - t) / 0.45, 0, 1), mul = this.mul(); // at the end everything falls in
        sun.scale.setScalar((0.17 + Math.sin(t * 9) * 0.012) * e * (0.25 + 0.75 * end) + 0.02); sm.color.setRGB(1, 0.88 + Math.sin(t * 7) * 0.05, 0.62 + (1 - end) * 0.38); h1.scale.setScalar((1.9 + Math.sin(t * 6) * 0.15) * e * (0.4 + 0.6 * end)); om.opacity = 0.34 * e * end; orb.scale.setScalar(Math.max(0.01, e * end)); h2.material.opacity = 0.2 * e; g.fx.flashLight.color.setHex(0xffd890); g.fx.flashLight.position.copy(pos); g.fx.flashLight.intensity = Math.max(g.fx.flashLight.intensity, 2.2 * e); g.fx.flashT = Math.max(g.fx.flashT, 0.05);
        grp.updateMatrixWorld(); for (const p of P) { p.a += p.w * dt * (1 + (1 - end) * 3); const r = p.r * e * end; p.m.position.set(Math.cos(p.a) * r, 0, Math.sin(p.a) * r); p.m.scale.setScalar(p.s * Math.max(0.05, e)); p.m.rotation.y += dt * 2; p.at.copy(p.m.position).applyMatrix4(grp.matrixWorld); if (Math.random() < 0.55) this.glow.emit(p.at, rndDir().multiplyScalar(0.12), rand(0.3, 0.55), p.s * 1.7, p.c, { drag: 1 }); }
        if (Math.random() < 0.5) { const a = rand(0, 6.28), r = rand(2.5, R); wp.set(pos.x + Math.cos(a) * r, pos.y + rand(-0.6, 0.9), pos.z + Math.sin(a) * r); this.glow.emit(wp, new V3(pos.x - wp.x, pos.y - wp.y, pos.z - wp.z).multiplyScalar(1.1).add(new V3(-Math.sin(a) * 2, 0, Math.cos(a) * 2)), 0.8, rand(0.03, 0.07), pick([0xffffff, 0xc8d4ff, 0xffe8b0]), { s1: 0.02 }); } // stars falling in
        core -= dt; const tick = core <= 0; if (tick) core = 0.35;
        for (const z of this.alive()) {
          const dx = pos.x - z.pos.x, dz = pos.z - z.pos.z, d = Math.hypot(dx, dz), s = z.scale || 1; if (d > R) continue;
          if (g.isHost && d > 0.35) { const v = Math.min(d, (z.boss ? 0.5 : 2.6) * (1 - d / R * 0.55) * dt * e) / d; g.moveCircle(z.pos, dx * v, dz * v, 0.28); } // it has weight
          if (!mine) continue; const c = cd.get(z) || 0;
          if (tick && d < 0.85) this.hit(z, 60 * mul, this.center(z), UP, 'burn', 'body', 3, true);
          if (c < t) for (const p of P) if (Math.hypot(p.at.x - z.pos.x, p.at.z - z.pos.z) < 0.34 * s + p.s) { cd.set(z, t + 0.32); const pt = new V3((p.at.x + z.pos.x) / 2, clamp(p.at.y, 0.6, 1.7 * s), (p.at.z + z.pos.z) / 2); this.hit(z, KIND.sun.dmg * mul, pt, new V3(-Math.sin(p.a), 0.1, Math.cos(p.a)), 'stun', null, 3); this.burst(pt, p.c, 9, 2.4, 0.16, 0.3); SS.Audio.wBoom('planet', this.vol(pt) * 0.8, { x: pt.x, y: pt.y, z: pt.z }); break; }
        }
        if (t >= DUR) { g.scene.remove(grp); sm.dispose(); om.dispose(); h1.material.dispose(); h2.material.dispose(); this.blast('sun', pos, mine); for (let i = 0; i < 34; i++) this.glow.emit(pos, rndDir().multiplyScalar(rand(4, 11)), rand(0.6, 1.3), rand(0.05, 0.11), pick([0xffffff, 0xffe0a0, 0x9ab0ff, 0xff9a60]), { drag: 1.4, s1: 0.03 }); return false; }
      } });
    }
    // ---- The Undertow: the floor opens into blood, and those underneath want company ----
    under(at, mine) {
      const g = this.g, DUR = 5.2, R = 2.75, m = bloodM().clone(), disc = new THREE.Mesh(SS.geo('wPool', () => new THREE.PlaneGeometry(2.36, 2.36).rotateX(-PI / 2)), m), n = 15, H = new THREE.InstancedMesh(handGeo(), handM(), n), arms = [], pos = new V3(at.x, 0.045, at.z);
      disc.position.copy(pos); disc.renderOrder = 2; disc.receiveShadow = true; disc.scale.setScalar(0.01); H.frustumCulled = false; H.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (const o of [disc, H]) { o.userData.noCollide = o.userData.noFuse = true; g.scene.add(o); }
      for (let i = 0; i < n; i++) { const a = i * 2.4 + rand(-0.3, 0.3), r = R * 0.86 * Math.sqrt((i + 0.6) / n), x = pos.x + Math.cos(a) * r, z = pos.z + Math.sin(a) * r; arms.push({ x, z, ok: !g.wallAt(x, z), d: 0.15 + rand(0, 0.55), ph: rand(0, 6.28), y: rand(0, 6.28), s: rand(0.8, 1.2), lx: 0, lz: 0 }); }
      SS.Audio.wBoom('pool', this.vol(pos), { x: pos.x, y: 0.4, z: pos.z }); this.flash(new V3(pos.x, 0.8, pos.z), 0xff2020, 4, 0.15); g.fx.bleed(new V3(pos.x, 0.15, pos.z), UP, 40, 5, 0.03); this.ring(pos, 0xc01018, R); let t = 0, tick = 0.25, moan = 0.8;
      this.fx.push({ update: (dt) => {
        t += dt; const k = clamp(t / 0.45, 0, 1), e = 1 - Math.pow(1 - k, 3), out = clamp((DUR - t) / 0.7, 0, 1); disc.scale.setScalar(R * e * (0.75 + 0.25 * out) * (1 + Math.sin(t * 5) * 0.012)); disc.rotation.y = t * 0.35; m.opacity = 0.96 * Math.min(1, out * 1.6);
        const In = this.g.zombies.filter((z) => !z.hidden && z.state !== 'rise' && Math.hypot(z.pos.x - pos.x, z.pos.z - pos.z) < R + 0.15);
        arms.forEach((a, i) => { // they feel about, find a leg, and hold on
          let best = null, bd = 1.1; for (const z of In) { if (z.state === 'dead') continue; const d = Math.hypot(z.pos.x - a.x, z.pos.z - a.z); if (d < bd) { bd = d; best = z; } } const up = a.ok ? clamp((t - a.d) / 0.35, 0, 1) * out : 0, tx = best ? clamp((best.pos.x - a.x) * 0.9, -0.7, 0.7) : Math.sin(t * 1.9 + a.ph) * 0.28, tz = best ? clamp((best.pos.z - a.z) * 0.9, -0.7, 0.7) : Math.cos(t * 1.6 + a.ph) * 0.28, f = 1 - Math.exp(-dt * 7); a.lx += (tx - a.lx) * f; a.lz += (tz - a.lz) * f;
          _q.setFromEuler(_e.set(a.lz, 0, -a.lx)); _q2.setFromAxisAngle(UP, best ? Math.atan2(best.pos.x - a.x, best.pos.z - a.z) : a.y + Math.sin(t + a.ph) * 0.5); _q.multiply(_q2); const h = a.s * (best ? 0.95 : 0.85 + Math.sin(t * 3 + a.ph) * 0.12); _p.set(a.x, -0.95 * (1 - up) * a.s, a.z); _m.compose(_p, _q, _s.set(a.s, h, a.s)); H.setMatrixAt(i, _m);
        }); H.instanceMatrix.needsUpdate = true;
        if (Math.random() < 0.4) { const a = rand(0, 6.28), r = rand(0, R * 0.85); g.fx.blood.emit(new V3(pos.x + Math.cos(a) * r, 0.06, pos.z + Math.sin(a) * r), new V3(rand(-0.3, 0.3), rand(0.8, 2), rand(-0.3, 0.3)), 0.7, rand(0.015, 0.035)); } // it bubbles
        if ((moan -= dt) <= 0 && out > 0.5) { moan = rand(0.9, 1.5); SS.Audio.wBoom('moan', this.vol(pos) * 0.7, { x: pos.x, y: 0.3, z: pos.z }); }
        for (const z of In) if (z.state === 'dead' && !z.gone && !z.boss) z.under = Math.max(z.under || 0, 0.2); // the dead are taken all the way down
        if ((tick -= dt) <= 0) { tick = 0.36; for (const z of In) { if (z.state === 'dead') continue; const c = new V3(z.pos.x, 0.45, z.pos.z); g.fx.bleed(c, UP, 5, 2.5); if (mine) this.hit(z, 62 * this.mul(), c, UP, 'drown', 'body', 5, true); } }
        if (t >= DUR) { g.scene.remove(disc, H); H.dispose(); m.dispose(); return false; }
      } });
    }

    // ---- projectiles ----
    spawn(kind, from, dir, mine, idx = 0) {
      const C = KIND[kind]; if (!C) return null;
      const mesh = this.makeMesh(kind); mesh.position.copy(from); this.g.scene.add(mesh);
      const p = { kind, C, mesh, pos: from.clone(), vel: dir.clone().normalize().multiplyScalar(C.speed * (kind === 'petal' ? rand(0.95, 1.05) : 1)), t: 0, mine, pierce: C.pierce || 1, bounce: C.bounce || 0, hit: new Set(), idx };
      this.proj.push(p); return p;
    }
    makeMesh(kind) {
      const P = pgeo(), W = P.W, g = new THREE.Group(); if (KIND[kind] && KIND[kind].odd) { const o = KIND[kind].odd.mesh(this); g.add(o, halo(KIND[kind].color, 0.6, 0.35)); return g; }
      switch (kind) {
        case 'tube': { const c = NEONS[this.nT = ((this.nT || 0) + 1) % NEONS.length], t = new THREE.Mesh(SS.geo('wTubeS', () => new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8).rotateX(PI / 2)), neonMat(c)); g.add(t, halo(c, 0.7, 0.7)); g.userData.col = c; break; }
        case 'orb': g.add(new THREE.Mesh(P.orb, P.orbMat), new THREE.Mesh(P.orbIn, P.orbAdd), halo(KIND.orb.color, 0.9, 0.7)); if (this.moth) { const M = P.mothM || (P.mothM = new THREE.MeshBasicMaterial({ color: 0xe0c8ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })), wg = SS.geo('wMothW', () => { const s = new THREE.Shape(); s.moveTo(0, 0.02); s.quadraticCurveTo(0.1, 0.13, 0.2, 0.1); s.quadraticCurveTo(0.2, 0, 0.12, -0.02); s.quadraticCurveTo(0.12, -0.12, 0.05, -0.12); s.quadraticCurveTo(0.01, -0.06, 0, -0.03); return new THREE.ShapeGeometry(s, 5).rotateX(-PI / 2); }); g.children[0].scale.setScalar(0.5); g.wings = [1, -1].map((s) => { const w = new THREE.Mesh(wg, M); w.scale.x = s; g.add(w); return w; }); } break;
        case 'crow': break; // (the whole flock is drawn at once)
        case 'sun': g.add(new THREE.Mesh(P.orb, W.sunM), halo(0xffd070, 1.1, 0.85), halo(0x8090ff, 2, 0.25)); break;
        case 'pool': { const b = new THREE.Mesh(SS.geo('wGob', () => new THREE.SphereGeometry(0.085, 12, 9)), W.flesh); g.add(b, halo(0xff2030, 0.5, 0.35)); break; }
        case 'thorn': {
          const s = new THREE.Mesh(P.seed, W.bark); g.add(s);
          for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(P.spike, W.thorn), d = rndDir(); sp.position.copy(d).multiplyScalar(0.07); sp.quaternion.setFromUnitVectors(UP, d); s.add(sp); }
          g.add(new THREE.Mesh(P.seedCore, W.seed), halo(KIND.thorn.color, 0.5, 0.6)); break;
        }
        case 'petal': g.add(new THREE.Mesh(P.petal, W.petal), halo(KIND.petal.color, 0.45, 0.6)); break;
        case 'saw': g.add(new THREE.Mesh(P.saw, W.blade), halo(0xffc080, 0.35, 0.25)); break;
        case 'field': g.add(new THREE.Mesh(P.bolt, W.copper), new THREE.Mesh(P.boltTip, W.plasma), halo(KIND.field.color, 0.5, 0.75)); break;
        case 'skull': {
          const sk = new THREE.Mesh(P.skull, W.bone); sk.scale.set(0.95, 0.9, 1.1); g.add(sk);
          for (const s of [-1, 1]) { const e = new THREE.Mesh(P.eye, W.lava); e.position.set(s * 0.04, 0.0, 0.1); g.add(e); }
          const jaw = new THREE.Mesh(P.jaw, W.bone); jaw.position.set(0, -0.085, 0.03); g.add(jaw); g.userData.jaw = jaw;
          for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(P.flame, W.fire); f.position.set((i - 1) * 0.05, 0.06, -0.08); f.rotation.x = -1.2; g.add(f); }
          g.add(halo(0xff7a20, 1.1, 0.75)); break;
        }
        case 'balloon': { // a party balloon on a curl of string
          const col = pick(PARTY), b = new THREE.Mesh(SS.geo('wBalloon', () => new THREE.SphereGeometry(0.12, 14, 10).scale(1, 1.2, 1)), balloonMat(col)); g.add(b);
          const knot = new THREE.Mesh(SS.geo('wBKnot', () => new THREE.ConeGeometry(0.022, 0.035, 8).rotateX(PI)), balloonMat(col)); knot.position.y = -0.155; g.add(knot);
          stringMat = stringMat || new THREE.MeshBasicMaterial({ color: 0xe8e0d0 });
          const str = new THREE.Mesh(SS.geo('wBStr', () => new THREE.CylinderGeometry(0.003, 0.003, 0.36, 4).translate(0, -0.18, 0)), stringMat); str.position.y = -0.17; g.add(str); g.userData.str = str;
          g.add(halo(col, 0.45, 0.3)); g.userData.col = col; break;
        }
        case 'note': { // a golden eighth note
          noteMat = noteMat || new THREE.MeshBasicMaterial({ color: 0xffe070 });
          const head = new THREE.Mesh(SS.geo('wNoteH', () => new THREE.SphereGeometry(0.055, 12, 8).scale(1.3, 0.85, 0.6)), noteMat); head.rotation.z = 0.45; g.add(head);
          const stem = new THREE.Mesh(SS.geo('wNoteS', () => new THREE.BoxGeometry(0.014, 0.21, 0.014)), noteMat); stem.position.set(0.062, 0.1, 0); g.add(stem);
          const flag = new THREE.Mesh(SS.geo('wNoteF', () => new THREE.BoxGeometry(0.08, 0.02, 0.012)), noteMat); flag.position.set(0.09, 0.17, 0); flag.rotation.z = -0.75; g.add(flag);
          g.add(halo(KIND.note.color, 0.6, 0.7)); break;
        }
        case 'frost': { // a spinning shard of ice
          const shard = new THREE.Mesh(SS.geo('frostShard', () => new THREE.OctahedronGeometry(0.07, 0).scale(0.7, 0.7, 2.4)), W.ice); g.add(shard);
          g.add(new THREE.Mesh(SS.geo('frostHalo', () => new THREE.SphereGeometry(0.12, 10, 8).scale(1, 1, 1.8)), W.iceAdd), halo(KIND.frost.color, 0.6, 0.7)); break;
        }
      }
      return g;
    }
    target(p) { // homing: the closest zombie in front of the shot
      let best = null, bd = 12; const v = p.vel.clone().normalize();
      for (const z of this.alive()) {
        const c = this.center(z), d = c.clone().sub(p.pos), L = d.length();
        if (L < bd && d.normalize().dot(v) > 0.35) { bd = L; best = z; }
      }
      return best;
    }
    step(p, dt) {
      if (p.kind === 'crow') return this.crowStep(p, dt);
      const g = this.g, C = p.C; p.t += dt;
      if (C.home && p.t > 0.1) { // homing turns harder the closer it gets
        const z = p.tg && p.tg.state !== 'dead' && !p.tg.hidden ? p.tg : this.target(p);
        if (z) { const to = this.center(z).sub(p.pos), L = to.length(); p.vel.lerp(to.normalize().multiplyScalar(C.speed), clamp(C.home * dt * (1 + 5 / Math.max(0.8, L)), 0, 1)).setLength(C.speed); }
      }
      if (C.grav) p.vel.y -= 9.8 * C.grav * dt;
      const spd = p.vel.length(), len = spd * dt, dir = p.vel.clone().divideScalar(spd || 1);
      // zombies along this step (vertical capsules)
      const hits = [];
      for (const z of this.alive()) {
        if (p.hit.has(z)) continue;
        const s = z.scale || 1, R = 0.4 * s + C.r * (C.boom ? 1.3 : 0.5), hl = dir.x * dir.x + dir.z * dir.z; // explosive shots have a proximity fuse
        const tt = hl > 1e-6 ? clamp(((z.pos.x - p.pos.x) * dir.x + (z.pos.z - p.pos.z) * dir.z) / hl, 0, len) : 0;
        const px = p.pos.x + dir.x * tt, py = p.pos.y + dir.y * tt, pz = p.pos.z + dir.z * tt;
        if (Math.hypot(z.pos.x - px, z.pos.z - pz) < R && py > 0.05 && py < 1.95 * s) hits.push({ z, t: tt, pt: new V3(px, py, pz) });
      }
      hits.sort((a, b) => a.t - b.t);
      const w = g.rayWall(p.pos, dir, len + 0.02);
      for (const h of hits) {
        if (w.hit && h.t > w.dist) break;
        p.hit.add(h.z);
        if (this.onZombie(p, h.z, h.pt, dir) === 'stop') return this.remove(p);
      }
      if (w.hit) { const r = this.onWall(p, w, dir); if (r === 'stop') return this.remove(p); }
      else p.pos.addScaledVector(dir, len);
      if (p.t > C.life) { this.expire(p); return this.remove(p); }
      this.visual(p, dt, dir);
    }
    visual(p, dt, dir) {
      const m = p.mesh, G = this.glow, pos = p.pos; m.position.copy(pos); if (p.C.odd) { p.C.odd.vis(this, p, dt, dir); return; }
      switch (p.kind) {
        case 'sun': for (let i = 0; i < 2; i++) G.emit(pos, rndDir().multiplyScalar(0.5), rand(0.3, 0.6), rand(0.08, 0.2), pick([0xffe8b0, 0xffb840, 0xa8b8ff]), { drag: 1.5 }); break;
        case 'pool': m.children[0].scale.set(1 + Math.sin(p.t * 22) * 0.16, 1 - Math.sin(p.t * 22) * 0.16, 1.25); m.lookAt(pos.clone().add(p.vel)); if (Math.random() < 0.8) this.g.fx.blood.emit(pos, rndDir().multiplyScalar(0.5), 0.7, rand(0.012, 0.03)); break;
        case 'tube': m.lookAt(pos.clone().add(p.vel)); m.rotateX(p.t * 14); if (Math.random() < 0.6) G.emit(pos, rndDir().multiplyScalar(0.3), 0.3, 0.14, m.userData.col); break;
        case 'orb':
          m.children[1].scale.setScalar(1 + Math.sin(p.t * 20) * 0.15);
          for (let i = 0; i < 2; i++) G.emit(pos.clone().add(rndDir().multiplyScalar(0.06)), rndDir().multiplyScalar(0.3), rand(0.35, 0.6), rand(0.18, 0.3), this.moth ? (i ? 0xe0c0ff : 0x8a40ff) : i ? 0xb8fff0 : 0x3affc0, { drag: 1 });
          if (m.wings) { m.lookAt(pos.clone().add(p.vel)); const f = Math.sin(p.t * 46) * 0.9; m.wings[0].rotation.z = f; m.wings[1].rotation.z = -f; }
          if (Math.random() < 0.3) { const a = p.t * 14; G.emit(pos.clone().add(new V3(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0)), new V3(0, 0.3, 0), 0.7, 0.08, 0xffffff); }
          break;
        case 'thorn':
          m.children[0].rotation.x += dt * 12; m.children[0].rotation.y += dt * 7;
          G.emit(pos, rndDir().multiplyScalar(0.3), rand(0.25, 0.45), rand(0.08, 0.14), KIND.thorn.color);
          break;
        case 'petal':
          m.quaternion.setFromUnitVectors(FWD, dir); m.children[0].rotation.z = p.t * 30;
          G.emit(pos, rndDir().multiplyScalar(0.2), rand(0.2, 0.35), rand(0.08, 0.14), 0xff8fc8);
          if (Math.random() < 0.35) G.emit(pos, new V3(rand(-0.6, 0.6), rand(0, 0.5), rand(-0.6, 0.6)), rand(0.8, 1.3), 0.05, 0xffd6e8, { g: 0.04, s1: 0.05 });
          break;
        case 'saw':
          m.children[0].rotation.y -= dt * 40;
          if (Math.random() < 0.4) G.emit(pos, rndDir().multiplyScalar(2), 0.18, 0.05, 0xffc070, { g: 0.5 });
          break;
        case 'field':
          m.quaternion.setFromUnitVectors(FWD, dir);
          G.emit(pos, rndDir().multiplyScalar(0.4), rand(0.15, 0.3), rand(0.1, 0.18), 0x6ab8ff);
          if (Math.random() < 0.3) G.emit(pos, rndDir().multiplyScalar(3), 0.15, 0.04, 0xe8f6ff);
          break;
        case 'frost':
          m.quaternion.setFromUnitVectors(FWD, dir); m.children[0].rotation.z = p.t * 14;
          G.emit(pos, rndDir().multiplyScalar(0.25), rand(0.3, 0.5), rand(0.12, 0.22), pick([0x9fe8ff, 0xe8fbff]), { drag: 2 });
          if (Math.random() < 0.5) G.emit(pos, new V3(rand(-0.4, 0.4), rand(-0.6, -0.2), rand(-0.4, 0.4)), rand(0.6, 1.0), 0.04, 0xffffff, { g: 0.08, s1: 0.04 }); // frost falling off it
          break;
        case 'balloon': // it bobs and turns, the string trailing behind
          m.rotation.set(0, p.t * 2.2, Math.sin(p.t * 7) * 0.15);
          if (m.userData.str) m.userData.str.rotation.x = Math.sin(p.t * 9) * 0.35;
          if (Math.random() < 0.35) G.emit(pos.clone().add(rndDir().multiplyScalar(0.1)), rndDir().multiplyScalar(0.3), rand(0.3, 0.5), rand(0.04, 0.08), Math.random() < 0.5 ? 0xffffff : m.userData.col, { drag: 2 });
          break;
        case 'note': // it always faces you and wags in time
          m.quaternion.copy(this.g.camera.quaternion); m.rotateZ(Math.sin(p.t * 11 + p.idx) * 0.35);
          G.emit(pos, rndDir().multiplyScalar(0.25), rand(0.25, 0.45), rand(0.1, 0.18), pick([0xffd040, 0xfff0a0, 0xffb030]), { drag: 2 });
          break;
        case 'skull':
          m.quaternion.setFromUnitVectors(FWD, dir); if (m.userData.jaw) m.userData.jaw.rotation.x = Math.max(0, Math.sin(p.t * 18)) * 0.5;
          for (let i = 0; i < 3; i++) G.emit(pos.clone().add(rndDir().multiplyScalar(0.08)).addScaledVector(dir, -0.08), new V3(rand(-0.3, 0.3), rand(0.4, 1.2), rand(-0.3, 0.3)).addScaledVector(dir, -2), rand(0.25, 0.45), rand(0.2, 0.36), pick([0xff8a1a, 0xffc040, 0xff4a10]), { drag: 1.5 });
          break;
      }
    }
    onZombie(p, z, pt, dir) {
      const C = p.C, mul = this.mul(), g = this.g; if (C.odd) return C.odd.zombie(this, p, z, pt, dir);
      switch (p.kind) {
        case 'tube': if (p.mine) this.hit(z, C.dmg * mul, pt, dir, 'burn', null, 2); this.plant(new V3(z.pos.x, 0, z.pos.z), p); return 'stop';
        case 'orb': case 'frost': this.blast(p.kind, pt, p.mine); return 'stop';
        case 'sun': if (p.mine) this.hit(z, C.dmg * mul, pt, dir, 'burn', null, 2); this.orrery(pt, p.mine); return 'stop';
        case 'pool': if (p.mine) this.hit(z, C.dmg * mul, pt, dir, 'drown', null, 2); this.under(new V3(z.pos.x, 0, z.pos.z), p.mine); return 'stop';
        case 'thorn': this.blast('thorn', new V3(pt.x, 0.05, pt.z), p.mine); return 'stop';
        case 'skull': if (p.mine) this.hit(z, C.dmg * mul, pt, dir, 'burn', null, 2); this.blast('skull', pt, p.mine); return 'stop';
        case 'balloon': // the string ties itself round the zombie; it floats up and pops a few seconds later (mark 'lift')
          if (p.mine) { z.liftBy = true; this.hit(z, C.dmg * mul, pt, dir, 'lift', null, 2); if (z.state === 'dead') { z.liftBy = false; this.blast('balloon', pt, true); } }
          this.confetti(pt, 10, 1.5); SS.Audio.wBoom('squeak', this.vol(pt), { x: pt.x, y: pt.y, z: pt.z });
          return 'stop';
        case 'note': // a note lands: it bursts and the zombie starts to dance (mark 'dance')
          if (p.mine) this.hit(z, C.dmg * mul, pt, dir, 'dance', null, 2);
          this.burst(pt, KIND.note.color, 14, 2.2, 0.18, 0.4); SS.Audio.wBoom('note', this.vol(pt) * 0.7, { x: pt.x, y: pt.y, z: pt.z });
          return 'stop';
        case 'field': if (p.mine) this.hit(z, C.dmg * mul, pt, dir, 'stun'); this.field(new V3(pt.x, 0, pt.z), p.mine); return 'stop';
        case 'petal':
          if (p.mine) this.hit(z, C.dmg * mul, pt, dir, null);
          this.burst(pt, KIND.petal.color, 8, 2, 0.14, 0.35); SS.Audio.shing(this.vol(pt) * 0.7, { x: pt.x, y: pt.y, z: pt.z });
          return --p.pierce <= 0 ? 'stop' : 'go';
        case 'saw': {
          const s = z.scale || 1, y = pt.y / s, side = Math.random() < 0.5 ? 'L' : 'R';
          const part = y > 1.5 ? 'head' : y < 0.8 ? 'leg' + side : Math.random() < 0.6 ? 'arm' + side : 'body';
          if (p.mine) this.hit(z, C.dmg * mul, pt, dir, null, part, 2);
          g.fx.bleed(pt, dir, 14, 4); SS.Audio.grind(this.vol(pt) * 0.8, { x: pt.x, y: pt.y, z: pt.z });
          return --p.pierce <= 0 ? 'stop' : 'go';
        }
      }
      return 'stop';
    }
    onWall(p, w, dir) {
      const g = this.g, pt = w.point, n = w.normal || UP; if (p.C.odd) return p.C.odd.wall(this, p, w, dir);
      switch (p.kind) {
        case 'tube': { const q = pt.clone().addScaledVector(n, 0.3); q.y = 0; this.plant(q, p); return 'stop'; }
        case 'orb': case 'skull': case 'frost': this.blast(p.kind, pt.clone().addScaledVector(n, 0.15), p.mine); return 'stop';
        case 'sun': this.orrery(pt.clone().addScaledVector(n, 0.5), p.mine); return 'stop';
        case 'pool': this.under(pt.clone().addScaledVector(n, n.y > 0.5 ? 0 : 0.9), p.mine); return 'stop';
        case 'balloon': this.confetti(pt.clone().addScaledVector(n, 0.15), 24, 2.5); SS.Audio.wBoom('pop', this.vol(pt) * 0.6, { x: pt.x, y: pt.y, z: pt.z }); return 'stop';
        case 'note': this.burst(pt.clone().addScaledVector(n, 0.1), KIND.note.color, 10, 1.6, 0.14, 0.35); return 'stop';
        case 'thorn': { const q = pt.clone().addScaledVector(n, 0.3); this.blast('thorn', new V3(q.x, 0.05, q.z), p.mine); return 'stop'; }
        case 'field': { const q = pt.clone().addScaledVector(n, 0.35); this.field(new V3(q.x, 0, q.z), p.mine); return 'stop'; }
        case 'petal': this.stick(p, pt, n, 1.6); this.burst(pt, KIND.petal.color, 6, 1.5, 0.12, 0.3); return 'stop';
        case 'saw':
          if (p.bounce > 0 && n) { // ricochet
            p.bounce--; const v = p.vel; v.addScaledVector(n, -2 * v.dot(n)); if (n.y > 0.5) v.y = Math.abs(v.y) * 0.3;
            p.pos.copy(pt).addScaledVector(n, 0.06); g.fx.spark(pt, n); SS.Audio.clang(this.vol(pt) * 0.7, { x: pt.x, y: pt.y, z: pt.z });
            return 'go';
          }
          this.stick(p, pt, n, 3); g.fx.spark(pt, n); SS.Audio.clang(this.vol(pt) * 0.6, { x: pt.x, y: pt.y, z: pt.z }); return 'stop';
      }
      return 'stop';
    }
    expire(p) {
      if (p.C.odd) { if (p.C.odd.end) p.C.odd.end(this, p); return; }
      if (p.kind === 'tube') { this.plant(new V3(p.pos.x, 0, p.pos.z), p); return; }
      if (p.kind === 'sun') { this.orrery(p.pos, p.mine); return; } if (p.kind === 'pool') { this.under(p.pos, p.mine); return; }
      if (p.kind === 'orb' || p.kind === 'skull' || p.kind === 'frost') this.blast(p.kind, p.pos, p.mine);
      else if (p.kind === 'thorn') this.blast('thorn', new V3(p.pos.x, 0.05, p.pos.z), p.mine);
      else if (p.kind === 'field') this.field(new V3(p.pos.x, 0, p.pos.z), p.mine);
      else if (p.kind === 'balloon') { this.confetti(p.pos, 18, 2); SS.Audio.wBoom('pop', this.vol(p.pos) * 0.5, { x: p.pos.x, y: p.pos.y, z: p.pos.z }); }
      else this.burst(p.pos, p.C.color, 8, 1.5, 0.12, 0.3);
    }
    // The Glassblower: the tube stands where it landed; a line of neon burns between it and the one this player planted before
    plant(pos, p) {
      const g = this.g, own = p.mine ? 'me' : 'r' + (p.by || 0), col = p.mesh.userData.col || KIND.tube.color, L = this.tubes || (this.tubes = []), a = SS.Audio; for (let i = 0; i < 12 && !g.canStand(pos.x, pos.z, 0.1); i++) { const d = p.vel.clone().setY(0).normalize(); pos.addScaledVector(d, -0.12); }
      const grp = new THREE.Group(); grp.position.copy(pos); grp.userData.noCollide = true; const rod = new THREE.Mesh(SS.geo('wTubeB', () => new THREE.CylinderGeometry(0.022, 0.022, 1.7, 10).translate(0, 0.95, 0)), new THREE.MeshBasicMaterial({ color: col, fog: false })), cap = new THREE.Mesh(SS.geo('wTubeC', () => new THREE.CylinderGeometry(0.05, 0.075, 0.1, 10).translate(0, 0.05, 0)), pgeo().W.brassDark), h = halo(col, 1.5, 0.55); h.position.y = 1; h.scale.y = 2.6; grp.add(rod, cap, h); g.scene.add(grp);
      const t = { own, grp, rod, h, col: new THREE.Color(col), hex: col, pos: pos.clone(), t: 0, len: 13, mine: p.mine, line: null, cd: new Map() }; let prev = null; for (const q of L) if (q.own === own && q.t < q.len - 1) prev = q;
      if (prev) { const d = Math.hypot(prev.pos.x - pos.x, prev.pos.z - pos.z); if (d > 0.8 && d < 15 && g.clearLine(prev.pos.x, prev.pos.z, pos.x, pos.z)) { const ln = t.line = new THREE.Group(), mk = (y, r, m) => { const o = new THREE.Mesh(SS.geo('wLine', () => new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(PI / 2)), m); o.position.y = y; o.scale.set(r, r, d); ln.add(o); return o; }; ln.userData.noCollide = true; ln.position.set((prev.pos.x + pos.x) / 2, 0, (prev.pos.z + pos.z) / 2); ln.rotation.y = Math.atan2(pos.x - prev.pos.x, pos.z - prev.pos.z);
        const lm = t.lm = new THREE.MeshBasicMaterial({ color: col, fog: false }), gm = t.gm = new THREE.MeshBasicMaterial({ map: SS.VesperKit ? SS.VesperKit.softTex() : glowTex(), color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.5 }); for (const y of [0.45, 0.95, 1.45]) mk(y, 0.013, lm); const sh = new THREE.Mesh(SS.geo('wSheet', () => new THREE.PlaneGeometry(1, 1).rotateY(PI / 2)), gm); sh.position.y = 0.95; sh.scale.set(1, 2.6, d * 1.15); ln.add(sh); const fl = new THREE.Mesh(SS.geo('wFloor', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), gm); fl.position.y = 0.04; fl.scale.set(1.6, 1, d * 1.15); ln.add(fl); g.scene.add(ln); t.a = prev.pos; t.d = d; } }
      L.push(t); const mineN = L.filter((q) => q.own === own); if (mineN.length > 7) mineN[0].t = Math.max(mineN[0].t, mineN[0].len - 0.4);
      this.burst(new V3(pos.x, 1, pos.z), col, 22, 2.4, 0.2, 0.5); this.flash(new V3(pos.x, 1.2, pos.z), col, 4, 0.12); if (a.ctx) a.wBoom('tube', this.vol(pos), { x: pos.x, y: 1, z: pos.z });
    }
    tubeStep(dt) {
      const L = this.tubes, g = this.g; if (!L || !L.length) return; const mul = this.mul();
      for (const t of [...L]) {
        t.t += dt; const left = t.len - t.t, k = left < 1.5 && Math.random() < 0.4 ? 0.15 : t.t < 0.3 && Math.random() < 0.5 ? 0.2 : 1, b = (1.15 + Math.random() * 0.12) * k; t.rod.material.color.copy(t.col).multiplyScalar(b); t.h.material.opacity = 0.5 * k;
        if (t.line) { t.lm.color.copy(t.col).multiplyScalar(b); t.gm.opacity = 0.42 * k; if (Math.random() < 0.3) { const f = Math.random(); this.glow.emit(new V3(t.a.x + (t.pos.x - t.a.x) * f, pick([0.45, 0.95, 1.45]), t.a.z + (t.pos.z - t.a.z) * f), rndDir().multiplyScalar(0.5), 0.35, 0.1, t.hex); }
          if (t.mine) { const ux = (t.pos.x - t.a.x) / t.d, uz = (t.pos.z - t.a.z) / t.d; for (const z of this.alive()) { const c = t.cd.get(z) || 0; if (c > t.t) continue; const dx = z.pos.x - t.a.x, dz = z.pos.z - t.a.z, s = dx * ux + dz * uz; if (s < -0.2 || s > t.d + 0.2 || Math.abs(dx * uz - dz * ux) > 0.38 * (z.scale || 1)) continue; t.cd.set(z, t.t + 0.45); const pt = new V3(z.pos.x, pick([0.6, 0.95, 1.45]) * (z.scale || 1), z.pos.z); this.hit(z, 135 * mul, pt, new V3(uz, 0.2, -ux), 'slow', null, 2); this.burst(pt, t.hex, 14, 2.6, 0.18, 0.4); if (SS.Audio.ctx) SS.Audio.wBoom('cut', this.vol(pt), { x: pt.x, y: 1, z: pt.z }); } } }
        if (left <= 0) { g.scene.remove(t.grp); t.rod.material.dispose(); if (t.line) { g.scene.remove(t.line); t.lm.dispose(); t.gm.dispose(); } L.splice(L.indexOf(t), 1); this.burst(new V3(t.pos.x, 1, t.pos.z), 0xffffff, 10, 1.6, 0.1, 0.4, 0.5); if (SS.Audio.ctx) SS.Audio.wBoom('shatter', this.vol(t.pos) * 0.6, { x: t.pos.x, y: 0.6, z: t.pos.z }); }
      }
    }
    remove(p) { this.g.scene.remove(p.mesh); const i = this.proj.indexOf(p); if (i >= 0) this.proj.splice(i, 1); }
    stick(p, pt, n, life) { // the blade stays stuck in the wall for a moment
      const m = p.mesh; this.g.scene.add(m); m.position.copy(pt).addScaledVector(n, 0.02);
      let t = 0; this.fx.push({ update: (dt) => { t += dt; if (t > life) { this.g.scene.remove(m); return false; } if (t > life - 0.4) m.scale.setScalar(Math.max(0.01, (life - t) / 0.4)); } });
      this.proj.splice(this.proj.indexOf(p), 1); p.mesh = new THREE.Group(); // detach so remove() leaves it alone
    }

    // ---- explosions, roots, fields ----
    blast(kind, pos, mine) {
      const g = this.g, B = KIND[kind].boom, hex = KIND[kind].color, R = B.r;
      this.burst(pos, hex, B.n, R * 1.6, kind === 'skull' ? 0.5 : 0.36, 0.7, kind === 'skull' ? -0.08 : 0);
      if (kind === 'skull') { this.burst(pos, 0xffd070, 24, R, 0.3, 0.5); g.fx.dirtBurst(new V3(pos.x, 0.05, pos.z), 40); }
      if (kind === 'orb') for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; this.glow.emit(pos, new V3(Math.cos(a) * 4, rand(0.5, 2.5), Math.sin(a) * 4), 0.9, 0.3, 0xd8fff4, { drag: 2.2 }); }
      if (kind === 'frost') { this.iceShards(pos, 26, 5); this.burst(pos, 0xffffff, 30, R * 0.8, 0.5, 1.4, -0.02); } // a burst of ice and a cold cloud that hangs in the air
      if (kind === 'balloon') this.confetti(pos, 110, 6); // a storm of confetti
      if (kind === 'sun') { this.burst(pos, 0xffffff, 40, R * 2.2, 0.5, 0.5); this.ring(pos, 0x9ab0ff, R * 1.35); } // it goes out all at once
      this.ring(pos, hex, R);
      if (kind === 'thorn') this.roots(pos, R, 16);
      this.flash(pos.clone().add(new V3(0, 0.5, 0)), hex, B.light, 0.16);
      SS.Audio.wBoom(kind === 'sun' ? 'nova' : kind, this.vol(pos), { x: pos.x, y: pos.y, z: pos.z });
      const d = pos.distanceTo(g.camera.position); if (d < R * 3) g.shake = Math.max(g.shake, 0.5 * (1 - d / (R * 3)));
      if (!mine) return;
      for (const z of this.alive()) {
        const c = this.center(z), dd = Math.hypot(c.x - pos.x, c.z - pos.z) + Math.max(0, Math.abs(c.y - pos.y) - 1);
        if (dd > R + 0.35 * (z.scale || 1)) continue;
        const k = 1 - Math.min(1, dd / R);
        this.hit(z, B.dmg * this.mul() * (0.4 + 0.6 * k), c, c.clone().sub(pos).normalize(), B.f || null, 'body', 2);
      }
    }
    ring(pos, hex, R) { // a shock ring racing across the floor
      const g = this.g, P = pgeo(), m = new THREE.Mesh(P.ring, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(pos.x, 0.06, pos.z); g.scene.add(m); let t = 0;
      this.fx.push({ update: (dt) => { t += dt; const k = Math.min(1, t / 0.4), e = 1 - Math.pow(1 - k, 3); m.scale.setScalar(0.2 + R * e); m.material.opacity = 0.85 * (1 - k); if (k >= 1) { g.scene.remove(m); m.material.dispose(); return false; } } });
    }
    roots(pos, R, n, life = 2.6) { // thorny roots burst out of the ground and hold everything in place
      const g = this.g, P = pgeo(), list = [];
      for (let i = 0; i < n; i++) {
        const a = rand(0, PI * 2), r = i < 3 ? rand(0, 0.4) : rand(0.3, R), x = pos.x + Math.cos(a) * r, z = pos.z + Math.sin(a) * r;
        if (g.wallAt(x, z)) continue;
        const m = new THREE.Mesh(P.root, P.rootMat); m.position.set(x, 0, z); m.rotation.set(rand(-0.45, 0.45), rand(0, 6), rand(-0.45, 0.45));
        const h = rand(0.5, 1.3); m.scale.set(rand(0.7, 1.3), 0.01, rand(0.7, 1.3)); g.scene.add(m); list.push({ m, h, d: rand(0, 0.12) });
        if (Math.random() < 0.5) this.glow.emit(new V3(x, 0.1, z), new V3(0, rand(0.5, 1.5), 0), 0.6, 0.15, KIND.thorn.color);
      }
      g.fx.dirtBurst(new V3(pos.x, 0.05, pos.z), 30);
      let t = 0;
      this.fx.push({ update: (dt) => {
        t += dt;
        for (const r of list) { const k = t < life - 0.4 ? Math.min(1, Math.max(0, (t - r.d) / 0.14)) : Math.max(0, (life - t) / 0.4); r.m.scale.y = Math.max(0.01, r.h * (1 - Math.pow(1 - k, 3))); }
        if (t > life) { for (const r of list) g.scene.remove(r.m); return false; }
      } });
    }
    field(pos, mine) { // Shock Therapy: a dome of electricity that fries everything inside for a few seconds
      const g = this.g, P = pgeo(), R = 3.0, dur = 4.5, hex = KIND.field.color;
      const dome = new THREE.Mesh(P.dome, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, wireframe: true }));
      const fill = new THREE.Mesh(P.dome, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      for (const m of [dome, fill]) { m.position.set(pos.x, 0, pos.z); m.scale.setScalar(0.01); g.scene.add(m); }
      this.ring(pos, hex, R); this.burst(new V3(pos.x, 0.3, pos.z), hex, 30, 4, 0.3, 0.5);
      SS.Audio.wBoom('field', this.vol(pos), { x: pos.x, y: 0.5, z: pos.z }); SS.Audio.hum(dur, this.vol(pos) * 0.6, { x: pos.x, y: 0.5, z: pos.z });
      let t = 0, tick = 0, arcT = 0;
      this.fx.push({ update: (dt) => {
        t += dt; const k = Math.min(1, t / 0.25), out = t > dur - 0.4 ? Math.max(0, (dur - t) / 0.4) : 1;
        const s = R * k * (1 + Math.sin(t * 22) * 0.015); dome.scale.setScalar(s); fill.scale.setScalar(s); dome.rotation.y += dt * 0.6;
        dome.material.opacity = 0.16 * out * rand(0.7, 1.2); fill.material.opacity = 0.06 * out;
        arcT -= dt;
        if (arcT <= 0) { // arcs to random points on the dome and into zombies inside
          arcT = 0.07;
          const c = new V3(pos.x, 0.25, pos.z), a = rand(0, PI * 2), e = rand(0.1, 1.3);
          this.bolt(c, new V3(pos.x + Math.cos(a) * Math.cos(e) * R * 0.95, Math.sin(e) * R * 0.95, pos.z + Math.sin(a) * Math.cos(e) * R * 0.95), hex);
          for (const z of this.alive()) if (Math.hypot(z.pos.x - pos.x, z.pos.z - pos.z) < R && Math.random() < 0.3) this.bolt(c, this.center(z), hex);
        }
        tick -= dt;
        if (tick <= 0) {
          tick = 0.35;
          for (const z of this.alive()) {
            const zc = this.center(z); if (Math.hypot(zc.x - pos.x, zc.z - pos.z) > R) continue;
            if (mine) this.hit(z, 38 * this.mul(), zc, UP, 'stun', 'body', 5, true);
            this.burst(zc, hex, 5, 2, 0.14, 0.25);
          }
        }
        if (t >= dur) { for (const m of [dome, fill]) { g.scene.remove(m); m.material.dispose(); } return false; }
      } });
    }

    // ---- status effects on zombies (visuals everywhere; the host owns the damage) ----
    mark(z, f) {
      const w = z.wfx || (z.wfx = { burn: 0, shock: 0, slow: 0, freeze: 0 });
      if (f === 'burn') w.burn = 4; else if (f === 'stun') w.shock = 0.9; else if (f === 'daze') w.shock = z.boss ? 0.6 : 3.5; else if (f === 'scald') w.steam = z.boss ? 0.6 : 2.4;
      else if (f === 'lift') { if (z.state !== 'dead' && !(w.lift > 0)) { w.lift = w.liftMax = z.boss ? 0.9 : 2.4; this.tie(z); } }
      else if (f === 'dance') w.dance = z.boss ? 0.8 : 3.5;
      else if (f === 'drown') w.drown = 0.6;
      else if (SS.ODD && (f === 'pose' || f === 'halt' || f === 'halt6')) SS.ODD.mark(this, z, f, w);
      else if (f === 'slow') { if (w.slow <= 0) this.roots(z.pos, 0.45, 5, 3.4); w.slow = 3.5; }
      else if (f === 'freeze') { // frozen solid inside a shell of ice
        w.freeze = z.boss ? 1.2 : 3;
        if (!z.ice && z.state !== 'dead') {
          const P = pgeo(), ice = new THREE.Mesh(P.iceShell, P.iceMat); ice.position.y = 0.95; z.root.add(ice); z.ice = ice;
          if (z.boss) ice.scale.set(1.2, 1, 1.2);
        }
      }
    }
    iceShards(pos, n, force) { // white and pale blue splinters flying everywhere
      for (let i = 0; i < n; i++) this.glow.emit(pos, rndDir().multiplyScalar(rand(0.3, 1) * force).add(new V3(0, 1.5, 0)), rand(0.5, 1.1), rand(0.05, 0.12), pick([0xffffff, 0xcff6ff, 0x9fe8ff]), { g: 0.6, s1: 0.04 });
    }
    confetti(pos, n, force) { // paper in every colour, drifting down slowly
      for (let i = 0; i < n; i++) this.glow.emit(pos, rndDir().multiplyScalar(rand(0.3, 1) * force).add(new V3(0, force * 0.35, 0)), rand(0.9, 1.8), rand(0.05, 0.1), pick(PARTY), { g: 0.18, drag: 1.6, s1: 0.05 });
    }
    tie(z) { // three balloons on strings, tied round the zombie's neck
      const grp = new THREE.Group(); grp.position.y = 1.75; z.root.add(grp); z.balloons = grp;
      stringMat = stringMat || new THREE.MeshBasicMaterial({ color: 0xe8e0d0 });
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + rand(-0.3, 0.3), col = PARTY[(i * 2 + Math.floor(rand(0, 6))) % PARTY.length], to = new V3(Math.cos(a) * 0.3, 0.8 + i * 0.1, Math.sin(a) * 0.3);
        const b = new THREE.Mesh(SS.geo('wBalloonBig', () => new THREE.SphereGeometry(0.2, 14, 10).scale(1, 1.2, 1)), balloonMat(col)); b.position.copy(to).add(new V3(0, 0.24, 0)); grp.add(b);
        const s = new THREE.Mesh(SS.geo('wBString', () => new THREE.CylinderGeometry(0.005, 0.005, 1, 4).translate(0, 0.5, 0)), stringMat); s.scale.y = to.length(); s.quaternion.setFromUnitVectors(UP, to.clone().normalize()); grp.add(s);
      }
      SS.Audio.wBoom('squeak', this.vol(z.pos), { x: z.pos.x, y: 2, z: z.pos.z });
    }
    pop(z) { // the balloons burst: confetti and a blast where the zombie hangs; whoever tied them on does the damage
      const w = z.wfx; if (w) w.lift = 0;
      const pos = new V3(z.pos.x, z.root.position.y + 1.6 * (z.scale || 1), z.pos.z);
      if (z.balloons) { z.root.remove(z.balloons); z.balloons = null; }
      z.root.position.y = 0;
      this.blast('balloon', pos, !!z.liftBy); z.liftBy = false;
    }
    shatter(z) { // a frozen zombie that dies breaks into ice
      const c = this.center(z); this.iceShards(c, 50, 6); this.burst(c, 0xcff6ff, 20, 2, 0.4, 0.8);
      if (z.ice) { z.root.remove(z.ice); z.ice = null; }
      SS.Audio.shatter(this.vol(c), { x: c.x, y: c.y, z: c.z });
    }

    update(dt) {
      const g = this.g;
      for (const p of [...this.proj]) this.step(p, dt);
      { const L = this.proj.filter((p) => p.kind === 'crow'); if (L.length && !this.flock) this.flock = new Flock(g.scene); if (this.flock && (L.length || this.flock.b.count)) this.flock.draw(L); if (L.length && (this.cawT = (this.cawT || 0) - dt) <= 0) { this.cawT = rand(0.35, 0.8); const p = pick(L); SS.Audio.wBoom('caw', this.vol(p.pos) * 0.75, { x: p.pos.x, y: p.pos.y, z: p.pos.z }); } }
      this.tubeStep(dt);
      { const F = this.fx; this.fx = []; const L = F.filter((e) => e.update(dt) !== false); this.fx = L.concat(this.fx); } // (an effect may start others while it runs)
      if (SS.ODD) SS.ODD.update(this, dt);
      for (const z of g.zombies) {
        if (z.under > 0 && z.state === 'dead') { z.under += dt; z.root.position.y = -2.3 * Math.min(1, (z.under - 0.2) / 1.5) ** 2; } // taken down into the blood
        const w = z.wfx; if (!w) continue;
        if (w.lift > 0 && z.state === 'dead') this.pop(z); // killed while it hung there: it all goes off at once
        if (w.dance > 0 && z.state === 'dead') { w.dance = 0; z.root.rotation.z = 0; }
        if (z.state === 'dead' && z.deadT > 1.2) { z.wfx = null; continue; }
        const s = z.scale || 1;
        if (w.lift > 0) { // floating up on its balloons, legs kicking
          w.lift -= dt; const k = 1 - Math.max(0, w.lift) / w.liftMax;
          z.root.position.y = Math.min(2.2, k * k * 2.6) * (z.boss ? 0.25 : 1);
          if (z.balloons) z.balloons.rotation.y += dt * 1.3;
          if (Math.random() < 0.25) this.glow.emit(new V3(z.pos.x + rand(-0.3, 0.3), z.root.position.y + rand(1.8, 2.8) * s, z.pos.z + rand(-0.3, 0.3)), new V3(0, rand(0.2, 0.6), 0), 0.6, 0.06, pick(PARTY));
          if (w.lift <= 0) this.pop(z);
        }
        if (w.dance > 0) { // the tune has hold of it: it sways and stamps where it stands
          w.dance -= dt; z.root.rotation.z = w.dance > 0 ? Math.sin(g.clock * 9 + z.pos.x) * 0.2 * Math.min(1, w.dance) : 0;
          if (Math.random() < dt * 5) this.glow.emit(new V3(z.pos.x + rand(-0.3, 0.3), 2.1 * s, z.pos.z + rand(-0.3, 0.3)), new V3(rand(-0.3, 0.3), rand(0.5, 0.9), rand(-0.3, 0.3)), rand(0.6, 1), rand(0.1, 0.16), pick([0xffd040, 0xfff0a0]), { drag: 1 });
        }
        if (w.drown !== undefined && z.state !== 'dead') { w.drown -= dt; const y = z.root.position.y, to = w.drown > 0 ? -0.42 * s * (z.boss ? 0.4 : 1) : 0; z.root.position.y = Math.abs(to - y) < 0.01 ? to : y + (to - y) * (1 - Math.exp(-dt * 4)); if (w.drown <= 0 && z.root.position.y === 0) w.drown = undefined; } // up to its knees in it
        if (w.burn > 0) {
          w.burn -= dt;
          for (let i = 0; i < 2; i++) this.glow.emit(new V3(z.pos.x + rand(-0.22, 0.22) * s, rand(0.15, 1.7) * s, z.pos.z + rand(-0.22, 0.22) * s), new V3(rand(-0.2, 0.2), rand(0.8, 1.7), rand(-0.2, 0.2)), rand(0.3, 0.55), rand(0.16, 0.3) * s, pick([0xff8a1a, 0xffc040, 0xff4a10]), { drag: 1 });
        }
        if (w.shock > 0) { w.shock -= dt; if (Math.random() < 0.5) this.glow.emit(new V3(z.pos.x + rand(-0.25, 0.25) * s, rand(0.3, 1.8) * s, z.pos.z + rand(-0.25, 0.25) * s), rndDir().multiplyScalar(2), 0.12, rand(0.06, 0.14), pick([0x8fd0ff, 0xffffff])); }
        if (w.steam > 0) { w.steam -= dt; if (Math.random() < 0.5) this.glow.emit(new V3(z.pos.x + rand(-0.25, 0.25) * s, rand(0.4, 1.8) * s, z.pos.z + rand(-0.25, 0.25) * s), new V3(rand(-0.2, 0.2), rand(0.5, 1.1), rand(-0.2, 0.2)), rand(0.5, 0.8), rand(0.1, 0.18), 0xe8f4ee, { drag: 1, s1: 0.35, a: 0.3 }); } // still steaming
        if (w.slow > 0) w.slow -= dt;
        if (w.pose > 0) SS.ODD.wfx(this, z, w, dt);
        if (w.freeze > 0) {
          w.freeze -= dt;
          if (z.ice) { z.ice.material = w.freeze < 0.6 ? pgeo().iceThaw : pgeo().iceMat; if (Math.random() < 0.15) this.glow.emit(new V3(z.pos.x + rand(-0.3, 0.3) * s, rand(0.2, 1.8) * s, z.pos.z + rand(-0.3, 0.3) * s), new V3(0, rand(-0.3, 0.1), 0), 0.8, 0.06, 0xe8fbff); }
          if (w.freeze <= 0 && z.ice) { this.iceShards(this.center(z), 12, 2); z.root.remove(z.ice); z.ice = null; } // thawed: the shell cracks off
        }
        if (w.burn <= 0 && w.shock <= 0 && w.slow <= 0 && !(w.freeze > 0) && !(w.lift > 0) && !(w.dance > 0) && !(w.steam > 0) && !(w.pose > 0) && (w.drown === undefined || z.state === 'dead')) z.wfx = null;
      }
      // the guns themselves are alive: spinning blades, flickering arcs, breathing pods
      const t = g.clock;
      if (g.gunMesh && g.gunMesh.userData.tick) g.gunMesh.userData.tick(dt, t);
      if (g.vm && g.vm.gun && g.vm.gun.userData.tick && g.fp) g.vm.gun.userData.tick(dt, t);
      for (const id in g.remotes) { const r = g.remotes[id]; if (r.gun && r.gun.userData.tick) r.gun.userData.tick(dt, t); }
      for (const l of g.loot) if (l.item && l.item.userData.gun && l.item.userData.gun.userData.tick) l.item.userData.gun.userData.tick(dt, t);
      this.glow.update(dt, g.camera, g.renderer.domElement.height || innerHeight);
    }
  }
  SS.Wonder = Wonder;

  // ======================= sounds =======================
  Object.assign(SS.Audio, {
    wosc(type, f0, f1, dur, v, delay, dst) {
      const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      if (type === 'square' || type === 'sawtooth') { // analog warmth: the buzzy top is filtered off and the filter follows the pitch
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.setValueAtTime(Math.min(9000, Math.max(500, f0 * 4.5)), t); if (f1) lp.frequency.exponentialRampToValueAtTime(Math.min(9000, Math.max(400, f1 * 4.5)), t + dur);
        o.connect(lp); lp.connect(g);
      } else o.connect(g);
      g.connect(dst); o.start(t); o.stop(t + dur + 0.05); return o;
    },
    wobble(o, rate, depth, dur) { const c = this.ctx, l = c.createOscillator(), lg = c.createGain(); l.frequency.value = rate; lg.gain.value = depth; l.connect(lg); lg.connect(o.frequency); l.start(); l.stop(c.currentTime + dur); },
    dirty(out, amount = 30, level = 0.5) { const d = this.distort(amount), g = this.ctx.createGain(); g.gain.value = level; d.connect(g); g.connect(out); return d; },
    wShot(kind, vol = 1, pan = 0) {
      if (!this.ctx) return; if (this.oddShot && this.oddShot(kind, vol, pan)) return;
      const out = this.bus(pan, 0.45), O = (...a) => this.wosc(...a);
      switch (kind) {
        case 'tube': // the torch coughs, and a tube rings out of it
          this.noise(0.22, 0.22 * vol, 900, 'bandpass', 0, out, 1, 2600); this.tone(150, 0.16, 'sine', 0.26 * vol, 70, 0, out); O('sine', 1480, 2217, 0.3, 0.05 * vol, 0.02, out); O('triangle', 2960, 3300, 0.22, 0.02 * vol, 0.03, out);
          break;
        case 'crow': // the box is shaken, the little door bangs open, and out they come
          this.noise(0.05, 0.4 * vol, 700, 'bandpass', 0, out, 2, 400); this.tone(170, 0.1, 'sine', 0.25 * vol, 80, 0, out); this.caw(vol * 0.8, 0.05, out); this.caw(vol * 0.55, 0.19, out); for (let i = 0; i < 9; i++) this.noise(0.05, rand(0.06, 0.14) * vol, rand(500, 1300), 'bandpass', 0.04 + i * 0.045, out, 0.9, 300);
          break;
        case 'train': // a ticket is punched, a stationmaster's whistle
          this.noise(0.025, 0.4 * vol, 3400, 'bandpass', 0, out, 2); this.noise(0.03, 0.35 * vol, 1500, 'bandpass', 0.06, out, 3); this.tone(120, 0.12, 'sine', 0.22 * vol, 60, 0, out); this.wobble(O('sine', 2350, 2420, 0.32, 0.035 * vol, 0.08, out), 34, 90, 0.42); this.noise(0.3, 0.05 * vol, 2600, 'bandpass', 0.08, out, 6);
          break;
        case 'sun': // glass and brass: a struck tuning fork and a rush of air
          this.tone(98, 0.3, 'sine', 0.26 * vol, 55, 0, out); this.noise(0.35, 0.14 * vol, 1400, 'bandpass', 0, out, 1, 4200); for (const [f, d] of [[1046.5, 0], [1568, 0.03], [2093, 0.06], [3136, 0.09]]) O('sine', f, f * 1.002, 0.7, 0.024 * vol, d, out);
          break;
        case 'pool': // one hard heartbeat, and something wet leaves the barrel
          this.tone(62, 0.16, 'sine', 0.5 * vol, 38, 0, out); this.tone(54, 0.18, 'sine', 0.32 * vol, 34, 0.15, out); this.noise(0.16, 0.34 * vol, 520, 'lowpass', 0.01, out, 2.5, 180); this.noise(0.12, 0.16 * vol, 1300, 'bandpass', 0.03, out, 3, 500);
          break;
        case 'orb': // a ghost let out of its lantern: a breathy whoosh and a rising wail
          this.noise(0.5, 0.2 * vol, 500, 'bandpass', 0, out, 1.2, 2400);
          this.wobble(O('sine', 330, 880, 0.55, 0.08 * vol, 0, out), 7, 25, 0.6);
          O('triangle', 660, 1320, 0.4, 0.03 * vol, 0.05, out); this.tone(110, 0.25, 'sine', 0.22 * vol, 60, 0, out);
          break;
        case 'chain': // a crackling discharge
          O('sawtooth', 90, 45, 0.3, 0.08 * vol, 0, this.dirty(out, 20, 0.6));
          for (let i = 0; i < 9; i++) this.noise(0.02, rand(0.15, 0.35) * vol, rand(2500, 7000), 'highpass', i * 0.022 + rand(0, 0.01), out, 0.8);
          O('square', 1800, 600, 0.18, 0.015 * vol, 0, out); this.tone(60, 0.2, 'sine', 0.25 * vol, 40, 0, out);
          break;
        case 'thorn': // a wooden thwock and a creak
          this.tone(140, 0.18, 'sine', 0.32 * vol, 70, 0, out); this.noise(0.09, 0.35 * vol, 450, 'bandpass', 0, out, 2.5, 250);
          O('square', 220, 160, 0.16, 0.02 * vol, 0.05, out); this.noise(0.25, 0.07 * vol, 1500, 'bandpass', 0.04, out, 1, 700);
          break;
        case 'ray': // retro ray gun: a falling, wobbling zap
          this.wobble(O('sawtooth', 1500, 160, 0.32, 0.05 * vol, 0, out), 38, 160, 0.35);
          O('sine', 2200, 300, 0.25, 0.04 * vol, 0, out); this.tone(90, 0.22, 'sine', 0.26 * vol, 45, 0, out); this.noise(0.15, 0.08 * vol, 3000, 'bandpass', 0, out, 2, 800);
          break;
        case 'petal': { // a swish of blades and a koto-like pluck
          this.noise(0.22, 0.22 * vol, 1200, 'bandpass', 0, out, 1.5, 6000);
          const n = pick([587.3, 659.3, 784, 880, 987.8]); O('triangle', n, null, 0.6, 0.045 * vol, 0.01, out); O('sine', n * 2, null, 0.35, 0.018 * vol, 0.01, out);
          for (const f of [2400, 3600]) O('sine', f, null, 0.3, 0.01 * vol, 0.03, out);
          break;
        }
        case 'saw': // a motor revs and a blade screams off
          O('sawtooth', 110, 330, 0.3, 0.07 * vol, 0, this.dirty(out, 30, 0.5)); O('sine', 2600, 1900, 0.5, 0.02 * vol, 0.05, out);
          this.noise(0.3, 0.1 * vol, 3500, 'bandpass', 0.02, out, 4, 2000); this.tone(80, 0.15, 'sine', 0.22 * vol, 50, 0, out);
          break;
        case 'field': // a heavy electric thunk
          this.tone(70, 0.3, 'sine', 0.32 * vol, 35, 0, out); O('square', 120, 60, 0.4, 0.035 * vol, 0, out);
          for (let i = 0; i < 5; i++) this.noise(0.025, 0.25 * vol, rand(3000, 6000), 'highpass', 0.05 + i * 0.04, out, 0.8);
          break;
        case 'frost': // a hiss of liquid nitrogen and a crystal ring
          this.noise(0.45, 0.22 * vol, 6000, 'highpass', 0, out, 0.7, 2500); this.noise(0.12, 0.2 * vol, 1800, 'bandpass', 0, out, 2, 900);
          for (const [f, d] of [[2637, 0.01], [3951, 0.03], [5274, 0.05]]) O('sine', f, f * 0.98, 0.5, 0.018 * vol, d, out);
          this.tone(95, 0.18, 'sine', 0.24 * vol, 55, 0, out);
          break;
        case 'lullaby': { // the next few notes of "Stille Nacht" from the music box, a little flat, then the cold
          const N = SS.SILENT_NIGHT || [[67, 3], [69, 1], [67, 2], [64, 6]];
          let i = this._sn || 0, d = 0;
          for (let k = 0; k < 3; k++, i = (i + 1) % N.length) { const f = 440 * Math.pow(2, (N[i][0] + 12 - 69) / 12) * 0.994; O('sine', f, null, 0.9, 0.05 * vol, d, out); O('sine', f * 4.07, null, 0.25, 0.012 * vol, d, out); d += 0.06 + N[i][1] * 0.012; }
          this._sn = i;
          this.noise(0.35, 0.14 * vol, 6000, 'highpass', 0.03, out, 0.7, 2500); this.tone(90, 0.16, 'sine', 0.2 * vol, 50, 0, out);
          for (const [f, dl] of [[2637, 0.02], [3951, 0.05]]) O('sine', f, f * 0.98, 0.4, 0.01 * vol, dl, out);
          break;
        }
        case 'wave': { // a radio torn between stations: a wall of static, a feedback howl, a voice that is almost there
          const d = this.dirty(out, 18, 0.55);
          this.noise(0.55, 0.32 * vol, 2600, 'bandpass', 0, d, 0.5, 700); this.noise(0.4, 0.2 * vol, 6500, 'highpass', 0, out, 0.6);
          for (let i = 0; i < 6; i++) this.noise(0.035, rand(0.15, 0.3) * vol, rand(800, 4000), 'bandpass', 0.05 + i * rand(0.04, 0.07), out, 3);
          O('sine', 1200, 3400, 0.45, 0.035 * vol, 0.02, out); O('square', 180, 120, 0.3, 0.02 * vol, 0, d);
          this.wobble(O('triangle', 300, 260, 0.35, 0.02 * vol, 0.08, out), 9, 40, 0.4); // the voice under the noise
          this.tone(55, 0.35, 'sine', 0.35 * vol, 35, 0, out);
          break;
        }
        case 'steam': { // the riverboat's three-chime whistle, a minor chord coming up to pitch as the steam hits it, and the hiss
          for (const [f, a] of [[233.1, 1], [277.2, 0.85], [349.2, 0.75], [415.3, 0.6]]) { this.wobble(O('triangle', f * 0.955, f, 0.75, 0.032 * a * vol, 0.01, out), 5.5, f * 0.006, 0.8); O('sine', f * 2.01, null, 0.6, 0.008 * a * vol, 0.04, out); }
          this.noise(0.75, 0.12 * vol, 1400, 'bandpass', 0, out, 0.9, 2600); this.noise(0.55, 0.16 * vol, 6000, 'highpass', 0.02, out, 0.7, 3500);
          this.tone(70, 0.25, 'sine', 0.25 * vol, 40, 0, out);
          break;
        }
        case 'balloon': { // a hiss of helium, a rubber squeak and the clown horn on the end of the barrel
          this.noise(0.35, 0.16 * vol, 2600, 'bandpass', 0, out, 1.2, 5200);
          this.wobble(O('triangle', 520, 820, 0.18, 0.05 * vol, 0.02, out), 30, 60, 0.2);
          const h = this.dirty(out, 25, 0.4); O('sawtooth', 330, 300, 0.22, 0.05 * vol, 0.12, h); O('sawtooth', 415, 380, 0.22, 0.035 * vol, 0.12, h); // HONK
          this.tone(90, 0.15, 'sine', 0.2 * vol, 60, 0, out);
          break;
        }
        case 'note': { // one note on the steam organ, a different one every shot, and a puff of steam
          const n = pick([261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3]);
          if (this.calliope) this.calliope(n, this.ctx.currentTime, 0.22, 0.12 * vol, out); else O('square', n, null, 0.2, 0.04 * vol, 0, out);
          this.noise(0.18, 0.08 * vol, 3200, 'bandpass', 0, out, 1, 1800); this.tone(110, 0.1, 'sine', 0.15 * vol, 70, 0, out);
          break;
        }
        case 'skull': { // a demon screams out of the barrel in a gust of fire
          this.noise(0.6, 0.3 * vol, 300, 'lowpass', 0, out, 0.7, 1800);
          const d = this.dirty(out, 50, 0.32); O('sawtooth', 160, 70, 0.6, 0.07 * vol, 0, d); O('sawtooth', 240, 95, 0.55, 0.045 * vol, 0.02, d);
          const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 3; f.connect(out); this.wobble(O('sawtooth', 900, 420, 0.45, 0.06 * vol, 0.03, f), 11, 40, 0.5);
          this.tone(55, 0.35, 'sine', 0.3 * vol, 35, 0, out);
          break;
        }
      }
    },
    caw(vol, delay, out) { // one crow: a rasp that opens and drops
      const c = this.ctx, t = c.currentTime + delay, f0 = rand(560, 760), d = rand(0.16, 0.26), o = c.createOscillator(), am = c.createOscillator(), ag = c.createGain(), g = c.createGain(), bp = c.createBiquadFilter(), bp2 = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0, t + d * 0.25); o.frequency.exponentialRampToValueAtTime(f0 * 0.62, t + d); am.type = 'square'; am.frequency.value = rand(58, 82); ag.gain.value = 0.5;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * vol, t + 0.02); g.gain.setValueAtTime(0.16 * vol, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d); const m = c.createGain(); m.gain.value = 0.6; am.connect(ag); ag.connect(m.gain);
      bp.type = 'bandpass'; bp.frequency.value = 1350; bp.Q.value = 1.6; bp2.type = 'peaking'; bp2.frequency.value = 2600; bp2.gain.value = 8; bp2.Q.value = 2; o.connect(m); m.connect(bp); bp.connect(bp2); bp2.connect(g); g.connect(out); this.noise(d * 0.9, 0.05 * vol, 1900, 'bandpass', delay, out, 1.5, 1200); for (const x of [o, am]) { x.start(t); x.stop(t + d + 0.03); }
    },
    wBoom(kind, vol, pos) {
      if (!this.ctx) return; if (this.oddBoom && this.oddBoom(kind, vol, pos)) return;
      const out = this.bus(pos, 0.6), O = (...a) => this.wosc(...a);
      switch (kind) {
        case 'caw': this.caw(vol, 0, out); if (Math.random() < 0.45) this.caw(vol * 0.8, rand(0.2, 0.28), out); break;
        case 'peck': this.noise(0.03, 0.3 * vol, 1100, 'bandpass', 0, out, 2, 500); this.noise(0.06, 0.16 * vol, 420, 'lowpass', 0.01, out, 1.5); break;
        case 'crossing': // the crossing bells: two notes that do not agree, over and over
          for (let i = 0; i < 8; i++) for (const [f, a] of [[698, 1], [1396, 0.35], [2790, 0.16]]) O('triangle', f * (i % 2 ? 0.84 : 1), null, 0.26, 0.075 * a * vol, i * 0.2, out); this.tone(80, 0.12, 'sine', 0.3 * vol, 50, 0, out);
          break;
        case 'train': { // a horn that bends as it goes by, the wheels over the joints, the wind it drags
          for (const [f, a] of [[311, 1], [370, 0.85], [466, 0.6]]) O('sawtooth', f * 1.06, f * 0.9, 1.0, 0.07 * a * vol, 0, out); this.noise(1.5, 0.42 * vol, 260, 'lowpass', 0, out, 0.8, 120); this.noise(1.3, 0.16 * vol, 1500, 'bandpass', 0.05, out, 0.7, 600); this.tone(44, 1.3, 'sine', 0.42 * vol, 34, 0, out);
          for (let i = 0; i < 6; i++) for (const q of [0, 0.055]) { const d = 0.08 + i * 0.2 + q; this.noise(0.04, 0.3 * vol, 900, 'bandpass', d, out, 2, 400); this.tone(130, 0.05, 'sine', 0.2 * vol, 70, d, out); } O('sine', 3100, 2500, 1.1, 0.012 * vol, 0.15, out);
          break;
        }
        case 'struck': this.noise(0.09, 0.5 * vol, 700, 'lowpass', 0, out, 1.2, 150); this.tone(90, 0.14, 'sine', 0.42 * vol, 40, 0, out); this.noise(0.12, 0.16 * vol, 2100, 'bandpass', 0.02, out, 2, 800); break;
        case 'sun': // it catches: a low swell, a chord hung up in the air for as long as it burns
          this.tone(58, 0.9, 'sine', 0.36 * vol, 46, 0, out); this.noise(0.8, 0.2 * vol, 500, 'lowpass', 0, out, 0.8, 1500); [261.6, 392, 587.3, 783.9, 1174.7].forEach((f, i) => { O('sine', f, f * 1.003, 3.6, 0.022 * vol, 0.1 + i * 0.16, out); }); this.wobble(O('triangle', 130.8, 130.2, 4, 0.03 * vol, 0.1, out), 0.8, 2, 4.2); O('sine', 90, 260, 4.2, 0.05 * vol, 0.15, out);
          for (let i = 0; i < 12; i++) O('sine', pick([1174.7, 1568, 2349, 3136]), null, 0.4, 0.012 * vol, 0.4 + i * 0.32, out);
          break;
        case 'nova': this.noise(0.25, 0.3 * vol, 5000, 'highpass', 0, out, 0.7, 1500); this.noise(1.1, 0.42 * vol, 900, 'lowpass', 0.03, out, 0.7, 110); this.tone(52, 0.9, 'sine', 0.5 * vol, 28, 0.02, out); for (const f of [523.3, 784, 1046.5, 1568]) O('sine', f, f * 0.94, 1.4, 0.022 * vol, 0.02, out); break;
        case 'planet': this.tone(170, 0.09, 'sine', 0.24 * vol, 90, 0, out); O('triangle', pick([784, 988, 1175]), null, 0.25, 0.04 * vol, 0, out); break;
        case 'pool': // the floor gives way
          this.tone(66, 0.7, 'sine', 0.44 * vol, 30, 0, out); this.noise(0.7, 0.4 * vol, 420, 'lowpass', 0, out, 1.6, 160); for (let i = 0; i < 9; i++) { const f = rand(180, 420); O('sine', f, f * 1.7, 0.08, 0.06 * vol, 0.15 + i * rand(0.09, 0.16), out); }
          break;
        case 'moan': { const f = rand(88, 128), q = this.ctx.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = rand(420, 640); q.Q.value = 2.4; q.connect(out); for (const m of [1, 1.013, 1.49]) this.wobble(O('sawtooth', f * m, f * m * 0.82, 1.1, 0.07 * vol, rand(0, 0.12), q), 4.5, 3, 1.3); this.noise(0.8, 0.04 * vol, 600, 'bandpass', 0, out, 2, 300); break; }
        case 'tube': // the glass bites into the floor, the transformer hums, the gas catches
          this.noise(0.05, 0.3 * vol, 3800, 'highpass', 0, out, 0.8); this.tone(210, 0.1, 'sine', 0.25 * vol, 90, 0, out); O('sawtooth', 119, 121, 0.9, 0.05 * vol, 0.06, out); for (let i = 0; i < 4; i++) this.noise(0.02, 0.16 * vol, 5200, 'highpass', 0.06 + i * 0.05, out, 0.8); O('sine', 1760, 1760, 0.7, 0.025 * vol, 0.1, out); break;
        case 'cut': O('sawtooth', 238, 90, 0.16, 0.08 * vol, 0, out); this.noise(0.12, 0.26 * vol, 3000, 'bandpass', 0, out, 1.5, 900); break;
        case 'shatter': for (let i = 0; i < 6; i++) O('sine', rand(2400, 6200), null, 0.12, 0.05 * vol, i * 0.025, out); this.noise(0.1, 0.16 * vol, 5000, 'highpass', 0, out, 0.7); break;
        case 'orb': // an ethereal burst: a low thump and a ghostly chord
          this.tone(80, 0.5, 'sine', 0.35 * vol, 40, 0, out); this.noise(0.6, 0.25 * vol, 900, 'lowpass', 0, out, 0.8, 200);
          for (const f of [440, 523.3, 659.3]) O('sine', f, f * 0.97, 1.2, 0.025 * vol, 0.02, out);
          this.noise(0.8, 0.06 * vol, 3000, 'bandpass', 0.05, out, 2, 900);
          break;
        case 'thorn': // roots tearing up out of the ground
          for (let i = 0; i < 6; i++) { this.noise(0.09, rand(0.2, 0.35) * vol, rand(300, 700), 'lowpass', i * 0.05 + rand(0, 0.03), out, 1); this.tone(rand(70, 110), 0.12, 'sine', 0.15 * vol, 45, i * 0.05, out); }
          O('square', 180, 110, 0.3, 0.02 * vol, 0.08, out); this.noise(0.5, 0.08 * vol, 1800, 'bandpass', 0.1, out, 1.5, 600);
          break;
        case 'frost': // ice cracking outward, a glassy ring, a cold rush of air
          for (let i = 0; i < 10; i++) this.noise(0.02, rand(0.15, 0.3) * vol, rand(3000, 8000), 'highpass', i * 0.018 + rand(0, 0.01), out, 0.8);
          for (const f of [1760, 2349, 3136]) O('sine', f * rand(0.98, 1.02), null, 0.9, 0.02 * vol, 0.02, out);
          this.noise(0.9, 0.12 * vol, 3500, 'bandpass', 0.05, out, 0.8, 800); this.tone(70, 0.4, 'sine', 0.3 * vol, 38, 0, out);
          break;
        case 'skull': { // a fire explosion with a roar inside
          this.noise(0.9, 0.45 * vol, 1200, 'lowpass', 0, out, 0.7, 140); this.tone(48, 0.7, 'sine', 0.5 * vol, 30, 0, out);
          for (let i = 0; i < 10; i++) this.noise(0.03, rand(0.1, 0.25) * vol, rand(2000, 5000), 'highpass', 0.1 + rand(0, 0.7), out, 0.8);
          O('sawtooth', 95, 50, 0.8, 0.06 * vol, 0.05, this.dirty(out, 60, 0.35));
          break;
        }
        case 'field':
          this.tone(60, 0.4, 'sine', 0.3 * vol, 35, 0, out);
          for (let i = 0; i < 8; i++) this.noise(0.025, rand(0.15, 0.3) * vol, rand(3000, 7000), 'highpass', i * 0.03, out, 0.8);
          break;
        case 'balloon': // BANG: the balloons go, then a party blower and paper raining down
          this.noise(0.08, 0.6 * vol, 1800, 'highpass', 0, out, 0.6); this.noise(0.5, 0.35 * vol, 900, 'lowpass', 0, out, 0.7, 160); this.tone(60, 0.4, 'sine', 0.4 * vol, 34, 0, out);
          for (let i = 0; i < 3; i++) this.noise(0.05, 0.3 * vol, 2400, 'highpass', 0.06 + i * rand(0.05, 0.09), out, 0.6);
          { const b = O('square', 520, 640, 0.5, 0.03 * vol, 0.2, this.dirty(out, 20, 0.5)); this.wobble(b, 18, 30, 0.7); }
          for (let i = 0; i < 14; i++) this.noise(0.03, rand(0.02, 0.05) * vol, rand(3000, 6000), 'bandpass', 0.3 + rand(0, 1.2), out, 2);
          break;
        case 'pop': // one balloon bursting
          this.noise(0.05, 0.45 * vol, 2000, 'highpass', 0, out, 0.6); this.tone(110, 0.12, 'sine', 0.2 * vol, 60, 0, out);
          break;
        case 'squeak': // rubber knotting itself round something
          for (let i = 0; i < 3; i++) this.wobble(O('triangle', rand(600, 900), rand(900, 1300), 0.08, 0.03 * vol, i * 0.07, out), 40, 80, 0.1);
          break;
        case 'note': // the note bursts into a little chord
          { const n = pick([523.3, 587.3, 659.3, 784]); for (const [m, d] of [[1, 0], [1.26, 0.03], [1.5, 0.06]]) O('triangle', n * m, null, 0.35, 0.025 * vol, d, out); }
          for (let i = 0; i < 4; i++) this.noise(0.02, 0.08 * vol, rand(4000, 7000), 'highpass', i * 0.03, out, 0.8);
          break;
      }
    },
    hum(dur, vol, pos) { // the field's electric drone
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime, out = this.bus(pos, 0.3), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 100; o2.type = 'square'; o2.frequency.value = 150.5; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 2;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * vol, t + 0.2); g.gain.setValueAtTime(0.05 * vol, t + dur - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const tr = c.createOscillator(), tg = c.createGain(); tr.frequency.value = 13; tg.gain.value = 0.02 * vol; tr.connect(tg); tg.connect(g.gain);
      o.connect(f); o2.connect(f); f.connect(g); g.connect(out); for (const x of [o, o2, tr]) { x.start(t); x.stop(t + dur + 0.05); }
    },
    shatter(vol, pos) { // a frozen body breaking apart like glass
      if (!this.ctx) return; const out = this.bus(pos, 0.5);
      for (let i = 0; i < 16; i++) this.noise(rand(0.01, 0.04), rand(0.12, 0.3) * vol, rand(2500, 9000), 'bandpass', rand(0, 0.25), out, rand(1, 4));
      for (let i = 0; i < 6; i++) this.wosc('sine', rand(2000, 5200), null, rand(0.15, 0.4), 0.012 * vol, rand(0.02, 0.4), out);
      this.tone(110, 0.2, 'sine', 0.22 * vol, 60, 0, out);
    },
    zap(vol, pos) {
      if (!this.ctx) return; const out = this.bus(pos, 0.3);
      for (let i = 0; i < 3; i++) this.noise(0.02, 0.25 * vol, rand(3000, 7000), 'highpass', i * 0.025, out, 0.8);
      this.wosc('square', 2000, 700, 0.08, 0.02 * vol, 0, out);
    },
    grind(vol, pos) { // a saw blade biting through flesh and bone
      if (!this.ctx) return; const out = this.bus(pos, 0.3);
      this.noise(0.14, 0.3 * vol, 2200, 'bandpass', 0, out, 3, 1200); this.wosc('sawtooth', 320, 180, 0.12, 0.04 * vol, 0, this.dirty(out, 40, 0.5));
      this.splat(0.32 * vol, pos);
    },
    clang(vol, pos) { // the blade ringing off a wall
      if (!this.ctx) return; const out = this.bus(pos, 0.5);
      for (const [f, a] of [[1820, 1], [2650, 0.6], [3910, 0.35]]) this.wosc('sine', f * rand(0.97, 1.03), null, 0.45, 0.04 * a * vol, 0, out);
      this.noise(0.03, 0.35 * vol, 5000, 'highpass', 0, out, 0.8);
    },
    shing(vol, pos) {
      if (!this.ctx) return; const out = this.bus(pos, 0.4);
      this.noise(0.12, 0.2 * vol, 3000, 'bandpass', 0, out, 2, 8000); this.wosc('sine', 3100, 2800, 0.25, 0.02 * vol, 0, out); this.splat(0.2 * vol, pos);
    },
    wonderReveal(pos) { // the box gives you a wonder weapon: a choir swell and a bright chime
      if (!this.ctx) return; const out = this.bus(pos, 0.7);
      for (const [f, d] of [[220, 0], [261.6, 0.05], [329.6, 0.1], [440, 0.15], [523.3, 0.22], [659.3, 0.3]]) this.wosc('triangle', f, null, 2.2, 0.03, d, out);
      for (const [f, d] of [[1760, 0.35], [2093, 0.5], [2637, 0.65]]) this.wosc('sine', f, null, 1.2, 0.02, d, out);
      this.noise(1.2, 0.06, 4000, 'bandpass', 0, out, 1.5, 9000);
    },
  });
})(window.SS);
