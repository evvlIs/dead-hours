// DEAD HOURS — what you do in the menu when nobody says anything: wave, bow, laugh, pray, dance (js/main.js: act).
// SS.ACTS is the list. A pose works on anything with our joints.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand, pick = SS.pick, $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const _t = new V3(), _p = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), UP = new V3(0, 1, 0);

  // ====================================================================================================================
  // THE POSES. t: seconds in, d: how long it lasts. L(joint, x, y, z) turns a joint, A(side, hand x y z, elbow x y z) puts a hand
  // somewhere (1 = left), H(y) how high the hips are, R: { yaw, x, y, z, pitch } moves the whole body
  // ====================================================================================================================
  const io = (t, d, a = 0.45, b = 0.45) => Math.min(ease(t / a), ease((d - t) / b));
  const E = SS.ACTS = [
    { id: 'wave', name: 'Over Here', line: 'Wave to somebody. Anybody.', d: 2.5, at: 0.95, say: ['Hey!', 'Over here!', 'Hello?'], pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.3, 0.35), s = Math.sin(t * 11); A(1, 0.34 + s * 0.17, 0.42 - Math.abs(s) * 0.02, 0.1, 1, -0.25, -0.1, k); L(J.handL, -0.1, 0, -Math.sin(t * 11 - 0.7) * 0.42 * k); L(J.shR, 0.05, 0, -0.13); L(J.elR, -0.2, 0, 0); L(J.spine, -0.03, 0, -0.07 * k); L(J.head, -0.1 * k, 0.12 * k, 0.12 * k); H(0.95 + Math.abs(Math.sin(t * 5.5)) * 0.016 * k); } },
    { id: 'bow', name: 'Deep Bow', line: 'Thank you. You have been a wonderful crowd.', d: 2.9, at: 1.3, say: ['Thank you, thank you.', 'You\'re too kind.'], pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.6, 0.6), f = ease(t / 0.4); A(-1, -0.02, -0.25, 0.2, -0.7, -0.5, -0.1, f); L(J.handR, 0, 0, 0); L(J.shL, 0.12 + 0.5 * k, 0, 0.2 + 1.05 * f); L(J.elL, -0.25, 0, 0); L(J.handL, -0.3 * k, 0, 0.3 * k); L(J.spine, 0.86 * k, 0, 0); L(J.head, 0.42 * k, 0, 0); L(J.thR, 0.4 * k, 0, -0.03); L(J.knR, 0.18 * k, 0, 0); L(J.thL, -0.16 * k, 0, 0.03); L(J.knL, 0.26 * k, 0, 0); H(0.95 - 0.06 * k); } },
    { id: 'laugh', name: 'Laugh', line: 'It is not funny. None of this is funny.', d: 3, at: 0.8, laugh: true, pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.25, 0.4), f = ease((t - 1.15) / 0.35), s = Math.abs(Math.sin(t * 15)), sl = Math.max(0, Math.sin(t * 10)); L(J.spine, lerp(-0.2, 0.62, f) * k + s * 0.05 * k, 0, Math.sin(t * 3) * 0.05 * k); L(J.head, lerp(-0.42, 0.1, f) * k - s * 0.06 * k, 0, Math.sin(t * 4) * 0.1 * k); A(1, 0.07, -0.27, 0.17, 1, -0.5, -0.2, k); A(-1, lerp(-0.05, -0.2, f), lerp(-0.24, -0.46, f) + sl * 0.17 * f, lerp(0.18, 0.3, f), -1, -0.5, -0.2, k); L(J.thL, -0.24 * f * k, 0, 0.05); L(J.thR, -0.24 * f * k, 0, -0.05); L(J.knL, 0.46 * f * k, 0, 0); L(J.knR, 0.46 * f * k, 0, 0); H(0.95 - 0.045 * f * k + s * 0.012 * k); } },
    { id: 'pray', name: 'Last Rites', line: 'A few words. They had names once.', d: 4.2, at: 1.8, say: ['Rest now.', 'Go home.', 'Amen.'], pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.7, 0.7), h = ease((t - 0.35) / 0.5) * ease((d - t) / 0.4); H(lerp(0.95, 0.5, k)); L(J.thL, 0.1 * k, 0, 0.09 * k); L(J.thR, 0.1 * k, 0, -0.09 * k); L(J.knL, 1.5 * k, 0, 0); L(J.knR, 1.5 * k, 0, 0); if (J.ftL) { L(J.ftL, 0.9 * k, 0, 0); L(J.ftR, 0.9 * k, 0, 0); } L(J.spine, 0.16 * k + Math.sin(t * 1.6) * 0.015, 0, 0); L(J.head, 0.46 * k, 0, 0); A(1, 0.02, -0.035, 0.235, 0.9, -1, 0, h); A(-1, -0.02, -0.035, 0.235, -0.9, -1, 0, h); } },
    { id: 'jig', name: 'Danse Macabre', line: 'We all dance the same dance in the end.', d: 14, at: 0.28, tune: 'jig', pose(J, t, d, { L, A, H, R }) { const k = io(t, d, 0.3, 0.4), b = t * 6, u = Math.sin(b), q = clamp(u * 2.4, -1, 1), a = Math.max(0, u), c = Math.max(0, -u); A(1, 0.48, 0.03 + q * 0.26, 0.12, 0.7, -q, 0.05, k); A(-1, -0.48, 0.03 - q * 0.26, 0.12, -0.7, q, 0.05, k); L(J.handL, 0, 0, q * 0.4 * k); L(J.handR, 0, 0, q * 0.4 * k); L(J.thL, -1.15 * a * k, 0, 0.34 * a * k + 0.05); L(J.knL, 1.35 * a * k, 0, 0); L(J.thR, -1.15 * c * k, 0, -0.34 * c * k - 0.05); L(J.knR, 1.35 * c * k, 0, 0); L(J.spine, 0.06, 0, -u * 0.13 * k); L(J.head, 0.04, 0, u * 0.3 * k); H(0.95 + (Math.abs(Math.cos(b)) < 0.7 ? 0.035 * k * Math.sqrt(1 - Math.pow(Math.cos(b) / 0.7, 2)) : 0)); R.x = u * 0.05 * k; R.yaw = Math.sin(b / 8) * 0.7 * k; } },
    { id: 'waltz', name: 'Dance Alone', line: 'Hold your arms the way you used to.', d: 14, at: 1.1, tune: 'waltz', pose(J, t, d, { L, A, H, R }) { const k = io(t, d, 0.5, 0.5), b = t * 7.06, u = Math.sin(b), v = Math.sin(b / 3); A(1, 0.4, 0.05 + u * 0.012, 0.36, 0.6, -1, -0.1, k); A(-1, -0.1, -0.06, 0.34, -1, -0.35, 0, k); L(J.spine, -0.07, v * 0.13 * k, v * 0.11 * k); L(J.head, -0.1 * k, 0.34 * k, -v * 0.14 * k); L(J.thL, (-0.06 + u * 0.32) * k, 0, 0.04); L(J.thR, (-0.06 - u * 0.32) * k, 0, -0.04); L(J.knL, (0.12 + Math.max(0, -u) * 0.5) * k, 0, 0); L(J.knR, (0.12 + Math.max(0, u) * 0.5) * k, 0, 0); H(0.94 + Math.abs(u) * 0.03 * k); R.yaw = t * 1.15; R.x = Math.sin(t * 1.15) * 0.2 * k; R.z = (Math.cos(t * 1.15) - 1) * 0.2 * k; } },
    { id: 'taunt', name: 'Come Closer', line: 'They come running. Kills pay half again.', d: 2.3, at: 0.9, say: ['Come on, then.', 'Is that all of you?', 'Closer. That\'s it.'], pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.3, 0.35), c = 0.5 - 0.5 * Math.cos(t * 7.4); A(1, 0.2, -0.4, 0.02, 1, 0.1, -0.5, k); A(-1, -0.15, 0.0 + 0.1 * c, 0.5 - 0.17 * c, -0.5, -1, 0, k); L(J.handR, (-0.15 - 0.85 * c) * k, -1.5 * k, 0); L(J.spine, -0.06 * k, -0.1 * k, 0.07 * k); L(J.head, (0.12 - 0.14 * c) * k, 0.1 * k, -0.16 * k); L(J.thL, -0.1 * k, 0, 0.12 * k); L(J.knL, 0.24 * k, 0, 0); H(0.94); } },
  ];
  const IDX = {}; E.forEach((e, i) => { IDX[e.id] = i; });

  // put a body into pose i, k of the way
  const RO = { yaw: 0, x: 0, y: 0, z: 0, pitch: 0 };
  function pose(J, i, t, k) {
    const e = E[i]; RO.yaw = RO.x = RO.y = RO.z = RO.pitch = 0; if (!e || k < 0.004) return RO;
    const L = (j, x, y, z) => { if (!j) return; const r = j.rotation; r.set(lerp(r.x, x, k), lerp(r.y, y, k), lerp(r.z, z, k)); };
    const A = (s, x, y, z, px, py, pz, w = 1) => { const sh = s > 0 ? J.shL : J.shR, el = s > 0 ? J.elL : J.elR, w2 = clamp(w, 0, 1) * k; if (w2 < 0.004) return; _q.copy(sh.quaternion); const a = el.rotation.x, b = el.rotation.y, c = el.rotation.z; SS.reach(sh, el, 0.28, 0.27, _t.set(x, y, z), _p.set(px, py, pz)); if (w2 < 0.999) { const n = el.rotation.x; sh.quaternion.copy(_q.slerp(_q2.copy(sh.quaternion), w2)); el.rotation.set(lerp(a, n, w2), lerp(b, 0, w2), lerp(c, 0, w2)); } };
    const H = (y) => { J.hips.position.y = lerp(J.hips.position.y, y, k); };
    e.pose(J, t, e.d, { L, A, H, R: RO }); RO.yaw *= 1; RO.x *= k; RO.y *= k; RO.z *= k; RO.pitch *= k; return RO;
  }
  // ... and move the body itself (root faces +z of its own)
  function seat(root, R) { if (R.yaw) root.rotation.y += R.yaw; if (R.pitch) root.rotation.x += R.pitch; if (R.x || R.z) { const a = root.rotation.y - R.yaw, c = Math.cos(a), s = Math.sin(a); root.position.x += R.x * c + R.z * s; root.position.z += -R.x * s + R.z * c; } if (R.y) root.position.y += R.y; }
  SS.actPose = (J, root, i, t, k = 1) => { const R = pose(J, i, t, k); if (root) seat(root, R); };

})(window.SS);
