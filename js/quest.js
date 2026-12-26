// DEAD HOURS — the Way Out: one long quest on every map, somebody who stands in the door at the end of it, and an ending.
// The stories, the props and the bosses are in js/ways.js. This file runs them:
//   asleep (-1) → four steps (0 to 3) → the boss (4) → the door is open (5) → you leave, and the ending plays (6)
// Online the host decides everything: a guest asks ({ t: 'way', r: ... }), the host tells everybody what happened ({ t: 'way', o: ... }).
// js/game.js calls: update, interact, prompt, shot, fired, waves, died, onNet, camera, dispose. Nothing here adds a light.
(function (SS) {
  'use strict';
  const W = SS.WAYS, K = SS.WayKit; if (!W || !K) return;
  const V3 = THREE.Vector3, S = 2, PI = Math.PI, TAU = PI * 2, UP = new V3(0, 1, 0), rand = SS.rand;
  const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), r2 = (n) => Math.round(n * 100) / 100;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIR8 = [...DIR4, [1, 1], [1, -1], [-1, 1], [-1, -1]], line = (t) => t.replace(/\n/g, ', ');
  const MODES = new Set(['classic', 'chaos', 'gungame', 'headhunter', 'blitz', 'hardcore', 'pact']); // (the modes whose nights run in waves, with a gun in your hand)
  const BOSS = 4, OPEN = 5, SCENE = 6, RUN = 20; /* the ending, in seconds */ const COL = 0xffe6b8;
  const save = () => { const D = SS.Save.data; return D.ways || (D.ways = {}); };
  const count = () => Object.keys(save()).filter((k) => W[k]).length, TOTAL = Object.keys(W).length;

  // ---------- shared looks ----------
  let RT = null, PT = null;
  const ringTex = () => RT || (RT = SS.tex(256, 256, (x) => { x.translate(128, 128); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; for (const [r, w] of [[120, 3], [110, 1.2], [70, 1]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } for (let i = 0; i < 48; i++) { x.save(); x.rotate((i / 48) * TAU); x.fillRect(-0.8, -119, 1.6, i % 4 ? 5 : 12); x.restore(); } for (let i = 0; i < 260; i++) { x.globalCompositeOperation = 'destination-out'; x.fillStyle = `rgba(0,0,0,${Math.random() * 0.8})`; const a = Math.random() * TAU, r = 60 + Math.random() * 66; x.fillRect(Math.cos(a) * r, Math.sin(a) * r, 3, 3); } }));
  const poolTex = () => PT || (PT = SS.tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.75, 'rgba(255,255,255,0.5)'); g.addColorStop(0.92, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
  const flat = () => SS.geo('wyFlat', () => new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2));
  const disc = (c, op, tex) => { const m = new THREE.Mesh(flat(), new THREE.MeshBasicMaterial({ map: tex || ringTex(), color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.y = 0.035; m.renderOrder = 2; return m; };
  const beam = (c, op, r) => { const m = new THREE.Mesh(SS.geo('wyBeam', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); g.translate(0, 0.5, 0); return g; }), new THREE.MeshBasicMaterial({ map: SS.WayBeam || (SS.WayBeam = SS.tex(8, 64, (x) => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 8, 64); })), color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.scale.set(r, 2.6, r); return m; };

  // ====================================================================================================================
  // The eight kinds of step. at(q, d) is the host choosing places; make builds them; act is E beside one; ask is what a guest asks
  // the host; tick runs everywhere, host only on the host; say is the line on the screen, frac the bar under it.
  // ====================================================================================================================
  const o0 = (st) => st.pts[0].root.position;
  const near = (q, o, r) => { const p = q.g.player.pos; return Math.hypot(p.x - o.x, p.z - o.z) < r; };
  const post = (q, st, kind, P, o = {}) => { // one of the things you touch, at a place
    const [c, r, dc, dr] = P, root = new THREE.Group(), wall = !!(dc || dr) && !!o.wall; let x = c * S, z = r * S;
    if (wall) { x += dc * (S / 2 - 0.05); z += dr * (S / 2 - 0.05); root.rotation.y = Math.atan2(-dc, -dr); } else root.rotation.y = Math.atan2(q.h.x - x, q.h.z - z); root.position.set(x, 0, z); st.root.add(root);
    const m = K.POST[kind](root, q.def.col, { wall, text: o.text }); m.set(false); return { root, m, x: c * S, z: r * S, on: false, t: 0 };
  };
  const KIND = {
    find: {
      at: (q, d) => q.spots(d.n, { near: [5, 48], gap: 7 }),
      make(q, st) { st.pts = st.P.map((P, i) => { const root = new THREE.Group(), it = st.d.items[i % st.d.items.length]; K.THING[it[0]](root, q.def.col); K.halo(root, q.def.col, 1.15, 0, 0, 0, 0.42); root.position.set(P[0] * S, 1.05, P[1] * S); st.root.add(root); const ring = disc(q.def.col, 0.4); ring.scale.setScalar(0.55); ring.position.x = root.position.x; ring.position.z = root.position.z; st.root.add(ring); return { root, ring, x: P[0] * S, z: P[1] * S, name: it[1], on: false, ph: i * 2 }; }); },
      prompt: (q, st, p) => `Take <b>${esc(p.name)}</b>`,
      act: (q, st, i) => q.req('got', { i }),
      ask(q, st, r, d) { const p = st.pts[d.i | 0]; if (r === 'got' && p && !p.on) { q.out('got', { i: d.i | 0, by: d.by }); if (st.n >= st.pts.length) q.next(); } },
      told(q, st, o, d) { const p = st.pts[d.i]; if (o !== 'got' || !p || p.on) return; p.on = true; st.n++; st.idle = 0; q.sparks(p.x, 1.05, p.z, 14); p.root.visible = p.ring.visible = false; SS.Audio.fgRelic(q.v(p)); q.g.toast(`${d.by === q.g.myId ? 'You found' : q.who(d.by) + ' found'} ${p.name}`); },
      tick(q, st) { for (const p of st.pts) if (!p.on) { p.root.position.y = 1.05 + Math.sin(q.clock * 1.7 + p.ph) * 0.07; p.root.rotation.y = q.clock * 0.8 + p.ph; p.ring.rotation.y = -q.clock * 0.3; } },
      say: (q, st) => `${st.d.say} <u>${st.n} / ${st.pts.length}</u>`, frac: (q, st) => st.n / st.pts.length, lost: true,
    },
    order: {
      at: (q, d) => q.spots(d.n, { near: [3, 26], gap: 5, wall: true }),
      more: (q, d) => ({ p: shuffle(d.items.map((_, i) => i)) }), // (which text hangs where)
      make(q, st) { st.pts = st.P.map((P, i) => { const n = st.D.p[i], o = post(q, st, st.d.post, P, { wall: true, text: st.d.items[n] }); o.idx = n; o.name = line(st.d.items[n]); return o; }); },
      prompt: (q, st, p) => `<b>${esc(p.name)}</b>`,
      act: (q, st, i) => q.req('ord', { i }),
      ask(q, st, r, d) { const p = st.pts[d.i | 0]; if (r !== 'ord' || !p || p.on) return; if (p.idx === st.n) { q.out('ord', { i: d.i | 0 }); if (st.n >= st.pts.length) q.next(); } else { q.out('bad', { i: d.i | 0 }); q.pack(3); } },
      told(q, st, o, d) { const p = st.pts[d.i]; if (!p) return; st.idle = 0; if (o === 'ord') { p.on = true; st.n++; p.m.set(true); SS.Audio.fgChime(q.v(p), st.n); q.sparks(p.x, 1.5, p.z, 8); } else if (o === 'bad') { st.n = 0; for (const x of st.pts) { x.on = false; x.m.set(false); } SS.Audio.fgWrong(q.v(p)); q.g.shake = Math.max(q.g.shake, 0.5); q.g.message('WRONG ORDER', 'They heard that. Start again.', true); } },
      tick() {}, say: (q, st) => `${st.d.say} <u>${st.n} / ${st.pts.length}</u>`, frac: (q, st) => st.n / st.pts.length, lost: true,
    },
    light: {
      at: (q, d) => q.spots(d.n, { near: [2, 20], gap: 4, shut: true }),
      more(q, d, P) { let t = 0; for (let i = 1; i < P.length; i++) t += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) * S; return { T: Math.round(clamp(16 + (t * 1.9) / 3.4, 30, 100)) }; },
      make(q, st) { st.pts = st.P.map((P) => post(q, st, st.d.post, P)); },
      prompt: (q, st) => `${st.d.post === 'lever' ? 'Throw it' : 'Light it'}`,
      act: (q, st, i) => q.req('lit', { i }),
      ask(q, st, r, d) { const p = st.pts[d.i | 0]; if (r !== 'lit' || !p || p.on) return; q.out('lit', { i: d.i | 0 }); if (st.pts.every((x) => x.on)) q.next(); },
      told(q, st, o, d) { const p = st.pts[d.i]; if (!p) return; st.idle = 0; if (o === 'lit') { p.on = true; p.t = st.D.T; p.m.set(true); if (st.d.post === 'lever') SS.Audio.hpClick(1, q.v(p)); else SS.Audio.fgFlame(q.v(p)); q.sparks(p.x, 1.2, p.z, 8); } else if (o === 'dim') { p.on = false; p.m.set(false); SS.Audio.fgSnuff(q.v(p)); } st.n = st.pts.filter((x) => x.on).length; },
      tick(q, st, dt) { for (let i = 0; i < st.pts.length; i++) { const p = st.pts[i]; if (!p.on) continue; p.t -= dt; const low = p.t < 7; if (low) p.root.visible = (q.clock * 7) % 1 > 0.18; else p.root.visible = true; if (p.t <= 0) { p.root.visible = true; if (q.g.isHost && q.S === st) q.out('dim', { i }); else p.t = 0.5; } } },
      say(q, st) { const m = Math.min(...st.pts.filter((p) => p.on).map((p) => p.t)); return `${st.d.say} <u>${st.n} / ${st.pts.length}</u>${st.n ? ` <em>${Math.max(0, Math.ceil(m))}s</em>` : ''}`; }, frac: (q, st) => st.n / st.pts.length, marks: true,
    },
    hold: {
      at: () => [], make(q, st) { st.ring = disc(q.def.col, 0.55); st.ring.scale.setScalar(4); st.ring.position.x = q.h.x; st.ring.position.z = q.h.z; st.beam = beam(q.def.col, 0.1, 4); st.beam.position.set(q.h.x, 0, q.h.z); st.root.add(st.ring, st.beam); st.pts = []; st.p = 0; st.in = 0; st.t = 0; st.sp = 2; st.R = 4; },
      ask(q, st, r) { if (r === 'loud' && st.d.hush && st.p > 0 && !(st.shh > 0)) { st.shh = 1; q.out('loud', { p: (st.p = Math.max(0, st.p - 0.3)) }); q.pack(2); } },
      told(q, st, o, d) { if (o === 'hold') { st.p = d.p; st.in = d.in; } else if (o === 'loud') { st.p = d.p; SS.Audio.fgWrong(q.v(q.h)); q.g.message('SHH', 'No shooting in here.', true); } },
      host(q, st, dt) {
        st.shh = (st.shh || 0) - dt; const list = q.living(); st.in = list.filter((p) => Math.hypot(p.pos.x - q.h.x, p.pos.z - q.h.z) < st.R).length; st.p = clamp(st.p + (st.in ? dt / st.d.t : -dt / (st.d.t * 1.6)), 0, 1);
        if (st.in && (st.sp -= dt) <= 0) { st.sp = (st.d.hush ? 5 : 3) / Math.sqrt(q.g.players) * rand(0.7, 1.3); if (q.alive() < 8 + 3 * q.g.players) q.g.spawnZombie(q.g.pickType(q.g.wave)); }
        if ((st.t -= dt) <= 0) { st.t = 0.4; if (q.g.net) q.g.net.send({ t: 'way', o: 'hold', p: r2(st.p), in: st.in }); } if (st.p >= 1) q.next();
      },
      tick(q, st, dt) { const on = st.in > 0; st.ring.rotation.y += dt * (on ? 0.7 : 0.12); st.ring.material.opacity = lerp(st.ring.material.opacity, on ? 0.75 : 0.35, dt * 4); st.beam.material.opacity = 0.05 + st.p * 0.24; st.beam.scale.y = 1.4 + st.p * 1.6; if (on && (st.tk = (st.tk || 0) - dt) <= 0) { st.tk = 1; SS.Audio.fgTick(q.v(q.h), (st.od = !st.od)); } },
      say: (q, st) => `${st.d.say} <u>${Math.floor(st.p * 100)}%</u>${st.p > 0 && !st.in ? ' <em>Get back in the circle.</em>' : ''}`, frac: (q, st) => st.p, heart: true,
    },
    shoot: {
      at: (q, d) => q.spots(d.n, { near: [3, 28], gap: 4, wall: true }),
      make(q, st) { st.pts = st.P.map((P, i) => { const root = new THREE.Group(), w = P[2] || P[3]; K.TARGET[st.d.target](root, q.def.col); const x = P[0] * S + (w ? P[2] * (S / 2 - 0.12) : 0), z = P[1] * S + (w ? P[3] * (S / 2 - 0.12) : 0), hang = st.d.target === 'balloon'; root.position.set(x, 2.15 + (i % 3) * 0.12, z); root.rotation.y = w ? Math.atan2(-P[2], -P[3]) : Math.atan2(q.h.x - x, q.h.z - z); if (hang && w) root.position.addScaledVector(new V3(-P[2], 0, -P[3]), 0.35); st.root.add(root); return { root, x: root.position.x, y: root.position.y, z: root.position.z, y0: root.position.y, on: false, ph: i * 1.3, float: !w || hang }; }); },
      ask(q, st, r, d) { const p = st.pts[d.i | 0]; if (r === 'shot' && p && !p.on) { q.out('shot', { i: d.i | 0, by: d.by }); if (st.n >= st.pts.length) q.next(); } },
      told(q, st, o, d) { const p = st.pts[d.i]; if (o !== 'shot' || !p || p.on) return; p.on = true; st.n++; st.idle = 0; p.root.visible = false; q.sparks(p.x, p.y, p.z, 18); SS.Audio.shatter(0.7, q.v(p, p.y)); SS.Audio.hpPoof(0.5, q.v(p, p.y)); if (d.by === q.g.myId) q.g.addPoints(50, ''); },
      tick(q, st) { for (const p of st.pts) if (!p.on && p.float) { p.y = p.y0 + Math.sin(q.clock * 1.2 + p.ph) * 0.09; p.root.position.y = p.y; } },
      say: (q, st) => `${st.d.say} <u>${st.n} / ${st.pts.length}</u>`, frac: (q, st) => st.n / st.pts.length, lost: true,
    },
    feed: {
      at: (q, d) => q.spots(d.n, { near: [3, 24], gap: 6, open: true, shut: true }),
      make(q, st) { st.pts = st.P.map((P) => { const o = post(q, st, st.d.post, P); o.n = 0; o.ring = disc(q.def.col, 0.34); o.ring.scale.setScalar(5); o.ring.position.x = o.x; o.ring.position.z = o.z; st.root.add(o.ring); return o; }); st.need = st.d.need + (st.d.n === 1 ? 6 : 2) * (q.g.players - 1); },
      died(q, st, z) { let b = null, bd = 5.2; st.pts.forEach((p, i) => { const d = Math.hypot(p.x - z.pos.x, p.z - z.pos.z); if (!p.on && d < bd) { bd = d; b = i; } }); if (b === null) return; q.out('fed', { i: b, n: st.pts[b].n + 1, x: r2(z.pos.x), z: r2(z.pos.z) }); if (st.pts.every((p) => p.on)) q.next(); },
      told(q, st, o, d) { const p = st.pts[d.i]; if (o !== 'fed' || !p) return; st.idle = 0; p.n = d.n; q.wisp(d.x, 1.0, d.z, p.x, 0.8, p.z); SS.Audio.fgSoul(q.v(p)); if (p.n >= st.need && !p.on) { p.on = true; st.n++; p.m.set(true); p.ring.visible = false; SS.Audio.fgChime(q.v(p), st.n); q.sparks(p.x, 1, p.z, 16); } },
      tick(q, st, dt) { for (const p of st.pts) if (!p.on) { p.ring.rotation.y += dt * 0.2; p.ring.material.opacity = 0.2 + 0.3 * (p.n / st.need) + 0.06 * Math.sin(q.clock * 2); } },
      say(q, st) { const a = st.pts.reduce((s, p) => s + Math.min(p.n, st.need), 0); return `${st.d.say} <u>${a} / ${st.need * st.pts.length}</u>`; }, frac: (q, st) => st.pts.reduce((s, p) => s + Math.min(p.n, st.need), 0) / (st.need * st.pts.length), marks: true,
    },
    carry: {
      at: (q, d) => q.spots(d.n, { near: [8, 34], gap: 8, shut: true }),
      make(q, st) { st.by = null; st.pts = st.P.map((P, i) => { const root = new THREE.Group(), it = st.d.items[i]; K.THING[it[0]](root, q.def.col); K.halo(root, q.def.col, 1.3, 0, 0, 0, 0.4); st.root.add(root); const o = { root, x: P[0] * S, z: P[1] * S, name: it[1], on: false, by: null, ph: i }; root.position.set(o.x, 0.55, o.z); return o; }); },
      usable: (q, st, p) => !p.by && !st.pts.some((x) => x.by === q.g.myId), prompt: (q, st, p) => `Pick up <b>${esc(p.name)}</b>`,
      act: (q, st, i) => q.req('pick', { i }),
      heartPrompt: (q, st) => { const p = st.pts.find((x) => x.by === q.g.myId); return p ? `Put down <b>${esc(p.name)}</b>` : ''; }, heartAct: (q, st) => { const i = st.pts.findIndex((x) => x.by === q.g.myId); if (i >= 0) q.req('put', { i }); },
      ask(q, st, r, d) { const p = st.pts[d.i | 0]; if (!p || p.on) return; if (r === 'pick' && !p.by) q.out('pick', { i: d.i | 0, by: d.by }); else if (r === 'put' && p.by === d.by) { q.out('put', { i: d.i | 0 }); if (st.n >= st.pts.length) q.next(); } else if (r === 'drop' && p.by === d.by) q.out('drop', { i: d.i | 0, x: d.x, z: d.z }); },
      told(q, st, o, d) { const p = st.pts[d.i]; if (!p) return; st.idle = 0; if (o === 'pick') { p.by = d.by; SS.Audio.fgSocket(q.v(p), 1); q.g.toast(`${q.who(d.by, true)} ${d.by === q.g.myId ? 'have' : 'has'} ${p.name}`); if (d.by === q.g.myId) q.hands(p, true); } else if (o === 'put') { q.hands(p, false); p.by = null; p.on = true; st.n++; p.x = q.h.x; p.z = q.h.z; p.root.visible = false; q.sparks(q.h.x, 1.2, q.h.z, 20); SS.Audio.fgSocket(q.v(q.h), 2); } else if (o === 'drop') { q.hands(p, false); p.by = null; p.x = d.x; p.z = d.z; p.root.position.set(p.x, 0.55, p.z); p.root.visible = true; } },
      tick(q, st) {
        const g = q.g; st.pts.forEach((p, i) => { if (p.on) return; if (!p.by) { p.root.position.y = 0.55 + Math.sin(q.clock * 1.6 + p.ph) * 0.05; p.root.rotation.y = q.clock * 0.5; return; }
          const me = p.by === g.myId, w = me ? g.player : g.remotes[p.by]; if (me && g.isOut() && !(p.dt > q.clock)) { p.dt = q.clock + 1; q.req('drop', { i, x: r2(g.player.pos.x), z: r2(g.player.pos.z) }); } if (!w) { if (g.isHost) q.out('drop', { i, x: p.x, z: p.z }); return; } if (!me && w.dn && g.isHost && !(p.dt > q.clock)) { p.dt = q.clock + 1; q.out('drop', { i, x: r2(w.pos.x), z: r2(w.pos.z) }); return; }
          p.x = w.pos.x; p.z = w.pos.z; const y = w.yaw || 0; p.root.position.set(p.x - Math.sin(y) * 0.42, 1.12, p.z - Math.cos(y) * 0.42); p.root.rotation.y = y; p.root.visible = !(me && g.fp); });
      },
      say(q, st) { const p = st.pts.find((x) => x.by); return p ? `${p.by === q.g.myId ? `Carry ${esc(p.name)} to ${esc(q.def.heart[1])}.` : `${esc(q.who(p.by, true))} has ${esc(p.name)}.`} <u>${st.n} / ${st.pts.length}</u>` : `${st.d.say} <u>${st.n} / ${st.pts.length}</u>`; }, frac: (q, st) => st.n / st.pts.length, marks: true, heart: (q, st) => st.pts.some((p) => p.by === q.g.myId),
    },
    walk: {
      at: (q) => q.spots(1, { near: [11, 24], gap: 4, shut: true, flat: true }),
      make(q, st) { const P = st.P[0], root = new THREE.Group(); K.WALKER[st.d.model](root, q.def.col); st.root.add(root); const o = { root, x: P[0] * S, z: P[1] * S, tx: P[0] * S, tz: P[1] * S, yaw: 0, on: false }; root.position.set(o.x, 0, o.z); st.pts = [o]; st.wait = true; st.scared = false; st.ring = disc(q.def.col, 0.3); st.ring.scale.setScalar(5.6); st.root.add(st.ring); st.D0 = Math.hypot(o.x - q.h.x, o.z - q.h.z); st.t = 0;
        const b = beam(q.def.col, 0.15, 0.11); st.root.add((st.beam = b)); st.dots = Array.from({ length: 9 }, () => { const d = disc(q.def.col, 0.5, poolTex()); d.scale.setScalar(0.36); d.position.y = 0.1; d.visible = false; st.root.add(d); return d; }); for (const m of [b, st.ring, ...st.dots]) { m.material.blending = THREE.NormalBlending; m.material.color.multiplyScalar(0.9).offsetHSL(0, 0.2, -0.08); } }, // (solid colour, not added light: that is nothing at all on snow) // (a thin light over it, and little lights on the ground: this is where it wants to go)
      field(q, st, dt) { st.fT = (st.fT || 0) - dt; if (st.fT > 0) return; st.fT = 1.2; const g = q.g, o = st.pts[0]; st.F = SS.fieldTo(g, st.F, q.h.x, q.h.z); st.way = []; let c = Math.round(o.x / S), r = Math.round(o.z / S); const f = g.flow; g.flow = st.F; for (let k = 0; k < 5; k++) { const n = g.nextTile(c, r); if (!n) break; st.way.push([g.navPt[n.i * 2], g.navPt[n.i * 2 + 1]]); c = n.c; r = n.r; } g.flow = f; },
      free(q, st) { const g = q.g, o = st.pts[0], c = Math.round(o.x / S), r = Math.round(o.z / S); let b = null, bs = 1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = c + i, e = r + j; if (a < 0 || e < 0 || a >= g.cols || e >= g.rows || !g.nav(a, e)) continue; const n = e * g.cols + a; if (st.F[n] < 0) continue; const x = g.navPt[n * 2], z = g.navPt[n * 2 + 1], s = Math.hypot(x - o.x, z - o.z) * 2 + st.F[n]; if (s < bs && Math.hypot(x - o.x, z - o.z) > 0.15) { bs = s; b = { x, z }; } } return b; }, // caught on something: the nearest open floor that leads home
      host(q, st, dt) {
        const g = q.g, o = st.pts[0], who = q.living().some((p) => Math.hypot(p.pos.x - o.x, p.pos.z - o.z) < 6); st.scared = g.zombies.some((z) => z.state !== 'dead' && z.state !== 'rise' && !z.ally && Math.hypot(z.pos.x - o.x, z.pos.z - o.z) < 1.5); st.wait = !who; // (the dead slow it down, they never stop it: with a crowd behind you it would stand still for good)
        if (!st.wait) {
          if (!st.F) st.fT = 0; this.field(q, st, 0); const step = Math.min(dt, 0.1) * (st.scared ? 1.0 : 2.0), p = st.free || SS.along(g, st.F, o.x, o.z, 0.3) || (st.free = this.free(q, st)) || q.h, dx = p.x - o.x, dz = p.z - o.z, L = Math.hypot(dx, dz) || 1, v = Math.min(L, step), a = { x: o.x, z: o.z };
          if (st.free) { a.x += (dx / L) * v; a.z += (dz / L) * v; if (L < 0.12) st.free = null; } else g.moveCircle(a, (dx / L) * v, (dz / L) * v, 0.24);
          o.x = a.x; o.z = a.z; o.tx = o.x; o.tz = o.z; const m = st.was || (st.was = { x: o.x, z: o.z, t: 0 }); if (Math.hypot(o.x - m.x, o.z - m.z) > 0.35) { m.x = o.x; m.z = o.z; m.t = 0; } else if ((m.t += dt) > 0.9) { m.t = 0; st.free = this.free(q, st); }
        }
        if ((st.t -= dt) <= 0) { st.t = 0.2; if (g.net) g.net.send({ t: 'way', o: 'walk', x: r2(o.x), z: r2(o.z), w: st.wait ? 1 : 0, s: st.scared ? 1 : 0 }); } if (Math.hypot(o.x - q.h.x, o.z - q.h.z) < 1.9) q.next();
      },
      told(q, st, o, d) { if (o === 'walk') { const p = st.pts[0]; p.tx = d.x; p.tz = d.z; st.wait = !!d.w; st.scared = !!d.s; } },
      tick(q, st, dt) { this.field(q, st, dt); st.beam.position.x = o0(st).x; st.beam.position.z = o0(st).z; st.beam.material.opacity = (st.wait ? 0.42 : 0.26) + 0.04 * Math.sin(q.clock * 3); st.dots.forEach((d, i) => { const W = st.way || [], n = (i / 2) | 0, a = n ? W[n - 1] : [o0(st).x, o0(st).z], b = W[n]; d.visible = !!(a && b) && i > 0; if (d.visible) { const h = i % 2 ? 0.5 : 0; d.position.x = lerp(a[0], b[0], h); d.position.z = lerp(a[1], b[1], h); d.material.opacity = 0.35 + 0.6 * Math.max(0, Math.sin(q.clock * 4 - i * 0.7)); } });
        const o = st.pts[0], R = o.root, k = 1 - Math.exp(-dt * 9), ox = R.position.x, oz = R.position.z; R.position.x += (o.tx - ox) * k; R.position.z += (o.tz - oz) * k; if (!q.g.isHost) { o.x = R.position.x; o.z = R.position.z; } const dx = R.position.x - ox, dz = R.position.z - oz, v = Math.hypot(dx, dz) / Math.max(dt, 1e-3); if (v > 0.3) { const a = Math.atan2(dx, dz); let e = a - R.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); R.rotation.y += e * Math.min(1, dt * 6); st.idle = 0; } R.position.y = st.wait ? 0 : Math.abs(Math.sin(q.clock * 5)) * 0.03; R.rotation.z = st.scared ? Math.sin(q.clock * 34) * 0.05 : 0; st.ring.position.x = R.position.x; st.ring.position.z = R.position.z; st.ring.material.opacity = st.wait ? 0.35 : 0.65; if (!st.wait && (st.sT = (st.sT || 0) - dt) <= 0) { st.sT = 0.62; SS.Audio.hpPatter(0.5, q.v(o)); } },
      say(q, st) { const o = st.pts[0], L = Math.hypot(o.x - q.h.x, o.z - q.h.z); return `${st.d.say} <u>${Math.max(0, Math.round(L))} m to ${esc(q.def.heart[1])}</u>${st.wait ? ' <em>It is waiting for you to come closer.</em>' : st.scared ? ' <em>The dead are slowing it down.</em>' : ''}`; }, frac: (q, st) => clamp(1 - (Math.hypot(st.pts[0].x - q.h.x, st.pts[0].z - q.h.z) - 1.9) / Math.max(1, st.D0 - 1.9), 0, 1), marks: true,
    },
    pay: {
      at: () => [], make(q, st) { st.pts = []; st.sum = 0; st.cost = st.d.cost; },
      heartPrompt: (q, st) => `Pay 500 points <span>${st.cost - st.sum} to go</span>`, heartAct(q, st) { if (q.g.points < 500) { SS.Audio.deny(); q.g.toast('NOT ENOUGH POINTS'); return; } q.g.points -= 500; q.req('paid', {}); },
      ask(q, st, r) { if (r !== 'paid') return; q.out('paid', { n: st.sum + 500 }); if (st.sum >= st.cost) q.next(); }, told(q, st, o, d) { if (o === 'paid') { st.sum = d.n; st.idle = 0; SS.Audio.fgSocket(q.v(q.h), 0); q.sparks(q.h.x, 1.1, q.h.z, 10); } },
      tick() {}, say: (q, st) => `${st.d.say} <u>${st.sum} / ${st.cost}</u>`, frac: (q, st) => st.sum / st.cost, heart: true,
    },
  };

  // ====================================================================================================================
  // The one who stands in the door. go(q, F) once, host(q, F, dt) on the host; fx(q, F, m) and draw everywhere.
  // ====================================================================================================================
  const TRICK = {
    wards: { // it cannot be touched until what keeps it going has been shot out
      floors: [0.68, 0.34],
      hit(q, F) { F.shield = true; const P = q.spots(3, { near: [2, 9], gap: 3, shut: true }); q.out('fx', { k: 'wards', P: P.map((p) => [p[0] * S, p[1] * S]) }); },
      fx(q, F, m) { if (m.k === 'wards') { q.wards(m.P); F.shield = true; q.g.message('IT CANNOT BE HURT', `Shoot the ${m.P.length} lights that feed it.`, true); SS.Audio.fgFlame(q.v(q.h)); } else if (m.k === 'ward') { const w = q.wd && q.wd[m.i]; if (w && !w.on) { w.n = m.n; q.sparks(w.x, 1.7, w.z, 10); if (w.n <= 0) { w.on = true; w.root.visible = false; SS.Audio.fgSnuff(q.v(w)); q.sparks(w.x, 1.7, w.z, 20); } } } else if (m.k === 'bare') { F.shield = false; q.wards(null); q.g.message('NOW', 'Nothing protects it.', true); SS.Audio.fgChains(q.v(q.h)); } },
    },
    fall: { // things come down where you are standing
      host(q, F, dt) { F.fT = (F.fT === undefined ? 5 : F.fT) - dt; if (F.fT > 0) return; F.fT = rand(6, 9) * (F.hp() < 0.4 ? 0.65 : 1); const a = []; for (const t of q.g.targets()) if (t.id !== 'npc') { a.push([r2(t.pos.x), r2(t.pos.z)]); for (let i = 0; i < 2; i++) { const x = t.pos.x + rand(-4.5, 4.5), z = t.pos.z + rand(-4.5, 4.5); if (q.g.canStand(x, z, 0.3)) a.push([r2(x), r2(z)]); } } if (a.length) { q.out('fx', { k: 'fall', a }); F.due = { t: 1.35, a }; } },
      after(q, F, dt) { if (!F.due || (F.due.t -= dt) > 0) return; for (const t of q.g.targets()) if (F.due.a.some(([x, z]) => Math.hypot(x - t.pos.x, z - t.pos.z) < 1.55)) q.g.hurtTarget(t.id, 34); F.due = null; },
      fx(q, F, m) { if (m.k !== 'fall') return; for (const [x, z] of m.a) q.drop(x, z); SS.Audio.whoosh ? SS.Audio.hpCreak(0.7, { x: m.a[0][0], y: 2, z: m.a[0][1] }) : 0; },
    },
    safe: { // there are three places to stand, and a few seconds to get to one
      host(q, F, dt) { F.sT = (F.sT === undefined ? 12 : F.sT) - dt; if (F.sT > 0) return; F.sT = 24; const P = q.spots(3, { near: [1, 8], gap: 3, shut: true, open: true }).map((p) => [p[0] * S, p[1] * S]), T = 6.5; q.out('fx', { k: 'safe', P, T }); F.sd = { t: T, P }; },
      after(q, F, dt) { if (!F.sd || (F.sd.t -= dt) > 0) return; for (const t of q.g.targets()) if (!F.sd.P.some(([x, z]) => Math.hypot(x - t.pos.x, z - t.pos.z) < 2.5)) q.g.hurtTarget(t.id, 58); F.sd = null; q.out('fx', { k: 'safeEnd' }); },
      fx(q, F, m) { const b = q.def.boss; if (m.k === 'safe') { q.safe(m.P, m.T); q.g.message(b.safe, b.safeSub, true); if (b.soft) SS.Audio.breathe(1, 0); else SS.Audio.bossScream(0.8, 0); } else if (m.k === 'safeEnd') { q.safe(null); q.flash(b.soft ? 0x103040 : 0xffffff); SS.Audio.slam(1, 0); q.g.shake = Math.max(q.g.shake, 1); } },
    },
    lure: { // only the light hurts it, and the light moves
      host(q, F, dt) { F.lT = (F.lT || 0) - dt; if (F.lT > 0) return; F.lT = 24; const o = F.lure, P = q.spots(6, { near: [1, 8], gap: 2, shut: true, open: true }).map((p) => [p[0] * S, p[1] * S]), p = P.find(([x, z]) => !o || Math.hypot(x - o[0], z - o[1]) > 6) || P[0]; if (p) q.out('fx', { k: 'lure', x: p[0], z: p[1] }); },
      fx(q, F, m) { if (m.k !== 'lure') return; const first = !F.lure; F.lure = [m.x, m.z]; q.lamp(m.x, m.z); if (first) q.g.message('LEAD IT INTO THE LIGHT', 'Everywhere else you barely scratch it.', true); else q.g.toast('THE LIGHT HAS MOVED'); SS.Audio.hpPower(true); },
    },
    split: { floors: [0.5], hit(q, F) { const z = F.z; q.out('fx', { k: 'split' }); for (const s of [-1, 1]) { const a = z.face + s * 1.4, x = z.pos.x + Math.sin(a) * 1.8, w = z.pos.z + Math.cos(a) * 1.8, ok = q.g.canStand(x, w, 0.4); const e = q.g.spawnZombie(z.type, new V3(ok ? x : z.pos.x, 0, ok ? w : z.pos.z), { q: 2 }); e.set('chase'); e.root.position.y = 0; F.ids.push(e.id); } }, fx(q, F, m) { if (m.k === 'split') { q.g.message('THERE IS MORE OF IT', 'All of them have to go down.', true); SS.Audio.boneCrack(1, 0); if (F.z) q.sparks(F.z.pos.x, 1.2, F.z.pos.z, 30); } } },
    dark: { fog: 9, fx() {} },
    feast: { // it eats the dead that stand near it
      host(q, F, dt) { F.eT = (F.eT === undefined ? 8 : F.eT) - dt; if (F.eT > 0 || !F.z || F.z.state === 'dead' || F.hp() > 0.96) return; const z = F.z, v = q.g.zombies.find((o) => !o.boss && !o.q && !o.ally && o.state !== 'dead' && o.state !== 'rise' && !o.hidden && Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z) < 2.6); if (!v) return; F.eT = 4.5; q.gone(v); z.hp = Math.min(z.maxHp, z.hp + z.maxHp * 0.035); z.hpPct = z.hp / z.maxHp; q.out('fx', { k: 'eat', x: r2(v.pos.x), z: r2(v.pos.z) }); },
      fx(q, F, m) { if (m.k !== 'eat') return; const z = F.z; q.sparks(m.x, 1, m.z, 12, 0xff2010); if (z) q.wisp(m.x, 1, m.z, z.pos.x, 1.5, z.pos.z, 0xff2010); SS.Audio.splat(0.8, 0); if (!F.told) { F.told = true; q.g.message('IT IS EATING THEM', 'Kill the dead before they get near it.', true); } },
    },
    call: { host(q, F, dt) { F.cT = (F.cT === undefined ? 9 : F.cT) - dt; if (F.cT > 0) return; F.cT = 17; const b = q.def.boss, n = (b.cn || 3) + q.g.players - 1; if (q.alive() < 12 + 2 * q.g.players) for (let i = 0; i < n; i++) q.g.spawnZombie(b.call); q.out('fx', { k: 'call' }); }, fx(q, F, m) { if (m.k === 'call') SS.Audio.shriek(0.5, 0); } },
  };

  // ====================================================================================================================
  class Quest {
    constructor(g) {
      this.g = g; this.def = W[g.map.id]; this.step = -1; this.S = null; this.F = null; this.scene = null; this.ok = false; this.near = null; this.clock = 0; this.reqT = 0; this.t0 = 0; this.fxs = []; this.mk = []; this.blk = []; this.hintT = 0; this.lastWave = 0; this.path = []; this.askT = 0;
      const old = $('way'); if (old) old.remove(); document.body.classList.remove('ending'); const w = $('wayEnd'); if (w) w.remove();
      if (!this.def || g.map.home || !MODES.has(g.mode.id)) { this.off = true; return; }
      this.root = new THREE.Group(); this.root.userData.noFuse = true; g.scene.add(this.root);
      if (g.isHost) try { this.L = this.plan(); this.build(); if (g.net) g.net.send({ t: 'way', o: 'lay', L: this.L }); } catch (err) { console.error('the way out:', err); this.off = true; g.scene.remove(this.root); return; }
      this.hud();
    }
    v(p, y = 1.2) { return { x: p.x, y, z: p.z }; }
    who(id, up) { const g = this.g; if (id === g.myId) return up ? 'You' : 'you'; const p = g.net && g.net.players && g.net.players[id]; return String((p && p.name) || 'A teammate'); }
    living() { const g = this.g, a = []; if (!g.isOut()) a.push({ id: g.myId, pos: g.player.pos }); for (const id in g.remotes) { const r = g.remotes[id]; if (!r.dn && !r.dd) a.push({ id, pos: r.pos }); } return a; }
    alive() { let n = 0; for (const z of this.g.zombies) if (z.state !== 'dead' && !z.ally) n++; return n; }
    get carrying() { return !!(this.S && this.S.d.k === 'carry' && this.S.pts.some((p) => p.by === this.g.myId)); }
    get cam() { return !!this.scene; }
    get shootable() { return (this.S && this.S.d.k === 'shoot') || !!this.wd; }

    // ---- places ----
    survey() {
      const g = this.g, cols = g.cols, rows = g.rows, idx = (c, r) => r * cols + c, doors = new Set(g.doors.filter((d) => !d.open).map((d) => idx(d.c, d.r))), all = new Set(g.doors.map((d) => idx(d.c, d.r))), crack = new Set((g.secrets || []).map((s) => idx(s.c, s.r)));
      const from = (c, r, shut, flat) => { // walking distance in tiles; shut: not through doors nobody has paid for; flat: not over stairs
        const D = new Int32Array(cols * rows).fill(-1), q = [idx(c, r)]; D[q[0]] = 0; for (let h = 0; h < q.length; h++) { const i = q[h], cc = i % cols, rr = (i / cols) | 0, N = []; for (const [a, b] of DIR4) if (cc + a >= 0 && rr + b >= 0 && cc + a < cols && rr + b < rows) N.push(idx(cc + a, rr + b)); if (!flat && g.links && g.links[i] !== undefined) { const a = g.arrive[g.links[i]]; if (a) N.push(idx(Math.round(a.x / S), Math.round(a.z / S))); } for (const j of N) { if (D[j] >= 0) continue; const a = j % cols, b = (j / cols) | 0; if (!(g.walk(a, b) || (!shut && doors.has(j)))) continue; D[j] = D[i] + 1; q.push(j); } } return D; };
      const home = from(g.start.c, g.start.r), special = (c, r) => [[0, 0], ...DIR8].some(([a, b]) => { const j = idx(c + a, r + b); return 'GFHL^?P'.includes(g.tile(c + a, r + b)) || all.has(j) || crack.has(j); }), used = [];
      for (const b of g.boxSpots || []) used.push([b.c, b.r, 2.5]); if (g.wallbuys) for (const w of g.wallbuys.list) used.push([w.c, w.r, 2]); if (g.eggs) for (const e of g.eggs.list) if (e.x !== undefined) used.push([Math.round(e.x / S), Math.round(e.z / S), 2]); if (g.perks) for (const p of g.perks.list) used.push([p.c, p.r, 2.2]);
      const Q = g.forge && g.forge.layout; if (Q) { used.push([Q.m[0], Q.m[1], 2.8], [Q.brz[0], Q.brz[1], 2]); for (const p of [...Q.rel, ...Q.clk]) used.push([p[0], p[1], 1.6]); }
      const floor = []; for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) { const d = home[idx(c, r)]; if (d < 0 || !'.,-='.includes(g.tile(c, r)) || special(c, r) || (g.town && g.town.keep && g.town.keep(c, r)) || used.some(([a, b, m]) => Math.hypot(a - c, b - r) < m)) continue; const w = DIR4.find(([a, b]) => g.tile(c + a, r + b) === '#' && !all.has(idx(c + a, r + b)) && !crack.has(idx(c + a, r + b))); floor.push({ c, r, d, dc: w ? w[0] : 0, dr: w ? w[1] : 0, open: DIR8.every(([a, b]) => g.walk(c + a, r + b)) }); }
      return { idx, from, home, floor };
    }
    plan() { // the heart: in the open, in the roomiest place that is not right at the start
      const g = this.g, sv = this.survey(); let best = null, bs = -1; const open = sv.floor.filter((t) => t.open && t.d >= 5), pool = open.length ? open : sv.floor.filter((t) => t.d >= 3);
      for (const t of shuffle(pool).slice(0, 160)) { if (!g.canStand(t.c * S, t.r * S, 0.95)) continue; const D = sv.from(t.c, t.r, true, true); let n = 0, rm = 0; for (let i = 0; i < D.length; i++) if (D[i] >= 0 && D[i] <= 7) { n++; if (D[i] <= 3) rm++; } const sc = Math.min(n, 90) + rm * 1.4 - Math.max(0, t.d - 26) * 0.8 + Math.random() * 8; if (sc > bs) { bs = sc; best = t; } }
      if (!best) throw new Error('no room for the heart'); let ry = 0, bl = -1; for (let k = 0; k < 8; k++) { const a = (k * PI) / 4; let d = 1; while (d < 14 && g.canStand(best.c * S + Math.sin(a) * d, best.r * S + Math.cos(a) * d, 0.35)) d += 0.5; if (d > bl) { bl = d; ry = a; } } return { h: [best.c, best.r, r2(ry)] };
    }
    spots(n, o = {}) {
      const g = this.g, sv = this.survey(), H = this.L.h, D = sv.from(H[0], H[1], !!o.shut, !!o.flat), hd = (t) => D[sv.idx(t.c, t.r)], [lo, hi] = o.near || [3, 60], used = [[H[0], H[1], 1.6]]; let pool = sv.floor.filter((t) => hd(t) >= 0); const cut = (f) => { const p = pool.filter(f); if (p.length >= n * 2) pool = p; };
      cut((t) => hd(t) >= Math.min(lo, 3)); cut((t) => hd(t) >= lo && hd(t) <= hi); if (o.open) cut((t) => t.open); if (o.wall) cut((t) => t.dc || t.dr);
      pool = shuffle(pool).filter((t) => g.canStand(t.c * S, t.r * S, 0.5)); if (!pool.length) pool = shuffle(sv.floor).filter((t) => g.canStand(t.c * S, t.r * S, 0.4)); const out = [];
      for (let k = 0; k < n; k++) { let b = null, bs = -1; for (const gap of [o.gap || 4, 2.5, 1]) { for (const t of pool) { if (out.includes(t)) continue; let m = 99; for (const [c, r] of used) m = Math.min(m, Math.hypot(c - t.c, r - t.r)); if (m < gap) continue; const s = Math.min(m, 9) + Math.random() * 5; if (s > bs) { bs = s; b = t; } } if (b) break; } if (!b) b = pool[k % pool.length]; if (!b) break; out.push(b); used.push([b.c, b.r]); }
      return out.map((t) => [t.c, t.r, o.wall ? t.dc : 0, o.wall ? t.dr : 0]);
    }

    // ---- the heart, and the door that opens beside it ----
    build() {
      const g = this.g, [c, r, ry] = this.L.h; this.h = { c, r, x: c * S, z: r * S, ry }; const H = (this.heart = new THREE.Group()); H.position.set(this.h.x, 0, this.h.z); H.rotation.y = ry; this.root.add(H); K.HEART[this.def.heart[0]](H, this.def.col);
      this.sig = disc(this.def.col, 0.3); this.sig.scale.setScalar(1.35); this.sig.position.x = this.h.x; this.sig.position.z = this.h.z; this.root.add(this.sig);
      const b = { x: this.h.x, z: this.h.z, r: 0.62 }; (g.blockers || (g.blockers = [])).push(b); this.blk.push(b); this.ok = true;
    }
    openDoor() {
      const q = (this.door = new THREE.Group()), a = this.h.ry; q.position.set(this.h.x, 0, this.h.z); q.rotation.y = a; this.root.add(q); this.heart.visible = false; const D = K.M.dark();
      for (const s of [-1, 1]) { const m = new THREE.Mesh(SS.geo('wyJamb', () => new THREE.BoxGeometry(0.16, 2.5, 0.24)), D); m.position.set(s * 0.68, 1.25, 0); m.castShadow = true; q.add(m); } const t = new THREE.Mesh(SS.geo('wyLint', () => new THREE.BoxGeometry(1.52, 0.18, 0.28)), D); t.position.y = 2.58; q.add(t);
      const L = new THREE.Mesh(SS.geo('wyLight', () => new THREE.PlaneGeometry(1.22, 2.5)), new THREE.MeshBasicMaterial({ color: 0xfff4dc, side: THREE.DoubleSide })); L.position.y = 1.25; q.add(L); K.halo(q, COL, 4.2, 0, 1.3, 0, 0.55); K.halo(q, 0xffffff, 1.9, 0, 1.3, 0, 0.5); for (const s of [-1, 1]) { const p = disc(COL, 0.55, poolTex()); p.scale.set(1.1, 1, 2.6); p.position.z = s * 1.7; q.add(p); }
      q.scale.y = 0.02; this.doorT = 0;
    }

    // ---- who decides ----
    req(r, d = {}) { const g = this.g; if (this.clock < this.reqT && r !== 'loud' && r !== 'drop') return; this.reqT = this.clock + 0.16; if (g.isHost) this.ask(r, Object.assign({ by: g.myId }, d)); else if (g.net) g.net.send(Object.assign({ t: 'way', r, by: g.myId }, d)); }
    out(o, d = {}) { this.told(o, d); if (this.g.net) this.g.net.send(Object.assign({ t: 'way', o }, d)); }
    onNet(m, from) { if (this.off) return; if (m.r !== undefined) { if (this.g.isHost) this.ask(m.r, Object.assign({}, m, { by: from || m.by })); } else if (m.o !== undefined && !this.g.isHost) this.told(m.o, m); }
    ask(r, d) { // (the host)
      const g = this.g; if (r === 'lay') { if (this.L && g.net) g.net.sendTo(d.by, { t: 'way', o: 'lay', L: this.L }); return; } if (!this.ok || g.over) return;
      if (r === 'wake' && this.step === -1) { this.begin(0); return; } if (r === 'boss' && this.step === BOSS && !this.F) { this.fight(); return; }
      if (r === 'ward' && this.wd && this.F) { const i = d.i | 0, w = this.wd[i]; if (!w || w.on) return; this.out('fx', { k: 'ward', i, n: w.n - 1 }); if (this.wd && this.wd.every((x) => x.on)) { this.out('fx', { k: 'bare' }); if (this.F.z) this.F.z.freezeT = 3.2; } return; }
      if (r === 'leave' && this.step === OPEN) { const L = this.living(), n = L.filter((p) => Math.hypot(p.pos.x - this.h.x, p.pos.z - this.h.z) < 5).length; if (n >= L.length) this.out('leave', {}); else this.out('wait', { n, of: L.length }); return; }
      const st = this.S; if (st && st.K.ask) st.K.ask(this, st, r, d);
    }
    begin(s) { const d = this.def.steps[s], k = KIND[d.k], P = k.at(this, d); this.out('step', Object.assign({ s, P }, k.more ? { D: k.more(this, d, P) } : {})); }
    next() { const s = this.step + 1; if (s < BOSS) this.begin(s); else this.out('step', { s: BOSS }); }
    told(o, d) {
      const g = this.g;
      switch (o) {
        case 'lay': if (!g.isHost && !this.ok && d.L && Array.isArray(d.L.h)) { this.L = d.L; this.build(); } return;
        case 'step': if (this.ok) this.enter(d); return;
        case 'fight': if (this.ok) this.startFight(d); return;
        case 'fx': if (this.F) for (const k of this.def.boss.tricks) TRICK[k].fx(this, this.F, d); return;
        case 'won': if (this.ok) this.beaten(); return;
        case 'wait': g.toast(`${d.n} OF ${d.of} AT THE DOOR`); return;
        case 'leave': if (this.ok) this.leave(); return;
        default: if (this.S && this.S.K.told) this.S.K.told(this, this.S, o, d);
      }
    }
    enter(d) { // the next step, for everybody
      const g = this.g; if (this.S) { this.path.push(...this.S.pts.slice(0, 1).map((p) => ({ x: p.x, z: p.z }))); this.root.remove(this.S.root); if (this.vmThing) this.hands(null, false); }
      const first = this.step === -1; this.S = null; this.step = d.s; this.near = null; if (first) { this.t0 = g.clock; if (this.el) this.el.classList.add('on'); } this.showHud(9);
      if (d.s < BOSS) { const D = this.def.steps[d.s], st = (this.S = { d: D, K: KIND[D.k], P: d.P || [], D: d.D || {}, n: 0, idle: 0, pts: [], root: new THREE.Group() }); this.root.add(st.root); st.K.make(this, st); g.message(first ? this.def.name.toUpperCase() : ['', 'TWO', 'THREE', 'FOUR'][d.s] + ' OF FOUR', D.say, true); }
      else { g.message('IT IS ALMOST OPEN', `Go back to ${this.def.heart[1]} when you are ready. Somebody is in the way.`, true); if (SS.Prog && g.pg) SS.Prog.addXP(g, 150, 'other'); }
      if (!first) { SS.Audio.fgDone(); this.sparks(this.h.x, 1.3, this.h.z, 26); g.addPoints(500, 'THE WAY OUT'); } else SS.Audio.fgWake(this.v(this.h)); if (this.heart.userData.swing) this.swingT = 5; if (this.heart.userData.spin) this.spinT = 4;
    }

    // ---- the fight ----
    fight() { this.out('fight', {}); for (const z of [...this.g.zombies]) if (z.state !== 'dead' && !z.t.ghost) this.gone(z); this.brk = this.g.phase === 'break'; this.g.phase = 'wave'; }
    startFight() {
      const g = this.g; this.F = { t: 0, z: null, ids: [], shield: false, hp: () => (this.F.z ? (g.isHost ? this.F.z.hp / this.F.z.maxHp : this.F.z.hpPct) : 1), floors: [], fog0: g.scene.fog.far }; for (const k of this.def.boss.tricks) for (const f of TRICK[k].floors || []) this.F.floors.push([f, k]); this.F.floors.sort((a, b) => b[0] - a[0]);
      g.message('', 'Something is coming to the door.', true); SS.Audio.hpSlam(1, this.v(this.h)); SS.Audio.bell(); g.shake = Math.max(g.shake, 1); this.flash(0x000000); this.showHud(9);
    }
    fightHost(dt) {
      const g = this.g, F = this.F; F.t += dt; if (!F.z) { if (F.t < 3) return; const P = this.spots(8, { near: [2, 6], gap: 1.5, shut: true, open: true }), far = (p) => Math.min(...this.living().map((l) => Math.hypot(l.pos.x - p[0] * S, l.pos.z - p[1] * S)).concat(30)), p = P.sort((a, b) => Math.min(far(b), 11) - Math.min(far(a), 11))[0] || [this.h.c, this.h.r + 1]; F.z = g.spawnZombie(this.def.boss.t, new V3(p[0] * S, 0, p[1] * S), { q: 1 }); F.ids.push(F.z.id); return; }
      const z = F.z, H = F.hp(); if (z.state !== 'dead' && z.state !== 'rise') { if (F.floors.length && H <= F.floors[0][0] + 0.005) { const [, k] = F.floors.shift(); TRICK[k].hit(this, F); } for (const k of this.def.boss.tricks) if (TRICK[k].host) TRICK[k].host(this, F, dt); if (g.zmap[z.id] !== z) { F.z = null; F.t = 1; return; } }
      for (const k of this.def.boss.tricks) if (TRICK[k].after) TRICK[k].after(this, F, dt); F.aT = (F.aT || 5) - dt; if (F.aT <= 0) { F.aT = rand(3.5, 6) / Math.sqrt(g.players); if (this.alive() < 5 + 3 * g.players) g.spawnZombie(Math.random() < 0.6 ? 'walker' : g.pickType(g.wave)); }
      if (z.state === 'dead' && F.ids.every((id) => !g.zmap[id] || g.zmap[id].state === 'dead')) { this.out('won', {}); for (const o of [...g.zombies]) if (o.state !== 'dead' && !o.t.ghost) this.gone(o); g.toSpawn = 0; g.bossPending = null; g.forceBrute = false; this.rest = 24; if (this.brk) { g.phase = 'break'; g.phaseT = 24; } }
    }
    // what gets through to it (host): { times: the share of the damage, floor: what this phase will not go under }
    through(z) { const F = this.F; if (!F) return 1; if (z.q === 2) return F.shield ? 0 : 1; if (F.shield) return 0; if (F.lure) return Math.hypot(z.pos.x - F.lure[0], z.pos.z - F.lure[1]) < 3.6 ? 1.15 : 0.16; return 1; }
    gone(z) { const g = this.g; if (g.net) g.net.send({ t: 'zgone', id: z.id }); if (z.pos.distanceTo(g.player.pos) < 30) this.sparks(z.pos.x, 1, z.pos.z, 5, 0x8a7a6a); if (g.nd && g.nd.vanish) g.nd.vanish(z); else { z.set('dead'); z.hit = []; z.root.visible = false; z.gone = true; } }
    pack(n) { const g = this.g; if (this.alive() < 14 + 3 * g.players) for (let i = 0; i < n; i++) g.spawnZombie('runner'); }
    beaten() {
      const g = this.g; if (this.step >= OPEN) return; this.wards(null); this.safe(null); this.lamp(null); this.F = null; this.step = OPEN; g.scene.fog.far = g.map.theme.fogFar - Math.min(6, g.wave * 0.35); this.openDoor(); this.showHud(14); if (g.net && (g.player.down || g.player.dead) && !g.over) { g.player.dead = false; g.player.down = true; g.revived(); } g.addPoints(2000, 'THE WAY OUT'); SS.Audio.victory && SS.Audio.victory(); this.flash(0xffffff);
      setTimeout(() => { if (!g.over && !this.scene) g.message('THE WAY OUT IS OPEN', 'Leave, or stay as long as you can stand it. The door does not close again.', true); }, 1800); if (SS.Prog && g.pg) SS.Prog.addXP(g, 600, 'other');
    }
    waves(dt) { // (the host) true: nobody else sends the dead just now
      if (this.off || !this.ok) return false; if (this.F) { this.fightHost(dt); return true; } if (this.step === SCENE) return true;
      if (this.rest > 0 && this.g.phase === 'break') { this.rest -= dt; this.g.phaseT = Math.max(this.g.phaseT, this.rest); } return false;
    }
    died(z) { const st = this.S; if (this.g.isHost && st && st.K.died && !z.t.ghost && !z.ally && !z.q) st.K.died(this, st, z); }
    fired() { const st = this.S; if (st && st.d.hush && st.p > 0 && near(this, this.h, st.R + 1)) this.req('loud', {}); }

    // ---- what you see of it ----
    sparks(x, y, z, n, c) { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(this.spMat(c || this.def.col)); s.scale.setScalar(rand(0.05, 0.16)); s.position.set(x, y, z); this.root.add(s); this.fxs.push({ o: s, t: 0, T: rand(0.5, 1.2), v: new V3(rand(-1.6, 1.6), rand(0.4, 3), rand(-1.6, 1.6)), g: -3, k: 'p', s: s.scale.x }); } if (this.fxs.length > 240) { for (const f of this.fxs.splice(0, this.fxs.length - 240)) this.kill1(f); } }
    spMat(c) { const m = this.sm || (this.sm = {}); return m[c] || (m[c] = new THREE.SpriteMaterial({ map: K.glowTex(), color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); }
    wisp(x, y, z, a, b, c, col) { const s = new THREE.Sprite(this.spMat(col || this.def.col)); s.scale.setScalar(0.42); s.position.set(x, y, z); this.root.add(s); this.fxs.push({ o: s, t: 0, T: 0.9, k: 'w', a: new V3(x, y, z), b: new V3(a, b, c), h: rand(0.8, 1.8) }); }
    drop(x, z) { const b = this.def.boss, r = disc(0xff3020, 0.1), m = new THREE.Group(); r.position.x = x; r.position.z = z; r.scale.setScalar(0.4); K.FALL[b.fall](m, this.def.col, b); m.position.set(x, 9, z); m.visible = false; this.root.add(r, m); this.fxs.push({ o: m, r, t: 0, T: 2.6, k: 'f', x, z }); }
    kill1(f) { this.root.remove(f.o); if (f.r) { this.root.remove(f.r); f.r.material.dispose(); } }
    flash(c) { const el = $('blackout'); if (!el) return; el.style.transition = 'none'; el.style.background = '#' + c.toString(16).padStart(6, '0'); el.style.opacity = 0.85; this.flT = 0.7; }
    wards(P) { if (this.wd) for (const w of this.wd) this.root.remove(w.root); this.wd = null; if (!P) return; this.wd = P.map(([x, z], i) => { const root = new THREE.Group(); K.TARGET[this.def.boss.ward](root, this.def.col); root.scale.setScalar(1.35); root.position.set(x, 1.7, z); const b = beam(this.def.col, 0.16, 0.35); b.position.y = -1.3; root.add(b); this.root.add(root); return { root, x, y: 1.7, z, n: 3, on: false, ph: i }; }); }
    safe(P, T) { if (this.sf) for (const s of this.sf.L) this.root.remove(s); this.sf = null; if (!P) return; this.sf = { t: T, P, L: P.flatMap(([x, z]) => { const d = disc(0x9ad8ff, 0.7, poolTex()), b = beam(0x9ad8ff, 0.32, 2.4); d.scale.setScalar(2.5); d.position.x = b.position.x = x; d.position.z = b.position.z = z; this.root.add(d, b); return [d, b]; }) }; }
    lamp(x, z) { if (this.lp) { this.root.remove(this.lp); this.lp = null; } if (x === null) return; const g = (this.lp = new THREE.Group()), d = disc(COL, 0.75, poolTex()), b = beam(COL, 0.34, 3.4), r = disc(COL, 0.6); d.scale.setScalar(3.7); r.scale.setScalar(3.9); g.add(d, b, r); g.position.set(x, 0, z); this.root.add(g); }
    hands(p, on) { const g = this.g; if (this.vmThing && this.vmThing.parent) this.vmThing.parent.remove(this.vmThing); this.vmThing = null; if (!on || !p || !g.vm || !g.vm.root) return; const m = p.root.clone(); m.visible = true; m.position.set(-0.2, -0.24, -0.62); m.rotation.set(0.2, 0.4, 0); m.scale.setScalar(0.5); m.traverse((o) => { if (o.isSprite) o.visible = false; }); g.vm.root.add(m); this.vmThing = m; }
    fxTick(dt) {
      const F = this.fxs; let w = 0; for (let i = 0; i < F.length; i++) { const f = F[i]; f.t += dt; const k = f.t / f.T; if (k >= 1) { this.kill1(f); continue; }
        if (f.k === 'p') { f.v.y += f.g * dt; f.o.position.addScaledVector(f.v, dt); if (f.o.position.y < 0.05) f.o.position.y = 0.05; f.o.scale.setScalar(f.s * (1 - k)); } else if (f.k === 'w') { f.o.position.lerpVectors(f.a, f.b, ease(k)); f.o.position.y += Math.sin(k * PI) * f.h; f.o.scale.setScalar(0.42 * (1 - k * 0.6)); }
        else { const T0 = 1.35; if (f.t < T0) { f.r.scale.setScalar(0.4 + 1.25 * (f.t / T0)); f.r.material.opacity = 0.35 + 0.5 * Math.abs(Math.sin(f.t * 9)); } if (f.t > T0 - 0.32) { f.o.visible = true; const u = clamp((f.t - T0 + 0.32) / 0.32, 0, 1); f.o.position.y = 9 * (1 - u * u); } if (f.t >= T0 && !f.hit) { f.hit = true; f.r.visible = false; this.g.fx.dirtBurst(new V3(f.x, 0.05, f.z), 26); const d = Math.hypot(f.x - this.g.player.pos.x, f.z - this.g.player.pos.z); SS.Audio.slam(clamp(1 - d / 24, 0.1, 0.8), this.v(f, 0.5)); this.g.shake = Math.max(this.g.shake, 0.9 - d / 11); } if (f.t > 2.1) f.o.position.y = -(f.t - 2.1) * 3; } F[w++] = f; } F.length = w;
      if (this.flT > 0) { this.flT -= dt; const el = $('blackout'); el.style.opacity = Math.max(0, this.flT / 0.7) * 0.85; if (this.flT <= 0) { el.style.opacity = 0; el.style.background = ''; } }
      if (this.wd) for (const w2 of this.wd) if (!w2.on) { w2.y = 1.7 + Math.sin(this.clock * 1.8 + w2.ph * 2) * 0.12; w2.root.position.y = w2.y; w2.root.rotation.y += dt; } if (this.sf) { this.sf.t -= dt; const a = 0.5 + 0.3 * Math.sin(this.clock * 9); this.sf.L.forEach((o, i) => (o.material.opacity = i % 2 ? a * 0.5 : a)); } if (this.lp) { this.lp.children[2].rotation.y += dt * 0.4; this.lp.children[1].material.opacity = 0.28 + 0.08 * Math.sin(this.clock * 13) * Math.sin(this.clock * 3.1); }
      if (this.door && this.doorT < 1) { this.doorT = Math.min(1, this.doorT + dt / 1.6); this.door.scale.y = Math.max(0.02, ease(this.doorT)); }
      const H = this.heart.userData, awake = this.step >= 0; this.sig.material.opacity = this.step >= OPEN ? 0 : (awake ? 0.42 : 0.26) + 0.08 * Math.sin(this.clock * 2); this.sig.rotation.y += dt * (awake ? 0.5 : 0.1); if (H.beat) { const s = 1 + 0.045 * Math.max(0, Math.sin(this.clock * (awake ? 6 : 3))); H.beat.scale.setScalar(s); } if (H.swing && this.swingT > 0) { this.swingT -= dt; H.swing.rotation.x = Math.sin(this.clock * 4) * 0.5 * Math.min(1, this.swingT / 3); } if (H.spin && this.spinT > 0) { this.spinT -= dt; H.spin.rotation.z += dt * this.spinT * 1.6; }
    }

    // ---- using it ----
    findNear() {
      this.near = null; if (!this.ok || this.g.isOut() || this.scene) return; const st = this.S; if (st && st.K.prompt) { let bd = 1.75; st.pts.forEach((p, i) => { if (p.on || (st.K.usable && !st.K.usable(this, st, p))) return; const d = Math.hypot(p.x - this.g.player.pos.x, p.z - this.g.player.pos.z); if (d < bd) { bd = d; this.near = { i, p }; } }); }
      if (!this.near && near(this, this.h, 2.15)) { const t = this.heartSay(); if (t) this.near = { h: true, t }; }
    }
    heartSay() { const st = this.S, D = this.def; if (this.step === -1) return this.g.wave > 0 ? `${esc(D.wake)} <span>${esc(D.name)}</span>` : ''; if (st) return st.K.heartPrompt ? st.K.heartPrompt(this, st) : ''; if (this.step === BOSS && !this.F) return '<b>Finish it</b> <span>Somebody will come</span>'; if (this.step === OPEN && this.doorT >= 1) return '<b>Leave</b> <span>The night ends here</span>'; return ''; }
    prompt() { const n = this.near; if (!n) return ''; return `<kbd>E</kbd> ${n.h ? n.t : this.S ? this.S.K.prompt(this, this.S, n.p) : ''}`; }
    interact() { const n = this.near; if (!n) return false; if (!n.h) { if (this.S) this.S.K.act(this, this.S, n.i); return true; } if (this.step === -1) this.req('wake'); else if (this.S) this.S.K.heartAct && this.S.K.heartAct(this, this.S); else if (this.step === BOSS) this.req('boss'); else if (this.step === OPEN) this.req('leave'); return true; }
    shot(o, d, dist) { // a shot of yours: did it go through one of ours?
      const hit = (p, r) => { const x = p.x - o.x, y = p.y - o.y, z = p.z - o.z, t = x * d.x + y * d.y + z * d.z; if (t < 0 || t > dist + 0.5) return false; const a = x - d.x * t, b = y - d.y * t, c = z - d.z * t; return a * a + b * b + c * c < r * r; }, st = this.S;
      if (st && st.d.k === 'shoot') st.pts.forEach((p, i) => { if (!p.on && hit(p, 0.36)) { this.reqT = 0; this.req('shot', { i }); } }); if (this.wd) this.wd.forEach((p, i) => { if (!p.on && hit(p, 0.46)) { this.reqT = 0; this.req('ward', { i }); } });
    }

    // ---- on the screen ----
    hud() { const h = $('hud'); if (!h) return; const el = (this.el = document.createElement('div')); el.id = 'way'; el.innerHTML = '<b></b><p></p><div class="qb"><i></i></div>'; if (this.g.mode.id === 'pact') el.classList.add('low'); h.appendChild(el); this.eB = el.querySelector('b'); this.eP = el.querySelector('p'); this.eQ = el.querySelector('.qb'); this.eF = el.querySelector('.qb i'); }
    showHud(s) { this.hudT = Math.max(this.hudT || 0, s); }
    hudState() {
      const st = this.S, D = this.def; if (this.scene) return null; if (this.step === -1) return this.hudT > 0 ? ['The way out', `Nobody has ever left ${esc(this.g.map.name)}. Find ${esc(D.heart[1])}.`, null] : null; if (st) return [`${D.name}<s>${this.step + 1} / 4</s>`, st.K.say(this, st), st.K.frac(this, st)];
      if (this.step === BOSS) { const F = this.F; if (!F) return [D.name, `Go back to ${esc(D.heart[1])} and finish it.`, null]; const b = D.boss; return [b.n, F.shield ? 'It cannot be hurt. Shoot the lights that feed it.' : this.sf ? `${esc(b.safeSub)}! <em>${Math.max(0, Math.ceil(this.sf.t))}s</em>` : F.lure ? `Only ${esc(b.lure || 'the light')} hurts it. Lead it in.` : 'It stands in the door. Put it down.', null]; } return this.hudT > 0 || near(this, this.h, 9) ? [D.name, 'The way out is open.', null] : null;
    }
    hudTick(dt) {
      const el = this.el; if (!el) return; this.hudT = Math.max(0, (this.hudT || 0) - dt); const g = this.g; if (g.phase === 'break' && g.wave !== this.lastWave && g.wave > 0) { this.lastWave = g.wave; if (this.step === -1 && g.wave < 6) this.showHud(11); } const s = g.over ? null : this.hudState(); if (!!s !== this._on) { this._on = !!s; el.classList.toggle('on', !!s); } if (g.forge && g.forge.hud) { const c = g.forge.hud.classList; c.toggle('quiet', !!s && g.forge.step === 0); c.toggle('under', !!s); } if (!s) return;
      if (s[0] !== this._b) this.eB.innerHTML = this._b = s[0]; if (s[1] !== this._p) this.eP.innerHTML = this._p = s[1]; const bar = s[2] !== null; if (bar !== this._q) { this._q = bar; this.eQ.style.display = bar ? '' : 'none'; } if (bar) { const w = (clamp(s[2], 0, 1) * 100).toFixed(1) + '%'; if (w !== this._w) this.eF.style.width = this._w = w; }
    }
    marks() { // little arrows: always to where you have to go, and to what you cannot find once you have looked for a while
      const g = this.g, st = this.S, L = []; if (!this.scene && !g.over) {
        if (st) { if (st.K.marks || (st.K.lost && st.idle > 75)) { const U = st.pts.filter((p) => !p.on && !(p.by && p.by === g.myId)); if (st.K.marks) for (const p of U) L.push([p.x, 1.9, p.z]); else { U.sort((a, b) => Math.hypot(a.x - g.player.pos.x, a.z - g.player.pos.z) - Math.hypot(b.x - g.player.pos.x, b.z - g.player.pos.z)); if (U[0]) L.push([U[0].x, 1.9, U[0].z]); } } const h = typeof st.K.heart === 'function' ? st.K.heart(this, st) : st.K.heart; if (h) L.push([this.h.x, 2.3, this.h.z]); }
        else if (this.step === BOSS && !this.F) L.push([this.h.x, 2.3, this.h.z]); else if (this.F && this.wd) for (const w of this.wd) { if (!w.on) L.push([w.x, 2.4, w.z]); } else if (this.sf) for (const [x, z] of this.sf.P) L.push([x, 1.4, z]); else if (this.F && this.F.lure) L.push([this.F.lure[0], 2.4, this.F.lure[1]]); else if (this.step === OPEN && this.hudT > 0) L.push([this.h.x, 2.7, this.h.z]); }
      while (this.mk.length < L.length && this.mk.length < 7) this.mk.push(new SS.HudMark(g, '◆', 'way')); this.mk.forEach((m, i) => { const p = L[i]; if (p && !near(this, { x: p[0], z: p[2] }, 2)) m.at(p[0], p[1], p[2]); else if (!m.el._off) { m.el._off = true; m.el.style.display = 'none'; } });
    }

    update(dt) {
      if (this.off) return; const g = this.g; this.clock += dt; if (!this.ok) { if ((this.askT -= dt) <= 0 && g.net) { this.askT = 2; g.net.send({ t: 'way', r: 'lay', by: g.myId }); } return; }
      const st = this.S; if (st) { st.idle += dt; if (st.K.host && g.isHost && !g.over) st.K.host(this, st, dt); if (this.S === st) st.K.tick(this, st, dt); }
      if (this.F && !g.isHost && !this.F.z) this.F.z = g.zombies.find((z) => z.q === 1 && z.state !== 'dead') || null;
      if (this.F && this.def.boss.tricks.includes('dark')) { g.scene.fog.far = lerp(g.scene.fog.far, TRICK.dark.fog, dt * 0.8); } this.fxTick(dt); this.findNear(); this.hudTick(dt); if (this.scene) this.sceneTick(dt); this.marks();
    }

    // ---- the ending ----
    leave() {
      if (this.scene) return; const g = this.g, p = g.player; this.step = SCENE; this.near = null; g.held = true; g.firing = false; g.adsHeld = false; g.keys = {}; p.sprint = false; if (p.down || p.dead) { p.down = p.dead = false; p.hp = Math.max(1, p.hp); } if (g.isHost) for (const z of [...g.zombies]) if (z.state !== 'dead' && !z.t.ghost) this.gone(z);
      document.body.classList.add('ending'); const el = (this.eS = document.createElement('div')); el.id = 'wayEnd'; el.innerHTML = '<i class="t"></i><i class="b"></i><p></p><div class="card"></div><u></u>'; document.body.appendChild(el); this.eL = el.querySelector('p'); this.eC = el.querySelector('.card'); this.eU = el.querySelector('u');
      const h = this.h, a = h.ry, i = g.net ? Object.keys(g.net.players).sort().indexOf(g.myId) : 0, off = (i - (g.players - 1) / 2) * 0.7, f = new V3(Math.sin(a), 0, Math.cos(a)), r = new V3(f.z, 0, -f.x), at = (d, s) => new V3(h.x + f.x * d + r.x * s, 0, h.z + f.z * d + r.z * s); let d = 4.4; while (d > 1.6 && !g.canStand(at(d, off).x, at(d, off).z, 0.3)) d -= 0.3; const b = at(d, off); p.pos.set(b.x, 0, b.z); p.yaw = Math.atan2(p.pos.x - h.x, p.pos.z - h.z); p.pitch = 0;
      // where the camera stands: behind you, then what you leave behind, then the door from far away
      const see = []; for (const q of [...this.path, { x: g.start.c * S, z: g.start.r * S }]) { const s = this.view(q); if (s) see.push(s); } while (see.length < 2) { const s = g.pickShot ? g.pickShot(see.map((x) => ({ p: x.p }))) : null; if (s && s.p) see.push({ p: s.p, look: s.look || new V3(h.x, 1.2, h.z), dir: s.dir }); else see.push({ p: at(5, 1.5).setY(1.8), look: new V3(h.x, 1.2, h.z) }); }
      this.scene = { t: 0, f, r, at, see: shuffle(see).slice(0, 2), from: g.camera.position.clone(), line: -1 }; g.camera.fov = 58; SS.Audio.victory && SS.Audio.victory(); if (g.net) g.phaseT = 99; this.gain = this.reward();
    }
    view(q) { const g = this.g; let b = null, bl = 0; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; let d = 1; while (d < 9 && g.canStand(q.x + Math.sin(a) * d, q.z + Math.cos(a) * d, 0.3) && g.clearLine(q.x, q.z, q.x + Math.sin(a) * d, q.z + Math.cos(a) * d)) d += 0.5; if (d > bl) { bl = d; b = a; } } if (bl < 3) return null; const d = Math.min(bl - 0.6, 7); return { p: new V3(q.x + Math.sin(b) * d, 1.7, q.z + Math.cos(b) * d), look: new V3(q.x, 0.9, q.z) }; }
    reward() { // coins, and the ending is yours (nothing in a game that does not count)
      const g = this.g; if (g.mode.unranked) return null; const D = save(), id = g.map.id, t = Math.round(g.clock - this.t0), o = D[id], first = !o; D[id] = { n: ((o && o.n) || 0) + 1, t: o && o.t ? Math.min(o.t, t) : t, w: g.wave }; const c = first ? 2000 : 500; SS.Save.data.coins += c; if (SS.Prog && g.pg) { SS.Prog.addXP(g, first ? 2500 : 900, 'other'); SS.Prog.ev(g, { k: 'way', map: id }); } const got = SS.WayGifts ? SS.WayGifts(count()) : null; SS.Save.save(); return { first, c, n: count(), t, got };
    }
    sceneTick(dt) {
      const s = this.scene, g = this.g, p = g.player, was = s.t; s.t += dt; const t = s.t; if (t < 5) { const L = Math.hypot(this.h.x - p.pos.x, this.h.z - p.pos.z); if (L > 0.25) { p.pos.x += ((this.h.x - p.pos.x) / L) * Math.min(L, dt * 1.05); p.pos.z += ((this.h.z - p.pos.z) / L) * Math.min(L, dt * 1.05); p.move = 1; p.walkT += dt * 1.05 * 2.3; p.dirSign = 1; } g.pRoot.visible = L > 0.35; } else g.pRoot.visible = false;
      const n = t < 1.4 ? -1 : t < 5.6 ? 0 : t < 10 ? 1 : t < 14.6 ? 2 : 3; if (n !== s.line) { s.line = n; this.eL.classList.remove('on'); if (n >= 0 && n < 3) { this.eL.textContent = this.def.end[n]; void this.eL.offsetWidth; this.eL.classList.add('on'); } }
      if (t >= 14.6 && was < 14.6) this.card(); const cut = (c) => 1 - clamp(Math.abs(t - c) / 0.5, 0, 1); this.eU.style.opacity = t > 14 ? clamp((t - 14) / 0.6, 0, 1) : Math.max(cut(5.4), cut(9.8)); if (t >= RUN && !g.over) { g.winMatch('YOU GOT OUT', this.def.name); g.quit = true; g.endT = 3.4; }
    }
    card() { const G = this.gain, m = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; this.eC.innerHTML = `<small>${esc(this.g.map.name)}</small><h2>${esc(this.def.name)}</h2>${G ? `<span>${m(G.t)} from the first step to the door, on wave ${this.g.wave}</span><span>${G.first ? `Ending ${G.n} of ${TOTAL}` : 'You knew the way'}, ${G.c} coins</span>${G.got ? `<em>${esc(G.got)} is yours</em>` : ''}` : '<span>This one does not count</span>'}`; this.eC.classList.add('on'); }
    camera(dt) {
      const s = this.scene, g = this.g, C = g.camera, t = s.t; let p, l; if (t < 5.4) { const k = ease(clamp(t / 5.4, 0, 1)), P = s.at(lerp(6.2, 4.4, k), 1.15); p = P.setY(1.75); l = new V3(this.h.x, 1.35, this.h.z); for (let q = 6; q > 2 && g.camBlocked && g.camBlocked(p.x, p.z); q -= 0.5) p = s.at(q, 0.6).setY(1.75); }
      else { const i = t < 9.8 ? 0 : 1, v = s.see[i], u = i ? t - 9.8 : t - 5.4, d = new V3().subVectors(v.look, v.p).setY(0).normalize(), side = new V3(d.z, 0, -d.x); p = v.p.clone().addScaledVector(side, (u - 2.2) * 0.12).addScaledVector(d, -u * 0.07); l = v.look.clone().setY(v.look.y + 0.35); } C.position.copy(p); C.up.copy(UP); C.lookAt(l); if (C.fov !== 58) C.fov = 58; C.updateProjectionMatrix(); C.updateMatrixWorld();
    }
    result() { return this.gain ? { name: this.def.name, first: this.gain.first, n: this.gain.n, of: TOTAL } : null; }
    dispose() { for (const m of this.mk) m.remove(); if (this.el) this.el.remove(); if (this.eS) this.eS.remove(); document.body.classList.remove('ending'); const b = $('blackout'); if (b) b.style.background = ''; if (this.root) this.g.scene.remove(this.root); this.hands(null, false); }
    // for testing (the host): on to the next step
    skip() { if (!this.g.isHost || !this.ok) return; if (this.step === -1) this.begin(0); else if (this.S) this.next(); else if (this.step === BOSS && !this.F) this.fight(); else if (this.F && this.F.z) { const z = this.F.z; this.F.floors = []; this.F.shield = false; z.hp = 1; for (const id of this.F.ids) { const o = this.g.zmap[id]; if (o && o.state !== 'dead') { o.hp = 1; o.damage(50, 'body', o.pos.clone().setY(1), new V3(0, 0, 1), 3, this.g.myId); } } } else if (this.step === OPEN) this.out('leave', {}); }
  }

  // ====================================================================================================================
  // What it looks like: called while the body is being put together (js/game.js, class Zombie)
  // ====================================================================================================================
  const TM = new Map();
  Quest.body = (g, type, q) => { // its own name, size and strength (q 1: the one; q 2: what comes out of it)
    const D = W[g.map.id]; if (!D) return null; const b = D.boss, T = SS.ZOMBIES[type], w = Math.max(1, g.wave), rel = g.zombieHp(Math.max(6, w)) / g.zombieHp(w), pl = 1 + 0.6 * (g.players - 1);
    return Object.assign({}, T, { boss: true, name: q === 2 ? b.n + ', again' : b.n, sub: b.sub, scale: b.sc * (q === 2 ? 0.76 : 1), hp: (q === 2 ? 7 : 30) * rel * pl, points: q === 2 ? 600 : 4000, dmg: Math.min(T.dmg || 1, 2) || 1.6, speed: Math.max(1.35, T.speed || 1.4) });
  };
  Quest.dress = (z) => {
    const g = z.g, D = W[g.map.id]; if (!D || !g.quest) return; const b = D.boss, tint = new THREE.Color(b.tint), J = z.J;
    z.root.traverse((o) => { if (!o.isMesh || o.zref || Array.isArray(o.material) || !o.material.isMeshStandardMaterial) return; const m = o.material, k = m.uuid + b.tint; let n = TM.get(k); if (!n) { n = m.clone(); if (m.vertexColors) { const x = Math.max(tint.r, tint.g, tint.b) || 1; n.color.lerp(tint.clone().multiplyScalar(1 / x), 0.45).multiplyScalar(2); } /* (js/bosses.js: dark enough as it is) */ else n.color.lerp(n.color.clone().multiply(tint).multiplyScalar(1.5), 0.75); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; TM.set(k, n); if (TM.size > 160) TM.delete(TM.keys().next().value); } o.material = n; });
    if (z.type === 'bearer' && (b.wear || []).length) for (const o of [...J.head.children]) if (o.isGroup && Math.abs(o.position.y - 0.075) < 1e-4) J.head.remove(o); /* one hat is enough */
    if (J && J.head) { for (const id of b.wear || []) { const w = SS.buildGear(id); if (w) J.head.add(w.root || w); } for (const s of [-1, 1]) { const e = K.halo(J.head, b.glow, 0.13, s * 0.036, 0.03, 0.115, 0.95); e.userData.noZb = 1; } }
    if (J && J.chest) K.halo(J.chest, b.glow, 1.7, 0, 0, -0.05, z.q === 2 ? 0.1 : 0.2); if (!z.puppet) { const base = z.damage; z.damage = function (dmg, part, point, dir, dist, by, quiet) { const q = g.quest, F = q && q.F; if (F && this.state !== 'dead') { const k = q.through(this); if (k <= 0) { if (!quiet) g.fx.spark(point, dir.clone().negate()); return; } dmg *= k; if (this.q === 1 && F.floors.length) { const room = this.hp - F.floors[0][0] * this.maxHp; dmg = Math.min(dmg, Math.max(1, room / 1.5 + 1)); if (room <= 0) return; } } return base.call(this, dmg, part, point, dir, dist, by, quiet); }; } z.dmg = Math.min(z.dmg, 60);
  };
  SS.Quest = Quest; SS.Ways = { count, total: TOTAL, has: (id) => !!W[id], done: (id) => save()[id] || null, KIND, TRICK };
})(window.SS);
