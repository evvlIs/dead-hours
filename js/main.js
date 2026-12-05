// DEAD HOURS — lobby (deploy, wardrobe, perks), input, main loop
(function (SS) {
  const $ = (id) => document.getElementById(id);
  const sv = () => SS.Save.data;
  const rand = SS.rand;
  SS.Save.load();

  const canvas = $('c');
  // Resolution and shadows come from Settings (phones default to the Low preset)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !SS.mobile, powerPreference: 'high-performance' });
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const post = new SS.Post(renderer); // camera motion blur
  const BLUR = { off: 0, low: 0.5, high: 1 };
  // Draw one game frame: world (through motion blur), then the first-person arms + gun on top
  function renderGame(g, dt) {
    post.render(g.scene, g.camera, BLUR[SS.settings().blur] || 0, dt);
    if (g.fp && !g.deathCam && !g.spec) { // (no arms during the death slideshow or while watching a teammate)
      renderer.autoClear = false; renderer.clearDepth();
      renderer.render(g.vmScene, g.vmCam);
      renderer.autoClear = true;
    }
  }

  let mode = 'menu', game = null, noLock = SS.mobile; // touch devices have no mouse to lock
  function lockPointer() {
    if (noLock || !canvas.requestPointerLock) return;
    try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { noLock = true; if (game) setPaused(false); }); }
    catch (e) { noLock = true; }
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

  // ================= Lobby: a dark safe room =================
  const menu = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 60), t: 0 };
  (function buildLobby() {
    const sc = menu.scene, D = SS.makeDecals();
    sc.background = new THREE.Color(0x040303);
    sc.fog = new THREE.Fog(0x040303, 5, 15);
    sc.add(new THREE.HemisphereLight(0x3a2a2a, 0x050303, 0.35));
    const ft = SS.floorTex('tile'); ft.repeat.set(5, 5);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), SS.std(0xffffff, ft, 0.8)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
    const wt = SS.wallTex('school', 2); wt.repeat.set(4, 1);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.4), SS.std(0xffffff, wt, 0.9)); wall.position.set(0, 1.7, -4); wall.receiveShadow = true; sc.add(wall);
    const decal = (key, x, y, z, w, h, rx, rz = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: D[key], transparent: true, depthWrite: false, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.scale.set(w, h, 1); m.receiveShadow = true; sc.add(m);
    };
    decal('write2', -1.6, 2.1, -3.98, 3, 1.1, 0);
    decal('hand', 0.9, 1.3, -3.98, 0.5, 0.5, 0); decal('drip', 2.2, 2.0, -3.98, 1, 1, 0); decal('smear', -2.6, 1.0, -3.98, 2, 0.5, 0, 0.3);
    decal('pool', -1.8, 0.01, -1.6, 2.4, 2.2, -Math.PI / 2); decal('splat1', 0.8, 0.012, 0.9, 1.2, 1.2, -Math.PI / 2); decal('smear', -0.6, 0.013, -0.6, 2.4, 0.6, -Math.PI / 2, 0.8);

    // hanging bulb + spotlight pool
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc070 })); bulb.position.set(0.2, 2.75, 0.4); sc.add(bulb);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.2, 4), SS.std(0x111111)); cord.position.set(0.2, 3.38, 0.4); sc.add(cord);
    const spot = new THREE.SpotLight(0xffb870, 3.2, 12, 0.75, 0.6, 1.4); spot.position.copy(bulb.position); spot.target.position.set(0.3, 0, 0.2);
    spot.castShadow = SS.settings().shadows; spot.shadow.mapSize.setScalar(SS.qual().shadowSize); spot.shadow.bias = -0.002; sc.add(spot, spot.target);
    menu.spot = spot; menu.bulb = bulb;
    const front = new THREE.SpotLight(0xd8b8a0, 2.2, 9, 0.35, 0.8, 1); front.position.set(1.4, 2.2, 3.2); front.target.position.set(0, 1.2, 0); sc.add(front, front.target);
    const red = new THREE.PointLight(0xff1a10, 1.2, 6, 2); red.position.set(3.2, 1.6, -2.2); sc.add(red); menu.red = red;

    // corpse
    const corpse = SS.buildZombie('walker', true); corpse.root.position.set(-1.8, 0.12, -1.6); corpse.root.rotation.set(-1.52, 0.6, 0);
    corpse.J.head.visible = false; corpse.J.shL.rotation.set(-1, 0, 1.2); corpse.J.thR.rotation.x = 0.3; sc.add(corpse.root);
    // chain-link fence with a zombie behind it
    const pts = [];
    for (let x = 1.6; x <= 5.01; x += 0.12) { pts.push(x, 0, -1.6, x + 0.6, 2.4, -1.6, x, 2.4, -1.6, x + 0.6, 0, -1.6); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    sc.add(new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: 0x3a3a3a })));
    for (const x of [1.6, 3.3, 5.0]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), SS.std(0x444444, null, 0.4, { metalness: 0.6 })); post.position.set(x, 1.25, -1.6); sc.add(post); }
    const z = SS.buildZombie('walker'); z.root.position.set(3.0, 0, -2.2); z.root.rotation.y = -0.3; sc.add(z.root); menu.zombie = z;
  })();

  function setPreview(outfit, gear) {
    if (menu.char) menu.scene.remove(menu.char.root);
    menu.char = SS.buildPlayer(outfit, gear);
    const gun = SS.buildGun(sv().upg.start ? ['pistol', 'revolver', 'smg', 'rifle'][sv().upg.start] : 'pistol', 0);
    SS.seatGun(gun); menu.char.J.handR.add(gun);
    if (menu.myTag) menu.char.root.add(menu.myTag); // your name stays over your head while you try clothes on
    menu.scene.add(menu.char.root);
  }
  const resetPreview = () => setPreview(sv().equip.outfit, sv().equip.gear);

  // ================= The people in your room stand next to you in the safe room =================
  const crew = {}; // player id -> { root, J, tag, key, ph, i (their spot) }
  const CREW_SPOTS = [[-0.9, -0.5, 0.34], [0.95, -0.55, -0.3], [0.5, -1.45, -0.08, 2.45]]; // x, z, turn toward the camera, name height (the back row reads above the front)
  const CREW_SPOTS_NARROW = [[-0.62, -0.7, 0.3], [0.66, -0.75, -0.28], [0.24, -1.55, -0.06, 2.36]]; // phones: a tighter group
  const nameTag = (name, sub) => SS.tex(256, 128, (x, w) => {
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '600 34px Oswald, Arial Narrow, sans-serif'; x.shadowColor = 'rgba(0, 0, 0, .95)'; x.shadowBlur = 10;
    x.fillStyle = '#f2e6da'; x.fillText(String(name).toUpperCase(), w / 2, 46);
    x.shadowBlur = 6; x.fillStyle = '#d4161d'; x.fillRect(w / 2 - 34, 68, 68, 3);
    if (sub) { x.font = '500 17px Oswald, Arial Narrow, sans-serif'; x.fillStyle = '#ff7a6a'; x.fillText(sub, w / 2, 88); }
  });
  function syncCrew() {
    const list = N.active ? Object.values(N.players).filter((p) => p && p.id !== N.myId).sort((a, b) => (a.id > b.id ? 1 : -1)).slice(0, 3) : [];
    const keep = {}; let joined = false;
    list.forEach((p, i) => {
      const key = `${p.name}|${p.outfit}|${p.gear}`;
      let c = crew[p.id];
      if (c && c.key !== key) { menu.scene.remove(c.root); c = null; } // new clothes: dress them again
      if (!c) {
        joined = joined || !crew[p.id];
        const h = SS.buildPlayer(p.outfit, p.gear);
        const gun = SS.buildGun('pistol', 0); SS.seatGun(gun); h.J.handR.add(gun);
        const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTag(p.name, p.id === 'h' ? 'HOST' : ''), transparent: true, depthWrite: false, fog: false }));
        tag.scale.set(0.74, 0.37, 1); tag.position.y = 2.12; h.root.add(tag);
        menu.scene.add(h.root);
        c = crew[p.id] = { root: h.root, J: h.J, tag, key, ph: rand(0, 6.28) };
      }
      c.i = i; keep[p.id] = 1;
    });
    for (const id in crew) if (!keep[id]) { menu.scene.remove(crew[id].root); delete crew[id]; }
    // your own name over your head while you are in a room with people
    const mine = list.length ? `${N.me().name}|${N.isHost}` : '';
    if (mine !== menu.myKey) {
      menu.myKey = mine;
      if (menu.myTag) { if (menu.myTag.parent) menu.myTag.parent.remove(menu.myTag); menu.myTag.material.map.dispose(); menu.myTag = null; }
      if (mine) {
        menu.myTag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTag(N.me().name, N.isHost ? 'YOU · HOST' : 'YOU'), transparent: true, depthWrite: false, fog: false }));
        menu.myTag.scale.set(0.74, 0.37, 1); menu.myTag.position.y = 2.12;
        if (menu.char) menu.char.root.add(menu.myTag);
      }
    }
    if (joined && mode === 'menu' && !titleUp) { menu.dark = Math.max(menu.dark, 0.45); SS.Audio.uiOpen(); } // the lights die for a beat... and they are standing there
  }
  function poseCrew(t) {
    for (const id in crew) {
      const c = crew[id], J = c.J, s = (innerWidth < 820 || innerHeight <= 500 ? CREW_SPOTS_NARROW : CREW_SPOTS)[c.i], ph = c.ph;
      c.tag.position.y = s[3] || 2.12;
      c.root.position.set(s[0], 0, s[1]); c.root.rotation.y = s[2] + Math.sin(t * 0.21 + ph) * 0.1;
      J.spine.rotation.x = 0.05 + Math.sin(t * 1.5 + ph) * 0.015;
      J.head.rotation.y = Math.sin(t * 0.33 + ph) * 0.45 - s[2] * 0.6; J.head.rotation.x = 0.08 + Math.sin(t * 0.5 + ph) * 0.04;
      J.shR.rotation.set(-0.25, 0, 0.1); J.elR.rotation.x = -0.75; J.handR.rotation.x = 0.4;
      J.shL.rotation.set(-0.2, 0, -0.22); J.elL.rotation.x = -1.0;
      J.thL.rotation.x = -0.05; J.thR.rotation.x = 0.08; J.knL.rotation.x = J.knR.rotation.x = 0.06;
    }
  }

  function updateMenu(dt) {
    menu.t += dt;
    const t = menu.t;
    if (menu.char) {
      const J = menu.char.J, r = menu.char.root;
      r.rotation.y = 0.12 + Math.sin(t * 0.25) * 0.25;
      J.spine.rotation.x = 0.06 + Math.sin(t * 1.6) * 0.015;
      J.head.rotation.y = Math.sin(t * 0.4) * 0.5; J.head.rotation.x = 0.1;
      J.shR.rotation.set(-0.25, 0, 0.1); J.elR.rotation.x = -0.75; J.handR.rotation.x = 0.4;
      J.shL.rotation.set(-0.2, 0, -0.22); J.elL.rotation.x = -1.0;
      J.thL.rotation.x = -0.05; J.thR.rotation.x = 0.08; J.knL.rotation.x = J.knR.rotation.x = 0.06;
    }
    poseCrew(t);
    const Z = menu.zombie.J, a = t * 2.4, s = Math.sin(a);
    Z.shL.rotation.set(-1.45 + Math.sin(t * 3) * 0.12, 0, -0.1); Z.shR.rotation.set(-1.35 - Math.sin(t * 3 + 1) * 0.12, 0, 0.1);
    Z.head.rotation.z = 0.35 + s * 0.08; Z.spine.rotation.x = 0.15 + Math.abs(s) * 0.08;
    Z.thL.rotation.x = s * 0.15; Z.thR.rotation.x = -s * 0.15;
    if (Z.jaw) Z.jaw.rotation.x = 0.12 + Math.max(0, Math.sin(t * 6.5)) * 0.32; // teeth snapping behind the fence
    menu.zombie.root.position.x = 3.0 + Math.sin(t * 0.3) * 0.6;
    // every so often the lights die, the screen stutters and something screams far away
    menu.scare -= dt; menu.dark = Math.max(0, menu.dark - dt);
    if (menu.scare <= 0) {
      menu.scare = rand(16, 30); menu.dark = 0.7;
      for (const el of [$('menu'), $('title')]) { el.classList.remove('flick'); void el.offsetWidth; el.classList.add('flick'); }
      if (SS.Audio.ctx && Math.random() < 0.6) SS.Audio.scream();
    }
    const flick = menu.dark > 0 ? (Math.random() < 0.15 ? 0.6 : 0.02) : Math.random() < 0.02 ? 0.05 : 0.85 + Math.sin(t * 23) * Math.sin(t * 7) * 0.15;
    menu.spot.intensity = 3.2 * flick; menu.bulb.visible = flick > 0.3;
    if (SS.Audio.buzz) SS.Audio.buzz.gain.value = flick > 0.3 ? 0.008 : 0;
    menu.red.intensity = (0.8 + Math.sin(t * 2) * 0.4) * (titleUp ? 2.6 : 1);
    // the camera glides between shots (title, lobby, close on your character in the wardrobe) and leans with the mouse
    const narrow = innerWidth < 820 && innerHeight > 500; // portrait phones; landscape phones use the side layout
    const squad = Object.keys(crew).length > 0; // people in your room: pull back so the whole group fits
    const shot = titleUp ? SHOTS.title : narrow ? (squad ? SHOTS.narrowSquad : SHOTS.narrow) : tab === 'wardrobe' ? SHOTS.wardrobe : squad ? (innerHeight <= 500 ? SHOTS.shortSquad : SHOTS.squad) : SHOTS.lobby;
    menu.swoop = Math.max(0, menu.swoop - dt);
    const k = 1 - Math.exp(-dt * (menu.swoop > 0 ? 1.5 : 2.4)), lean = titleUp ? 0.5 : 1;
    const px = shot.p[0] + menu.mx * 0.35 * lean + (titleUp ? Math.sin(t * 0.17) * 0.25 : 0), py = shot.p[1] - menu.my * 0.16 * lean, pz = shot.p[2] + (titleUp ? Math.sin(t * 0.11) * 0.2 : 0);
    menu.camP.x += (px - menu.camP.x) * k; menu.camP.y += (py - menu.camP.y) * k; menu.camP.z += (pz - menu.camP.z) * k;
    menu.camL.x += (shot.l[0] + menu.mx * 0.12 - menu.camL.x) * k; menu.camL.y += (shot.l[1] - menu.my * 0.06 - menu.camL.y) * k; menu.camL.z += (shot.l[2] - menu.camL.z) * k;
    menu.cam.position.copy(menu.camP); menu.cam.lookAt(menu.camL);
  }
  const SHOTS = {
    title: { p: [1.6, 1.55, 2.9], l: [1.4, 1.35, -2.2] },   // low and close on the zombie rattling the fence
    lobby: { p: [0.3, 1.5, 3.9], l: [0.42, 1.05, 0] },
    wardrobe: { p: [0.22, 1.32, 2.8], l: [0.34, 0.98, 0] }, // closer on your character
    narrow: { p: [0, 2.0, 6.2], l: [0.2, 0.7, 0] },
    squad: { p: [0.25, 1.62, 5.1], l: [0.5, 1.0, -0.4] },   // you and your room, side by side
    narrowSquad: { p: [0, 2.0, 7.6], l: [0.05, 1.18, -0.4] },  // portrait phones: the group sits between the tabs and the panel
    shortSquad: { p: [1.45, 1.75, 5.2], l: [1.45, 1.05, -0.7] }, // landscape phones: the group stands left of the big panel
  };
  Object.assign(menu, { camP: new THREE.Vector3(...SHOTS.title.p), camL: new THREE.Vector3(...SHOTS.title.l), mx: 0, my: 0, swoop: 0, scare: rand(12, 20), dark: 0 });
  addEventListener('mousemove', (e) => { if (mode === 'menu') { menu.mx = e.clientX / innerWidth - 0.5; menu.my = e.clientY / innerHeight - 0.5; } });

  // ================= Title screen: the logo, the clock, "press any key" =================
  let titleUp = document.body.classList.contains('at-title');
  (function buildTitle() {
    document.querySelectorAll('.clock .ticks').forEach((g) => { // 60 ticks, every fifth one heavy
      let s = '';
      for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r1 = big ? 68 : 77; s += `<line class="${big ? 'big' : ''}" x1="${(Math.sin(a) * r1).toFixed(1)}" y1="${(-Math.cos(a) * r1).toFixed(1)}" x2="${(Math.sin(a) * 84).toFixed(1)}" y2="${(-Math.cos(a) * 84).toFixed(1)}"/>`; }
      g.innerHTML = s;
    });
    const logo = document.querySelector('#title .logo'); // blood oozing off the letters, dripping down the screen
    for (let i = 0; i < 9; i++) {
      const d = document.createElement('i'); d.className = 'drip';
      d.style.left = (5 + i * 10.6 + rand(-3, 3)).toFixed(1) + '%';
      d.style.setProperty('--h', rand(16, 64).toFixed(0) + 'px'); d.style.setProperty('--d', rand(4.5, 9).toFixed(1) + 's'); d.style.setProperty('--delay', rand(0.5, 7).toFixed(1) + 's');
      logo.appendChild(d);
    }
    $('press').textContent = SS.mobile ? 'TAP TO BEGIN' : 'PRESS ANY KEY';
    const tag = 'how long can you last?'; let n = 0;
    menu.startTitle = () => setTimeout(function type() { document.getElementById('tTag').textContent = tag.slice(0, n); if (n++ < tag.length) setTimeout(type, rand(55, 170)); }, 1700); // starts with the first frame
  })();
  function enterMenu() {
    if (!titleUp) return;
    titleUp = false;
    SS.Audio.init(); SS.Audio.stinger(); SS.Audio.startAmbient('lobby'); SS.Music.start(); SS.Music.setMode('lobby');
    const t = $('title'), m = $('menu');
    t.classList.add('out'); setTimeout(() => t.classList.add('hidden'), 1200);
    document.body.classList.remove('at-title');
    m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter');
    setTimeout(() => m.classList.remove('enter'), 2200);
    menu.swoop = 1.6;
    ['coins', 'bestWave', 'totalKills'].forEach((id) => { $(id).dataset.v = 0; }); refreshTop(); // the numbers count up
    setHead(tab, true);
  }
  addEventListener('keydown', (e) => { if (titleUp && !e.repeat && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) { e.preventDefault(); enterMenu(); } });
  $('title').addEventListener('pointerdown', () => enterMenu());

  // ================= Dust and embers drifting up through the light =================
  const motes = { c: $('motes'), x: null, p: [] };
  function drawMotes(dt) {
    const c = motes.c;
    if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
    const x = motes.x || (motes.x = c.getContext('2d'));
    if (!motes.p.length) for (let i = 0; i < (SS.mobile ? 28 : 70); i++) motes.p.push({ x: Math.random(), y: Math.random(), s: rand(0.6, 2.2), v: rand(0.006, 0.024), w: rand(0, 6.28), a: rand(0.15, 0.55), ember: Math.random() < 0.22 });
    x.clearRect(0, 0, c.width, c.height);
    for (const m of motes.p) {
      m.y -= m.v * dt; m.w += dt * 0.7; m.x += Math.sin(m.w) * 0.00035;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const a = m.a * (0.55 + 0.45 * Math.sin(m.w * 2.3));
      x.fillStyle = m.ember ? `rgba(255, ${90 + (m.s * 30) | 0}, 50, ${a})` : `rgba(225, 205, 190, ${a * 0.8})`;
      x.beginPath(); x.arc(m.x * c.width, m.y * c.height, m.s, 0, 7); x.fill();
    }
  }

  // ================= Settings =================
  function applySettings() {
    const s = SS.settings(), q = SS.qual();
    renderer.setPixelRatio(Math.min(devicePixelRatio, q.dprCap) * s.res);
    renderer.setSize(innerWidth, innerHeight);
    document.documentElement.style.setProperty('--bright', s.brightness);
    $('grain').style.display = s.grain ? '' : 'none';
    $('fps').style.display = s.fps ? 'block' : 'none';
    document.body.classList.toggle('nofx', s.menuFx === false);
    SS.Audio.setVolume(s.volume, s.ambience);
    SS.Music.applyVolume(); SS.Music.refresh();
    for (const l of [menu.spot, game && game.flashlight]) {
      if (!l) continue;
      l.castShadow = s.shadows;
      if (l.shadow.mapSize.x !== q.shadowSize) { l.shadow.mapSize.setScalar(q.shadowSize); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } }
    }
  }
  // One settings panel, used by the lobby ⚙ tab and the in-game menu
  function renderSettings(box) {
    const s = SS.settings();
    const pct = (v) => Math.round(v * 100) + '%', mul = (v) => (+v).toFixed(2) + '×', deg = (v) => Math.round(v) + '°';
    const fmts = { res: pct, brightness: pct, mouseSens: mul, adsSens: mul, touchSens: mul, fov: deg, volume: pct, ambience: pct, music: pct };
    const tracks = SS.Music.tracks.length;
    const slider = (k, label, min, max, step) => `<div class="set"><label>${label}<b data-of="${k}">${fmts[k](s[k])}</b></label><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"></div>`;
    const toggle = (k, label) => `<label class="set tog"><span>${label}</span><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}><i></i></label>`;
    const seg = (k, label, opts) => `<div class="set"><label>${label}</label><div class="seg">${opts.map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${s[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`;
    box.innerHTML = `
      <h2>Graphics</h2>
      ${seg('quality', 'Quality preset', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']])}
      ${slider('res', 'Resolution', 0.5, 1, 0.05)}
      ${toggle('shadows', 'Flashlight shadows')}
      ${slider('brightness', 'Brightness', 0.6, 1.6, 0.05)}
      ${toggle('grain', 'Film grain')}
      ${toggle('fps', 'Show FPS')}
      <h2>Performance</h2>
      ${seg('fpsCap', 'Frame rate limit', [['off', 'Unlimited'], ['60', '60 FPS'], ['30', '30 FPS (battery saver)']])}
      ${seg('crowdCap', 'Max zombies on screen', [['auto', 'Auto'], ['12', '12'], ['18', '18'], ['24', '24']])}
      ${seg('lampsMax', 'Real-time lamp lights', [['auto', 'Auto'], ['0', 'None'], ['2', '2'], ['4', '4']])}
      ${seg('decals', 'Blood stains kept', [['low', 'Few'], ['normal', 'Normal'], ['high', 'Many']])}
      ${toggle('menuFx', 'Menu fog & dust effects')}
      <p class="tip">Lower these if the game stutters. Zombie count and lamp lights apply from the next match.</p>
      <p class="tip">Quality also changes how many lamps are lit and how many zombies can be on screen at once (applies from the next match).</p>
      <h2>Camera</h2>
      ${seg('view', 'View', [['first', 'First person'], ['third', 'Third person']])}
      ${seg('blur', 'Motion blur', [['off', 'Off'], ['low', 'Low'], ['high', 'High']])}
      ${toggle('bob', 'Head bob & weapon sway')}
      <h2>Controls</h2>
      ${SS.mobile ? slider('touchSens', 'Look sensitivity', 0.2, 3, 0.05) : slider('mouseSens', 'Mouse sensitivity', 0.2, 3, 0.05)}
      ${slider('adsSens', 'Aiming sensitivity (AIM)', 0.2, 1.5, 0.05)}
      ${slider('fov', 'Field of view', 55, 95, 1)}
      ${toggle('invertY', 'Invert look up / down')}
      ${SS.mobile ? toggle('aimAssist', 'Aim assist') : ''}
      <h2>Gore &amp; sound</h2>
      ${seg('gore', 'Blood & gore', [['low', 'Low'], ['normal', 'Normal'], ['extreme', 'Extreme']])}
      ${toggle('shake', 'Screen shake')}
      ${seg('gunSound', 'Gun sounds', [['soft', 'Suppressed'], ['punchy', 'Loud &amp; real']])}
      ${toggle('zombieSounds', 'Zombie sounds (groans, screams, whispers)')}
      ${slider('volume', 'Volume', 0, 1, 0.05)}
      ${slider('ambience', 'Ambience', 0, 1, 0.05)}
      <h2>Music</h2>
      ${seg('soundtrack', 'Soundtrack', [['original', 'Dead Hours score'], ['custom', 'My music'], ['off', 'Off']])}
      ${slider('music', 'Music volume', 0, 1, 0.05)}
      ${s.soundtrack === 'custom' ? `
        <div class="set mymusic">
          <p class="tip">Play music you own from this device. Files stay in this browser and are never uploaded or shared.</p>
          <div class="mm-row"><b>${tracks ? `${tracks} track${tracks > 1 ? 's' : ''}` : 'No tracks yet'}</b>${SS.Music.nowPlaying && tracks ? `<span>▶ ${esc(SS.Music.nowPlaying)}</span>` : ''}</div>
          <input type="file" accept="audio/*,.mp3,.ogg,.wav,.m4a,.flac,.opus" multiple data-files hidden>
          <button class="btn small go" data-add>Add music files</button>
          ${tracks ? '<button class="btn small" data-next>Next track</button><button class="btn small" data-clear>Remove all</button>' : ''}
        </div>` : ''}
      <button class="btn small" data-reset>Reset settings</button>`;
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
      el.addEventListener('input', () => { const k = el.dataset.k; s[k] = parseFloat(el.value); box.querySelector(`[data-of="${k}"]`).textContent = fmts[k](s[k]); applySettings(); });
      el.addEventListener('change', () => SS.Save.save());
    });
    box.querySelectorAll('input[type=checkbox]').forEach((el) => el.addEventListener('change', () => {
      s[el.dataset.k] = el.checked; applySettings(); SS.Save.save();
      if (el.dataset.k === 'zombieSounds' && el.checked) { SS.Audio.init(); setTimeout(() => SS.Audio.groan(0.45, 0), 60); } // a taste of what you turned back on
    }));
    box.querySelectorAll('.seg button').forEach((el) => el.addEventListener('click', () => {
      const k = el.dataset.k, v = el.dataset.v; s[k] = v;
      if (k === 'quality') { s.res = SS.QUALITY[v].res; s.shadows = SS.QUALITY[v].shadows; }
      if (k === 'view' && game) game.setView(v);
      if (k === 'blur') post.reset();
      if (k === 'soundtrack') { SS.Audio.init(); SS.Music.start(); }
      if (k === 'gunSound') { SS.Audio.init(); setTimeout(() => SS.Audio.shot('pistol', 0.8), 60); }
      applySettings(); SS.Save.save(); renderSettings(box);
    }));
    box.querySelector('[data-reset]').addEventListener('click', () => { Object.assign(s, SS.defaultSettings()); applySettings(); SS.Save.save(); renderSettings(box); });
  }

  // ================= Lobby UI =================
  let tab = 'play', netMsg = '';
  const N = SS.Net;
  const hexs = (c) => '#' + c.toString(16).padStart(6, '0');
  const esc = (s) => String(s || '').replace(/[<>&"']/g, '');
  // numbers tick up to their new value instead of jumping
  function countTo(el, v) {
    const from = +el.dataset.v || 0; el.dataset.v = v;
    if (from === v) { el.textContent = v; return; }
    const t0 = performance.now(), dur = Math.min(1400, 500 + Math.abs(v - from) * 2);
    (function step(now) { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (v - from) * e); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function refreshTop() {
    countTo($('coins'), sv().coins); countTo($('bestWave'), sv().bestWave); countTo($('totalKills'), sv().kills);
    const rp = $('roomPill');
    rp.classList.toggle('hidden', !N.active);
    if (N.active) rp.innerHTML = `Room <b>${N.code}</b> · ${N.count()}/4`;
  }
  // panel header: a roman numeral, a blackletter title and a typed subtitle; the panel wipes in when the section changes
  const TAB_INFO = {
    play: ['I', 'Deploy', 'pick a map. survive the night.'], online: ['II', 'Online', 'bring friends into the dark'],
    wardrobe: ['III', 'Wardrobe', 'dress for your funeral'], upgrades: ['IV', 'Perks', 'scars that keep you alive'],
    settings: ['V', 'Settings', 'tune the nightmare'], help: ['VI', 'Help', 'read this before you die'],
  };
  let headTab = null, subTimer = 0;
  function setHead(t, force) {
    if (t === headTab && !force) return;
    headTab = t;
    const [num, title, sub] = TAB_INFO[t] || TAB_INFO.play, el = $('pSub');
    $('pNum').textContent = num; $('pTitle').textContent = title;
    clearTimeout(subTimer); let k = 0;
    (function type() { el.textContent = sub.slice(0, k); if (k++ < sub.length) subTimer = setTimeout(type, 26); })();
    const p = document.querySelector('.panel'); p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap');
  }
  function renderTab() {
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab && !$('menu').classList.contains('closed')));
    setHead(tab);
    const s = sv(), body = $('tabBody');
    if (tab === 'play') {
      const guest = N.active && !N.isHost;
      body.innerHTML = `<h2>${N.active ? (guest ? 'The host picks the map' : 'Pick a map — your whole room deploys') : 'Choose where to die'}</h2>` + SS.MAPS.map((m) => {
        const locked = s.bestWave < m.unlock;
        const label = locked ? `Reach wave ${m.unlock}` : guest ? 'Host picks' : N.active ? 'Deploy squad' : 'Deploy';
        return `<div class="map-card ${locked ? 'locked' : ''}" data-map="${m.id}">
          <div class="thumb ${m.id}"></div>
          <div class="info"><h3>${m.name}${s.eggs && s.eggs[m.id] ? '<span class="egg" title="Secret found">✦</span>' : ''}</h3><p>${m.desc}</p>
            <div class="meta"><span class="stars">${'☠'.repeat(m.stars)}<i>${'☠'.repeat(3 - m.stars)}</i></span><span>Best wave ${s.best[m.id] || 0}</span></div>
          </div>
          <button class="btn ${locked || guest ? '' : 'go'}" ${locked || guest ? 'disabled' : ''}>${label}</button>
        </div>`;
      }).join('');
      body.querySelectorAll('.map-card:not(.locked) .btn:not([disabled])').forEach((b) => b.addEventListener('click', (e) => startMatch(e.target.closest('.map-card').dataset.map)));
    } else if (tab === 'online') {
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
          <div class="plist">${list.map((p) => `<div class="pl"><span>${esc(p.name)}</span>${p.id === 'h' ? '<em>HOST</em>' : ''}${p.id === N.myId ? '<em class="you">YOU</em>' : ''}</div>`).join('')}</div>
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
    } else if (tab === 'settings') {
      renderSettings(body);
    } else if (tab === 'wardrobe') {
      const fams = {}; // a look -> its colourways
      SS.OUTFITS.forEach((o) => { if (o.variantOf) (fams[o.variantOf] = fams[o.variantOf] || []).push(o); });
      const state = (kind, v) => (s.equip[kind === 'outfits' ? 'outfit' : 'gear'] === v.id ? 'Equipped' : s.owned[kind].includes(v.id) ? 'Owned' : `${v.price} ¢`);
      const stCls = (t) => (t === 'Equipped' ? 'eq' : t === 'Owned' ? 'own' : 'buy');
      const swatch = (o) => `<i style="background:${hexs(o.hair[0])}"></i><i style="background:${hexs(o.top[0])}"></i><i style="background:${hexs(o.skirt || o.legs[0])}"></i>`;
      const card = (kind, it) => {
        const slot = kind === 'outfits' ? 'outfit' : 'gear', fam = kind === 'outfits' && fams[it.id] ? [it, ...fams[it.id]] : null;
        const cur = (fam && fam.find((v) => s.equip[slot] === v.id)) || it; // the card shows the colourway you wear
        const owned = s.owned[kind].includes(cur.id), eq = s.equip[slot] === cur.id, st = state(kind, cur);
        const icon = kind === 'outfits' ? `<div class="swatch">${swatch(cur)}</div>` : `<div class="emoji">${it.icon}</div>`;
        const dots = fam ? `<div class="cw">${fam.map((v) => `<b data-v="${v.id}" class="${v === cur ? 'on' : ''} ${s.owned.outfits.includes(v.id) ? 'own' : ''}" style="background:linear-gradient(135deg, ${hexs(v.top[0])} 50%, ${hexs(v.skirt || v.legs[0])} 50%)" title="${v.cw || 'Original'}"></b>`).join('')}</div>` : '';
        return `<div class="item ${eq ? 'eq' : ''} ${owned ? 'own' : ''} ${it.anime ? 'anime' : ''} ${it.nightmare ? 'night' : ''} ${it.gothic ? 'goth' : ''}" data-kind="${kind}" data-id="${cur.id}">${icon}<div class="nm">${it.name}</div>${fam ? `<div class="cwn">${cur.cw || 'Original'}</div>` : ''}
          <div class="pr" data-st="${stCls(st)}">${st}</div>${dots}</div>`;
      };
      const grid = (kind, list) => `<div class="grid">${list.map((x) => card(kind, x)).join('')}</div>`;
      const base = SS.OUTFITS.filter((o) => !o.variantOf);
      body.innerHTML = `<p class="tip">Every look now comes in more colours: the dots under a card are its colourways. ${SS.mobile ? 'Tap a dot to buy or wear it.' : 'Hover a dot to try it on, click it to buy or wear it.'}</p>
        <h2 class="new-h">Boys <span>new looks</span></h2>${grid('outfits', base.filter((o) => !o.anime && !o.nightmare && !o.gothic && o.body !== 'f'))}
        <h2 class="new-h">Girls <span>new looks</span></h2>${grid('outfits', base.filter((o) => !o.anime && !o.nightmare && !o.gothic && o.body === 'f'))}
        <h2 class="anime-h">Anime collection <span>new</span></h2>${grid('outfits', base.filter((o) => o.anime))}
        <h2 class="night-h">Nightmares <span>new</span></h2><p class="tip">Masks and things that should not be walking around. A mask takes the place of headgear.</p>${grid('outfits', base.filter((o) => o.nightmare))}
        <h2 class="goth-h">Gothic <span>new</span></h2><p class="tip">Dressed for a funeral, and some of them for their own. Veils, hoods and crowns take the place of headgear.</p>${grid('outfits', base.filter((o) => o.gothic))}
        <h2 class="new-h">Headgear <span>new</span></h2>${grid('gear', SS.GEAR.filter((g) => !g.anime))}
        <h2 class="anime-h">Anime accessories <span>new</span></h2>${grid('gear', SS.GEAR.filter((g) => g.anime))}
        <p class="tip">${SS.mobile ? 'Tap to buy or equip.' : 'Hover to preview. Click to buy or equip.'}</p>`;
      body.querySelectorAll('.item').forEach((el) => {
        const kind = el.dataset.kind, id = el.dataset.id;
        el.addEventListener('mouseenter', () => (kind === 'outfits' ? setPreview(id, s.equip.gear) : setPreview(s.equip.outfit, id)));
        el.addEventListener('mouseleave', resetPreview);
        el.addEventListener('click', () => buyOrEquip(kind, id, el));
        const nm = el.querySelector('.cwn'), pr = el.querySelector('.pr'), sw = el.querySelector('.swatch');
        const show = (v) => { nm.textContent = v.cw || 'Original'; const st = state(kind, v); pr.textContent = st; pr.dataset.st = stCls(st); sw.innerHTML = swatch(v); };
        el.querySelectorAll('.cw b').forEach((d) => { // a colourway: hover to try it on, click to buy or wear it
          const v = SS.OUTFITS.find((o) => o.id === d.dataset.v), mine = SS.OUTFITS.find((o) => o.id === id);
          d.addEventListener('mouseenter', () => { setPreview(v.id, s.equip.gear); show(v); });
          d.addEventListener('mouseleave', () => { setPreview(id, s.equip.gear); show(mine); });
          d.addEventListener('click', (e) => { e.stopPropagation(); buyOrEquip(kind, v.id, el); });
        });
      });
    } else if (tab === 'upgrades') {
      body.innerHTML = `<h2>Perks</h2>` + SS.UPGRADES.map((u) => {
        const lv = s.upg[u.id], max = lv >= u.prices.length, price = u.prices[lv];
        return `<div class="upg"><div class="ic">${u.icon}</div><div class="info"><h3>${u.name}</h3><p>${u.desc}</p>
          <div class="pips">${u.prices.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
          <button class="btn ${max ? '' : 'go'}" data-upg="${u.id}" ${max ? 'disabled' : ''}>${max ? 'MAX' : `${price} ¢`}</button></div>`;
      }).join('');
      body.querySelectorAll('[data-upg]').forEach((b) => b.addEventListener('click', () => buyUpgrade(b.dataset.upg, b)));
    } else {
      body.innerHTML = `<h2>How to survive</h2>
        <ul class="help">
          <li><kbd>WASD</kbd> move · <kbd>Shift</kbd> sprint · <kbd>Space</kbd> jump · <kbd>Mouse</kbd> aim</li>
          <li><kbd>LMB</kbd> shoot · <kbd>RMB</kbd> aim down sights · <kbd>R</kbd> reload</li>
          <li><kbd>E</kbd> pick up / Mystery Box · <kbd>1</kbd><kbd>2</kbd> / <kbd>Q</kbd> / wheel swap</li>
          <li><kbd>V</kbd> knife · <kbd>G</kbd> Shockwave · <kbd>C</kbd> first / third person · <kbd>Esc</kbd> pause</li>
        </ul>
        <p><b>Phone / tablet:</b> hold the phone sideways. Drag on the left side to walk (push to the edge to sprint), drag on the right side to look around. Hold <b>FIRE</b> to shoot (you can drag it to aim), tap <b>AIM</b> to zoom, tap <b>⤒</b> to jump. Aiming pulls a little toward the nearest zombie. On iPhone, tap Share → <b>Add to Home Screen</b> for real fullscreen.</p>
        <p>Zombies come in waves. Wave 1 has 5 of them. Every wave brings more, and they get tougher. Runners show up from wave 3, and a Brute leads every 5th wave.</p>
        <p><b>Headshots</b> deal 2.5× damage and blow heads off. Shoot limbs to tear them off. Wreck both legs and they crawl.</p>
        <p><b>Mystery Box:</b> every map has a glowing box. Walk up and press <kbd>E</kbd> to spend <b>950 points</b> on a random weapon (you earn points for every hit and kill). Take it before it sinks back. If a grinning doll pops out, you get your points back and the box moves somewhere else.</p>
        <p><b>✦ Wonder weapons:</b> every map hides one in its Mystery Box, and you can only get it there: the Wraith Lantern (Hollow Manor), Detention Coil (Midnight School), Thornmother (Whispering Woods), Atomizer X-9 (Ashfall Acres), Kitsune Fan (Sakura Shrine), The Ripper (Slaughterhouse 9), Shock Therapy (Ward 13), the Hellfire Skull (Hellmouth and Gehenna), the Cryo Lance (Ravenmoor), Dead Air (Nattmark) and Silent Night (Kaltenberg). Each one shoots something different.</p>
        <p><b>Melee on the walls:</b> every map has two melee weapons hanging on its walls (Machete, Nail Bat, Crowbar, Lead Pipe, Butcher's Cleaver, Fire Axe, Katana, Sledgehammer, Reaper Scythe). Walk up, press <kbd>E</kbd> and pay with points. Hold it like a gun: fire swings it through several zombies at once, aim high for heads.</p>
        <p><b>✦ Secrets:</b> every map hides one small secret somewhere off the beaten path. Some want to be used, some want to be shot, and one only wants you to stand still for a while. Find one and its map card gets a ✦.</p>
        <p><b>New zombies:</b> Spitters spit acid from range, Stalkers pounce on all fours, Bombers explode, and Riot zombies' armor shrugs off bullets: aim for the head. Bosses have far more health, new tricks, and below 40% they turn enraged and call for help.</p>
        <p><b>Hellmouth:</b> the cracked craters are fire vents. They rumble and steam, then throw up a column of fire: it burns you, and it sets zombies alight too, so lead them across.</p>
        <p><b>Gehenna:</b> the iron grates are spike traps. They rattle and glow red, then spikes punch up through whoever stands on them: jump to clear them, or lead the horde across.</p>
        <p><b>Nattmark:</b> walk onto a staircase, a hatch or a ladder (and the metro stairs on the street) to go to another floor or under the city. Locked doors open for points (stand at the door, press <kbd>E</kbd>): there is always a longer way around. Some walls are cracked: shoot or hit them until they give and find what is hidden behind.</p>
        <p>Zombies no longer drop weapons, and drops are rare now (about 3 kills in 100): ammo, medkits, <span style="color:#8ab4ff">Kevlar Vests</span> (armor), <span style="color:#6aff6a">Adrenaline</span> (faster, no stamina loss, healing), <span style="color:#ff3030">Blood Fury</span> (2× damage), <span style="color:#ffc020">Blood Money</span> (2× points), the <span style="color:#9fd8ff">Stopped Clock</span> (the dead crawl), the <span style="color:#ffa040">Bottomless Mag</span> (no reloading) and <span style="color:#ff5a1a">Last Rites</span> (everything near the cross burns). Bosses always drop a medkit, ammo and Blood Money.</p>
        <p><b>Shockwave</b> (perk): press <kbd>G</kbd> to blast nearby zombies away and stagger them.</p>
        <p>When you die, kills, headshots and waves reached turn into coins (¢) for outfits, headgear and perks. Every outfit also comes in two other colourways: pick one with the dots under its card in the Wardrobe.</p>
        <p><b>Online co-op (2–4 players, free):</b> one player opens <b>Online → Create room</b> and sends the 5-letter code. Friends open the same game link, go to <b>Online</b> and join with the code. The host picks the map. If you go down, a teammate revives you by holding <kbd>E</kbd>. Press <kbd>Enter</kbd> or <kbd>T</kbd> to chat (on phones tap 💬). The match ends when the whole squad is down.</p>
        <button class="btn small" id="resetSave">Reset save data</button>`;
      $('resetSave').addEventListener('click', () => { if (confirm('Erase all coins, items and progress?')) { SS.Save.reset(); resetPreview(); refreshTop(); renderTab(); } });
    }
  }
  function buyOrEquip(kind, id, el) {
    SS.Audio.init();
    const s = sv(), list = kind === 'outfits' ? SS.OUTFITS : SS.GEAR, it = list.find((x) => x.id === id);
    if (!s.owned[kind].includes(id)) {
      if (s.coins < it.price) { SS.Audio.deny(); el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return; }
      s.coins -= it.price; s.owned[kind].push(id); SS.Audio.coin();
    }
    s.equip[kind === 'outfits' ? 'outfit' : 'gear'] = id; SS.Save.save();
    N.updateMe();
    resetPreview(); refreshTop(); renderTab();
  }
  function buyUpgrade(id, btn) {
    SS.Audio.init();
    const s = sv(), u = SS.UPGRADES.find((x) => x.id === id), price = u.prices[s.upg[id]];
    if (price === undefined) return;
    if (s.coins < price) { SS.Audio.deny(); btn.classList.remove('nope'); void btn.offsetWidth; btn.classList.add('nope'); return; }
    s.coins -= price; s.upg[id]++; SS.Save.save(); SS.Audio.coin();
    refreshTop(); renderTab(); if (id === 'start') resetPreview();
  }
  // The right-hand panel can be put away: click the section that is already open (or ✕, or Esc) and only the room is
  // left, with your character in it. Any section brings it back.
  function setPanel(open) {
    const m = $('menu'), was = !m.classList.contains('closed');
    m.classList.toggle('closed', !open);
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', open && b.dataset.tab === tab));
    if (was !== open && SS.Audio.uiOpen) SS.Audio.uiOpen();
  }
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
    SS.Audio.init();
    if (b.dataset.tab === tab && !$('menu').classList.contains('closed')) { setPanel(false); return; }
    tab = b.dataset.tab; setPanel(true); renderTab();
  }));
  $('pClose').addEventListener('click', () => { SS.Audio.init(); setPanel(false); });
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || mode !== 'menu' || $('menu').classList.contains('hidden') || !$('result').classList.contains('hidden')) return;
    setPanel($('menu').classList.contains('closed'));
  });

  // ================= Match flow =================
  function fade(then) { const f = $('fade'); f.classList.add('on'); setTimeout(() => { then(); f.classList.remove('on'); }, 500); }
  // Online: messages that arrive while the match is still loading wait here
  let starting = false, queue = [];
  function startMatch(mapId, fromNet) {
    if (starting || mode === 'game' || mode === 'loading') return;
    if (N.active && !N.isHost && !fromNet) return; // guests wait for the host
    SS.Audio.init();
    const def = SS.MAPS.find((m) => m.id === mapId);
    starting = true; queue = [];
    if (N.active && N.isHost) { N.inGame = true; N.mapName = def.name; N.send({ t: 'start', map: mapId }); } // the public listing shows the map being played
    if (!fromNet) { lockPointer(); SS.Touch.fullscreen(); } // browsers only allow these right after a tap/click
    // the loading screen covers everything for about 5 seconds while the world is built behind it
    const t0 = performance.now();
    showLoading(def);
    SS.Music.setMode('off'); SS.Audio.stopAmbient();
    setTimeout(() => {
      $('menu').classList.add('hidden'); $('result').classList.add('hidden');
      document.body.classList.add('ingame');
      game = new SS.Game(renderer, def, { onEnd: endMatch, net: N.active ? N : null });
      game.onViewChange = () => post.reset();
      post.reset(); renderGame(game, 1 / 60); // build every shader now, not in the first second of play
      mode = 'loading';
      for (const [m, from] of queue) game.onNet(m, from);
      queue = [];
      setTimeout(() => {
        $('hud').classList.remove('hidden');
        mode = 'game'; starting = false;
        hideLoading();
        if (fromNet) setPaused(true); // a click is needed to grab the mouse
        setTimeout(() => SS.Audio.startAmbient('game'), 300);
        SS.Music.start(); SS.Music.setMode('game'); SS.Music.setState({ hell: def.theme.style === 'hell', map: def.id });
      }, Math.max(300, 5000 - (performance.now() - t0)));
    }, 650);
  }
  // ================= Loading screen =================
  const TIPS = ['Headshots deal 2.5× damage and pop heads clean off.', 'Shoot their legs off and they have to crawl.', 'The Mystery Box costs 950 points. Every hit earns 10.',
    'Every map hides its own wonder weapon in the Mystery Box.', 'When your stamina runs out you can only walk until the bar is full again.', 'Bosses come every 3 waves. Listen for them.',
    'Shockwave (perk) throws back everything around you. Press G.', 'In co-op, hold E on a downed friend to bring them back.', 'If a grinning doll comes out of the box, it is leaving.',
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
  function showLoading(def) {
    const L = $('loading');
    $('ldArt').className = 'ld-art thumb ' + def.id;
    $('ldMap').textContent = def.name.toUpperCase(); $('ldMap').dataset.text = def.name.toUpperCase();
    $('ldTip').textContent = 'TIP: ' + TIPS[Math.floor(Math.random() * TIPS.length)];
    L.classList.remove('hidden', 'out', 'in'); void L.offsetWidth; L.classList.add('in');
    SS.Audio.loadingSting(5);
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
    if (m.t === 'start') { if (!N.isHost) startMatch(m.map, true); return; }
    if (game) game.onNet(m, from);
    else if (starting) queue.push([m, from]);
  };
  N.onLobby = () => { refreshTop(); syncCrew(); if (mode === 'menu' && (tab === 'online' || tab === 'play')) renderTab(); };
  N.onStatus = (text, kicked) => {
    netMsg = text;
    if (kicked && game && !game.over) { game.message('HOST LEFT', 'The room was closed.', true); game.endMatch(); }
    refreshTop();
    if (mode === 'menu') { tab = 'online'; renderTab(); }
  };
  function endMatch(result) {
    N.inGame = false; N.mapName = '';
    fade(() => {
      if (game) game.dispose();
      game = null; mode = 'menu';
      document.body.classList.remove('ingame');
      SS.Audio.stopAmbient(); setTimeout(() => SS.Audio.startAmbient('lobby'), 900);
      SS.Music.setMode('lobby');
      if (document.pointerLockElement) document.exitPointerLock();
      $('hud').classList.add('hidden'); $('pause').classList.add('hidden'); $('menu').classList.remove('hidden');
      resetPreview(); refreshTop(); tab = N.active ? 'online' : 'play'; $('menu').classList.remove('closed'); renderTab();
      { const mm = $('menu'); mm.classList.remove('enter'); void mm.offsetWidth; mm.classList.add('enter'); setTimeout(() => mm.classList.remove('enter'), 2200); setHead(tab, true); } // the menu builds itself in again
      showResult(result);
    });
  }
  function showResult(r) {
    const el = $('result'), card = el.querySelector('.card');
    card.innerHTML = `
      <div class="rt">${r.coop ? 'Squad wiped' : 'You died'}</div>
      <div class="rs">${r.map}${r.coop ? ' · co-op' : ''}${r.newBest ? ' · <b>New best!</b>' : ''}</div>
      <div class="rows">
        <div><span>Wave reached</span><b>${r.wave}</b></div>
        <div><span>Kills</span><b>${r.kills}</b></div>
        <div><span>Headshots</span><b>${r.headshots}</b></div>
        <div><span>Points</span><b>${r.points}</b></div>
        <div class="tot"><span>Coins earned</span><b>+${r.coins} ¢</b></div>
      </div>
      ${r.unlocked.length ? `<div class="unlock">New map unlocked: <b>${r.unlocked.join(', ')}</b></div>` : ''}
      <button class="btn go" id="resOk">Back to the safe room</button>`;
    el.classList.remove('hidden');
    $('resOk').addEventListener('click', () => { el.classList.add('hidden'); });
    setTimeout(() => SS.Audio.coin(), 300);
  }

  // ================= Pause =================
  function setPaused(p) {
    if (!game || game.over) return;
    game.paused = p; $('pause').classList.toggle('hidden', !p);
    if (p) { game.keys = {}; game.firing = false; game.adsHeld = false; }
    $('pauseTitle').textContent = game.net ? 'Menu' : 'Paused';
    $('pauseText').textContent = SS.mobile ? (game.net ? 'Online games keep running! Tap Resume to play.' : 'Tap Resume to continue.')
      : game.net ? 'Online games keep running! Click Resume to grab the mouse.' : 'Click Resume to lock the mouse again.';
    $('quit').textContent = game.net ? (game.isHost ? 'End match for everyone' : 'Leave match') : 'End run';
  }
  $('resume').addEventListener('click', () => { SS.Audio.init(); SS.Touch.fullscreen(); if (noLock) setPaused(false); else lockPointer(); });
  $('quit').addEventListener('click', () => { if (!game) return; setPaused(false); game.forfeit(); });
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
    if (e.code === 'Escape' && noLock) { setPaused(!game.paused); return; }
    if (game.paused || game.over) return;
    game.keys[e.code] = true;
    if (e.repeat) return;
    if (e.code === 'KeyR') game.reload();
    if (e.code === 'KeyE') game.interact();
    if (e.code === 'KeyV' || e.code === 'KeyF') game.knife();
    if (e.code === 'Digit1') game.switchWeapon(0);
    if (e.code === 'Digit2') game.switchWeapon(1);
    if (e.code === 'KeyQ') game.switchWeapon();
    if (e.code === 'KeyC') game.setView(game.view === 'first' ? 'third' : 'first');
    if (e.code === 'KeyG') game.ability();
    if (e.code === 'Space' && !game.spec) game.jumpBuf = 0.15; // jump (a press just before landing still counts)
    if (game.spec && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Space'].includes(e.code)) game.pickSpec(e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 1); // spectating: switch player
  });
  addEventListener('keyup', (e) => { if (game) game.keys[e.code] = false; });
  addEventListener('blur', () => { if (game) { game.keys = {}; game.firing = false; } });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    if (mode !== 'game' || !game || game.paused || game.over) return;
    if (!noLock && document.pointerLockElement !== canvas) { lockPointer(); return; }
    if (e.button === 0) game.setTrigger(true);
    if (e.button === 2) { if (game.spec) game.pickSpec(-1); else game.adsHeld = true; }
  });
  addEventListener('mouseup', (e) => {
    if (!game) return;
    if (e.button === 0) game.setTrigger(false);
    if (e.button === 2) game.adsHeld = false;
  });
  addEventListener('wheel', (e) => { if (mode === 'game' && game && !game.paused && Math.abs(e.deltaY) > 10) game.switchWeapon(); });
  addEventListener('mousemove', (e) => {
    if (mode !== 'game' || !game) return;
    if (document.pointerLockElement === canvas || noLock) game.look(e.movementX || 0, e.movementY || 0);
  });
  document.addEventListener('pointerlockchange', () => { if (mode === 'game' && game) setPaused(document.pointerLockElement !== canvas); });
  document.addEventListener('pointerlockerror', () => { noLock = true; if (game) setPaused(false); });
  addEventListener('pointerdown', () => {
    SS.Audio.init(); if (mode === 'menu') SS.Audio.startAmbient('lobby');
    SS.Music.start(); SS.Music.setMode(mode === 'menu' ? 'lobby' : 'game');
  }, { once: true });
  addEventListener('touchend', () => SS.Audio.init(), { passive: true }); // iOS only unlocks sound on a finished tap
  SS.Touch.init(() => (mode === 'game' ? game : null), () => setPaused(true));
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); menu.cam.aspect = innerWidth / innerHeight; menu.cam.updateProjectionMatrix(); });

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
    if (el.classList.contains('tab')) SS.Audio.uiOpen(); else SS.Audio.uiClick();
  }, true);

  // ================= Loop =================
  let last = performance.now(), fpsN = 0, fpsT = 0;
  let booted = false;
  function loop(now) {
    if (!booted) { booted = true; document.body.classList.add('ready'); menu.startTitle(); } // the title intro starts once the scene is on screen
    const capS = SS.settings().fpsCap, minDt = capS === '30' ? 1 / 31 : capS === '60' ? 1 / 61 : 0; // frame rate limit
    if (minDt && (now - last) / 1000 < minDt) { requestAnimationFrame(loop); return; }
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
    fpsN++; fpsT += raw;
    if (fpsT >= 0.5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = 0; fpsT = 0; }
    if (mode === 'game' && game) {
      game.update(dt); SS.Touch.update(game); renderGame(game, raw);
      // the score follows the fight: waves, crowd size, bosses, low health, death
      const alive = game.isHost ? game.zombies.filter((z) => z.state !== 'dead').length : game.leftCount;
      SS.Music.setState({ wave: game.phase === 'wave', intensity: Math.min(1, alive / 10), boss: game.zombies.some((z) => z.boss && z.state !== 'dead'), low: !game.isOut() && game.player.hp < game.player.maxHp * 0.3, over: game.over, quit: !!game.quit });
    }
    else if (mode === 'loading') { /* the loading screen covers everything */ }
    else { updateMenu(dt); renderer.render(menu.scene, menu.cam); drawMotes(dt); }
    requestAnimationFrame(loop);
  }
  applySettings(); resetPreview(); refreshTop(); renderTab();
  SS.Music.loadTracks().then(() => { SS.Music.refresh(); if (tab === 'settings') renderTab(); }); // your own music, saved on this device
  requestAnimationFrame(loop);
  // Console helpers for testing: SS.debug.step(60) advances one second of game time and renders it
  SS.debug = {
    get game() { return game; }, startMatch, net: N, menu, SHOTS,
    step(n = 1) { for (let i = 0; i < n && game; i++) game.update(1 / 60); if (game) renderGame(game, 1 / 60); },
  };
})(window.SS);
