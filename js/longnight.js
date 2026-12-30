// DEAD HOURS — The Long Night: a journey for one. Seven places between dusk and dawn, and something to do in every one of them.
// The way is drawn on a map: after every place you choose where to go next. What you carry comes with you, and so do your wounds.
//   SS.LongNight.render(body, api)   the page in the menu: the map, what you found, one quiet minute (js/main.js: the tab "long")
//   SS.ModeRun.R.long                the driver of a match (js/modes.js explains what js/game.js asks of it)
// The jobs (J): feed a generator, find a key, carry two people out, live through the dark, put three sleepers down, and the one who waits at dawn.
// Each has: name, line, do (for the map), start(R), update(R, dt), text(R) -> [title, line, 0..1 or null], use(R) -> null or { text, act }.
// In the save: SS.Save.data.long = { cur: the night you are in or null, best, n nights, w won }.
//   cur = { col, row (where you are; -1 before the first), done, cols: [[node]], bag (what you carry), found, camp, st: { k, h, t } }
(function (SS) {
  'use strict';
  const RM = SS.ModeRun; if (!RM) return;
  const V3 = THREE.Vector3, PI = Math.PI, S = 2, rand = SS.rand, pick = SS.pick, geo = SS.geo;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('en-US'), mmss = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const STOPS = 7, HOURS = ['dusk', '9 p.m.', '11 p.m.', 'midnight', '2 a.m.', '4 a.m.', 'dawn'];
  const mode = { id: 'long', name: 'The Long Night', icon: '☾', coins: 1.2, road: true, noForge: true, desc: 'Seven places between dusk and dawn. You choose the way, and what you carry comes with you.' };
  (SS.XMODES = SS.XMODES || {}).long = (o, net) => (net ? null : mode);

  // ====================================================================================================================
  // The night: which places, what is to be done there, what is to be had
  // ====================================================================================================================
  const NIGHT = () => SS.MAPS.filter((m) => !m.bare && !m.home && m.id !== 'gakuen' && m.id !== 'tasogare').map((m) => m.id); // (the two where the sun is still up are for another day)
  const LAST = ['juniper', 'slackwater', 'sakura', 'harvest', 'town', 'bayou', 'carnival', 'ravenmoor', 'hellmouth']; // the sun has to come up somewhere you can see it
  const KIND = {
    quiet: { name: 'A quiet road', line: 'Fewer of them. Not much to find either.', lv: -1 },
    plain: { name: 'An ordinary road', line: 'As bad as everywhere else tonight.', lv: 0 },
    bad: { name: 'A bad road', line: 'Nobody comes back this way, so what they carried is still there.', lv: 2 },
    dark: { name: 'Nobody knows', line: 'There is no name on the map. It could be anything.', lv: 1 },
  };
  function gift(kind, map) { // what waits at the end of a road
    const gun = (r) => ({ k: 'gun', type: pick(SS.GUN_LADDER.filter((t) => t !== 'pistol')), rar: r }), r = Math.random();
    if (kind === 'quiet') return r < 0.55 ? { k: 'ammo' } : { k: 'heal' };
    if (kind === 'bad') return r < 0.6 ? gun(r < 0.2 ? 4 : 3) : { k: 'perk', id: pick(SS.PERKS).id };
    if (kind === 'dark') { const w = SS.wonderFor(map); return r < 0.3 && w ? { k: 'gun', type: w, rar: 0 } : r < 0.5 ? { k: 'none' } : r < 0.75 ? { k: 'perk', id: pick(SS.PERKS).id } : gun(2); }
    return r < 0.55 ? gun(1 + (Math.random() < 0.4 ? 1 : 0)) : { k: 'points', n: 1500 };
  }
  const giftText = (g) => (g.k === 'gun' ? SS.wname(g.type, g.rar) : g.k === 'perk' ? (SS.PERKS.find((p) => p.id === g.id) || {}).name : g.k === 'ammo' ? 'Ammunition for everything' : g.k === 'heal' ? 'Bandages' : g.k === 'points' ? `${fmt(g.n)} points` : 'Nothing');
  function draw() { // a new night
    const end = pick(LAST), maps = shuffle(NIGHT().filter((m) => m !== end)), jobs = ['fuel', 'key', 'carry', 'dark', 'hunt'], cols = []; let mi = 0; const n = [2, 3, 3, 3, 3, 2, 1]; let bagJ = [];
    const job = (not) => { if (!bagJ.length) bagJ = shuffle(jobs); let i = bagJ.findIndex((j) => !not.includes(j)); if (i < 0) i = 0; return bagJ.splice(i, 1)[0]; };
    for (let c = 0; c < STOPS; c++) {
      const kinds = c === STOPS - 1 ? ['plain'] : c === 0 ? shuffle(['quiet', 'plain']) : shuffle(n[c] === 3 ? ['quiet', 'bad', pick(['dark', 'plain'])] : ['bad', 'dark']), used = [], L = [];
      for (let r = 0; r < n[c]; r++) { const last = c === STOPS - 1, map = last ? end : maps[mi++ % maps.length], k = kinds[r], j = last ? 'dawn' : job(used); used.push(j); L.push({ map, k, j, g: last ? { k: 'none' } : gift(k, map), to: [], wx: +rand(-1, 1).toFixed(2), wy: +rand(-1, 1).toFixed(2) }); }
      cols.push(L);
    }
    for (let c = 0; c < STOPS - 1; c++) { // roads that do not cross: everybody can go somewhere, and everywhere can be reached
      const A = cols[c], B = cols[c + 1]; A.forEach((a, i) => { const at = A.length === 1 ? 0 : (i / (A.length - 1)) * (B.length - 1), lo = Math.floor(at), hi = Math.ceil(at); a.to = [...new Set([lo, hi, ...(A.length === B.length ? [i, Math.min(B.length - 1, i + (Math.random() < 0.5 ? 1 : 0)), Math.max(0, i - (i === 2 ? 1 : 0))] : [])])].sort(); if (B.length > 1 && a.to.length < 2) a.to.push(a.to[0] + (a.to[0] + 1 < B.length ? 1 : -1)); a.to.sort(); });
      B.forEach((b, i) => { if (!A.some((a) => a.to.includes(i))) A[Math.min(A.length - 1, Math.round((i / Math.max(1, B.length - 1)) * (A.length - 1)))].to.push(i); });
    }
    return { col: -1, row: 0, done: true, cols, bag: null, found: null, camp: false, st: { k: 0, h: 0, t: 0 } };
  }
  const data = () => { const s = SS.Save.data; if (!s.long || typeof s.long !== 'object') s.long = { cur: null, best: 0, n: 0, w: 0 }; const D = s.long, c = D.cur; if (c && (!Array.isArray(c.cols) || c.cols.length !== STOPS || !c.st || c.cols.some((q) => q.some((x) => !SS.MAPS.some((m) => m.id === x.map) || !J[x.j])))) D.cur = null; return D; };
  const here = (R) => R && R.col >= 0 && R.cols[R.col][R.row], ways = (R) => (R.col < 0 ? R.cols[0].map((_, i) => i) : R.done ? here(R).to : [R.row]), nextCol = (R) => (R.done ? R.col + 1 : R.col);
  const cleared = (R) => (R.done ? R.col + 1 : R.col);

  // ====================================================================================================================
  // Things that stand about
  // ====================================================================================================================
  const M = {}, mat = (k, f) => M[k] || (M[k] = f()), std = (k, c, rough = 0.7, metal = 0, x) => mat(k, () => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: rough, metalness: metal }, x || {})));
  const BOX = () => geo('lnBox', () => new THREE.BoxGeometry(1, 1, 1)), CYL = () => geo('lnCyl', () => new THREE.CylinderGeometry(1, 1, 1, 18)), TOR = () => geo('lnTor', () => new THREE.TorusGeometry(1, 0.09, 8, 24)), BALL = () => geo('lnBall', () => new THREE.SphereGeometry(1, 16, 12));
  const put = (p, g, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const add = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const soft = () => mat('soft', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.36)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); });
  const steel = () => std('steel', 0x3a3c3e, 0.42, 0.75), dark = () => std('dark', 0x16171a, 0.6, 0.4), brass = () => std('brass', 0x9a7434, 0.35, 0.85), red = () => std('red', 0x7a1512, 0.45, 0.35), wood = () => std('wood', 0x3a2618, 0.85), leather = () => std('leather', 0x4a2c1a, 0.72), canvasM = () => std('canvas', 0x5c5a44, 0.95);

  function generator() {
    const g = new THREE.Group(), st = steel(), dk = dark(); const run = new THREE.Group(); g.add(run);
    for (const x of [-0.55, 0.55]) for (const z of [-0.34, 0.34]) { put(g, CYL(), st, x, 0.42, z, 0.024, 0.8, 0.024); put(g, CYL(), dk, x, 0.025, z, 0.05, 0.05, 0.05); }
    for (const y of [0.1, 0.8]) { for (const z of [-0.34, 0.34]) put(g, CYL(), st, 0, y, z, 0.022, 1.12, 0.022, 0, 0, PI / 2); for (const x of [-0.55, 0.55]) put(g, CYL(), st, x, y, 0, 0.022, 0.7, 0.022, PI / 2, 0, 0); }
    put(run, BOX(), red(), 0, 0.69, 0, 0.92, 0.2, 0.56); put(run, CYL(), brass(), 0.2, 0.81, 0, 0.06, 0.05, 0.06);
    put(run, BOX(), dk, -0.22, 0.34, 0, 0.42, 0.4, 0.42); for (let i = 0; i < 7; i++) put(run, BOX(), st, -0.22, 0.2 + i * 0.045, 0, 0.47, 0.012, 0.47); // cooling fins
    put(run, CYL(), st, 0.26, 0.34, 0, 0.19, 0.44, 0.19, 0, 0, PI / 2); put(run, CYL(), dk, 0.5, 0.34, 0, 0.21, 0.05, 0.21, 0, 0, PI / 2);
    put(run, CYL(), std('rust', 0x5a3420, 0.9, 0.3), -0.48, 0.5, 0.18, 0.045, 0.3, 0.045); put(run, CYL(), std('rust'), -0.48, 0.68, 0.18, 0.026, 0.16, 0.026, 0.5);
    const wheel = put(run, TOR(), dk, -0.46, 0.34, -0.02, 0.15, 0.15, 0.3, 0, PI / 2, 0); put(wheel, BOX(), st, 0, 0, 0, 1.8, 0.14, 0.2); put(wheel, BOX(), st, 0, 0, 0, 0.14, 1.8, 0.2);
    put(g, BOX(), dk, 0.3, 0.5, 0.3, 0.3, 0.2, 0.05); const lamp = put(g, BALL(), new THREE.MeshBasicMaterial({ color: 0x401008 }), 0.4, 0.52, 0.335, 0.022, 0.022, 0.022); lamp.castShadow = false;
    const pole = put(g, CYL(), st, 0.55, 1.4, -0.34, 0.02, 1.3, 0.02), bulb = put(g, BALL(), new THREE.MeshBasicMaterial({ color: 0x3a2c14 }), 0.55, 2.1, -0.34, 0.075, 0.09, 0.075); bulb.castShadow = false; pole.castShadow = true;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: 0xffb050, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.copy(bulb.position); halo.scale.setScalar(2.2); g.add(halo);
    return { g, run, wheel, lamp, bulb, halo };
  }
  function can() {
    const g = new THREE.Group(), r = red(), d = dark(); put(g, BOX(), r, 0, 0.21, 0, 0.32, 0.38, 0.16); for (const s of [-1, 1]) { put(g, BOX(), r, 0, 0.21, s * 0.084, 0.22, 0.03, 0.012, 0, 0, 0.75); put(g, BOX(), r, 0, 0.21, s * 0.084, 0.22, 0.03, 0.012, 0, 0, -0.75); }
    for (const x of [-0.07, 0, 0.07]) put(g, CYL(), r, x + 0.04, 0.455, 0, 0.011, 0.17, 0.011, 0, 0, PI / 2); put(g, BOX(), r, 0.11, 0.43, 0, 0.02, 0.07, 0.1); put(g, BOX(), r, -0.03, 0.43, 0, 0.02, 0.07, 0.1); put(g, CYL(), d, -0.13, 0.43, 0, 0.035, 0.07, 0.035, 0, 0, 0.35); return g;
  }
  function satchel() {
    const g = new THREE.Group(), l = leather(), c = canvasM(); put(g, BOX(), c, 0, 0.15, 0, 0.44, 0.3, 0.2, -0.1); const flap = put(g, BOX(), l, 0, 0.22, 0.105, 0.46, 0.18, 0.025, -0.16); put(g, BOX(), l, 0, 0.31, 0, 0.46, 0.025, 0.21, -0.1);
    for (const x of [-0.13, 0.13]) { put(g, BOX(), brass(), x, 0.15, 0.135, 0.035, 0.045, 0.012); put(g, BOX(), l, x, 0.21, 0.122, 0.028, 0.13, 0.012, -0.16); } const s = put(g, TOR(), l, 0.05, 0.03, 0.26, 0.24, 0.17, 0.12, PI / 2); s.castShadow = false; return { g, flap };
  }
  function hatch() { // two iron doors in the floor, a chain, and what is under them
    const g = new THREE.Group(), st = steel(), dk = dark(), rim = std('rim', 0x55504a, 0.95); for (const s of [-1, 1]) { put(g, BOX(), rim, s * 0.86, 0.06, 0, 0.16, 0.12, 1.88); put(g, BOX(), rim, 0, 0.06, s * 0.86, 1.56, 0.12, 0.16); }
    const hole = put(g, BOX(), mat('hole', () => new THREE.MeshBasicMaterial({ color: 0x000000 })), 0, 0.012, 0, 1.56, 0.02, 1.56); hole.castShadow = false; const L = [];
    for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * 0.78, 0.11, 0); g.add(h); put(h, BOX(), dk, -s * 0.385, 0, 0, 0.76, 0.04, 1.54); for (const z of [-0.6, 0, 0.6]) put(h, BOX(), st, -s * 0.385, 0.026, z, 0.74, 0.02, 0.07); for (const z of [-0.45, 0.45]) put(h, CYL(), st, -s * 0.02, 0.02, z, 0.035, 0.16, 0.035, PI / 2); put(h, TOR(), st, -s * 0.66, 0.045, 0, 0.07, 0.07, 0.1, PI / 2); L.push(h); }
    const chain = new THREE.Group(); g.add(chain); for (let i = 0; i < 8; i++) put(chain, TOR(), st, -0.21 + i * 0.06, 0.18, Math.sin(i) * 0.03, 0.036, 0.024, 0.09, i % 2 ? PI / 2 : 0.3, 0, 0); put(chain, BOX(), brass(), 0, 0.2, 0.1, 0.13, 0.05, 0.12); put(chain, TOR(), st, 0, 0.2, 0.17, 0.045, 0.05, 0.1, PI / 2);
    const shaft = new THREE.Mesh(geo('lnShaft', () => { const q = new THREE.CylinderGeometry(1.15, 0.72, 2.6, 28, 1, true), p = q.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(p.getY(i) > 0 ? 0 : 1, i * 3, i * 3 + 3); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); return q; }), Object.assign(add(0xffb45a, 0), { vertexColors: true })); shaft.position.y = 1.35; g.add(shaft);
    const glow = new THREE.Mesh(geo('lnPlane', () => new THREE.PlaneGeometry(1, 1)), Object.assign(add(0xffa040, 0), { map: soft() })); glow.rotation.x = -PI / 2; glow.position.y = 0.03; glow.scale.setScalar(1.5); g.add(glow);
    return { g, L, chain, shaft, glow };
  }
  function lantern() {
    const g = new THREE.Group(), b = brass(), gl = new THREE.MeshBasicMaterial({ color: 0x181008 }); put(g, CYL(), b, 0, 0.05, 0, 0.12, 0.1, 0.12); put(g, CYL(), b, 0, 0.12, 0, 0.07, 0.05, 0.07); const f = put(g, BALL(), gl, 0, 0.24, 0, 0.075, 0.11, 0.075); f.castShadow = false; put(g, CYL(), b, 0, 0.37, 0, 0.075, 0.05, 0.075); put(g, CYL(), b, 0, 0.42, 0, 0.035, 0.07, 0.035); for (const s of [-1, 1]) put(g, CYL(), b, s * 0.125, 0.25, 0, 0.009, 0.34, 0.009); put(g, TOR(), b, 0, 0.44, 0, 0.12, 0.12, 0.08);
    const ring = new THREE.Mesh(geo('lnRing', () => new THREE.RingGeometry(0.985, 1, 72)), add(0xffb45a, 0)); ring.rotation.x = -PI / 2; ring.position.y = 0.045; g.add(ring);
    const pool = new THREE.Mesh(geo('lnPlane', () => new THREE.PlaneGeometry(1, 1)), Object.assign(add(0xff9a3c, 0), { map: soft() })); pool.rotation.x = -PI / 2; pool.position.y = 0.035; g.add(pool);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: 0xffa648, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.y = 0.26; halo.scale.setScalar(1.8); g.add(halo); return { g, gl, ring, pool, halo, k: 0 };
  }

  // drawn by hand: the signs on the map, over the things themselves, and on the page
  const I = {
    fuel: '<path d="M6 8h9v12H6zM8 8V5h5v3M15 10l3 2v5M8 12l5 5M13 12l-5 5"/>', key: '<circle cx="8" cy="8" r="4.2"/><path d="M11 11l8 8M16 16l-2 2M19 19l-2.4 2.4"/>', carry: '<circle cx="9" cy="5.4" r="2.5"/><path d="M9 8v7l-3 6M9 15l3 6M4 11h13M17 11q3 0 3 4"/>', dark: '<path d="M9 9h6v8H9zM8 20h8M10 6h4M12 3v3M12 11v4"/><path d="M4 12H2M22 12h-2M5 6L4 5M19 6l1-1"/>',
    hunt: '<path d="M4 12q8-9 16 0-8 9-16 0z"/><circle cx="12" cy="12" r="2.6"/><path d="M6 6l12 12"/>', dawn: '<path d="M2 18h20M6 18a6 6 0 0112 0M12 4v4M4 9l2.4 2.2M20 9l-2.4 2.2"/>', door: '<path d="M4 7h16v11H4zM12 7v11M9 12h6"/>', unk: '<path d="M8.4 9q.2-4 3.8-4 3.6 0 3.6 3.4 0 2.2-3.6 3.8v2.6M12.2 18.6v.8"/>',
  };
  const icon = (k, n = 18) => `<svg class="ln-i" viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

  // ====================================================================================================================
  // The jobs
  // ====================================================================================================================
  const J = {};
  const dist = (p, o) => Math.hypot(p.x - o.x, p.z - o.z), at3 = (o, y = 0.8) => ({ x: o.x, y, z: o.z });

  J.fuel = {
    name: 'Keep it running', do: 'Feed a generator for two minutes', line: 'Get the generator going. It drinks more than you do.', mul: 1,
    start(R) { const p = R.spot(4, 12, 1.0), q = generator(); R.stand(q.g, p, true); R.G = { x: p.x, z: p.z, q, f: 0, on: 0, T: 0, need: 110 }; R.cans = []; for (let i = 0; i < 4; i++) this.can(R); R.mk('g', 'fuel', 'brass'); R.mk('c', 'fuel', 'hp'); },
    can(R) { const p = R.spot(7, 20, 0.6, R.G, 9), m = can(); R.stand(m, p); m.rotation.y = rand(0, 6); R.cans.push({ x: p.x, z: p.z, m, t: 0 }); },
    update(R, dt) {
      const g = R.g, G = R.G, q = G.q, run = G.f > 0; if (run) { G.f = Math.max(0, G.f - dt / 34); G.T += dt; if (G.f <= 0) { g.message('IT STOPPED', 'Bring it something to drink.', true); SS.Audio.lnCough(R.vol(G, 30), at3(G)); } }
      G.on = lerp(G.on, run ? 1 : 0, 1 - Math.exp(-4 * dt)); q.run.position.set(rand(-1, 1) * 0.006 * G.on, rand(0, 1) * 0.008 * G.on, 0); q.wheel.rotation.x += dt * 22 * G.on; const fl = G.on * (0.9 + 0.1 * Math.sin(g.clock * 31)); q.bulb.material.color.setRGB(0.23 + 0.77 * fl, 0.17 + 0.6 * fl, 0.08 + 0.3 * fl); q.halo.material.opacity = 0.75 * fl; q.lamp.material.color.setHex(run ? (G.f < 0.25 && Math.sin(g.clock * 9) > 0 ? 0x401008 : 0x50ff60) : 0xff2a14);
      G.sT = (G.sT || 0) - dt; if (run && G.sT <= 0) { G.sT = 0.085; SS.Audio.lnPutt(R.vol(G, 26) * 0.5, at3(G), G.f < 0.25); if (g.wonder && g.wonder.glow && R.vol(G, 26) > 0 && Math.random() < 0.3) g.wonder.glow.emit(new V3(G.x - 0.48, 0.85, G.z + 0.2), new V3(rand(-0.1, 0.1), rand(0.4, 0.8), rand(0.1, 0.4)), rand(0.6, 1.1), 0.12, 0x2a2c30, { s1: 0.5, drag: 1 }); }
      for (const c of R.cans) if (c.t > 0) { c.t -= dt; if (c.t <= 0) { const p = R.spot(7, 20, 0.6, G, 9); c.x = p.x; c.z = p.z; c.m.position.set(p.x, 0, p.z); c.m.visible = true; } }
      R.mark('g', G, 1.5, `${Math.round(G.f * 100)}%`); const n = R.has ? null : R.near(R.cans.filter((c) => c.t <= 0)); R.mark('c', n, 0.8); if (G.T >= G.need) R.finish('IT WILL HOLD', 'There is light on the stairs now. Get to the hatch.');
    },
    text: (R) => [`Generator<s>${mmss(R.G.need - R.G.T)}</s>`, R.G.f <= 0 ? (R.has ? '<em>It is empty.</em> Pour it in.' : '<em>It is empty.</em> Find a fuel can.') : R.has ? 'You have a full can. Bring it back.' : 'Running. Find the next can before it stops.', R.G.T / R.G.need],
    use(R) {
      const p = R.g.player.pos, G = R.G; if (R.has && dist(p, G) < 2.1) return { text: '<kbd>E</kbd> Pour it in', act: () => { R.has = 0; const was = G.f; G.f = 1; SS.Audio.lnPour(); if (was <= 0) setTimeout(() => !R.g.over && SS.Audio.lnCough(1, at3(G)), 500); R.g.addPoints(150, 'FUEL'); } };
      if (!R.has) { const c = R.near(R.cans.filter((q) => q.t <= 0)); if (c && dist(p, c) < 1.6) return { text: '<kbd>E</kbd> Take the <b>fuel can</b>', act: () => { R.has = 1; c.t = 16; c.m.visible = false; SS.Audio.pickup(); } }; } return null;
    },
  };

  J.key = {
    name: 'Find the key', do: 'Search the bags, then open the hatch', line: 'The hatch is chained. Somebody here had the key, and they left in a hurry.', mul: 0.95,
    start(R) { R.bags = []; for (let i = 0; i < 6; i++) { const p = R.spot(5, 19, 0.55, null, 7, R.bags), b = satchel(); R.stand(b.g, p); b.g.rotation.y = rand(0, 6); R.bags.push({ x: p.x, z: p.z, b, n: 0 }); R.mk('b' + i, 'unk', 'hp'); } R.nOpen = 0; },
    update(R, dt) {
      R.bags.forEach((b, i) => { if (b.n) b.b.flap.rotation.x = lerp(b.b.flap.rotation.x, -2.5, 1 - Math.exp(-8 * dt)); R.mark('b' + i, b.n || R.has ? null : b, 0.7); });
      if (R.lockT > 0) { R.lockT -= dt; R.rush = 1.7; if ((R.gT = (R.gT || 0) - dt) <= 0) { R.gT = 0.8; SS.Audio.lnGrind(R.vol(R.H, 22), at3(R.H, 0.2)); } if (R.lockT <= 0) R.finish('IT IS OPEN', 'Down. Now.'); }
    },
    text: (R) => (R.lockT > 0 ? [`The hatch<s>${mmss(R.lockT)}</s>`, 'It is rusted through. <em>Hold them off</em> until it gives.', 1 - R.lockT / 16] : R.has ? ['You have the key', 'Get to the hatch and open it.', null] : [`The key<s>${R.nOpen} searched</s>`, 'It is in one of the bags.', null]),
    use(R) {
      const p = R.g.player.pos, g = R.g; if (R.has && !(R.lockT > 0) && dist(p, R.H) < 2.3) return { text: '<kbd>E</kbd> Unlock the <b>hatch</b>', act: () => { R.lockT = 16; R.H.q.chain.visible = false; SS.Audio.lnGrind(1, at3(R.H, 0.2)); g.message('IT IS STUCK', 'Give it a moment. You do not have a moment.', true); } }; if (R.has) return null;
      const b = R.near(R.bags.filter((q) => !q.n)); if (!b || dist(p, b) > 1.6) return null;
      return { text: '<kbd>E</kbd> Search the <b>bag</b>', act: () => {
        b.n = 1; R.nOpen++; SS.Audio.lnRustle(); if (Math.random() < [0, 0.2, 0.34, 0.5, 0.7, 1][R.nOpen - 1]) { R.has = 1; g.toast('THE KEY'); g.addPoints(300, 'FOUND IT'); SS.Audio.power(); return; }
        const r = Math.random(); if (r < 0.3) { g.addPoints(200, 'SOMEBODY\'S SAVINGS'); } else if (r < 0.55) { g.spawnLoot('ammo', b.x + 0.5, b.z, {}); } else if (r < 0.75) { g.spawnLoot('medkit', b.x + 0.5, b.z, {}); } else { g.toast(pick(['LETTERS. NONE OF THEM SENT', 'A CHILD\'S DRAWING OF THIS PLACE', 'NOTHING BUT TEETH', 'A SANDWICH. OLD', 'YOUR PHOTOGRAPH'])); if (R.nOpen > 1) for (let i = 0; i < 2; i++) R.behind(); }
      } };
    },
  };

  const NAMES = ['Marlene', 'Otto', 'Juno', 'Ines', 'Tomasz', 'Wren', 'Dimitri', 'Paula', 'Milo', 'Rosalind', 'Yusuf', 'Edda'];
  const CALL = ['Over here. Please.', 'I can\'t feel my legs.', 'They walked right past me.', 'Is somebody there?'], THANK = ['You\'re really here.', 'Don\'t put me down.', 'I thought that was it.', 'Quietly. Please, quietly.'], OUT = ['I can walk from here. Thank you.', 'I won\'t forget this.', 'Go back for the other one.'];
  J.carry = {
    name: 'Carry them out', do: 'Two people cannot walk. Bring both to the hatch', line: 'Two of them are still alive and neither can walk. Carry them to the hatch.', mul: 0.85,
    start(R) {
      const pool = SS.OUTFITS.filter((o) => SS.colOf(o) === 'everyday' && o.id !== SS.Save.data.equip.outfit), nm = shuffle(NAMES); R.P = []; R.saved = 0;
      for (let i = 0; i < 2; i++) { const o = pick(pool.length ? pool : SS.OUTFITS), h = SS.buildPlayer(o.id, 'none', 'none'), p = R.spot(9, 18, 0.7, R.H, 12, R.P), a = rand(0, 6.28); R.stand(h.root, p); h.root.rotation.y = a; R.P.push({ x: p.x, z: p.z, a, h, girl: o.body === 'f', nm: nm[i], st: 'lie', t: 0, cT: rand(2, 6) }); R.mk('p' + i, 'carry', 'hp help'); this.lie(R.P[i], 0); }
    },
    lie(P, t) { const J2 = P.h.J, r = P.h.root, b = Math.sin(t * 2.6) * 0.03; r.position.set(P.x, 0, P.z); r.rotation.set(0, P.a, 0); J2.hips.position.y = 0.17; const L = (j, x, y, z) => j.rotation.set(x, y, z); L(J2.hips, 0, 0, 0); L(J2.thL, -1.48, 0, 0.12); L(J2.thR, -1.9, 0, -0.14); L(J2.knL, 0.12, 0, 0); L(J2.knR, 1.05, 0, 0); L(J2.spine, -0.18 + b, 0, 0.12); L(J2.head, 0.18 + Math.sin(t * 0.9) * 0.1, Math.sin(t * 0.5) * 0.3, -0.1); L(J2.shL, -0.7, 0, -0.5); L(J2.elL, -1.5, 0, 0); L(J2.shR, -0.35, 0, -0.35); L(J2.elR, -0.35, 0, 0); },
    over(P, g) { // over your left shoulder, folded in the middle, the head down your back
      const p = g.player, y = p.yaw, r = P.h.root, J2 = P.h.J, rx = Math.cos(y), rz = -Math.sin(y), b = Math.sin(p.walkT) * 0.02 * p.move, L = (j, a, c, d) => j.rotation.set(a, c, d); r.visible = g.view !== 'first'; r.position.set(p.pos.x - rx * 0.24, 0.47 + b - 0.35 * p.cr + p.jy, p.pos.z - rz * 0.24); r.rotation.set(0, y, 0);
      J2.hips.position.y = 1.02; L(J2.hips, -1.45, 0, 0); L(J2.spine, -0.55 + b, 0, 0); L(J2.head, -0.25, 0, 0.1); L(J2.thL, 0.5 + b, 0, 0.05); L(J2.thR, 0.62 - b, 0, -0.05); L(J2.knL, 0.75, 0, 0); L(J2.knR, 0.9, 0, 0); L(J2.shL, -2.4 + b * 3, 0, 0.1); L(J2.shR, -2.55 - b * 3, 0, -0.1); L(J2.elL, -0.25, 0, 0); L(J2.elR, -0.2, 0, 0);
    },
    update(R, dt) {
      const g = R.g; R.P.forEach((P, i) => {
        P.t += dt; if (P.st === 'lie') { this.lie(P, P.t); P.cT -= dt; if (P.cT <= 0) { P.cT = rand(8, 13); if (R.vol(P, 24) > 0 && g.talk && !R.has) g.talk.line(P.nm, pick(CALL), P.girl ? 'girl' : 'man', at3(P), 0.3 + 0.7 * R.vol(P, 24)); } }
        else if (P.st === 'up') this.over(P, g); else if (P.t < 2) { P.h.root.position.y = -ease(clamp(P.t / 1.6, 0, 1)) * 2.2; } else P.h.root.visible = false;
        R.mark('p' + i, P.st === 'lie' && !R.has ? P : null, 1.1, P.nm);
      }); if (R.saved >= 2 && !R.out) R.finish('BOTH OF THEM', 'That is more than anyone did for you. Now you.');
    },
    text: (R) => (R.has ? [`${R.has.nm}<s>${R.saved} of 2</s>`, 'On your shoulder. You cannot run. Get to the hatch.', null] : [`Still alive<s>${R.saved} of 2</s>`, R.saved ? 'One more. Go back in.' : 'They cannot walk. Find them.', null]),
    use(R) {
      const p = R.g.player.pos, g = R.g, say = (P, t) => g.talk && g.talk.line(P.nm, t, P.girl ? 'girl' : 'man', at3(p, 1.5), 1);
      if (R.has) { const P = R.has; if (dist(p, R.H) < 2.4) return { text: `<kbd>E</kbd> Let <b>${P.nm}</b> down the hatch`, act: () => { R.has = 0; P.st = 'out'; P.t = 0; P.a = R.H.a; P.x = R.H.x; P.z = R.H.z; this.lie(P, 0); P.h.root.visible = true; R.saved++; g.addPoints(600, 'NOT TODAY'); say(P, R.saved < 2 ? OUT[(Math.random() * 3) | 0] : OUT[(Math.random() * 2) | 0]); SS.Audio.power(); } }; return { quiet: true, text: `<kbd>E</kbd> Put <b>${P.nm}</b> down`, act: () => { R.has = 0; P.st = 'lie'; P.t = 0; P.cT = 6; P.x = p.x; P.z = p.z; P.a = g.player.yaw; P.h.root.visible = true; this.lie(P, 0); } }; }
      const P = R.near(R.P.filter((q) => q.st === 'lie')); if (!P || dist(p, P) > 1.7) return null; return { text: `<kbd>E</kbd> Carry <b>${P.nm}</b>`, act: () => { R.has = P; P.st = 'up'; P.t = 0; say(P, pick(THANK)); SS.Audio.lnRustle(); } };
    },
    slow: (R) => (R.has ? 0.78 : 1), heavy: (R) => !!R.has,
  };

  const RING = 5.2;
  J.dark = {
    name: 'The lights go out', do: 'Stay by the lantern for a minute and a half', line: 'Stay where the lantern burns. Something else lives in the rest of it.', mul: 0.95,
    start(R) {
      const g = R.g; R.L = []; for (let i = 0; i < 3; i++) { const p = i ? R.spot(5, 13, 1.1, R.L[i - 1], 9, R.L) : R.spot(1, 5, 1.1), q = lantern(); R.stand(q.g, p); R.L.push({ x: p.x, z: p.z, q }); } R.li = 0; R.lT = 0; R.T = 0; R.need = 92; R.dk = 0; R.off = 0; R.mk('l', 'dark', 'brass');
      R.lamp = new THREE.PointLight(0xffa04a, 0, 13, 1.4); R.lamp.position.set(R.L[0].x, 1.1, R.L[0].z); g.scene.add(R.lamp); R.fog0 = g.scene.fog.color.clone(); R.black = new THREE.Color(0x020203); R.bg = g.scene.background;
    },
    update(R, dt) {
      const g = R.g, fog = g.scene.fog, on = !R.out, p = g.player; if (on) { R.T += dt; R.lT += dt; if (R.lT > 31 && R.li < 2) { R.li++; R.lT = 0; g.message('IT WENT OUT', 'There is another one. Run.', true); SS.Audio.snuff && SS.Audio.snuff(1, 0); R.off = 0; R.grace = 9; } }
      R.dk = lerp(R.dk, on ? 1 : 0, 1 - Math.exp(-1.6 * dt)); const k = R.dk, L = R.L[R.li], fl = 0.92 + Math.sin(g.clock * 11) * 0.05 + Math.sin(g.clock * 27) * 0.04;
      this.shade(R, k); R.L.forEach((l, i) => { const q = l.q; q.k = lerp(q.k, on && i === R.li ? 1 : 0, 1 - Math.exp(-3 * dt)); const v = q.k * fl; q.gl.color.setRGB(0.1 + 0.9 * v, 0.06 + 0.62 * v, 0.03 + 0.26 * v); q.halo.material.opacity = 0.8 * v; q.ring.material.opacity = 0.5 * q.k; q.ring.scale.setScalar(RING); q.pool.material.opacity = 0.2 * v; q.pool.scale.setScalar(RING * 2.1); });
      R.lamp.position.set(L.x, 1.1, L.z); R.lamp.intensity = 2.6 * L.q.k * fl; R.grace = Math.max(0, (R.grace === undefined ? 12 : R.grace) - dt); const out = on && dist(p.pos, L) > RING;
      if (out && R.grace <= 0 && !g.isOut()) { R.off += dt; if (R.off > 1.1) { R.off = 0; g.hurtPlayer(9); SS.Audio.whisper && SS.Audio.whisper(0.8, rand(-0.9, 0.9)); } } else R.off = Math.max(0, R.off - dt); R.outside = out; R.mark('l', on && dist(p.pos, L) > RING * 0.8 ? L : null, 0.9);
      if (R.T >= R.need) R.finish('THE LIGHTS COME BACK', 'For now. Get to the hatch.');
    },
    shade(R, k) { const g = R.g, fog = g.scene.fog; fog.color.copy(R.fog0).lerp(R.black, k); fog.far = lerp(g.map.theme.fogFar, 15, k); fog.near = lerp(g.map.theme.fogNear || 2, 1, k); R.dim(1 - 0.9 * k); for (const l of g.lamps) if (!l.fire) { l.l.intensity *= 1 - 0.95 * k; if (k > 0.5) l.bulb.visible = false; } const dome = g.sky && g.sky.dome; if (dome) dome.visible = k < 0.6; if (k > 0.6) { if (!R.bgOn) { R.bgOn = 1; g.scene.background = R.black; } } else if (R.bgOn) { R.bgOn = 0; g.scene.background = R.bg; } },
    after(R, dt) { this.update(R, dt); },
    text: (R) => [`Darkness<s>${mmss(R.need - R.T)}</s>`, R.outside ? (R.grace > 0 ? 'Get to the lantern.' : '<em>It has found you.</em> Get back into the light.') : 'Stay in the ring.', R.T / R.need],
    use: () => null,
  };

  const SLEEP = [['brute', 'The Heavy One'], ['stalker', 'The Patient One'], ['riot', 'The Guard'], ['runner', 'The Quick One'], ['spitter', 'The Sick One']];
  J.hunt = {
    name: 'Three are asleep', do: 'Find three sleepers and kill them', line: 'Three of them stand very still somewhere in here. Kill them before they wake the rest.', mul: 0.8,
    start(R) { R.Z = shuffle(SLEEP).slice(0, 3).map((s) => ({ ty: s[0], nm: s[1], st: 'wait' })); R.killed = 0; R.age = 0; R.Z.forEach((z, i) => { const p = R.spot(9, 20, 0.6, null, 12, R.Z.slice(0, i)); z.x = p.x; z.z = p.z; R.mk('z' + i, 'hunt', 'hp help'); }); },
    update(R, dt) {
      const g = R.g; R.age += dt; R.Z.forEach((q, i) => {
        if (q.st === 'wait') { const z = q.o = g.spawnZombie(q.ty, new V3(q.x, 0, q.z)); z.hp = z.maxHp = Math.round(z.maxHp * (q.ty === 'brute' ? 1.7 : 3)); z.set('chase'); z.root.position.y = 0; z.sleeper = true; z.face = rand(0, 6.28); q.hp = z.hp; q.st = 'sleep'; const think = z.think; z.think = function (d) { if (q.st === 'sleep') { this.anim += 0; this.stag = 0; return; } return think.call(this, d); }; q.hT = rand(0, 2); }
        const z = q.o; if (q.st === 'sleep') { q.hT -= dt; const v = R.vol(z.pos, 30); if (q.hT <= 0) { q.hT = 2.6; if (v > 0) SS.Audio.lnHum(v, g.sp(z), 1 - i * 0.12); } if (z.hp < q.hp || z.state === 'dead' || (z.dist < 7 && g.clearLine(z.pos.x, z.pos.z, g.player.pos.x, g.player.pos.z))) { q.st = 'up'; if (z.state !== 'dead') { g.message(q.nm.toUpperCase(), 'It is awake.', true); SS.Audio.scream(); z.speed = Math.max(z.speed, 2.6); for (let n = 0; n < 2; n++) R.behind(); } } }
        if (q.st === 'up' && z.state === 'dead') { q.st = 'dead'; R.killed++; g.addPoints(500, 'BACK TO SLEEP'); if (R.killed < 3) g.toast(`${3 - R.killed} LEFT`); }
        R.mark('z' + i, q.st === 'up' || (q.st === 'sleep' && R.age > 75) ? z.pos : null, 2.2, q.st === 'up' ? q.nm : undefined);
      }); if (R.killed >= 3) R.finish('SLEEP WELL', 'The hatch is open.');
    },
    text(R) { const L = R.Z.filter((q) => q.st === 'sleep'), n = L.length && Math.round(Math.min(...L.map((q) => q.o.dist))); return [`Sleepers<s>${R.killed} of 3</s>`, n ? `The nearest is <u>${n} m</u> away. Listen for the humming.` : 'It is awake. Finish it.', n ? clamp(1 - n / 45, 0.03, 1) : null]; },
    use: () => null,
  };

  J.dawn = {
    name: 'The last hour', do: 'Somebody is waiting for you. Then the sun comes up', line: 'One of them stands between you and the morning.', mul: 0.6, last: true,
    start(R) { R.sun = RM.sunrise(R.g); R.fog0 = R.g.scene.fog.color.clone(); R.fogD = new THREE.Color(0x2a170e); R.k = 0; R.T = 0; R.dawnT = -1; },
    update(R, dt) {
      const g = R.g; R.T += dt; if (!R.boss && R.T > 6) { R.boss = g.spawnZombie(g.nextBoss()); R.boss.hp = R.boss.maxHp = Math.round(R.boss.maxHp * 1.35); } const z = R.boss, hp = z ? clamp(z.hp / z.maxHp, 0, 1) : 1; if (z && z.state === 'dead' && R.dawnT < 0) { R.dawnT = 0; R.stop = true; g.message('DAWN', 'They burn.', true); SS.Audio.hourBell(6); SS.Audio.sunrise(); for (const q of g.zombies) if (q.state !== 'dead' && !q.ally) q.burnT = 9; }
      if (z && hp < 0.5 && !R.half) { R.half = 1; g.message('THE SKY IS TURNING', 'It knows. Do not let it leave.', true); SS.Audio.scream(); for (let i = 0; i < 4; i++) R.behind(); }
      const want = R.dawnT >= 0 ? 1 : (1 - hp) * 0.45; R.k = lerp(R.k, want, 1 - Math.exp(-(R.dawnT >= 0 ? 0.7 : 1.2) * dt)); R.sun.k(R.k); g.scene.fog.color.copy(R.fog0).lerp(R.fogD, R.k * 0.8); R.dim(1 + 0.5 * R.k);
      if (R.dawnT < 0) return; R.dawnT += dt; const G = g.wonder && g.wonder.glow; for (const q of g.zombies) { if (q.state === 'dead' || q.ally) continue; q.stag = 0.3; q.sunT = q.sunT === undefined ? rand(0.3, 3.4) : q.sunT - dt; if (G && q.dist < 30) G.emit(new V3(q.pos.x + rand(-0.25, 0.25), rand(0.3, 1.7), q.pos.z + rand(-0.25, 0.25)), new V3(rand(-0.2, 0.2), rand(0.7, 2), rand(-0.2, 0.2)), rand(0.3, 0.75), rand(0.12, 0.3), pick([0xff7a1c, 0xffb040, 0xff4410]), { s1: 0.02, drag: 1 }); if (q.sunT <= 0) q.damage(1e9, 'body', new V3(q.pos.x, 1.1, q.pos.z), new V3(0, 1, 0), 1, 'expire', true); }
      if ((R.bT = (R.bT || 0.6) - dt) <= 0) { R.bT = rand(0.5, 1.6); SS.Audio.bird(rand(-0.8, 0.8), rand(0.4, 1)); } if (R.dawnT > 5.2 && !g.over) R.leave();
    },
    after(R, dt) { this.update(R, dt); },
    text: (R) => (R.dawnT >= 0 ? ['Dawn', 'You can stop now.', 1] : R.boss ? ['The last one', 'The sun is waiting for it to die.', 1 - clamp(R.boss.hp / R.boss.maxHp, 0, 1)] : ['The last hour', 'Something is coming up the road.', null]), use: () => null,
  };

  // ====================================================================================================================
  // One place: the driver of the match
  // ====================================================================================================================
  RM.R.long = class extends RM.Rule {
    constructor(g) {
      super(g); this.run = data().cur; this.label = 'STOP'; const N = here(this.run); this.N = N; this.J = J[N.j]; this.i = this.run.col; this.lv = clamp(1 + this.i * 1.55 + KIND[N.k].lv, 1, 13); this.calm = 7; this.rush = 1; this.marks = {}; this.out = false; this.stop = false; this.wound = 0; this.has = 0; this.t = 0;
      this.use = { near: () => { const u = this.can(); return !!u && !u.quiet; }, prompt: () => { const u = this.can(); return u ? u.text : ''; }, act: () => { const u = this.can(); if (u) u.act(); }, late: () => { const u = this.can(); return u && u.quiet ? u : null; } };
    }
    can() { const g = this.g; if (g.over || g.isOut() || this.left_) return null; if (this.out && this.H && dist(g.player.pos, this.H) < 2.3) return { text: '<kbd>E</kbd> Go down', act: () => this.leave() }; return this.out ? null : this.J.use(this); }
    // ---------- where things go ----------
    start() {
      const g = this.g; g.wave = Math.round(this.lv); g.phase = 'wave'; g.toSpawn = 0; this.unpack();
      for (const d of g.doors) if (!d.open) { d.open = true; g.clearTile(d.c, d.r); if (g.town && g.town.openDoor) g.town.openDoor(d); } // somebody has been through here before you
      const lk = g.links; g.links = null; g.computeFlow(); this.F = Int16Array.from(g.flow); g.links = lk; g.computeFlow(); // how far everything is on foot, on this floor
      if (!this.J.last) { const p = this.spot(5, 15, 1.35), q = hatch(); this.stand(q.g, p, true); this.H = { x: p.x, z: p.z, a: 0, q, k: 0 }; if (this.J !== J.key) q.chain.visible = false; this.mk('h', 'door', 'brass'); }
      this.J.start(this); const e = this.box = this.el('way', '<b></b><p></p><div class="qb"><i></i></div>'); e.classList.add('on'); this.tB = e.querySelector('b'); this.tP = e.querySelector('p'); this.tQ = e.querySelector('.qb'); this.tI = e.querySelector('.qb i');
      const bar = document.querySelector('.hpbar'); if (bar) { const w = (this.wEl = document.createElement('u')); w.id = 'lnWound'; bar.appendChild(w); this.els.push(w); }
      this.panel();
    }
    // a free place between a and b tiles from where you came in, r metres of room round it; not within gap of what is there already, near o if given
    spot(a, b, r, o, gap, not) {
      const g = this.g, L = []; this.taken = this.taken || []; for (const f of g.floors) { const d = this.F[f.r * g.cols + f.c]; if (d >= 0) L.push({ x: f.c * S, z: f.r * S, d }); } if (!L.length) return { x: g.start.c * S, z: g.start.r * S };
      const far = L.reduce((m, q) => Math.max(m, q.d), 0), lo = Math.min(a, far * 0.35), hi = Math.max(lo + 3, Math.min(b, far)); for (let k = 0; k < 260; k++) { const q = pick(L), loose = k > 170 ? 0.5 : 1; if (q.d < lo * loose || q.d > hi / loose) continue; if (!g.canStand(q.x, q.z, r * (k > 210 ? 0.6 : 1))) continue; if (this.taken.some((t) => dist(t, q) < 2.4)) continue; if (not && not.some((t) => dist(t, q) < gap * loose)) continue; if (o && dist(o, q) < gap * 0.6 * loose) continue; const w = { x: q.x, z: q.z }; this.taken.push(w); return w; }
      const q = L.filter((e) => g.canStand(e.x, e.z, 0.35) && !this.taken.some((t) => dist(t, e) < 1.2)).sort((e, f) => Math.abs(e.d - lo) - Math.abs(f.d - lo))[0] || L[0]; this.taken.push(q); return { x: q.x, z: q.z };
    }
    stand(o, p, solid) { o.position.set(p.x, 0, p.z); this.g.scene.add(o); if (solid && o && this.J === J.fuel && !this.block) { this.block = 1; } }
    near(L) { const p = this.g.player.pos; let b = null, d = 1e9; for (const o of L) { const q = dist(o, p); if (q < d) { d = q; b = o; } } return b; }
    vol(o, far) { return clamp(1.15 - dist(o, this.g.player.pos) / far, 0, 1); }
    behind() { const g = this.g; if (g.aliveCount() < 26) g.spawnZombie(this.lv > 3 && Math.random() < 0.5 ? 'runner' : 'walker'); }
    mk(id, ic, cls) { this.marks[id] = new SS.HudMark(this.g, icon(ic, 18), cls); this.marks[id].el.style.visibility = 'hidden'; }
    mark(id, o, y, text) { const m = this.marks[id]; if (!m) return; const v = o ? '' : 'hidden'; if (m._v !== v) { m._v = v; m.el.style.visibility = v; } if (o) m.at(o.x, y, o.z, text); }
    // ---------- what you brought ----------
    unpack() {
      const g = this.g, p = g.player, B = this.run.bag; this.brought = 0; if (!B) { this.brought = g.points; return; } const ok = (w) => w && SS.WEAPONS[w.type];
      if (g.perks) { g.perks.owned = B.perks.filter((id) => SS.PERKS.some((k) => k.id === id)); g.perks.apply(); g.perks.renderHud(); }
      for (let i = 0; i < p.weapons.length; i++) p.weapons[i] = ok(B.w[i]) ? Object.assign({}, B.w[i]) : null; if (!p.weapons[0]) p.weapons[0] = p.weapons.find(Boolean) || g.makeWeapon('pistol', 0); for (let i = 1; i < p.weapons.length; i++) if (p.weapons[i] === p.weapons[0]) p.weapons[i] = null; p.cur = p.weapons[B.cur] ? B.cur : 0;
      p.armor = B.armor || 0; g.points = this.brought = B.points || 0; this.wound = clamp(B.wound || 0, 0, 0.6) * p.maxHp; p.hp = Math.max(25, p.maxHp - this.wound); if (g.thr && B.thr) for (const k in g.thr.n) if (B.thr[k] !== undefined) g.thr.n[k] = B.thr[k]; if (g.thr) g.thr.hud(); g.equipModel();
    }
    pack() { const g = this.g, p = g.player; return { w: p.weapons.map((w) => (w ? JSON.parse(JSON.stringify(w)) : null)), cur: p.cur, perks: g.perks ? g.perks.owned.slice() : [], armor: Math.round(p.armor || 0), points: g.points, wound: +(this.wound / p.maxHp).toFixed(3), thr: g.thr ? Object.assign({}, g.thr.n) : null }; }
    // ---------- the match ----------
    waves(dt) {
      const g = this.g; if (this.calm > 0) { this.calm -= dt; if (this.calm < 4.6 && !this.told) { this.told = 1; g.message(this.J.name.toUpperCase(), this.J.line, true); } return true; } // (first the name of the place, then what it wants) if (this.stop || g.over) return true; g.toSpawn = 0; g.phase = 'wave';
      const cap = Math.round(clamp(6 + this.lv * 1.15, 6, 20) * this.J.mul * (this.out ? 1.25 : 1) * SS.qual().crowd); g.spawnT -= dt; if (g.spawnT > 0 || g.aliveCount() >= cap) return true; g.spawnZombie(g.pickType(Math.round(this.lv))); g.spawnT = Math.max(0.5, 2.5 - this.lv * 0.13) * rand(0.6, 1.3) / this.rush; return true;
    }
    scale() { return this.lv; }
    num() { return this.i + 1; }
    left() { return HOURS[this.i]; }
    dial() { return (this.i + (this.out ? 1 : 0)) / STOPS; }
    where() { return `stop ${this.i + 1} of ${STOPS}`; }
    row() { return ['You got as far as', this.g.won ? 'Dawn' : `Stop ${this.i + 1}`]; }
    rows() { const T = this.total(); return [['Killed tonight', T.k], ['Headshots', T.h], ['Minutes on the road', T.t / 60]]; }
    total() { const g = this.g, s = this.run.st; return { k: s.k + g.kills, h: s.h + g.headshots, t: s.t + this.t }; }
    slow() { return this.J.slow && !this.out ? this.J.slow(this) : 1; }
    get heavy() { return !!(this.J.heavy && !this.out && this.J.heavy(this)); }
    get mid() { return !this.J.last; } // the night goes on: nobody plays the victory chord yet
    prize() { return this.J.last ? 1500 : 60 + 25 * this.i; }
    reached() { return this.i + (this.won_ ? 1 : 0); }
    // a wound does not close by itself: a part of what hits you stays until somebody bandages it
    hurt(dmg) { const p = this.g.player; this.wound = Math.min(p.maxHp * 0.6, this.wound + dmg * 0.22); return dmg; }
    get noRegen() { const p = this.g.player; return p.hp >= p.maxHp - this.wound; }
    finish(big, sub) {
      if (this.out) return; this.out = true; this.rush = 1.5; this.has = 0; const g = this.g; g.message(big, sub, true); SS.Audio.waveEnd(); g.addPoints(500 + 100 * this.i, 'DONE'); if (this.H) { this.H.q.chain.visible = false; SS.Audio.lnHatch(this.vol(this.H, 40), at3(this.H, 0.2)); }
      for (const k in this.marks) if (k !== 'h') this.mark(k, null);
    }
    leave() { // down the hatch, or into the morning
      const g = this.g, R = this.run, T = this.total(), D = data(); if (this.left_ || g.over) return; this.left_ = this.won_ = true; if (!this.J.last) SS.Audio.stairs(false, false); this.wound = Math.min(this.wound, Math.max(0, g.player.maxHp - g.player.hp));
      R.bag = this.pack(); R.done = true; R.camp = true; R.found = this.N.g.k === 'none' && this.N.k !== 'dark' ? null : this.N.g; R.st = T; D.best = Math.max(D.best, this.i + 1);
      if (this.J.last) { D.cur = null; D.w++; g.winMatch('YOU LIVED', 'The road ends here. The sun is up.'); } else { g.winMatch(HOURS[this.i + 1].toUpperCase(), 'On to the next one.'); g.quit = true; g.endT = 2.3; const b = document.getElementById('blackout'); if (b) { this.fadeB = b; } }
      SS.Save.save();
    }
    end() { const D = data(); if (this.g.quit || this.left_) return false; D.best = Math.max(D.best, this.i); D.cur = null; SS.Save.save(); return false; } // (leaving is not dying: the night waits for you at the same door)
    endText() { return this.g.quit ? ['THE NIGHT WAITS', 'You can go on from here whenever you like.'] : ['THE NIGHT IS LONGER', `You got as far as ${HOURS[this.i] === 'dawn' ? 'the last hour' : HOURS[this.i]}.`]; }
    // the road goes on: no list of the dead, the map instead (js/main.js endMatch)
    result() { return this.g.over && (this.left_ && !this.J.last || this.g.quit) ? { road: true } : null; }
    update(dt) {
      const g = this.g, p = g.player; if (this.fadeB) this.fadeB.style.opacity = clamp((g.endT - 2.5) / 1.4, 0, 1).toFixed(3); if (!g.over) this.t += dt; if (p.hp > p.maxHp - this.wound + 0.5) this.wound = Math.max(0, p.maxHp - p.hp); // a medkit closes them
      if (!g.over && this.calm <= 0) { if (!this.out) this.J.update(this, dt); else if (this.J.after) this.J.after(this, dt); } else if (this.J === J.dark || this.J.last && g.over) { if (this.J.shade) this.J.shade(this, this.dk); } else if (this.J === J.carry) for (const P of this.P) if (P.st === 'lie') this.J.lie(P, g.clock);
      if (this.out && this.J === J.carry) for (const P of this.P) { P.t += dt; if (P.st === 'out') { if (P.t < 2) P.h.root.position.y = -ease(clamp(P.t / 1.6, 0, 1)) * 2.2; else P.h.root.visible = false; } }
      const H = this.H; if (H) { const open = this.out || (this.J === J.carry && this.t > 1); H.k = lerp(H.k, open ? 1 : 0, 1 - Math.exp(-3.4 * dt)); H.q.L[0].rotation.z = 1.9 * ease(H.k); H.q.L[1].rotation.z = -1.9 * ease(H.k); const v = H.k * (0.9 + 0.1 * Math.sin(g.clock * 5)); H.q.shaft.material.opacity = 0.34 * v; H.q.glow.material.opacity = 0.95 * v; const show = this.out || (this.J === J.key && this.has && !(this.lockT > 0)) || (this.J === J.carry && this.has); this.mark('h', show && !this.left_ ? H : null, 0.9); }
      const w = Math.round((this.wound / p.maxHp) * 100); if (this.wEl && w !== this._w) { this._w = w; this.wEl.style.width = w + '%'; } this.panel();
    }
    panel() {
      const s = this.left_ ? null : this.out && !this.J.last ? ['The hatch is open', 'Leave when you are ready. <em>More are coming.</em>', null] : this.J.text(this); if (this.box && !s !== this._off) { this._off = !s; this.box.classList.toggle('on', !!s); } if (!s) return; if (s[0] !== this._b) this.tB.innerHTML = this._b = s[0]; if (s[1] !== this._p) this.tP.innerHTML = this._p = s[1];
      const q = s[2] === null ? -1 : Math.round(clamp(s[2], 0, 1) * 100); if (q !== this._q) { this._q = q; this.tQ.style.display = q < 0 ? 'none' : ''; this.tI.style.width = Math.max(0, q) + '%'; }
    }
    dispose() { super.dispose(); for (const k in this.marks) this.marks[k].remove(); if (this.fadeB) this.fadeB.style.opacity = 0; }
  };

  // ====================================================================================================================
  // The page: the map on the table
  // ====================================================================================================================
  const mapOf = (id) => SS.MAPS.find((m) => m.id === id), name = (n, near) => (n.k === 'dark' && !near ? 'Somewhere' : mapOf(n.map).name);
  let sel = null;
  const W = 1180, HH = 430, px = (c, n) => 92 + c * 166 + n.wx * 13, py = (r, len, n) => HH / 2 + (r - (len - 1) / 2) * (len > 2 ? 128 : 150) + n.wy * 16;
  function chart(R) {
    const nc = nextCol(R), W2 = ways(R), seed = (a, b) => Math.sin(a * 12.9898 + b * 78.233) * 43758.5453 % 1, P = (c, r) => [px(c, R.cols[c][r]), py(r, R.cols[c].length, R.cols[c][r])]; let roads = '', nodes = '';
    const been = (c, r) => R.path && R.path[c] === r;
    R.cols.forEach((L, c) => L.forEach((n, r) => { const [x, y] = P(c, r); for (const t of n.to) { const [X, Y] = P(c + 1, t), a = seed(c + 1, r * 3 + t) * 22, b = seed(r + 2, c * 5 + t) * 18, walked = been(c, r) && been(c + 1, t), can = R.done && c === R.col && r === R.row; roads += `<path class="${walked ? 'w' : can ? 'c' : ''}" d="M${x.toFixed(0)},${y.toFixed(0)} C${(x + 48).toFixed(0)},${(y + a).toFixed(0)} ${(X - 48).toFixed(0)},${(Y + b).toFixed(0)} ${X.toFixed(0)},${Y.toFixed(0)}"/>`; } }));
    R.cols.forEach((L, c) => L.forEach((n, r) => {
      const [x, y] = P(c, r), can = c === nc && W2.includes(r), was = been(c, r) && (R.done || c < R.col), gone = c < nc && !was, unk = n.k === 'dark' && !was; const cls = `ln-n ${n.k}${can ? ' can' : ''}${was ? ' was' : ''}${gone || (c === nc && !can) ? ' gone' : ''}${sel && sel[0] === c && sel[1] === r ? ' sel' : ''}`;
      const wob = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * PI * 2, q = 25 + seed(i + c, r + 7) * 2.6; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join('') + 'Z';
      nodes += `<g class="${cls}" ${was || gone ? '' : `data-n="${c},${r}" tabindex="0" role="button" aria-label="${esc(name(n))}"`}><circle class="hit" cx="${x}" cy="${y}" r="44"/><path class="ring" d="${wob}"/><g transform="translate(${x - 13},${y - 13}) scale(1.08)" class="ic">${unk ? I.unk : I[n.j]}</g>${was ? `<path class="x" d="M${x - 18},${y - 16}L${x + 17},${y + 18}M${x + 18},${y - 17}L${x - 17},${y + 16}"/>` : ''}<text x="${x}" y="${y + 45}">${esc(name(n, was))}</text></g>`;
    }));
    const hrs = HOURS.map((h, c) => `<text class="hr${c === nc ? ' on' : ''}" x="${92 + c * 166}" y="24">${h}</text>`).join('');
    return `<svg class="ln-map" viewBox="0 0 ${W} ${HH}" preserveAspectRatio="xMidYMid meet">${hrs}<g class="roads">${roads}</g>${nodes}</svg>`;
  }
  const slotFor = (R, G) => { const w = R.bag.w, same = w.findIndex((q) => q && q.type === G.type); if (same >= 0) return same; const free = w.indexOf(null); if (free >= 0) return free; let b = 0, bv = 1e9; w.forEach((q, i) => { const d = SS.WEAPONS[q.type], v = q.forged ? 99 : d.wonder ? 50 : q.type === 'pistol' ? -1 : SS.RARITY[q.rar || 0].mult; if (v < bv) { bv = v; b = i; } }); return b; };
  const fill = (w) => { const d = SS.wdef(w); w.mag = d.mag; w.reserve = w.max; };
  function take(R) { // what you found goes into the bag
    const G = R.found, B = R.bag; R.found = null; if (G.k === 'gun') { const i = slotFor(R, G), d = SS.WEAPONS[G.type], old = B.w[i], max = Math.round(d.reserve * (1 + 0.3 * (SS.Save.data.upg.ammo || 0))); if (old && old.type === G.type) { old.rar = Math.max(old.rar || 0, G.rar); fill(old); } else B.w[i] = { type: G.type, rar: G.rar, mag: d.mag, reserve: max, max }; B.cur = i; }
    else if (G.k === 'perk') { if (!B.perks.includes(G.id) && B.perks.length < SS.PERK_MAX) { B.perks.push(G.id); if (G.id === 'third' && B.w.length < 3) B.w.push(null); } else B.points += 1500; } else if (G.k === 'ammo') B.w.forEach((w) => w && fill(w)); else if (G.k === 'heal') B.wound = Math.max(0, B.wound - 0.3); else if (G.k === 'points') B.points += G.n;
  }
  const CAMP = {
    rest: ['Sit down', (R) => (R.bag.wound > 0.02 ? 'Bandage everything. Your wounds close.' : 'You are not hurt. A vest for the road instead.'), (R) => { if (R.bag.wound > 0.02) R.bag.wound = 0; else R.bag.armor = Math.min(100, (R.bag.armor || 0) + 60); }],
    gun: ['Clean the gun', (R) => { const w = R.bag.w[R.bag.cur]; return (w.rar || 0) >= 4 ? 'It cannot get any better. Fill it instead.' : `${SS.WEAPONS[w.type].name} hits harder: ×${SS.RARITY[(w.rar || 0) + 1].mult}.`; }, (R) => { const w = R.bag.w[R.bag.cur]; if ((w.rar || 0) < 4) w.rar = (w.rar || 0) + 1; fill(w); }],
    look: ['Look around', () => 'Ammunition for everything you carry, and 800 points.', (R) => { R.bag.w.forEach((w) => w && fill(w)); R.bag.points += 800; }],
  };
  function render(body, api) {
    const D = data(), R = D.cur, room = SS.Net && SS.Net.active, again = () => { const y = body.scrollTop; render(body, api); body.scrollTop = y; }, click = (q, f) => body.querySelectorAll(q).forEach((b) => b.addEventListener('click', (e) => f(b, e)));
    if (!R) {
      body.innerHTML = `<div class="ln"><div class="ln-art"><i></i></div><div class="ln-start"><p class="ln-lead">It is dusk, and you are on foot. Seven places lie between you and the morning, and every one of them wants something from you.</p>
        <ul><li>After each place you <b>choose the next road</b> on the map.</li><li>What you carry <b>comes with you</b>. So do your <b>wounds</b>: they only close with bandages.</li><li>Die, and the night starts over. Stop between two places, and it waits for you.</li></ul>
        <div class="ln-go"><button class="btn go" data-new ${room ? 'disabled' : ''} data-snd="uiGo">Set out</button><p>${room ? 'You go alone. Leave your room first.' : D.n ? `Nights: <b>${D.n}</b>. ${D.w ? `Mornings: <b>${D.w}</b>.` : `Furthest: <b>stop ${Math.min(STOPS, D.best + (D.best < STOPS ? 1 : 0))}</b>.`}` : 'About half an hour, if you live.'}</p></div></div></div>`;
      click('[data-new]', () => { D.cur = draw(); D.n++; sel = null; SS.Save.save(); again(); }); return;
    }
    const nc = nextCol(R), W2 = ways(R); if (!sel || sel[0] < nc || (sel[0] === nc && !W2.includes(sel[1]))) sel = [nc, W2[0]]; const n = R.cols[sel[0]][sel[1]], can = sel[0] === nc && W2.includes(sel[1]), unk = n.k === 'dark', K = KIND[n.k], jb = J[n.j], B = R.bag;
    const wn = (w) => (w.forged ? SS.forgedName(w.type) : SS.wname(w.type, w.rar)), css = (c) => '#' + new THREE.Color(c).getHexString();
    const bag = B ? `<div class="ln-bag"><h4>You carry</h4><ul>${B.w.filter(Boolean).map((w) => `<li style="color:${css(SS.wcolor(w.type, w.rar, w.forged))}">${esc(wn(w))}</li>`).join('')}</ul><p>${fmt(B.points)} points${B.armor > 0 ? ', a vest' : ''}${B.wound > 0.02 ? `, <em>${Math.round(B.wound * 100)}% wounded</em>` : ', not hurt'}</p>${B.perks.length ? `<div class="ln-pk">${B.perks.map((id) => `<img src="${SS.perkIcon(id)}" alt="" title="${esc((SS.PERKS.find((k) => k.id === id) || {}).name)}">`).join('')}</div>` : ''}</div>` : '<div class="ln-bag"><h4>You carry</h4><p>What you had on you when it got dark.</p></div>';
    let mid = ''; if (R.found) { const G = R.found; let x = ''; if (G.k === 'gun') { const i = slotFor(R, G), o = B.w[i]; x = o ? (o.type === G.type ? 'You already have one. This makes it better.' : `It takes the place of your ${esc(wn(o))}.`) : 'You have a hand free for it.'; } else if (G.k === 'perk') { const p = SS.PERKS.find((k) => k.id === G.id); x = B.perks.includes(G.id) ? 'You already had one of these. 1,500 points instead.' : esc(p.desc); } else x = { ammo: 'Every gun you carry is full.', heal: 'Closes some of your wounds.', points: 'In a tin box.', none: 'Somebody was here before you.' }[G.k]; mid = `<div class="ln-found"><h4>You found</h4><b>${esc(giftText(G))}</b><p>${x}</p><div>${G.k === 'none' ? '<button class="btn" data-take>Move on</button>' : `<button class="btn go" data-take>Take it</button>${G.k === 'gun' ? '<button class="btn" data-drop>Leave it</button>' : ''}`}</div></div>`; }
    else if (R.camp && B) mid = `<div class="ln-camp"><h4>One quiet minute. Do one thing.</h4><div>${Object.keys(CAMP).map((k) => `<button data-camp="${k}"><b>${CAMP[k][0]}</b><span>${esc(CAMP[k][1](R))}</span></button>`).join('')}</div></div>`;
    const ready = can && !R.found && !R.camp;
    body.innerHTML = `<div class="ln"><div class="ln-paper">${chart(R)}</div><div class="ln-low"><section class="ln-det" style="--p:url(img/maps/${unk ? 'none' : n.map}-s.webp)"><i class="${unk ? 'no' : ''}"></i><div><small>${HOURS[sel[0]]}</small><h3>${esc(name(n))}</h3><p class="ln-job">${icon(unk ? 'unk' : n.j, 22)}<b>${unk ? 'No one can say' : esc(jb.name)}</b><span>${unk ? 'You will see when you get there.' : esc(jb.do)}</span></p><p class="ln-kind ${n.k}"><b>${jb.last ? 'The end of the road' : K.name}</b><span>${jb.last ? 'Nobody has written down what waits here.' : K.line}</span></p>${jb.last ? '' : `<p class="ln-gift"><b>${unk ? 'Unknown' : esc(giftText(n.g))}</b><span>${unk ? 'Could be the best thing tonight. Could be nothing.' : 'at the end of it'}</span></p>`}</div></section>
      <section class="ln-side">${mid || bag}${mid ? '' : `<div class="ln-go"><button class="btn go" data-go ${ready && !room ? '' : 'disabled'} data-snd="uiGo">${R.done ? 'Take this road' : 'Go back in'}</button><p>${room ? 'You go alone. Leave your room first.' : can ? '' : 'Not from here. Pick one of the marked places.'}</p></div>`}<button class="ln-end" data-end>${endAsk ? 'Really give up this night?' : 'Give up this night'}</button></section></div></div>`;
    const choose = (b) => { const [c, r] = b.dataset.n.split(',').map(Number); sel = [c, r]; endAsk = false; SS.Audio.uiPick && SS.Audio.uiPick(); again(); }; click('[data-n]', choose); body.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(b); } }));
    click('[data-take]', () => { take(R); SS.Save.save(); SS.Audio.pickup(); again(); }); click('[data-drop]', () => { R.found = null; SS.Save.save(); again(); }); click('[data-camp]', (b) => { CAMP[b.dataset.camp][2](R); R.camp = false; SS.Save.save(); SS.Audio.pickup(); again(); });
    click('[data-go]', () => { if (!ready || room) return; R.path = R.path || []; R.path[sel[0]] = sel[1]; R.col = sel[0]; R.row = sel[1]; R.done = false; endAsk = false; SS.Save.save(); api.play(n.map); }); click('[data-end]', () => { if (!endAsk) { endAsk = true; setTimeout(() => { endAsk = false; }, 4000); again(); return; } endAsk = false; D.best = Math.max(D.best, cleared(R)); D.cur = null; sel = null; SS.Save.save(); again(); });
  }
  let endAsk = false;
  SS.LongNight = { mode, render, draw, J, KIND, STOPS, state: data, line() { const R = data().cur; return R && R.col >= 0 ? `Stop ${R.col + 1} of ${STOPS}, ${HOURS[R.col]}` : ''; }, tag() { const D = data(), R = D.cur; return R ? `stop ${Math.min(STOPS, nextCol(R) + 1)} of ${STOPS}` : D.w ? `${D.w} ${D.w === 1 ? 'morning' : 'mornings'}` : 'alone, till dawn'; } };

  // ====================================================================================================================
  // Sounds
  // ====================================================================================================================
  const A = (f) => function (v, ...a) { if (!this.ctx || !(v > 0.01)) return; f.call(this, v, ...a); };
  Object.assign(SS.Audio, {
    lnPutt: A(function (v, pos, low) { const o = this.bus(pos, 0.2); this.thump(0, 0.5 * v, o, low ? rand(48, 74) : rand(62, 70)); this.burst(0, 0.05, 0.22 * v, o, { color: 'pink', type: 'lowpass', f0: 700, f1: 240, q: 0.8, atk: 0.002 }); }),
    lnCough: A(function (v, pos) { const o = this.bus(pos, 0.3); [0, 0.16, 0.3, 0.52].forEach((t, i) => { this.thump(t, (0.7 - i * 0.12) * v, o, 74 - i * 6); this.burst(t, 0.12, 0.3 * v, o, { color: 'pink', type: 'lowpass', f0: 900, f1: 200, q: 0.8, atk: 0.004 }); }); }),
    lnPour() { if (!this.ctx) return; const o = this.bus(0, 0.2); for (let i = 0; i < 9; i++) { this.sub(i * 0.09, rand(180, 260), rand(320, 460), 0.07, 0.16, o); this.burst(i * 0.09, 0.09, 0.09, o, { color: 'pink', type: 'bandpass', f0: rand(700, 1300), f1: 900, q: 1.4, atk: 0.01 }); } this.clack(0.9, 0.4, o, 1500); },
    lnRustle() { if (!this.ctx) return; const o = this.bus(0, 0.15); for (let i = 0; i < 5; i++) this.burst(i * 0.08 + rand(0, 0.03), 0.1, 0.16, o, { color: 'pink', type: 'bandpass', f0: rand(1500, 3200), f1: 900, q: 0.7, atk: 0.02 }); this.clink(0.3, 0.1, o, 3300, 0.12, [1, 2.4]); },
    lnGrind: A(function (v, pos) { const o = this.bus(pos, 0.5); this.creak(0, 0.5 * v, o); this.burst(0, 0.5, 0.2 * v, o, { color: 'pink', type: 'bandpass', f0: 420, f1: 260, q: 3, atk: 0.08 }); this.clack(0.44, 0.5 * v, o, 900); }),
    lnHatch: A(function (v, pos) { const o = this.bus(pos, 0.7); this.creak(0, 0.5 * v, o); this.thump(0.55, 1.0 * v, o, 82); this.thump(0.72, 0.8 * v, o, 70); this.clink(0.56, 0.3 * v, o, 420, 1.2, [1, 2.3, 3.7]); }),
    lnHum: A(function (v, pos, k) { const o = this.bus(pos, 0.7); [[196, 0], [233, 0.62], [208, 1.24]].forEach(([f, t]) => this.vox(t, 0.7, 0.13 * v, o, { f0: f * k, f1: f * k * 0.98, form: [[300, 870, 2240], [320, 900, 2300]], rough: 0.1, breath: 0.25, drive: 1.5, bright: 2400 })); }),
  });
})(window.SS);
