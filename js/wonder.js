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
  };
  const COLORS = { tube: 0xff4a8a, orb: 0x7affd4, chain: 0x8fd0ff, thorn: 0x9dff5a, ray: 0x6aff4a, petal: 0xff8fc8, saw: 0xffb070, field: 0x6ab8ff, skull: 0xff6a1a, frost: 0x9fe8ff, wave: 0xe8dcb8, steam: 0xe8f4ee, balloon: 0xff5aa8, note: 0xffd040 };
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

  class Wonder {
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
      else this.spawn(kind, mz, dir, true);
      this.muzzle(mz, dir, COLORS[kind]);
      if (g.net) g.net.send({ t: 'wf', by: g.myId, k: kind, m: arr(mz), d: arr(dir), x });
    }
    remote(m) { // another player's shot: same visuals, no damage
      const mz = vec(m.m), dir = vec(m.d), kind = m.k;
      SS.Audio.shot('w_' + kind, this.vol(mz), { x: mz.x, y: mz.y, z: mz.z });
      if (kind === 'chain' && m.x) { const pts = m.x.map(vec); for (let i = 1; i < pts.length; i++) { this.bolt(pts[i - 1], pts[i], COLORS.chain); this.zapFx(pts[i]); } }
      else if (kind === 'ray' && m.x) this.beam(mz, vec(m.x), COLORS.ray);
      else if (kind === 'wave' || kind === 'steam') this.wave(mz, dir, false, kind);
      else if (kind === 'petal') for (let i = -2; i <= 2; i++) this.spawn('petal', mz, dir.clone().applyAxisAngle(UP, i * 0.1), false, i);
      else if (KIND[kind]) { const p = this.spawn(kind, mz, dir, false); if (p) p.by = m.by; }
      this.muzzle(mz, dir, COLORS[kind] || 0xffffff);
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
    chain(origin, fwd, mz, mine) { // Detention Coil: a bolt that jumps from zombie to zombie
      const g = this.g, pts = [mz.clone()], { z: first, wall } = this.firstTarget(origin, fwd, 32);
      if (!first) { pts.push(wall.point.clone()); this.bolt(mz, wall.point, COLORS.chain); this.zapFx(wall.point); return pts; }
      const seen = new Set(); let cur = first, from = mz.clone(), dmg = 320 * this.mul();
      for (let n = 0; cur && n < 6; n++) {
        seen.add(cur); const c = this.center(cur);
        this.bolt(from, c, COLORS.chain); this.zapFx(c); pts.push(c.clone());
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

    // ---- projectiles ----
    spawn(kind, from, dir, mine, idx = 0) {
      const C = KIND[kind]; if (!C) return null;
      const mesh = this.makeMesh(kind); mesh.position.copy(from); this.g.scene.add(mesh);
      const p = { kind, C, mesh, pos: from.clone(), vel: dir.clone().normalize().multiplyScalar(C.speed * (kind === 'petal' ? rand(0.95, 1.05) : 1)), t: 0, mine, pierce: C.pierce || 1, bounce: C.bounce || 0, hit: new Set(), idx };
      this.proj.push(p); return p;
    }
    makeMesh(kind) {
      const P = pgeo(), W = P.W, g = new THREE.Group();
      switch (kind) {
        case 'tube': { const c = NEONS[this.nT = ((this.nT || 0) + 1) % NEONS.length], t = new THREE.Mesh(SS.geo('wTubeS', () => new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8).rotateX(PI / 2)), neonMat(c)); g.add(t, halo(c, 0.7, 0.7)); g.userData.col = c; break; }
        case 'orb': g.add(new THREE.Mesh(P.orb, P.orbMat), new THREE.Mesh(P.orbIn, P.orbAdd), halo(KIND.orb.color, 0.9, 0.7)); break;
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
      const g = this.g, C = p.C; p.t += dt;
      if (C.home && p.t > 0.1) { // homing turns harder the closer it gets
        const z = this.target(p);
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
      const m = p.mesh, G = this.glow, pos = p.pos; m.position.copy(pos);
      switch (p.kind) {
        case 'tube': m.lookAt(pos.clone().add(p.vel)); m.rotateX(p.t * 14); if (Math.random() < 0.6) G.emit(pos, rndDir().multiplyScalar(0.3), 0.3, 0.14, m.userData.col); break;
        case 'orb':
          m.children[1].scale.setScalar(1 + Math.sin(p.t * 20) * 0.15);
          for (let i = 0; i < 2; i++) G.emit(pos.clone().add(rndDir().multiplyScalar(0.06)), rndDir().multiplyScalar(0.3), rand(0.35, 0.6), rand(0.18, 0.3), i ? 0xb8fff0 : 0x3affc0, { drag: 1 });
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
      const C = p.C, mul = this.mul(), g = this.g;
      switch (p.kind) {
        case 'tube': if (p.mine) this.hit(z, C.dmg * mul, pt, dir, 'burn', null, 2); this.plant(new V3(z.pos.x, 0, z.pos.z), p); return 'stop';
        case 'orb': case 'frost': this.blast(p.kind, pt, p.mine); return 'stop';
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
      const g = this.g, pt = w.point, n = w.normal || UP;
      switch (p.kind) {
        case 'tube': { const q = pt.clone().addScaledVector(n, 0.3); q.y = 0; this.plant(q, p); return 'stop'; }
        case 'orb': case 'skull': case 'frost': this.blast(p.kind, pt.clone().addScaledVector(n, 0.15), p.mine); return 'stop';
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
      if (p.kind === 'tube') { this.plant(new V3(p.pos.x, 0, p.pos.z), p); return; }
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
      this.ring(pos, hex, R);
      if (kind === 'thorn') this.roots(pos, R, 16);
      this.flash(pos.clone().add(new V3(0, 0.5, 0)), hex, B.light, 0.16);
      SS.Audio.wBoom(kind, this.vol(pos), { x: pos.x, y: pos.y, z: pos.z });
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
      this.tubeStep(dt);
      this.fx = this.fx.filter((e) => e.update(dt) !== false);
      for (const z of g.zombies) {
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
        if (w.burn > 0) {
          w.burn -= dt;
          for (let i = 0; i < 2; i++) this.glow.emit(new V3(z.pos.x + rand(-0.22, 0.22) * s, rand(0.15, 1.7) * s, z.pos.z + rand(-0.22, 0.22) * s), new V3(rand(-0.2, 0.2), rand(0.8, 1.7), rand(-0.2, 0.2)), rand(0.3, 0.55), rand(0.16, 0.3) * s, pick([0xff8a1a, 0xffc040, 0xff4a10]), { drag: 1 });
        }
        if (w.shock > 0) { w.shock -= dt; if (Math.random() < 0.5) this.glow.emit(new V3(z.pos.x + rand(-0.25, 0.25) * s, rand(0.3, 1.8) * s, z.pos.z + rand(-0.25, 0.25) * s), rndDir().multiplyScalar(2), 0.12, rand(0.06, 0.14), pick([0x8fd0ff, 0xffffff])); }
        if (w.steam > 0) { w.steam -= dt; if (Math.random() < 0.5) this.glow.emit(new V3(z.pos.x + rand(-0.25, 0.25) * s, rand(0.4, 1.8) * s, z.pos.z + rand(-0.25, 0.25) * s), new V3(rand(-0.2, 0.2), rand(0.5, 1.1), rand(-0.2, 0.2)), rand(0.5, 0.8), rand(0.1, 0.18), 0xe8f4ee, { drag: 1, s1: 0.35, a: 0.3 }); } // still steaming
        if (w.slow > 0) w.slow -= dt;
        if (w.freeze > 0) {
          w.freeze -= dt;
          if (z.ice) { z.ice.material = w.freeze < 0.6 ? pgeo().iceThaw : pgeo().iceMat; if (Math.random() < 0.15) this.glow.emit(new V3(z.pos.x + rand(-0.3, 0.3) * s, rand(0.2, 1.8) * s, z.pos.z + rand(-0.3, 0.3) * s), new V3(0, rand(-0.3, 0.1), 0), 0.8, 0.06, 0xe8fbff); }
          if (w.freeze <= 0 && z.ice) { this.iceShards(this.center(z), 12, 2); z.root.remove(z.ice); z.ice = null; } // thawed: the shell cracks off
        }
        if (w.burn <= 0 && w.shock <= 0 && w.slow <= 0 && !(w.freeze > 0) && !(w.lift > 0) && !(w.dance > 0) && !(w.steam > 0)) z.wfx = null;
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
      if (!this.ctx) return;
      const out = this.bus(pan, 0.45), O = (...a) => this.wosc(...a);
      switch (kind) {
        case 'tube': // the torch coughs, and a tube rings out of it
          this.noise(0.22, 0.22 * vol, 900, 'bandpass', 0, out, 1, 2600); this.tone(150, 0.16, 'sine', 0.26 * vol, 70, 0, out); O('sine', 1480, 2217, 0.3, 0.05 * vol, 0.02, out); O('triangle', 2960, 3300, 0.22, 0.02 * vol, 0.03, out);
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
    wBoom(kind, vol, pos) {
      if (!this.ctx) return;
      const out = this.bus(pos, 0.6), O = (...a) => this.wosc(...a);
      switch (kind) {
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
