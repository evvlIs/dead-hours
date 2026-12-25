// DEAD HOURS — things that happen.
// Every minute or so something happens that has nothing to do with the wave: a door stands where there was none, a funeral
// comes through the wall, somebody calls for help. The host picks it and tells the others ({ t: 'hp' }); everyone sees, hears
// and feels it for themselves. One happening = one entry in E:
//   can(H)            may it happen here and now            spot(H)            host: where (and what else the others must know)
//   go(H, c)          it begins (everyone)                  update(H, c, dt)   every frame (everyone)
//   host(H, c, dt)    every frame (host)                    prompt(H, c)       what E does when you stand next to it
//   used(H, c, n, by) host: somebody did something to it    ev(H, c, n, o)     what came of it (everyone)
//   holds(H, c, z)    what the dead do about it: 'dance', 'kneel' or 'bow'      end(H, c)          it is over (everyone)
// Between them, small things that only you notice (TOUCH): writing on a wall, a knock from inside it, somebody at the far end of the hall.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand, pick = SS.pick, geo = SS.geo, UP = new V3(0, 1, 0), S = 2;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), r2 = (n) => Math.round(n * 100) / 100;
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const std = (c, map, rough = 0.8, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, map: map || null, roughness: rough, metalness: 0 }, extra || {}));
  const mk = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
  const BOX = () => geo('hpBox', () => new THREE.BoxGeometry(1, 1, 1)), CYL = () => geo('hpCyl', () => new THREE.CylinderGeometry(1, 1, 1, 14)), BALL = () => geo('hpBall', () => new THREE.SphereGeometry(1, 14, 10));
  const _a = new V3(), _b = new V3(), _z = new V3(), _c = new THREE.Color();
  const glow = (g) => g.wonder && g.wonder.glow;

  // ---------- ways through the map to anywhere (the horde's own flow field, borrowed for a moment) ----------
  function fieldTo(g, F, x, z) { const f = g.flow; g.flow = F || new Int16Array(g.rows * g.cols); g.q = g.q || new Int32Array(g.rows * g.cols); g.targets = () => [{ pos: { x, z } }]; try { g.computeFlow(); } finally { delete g.targets; } F = g.flow; g.flow = f; return F; }
  function along(g, F, x, z, r) { const f = g.flow; g.flow = F; const p = g.pathPoint(x, z, r); g.flow = f; return p; }
  const flowAt = (g, F, x, z) => { const c = Math.round(x / S), r = Math.round(z / S); return !F || r < 0 || c < 0 || r >= g.rows || c >= g.cols ? -1 : F[r * g.cols + c]; };

  // ---------- a hand that goes exactly where it should: shoulder and elbow for a target (in the shoulder's parent space), the elbow toward the pole ----------
  const _D = new V3(), _e = new V3(), _u = new V3(), _w = new V3(), _q2 = new V3(), _w2 = new V3(), _ml = new THREE.Matrix4(), _mt = new THREE.Matrix4();
  function reach(sh, el, a, b, target, pole) {
    _D.copy(target).sub(sh.position); const d = clamp(_D.length(), Math.abs(a - b) + 0.01, a + b - 0.003), f = PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)); _D.normalize(); el.rotation.set(-f, 0, 0);
    _e.set(0, -a - b * Math.cos(f), b * Math.sin(f)).normalize(); _u.set(0, -a, 0).addScaledVector(_e, a * _e.y); if (_u.lengthSq() < 1e-7) _u.set(0, 0, -1); _u.normalize(); _w.crossVectors(_e, _u);
    _q2.copy(pole).addScaledVector(_D, -pole.dot(_D)); if (_q2.lengthSq() < 1e-7) _q2.set(0, -1, 0).addScaledVector(_D, _D.y); _q2.normalize(); _w2.crossVectors(_D, _q2);
    sh.quaternion.setFromRotationMatrix(_mt.makeBasis(_D, _q2, _w2).multiply(_ml.makeBasis(_e, _u, _w).transpose()));
  }
  SS.reach = reach;

  // ---------- pictures ----------
  let TX = null;
  const tex = () => TX || (TX = {
    wood: SS.tex(128, 256, (x, w, h) => { x.fillStyle = '#3c2416'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '20,10,4' : '96,60,36'},${Math.random() * 0.22})`; x.fillRect(Math.random() * w, Math.random() * h, 1, 8 + Math.random() * 50); } for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(190,170,150,${Math.random() * 0.12})`; x.fillRect(Math.random() * w, h - Math.random() * 60, 1, Math.random() * 40); } }),
    leak: SS.tex(128, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.25, 'rgba(255,214,150,0.42)'); g.addColorStop(1, 'rgba(255,190,110,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(w * 0.22, 0); x.lineTo(w * 0.78, 0); x.lineTo(w, h); x.lineTo(0, h); x.fill(); const s = x.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(0.24, 'rgba(0,0,0,0)'); s.addColorStop(0.76, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = s; x.fillRect(0, 0, w, h); }),
    dot: SS.tex(64, 64, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }),
    bone: SS.tex(64, 64, (x, w) => { x.fillStyle = '#d6ccb2'; x.fillRect(0, 0, w, w); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(90,70,40,${Math.random() * 0.16})`; x.fillRect(Math.random() * w, Math.random() * w, 1 + Math.random() * 3, 1 + Math.random() * 6); } }),
  });

  // a body made of cold light (the funeral, whoever stands at the end of the hall)
  const ghostMat = (hex, body = 0.1) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { k: { value: 0 }, t: { value: 0 }, b: { value: body }, c: { value: new THREE.Color(hex) } },
    vertexShader: 'uniform float t; varying vec3 n; varying vec3 v; varying vec3 o; varying float y; void main() { vec3 p = position; o = normal; vec4 w = modelMatrix * vec4(p, 1.0); y = w.y; w.x += sin(t * 1.7 + w.y * 4.0 + w.z) * 0.03 * max(0.0, 1.4 - w.y); w.z += cos(t * 1.3 + w.y * 3.0 + w.x) * 0.03 * max(0.0, 1.4 - w.y); vec4 m = viewMatrix * w; n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float k; uniform float b; uniform vec3 c; varying vec3 n; varying vec3 v; varying vec3 o; varying float y; void main() { float f = 1.0 - abs(dot(normalize(n), normalize(v))); float q = 0.66 + 0.34 * sin(atan(o.x, o.z) * 11.0 + sin(y * 4.0) * 0.8); float a = b * q * (0.75 + 0.5 * o.y) + 0.72 * pow(f, 2.6); if (!gl_FrontFacing) a *= 0.12; a *= smoothstep(0.02, 0.8, y) * k; gl_FragColor = vec4(c * a, a); }',
  });
  // (drawn first, into the depth only: you see the outside of them, not their insides)
  const veil = (m) => { const G = m.material, V = G.userData.veil || (G.userData.veil = new THREE.ShaderMaterial({ transparent: true, colorWrite: false, side: THREE.DoubleSide, uniforms: G.uniforms, vertexShader: G.vertexShader, fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }' })), o = new THREE.Mesh(m.geometry, V); o.renderOrder = 1; o.frustumCulled = false; m.renderOrder = 2; m.add(o); return m; };

  // ====================================================================================================================
  // THE HAPPENINGS
  // ====================================================================================================================
  const E = {};

  // ---------- A DOOR: it stands there on its own, light under it, something walking about behind ----------
  function doorModel() {
    const T = tex(), wood = std(0x8c7462, T.wood, 0.66), dark = std(0x4c382a, T.wood, 0.74), brass = std(0x6e5526, null, 0.46, { metalness: 0.55 });
    const root = new THREE.Group(), leaf = new THREE.Group(); leaf.position.set(-0.46, 0.05, 0); root.add(leaf);
    for (const s of [-1, 1]) mk(root, BOX(), dark, s * 0.545, 1.1, 0, 0, 0, 0, 0.13, 2.2, 0.17); mk(root, BOX(), dark, 0, 2.235, 0, 0, 0, 0, 1.3, 0.15, 0.2); mk(root, BOX(), dark, 0, 0.02, 0, 0, 0, 0, 1.2, 0.04, 0.24); mk(root, BOX(), dark, 0, 2.34, 0, 0, 0, 0, 1.42, 0.05, 0.27);
    mk(leaf, BOX(), wood, 0.46, 1.03, 0, 0, 0, 0, 0.92, 2.06, 0.05);
    for (const s of [-1, 1]) for (const [py, ph] of [[0.42, 0.52], [1.36, 0.94]]) for (const px of [0.25, 0.67]) { mk(leaf, BOX(), dark, px, py, s * 0.027, 0, 0, 0, 0.3, ph, 0.012); mk(leaf, BOX(), wood, px, py, s * 0.034, 0, 0, 0, 0.24, ph - 0.07, 0.014); }
    for (const s of [-1, 1]) { mk(leaf, BALL(), brass, 0.85, 0.98, s * 0.075, 0, 0, 0, 0.034); mk(leaf, CYL(), brass, 0.85, 0.98, s * 0.045, PI / 2, 0, 0, 0.012, 0.05, 0.012); mk(leaf, BOX(), brass, 0.85, 0.94, s * 0.03, 0, 0, 0, 0.055, 0.2, 0.006); }
    const plate = mk(leaf, BOX(), std(0x9a8f7a, SS.tex(64, 64, (x, w) => { x.fillStyle = '#8c7034'; x.fillRect(0, 0, w, w); x.strokeStyle = '#4a3818'; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, w - 10); x.fillStyle = '#2a1c08'; x.font = '700 40px "IM Fell English", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(pick(['7', '13', '0', '6', '4½']), w / 2, w / 2 + 3); }), 0.6, { metalness: 0.2 }), 0.46, 1.72, 0.036, 0, 0, 0, 0.12, 0.12, 0.008); plate.castShadow = false;
    const L = new THREE.MeshBasicMaterial({ color: 0xffe2b0, fog: false }), slab = mk(root, geo('hpDoorLight', () => new THREE.PlaneGeometry(0.94, 2.1)), L, 0, 1.08, -0.045); slab.castShadow = false; const back = mk(root, BOX(), dark, 0, 1.08, -0.07, 0, 0, 0, 0.96, 2.14, 0.03); back.castShadow = false;
    const add = (op) => new THREE.MeshBasicMaterial({ map: T.leak, color: 0xffcf90, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const leak = mk(root, geo('hpLeak', () => new THREE.PlaneGeometry(1.5, 1.3).rotateX(-PI / 2)), add(0.35), 0, 0.03, 0.72); leak.castShadow = false; leak.scale.z = 1;
    const beam = mk(root, geo('hpBeam', () => new THREE.PlaneGeometry(2.8, 5).rotateX(-PI / 2)), add(0), 0, 0.034, 2.55); beam.castShadow = false;
    return { root, leaf, L, leak, beam, mats: [wood, dark, brass] };
  }
  E.door = {
    name: 'A Door', line: 'It was not there before. Something is walking about behind it.', len: 34, w: 1.2,
    spot: (H) => { const p = H.place(6, 18, 0.62); if (!p) return null; const t = H.g.targetFor(p); return { x: p.x, z: p.z, a: r2(t ? Math.atan2(t.pos.x - p.x, t.pos.z - p.z) : 0) }; },
    go(H, c) { const m = c.m = doorModel(); m.root.position.set(c.x, -2.4, c.z); m.root.rotation.y = c.a; H.g.scene.add(m.root); c.objs.push(m.root); c.open = 0; c.kT = 2.4; c.fx = c.x + Math.sin(c.a) * 0.7; c.fz = c.z + Math.cos(c.a) * 0.7; H.block(c, c.x, c.z, 0.42); H.mark(c, '∩'); SS.Audio.hpGrind(1, { x: c.x, y: 1, z: c.z }); },
    update(H, c, dt) {
      const g = H.g, m = c.m, up = ease(clamp(c.T / 1.6, 0, 1)), dn = c.what ? ease(clamp((c.uT - 6.2) / 1.6, 0, 1)) : ease(clamp((c.T - c.len + 1.8) / 1.6, 0, 1)); m.root.position.y = -2.4 * (1 - up) - 2.4 * dn;
      if (up < 1 && Math.random() < 0.5 && !(g.town && g.town.noDirt)) g.fx.dirt.emit(_a.set(c.x + rand(-0.6, 0.6), 0.05, c.z + rand(-0.3, 0.3)), _b.set(rand(-0.8, 0.8), rand(0.6, 1.8), rand(-0.8, 0.8)), 0.6, 0.025);
      const walk = 0.75 + 0.25 * Math.sin(c.T * 9), step = Math.sin(c.T * 2.1) > 0.55 ? 0.35 : 1; // (feet passing behind it)
      if (!c.what) { m.leak.material.opacity = 0.34 * walk * step * up; c.kT -= dt; if (c.kT <= 0) { c.kT = rand(3.2, 5); SS.Audio.hpKnock(0.9 * H.near(c, 22), { x: c.x, y: 1.2, z: c.z }, 3); c.shk = 0.35; } c.shk = Math.max(0, (c.shk || 0) - dt); m.leaf.rotation.y = -Math.abs(Math.sin(c.shk * 46)) * 0.035 * (c.shk > 0 ? 1 : 0); }
      else { c.uT += dt; const o = c.uT < 5.2 ? ease(clamp(c.uT / 0.55, 0, 1)) : 1 - clamp((c.uT - 5.2) / 0.14, 0, 1); if (c.uT > 5.34 && !c.shut) { c.shut = 1; SS.Audio.hpSlam(H.near(c, 30), { x: c.x, y: 1, z: c.z }); g.shake = Math.max(g.shake, 0.25 * H.near(c, 12)); } m.leaf.rotation.y = -1.75 * o; m.leak.material.opacity = 0.34 * (1 - o); m.beam.material.opacity = (c.what === 'them' ? 0.25 : 0.5) * o; m.L.color.setHex(c.what === 'them' ? 0xb01410 : 0xffe2b0); if (c.what === 'them') m.beam.material.color.setHex(0xff3020);
        const G = glow(g); if (G && o > 0.4 && Math.random() < 0.6) G.emit(_a.set(c.x + rand(-0.4, 0.4), rand(0.2, 2), c.z), _b.set(Math.sin(c.a) * rand(0.4, 1.4), rand(-0.1, 0.3), Math.cos(c.a) * rand(0.4, 1.4)), rand(0.6, 1.4), rand(0.02, 0.05), c.what === 'them' ? 0xff4030 : 0xffdca0, { drag: 0.6 }); }
      if (c.mk) { if (c.what || dn > 0) { c.mk.remove(); c.mk = null; } else c.mk.at(c.x, 2.5, c.z); }
    },
    near: (H, c, p) => !c.what && c.T > 1.5 && c.T < c.len - 2 && Math.hypot(p.x - c.fx, p.z - c.fz) < 1.25,
    prompt: () => '<kbd>E</kbd> Open the <b>door</b>',
    used(H, c, n, by) {
      if (c.what) return; const g = H.g, r = Math.random(), what = r < 0.3 ? 'rest' : r < 0.52 ? 'away' : r < 0.76 ? 'them' : 'gift', o = { r: what, by };
      if (what === 'away') { const p = H.place(20, 46, 0.4) || H.place(12, 60, 0.4); if (p) { o.x = r2(p.x); o.z = r2(p.z); } else o.r = 'rest'; }
      H.tell('open', o); c.len = c.T + 8.2;
      if (o.r === 'them') for (let i = 0; i < 4; i++) H.later(0.35 + i * 0.32, () => { const z = g.spawnZombie(i === 3 && g.wave > 4 ? 'brute' : 'runner', new V3(c.x + Math.sin(c.a) * 0.75 + rand(-0.12, 0.12), 0, c.z + Math.cos(c.a) * 0.75)); z.root.position.y = 0; z.face = c.a; z.set('lunge'); });
      if (o.r === 'gift') H.later(0.7, () => H.gift(c.x + Math.sin(c.a) * 1.3, c.z + Math.cos(c.a) * 1.3));
    },
    ev(H, c, n, o) {
      const g = H.g, p = g.player, me = o.by === g.myId; c.what = o.r; c.uT = 0; SS.Audio.hpCreak(H.near(c, 24), { x: c.x, y: 1, z: c.z });
      if (o.r === 'rest') { H.cap('It is warm in there', me ? 'You stay for a moment. It feels like an hour.' : 'Light comes out of it.'); SS.Audio.hpWarm(1); if (!g.isOut() && Math.hypot(p.pos.x - c.fx, p.pos.z - c.fz) < 6) { p.hp = p.maxHp; if (g.mode.id !== 'hardcore') p.armor = Math.max(p.armor || 0, 60); } }
      else if (o.r === 'gift') { H.cap('Somebody left this for you', 'There is nobody in there.'); SS.Audio.hpWarm(0.7); }
      else if (o.r === 'them') { H.cap('They were waiting behind it', 'They pay double for a while.'); g.bounty = Math.max(g.bounty, 14); SS.Audio.shriek(0.8, { x: c.x, y: 1.4, z: c.z }); }
      else if (o.r === 'away' && me && !g.isOut()) { H.cap('You went in there', 'You came out here.'); H.wipe(); setTimeout(() => { if (g.over || g.disposed || g.isOut()) return; p.pos.x = o.x; p.pos.z = o.z; p.knock.set(0, 0, 0); g.frozen = Math.max(g.frozen || 0, 5); }, 330); SS.Audio.hpWarm(0.6); }
      else if (o.r === 'away') H.cap('They went in', 'They did not come out. Not here.');
    },
  };

  // ---------- THE FIDDLER: a skeleton on a crate. While he plays, the dead dance ----------
  function fiddler() {
    const T = tex(), bone = std(0x8f8776, T.bone, 0.62), black = std(0x15110f, null, 0.85), red = std(0x5a0c10, null, 0.8), hole = std(0x050303, null, 1), wood = std(0x8a3c14, null, 0.24), pale = std(0xc8a878, null, 0.4), crate = std(0x9a7c5c, T.wood, 0.85);
    const root = new THREE.Group(), J = {}; const G = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
    mk(root, BOX(), crate, 0, 0.24, -0.02, 0, 0.06, 0, 0.6, 0.48, 0.44); for (const y of [0.1, 0.38]) mk(root, BOX(), black, 0, y, 0.205, 0, 0.06, 0, 0.62, 0.035, 0.02);
    const LIMB = (r0, r1, l) => geo('hpLimb' + r0 + r1 + l, () => { const a = new THREE.CylinderGeometry(r0, r1, l, 8).translate(0, -l / 2, 0); return a; }), KN = () => BALL();
    const hips = J.hips = G(root, 0, 0.54, 0); mk(hips, BALL(), bone, 0, 0, 0, 0, 0, 0, 0.085, 0.05, 0.06); for (const s of [-1, 1]) mk(hips, BALL(), bone, s * 0.075, 0.03, -0.005, 0, s * 0.5, s * 0.6, 0.072, 0.05, 0.022);
    const spine = J.spine = G(hips, 0, 0.05, 0); for (let i = 0; i < 9; i++) mk(spine, BALL(), bone, 0, i * 0.052, -0.02 - Math.sin(i / 8 * PI) * 0.015, 0, 0, 0, 0.025, 0.027, 0.028);
    for (let i = 0; i < 6; i++) { const w = [0.09, 0.115, 0.128, 0.13, 0.12, 0.1][i], rb = mk(spine, geo('hpRib', () => new THREE.TorusGeometry(1, 0.075, 6, 22, PI * 1.72).rotateX(PI / 2).rotateY(-PI / 2 + PI * 0.14 + PI)), bone, 0, 0.19 + i * 0.042, 0.012, 0.16, 0, 0, w, 0.13, w * 0.78); rb.castShadow = i % 2 === 0; } mk(spine, BOX(), bone, 0, 0.29, 0.1, 0.12, 0, 0, 0.026, 0.2, 0.012);
    for (const s of [-1, 1]) mk(spine, CYL(), bone, s * 0.085, 0.455, 0.02, 0, 0, PI / 2 - s * 0.1, 0.0095, 0.17, 0.0095);
    const scarf = mk(spine, geo('hpScarf', () => new THREE.TorusGeometry(0.07, 0.03, 8, 18).rotateX(PI / 2)), red, 0, 0.49, 0, 0.1, 0, 0); scarf.scale.y = 1.2; J.tail = G(spine, 0.05, 0.47, 0.07); mk(J.tail, BOX(), red, 0, -0.13, 0, 0, 0, 0, 0.065, 0.26, 0.012); mk(J.tail, BOX(), red, 0.004, -0.29, 0, 0, 0, 0.12, 0.05, 0.08, 0.01);
    const head = J.head = G(spine, 0, 0.53, 0); mk(head, BALL(), bone, 0, 0.1, -0.012, 0, 0, 0, 0.082, 0.092, 0.1); mk(head, BALL(), bone, 0, 0.045, 0.042, 0, 0, 0, 0.056, 0.05, 0.054); for (const s of [-1, 1]) { mk(head, BALL(), hole, s * 0.034, 0.082, 0.068, 0, 0, 0, 0.0225, 0.0235, 0.022); const e = mk(head, BALL(), new THREE.MeshBasicMaterial({ color: 0xffa040 }), s * 0.034, 0.081, 0.082, 0, 0, 0, 0.0055); e.castShadow = false; mk(head, BALL(), bone, s * 0.052, 0.045, 0.045, 0, 0, 0, 0.024, 0.018, 0.028); } mk(head, geo('hpNose', () => new THREE.ConeGeometry(1, 1.6, 3)), hole, 0, 0.05, 0.094, 0, 0, 0, 0.011, 0.013, 0.006);
    for (let i = -3; i <= 3; i++) mk(head, BOX(), bone, i * 0.0105, 0.008, 0.09 - Math.abs(i) * 0.004, 0, 0, 0, 0.0088, 0.017, 0.008).castShadow = false; const jaw = J.jaw = G(head, 0, 0.02, 0.01); mk(jaw, geo('hpJaw', () => new THREE.TorusGeometry(1, 0.2, 6, 14, PI).rotateX(PI / 2)), bone, 0, -0.03, 0.02, 0.08, 0, 0, 0.05, 0.075, 0.066); for (let i = -3; i <= 3; i++) mk(jaw, BOX(), bone, i * 0.0098, -0.016, 0.079 - Math.abs(i) * 0.004, 0, 0, 0, 0.0082, 0.014, 0.007).castShadow = false;
    const hat = G(head, 0, 0.17, -0.012); hat.rotation.set(-0.12, 0, 0.16); mk(hat, CYL(), black, 0, 0, 0, 0, 0, 0, 0.135, 0.012, 0.135); mk(hat, CYL(), black, 0, 0.09, 0, 0, 0, 0, 0.084, 0.17, 0.084); mk(hat, CYL(), red, 0, 0.026, 0, 0, 0, 0, 0.0865, 0.032, 0.0865); mk(hat, geo('hpPlume', () => new THREE.ConeGeometry(0.02, 0.22, 5)), std(0x8a8a90, null, 0.7), 0.08, 0.12, 0.02, 0.2, 0, -0.25);
    const arm = (s) => { const sh = G(spine, s * 0.165, 0.44, 0); mk(sh, KN(), bone, 0, 0, 0, 0, 0, 0, 0.026); mk(sh, LIMB(0.014, 0.012, 0.27), bone); const el = G(sh, 0, -0.27, 0); mk(el, KN(), bone, 0, 0, 0, 0, 0, 0, 0.02); mk(el, LIMB(0.0095, 0.008, 0.24), bone, 0.008); mk(el, LIMB(0.0085, 0.0075, 0.24), bone, -0.008); const h = G(el, 0, -0.245, 0); mk(h, BALL(), bone, 0, -0.02, 0, 0, 0, 0, 0.022, 0.026, 0.012); for (let i = 0; i < 4; i++) mk(h, LIMB(0.0052, 0.004, 0.07), bone, (i - 1.5) * 0.011, -0.035, 0, -0.5, 0, (i - 1.5) * 0.12).castShadow = false; return [sh, el, h]; };
    [J.shL, J.elL, J.haL] = arm(1); [J.shR, J.elR, J.haR] = arm(-1);
    const leg = (s) => { const th = G(hips, s * 0.075, 0, 0.02); mk(th, KN(), bone, 0, 0, 0, 0, 0, 0, 0.03); mk(th, LIMB(0.017, 0.015, 0.4), bone); const kn = G(th, 0, -0.4, 0); mk(kn, KN(), bone, 0, 0, 0.004, 0, 0, 0, 0.028); mk(kn, LIMB(0.014, 0.011, 0.4), bone); const ft = G(kn, 0, -0.41, 0); mk(ft, BOX(), black, 0, -0.022, 0.05, 0, 0, 0, 0.075, 0.05, 0.2); mk(ft, CYL(), black, 0, 0.025, -0.005, 0, 0, 0, 0.042, 0.07, 0.042); return [th, kn, ft]; };
    [J.thL, J.knL, J.ftL] = leg(1); [J.thR, J.knR, J.ftR] = leg(-1);
    const fid = J.fid = G(spine, 0.085, 0.475, 0.07); fid.rotation.order = 'YXZ'; fid.rotation.set(-0.06, 0.78, 0.34); for (const [z, r, q] of [[0.05, 0.072, 1.1], [0.2, 0.058, 1.05]]) mk(fid, CYL(), wood, 0, 0, z, 0, 0, 0, r, 0.036, r * q); mk(fid, BOX(), wood, 0, 0, 0.125, 0, 0, 0, 0.082, 0.035, 0.07); mk(fid, BOX(), black, 0, 0.022, 0.31, 0, 0, 0, 0.022, 0.012, 0.3); mk(fid, BALL(), wood, 0, 0.012, 0.47, 0, 0, 0, 0.014, 0.022, 0.026); mk(fid, BOX(), pale, 0, 0.03, 0.11, 0, 0, 0, 0.04, 0.026, 0.005); for (let i = -1; i <= 1; i++) mk(fid, BOX(), pale, i * 0.006, 0.0405, 0.26, 0.03, 0, 0, 0.0014, 0.0014, 0.4).castShadow = false;
    const bow = J.bow = G(root, 0, 0, 0); mk(bow, CYL(), wood, 0, 0.012, 0, PI / 2, 0, 0, 0.0042, 0.6, 0.0042); mk(bow, BOX(), pale, 0, 0, 0, 0, 0, 0, 0.007, 0.0016, 0.57).castShadow = false; mk(bow, BOX(), black, 0, 0.004, -0.28, 0, 0, 0, 0.013, 0.022, 0.03);
    const cup = G(root, 0.46, 0, 0.36); mk(cup, geo('hpCup', () => new THREE.CylinderGeometry(0.075, 0.055, 0.12, 14, 1, true)), std(0x7a7468, null, 0.35, { metalness: 0.8, side: THREE.DoubleSide }), 0, 0.06, 0); mk(cup, CYL(), std(0xc89a3a, null, 0.3, { metalness: 0.9 }), 0, 0.045, 0, 0, 0, 0, 0.056, 0.02, 0.056);
    J.thL.rotation.set(-1.5, 0, 0.22); J.knL.rotation.x = 1.46; J.thR.rotation.set(-1.42, 0, -0.3); J.knR.rotation.x = 1.3; return { root, J };
  }
  // his tune: a reel for people with no skin left (note, length in eighths; three to a step)
  const REEL = [[62, 2], [65, 1], [69, 2], [68, 1], [69, 1], [70, 1], [69, 1], [67, 1], [65, 1], [64, 1], [65, 2], [62, 1], [61, 2], [64, 1], [62, 3], [57, 3], [62, 2], [65, 1], [69, 2], [68, 1], [69, 1], [72, 1], [70, 1], [69, 1], [67, 1], [65, 1], [67, 2], [64, 1], [61, 1], [62, 1], [64, 1], [62, 6],
    [74, 2], [73, 1], [74, 2], [69, 1], [70, 1], [69, 1], [70, 1], [67, 3], [72, 2], [71, 1], [72, 2], [67, 1], [69, 1], [68, 1], [69, 1], [65, 3], [70, 1], [69, 1], [67, 1], [65, 1], [64, 1], [62, 1], [61, 2], [69, 1], [61, 1], [64, 1], [69, 1], [62, 3], [50, 3]];
  E.fiddler = {
    name: 'The Fiddler', line: 'While he plays, they dance. The ones you shoot stop dancing.', len: 24, w: 1.2, R: 11,
    spot: (H) => { const p = H.place(6, 17, 0.6); if (!p) return null; const t = H.g.targetFor(p); return { x: p.x, z: p.z, a: r2(t ? Math.atan2(t.pos.x - p.x, t.pos.z - p.z) : 0) }; },
    go(H, c) { const m = c.m = fiddler(); m.root.position.set(c.x, 0, c.z); m.root.rotation.y = c.a; m.root.scale.setScalar(0.01); H.g.scene.add(m.root); c.objs.push(m.root); c.nT = 1.4; c.ni = 0; c.bowK = 0; c.bowD = 1; c.paid = 0; H.block(c, c.x, c.z, 0.36); H.mark(c, '♪'); H.poof(c.x, c.z); },
    update(H, c, dt) {
      const g = H.g, m = c.m, J = m.J, out = clamp((c.len - c.T) / 0.5, 0, 1), k = ease(clamp(c.T / 0.6, 0, 1)) * out; m.root.scale.setScalar(Math.max(0.01, k)); if (out < 1 && !c.gone) { c.gone = 1; H.poof(c.x, c.z); }
      c.nT -= dt; const on = c.T > 1.2 && c.T < c.len - 1.2; // one note after the other, a stroke of the bow for each
      if (on && c.nT <= 0) { const [n, l] = REEL[c.ni++ % REEL.length], d = l * 0.148; c.nT += Math.max(0.05, d); if (c.nT < -0.3) c.nT = 0; c.bowD = -c.bowD; c.bl = d; c.bt = 0; c.n = n; const v = H.near(c, 30); if (v > 0.02) SS.Audio.fiddle(440 * Math.pow(2, (n - 69) / 12), d * 1.06, 0.2 * v, { x: c.x, y: 1.1, z: c.z }, c.ni % 3 === 1); }
      c.bt = (c.bt || 0) + dt; const b = c.bowD * (0.5 - clamp(c.bt / (c.bl || 0.2), 0, 1)) * (on ? 1 : 0), bt = c.T * 6.7 / 1; c.bowK = lerp(c.bowK, b, 1 - Math.exp(-26 * dt));
      J.hips.rotation.y = Math.sin(bt * 0.5) * 0.05; J.spine.rotation.set(0.1 + Math.sin(bt) * 0.03, 0.1 + c.bowK * 0.12, Math.sin(bt * 0.5) * 0.07); J.head.rotation.set(0.14 + Math.sin(bt) * 0.06, 0.42 + Math.sin(c.T * 0.6) * 0.12, -0.24); J.jaw.rotation.x = 0.06 + Math.max(0, Math.sin(bt)) * 0.12; J.tail.rotation.x = -0.12 + Math.sin(bt * 0.5 + 1) * 0.12; J.ftR.rotation.x = -Math.max(0, Math.sin(bt)) * 0.5; J.knR.rotation.x = 1.3;
      J.fid.updateMatrix(); reach(J.shL, J.elL, 0.27, 0.285, _a.set(0.012, -0.03, 0.43 - ((c.n || 62) % 5) * 0.022).applyMatrix4(J.fid.matrix), _b.set(0.5, -1, -0.1)); // one hand on the neck of it, the fingers running
      reach(J.shR, J.elR, 0.27, 0.285, _a.set(-0.3 - c.bowK * 0.4, 0.06, 0.155).applyMatrix4(J.fid.matrix), _b.set(-0.8, -0.7, -0.2)); // the bow hand goes out and comes back
      m.root.updateMatrixWorld(true); J.haR.getWorldPosition(_a); J.fid.localToWorld(_b.set(0, 0.045, 0.16)); m.root.worldToLocal(_a); m.root.worldToLocal(_b); const d = _z.copy(_b).sub(_a), L = d.length() || 1; J.bow.position.copy(_a).addScaledVector(d, 0.27 / L); J.bow.quaternion.setFromUnitVectors(_D.set(0, 0, 1), d.normalize());
      if (c.mk) { if (c.T > c.len - 1) { c.mk.remove(); c.mk = null; } else c.mk.at(c.x, 1.9, c.z, `${Math.ceil(c.len - c.T)} s`); }
      const G = glow(g); if (G && on && Math.random() < dt * 5) { const a = rand(0, 6.28); G.emit(_a.set(c.x + Math.sin(a) * 0.4, 1.2, c.z + Math.cos(a) * 0.4), _b.set(Math.sin(a) * 0.4, rand(0.3, 0.8), Math.cos(a) * 0.4), rand(1, 2), rand(0.03, 0.06), 0xffb060, { drag: 0.5 }); }
    },
    holds: (H, c, z) => (c.T > 1.2 && c.T < c.len - 0.8 && Math.hypot(z.pos.x - c.x, z.pos.z - c.z) < 11 ? 'dance' : null),
    near: (H, c, p) => c.T > 1 && c.T < c.len - 1.5 && c.paid < 2 && Math.hypot(p.x - c.x, p.z - c.z) < 1.7,
    prompt: (H, c) => `<kbd>E</kbd> Pay the <b>fiddler</b> <span>${H.fee(c)} points — he plays on</span>`,
    pay: (H, c) => H.fee(c),
    used(H, c, n, by) { if (c.paid >= 2) return; H.tell('paid', { by }); },
    ev(H, c, n) { if (n === 'paid') { c.paid++; c.len += 13; SS.Audio.coin(); H.cap('He tips his hat', 'And plays on.'); } },
  };

  // ---------- LIGHTS OUT ----------
  E.dark = {
    name: 'Lights Out', line: 'Look for their eyes. What you kill in the dark pays double.', len: 18, w: 1,
    can: (H) => H.g.mode.id !== 'candle' && !(H.g.md && H.g.mode.id === 'dawn' && (H.g.md.h === 3 || H.g.md.T > 380)),
    go(H, c) {
      const g = H.g, N = 48, P = c.P = new Float32Array(N * 6).fill(-99), B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.BufferAttribute(P, 3)); c.eyes = new THREE.Points(B, new THREE.PointsMaterial({ map: tex().dot, size: 0.062, color: 0xffb070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); c.eyes.frustumCulled = false; g.scene.add(c.eyes); c.objs.push(c.eyes); c.N = N;
      SS.Audio.hpPower(false); c.fog = g.scene.fog.color.clone(); c.dome = g.sky && g.sky.dome && g.sky.dome.visible; g.bounty = Math.max(g.bounty, c.len);
    },
    update(H, c, dt) {
      const g = H.g, t = c.T, e = c.len - t, fl = (x) => (Math.sin(x * 61) * Math.sin(x * 23) > 0.1 ? 1 : 0.1); // it goes with a flicker, and comes back with one
      const k = t < 0.9 ? fl(t) : e < 1.1 ? fl(e) : 0.07; H.dimK = k; const off = k < 0.5; if (g.sky && g.sky.dome && c.dome) g.sky.dome.visible = !off; g.scene.fog.color.copy(c.fog).multiplyScalar(off ? 0.12 : 1); if (g.scene.background && g.scene.background.isColor) { if (!c.bg) c.bg = g.scene.background.clone(); g.scene.background.copy(c.bg).multiplyScalar(off ? 0.12 : 1); }
      let n = 0; const P = c.P; for (const z of g.zombies) { if (z.state === 'dead' || z.hidden || z.gone || n >= c.N || !z.J.head || !z.J.head.visible) continue; const hd = z.J.head; hd.updateWorldMatrix(true, false); for (const s of [-1, 1]) { _a.set(s * 0.036, 0.03, 0.105).applyMatrix4(hd.matrixWorld); P[n * 6 + (s > 0 ? 3 : 0)] = _a.x; P[n * 6 + (s > 0 ? 4 : 1)] = _a.y; P[n * 6 + (s > 0 ? 5 : 2)] = _a.z; } n++; }
      for (let i = n * 6; i < (c.n || 0) * 6; i++) P[i] = -99; c.n = n; c.eyes.geometry.attributes.position.needsUpdate = true; c.eyes.material.opacity = lerp(c.eyes.material.opacity, off ? 1 : 0, 1 - Math.exp(-5 * dt)); if (e < 0.9 && !c.back) { c.back = 1; SS.Audio.hpPower(true); }
    },
    end(H, c) { const g = H.g; H.dimK = 1; g.scene.fog.color.copy(c.fog); if (c.bg) g.scene.background.copy(c.bg); if (g.sky && g.sky.dome && c.dome) g.sky.dome.visible = true; },
  };

  // ---------- THE PROCESSION: a funeral, a hundred years late, straight through the walls ----------
  const MOURN = [[-0.55, 0], [0.55, 0], [-0.62, -1.7], [0.62, -1.7], [-0.62, -3.1], [0.62, -3.1], [-0.55, -4.7], [0.55, -4.7]];
  function mourner() {
    return geo('hpMourner', () => {
      const L = (pts, n = 18) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), parts = [];
      parts.push(L([[0.36, 0], [0.33, 0.12], [0.27, 0.6], [0.215, 1.0], [0.205, 1.2], [0.225, 1.34], [0.17, 1.44], [0.075, 1.49]])); const hood = new THREE.SphereGeometry(0.155, 16, 12, PI * 0.86, PI * 1.28); hood.scale(0.92, 1.14, 1.08); hood.translate(0, 1.6, 0); parts.push(hood); const tip = new THREE.ConeGeometry(0.075, 0.2, 10); tip.rotateX(-2.25); tip.translate(0, 1.66, -0.19); parts.push(tip);
      for (const s of [-1, 1]) { const a = new THREE.CylinderGeometry(0.05, 0.085, 0.36, 10, 1, true); a.rotateX(-1.15); a.rotateY(-s * 0.5); a.translate(s * 0.13, 1.16, 0.2); parts.push(a); } const cd = new THREE.CylinderGeometry(0.014, 0.016, 0.22, 8); cd.translate(0, 1.23, 0.34); parts.push(cd);
      let n = 0; const G = parts.map((p) => (p.index ? p.toNonIndexed() : p)); for (const p of G) n += p.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let k = 0; for (const p of G) { pos.set(p.attributes.position.array, k); nor.set(p.attributes.normal.array, k); k += p.attributes.position.array.length; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return o;
    });
  }
  E.funeral = {
    name: 'A Funeral', line: 'Walk with them and nothing touches you. Hold your fire.', len: 32, w: 1,
    spot: (H) => { const g = H.g, t = pick(g.targets()); if (!t) return null; const a = rand(0, PI * 2), o = rand(1.6, 3) * (Math.random() < 0.5 ? 1 : -1); return { x: r2(t.pos.x + Math.cos(a) * o), z: r2(t.pos.z - Math.sin(a) * o), a: r2(a) }; },
    go(H, c) {
      const g = H.g, M = c.M = ghostMat(0x9cc2d8, 0.52), grp = c.grp = new THREE.Group(); g.scene.add(grp); c.objs.push(grp); c.who = MOURN.map(([x, z], i) => { const m = new THREE.Mesh(mourner(), M); m.position.set(x, 0, z); m.scale.setScalar([0.98, 1.03, 1, 1.05, 1.02, 0.97, 0.8, 1.02][i]); m.frustumCulled = false; grp.add(veil(m)); return m; });
      const cof = geo('hpCoffin', () => { const s = new THREE.Shape([[-0.16, -0.9], [0.16, -0.9], [0.3, 0.42], [0.19, 0.9], [-0.19, 0.9], [-0.3, 0.42]].map(([x, y]) => new THREE.Vector2(x, y))), e = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); e.rotateX(-PI / 2); return e; }); c.cof = new THREE.Mesh(cof, M); c.cof.position.set(0, 1.42, -2.4); c.cof.rotation.y = PI; c.cof.frustumCulled = false; grp.add(veil(c.cof));
      c.sT = 0.5; c.bT = 2; c.s = -21; c.cx = c.x; c.cz = c.z;
    },
    update(H, c, dt) {
      const g = H.g, sn = Math.sin(c.a), cs = Math.cos(c.a), ang = c.angry !== undefined; if (!ang) c.s += dt * 1.34; else c.angry += dt; c.cx = c.x + sn * (c.s - 2.4); c.cz = c.z + cs * (c.s - 2.4); c.grp.position.set(c.x + sn * c.s, 0, c.z + cs * c.s); c.grp.rotation.y = c.a;
      const k = clamp(c.T / 2.5, 0, 1) * clamp((c.len - c.T) / 2.5, 0, 1) * (ang ? (c.angry < 1.5 ? 1.6 : Math.max(0, 1.6 - (c.angry - 1.5) * 4)) : 1); c.M.uniforms.k.value = k * 0.95; c.M.uniforms.t.value = c.T; if (ang) c.M.uniforms.c.value.setHex(0xff4a38);
      const G = glow(g); c.who.forEach((m, i) => { const w = c.T * 4.4 + (i % 2) * 0.4; m.position.y = Math.abs(Math.sin(w)) * 0.028; m.rotation.z = Math.sin(w) * 0.025; m.rotation.x = 0.07; if (ang) m.rotation.y = turn(m.rotation.y, Math.atan2(c.tx - c.grp.position.x, c.tz - c.grp.position.z) - c.a, 1 - Math.exp(-7 * dt)); else if (G && k > 0.15 && Math.random() < 0.45) { m.localToWorld(_a.set(0, 1.37, 0.34)); G.emit(_a, _b.set(rand(-0.05, 0.05), rand(0.15, 0.35), rand(-0.05, 0.05)), 0.24, rand(0.05, 0.1) * k, 0xffb45a, { a: 0.9 }); } });
      if (ang) { if (c.angry > 2) c.T = Math.max(c.T, c.len); return; }
      const v = H.near({ x: c.cx, z: c.cz }, 26) * k; c.sT -= dt; if (c.sT <= 0) { c.sT = 4.4; if (v > 0.03) SS.Audio.hpDirge(v, { x: c.cx, y: 1.4, z: c.cz }, (c.vs = (c.vs || 0) + 1)); } c.bT -= dt; if (c.bT <= 0) { c.bT = 6.6; if (v > 0.03) SS.Audio.hpHandbell(v, { x: c.cx, y: 1.2, z: c.cz }); }
      const p = g.player; if (!g.isOut() && k > 0.4 && Math.hypot(p.pos.x - c.cx, p.pos.z - c.cz) < 3.6) { p.hp = Math.min(p.maxHp, p.hp + 7 * dt); if (!c.with) { c.with = 1; g.toast('THEY LET YOU WALK WITH THEM'); if (g.talk) g.talk.ev('funeral'); } }
    },
    holds: (H, c, z) => (c.angry === undefined && c.T > 1.5 && c.T < c.len - 1.5 && Math.hypot(z.pos.x - c.cx, z.pos.z - c.cz) < 7 ? 'bow' : null),
    shot(H, c) { const p = H.g.player.pos; if (c.angry === undefined && c.T > 2 && c.T < c.len - 2.5 && Math.hypot(p.x - c.cx, p.z - c.cz) < 11) H.ask('shot'); },
    used(H, c, n, by) { if (n !== 'shot' || c.angry !== undefined) return; H.tell('shot', { by }); for (const z of H.g.zombies) if (z.state !== 'dead') z.buff = Math.max(z.buff, 8); },
    ev(H, c, n, o) { const w = H.who(o.by); c.angry = 0; c.tx = w ? w.x : c.cx; c.tz = w ? w.z : c.cz; SS.Audio.hpWail(1, { x: c.cx, y: 1.5, z: c.cz }); H.cap('You should not have done that', 'They told the others.'); H.g.shake = Math.max(H.g.shake, 0.5); },
  };

  // ---------- THE BELL: when it tolls, they kneel ----------
  E.bell = {
    name: 'The Bell', line: 'When it tolls, they kneel. It only tolls three times.', len: 15.5, w: 1, can: (H) => H.g.zombies.filter((z) => z.state !== 'dead' && !z.boss).length >= 4,
    go(H, c) { c.n = 0; },
    update(H, c, dt) { const g = H.g, at = [1.1, 5.9, 10.7]; if (c.n < 3 && c.T >= at[c.n]) { c.n++; c.k = c.T; SS.Audio.hourBell(1); g.shake = Math.max(g.shake, 0.22); const G = glow(g), p = g.player.pos; for (let i = 0; G && i < 40; i++) { const a = (i / 40) * PI * 2; G.emit(_a.set(p.x + Math.sin(a), 0.15, p.z + Math.cos(a)), _b.set(Math.sin(a) * 9, 0.1, Math.cos(a) * 9), 1.3, 0.12, 0xffe2a8, { drag: 0.7, s1: 0.02, a: 0.5 }); } if (g.indoor) for (let i = 0; i < 14; i++) g.fx.dirt.emit(_a.set(p.x + rand(-5, 5), 3, p.z + rand(-5, 5)), _b.set(0, -0.2, 0), rand(1, 1.8), rand(0.008, 0.02)); } },
    holds: (H, c) => (c.k !== undefined && c.T - c.k < 3.5 ? 'kneel' : null),
  };

  // ---------- RED RAIN (only under the open sky) ----------
  E.rain = {
    name: 'Red Rain', line: 'Every kill gives you some of it back.', len: 26, w: 1.1, can: (H) => !H.g.indoor && !H.g.isRoofed(H.g.player.pos.x, H.g.player.pos.z),
    go(H, c) {
      const g = H.g, N = c.N = SS.mobile ? 220 : 620, P = c.P = new Float32Array(N * 6), B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.BufferAttribute(P, 3)); c.L = new THREE.LineSegments(B, new THREE.LineBasicMaterial({ color: 0xe0242a, transparent: true, opacity: 0, depthWrite: false, fog: true })); c.L.frustumCulled = false; g.scene.add(c.L); c.objs.push(c.L); c.dr = []; for (let i = 0; i < N; i++) c.dr.push({ x: g.camera.position.x + rand(-13, 13), y: rand(0, 13), z: g.camera.position.z + rand(-13, 13), v: rand(14, 19) }); c.fog = g.scene.fog.color.clone(); c.red = new THREE.Color(0x3a0608); c.nT = 0; c.sT = 0;
    },
    update(H, c, dt) {
      const g = H.g, cam = g.camera.position, k = clamp(c.T / 2.5, 0, 1) * clamp((c.len - c.T) / 2.5, 0, 1), P = c.P; c.L.material.opacity = 0.7 * k; g.scene.fog.color.copy(c.fog).lerp(c.red, 0.6 * k); if (g.sky && g.sky.set && g.sky.dome && g.sky.dome.visible && !(g.md && g.mode.id === 'dawn')) { if (!c.tint) c.tint = g.sky.mats[0].uniforms.uTint.value.clone(); g.sky.set('uTint', _c.setRGB(c.tint.r * (1 + 0.35 * k), c.tint.g * (1 - 0.72 * k), c.tint.b * (1 - 0.76 * k))); }
      for (let i = 0; i < c.N; i++) { const d = c.dr[i], j = i * 6; d.y -= d.v * dt; if (d.y < 0) { d.y = rand(10, 14); d.x = cam.x + rand(-13, 13); d.z = cam.z + rand(-13, 13); d.no = g.isRoofed(d.x, d.z); } P[j] = d.x; P[j + 1] = d.no ? -9 : d.y; P[j + 2] = d.z; P[j + 3] = d.x + 0.045; P[j + 4] = d.no ? -9 : d.y + 0.62; P[j + 5] = d.z + 0.02; } c.L.geometry.attributes.position.needsUpdate = true;
      c.nT -= dt; if (c.nT <= 0) { c.nT = 0.5; SS.Audio.hpRain(k); } c.sT -= dt; if (c.sT <= 0 && k > 0.3) { c.sT = 0.045; const x = cam.x + rand(-7, 7), z = cam.z + rand(-7, 7); if (!g.isRoofed(x, z)) { g.fx.blood.emit(_a.set(x, 0.03, z), _b.set(rand(-0.4, 0.4), rand(0.6, 1.3), rand(-0.4, 0.4)), 0.35, rand(0.008, 0.014)); if (Math.random() < 0.1 && !(g.town && g.town.noDirt)) g.fx.floorSplat(x, z, rand(0.2, 0.6)); } }
    },
    kill(H, c, z, head) { const p = H.g.player; if (!H.g.isOut()) p.hp = Math.min(p.maxHp, p.hp + (head ? 9 : 6)); },
    end(H, c) { const g = H.g; g.scene.fog.color.copy(c.fog); if (c.tint) g.sky.set('uTint', c.tint); },
  };

  // ---------- THE THIEF: he robs the dead, and he runs ----------
  E.thief = {
    name: 'The Thief', line: 'He robs the dead. Everything in that sack is yours if you catch him.', len: 38, w: 1.1,
    spot: (H) => { const p = H.place(9, 20, 0.4); return p && { x: p.x, z: p.z }; },
    go(H, c) { const g = H.g; if (g.isHost) { const z = c.z0 = g.spawnZombie('thief', new V3(c.x, 0, c.z)); c.id = z.id; H.send('ev', { n: 'id', o: { id: z.id } }); } H.mark(c, '◈'); },
    update(H, c) { const g = H.g, z = g.zmap[c.id]; if (!z) { if (c.id !== undefined && g.isHost && c.T > 1) c.T = c.len; return; } if (z.state === 'dead') { if (c.mk) { c.mk.remove(); c.mk = null; } if (!c.won && !z.gone) { c.won = 1; H.cap('It was all still in there', 'Rings, watches, gold teeth.'); if (g.isHost) c.len = Math.min(c.len, c.T + 3); } return; } if (c.mk) c.mk.at(z.pos.x, 2.1 * z.scale, z.pos.z); },
    ev(H, c, n, o) { if (n === 'id') c.id = o.id; else if (n === 'gone') { c.T = Math.max(c.T, c.len - 1); H.cap('He got away', 'With all of it.'); } },
    end(H, c) { const g = H.g, z = g.zmap[c.id]; if (g.isHost && z && z.state !== 'dead') { g.zfx(z, 'poof'); if (g.net) g.net.send({ t: 'zgone', id: z.id }); g.nd.vanish(z); } },
  };

  // ---------- SOMEONE IS ALIVE: get to them first. Then they fight beside you ----------
  const NAMES = ['Marlene', 'Otto', 'Juno', 'Mr. Falk', 'Ines', 'Tomasz', 'Wren', 'Dimitri', 'Paula', 'Sister Agnes', 'Kenji', 'Old Bertha', 'Milo', 'Rosalind', 'Yusuf', 'Edda'];
  const HELP = ['Over here! Please!', 'I can hear them. I can hear them eating.', 'Don\'t leave me here.', 'Is anybody alive out there?', 'I\'m hit. I can\'t get up.'];
  E.alive = {
    name: 'Someone Is Alive', line: 'They are hurt, and they are not quiet about it. Get to them first.', len: 40, w: 1.15,
    spot: (H) => { const p = H.place(11, 24, 0.5); if (!p) return null; const pool = SS.OUTFITS.filter((o) => SS.colOf(o) === 'everyday' && o.id !== SS.Save.data.equip.outfit), o = pick(pool.length ? pool : SS.OUTFITS); return { x: p.x, z: p.z, a: r2(rand(0, 6.28)), f: o.id, n: (Math.random() * NAMES.length) | 0, g: pick(['pistol', 'smg', 'shotgun', 'revolver']) }; },
    go(H, c) {
      const g = H.g, h = SS.buildPlayer(c.f, 'none', 'none'), J = h.J; g.scene.add(h.root); c.objs.push(h.root); const O = SS.OUTFITS.find((o) => o.id === c.f) || {}; c.girl = O.body === 'f'; c.nm = NAMES[c.n];
      const gun = SS.seatGun(SS.buildGun(c.g, 1, null, 'world', false)); J.handR.add(gun); const n = c.npc = { id: 'npc', pos: new V3(c.x, 0, c.z), yaw: c.a, pitch: 0, walkT: 0, move: 0, dirSign: 1, sprint: false, kick: 0, reloadT: 0, reloadMax: 1, switchT: 0, knifeT: 0, deadT: 0, wType: c.g, J, root: h.root, gun, st: 'hurt', t: 0, hp: 130, max: 130, cd: 1, tx: c.x, tz: c.z, ty: c.a, mv: 0 };
      H.npc = n; H.outfit = c.f; h.root.position.set(c.x, 0, c.z); H.mark(c, '✚', 'help'); c.cT = 0.6; c.pT = 0; g.fx.floorSplat(c.x, c.z, 1.1, 'pool'); if (g.isHost) for (let i = 0; i < 2; i++) H.later(3 + i * 3, () => { const p = H.place(5, 13, 0.35, n.pos); if (p) g.spawnZombie('walker', new V3(p.x, 0, p.z)); });
    },
    update(H, c, dt) {
      const g = H.g, n = c.npc, J = n.J; n.t += dt; const near = H.near(n.pos, 24);
      if (n.st === 'hurt') { c.cT -= dt; if (c.cT <= 0) { c.cT = rand(5, 7.5); c.hi = c.hi === undefined ? (Math.random() * HELP.length) | 0 : (c.hi + 1) % HELP.length; if (g.talk) g.talk.line(c.nm, HELP[c.hi], c.girl ? 'girl' : 'man', { x: n.pos.x, y: 0.8, z: n.pos.z }, 0.35 + 0.65 * near); } }
      if (!g.isHost) { const k = 1 - Math.exp(-11 * dt), ox = n.pos.x, oz = n.pos.z; n.pos.x += (n.tx - n.pos.x) * k; n.pos.z += (n.tz - n.pos.z) * k; n.yaw = turn(n.yaw, n.ty, k); n.walkT += Math.hypot(n.pos.x - ox, n.pos.z - oz) * 2.3; n.move = lerp(n.move, n.mv, 1 - Math.exp(-10 * dt)); }
      n.kick = Math.max(0, n.kick - dt * 2);
      if (n.st === 'fight' || n.st === 'leave') { g.poseAvatar(n, J, n.root, false, false); if (n.st === 'leave') n.root.visible = n.t < 4.6; }
      else if (n.st === 'dead') g.poseAvatar(Object.assign(n, { deadT: n.t }), J, n.root, true, false);
      else { // on the floor, back against nothing, a hand on the wound; then up
        const u = n.st === 'up' ? ease(clamp(n.t / 1.3, 0, 1)) : 0, b = Math.sin(c.T * 2.6) * 0.03, r = n.root; if (u >= 1) return; g.poseAvatar(n, J, r, false, false); const L = (j, x, y, z) => { j.rotation.x = lerp(x, j.rotation.x, u); j.rotation.y = lerp(y, j.rotation.y, u); j.rotation.z = lerp(z, j.rotation.z, u); };
        J.hips.position.y = lerp(0.17, J.hips.position.y, u); L(J.thL, -1.48, 0, 0.12); L(J.thR, -1.9, 0, -0.14); L(J.knL, 0.12, 0, 0); L(J.knR, 1.05, 0, 0); L(J.spine, -0.18 + b, 0, 0.12); L(J.head, 0.18 + Math.sin(c.T * 0.9) * 0.1, Math.sin(c.T * 0.5) * 0.3, -0.1); L(J.shL, -0.7, 0, -0.5); L(J.elL, -1.5, 0, 0); L(J.shR, -0.35, 0, -0.35); L(J.elR, -0.35, 0, 0); if (Math.random() < dt * 2) g.fx.blood.emit(_a.set(n.pos.x, 0.35, n.pos.z), _b.set(rand(-0.2, 0.2), 0, rand(-0.2, 0.2)), 0.6, 0.012);
      }
      if (c.mk) { if (n.st === 'leave' || n.st === 'dead') { c.mk.remove(); c.mk = null; } else c.mk.at(n.pos.x, n.st === 'fight' ? 2.1 : 1.3, n.pos.z, n.st === 'hurt' ? `${Math.ceil(c.len - c.T)} s` : c.nm); }
    },
    host(H, c, dt) {
      const g = H.g, n = c.npc, tell = (st) => { n.st = st; n.t = 0; H.tell('st', { s: st }); };
      if (n.st === 'hurt' && c.T > c.len - 0.4) { tell('dead'); c.len = c.T + 3.4; }
      else if (n.st === 'up' && n.t > 1.4) { tell('fight'); n.until = 46; c.len = c.T + 60; }
      else if (n.st === 'fight') { this.fight(H, c, n, dt); if (n.t > n.until && !g.zombies.some((z) => z.state !== 'dead' && Math.hypot(z.pos.x - n.pos.x, z.pos.z - n.pos.z) < 4)) { tell('leave'); c.len = c.T + 5; c.F = null; H.gift(n.pos.x - Math.sin(n.yaw) * 0.8, n.pos.z - Math.cos(n.yaw) * 0.8); } }
      else if (n.st === 'leave') { if (!c.F) { const p = H.place(18, 60, 0.3, n.pos) || { x: n.pos.x, z: n.pos.z }; c.F = fieldTo(g, null, p.x, p.z); } this.step(g, n, c.F, dt, 4.4); }
      else if (n.st === 'dead' && n.t > 2.6 && !c.turned) { c.turned = 1; const z = g.spawnZombie('turned', new V3(n.pos.x, 0, n.pos.z)); z.face = n.yaw + PI; }
      c.pT -= dt; if (c.pT <= 0 && g.net) { c.pT = 0.12; H.send('ev', { n: 'p', o: { x: r2(n.pos.x), z: r2(n.pos.z), y: r2(n.yaw), m: n.move > 0.4 ? 1 : 0, h: Math.round(n.hp) } }); }
    },
    step(g, n, F, dt, spd) { const w = along(g, F, n.pos.x, n.pos.z, 0.25); if (!w) { n.move = lerp(n.move, 0, 1 - Math.exp(-8 * dt)); return; } const a = Math.atan2(w.x - n.pos.x, w.z - n.pos.z), ox = n.pos.x, oz = n.pos.z; n.yaw = turn(n.yaw, a + PI, 1 - Math.exp(-8 * dt)); g.moveCircle(n.pos, Math.sin(a) * spd * dt, Math.cos(a) * spd * dt, 0.28); n.walkT += Math.hypot(n.pos.x - ox, n.pos.z - oz) * 2.3; n.move = lerp(n.move, 1, 1 - Math.exp(-8 * dt)); n.sprint = spd > 4; n.dirSign = 1; },
    fight(H, c, n, dt) {
      const g = H.g, W = { pistol: [0.5, 0.42, 1], revolver: [0.75, 0.75, 1], smg: [0.13, 0.13, 1], shotgun: [1.05, 0.24, 5] }[n.wType] || [0.5, 0.4, 1]; n.cd -= dt; let who = null, wd = 1e9; const pl = g.targets().filter((t) => t.id !== 'npc').reduce((b, t) => { const d = Math.hypot(t.pos.x - n.pos.x, t.pos.z - n.pos.z); if (d < wd) { wd = d; return t; } return b; }, null);
      let best = 15; for (const z of g.zombies) { if (z.state === 'dead' || z.ally || z.hidden || z.t.ghost || z.t.extra) continue; const d = Math.hypot(z.pos.x - n.pos.x, z.pos.z - n.pos.z); if (d < best && g.clearLine(n.pos.x, n.pos.z, z.pos.x, z.pos.z)) { best = d; who = z; } }
      let mx = 0, mz = 0, spd = 0; if (who && best < 2.4) { const l = best || 1; mx = -(who.pos.x - n.pos.x) / l; mz = -(who.pos.z - n.pos.z) / l; spd = 2.6; } // backs off when one gets close
      else if (pl && (wd > 5.5 || (c.fol && wd > 3))) { c.fol = 1; c.fT = (c.fT || 0) - dt; if (c.fT <= 0 || !c.F) { c.fT = 0.4; c.F = fieldTo(g, c.F, pl.pos.x, pl.pos.z); } if (!who || wd > 9) { this.step(g, n, c.F, dt, wd > 9 ? 5 : 3.4); return; } const w = along(g, c.F, n.pos.x, n.pos.z, 0.25); if (w) { const l = Math.hypot(w.x - n.pos.x, w.z - n.pos.z) || 1; mx = (w.x - n.pos.x) / l; mz = (w.z - n.pos.z) / l; spd = 2.8; } } else c.fol = 0;
      n.sprint = false; if (spd) { const ox = n.pos.x, oz = n.pos.z; g.moveCircle(n.pos, mx * spd * dt, mz * spd * dt, 0.28); const l = Math.hypot(n.pos.x - ox, n.pos.z - oz); n.walkT += l * 2.3; n.dirSign = mx * -Math.sin(n.yaw) + mz * -Math.cos(n.yaw) < 0 ? -1 : 1; } n.move = lerp(n.move, spd ? 1 : 0, 1 - Math.exp(-9 * dt));
      if (who) { n.yaw = turn(n.yaw, Math.atan2(who.pos.x - n.pos.x, who.pos.z - n.pos.z) + PI, 1 - Math.exp(-12 * dt)); if (n.cd <= 0) { n.cd = W[0] * rand(0.9, 1.3); H.tell('sh', { id: who.id }); const c1 = new V3(); (Math.random() < 0.25 ? who.J.head : who.J.chest).getWorldPosition(c1); who.damage(Math.round(g.zombieHp(g.wave) * W[1] * (W[2] > 1 ? clamp(1.7 - best / 8, 0.4, 1.6) * 2.4 : 1) * (who.boss ? 0.6 : 1)), 'body', c1, new V3(who.pos.x - n.pos.x, 0, who.pos.z - n.pos.z).normalize(), best, 'npc'); } }
      else if (pl) n.yaw = turn(n.yaw, Math.atan2(pl.pos.x - n.pos.x, pl.pos.z - n.pos.z) + PI, 1 - Math.exp(-2 * dt));
    },
    near: (H, c, p) => c.npc.st === 'hurt' && c.T > 0.6 && Math.hypot(p.x - c.npc.pos.x, p.z - c.npc.pos.z) < 1.6,
    prompt: (H, c) => `<kbd>E</kbd> Help <b>${c.nm}</b> up`,
    used(H, c, n, by) { if (c.npc.st !== 'hurt') return; c.npc.st = 'up'; c.npc.t = 0; c.len = c.T + 60; H.tell('st', { s: 'up', by }); },
    ev(H, c, n, o) {
      const g = H.g, N = c.npc, say = (t, v = 1) => g.talk && g.talk.line(c.nm, t, c.girl ? 'girl' : 'man', { x: N.pos.x, y: 1.6, z: N.pos.z }, v);
      if (n === 'p') { N.tx = o.x; N.tz = o.z; N.ty = o.y; N.mv = o.m; N.hp = o.h; return; }
      if (n === 'sh') { const z = g.zmap[o.id]; N.kick = 0.12; const v = H.near(N.pos, 30); SS.Audio.shot(SS.WEAPONS[N.wType].sound, 0.45 * v, { x: N.pos.x, y: 1.4, z: N.pos.z }); if (N.gun.userData.muzzle) { N.gun.userData.muzzle.getWorldPosition(_a); const G = glow(g); if (G) G.emit(_a, _b.set(0, 0, 0), 0.07, 0.5, 0xffc070, { a: 0.9 }); if (z) { z.J.chest.getWorldPosition(_b); g.fx.tracer(_a.clone(), _b.clone()); } } return; }
      if (n === 'st') {
        if (!g.isHost || o.s === 'up') { N.st = o.s; N.t = 0; }
        if (o.s === 'up') { SS.Audio.hpBandage(H.near(N.pos, 20), { x: N.pos.x, y: 0.6, z: N.pos.z }); say(pick(['Thank you. Thank you.', 'I thought I was the last one.', 'You\'re real. You\'re really real.', 'I owe you. I mean it.'])); H.cap(`${c.nm} is with you`, 'Not for long. Keep them alive.'); if (o.by === g.myId) g.addPoints(400, 'NOT TODAY'); }
        else if (o.s === 'leave') { say(pick(['There\'s somebody I have to find. Take this.', 'This is where I go the other way. Good luck.', 'I heard a car. I have to try. Here, take this.'])); H.cap(`${c.nm} moves on`, 'They left you something.'); }
        else if (o.s === 'dead') { SS.Audio.death(c.girl); H.cap(`${c.nm} is dead`, 'For now.'); g.fx.floorSplat(N.pos.x, N.pos.z, 1.8, 'pool'); if (H.npc === N) H.npc = null; }
        if (o.s === 'leave' && H.npc === N) H.npc = null;
      }
    },
    end(H, c) { if (H.npc === c.npc) H.npc = null; },
  };

  // ---------- the bodies of those two ----------
  SS.ZOMBIES.thief = { name: 'The Thief', hp: 2.4, speed: 4.3, dmg: 0, scale: 0.9, points: 700, extra: true };
  SS.ZOMBIES.turned = { name: 'Someone You Knew', hp: 1.6, speed: 2.5, dmg: 1.2, scale: 1, points: 250 };
  let TM = null;
  const thMats = () => TM || (TM = { skin: std(0x7c8474, SS.skinTex(0xffffff, true), 0.6), coat: std(0x6c6660, SS.fabricTex(0x4a3c2e, 'patched', 1.4), 0.95), trs: std(0xffffff, SS.fabricTex(0x1f1d22, 'plain', 1.2), 0.95), hat: std(0x17130f, null, 0.75), band: std(0x5a1a14, null, 0.8), sack: std(0x5c5348, SS.fabricTex(0x7a6444, 'patched', 0.8), 1), rope: std(0x5e5034, null, 0.95), gold: std(0xd8a43a, null, 0.24, { metalness: 0.95, emissive: 0x2a1a00 }), pearl: std(0x8c8880, null, 0.25), eye: new THREE.MeshBasicMaterial({ color: 0xffd060 }), dark: std(0x080605, null, 0.9) });
  SS.ZKIND.thief = {
    noDirt: true,
    look() { const M = thMats(); return { skin: M.skin, top: M.coat, legs: M.trs, hairStyle: 'bald', pupil: M.eye, faceVar: 0, long: true }; },
    build(h) {
      const M = thMats(), J = h.J, hat = new THREE.Group(); hat.position.set(0, 0.118, -0.005); hat.rotation.set(-0.12, 0, 0.12); J.head.add(hat); mk(hat, CYL(), M.hat, 0, 0, 0, 0, 0, 0, 0.158, 0.012, 0.165); mk(hat, BALL(), M.hat, 0, 0.012, 0, 0, 0, 0, 0.108, 0.1, 0.116); mk(hat, CYL(), M.band, 0, 0.018, 0, 0, 0, 0, 0.11, 0.024, 0.118); // a dead man's bowler
      for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2, t = mk(J.hips, BOX(), M.coat, Math.sin(a) * 0.17, -0.2, Math.cos(a) * 0.13, -Math.cos(a) * 0.14, a, 0, 0.16, 0.42, 0.014); t.rotation.order = 'YXZ'; t.rotation.set(0.12, a, 0); } // the coat's skirts
      const s = J.sack = new THREE.Group(); s.position.set(-0.02, 0.24, -0.27); J.chest.add(s); mk(s, geo('hpSack', () => { const g = new THREE.SphereGeometry(0.27, 18, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 19 + z * 7) * 0.04 + Math.sin(y * 17 + x * 9) * 0.035, up = y > 0 ? 1 - Math.pow(y / 0.27, 2) * 0.34 : 1 + 0.08; p.setXYZ(i, x * k * up, y * (y > 0 ? 1.28 : 0.92), z * k * up * 0.92); } g.computeVertexNormals(); return g; }), M.sack, 0, -0.06, 0); mk(s, geo('hpKnot', () => new THREE.TorusGeometry(0.075, 0.02, 7, 16).rotateX(PI / 2)), M.rope, 0, 0.26, 0); mk(s, BALL(), M.sack, 0, 0.32, 0, 0, 0, 0, 0.1, 0.07, 0.1);
      mk(s, CYL(), M.gold, 0.12, 0.33, 0.02, 0.3, 0, -0.5, 0.009, 0.3, 0.009); for (const q of [-1, 1]) mk(s, geo('hpArmC', () => new THREE.TorusGeometry(0.05, 0.007, 6, 14, PI)), M.gold, 0.19 + q * 0.045, 0.43 - q * 0.02, 0.05, 0, 0, PI - 0.5); for (let i = 0; i < 3; i++) mk(s, CYL(), M.pearl, 0.15 + i * 0.045, 0.5 - i * 0.026, 0.055, 0.2, 0, -0.4, 0.011, 0.07, 0.011); // somebody's candlestick
      for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 1.1 - 0.5; mk(s, BALL(), M.pearl, 0.16 + Math.sin(a) * 0.1, -0.02 - Math.cos(a) * 0.14 + 0.1, -0.17 - Math.sin(i) * 0.01, 0, 0, 0, 0.013).castShadow = false; } mk(s, CYL(), M.gold, -0.17, 0.02, 0.16, PI / 2, 0.6, 0, 0.042, 0.014, 0.042); // pearls, a pocket watch
      for (let i = 0; i < 4; i++) mk(J.chest, geo('hpChain', () => new THREE.TorusGeometry(0.05, 0.0045, 5, 16, PI)), M.gold, 0.04 - i * 0.03, 0.12 - i * 0.045, 0.142, 0.1, 0, PI + 0.2, 1.1 + i * 0.12); for (const k of ['L', 'R']) for (let i = 0; i < 3; i++) mk(J['hand' + k], geo('hpRing', () => new THREE.TorusGeometry(0.011, 0.0035, 5, 10)), M.gold, 0.004, -0.092, (i - 1) * 0.02, PI / 2, 0, 0).castShadow = false;
    },
    init(z) { z.root.position.y = 0; z.set('chase'); z.gait = 'none'; z.limp = false; z.armsUp = false; z.goT = 0; z.giT = 1; z.dropT = 0; },
    think(z, dt) {
      const g = z.g, H = g.hap, T = g.targets().filter((t) => t.id !== 'npc'), nd = T.reduce((m, t) => Math.min(m, Math.hypot(t.pos.x - z.pos.x, t.pos.z - z.pos.z)), 99); z.goT -= dt;
      if (!z.F || z.goT <= 0 || flowAt(g, z.F, z.pos.x, z.pos.z) <= 0 || (nd < 4.5 && z.goT < 2)) { // somewhere far from everybody, and not past them to get there
        let best = null, bs = -1e9; for (let k = 0; k < 26; k++) { const f = pick(g.floors), x = f.c * S, y = f.r * S, d = T.reduce((m, t) => Math.min(m, Math.hypot(t.pos.x - x, t.pos.z - y)), 99), me = Math.hypot(x - z.pos.x, y - z.pos.z); if (me < 6 || me > 34 || flowAt(g, g.flow, x, y) < 0) continue; let past = 0; for (const t of T) { const dx = x - z.pos.x, dz = y - z.pos.z, q = clamp(((t.pos.x - z.pos.x) * dx + (t.pos.z - z.pos.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); past = Math.max(past, 6 - Math.hypot(z.pos.x + dx * q - t.pos.x, z.pos.z + dz * q - t.pos.z)); } const s = Math.min(d, 24) - past * 4 + rand(0, 5); if (s > bs) { bs = s; best = [x, y]; } }
        if (best) z.F = fieldTo(g, z.F, best[0], best[1]); z.goT = rand(4, 7);
      }
      const w = z.F && along(g, z.F, z.pos.x, z.pos.z, 0.25); if (w) { const L = Math.hypot(w.x - z.pos.x, w.z - z.pos.z), a = g.steer(z, Math.atan2(w.x - z.pos.x, w.z - z.pos.z), 0.25, L), v = z.speed * (nd < 5 ? 1.18 : nd > 15 ? 0.55 : 0.95) * (z.stag > 0 ? 0.5 : 1) * (z.slowT > 0 ? 0.4 : 1) * (g.frozen > 0 ? 0.35 : 1); z.face = turn(z.face, a, 1 - Math.exp(-9 * dt)); g.moveCircle(z.pos, Math.sin(a) * v * dt, Math.cos(a) * v * dt, 0.25); z.anim += dt * v * 2.1; if (z.sideT > 0) z.sideT -= dt; } else z.goT = Math.min(z.goT, 0.4);
      z.giT -= dt; if (z.giT <= 0) { z.giT = rand(3, 5.5); g.zfx(z, 'giggle'); } return true;
    },
    hurt(z, dmg, part, by) { const g = z.g; if (g.clock > z.dropT) { z.dropT = g.clock + 0.28; g.zfx(z, 'drop'); if (by === g.myId) g.addPoints(40, ''); } return dmg; },
    kill(z) { const g = z.g; coins(g, z.pos, 26); if (g.isHost) { g.spawnLoot('bounty', z.pos.x, z.pos.z, {}); g.spawnLoot('ammo', z.pos.x + 0.6, z.pos.z, {}); if (g.hap) g.hap.gift(z.pos.x - 0.7, z.pos.z); } SS.Audio.coin(); return false; },
    fx(z, k, m, near, pan) { if (k === 'giggle') { SS.Audio.hpSnigger(near, pan); return true; } if (k === 'drop') { coins(z.g, z.pos, 5); if (near > 0.3) SS.Audio.coin(); return true; } if (k === 'poof') { if (z.g.hap) z.g.hap.poof(z.pos.x, z.pos.z); SS.Audio.hpSnigger(near, pan); return true; } return false; },
    pose(z, J, r, dt) { // bent under the sack, on tiptoe, knees high, looking back over his shoulder
      if (z.state === 'dead') return false; const a = z.anim, s = Math.sin(a), c = Math.cos(a); r.position.set(z.pos.x, 0, z.pos.z); r.rotation.set(0, z.face, 0); J.hips.position.set(0, 0.87 + Math.abs(c) * 0.05, 0); J.hips.rotation.set(0, -s * 0.08, 0); J.spine.rotation.set(0.62, s * 0.06, 0); J.chest.rotation.set(0.12, 0, 0); J.neck.rotation.set(0, 0, 0);
      const lp = z.g.player.pos, rel = Math.atan2(Math.sin(Math.atan2(lp.x - z.pos.x, lp.z - z.pos.z) - z.face), Math.cos(Math.atan2(lp.x - z.pos.x, lp.z - z.pos.z) - z.face)); z.lk = lerp(z.lk || 0, Math.sin(z.jawT * 0.9) > 0.1 ? clamp(rel, -1.35, 1.35) : 0, 1 - Math.exp(-7 * dt)); J.head.rotation.set(-0.5, z.lk, 0.1);
      J.thL.rotation.set(-0.35 - s * 0.95, 0, 0.06); J.thR.rotation.set(-0.35 + s * 0.95, 0, -0.06); J.knL.rotation.x = 0.55 + Math.max(0, c) * 1.25; J.knR.rotation.x = 0.55 + Math.max(0, -c) * 1.25; J.ftL.rotation.set(0.4, 0, 0); J.ftR.rotation.set(0.4, 0, 0);
      J.shR.rotation.set(-2.5, 0, 0.35 + s * 0.04); J.elR.rotation.x = -1.5; J.shL.rotation.set(-0.9 + s * 0.45, 0, 0.25); J.elL.rotation.x = -1.35; if (J.sack) { J.sack.rotation.set(-0.35 + Math.abs(c) * 0.05, 0, s * 0.09); J.sack.position.y = 0.24 + Math.abs(s) * 0.02; } if (J.jaw) J.jaw.rotation.x = 0.16 + Math.sin(z.jawT * 9) * 0.05; return true;
    },
  };
  SS.ZKIND.turned = { // whoever you did not get to in time
    noDirt: true,
    make() {
      const id = (SS.hapOutfit && SS.OUTFITS.find((o) => o.id === SS.hapOutfit) && SS.hapOutfit) || SS.OUTFITS[0].id, h = SS.buildPlayer(id, 'none', 'none', { fold: true }), cache = new Map(), Z = SS.zombieMats(), dead = new THREE.Color(0x4a5444), eye = Z.eye;
      h.root.traverse((o) => { if (!o.isMesh) return; const f = (m) => { if (!m || !m.color || m.isMeshBasicMaterial) return m; let c = cache.get(m); if (!c) { c = m.clone(); c.color.multiplyScalar(0.62); c.color.lerp(dead, 0.24); cache.set(m, c); } return c; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); });
      const hd = h.J.head; for (const q of [-1, 1]) { const e = new THREE.Mesh(geo('hpDeadEye', () => new THREE.SphereGeometry(0.0205, 12, 9)), eye); e.position.set(q * 0.037, 0.023, 0.0925); e.scale.set(1.08, 0.92, 0.6); hd.add(e); } mk(hd, BALL(), Z.blood, 0, -0.04, 0.094, 0, 0, 0, 0.034, 0.015, 0.012); mk(h.J.spine, BALL(), Z.blood, 0.04, 0.16, 0.115, 0, 0, 0, 0.075, 0.09, 0.02); h.jawBase = 0.1; return h;
    },
    init(z) { z.gait = 'reach'; z.armsUp = true; },
  };
  function coins(g, p, n) { const M = g._coinMat || (g._coinMat = SS.std(0xe0b040, null, 0.3, { plain: true })); M.metalness = 0.85; const G = geo('rainCoin', () => new THREE.CylinderGeometry(0.03, 0.03, 0.006, 12)); for (let i = 0; i < n; i++) { const m = g.fx.gib(G, M, _a.set(p.x + rand(-0.15, 0.15), 1.1, p.z + rand(-0.15, 0.15)).clone(), new V3(rand(-2.4, 2.4), rand(1.5, 4.2), rand(-2.4, 2.4)), 16, rand(3, 6)), b = g.fx.gibs[g.fx.gibs.length - 1]; if (b && b.m === m) { b.bleed = 0; b.dry = true; b.r = 0.01; } } }

  // ====================================================================================================================
  // SMALL THINGS (yours alone: nobody else sees them, and nothing comes of them)
  // ====================================================================================================================
  const WORDS = ['BEHIND YOU', 'WE COUNT TOO', 'STILL HERE', 'DO NOT SLEEP', 'IT HEARD THAT', 'SAY MY NAME', 'NOT THE LAST ONE', 'YOU DIED HERE', 'LET US IN', 'WHO IS THAT WITH YOU', 'GO BACK', 'THIS IS NOT YOUR HOUSE', 'IT KNOWS YOUR FACE', 'SMILE'];
  // letters somebody painted with a finger: strokes, not type (0..1 across, 0..1 down)
  const FINGER = { A: 'M0,1 .5,0 1,1M.2,.65 .8,.62', B: 'M0,0 0,1M0,0 .7,.08 .75,.35 0,.48M0,.48 .9,.6 .85,.92 0,1', C: 'M.95,.12 .5,0 .08,.3 .06,.7 .5,1 .95,.86', D: 'M0,0 0,1M0,0 .75,.15 .95,.5 .7,.88 0,1', E: 'M.9,0 0,.03 0,1 .92,.97M0,.5 .7,.47', F: 'M.9,0 0,.03 0,1M0,.5 .7,.46', G: 'M.95,.14 .5,0 .08,.3 .06,.72 .5,1 .92,.85 .92,.55 .55,.55', H: 'M0,0 0,1M.95,0 .95,1M0,.52 .95,.48', I: 'M.5,0 .5,1', J: 'M.8,0 .8,.75 .45,1 .08,.8', K: 'M0,0 0,1M.9,0 0,.55M.25,.42 .95,1', L: 'M0,0 0,1 .9,.97', M: 'M0,1 .06,0 .5,.62 .94,0 1,1', N: 'M0,1 .02,0 .95,1 .95,0', O: 'M.5,0 .08,.28 .06,.7 .5,1 .94,.7 .92,.28 .45,.02', P: 'M0,1 0,0 .8,.08 .85,.42 0,.55', Q: 'M.5,0 .08,.28 .06,.7 .5,1 .94,.7 .92,.28 .45,.02M.6,.72 1,1.08', R: 'M0,1 0,0 .8,.08 .85,.42 0,.55M.3,.54 .95,1', S: 'M.92,.1 .45,0 .08,.22 .5,.48 .92,.74 .5,1 .04,.88', T: 'M0,.02 1,0M.5,0 .5,1', U: 'M0,0 .04,.75 .5,1 .94,.75 .96,0', V: 'M0,0 .5,1 1,0', W: 'M0,0 .22,1 .5,.35 .78,1 1,0', X: 'M0,0 1,1M1,0 0,1', Y: 'M0,0 .5,.5 1,0M.5,.5 .5,1', Z: 'M0,.02 .95,0 0,1 1,.97', 0: 'M.5,0 .08,.28 .06,.7 .5,1 .94,.7 .92,.28 .45,.02', 1: 'M.25,.2 .55,0 .55,1', 2: 'M.08,.2 .5,0 .9,.25 0,1 1,.98', 3: 'M.1,.05 .85,.1 .4,.45 .9,.72 .5,1 .05,.9', 4: 'M.7,1 .7,0 0,.68 1,.66', 5: 'M.9,0 .15,.02 .1,.45 .8,.5 .8,.9 .05,1', 6: 'M.8,0 .15,.5 .2,.95 .8,.95 .85,.6 .2,.6', 7: 'M0,0 1,.02 .4,1', 8: 'M.5,.47 .12,.22 .5,0 .88,.22 .5,.47 .06,.76 .5,1 .94,.76 .5,.47', 9: 'M.85,.4 .2,.42 .2,.05 .8,.05 .8,1' };
  function smear(x, ch, X, Y, w, h, r, ink) { // one letter, at X, Y (its top left), w by h, the finger r wide
    for (const line of (FINGER[ch] || '').split('M').slice(1)) {
      const P = line.split(' ').map((q) => { const [a, b] = q.split(',').map(Number); return [X + a * w + rand(-0.05, 0.05) * w, Y + b * h + rand(-0.03, 0.03) * h]; }); let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      let s = 0; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], l = Math.hypot(bx - ax, by - ay); for (let d = 0; d < l; d += 1.6) { const k = d / l, q = (s + d) / (L || 1), wd = r * (1.12 - q * 0.42) * (0.92 + 0.16 * Math.sin((s + d) * 0.11 + X)); x.fillStyle = `rgba(${ink},${(0.62 - q * 0.26).toFixed(2)})`; x.beginPath(); x.arc(ax + (bx - ax) * k + rand(-0.7, 0.7), ay + (by - ay) * k + rand(-0.7, 0.7), Math.max(1, wd), 0, 7); x.fill(); } s += l; }
      for (let i = 0; i < 3; i++) { x.fillStyle = `rgba(${ink},0.7)`; x.beginPath(); x.arc(P[0][0] + rand(-r, r) * 1.8, P[0][1] + rand(-r, r) * 1.8, rand(0.8, 2.6), 0, 7); x.fill(); }
    }
  }
  SS.smear = smear;
  const TOUCH = {
    write(H) { // words, one letter after the other, on the wall in front of you
      const w = H.wall(3, 9, 0.75); if (!w) return null; const text = Math.random() < 0.16 ? `WAVE ${H.g.wave + pick([1, 2, 3])}` : pick(WORDS), W = Math.min(3.1, 0.16 * text.length + 0.5), cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const x = cv.getContext('2d'), T = new THREE.CanvasTexture(cv), M = new THREE.MeshStandardMaterial({ map: T, transparent: true, depthWrite: false, roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), m = new THREE.Mesh(new THREE.PlaneGeometry(W, W / 4), M); m.position.set(w.x + w.nx * 0.014, rand(1.45, 1.75), w.z + w.nz * 0.014); m.lookAt(m.position.x + w.nx, m.position.y, m.position.z + w.nz); m.rotateZ(rand(-0.05, 0.05)); m.renderOrder = 2; H.g.scene.add(m);
      const px = 960 / Math.max(6, text.length); let n = 0, t = 0.2, T0 = 0; const drip = []; 
      return { objs: [m], tick(dt) { T0 += dt; t -= dt; if (n < text.length && t <= 0) { t = rand(0.09, 0.2); const ch = text[n], X = 32 + n * px; const lh = Math.min(128, px * 1.75); smear(x, ch, X + px * 0.08, 104 - lh / 2 + rand(-9, 9), px * 0.66, lh * rand(0.9, 1.08), Math.max(4.5, Math.min(9, px * 0.1)), `${rand(84, 118) | 0},4,6`); if (ch !== ' ') { for (let i = 0; i < 2; i++) if (Math.random() < 0.6) drip.push({ x: X + rand(4, px * 0.7), y: 136 + rand(-24, 20), v: rand(16, 46), l: rand(24, 90), w: rand(2, 5) }); if (n % 2 === 0) SS.Audio.hpScrape(0.5, { x: m.position.x, y: 1.6, z: m.position.z }); } n++; T.needsUpdate = true; } for (const d of drip) if (d.l > 0) { const s = d.v * dt; x.fillStyle = 'rgba(96,3,5,0.9)'; x.fillRect(d.x, d.y, d.w, s + 1.5); d.y += s; d.l -= s; d.v *= 0.995; T.needsUpdate = true; } M.opacity = clamp((16 - T0) / 3, 0, 1); return T0 < 16; }, done() { T.dispose(); M.dispose(); m.geometry.dispose(); } };
    },
    prints(H) { // hands, one after the other, along the wall, toward you
      const w = H.wall(4, 10, 0.4); if (!w) return null; const g = H.g, tx = -w.nz, tz = w.nx, p = g.player.pos, s = Math.sign((p.x - w.x) * tx + (p.z - w.z) * tz) || 1; let n = 0, t = 0, a = 0; const T = H.handTex(), M = new THREE.MeshStandardMaterial({ map: T, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), G = new THREE.PlaneGeometry(0.21, 0.25), all = [];
      return { objs: all, tick(dt) { a += dt; t -= dt; if (n < 9 && t <= 0) { t = 0.34 - n * 0.02; const X = w.x + tx * s * n * 0.42, Z = w.z + tz * s * n * 0.42; if (!g.canStand(X + w.nx * 0.4, Z + w.nz * 0.4, 0.05) || g.clearance(X - w.nx * 0.25, Z - w.nz * 0.25) > 0) n = 99; else { const m = new THREE.Mesh(G, M); m.position.set(X + w.nx * 0.013, 1.3 + (n % 2) * 0.17 + rand(-0.05, 0.05), Z + w.nz * 0.013); m.lookAt(m.position.x + w.nx, m.position.y, m.position.z + w.nz); m.rotateZ(rand(-0.4, 0.4) - s * 0.35); if (n % 2) m.scale.x = -1; m.material.side = THREE.DoubleSide; m.renderOrder = 2; g.scene.add(m); all.push(m); SS.Audio.hpPat(0.55, { x: X, y: 1.4, z: Z }); n++; } } M.opacity = clamp((13 - a) / 3, 0, 1); return a < 13; }, done() { M.dispose(); G.dispose(); } };
    },
    figure(H) { // somebody very tall at the far end. Not when you look properly
      const g = H.g, p = g.player, f = H.ahead(10, 16); if (!f) return null; const M = new THREE.MeshBasicMaterial({ color: 0x010102, transparent: true, opacity: 0, fog: false }), W = new THREE.MeshBasicMaterial({ color: 0xffffff, map: SS.tex(64, 64, (x, w) => { const q = x.createRadialGradient(w * 0.5, w * 0.46, 2, w * 0.5, w * 0.5, w * 0.52); q.addColorStop(0, '#a09a8c'); q.addColorStop(0.62, '#6e685e'); q.addColorStop(1, '#141210'); x.fillStyle = q; x.fillRect(0, 0, w, w); }), transparent: true, opacity: 0, fog: false }), r = new THREE.Group(), B = (y, sx, sy, sz, x = 0) => mk(r, BALL(), M, x, y, 0, 0, 0, 0, sx, sy, sz), hd = new THREE.Group(); hd.position.y = 2.2; r.add(hd);
      const face = mk(hd, geo('hpFace', () => new THREE.CircleGeometry(1, 20)), W, 0, 0.09, 0.1, 0, 0, 0, 0.082, 0.128, 1); face.renderOrder = 2; for (const s of [-1, 1]) mk(hd, geo('hpFace', () => new THREE.CircleGeometry(1, 20)), M, s * 0.032, 0.115, 0.104, 0, 0, s * 0.25, 0.017, 0.026, 1).renderOrder = 3; mk(hd, geo('hpFace', () => new THREE.CircleGeometry(1, 20)), M, 0, 0.022, 0.104, 0, 0, 0, 0.013, 0.036, 1).renderOrder = 3; mk(hd, BALL(), M, 0, 0.1, 0.01, 0, 0, 0, 0.1, 0.15, 0.088);
      B(1.75, 0.2, 0.42, 0.13); B(1.35, 0.15, 0.3, 0.11); for (const s of [-1, 1]) { mk(r, CYL(), M, s * 0.09, 0.62, 0, 0, 0, -s * 0.03, 0.058, 1.25, 0.058); mk(r, CYL(), M, s * 0.25, 1.33, 0, 0, 0, s * 0.09, 0.034, 1.35, 0.034); mk(r, geo('hpFace', () => new THREE.CircleGeometry(1, 20)), W, s * 0.31, 0.62, 0.02, 0, 0, s * 0.09, 0.03, 0.075, 1); for (let i = -1; i <= 1; i++) mk(r, BOX(), W, s * 0.318 + i * 0.017, 0.5, 0.02, 0, 0, i * 0.12, 0.009, 0.17, 0.004); } r.scale.setScalar(1.14); r.position.set(f.x, 0, f.z); r.rotation.y = Math.atan2(p.pos.x - f.x, p.pos.z - f.z); g.scene.add(r); r.traverse((o) => { o.castShadow = false; }); let t = 0, seen = 0, out = -1;
      return { objs: [r], tick(dt) { t += dt; const d = Math.hypot(p.pos.x - f.x, p.pos.z - f.z), dx = (f.x - p.pos.x) / (d || 1), dz = (f.z - p.pos.z) / (d || 1), look = -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz; if (look > 0.985 && t > 0.8) seen += dt; if (out < 0 && (seen > 0.8 || d < 7.5 || t > 15)) { out = 0; if (seen > 0.5) SS.Audio.hpBreath(0.8); } if (out >= 0) out += dt; M.opacity = W.opacity = clamp(t / 1.5, 0, 1) * (out < 0 ? 1 : clamp(1 - out / 0.22, 0, 1)) * 0.96; r.rotation.y = Math.atan2(p.pos.x - f.x, p.pos.z - f.z); hd.rotation.z = lerp(hd.rotation.z, seen > 0 ? 0.62 : 0.06, 1 - Math.exp(-3.4 * dt)); /* (it tilts its head when you look) */ return out < 0.3; }, done() { M.dispose(); W.map.dispose(); W.dispose(); } };
    },
    knock(H) { const w = H.wall(2, 8, 0.3); if (!w) return null; const g = H.g; let n = 0, t = 0.1; return { tick(dt) { t -= dt; if (t <= 0 && n < 4) { n++; t = n === 3 ? 1.4 : 0.32; const at = { x: w.x, y: 1.3, z: w.z }; SS.Audio.hpKnock(0.9, at, 1); for (let i = 0; i < 6; i++) g.fx.dirt.emit(_a.set(w.x + w.nx * 0.05 + rand(-0.2, 0.2) * Math.abs(w.nz), rand(1.1, 1.5), w.z + w.nz * 0.05 + rand(-0.2, 0.2) * Math.abs(w.nx)), _b.set(w.nx * rand(0.2, 0.7), rand(-0.2, 0.3), w.nz * rand(0.2, 0.7)), rand(0.4, 0.8), rand(0.006, 0.014)); } return n < 4 || t > 0; } }; },
    ball(H) { // a child's ball comes rolling out of the dark, past you, and stops
      const g = H.g, f = H.ahead(7, 13); if (!f) return null; const p = g.player.pos, d = Math.hypot(p.x - f.x, p.z - f.z) || 1, off = rand(0.7, 1.4) * (Math.random() < 0.5 ? 1 : -1), M = std(0xffffff, SS.tex(64, 32, (x, w, h) => { const C = ['#a01818', '#d8ccb0', '#1c3a6a', '#d8ccb0', '#c08a20', '#d8ccb0']; for (let i = 0; i < 6; i++) { x.fillStyle = C[i]; x.fillRect((i * w) / 6, 0, w / 6 + 1, h); } for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(30,20,10,${Math.random() * 0.3})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 1); } }), 0.5), m = mk(g.scene, BALL(), M, f.x, 0.115, f.z, 0, 0, 0, 0.115), pos = new V3(f.x, 0, f.z); let vx = ((p.x - f.x) / d) * 2.6 + ((p.z - f.z) / d) * off * 0.25, vz = ((p.z - f.z) / d) * 2.6 - ((p.x - f.x) / d) * off * 0.25, t = 0, bt = 0; const ax = new V3(), q = new THREE.Quaternion();
      return { objs: [m], tick(dt) { t += dt; const v = Math.hypot(vx, vz), ox = pos.x, oz = pos.z; g.moveCircle(pos, vx * dt, vz * dt, 0.115); const mx = pos.x - ox, mz = pos.z - oz; if (v > 0.2 && Math.hypot(mx, mz) < v * dt * 0.5) { vx *= -0.4; vz *= -0.4; } const pd = Math.hypot(p.x - pos.x, p.z - pos.z); if (pd < 0.5) { vx += ((pos.x - p.x) / (pd || 1)) * 2; vz += ((pos.z - p.z) / (pd || 1)) * 2; } const k = Math.exp(-0.32 * dt); vx *= k; vz *= k; const hop = Math.abs(Math.sin(t * 5)) * 0.22 * Math.exp(-t * 0.9); m.position.set(pos.x, 0.115 + hop, pos.z); ax.set(mz, 0, -mx); if (ax.lengthSq() > 1e-9) { q.setFromAxisAngle(ax.normalize(), Math.hypot(mx, mz) / 0.115); m.quaternion.premultiply(q); } if (Math.floor((t * 5) / PI) !== bt && t < 3) { bt = Math.floor((t * 5) / PI); SS.Audio.hpBounce(0.5 * Math.exp(-t * 0.6), { x: pos.x, y: 0.2, z: pos.z }); } if (t > 16) m.scale.setScalar(Math.max(0.001, 0.115 * (17 - t))); return t < 17; }, done() { M.map.dispose(); M.dispose(); } };
    },
    lamps(H) { // the lights go out one after the other, toward you, and nothing comes
      const g = H.g, p = g.player.pos, L = g.lamps.filter((l) => !l.fire && !(l.off > 0)).map((l) => ({ l, d: Math.hypot(l.l.position.x - p.x, l.l.position.z - p.z) })).filter((o) => o.d < 26).sort((a, b) => b.d - a.d).slice(-6); if (L.length < 3) return null; let i = 0, t = 0.2; return { tick(dt) { t -= dt; if (i < L.length && t <= 0) { L[i].l.off = 3.4 - i * 0.12; t = 0.42; SS.Audio.hpClick(0.7, { x: L[i].l.l.position.x, y: 2.5, z: L[i].l.l.position.z }); i++; } return i < L.length || t > -2; } };
    },
    child(H) { // little feet run past behind you. Somebody laughs
      const g = H.g, p = g.player, b = p.yaw + rand(-0.5, 0.5), x0 = p.pos.x + Math.sin(b) * 3.2, z0 = p.pos.z + Math.cos(b) * 3.2, sd = Math.random() < 0.5 ? 1 : -1, sx = Math.cos(b) * sd, sz = -Math.sin(b) * sd; let t = 0, n = 0; return { tick(dt) { t += dt; if (t > n * 0.13 && n < 14) { SS.Audio.hpPatter(0.4 * (1 - n / 18), { x: x0 + sx * (n - 7) * 0.5, y: 0.1, z: z0 + sz * (n - 7) * 0.5 }); n++; if (n === 8) SS.Audio.hpGiggle(0.6, { x: x0 + sx * 0.5, y: 0.9, z: z0 + sz * 0.5 }); } return n < 14; } };
    },
  };
  const TKEYS = Object.keys(TOUCH);

  // ====================================================================================================================
  class Happen {
    constructor(g) { this.g = g; this.cur = null; this.npc = null; this.t = rand(32, 50); this.tT = rand(12, 20); this.bag = []; this.tbag = []; this.tch = null; this.dimK = 1; this.wait = []; this.near0 = false; this.cap0 = null; this.on = SS.settings().happenings !== false; }
    // ---------- where ----------
    place(min, max, r = 0.45, from) { // host: a spot people can walk to, some way off
      const g = this.g, T = from ? [{ pos: from }] : g.targets(), ok = []; if (!T.length || !g.floors.length) return null;
      for (let k = 0; k < 150; k++) { const f = pick(g.floors), x = f.c * S, z = f.r * S, d = Math.min(...T.map((t) => Math.hypot(t.pos.x - x, t.pos.z - z))); if (d < min || d > max) continue; const fl = flowAt(g, g.flow, x, z); if (fl < 0 || fl > max * 1.6 || !g.canStand(x, z, r)) continue; if (g.loot && g.loot.some((l) => Math.hypot(l.x - x, l.z - z) < 1)) continue; if (g.box && g.box.pos && Math.hypot(g.box.pos.x - x, g.box.pos.z - z) < 2.5) continue; ok.push([Math.min(3, g.clearance ? g.clearance(x, z) : 1) + (g.clearLine(T[0].pos.x, T[0].pos.z, x, z) ? 0.8 : 0) + rand(0, 0.8), x, z]); if (ok.length > 24) break; }
      ok.sort((a, b) => b[0] - a[0]); return ok.length ? { x: r2(ok[0][1]), z: r2(ok[0][2]) } : null;
    }
    ahead(min, max) { // somewhere you can see from here
      const g = this.g, p = g.player; for (let k = 0; k < 40; k++) { const a = p.yaw + rand(-0.85, 0.85), d = rand(min, max), x = p.pos.x - Math.sin(a) * d, z = p.pos.z - Math.cos(a) * d; if (g.canStand(x, z, 0.35) && g.clearLine(p.pos.x, p.pos.z, x, z)) return { x, z }; } return null;
    }
    wall(min, max, half) { // a stretch of bare wall in view: { x, z, nx, nz } on its face
      const g = this.g, p = g.player; if (!g.rayWall) return null;
      for (let k = 0; k < 36; k++) { const a = p.yaw + rand(-0.8, 0.8), d = new V3(-Math.sin(a), 0, -Math.cos(a)), h = g.rayWall(_a.set(p.pos.x, 1.6, p.pos.z), d, max); if (!h || !h.hit || h.dist < min || !h.normal || h.normal.y) continue; const nx = Math.sign(h.normal.x), nz = Math.sign(h.normal.z); let x = h.point.x, z = h.point.z; const wc = Math.round((x - nx * 0.4) / S), wr = Math.round((z - nz * 0.4) / S); if (g.tile(wc, wr) !== '#' || (g.bareAt && (g.bareAt(wc, wr) || g.bareAt(wc + nx, wr + nz)))) continue; if (nx) x = wc * S + nx * S / 2; else z = wr * S + nz * S / 2; const flat = [-half, half].every((o) => { const X = x - nz * o, Z = z + nx * o; return g.clearance(X + nx * 0.35, Z + nz * 0.35) > 0.2 && g.clearance(X - nx * 0.15, Z - nz * 0.15) < 0; }); if (flat) return { x, z, nx, nz }; }
      return null;
    }
    who(id) { const g = this.g; if (id === g.myId) return g.player.pos; const r = g.remotes[id]; return r ? r.pos : null; }
    near(o, R) { const p = this.g.player.pos; return clamp(1.12 - Math.hypot(p.x - o.x, p.z - o.z) / R, 0, 1); }
    // ---------- what the others hear ----------
    send(k, o) { const g = this.g; if (g.net && g.isHost) g.net.send(Object.assign({ t: 'hp', k }, o || {})); }
    tell(n, o) { this.send('ev', { n, o }); const c = this.cur; if (c && c.d.ev) c.d.ev(this, c, n, o || {}); } // host: it happened
    ask(n) { const g = this.g; if (g.isHost) { const c = this.cur; if (c && c.d.used) c.d.used(this, c, n, g.myId); } else if (g.net) g.net.send({ t: 'hp', k: 'use', n }); }
    onNet(m, from) {
      const g = this.g, c = this.cur; if (g.isHost) { if (m.k === 'use' && c && c.d.used) c.d.used(this, c, m.n, from); return; }
      if (m.k === 'go') this.go(m.e, m.o || {}); else if (m.k === 'end') this.stop(); else if (m.k === 'ev' && c && c.d.ev) c.d.ev(this, c, m.n, m.o || {}); else if (m.k === 'st' && c && c.d.ev) c.d.ev(this, c, 'st', m);
    }
    later(t, f) { this.wait.push([t, f]); }
    // ---------- what is said ----------
    cap(big, sub) { const el = this.cap0 || (this.cap0 = (() => { const e = document.createElement('div'); e.id = 'hap'; e.innerHTML = '<b></b><span></span>'; $('hud').appendChild(e); return e; })()); el.querySelector('b').textContent = big; el.querySelector('span').textContent = sub || ''; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
    mark(c, icon, cls) { c.mk = new SS.HudMark(this.g, icon, 'hp ' + (cls || '')); }
    block(c, x, z, r) { const g = this.g, b = { x, z, r, hap: 1 }; (g.blockers = g.blockers || []).push(b); c.blk = b; for (const t of [g.player]) { const d = Math.hypot(t.pos.x - x, t.pos.z - z); if (d < r + 0.3) { t.pos.x = x + ((t.pos.x - x) / (d || 1)) * (r + 0.32); t.pos.z = z + ((t.pos.z - z) / (d || 1)) * (r + 0.32); } } }
    poof(x, z) { const g = this.g, G = glow(g); for (let i = 0; i < 26; i++) { const a = rand(0, 6.28), v = rand(0.4, 1.8); if (G) G.emit(_a.set(x + Math.sin(a) * 0.15, rand(0.1, 1.5), z + Math.cos(a) * 0.15), _b.set(Math.sin(a) * v, rand(0, 1), Math.cos(a) * v), rand(0.5, 1.1), rand(0.12, 0.3), 0x3a3630, { drag: 1.8, a: 0.8 }); } SS.Audio.hpPoof(this.near({ x, z }, 26), { x, y: 1, z }); }
    wipe() { const e = document.createElement('div'); e.className = 'hpWipe'; $('hud').appendChild(e); setTimeout(() => e.remove(), 1100); }
    fee(c) { return 250 + 250 * (c.paid || 0); }
    gift(x, z) { // host: something worth having, for the mode you are in
      const g = this.g, m = g.mode; if (!g.isHost) return; if (!g.canStand(x, z, 0.2)) { const c = Math.round(x / S) * S, r = Math.round(z / S) * S; if (g.canStand(c, r, 0.2)) { x = c; z = r; } }
      if (m.noBox || m.noWall) { g.spawnLoot(pick(['clock', 'adren', 'armor', 'medkit']), x, z, { life: 45 }); return; } if (Math.random() < 0.2) { g.spawnLoot(pick(['fury', 'mag', 'clock']), x, z, { life: 45 }); return; }
      g.spawnLoot('weapon', x, z, { type: pick(['revolver', 'smg', 'shotgun', 'rifle', 'lmg', 'dbarrel', 'sniper', 'battle']), rar: Math.max(g.wave > 7 ? 2 : 1, SS.rollRarity(g.wave, 5)), life: 60 });
    }
    // ---------- one at a time ----------
    pickNext() { const g = this.g; for (let k = 0; k < 2; k++) { if (!this.bag.length) this.bag = Object.keys(E).sort(() => Math.random() - 0.5); for (let i = 0; i < this.bag.length; i++) { const id = this.bag[i], d = E[id]; if (d.can && !d.can(this)) continue; const o = d.spot ? d.spot(this) : {}; if (!o) continue; this.bag.splice(i, 1); return [id, o]; } this.bag.length = 0; } return null; }
    begin(id, o) { if (!o) o = E[id].spot ? E[id].spot(this) : {}; if (!o) return false; this.go(id, o); this.send('go', { e: id, o }); if (id === 'thief' && this.cur && this.cur.id !== undefined) this.send('ev', { n: 'id', o: { id: this.cur.id } }); return true; }
    go(id, o) {
      if (this.cur) this.stop(); const d = E[id]; if (!d) return; const c = this.cur = Object.assign({ e: id, d, T: 0, len: d.len, objs: [] }, o); if (id === 'alive') SS.hapOutfit = o.f;
      if (d.go) d.go(this, c); this.cap(d.name, d.line); SS.Audio.hpSting(id); if (this.g.talk) this.g.talk.ev('hap', id);
    }
    stop() { const c = this.cur, g = this.g; if (!c) return; this.cur = null; try { if (c.d.end) c.d.end(this, c); } catch (e) { console.error(e); } for (const o of c.objs) { g.scene.remove(o); if (o.userData.free) o.userData.free(); } if (c.mk) c.mk.remove(); if (c.blk && g.blockers) { const i = g.blockers.indexOf(c.blk); if (i >= 0) g.blockers.splice(i, 1); } this.dimK = 1; this.t = rand(42, 76); if (g.isHost) this.send('end'); }
    update(dt) {
      const g = this.g, p = g.player; if (g.over) { if (this.cur) this.stop(); this.endTouch(); return; }
      for (let i = this.wait.length - 1; i >= 0; i--) { const w = this.wait[i]; w[0] -= dt; if (w[0] <= 0) { this.wait.splice(i, 1); w[1](); } }
      const c = this.cur; if (c) { c.T += dt; c.d.update && c.d.update(this, c, dt); if (g.isHost && this.cur === c && c.d.host) c.d.host(this, c, dt); if (this.cur === c && c.T >= c.len && (g.isHost || c.T > c.len + 6)) this.stop(); }
      else if (g.isHost && this.on && g.phase === 'wave' && g.wave >= 1 && !this.busy()) { this.t -= dt; if (this.t <= 0) { const n = this.pickNext(); if (n) this.begin(n[0], n[1]); else this.t = 12; } }
      this.can = !!(this.cur && this.cur.d.near && !g.isOut() && this.cur.d.near(this, this.cur, p.pos));
      if (SS.settings().happenings !== false) { if (this.tch) { if (!this.tch.tick(dt)) this.endTouch(); } else if (g.wave >= 1 && !g.mode.grave && !g.isOut() && !g.deathCam && (this.tT -= dt) <= 0) { this.tT = rand(17, 34); this.touch(); } }
    }
    busy() { for (const z of this.g.zombies) if (z.boss && z.state !== 'dead') return true; return false; }
    touch(id) { this.endTouch(); if (!this.tbag.length) this.tbag = TKEYS.slice().sort(() => Math.random() - 0.5); const k = id || this.tbag.pop(); this.tch = TOUCH[k](this); this.tk = this.tch ? k : null; return this.tch; }
    endTouch() { const t = this.tch; if (!t) return; this.tch = null; if (t.objs) for (const o of t.objs) this.g.scene.remove(o); if (t.done) t.done(); }
    handTex() { return this._hand || (this._hand = SS.tex(128, 150, (x, w, h) => { x.fillStyle = 'rgba(98,5,7,0.9)'; x.beginPath(); x.ellipse(w * 0.48, h * 0.64, 25, 29, 0, 0, 7); x.fill(); [[0.27, 0.3, -0.16, 23], [0.42, 0.2, -0.05, 27], [0.57, 0.21, 0.06, 26], [0.71, 0.31, 0.18, 21], [0.86, 0.58, 0.95, 20]].forEach(([a, b, r, l]) => { x.beginPath(); x.ellipse(w * a, h * b, 6.6, l, r, 0, 7); x.fill(); }); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.5})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(90,4,6,0.75)'; for (let i = 0; i < 4; i++) x.fillRect(w * rand(0.25, 0.7), h * 0.75, rand(1.5, 4), rand(12, 34)); })); }
    // ---------- what the game asks ----------
    interact() { const c = this.cur; if (!c || !this.can) return false; if (c.d.pay) { const g = this.g, n = c.d.pay(this, c); if (g.points < n) { SS.Audio.deny(); g.toast('NOT ENOUGH POINTS'); return true; } g.points -= n; } this.ask('use'); return true; }
    prompt() { const c = this.cur; return c && this.can ? c.d.prompt(this, c) : ''; }
    shot() { const c = this.cur; if (c && c.d.shot) c.d.shot(this, c); }
    kill(z, head) { const c = this.cur; if (c && c.d.kill) c.d.kill(this, c, z, head); }
    npcHurt(dmg) { const n = this.npc, c = this.cur; if (!n || !c || n.st === 'dead' || n.st === 'leave' || n.st === 'up') return; n.hp -= Math.min(dmg, n.st === 'hurt' ? 14 : 24); this.g.fx.bleed(_a.set(n.pos.x, 1.1, n.pos.z).clone(), UP, 10, 2); if (n.hp <= 0) { n.st = 'dead'; n.t = 0; c.len = c.T + 3.4; this.tell('st', { s: 'dead' }); } }
    target() { const n = this.npc; return n && n.st !== 'dead' && n.st !== 'leave' ? n : null; }
    // the dead and what is going on: do they stop for it?
    holds(z) { const c = this.cur; if (!c || !c.d.holds || z.boss || z.ally || z.state === 'rise' || z.state === 'getup' || z.state === 'dead' || z.t.extra || z.t.ghost || (z.kind && !z.kind.sew && z.type !== 'digger')) return null; const h = c.d.holds(this, c, z); if (!h) { z.holdHp = undefined; return null; } if (z.holdHp === undefined) z.holdHp = z.hpPct; return z.hpPct < z.holdHp - 0.001 && h !== 'kneel' ? null : h; }
    think(z, dt) { // host: true = it stands there and does as it is told
      const h = this.holds(z); if (!h) return false; const g = this.g, c = this.cur; if (z.state !== 'chase') z.set('chase');
      if (h === 'dance') { const s = z.id % 2 ? 1 : -1; z.face += dt * 1.05 * s; z.anim += dt * 2.6; g.moveCircle(z.pos, Math.sin(z.face) * 0.32 * dt, Math.cos(z.face) * 0.32 * dt, z.rad || 0.25); }
      else if (h === 'bow') z.face = turn(z.face, Math.atan2(c.cx - z.pos.x, c.cz - z.pos.z), 1 - Math.exp(-3 * dt));
      return true;
    }
    overlay(z, J, dt) {
      const h = z.crawler || z.quad ? null : this.holds(z); z.hk = lerp(z.hk || 0, h ? 1 : 0, 1 - Math.exp(-(h === 'kneel' ? 5 : 6) * dt)); if (h) z.hw = h; const k = z.hk; if (k < 0.01) return; const t = this.g.clock, L = (j, x, y, q) => { j.rotation.x = lerp(j.rotation.x, x, k); j.rotation.y = lerp(j.rotation.y, y, k); j.rotation.z = lerp(j.rotation.z, q, k); };
      if (z.hw === 'dance') { // hold an invisible partner, one two three
        const b = t * 7.06 + (z.id % 3) * 0.5, u = Math.sin(b), v = Math.sin(b / 3 + z.id); L(J.shL, -1.42, 0, 0.75 + u * 0.06); L(J.elL, -0.5, 0, 0); L(J.shR, -1.2, 0, -0.32); L(J.elR, -1.25, 0, 0); J.hips.position.y = lerp(J.hips.position.y, 0.93 + Math.abs(u) * 0.035, k); L(J.thL, -0.1 + u * 0.34, 0, 0.05); L(J.thR, -0.1 - u * 0.34, 0, -0.05); L(J.knL, 0.2 + Math.max(0, -u) * 0.6, 0, 0); L(J.knR, 0.2 + Math.max(0, u) * 0.6, 0, 0); L(J.spine, -0.08, v * 0.14, v * 0.12); L(J.head, -0.28 + u * 0.05, 0.3, -v * 0.25);
      } else if (z.hw === 'kneel') { const b = Math.sin(t * 0.9 + z.id * 1.7) * 0.04, q = ((z.id * 7) % 5) * 0.05; J.hips.position.y = lerp(J.hips.position.y, 0.5, k); L(J.thL, 0.12, 0, 0.12); L(J.thR, 0.16, 0, -0.12); L(J.knL, 1.52, 0, 0); L(J.knR, 1.5, 0, 0); if (J.ftR) { L(J.ftL, 0.9, 0, 0); L(J.ftR, 0.9, 0, 0); } L(J.spine, 0.5 + q + b, 0, (z.id % 3 - 1) * 0.05); if (J.chest) J.chest.rotation.x = lerp(J.chest.rotation.x, 0.18, k); L(J.head, 0.72 + Math.sin(t * 21 + z.id) * 0.02, (z.id % 5 - 2) * 0.06, 0); L(J.shL, -0.72 - q, 0, 0.1); L(J.shR, -0.7 - q, 0, -0.1); L(J.elL, -0.12, 0, 0); L(J.elR, -0.16, 0, 0); } else { L(J.spine, 0.3, 0, 0); L(J.head, 0.62, 0, 0); L(J.shL, -0.25, 0, -0.22); L(J.shR, -0.25, 0, 0.22); L(J.elL, -0.75, 0, 0); L(J.elR, -0.75, 0, 0); L(J.thL, 0, 0, 0); L(J.thR, 0, 0, 0); L(J.knL, 0.06, 0, 0); L(J.knR, 0.06, 0, 0); }
      if (J.neck) J.neck.rotation.y *= 1 - k;
    }
    // the light of the place itself, times dimK (put back before anybody else touches it)
    pre() { if (!this.lit) return; for (const L of this.lit) L[0].intensity = L[1]; this.lit = null; }
    post() { const k = this.dimK, g = this.g; if (k > 0.99) return; if (!this.lights) { this.lights = []; g.scene.traverse((o) => { if (o.isLight && !o.isSpotLight && !o.isPointLight) this.lights.push(o); }); } this.lit = this.lights.map((L) => { const o = [L, L.intensity]; L.intensity *= k; return o; }); for (const l of g.lamps) { l.l.intensity *= k; if (l.bulb && k < 0.5 && !l.fire) l.bulb.visible = false; } }
    dispose() { this.stop(); this.endTouch(); this.pre(); if (this.cap0) this.cap0.remove(); if (this._hand) this._hand.dispose(); this.g.disposed = true; }
  }
  SS.Happen = Happen; SS.HAPPENINGS = E; SS.TOUCHES = TOUCH; SS.fieldTo = fieldTo; SS.along = along;

  // ====================================================================================================================
  // SOUNDS
  // ====================================================================================================================
  Object.assign(SS.Audio, {
    hpSting(id) { if (!this.ctx) return; const o = this.bus(0, 0.6), F = { door: [98, 104, 147], fiddler: [147, 175, 220], dark: [55, 58, 82], funeral: [110, 131, 165], bell: [98, 147, 196], rain: [73, 78, 110], thief: [165, 196, 233], alive: [147, 220, 262] }[id] || [98, 104, 147]; this.padNotes(F, 0, 3.4, 0.07, o, 760); this.burst(0, 2.2, 0.05, o, { color: 'pink', type: 'bandpass', f0: 300, f1: 1400, q: 0.8, atk: 1.6 }); },
    hpGrind(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.35); this.burst(0, 1.6, 0.5 * v, o, { color: 'brown', type: 'lowpass', f0: 260, f1: 420, q: 0.8, atk: 0.2 }); for (let i = 0; i < 14; i++) this.burst(i * 0.11 + rand(0, 0.05), 0.05, 0.12 * v, o, { type: 'bandpass', f0: rand(400, 1200), q: 2 }); this.thump(1.55, 0.7 * v, o, 60); },
    hpKnock(v, pos, n = 3) { if (!this.ctx || v < 0.02) return; const o = this.bus(pos, 0.4); for (let i = 0; i < n; i++) { this.thump(i * 0.24, 0.7 * v, o, 130 + i * 6); this.burst(i * 0.24, 0.03, 0.35 * v, o, { type: 'bandpass', f0: 620, q: 1.6, atk: 0.0006 }); } },
    hpCreak(v, pos) { if (!this.ctx || v < 0.02) return; const o = this.bus(pos, 0.4), c = this.ctx, t = c.currentTime, s = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); s.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 6; s.frequency.setValueAtTime(70, t); for (let i = 1; i < 9; i++) s.frequency.linearRampToValueAtTime(rand(60, 170) * (1 + i * 0.05), t + i * 0.09); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.24 * v, t + 0.12); g.gain.linearRampToValueAtTime(0.0001, t + 0.8); s.connect(f); f.connect(g); g.connect(o); s.start(t); s.stop(t + 0.85); this.clack(0, 0.3 * v, o, 1700); },
    hpSlam(v, pos) { if (!this.ctx || v < 0.02) return; const o = this.bus(pos, 0.7); this.thump(0, 1.1 * v, o, 70); this.burst(0, 0.12, 0.7 * v, o, { type: 'lowpass', f0: 1400, f1: 200, q: 0.7 }); this.clack(0.03, 0.4 * v, o, 1900); },
    hpWarm(v) { if (!this.ctx) return; const o = this.bus(0, 0.7); [262, 330, 392, 523, 659].forEach((f, i) => this.tone(f, 1.6, 'sine', 0.05 * v, null, i * 0.09, o)); this.padNotes([131, 196, 262, 330], 0, 2.8, 0.09 * v, o, 1400); },
    hpPower(on) { if (!this.ctx) return; const o = this.bus(0, 0.5); if (on) { this.thump(0, 0.8, o, 80); this.clack(0.02, 0.5, o, 1500); this.tone(98, 0.9, 'sawtooth', 0.05, 100, 0.05, o); return; } this.clack(0, 0.6, o, 1200); this.tone(110, 1.5, 'sawtooth', 0.09, 24, 0.02, o); this.sub(0.03, 80, 22, 1.3, 0.5, o, {}); this.burst(0.1, 1.6, 0.1, o, { color: 'pink', type: 'lowpass', f0: 1800, f1: 120, q: 0.8 }); },
    fiddle(f, d, v, pos, hard) { // a bowed string: two saws rubbing, a wooden body, the hiss of the bow
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = this.bus(pos, 0.45), g = c.createGain(), b1 = c.createBiquadFilter(), b2 = c.createBiquadFilter(), lp = c.createBiquadFilter(), vb = c.createOscillator(), vg = c.createGain(); b1.type = 'peaking'; b1.frequency.value = 520; b1.gain.value = 7; b1.Q.value = 2; b2.type = 'peaking'; b2.frequency.value = 1450; b2.gain.value = 8; b2.Q.value = 2.4; lp.type = 'lowpass'; lp.frequency.value = Math.min(5200, f * 9); lp.Q.value = 0.4;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * (hard ? 1.25 : 1), t + 0.028); g.gain.setValueAtTime(v * 0.85, t + Math.max(0.03, d * 0.7)); g.gain.linearRampToValueAtTime(0.0001, t + d); vb.frequency.value = 5.8; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.009, t + 0.22); vb.connect(vg);
      for (const det of [-5, 6]) { const s = c.createOscillator(); s.type = 'sawtooth'; s.detune.value = det; s.frequency.setValueAtTime(f * (hard ? 0.965 : 0.99), t); s.frequency.linearRampToValueAtTime(f, t + 0.05); vg.connect(s.frequency); const sg = c.createGain(); sg.gain.value = 0.4; s.connect(sg); sg.connect(b1); s.start(t); s.stop(t + d + 0.04); } b1.connect(b2); b2.connect(lp); lp.connect(g); g.connect(o); vb.start(t); vb.stop(t + d + 0.04); this.burst(0, Math.min(d, 0.12), v * 0.16, o, { type: 'highpass', f0: 3600, q: 0.6, atk: 0.01 });
    },
    hpDirge(v, pos, n) { if (!this.ctx) return; const o = this.bus(pos, 0.75), C = [[110, 131, 165], [98, 131, 156], [87, 110, 131], [82, 104, 123]][(n || 0) % 4]; this.padNotes(C, 0, 5.2, 0.17 * v, o, 620); this.padNotes(C.map((f) => f * 2), 0.4, 4.6, 0.05 * v, o, 1100); },
    hpHandbell(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.7); this.clink(0, 0.34 * v, o, 1046, 1.9, [1, 2.01, 2.76, 4.1]); this.clink(0.03, 0.12 * v, o, 523, 2.4, [1, 2.4]); },
    hpWail(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.8); for (const [f, d] of [[392, 0], [415, 0.05], [587, 0.1]]) this.vox(d, 1.9, 0.3 * v, o, { f0: f, f1: f * 0.55, form: [[850, 1500, 2900], [500, 1100, 2500]], breath: 0.4, vib: [7, 0.06], bright: 5200, atk: 0.05 }); this.sub(0, 90, 28, 1.6, 0.5 * v, o, {}); },
    hpRain(k) { if (!this.ctx || k < 0.05) return; const o = this.bus(0, 0.15); this.burst(0, 1.0, 0.085 * k, o, { color: 'pink', type: 'bandpass', f0: 1500, q: 0.35, atk: 0.4 }); this.burst(0, 1.0, 0.05 * k, o, { color: 'brown', type: 'lowpass', f0: 500, q: 0.5, atk: 0.4 }); for (let i = 0; i < 3; i++) this.burst(rand(0, 0.5), 0.03, 0.03 * k, this.bus(rand(-0.9, 0.9), 0.2), { type: 'bandpass', f0: rand(700, 1700), q: 5, atk: 0.001 }); },
    hpSnigger(v, pos) { if (!this.ctx || v < 0.05) return; const o = this.bus(pos, 0.3); for (let i = 0; i < 5; i++) this.vox(i * 0.115, 0.085, 0.24 * v * (1 - i * 0.12), o, { f0: 300 - i * 14, f1: 240 - i * 10, form: [[420, 2000, 2800], [360, 1800, 2600]], breath: 0.6, bright: 4200, rough: 0.5, atk: 0.008 }); },
    hpPoof(v, pos) { if (!this.ctx || v < 0.02) return; const o = this.bus(pos, 0.4); this.whoosh(0, 0.5, 0.2 * v, o, 1200, 240, 0.8); this.thump(0, 0.35 * v, o, 90); },
    hpBandage(v, pos) { if (!this.ctx || v < 0.02) return; const o = this.bus(pos, 0.2); for (let i = 0; i < 3; i++) this.burst(i * 0.3, 0.22, 0.2 * v, o, { type: 'bandpass', f0: 1800 + i * 300, f1: 3200, q: 0.8, atk: 0.08 }); },
    hpScrape(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.35); this.burst(0, rand(0.09, 0.16), 0.16 * v, o, { color: 'pink', type: 'bandpass', f0: rand(900, 1500), f1: rand(1600, 2400), q: 2.2, atk: 0.03 }); },
    hpPat(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.35); this.thump(0, 0.3 * v, o, 160); this.burst(0, 0.04, 0.24 * v, o, { type: 'lowpass', f0: 1500, q: 0.7, atk: 0.001 }); },
    hpBreath(v) { if (!this.ctx) return; const o = this.bus(rand(-0.5, 0.5), 0.5); this.burst(0, 1.3, 0.16 * v, o, { color: 'pink', type: 'bandpass', f0: 900, f1: 380, q: 1.1, atk: 0.35 }); this.sub(0, 62, 34, 1.1, 0.4 * v, o, {}); },
    hpBounce(v, pos) { if (!this.ctx || v < 0.02) return; const o = this.bus(pos, 0.3); this.sub(0, 210, 120, 0.09, 0.4 * v, o, {}); this.burst(0, 0.03, 0.16 * v, o, { type: 'bandpass', f0: 900, q: 1.4, atk: 0.001 }); },
    hpClick(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.4); this.clack(0, 0.35 * v, o, 2200); this.tone(120, 0.16, 'square', 0.02 * v, 60, 0, o); },
    hpPatter(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.25); this.burst(0, 0.035, 0.3 * v, o, { type: 'lowpass', f0: rand(900, 1300), q: 0.8, atk: 0.001 }); this.thump(0, 0.12 * v, o, 210); },
    hpGiggle(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.6), f = rand(520, 600); for (let i = 0; i < 6; i++) this.vox(i * 0.13 + rand(0, 0.02), 0.1, 0.17 * v * (1 - i * 0.09), o, { f0: f * (1 + (i % 2) * 0.09 - i * 0.012), f1: f * 0.88, form: [[560, 2300, 3300], [420, 2100, 3100]], breath: 0.45, bright: 5200, atk: 0.01, chest: 0.05 }); },
  });
})(window.SS);
