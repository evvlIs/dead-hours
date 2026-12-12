// DEAD HOURS — the Chainsaw: a wall-buy melee weapon you hold the trigger down on.
// It is built like a real two-stroke saw: a painted housing, the starter cover and pull cord on the left, the clutch cover
// and bar nuts on the right, a guide bar with a nose sprocket and a cutting chain that really runs round it, a rear handle
// and a front wrap handle, a chain brake guard, a muffler that glows when it is worked hard. It idles and shakes in your
// hands; hold fire to rev it and it drops to point ahead, the chain runs, and anything in front of it gets cut.
// The engine is synthesized live (Web Audio): a lumpy two-stroke idle, a screaming rev, the chain whine, and the engine
// bogging down with a wet grind while it is in a body. Equipping it pull-starts it.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI;
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const LINK = 0.0135; // one chain link (a little big, so it reads at arm's length)

  // ---------------- textures ----------------
  let TX = null;
  function texs() {
    if (TX) return TX;
    // two links of chain, u along it, v across (v 1: the outside, where the cutters stand up)
    TX = {};
    TX.chain = SS.tex(128, 32, (x, w, h) => {
      x.clearRect(0, 0, w, h);
      for (let i = 0; i < 2; i++) {
        const o = i * 64;
        // the side straps and rivets (the part that rides in the bar's groove and along its rail)
        const g = x.createLinearGradient(0, 14, 0, 30); g.addColorStop(0, '#9aa0a6'); g.addColorStop(0.5, '#5a6066'); g.addColorStop(1, '#2a2e32');
        x.fillStyle = g; x.beginPath(); x.roundRect ? x.roundRect(o + 3, 15, 58, 15, 6) : x.rect(o + 3, 15, 58, 15); x.fill();
        x.fillStyle = '#1a1c1e'; x.fillRect(o + 61, 17, 3, 11); // the gap between links
        for (const rx of [o + 13, o + 51]) { x.fillStyle = '#c8ccd0'; x.beginPath(); x.arc(rx, 22, 3.2, 0, 7); x.fill(); x.fillStyle = '#4a4e52'; x.beginPath(); x.arc(rx + 0.8, 22.8, 1.6, 0, 7); x.fill(); }
        // a cutter on every other link: a chromed hook, its top plate and the depth gauge in front of it
        if (i === 0) {
          const c = x.createLinearGradient(o + 10, 0, o + 50, 0); c.addColorStop(0, '#e8ecf0'); c.addColorStop(0.6, '#b8bec4'); c.addColorStop(1, '#6a7076');
          x.fillStyle = c; x.beginPath(); x.moveTo(o + 12, 16); x.lineTo(o + 16, 6); x.quadraticCurveTo(o + 30, 1, o + 50, 3); x.lineTo(o + 44, 9); x.lineTo(o + 40, 16); x.closePath(); x.fill();
          x.fillStyle = '#fafcff'; x.fillRect(o + 26, 2.4, 22, 1.6); // the ground edge, catching the light
          x.fillStyle = '#7a8086'; x.beginPath(); x.moveTo(o + 2, 16); x.lineTo(o + 5, 9); x.lineTo(o + 9, 9); x.lineTo(o + 10, 16); x.fill(); // the depth gauge
        } else { x.fillStyle = '#80868c'; x.beginPath(); x.moveTo(o + 20, 16); x.lineTo(o + 26, 11); x.lineTo(o + 40, 11); x.lineTo(o + 44, 16); x.fill(); } // a plain tie strap
      }
      // old blood worked into the links
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${70 + Math.random() * 50},4,4,${0.25 + Math.random() * 0.35})`; x.beginPath(); x.arc(Math.random() * w, 8 + Math.random() * 22, 1 + Math.random() * 3, 0, 7); x.fill(); }
    });
    // the bar: brushed steel, a painted logo panel and a worn rail
    TX.bar = SS.tex(256, 64, (x, w, h) => {
      x.fillStyle = '#8c9298'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},0.04)`; x.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 1); }
      x.fillStyle = '#1a1a1c'; x.fillRect(22, 16, 150, 32);
      x.fillStyle = '#d83a1a'; x.font = 'bold 22px Oswald, Impact, sans-serif'; x.textBaseline = 'middle'; x.fillText('DEAD HOURS', 30, 33);
      x.fillStyle = '#e8e0d0'; x.font = 'bold 9px sans-serif'; x.fillText('PRO 72cc', 132, 22);
      x.fillStyle = 'rgba(40,30,20,0.55)'; x.fillRect(0, 0, w, 5); x.fillRect(0, h - 5, w, 5); // the rails, black with bar oil
      for (let i = 0; i < 24; i++) { x.fillStyle = `rgba(${60 + Math.random() * 40},5,4,${0.3 + Math.random() * 0.4})`; x.beginPath(); x.ellipse(w * (0.45 + Math.random() * 0.55), Math.random() * h, 2 + Math.random() * 9, 1 + Math.random() * 3, Math.random(), 0, 7); x.fill(); }
    });
    TX.grille = SS.tex(64, 64, (x, w, h) => { // the starter cover's air slots
      x.fillStyle = '#2a2a2c'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#0c0c0e'; x.lineWidth = 3; for (let r = 8; r < 30; r += 5) { x.beginPath(); x.arc(32, 32, r, 0.3, PI * 2 - 0.3); x.stroke(); }
      x.fillStyle = '#d83a1a'; x.beginPath(); x.arc(32, 32, 6, 0, 7); x.fill();
    });
    return TX;
  }

  // ---------------- geometry ----------------
  // the bar's outline in its own plane: (along, across). Straight runs on both rails, a round nose, a round heel
  function loop(z0, z1, yc, hb, n) {
    const pts = [], L = 2 * (z1 - z0) + 2 * PI * hb;
    for (let i = 0; i <= n; i++) {
      let s = (i / n) * L, p, nrm;
      if (s < z1 - z0) { p = [z0 + s, yc - hb]; nrm = [0, -1]; }
      else if ((s -= z1 - z0) < PI * hb) { const a = -PI / 2 + s / hb; p = [z1 + Math.cos(a) * hb, yc + Math.sin(a) * hb]; nrm = [Math.cos(a), Math.sin(a)]; }
      else if ((s -= PI * hb) < z1 - z0) { p = [z1 - s, yc + hb]; nrm = [0, 1]; }
      else { s -= z1 - z0; const a = PI / 2 + s / hb; p = [z0 + Math.cos(a) * hb, yc + Math.sin(a) * hb]; nrm = [Math.cos(a), Math.sin(a)]; }
      pts.push({ z: p[0], y: p[1], nz: nrm[0], ny: nrm[1], u: (i / n) * L / (2 * LINK) });
    }
    return pts;
  }
  // the chain: a flat band round the bar's edge (seen from the side: the cutters standing up past the rail) and the band
  // on top of the rail (seen from behind the saw)
  function chainGeo(x0, z0, z1, yc, hb) {
    const P = loop(z0, z1, yc, hb, 140), pos = [], uv = [], idx = [];
    const quad = (a, b, c, d) => { const n = pos.length / 3; pos.push(...a.p, ...b.p, ...c.p, ...d.p); uv.push(...a.t, ...b.t, ...c.t, ...d.t); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    for (let i = 0; i < P.length - 1; i++) {
      const A = P[i], B = P[i + 1];
      const at = (Q, off, x = x0) => [x, Q.y + Q.ny * off, Q.z + Q.nz * off];
      quad({ p: at(A, -0.003), t: [A.u, 0] }, { p: at(B, -0.003), t: [B.u, 0] }, { p: at(B, 0.0085), t: [B.u, 1] }, { p: at(A, 0.0085), t: [A.u, 1] }); // the side band
      quad({ p: at(A, 0.0035, x0 - 0.0042), t: [A.u, 0.5] }, { p: at(B, 0.0035, x0 - 0.0042), t: [B.u, 0.5] }, { p: at(B, 0.0035, x0 + 0.0042), t: [B.u, 0.95] }, { p: at(A, 0.0035, x0 + 0.0042), t: [A.u, 0.95] }); // on the rail
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // a profile in the (z, y) plane, extruded across x from x0 to x1, with a soft bevel
  function slab(pts, x0, x1, bevel = 0.006) {
    const sh = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0 - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 });
    geo.rotateY(-PI / 2); geo.translate(x1 - bevel, 0, 0); // the shape's x → z, the extrusion → −x
    return geo;
  }
  const tube = (pts, r, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), seg, r, 10, false);

  // ---------------- the model ----------------
  // weapon space as for every melee weapon: the handles along +z (the right fist at z 0, the left at z 0.17), +y the
  // cutting side. The housing hangs on +y below the handle line, the bar runs out ahead of it, +x is the saw's right.
  SS.buildChainsaw = function (M) {
    const T = texs(), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const k = SS.gunKit(g);
    const own = {
      chain: new THREE.MeshStandardMaterial({ map: T.chain.clone(), alphaTest: 0.45, side: THREE.DoubleSide, metalness: 0.65, roughness: 0.32, envMap: M.satin.envMap, envMapIntensity: 0.9 }),
      bar: new THREE.MeshStandardMaterial({ map: T.bar, metalness: 0.55, roughness: 0.36, envMap: M.satin.envMap, envMapIntensity: 0.8 }),
      grille: new THREE.MeshStandardMaterial({ map: T.grille, roughness: 0.7, metalness: 0.1 }),
      muffler: new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.6, metalness: 0.6, emissive: 0xff4a10, emissiveIntensity: 0.15 }),
      cord: new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 0.9 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.7, metalness: 0.3 }),
    };
    own.chain.map.needsUpdate = true;
    const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; body.add(m); return m; };
    const BX = 0.022, Z0 = 0.2, Z1 = 0.86, YC = 0.125, HB = 0.031; // the bar: its plane, heel, nose, centre line, half its width

    // the housing (painted, worn), the top cover over the cylinder, the starter cover on the left, the clutch cover on the right
    add(slab([[-0.035, 0.06], [0.16, 0.05], [0.235, 0.075], [0.25, 0.17], [0.215, 0.2], [0.0, 0.205], [-0.05, 0.16]], -0.058, 0.05), M.axePaint);
    add(slab([[0.02, 0.05], [0.17, 0.043], [0.21, 0.06], [0.2, 0.085], [0.03, 0.09]], -0.05, 0.042, 0.008), M.paintBlack); // the top cover
    const st = add(new THREE.CylinderGeometry(0.056, 0.058, 0.016, 28), own.grille, -0.064, 0.13, 0.085); st.rotation.z = PI / 2; st.rotation.y = PI; // the starter cover, its slots outward
    const sr = add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 28), M.paintBlack, -0.058, 0.13, 0.085); sr.rotation.z = PI / 2;
    add(slab([[0.12, 0.085], [0.27, 0.09], [0.28, 0.165], [0.13, 0.18]], 0.044, 0.07, 0.005), M.paintBlack); // the clutch cover
    for (const z of [0.205, 0.245]) { const nut = add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 6), M.forged, 0.074, 0.128, z); nut.rotation.z = PI / 2; } // the bar nuts
    // the pull cord: its grip by the starter, a little cord out of the cover
    const pg = add(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 10), own.dark, -0.078, 0.07, 0.07); pg.rotation.x = PI / 2;
    add(tube([[-0.072, 0.1, 0.075], [-0.077, 0.083, 0.072], [-0.078, 0.072, 0.07]], 0.0025, 8), own.cord);
    // the caps: fuel (black) and bar oil (red-brown), and a primer bulb
    for (const [x, z, m] of [[-0.03, -0.03, own.dark], [0.025, -0.025, M.axePaint]]) add(new THREE.CylinderGeometry(0.014, 0.015, 0.012, 14), m, x, 0.207, z);
    add(new THREE.SphereGeometry(0.009, 10, 8), own.cord, -0.035, 0.07, 0.15);
    // the muffler, low at the front right, and its spark screen
    add(new THREE.BoxGeometry(0.046, 0.034, 0.05), own.muffler, 0.012, 0.195, 0.215);
    add(new THREE.BoxGeometry(0.03, 0.004, 0.03), own.dark, 0.014, 0.214, 0.215);
    // bucking spikes at the foot of the bar
    for (const y of [0.16, 0.185]) { const sp = add(new THREE.ConeGeometry(0.006, 0.02, 4), M.forged, 0.06, y, 0.285); sp.rotation.x = PI / 2; }

    // the rear handle: a closed loop from the top of the housing back and round under to its tail, a trigger under the grip
    add(tube([[0, 0, 0.06], [0, -0.002, 0.0], [0, 0, -0.1], [0, 0.04, -0.14], [0, 0.11, -0.12], [0, 0.17, -0.06]], 0.0145, 48), M.rubber);
    add(new THREE.BoxGeometry(0.03, 0.04, 0.035), M.paintBlack, 0, 0.035, 0.05); // where it meets the housing
    const trig = add(new THREE.BoxGeometry(0.008, 0.02, 0.03), own.dark, 0, 0.02, -0.035); trig.rotation.x = 0.3;
    add(new THREE.BoxGeometry(0.008, 0.008, 0.02), own.dark, 0, -0.015, -0.01); // the throttle lockout
    // the front wrap handle: over the top (where the left hand holds it) and down the left side to the bottom of the housing
    add(tube([[0.03, 0.06, 0.1], [0.01, 0.01, 0.115], [0, 0, 0.15], [0, 0, 0.2], [-0.03, 0.005, 0.235], [-0.07, 0.04, 0.24], [-0.078, 0.12, 0.225], [-0.06, 0.2, 0.2]], 0.0135, 60), M.rubber);
    // the chain brake: a curved guard standing in front of the front handle
    const guard = add(new THREE.CylinderGeometry(0.06, 0.06, 0.006, 20, 1, true, -1.2, 2.4), own.dark, -0.01, 0.03, 0.255); guard.rotation.set(PI / 2, 0, PI / 2); guard.material = own.dark;
    add(new THREE.BoxGeometry(0.11, 0.04, 0.006), own.dark, -0.008, -0.025, 0.265);

    // the guide bar, its nose sprocket and rivets, and the chain round it
    const bshape = new THREE.Shape(); bshape.moveTo(Z0, YC - HB); bshape.lineTo(Z1, YC - HB); bshape.absarc(Z1, YC, HB, -PI / 2, PI / 2, false); bshape.lineTo(Z0, YC + HB); bshape.absarc(Z0, YC, HB, PI / 2, PI * 1.5, false);
    const bgeo = new THREE.ExtrudeGeometry(bshape, { depth: 0.0055, bevelEnabled: false, curveSegments: 16 }); bgeo.rotateY(-PI / 2); bgeo.translate(BX + 0.00275, 0, 0);
    { const p = bgeo.attributes.position, uvA = bgeo.attributes.uv; for (let i = 0; i < p.count; i++) uvA.setXY(i, (p.getZ(i) - Z0) / (Z1 + HB - Z0), (p.getY(i) - (YC - HB)) / (2 * HB)); }
    add(bgeo, own.bar);
    for (const s of [-1, 1]) { const sp = add(new THREE.CylinderGeometry(0.019, 0.019, 0.0012, 18), M.forged, BX + s * 0.0034, YC, Z1); sp.rotation.z = PI / 2; }
    for (const z of [0.5, 0.62]) for (const s of [-1, 1]) { const rv = add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.001, 8), M.forged, BX + s * 0.0033, YC, z); rv.rotation.z = PI / 2; }
    const chain = add(chainGeo(BX, Z0, Z1, YC, HB + 0.0005), own.chain); chain.castShadow = false;

    k.point('muzzle', BX, YC, Z1); k.point('eject', 0.02, 0, 0);
    g.userData.sight = new V3(0, 0.1, 0); g.userData.fore = new V3(0, 0, -0.13); g.userData.mag = new V3(0, 0, -0.13);
    g.userData.hands = [0, 0.17];
    g.userData.type = 'chainsaw'; g.userData.melee = true; g.userData.twoHanded = true;
    g.userData.saw = { body, tex: own.chain.map, muff: own.muffler, off: 0, t: Math.random() * 10 };
    return g;
  };

  // ---------------- the engine ----------------
  const E = { nodes: null, last: 0, equipAt: 0, startT: 0 };
  const now = () => performance.now() / 1000;
  function shaper(k) { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; }
  function build(A) {
    const c = A.ctx, t = c.currentTime, out = A.bus(0, 0.06); out.gain.value = 0;
    const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 36;
    const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.value = 72; const g2 = c.createGain(); g2.gain.value = 0.28;
    const sh = c.createWaveShaper(); sh.curve = shaper(2.6); sh.oversample = '2x';
    const am = c.createGain(); am.gain.value = 0.7; // the lumpy idle: a two-stroke that misses
    const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 9; const lfoG = c.createGain(); lfoG.gain.value = 0.3;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.5; lp.frequency.value = 600;
    const body = c.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 180; body.Q.value = 1; body.gain.value = 5;
    const nz = c.createBufferSource(); nz.buffer = A.nb; nz.loop = true;
    const bpW = c.createBiquadFilter(); bpW.type = 'bandpass'; bpW.frequency.value = 3800; bpW.Q.value = 1.4; const gW = c.createGain(); gW.gain.value = 0; // the chain's whine
    const bpG = c.createBiquadFilter(); bpG.type = 'bandpass'; bpG.frequency.value = 650; bpG.Q.value = 0.9; const gG = c.createGain(); gG.gain.value = 0; // the grind in a body
    const grit = c.createOscillator(); grit.type = 'square'; grit.frequency.value = 23; const gritG = c.createGain(); gritG.gain.value = 0; // it judders as it bogs
    o1.connect(sh); o2.connect(g2); g2.connect(sh); sh.connect(am); am.connect(body); body.connect(lp); lp.connect(out);
    lfo.connect(lfoG); lfoG.connect(am.gain);
    nz.connect(bpW); bpW.connect(gW); gW.connect(out); nz.connect(bpG); bpG.connect(gG); gG.connect(out);
    grit.connect(gritG); gritG.connect(gG.gain);
    for (const o of [o1, o2, lfo, nz, grit]) o.start(t);
    // the pull start: two yanks of the cord that cough, the third catches
    const fx = A.bus(0, 0.08);
    for (const [d, v] of [[0.02, 0.32], [0.36, 0.34], [0.7, 0.36]]) A.burst(d, 0.17, v, fx, { color: 'white', type: 'bandpass', f0: 450, f1: 2600, q: 2.5, atk: 0.005 });
    A.thump(0.2, 0.22, fx, 64); A.thump(0.26, 0.14, fx, 58); A.thump(0.54, 0.25, fx, 70); A.thump(0.6, 0.2, fx, 66); A.thump(0.66, 0.16, fx, 60);
    E.startT = t + 0.86; E.equipAt = now();
    return { ctx: c, out, o1, o2, lfo, lfoG, am, lp, gW, gG, gritG, bpG, list: [o1, o2, lfo, nz, grit] };
  }
  function stop() {
    const N = E.nodes; E.nodes = null; if (!N) return;
    try { const t = N.ctx.currentTime; N.out.gain.cancelScheduledValues(t); N.out.gain.setTargetAtTime(0, t, 0.06); for (const o of N.list) o.stop(t + 0.5); } catch (e) { /* a closed context */ }
  }
  setInterval(() => { // paused, a menu open or the match gone: the engine falls quiet (and stops for good if nobody comes back)
    const N = E.nodes; if (!N) return;
    const idle = now() - E.last;
    if (idle > 0.2) { try { N.out.gain.setTargetAtTime(0, N.ctx.currentTime, 0.05); } catch (e) { /* */ } }
    if (idle > 4) stop();
  }, 120);

  SS.Chainsaw = {
    // every frame of a match: the local player's revs, the engine, and every saw's chain and shake
    tick(g, dt) {
      const p = g.player, w = g.weapon, mine = !!(w && w.type === 'chainsaw') && !g.isOut() && !g.over;
      p.sawHeld = Math.max(0, (p.sawHeld || 0) - dt); p.sawLoad = Math.max(0, (p.sawLoad || 0) - dt * 3.5);
      const want = mine && p.sawHeld > 0 && !(p.switchT > 0) ? 1 : 0;
      p.sawRev = clamp((p.sawRev || 0) + (want - (p.sawRev || 0)) * Math.min(1, dt * (want ? 9 : 3)), 0, 1);
      const A = SS.Audio;
      if (mine && A.ctx && !A._baking && !g.paused) {
        if (!E.nodes || E.nodes.ctx !== A.ctx) { stop(); E.nodes = build(A); }
        E.last = now();
        const N = E.nodes, t = A.ctx.currentTime, on = t >= E.startT, kick = on ? Math.max(0, 1 - (t - E.startT) / 0.8) * 0.75 : 0;
        const rev = Math.min(1, p.sawRev + kick), load = Math.min(1, p.sawLoad) * p.sawRev;
        const f = (34 + rev * 92) * (1 - 0.2 * load) + (1 - rev) * Math.sin(g.clock * 17) * 1.6;
        N.o1.frequency.setTargetAtTime(f, t, 0.035); N.o2.frequency.setTargetAtTime(f * 2.01, t, 0.035);
        N.lfo.frequency.setTargetAtTime(f * 0.25, t, 0.05); N.lfoG.gain.setTargetAtTime(0.32 * (1 - rev), t, 0.05);
        N.lp.frequency.setTargetAtTime(520 + rev * 2900 - load * 700, t, 0.04);
        N.gW.gain.setTargetAtTime(rev * 0.05 * (1 - 0.5 * load), t, 0.05);
        N.gG.gain.setTargetAtTime(load * 0.32, t, 0.03); N.gritG.gain.setTargetAtTime(load * 0.25, t, 0.03); N.bpG.frequency.setTargetAtTime(500 + Math.random() * 400, t, 0.02);
        N.out.gain.setTargetAtTime(on ? 0.085 + rev * 0.1 + load * 0.04 : 0, t, on ? 0.04 : 0.01);
      } else if (!mine && E.nodes) stop();
      // the chains and the shake: your saw (both views) and your teammates'
      if (mine) {
        const r = Math.min(1, p.sawRev + this.startKick()), l = p.sawLoad * p.sawRev;
        if (g.vm && g.vm.gun) this.drive(g.vm.gun, r, l, dt);
        if (g.pJ && g.tpGun) { const tg = g.tpGun(g.pJ); if (tg) this.drive(tg, r, l, dt); }
      }
      for (const id in g.remotes || {}) {
        const rm = g.remotes[id]; if (!rm.gun || !rm.gun.userData.saw) continue;
        rm.sawRev = (rm.sawRev || 0) + ((rm.swingT > 0 ? 1 : 0) - (rm.sawRev || 0)) * Math.min(1, dt * 8);
        this.drive(rm.gun, rm.sawRev, 0, dt);
      }
    },
    startKick() { const t = now() - E.equipAt - 0.86; return t > 0 && t < 0.8 ? (1 - t / 0.8) * 0.75 : 0; },
    // one saw: the chain runs while it is revved (the clutch holds it still at idle), the saw shakes, the muffler heats up
    drive(g, rev, load, dt) {
      const u = g.userData.saw; if (!u) return;
      u.t += dt; u.heat = (u.heat || 0) + (rev - (u.heat || 0)) * Math.min(1, dt * 0.8);
      const sp = Math.max(0, rev - 0.15) * (1 - 0.4 * load) * 2.6;
      u.off = (u.off + (sp * dt) / (2 * LINK)) % 1; u.tex.offset.x = -u.off;
      const j = 0.0009 + rev * 0.0016 + load * 0.0022, pulse = rev < 0.3 ? Math.pow(Math.max(0, Math.sin(u.t * 55)), 6) * 0.0018 : 0;
      u.body.position.set(rand(-j, j), rand(-j, j) + pulse, rand(-j, j) * 0.5);
      u.body.rotation.set(rand(-j, j) * 2, 0, rand(-j, j) * 3);
      u.muff.emissiveIntensity = 0.12 + u.heat * 1.4 + load * 0.6;
    },
    // first person: at rest it is held up like any melee weapon; revved, it comes down to point ahead and judders.
    // The pull start jolts it with each yank of the cord.
    vmPose(p) {
      const r = p.sawRev || 0, l = (p.sawLoad || 0) * r, j = 0.0012 + r * 0.0025 + l * 0.004, o = { rx: 0, lean: 0, x: 0, y: 0, z: 0 };
      o.rx = -0.42 * r; o.lean = 0.25 * r; o.x = -0.06 * r + rand(-j, j); o.y = 0.02 * r + rand(-j, j); o.z = -0.02 * r + l * rand(-0.012, 0.004); // (the bar comes in toward the crosshair)
      const t = now() - E.equipAt; // the pull start
      for (const at of [0.02, 0.36, 0.7]) { const d = t - at; if (d > 0 && d < 0.22) { const e = Math.sin((d / 0.22) * PI); o.y += e * 0.025; o.rx += e * 0.12; } }
      if (t > 0.86 && t < 1.5) { const e = 1 - (t - 0.86) / 0.64; o.x += rand(-1, 1) * 0.004 * e; o.y += rand(-1, 1) * 0.004 * e; }
      return o;
    },
    // a teammate revving theirs (heard where they stand)
    swing(heavy, vol = 1, pan = 0) {
      const A = SS.Audio; if (!A.ctx) return; const c = A.ctx, out = A.bus(pan, 0.12), t = c.currentTime;
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(122, t + 0.12); o.frequency.linearRampToValueAtTime(110, t + 0.34);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.Q.value = 2;
      const gg = c.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.16 * vol, t + 0.04); gg.gain.setValueAtTime(0.16 * vol, t + 0.26); gg.gain.linearRampToValueAtTime(0, t + 0.36);
      o.connect(lp); lp.connect(gg); gg.connect(out); o.start(t); o.stop(t + 0.4);
      A.burst(0, 0.34, 0.035 * vol, out, { type: 'bandpass', f0: 3800, q: 1.4 });
    },
    stop,
  };
})(window.SS);
