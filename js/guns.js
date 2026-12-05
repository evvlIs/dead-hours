// DEAD HOURS — detailed procedural guns (used in hands, first-person view, loot and teammates)
// Barrel points along +z, the grip/hand is at the origin. userData holds attach points:
//   muzzle (Object3D), eject (Object3D), sight (eye point for aiming), fore (support hand), mag (magazine)
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI;
  let M = null;
  function mats() {
    if (M) return M;
    const tex = (draw) => { const t = SS.tex(128, 128, draw); t.anisotropy = 4; return t; };
    const noise = (x, s, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
    const brushed = tex((x, s) => { x.fillStyle = '#808080'; x.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},0.05)`; x.fillRect(0, Math.random() * s, s, 1); } noise(x, s, 400, 0.12); });
    const stipple = tex((x, s) => { x.fillStyle = '#808080'; x.fillRect(0, 0, s, s); noise(x, s, 2600, 0.35); });
    const grain = tex((x, s) => {
      x.fillStyle = '#7a4a26'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${Math.random() < 0.6 ? '40,20,8' : '150,100,60'},${0.15 + Math.random() * 0.3})`; x.lineWidth = 0.5 + Math.random() * 1.5; x.beginPath(); const y = Math.random() * s; x.moveTo(0, y); x.bezierCurveTo(s * 0.3, y + Math.random() * 10 - 5, s * 0.6, y + Math.random() * 10 - 5, s, y + Math.random() * 6 - 3); x.stroke(); }
    });
    const std = (color, map, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, map: map || null, roughness: rough, metalness: metal }, extra || {}));
    M = {
      steel: std(0x34363b, brushed, 0.32, 0.85),
      park: std(0x3d3e39, stipple, 0.62, 0.55),
      poly: std(0x1d1e20, stipple, 0.78, 0.05),
      polyTan: std(0x6b5a40, stipple, 0.78, 0.05),
      wood: std(0xb07a4a, grain, 0.55, 0.0),
      rubber: std(0x0f0f10, null, 0.95, 0.0),
      black: std(0x050505, null, 0.9, 0.2),
      brass: std(0xb08d3c, null, 0.3, 0.9),
      shellRed: std(0x8a1a14, null, 0.5, 0.1),
      glass: std(0x10202a, null, 0.05, 0.9, { emissive: 0x020608 }),
      lens: std(0x6a9ab8, null, 0.05, 0.5, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), // scope glass you can see through
      dot: new THREE.MeshBasicMaterial({ color: 0xff2020 }),
      tritium: new THREE.MeshBasicMaterial({ color: 0x9cff7a }),
    };
    return M;
  }
  SS.gunMats = mats;

  // Small builder for one gun
  function kit(g) {
    const geo = SS.geo, m = mats();
    const add = (mesh, x, y, z, rx = 0, ry = 0, rz = 0) => { mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = true; g.add(mesh); return mesh; };
    return {
      m,
      box: (w, h, d, x, y, z, mat, rx, ry, rz) => add(new THREE.Mesh(geo(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat), x, y, z, rx, ry, rz),
      // cylinder along z
      cyl: (r, len, x, y, z, mat, seg = 16, r2 = r) => add(new THREE.Mesh(geo(`c${r}_${r2}_${len}_${seg}`, () => new THREE.CylinderGeometry(r2, r, len, seg).rotateX(PI / 2)), mat), x, y, z),
      // cylinder along y
      cylY: (r, len, x, y, z, mat, seg = 12) => add(new THREE.Mesh(geo(`cy${r}_${len}_${seg}`, () => new THREE.CylinderGeometry(r, r, len, seg)), mat), x, y, z),
      // cylinder along x
      cylX: (r, len, x, y, z, mat, seg = 10) => add(new THREE.Mesh(geo(`cx${r}_${len}_${seg}`, () => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(PI / 2)), mat), x, y, z),
      sph: (r, x, y, z, mat) => add(new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 10, 8)), mat), x, y, z),
      // trigger guard loop under the frame (in the y/z plane)
      guard: (r, x, y, z) => add(new THREE.Mesh(geo(`t${r}`, () => new THREE.TorusGeometry(r, 0.0032, 6, 16, PI)), m.park), x, y, z, 0, PI / 2, PI),
      // picatinny rail: base + teeth
      rail: (len, x, y, z, w = 0.022) => {
        add(new THREE.Mesh(geo(`b${w}_0.006_${len}`, () => new THREE.BoxGeometry(w, 0.006, len)), m.park), x, y, z);
        const n = Math.floor(len / 0.01);
        for (let i = 0; i < n; i++) add(new THREE.Mesh(geo(`b${w + 0.002}_0.004_0.005`, () => new THREE.BoxGeometry(w + 0.002, 0.004, 0.005)), m.park), x, y + 0.005, z - len / 2 + 0.005 + i * 0.01);
      },
      redDot: (x, y, z) => {
        add(new THREE.Mesh(geo('rdBase', () => new THREE.BoxGeometry(0.026, 0.012, 0.05)), m.park), x, y + 0.006, z);
        add(new THREE.Mesh(geo('rdTube', () => new THREE.CylinderGeometry(0.017, 0.017, 0.05, 18, 1, true).rotateX(PI / 2)), m.poly), x, y + 0.03, z);
        add(new THREE.Mesh(geo('rdRing', () => new THREE.TorusGeometry(0.017, 0.003, 6, 18)), m.poly), x, y + 0.03, z + 0.025);
        add(new THREE.Mesh(geo('rdRing', () => new THREE.TorusGeometry(0.017, 0.003, 6, 18)), m.poly), x, y + 0.03, z - 0.025);
        const lens = add(new THREE.Mesh(geo('rdLens', () => new THREE.CircleGeometry(0.0155, 18)), new THREE.MeshStandardMaterial({ color: 0x9ab8d0, metalness: 0.6, roughness: 0.05, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })), x, y + 0.03, z + 0.01);
        add(new THREE.Mesh(geo('rdDot', () => new THREE.CircleGeometry(0.0016, 8)), m.dot), x, y + 0.03, z + 0.009, 0, PI, 0);
        add(new THREE.Mesh(geo('rdKnob', () => new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10).rotateZ(PI / 2)), m.poly), x + 0.02, y + 0.03, z);
        return lens;
      },
      scope: (x, y, z) => {
        g.userData.scope = true; // marks a scoped gun (keeps the crosshair as reticle)
        for (const dz of [-0.035, 0.035]) add(new THREE.Mesh(geo('scRing', () => new THREE.BoxGeometry(0.03, 0.03, 0.012)), m.park), x, y + 0.012, z + dz);
        add(new THREE.Mesh(geo('scTubeO', () => new THREE.CylinderGeometry(0.013, 0.013, 0.16, 18, 1, true).rotateX(PI / 2)), m.steel), x, y + 0.032, z);
        add(new THREE.Mesh(geo('scObjO', () => new THREE.CylinderGeometry(0.021, 0.014, 0.05, 18, 1, true).rotateX(PI / 2)), m.steel), x, y + 0.032, z + 0.1);
        add(new THREE.Mesh(geo('scEyeO', () => new THREE.CylinderGeometry(0.014, 0.018, 0.04, 18, 1, true).rotateX(PI / 2)), m.steel), x, y + 0.032, z - 0.095);
        add(new THREE.Mesh(geo('scLensF', () => new THREE.CircleGeometry(0.019, 18)), m.lens), x, y + 0.032, z + 0.126);
        add(new THREE.Mesh(geo('scLensB', () => new THREE.CircleGeometry(0.016, 18)), m.lens), x, y + 0.032, z - 0.116, 0, PI, 0);
        add(new THREE.Mesh(geo('scTur', () => new THREE.CylinderGeometry(0.008, 0.008, 0.016, 12)), m.steel), x, y + 0.05, z);
        add(new THREE.Mesh(geo('scTurS', () => new THREE.CylinderGeometry(0.008, 0.008, 0.016, 12).rotateZ(PI / 2)), m.steel), x + 0.018, y + 0.032, z);
      },
      point: (name, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); g.userData[name] = o; return o; },
    };
  }

  SS.gunKit = kit;

  // ================= Rarity finishes: every tier looks its worth =================
  // Rusty: pitted orange rust and worn wood · Sturdy: clean steel, a green inlay · Tuned: blued steel and carbon fibre, a blue inlay
  // Wicked: black obsidian steel with purple filigree that glows · Bloodforged: blackened steel engraved with gold scrollwork,
  // a carved bone grip, veins of molten red that pulse, a gilded spiked muzzle brake, spikes along the top and a little skull charm
  const FIN = {};
  const ftex = (draw, n = 256) => { const t = SS.tex(n, n, draw); t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const scroll = (x, s, col, w, n) => { // curling engraved scrollwork
    x.strokeStyle = col; x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      let px = Math.random() * s, py = Math.random() * s, a = Math.random() * 6.28, r = 6 + Math.random() * 14; x.lineWidth = w * (0.6 + Math.random() * 0.8); x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 40; k++) { a += 0.22 + k * 0.004; r *= 0.975; px += Math.cos(a) * r * 0.25; py += Math.sin(a) * r * 0.25; x.lineTo(px, py); }
      x.stroke();
      for (let k = 0; k < 3; k++) { const lx = px + (Math.random() - 0.5) * 20, ly = py + (Math.random() - 0.5) * 20; x.beginPath(); x.ellipse(lx, ly, 4, 1.6, Math.random() * 3, 0, 6.3); x.stroke(); } // little leaves
    }
  };
  function finish(rar) {
    if (FIN[rar]) return FIN[rar];
    const m = mats(), std = (color, map, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, map: map || null, roughness: rough, metalness: metal }, extra || {}));
    let F = null;
    if (rar === 0) {
      const rust = ftex((x, s) => {
        x.fillStyle = '#5a5654'; x.fillRect(0, 0, s, s);
        for (let i = 0; i < 70; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const px = Math.random() * s, py = Math.random() * s, r = 6 + Math.random() * 30; x.save(); x.translate(px, py); x.scale(r, r * (0.5 + Math.random())); g.addColorStop(0, `rgba(${140 + Math.random() * 40 | 0},${60 + Math.random() * 30 | 0},20,0.85)`); g.addColorStop(1, 'rgba(120,50,20,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); }
        for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,18,8' : '200,110,50'},${Math.random() * 0.5})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } // pitting
      });
      F = { steel: std(0xffffff, rust, 0.8, 0.45), park: std(0xd8c8b8, rust, 0.85, 0.35), wood: std(0x8a6a4a, m.wood.map, 0.8, 0) };
    } else if (rar === 1) F = {};
    else if (rar === 2) {
      const carbon = ftex((x, s) => { x.fillStyle = '#121418'; x.fillRect(0, 0, s, s); const c = 16; for (let yy = 0; yy < s; yy += c) for (let xx = 0; xx < s; xx += c) { const g = x.createLinearGradient(xx, yy, xx + c, yy + c); const o = ((xx + yy) / c) % 2; g.addColorStop(0, o ? '#2a2e36' : '#0c0e12'); g.addColorStop(1, o ? '#0c0e12' : '#2a2e36'); x.fillStyle = g; x.fillRect(xx + 1, yy + 1, c - 2, c - 2); } }, 128);
      carbon.repeat.set(3, 3);
      F = { steel: std(0x2a3a52, m.steel.map, 0.22, 0.9), park: std(0x1e2836, m.park.map, 0.4, 0.75), poly: std(0xffffff, carbon, 0.35, 0.3), polyTan: std(0xffffff, carbon, 0.35, 0.3) };
    } else if (rar === 3) {
      const fil = ftex((x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); scroll(x, s, '#c070ff', 1.6, 22); });
      const obs = ftex((x, s) => { x.fillStyle = '#16121c'; x.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '90,60,130' : '0,0,0'},${Math.random() * 0.25})`; x.fillRect(Math.random() * s, Math.random() * s, 2, 2); } scroll(x, s, 'rgba(200,140,255,0.35)', 1.4, 22); });
      const glow = { emissive: 0xa04aff, emissiveIntensity: 0.9, emissiveMap: fil };
      F = { steel: std(0xffffff, obs, 0.3, 0.5, glow), park: std(0x3a2a48, obs, 0.35, 0.45, glow), poly: std(0x1a1420, m.poly.map, 0.6, 0.2), polyTan: std(0x1a1420, m.poly.map, 0.6, 0.2), wood: std(0x3a1a3a, m.wood.map, 0.5, 0.1),
        core: new THREE.MeshBasicMaterial({ color: 0xd08aff }), aura: 0xa04aff };
    } else {
      const veins = ftex((x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.lineCap = 'round'; for (let i = 0; i < 30; i++) { let px = Math.random() * s, py = Math.random() * s, a = Math.random() * 6.28; x.strokeStyle = `rgba(255,${60 + Math.random() * 80 | 0},20,1)`; for (let k = 0; k < 9; k++) { x.lineWidth = 2.6 * (1 - k / 9) + 0.5; x.beginPath(); x.moveTo(px, py); a += (Math.random() - 0.5) * 1.6; px += Math.cos(a) * 12; py += Math.sin(a) * 12; x.lineTo(px, py); x.stroke(); } } });
      const black = ftex((x, s) => { x.fillStyle = '#100c0c'; x.fillRect(0, 0, s, s); for (let i = 0; i < 1200; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '60,40,30' : '0,0,0'},${Math.random() * 0.3})`; x.fillRect(Math.random() * s, Math.random() * s, 2, 2); } scroll(x, s, '#d8a840', 2.2, 18); scroll(x, s, '#8a6420', 1, 14); }); // gold scrollwork on blackened steel
      const bone = ftex((x, s) => { x.fillStyle = '#d8ccb0'; x.fillRect(0, 0, s, s); for (let i = 0; i < 50; i++) { x.strokeStyle = `rgba(120,96,64,${0.2 + Math.random() * 0.3})`; x.lineWidth = 1; x.beginPath(); const y = Math.random() * s; x.moveTo(0, y); x.bezierCurveTo(s * 0.3, y + 6, s * 0.6, y - 6, s, y); x.stroke(); } scroll(x, s, 'rgba(70,40,20,0.75)', 2, 10); });
      const pulse = { emissive: 0xff3a10, emissiveIntensity: 1.2, emissiveMap: veins };
      F = { steel: std(0xffffff, black, 0.35, 0.45, pulse), park: std(0xe8b850, null, 0.3, 0.55, { emissive: 0x3a2400, emissiveIntensity: 0.6 }), poly: std(0xcdbf9c, bone, 0.55, 0.05), polyTan: std(0xcdbf9c, bone, 0.55, 0.05), wood: std(0xd8c8a4, bone, 0.5, 0.05), // aged carved bone
        gold: std(0xf0c050, null, 0.28, 0.6, { emissive: 0x4a2c00, emissiveIntensity: 0.7 }), core: new THREE.MeshBasicMaterial({ color: 0xff5a1a }), bone: std(0xe8dcc0, null, 0.6, 0), aura: 0xff3a10, pulse: true };
    }
    return (FIN[rar] = F);
  }
  function dressGun(g, type, rar, A, skinned) { // skinned: a weapon skin (js/skins.js) paints the gun instead of the rarity finish
    const m = mats(), F = finish(rar), swap = { [m.steel.uuid]: F.steel, [m.park.uuid]: F.park, [m.poly.uuid]: F.poly, [m.polyTan.uuid]: F.polyTan, [m.wood.uuid]: F.wood };
    const meshes = []; g.traverse((o) => { if (o.isMesh) meshes.push(o); });
    if (!skinned) for (const o of meshes) { const n = swap[o.material.uuid]; if (n) o.material = n; }
    if (rar === 0) return;
    const col = SS.RARITY[rar].color;
    const acc = rar >= 3 ? new THREE.MeshBasicMaterial({ color: col }) : new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.5 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); g.add(me); return me; };
    for (const s of [-1, 1]) add(SS.geo(`acc${A.accentLen}`, () => new THREE.BoxGeometry(0.003, 0.006, A.accentLen)), acc, s * 0.0245, A.accentY, A.accentZ);
    if (rar < 3) return;
    const mz = g.userData.muzzle ? g.userData.muzzle.position : new V3(0, A.accentY, A.accentZ + A.accentLen);
    // a glowing ring of runes round the barrel just behind the muzzle
    add(SS.geo('runeRing', () => new THREE.TorusGeometry(0.016, 0.0024, 6, 20)), F.core, mz.x, mz.y, mz.z - 0.03);
    if (skinned) { g.userData.aura = F.aura; return; } // the skin brings its own charm; the rarity still shows in the strips and the ring
    if (rar === 3) { // Wicked: a barbed crown on the muzzle
      for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; add(SS.geo('wBarb', () => new THREE.ConeGeometry(0.0035, 0.022, 5)), F.steel, mz.x + Math.cos(a) * 0.014, mz.y + Math.sin(a) * 0.014, mz.z + 0.006, PI / 2 - 0.35 * Math.sin(a), 0, -0.35 * Math.cos(a)); }
    } else { // Bloodforged: a gilded spiked muzzle brake, spikes down the top, a little skull charm, and veins that pulse like a heartbeat
      const brake = add(SS.geo('bfBrake', () => new THREE.CylinderGeometry(0.017, 0.015, 0.04, 8).rotateX(PI / 2)), F.gold, mz.x, mz.y, mz.z + 0.012);
      for (let i = 0; i < 3; i++) add(SS.geo('bfSlot', () => new THREE.BoxGeometry(0.036, 0.004, 0.006)), m.black, mz.x, mz.y, mz.z + 0.0 + i * 0.011);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; add(SS.geo('bfSpike', () => new THREE.ConeGeometry(0.004, 0.03, 5)), F.gold, mz.x + Math.cos(a) * 0.017, mz.y + Math.sin(a) * 0.017, mz.z + 0.034, PI / 2, 0, 0); }
      const n = Math.max(3, Math.round(A.accentLen / 0.04));
      for (let i = 0; i < n; i++) add(SS.geo('bfTop', () => new THREE.ConeGeometry(0.0045, 0.018, 4)), F.gold, 0, A.accentY + 0.02, A.accentZ - A.accentLen / 2 + (i + 0.5) * A.accentLen / n, -0.5);
      const charm = new THREE.Group(); charm.position.set(-0.03, A.accentY - 0.03, A.accentZ - A.accentLen / 2); g.add(charm);
      for (let i = 0; i < 3; i++) add(SS.geo('bfLink', () => new THREE.TorusGeometry(0.004, 0.0012, 4, 8)), F.gold, charm.position.x, charm.position.y - i * 0.007, charm.position.z, 0, i % 2 ? PI / 2 : 0, 0);
      const sk = add(SS.geo('bfSkull', () => new THREE.SphereGeometry(0.008, 8, 6).scale(1, 1.1, 1)), F.bone, charm.position.x, charm.position.y - 0.027, charm.position.z);
      for (const s of [-1, 1]) add(SS.geo('bfEye', () => new THREE.SphereGeometry(0.0022, 5, 4)), F.core, charm.position.x + s * 0.003, charm.position.y - 0.026, charm.position.z + 0.007);
      if (!F.beat) { F.beat = true; brake.onBeforeRender = () => { const t = performance.now() * 0.001, b = Math.pow(Math.max(0, Math.sin(t * 4.2)), 8) + Math.pow(Math.max(0, Math.sin(t * 4.2 - 0.7)), 10) * 0.6; F.steel.emissiveIntensity = 0.7 + b * 1.4; F.core.color.setRGB(1, 0.3 + b * 0.4, 0.1 + b * 0.2); }; F.beatMesh = brake; }
      else brake.onBeforeRender = F.beatMesh.onBeforeRender;
    }
    g.userData.aura = F.aura; // loot and the Mystery Box can glow in the gun's colour
  }

  // skin: a weapon skin id (js/skins.js) or null; ctx: where the gun is shown ('vm' first person, 'world', 'menu')
  SS.buildGun = function (type, rar = 0, skin = null, ctx = 'world') {
    if (SS.WEAPONS[type] && SS.WEAPONS[type].wonder && SS.buildWonder) return SS.buildWonder(type); // js/wonder.js
    if (SS.WEAPONS[type] && SS.WEAPONS[type].melee && SS.buildMelee) { const me = SS.buildMelee(type); if (skin && SS.Skins) SS.Skins.apply(me, skin, ctx); return me; } // js/melee.js
    const g = new THREE.Group();
    const k = kit(g), m = k.m;
    const { box, cyl, cylY, cylX, sph, guard, rail } = k;
    const optic = rar >= 2; // Tuned and better come with a red dot / scope
    let sight = [0, 0.08, 0], fore = [0, -0.04, 0], mag = [0, -0.08, 0], accentLen = 0.15, accentY = 0.05, accentZ = 0.05;
    switch (type) {
      case 'pistol': {
        box(0.03, 0.105, 0.048, 0, -0.035, -0.012, m.poly, 0.2);                          // grip
        box(0.032, 0.07, 0.04, 0, -0.03, -0.006, m.poly, 0.2);   // grip panels
        for (let i = 0; i < 4; i++) box(0.033, 0.004, 0.035, 0, -0.06 + i * 0.018, -0.004 + i * 0.0035, m.black, 0.2); // finger grooves texture
        box(0.028, 0.028, 0.15, 0, 0.024, 0.055, m.poly);                                  // frame
        box(0.031, 0.033, 0.19, 0, 0.055, 0.058, m.steel);                                 // slide
        for (let i = 0; i < 7; i++) box(0.0325, 0.026, 0.0025, 0, 0.055, -0.028 + i * 0.006, m.black); // rear serrations
        box(0.002, 0.012, 0.034, 0.0158, 0.062, 0.085, m.black);                           // ejection port
        box(0.0025, 0.01, 0.028, 0.0158, 0.06, 0.086, m.brass);                            // barrel hood visible in port
        cyl(0.0075, 0.012, 0, 0.055, 0.152, m.steel);
        cyl(0.0045, 0.013, 0, 0.055, 0.153, m.black, 10);                                  // bore
        box(0.004, 0.008, 0.007, 0, 0.076, 0.14, m.park); sph(0.0016, 0, 0.078, 0.1438, m.tritium); // front sight + dot
        box(0.008, 0.008, 0.008, -0.0075, 0.076, -0.022, m.park); box(0.008, 0.008, 0.008, 0.0075, 0.076, -0.022, m.park); // rear sight notch
        box(0.006, 0.012, 0.008, 0, 0.064, -0.042, m.steel, -0.4);                          // hammer
        guard(0.017, 0, 0.004, 0.038); box(0.004, 0.017, 0.004, 0, 0.004, 0.034, m.park, 0.3); // trigger guard + trigger
        box(0.034, 0.009, 0.052, 0, -0.091, -0.024, m.park, 0.2);                           // magazine baseplate
        box(0.003, 0.008, 0.012, 0.016, 0.027, 0.02, m.park);                               // slide stop
        rail(0.04, 0, 0.006, 0.11, 0.018);
        sight = [0, 0.079, -0.02]; fore = [-0.01, -0.05, -0.005]; mag = [0, -0.09, -0.02];
        k.point('muzzle', 0, 0.055, 0.162); k.point('eject', 0.02, 0.064, 0.085);
        accentLen = 0.12; accentY = 0.055; accentZ = 0.06;
        break;
      }
      case 'revolver': {
        box(0.03, 0.1, 0.042, 0, -0.036, -0.04, m.wood, 0.38);                             // wood grip
        box(0.031, 0.075, 0.02, 0, -0.03, -0.03, m.steel, 0.38);                           // grip frame strap
        box(0.03, 0.046, 0.09, 0, 0.046, 0.006, m.steel);                                  // frame
        cyl(0.023, 0.046, 0, 0.05, 0.022, m.steel, 18);                                    // cylinder
        for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; cyl(0.0048, 0.047, Math.cos(a) * 0.013, 0.05 + Math.sin(a) * 0.013, 0.022, m.black, 8); } // chambers
        for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + PI / 6; box(0.004, 0.004, 0.03, Math.cos(a) * 0.022, 0.05 + Math.sin(a) * 0.022, 0.022, m.park, 0, 0, a); } // flutes
        cyl(0.0105, 0.16, 0, 0.063, 0.125, m.steel, 16);                                   // barrel
        box(0.013, 0.014, 0.15, 0, 0.051, 0.122, m.steel);                                 // full under-lug
        box(0.0065, 0.004, 0.16, 0, 0.0745, 0.125, m.park);                                // top rib
        cyl(0.0055, 0.162, 0, 0.063, 0.126, m.black, 10);                                  // bore
        box(0.003, 0.013, 0.014, 0, 0.083, 0.195, m.park); sph(0.0015, 0, 0.088, 0.1885, m.dot); // front blade + insert
        box(0.008, 0.022, 0.013, 0, 0.078, -0.042, m.steel, -0.55);                        // hammer
        box(0.004, 0.004, 0.012, 0, 0.09, -0.05, m.park, -0.55);                           // hammer spur
        guard(0.017, 0, 0.012, 0.01); box(0.004, 0.018, 0.004, 0, 0.012, 0.006, m.park, 0.3);
        cylX(0.003, 0.034, 0, 0.044, -0.012, m.park);                                      // cylinder release
        sight = [0, 0.083, -0.03]; fore = [-0.01, -0.05, -0.02]; mag = [0, 0.05, 0.022];
        k.point('muzzle', 0, 0.063, 0.208); k.point('eject', 0.02, 0.05, 0.02);
        accentLen = 0.14; accentY = 0.052; accentZ = 0.12;
        break;
      }
      case 'smg': {
        box(0.044, 0.058, 0.26, 0, 0.045, 0.06, m.steel);                                  // receiver
        box(0.046, 0.012, 0.24, 0, 0.012, 0.06, m.park);                                   // lower seam
        box(0.05, 0.048, 0.12, 0, 0.035, 0.215, m.poly);                                   // handguard
        for (let i = 0; i < 5; i++) box(0.051, 0.003, 0.1, 0, 0.018 + i * 0.008, 0.215, m.black); // grip grooves
        cyl(0.0085, 0.06, 0, 0.052, 0.3, m.steel); cyl(0.013, 0.035, 0, 0.052, 0.335, m.park); // barrel + muzzle device
        for (let i = 0; i < 4; i++) box(0.0135 * 2.05, 0.002, 0.018, 0, 0.052, 0.335, m.black, 0, 0, (i * PI) / 4); // device slots
        cyl(0.0055, 0.036, 0, 0.052, 0.336, m.black, 10);
        box(0.026, 0.07, 0.036, 0, -0.03, 0.135, m.park, 0.08);                            // magazine (curved in 2 parts)
        box(0.026, 0.06, 0.036, 0, -0.088, 0.145, m.park, 0.25);
        box(0.03, 0.008, 0.04, 0, -0.12, 0.153, m.poly, 0.25);
        box(0.032, 0.025, 0.05, 0, 0.003, 0.135, m.steel);                                 // magwell
        box(0.032, 0.095, 0.045, 0, -0.03, -0.012, m.poly, 0.28);                          // pistol grip
        guard(0.018, 0, 0.004, 0.045); box(0.004, 0.017, 0.004, 0, 0.004, 0.04, m.park, 0.3);
        for (const s of [-1, 1]) box(0.004, 0.004, 0.18, s * 0.02, 0.05, -0.155, m.steel); // folding wire stock
        box(0.05, 0.06, 0.012, 0, 0.03, -0.245, m.rubber);
        cylY(0.009, 0.014, 0, 0.088, -0.045, m.park); box(0.016, 0.012, 0.012, 0, 0.08, -0.045, m.park); // drum rear sight
        box(0.003, 0.014, 0.004, 0, 0.087, 0.265, m.park);                          // front post
        const hood = new THREE.Mesh(SS.geo('hood', () => new THREE.TorusGeometry(0.011, 0.002, 6, 14, PI)), m.park); hood.position.set(0, 0.083, 0.265); g.add(hood);
        cylX(0.004, 0.03, -0.035, 0.065, 0.19, m.park); sph(0.006, -0.05, 0.065, 0.19, m.poly);  // charging handle
        box(0.002, 0.014, 0.04, 0.0225, 0.055, 0.07, m.black);                             // ejection port
        if (optic) { rail(0.1, 0, 0.078, 0.06); k.redDot(0, 0.082, 0.06); sight = [0, 0.112, 0.04]; }
        else sight = [0, 0.094, -0.045];
        fore = [0, 0.002, 0.22]; mag = [0, -0.06, 0.14];
        k.point('muzzle', 0, 0.052, 0.355); k.point('eject', 0.03, 0.06, 0.07);
        accentLen = 0.2; accentY = 0.05; accentZ = 0.06;
        break;
      }
      case 'shotgun': {
        box(0.042, 0.064, 0.2, 0, 0.047, 0.0, m.steel);                                    // receiver
        box(0.002, 0.024, 0.06, 0.0215, 0.058, 0.02, m.black);                             // ejection port
        box(0.024, 0.004, 0.07, 0, 0.0145, 0.03, m.black);                                 // loading port
        cyl(0.0115, 0.5, 0, 0.073, 0.33, m.steel, 18);                                     // barrel
        cyl(0.008, 0.502, 0, 0.073, 0.331, m.black, 10);                                   // bore
        box(0.006, 0.004, 0.5, 0, 0.087, 0.33, m.park);                                    // vent rib
        sph(0.0035, 0, 0.092, 0.575, m.brass);                                             // bead sight
        cyl(0.011, 0.42, 0, 0.046, 0.3, m.steel, 14);                                      // magazine tube
        cyl(0.014, 0.02, 0, 0.06, 0.5, m.park); box(0.012, 0.03, 0.02, 0, 0.06, 0.5, m.park); // barrel clamp
        box(0.046, 0.042, 0.15, 0, 0.044, 0.25, m.wood);                                   // pump
        for (let i = 0; i < 6; i++) box(0.047, 0.04, 0.004, 0, 0.044, 0.19 + i * 0.023, m.black); // pump ribs
        box(0.036, 0.052, 0.09, 0, 0.02, -0.08, m.wood, 0.3);                              // wrist
        box(0.04, 0.072, 0.2, 0, 0.022, -0.2, m.wood, -0.06);                              // stock
        box(0.042, 0.085, 0.018, 0, 0.012, -0.305, m.rubber, -0.06);                       // recoil pad
        guard(0.019, 0, 0.012, 0.03); box(0.004, 0.018, 0.004, 0, 0.011, 0.026, m.park, 0.3);
        for (let i = 0; i < 4; i++) { cyl(0.0095, 0.05, 0.026, 0.035 + (i % 2) * 0.0, -0.035 + i * 0.022, m.shellRed, 10).rotation.set(PI / 2, 0, 0); } // side saddle shells
        box(0.006, 0.05, 0.1, 0.0225, 0.045, -0.002, m.poly);
        sight = [0, 0.092, -0.02]; fore = [0, 0.01, 0.25]; mag = [0, 0.012, 0.03];
        k.point('muzzle', 0, 0.073, 0.585); k.point('eject', 0.03, 0.06, 0.02);
        accentLen = 0.16; accentY = 0.047; accentZ = 0.0;
        break;
      }
      case 'rifle': {
        box(0.038, 0.044, 0.2, 0, 0.068, 0.03, m.park);                                    // upper receiver
        box(0.034, 0.042, 0.13, 0, 0.025, 0.02, m.park);                                   // lower receiver
        box(0.032, 0.05, 0.05, 0, 0.004, 0.08, m.park);                                    // magwell
        box(0.002, 0.016, 0.05, 0.0195, 0.07, 0.05, m.black);                              // ejection port
        box(0.006, 0.01, 0.014, 0.022, 0.07, -0.02, m.park);                               // forward assist
        box(0.03, 0.008, 0.02, 0, 0.088, -0.075, m.park);                                  // charging handle
        rail(0.2, 0, 0.093, 0.03);
        cyl(0.024, 0.22, 0, 0.068, 0.24, m.poly, 8);                                       // octagonal handguard
        for (let i = 0; i < 6; i++) { box(0.0495, 0.006, 0.018, 0, 0.068, 0.17 + i * 0.03, m.black); } // vent slots
        rail(0.2, 0, 0.096, 0.24, 0.02);
        cyl(0.0085, 0.13, 0, 0.068, 0.415, m.steel);                                       // barrel
        cyl(0.0115, 0.045, 0, 0.068, 0.49, m.park, 6);                                     // flash hider
        cyl(0.005, 0.047, 0, 0.068, 0.491, m.black, 8);
        box(0.014, 0.034, 0.012, 0, 0.095, 0.37, m.park); box(0.004, 0.014, 0.004, 0, 0.12, 0.37, m.park); // front sight post
        box(0.026, 0.07, 0.036, 0, -0.035, 0.088, m.poly, 0.12);                           // curved magazine
        box(0.026, 0.06, 0.036, 0, -0.095, 0.105, m.poly, 0.32);
        box(0.029, 0.008, 0.04, 0, -0.127, 0.117, m.rubber, 0.32);
        box(0.03, 0.09, 0.042, 0, -0.03, -0.045, m.poly, 0.32);                            // pistol grip
        guard(0.018, 0, 0.006, 0.03); box(0.004, 0.017, 0.004, 0, 0.006, 0.026, m.park, 0.3);
        cyl(0.013, 0.15, 0, 0.06, -0.15, m.park);                                          // buffer tube
        box(0.04, 0.065, 0.11, 0, 0.045, -0.215, m.poly);                                  // stock
        box(0.042, 0.09, 0.014, 0, 0.035, -0.272, m.rubber);
        box(0.016, 0.014, 0.012, 0, 0.103, -0.05, m.park);                                 // rear sight
        if (rar >= 4) { k.scope(0, 0.096, 0.03); sight = [0, 0.128, -0.01]; }
        else if (optic) { k.redDot(0, 0.096, 0.03); sight = [0, 0.126, 0.01]; }
        else sight = [0, 0.112, -0.05];
        fore = [0, 0.04, 0.25]; mag = [0, -0.07, 0.1];
        k.point('muzzle', 0, 0.068, 0.515); k.point('eject', 0.03, 0.07, 0.05);
        accentLen = 0.18; accentY = 0.068; accentZ = 0.24;
        break;
      }
      case 'lmg': {
        box(0.058, 0.075, 0.3, 0, 0.05, 0.05, m.park);                                     // receiver
        box(0.06, 0.018, 0.17, 0, 0.096, 0.04, m.steel);                                   // feed cover
        box(0.012, 0.01, 0.03, 0.03, 0.098, -0.03, m.steel);                               // cover latch
        cyl(0.012, 0.46, 0, 0.062, 0.43, m.steel, 16);                                     // barrel
        cyl(0.022, 0.26, 0, 0.062, 0.31, m.steel, 18);                                     // heat shield
        for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) cylX(0.0045, 0.046, 0, 0.068 - j * 0.014, 0.2 + i * 0.03, m.black, 8); // vent holes
        cyl(0.016, 0.05, 0, 0.062, 0.66, m.park, 8); cyl(0.006, 0.052, 0, 0.062, 0.661, m.black, 8); // muzzle brake
        const handle = new THREE.Mesh(SS.geo('lmgH', () => new THREE.TorusGeometry(0.04, 0.006, 6, 16, PI)), m.poly); handle.position.set(0, 0.105, 0.26); handle.rotation.set(0, PI / 2, 0); g.add(handle);
        box(0.085, 0.1, 0.11, -0.01, -0.035, 0.07, m.park);                                // ammo box
        box(0.087, 0.012, 0.112, -0.01, 0.014, 0.07, m.steel);
        for (let i = 0; i < 5; i++) { const s = cyl(0.0045, 0.024, -0.032 + i * 0.002, 0.03 + i * 0.012, 0.12, m.brass, 8); s.rotation.set(0, PI / 2, 0); } // belt
        for (const s of [-1, 1]) { const leg = cyl(0.004, 0.2, s * 0.012, 0.035, 0.5, m.steel, 8); leg.rotation.x = 0.06; } // folded bipod
        box(0.032, 0.09, 0.044, 0, -0.03, -0.045, m.poly, 0.3);                            // grip
        guard(0.019, 0, 0.008, 0.03);
        box(0.044, 0.06, 0.2, 0, 0.04, -0.2, m.poly);                                      // stock
        box(0.05, 0.1, 0.016, 0, 0.035, -0.3, m.rubber);
        rail(0.12, 0, 0.106, 0.02);
        if (optic) { k.redDot(0, 0.108, 0.01); sight = [0, 0.139, -0.01]; } else { box(0.016, 0.02, 0.01, 0, 0.12, -0.04, m.park); sight = [0, 0.13, -0.05]; }
        fore = [-0.01, -0.0, 0.25]; mag = [-0.01, -0.04, 0.07];
        k.point('muzzle', 0, 0.062, 0.69); k.point('eject', 0.035, 0.05, 0.03);
        accentLen = 0.2; accentY = 0.05; accentZ = 0.05;
        break;
      }
      case 'dbarrel': { // side-by-side double barrel with exposed hammers
        box(0.05, 0.05, 0.11, 0, 0.045, 0.0, m.steel);                                     // action
        box(0.051, 0.002, 0.08, 0, 0.056, 0.005, m.brass); box(0.051, 0.002, 0.08, 0, 0.034, 0.005, m.brass); // engraved inlay lines
        for (const s of [-1, 1]) { cyl(0.012, 0.46, s * 0.0125, 0.06, 0.29, m.steel, 18); cyl(0.0085, 0.462, s * 0.0125, 0.06, 0.291, m.black, 10); }
        box(0.008, 0.006, 0.44, 0, 0.074, 0.29, m.park);                                   // top rib
        box(0.02, 0.012, 0.42, 0, 0.046, 0.29, m.park);                                    // bottom rib
        sph(0.0035, 0, 0.08, 0.505, m.brass);                                              // bead
        box(0.044, 0.038, 0.17, 0, 0.038, 0.2, m.wood);                                    // splinter forend
        cylX(0.004, 0.052, 0, 0.045, 0.05, m.steel);                                       // hinge pin
        box(0.012, 0.01, 0.03, 0, 0.074, -0.035, m.steel, -0.3);                           // top lever
        for (const s of [-1, 1]) { box(0.007, 0.022, 0.012, s * 0.014, 0.078, -0.048, m.steel, -0.6); box(0.009, 0.004, 0.008, s * 0.014, 0.09, -0.056, m.park, -0.6); } // hammers
        box(0.036, 0.05, 0.09, 0, 0.022, -0.09, m.wood, 0.3);                              // wrist
        box(0.042, 0.075, 0.22, 0, 0.02, -0.22, m.wood, -0.08);                            // stock
        box(0.044, 0.088, 0.016, 0, 0.008, -0.335, m.rubber, -0.08);
        guard(0.019, 0, 0.012, 0.02); box(0.004, 0.016, 0.004, 0, 0.012, 0.026, m.park, 0.3); box(0.004, 0.016, 0.004, 0, 0.012, 0.012, m.park, 0.3); // two triggers
        sight = [0, 0.085, -0.04]; fore = [0, 0.012, 0.2]; mag = [0, 0.06, 0.03];
        k.point('muzzle', 0, 0.06, 0.52); k.point('eject', 0.02, 0.06, 0.04);
        accentLen = 0.1; accentY = 0.045; accentZ = 0.0;
        break;
      }
      case 'sniper': { // marksman rifle: long fluted barrel, thumbhole stock, always a long scope
        box(0.04, 0.05, 0.22, 0, 0.06, 0.03, m.steel);                                     // receiver
        box(0.002, 0.016, 0.06, 0.0205, 0.066, 0.04, m.black);                             // ejection port
        cylX(0.005, 0.05, 0.035, 0.066, -0.02, m.steel); sph(0.009, 0.062, 0.066, -0.02, m.steel); // bolt handle + knob
        cyl(0.011, 0.5, 0, 0.065, 0.39, m.steel, 18);                                      // barrel
        for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; box(0.003, 0.003, 0.3, Math.cos(a) * 0.0105, 0.065 + Math.sin(a) * 0.0105, 0.36, m.black); } // flutes
        cyl(0.017, 0.06, 0, 0.065, 0.665, m.park, 8); for (let i = 0; i < 3; i++) cylX(0.004, 0.036, 0, 0.065, 0.65 + i * 0.012, m.black); // muzzle brake
        box(0.046, 0.05, 0.34, 0, 0.03, 0.13, m.polyTan);                                  // forend
        box(0.044, 0.07, 0.12, 0, 0.022, -0.11, m.polyTan, 0.15);                          // wrist
        box(0.046, 0.09, 0.22, 0, 0.03, -0.25, m.polyTan);                                 // butt
        box(0.03, 0.022, 0.12, 0, 0.086, -0.22, m.polyTan);                                // cheek rest
        box(0.05, 0.1, 0.016, 0, 0.03, -0.365, m.rubber);
        box(0.03, 0.09, 0.042, 0, -0.03, -0.045, m.poly, 0.32);                            // grip
        box(0.026, 0.045, 0.05, 0, 0.0, 0.08, m.park); box(0.028, 0.006, 0.054, 0, -0.024, 0.08, m.poly); // box magazine
        guard(0.018, 0, 0.008, 0.03); box(0.004, 0.017, 0.004, 0, 0.008, 0.026, m.park, 0.3);
        for (const s of [-1, 1]) { const leg = cyl(0.004, 0.18, s * 0.012, 0.0, 0.36, m.steel, 8); leg.rotation.x = 0.05; } // folded bipod
        for (const dz of [-0.06, 0.06]) box(0.03, 0.03, 0.014, 0, 0.098, 0.03 + dz, m.park);  // scope rings
        const tube = (r, len, x, y, z, r2 = r) => { const t = new THREE.Mesh(SS.geo(`tb${r}_${r2}_${len}`, () => new THREE.CylinderGeometry(r2, r, len, 18, 1, true).rotateX(PI / 2)), m.steel); t.position.set(x, y, z); g.add(t); return t; }; // open tubes: aiming looks straight through
        tube(0.016, 0.26, 0, 0.122, 0.03);                                                 // long scope
        tube(0.017, 0.07, 0, 0.122, 0.19, 0.027); tube(0.027, 0.03, 0, 0.122, 0.235);
        tube(0.02, 0.05, 0, 0.122, -0.115, 0.016);
        const lensF = new THREE.Mesh(SS.geo('snLensF', () => new THREE.CircleGeometry(0.025, 18)), m.lens); lensF.position.set(0, 0.122, 0.251); g.add(lensF);
        const lensB = new THREE.Mesh(SS.geo('snLensB', () => new THREE.CircleGeometry(0.018, 18)), m.lens); lensB.position.set(0, 0.122, -0.141); lensB.rotation.y = PI; g.add(lensB);
        cylY(0.009, 0.02, 0, 0.145, 0.03, m.steel); cylX(0.009, 0.02, 0.022, 0.122, 0.03, m.steel); // turrets
        g.userData.scope = true;
        sight = [0, 0.122, -0.04]; fore = [0, 0.01, 0.2]; mag = [0, -0.01, 0.08];
        k.point('muzzle', 0, 0.065, 0.7); k.point('eject', 0.03, 0.066, 0.04);
        accentLen = 0.2; accentY = 0.03; accentZ = 0.13;
        break;
      }
      case 'battle': { // battle rifle: wood furniture, straight 20-round mag, slotted flash hider
        box(0.04, 0.05, 0.24, 0, 0.065, 0.03, m.steel);                                    // receiver
        box(0.002, 0.016, 0.05, 0.0205, 0.07, 0.05, m.black);
        cylX(0.004, 0.03, -0.034, 0.07, 0.08, m.steel); sph(0.006, -0.05, 0.07, 0.08, m.steel); // charging handle
        box(0.044, 0.046, 0.26, 0, 0.052, 0.29, m.wood);                                   // handguard
        for (let i = 0; i < 4; i++) box(0.045, 0.004, 0.012, 0, 0.072, 0.21 + i * 0.05, m.black);
        cyl(0.006, 0.2, 0, 0.088, 0.33, m.steel, 8);                                       // gas tube
        cyl(0.009, 0.2, 0, 0.065, 0.52, m.steel);                                          // barrel
        cyl(0.013, 0.06, 0, 0.065, 0.645, m.park, 6);                                      // flash hider
        for (let i = 0; i < 4; i++) box(0.0275, 0.002, 0.04, 0, 0.065, 0.65, m.black, 0, 0, (i * PI) / 4);
        cyl(0.005, 0.062, 0, 0.065, 0.646, m.black, 8);
        box(0.026, 0.008, 0.012, 0, 0.082, 0.6, m.park);                                   // front sight with ears
        for (const s of [-1, 1]) box(0.004, 0.022, 0.006, s * 0.011, 0.094, 0.6, m.park);
        box(0.003, 0.016, 0.003, 0, 0.093, 0.6, m.park);
        box(0.03, 0.11, 0.05, 0, -0.03, 0.09, m.park, 0.05); box(0.032, 0.008, 0.054, 0, -0.087, 0.093, m.poly, 0.05); // straight mag
        box(0.032, 0.085, 0.045, 0, -0.025, -0.04, m.wood, 0.35);                          // grip
        box(0.036, 0.05, 0.1, 0, 0.042, -0.12, m.wood, 0.25);                              // wrist
        box(0.042, 0.085, 0.2, 0, 0.032, -0.25, m.wood, -0.06);                            // stock
        box(0.044, 0.096, 0.014, 0, 0.026, -0.352, m.rubber, -0.06);
        guard(0.018, 0, 0.012, 0.03); box(0.004, 0.017, 0.004, 0, 0.012, 0.026, m.park, 0.3);
        if (rar >= 4) { rail(0.12, 0, 0.091, 0.03); k.scope(0, 0.094, 0.03); sight = [0, 0.126, -0.01]; }
        else if (optic) { rail(0.12, 0, 0.091, 0.03); k.redDot(0, 0.094, 0.03); sight = [0, 0.124, 0.01]; }
        else { box(0.018, 0.022, 0.014, 0, 0.1, -0.06, m.park); sight = [0, 0.104, -0.08]; }
        fore = [0, 0.02, 0.3]; mag = [0, -0.07, 0.1];
        k.point('muzzle', 0, 0.065, 0.68); k.point('eject', 0.03, 0.07, 0.05);
        accentLen = 0.18; accentY = 0.065; accentZ = 0.03;
        break;
      }
    }
    const skinned = !!(skin && SS.Skins && SS.WSKIN[skin]);
    dressGun(g, type, rar, { accentLen, accentY, accentZ }, skinned);
    g.userData.sight = new V3(...sight); g.userData.fore = new V3(...fore); g.userData.mag = new V3(...mag);
    const GZ = { revolver: -0.04, rifle: -0.045, lmg: -0.045, sniper: -0.045, battle: -0.04, dbarrel: -0.03, shotgun: -0.03 }; // where the hand closes round the grip
    g.userData.grip = new V3(0, -0.03, GZ[type] !== undefined ? GZ[type] : -0.012);
    g.userData.type = type;
    if (skinned) SS.Skins.apply(g, skin, ctx, { accentLen, accentY, accentZ });
    return g;
  };
  // a gun in a body's right hand (third person, teammates, the menu): the grip inside the closed fingers, index on the trigger
  SS.seatGun = function (gun) {
    if (gun.userData.melee) { gun.rotation.set(Math.PI / 2, 0, 0); gun.position.set(0, -0.06, 0.01); return gun; }
    if (!gun.userData.grip) gun.userData.grip = new V3(0, -0.03, SS.findGripZ(gun)); // the wonder weapons: find it on the model
    gun.rotation.set(Math.PI / 2, 0, 0);
    gun.position.set(0.03, -0.066 + gun.userData.grip.z, 0.025); return gun;
  };
  // Where a gun's grip is, by casting rays at the model across it at grip height: the solid column nearest the guess
  SS.findGripZ = function (gun, guess = -0.012) {
    const parts = [], rc = new THREE.Raycaster(), hits = [];
    gun.traverse((o) => { if (o.isMesh) parts.push(o); });
    gun.updateMatrixWorld(true);
    const M = gun.matrixWorld, inv = M.clone().invert();
    for (let z = -0.14; z <= 0.06; z += 0.004) {
      rc.set(new V3(-0.3, -0.05, z).applyMatrix4(M), new V3(1, 0, 0).transformDirection(M)); rc.far = 1;
      const h = rc.intersectObjects(parts, false)[0]; hits.push(!!(h && h.point.applyMatrix4(inv).x < 0.03));
    }
    let best = null;
    for (let i = 0; i < hits.length;) {
      if (!hits[i]) { i++; continue; }
      let j = i; while (j < hits.length && hits[j]) j++;
      const z0 = -0.14 + i * 0.004, z1 = -0.14 + (j - 1) * 0.004, mid = (z0 + z1) / 2;
      if (z1 - z0 < 0.12 && (best === null || Math.abs(mid - guess) < Math.abs(best - guess))) best = mid;
      i = j;
    }
    return best !== null && Math.abs(best - guess) < 0.06 ? best : guess;
  };
})(window.SS);
