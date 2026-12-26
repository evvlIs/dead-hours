// DEAD HOURS — the knife (V). The left hand lets go of the gun, comes up with a fighting knife and uses it, then goes back to where it was.
// Three attacks one after the other: a slash across, a stab with a twist in it, and one from above with the blade turned round in the fist.
// The blade stops for a moment in what it hits and comes out red; when it kills, the knife goes once round the finger on the way home.
// First person moves the arm that is already on the gun (js/game.js, updateViewmodel); third person poses the body and puts the same knife in its hand.
(function (SS) {
  'use strict';
  const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const CLOSED = new V3(-0.026, -0.08, 0); // the middle of the left fist, in the hand's own space (fingers -y, thumb +z, palm -x)

  // ---------- first person ----------
  // each key: [seconds, where the fist is x y z, where the blade points x y z, where the elbow is from there x y z, the wrist's turn], seen from the eye (x right, y up, z back).
  // The game deals the damage 0.12 s after the button: that is where every strike lands.
  const END = [[0.42, -0.13, -0.43, -0.29, 0.2, 0.75, -0.6, -0.35, -0.75, 0.5, 0]];
  const CUT = [
    { rev: false, kick: [0.004, -0.022, -0.03], keys: [ // across, left to right
      [0, -0.23, -0.2, -0.31, -0.25, 0.9, -0.3, -0.35, -0.75, 0.5, 0], [0.075, -0.215, -0.02, -0.37, -0.66, 0.74, 0.02, -0.42, -0.72, 0.5, 0], [0.125, -0.02, -0.035, -0.46, -0.1, 0.66, -0.74, -0.56, -0.6, 0.55, 0],
      [0.18, 0.15, -0.085, -0.43, 0.7, 0.6, -0.4, -0.64, -0.5, 0.58, 0.1], [0.27, 0.185, -0.12, -0.41, 0.84, 0.46, -0.28, -0.64, -0.5, 0.58, 0.15]] },
    { rev: false, kick: [-0.012, 0.008, 0.012], keys: [ // straight in, and turned
      [0, -0.2, -0.24, -0.27, 0.1, 0.5, -0.85, -0.3, -0.8, 0.5, 0], [0.075, -0.15, -0.125, -0.27, 0.22, 0.42, -0.88, -0.3, -0.84, 0.42, -0.2], [0.125, -0.055, -0.085, -0.47, 0.2, 0.38, -0.9, -0.36, -0.7, 0.62, 0],
      [0.195, -0.04, -0.07, -0.49, 0.2, 0.4, -0.9, -0.4, -0.66, 0.62, 0.8], [0.28, -0.11, -0.115, -0.35, 0.16, 0.48, -0.86, -0.34, -0.78, 0.5, 0.35]] },
    { rev: true, kick: [-0.03, -0.006, 0.01], keys: [ // from above, the blade out of the bottom of the fist
      [0, -0.23, -0.16, -0.31, 0.1, 0, -1, -0.35, -0.85, 0.4, 0], [0.08, -0.13, 0.105, -0.38, 0.3, 0.02, -0.95, -0.4, -0.86, 0.3, 0], [0.13, -0.012, -0.015, -0.49, 0.12, -0.66, -0.74, -0.62, -0.4, 0.66, 0],
      [0.19, 0.022, -0.125, -0.46, 0.06, -0.92, -0.38, -0.66, -0.22, 0.7, 0.1], [0.28, 0.012, -0.15, -0.43, 0.04, -0.95, -0.3, -0.66, -0.26, 0.7, 0.12]] },
  ];
  const SHOW = [[0.4, -0.085, -0.1, -0.37, 0.12, 0.93, -0.32, -0.42, -0.76, 0.48, 0], [0.6, -0.09, -0.105, -0.37, 0.1, 0.9, -0.4, -0.42, -0.76, 0.48, 0], [0.78, -0.13, -0.43, -0.29, 0.2, 0.75, -0.6, -0.35, -0.75, 0.5, 0]]; // after a kill: held up, once round the finger, away
  const SHOWR = SHOW.map((k, i) => (i < 2 ? [...k.slice(0, 4), 0.86, -0.12 + i * 0.1, -0.5, ...k.slice(7)] : [...k.slice(0, 4), 0.6, -0.5, -0.6, ...k.slice(7)])), LINES = CUT.map((c) => [c.keys.concat(END), c.keys.concat(c.rev ? SHOWR : SHOW)]);
  // the keys joined by one smooth line
  const at = (K, t, o) => {
    const n = K.length; let i = 0; while (i < n - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], x = clamp((t - a[0]) / h, 0, 1), x2 = x * x, x3 = x2 * x, p = K[i - 1], q = K[i + 2];
    for (let k = 1; k < 11; k++) { const ma = p ? (b[k] - p[k]) / (b[0] - p[0]) : 0, mb = q ? (q[k] - a[k]) / (q[0] - a[0]) : 0; o[k - 1] = (2 * x3 - 3 * x2 + 1) * a[k] + (x3 - 2 * x2 + x) * h * ma + (3 * x2 - 2 * x3) * b[k] + (x3 - x2) * h * mb; } return o;
  };
  const T = { o: [], P: new V3(), B: new V3(), D: new V3(), X: new V3(), Y: new V3(), Z: new V3(), q: new Q(), q1: new Q(), q2: new Q(), m: new M4(), g: new M4(), gi: new M4(), w: new V3(), e: new V3(), e2: new V3(), e3: new V3(), AZ: new V3(0, 0, 1) };
  // where fist, blade and elbow are at t: into T.P, T.B, T.D
  const line = (S, t) => { const o = at(LINES[S.n][S.killed ? 1 : 0], t, T.o); T.P.set(o[0], o[1], o[2]); T.B.set(o[3], o[4], o[5]).normalize(); T.D.set(o[6], o[7], o[8]).normalize(); return o[9]; };
  // the hand's turn: the thumb along the blade (or away from it), the knuckles away from the elbow, so the wrist never breaks
  const turn = (S, roll) => { T.Z.copy(T.B); if (CUT[S.n].rev) T.Z.negate(); T.Y.copy(T.D).addScaledVector(T.Z, -T.D.dot(T.Z)).normalize(); T.X.crossVectors(T.Y, T.Z); T.m.makeBasis(T.X, T.Y, T.Z); T.q.setFromRotationMatrix(T.m); if (roll) T.q.premultiply(T.q1.setFromAxisAngle(T.B, roll)); return T.q; };

  let bloody = null; // the same blade, used
  const red = (mesh) => {
    if (bloody) return bloody; const src = mesh.material, M = SS.meleeMats(), wet = (flat, n, rough) => { const im = flat.map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'), w = c.width, h = c.height; x.drawImage(im, 0, 0);
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const a = w * (0.3 + 0.7 * Math.sqrt(r())), b = r() * h, l = (6 + r() * 26) * w / 256, t = (1.5 + r() * 5) * h / 64; x.fillStyle = `rgba(${70 + r() * 60},${4 + r() * 8},${6 + r() * 8},${0.35 + r() * 0.5})`; x.beginPath(); x.ellipse(a, b, l * 0.5, t * 0.5, (r() - 0.5) * 0.5, 0, 7); x.fill(); }
    const tx = new THREE.CanvasTexture(c); tx.encoding = flat.map.encoding; tx.wrapS = flat.map.wrapS; tx.wrapT = flat.map.wrapT; tx.anisotropy = flat.map.anisotropy; const m = flat.clone(); m.map = tx; m.roughness = rough; return m; };
    bloody = src.slice(); bloody[0] = wet(M.knife, 70, 0.3); bloody[1] = wet(M.damask, 64, 0.27); bloody[2] = M.edge; return bloody;
  };

  // the air the blade leaves behind it: a thin sheet from its middle to its point
  const N = 14, trail = () => {
    const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.frustumCulled = false; m.visible = false; m.userData.noProbe = true; return m;
  };

  SS.Stab = {
    LEN: 0.56, LONG: 0.92, TP: 0.52,
    build(g) { // with the arms, once a match
      const vm = g.vm, k = vm.knife = new THREE.Group(), mesh = SS.buildKnife(); mesh.castShadow = false; mesh.userData.noProbe = true; k.add(mesh); k.visible = false; k.position.copy(CLOSED); vm.handL.add(k); vm.kmesh = mesh; vm.kclean = mesh.material; red(mesh);
      vm.trail = trail(); vm.root.add(vm.trail); vm.stab = { t: 99, n: 2, stop: 0, w: 0, killed: false, wet: 0 };
    },
    start(g) { // the button
      const p = g.player, S = g.vm && g.vm.stab; p.knV = ((p.knV === undefined ? -1 : p.knV) + 1) % 3; p.knA = 0; if (!S) return;
      S.n = p.knV; S.t = 0; S.w0 = S.w * 0.8; S.stop = 0; S.killed = false; S.hit = false; S.struck = false; if (g.clock - S.wet > 14) g.vm.kmesh.material = g.vm.kclean; // (wiped, after a while)
      SS.Audio.hand && SS.Audio.hand('pouch', 0.3); if (!g.fp) S.t = 99; // (third person: the body does it)
    },
    hit(g, z, wall) { // it went in
      const S = g.vm && g.vm.stab, k = S && CUT[S.n].kick; if (!S) return; S.hit = true; S.stop = wall ? 0.03 : 0.055; g.shake = Math.max(g.shake, wall ? 0.12 : 0.2); g.camFx.kickP += k[0] * 0.8 + 0.006;
      if (wall) return; S.killed = z.state === 'dead'; if (!(z.kind && z.kind.hitFx)) { g.vm.kmesh.material = red(g.vm.kmesh); S.wet = g.clock; } // (plastic does not bleed)
      if (SS.Audio.meleeHit) SS.Audio.meleeHit('m_blade', 0.5, 0);
    },
    // before the gun is placed: it is held in one hand meanwhile, out of the way, against the chest
    body(g, dt, pos, rot) {
      const vm = g.vm, S = vm.stab, p = g.player, end = S.killed ? this.LONG : this.LEN; if (!(p.knA < end + 0.4)) S.t = 99; if (S.t >= end) { S.w = 0; return; }
      const busy = p.knifeT <= 0 && (p.fireCd > 0.01 || p.reloadT > 0 || p.switchT > 0 || (p.swingT || 0) > 0 || g.ads > 0.6); if (busy) S.rush = true; else if (p.knifeT > 0) S.rush = false; // needed elsewhere: back at once
      if (S.stop > 0) { S.stop -= dt; S.t += dt * 0.08; } else S.t += dt * (S.rush ? 3 : 1);
      if (!S.struck && S.t > 0.08) { S.struck = true; const k = CUT[S.n].kick; g.camFx.kickP += k[0]; g.camFx.kickY += k[1]; g.camFx.kickR += k[2]; }
      const e = sm(0, 0.09, S.t) * (1 - sm(end - 0.2, end, S.t)), b = sm(0.08, 0.13, S.t) * (1 - sm(0.16, 0.34, S.t)), side = S.n === 0 ? 1 : 0.4, m = vm.melee ? 1.5 : 1;
      if (g.ads > 0) pos.lerp(T.w.copy(vm.hip), g.ads * e); pos.x += (0.045 + 0.02 * b * side) * e * m; pos.y -= (0.062 + 0.02 * b) * e * m; pos.z += (0.035 + 0.02 * b) * e; rot.x += (0.2 - 0.1 * b) * e; rot.y -= (0.2 + 0.12 * b * side) * e; rot.z += (0.26 + 0.1 * b) * e;
    },
    // after it: the left arm, from wherever it was on the gun to the knife's line and back
    hand(g) {
      const vm = g.vm, S = vm.stab, end = S.killed ? this.LONG : this.LEN, off = end - 0.16; if (S.t >= end) { vm.knife.visible = vm.trail.visible = false; return; }
      const w = S.w = Math.max(sm(-0.01, 0.06, S.t), S.t < 0.06 ? S.w0 || 0 : 0) * (1 - sm(off, end, S.t)), h = vm.handL, gun = vm.gun, spinT = S.killed ? sm(0.36, 0.62, S.t) : 0, spin = spinT > 0 && spinT < 1;
      const roll = line(S, S.t); turn(S, roll); gun.updateMatrix(); T.g.makeRotationZ(vm.root.rotation.z).multiply(gun.matrix); T.gi.copy(T.g).invert(); // the gun as it is on the screen
      // the elbow as it was, on the screen; then everything part of the way over
      T.e.set(0, -0.34 * vm.foreL.scale.y, 0).applyQuaternion(vm.foreL.quaternion).add(vm.foreL.position).applyMatrix4(T.g);
      T.q2.setFromRotationMatrix(T.g); T.q1.copy(T.q2).multiply(h.quaternion); T.w.copy(h.position).applyMatrix4(T.g);
      const wrist = T.e2.copy(CLOSED).applyQuaternion(T.q).negate().add(T.P), elbow = T.e3.copy(wrist).addScaledVector(T.D, 0.36);
      T.w.lerp(wrist, w); T.q1.slerp(T.q, w); T.e.lerp(elbow, w);
      h.position.copy(T.w).applyMatrix4(T.gi); h.quaternion.copy(T.q2).invert().multiply(T.q1);
      const pose = spin ? 'relax' : w > 0.35 ? 'fist' : null; if (pose && vm.handLcur !== pose) { h.geometry = SS.Hands.hand(1, pose, g.vmArm); vm.handLcur = pose; }
      g.vmLimb(vm.foreL, h.position, T.e.applyMatrix4(T.gi), h.quaternion);
      // the knife in the fist: forward, or turned round; once round the finger after a kill
      const k = vm.knife, rev = CUT[S.n].rev; k.visible = S.t > 0.02 && S.t < off + 0.05; vm.kmesh.position.set(0, 0, 0.036); vm.kmesh.rotation.set(0, 0, rev ? 0 : PI); // (its edge always toward the knuckles)
      k.position.copy(CLOSED); if (spin) k.position.z += 0.02 * Math.sin(spinT * PI); k.rotation.set((rev ? PI : 0) - spinT * PI * 2, 0, 0);
      // the streak: where the blade was over the last few hundredths of a second
      const tr = vm.trail, f = sm(0.085, 0.12, S.t) * (1 - sm(0.17, 0.27, S.t)) * (S.n === 1 ? 0.35 : 1); tr.visible = f > 0.01; if (!tr.visible) return;
      const A = tr.geometry.attributes.position, C = tr.geometry.attributes.color, back = Math.min(0.075, S.t - 0.07), hot = S.hit;
      for (let i = 0; i < N; i++) { const u = i / (N - 1); line(S, S.t - back * (1 - u)); A.setXYZ(i * 2, T.P.x + T.B.x * 0.1, T.P.y + T.B.y * 0.1, T.P.z + T.B.z * 0.1); A.setXYZ(i * 2 + 1, T.P.x + T.B.x * 0.24, T.P.y + T.B.y * 0.24, T.P.z + T.B.z * 0.24); const v = u * u * 0.3 * f; C.setXYZ(i * 2, 0, 0, 0); C.setXYZ(i * 2 + 1, v, v * (hot ? 0.3 : 0.98), v * (hot ? 0.28 : 1.05)); }
      A.needsUpdate = C.needsUpdate = true; tr.rotation.z = -vm.root.rotation.z;
    },

    // ---------- third person (you and your teammates) ----------
    // [seconds, chest x y, shoulder x y z, elbow, wrist x z]
    BODY: [
      [[0, 0.08, 0.2, -1.0, 0, 0.35, -1.3, 0, 0], [0.08, 0.04, 0.5, -1.35, 0, 0.95, -0.9, 0.2, 0], [0.14, 0.14, -0.05, -1.5, 0, 0.22, -0.2, 0.55, 0], [0.21, 0.16, -0.42, -1.45, 0, -0.2, -0.3, 0.6, -0.3], [0.34, 0.12, -0.34, -1.2, 0, -0.26, -0.7, 0.4, -0.2], [0.52, 0.06, 0, -0.9, 0, -0.4, -1.0, 0, 0]],
      [[0, 0.08, 0.2, -0.7, 0, 0.2, -1.6, 0.5, 0], [0.08, 0.02, 0.5, -0.35, 0, 0.3, -1.9, 0.7, 0], [0.14, 0.22, -0.3, -1.5, 0, 0.14, -0.1, 1.0, 0], [0.23, 0.24, -0.36, -1.5, 0, 0.12, -0.06, 1.0, 0.5], [0.34, 0.12, -0.1, -1.0, 0, 0.05, -1.1, 0.7, 0.2], [0.52, 0.06, 0, -0.9, 0, -0.4, -1.0, 0, 0]],
      [[0, 0.0, 0.15, -1.9, 0, 0.25, -1.3, 0, 0], [0.08, -0.1, 0.3, -2.75, 0, 0.18, -0.8, -0.3, 0], [0.14, 0.2, -0.08, -1.75, 0, 0.08, -0.25, -0.1, 0], [0.22, 0.34, -0.24, -1.05, 0, 0.02, -0.25, 0.25, 0], [0.34, 0.24, -0.18, -1.0, 0, 0, -0.45, 0.2, 0], [0.52, 0.06, 0, -0.9, 0, -0.4, -1.0, 0, 0]],
    ],
    on(p) { return p.knA !== undefined && p.knA < this.TP; },
    tp(g, p, J) {
      if (!this.on(p)) { if (J.knife) J.knife.visible = false; return false; }
      const K = this.BODY[p.knV || 0], t = p.knA; let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], x = sm(a[0], b[0], t), v = (k) => a[k] + (b[k] - a[k]) * x, rev = CUT[p.knV || 0].rev;
      if (!J.knife) { const k = J.knife = new THREE.Group(), m = SS.buildKnife(); k.add(m); m.castShadow = false; m.position.set(0, 0, 0.036); m.rotation.z = PI; k.scale.setScalar(1.25); k.position.copy(CLOSED); J.handL.add(k); }
      J.knife.visible = t < 0.44; J.knife.rotation.x = rev ? PI : 0; J.knife.children[0].rotation.z = rev ? 0 : PI; g.handPose(J, 1, 'fist');
      const aim = (p.pitch || 0) * 0.6 * sm(0.05, 0.13, t) * (1 - sm(0.34, 0.5, t));
      J.spine.rotation.set(v(1), v(2), 0); J.head.rotation.y = -v(2) * 0.8; J.shL.rotation.set(v(3) - aim, v(4), v(5)); J.elL.rotation.x = v(6); J.handL.rotation.set(v(7), 0, v(8));
      J.shR.rotation.set(-0.65 + v(1) * 0.3, 0, 0.32); J.elR.rotation.x = -1.15; J.handR.rotation.z = 0.2; // the gun held in against the ribs
      return true;
    },
  };
})(window.SS);
