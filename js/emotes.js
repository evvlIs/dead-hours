// DEAD HOURS — emotes: hold H (or the 💀 button on a phone) and pick one off the wheel.
// SS.EMOTES is the list. A pose works on anything with our joints: you, your teammates, whoever stands in the lobby, and the
// dead, who sometimes copy what they see. Two of them do something: play dead and they lose you (once a wave), taunt them and
// they come running but every kill pays half again for a while.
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
  const E = SS.EMOTES = [
    { id: 'wave', name: 'Over Here', line: 'Wave to somebody. Anybody.', d: 2.5, at: 0.95, say: ['Hey!', 'Over here!', 'Hello?'], pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.3, 0.35), s = Math.sin(t * 11); A(1, 0.34 + s * 0.17, 0.42 - Math.abs(s) * 0.02, 0.1, 1, -0.25, -0.1, k); L(J.handL, -0.1, 0, -Math.sin(t * 11 - 0.7) * 0.42 * k); L(J.shR, 0.05, 0, -0.13); L(J.elR, -0.2, 0, 0); L(J.spine, -0.03, 0, -0.07 * k); L(J.head, -0.1 * k, 0.12 * k, 0.12 * k); H(0.95 + Math.abs(Math.sin(t * 5.5)) * 0.016 * k); } },
    { id: 'bow', name: 'Deep Bow', line: 'Thank you. You have been a wonderful crowd.', d: 2.9, at: 1.3, say: ['Thank you, thank you.', 'You\'re too kind.'], pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.6, 0.6), f = ease(t / 0.4); A(-1, -0.02, -0.25, 0.2, -0.7, -0.5, -0.1, f); L(J.handR, 0, 0, 0); L(J.shL, 0.12 + 0.5 * k, 0, 0.2 + 1.05 * f); L(J.elL, -0.25, 0, 0); L(J.handL, -0.3 * k, 0, 0.3 * k); L(J.spine, 0.86 * k, 0, 0); L(J.head, 0.42 * k, 0, 0); L(J.thR, 0.4 * k, 0, -0.03); L(J.knR, 0.18 * k, 0, 0); L(J.thL, -0.16 * k, 0, 0.03); L(J.knL, 0.26 * k, 0, 0); H(0.95 - 0.06 * k); } },
    { id: 'laugh', name: 'Laugh', line: 'It is not funny. None of this is funny.', d: 3, at: 0.8, laugh: true, pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.25, 0.4), f = ease((t - 1.15) / 0.35), s = Math.abs(Math.sin(t * 15)), sl = Math.max(0, Math.sin(t * 10)); L(J.spine, lerp(-0.2, 0.62, f) * k + s * 0.05 * k, 0, Math.sin(t * 3) * 0.05 * k); L(J.head, lerp(-0.42, 0.1, f) * k - s * 0.06 * k, 0, Math.sin(t * 4) * 0.1 * k); A(1, 0.07, -0.27, 0.17, 1, -0.5, -0.2, k); A(-1, lerp(-0.05, -0.2, f), lerp(-0.24, -0.46, f) + sl * 0.17 * f, lerp(0.18, 0.3, f), -1, -0.5, -0.2, k); L(J.thL, -0.24 * f * k, 0, 0.05); L(J.thR, -0.24 * f * k, 0, -0.05); L(J.knL, 0.46 * f * k, 0, 0); L(J.knR, 0.46 * f * k, 0, 0); H(0.95 - 0.045 * f * k + s * 0.012 * k); } },
    { id: 'pray', name: 'Last Rites', line: 'A few words. They had names once.', d: 4.2, at: 1.8, say: ['Rest now.', 'Go home.', 'Amen.'], pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.7, 0.7), h = ease((t - 0.35) / 0.5) * ease((d - t) / 0.4); H(lerp(0.95, 0.5, k)); L(J.thL, 0.1 * k, 0, 0.09 * k); L(J.thR, 0.1 * k, 0, -0.09 * k); L(J.knL, 1.5 * k, 0, 0); L(J.knR, 1.5 * k, 0, 0); if (J.ftL) { L(J.ftL, 0.9 * k, 0, 0); L(J.ftR, 0.9 * k, 0, 0); } L(J.spine, 0.16 * k + Math.sin(t * 1.6) * 0.015, 0, 0); L(J.head, 0.46 * k, 0, 0); A(1, 0.02, -0.035, 0.235, 0.9, -1, 0, h); A(-1, -0.02, -0.035, 0.235, -0.9, -1, 0, h); } },
    { id: 'jig', name: 'Danse Macabre', line: 'We all dance the same dance in the end.', d: 14, at: 0.28, tune: 'jig', pose(J, t, d, { L, A, H, R }) { const k = io(t, d, 0.3, 0.4), b = t * 6, u = Math.sin(b), q = clamp(u * 2.4, -1, 1), a = Math.max(0, u), c = Math.max(0, -u); A(1, 0.48, 0.03 + q * 0.26, 0.12, 0.7, -q, 0.05, k); A(-1, -0.48, 0.03 - q * 0.26, 0.12, -0.7, q, 0.05, k); L(J.handL, 0, 0, q * 0.4 * k); L(J.handR, 0, 0, q * 0.4 * k); L(J.thL, -1.15 * a * k, 0, 0.34 * a * k + 0.05); L(J.knL, 1.35 * a * k, 0, 0); L(J.thR, -1.15 * c * k, 0, -0.34 * c * k - 0.05); L(J.knR, 1.35 * c * k, 0, 0); L(J.spine, 0.06, 0, -u * 0.13 * k); L(J.head, 0.04, 0, u * 0.3 * k); H(0.95 + (Math.abs(Math.cos(b)) < 0.7 ? 0.035 * k * Math.sqrt(1 - Math.pow(Math.cos(b) / 0.7, 2)) : 0)); R.x = u * 0.05 * k; R.yaw = Math.sin(b / 8) * 0.7 * k; } },
    { id: 'waltz', name: 'Dance Alone', line: 'Hold your arms the way you used to.', d: 14, at: 1.1, tune: 'waltz', pose(J, t, d, { L, A, H, R }) { const k = io(t, d, 0.5, 0.5), b = t * 7.06, u = Math.sin(b), v = Math.sin(b / 3); A(1, 0.4, 0.05 + u * 0.012, 0.36, 0.6, -1, -0.1, k); A(-1, -0.1, -0.06, 0.34, -1, -0.35, 0, k); L(J.spine, -0.07, v * 0.13 * k, v * 0.11 * k); L(J.head, -0.1 * k, 0.34 * k, -v * 0.14 * k); L(J.thL, (-0.06 + u * 0.32) * k, 0, 0.04); L(J.thR, (-0.06 - u * 0.32) * k, 0, -0.04); L(J.knL, (0.12 + Math.max(0, -u) * 0.5) * k, 0, 0); L(J.knR, (0.12 + Math.max(0, u) * 0.5) * k, 0, 0); H(0.94 + Math.abs(u) * 0.03 * k); R.yaw = t * 1.15; R.x = Math.sin(t * 1.15) * 0.2 * k; R.z = (Math.cos(t * 1.15) - 1) * 0.2 * k; } },
    { id: 'dead', name: 'Play Dead', line: 'They leave their own alone. Once a wave.', d: 8, at: 2.2, far: 1, pose(J, t, d, { L, A, H, R }) { const up = ease((d - t) / 0.7), s = Math.min(ease(t / 0.3), 1) * up, w = t < 0.75 ? ease(t / 0.35) : 0, f = clamp((t - 0.72) / 0.42, 0, 1), g = f * f, bo = f >= 1 ? Math.max(0, Math.sin((t - 1.14) * 13)) * Math.exp(-(t - 1.14) * 8) * 0.1 : 0; R.pitch = (-1.5 * g + bo - 0.12 * w) * up; R.y = 0.12 * g * up; if (w > 0) A(1, 0.05, 0.27, 0.15, 1, -0.2, 0, w); const n = g * up; L(J.spine, -0.2 * w * s + 0.02 * n, 0, 0.1 * n); L(J.head, -0.3 * w * s + 0.05 * n, 0.62 * n, 0.1 * n); if (n > 0.02) { L(J.shL, -0.3 * n, 0, 1.25 * n + (1 - n) * 0.4); L(J.elL, -0.35, 0, 0); L(J.shR, -2.3 * n, 0, -0.42 * n); L(J.elR, -0.5, 0, 0); L(J.thL, -0.62 * n, 0, 0.18 * n); L(J.knL, 0.95 * n, 0, 0); L(J.thR, 0.02, 0, -0.16 * n); L(J.knR, 0.08, 0, 0); } else { L(J.knL, 0.2 * s, 0, 0); L(J.knR, 0.24 * s, 0, 0); } if (t > 2.4 && t < 2.75) L(J.head, 0.05, 0.62 - Math.sin((t - 2.4) * 9) * 0.5, 0.1); } },
    { id: 'taunt', name: 'Come Closer', line: 'They come running. Kills pay half again.', d: 2.3, at: 0.9, say: ['Come on, then.', 'Is that all of you?', 'Closer. That\'s it.'], pose(J, t, d, { L, A, H }) { const k = io(t, d, 0.3, 0.35), c = 0.5 - 0.5 * Math.cos(t * 7.4); A(1, 0.2, -0.4, 0.02, 1, 0.1, -0.5, k); A(-1, -0.15, 0.0 + 0.1 * c, 0.5 - 0.17 * c, -0.5, -1, 0, k); L(J.handR, (-0.15 - 0.85 * c) * k, -1.5 * k, 0); L(J.spine, -0.06 * k, -0.1 * k, 0.07 * k); L(J.head, (0.12 - 0.14 * c) * k, 0.1 * k, -0.16 * k); L(J.thL, -0.1 * k, 0, 0.12 * k); L(J.knL, 0.24 * k, 0, 0); H(0.94); } },
  ];
  const IDX = {}; E.forEach((e, i) => { IDX[e.id] = i; });

  // put a body into emote i, k of the way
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
  SS.emotePose = (J, root, i, t, k = 1) => { const R = pose(J, i, t, k); if (root) seat(root, R); };

  // ====================================================================================================================
  // PICTURES for the wheel: you, in every one of them
  // ====================================================================================================================
  let PK = '', PICS = [];
  function pictures() {
    const q = SS.Save.data.equip, key = q.outfit + '|' + q.gear + '|' + q.back; if (PK === key && PICS.length) return PICS; if (!SS.portrait) return PICS; PK = key; PICS = [];
    for (let i = 0; i < E.length; i++) { let h; try { h = SS.buildPlayer(q.outfit, q.gear, q.back, { fold: true, res: 2 }); const J = h.J; J.shR.rotation.z = -0.12; J.shL.rotation.z = 0.12; h.root.rotation.y = E[i].id === 'dead' ? 1.15 : E[i].id === 'waltz' ? -0.7 : 0.22; pose(J, i, E[i].at, 1); seat(h.root, Object.assign({}, RO, { yaw: 0, x: 0, z: 0 })); PICS[i] = SS.portrait(h.root, { n: 176, up: E[i].id === 'dead' ? 0.62 : 0.1, fit: 1.05, box: E[i].id === 'dead' ? null : [0, 0.98, 0, 1.12, 2.02] }); } catch (e) { console.error(e); PICS[i] = ''; } if (h && h.free) h.free(); }
    return PICS;
  }
  SS.emotePics = pictures;

  // ====================================================================================================================
  // IN A MATCH
  // ====================================================================================================================
  const HOLD = 'Hold still.';
  SS.Emotes = class {
    constructor(g) { this.g = g; this.i = -1; this.t = 0; this.k = 0; this.cam = null; this.last = SS.Save.data.lastEmote || 0; this.wheel = null; this.open = false; this.hid = 0; this.deadWave = -1; this.tauntT = 0; this.tauntCd = 0; this.mimCd = 0; this.hp = 0; this.aud = 0; this.q = []; try { pictures(); } catch (e) { console.error(e); } }
    get on() { return this.i >= 0; }
    get hidden() { return this.hid > 0; } // lying there, and they believe it
    get can() { const g = this.g, p = g.player; return !g.over && !g.paused && !g.isOut() && !g.stair && !g.deathCam && !(p.jy > 0.05) && !(p.sl > 0.2) && !(p.forgeT > 0) && !(p.drinkT > 0) && !(g.pact && g.pact.open); }

    // ---------- the wheel ----------
    show() {
      if (this.open || !this.can) return false; const P = pictures(); let w = this.wheel; if (!w) { w = this.wheel = document.createElement('div'); w.id = 'emw'; w.innerHTML = `<div class="em-r">${E.map((e, i) => { const a = (i / E.length) * PI * 2 - PI / 2; return `<div class="em-s" data-i="${i}" style="--x:${Math.cos(a).toFixed(3)};--y:${Math.sin(a).toFixed(3)}">${P[i] ? `<img src="${P[i]}" alt="">` : ''}<em>${i + 1}</em><i>${e.name}</i></div>`; }).join('')}<div class="em-c"><b></b><span></span></div></div>`; $('hud').appendChild(w); w.addEventListener('touchstart', (ev) => { ev.preventDefault(); ev.stopPropagation(); const s = ev.target.closest && ev.target.closest('.em-s'); if (s) { this.sel = +s.dataset.i; this.mark(); this.close(true); } else this.close(false); }, { passive: false }); w.addEventListener('mousedown', (ev) => { const s = ev.target.closest && ev.target.closest('.em-s'); if (s) { ev.stopPropagation(); this.sel = +s.dataset.i; this.close(true); } }); }
      this.open = true; this.oT = performance.now(); this.sx = this.sy = 0; this.sel = -1; this.mark(); w.classList.add('on'); this.g.firing = false; this.g.adsHeld = false; SS.Audio.uiHover(); return true;
    }
    nudge(dx, dy) { if (!this.open) return; this.sx += dx; this.sy += dy; const l = Math.hypot(this.sx, this.sy); if (l > 90) { this.sx *= 90 / l; this.sy *= 90 / l; } if (l > 24) { const a = Math.atan2(this.sy, this.sx) + PI / 2, n = ((Math.round((a / (PI * 2)) * E.length) % E.length) + E.length) % E.length; if (n !== this.sel) { this.sel = n; this.mark(); SS.Audio.uiHover(); } } }
    mark() { const w = this.wheel; if (!w) return; w.querySelectorAll('.em-s').forEach((s, i) => s.classList.toggle('on', i === this.sel)); const e = E[this.sel], b = w.querySelector('.em-c b'), sp = w.querySelector('.em-c span'); b.textContent = e ? e.name : 'Emote'; let ln = e ? e.line : SS.Touch.enabled ? 'Pick one.' : 'Pick one and let go.'; if (e && e.id === 'dead' && this.deadWave === this.g.wave && this.g.wave > 0) ln = 'They will not fall for it twice in a wave.'; if (e && e.id === 'taunt' && this.tauntCd > 0) ln = `They heard you. Again in ${Math.ceil(this.tauntCd)} s.`; sp.textContent = ln; }
    close(go) { if (!this.open) return; this.open = false; this.wheel.classList.remove('on'); if (!go) return; const quick = this.sel < 0 && performance.now() - this.oT < 260; if (this.sel >= 0) this.play(this.sel); else if (quick) this.play(this.last); }

    // ---------- doing it ----------
    play(i) {
      const g = this.g, p = g.player, e = E[i]; if (!e || !this.can) return false; this.stop(true); this.i = i; this.t = 0; this.bar = 0; this.said = 0; this.hp = p.hp; this.hid = 0; this.fx = 0; if (this.last !== i) { this.last = i; SS.Save.data.lastEmote = i; SS.Save.save(); }
      g.firing = false; g.adsHeld = false; const c = g.camera; this.cam = { p0: c.position.clone(), q0: c.quaternion.clone(), y: this.angle(), a: -0.13, k: 0, d: 2 }; document.body.classList.add('emoting'); this.start(p.pos, i, null); if (g.pets && (e.tune || e.laugh || e.id === 'wave')) g.pets.cheer(); SS.Audio.whoosh && SS.Audio.ctx && SS.Audio.whoosh(0, 0.22, 0.05, SS.Audio.bus(0, 0.1), 300, 900); return true;
    }
    angle() { // in front of you, or wherever there is room for a camera
      const g = this.g, p = g.player; let best = p.yaw + PI, bs = -1; for (const o of [0.35, -0.35, 0.8, -0.8, 1.4, -1.4, 2.2, -2.2, 3]) { const y = p.yaw + PI + o, d = this.room(y, -0.13, 2.9), s = Math.min(d, 2.7) - Math.abs(o) * 0.24; if (s > bs) { bs = s; best = y; } } return best;
    }
    room(y, a, want) { const g = this.g, p = g.player; for (let d = 0.3; d <= want; d += 0.1) { const x = p.pos.x + Math.sin(y) * Math.cos(a) * d, z = p.pos.z + Math.cos(y) * Math.cos(a) * d; if (g.camBlocked(x, z)) return Math.max(0.5, d - 0.3); } return want; }
    crowd(y) { const g = this.g, p = g.player.pos, sx = Math.sin(y), sz = Math.cos(y); for (const z of g.zombies) { if (z.state === 'dead' || z.hidden) continue; const x = z.pos.x - p.x, w = z.pos.z - p.z, f = x * sx + w * sz; if (f > 0.5 && f < 3.6 && Math.abs(x * sz - w * sx) < 0.62) return true; } return false; } // somebody is standing in the picture
    look(dx, dy) { const c = this.cam; if (!c) return; const s = SS.settings(), q = 0.0021 * s.mouseSens; c.y -= dx * q; c.a = clamp(c.a - dy * q * (s.invertY ? -1 : 1), -1.1, 0.35); }
    stop(quiet) { if (this.i < 0) return; const e = E[this.i]; this.i = -1; this.hid = 0; this.cam = null; document.body.classList.remove('emoting'); this.gun(this.g.pJ, true); this.g.camFx.lastYaw = this.g.player.yaw; if (e.id === 'dead' && !quiet) SS.Audio.ctx && SS.Audio.whoosh(0, 0.2, 0.06, SS.Audio.bus(0, 0.1), 500, 200); }
    gun(J, show) { const c = this.g.tpGun(J); if (c) c.visible = show; }
    // everybody who sees it start: the sound of it, and (on the host) the dead who copy it. who: a teammate's id or null
    start(pos, i, who) {
      const g = this.g, e = E[i], me = g.player.pos, v = who ? clamp(1.1 - Math.hypot(pos.x - me.x, pos.z - me.z) / 24, 0, 1) : 0.85, at = who ? { x: pos.x, y: 1.5, z: pos.z } : 0; if (v <= 0) return; const o = SS.OUTFITS.find((x) => x.id === (who ? (g.net && g.net.players[who] || {}).outfit : SS.Save.data.equip.outfit)) || SS.OUTFITS[0], V = SS.VOICES && SS.VOICES[SS.colOf(o)] ? SS.colOf(o) : 'everyday', girl = o.body === 'f';
      if (e.laugh && g.talk) { g.talk.voice('ha ha ha ha!', V, girl, at, v); this.q.push([1.15, () => g.talk && g.talk.voice('ha ha! ha ha ha ha!', V, girl, at, v)]); } else if (e.say && g.talk && g.talk.mode !== 'off' && Math.random() < 0.75) { const s = pick(e.say); this.q.push([e.id === 'bow' ? 0.9 : e.id === 'pray' ? 1.5 : 0.35, () => { if (!g.talk) return; g.talk.show(who ? g.remotes[who] && g.remotes[who].name : '', s); g.talk.voice(s, V, girl, at, v); }]); }
      if (e.id === 'dead') { this.q.push([1.08, () => { if (SS.Audio.ctx) { const b = SS.Audio.bus(at, 0.2); SS.Audio.thump(0, 0.5 * v, b, 90); SS.Audio.burst(0.02, 0.22, 0.14 * v, b, { color: 'pink', type: 'lowpass', f0: 900, q: 0.6, atk: 0.004 }); } if (g.talk) g.talk.voice('ugh.', V, girl, at, v * 0.8); }]); }
      if (g.isHost) this.copy(pos, i);
    }
    // the dead have seen this before, somewhere
    copy(pos, i) {
      const g = this.g, e = E[i]; if (e.id === 'dead' || this.mimCd > 0) return; const c = g.zombies.filter((z) => z.state === 'chase' && !z.boss && !z.crawler && !z.quad && !z.ally && !z.hidden && !z.puppet && !(z.kind && z.t.mute) && Math.hypot(z.pos.x - pos.x, z.pos.z - pos.z) < 16 && Math.hypot(z.pos.x - pos.x, z.pos.z - pos.z) > 3.4 && g.clearLine(z.pos.x, z.pos.z, pos.x, pos.z)); if (!c.length) return; c.sort(() => Math.random() - 0.5);
      let n = 0; for (const z of c) { if (n >= (e.tune ? 4 : 2)) break; if (Math.random() > (n ? 0.6 : 0.85)) continue; const d = Math.min(e.d, e.tune ? 6 : 3.4); this.mimic(z, i, d, 0.35 + Math.random() * 0.8); if (g.net) g.net.send({ t: 'em', z: z.id, e: i, d: +d.toFixed(1), w: +z.emW.toFixed(2) }); n++; } if (n) { this.mimCd = 11; this.aud += n; }
    }
    mimic(z, i, d, w) { z.emI = i; z.emT = d; z.emD = d; z.emW = w || 0; z.emA = 0; }
    onNet(m) { const g = this.g, z = g.zombies.find((q) => q.id === m.z); if (z && E[m.e]) this.mimic(z, m.e, m.d, m.w); }
    // host: one that is busy copying you stands where it is
    think(z, dt) {
      if (!(z.emT > 0)) return false; const g = this.g; if (z.emW > 0) { z.emW -= dt; return false; } z.emT -= dt; if (z.stag > 0 || z.hp < z.maxHp * 0.999 && z.emH !== undefined && z.hp < z.emH) { z.emT = 0; return false; } z.emH = z.hp; const t = g.targetFor(z.pos); if (t) { const d = Math.hypot(t.pos.x - z.pos.x, t.pos.z - z.pos.z); if (d < 2.4) { z.emT = 0; return false; } z.face = turn(z.face, Math.atan2(t.pos.x - z.pos.x, t.pos.z - z.pos.z), 1 - Math.exp(-6 * dt)); } if (!z.emP) { z.emP = 1; if (this.on && z.dist < 18) { g.addPoints(25, 'AUDIENCE'); } } return true;
    }
    overlay(z, J, dt) { if (z.puppet) { if (z.emW > 0) z.emW -= dt; else if (z.emT > 0) z.emT -= dt; } const w = z.emT > 0 && !(z.emW > 0) && z.state !== 'dead' && z.emI !== undefined; z.emK = lerp(z.emK || 0, w ? 1 : 0, 1 - Math.exp(-7 * dt)); if (!w) z.emP = 0; if (z.emK < 0.01) { z.emA = 0; return; } z.emA = (z.emA || 0) + dt * 0.86; if (z.crawler || z.quad) return; pose(J, z.emI, Math.min(z.emA + (E[z.emI].tune ? 0.3 : 0), E[z.emI].d * 0.8), z.emK * 0.92); if (J.neck) J.neck.rotation.z += Math.sin(this.g.clock * 7 + z.id) * 0.05 * z.emK; }
    // bodies: yours and your teammates', after their usual pose
    body(p, J, root, id, dt) {
      const me = !id, i = me ? this.i : p.em > 0 ? p.em - 1 : -1; if (i >= 0) { p.emI = i; p.emA = me ? this.t : p.emA || 0; } p.emK = lerp(p.emK || 0, i >= 0 ? 1 : 0, 1 - Math.exp(-13 * dt)); if (p.emK < 0.01) { if (p.emG) { p.emG = 0; this.gun(J, true); } return; } if (p.emI === undefined) return;
      if (!p.emG && i >= 0) { p.emG = 1; this.gun(J, false); } else if (p.emG && i < 0) { p.emG = 0; this.gun(J, true); } this.g.handPose(J, 1, 'relax'); this.g.handPose(J, -1, 'relax'); seat(root, pose(J, p.emI, p.emA, p.emK));
    }
    remote(r, s, dt) { const n = s.em || 0; if (n !== (r.em || 0)) { r.em = n; r.emA = 0; r.emB = 0; if (n > 0 && E[n - 1]) this.start(r.pos, n - 1, r.id); } }
    update(dt) {
      const g = this.g, p = g.player; this.mimCd = Math.max(0, this.mimCd - dt); this.tauntCd = Math.max(0, this.tauntCd - dt); if (this.tauntT > 0) { this.tauntT -= dt; if (this.tauntT <= 0) this.tauntT = 0; } for (let k = this.q.length - 1; k >= 0; k--) if ((this.q[k][0] -= dt) <= 0) { const f = this.q[k][1]; this.q.splice(k, 1); f(); }
      if (this.open) { if (!this.can) this.close(false); else if (!g.net && SS.settings().slowmo !== false) g.slowMo = 0.3; } for (const id in g.remotes) { const r = g.remotes[id]; if (r.em > 0 && E[r.em - 1]) { r.emA = (r.emA || 0) + dt; this.tune(r, E[r.em - 1], r.emA, r.pos); } }
      if (this.i < 0) return; const e = E[this.i]; this.t += dt; this.tune(this, e, this.t, null);
      if (e.id === 'dead') { if (this.t > 1.15 && this.t < e.d - 0.7) { if (!this.fx) { this.fx = 1; const nd = g.zombies.reduce((m, z) => (z.state === 'dead' || z.hidden || z.ally ? m : Math.min(m, Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z))), 99); if (this.deadWave === g.wave && g.phase === 'wave') this.fx = 2; else if (nd < 2.2) { this.fx = 2; g.toast('TOO CLOSE. IT SAW YOU BREATHE.'); } else if (g.phase === 'wave') { this.deadWave = g.wave; g.toast('THEY THINK YOU ARE ONE OF THEM'); } } this.hid = this.fx === 1 ? 1 : 0; } else this.hid = 0; }
      if (e.id === 'taunt' && !this.fx && this.t > 1.5) { this.fx = 1; if (this.tauntCd <= 0 && g.phase === 'wave') { this.tauntCd = 55; this.tauntT = 14; g.toast('YOU HAVE THEIR ATTENTION · +50% POINTS'); SS.Audio.ctx && this.answer(); if (g.isHost) this.rile(p.pos); else if (g.net) g.net.send({ t: 'em', k: 'rile' }); } }
      const c = g.keys || {}, mv = c.KeyW || c.KeyA || c.KeyS || c.KeyD || c.ArrowUp || (g.stick && (Math.abs(g.stick.x) > 0.3 || Math.abs(g.stick.y) > 0.3)); if (this.t >= e.d || !this.can || (this.t > 0.25 && (mv || g.firing || g.adsHeld || p.knifeT > 0 || p.swingT > 0)) || p.hp < this.hp - 0.5) { this.stop(); return; } this.hp = p.hp;
    }
    rile(pos) { const g = this.g; for (const z of g.zombies) if (z.state !== 'dead' && !z.boss && Math.hypot(z.pos.x - pos.x, z.pos.z - pos.z) < 26) { z.buff = Math.max(z.buff || 0, 9); } }
    answer() { const g = this.g, z = g.zombies.filter((q) => q.state !== 'dead' && !q.hidden).sort((a, b) => a.dist - b.dist).slice(0, 3); z.forEach((q, i) => this.q.push([0.15 + i * 0.22, () => { if (q.state !== 'dead') SS.Audio.groan(clamp(1.3 - q.dist / 25, 0.25, 1), g.sp(q), rand(0.75, 1)); }])); }
    get mult() { return this.tauntT > 0 ? 1.5 : 1; }

    // ---------- the camera: you, from the front ----------
    camera(dt) {
      const g = this.g, c = this.cam, cam = g.camera, p = g.player, set = SS.settings(), e = E[this.i]; if (!c || !e) return false; c.k = Math.min(1, c.k + dt * 3.4); const low = e.id === 'dead' && this.t > 0.75 ? ease((this.t - 0.75) * 2) * ease((e.d - this.t) / 0.7) : e.id === 'pray' ? ease(this.t * 1.5) * 0.55 * ease((e.d - this.t) / 0.7) : 0, h = lerp(1.12, 0.35, low), a = Math.max(-1.15, lerp(c.a, Math.min(c.a, -0.42), low) - 0.4 * (c.up = lerp(c.up || 0, this.crowd(c.y) ? 1 : 0, 1 - Math.exp(-2.6 * dt)))), want = e.tune ? 3.2 : 2.75, d = this.room(c.y, a, want); c.d = lerp(c.d, d, d < c.d ? 1 - Math.exp(-14 * dt) : 1 - Math.exp(-4 * dt)); if (e.tune) c.y += dt * 0.09;
      const px = p.pos.x + Math.sin(c.y) * Math.cos(a) * c.d, pz = p.pos.z + Math.cos(c.y) * Math.cos(a) * c.d; let py = h + Math.sin(-a) * c.d; if (g.isRoofed(px, pz)) py = Math.min(py, 2.9); _t.set(px, Math.max(0.22, py), pz); _p.set(p.pos.x, h, p.pos.z); _m.lookAt(_t, _p, UP); _q.setFromRotationMatrix(_m); const k = ease(c.k); cam.position.copy(c.p0).lerp(_t, k); cam.quaternion.copy(c.q0).slerp(_q, k); cam.fov = lerp(set.fov, Math.min(set.fov, 62), k); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); g.pRoot.visible = Math.hypot(cam.position.x - p.pos.x, cam.position.z - p.pos.z) > 0.6;
      const f = _t.set(cam.position.x, cam.position.y + 0.45, cam.position.z); f.x += Math.cos(c.y) * 0.5; f.z -= Math.sin(c.y) * 0.5; g.flashlight.position.copy(f); g.flashTarget.position.set(p.pos.x, h - 0.1, p.pos.z); g.fill.position.copy(cam.position).y += 0.3; SS.Audio.setListener(cam); return true;
    }

    // ---------- music to dance to ----------
    tune(o, e, t, pos) { if (!e.tune || !SS.Audio.ctx) return; const len = e.tune === 'jig' ? 1.0472 : 0.89, key = pos ? 'emB' : 'bar', n = Math.floor((t + 0.12) / len); if (n < (o[key] || 0) || n * len > e.d - 0.6) return; o[key] = n + 1; const g = this.g; let v = 1; if (pos) { const m = g.player.pos; v = clamp(1.1 - Math.hypot(pos.x - m.x, pos.z - m.z) / 20, 0, 1); } if (v > 0.03) SS.Audio[e.tune === 'jig' ? 'emJig' : 'emWaltz'](n, Math.max(0, n * len - t), v, pos ? { x: pos.x, y: 1, z: pos.z } : 0); }
    dispose() { document.body.classList.remove('emoting'); if (this.wheel) this.wheel.remove(); this.q = []; }
  };

  // ====================================================================================================================
  // MUSIC: a jig on somebody's ribs, and a waltz out of a very old box
  // ====================================================================================================================
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const JIG = [[74, 0, 69, 77, 76, 74], [73, 0, 69, 76, 74, 73], [74, 76, 77, 79, 77, 76], [77, 74, 69, 74, 0, 62], [81, 0, 77, 74, 77, 81], [82, 0, 79, 76, 0, 73], [81, 79, 77, 76, 77, 73], [74, 0, 69, 62, 0, 62]], JB = [50, 45, 50, 50, 50, 43, 45, 50];
  const WAL = [[76, 0, 72], [69, 0, 71], [72, 0, 74], [71, 0, 0], [74, 0, 71], [68, 0, 71], [69, 0, 72], [69, 0, 0], [81, 0, 79], [77, 0, 76], [74, 0, 77], [76, 0, 0], [72, 0, 69], [71, 0, 68], [69, 0, 0], [0, 0, 0]], WC = [[57, 64, 69], [57, 64, 69], [53, 60, 69], [52, 59, 68], [50, 57, 65], [52, 59, 68], [57, 64, 72], [57, 64, 69], [57, 64, 72], [53, 60, 69], [50, 57, 65], [57, 64, 72], [57, 60, 69], [52, 59, 68], [57, 64, 69], [57, 64, 69]];
  Object.assign(SS.Audio, {
    emBone(at, f, v, o) { this.tone(f, 0.16, 'sine', 0.16 * v, f * 0.985, at, o); this.tone(f * 3.98, 0.05, 'sine', 0.05 * v, null, at, o); this.burst(at, 0.02, 0.2 * v, o, { type: 'bandpass', f0: Math.min(6000, f * 3), q: 2.5, atk: 0.0004 }); }, // a mallet on a dry bone
    emJig(n, at, v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.3), b = JIG[n % 8], e = 1.0472 / 6; b.forEach((m, i) => { if (m) this.emBone(at + i * e, N(m), (i % 3 ? 0.75 : 1) * v, o); }); for (const i of [0, 3]) { this.emBone(at + i * e, N(JB[n % 8] + (i ? 7 : 0)), 0.8 * v, o); this.clack(at + i * e, 0.16 * v, o, 1500); } this.clack(at + 5 * e, 0.08 * v, o, 2400); },
    emWaltz(n, at, v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.45), q = 0.89 / 3, t = this.ctx.currentTime + at, b = WAL[n % 16], c = WC[n % 16]; b.forEach((m, i) => { if (m) this.tine(N(m), t + i * q, 0.15 * v, o, i ? 0.9 : 1.4); }); this.tine(N(c[0]), t, 0.09 * v, o, 1.3); for (const i of [1, 2]) { this.tine(N(c[1]), t + i * q, 0.045 * v, o, 0.6); this.tine(N(c[2]), t + i * q, 0.04 * v, o, 0.6); } },
  });
})(window.SS);
