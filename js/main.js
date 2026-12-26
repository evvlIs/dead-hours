// DEAD HOURS — lobby (deploy, wardrobe, perks), input, main loop
(function (SS) {
  const $ = (id) => document.getElementById(id);
  const sv = () => SS.Save.data;
  const rand = SS.rand;
  SS.Save.load(); if (SS.Prestige) SS.Prestige.catchUp();

  const canvas = $('c'), sv0 = SS.Save.data.settings;
  if (sv0.shadowsAuto && sv0.again !== 1) { sv0.shadows = true; sv0.shadowsAuto = false; } sv0.again = 1; // the game once took this player's shadows away because it was too slow: it is a good deal faster now, so they get another chance
  // Resolution and shadows come from Settings (phones default to the Low preset)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: SS.mobile || sv0.quality !== 'low', powerPreference: 'high-performance' });
  if (!SS.Save.known && !SS.mobile) { // the first time here: a small graphics chip starts on Medium, no graphics card at all on Low (Settings can change it)
    let n = ''; try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) { /* it will not say */ }
    const q = /SwiftShader|llvmpipe|Basic Render|Software/i.test(n) ? 'low' : /Intel(?!.*Arc)|Mali|Adreno|PowerVR|Vega (3|6|7|8|9|10|11)\b|Radeon\(TM\) (Graphics|R\d)|GeForce (GT|MX|[6-9]\d\dM)\b/i.test(n) || (navigator.hardwareConcurrency || 8) <= 2 ? 'medium' : '';
    if (q) Object.assign(sv0, { quality: q, res: SS.QUALITY[q].res, shadows: SS.QUALITY[q].shadows }, q === 'low' ? { blur: 'off' } : null);
  }
  SS.renderer = renderer; // (js/pets.js takes portraits with it)
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (SS.turboSort) SS.turboSort(renderer); // (js/turbo.js)
  const post = new SS.Post(renderer); // anti-aliasing and camera motion blur
  // ---- When something breaks ----
  // A frame that throws is reported once on screen (a screenshot of that line says exactly what broke) and the next frame runs anyway
  const oopsSeen = new Set();
  function oops(e) {
    const msg = String((e && e.message) || e).slice(0, 160); if (oopsSeen.has(msg) || oopsSeen.size > 20) return; oopsSeen.add(msg);
    console.error('[Dead Hours] a frame went wrong:', e);
    const at = (String((e && e.stack) || '').match(/\/(js\/[\w-]+\.js)[^:\s]*:(\d+)/) || []).slice(1).join(':'), el = $('oops'); if (!el) return;
    el.textContent = 'Something broke: ' + msg + (at ? '  (' + at + ')' : ''); el.classList.add('on');
    clearTimeout(oops.t); oops.t = setTimeout(() => el.classList.remove('on'), 15000);
  }
  // The graphics card can drop the game (a driver reset, the PC waking from sleep, too much else on the GPU) and the picture
  // goes black. Chrome usually hands it back and three.js rebuilds everything; if it stays gone the page reloads: in the menu
  // by itself after a few seconds, in a match when you click (your progress is saved either way)
  let lostAt = 0;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lostAt = performance.now() || 1; $('gpuLost').classList.add('on'); if (document.pointerLockElement) document.exitPointerLock(); });
  canvas.addEventListener('webglcontextrestored', () => { lostAt = 0; $('gpuLost').classList.remove('on'); applySettings(); post.reset(); });
  function gpuWatch(now) { if (mode !== 'game' && now - lostAt > 6000) { lostAt = 0; SS.Save.save(); location.reload(); } }
  $('gpuReload').addEventListener('click', () => { SS.Save.save(); location.reload(); });
  const BLUR = { off: 0, low: 0.5, high: 1 };
  // Draw one game frame: world (through motion blur), then the first-person arms + gun on top
  function renderGame(g, dt) {
    post.render(g.scene, g.camera, BLUR[SS.settings().blur] || 0, dt);
    if (SS.ODD && SS.ODD.wantSnap) SS.ODD.snap(renderer, g); // Say Cheese takes its picture off the screen (js/oddguns.js)
    if (g.fp && !g.deathCam && !g.spec && !(g.quest && g.quest.cam)) { // (no arms during the death slideshow or while watching a teammate)
      renderer.autoClear = false; renderer.clearDepth();
      renderer.render(g.vmScene, g.vmCam);
      renderer.autoClear = true;
    }
  }

  let mode = 'menu', game = null;
  // Mouse look needs the pointer locked to the game. Browsers only allow that during a click and can still refuse (Chrome does
  // for a second after Esc). A refusal just means the next click asks again; after two refusals in a row the game also plays
  // with a free cursor (look by moving the mouse, click to shoot) and keeps asking on every click.
  let lockFails = 0, lockReq = 0, lockSeen = 0;
  const locked = () => document.pointerLockElement === canvas;
  const freeMouse = () => SS.Touch.enabled || !canvas.requestPointerLock || lockFails >= 2;
  function lockPointer() {
    if (SS.Touch.enabled || !canvas.requestPointerLock || locked()) return;
    const id = ++lockReq;
    try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => lockRefused(id)); } // (Firefox returns nothing and only fires the event)
    catch (e) { lockRefused(id); }
  }
  function lockRefused(id = lockReq) {
    if (id <= lockSeen) return; // one refusal can arrive twice (the event and the promise)
    lockSeen = id; lockFails++;
    if (mode === 'game' && game && !game.over && !SS.Touch.enabled) setPaused(!freeMouse());
  }

  // Film grain overlay
  (function () {
    const c = SS.canvas(160, 160, (x, w, h) => {
      const id = x.createImageData(w, h);
      for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 28; }
      x.putImageData(id, 0, 0);
    });
    $('grain').style.backgroundImage = `url(${c.toDataURL()})`;
  })();

  // ================= Lobby: you and whoever is left, and behind you the place you chose in Options (js/backdrops.js) =================
  const menu = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 80), t: 0, sets: {}, heads: [] };
  // seven lights, always the same seven: a backdrop only moves them, colours them and says how strong they are
  menu.lights = (() => {
    const sc = menu.scene, spot = () => { const l = new THREE.SpotLight(0xffffff, 0, 12, 0.6, 0.8, 1); sc.add(l, l.target); return l; }, point = () => { const l = new THREE.PointLight(0xffffff, 0, 5, 2); sc.add(l); return l; }, L = { hemi: new THREE.HemisphereLight(0xffffff, 0x000000, 0) }; sc.add(L.hemi);
    L.moon = spot(); L.warm = point(); L.spot = spot(); L.front = spot(); L.rim = spot(); L.red = point(); sc.background = new THREE.Color(0x030204); sc.fog = new THREE.FogExp2(0x07050a, 0.075); menu.sky = sc.background;
    L.spot.castShadow = SS.settings().shadows; L.spot.shadow.mapSize.setScalar(SS.qual().shadowSize); L.spot.shadow.bias = -0.002; menu.spot = L.spot; menu.red = L.red; return L;
  })();
  function setBackdrop(id) {
    id = SS.Backdrops.clean(id); if (menu.setId === id && menu.set && !menu.set.stale) return; let s = menu.sets[id];
    if (!s || s.stale) { try { if (s) menu.scene.remove(s.root); s = menu.sets[id] = SS.Backdrops.make(id); } catch (e) { console.error(e); if (id !== 'chapel') setBackdrop('chapel'); return; } }
    if (menu.set) menu.scene.remove(menu.set.root); menu.set = s; menu.setId = id; menu.scene.add(s.root); const face = () => { if (menu.set !== s) return; menu.sky.setHex(s.fog[0]); menu.scene.background = s.bg || menu.sky; }; s.ready = face; face(); menu.scene.fog.color.setHex(s.fog[0]); menu.scene.fog.density = s.fog[1];
    for (const k in menu.lights) { const l = menu.lights[k], q = s.light[k]; l.intensity = q ? q.i : 0; if (!q) continue; l.color.setHex(q.c); if (q.g !== undefined) l.groundColor.setHex(q.g); if (q.p) l.position.set(...q.p); if (q.t && l.target) l.target.position.set(...q.t); if (q.d) l.distance = q.d; if (q.a) l.angle = q.a; if (q.n !== undefined) l.penumbra = q.n; if (q.k !== undefined) l.decay = q.k; }
  }
  SS.setBackdrop = setBackdrop;
  // the ruined chapel at the dead of night
  SS.Backdrops.add('chapel', function buildChapel() {
    const sc = new THREE.Group(), anim = [], D = SS.makeDecals(), M = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; sc.add(o); return o; };
    // worn flagstones, every slab its own grey, moss and old blood in the joints
    const flag = SS.tex(512, 512, (x, s) => {
      x.fillStyle = '#121014'; x.fillRect(0, 0, s, s);
      for (let r = 0, y = 0; y < s; r++, y += 64) for (let c = -(r % 2) * 48, xx = c; xx < s; xx += 96) {
        const v = 34 + Math.floor(rand(-8, 10)); x.fillStyle = `rgb(${v},${v - 2},${v + 2})`; x.fillRect(xx + 2, y + 2, 92, 60);
        for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '120,110,100'},${rand(0.04, 0.12)})`; x.fillRect(xx + rand(2, 90), y + rand(2, 58), rand(2, 10), rand(1, 4)); }
        if (Math.random() < 0.25) { x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(xx + rand(4, 90), y + 2); x.lineTo(xx + rand(4, 90), y + 62); x.stroke(); }
      }
    }); flag.wrapS = flag.wrapT = THREE.RepeatWrapping; flag.repeat.set(6, 6);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), SS.std(0xffffff, flag, 0.75)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
    const ashlar = SS.tex(256, 256, (x, s) => {
      x.fillStyle = '#0e0c10'; x.fillRect(0, 0, s, s);
      for (let r = 0, y = 0; y < s; r++, y += 32) for (let xx = -(r % 2) * 40; xx < s; xx += 80) { const v = 30 + Math.floor(rand(-7, 8)); x.fillStyle = `rgb(${v},${v - 3},${v})`; x.fillRect(xx + 2, y + 2, 76, 28); }
      for (let k = 0; k < 40; k++) { const g = x.createLinearGradient(0, 0, 0, s); const px = rand(0, s); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(px, rand(0, s / 2), rand(2, 6), s); }
    }); ashlar.wrapS = ashlar.wrapT = THREE.RepeatWrapping;
    const stone = SS.std(0xffffff, ashlar, 0.92), stoneDark = SS.std(0x6a6470, ashlar, 0.95);
    const wt = ashlar.clone(); wt.needsUpdate = true; wt.repeat.set(7, 3);
    M(new THREE.PlaneGeometry(20, 7), SS.std(0xffffff, wt, 0.92), 0, 3.5, -4.6);
    // the rose window: tracery black against cold moonlit glass
    const rose = SS.tex(512, 512, (x, s) => {
      const c = s / 2; x.clearRect(0, 0, s, s);
      const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, '#d8c4ff'); g.addColorStop(0.35, '#6a3aa8'); g.addColorStop(0.7, '#8a1020'); g.addColorStop(1, '#2a0610');
      x.fillStyle = g; x.beginPath(); x.arc(c, c, c - 6, 0, 7); x.fill();
      x.strokeStyle = '#050307'; x.lineCap = 'round';
      x.lineWidth = 16; x.beginPath(); x.arc(c, c, c - 12, 0, 7); x.stroke();
      x.lineWidth = 10; x.beginPath(); x.arc(c, c, c * 0.32, 0, 7); x.stroke(); x.beginPath(); x.arc(c, c, c * 0.1, 0, 7); x.stroke();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; x.lineWidth = 9; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.1, c + Math.sin(a) * c * 0.1); x.lineTo(c + Math.cos(a) * (c - 12), c + Math.sin(a) * (c - 12)); x.stroke();
        const b = a + Math.PI / 12; x.lineWidth = 7; x.beginPath(); x.arc(c + Math.cos(b) * c * 0.66, c + Math.sin(b) * c * 0.66, c * 0.15, 0, 7); x.stroke(); }
      for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(0,0,0,${rand(0.1, 0.5)})`; x.fillRect(rand(0, s), rand(0, s), rand(1, 5), rand(1, 5)); }
      x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.arc(c, c, c - 4, 0, 7); x.fill();
    });
    const roseM = new THREE.MeshBasicMaterial({ map: rose, transparent: true, fog: false });
    M(new THREE.CircleGeometry(1.5, 48), roseM, 0.2, 4.1, -4.55).castShadow = false;
    M(new THREE.TorusGeometry(1.55, 0.12, 8, 48), stoneDark, 0.2, 4.1, -4.52);
    // shafts of coloured light falling through it, slowly breathing
    const shaftTex = SS.tex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); const e = x.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.5, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = e; x.fillRect(0, 0, w, h); });
    [[0x8a6aff, -0.5, 0.14], [0xff2a3a, 0.5, 0.1], [0xc8b8ff, 0, 0.18]].forEach(([col, dx, op], i) => {
      const m = new THREE.MeshBasicMaterial({ map: shaftTex, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const sh = M(new THREE.PlaneGeometry(1.1, 6.4).translate(0, -3.2, 0), m, 0.2 + dx, 4.1, -4.4, -0.62, dx * 0.3, -dx * 0.35); sh.castShadow = false;
      anim.push((t) => { m.opacity = op * (0.7 + Math.sin(t * 0.6 + i * 2) * 0.3); });
    });
    // pillars down both sides, cracked, with chains hanging between them
    for (const [x, z] of [[-2.9, -0.6], [-2.9, -3.2], [3.1, -3.2], [3.4, 0.4]]) {
      M(new THREE.CylinderGeometry(0.32, 0.36, 6.4, 14), stone, x, 3.2, z);
      M(new THREE.BoxGeometry(0.9, 0.3, 0.9), stoneDark, x, 0.15, z); M(new THREE.BoxGeometry(0.86, 0.22, 0.86), stoneDark, x, 5.6, z);
    }
    // the ritual circle under you: a ring of runes scratched and painted into the stone, glowing faintly
    const runes = SS.tex(512, 512, (x, s) => {
      const c = s / 2; x.clearRect(0, 0, s, s); x.strokeStyle = '#ff2a1a'; x.fillStyle = '#ff2a1a'; x.lineCap = 'round';
      x.lineWidth = 6; x.beginPath(); x.arc(c, c, c * 0.94, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(c, c, c * 0.8, 0, 7); x.stroke(); x.beginPath(); x.arc(c, c, c * 0.42, 0, 7); x.stroke();
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; x.save(); x.translate(c + Math.cos(a) * c * 0.87, c + Math.sin(a) * c * 0.87); x.rotate(a + Math.PI / 2); x.lineWidth = 3; x.beginPath();
        for (let k = 0; k < 3; k++) { const p = Math.floor(rand(0, 4)); if (p === 0) { x.moveTo(-8, -10); x.lineTo(-8, 10); } else if (p === 1) { x.moveTo(-8, -10); x.lineTo(8, 0); x.lineTo(-8, 10); } else if (p === 2) { x.moveTo(8, -10); x.lineTo(-4, 0); x.lineTo(8, 10); } else { x.moveTo(-8, 0); x.lineTo(8, 0); } }
        x.stroke(); x.restore(); }
      x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 7; i++) { const a = (i * 3 / 7) * Math.PI * 2 - Math.PI / 2; x[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * c * 0.8, c + Math.sin(a) * c * 0.8); } x.stroke();
      x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 600; k++) { x.fillStyle = `rgba(0,0,0,${rand(0.3, 1)})`; x.fillRect(rand(0, s), rand(0, s), rand(2, 10), rand(1, 4)); }
    });
    const circM = new THREE.MeshBasicMaterial({ map: runes, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 });
    const circ = M(new THREE.PlaneGeometry(2.8, 2.8), circM, 0.1, 0.012, 0.1, -Math.PI / 2); circ.castShadow = false;
    anim.push((t) => { circM.opacity = 0.42 + Math.sin(t * 1.3) * 0.12 + (titleUp ? 0 : 0.08); circ.rotation.z = t * 0.03; });
    const decal = (key, x, y, z, w, h, rx, rz = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: D[key], transparent: true, depthWrite: false, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.scale.set(w, h, 1); m.receiveShadow = true; sc.add(m);
    };
    decal('write2', -2.4, 1.6, -4.58, 2.4, 0.9, 0); decal('drip', 2.4, 2.3, -4.58, 1, 1.2, 0); decal('hand', 1.6, 1.2, -4.58, 0.5, 0.5, 0);
    decal('pool', -1.9, 0.014, -0.7, 2.2, 1.8, -Math.PI / 2); decal('smear', -0.9, 0.015, -0.3, 2.2, 0.5, -Math.PI / 2, 0.7);

    // candles everywhere: on the floor round the circle, on the altar, in iron stands
    const wax = SS.std(0xe6dac0, null, 0.55), iron = SS.std(0x16141a, null, 0.45, { metalness: 0.7 });
    const candle = (x, z, h, y0 = 0) => { M(new THREE.CylinderGeometry(0.035, 0.04, h, 10), wax, x, y0 + h / 2, z); SS.flame(sc, x, y0 + h, z, 2.2); };
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3; if (Math.cos(a) > 0.55 && Math.abs(Math.sin(a)) < 0.6) continue; candle(0.1 + Math.sin(a) * 1.55, 0.1 + Math.cos(a) * 1.55, rand(0.12, 0.32)); }
    for (const [x, z] of [[-1.35, 1.5], [1.75, 1.3]]) { M(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), iron, x, 0.6, z); M(new THREE.CylinderGeometry(0.16, 0.05, 0.06, 10), iron, x, 1.2, z); for (let k = 0; k < 3; k++) candle(x + Math.sin(k * 2.1) * 0.08, z + Math.cos(k * 2.1) * 0.08, rand(0.1, 0.22), 1.23); }

    // the hanging iron lantern
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb060 })); bulb.position.set(0.2, 2.75, 0.4); sc.add(bulb);
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.26, 6, 1, true), SS.std(0x111014, null, 0.5, { metalness: 0.8, wireframe: true })); cage.position.copy(bulb.position); sc.add(cage);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.6, 4), iron); cord.position.set(0.2, 4.18, 0.4); sc.add(cord);

    // the altar, a shrouded body laid out on it
    M(new THREE.BoxGeometry(1.9, 0.86, 0.9), stoneDark, -1.9, 0.43, -1.7, 0, 0.5);
    M(new THREE.BoxGeometry(2.05, 0.08, 1.02), stone, -1.9, 0.9, -1.7, 0, 0.5);
    const corpse = SS.buildZombie('walker', true); corpse.root.position.set(-1.9, 1.02, -1.7); corpse.root.rotation.set(-1.52, 0.5 + Math.PI / 2, 0);
    corpse.J.head.visible = false; corpse.J.shL.rotation.set(-1, 0, 1.2); corpse.J.thR.rotation.x = 0.3; sc.add(corpse.root);
    for (const [dx, dz] of [[-0.7, -0.15], [0.75, 0.3], [-0.2, 0.42]]) candle(-1.9 + dx, -1.7 + dz, rand(0.14, 0.26), 0.94);
    // a skull niche in the back wall, rows of skulls staring out
    const bone = SS.std(0xcfc2a2, null, 0.7), dark = new THREE.MeshBasicMaterial({ color: 0x050403 });
    for (const nx of [-3.9, 4.0]) {
      M(new THREE.BoxGeometry(1.4, 1.8, 0.4), SS.std(0x050405, null, 1), nx, 1.6, -4.45);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = nx - 0.48 + c * 0.32, y = 0.95 + r * 0.55, z = -4.3; const sk = M(new THREE.SphereGeometry(0.11, 12, 10), bone, x, y, z); sk.scale.set(1, 1.05, 0.95); for (const s2 of [-1, 1]) M(new THREE.SphereGeometry(0.03, 6, 5), dark, x + s2 * 0.04, y + 0.01, z + 0.09).castShadow = false; }
    }
    // a wrought-iron gate with the dead pressing against it
    const bars = SS.std(0x1a1716, null, 0.5, { metalness: 0.7 });
    for (let x = 1.6; x <= 5.0; x += 0.17) { M(new THREE.CylinderGeometry(0.014, 0.014, 2.6, 6), bars, x, 1.3, -1.6); M(new THREE.ConeGeometry(0.03, 0.12, 6), bars, x, 2.66, -1.6); }
    for (const y of [0.25, 1.4, 2.4]) M(new THREE.BoxGeometry(3.5, 0.05, 0.04), bars, 3.3, y, -1.6);
    const z = SS.buildZombie('walker'); z.root.position.set(3.0, 0, -2.2); z.root.rotation.y = -0.3; sc.add(z.root);
    const gate = SS.mobile ? [] : [['runner', 2.1, -2.35, 0.25], ['walker', 3.75, -2.05, -0.5], ['spitter', 4.5, -2.5, -0.55]].map(([k, x, q, r], i) => { const o = SS.buildZombie(k); o.root.position.set(x, 0, q); o.root.rotation.y = r; sc.add(o.root); return { J: o.J, root: o.root, x, ph: i * 2.1 + 1 }; });
    // fog creeping over the floor
    const fogT = SS.tex(128, 128, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: fogT, color: 0x8a80a0, transparent: true, opacity: 0.22, depthWrite: false }));
      const bx = rand(-5, 5), bz = rand(-4, 2.5), ph = rand(0, 6); m.rotation.x = -Math.PI / 2; m.position.set(bx, 0.08 + i * 0.01, bz); sc.add(m);
      anim.push((t) => { m.position.x = bx + Math.sin(t * 0.1 + ph) * 0.8; m.rotation.z = t * 0.02 + ph; });
    }
    return { root: sc, fog: [0x07050a, 0.075], motes: 'ember', light: {
      hemi: { c: 0x4a4258, g: 0x120b0a, i: 0.95 }, moon: { c: 0x9a8acc, i: 1.6, p: [0.2, 4.6, -4.2], t: [0.2, 0, 0.4], d: 14, a: 0.42, n: 0.7, k: 1.2 }, warm: { c: 0xff9a40, i: 1.25, p: [0.1, 0.5, 1.2], d: 5, k: 2 }, spot: { c: 0xffa860, i: 2.9, p: [0.2, 2.75, 0.4], t: [0.3, 0, 0.2], d: 12, a: 0.75, n: 0.6, k: 1.4 },
      front: { c: 0xe4ccba, i: 3.7, p: [1.6, 2.5, 4.2], t: [0, 1.1, -0.3], d: 12, a: 0.56, n: 0.9, k: 1 }, rim: { c: 0x8aa4e0, i: 4.2, p: [-2.5, 3.4, -3.4], t: [0.2, 1, 0.1], d: 12, a: 0.62, n: 0.8, k: 1 } /* moonlight from behind, along everybody's shoulders */, red: { c: 0xff1a10, i: 1, p: [3.2, 1.6, -2.2], d: 6, k: 2 } },
    tick(t) {
      for (const f of anim) f(t);
      const Z = z.J, a = t * 2.4, s = Math.sin(a);
      Z.shL.rotation.set(-1.45 + Math.sin(t * 3) * 0.12, 0, -0.1); Z.shR.rotation.set(-1.35 - Math.sin(t * 3 + 1) * 0.12, 0, 0.1);
      Z.head.rotation.z = 0.35 + s * 0.08; Z.spine.rotation.x = 0.15 + Math.abs(s) * 0.08;
      Z.thL.rotation.x = s * 0.15; Z.thR.rotation.x = -s * 0.15;
      if (Z.jaw) Z.jaw.rotation.x = 0.12 + Math.max(0, Math.sin(t * 6.5)) * 0.32; // teeth snapping behind the fence
      z.root.position.x = 3.0 + Math.sin(t * 0.3) * 0.35;
      for (const o of gate) { const J = o.J, w = Math.sin(t * 2.1 + o.ph), v = Math.sin(t * 2.9 + o.ph * 2); J.shL.rotation.set(-1.35 + v * 0.16, 0, -0.12); J.shR.rotation.set(-1.5 - v * 0.14, 0, 0.12); J.head.rotation.set(0.05, 0, w * 0.22); J.spine.rotation.x = 0.12 + Math.abs(w) * 0.1; if (J.jaw) J.jaw.rotation.x = 0.1 + Math.max(0, Math.sin(t * 5.7 + o.ph)) * 0.34; o.root.position.x = o.x + Math.sin(t * 0.37 + o.ph) * 0.14; }
      menu.red.intensity = (0.8 + Math.sin(t * 0.8) * 0.25) * (titleUp ? 2.2 : 1); // (slowly, like something breathing)
    } };
  });

  let worn = '';
  function setPreview(outfit, gear, back = sv().equip.back) {
    clearTimeout(menu.tryT); const w = outfit + '|' + gear + '|' + back; if (menu.char && worn === w) { syncGun(); return; } // (you are standing there in it already)
    let h;
    try { h = SS.buildPlayer(outfit, gear, back); } catch (e) { console.error(e); return; } // keep the old one rather than nobody
    if (menu.char) { menu.whirl = 1.3; menu.whirlV = 0; /* new clothes: a half turn into them */ menu.scene.remove(menu.char.root); if (menu.char.free) menu.char.free(); }
    worn = w; menu.char = h; menu.gunKey = null; syncGun();
    if (menu.myTag) menu.char.root.add(menu.myTag); // your name stays over your head while you try clothes on
    menu.scene.add(menu.char.root);
  }
  const resetPreview = () => { menu.showBack = false; setPreview(sv().equip.outfit, sv().equip.gear, sv().equip.back); setPet(sv().equip.pet || 'none'); };
  // whoever follows you around waits by your feet
  const PET_SPOTS = [[0.62, 0.42, -0.35], [-0.62, 0.5, 0.45], [0.9, 0.05, -0.5], [-0.25, 0.75, 0.2]], PET_SPOTS_NARROW = [[0.42, 0.42, -0.3], [-0.42, 0.45, 0.35]], PET_SPOTS_MIRROR = [[0.36, 0.42, -0.2], [-0.4, 0.4, 0.3]];
  const petSpots = (mir) => (mir ? PET_SPOTS_MIRROR : innerWidth < 820 || innerHeight <= 500 ? PET_SPOTS_NARROW : PET_SPOTS);
  function setPet(id) {
    if (menu.petId === id) return; menu.petId = id; if (menu.pet) { menu.pet.dispose(); menu.pet = null; }
    if (id && id !== 'none' && SS.LobbyPet && SS.petOf(id)) { try { menu.pet = new SS.LobbyPet(menu.scene, id, petSpots(mirrorOn())); } catch (e) { console.error(e); } }
  }
  // every so often you dance with nobody, laugh at nothing, bow to an empty room (click yourself and you do it right away)
  const ACTS = ['bow', 'laugh', 'wave', 'jig', 'waltz', 'taunt', 'pray'];
  function act(id, by) {
    if (!SS.EMOTES || !menu.char) return; const i = SS.EMOTES.findIndex((e) => e.id === id); if (i < 0) return; const e = SS.EMOTES[i];
    menu.act = { i, t: 0, d: Math.min(e.d, 6.5), k: 0, id }; if (by && menu.pet) menu.pet.cheer(); if (by && N.active) N.send({ t: 'lem', e: i, by: N.myId });
  }
  function doAct(c, J, root, dt, gun) { // c: { act }
    const a = c.act; if (!a) return; a.t += dt; const e = SS.EMOTES[a.i], live = a.t < a.d; a.k += ((live ? 1 : 0) - a.k) * (1 - Math.exp(-9 * dt)); if (!live && a.k < 0.01) { c.act = null; if (gun) gun.visible = true; return; }
    if (gun) gun.visible = !(a.k > 0.4 && /jig|waltz|pray|laugh|bow/.test(a.id)); SS.letGo(J, a.k); SS.emotePose(J, root, a.i, Math.min(a.t, e.d), a.k * Math.min(1, Math.max(0, (a.d + 0.6 - a.t) / 0.6)));
  }
  // click yourself in the lobby and you do something, click whoever waits by your feet and they are pleased about it
  const over = (ev, x, z, h, w) => { const a = new THREE.Vector3(x, 0, z).project(menu.cam), b = new THREE.Vector3(x, h, z).project(menu.cam), ay = (0.5 - a.y * 0.5) * innerHeight, by = (0.5 - b.y * 0.5) * innerHeight; return ev.clientY < ay + 14 && ev.clientY > by - 8 && Math.abs(ev.clientX - ((a.x + b.x) * 0.25 + 0.5) * innerWidth) < Math.abs(ay - by) * w; };
  addEventListener('click', (ev) => {
    if (mode !== 'menu' || titleUp || !menu.actN || !menu.char || !$('menu').classList.contains('closed') || (ev.target.closest && ev.target.closest('button, a, input, nav'))) return; const P = menu.pet;
    if (P && over(ev, P.x, P.z, P.m.fly ? 1.3 : 0.5, 0.75)) { P.cheer(); return; } if (over(ev, 0, 0, 1.85, 0.2)) { if (menu.act && menu.act.t < 0.5) return; const L = ACTS.filter((q) => !menu.act || q !== menu.act.id); menu.actT = rand(15, 30); act(L[(Math.random() * L.length) | 0], true); SS.Audio.uiClick(); }
  });
  // the gun in your hand: your starting weapon in the skin it wears, or whatever the Wardrobe or the Shop is showing
  const startType = () => (sv().upg.start ? ['pistol', 'revolver', 'smg', 'rifle'][sv().upg.start] : 'pistol');
  const skinOn = (type, map = sv().equip.wskins) => (SS.Skins ? SS.Skins.forType(map, type) : null);
  const previewType = (t) => (t === 'all' ? startType() : t === 'melee' ? 'katana' : t);
  const skinView = () => tab === 'wardrobe' && menu.wslot === 'skins';
  const wantGun = () => { if (tab === 'mastery') { const m = menu.mtype && SS.WEAPONS[menu.mtype] ? menu.mtype : 'pistol'; return [m, skinOn(m)]; } const t = skinView() ? previewType(menu.wtarget || 'all') : startType(); return [t, skinOn(t)]; };
  function setPreviewGun(type, skin) {
    const key = type + '|' + skin;
    if (!menu.char || (menu.gun && menu.gunKey === key && menu.gunChar === menu.char)) return;
    if (menu.gun) { if (menu.gun.parent) menu.gun.parent.remove(menu.gun); if (SS.Skins) SS.Skins.free(menu.gun); }
    const g = menu.gun = SS.buildGun(type, 0, skin, 'menu'); menu.gunKey = key; menu.gunChar = menu.char;
    const b = new THREE.Box3().setFromObject(g); g.userData.mid = b.getCenter(new THREE.Vector3()); g.userData.len = b.getSize(new THREE.Vector3()).length();
    holdGun(gunFocus());
  }
  // in your hand, or (while you look at skins) turning slowly on a stand in front of you, side-on to the camera
  menu.stand = new THREE.Group(); menu.stand.position.set(0.5, 1.3, 0.85); menu.scene.add(menu.stand);
  function holdGun(onStand) {
    const g = menu.gun; if (!g || !menu.char) return;
    if (onStand && g.parent !== menu.stand) { menu.stand.add(g); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.position.copy(g.userData.mid).negate(); } // (a melee weapon is a size up in a hand)
    else if (!onStand && g.parent !== menu.char.J.handR) { menu.char.J.handR.add(g); SS.seatGun(g); }
  }
  const syncGun = () => setPreviewGun(...wantGun());
  // the camera moves in close on the gun while you look at weapon skins
  const gunFocus = () => chestOpen || (!$('menu').classList.contains('closed') && (tab === 'mastery' || skinView() || (tab === 'shop' && (menu.shopTab || 'chests') === 'chests'))); // (back in the chapel you hold it again)
  const GP = new THREE.Vector3();

  // ================= The people in your room stand next to you in the safe room =================
  const crew = {}; // player id -> { root, J, tag, key, ph, i (their spot) }
  const CREW_SPOTS = [[-0.9, -0.5, 0.34], [0.95, -0.55, -0.3], [0.5, -1.45, -0.08, 2.45]]; // x, z, turn toward the camera, name height (the back row reads above the front)
  const CREW_SPOTS_NARROW = [[-0.62, -0.7, 0.3], [0.66, -0.75, -0.28], [0.24, -1.55, -0.06, 2.36]]; // phones: a tighter group
  const nameTag = (name, sub, pr) => SS.tex(256, 128, (x, w) => {
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '600 34px Oswald, Arial Narrow, sans-serif'; x.shadowColor = 'rgba(0, 0, 0, .95)'; x.shadowBlur = 10;
    if (pr && SS.Prestige) { if (x.measureText(String(name).toUpperCase()).width > 226) x.font = '600 28px Oswald, Arial Narrow, sans-serif'; SS.Prestige.paint(x, String(name).toUpperCase(), w / 2, 40, 34, pr); if (sub !== 'HOST' && sub !== 'YOU' && sub !== 'YOU · HOST') sub = ''; sub = (sub ? sub + ' · ' : '') + 'PRESTIGE ' + SS.Prestige.ROMAN[pr]; }
    else { x.fillStyle = '#f2e6da'; x.fillText(String(name).toUpperCase(), w / 2, 46);
      x.shadowBlur = 6; x.fillStyle = '#d4161d'; x.fillRect(w / 2 - 34, 68, 68, 3); }
    if (sub) { x.font = '500 17px Oswald, Arial Narrow, sans-serif'; x.fillStyle = pr ? '#ecc878' : '#ff7a6a'; x.fillText(sub, w / 2, 88); }
  });
  function syncCrew() {
    const list = N.active ? Object.values(N.players).filter((p) => p && p.id !== N.myId).sort((a, b) => (a.id > b.id ? 1 : -1)).slice(0, 3) : [];
    const keep = {}; let joined = false;
    list.forEach((p, i) => {
      const csk = SS.Skins ? SS.Skins.forType(SS.Skins.clean(p.ws), 'pistol') : null; // the skin on their pistol
      const key = `${p.name}|${p.outfit}|${p.gear}|${p.back}|${csk}|${p.pet}|${p.pr || 0}`;
      let c = crew[p.id];
      if (c && c.key !== key) { menu.scene.remove(c.root); if (c.free) c.free(); if (SS.Skins) SS.Skins.free(c.root); if (c.pet) c.pet.dispose(); c = null; } // new clothes: dress them again
      if (!c) {
        joined = joined || !crew[p.id];
        const h = SS.buildPlayer(p.outfit, p.gear, p.back);
        const gun = SS.buildGun('pistol', 0, csk, 'menu'); SS.seatGun(gun); h.J.handR.add(gun);
        const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTag(p.name, p.id === 'h' ? 'HOST' : '', p.pr), transparent: true, depthWrite: false, fog: false }));
        tag.scale.set(0.74, 0.37, 1); tag.position.y = 2.12; h.root.add(tag);
        menu.scene.add(h.root);
        c = crew[p.id] = { root: h.root, J: h.J, free: h.free, tag, key, ph: rand(0, 6.28), gun };
        if (p.pet && p.pet !== 'none' && SS.LobbyPet && SS.petOf(p.pet)) { const s = CREW_SPOTS[i], o = s[0] < 0 ? -0.42 : 0.42; c.pet = new SS.LobbyPet(menu.scene, p.pet, [[s[0] + o, s[1] + 0.3, s[2]], [s[0] + o * 0.6, s[1] + 0.5, s[2]]], 0.95); }
      }
      c.i = i; keep[p.id] = 1;
    });
    for (const id in crew) if (!keep[id]) { menu.scene.remove(crew[id].root); if (crew[id].free) crew[id].free(); if (SS.Skins) SS.Skins.free(crew[id].root); if (crew[id].pet) crew[id].pet.dispose(); delete crew[id]; }
    // your own name over your head while you are in a room with people
    const mine = list.length ? `${N.me().name}|${N.isHost}|${N.me().pr}` : '';
    if (mine !== menu.myKey) {
      menu.myKey = mine;
      if (menu.myTag) { if (menu.myTag.parent) menu.myTag.parent.remove(menu.myTag); menu.myTag.material.map.dispose(); menu.myTag = null; }
      if (mine) {
        menu.myTag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTag(N.me().name, N.isHost ? 'YOU · HOST' : 'YOU', N.me().pr), transparent: true, depthWrite: false, fog: false }));
        menu.myTag.scale.set(0.74, 0.37, 1); menu.myTag.position.y = 2.12;
        if (menu.char) menu.char.root.add(menu.myTag);
      }
    }
    if (joined && mode === 'menu' && !titleUp) SS.Audio.uiOpen();
  }
  function poseCrew(t, dt = 0) {
    for (const id in crew) {
      const c = crew[id], J = c.J, s = (innerWidth < 820 || innerHeight <= 500 ? CREW_SPOTS_NARROW : CREW_SPOTS)[c.i], ph = c.ph;
      c.tag.position.y = s[3] || 2.12;
      c.root.position.set(s[0], 0, s[1]); c.root.rotation.set(0, s[2] + Math.sin(t * 0.21 + ph) * 0.1, 0); restBody(J);
      J.spine.rotation.x = 0.05 + Math.sin(t * 1.5 + ph) * 0.015;
      J.head.rotation.y = Math.sin(t * 0.33 + ph) * 0.45 - s[2] * 0.6; J.head.rotation.x = 0.08 + Math.sin(t * 0.5 + ph) * 0.04;
      J.shR.rotation.set(-0.25, 0, 0.1); J.elR.rotation.x = -0.75; J.handR.rotation.x = 0.4;
      J.shL.rotation.set(-0.2, 0, -0.22); J.elL.rotation.x = -1.0; SS.holdLow(J, c.gun);
      J.thL.rotation.x = -0.05; J.thR.rotation.x = 0.08; J.knL.rotation.x = J.knR.rotation.x = 0.06;
      doAct(c, J, c.root, dt, c.gun); if (c.pet) c.pet.update(dt, 0);
    }
  }
  // ---- alone in the menu you still stand with three others: whoever is left tonight (your own room takes their place) ----
  const pals = [], PAL_GUNS = [['shotgun', 'rifle', 'battle', 'lmg'], ['axe', 'bat', 'sledge', 'katana'], ['sniper', 'rifle', 'smg', 'lmg']];
  const PAL_SPOTS = [[-0.84, -0.42, 0.34], [1.06, -0.4, -0.36], [0.68, -1.35, -0.12]], PAL_SPOTS_NARROW = [[-0.66, -0.75, 0.3], [0.7, -0.8, -0.3], [0.28, -1.7, 0]];
  function makePals(i = 0) {
    if (i >= (SS.mobile ? 2 : 3) || pals.length > i) return; if (mode !== 'menu' || N.active) { menu.palT = 4; return; }
    try {
      const used = new Set([sv().equip.outfit, ...pals.map((p) => p.id)]), cols = new Set(pals.map((p) => p.col)), L = SS.OUTFITS.filter((o) => !used.has(o.id) && !cols.has(SS.colOf(o)) && (i !== 1 || o.body !== (pals[0] && pals[0].body))), o = L[(Math.random() * L.length) | 0], h = SS.buildPlayer(o.id, 'none', 'none'), type = PAL_GUNS[i][(Math.random() * PAL_GUNS[i].length) | 0], gun = SS.buildGun(type, 0, null, 'menu');
      SS.seatGun(gun); h.J.handR.add(gun); menu.scene.add(h.root); pals.push({ id: o.id, col: SS.colOf(o), body: o.body, root: h.root, J: h.J, gun, i, h, ph: rand(0, 6.28) });
    } catch (e) { console.error(e); }
    setTimeout(() => makePals(i + 1), 220);
  }
  function posePals(t, dt, show) {
    if (menu.palT > 0 && (menu.palT -= dt) <= 0) makePals(pals.length);
    const spots = innerWidth < 820 || innerHeight <= 500 ? PAL_SPOTS_NARROW : PAL_SPOTS;
    for (const c of pals) {
      c.root.visible = show; if (!show) continue; const J = c.J, s = spots[c.i], ph = c.ph, br = Math.sin(t * 1.45 + ph); c.root.position.set(s[0], 0, s[1]); c.root.rotation.set(0, s[2] + Math.sin(t * 0.19 + ph) * 0.07, 0); restBody(J);
      J.spine.rotation.x = 0.04 + br * 0.014; J.head.rotation.y = Math.sin(t * 0.31 + ph) * 0.4 - s[2] * 0.5; J.head.rotation.x = 0.05 + Math.sin(t * 0.47 + ph) * 0.04; J.thL.rotation.set(-0.06, 0, 0.07); J.thR.rotation.set(0.07, 0, -0.07); J.knL.rotation.x = J.knR.rotation.x = 0.06;
      if (c.i === 1) { J.shR.rotation.set(-0.55, 0, -0.05); J.elR.rotation.x = -2.05; J.handR.rotation.set(-0.35, 0, 0); J.shL.rotation.set(0.05, 0, -0.16); J.elL.rotation.x = -0.3 + br * 0.02; J.hips.rotation.z = 0.03; SS.holdLow(J, c.gun); } // over the shoulder
      else SS.holdLow(J, c.gun); // across the chest, both hands
    }
  }
  const restBody = (J) => { J.hips.position.y = 0.95; for (const j of [J.spine, J.head, J.thL, J.thR, J.knL, J.knR, J.elL, J.elR, J.handL, J.handR, J.ftL, J.ftR]) j.rotation.set(0, 0, 0); }; // (an emote may have moved any of them)

  function updateMenu(dt) {
    menu.t = Number.isFinite(menu.t + dt) ? menu.t + dt : 0;
    const t = menu.t, mir = mirrorOn(), gf = !titleUp && (mir || !(innerWidth < 820 && innerHeight > 500)) && gunFocus() && !!menu.gun;
    if (menu.char) {
      const J = menu.char.J, r = menu.char.root; r.visible = !(gf && mir && !chestOpen); // (a weapon on show has the room to itself)
      SS.damp(menu, 'turn', menu.showBack ? Math.PI * 0.85 : 0, 7, dt); SS.damp(menu, 'whirl', 0, 6, dt); // turn round to show off what is on your back
      r.rotation.set(0, 0.12 + Math.sin(t * 0.25) * 0.25 + menu.turn - (menu.whirl || 0), 0); r.position.set(0, 0, 0); restBody(J);
      J.spine.rotation.x = 0.06 + Math.sin(t * 1.6) * 0.015;
      J.head.rotation.y = Math.sin(t * 0.4) * 0.5; J.head.rotation.x = 0.1;
      J.shR.rotation.set(-0.25, 0, 0.1); J.elR.rotation.x = -0.75; J.handR.rotation.x = 0.4;
      J.shL.rotation.set(-0.2, 0, -0.22); J.elL.rotation.x = -1.0; SS.holdLow(J, menu.gun);
      J.thL.rotation.x = -0.05; J.thR.rotation.x = 0.08; J.knL.rotation.x = J.knR.rotation.x = 0.06;
      const quiet = gf || mir || titleUp || menu.showBack; menu.actT = quiet && menu.actN ? 9 : (menu.actT === undefined || quiet ? 1.7 : menu.actT) - dt; if (menu.actT <= 0) { menu.actT = rand(15, 30); act(menu.actN ? ACTS[(Math.random() * ACTS.length) | 0] : 'wave'); menu.actN = 1; } if (quiet && menu.act && menu.act.t < menu.act.d && !menu.act.by) menu.act.t = menu.act.d;
      doAct(menu, J, r, dt, menu.gun && menu.gun.parent === J.handR ? menu.gun : null);
    }
    if (menu.pet) { const sp = petSpots(mir); if (menu.pet.spots !== sp) menu.pet.move(sp, mir); menu.pet.m.root.visible = !gf; menu.pet.update(dt, 0); }
    poseCrew(t, dt); posePals(t, dt, !mir && !gf && !titleUp && !N.active && !chestOpen);
    // what is behind you: it moves, and in the cold you can see everybody breathe
    { const H = menu.heads; H.length = 0; if (!gf) { if (menu.char) H.push(menu.char.J.head); for (const c of pals) if (c.root.visible) H.push(c.J.head); for (const id in crew) H.push(crew[id].J.head); } if (menu.set) menu.set.tick(t, { heads: H, h: renderer.domElement.height, w: innerWidth, hh: innerHeight }); }
    // the camera glides between shots (title, lobby, close on your character in the wardrobe) and leans with the mouse
    const narrow = innerWidth < 820 && innerHeight > 500; // portrait phones; landscape phones use the side layout
    let shot = titleUp ? (menu.set && menu.set.shots && menu.set.shots.title) || SHOTS.title : mir ? SHOTS.mirror : narrow ? SHOTS.narrow : (tab === 'wardrobe' || tab === 'shop') && !$('menu').classList.contains('closed') ? SHOTS.wardrobe : innerHeight <= 500 ? SHOTS.short : SHOTS.lobby;
    holdGun(gf);
    let gunW = 0;
    if (gf) { // close on the stand: far enough back for the whole gun (in the mirror it sits in the middle of the glass)
      const P = menu.stand.position, len = menu.gun.userData.len || 0.4, d = Math.max(0.55, len * 1.9);
      menu.stand.rotation.set(0.08, -Math.PI / 2 + Math.sin(t * 0.45) * 0.55, Math.sin(t * 0.3) * 0.04);
      shot = { p: [P.x, P.y + d * 0.1, P.z + d], l: [P.x + (mir ? 0 : d * 0.1), P.y - d * 0.02, P.z] };
      gunW = len / (2 * d * Math.tan(THREE.MathUtils.degToRad(menu.cam.fov / 2)) * menu.cam.aspect); // the share of the screen's width the gun fills
    }
    menu.swoop = Math.max(0, menu.swoop - dt);
    const w = menu.swoop > 0 ? 3 : 4.6, lean = titleUp ? 0.5 : gf ? 0.2 : 1;
    const idle = titleUp || gf || mir ? 0 : 1, px = shot.p[0] + menu.mx * 0.35 * lean + (titleUp ? Math.sin(t * 0.17) * 0.25 : idle * Math.sin(t * 0.13) * 0.3), py = shot.p[1] - menu.my * 0.16 * lean + idle * Math.sin(t * 0.21) * 0.05, pz = shot.p[2] + (titleUp ? Math.sin(t * 0.11) * 0.2 : idle * Math.sin(t * 0.09) * 0.18); // (never quite still)
    SS.damp(menu.camP, 'x', px, w, dt); SS.damp(menu.camP, 'y', py, w, dt); SS.damp(menu.camP, 'z', pz, w, dt); // sets off softly, arrives softly
    SS.damp(menu.camL, 'x', shot.l[0] + menu.mx * 0.12, w, dt); SS.damp(menu.camL, 'y', shot.l[1] - menu.my * 0.06, w, dt); SS.damp(menu.camL, 'z', shot.l[2], w, dt);
    if (!Number.isFinite(menu.camP.x + menu.camP.y + menu.camP.z)) menu.camP.set(...SHOTS.lobby.p); // (one bad number must never leave the camera lost for good)
    if (!Number.isFinite(menu.camL.x + menu.camL.y + menu.camL.z)) menu.camL.set(...SHOTS.lobby.l);
    menu.cam.position.copy(menu.camP); menu.cam.lookAt(menu.camL);
    mirrorView(dt, mir, gunW);
    vaultTick(dt);
    ui3d();
  }
  // In the vault the room is only seen through the mirror (the Wardrobe and the Shop): the whole picture is shrunk and
  // moved into the glass with a view offset, so the camera shots themselves stay as they are
  const mirRect = { cx: 0, cy: 0, w: 0, h: 0 };
  function mirrorOn() { return mode === 'menu' && !titleUp && !chestOpen && !$('menu').classList.contains('closed') && (tab === 'wardrobe' || tab === 'shop' || tab === 'mastery'); } // (a chest opens on the whole room)
  function mirrorView(dt, mir, gunW) {
    const cam = menu.cam, W = innerWidth, H = innerHeight;
    menu.mirK = (menu.mirK || 0) + ((mir && mirRect.h > 0 ? 1 : 0) - (menu.mirK || 0)) * (1 - Math.exp(-dt * 7));
    if (menu.mirK < 0.002 || !mirRect.h) { menu.mirK = 0; if (cam.view && cam.view.enabled) cam.clearViewOffset(); return; }
    const fit = (mirRect.h / H) * 0.9, sT = gunW ? Math.min(fit, (mirRect.w * 0.8) / (gunW * W)) : fit; // you fill the glass top to bottom; a gun fits across it
    if (!(sT > 0 && sT < 50)) { menu.mirK = 0; if (cam.view && cam.view.enabled) cam.clearViewOffset(); return; } // (a window with no size yet)
    menu.mirS = menu.mirS === undefined || !Number.isFinite(menu.mirS) ? sT : menu.mirS + (sT - menu.mirS) * (1 - Math.exp(-dt * 5));
    const k = menu.mirK, s = 1 + (menu.mirS - 1) * k, cx = W / 2 + (mirRect.cx - W / 2) * k, cy = H / 2 + (mirRect.cy - H / 2) * k;
    cam.setViewOffset(W * s, H * s, W * s / 2 - cx, H * s / 2 - cy, W, H);
  }
  // ---- desktop with a mouse: the cards lift a little toward the cursor (body.ui3d); the menu itself stays flat and sharp ----
  const fine3d = matchMedia('(hover: hover) and (pointer: fine)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  function ui3d() { document.body.classList.toggle('ui3d', fine3d.matches && !calm.matches && innerWidth >= 821 && innerHeight > 500); }
  // cards tip toward the cursor and catch the light where it is
  (function cardTilt() {
    const SEL = '.item, .map-card:not(.locked), .mode, .upg';
    let cur = null;
    const reset = () => { if (cur) { cur.style.transform = ''; cur.classList.remove('tilting'); } cur = null; };
    addEventListener('pointermove', (e) => {
      if (!document.body.classList.contains('ui3d') || e.pointerType !== 'mouse') return reset();
      const el = e.target.closest && e.target.closest(SEL);
      if (el !== cur) { reset(); cur = el; if (cur) cur.classList.add('tilting'); }
      if (!cur) return;
      const r = cur.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      const wide = cur.classList.contains('upg'), card = cur.classList.contains('map-card'), big = wide ? 2 : card ? 3 : 7, a = Math.hypot(x, y) * big;
      // its own perspective(): a perspective on the scrolling list would shift the card by however far you have scrolled
      cur.style.transform = `perspective(${wide || card ? 900 : 600}px) translate3d(0, ${wide ? -2 : card ? -4 : -3}px, ${wide || card ? 8 : 14}px)` + (a < 0.05 ? '' : ` rotate3d(${(-y).toFixed(3)}, ${x.toFixed(3)}, 0, ${a.toFixed(2)}deg)`);
      cur.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%'); cur.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');
    }, { passive: true });
    addEventListener('pointerdown', () => { if (cur) { cur.classList.remove('card-press'); void cur.offsetWidth; cur.classList.add('card-press'); } });
  })();
  const SHOTS = {
    title: { p: [1.6, 1.55, 2.9], l: [1.4, 1.35, -2.2] },   // low and close on the zombie rattling the fence
    lobby: { p: [-0.62, 1.22, 4.75], l: [-0.72, 1.12, -0.2] },  // the four of you, right of the list, seen from a little below
    short: { p: [-0.75, 1.25, 5.0], l: [-0.95, 1.08, -0.2] },    // landscape phones
    wardrobe: { p: [0.22, 1.32, 2.8], l: [0.34, 0.98, 0] }, // closer on your character
    mirror: { p: [0.04, 1.22, 3.05], l: [0, 0.94, 0] },     // the vault's mirror: you, head to toe, in the middle of the glass
    narrow: { p: [0, 1.5, 7.4], l: [0.02, 1.32, 0] },       // portrait phones: the group under the bar
  };
  Object.assign(menu, { camP: new THREE.Vector3(...SHOTS.title.p), camL: new THREE.Vector3(...SHOTS.title.l), mx: 0, my: 0, swoop: 0 });
  addEventListener('mousemove', (e) => { if (mode === 'menu' && innerWidth > 0 && innerHeight > 0) { menu.mx = e.clientX / innerWidth - 0.5; menu.my = e.clientY / innerHeight - 0.5; } });

  // ================= Title screen: a frozen window, "press any key" (js/pane.js) =================
  let titleUp = document.body.classList.contains('at-title');
  (function buildTitle() {
    document.querySelectorAll('.clock .ticks').forEach((g) => { // 60 ticks, every fifth one heavy
      let s = '';
      for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r1 = big ? 68 : 77; s += `<line class="${big ? 'big' : ''}" x1="${(Math.sin(a) * r1).toFixed(1)}" y1="${(-Math.cos(a) * r1).toFixed(1)}" x2="${(Math.sin(a) * 84).toFixed(1)}" y2="${(-Math.cos(a) * 84).toFixed(1)}"/>`; }
      g.innerHTML = s;
    });
    $('press').textContent = SS.Touch.enabled ? 'TAP TO BEGIN' : 'PRESS ANY KEY';
    menu.startTitle = () => {}; if (titleUp && SS.Pane && SS.Pane.start($('title'))) $('title').classList.add('pane');
  })();
  function enterMenu(e) {
    if (!titleUp) return;
    titleUp = false; if (SS.Custom && SS.Custom.fromLink()) setTimeout(() => { if (mode === 'menu' && !starting) openTab('custom'); }, 1500); /* a link with rules in it */
    SS.Audio.init(); const P = SS.Pane && SS.Pane.on, wait = P ? (e ? SS.Pane.hit(e.clientX, e.clientY) : SS.Pane.hit()) : 0; if (!P) SS.Audio.stinger(); SS.Audio.startAmbient('lobby'); SS.Music.start(); SS.Music.setMode('lobby');
    $('title').classList.add('out'); setTimeout(comeIn, wait, P); // (the glass has to give first)
  }
  function comeIn(P) {
    const t = $('title'), m = $('menu'); t.classList.add('gone'); setTimeout(() => { t.classList.add('hidden'); if (SS.Pane) SS.Pane.stop(); }, P ? 1500 : 1200);
    document.body.classList.remove('at-title');
    m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter');
    setTimeout(() => m.classList.remove('enter'), 2200);
    menu.swoop = 1.6;
    ['coins', 'bestWave', 'totalKills'].forEach((id) => { $(id).dataset.v = 0; }); refreshTop(); // the numbers count up
    setHead(tab, true);
  }
  addEventListener('keydown', (e) => { if (titleUp && !e.repeat && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) { e.preventDefault(); enterMenu(); } });
  { // the pointer wipes the frost; a click goes in. A finger wipes too: only a short tap goes in
    const t = $('title'); let d = null; t.addEventListener('pointermove', (e) => { if (SS.Pane) SS.Pane.wipe(e.clientX, e.clientY); });
    t.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || !(SS.Pane && SS.Pane.on)) { enterMenu(e); return; } d = [e.clientX, e.clientY, performance.now()]; SS.Pane.wipe(e.clientX, e.clientY); });
    t.addEventListener('pointerup', (e) => { if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 16 && performance.now() - d[2] < 450) enterMenu(e); d = null; });
  }

  // ================= Dust and embers drifting up through the light =================
  const motes = { c: $('motes'), x: null, p: [] };
  function drawMotes(dt) {
    const c = motes.c;
    if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
    const x = motes.x || (motes.x = c.getContext('2d'));
    if (!motes.p.length) for (let i = 0; i < (SS.mobile ? 28 : 70); i++) motes.p.push({ x: Math.random(), y: Math.random(), s: rand(0.6, 2.2), v: rand(0.006, 0.024), w: rand(0, 6.28), a: rand(0.15, 0.55), ember: Math.random() < 0.22 });
    x.clearRect(0, 0, c.width, c.height); if (menu.set && menu.set.motes === 'none') return; // (where it snows or rains, that is enough)
    for (const m of motes.p) {
      m.y -= m.v * dt; m.w += dt * 0.7; m.x += Math.sin(m.w) * 0.00035;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const a = m.a * (0.55 + 0.45 * Math.sin(m.w * 2.3));
      x.fillStyle = m.ember ? `rgba(255, ${90 + (m.s * 30) | 0}, 50, ${a})` : `rgba(225, 205, 190, ${a * 0.8})`;
      x.beginPath(); x.arc(m.x * c.width, m.y * c.height, m.s, 0, 7); x.fill();
    }
  }

  // ================= Settings =================
  // Auto resolution: when a weaker computer cannot hold the frame rate in a match, the picture renders a little smaller
  // (down to 60%) until it can, and sharpens again when there is room. Back to full sharpness in the menu.
  // Very slow: it steps down sooner and further. A step up that turns out to be one too many is taken back and not tried again
  // for a while (every change costs a moment itself). A smaller picture that does not help is given back: then it is not the
  // graphics card that is slow. Still too slow: the shadows go, once, between waves; after that all but the two nearest lamps.
  let dynRes = 1, dynT = 0, dynN = 0, slowT = 0; const AR = { act: 0, fps: 0, from: 1, miss: 0, hold: 0, wait: 20, low: 0 };
  function autoRes(raw) {
    const s = SS.settings();
    if (s.autoRes === false || game.paused || s.fpsCap === '30') { dynT = dynN = 0; slowT = 0; if (s.autoRes === false && dynRes < 1) { dynRes = 1; applySettings(); } return; }
    if (raw > 0.25) return; // (a hitch, or the tab was in the background: not a measure of anything)
    dynT += raw; dynN++;
    if (dynT < 2.5 && !(dynT >= 1.2 && dynN / dynT < 30 && dynRes > 0.61)) return;
    const fps = dynN / dynT, span = dynT; dynT = dynN = 0;
    const now = performance.now() / 1000; let next = dynRes;
    if (fps > 57) { AR.miss = 0; if (dynRes < 1 && now > AR.hold) { next = Math.min(1, dynRes + 0.05); AR.act = 1; } else AR.act = 0; }
    else if (fps < 53) {
      if (AR.act === 1) { next = Math.max(0.6, dynRes - 0.05); AR.act = 0; AR.hold = now + AR.wait; AR.wait = Math.min(240, AR.wait * 2); }
      else if (AR.act === -1 && fps < AR.fps * 1.04 && ++AR.miss >= 2) { next = AR.from; AR.act = AR.miss = 0; AR.low = now + 60; AR.hold = now + 30; }
      else if (now > AR.low) { next = Math.min(dynRes, Math.max(fps < 42 ? 0.6 : 0.8, dynRes - (fps < 30 ? 0.15 : fps < 42 ? 0.1 : 0.05))); if (next < dynRes) { if (AR.act !== -1) { AR.from = dynRes; AR.miss = 0; } AR.act = -1; AR.fps = fps; } }
    } else AR.act = AR.miss = 0;
    if (next < dynRes && next <= 0.81) SS.aaSlow = true; // (Auto anti-aliasing: the cheap kind from here on)
    if (Math.abs(next - dynRes) > 0.001) { dynRes = next; applySettings(); }
    slowT = (dynRes <= 0.61 || now < AR.low) && fps < 40 ? slowT + span : 0;
    if (slowT >= 10 && !s.shadows && !SS.lampCut && !game.over) { SS.lampCut = 2; slowT = 0; }
    if (slowT >= 10 && s.shadows && !s.shadowsAuto && game.phase === 'break' && !game.over) { // (the switch rebuilds shaders: never mid-fight)
      s.shadows = false; s.shadowsAuto = true; SS.Save.save(); applySettings(); slowT = 0;
      if (game.toast) game.toast('SHADOWS OFF FOR A SMOOTHER GAME · SETTINGS TO CHANGE');
    }
  }
  function applySettings() {
    const s = SS.settings(), q = SS.qual();
    renderer.setPixelRatio(Math.min(devicePixelRatio, q.dprCap) * s.res * dynRes);
    renderer.setSize(innerWidth, innerHeight);
    document.documentElement.style.setProperty('--bright', s.brightness);
    $('grain').style.display = s.grain ? '' : 'none'; document.body.classList.toggle('nograin', !s.grain);
    $('fps').style.display = s.fps ? 'block' : 'none';
    document.body.classList.toggle('nofx', s.menuFx === false);
    const cx = $('cross'); if (cx) { cx.className = 'xh cx-' + (s.crosshair || 'classic'); cx.style.setProperty('--cc', SS.CROSS_COLORS[s.crossColor] || SS.CROSS_COLORS.white); cx.style.setProperty('--cs', s.crossSize || 1); }
    SS.Audio.setVolume(s.volume, s.ambience);
    SS.Music.applyVolume(); SS.Music.refresh();
    if (game && game.applyFlash) game.applyFlash(); if (menu.set) setBackdrop(s.menuBg);
    for (const l of [menu.spot, game && game.flashlight]) {
      if (!l) continue;
      l.castShadow = s.shadows;
      if (l.shadow.mapSize.x !== q.shadowSize) { l.shadow.mapSize.setScalar(q.shadowSize); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } }
    }
  }
  // what stands behind you in the menu (js/backdrops.js): the places as small pictures, and one of your own
  function renderBackdrops(el) {
    const s = SS.settings(), B = SS.Backdrops, cur = B.clean(s.menuBg), own = B.OWN.get();
    el.innerHTML = `<h2>Menu background</h2><div class="bgp" role="radiogroup" aria-label="Menu background">${B.LIST.map((q) => `<button role="radio" data-bg="${q.id}" data-snd="uiPick" aria-checked="${q.id === cur}" class="${q.id === cur ? 'on' : ''}${q.id === 'own' && !own ? ' none' : ''}"><i${q.id !== 'own' || own ? ` style="background-image:url(${q.id === 'own' ? own : `img/bg/${q.id}.webp`})"` : ''}></i><span>${q.id === 'own' && !own ? 'Add your picture' : q.name}</span></button>`).join('')}</div>${own ? '<p class="tip"><button class="btn small" data-new>Choose another picture</button><span>Your picture stays in this browser. It is never uploaded.</span></p>' : ''}<input type="file" accept="image/*" hidden>`;
    const f = el.querySelector('input'), use = (id) => { s.menuBg = id; SS.Save.save(); setBackdrop(id); renderBackdrops(el); };
    el.querySelectorAll('[data-bg]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.bg === 'own' && !own) f.click(); else use(b.dataset.bg); }));
    const nw = el.querySelector('[data-new]'); if (nw) nw.addEventListener('click', () => f.click());
    f.addEventListener('change', () => { if (!f.files[0]) return; B.OWN.set(f.files[0]).then(() => { if (menu.sets.own) menu.sets.own.stale = true; use('own'); }, () => { SS.Audio.deny(); renderBackdrops(el); el.insertAdjacentHTML('beforeend', '<p class="tip">That file could not be used. Try a JPG or a PNG.</p>'); }); });
  }
  // One settings panel, used by the lobby ⚙ tab and the in-game menu
  function renderSettings(box) {
    const s = SS.settings();
    const pct = (v) => Math.round(v * 100) + '%', mul = (v) => (+v).toFixed(2) + '×', deg = (v) => Math.round(v) + '°';
    const fmts = { res: pct, brightness: pct, mouseSens: mul, adsSens: mul, touchSens: mul, fov: deg, vmFov: deg, crossSize: mul, volume: pct, ambience: pct, music: pct };
    const tracks = SS.Music.tracks.length;
    const lab = (label, hint) => `<span class="st">${label}</span>${hint ? `<small>${hint}</small>` : ''}`; // a short name, and a quiet line under it
    const fill = (v, min, max) => Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100)) + '%'; // how far a slider's blood runs
    const slider = (k, label, min, max, step, hint) => `<div class="set sl"><label>${lab(label, hint)}<b data-of="${k}">${fmts[k](s[k])}</b></label><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}" style="--p:${fill(s[k], min, max)}"></div>`;
    const toggle = (k, label, hint) => `<label class="set tog"><span class="tx">${lab(label, hint)}</span><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}><i></i></label>`;
    const ccol = SS.CROSS_COLORS[s.crossColor] || SS.CROSS_COLORS.white;
    const xh = (st) => `<span class="pv"><span class="xh cx-${st}" style="--gap:5px;--cc:${ccol}"><i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i><i class="dot"></i><i class="o"></i></span></span>`;
    const seg = (k, label, opts, hint) => `<div class="set sgm"><label>${lab(label, hint)}</label><div class="seg">${opts.map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${s[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`;
    const card = (title, body) => `<section class="sg"><h2>${title}</h2>${body}</section>`;
    box.innerHTML = `
      ${card('Graphics', `
        ${seg('quality', 'Quality preset', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']])}
        ${slider('res', 'Resolution', 0.5, 1, 0.05)}
        ${seg('aa', 'Anti-aliasing', [['auto', 'Auto'], ['off', 'Off'], ['fast', 'Fast'], ['4', '4×'], ['8', '8×']], 'Smooth edges. 4× and 8× look best, Fast costs almost nothing')}
        ${slider('brightness', 'Brightness', 0.6, 1.6, 0.05)}
        ${document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen ? toggle('fullscreen', 'Full screen', 'Starts when you press Play') : ''}
        ${toggle('flashlight', 'Flashlight', 'L turns it on and off in a match')}
        ${toggle('shadows', 'Flashlight shadows')}
        ${toggle('grain', 'Film grain')}
        ${toggle('fps', 'Show FPS')}`)}
      ${card('Performance', `
        ${toggle('autoRes', 'Auto resolution', 'Sharpness drops a little when the game stutters')}
        ${seg('fpsCap', 'Frame rate limit', [['off', 'Smooth'], ['max', 'Unlimited'], ['60', '60 FPS'], ['30', '30 FPS']], 'Smooth keeps an even beat on fast screens. 30 FPS saves battery')}
        ${seg('crowdCap', 'Max zombies on screen', [['auto', 'Auto'], ['12', '12'], ['18', '18'], ['24', '24']], 'From the next match')}
        ${seg('lampsMax', 'Real-time lamp lights', [['auto', 'Auto'], ['0', 'None'], ['2', '2'], ['4', '4']], 'From the next match')}
        ${seg('decals', 'Blood stains kept', [['low', 'Few'], ['normal', 'Normal'], ['high', 'Many']])}
        ${toggle('menuFx', 'Menu fog & dust')}
        <p class="tip">Lower these if the game stutters. The quality preset also sets how many lamps are lit and how many zombies can be on screen at once.</p>`)}
      ${card('Camera', `
        ${seg('view', 'View', [['first', 'First person'], ['third', 'Third person']])}
        ${seg('blur', 'Motion blur', [['off', 'Off'], ['low', 'Low'], ['high', 'High']])}
        ${slider('vmFov', 'Weapon field of view', 40, 80, 1, 'First person')}
        ${toggle('bob', 'Head bob & weapon sway')}`)}
      ${card('Crosshair', `
        <div class="set sgm"><label>${lab('Style')}</label><div class="seg cxg">${SS.CROSSHAIRS.map(([v, t]) => `<button data-k="crosshair" data-v="${v}" class="${s.crosshair === v ? 'on' : ''}">${xh(v)}${t}</button>`).join('')}</div></div>
        <div class="set sgm"><label>${lab('Colour')}</label><div class="seg cxc">${Object.keys(SS.CROSS_COLORS).map((v) => `<button data-k="crossColor" data-v="${v}" class="${s.crossColor === v ? 'on' : ''}" style="--sw:${SS.CROSS_COLORS[v]}" title="${v}" aria-label="${v}"></button>`).join('')}</div></div>
        ${slider('crossSize', 'Size', 0.6, 2, 0.05)}`)}
      ${card('Controls', `
        ${!SS.mobile || SS.finePointer ? slider('mouseSens', 'Mouse sensitivity', 0.2, 3, 0.05) : ''}
        ${SS.hasTouch ? slider('touchSens', SS.mobile ? 'Look sensitivity' : 'Touch look sensitivity', 0.2, 3, 0.05) : ''}
        ${slider('adsSens', 'Aiming sensitivity', 0.2, 1.5, 0.05, 'While you aim down the sights')}
        ${slider('fov', 'Field of view', 55, 120, 1)}
        ${toggle('invertY', 'Invert look', 'Up and down')}
        ${!SS.mobile || SS.finePointer ? seg('crouch', 'Crouch', [['hold', 'Hold'], ['toggle', 'Toggle']], 'The C key') : ''}
        ${SS.hasTouch ? toggle('aimAssist', 'Aim assist', SS.mobile ? '' : 'Touch controls') : ''}`)}
      ${card('Gore &amp; sound', `
        ${seg('gore', 'Blood & gore', [['low', 'Low'], ['normal', 'Normal'], ['extreme', 'Extreme']], 'Extreme is the super gore')}
        ${seg('gunSound', 'Gun sounds', [['soft', 'Suppressed'], ['punchy', 'Loud &amp; real']])}
        ${slider('volume', 'Volume', 0, 1, 0.05)}
        ${slider('ambience', 'Ambience', 0, 1, 0.05)}
        ${toggle('zombieSounds', 'Zombie sounds', 'Groans, screams and whispers')}`)}
      ${card('The night', `
        ${toggle('happenings', 'Strange happenings', 'Doors, funerals, a fiddler. Applies from the next match')}
        ${seg('talk', 'Survivor voices', [['on', 'On'], ['text', 'Subtitles'], ['off', 'Off']], 'Every collection of outfits talks its own way')}
        ${toggle('slowmo', 'Slow motion', 'On the last kill of a wave, when you play alone')}
        ${toggle('shake', 'Screen shake')}`)}
      ${card('Music', `
        ${seg('soundtrack', 'Soundtrack', [['original', 'Dead Hours'], ['custom', 'My music'], ['off', 'Off']])}
        ${slider('music', 'Music volume', 0, 1, 0.05)}
        ${s.soundtrack === 'custom' ? `
          <div class="set mymusic">
            <p class="tip">Play music you own from this device. Files stay in this browser and are never uploaded or shared.</p>
            <div class="mm-row"><b>${tracks ? `${tracks} track${tracks > 1 ? 's' : ''}` : 'No tracks yet'}</b>${SS.Music.nowPlaying && tracks ? `<span>▶ ${esc(SS.Music.nowPlaying)}</span>` : ''}</div>
            <input type="file" accept="audio/*,.mp3,.ogg,.wav,.m4a,.flac,.opus" multiple data-files hidden>
            <button class="btn small go" data-add>Add music files</button>
            ${tracks ? '<button class="btn small" data-next>Next track</button><button class="btn small" data-clear>Remove all</button>' : ''}
          </div>` : ''}`)}
      <div class="sg-foot"><button class="btn small" data-reset>Reset settings</button></div>`;
    const fileIn = box.querySelector('[data-files]');
    if (fileIn) {
      box.querySelector('[data-add]').addEventListener('click', () => fileIn.click());
      fileIn.addEventListener('change', async () => {
        SS.Audio.init(); SS.Music.start();
        const n = await SS.Music.addFiles(fileIn.files);
        if (n) { SS.Music.refresh(); SS.Audio.coin(); } else SS.Audio.deny();
        renderSettings(box);
      });
      const nx = box.querySelector('[data-next]'); if (nx) nx.addEventListener('click', () => { SS.Music.nextTrack(); setTimeout(() => renderSettings(box), 100); });
      const cl = box.querySelector('[data-clear]'); if (cl) cl.addEventListener('click', async () => { await SS.Music.clearTracks(); renderSettings(box); });
    }
    box.querySelectorAll('input[type=range]').forEach((el) => {
      el.addEventListener('input', () => { const k = el.dataset.k; s[k] = parseFloat(el.value); el.style.setProperty('--p', fill(s[k], +el.min, +el.max)); box.querySelector(`[data-of="${k}"]`).textContent = fmts[k](s[k]); applySettings(); });
      el.addEventListener('change', () => SS.Save.save());
    });
    box.querySelectorAll('input[type=checkbox]').forEach((el) => el.addEventListener('change', () => {
      s[el.dataset.k] = el.checked; applySettings(); SS.Save.save();
      if (el.dataset.k === 'fullscreen') { if (el.checked) SS.Touch.fullscreen(); else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); }
      if (el.dataset.k === 'zombieSounds' && el.checked) { SS.Audio.init(); setTimeout(() => SS.Audio.groan(0.45, 0), 60); } // a taste of what you turned back on
    }));
    box.querySelectorAll('.seg button').forEach((el) => el.addEventListener('click', () => {
      const k = el.dataset.k, v = el.dataset.v; s[k] = v;
      if (k === 'quality') { s.res = SS.QUALITY[v].res; s.shadows = SS.QUALITY[v].shadows; }
      if (k === 'view' && game) game.setView(v);
      if (k === 'blur') post.reset();
      if (k === 'aa' || k === 'quality') SS.aaSlow = false;
      if (k === 'soundtrack') { SS.Audio.init(); SS.Music.start(); }
      if (k === 'gunSound') { SS.Audio.init(); setTimeout(() => SS.Audio.shot('pistol', 0.8), 60); }
      applySettings(); SS.Save.save(); renderSettings(box);
    }));
    box.querySelector('[data-reset]').addEventListener('click', () => { Object.assign(s, SS.defaultSettings()); applySettings(); SS.Save.save(); renderSettings(box); if ($('bgPick')) renderBackdrops($('bgPick')); });
  }

  // ================= Lobby UI =================
  let tab = 'play', netMsg = '';
  const N = SS.Net;
  const hexs = (c) => '#' + c.toString(16).padStart(6, '0');
  const esc = (s) => String(s || '').replace(/[<>&"']/g, '');
  // numbers tick up to their new value instead of jumping
  function countTo(el, v) {
    const from = +el.dataset.v || 0; el.dataset.v = v;
    if (from === v) { el.textContent = (+v).toLocaleString('en-US'); return; } // (31,499 reads at a glance; 31499 does not)
    const t0 = performance.now(), dur = Math.min(1400, 500 + Math.abs(v - from) * 2);
    (function step(now) { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (v - from) * e).toLocaleString('en-US'); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function refreshTop() {
    countTo($('coins'), sv().coins); countTo($('bestWave'), sv().bestWave); countTo($('totalKills'), sv().kills);
    if (SS.Prog) SS.Prog.top(); pgNews(); // your rank and chest keys (js/progress.js)
    const rp = $('roomPill');
    rp.classList.toggle('hidden', !N.active);
    if (N.active) rp.innerHTML = `Room <b>${N.code}</b> · ${N.count()}/4`;
    countTo($('vCoins'), sv().coins); // the vault's top bar
    const vr = $('vRoom'); vr.classList.toggle('hidden', !N.active); if (N.active) vr.innerHTML = rp.innerHTML;
    if (SS.MainMenu) SS.MainMenu.refresh();
  }
  function pgNews() { // a red dot on Contracts while today's contracts have not been looked at
    if (SS.Manual) SS.Manual.dot();
    if (!SS.Prog) return; const on = SS.Prog.news();
    document.querySelectorAll('.tab[data-tab="contracts"], .v-tab[data-go="contracts"]').forEach((b) => b.classList.toggle('news', on));
  }
  // the section header: the tab's name and one plain line about what is in it; the page rises in when the section changes
  const TAB_INFO = {
    play: ['Pick a map', ''], contracts: ['Contracts and rank', 'Your rank, today\'s contracts and the medals you have earned.'], online: ['Play online', 'With up to three friends, free.'],
    wardrobe: ['Wardrobe', 'Wear what you own: outfits, headgear, back pieces and weapon skins.'], shop: ['Shop', 'Spend your coins on chests, outfits, charms and spray tags.'], upgrades: ['Perks', 'Upgrades that stay with you from run to run.'],
    nightly: ['Nightly Run', 'One match a night, the same for everybody.'], mastery: ['Weapon mastery', 'Use a weapon and it gets better at being yours.'], book: ['Book of the Dead', 'A page for everything that has tried to kill you.'],
    boards: ['Leaderboards', 'Tonight, and every map there is.'],
    custom: ['Custom game', 'Your rules. Give somebody the code and they play the same ones.'],
    settings: ['Options', ''], account: ['Options', ''], help: ['Options', ''],
  };
  let headTab = null;
  function setHead(t, force) {
    if (t === headTab && !force) return;
    headTab = t;
    const [title, sub] = TAB_INFO[t] || TAB_INFO.play;
    $('pTitle').textContent = title; $('pSub').textContent = sub;
    const p = $('vault'); p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap');
  }
  // Options is three pages: the settings, the manual with what is new, and the account
  function optTabs() {
    const el = $('opTabs'), on = tab === 'settings' || tab === 'help' || tab === 'account'; el.hidden = !on; if (!on) return; const nw = SS.Manual && SS.Manual.unread() && tab !== 'help';
    el.innerHTML = [['settings', 'Settings'], ['help', nw ? 'What is new' : 'How to play'], ['account', 'Account']].map(([t, n]) => `<button data-op="${t}" class="${t === tab ? 'on' : ''}"${t === tab ? ' aria-current="page"' : ''}>${n}${nw && t === 'help' ? '<i class="mm-dot"></i>' : ''}</button>`).join('');
    el.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (tab === b.dataset.op) return; SS.Audio.uiClick(); tab = b.dataset.op; renderTab(); $('tabBody').scrollTop = 0; if (SS.MainMenu) SS.MainMenu.refresh(); const f = el.querySelector('.on'); if (f) f.focus({ preventScroll: true }); }));
  }
  function renderTab() {
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab && !$('menu').classList.contains('closed')));
    document.querySelectorAll('.v-tab').forEach((b) => b.classList.toggle('active', b.dataset.go === tab));
    moveInd();
    const vlt = $('vault'); vlt.dataset.sec = tab; vlt.classList.toggle('mirror', tab === 'wardrobe' || tab === 'shop' || tab === 'mastery'); // the Wardrobe and the Shop show you in the mirror
    setHead(tab);
    const s = sv(), body = $('tabBody'); optTabs();
    const keepAt = () => { const st = body.scrollTop; renderTab(); body.scrollTop = st; };
    if (tab === 'play') SS.MainMenu.renderPlay(body); // the maps as film posters, and the rules (js/mainmenu.js)
    else if (tab === 'nightly') SS.Nightly.render(body, { play: (id) => startMatch(id, false, null, { mode: 'nightly' }), board: () => openTab('boards', 'n') });
    else if (tab === 'boards') { SS.Boards.render(body, { arg: menu.bdArg, open: openTab }); menu.bdArg = null; }
    else if (tab === 'custom') SS.Custom.render(body, { start: (id, rules) => startMatch(id, false, null, { mode: 'custom', rules }) });
    else if (tab === 'book') { SS.Book.render(body, { ch: menu.bch, pg: menu.bpg, pick: (c, p) => { if (c !== menu.bch) body.scrollTop = 0; menu.bch = c; menu.bpg = p; keepAt(); } }); if (SS.MainMenu) SS.MainMenu.refresh(); }
    else if (tab === 'mastery') SS.Mastery.render(body, { sel: menu.mtype || startType(), pick: (t) => { menu.mtype = t; const l = body.querySelector('.mt-list'), st = l ? l.scrollTop : 0; keepAt(); const m = body.querySelector('.mt-list'); if (m) m.scrollTop = st; }, show: (t, sk) => setPreviewGun(t, sk), changed: () => { N.updateMe(); keepAt(); } });
    else if (tab === 'online') {
      if (!N.active) {
        body.innerHTML = `<h2>Play online with friends — free</h2>
          <label class="fld">Your name <input id="pname" maxlength="14" placeholder="Survivor" value="${esc(s.name)}"></label>
          <div class="obox"><button class="btn go" id="mkRoom">Create room</button>
            <label class="pubchk"><input type="checkbox" id="pubNew" ${s.pubRoom ? 'checked' : ''}> <b>Public</b> — anyone can find it with Find room</label>
            <p>You become the host and get a 5-letter code. Send it to up to 3 friends. A 💬 chat box opens at the bottom left once you are in a room.</p></div>
          <div class="obox"><button class="btn go" id="findRooms">Find room</button><p>Join a public room that is open right now.</p><div class="rlist" id="roomList"></div></div>
          <div class="obox"><div class="join"><input id="jcode" maxlength="5" placeholder="CODE" autocomplete="off"><button class="btn go" id="jRoom">Join</button></div><p>Type the code your friend sent you.</p></div>
          <p class="netmsg" id="netMsg">${esc(netMsg)}</p>`;
        $('pname').addEventListener('input', (e) => { s.name = e.target.value.trim(); SS.Save.save(); });
        $('pubNew').addEventListener('change', (e) => { s.pubRoom = e.target.checked; SS.Save.save(); });
        const busy = (on, text) => { netMsg = text; $('netMsg').textContent = text; body.querySelectorAll('.btn').forEach((b) => (b.disabled = on)); };
        $('mkRoom').addEventListener('click', () => {
          SS.Audio.init(); busy(true, 'Creating room…');
          N.create().then(() => {
            netMsg = ''; tab = 'online'; refreshTop(); renderTab();
            if (s.pubRoom) N.setPublic(true).then(() => { if (tab === 'online') renderTab(); });
          }).catch((e) => busy(false, e.message));
        });
        const joinCode = (code) => {
          SS.Audio.init(); busy(true, 'Connecting…');
          N.join(code).then((m) => { netMsg = m.busy ? 'A match is running — you join the next one.' : ''; refreshTop(); renderTab(); }).catch((e) => busy(false, e.message));
        };
        $('jRoom').addEventListener('click', () => joinCode($('jcode').value));
        $('jcode').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinCode($('jcode').value); });
        $('findRooms').addEventListener('click', () => { // ask every public slot, then list what answered
          SS.Audio.init(); const box = $('roomList'), btn = $('findRooms');
          btn.disabled = true; btn.textContent = 'Searching…'; box.innerHTML = '<p class="tip">Looking for public rooms…</p>';
          N.findRooms().then((rooms) => {
            if (!$('roomList')) return; // the tab was left meanwhile
            btn.disabled = false; btn.textContent = 'Refresh';
            box.innerHTML = rooms.length ? rooms.map((r) => {
              const full = r.n >= r.max;
              return `<div class="room-row"><div class="rinfo"><b>${esc(r.host)}&#39;s room</b><span>${r.busy ? 'In a match' + (r.map ? ': ' + esc(r.map) : '') : 'In the lobby'}</span></div>
                <span class="rcount">${r.n}/${r.max}</span><button class="btn ${full ? '' : 'go'}" data-code="${esc(r.code)}" ${full ? 'disabled' : ''}>${full ? 'Full' : 'Join'}</button></div>`;
            }).join('') : '<p class="tip">No public rooms right now. Create one and tick <b>Public</b>, and others can find it here.</p>';
            box.querySelectorAll('.room-row .btn[data-code]').forEach((b) => b.addEventListener('click', () => joinCode(b.dataset.code)));
          }).catch((e) => { if (!$('roomList')) return; btn.disabled = false; btn.textContent = 'Find room'; box.innerHTML = `<p class="tip">${esc(e.message)}</p>`; });
        });
      } else {
        const list = Object.values(N.players).sort((a, b) => (a.id > b.id ? 1 : -1));
        body.innerHTML = `<h2>Your room</h2>
          <div class="code" id="roomCode" title="Click to copy">${N.code}</div>
          <p class="tip" id="copyTip">Click the code to copy it, then send it to your friends.</p>
          <div class="plist">${list.map((p) => `<div class="pl">${p.rk && SS.Prog ? SS.Prog.emblem(p.rk, (p.pr || 0) + 1, 26) : ''}<span>${SS.Prestige ? SS.Prestige.name(p.name, p.pr) : esc(p.name)}</span>${p.id === 'h' ? '<em>HOST</em>' : ''}${p.id === N.myId ? '<em class="you">YOU</em>' : ''}</div>`).join('')}</div>
          ${N.isHost ? `<label class="pubchk"><input type="checkbox" id="pubToggle" ${N.pub ? 'checked' : ''}> <b>Public room</b> — ${N.pubPeer ? 'listed in Find room, anyone can join' : N.pub ? 'putting it on the list…' : 'only people with the code can join'}</label>` : ''}
          <p>${N.isHost ? 'When everyone is here, open <b>Deploy</b> and pick a map. Everyone in the room starts together.' : 'Waiting for the host to pick a map…'}</p>
          <p class="netmsg">${esc(netMsg)}</p>
          <button class="btn" id="leaveRoom">Leave room</button>`;
        $('roomCode').addEventListener('click', () => {
          try { navigator.clipboard.writeText(N.code); $('copyTip').textContent = 'Copied!'; } catch (e) { /* clipboard blocked */ }
        });
        if (N.isHost) $('pubToggle').addEventListener('change', (e) => {
          s.pubRoom = e.target.checked; SS.Save.save(); SS.Audio.uiClick();
          N.setPublic(e.target.checked).then(() => { if (tab === 'online') renderTab(); });
          renderTab();
        });
        $('leaveRoom').addEventListener('click', () => { N.leave(); netMsg = ''; refreshTop(); renderTab(); });
      }
    } else if (tab === 'contracts') { // rank, contracts and medals (js/progress.js)
      if (SS.Prog) SS.Prog.render(body, {
        rerender: () => { const st = body.scrollTop; renderTab(); body.scrollTop = st; }, refreshTop,
        goShop: (v) => { SS.Audio.uiClick(); tab = 'shop'; menu.shopTab = v; renderTab(); body.scrollTop = 0; },
      });
      pgNews();
    } else if (tab === 'settings') {
      body.innerHTML = '<div id="bgPick"></div><div class="cols"></div>'; renderBackdrops($('bgPick')); renderSettings(body.lastElementChild); // (columns in the vault)
    } else if (tab === 'account') {
      if (SS.Cloud) SS.Cloud.render(body);
    } else if (tab === 'wardrobe' || tab === 'shop') {
      const shop = tab === 'shop', view = shop ? (menu.shopTab = menu.shopTab || 'chests') : (menu.wslot = menu.wslot || 'outfits');
      const chips = shop ? [['chests', '✦ Chests'], ['charms', '⛩ Charms'], ['sprays', '🎨 Sprays'], ['outfits', 'Outfits'], ['gear', 'Headgear'], ['back', 'Back'], ['pets', 'Pets']] : [['outfits', 'Outfits'], ['gear', 'Headgear'], ['back', 'Back'], ['pets', 'Pets'], ['skins', '✦ Weapon skins']];
      const head = `<div class="chips">${chips.map(([v, l]) => `<button class="chip ${view === v ? 'on' : ''}" data-view="${v}">${l}</button>`).join('')}</div>`;
      if (view === 'chests') renderChests(body, s, head);
      else if ((view === 'charms' || view === 'sprays') && SS.Market) SS.Market.renderShop(body, s, head, view, () => { const st = body.scrollTop; refreshTop(); renderTab(); body.scrollTop = st; }, menuToast); // omamori and spray tags (js/market.js)
      else if (view === 'skins') renderSkins(body, s, head);
      else if (view === 'pets' && SS.PETS) renderPets(body, s, shop, head);
      else renderCosmetics(body, s, view, shop, head);
      body.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { SS.Audio.uiClick(); if (shop) menu.shopTab = b.dataset.view; else menu.wslot = b.dataset.view; renderTab(); body.scrollTop = 0; }));
      body.querySelectorAll('[data-goshop]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); SS.Audio.uiClick(); tab = 'shop'; menu.shopTab = b.dataset.goshop; renderTab(); body.scrollTop = 0; }));
      body.querySelectorAll('[data-gowar]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); SS.Audio.uiClick(); tab = 'wardrobe'; menu.wslot = b.dataset.gowar; renderTab(); body.scrollTop = 0; }));
    } else if (tab === 'upgrades') {
      body.innerHTML = `<h2>Perks</h2>` + SS.UPGRADES.map((u) => {
        const lv = s.upg[u.id], max = lv >= u.prices.length, price = u.prices[lv];
        return `<div class="upg"><div class="ic">${u.icon}</div><div class="info"><h3>${u.name}</h3><p>${u.desc}</p>
          <div class="pips">${u.prices.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
          <button class="btn ${max ? '' : 'go'}" data-upg="${u.id}" ${max ? 'disabled' : ''}>${max ? 'MAX' : `${price} ¢`}</button></div>`;
      }).join('');
      body.querySelectorAll('[data-upg]').forEach((b) => b.addEventListener('click', () => buyUpgrade(b.dataset.upg, b)));
    } else {
      body.innerHTML = `<div class="cols"><h2>How to survive</h2>
        <ul class="help">
          <li><kbd>WASD</kbd> move · <kbd>Shift</kbd> sprint · <kbd>Space</kbd> jump · <kbd>C</kbd> crouch (while sprinting: slide) · <kbd>Mouse</kbd> aim</li>
          <li><kbd>LMB</kbd> shoot · <kbd>RMB</kbd> aim down sights · <kbd>R</kbd> reload · <kbd>I</kbd> inspect your weapon</li>
          <li><kbd>E</kbd> pick up / Mystery Box · <kbd>1</kbd><kbd>2</kbd> / <kbd>Q</kbd> / wheel swap</li>
          <li><kbd>X</kbd> throw · <kbd>N</kbd> pick what to throw: <b>Widow's Cocktail</b> sets the floor on fire, the <b>Dinner Bell</b> calls the dead to it and then goes off, <b>Grave Salt</b> draws a circle they cannot cross. New ones every wave and from ammo boxes</li>
          <li><kbd>V</kbd> knife · <kbd>G</kbd> Shockwave · <kbd>B</kbd> Make It Rain · <kbd>T</kbd> spray tag · <kbd>H</kbd> emotes · <kbd>Y</kbd> first / third person · <kbd>Esc</kbd> pause</li>
        </ul>
        <p><b>Phone / tablet:</b> hold the phone sideways. Drag on the left side to walk (push to the edge to sprint), drag on the right side to look around. Hold <b>FIRE</b> to shoot (you can drag it to aim), tap <b>AIM</b> to zoom, tap <b>⤒</b> to jump, tap <b>🎨</b> to spray your tag. Aiming pulls a little toward the nearest zombie. On iPhone, tap Share → <b>Add to Home Screen</b> for real fullscreen.</p>
        <p>Zombies come in waves. Wave 1 has 5 of them. Every wave brings more, and they get tougher. Runners show up from wave 3, and a Brute leads every 5th wave.</p>
        <p><b>Headshots</b> deal 2.5× damage and blow heads off. Shoot limbs to tear them off. Wreck both legs and they crawl.</p>
        <p><b>🏮 The Night Peddler:</b> after every wave a tall masked merchant rolls his lantern cart to a new spot on the map (look for the column of light) and lays three of his wares on the counter. Stand at the counter, look at one and press <kbd>E</kbd>. <b>Hired Gun</b> (2000): for 25 s someone in the dark behind you shoots them in the head. <b>Bribe the Dead</b> (1500): the next one to come close takes your coin and fights on your side for 40 s. <b>Blood Bond</b> (1000): he pays you 1800 two waves later, unless you go down first. <b>Bounty</b> (750): he hangs a red lantern on one of them; kill it within 60 s for 2500. <b>Will-o'-Wisp</b> (250): a ghost light leads you to the Mystery Box and waits at any door you still have to buy. <b>Love Letter</b> (1200): for 60 s whatever hits you is cut down by someone who loves you very much, and you take half the damage. One of each per visit.</p>
        <p><b>⛩ Omamori and 🎨 spray tags</b> (Shop, for coins): carry a charm into a match and it blesses that one match: Fortune (+25% points), Warding (the first hit of every wave does nothing), Long Life (+50 max health), Study (+50% XP), Safe Travels (faster, and sprinting tires you less) or Certain Victory (your first box spin is free). Spray tags are yours to keep: press <kbd>T</kbd> to paint the one you wear on the wall or floor in front of you, where your team sees it too.</p>
        <p><b>Mystery Box:</b> every map has a glowing box, dressed for its map (a circus trunk on the pier, a gift box in Kaltenberg, a horned box in Hellmouth...). Walk up and press <kbd>E</kbd> to spend <b>950 points</b> on a random weapon (you earn points for every hit and kill). Take it before it sinks back. If a grinning doll pops out, you get your points back and the box moves somewhere else.</p>
        <p><b>✦ Wonder weapons:</b> every map hides one in its Mystery Box, and you can only get it there: the Wraith Lantern (Hollow Manor), Detention Coil (Midnight School), Thornmother (Whispering Woods), Atomizer X-9 (Ashfall Acres), Kitsune Fan (Sakura Shrine), The Ripper (Slaughterhouse 9), Shock Therapy (Ward 13), the Hellfire Skull (Hellmouth and Gehenna), the Cryo Lance (Ravenmoor), Dead Air (Nattmark), Silent Night (Kaltenberg), the Party Crasher (Midway of the Damned) and the Glassblower (Saint Vesper). Each one shoots something different. One more is not in any box: it is the prize for a secret.</p>
        <p><b>Melee on the walls:</b> every map has two melee weapons hanging on its walls (Machete, Nail Bat, Crowbar, Lead Pipe, Butcher's Cleaver, Fire Axe, Katana, Sledgehammer, Reaper Scythe), and a <b>Chainsaw</b> (1500): it pull-starts when you take it out, and holding fire revs it and cuts through everything in front of you. Walk up, press <kbd>E</kbd> and pay with points. Hold it like a gun: fire swings it through several zombies at once, aim high for heads.</p>
        <p><b>✦ One of a kind:</b> any Mystery Box, on any map, can also give you something nobody should be able to shoot with. <b>The Jackpot</b>: what the reels stop on is what comes out next, and three sevens pay out to the whole room. <b>Say Cheese</b>: whoever is in the picture holds still, and when it is developed they are finished. <b>Dead Beat</b>: shoot on the beat, when the ring closes. <b>The Claw</b>: takes them up, drops them, and sometimes drops you a prize. <b>Dear John</b>: every bullet types a letter; the end of a line sweeps the room and the end of the letter clears it. <b>Catch of the Day</b>: reel one in through all the others and weigh it.</p>
        <p><b>✦ Odd things on the walls:</b> most maps have a fourth plaque. <b>Walk the Dog</b> (900): press fire again just as the yo-yo comes back. <b>Snip Snap</b> (1100): cut along the dotted line. <b>The Encore</b> (1200): eight hits without a break are the solo. <b>Full Stop</b> (1300): every third swing sends them flying, and it measures how far. <b>The Carousel</b> (1400): hold fire to whirl it, let go to throw it.</p>
        <p><b>Melee specials:</b> kills you make with a melee weapon fill the meter above its name. When it glows, hold <kbd>RMB</kbd> (the aim button on a phone) to unleash it: the Machete's <i>Red Mile</i> blinks you through the horde, the Nail Bat's <i>Grand Slam</i> sends them flying into each other, the Crowbar's <i>Pry the Gate</i> opens the floor under them, the Lead Pipe's <i>Death Knell</i> rings out and dazes them, the Cleaver's <i>Return to Sender</i> flies out and back, the Fire Axe's <i>Backdraft</i> rolls a wall of fire, the Katana's <i>Quiet Moon</i> cuts everything in sight at once, the Sledgehammer's <i>Meteor</i> crashes down in a ring of rock spikes, and the Reaper Scythe's <i>Danse Macabre</i> circles you with ghost scythes that heal you as they reap.</p>
        <p><b>✦ Rank and contracts:</b> everything you do in a match earns XP, and XP raises your rank (50 ranks, each with its own emblem; every rank pays coins, every fifth a chest key that opens any chest in the Shop for free). Medals pop up for multi-kills, headshot runs, long shots, close calls and waves without a scratch. Every day brings three new contracts (and every week one more): finish them for coins and XP, and finish one every day to build a streak that makes them pay more. Your first match of the day earns double XP.</p>
        <p><b>✦ Secrets:</b> every map hides one small secret somewhere off the beaten path. Some want to be used, some want to be shot, and one only wants you to stand still for a while. Find one and its map card gets a ✦.</p>
        <p><b>New zombies:</b> Spitters spit acid from range, Stalkers pounce on all fours, Bombers explode, and Riot zombies' armor shrugs off bullets: aim for the head. Bosses have far more health, new tricks, and below 40% they turn enraged and call for help.</p>
        <p><b>Hellmouth:</b> the cracked craters are fire vents. They rumble and steam, then throw up a column of fire: it burns you, and it sets zombies alight too, so lead them across.</p>
        <p><b>Ashfall Acres, Sakura Shrine, Scarecrow Hollow, Hadal Station:</b> four that kill for you if you let them. At Ashfall the siren gives you twenty seconds to get under a roof before the flash. At the Shrine, ring the bell in the tower with E: it lays the dead around it down, and then needs a minute. In the Hollow, start the harvester with E and lead them onto its lane. On the Station, turn the valve in the pumps or the cold store four times when the hull gives, before the sea is up to your waist. Each pays with a weapon if you keep at it.</p>
        <p><b>Midnight School, Slaughterhouse 9:</b> two more that want something from you. At the School the chalk writes by itself: do what it says until the bell and you get a gold star, five and the headmaster rewards you. At the Slaughterhouse a siren starts the shift: kill near the overhead line and it hangs them up for you. Meet the quota before the whistle, three times, and your wages are by the night manager's desk.</p>
        <p><b>Hollow Manor, Whispering Woods, Ward 13:</b> each keeps a promise if you play along. The Manor's servants' bells name a room: be there before the bell stops, seven times over. The white stag in the Woods walks to the standing stones only while somebody walks beside it, three times. The Ward's main breaker is in the basement; after that the bell brings medication time, when the dead stand still and a cup is waiting at reception. Take four.</p>
        <p><b>Gehenna:</b> the iron grates are spike traps. They rattle and glow red, then spikes punch up through whoever stands on them: jump to clear them, or lead the horde across.</p>
        <p><b>Nattmark:</b> walk onto a staircase, a hatch or a ladder (and the metro stairs on the street) to go to another floor or under the city. Locked doors open for points (stand at the door, press <kbd>E</kbd>): there is always a longer way around. On the bigger maps you buy a whole <b>area</b>: pay once and every door into it opens. Some walls are cracked: shoot or hit them until they give and find what is hidden behind.</p>
        <p>Zombies no longer drop weapons, and drops are rare now (about 3 kills in 100): ammo, medkits, <span style="color:#8ab4ff">Kevlar Vests</span> (armor), <span style="color:#6aff6a">Adrenaline</span> (faster, no stamina loss, healing), <span style="color:#ff3030">Blood Fury</span> (2× damage), <span style="color:#ffc020">Blood Money</span> (2× points), the <span style="color:#9fd8ff">Stopped Clock</span> (the dead crawl), the <span style="color:#ffa040">Bottomless Mag</span> (no reloading) and <span style="color:#ff5a1a">Last Rites</span> (everything near the cross burns). Bosses always drop a medkit, ammo and Blood Money.</p>
        <p><b>Shockwave</b> (perk): press <kbd>G</kbd> to blast nearby zombies away and stagger them.</p>
        <p><b>Perk drinks:</b> every map has old vending machines against its walls. Walk up, press <kbd>E</kbd> and pay points for a drink: <b>Lazarus Fizz</b> (solo: get back up when you die), <b>Ironhide Stout</b> (more health), <b>Quicksilver Soda</b> (fast reloads), <b>Hammerfall Ale</b> (faster fire), <b>Jackrabbit Juice</b> (faster, longer sprint), <b>Third Hand Tonic</b> (a third weapon), <b>Bloodwine</b> (kills heal you), <b>Phantom Phosphate</b> (at low health the dead lose you for a moment) and <b>Lucky Seven Sarsaparilla</b> (every 7th shot is free and hits three times as hard). You can hold four, and you lose them when you go down.</p>
        <p><b>Midway of the Damned</b> (reworked and bigger): buy your way through the pier gate by gate, past the turnstiles and the carousel into the funhouse, the arcade, the big top, the ghost train, the wheel dock and out to the end of the pier. Mind the gaps in the boards, and the coffins on the ghost train. Madame Vesna reads your fortune for 500 points, and the strongman's bell has not rung in forty years: something on this pier has to be shot first.</p>
        <p><b>Every map has its own dead:</b> devils in Hellmouth, the flayed damned in Gehenna, shrine spirits at the Sakura Shrine, draugr in Nattmark, frozen carollers in Kaltenberg, patients in Ward 13 and more. <b>Rarer guns look it:</b> Rusty guns are rusted through, Wicked ones glow with purple filigree, and Bloodforged ones are engraved in gold with bone grips and veins of fire.</p>
        <p><b>Kill chain:</b> every kill within a few seconds of the last adds a link. From 3 links on kills pay more, up to double at 70, and the window gets shorter as the chain grows. Take too long, or go down, and it breaks; clear the wave and it is banked. Your longest one is kept.</p>
        <p><b>Nightly Run:</b> one special match a night with a set map, weapon and curse, the same for everybody, played alone. Your weapon never runs dry and comes back stronger every second wave. Reach wave 4, 8 and 12 for the bronze, silver and gold seal. Go in as often as you like: the best run counts.</p>
        <p><b>Weapon mastery:</b> (menu, Progress) kills level the weapon you made them with, up to level X, and unlock six camos for that weapon: 25 kills, 75 kills, 40 headshot kills, 160 kills, 3 boss kills, and the last one for all of them and level X.</p>
        <p><b>Book of the Dead:</b> (menu, Progress) 34 pages in four chapters. A page fills as you kill that kind, or when you find the secret of that map. A full chapter pays coins and an item you can get nowhere else.</p>
        <p><b>Game modes:</b> pick one beside the poster of the map. <b>Chaos</b> stacks new curses on every wave (sprinters, giants, blackout, gun roulette...) and every few seconds something else goes wrong: they dance, it rains people, left is right, the floor burns. <b>Gun Game</b> moves you up a ladder of guns with every few kills. <b>Headhunter</b>: only headshots really hurt. <b>Blitz</b>: no rest, double points. <b>Hardcore</b>: no regeneration, harder hits, rarer drops. Harder modes pay more coins.</p>
        <p><b>Account</b> (optional): create an account with an email and a password and your save is kept in the cloud. Log in with it on your phone, in the browser or in the desktop app and you play on with the same coins, outfits, perks and records. If a device already has other progress, the game asks which save to keep. Without an account everything stays on this device as before.</p>
        <p><b>Wardrobe:</b> everything you own: Outfits (filter Boys / Girls), Headgear, Back (packs, banners, a raven, wings) and Weapon skins. Masks only hide headgear that would clash with them: cards marked <i>hidden by your mask</i> will not show with your current outfit.</p>
        <p><b>Shop:</b> everything you do not own yet. Buy something and you wear it at once, and it moves to the Wardrobe. Looks that were only another one in a different colour are one look now: if you owned them, you own the one they became and got back the coins you paid for them.</p>
        <p><b>✦ Weapon skins:</b> the Shop's nine chests (Gothic, Sinister, Cute, Spectral, Neon, Toxic, Frostbite, Infernal, Midway) cost 1000 ¢ each and hold one skin from that collection you do not have yet: <span style="color:#4a9cff">Rare</span> 69%, <span style="color:#b45aff">Epic</span> 24%, <span style="color:#ffb02a">Legendary</span> 6% or <span style="color:#ff3048">Mythic</span> 1.5%. Every collection has one Mythic skin, and it builds a whole model of its own round the gun (an organ with a rose window, a living maw with an eye, fairy wings, a ghost lantern, hologram rings, toxic canisters, an ice wyrm's skull, a demon's skull, a Ferris wheel) that moves and answers every shot, leaves a trail along every shot and has its own kill effect and sounds. A skin repaints the whole gun, down to the grip panels, pads, trim and slots, and gives it a swinging charm, an aura, its own muzzle flash and tracers, sounds on every shot, kill and equip, and an effect on every kill. In the Wardrobe's Weapon skins slot, wear one on every weapon or give each weapon its own (melee weapons share one). Wonder weapons keep their look. Your teammates see and hear your skins.</p>
        <p>When you die, kills, headshots and waves reached turn into coins (¢) for the Shop and for perks.</p>
        <p><b>Online co-op (2–4 players, free):</b> one player opens <b>Play online → Create a room</b> and sends the 5-letter code. Friends open the same game link, go to <b>Play online → Join with a code</b>. The host picks the map. If you go down, a teammate revives you by holding <kbd>E</kbd>. Press <kbd>Enter</kbd> or <kbd>T</kbd> to chat (on phones tap 💬). The match ends when the whole squad is down.</p>
        <button class="btn small" id="resetSave">Reset save data</button></div>`;
      $('resetSave').addEventListener('click', () => { if (confirm('Erase all coins, items and progress?')) { SS.Save.reset(); resetPreview(); refreshTop(); renderTab(); } });
      if (SS.Manual) SS.Manual.render(body); // sorted into chapters (js/manual.js)
    }
    syncGun();
  }

  // ================= Wardrobe and Shop =================
  // Outfits, headgear and back items: the Wardrobe shows what you own, the Shop sells everything else. Buy something and
  // it moves over to the Wardrobe (and you are wearing it).
  function renderCosmetics(body, s, kind, shop, head) {
    const SLOT = { outfits: 'outfit', gear: 'gear', back: 'back' };
    const has = (k, id) => s.owned[k].includes(id), earned = new Set([...SS.OUTFITS, ...SS.GEAR, ...SS.BACK].filter((x) => x.earned).map((x) => x.id)), here = (k, id) => has(k, id) !== shop && !(shop && earned.has(id)); // belongs on this page (what the Book of the Dead and a prestige give is never sold)
    const state = (k, v) => (s.equip[SLOT[k]] === v.id ? 'Equipped' : has(k, v.id) ? 'Owned' : `${v.price} ¢`);
    const stCls = (t) => (t === 'Equipped' ? 'eq' : t === 'Owned' ? 'own' : 'buy');
    const swatch = (o) => `<i style="background:${hexs(o.hair[0])}"></i><i style="background:${hexs(o.top[0])}"></i><i style="background:${hexs(o.skirt || o.legs[0])}"></i>`;
    const myOutfit = SS.OUTFITS.find((o) => o.id === s.equip.outfit) || SS.OUTFITS[0];
    const card = (k, it) => {
      const owned = has(k, it.id), eq = s.equip[SLOT[k]] === it.id, st = state(k, it);
      const hid = k === 'gear' && it.id !== 'none' && !SS.gearFits(myOutfit, it.id);
      const icon = SS.Pics && it.id !== 'none' ? `<div class="lk"><img data-look="${k}:${it.id}" alt=""></div>` : k === 'outfits' ? `<div class="swatch">${swatch(it)}</div>` : `<div class="emoji">${it.icon}</div>`; // (its portrait: js/portraits.js)
      return `<div class="item ${eq ? 'eq' : ''} ${owned ? 'own' : ''} c-${SS.colOf(it)} ${hid ? 'hid' : ''}" data-kind="${k}" data-id="${it.id}">${it.isNew && !owned ? '<em class="it-new">NEW</em>' : ''}${icon}<div class="nm">${it.name}</div>${hid ? '<div class="cwn">hidden by your mask</div>' : ''}
        <div class="pr" data-st="${stCls(st)}">${st}</div></div>`;
    };
    let any = false;
    const sec = (cls, title, tip, k, list) => { const l = list.filter((x) => here(k, x.id)); if (!l.length) return ''; if (l.some((x) => x.id !== 'none')) any = true; return `${title ? `<h2 class="${cls}">${title}</h2>` : ''}${tip ? `<p class="tip">${tip}</p>` : ''}<div class="grid">${l.map((x) => card(k, x)).join('')}</div>`; };
    // one section per collection (Carnival, Gothic, Sinister, Nightmares, Everyday, Anime), the new pieces first
    const cols = (k, list) => SS.COLLECTIONS.map((C) => sec(C.cls + '-h', C.name + (C.isNew ? ' <span>new</span>' : ''), k === 'outfits' ? C.tip : '', k, list.filter((x) => SS.colOf(x) === C.id).sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0)))).join('');
    const wb = (menu.wbody = menu.wbody || 'all'), chip = (v, label) => `<button class="chip ${wb === v ? 'on' : ''}" data-wb="${v}">${label}</button>`;
    let html = head; const fd = s.folded;
    if (fd) html += `<div class="fold"><p><b>${fd.n} thing${fd.n > 1 ? 's' : ''} you owned looked the same as something else.</b> You own the one ${fd.n > 1 ? 'they' : 'it'} became${fd.coins ? `, and <b>${fd.coins.toLocaleString('en-US')} ¢</b> came back to you` : ''}.</p><button class="btn small" id="foldOk">Good</button></div>`;
    if (kind === 'outfits') {
      const fit = (o) => wb === 'all' || (wb === 'f') === (o.body === 'f'), base = SS.OUTFITS.filter(fit);
      html += `<div class="chips sub">${chip('all', 'Everyone')}${chip('m', 'Boys')}${chip('f', 'Girls')}</div>`;
      html += cols('outfits', base);
    } else if (kind === 'gear') {
      html += `<p class="tip">Masks hide what would clash with them: a full mask hides all headgear, face masks keep crowns and horns.</p>`;
      html += sec('', '', '', 'gear', SS.GEAR.filter((g) => g.id === 'none')) + cols('gear', SS.GEAR.filter((g) => g.id !== 'none'));
    } else {
      html += `<p class="tip">Worn on your back: packs, banners, cages, a raven, and wings. In third person the wings fold so they never block your aim.</p>`;
      html += sec('', '', '', 'back', SS.BACK.filter((b) => b.id === 'none')) + cols('back', SS.BACK.filter((b) => b.id !== 'none'));
    }
    const what = { outfits: 'outfits', gear: 'headgear', back: 'back items' }[kind];
    if (!any) html += shop ? `<div class="empty"><p>You own every one of the ${what}${kind === 'outfits' && wb !== 'all' ? ' here' : ''}.</p><button class="btn go" data-gowar="${kind}">To the Wardrobe</button></div>`
      : `<div class="empty"><p>No ${what} of your own here yet.</p><button class="btn go" data-goshop="${kind}">Open the Shop</button></div>`;
    else html += shop ? `<p class="tip">${SS.Touch.enabled ? 'Tap' : 'Hover to try it on, click'} to buy. What you buy goes on at once and moves to your <a href="#" data-gowar="${kind}">Wardrobe</a>.</p>`
      : `<p class="tip">Only what you own is here: the rest waits in the <a href="#" data-goshop="${kind}">Shop</a>. ${SS.Touch.enabled ? 'Tap to wear.' : 'Hover to preview, click to wear.'}</p>`;
    body.innerHTML = html; if (SS.Pics) SS.Pics.fill(body); if (fd) $('foldOk').addEventListener('click', () => { SS.Audio.uiClick(); delete s.folded; SS.Save.save(); renderTab(); });
    body.querySelectorAll('[data-wb]').forEach((b) => b.addEventListener('click', () => { SS.Audio.uiClick(); menu.wbody = b.dataset.wb; renderTab(); }));
    const tryOn = (k, id) => { menu.showBack = k === 'back' && id !== 'none'; setPreview(k === 'outfits' ? id : s.equip.outfit, k === 'gear' ? id : s.equip.gear, k === 'back' ? id : s.equip.back); };
    body.querySelectorAll('.item').forEach((el) => {
      const k = el.dataset.kind, id = el.dataset.id;
      const soon = (f) => { clearTimeout(menu.tryT); menu.tryT = setTimeout(f, 110); }; // (dressing somebody takes a moment: only for a card the pointer rests on, not for each one it crosses)
      el.addEventListener('mouseenter', () => soon(() => { if (el.isConnected) tryOn(k, id); }));
      el.addEventListener('mouseleave', () => soon(resetPreview));
      el.addEventListener('click', () => buyOrEquip(k, id, el));
    });
  }
  // Companions: somebody small who comes along (js/pets.js)
  function renderPets(body, s, shop, head) {
    const own = (id) => s.owned.pets.includes(id), list = SS.PETS.filter((p) => own(p.id) !== shop);
    const card = (p) => { const eq = s.equip.pet === p.id, ow = own(p.id), st = eq ? 'With you' : ow ? 'Take along' : `${p.price} ¢`; return `<div class="item pet ${eq ? 'eq' : ''} ${ow ? 'own' : ''}" data-pet="${p.id}">${p.isNew && !ow ? '<em class="it-new">NEW</em>' : ''}<div class="pt-ic">${p.id === 'none' ? '<b>—</b>' : `<img data-pic="${p.id}" alt="">`}</div><div class="nm">${p.name}</div><div class="cwn">${p.kind || ''}</div><p class="pt-d">${p.desc}</p><div class="pr" data-st="${eq ? 'eq' : ow ? 'own' : 'buy'}">${st}</div></div>`; };
    body.innerHTML = head + `<p class="tip">${shop ? 'Somebody small who comes along. They warn you about what is behind you, bring you things between waves, and like to be petted. Nothing can hurt them.' : 'Pick who comes along. Look down at them and press <kbd>E</kbd> to pet them.'}</p>` + (list.length ? `<div class="grid pets">${list.map(card).join('')}</div>` : `<div class="empty"><p>All of them live with you now.</p><button class="btn go" data-gowar="pets">To the Wardrobe</button></div>`)
      + (list.length ? `<p class="tip">${shop ? 'Whoever you buy comes along at once and moves to your <a href="#" data-gowar="pets">Wardrobe</a>.' : 'The others wait in the <a href="#" data-goshop="pets">Shop</a>.'}</p>` : '');
    body.querySelectorAll('[data-pic]').forEach((im) => SS.petPic(im.dataset.pic, (u) => { im.src = u; im.classList.add('on'); }));
    body.querySelectorAll('[data-pet]').forEach((el) => { const id = el.dataset.pet, p = SS.petOf(id);
      el.addEventListener('mouseenter', () => setPet(id)); el.addEventListener('mouseleave', () => setPet(s.equip.pet || 'none'));
      el.addEventListener('click', () => { SS.Audio.init(); let bought = false; if (!own(id)) { if (s.coins < p.price) { SS.Audio.deny(); el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return; } s.coins -= p.price; s.owned.pets.push(id); SS.Audio.coin(); bought = true; }
        s.equip.pet = id; SS.Save.save(); N.updateMe(); const st = body.scrollTop; setPet(id); refreshTop(); renderTab(); body.scrollTop = st; if (id !== 'none') { if (menu.pet) menu.pet.cheer(); if (bought) menuToast(`${p.name} comes with you from now on.`); } }); });
  }
  // Weapon skins you own, put on every weapon at once or weapon by weapon (melee weapons as one group)
  const wTypes = () => [...Object.keys(SS.WEAPONS).filter((k) => !SS.WEAPONS[k].wonder && !SS.WEAPONS[k].melee), 'melee'];
  const W_SHORT = { all: 'All weapons', pistol: 'Pistol', revolver: 'Revolver', smg: 'SMG', shotgun: 'Shotgun', rifle: 'Rifle', lmg: 'LMG', dbarrel: 'Double barrel', sniper: 'Marksman', battle: 'Battle rifle', melee: 'Melee' };
  const wName = (t) => W_SHORT[t] || SS.WEAPONS[t].name;
  function skinCard(k, on) {
    const R = SS.SKIN_RARITY[k.rar], C = SS.SKIN_CATS.find((c) => c.id === k.cat) || (k.prestige ? { icon: '', name: 'Prestige ' + SS.Prestige.ROMAN[k.prestige], color: '#e8b850' } : k.way ? { icon: '', name: 'The Way Out', color: '#ffe0a8' } : 0) || { icon: '', name: SS.WEAPONS[k.mastery].name, color: '#d8b468' };
    return `<div class="item skin r-${k.rar} own ${on ? 'eq' : ''}" data-skin="${k.id}" style="--rc:${R.css};--cc:${C.color}"><img class="sk-ic" data-ic="${k.id}" alt="">
      <div class="nm">${k.name}</div><div class="cwn">${C.icon} ${C.name} · <b>${R.name}</b></div><div class="pr" data-st="${on ? 'eq' : 'own'}">${on ? 'Equipped' : 'Equip'}</div></div>`;
  }
  function renderSkins(body, s, head) {
    const map = s.equip.wskins, tg = (menu.wtarget = menu.wtarget || 'all'), mine = SS.WSKINS.filter((k) => s.owned.wskins.includes(k.id)), M = SS.Mastery, camo = tg === 'all' ? [] : Object.keys(SS.WEAPONS).filter((t) => (tg === 'melee' ? SS.WEAPONS[t].melee : t === tg)).flatMap((t) => M.camos(t).filter((c) => c.done).map((c) => SS.WSKIN[c.sk]));
    const pt = previewType(tg), set = map[tg], nameOf = (v) => (SS.WSKIN[v] ? SS.WSKIN[v].name : 'no skin');
    let html = head;
    const prs = SS.Prestige ? SS.Prestige.skins() : [], wys = SS.Ways && SS.Ways.skins ? SS.Ways.skins() : [];
    if (!mine.length && !prs.length && !wys.length && !Object.keys(SS.WEAPONS).some((t) => M.camos(t).some((c) => c.done))) {
      body.innerHTML = html + `<div class="empty"><p>You have no weapon skins yet.</p><p class="tip">Every chest in the Shop costs ${SS.SKIN_PRICE} ¢ and holds one Rare, Epic, Legendary or (if you are lucky) Mythic skin: its own look, glow, charm, aura, muzzle flash, tracers, sounds and kill effect.</p><button class="btn go" data-goshop="chests">Open the Shop</button></div>`;
      return;
    }
    const over = wTypes().filter((t) => map[t] !== undefined).map((t) => `${wName(t)}: <b>${nameOf(map[t])}</b>`);
    const plainAll = tg === 'all' && !SS.WSKIN[set], inherited = tg === 'melee' ? map.all : map.all; // what "same as all" means here
    html += `<p class="tip sk-sum">Every weapon: <b>${nameOf(map.all)}</b>${over.length ? ' · ' + over.join(' · ') : ''}. Wonder weapons keep their own look.</p>
      <div class="chips sub wt">${['all', ...wTypes()].map((t) => `<button class="chip ${t === tg ? 'on' : ''} ${t !== 'all' && map[t] !== undefined ? 'set' : ''}" data-wt="${t}">${wName(t)}</button>`).join('')}</div>
      <p class="tip sk-desc" id="skDesc">${tg === 'all' ? 'Pick a skin for every weapon at once, or pick a weapon above to give it its own.' : `The ${wName(tg)} wears ${set === undefined ? 'the same as every weapon' : nameOf(set)}.`}</p>
      <div class="grid skins">
        <div class="item own ${set === 'none' || plainAll ? 'eq' : ''}" data-skin="none"><div class="emoji">∅</div><div class="nm">No skin</div><div class="cwn">the plain gun</div><div class="pr">${set === 'none' || plainAll ? 'Equipped' : 'Equip'}</div></div>
        ${tg === 'all' ? '' : `<div class="item own ${set === undefined ? 'eq' : ''}" data-skin="inherit"><div class="emoji">↺</div><div class="nm">Same as all</div><div class="cwn">${nameOf(inherited)}</div><div class="pr">${set === undefined ? 'Equipped' : 'Equip'}</div></div>`}
      </div>`;
    if (prs.length) html += `<h2 class="sk-h" style="--cc:#e8b850">Prestige</h2><div class="grid skins">${prs.map((k) => skinCard(k, set === k.id)).join('')}</div>`; // (js/prestige.js)
    if (wys.length) html += `<h2 class="sk-h" style="--cc:#ffe0a8">The Way Out</h2><div class="grid skins">${wys.map((k) => skinCard(k, set === k.id)).join('')}</div>`; // (js/waygifts.js)
    if (camo.length) html += `<h2 class="sk-h" style="--cc:#d8b468">Mastery</h2><div class="grid skins">${camo.map((k) => skinCard(k, map[k.mastery] === k.id)).join('')}</div>`; // (js/mastery.js)
    for (const C of SS.SKIN_CATS) {
      const l = mine.filter((k) => k.cat === C.id); if (!l.length) continue;
      html += `<h2 class="sk-h" style="--cc:${C.color}">${C.icon} ${C.name}</h2><div class="grid skins">${l.map((k) => skinCard(k, set === k.id)).join('')}</div>`;
    }
    const left = SS.WSKINS.length - mine.length;
    html += `<p class="tip">${left ? `${left} more skin${left > 1 ? 's' : ''} to find in the <a href="#" data-goshop="chests">Shop</a>'s chests.` : 'You have every skin there is.'} ${SS.Touch.enabled ? 'Tap to put it on.' : 'Hover to see it on the gun, click to put it on.'}</p>`;
    body.innerHTML = html;
    body.querySelectorAll('img[data-ic]').forEach((im) => SS.Skins.iconLater(im.dataset.ic, (u) => { im.src = u; }));
    body.querySelectorAll('[data-wt]').forEach((b) => b.addEventListener('click', () => { SS.Audio.uiClick(); menu.wtarget = b.dataset.wt; const st = body.scrollTop; renderTab(); body.scrollTop = st; }));
    const as = (v) => { if (v === 'inherit') { const m = Object.assign({}, map); delete m[tg]; return skinOn(pt, m); } return v === 'none' ? null : v; };
    const desc = $('skDesc'), desc0 = desc.innerHTML;
    body.querySelectorAll('[data-skin]').forEach((el) => {
      const v = el.dataset.skin, k = SS.WSKIN[v];
      el.addEventListener('mouseenter', () => { setPreviewGun(k && k.mastery ? k.mastery : pt, as(v)); if (k) desc.innerHTML = `<b style="color:${SS.SKIN_RARITY[k.rar].css}">${k.name}</b> — ${k.desc}`; });
      el.addEventListener('mouseleave', () => { syncGun(); desc.innerHTML = desc0; });
      el.addEventListener('click', () => {
        SS.Audio.init(); SS.Audio.uiClick();
        if (k && k.mastery) map[k.mastery] = v; else { if (v === 'inherit') delete map[tg]; else map[tg] = v; if (tg === 'melee') for (const t in SS.WEAPONS) if (SS.WEAPONS[t].melee) delete map[t]; } // (a camo is one weapon's own)
        SS.Save.save(); N.updateMe();
        if (k) SS.Skins.equipSound(v, 0.6);
        const st = body.scrollTop; renderTab(); body.scrollTop = st;
      });
    });
  }
  // The chests: one per collection, 1000 ¢ each, one skin you do not have yet from that collection
  function renderChests(body, s, head) {
    const owned = s.owned.wskins, RAR = SS.SKIN_RARITY, r = (k) => `<b style="color:${RAR[k].css}">${RAR[k].name}</b>`;
    const keys = SS.Prog ? SS.Prog.keys() : 0;
    let html = head + (keys ? `<p class="pg-keys">🗝 You have <b>${keys} chest key${keys > 1 ? 's' : ''}</b> from your rank and contracts: the next chest you open is free.</p>` : '') + `<p class="tip">A chest costs <b>${SS.SKIN_PRICE} ¢</b> and holds one weapon skin from its collection that you do not have yet: ${r('rare')}, ${r('epic')}, ${r('legendary')} or, very rarely, ${r('mythic')}. A skin repaints the gun and gives it a charm, an aura, its own muzzle flash, tracers and sounds, and a kill effect. Wear them from the <a href="#" data-gowar="skins">Wardrobe</a>.</p><div class="chests">`;
    for (const C of SS.SKIN_CATS) {
      const all = SS.WSKINS.filter((k) => k.cat === C.id), got = all.filter((k) => owned.includes(k.id)).length, done = got === all.length, od = SS.Skins.odds(C.id, owned);
      const fresh = all.some((k) => k.isNew && !owned.includes(k.id)); // a skin just added to an older collection
      html += `<div class="chest ${done ? 'done' : ''}" style="--c:${C.color}">${(C.isNew || fresh) && !done ? '<em class="ch-new">NEW</em>' : ''}
        <div class="ch-top"><i class="ch-ic">${C.icon}</i><div><h3>${C.name}</h3><small>${got} / ${all.length} collected</small></div></div>
        <p>${C.desc}</p>
        <div class="ch-skins">${all.map((k) => `<span class="ch-sk r-${k.rar} ${owned.includes(k.id) ? 'got' : ''}" data-sk="${k.id}" style="--rc:${RAR[k.rar].css}">${owned.includes(k.id) ? '✓ ' : ''}${k.name}<i>${RAR[k.rar].name}</i>${k.isNew && !owned.includes(k.id) ? '<em>new</em>' : ''}</span>`).join('')}</div>
        ${done ? '' : `<div class="ch-odds">${Object.keys(RAR).filter((x) => od[x]).map((x) => `<span style="color:${RAR[x].css}">${RAR[x].name} ${od[x]}%</span>`).join('')}</div>`}
        <button class="btn ${done ? '' : 'go'}" data-chest="${C.id}" ${done ? 'disabled' : ''}>${done ? 'All collected' : `Open · ${keys ? '🗝 a key' : SS.SKIN_PRICE + ' ¢'}`}</button>
      </div>`;
    }
    body.innerHTML = html + `</div><p class="tip sk-desc" id="skDesc">${SS.Touch.enabled ? '' : 'Hover a skin name to see it on your gun.'}</p>`;
    const desc = $('skDesc'), desc0 = desc.innerHTML;
    body.querySelectorAll('[data-sk]').forEach((el) => {
      const k = SS.WSKIN[el.dataset.sk];
      el.addEventListener('mouseenter', () => { setPreviewGun(startType(), k.id); desc.innerHTML = `<b style="color:${RAR[k.rar].css}">${k.name}</b> — ${k.desc}`; });
      el.addEventListener('mouseleave', () => { syncGun(); desc.innerHTML = desc0; });
    });
    body.querySelectorAll('[data-chest]').forEach((b) => b.addEventListener('click', () => openChest(b.dataset.chest, b)));
  }
  // ---- opening a chest: a reel of skins spins past and stops on the one you won ----
  let chestOpen = false;
  function openChest(cat, btn) {
    SS.Audio.init();
    if (chestOpen) return;
    const s = sv();
    const key = SS.Prog && SS.Prog.keys() > 0; // a chest key opens it for free
    if (!key && s.coins < SS.SKIN_PRICE) { SS.Audio.deny(); if (btn) { btn.classList.remove('nope'); void btn.offsetWidth; btn.classList.add('nope'); } return; }
    const win = SS.Skins.roll(cat, s.owned.wskins); if (!win) return;
    if (key) SS.Prog.useKey(); else s.coins -= SS.SKIN_PRICE;
    s.owned.wskins.push(win.id); SS.Save.save(); refreshTop(); SS.Audio.coin(); // paid for and kept before the show starts
    SS.Skins.prebake([win.id]);
    spinReel(cat, win);
  }
  function spinReel(cat, win) {
    const C = SS.SKIN_CATS.find((c) => c.id === cat), RAR = SS.SKIN_RARITY, pool = SS.WSKINS.filter((k) => k.cat === cat);
    const fill = () => { let x = Math.random() * Object.values(RAR).reduce((a, r) => a + r.w, 0); for (const r of ['mythic', 'legendary', 'epic', 'rare']) { if (!RAR[r]) continue; const l = pool.filter((k) => k.rar === r); if (!l.length) continue; x -= RAR[r].w; if (x <= 0) return l[Math.floor(Math.random() * l.length)]; } return pool[Math.floor(Math.random() * pool.length)]; };
    const COUNT = 42, WIN = 35, STEP = 160, CW = 150, cards = [];
    for (let i = 0; i < COUNT; i++) cards.push(i === WIN ? win : fill());
    const el = $('chestFx');
    el.innerHTML = `<div class="cx-box" style="--c:${C.color}"><div class="cx-title"><i>${C.icon}</i> ${C.name} chest</div>
      <div class="cx-reel"><div class="cx-strip">${cards.map((k) => `<div class="cx-card r-${k.rar}" style="--rc:${RAR[k.rar].css}"><img data-ic="${k.id}" alt=""><b>${k.name}</b><small>${RAR[k.rar].name}</small></div>`).join('')}</div><i class="cx-mark"></i></div>
      <div class="cx-res"></div><p class="cx-skip">${SS.Touch.enabled ? 'Tap' : 'Click'} to skip</p></div>`;
    el.classList.remove('hidden'); chestOpen = true; if (SS.Audio.uiOpen) SS.Audio.uiOpen();
    el.querySelectorAll('img[data-ic]').forEach((im) => SS.Skins.iconLater(im.dataset.ic, (u) => { im.src = u; }));
    const strip = el.querySelector('.cx-strip'), reelEl = el.querySelector('.cx-reel'), res = el.querySelector('.cx-res');
    const target = -(WIN * STEP + 5 + CW / 2 - reelEl.clientWidth / 2 + (Math.random() - 0.5) * CW * 0.75);
    strip.style.transform = 'translateX(0px)'; void strip.offsetWidth;
    strip.style.transition = 'transform 5.6s cubic-bezier(.08,.62,.12,1)'; strip.style.transform = `translateX(${target}px)`;
    let last = -1, raf = 0, done = false;
    const tick = () => {
      if (done) return;
      const m = new DOMMatrix(getComputedStyle(strip).transform), at = Math.floor((-m.m41 + reelEl.clientWidth / 2) / STEP);
      if (at !== last) { last = at; SS.Audio.boxTick(); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const finish = () => {
      if (done) return; done = true; cancelAnimationFrame(raf);
      strip.style.transition = 'none'; strip.style.transform = `translateX(${target}px)`;
      const R = RAR[win.rar], s = sv(); strip.children[WIN].classList.add('win');
      el.classList.add('won'); el.querySelector('.cx-box').classList.add('won', 'r-' + win.rar); el.querySelector('.cx-skip').remove();
      SS.Audio.boxReveal(); if ((win.rar === 'legendary' || win.rar === 'mythic') && SS.Audio.power) { SS.Audio.power(); if (win.rar === 'mythic') setTimeout(() => SS.Audio.power(), 260); }
      setTimeout(() => { if (chestOpen) SS.Skins.equipSound(win.id, 0.7); }, 500);
      setPreviewGun(startType(), win.id); // and there it is, in your hand
      const more = SS.WSKINS.some((k) => k.cat === cat && !s.owned.wskins.includes(k.id));
      res.innerHTML = `<div class="cx-win" style="--rc:${R.css}"><img data-ic="${win.id}" alt=""><div><small>${R.name} · ${C.name}</small><h3>${win.name}</h3><p>${win.desc}</p></div></div>
        <div class="cx-btns"><button class="btn go" data-x="equip">Wear it on every weapon</button>${more ? (() => { const k = SS.Prog && SS.Prog.keys() > 0; return `<button class="btn" data-x="again" ${!k && s.coins < SS.SKIN_PRICE ? 'disabled' : ''}>Open another · ${k ? '🗝 a key' : SS.SKIN_PRICE + ' ¢'}</button>`; })() : ''}<button class="btn" data-x="done">Done</button></div>`;
      SS.Skins.iconLater(win.id, (u) => { const im = res.querySelector('img'); if (im) im.src = u; });
      res.querySelector('[data-x="equip"]').addEventListener('click', (e) => { s.equip.wskins.all = win.id; SS.Save.save(); N.updateMe(); SS.Audio.uiClick(); e.currentTarget.textContent = 'Worn on every weapon'; e.currentTarget.disabled = true; });
      const again = res.querySelector('[data-x="again"]'); if (again) again.addEventListener('click', () => { closeChest(true); openChest(cat); });
      res.querySelector('[data-x="done"]').addEventListener('click', () => closeChest());
    };
    strip.addEventListener('transitionend', finish, { once: true });
    el.onclick = () => { if (!done) finish(); };
  }
  function closeChest(quiet) {
    const el = $('chestFx'); el.classList.add('hidden'); el.classList.remove('won'); el.innerHTML = ''; el.onclick = null; chestOpen = false;
    if (!quiet) { SS.Audio.uiClick(); renderTab(); }
  }
  function menuToast(text) { // a short note at the bottom of the lobby
    let el = $('mToast'); if (!el) { el = document.createElement('div'); el.id = 'mToast'; $('menu').appendChild(el); }
    el.textContent = text; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(menuToast.t); menuToast.t = setTimeout(() => el.classList.remove('on'), 2800);
  }
  function buyOrEquip(kind, id, el) {
    SS.Audio.init();
    const s = sv(), list = kind === 'outfits' ? SS.OUTFITS : kind === 'back' ? SS.BACK : SS.GEAR, it = list.find((x) => x.id === id);
    let bought = false;
    if (!s.owned[kind].includes(id)) {
      if (s.coins < it.price) { SS.Audio.deny(); el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return; }
      s.coins -= it.price; s.owned[kind].push(id); SS.Audio.coin(); bought = true;
    }
    s.equip[kind === 'outfits' ? 'outfit' : kind === 'back' ? 'back' : 'gear'] = id; SS.Save.save();
    N.updateMe();
    const st = $('tabBody').scrollTop;
    resetPreview(); refreshTop(); renderTab(); $('tabBody').scrollTop = st;
    if (bought) menuToast(`${it.name} is yours and on. It is in your Wardrobe now.`);
  }
  function buyUpgrade(id, btn) {
    SS.Audio.init();
    const s = sv(), u = SS.UPGRADES.find((x) => x.id === id), price = u.prices[s.upg[id]];
    if (price === undefined) return;
    if (s.coins < price) { SS.Audio.deny(); btn.classList.remove('nope'); void btn.offsetWidth; btn.classList.add('nope'); return; }
    s.coins -= price; s.upg[id]++; SS.Save.save(); SS.Audio.coin();
    refreshTop(); renderTab(); if (id === 'start') resetPreview();
  }
  // ================= The vault: every section opens full-screen =================
  // Click a section in the lobby and it opens from that spot: a bar with every section on top (a red line glides to the
  // one you are in), the section's name and what it holds, then the section itself. ✕ or Esc lead back out. The Wardrobe
  // and the Shop show you standing in a lit window on the left (mirrorView above shrinks the 3D room into it).
  const vault = $('vault');
  function moveInd() { // the red line under the open section's tab
    const ind = $('vInd'), b = document.querySelector('.v-tab.active');
    if (!ind) return;
    if (!b || !b.offsetWidth) { ind.classList.remove('on'); return; }
    const w = b.offsetWidth - 24;
    ind.style.transform = `translateX(${(b.offsetLeft + 12).toFixed(1)}px) scaleX(${w.toFixed(1)})`; ind.classList.add('on');
  }
  (function buildVault() {
    $('vNav').innerHTML = [...document.querySelectorAll('.tabs .tab')].map((b) => `<button class="v-tab" data-go="${b.dataset.tab}"><span>${b.querySelector('span').textContent}</span></button>`).join('') + '<i class="v-ind" id="vInd" aria-hidden="true"></i>';
    $('vNav').querySelectorAll('.v-tab').forEach((b) => b.addEventListener('click', () => {
      SS.Audio.init(); if (b.dataset.go === tab) return;
      SS.Audio.uiClick(); tab = b.dataset.go; renderTab(); $('tabBody').scrollTop = 0;
      if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // (phones: the bar scrolls sideways)
    }));
    addEventListener('resize', moveInd);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd); // (the tabs change width once Inter has loaded)
    // keep track of the mirror: the 3D picture goes into it and the dark gets a hole there (layout boxes, so the
    // vault's own entrance animation does not move them)
    const bg = vault.querySelector('.v-bg'), mirEl = $('vMirror');
    const measure = () => {
      if (!mirEl.offsetWidth) return;
      let el = mirEl, l = 0, t = 0; while (el) { l += el.offsetLeft; t += el.offsetTop; el = el.offsetParent; }
      Object.assign(mirRect, { cx: l + mirEl.offsetWidth / 2, cy: t + mirEl.offsetHeight / 2, w: mirEl.offsetWidth, h: mirEl.offsetHeight });
      bg.style.setProperty('--mcx', mirRect.cx.toFixed(1) + 'px'); bg.style.setProperty('--mcy', mirRect.cy.toFixed(1) + 'px');
      bg.style.setProperty('--mrx', (mirRect.w / 2).toFixed(1) + 'px'); bg.style.setProperty('--mry', (mirRect.h / 2).toFixed(1) + 'px');
    };
    if (window.ResizeObserver) new ResizeObserver(measure).observe(mirEl);
    addEventListener('resize', measure); vault.measure = measure;
    // while the list scrolls, nothing under the cursor reacts (hover zooms and filters on the map cards were what stuttered)
    { const tb = $('tabBody'); let st = 0; tb.addEventListener('scroll', () => { tb.classList.add('scrolling'); clearTimeout(st); st = setTimeout(() => tb.classList.remove('scrolling'), 160); }, { passive: true }); }
  })();
  function vaultTick(dt) {
    const open = mode === 'menu' && !titleUp && !$('menu').classList.contains('closed');
    menu.vaultT = open ? (menu.vaultT || 0) + dt : 0;
    vault.classList.toggle('hush', open && chestOpen); // a chest opens on the room itself
    menu.veiled = open && !mirrorOn() && !chestOpen && (menu.half = !menu.half); // a dialog lies over most of the room: every other frame is enough
  }
  function setPanel(open, from) {
    const m = $('menu'), was = !m.classList.contains('closed');
    if (open && !was) { // tear the vault open from the section that was clicked (or from the middle)
      const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null, p = r ? [r.left + r.width / 2, r.top + r.height / 2] : (SS.Motion && SS.Motion.from()) || [innerWidth / 2, innerHeight / 2];
      vault.style.setProperty('--ox', p[0].toFixed(0) + 'px'); vault.style.setProperty('--oy', p[1].toFixed(0) + 'px');
      vault.classList.remove('opening', 'closing'); void vault.offsetWidth; vault.classList.add('opening');
      clearTimeout(vault.openT); vault.openT = setTimeout(() => vault.classList.remove('opening'), 1300);
    }
    if (!open && was) { vault.classList.remove('opening', 'closing'); void vault.offsetWidth; vault.classList.add('closing'); clearTimeout(vault.closeT); vault.closeT = setTimeout(() => vault.classList.remove('closing'), 700); }
    m.classList.toggle('closed', !open);
    document.body.classList.toggle('in-vault', open);
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', open && b.dataset.tab === tab));
    if (open) { vault.measure(); requestAnimationFrame(moveInd); }
    if (was !== open && SS.Audio.uiOpen) SS.Audio.uiOpen();
  }
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
    SS.Audio.init();
    if (b.dataset.tab === tab && !$('menu').classList.contains('closed')) { setPanel(false); return; }
    tab = b.dataset.tab; setPanel(true, b); renderTab(); $('tabBody').scrollTop = 0;
  }));
  $('pClose').addEventListener('click', () => { SS.Audio.init(); setPanel(false); });
  { const stR = $('stRank'), go = () => { SS.Audio.init(); SS.Audio.uiClick(); tab = 'contracts'; setPanel(true, stR); renderTab(); $('tabBody').scrollTop = 0; };
    if (stR) { stR.addEventListener('click', go); stR.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); } }
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || mode !== 'menu' || $('menu').classList.contains('hidden') || !$('result').classList.contains('hidden')) return;
    if (chestOpen) { if (!$('chestFx').querySelector('.cx-skip')) closeChest(); return; } // Esc closes a chest once it has stopped
    if (!$('menu').classList.contains('closed')) setPanel(false); // Esc leads back out to the chapel
  });

  // ================= Match flow =================
  function fade(then) { const f = $('fade'); f.classList.add('on'); setTimeout(() => { then(); f.classList.remove('on'); }, 500); }
  // Online: messages that arrive while the match is still loading wait here
  let starting = false, queue = [], gpuMark = null;
  // Compile every shader the match can need while the loading screen is up: hidden things too (the Mystery Box's doll and
  // guns, the melee specials' effects), so nothing freezes the game the first time it shows up
  function warmShaders(g) {
    try {
      const hid = []; g.scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } });
      const extra = g.specials && g.specials.warm ? g.specials.warm() : null;
      if (extra) { extra.position.copy(g.camera.position); g.scene.add(extra); }
      // weapon skins: yours and your room's, in both scenes (the world and the first-person view are lit differently); their sounds bake now too
      const ids = SS.Skins ? SS.Skins.ids(sv().equip.wskins, ...(N.active ? Object.values(N.players).map((p) => p && p.ws) : [])) : [];
      const sw = ids.length ? [SS.Skins.warm(ids), g.vmScene ? SS.Skins.warm(ids) : null] : null;
      if (sw) { sw[0].position.copy(g.camera.position); g.scene.add(sw[0]); if (sw[1]) g.vmScene.add(sw[1]); }
      const fw = g.fuse ? g.fuse.warm() : null; if (fw) g.scene.add(fw); // and the ones for what js/turbo.js will bake
      const wt = SS.wonderFor(g.map.id), ww = wt && g.wonder && g.wonder.warm ? [g.wonder.warm(wt), SS.buildGun(wt), g.vmScene ? SS.buildGun(wt) : null] : null; // this map's wonder weapon and its shot
      if (ww) { for (const o of ww) if (o) o.position.copy(g.camera.position); g.scene.add(ww[0], ww[1]); if (ww[2]) g.vmScene.add(ww[2]); }
      const od = SS.ODD && g.wonder ? [SS.ODD.warm(g.wonder), SS.ODDMELEE.warm(g.wonder), ...Object.values(SS.ODD.guns).map((f) => f())] : []; // the odd ones: what they throw about, and in your hands
      od.forEach((o, i) => { o.position.copy(g.camera.position); (i > 1 && g.vmScene ? g.vmScene : g.scene).add(o); });
      const dead = g.zbatch ? g.zbatch.bodies() : null; if (dead) g.scene.add(dead); // everybody who could climb out of the ground here (js/zbatch.js)
      if (g.warmHands) g.warmHands(N.active);
      const gore = g.fx && g.fx.warm ? g.fx.warm() : null; if (gore) { gore.position.copy(g.camera.position); g.scene.add(gore); }
      renderer.compile(g.scene, g.camera); if (g.vmScene) renderer.compile(g.vmScene, g.vmCam);
      if (g.zbatch) g.zbatch.ready(); // the batched dead, and every shadow, drawn once now
      if (SS.Gpu) { SS.Gpu.warm(renderer, g.scene, g.camera); if (g.vmScene) SS.Gpu.warm(renderer, g.vmScene, g.vmCam); } // every picture and shape onto the graphics card now, not when you first look at it
      if (gore) g.scene.remove(gore); if (dead) g.scene.remove(dead); for (const o of od) if (o.parent) o.parent.remove(o);
      if (extra) g.scene.remove(extra); if (fw) g.scene.remove(fw); if (ww) { g.scene.remove(ww[0], ww[1]); if (ww[2]) g.vmScene.remove(ww[2]); }
      if (sw) { g.scene.remove(sw[0]); if (sw[1]) g.vmScene.remove(sw[1]); }
      if (ids.length) SS.Skins.prebake(ids);
      for (const o of hid) o.visible = false;
    } catch (e) { console.warn('shader warm-up', e); }
  }
  // What pops up in a fight (points, medals, the chain, a message) is shown once behind the loading screen, as good as invisible. The first time the browser
  // draws a kind of glow or a face of type, the graphics card has to be taught how, and that took up to 30 ms right after the first kills.
  const HW = { on: false, hurt: '', boss: '', pr: '' };
  function warmHud(on) {
    const H = $('hud'), g = game; if (HW.on === on || !H || !g) return; HW.on = on;
    try {
      H.classList.toggle('warm', on); H.classList.remove('warm2'); if (on) H.classList.remove('hidden');
      const ht = $('hurt'), bb = $('bossBar'), pr = $('prompt'), msg = $('msg'), ts = $('toast'), pp = $('popups'), pu = $('powerups');
      if (on) {
        g.updateHud(); HW.hurt = ht.style.opacity; HW.boss = bb.style.display; HW.pr = pr.style.display; ht.style.opacity = 0.5; bb.style.display = 'block'; $('bossName').textContent = 'THE BUTCHER'; if (g._hc) delete g._hc.bossName; pr.style.display = 'block'; pr.innerHTML = '<kbd>E</kbd> Open <b>Hall</b> <span>750 points</span>'; g._prompt = null;
        msg.firstElementChild.textContent = 'WAVE 1'; msg.lastElementChild.textContent = 'They are coming.'; msg.classList.add('show'); ts.textContent = 'IT CAUGHT AGAIN'; ts.classList.add('show'); pu.innerHTML = '<div class="pu fury">☠ BLOOD FURY 9</div><div class="pu bounty">$ BLOOD MONEY 9</div>'; g._pu = null;
        pp.innerHTML = ['', 'big', 'big head', 'big gore', 'big huge', 'spend'].map((c, i) => `<div class="pt ${c}" style="top:${i * 25}px">+1234567890 HEADSHOT GIBBED</div>`).join(''); g.hitmark(true);
      } else { ht.style.opacity = HW.hurt; bb.style.display = HW.boss; pr.style.display = HW.pr; pr.innerHTML = ''; pp.innerHTML = pu.innerHTML = ''; msg.classList.remove('show'); ts.classList.remove('show'); msg.firstElementChild.textContent = msg.lastElementChild.textContent = ts.textContent = ''; H.classList.add('hidden'); }
      if (SS.Prog && SS.Prog.warm) SS.Prog.warm(on); if (SS.Chain && g.ch) { SS.Chain.warm(on); if (!on) SS.Chain.dispose(); }
    } catch (e) { console.warn('hud warm-up', e); }
  }
  function startMatch(mapId, fromNet, netMode, o = {}) { // o: { mode, quick } (the Nightly Run, Play again)
    if (starting || mode === 'game' || mode === 'loading') return;
    if (N.active && !N.isHost && !fromNet) return; // guests wait for the host
    SS.Audio.init();
    const def = SS.mapDef(mapId); if (!def || (def.home && N.active)) return; // (your own safe room: js/saferoom.js)
    const md = fromNet ? netMode : o.mode || sv().mode || 'classic'; if (md === 'nightly' && N.active) return; // (that one is played alone)
    if (!fromNet && SS.needsMates && SS.needsMates(md)) { $('result').classList.add('hidden'); netMsg = `${SS.MODES.find((m) => m.id === md).name} needs at least two of you. Open a room or find one, then start it from Play.`; openTab('online'); return; }
    const rules = md === 'custom' && SS.Custom ? o.rules || SS.Custom.current() : md === 'grave' && SS.Grave ? (fromNet ? o.rules : SS.Grave.draw(N.active ? N : null)) : undefined; if (!fromNet && md !== 'nightly' && !o.once) { sv().last = { map: mapId, mode: md }; if (rules && md === 'custom') sv().last.rules = rules; SS.Save.save(); } // Continue
    starting = true; queue = [];
    if (N.active && N.isHost) { N.inGame = true; N.mapName = def.name; N.send({ t: 'start', map: mapId, mode: md, ru: rules }); } // the public listing shows the map being played
    if (!fromNet) { lockPointer(); SS.Touch.fullscreen(); } // browsers only allow these right after a tap/click
    // the loading screen covers everything for about 5 seconds while the world is built behind it
    const t0 = performance.now();
    showLoading(def, md, o.quick);
    SS.Music.setMode('off'); SS.Audio.stopAmbient();
    setTimeout(() => {
      $('menu').classList.add('hidden'); $('result').classList.add('hidden');
      document.body.classList.add('ingame');
      gpuMark = SS.Gpu ? SS.Gpu.mark() : null; // what is on the graphics card before the match (js/turbo.js)
      game = new SS.Game(renderer, def, { onEnd: endMatch, net: N.active ? N : null, mode: md, rules });
      game.onViewChange = () => post.reset();
      post.reset(); warmShaders(game); renderGame(game, 1 / 60); // build every shader now, not in the first second of play
      mode = 'loading'; SS.surfHurry = true;
      for (const [m, from] of queue) game.onNet(m, from);
      queue = [];
      let lead = 0;
      const enter = () => {
        // the walls are still being weathered (js/surface.js): that is done here, not in the first seconds of the fight, and the finished pictures go to the graphics card
        if (SS.surfPending && SS.surfPending() && performance.now() - t0 < 25000) { setTimeout(enter, 50); return; }
        // the first pictures of a match are slow ones (the graphics card is still unpacking): they are drawn behind the loading screen, and waited for
        if (!lead) { warmHud(true); if (SS.Gpu && SS.Gpu.pics) SS.Gpu.pics(renderer, game.scene); const c = game.camera.rotation, y = c.y; for (let i = 1; i < 4; i++) { c.y = y + i * Math.PI / 2; try { renderGame(game, 1 / 60); } catch (e) { oops(e); } } c.y = y; }
        if (lead === 6) $('hud').classList.add('warm2'); // (and the same a little smaller: that is how things leave)
        if (lead++ < 11) { try { renderGame(game, 1 / 60); const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); } catch (e) { oops(e); } setTimeout(enter, 16); return; }
        warmHud(false); $('hud').classList.remove('hidden');
        mode = 'game'; starting = false; SS.surfHurry = false;
        hideLoading();
        if (fromNet || (!SS.Touch.enabled && !locked() && !freeMouse())) setPaused(true); // a click is needed to grab the mouse
        setTimeout(() => SS.Audio.startAmbient('game'), 300);
        SS.Music.start(); SS.Music.setMode('game'); SS.Music.setState({ hell: def.theme.style === 'hell', map: def.id }); if (game && game.town && game.town.tune) game.town.tune();
      };
      setTimeout(enter, Math.max(300, (o.quick ? 2300 : 5000) - (performance.now() - t0)));
    }, 650);
  }
  // ================= Loading screen =================
  const TIPS = ['Do Us Part: run away from each other. The chain does the rest.', 'A yo-yo always comes back. Press fire when it does.', 'Dead Beat keeps time. So should you.', 'Three sevens pay out to everybody in the room.', 'Headshots deal 2.5× damage and pop heads clean off.', 'Shoot their legs off and they have to crawl.', 'The Mystery Box costs 950 points. Every hit earns 10.',
    'Every map hides its own wonder weapon in the Mystery Box.', 'The Last Train stops for nobody. Be on the right side of the crossing.', 'The crows of the Rookery always find somebody else to eat.', 'When your stamina runs out you can only walk until the bar is full again.', 'Bosses come every 3 waves. Listen for them.',
    'Shockwave (perk) throws back everything around you. Press G.', 'Press B to throw 300 points of money on the floor: the dead go down on their knees for it, and kills on them pay double.', 'After every wave the Night Peddler sets up his lantern cart somewhere new. Follow the light.', 'Carry an omamori from the Shop into a match: each one blesses one match.', 'Buy a spray tag in the Shop and press T to paint it on the wall.', 'In co-op, hold E on a downed friend to bring them back.', 'If a grinning doll comes out of the box, it is leaving.',
    'Press X to throw. N picks what.', 'The dead always answer a dinner bell. Be somewhere else when it stops.', 'Grave Salt holds everything but a boss. Use it to reload.', 'Saint Vesper has seven signs that want lighting.', 'When every sign in Saint Vesper turns red, stop exploring.', 'Plant the Glassblower\'s tubes across a doorway, then stand behind them.', 'Some doors knock back.',
    'Blood Money doubles your points for 20 seconds.', 'Do not stand still in the dark.', 'A Stopped Clock slows every zombie for 10 seconds.',
    'Last Rites burns everything near the cross. Bosses only lose a quarter of their health.', 'Drops are rare. A Kevlar Vest takes most of the damage until it breaks.'];
  const STATUS = ['Digging up the graves', 'Sharpening the cleavers', 'Lighting the candles', 'Counting the bodies', 'Waking the dead', 'They can smell you'];
  (function buildSigil() { // runes around the loading circle and a 7-pointed star
    let s = ''; const R = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; s += `<text x="${(Math.sin(a) * 84).toFixed(1)}" y="${(-Math.cos(a) * 84).toFixed(1)}" transform="rotate(${(i * 15).toFixed(0)} ${(Math.sin(a) * 84).toFixed(1)} ${(-Math.cos(a) * 84).toFixed(1)})">${R[i % R.length]}</text>`; }
    $('ldRunes').innerHTML = s;
    let d = ''; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, r = i % 2 ? 30 : 72; d += (i ? 'L' : 'M') + (Math.sin(a) * r).toFixed(1) + ',' + (-Math.cos(a) * r).toFixed(1); }
    $('ldStar').setAttribute('d', d + 'Z');
  })();
  let ldTimer = 0;
  function showLoading(def, md, quick) {
    const L = $('loading');
    SS.MainMenu.loading(def, { mode: md }); L.classList.toggle('quick', !!quick);
    $('ldMap').textContent = def.name.toUpperCase(); $('ldMap').dataset.text = def.name.toUpperCase();
    $('ldTip').textContent = 'TIP: ' + TIPS[Math.floor(Math.random() * TIPS.length)];
    L.classList.remove('hidden', 'out', 'in'); void L.offsetWidth; L.classList.add('in');
    SS.Audio.loadingSting(quick ? 2.2 : 5);
    const desc = def.desc; let k = 0, st = 0;
    clearInterval(ldTimer);
    ldTimer = setInterval(() => { // type the description and cycle the status line
      if (k <= desc.length) { $('ldDesc').textContent = desc.slice(0, k); k += 2; }
      if (k % 26 === 0 || k === 2) $('ldStatus').textContent = STATUS[st++ % STATUS.length] + '…';
    }, 45);
  }
  function hideLoading() {
    const L = $('loading'); clearInterval(ldTimer);
    $('ldStatus').textContent = 'They are coming';
    L.classList.add('out'); SS.Audio.stinger();
    setTimeout(() => { L.classList.add('hidden'); L.classList.remove('in', 'out'); }, 1000);
  }
  N.onGame = (m, from) => {
    if (m.t === 'start') { if (!N.isHost) startMatch(m.map, true, m.mode, { rules: m.ru }); return; }
    if (m.t === 'lem') { const by = N.isHost ? from : m.by; if (N.isHost) N.sendExcept(from, { t: 'lem', e: m.e, by: from }); const c = crew[by], e = SS.EMOTES && SS.EMOTES[m.e]; if (c && e && mode === 'menu') c.act = { i: m.e, t: 0, d: Math.min(e.d, 6.5), k: 0, id: e.id, by: 1 }; if (c && c.pet) c.pet.cheer(); return; }
    if (game) game.onNet(m, from);
    else if (starting) queue.push([m, from]);
  };
  N.onLobby = () => { refreshTop(); syncCrew(); if (mode === 'menu' && (tab === 'online' || tab === 'play')) renderTab(); };
  N.onStatus = (text, kicked) => {
    netMsg = text;
    if (kicked && game && !game.over) { game.message('HOST LEFT', 'The room was closed.', true); game.hostLeft = true; game.endMatch(); }
    refreshTop();
    if (mode === 'menu') { tab = 'online'; renderTab(); }
  };
  function endMatch(result) {
    N.inGame = false; N.mapName = '';
    fade(() => {
      if (game) game.dispose();
      if (gpuMark) { SS.Gpu.free(gpuMark); gpuMark = null; } // the match takes everything it brought away with it
      game = null; mode = 'menu';
      if (dynRes < 1) { dynRes = 1; applySettings(); }
      document.body.classList.remove('ingame');
      SS.Audio.stopAmbient(); setTimeout(() => SS.Audio.startAmbient('lobby'), 900);
      SS.Music.setMode('lobby');
      if (document.pointerLockElement) document.exitPointerLock();
      $('hud').classList.add('hidden'); $('pause').classList.add('hidden'); $('menu').classList.remove('hidden');
      resetPreview(); refreshTop(); setPanel(false); if (result && result.home !== undefined) $('quit').textContent = 'End run';
      { const mm = $('menu'); mm.classList.remove('enter'); void mm.offsetWidth; mm.classList.add('enter'); setTimeout(() => mm.classList.remove('enter'), 2200); } // the menu builds itself in again
      if (!result || result.home === undefined) showResult(result); else if (result.home.play) startMatch(result.home.play); else if (result.home) openTab(result.home); // (out of your safe room: no list of the dead)
    });
  }
  // What you did, what fell, what you are closest to, and straight back in if you like (js/almost.js)
  let again = null;
  function showResult(r) {
    const el = $('result'), card = el.querySelector('.card'), A = r.almost || {}, guest = N.active && !N.isHost; again = null;
    card.className = 'card rs' + (r.won ? ' won' : ''); card.innerHTML = SS.Almost.html(r); card.scrollTop = 0; el.classList.remove('hidden');
    if (SS.Prog && r.prog) SS.Prog.animateResult(card.querySelector('.pg-res'), r.prog); if (r.board) SS.Boards.result(card.querySelector('#rsBoard'), r.board);
    setTimeout(() => { card.querySelectorAll('.so-b s').forEach((x) => (x.style.width = x.dataset.k + '%')); if (SS.Audio.ctx && Object.keys(A.recs || {}).some((k) => A.recs[k] > 0)) SS.Audio.pgContract(); else SS.Audio.coin(); }, 420);
    const b = $('resAgain'), close = () => { again = null; el.classList.add('hidden'); if (mode === 'menu') refreshTop(); }, go = () => { if (!again) return; const f = again; again = null; SS.Audio.init(); f(); };
    const ready = performance.now() + 900; // (whoever dies is still hammering the keyboard)
    b.textContent = 'Play again'; b.classList.toggle('hidden', guest || !A.mapId); $('resHint').textContent = guest ? 'The host decides what comes next.' : N.active ? 'Your whole room goes in with you.' : '';
    if (!guest && A.mapId) again = () => startMatch(A.mapId, false, null, { mode: A.modeId, rules: A.rules, quick: true });
    b.addEventListener('click', () => { if (performance.now() > ready) go(); }); $('resOk').addEventListener('click', close);
    if (SS.Pics) SS.Pics.fill(card);
    card.onclick = (e) => { const x = e.target.closest('[data-so]'); if (x) { close(); openTab(x.dataset.so, x.dataset.arg); } };
    showResult.key = (e) => { if (e.repeat || performance.now() < ready) return; if (e.key === 'Enter' && (!document.activeElement || document.activeElement === document.body)) { e.preventDefault(); go(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  }
  addEventListener('keydown', (e) => { if (mode === 'menu' && !starting && !$('result').classList.contains('hidden') && showResult.key) showResult.key(e); });
  // open a section from the list, from the results, from anywhere. arg: which weapon, which chapter, what to do in the online room
  function openTab(t, arg) {
    if (mode !== 'menu') return; SS.Audio.init(); tab = t; if (t === 'mastery' && arg) menu.mtype = arg; if (t === 'boards') menu.bdArg = arg; if (t === 'book' && arg) { menu.bch = arg; menu.bpg = null; } if (SS.MainMenu) SS.MainMenu.closeSub();
    setPanel(true); renderTab(); $('tabBody').scrollTop = 0; if (t !== 'online' || !arg || N.active) return; if (arg === 'find') $('findRooms').click(); else { const e = $(arg === 'join' ? 'jcode' : 'mkRoom'); if (e && !SS.Touch.enabled) e.focus(); }
  }

  // ================= Pause =================
  const pauseKeys = document.querySelector('#pause .pkeys'), pauseKeys0 = pauseKeys.innerHTML;
  function setPaused(p) {
    if (!game || game.over) return;
    if (p) pauseKeys.innerHTML = game.grave ? game.md.keys : pauseKeys0; // (whoever is the dead has other keys)
    game.paused = p; $('pause').classList.toggle('hidden', !p);
    if (p) { game.keys = {}; game.firing = false; game.adsHeld = false; }
    $('pauseTitle').textContent = game.net ? 'Menu' : 'Paused';
    $('pauseText').textContent = SS.Touch.enabled ? (game.net ? 'Online games keep running! Tap Resume to play.' : 'Tap Resume to continue.')
      : game.net ? 'Online games keep running! Click Resume to grab the mouse.' : freeMouse() ? 'Click Resume to play.' : 'Click Resume to grab the mouse and play.';
    $('quit').textContent = game.net ? (game.isHost ? 'End match for everyone' : 'Leave match') : game.mode.home ? 'Back to the menu' : 'End run';
  }
  $('resume').addEventListener('click', () => { SS.Audio.init(); SS.Touch.fullscreen(); lockPointer(); if (freeMouse()) setPaused(false); });
  $('quit').addEventListener('click', () => { if (!game) return; setPaused(false); if (game.mode.home) game.town.leave(''); else game.forfeit(); });
  $('openSettings').addEventListener('click', () => {
    renderSettings($('setBody'));
    $('pause').classList.add('hidden'); $('settingsModal').classList.remove('hidden');
  });
  $('setClose').addEventListener('click', () => {
    $('settingsModal').classList.add('hidden');
    if (game && game.paused && !game.over) $('pause').classList.remove('hidden');
  });

  // ================= Input =================
  addEventListener('keydown', (e) => {
    if (mode !== 'game' || !game) return;
    if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.code === 'Escape' && freeMouse() && !locked()) { setPaused(!game.paused); return; } // (with the mouse locked, Esc frees it and that pauses)
    if (e.code === 'Escape' && locked() && !e.defaultPrevented && document.exitPointerLock) { document.exitPointerLock(); return; } // (in full screen the key comes to us instead)
    if (game.paused || game.over) return;
    if (game.emo && game.emo.open && /^Digit[1-8]$/.test(e.code)) { game.emo.sel = +e.code.slice(5) - 1; game.emo.close(true); return; } // the emote wheel by number
    if (game.pact && game.pact.open && /^Digit[1-3]$/.test(e.code)) { if (!e.repeat) game.pact.choose(+e.code.slice(5) - 1); return; } // Blood Pact: sign with 1 2 3
    game.keys[e.code] = true;
    if (e.repeat) return;
    if (game.grave) { game.md.key(e.code); return; } // Be the Dead (js/grave.js)
    if (e.code === 'KeyR') game.reload();
    if (e.code === 'KeyI') game.inspect(); // turn your weapon over and look at it
    if (e.code === 'KeyE') game.interact();
    if (e.code === 'KeyV' || e.code === 'KeyF') game.knife();
    if (e.code === 'Digit1') game.switchWeapon(0);
    if (e.code === 'Digit2') game.switchWeapon(1);
    if (e.code === 'Digit3') game.switchWeapon(2); // (with Third Hand Tonic)
    if (e.code === 'KeyQ') game.switchWeapon();
    if (/^[a-z]$/i.test(e.key) ? e.key.toLowerCase() === 'y' : e.code === 'KeyY') game.setView(game.view === 'first' ? 'third' : 'first');
    if (e.code === 'KeyG') game.ability();
    if (e.code === 'KeyB') game.makeItRain(); // throw money: the dead go for it
    if (e.code === 'KeyX' && game.thr && !e.repeat) game.thr.use(); // throw
    if (e.code === 'KeyN' && game.thr && !e.repeat) game.thr.pick(); // the next thing to throw
    if (e.code === 'KeyT') game.spray(); // your spray tag on the wall
    if (e.code === 'KeyH' && game.emo) game.emo.show(); // the emote wheel (let go to do it)
    if (e.code === 'KeyL') game.toggleFlash(); // flashlight on / off
    if (e.code === 'Space' && !game.spec) game.jumpBuf = 0.15; // jump (a press just before landing still counts)
    if (e.code === 'KeyC' && SS.settings().crouch === 'toggle') game.crouchOn = !game.crouchOn; // crouch (Settings: hold or toggle)
    if (game.spec && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Space'].includes(e.code)) game.pickSpec(e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 1); // spectating: switch player
  });
  addEventListener('keyup', (e) => { if (game) game.keys[e.code] = false; if (e.code === 'KeyH' && game && game.emo && game.emo.open) game.emo.close(!game.paused); });
  addEventListener('blur', () => { if (game) { game.keys = {}; game.firing = false; if (game.emo && game.emo.open) game.emo.close(false); } });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    if (mode !== 'game' || !game || game.paused || game.over) return;
    if (!SS.Touch.enabled && !locked()) {
      lockPointer();            // a click grabs the mouse...
      if (!freeMouse()) return; // ...and only fires too while grabbing it keeps failing
    }
    if (game.grave && !locked()) { game.md.cx = e.clientX; game.md.cy = e.clientY; game.md.point(); }
    if (game.pact && game.pact.open) { if (e.button === 0) game.pact.choose(game.pact.sel); return; } // Blood Pact: a click signs the highlighted pact
    if (game.emo && game.emo.open) { game.emo.close(e.button === 0); return; }
    if (e.button === 0) game.setTrigger(true);
    if (e.button === 2) { if (game.grave) game.md.alt(); else if (game.spec) game.pickSpec(-1); else game.adsHeld = true; }
  });
  addEventListener('mouseup', (e) => {
    if (!game) return;
    if (e.button === 0) game.setTrigger(false);
    if (e.button === 2) game.adsHeld = false;
  });
  let wheelT = 0; // Firefox scrolls in lines (deltaMode 1), the others in pixels; a touchpad sends a burst, one swap per flick
  addEventListener('wheel', (e) => {
    if (mode === 'game' && game && game.grave && !game.paused) { game.md.wheel(e.deltaY); return; }
    if (mode !== 'game' || !game || game.paused || Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1) < 10 || performance.now() - wheelT < 220) return;
    wheelT = performance.now(); game.switchWeapon();
  });
  addEventListener('mousemove', (e) => {
    if (mode !== 'game' || !game || SS.Touch.enabled) return; // (phones send a fake mouse move after every tap)
    const mx = e.movementX || 0, my = e.movementY || 0;
    if (Math.abs(mx) > 600 || Math.abs(my) > 600) return; // a jump some browsers report the moment the lock starts
    if (game.pact && game.pact.open && !game.paused) { if (locked()) game.pact.nudge(mx); return; } // the mouse walks along the pacts
    if (game.grave && !game.md.in && !locked()) { game.md.cx = e.clientX; game.md.cy = e.clientY; return; }
    if (locked() || freeMouse()) game.look(mx, my);
  });
  document.addEventListener('pointerlockchange', () => {
    if (locked()) lockFails = 0;
    if (mode === 'game' && game && !SS.Touch.enabled) setPaused(!locked() && !freeMouse());
  });
  document.addEventListener('pointerlockerror', () => lockRefused());
  // Switching between the touchscreen and a mouse in the middle of a match (touchscreen laptops)
  SS.Touch.onSwitch = (touch, byClick) => {
    $('press').textContent = touch ? 'TAP TO BEGIN' : 'PRESS ANY KEY';
    if (mode !== 'game' || !game || game.over) return;
    game.keys = {}; game.firing = false; game.adsHeld = false; game.stick = null;
    if (touch) { if (locked()) document.exitPointerLock(); if (game.paused) setPaused(true); } // (refreshes the pause text)
    else if (byClick && !game.paused) lockPointer(); // still inside the click: the browser lets the game grab the mouse now
    else if (!locked()) setPaused(true);
  };
  addEventListener('pointerdown', () => {
    SS.Audio.init(); if (mode === 'menu') SS.Audio.startAmbient('lobby');
    SS.Music.start(); SS.Music.setMode(mode === 'menu' ? 'lobby' : 'game');
  }, { once: true });
  addEventListener('touchend', () => SS.Audio.init(), { passive: true }); // iOS only unlocks sound on a finished tap
  SS.Touch.init(() => (mode === 'game' ? game : null), () => setPaused(true));
  addEventListener('resize', () => { if (!innerWidth || !innerHeight) return; /* (a minimised window has no size) */ renderer.setSize(innerWidth, innerHeight); menu.cam.aspect = innerWidth / innerHeight; menu.cam.updateProjectionMatrix(); });

  // ================= Menu sounds =================
  // Soft tick when the pointer moves onto a button, a deep click when pressed; menu sections open with a low whoosh.
  const UI_SEL = 'button, .item, .set.tog, .code';
  let hovered = null;
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest ? e.target.closest(UI_SEL) : null;
    if (el === hovered) return;
    hovered = el;
    if (el && !el.disabled && !el.closest('#touchLayer')) SS.Audio.uiHover();
  });
  document.addEventListener('click', (e) => {
    if (e.target.tagName === 'INPUT') return; // the label click already played
    const el = e.target.closest ? e.target.closest(UI_SEL) : null;
    if (!el || el.disabled || el.closest('#touchLayer')) return;
    SS.Audio.init();
    const A = SS.Audio, snd = el.dataset.snd; if (snd && A[snd]) A[snd](); else if (el.classList.contains('tab')) A.uiOpen(); else if (/(^| )(v-close|p-close|cg-x)( |$)/.test(el.className) || el.id === 'pClose' || el.id === 'setClose') A.uiBack(); else A.uiClick();
  }, true);

  // ================= Loop =================
  let last = performance.now(), fpsN = 0, fpsT = 0;
  let booted = false;
  let capT = 0;
  // Every frame first asks for the next one, so nothing that goes wrong inside a frame can stop the picture for good
  function loop(now) {
    requestAnimationFrame(loop);
    if (lostAt) { gpuWatch(now); return; } // the graphics card has dropped the game: wait for it to come back
    try { frame(now); } catch (e) { oops(e); }
  }
  // A steady beat. A fast screen (120, 144, 165 Hz) shows a new picture every 7 ms or so; when a picture takes 6 one time and 9 the next, some are
  // shown for one of those beats and some for two, and that uneven step is what looks like stutter, even at 100 pictures a second. So when the
  // screen's full pace cannot be held, the game goes to every second beat (never under 57 a second) and stays there until there is real room again.
  // Limit "Smooth" only: "Unlimited" shows whatever it can.
  const PACE = SS.pace = { hz: 60, R: 16.7, k: 1, buf: [], prev: 0, at: 0, n: 0, late: 0, bad: 0, t: 0, work: [], room: 0, wait: 6, up: -1e9,
    beat(now) { // (called on every beat of the screen, drawn or not)
      const d = now - this.prev; this.prev = now; if (d > 2 && d < 60) { this.buf.push(d); if (this.buf.length >= 90) { const a = this.buf.sort((x, y) => x - y), q = a[9]; if (q < this.R - 0.3 || (q > this.R * 1.35 && mode !== 'game')) { this.R = q; this.hz = 1000 / q; } this.buf = []; } }
    },
    skip(now) { return this.k > 1 && now - this.at < (this.k - 0.5) * this.R; },
    begin(now) { const d = now - this.at; this.at = now; if (d < 250) { this.n++; this.t += d; if (d > (this.k + 0.5) * this.R) this.late++; } },
    end(ms) {
      this.work.push(ms); if (this.t < 1000) return; const share = this.late / Math.max(1, this.n), a = this.work.sort((x, y) => x - y), w = a[Math.floor(a.length * 0.9)]; this.n = this.late = this.t = 0; this.work = [];
      if (share > 0.07 && (this.k + 1) * this.R <= 17.6) { if (++this.bad >= 2) { this.k++; this.bad = this.room = 0; if (performance.now() - this.up < 12000) this.wait = Math.min(90, this.wait * 2); } return; }
      this.bad = 0; if (this.k > 1 && w < (this.k - 1) * this.R * 0.66) { if (++this.room >= this.wait) { this.k--; this.room = 0; this.up = performance.now(); } } else this.room = 0;
    },
  };
  function frame(now) {
    if (!booted) { booted = true; document.body.classList.add('ready'); menu.startTitle(); } // the title intro starts once the scene is on screen
    const capS = SS.settings().fpsCap, iv = capS === '30' ? 1000 / 30 : capS === '60' ? 1000 / 60 : 0; // frame rate limit
    PACE.beat(now); const smooth = capS === 'off' && mode === 'game' && game && !game.paused; if (!smooth) PACE.k = 1; else if (PACE.skip(now)) return;
    if (iv) { // frames are due on a steady beat (a little early is fine), so a 60 cap gives 60 on a 144 Hz screen too, not 48
      if (now < capT - 3) return;
      capT = Math.max(capT + iv, now);
    } else capT = now;
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw), w0 = smooth ? performance.now() : 0; last = now; if (smooth) PACE.begin(now);
    fpsN++; fpsT += raw;
    if (fpsT >= 0.5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = 0; fpsT = 0; }
    if (mode === 'game' && game) {
      let k = 1; if (game.slowMo > 0) { game.slowMo -= Math.min(raw, 0.1); if (!game.paused) k = 0.2 + 0.8 * Math.pow(1 - Math.min(1, Math.max(0, game.slowMo) / 0.4), 2); } // (the last one of a wave falls slowly)
      try { game.update(dt * k); } catch (e) { oops(e); } // (a frame that went wrong is still drawn)
      SS.Touch.update(game); renderGame(game, raw); if (smooth) PACE.end(performance.now() - w0); autoRes(raw);
      // the score follows the fight: waves, crowd size, bosses, low health, death
      let alive = 0, boss = false; for (const z of game.zombies) if (z.state !== 'dead') { alive++; if (z.boss) boss = true; } // (counted without new arrays every frame)
      if (!game.isHost) alive = game.leftCount;
      SS.Music.setState({ wave: game.phase === 'wave', intensity: Math.min(1, alive / 10), boss, low: !game.isOut() && game.player.hp < game.player.maxHp * 0.3, over: game.over, quit: !!game.quit });
    }
    else if (mode === 'loading') { /* the loading screen covers everything */ }
    else { try { updateMenu(dt); } catch (e) { oops(e); menu.veiled = false; } if (!menu.veiled) { renderer.render(menu.scene, menu.cam); if (SS.Pane && SS.Pane.on) SS.Pane.frame(renderer.domElement, dt); if (!document.body.classList.contains('in-vault')) drawMotes(dt); } } // (the vault hides the room: no need to draw it)
  }
  SS.MainMenu.init({ sv, open: openTab, start: (id, o) => startMatch(id, false, null, o), home: () => startMatch('home', false, null, { mode: 'home', once: true, quick: true }), closed: () => mode === 'menu' && !starting && !titleUp && !chestOpen && $('menu').classList.contains('closed') && $('result').classList.contains('hidden') && $('settingsModal').classList.contains('hidden') }); // js/mainmenu.js
  setBackdrop(SS.settings().menuBg); applySettings(); resetPreview(); refreshTop(); renderTab(); menu.palT = 1.2;
  SS.Music.loadTracks().then(() => { SS.Music.refresh(); if (tab === 'settings') renderTab(); }); // your own music, saved on this device
  requestAnimationFrame(loop);
  // Console helpers for testing: SS.debug.step(60) advances one second of game time and renders it
  if (SS.Cloud) SS.Cloud.onChange = () => { refreshTop(); if (tab === 'account' || tab === 'wardrobe' || tab === 'shop' || tab === 'upgrades' || tab === 'play') { if (!document.activeElement || !document.activeElement.closest('#clForm')) renderTab(); } }; // a save pulled from the cloud shows at once
  SS.debug = {
    get game() { return game; }, startMatch, net: N, menu, SHOTS,
    lobby(n = 1) { for (let i = 0; i < n; i++) updateMenu(1 / 30); renderer.render(menu.scene, menu.cam); return renderer.domElement; }, // (the same for the menu)
    draw() { if (game) renderGame(game, 1 / 60); },
    step(n = 1) { for (let i = 0; i < n && game; i++) game.update(1 / 60); if (game) renderGame(game, 1 / 60); },
  };
})(window.SS);
