// DEAD HOURS — easter eggs: one small secret hidden on every map. Use it (E) or shoot it, and something strange happens.
// Each one sits in the same place every match (seeded by the map): somewhere you can reach, far from where you start.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, S = 2, rand = SS.rand;
  const SOLID = '#hjkg', DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const seeded = (str) => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // ---------------- little modelling kit ----------------
  const add = (m, p, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  const box = (p, w, h, d, mat, x, y, z) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), p, x, y, z);
  const cyl = (p, rt, rb, h, mat, x, y, z, seg = 14) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), p, x, y, z);
  const ball = (p, r, mat, x, y, z, seg = 14) => add(new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), mat), p, x, y, z);
  const cone = (p, r, h, mat, x, y, z, seg = 14) => add(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), p, x, y, z);
  const lathe = (p, pts, mat, x, y, z, seg = 24) => add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), mat), p, x, y, z);
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const std = (c, rough = 0.6, o) => SS.std(c, null, rough, o); // weathered like every other prop
  const plain = (c, rough = 0.5, o) => SS.std(c, null, rough, Object.assign({ plain: true }, o || {})); // clean paint, glaze, skin
  let glowTex = null;
  const glow = (p, color, size, x, y, z, op = 0.7) => { // a soft additive halo (no real light: adding lights mid-match recompiles every shader)
    if (!glowTex) glowTex = SS.tex(64, 64, (cx, w, h) => { const gr = cx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, w, h); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(size); s.position.set(x, y, z); p.add(s); return s;
  };
  const shardGeo = () => SS.geo('eggShard', () => new THREE.TetrahedronGeometry(0.03, 0));
  const coinGeo = () => SS.geo('eggCoin', () => new THREE.CylinderGeometry(0.016, 0.016, 0.004, 14));

  // ---------------- painted textures ----------------
  const appleTex = () => SS.tex(128, 64, (cx, w, h) => {
    const gr = cx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a080a'); gr.addColorStop(0.5, '#9c1418'); gr.addColorStop(1, '#4a0808'); cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { cx.strokeStyle = `rgba(${200 + Math.random() * 55 | 0},${70 + Math.random() * 70 | 0},40,${0.06 + Math.random() * 0.12})`; cx.lineWidth = 1 + Math.random() * 2; const x = Math.random() * w; cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x + rand(-6, 6), h); cx.stroke(); }
    for (let i = 0; i < 90; i++) { cx.fillStyle = 'rgba(240,210,120,0.35)'; cx.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
  });
  const kujiTex = () => SS.tex(64, 192, (cx, w, h) => {
    cx.fillStyle = '#efe8d6'; cx.fillRect(0, 0, w, h); cx.strokeStyle = '#8a1810'; cx.lineWidth = 4; cx.strokeRect(5, 5, w - 10, h - 10);
    cx.fillStyle = '#1a1210'; cx.font = 'bold 32px "Yu Mincho", "MS Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    [...'おみくじ'].forEach((ch, i) => cx.fillText(ch, w / 2, 30 + i * 44));
  });
  const vendTex = () => SS.tex(256, 512, (cx, w, h) => {
    cx.fillStyle = '#0c0606'; cx.fillRect(0, 0, w, h);
    const gr = cx.createLinearGradient(0, 0, 0, 92); gr.addColorStop(0, '#5a0a0e'); gr.addColorStop(1, '#220305'); cx.fillStyle = gr; cx.fillRect(0, 0, w, 92);
    cx.textAlign = 'center'; cx.fillStyle = '#ff6a58'; cx.shadowColor = '#ff2a1a'; cx.shadowBlur = 14;
    cx.font = 'italic bold 46px Georgia, serif'; cx.fillText('Night', w / 2, 46); cx.font = 'bold 26px Oswald, sans-serif'; cx.fillText('C  O  L  A', w / 2, 82); cx.shadowBlur = 0;
    const cols = ['#7a0e12', '#1a1a1e', '#1e3a24', '#1c2448', '#6a5a12'];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { // rows of cans behind the glass, two slots sold out
      const x = 18 + k * 78, y = 108 + r * 98, empty = (r * 3 + k) % 5 === 3;
      cx.fillStyle = '#050303'; cx.fillRect(x, y, 66, 84);
      if (!empty) for (let j = 0; j < 2; j++) {
        const cxx = x + 9 + j * 26, c0 = cols[(r + k + j) % cols.length], g2 = cx.createLinearGradient(cxx, 0, cxx + 22, 0);
        g2.addColorStop(0, '#000'); g2.addColorStop(0.35, c0); g2.addColorStop(0.55, '#cfcfcf'); g2.addColorStop(0.7, c0); g2.addColorStop(1, '#000');
        cx.fillStyle = g2; cx.fillRect(cxx, y + 14, 22, 54); cx.fillStyle = '#8a8a8a'; cx.fillRect(cxx, y + 11, 22, 4);
      }
      cx.fillStyle = '#d8d0b8'; cx.fillRect(x + 16, y + 71, 34, 11); cx.fillStyle = '#300'; cx.font = 'bold 10px sans-serif'; cx.fillText('100', x + 33, y + 80);
    }
    for (let i = 0; i < 600; i++) { cx.fillStyle = `rgba(${120 + Math.random() * 60 | 0},${95 + Math.random() * 40 | 0},80,${Math.random() * 0.08})`; cx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); }
    cx.strokeStyle = 'rgba(255,255,255,0.35)'; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(30, 476); cx.lineTo(92, 380); cx.lineTo(150, 342); cx.lineTo(164, 250); cx.moveTo(92, 380); cx.lineTo(58, 300); cx.stroke(); // a crack across the glass
  });
  const paperTex = () => SS.tex(256, 256, (cx, w, h) => { // dark wrapping paper with faded snowflakes
    cx.fillStyle = '#4a090d'; cx.fillRect(0, 0, w, h); cx.strokeStyle = 'rgba(230,220,200,0.32)'; cx.lineWidth = 1.5;
    for (let y = 16; y < h; y += 42) for (let x = ((y / 42) % 2) * 21 + 12; x < w; x += 42) for (let a = 0; a < 3; a++) { const an = (a * PI) / 3; cx.beginPath(); cx.moveTo(x - Math.cos(an) * 7, y - Math.sin(an) * 7); cx.lineTo(x + Math.cos(an) * 7, y + Math.sin(an) * 7); cx.stroke(); }
    for (let i = 0; i < 7; i++) { cx.strokeStyle = 'rgba(0,0,0,0.25)'; cx.beginPath(); cx.moveTo(Math.random() * w, 0); cx.lineTo(Math.random() * w, h); cx.stroke(); } // creases
  });
  const HAND = '"Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive';
  const tagTex = (name) => SS.tex(256, 160, (cx, w, h) => { // a gift tag with your name on it, in someone's handwriting
    cx.fillStyle = '#e6d9bc'; cx.fillRect(0, 0, w, h); cx.fillStyle = 'rgba(90,60,30,0.15)'; for (let i = 0; i < 220; i++) cx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    cx.fillStyle = '#2a0806'; cx.textAlign = 'center'; cx.font = `italic 32px ${HAND}`; cx.fillText('Für', w / 2, 56);
    let fs = 46; cx.font = `italic ${fs}px ${HAND}`; while (cx.measureText(name).width > w - 30 && fs > 16) { fs -= 2; cx.font = `italic ${fs}px ${HAND}`; }
    cx.fillText(name, w / 2, 118); cx.fillStyle = '#5a4a3a'; cx.beginPath(); cx.arc(22, 22, 8, 0, 7); cx.fill();
  });
  const dialTex = () => SS.tex(128, 128, (cx, w, h) => { // a rotary dial: ten finger holes and a label that reads 13
    cx.fillStyle = '#e2dac6'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#262626';
    for (let i = 0; i < 10; i++) { const a = -PI * 0.35 + i * 0.5; cx.beginPath(); cx.arc(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, 9, 0, 7); cx.fill(); }
    cx.fillStyle = '#f4efe2'; cx.beginPath(); cx.arc(64, 64, 22, 0, 7); cx.fill(); cx.fillStyle = '#7a1010'; cx.font = 'bold 14px sans-serif'; cx.textAlign = 'center'; cx.fillText('13', 64, 69);
  });

  // ---------------- the eggs ----------------
  // place: where it may go. far: walking distance from the start (tiles), wall / corner: backed by walls, open: free all
  // around, roof: true indoors / false outdoors, on: sits on that prop (a desk), inset: how far from the wall it stands.
  // block: it is solid (radius). reach: how close you must be to use it. shoot: { y, r } if a bullet sets it off.
  // act(e, E, mine, by, d): what happens. It runs on every player's screen; mine is true only for whoever set it off,
  // and only they get the reward. use(e, E) (optional) runs first for whoever pressed E: checks, and any dice rolled into d.
  // again: it can be set off more than once.
  const EGGS = {
    mansion: { // a wind-up gramophone in a corner: the dead stop to listen
      place: { roof: true, corner: true, far: 7, inset: 0.42 }, block: 0.3,
      build(e) {
        const r = e.root, wood = std(0x3a2416, 0.5), dark = std(0x1c120c, 0.6), brass = std(0xb08a3c, 0.32, { metalness: 0.85 }), black = plain(0x0a0908, 0.25);
        cyl(r, 0.3, 0.3, 0.04, wood, 0, 0.72, 0, 24); cyl(r, 0.035, 0.05, 0.66, dark, 0, 0.37, 0, 10); cyl(r, 0.17, 0.21, 0.05, dark, 0, 0.025, 0, 16); // the side table
        box(r, 0.36, 0.14, 0.36, wood, 0, 0.81, 0);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(r, 0.02, 0.142, 0.02, brass, a * 0.175, 0.81, b * 0.175);
        cyl(r, 0.155, 0.155, 0.012, plain(0x2a0e0c, 0.9), 0, 0.886, 0, 28); // felt
        const rec = grp(r, 0, 0.895, 0); e.rec = rec; // the record, its label and a scuff so you can see it turn
        cyl(rec, 0.145, 0.145, 0.006, black, 0, 0, 0, 32); cyl(rec, 0.042, 0.042, 0.008, plain(0x6a1410, 0.7), 0, 0.001, 0, 16); box(rec, 0.05, 0.007, 0.006, plain(0x2a2a2a, 0.6), 0.08, 0.002, 0);
        const crank = grp(r, 0.18, 0.8, 0.05), rod = cyl(crank, 0.007, 0.007, 0.07, brass, 0.035, 0, 0, 8); rod.rotation.z = PI / 2;
        const handle = grp(crank, 0.07, 0, 0); e.crank = handle; box(handle, 0.01, 0.07, 0.01, brass, 0, -0.03, 0); const knob = cyl(handle, 0.012, 0.012, 0.035, wood, 0.017, -0.06, 0, 8); knob.rotation.z = PI / 2;
        cyl(r, 0.025, 0.03, 0.03, brass, 0.13, 0.9, -0.13, 12); // the tone arm's foot
        const ta = grp(r, 0.13, 0.915, -0.13); ta.rotation.y = Math.atan2(-0.1, 0.19); const tube = cyl(ta, 0.008, 0.008, 0.16, brass, 0, 0, 0.08, 8); tube.rotation.x = PI / 2; cyl(ta, 0.022, 0.022, 0.014, brass, 0, -0.012, 0.16, 12);
        const hp = []; for (let i = 0; i <= 16; i++) { const t = i / 16; hp.push([0.014 + 0.2 * Math.pow(t, 3.2), t * 0.46]); }
        const horn = grp(r, 0.13, 0.93, -0.13); horn.rotation.set(0.8, 0, -0.15); lathe(horn, hp, std(0xb08a3c, 0.32, { metalness: 0.85, side: THREE.DoubleSide }), 0, 0, 0, 28); // the brass horn
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Wind the <b>gramophone</b>'),
      act(e, E, mine, by) { // the record plays for everyone; the host slows the dead around it
        e.done = true; e.playT = 14.5; const g = E.g; let n = 0;
        SS.Audio.waltz(E.at(e, 1.1));
        for (const z of g.zombies) if (z.state !== 'dead' && !z.boss && Math.hypot(z.pos.x - e.x, z.pos.z - e.z) < 16) { n++; if (g.isHost) z.slowT = 13; }
        if (mine) g.addPoints(250, 'SECRET');
        E.found(e, 'THE LAST DANCE', n ? 'The dead stop to listen.' : 'Somewhere in the house, something starts to dance.', mine, by);
      },
      update(e, dt) { if (e.playT > 0) { e.playT -= dt; const k = Math.min(1, e.playT / 1.5 + 0.08); e.rec.rotation.y -= dt * 8.2 * k; if (e.playT > 13.3) e.crank.rotation.x += dt * 9; } },
    },

    school: { // an apple left on a desk
      place: { on: 'd', far: 6 }, reach: 1.9,
      build(e) {
        const r = e.root; r.rotation.y = 0; const top = 0.765;
        const a = grp(r, 0.18, top + 0.038, -0.14); e.apple = a;
        const body = ball(a, 0.042, new THREE.MeshStandardMaterial({ map: appleTex(), roughness: 0.3 }), 0, 0, 0, 18); body.scale.set(1, 0.9, 1);
        const stem = cyl(a, 0.0035, 0.0045, 0.026, plain(0x3a2414, 0.8), 0.003, 0.045, 0, 6); stem.rotation.z = -0.25;
        const leaf = ball(a, 0.014, plain(0x3a5a1c, 0.6), 0.016, 0.05, 0, 8); leaf.scale.set(1.5, 0.22, 0.7); leaf.rotation.z = 0.5;
        const core = grp(r, 0.18, top + 0.03, -0.14); core.rotation.z = PI / 2; core.visible = false; e.core = core; // what is left after
        const flesh = plain(0xd2bf90, 0.7), peel = plain(0x6a0c0e, 0.5);
        cyl(core, 0.012, 0.012, 0.05, flesh, 0, 0, 0, 10); cyl(core, 0.03, 0.012, 0.016, peel, 0, 0.028, 0, 12); cyl(core, 0.012, 0.028, 0.016, peel, 0, -0.028, 0, 12);
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Eat the <b>apple</b>'),
      act(e, E, mine, by) {
        e.done = true; e.apple.visible = false; e.core.visible = true; const g = E.g;
        if (mine) { g.player.hp = g.player.maxHp; SS.Audio.crunch(); g.addPoints(150, 'SECRET'); }
        E.found(e, 'AN APPLE FOR THE TEACHER', 'Still crisp. Nobody has been here to eat it in years.', mine, by);
      },
    },

    forest: { // a ring of pale mushrooms: stand in the middle and the woods whisper to you
      place: { open: true, roof: false, far: 8 },
      build(e) {
        const r = e.root, stemM = plain(0xd8d0bc, 0.8), capM = plain(0xc8d8f0, 0.45, { emissive: 0x4a6aff, emissiveIntensity: 0.3 }), rnd = seeded('ring');
        e.capM = capM; e.caps = []; e.glows = []; e.t = 0; e.hum = 2;
        for (let i = 0, n = 11; i < n; i++) {
          const a = (i / n) * PI * 2 + (rnd() - 0.5) * 0.3, R = 0.95 + (rnd() - 0.5) * 0.18, h = 0.06 + rnd() * 0.08, cr = 0.035 + rnd() * 0.03;
          const m = grp(r, Math.sin(a) * R, 0, Math.cos(a) * R); m.rotation.set((rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3);
          cyl(m, cr * 0.4, cr * 0.5, h, stemM, 0, h / 2, 0, 8);
          const cap = add(new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 6, 0, PI * 2, 0, PI / 2), capM), m, 0, h - 0.004, 0); cap.scale.y = 0.6;
          e.caps.push(m); e.glows.push(glow(m, 0x8ab0ff, cr * 6, 0, h + 0.01, 0, 0.25));
        }
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.12, 48), new THREE.MeshBasicMaterial({ color: 0x6a90ff, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false }));
        ring.rotation.x = -PI / 2; ring.position.y = 0.012; r.add(ring); e.ring = ring;
      },
      update(e, dt, E) {
        const g = E.g;
        if (e.done) { // the ring spends itself: the glow dies and the caps droop
          e.fade = Math.max(0, e.fade - dt * 0.25); e.capM.emissiveIntensity = 1.7 * e.fade; e.ring.material.opacity = 0.3 * e.fade;
          for (const s of e.glows) s.material.opacity = 0.75 * e.fade;
          for (const m of e.caps) m.rotation.x = Math.min(0.7, m.rotation.x + dt * 0.2 * (1 - e.fade));
          return;
        }
        const inside = e.d < 0.6 && !g.isOut();
        e.t = inside ? e.t + dt : Math.max(0, e.t - dt * 2);
        const k = Math.min(1, e.t / 2.5);
        e.capM.emissiveIntensity = 0.3 + k * 1.4 + Math.sin(E.clock * 3) * 0.05; e.ring.material.opacity = 0.05 + k * 0.25;
        for (const s of e.glows) s.material.opacity = 0.25 + k * 0.5;
        e.hum -= dt;
        if (inside && e.hum <= 0) { e.hum = 0.55; SS.Audio.whisper(0.05 + k * 0.12, E.at(e, 0.4)); }
        else if (!inside && e.d < 14 && e.hum <= 0) { e.hum = rand(18, 30); SS.Audio.whisper(0.04, E.at(e, 0.4)); } // now and then, to lead you in
        if (e.t >= 2.5) E.act(e);
      },
      act(e, E, mine, by) { // the ring spends itself on whoever stood in it
        e.done = true; e.fade = 1; const p = E.g.player;
        if (mine) { p.adren = 20; p.stamina = 100; p.winded = false; SS.Audio.power(); }
        E.found(e, 'THE WOODS LET YOU PASS', 'Faster, no stamina loss and healing — 20s', mine, by);
      },
    },

    town: { // a garden gnome that is always facing you when you look back. Shoot it.
      place: { wall: true, roof: false, far: 8, inset: 0.35 }, block: 0.12,
      build(e) {
        const r = e.root, b = grp(r); e.body = b;
        const blue = std(0x2e4258, 0.6), red = std(0x7a1610, 0.6), white = std(0xd8d2c6, 0.7), skin = std(0xd0a088, 0.55);
        e.paints = [blue, red, white, skin];
        cyl(b, 0.12, 0.13, 0.05, std(0x6a665e, 0.9), 0, 0.025, 0, 16); // a concrete foot
        for (const s of [-1, 1]) box(b, 0.05, 0.05, 0.08, std(0x2a1a10, 0.6), s * 0.04, 0.075, 0.015);
        cyl(b, 0.065, 0.1, 0.2, blue, 0, 0.2, 0, 14); cyl(b, 0.09, 0.093, 0.025, std(0x1a120c, 0.6), 0, 0.15, 0, 14);
        box(b, 0.03, 0.025, 0.01, std(0x8a7a4a, 0.4, { metalness: 0.6 }), 0, 0.15, 0.092);
        for (const s of [-1, 1]) { const arm = cyl(b, 0.022, 0.026, 0.13, blue, s * 0.085, 0.23, 0.02, 8); arm.rotation.set(-0.3, 0, s * 0.35); ball(b, 0.024, skin, s * 0.1, 0.17, 0.05, 8); }
        ball(b, 0.068, skin, 0, 0.345, 0, 16);
        const beard = cone(b, 0.07, 0.15, white, 0, 0.27, 0.035, 14); beard.rotation.x = PI; beard.scale.z = 0.7;
        ball(b, 0.02, std(0xc07a6a, 0.5), 0, 0.34, 0.066, 10);
        for (const s of [-1, 1]) { ball(b, 0.011, plain(0xe8e4da, 0.4), s * 0.025, 0.365, 0.058, 8); ball(b, 0.006, plain(0x050505, 0.15), s * 0.025, 0.365, 0.066, 6); } // painted eyes, looking right at you
        const hat = cone(b, 0.074, 0.24, red, 0, 0.5, -0.01, 16); hat.rotation.x = -0.18;
      },
      update(e, dt, E) {
        if (e.done) return;
        const g = E.g, cam = g.camera, p = g.player;
        const fwd = new V3(0, 0, -1).applyQuaternion(cam.quaternion), to = new V3(e.x - cam.position.x, 0.3 - cam.position.y, e.z - cam.position.z), dist = to.length();
        if (fwd.dot(to.divideScalar(dist || 1)) > Math.cos(1.05) && dist < 45) return; // you are looking at it: it does not move
        const want = Math.atan2(p.pos.x - e.x, p.pos.z - e.z) - e.ry, diff = wrapA(want - e.body.rotation.y);
        if (Math.abs(diff) > 0.35 && e.d < 12) SS.Audio.scrape(E.at(e, 0.2)); // a soft scrape of clay on concrete behind you
        e.body.rotation.y = want;
      },
      shoot: { y: 0.28, r: 0.17 },
      act(e, E, mine, by) { // it shatters on everyone's screen; the points go to whoever broke it
        e.done = true; e.body.visible = false;
        E.burst(e, e.paints.map((m) => [shardGeo(), m, 5, 1.6]), 0.28); SS.Audio.smash(E.at(e, 0.3));
        E.after(0.7, () => SS.Audio.dollLaugh(E.at(e, 0.5)));
        if (mine) E.g.addPoints(500, 'SECRET');
        E.found(e, 'IT WAS WATCHING YOU', 'Every time you looked away.', mine, by);
      },
    },

    sakura: { // an omikuji box: draw a fortune
      place: { wall: true, roof: false, far: 8, inset: 0.4 }, block: 0.3,
      build(e) {
        const r = e.root, wood = std(0x5a3a22, 0.7), lacq = std(0x7a1810, 0.35), paper = plain(0xf0ead8, 0.9);
        box(r, 0.56, 0.05, 0.36, wood, 0, 0.62, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(r, 0.04, 0.6, 0.04, wood, a * 0.24, 0.3, b * 0.14);
        const bx = grp(r, -0.1, 0.645, 0.02); bx.rotation.y = PI / 6; e.boxG = bx; // six sides: one faces you
        cyl(bx, 0.07, 0.07, 0.26, lacq, 0, 0.13, 0, 6); cyl(bx, 0.072, 0.072, 0.02, std(0x2a1a10, 0.6), 0, 0.262, 0, 6); cyl(bx, 0.006, 0.006, 0.02, plain(0x111111), 0, 0.275, 0, 6);
        const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.18), new THREE.MeshStandardMaterial({ map: kujiTex(), roughness: 0.8 })); lab.rotation.y = -PI / 6; lab.position.set(Math.sin(-PI / 6) * 0.0615, 0.13, Math.cos(PI / 6) * 0.0615); bx.add(lab);
        for (const s of [-1, 1]) box(r, 0.04, 1.15, 0.04, wood, s * 0.3, 0.575, -0.17); // a rack where bad fortunes get tied up
        for (const y of [0.86, 1.06]) { const rail = cyl(r, 0.008, 0.008, 0.62, wood, 0, y, -0.17, 6); rail.rotation.z = PI / 2; }
        e.knot = (x, y) => { const k = grp(r, x, y, -0.17); box(k, 0.018, 0.012, 0.022, paper, 0, 0, 0); const tail = box(k, 0.014, 0.055, 0.003, paper, 0.004, -0.03, 0.008); tail.rotation.z = rand(-0.3, 0.3); return k; };
        const rnd = seeded('kuji'); for (let i = 0; i < 11; i++) e.knot(-0.26 + rnd() * 0.52, rnd() < 0.5 ? 0.86 : 1.06);
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Draw a <b>fortune</b>'),
      use(e, E) { if (!e.done) E.act(e, { x: Math.random(), k: rand(-0.2, 0.2) }); }, // drawn here and sent along, so everyone gets the same fortune
      act(e, E, mine, by, d) {
        e.done = true; e.shake = 0.8; SS.Audio.kuji(E.at(e, 0.8));
        const x = +d.x || 0, k = +d.k || 0;
        E.after(1.0, () => {
          const g = E.g, p = g.player;
          if (x < 0.15) { if (mine) { p.hp = p.maxHp; p.adren = 15; p.stamina = 100; p.winded = false; g.addPoints(600, 'SECRET'); } E.found(e, '大吉 · GREAT BLESSING', 'Healed and faster for 15s. Luck walks with you tonight.', mine, by); }
          else if (x < 0.5) { if (mine) g.addPoints(300, 'SECRET'); E.found(e, '吉 · BLESSING', 'A good night to stay alive.', mine, by); }
          else if (x < 0.8) { if (mine) g.addPoints(100, 'SECRET'); E.found(e, '小吉 · SMALL BLESSING', 'Small luck is still luck.', mine, by); }
          else { if (mine) SS.Audio.scream(); E.found(e, '凶 · CURSE', 'Tie it to the rack and do not look back.', mine, by); }
          e.knot(k, 0.86);
        });
      },
      update(e, dt) { if (e.shake > 0) { e.shake -= dt; e.boxG.rotation.z = Math.sin(e.shake * 40) * 0.3 * e.shake; } else if (e.boxG) e.boxG.rotation.z = 0; },
    },

    abattoir: { // a piggy bank on a crate in a slaughterhouse. Shoot it.
      place: { wall: true, roof: true, far: 7, inset: 0.4 }, block: 0.3,
      build(e) {
        const r = e.root;
        box(r, 0.5, 0.44, 0.44, std(0x5a4232, 0.85), 0, 0.22, 0); for (const y of [0.1, 0.34]) box(r, 0.51, 0.04, 0.45, std(0x3a2a1e, 0.85), 0, y, 0);
        const pig = grp(r, 0.02, 0.44, 0.02); pig.rotation.y = 0.5; e.pig = pig;
        const pink = plain(0xc85a72, 0.3), dark = plain(0x140c0c, 0.3); e.pink = pink;
        const body = ball(pig, 0.1, pink, 0, 0.1, 0, 18); body.scale.set(0.85, 0.82, 1.15);
        const snout = cyl(pig, 0.032, 0.036, 0.04, pink, 0, 0.1, 0.12, 14); snout.rotation.x = PI / 2;
        for (const s of [-1, 1]) {
          ball(pig, 0.007, dark, s * 0.011, 0.1, 0.141, 6); ball(pig, 0.008, dark, s * 0.038, 0.13, 0.097, 6);
          const ear = cone(pig, 0.024, 0.045, pink, s * 0.045, 0.18, 0.06, 8); ear.rotation.set(0.4, 0, -s * 0.3);
        }
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(pig, 0.018, 0.02, 0.05, pink, a * 0.045, 0.025, b * 0.06, 8);
        box(pig, 0.008, 0.004, 0.05, dark, 0, 0.183, -0.01); // the coin slot
        add(new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 12, PI * 1.5), pink), pig, 0, 0.13, -0.115);
      },
      shoot: { y: 0.54, r: 0.14 },
      act(e, E, mine, by) {
        e.done = true; e.pig.visible = false;
        E.burst(e, [[shardGeo(), e.pink, 14, 1.3], [coinGeo(), std(0xc8a040, 0.3, { metalness: 0.9 }), 16, 1.1]], 0.54);
        SS.Audio.smash(E.at(e, 0.5)); SS.Audio.coins(E.at(e, 0.2));
        if (mine) E.g.addPoints(750, 'SECRET');
        E.found(e, 'THIS LITTLE PIGGY', 'Somebody here was saving up.', mine, by);
      },
    },

    asylum: { // a telephone on the wall that keeps ringing
      place: { wall: true, roof: true, far: 7, inset: 0.2 },
      build(e) {
        const r = e.root, cream = std(0xcfc4a6, 0.35), metal = std(0x3a3c3e, 0.5, { metalness: 0.6 }), black = plain(0x111111, 0.4);
        box(r, 0.42, 0.03, 0.26, metal, 0, 1.0, 0.03); for (const s of [-1, 1]) { const br = box(r, 0.02, 0.2, 0.02, metal, s * 0.18, 0.92, -0.03); br.rotation.x = 0.7; }
        const ph = grp(r, 0, 1.015, 0.04);
        box(ph, 0.19, 0.07, 0.2, cream, 0, 0.035, 0);
        const dial = add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.058, 0.01, 28), [cream, new THREE.MeshStandardMaterial({ map: dialTex(), roughness: 0.35 }), cream]), ph, 0, 0.075, 0.055); dial.rotation.x = 0.35;
        for (const s of [-1, 1]) box(ph, 0.02, 0.03, 0.03, cream, s * 0.075, 0.085, -0.04); // the cradle
        const hand = grp(ph, 0, 0.115, -0.04); e.hand = hand; e.handY = 0.115;
        box(hand, 0.2, 0.028, 0.04, cream, 0, 0.01, 0);
        for (const s of [-1, 1]) cyl(hand, 0.032, 0.026, 0.035, cream, s * 0.095, -0.01, 0, 14);
        const path = new THREE.CatmullRomCurve3([new V3(-0.1, -0.02, 0.01), new V3(-0.16, -0.08, 0.1), new V3(-0.2, -0.16, 0.08), new V3(-0.14, -0.1, 0.02), new V3(-0.09, -0.08, -0.03)]);
        class Coil extends THREE.Curve { getPoint(t, o = new V3()) { const q = path.getPoint(t), tg = path.getTangent(t), n = new V3(0, 1, 0).cross(tg).normalize(), b2 = tg.clone().cross(n).normalize(), a = t * 70; return o.copy(q).addScaledVector(n, Math.cos(a) * 0.008).addScaledVector(b2, Math.sin(a) * 0.008); } }
        add(new THREE.Mesh(new THREE.TubeGeometry(new Coil(), 300, 0.0025, 5, false), black), hand); // the curly cord
        e.ringT = 3; e.ringing = 0;
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Answer the <b>phone</b>'),
      act(e, E, mine, by) { // the handset comes up for everyone; only whoever answered hears the voice
        e.done = true; e.ringing = 0; e.upT = 0;
        if (mine) { SS.Audio.answer(); E.g.addPoints(300, 'SECRET'); }
        E.after(3.2, () => E.found(e, 'WARD 13', '"We kept your bed. Come back to bed."', mine, by));
      },
      update(e, dt, E) {
        if (e.done) { e.upT += dt; const k = Math.min(1, e.upT / 0.5); e.hand.position.y = e.handY + k * 0.18 + Math.sin(E.clock * 1.3) * 0.008 * k; e.hand.rotation.z = k * (0.5 + Math.sin(E.clock * 0.9) * 0.05); return; } // it stays up there, as if someone is still holding it
        e.ringT -= dt;
        if (e.d < 26 && e.ringT <= 0 && !E.g.isOut()) { e.ringT = 6.5; e.ringing = 2.1; SS.Audio.ring(E.at(e, 1.1)); }
        if (e.ringing > 0) { e.ringing -= dt; const t = 2.1 - e.ringing, on = t < 0.8 || (t > 1.2 && t < 2.0); e.hand.rotation.z = on ? Math.sin(E.clock * 90) * 0.02 : 0; e.hand.position.y = e.handY + (on ? Math.abs(Math.sin(E.clock * 60)) * 0.004 : 0); }
      },
    },

    hellmouth: { // a soul in an iron cage: let it out
      place: { wall: true, roof: false, far: 8, inset: 0.45 }, block: 0.36,
      build(e) {
        const r = e.root, stone = std(0x2a2220, 0.95), iron = std(0x2c2624, 0.55, { metalness: 0.7 });
        box(r, 0.55, 0.3, 0.55, stone, 0, 0.15, 0);
        const cage = grp(r, 0, 0.3, 0), R = 0.23, hingeA = -PI / 4, hx = Math.sin(hingeA) * R, hz = Math.cos(hingeA) * R;
        cyl(cage, 0.25, 0.25, 0.03, iron, 0, 0.015, 0, 20); cyl(cage, 0.25, 0.25, 0.03, iron, 0, 0.64, 0, 20); cone(cage, 0.25, 0.2, iron, 0, 0.75, 0, 20);
        add(new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 14), iron), cage, 0, 0.88, 0);
        const door = grp(cage, hx, 0, hz); e.door = door;
        for (let i = 0; i < 12; i++) { const a = wrapA((i / 12) * PI * 2), x = Math.sin(a) * R, z = Math.cos(a) * R, onDoor = Math.abs(a) < 0.6; cyl(onDoor ? door : cage, 0.009, 0.009, 0.62, iron, onDoor ? x - hx : x, 0.32, onDoor ? z - hz : z, 6); }
        const soul = grp(cage, 0, 0.33, 0); e.soul = soul;
        ball(soul, 0.05, new THREE.MeshBasicMaterial({ color: 0xcfeaff }), 0, 0, 0, 14);
        e.halo1 = glow(soul, 0x7ab8ff, 0.42, 0, 0, 0, 0.8); e.halo2 = glow(soul, 0x3a7aff, 1.1, 0, 0, 0, 0.3); e.moan = 4;
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Open the <b>cage</b>'),
      act(e, E, mine, by) { // its rage goes to the whole team (like a Blood Fury drop), the healing to whoever opened the cage
        e.done = true; e.freed = 0; const g = E.g;
        g.fury = Math.max(g.fury || 0, 20); SS.Audio.soulFree(E.at(e, 0.9));
        if (mine) g.player.hp = g.player.maxHp;
        E.found(e, 'A SOUL SET FREE', g.net ? 'It leaves its rage to all of you. Double damage for everyone — 20s' : 'It leaves you its rage. Double damage — 20s', mine, by, true);
      },
      update(e, dt, E) {
        if (!e.done) {
          e.soul.position.set(Math.sin(E.clock * 1.1) * 0.06, 0.33 + Math.sin(E.clock * 1.7) * 0.05, Math.cos(E.clock * 0.8) * 0.06); e.halo1.material.opacity = 0.65 + Math.sin(E.clock * 5) * 0.12;
          e.moan -= dt; if (e.d < 12 && e.moan <= 0) { e.moan = rand(9, 16); SS.Audio.soulMoan(E.at(e, 0.6)); }
          return;
        }
        if (!e.soul.visible) return;
        e.freed += dt; e.door.rotation.y = -Math.min(1, e.freed / 0.5) * 1.9; // the door swings out
        const k = Math.max(0, e.freed - 0.45), out = Math.min(1, k / 0.6), op = Math.max(0, 1 - k / 3.2);
        e.soul.position.set(Math.sin(k * 2.5) * 0.15 * k, 0.33 + out * 0.15 + Math.pow(Math.max(0, k - 0.6), 1.6) * 2.2, out * 0.5); // out through the door, then up
        e.soul.scale.setScalar(Math.max(0.001, op)); e.halo1.material.opacity = 0.8 * op; e.halo2.material.opacity = 0.3 * op;
        if (op <= 0) e.soul.visible = false;
      },
    },

    gehenna: { // a small heart in a jar on a stone, beating in time with the big one. Crush it.
      place: { wall: true, roof: false, far: 8, inset: 0.4 }, block: 0.3,
      build(e) {
        const r = e.root, stone = std(0x2a1c1a, 0.9), iron = std(0x2c2624, 0.55, { metalness: 0.7 });
        box(r, 0.46, 0.6, 0.46, stone, 0, 0.3, 0); box(r, 0.54, 0.06, 0.54, stone, 0, 0.63, 0);
        const glass = new THREE.MeshStandardMaterial({ color: 0xd8c8c0, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide });
        lathe(r, [[0, 0], [0.12, 0], [0.135, 0.03], [0.135, 0.27], [0.1, 0.31], [0.092, 0.35], [0.108, 0.37]], glass, 0, 0.66, 0, 24);
        cyl(r, 0.112, 0.112, 0.03, iron, 0, 1.045, 0, 20); add(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 12), iron), r, 0, 1.07, 0).rotation.x = PI / 2;
        e.fluid = cyl(r, 0.126, 0.126, 0.2, new THREE.MeshStandardMaterial({ color: 0x4a0806, roughness: 0.1, transparent: true, opacity: 0.5, depthWrite: false }), 0, 0.77, 0, 20);
        const hm = plain(0x7a1010, 0.25, { emissive: 0x3a0000, emissiveIntensity: 0.6 });
        e.heart = grp(r, 0, 0.8, 0); ball(e.heart, 0.055, hm, 0, 0, 0, 16).scale.set(1, 1.2, 0.9);
        cyl(e.heart, 0.014, 0.018, 0.06, plain(0x6a1a20, 0.3), 0.012, 0.075, 0, 8);   // the vessels it was cut from
        cyl(e.heart, 0.01, 0.012, 0.05, plain(0x3a0a2a, 0.35), -0.02, 0.07, 0.01, 8);
        e.halo = glow(r, 0xff2010, 0.55, 0, 0.8, 0, 0.2);
        e.crushT = 0;
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Crush the <b>heart</b>'),
      act(e, E, mine, by) { // the big heart stops with it and everything down here stumbles (the host slows the dead); the points go to whoever crushed it
        e.done = true; const g = E.g;
        if (g.gehenna) g.gehenna.skip(6);
        if (g.isHost) for (const z of g.zombies) if (z.state !== 'dead') z.slowT = Math.max(z.slowT || 0, z.boss ? 3 : 7);
        if (mine) g.addPoints(500, 'SECRET');
        SS.Audio.splat(0.7, 0);
        E.found(e, 'IT SKIPPED A BEAT', 'The big one stopped with it. Everything down here stumbles.', mine, by, true);
      },
      update(e, dt, E) {
        const beat = E.g.gehenna ? E.g.gehenna.beat : 0;
        if (!e.done) { e.heart.scale.setScalar(1 + beat * 0.14); e.halo.material.opacity = 0.14 + beat * 0.3; return; }
        if (e.crushT >= 1) return;
        e.crushT = Math.min(1, e.crushT + dt * 5); const k = e.crushT;
        e.heart.scale.set(1 + k * 0.7, Math.max(0.08, 1 - k * 0.9), 1 + k * 0.7); e.heart.position.y = 0.8 - k * 0.1; // squashed flat
        e.fluid.material.color.setHex(0x2a0302); e.fluid.material.opacity = 0.5 + k * 0.4; e.halo.material.opacity = 0.3 * (1 - k);
      },
    },

    ravenmoor: { // a vending machine that still has power
      place: { wall: true, far: 7, inset: 0.38 }, block: 0.5, reach: 1.7,
      build(e) {
        const r = e.root, body = std(0x4a1216, 0.45, { metalness: 0.45 }), dark = std(0x141414, 0.5, { metalness: 0.4 });
        box(r, 0.95, 1.9, 0.7, body, 0, 0.95, 0);
        const tex = vendTex(), disp = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.12), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.3 }));
        disp.position.set(-0.13, 1.18, 0.352); r.add(disp); e.dispM = disp.material;
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.14), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0.9 })); glass.position.set(-0.13, 1.18, 0.358); r.add(glass);
        box(r, 0.22, 0.5, 0.02, dark, 0.32, 1.22, 0.356); box(r, 0.05, 0.1, 0.012, plain(0x0a0a0a), 0.32, 1.36, 0.368);
        for (let i = 0; i < 4; i++) box(r, 0.08, 0.035, 0.015, plain(0x9a2a22, 0.4, { emissive: 0x5a0a0a }), 0.32, 1.25 - i * 0.055, 0.368);
        box(r, 0.7, 0.22, 0.04, dark, -0.05, 0.32, 0.34); // the tray
        e.busy = 0; e.flick = 0;
      },
      again: true, // anyone can use it, over and over
      prompt: (e, E) => (e.busy > 0 ? '' : E.g.points >= 100 ? '<kbd>E</kbd> Buy a <b>Night Cola</b> <span>100 points</span>' : '<b>Night Cola</b> <span style="color:#ff6a5a">100 points needed</span>'),
      use(e, E) {
        const g = E.g; if (e.busy > 0) return;
        if (g.points < 100) { SS.Audio.deny(); g.toast('You need 100 points'); return; }
        g.points -= 100; E.act(e, { x: Math.random() }); // what comes out is decided here and sent along
      },
      act(e, E, mine, by, d) { // everyone hears the machine; only whoever paid gets what comes out
        const g = E.g, p = g.player, x = +d.x || 0; e.busy = 2.4; SS.Audio.vend(E.at(e, 1));
        if (!e.done) { e.done = true; E.found(e, 'NIGHT COLA', 'Ice cold. Somehow the machine still has power.', mine, by); }
        E.after(1.4, () => {
          if (x < 0.15) { SS.Audio.coins(E.at(e, 0.3)); if (mine) { g.addPoints(600, 'JACKPOT'); g.message('JACKPOT', 'It pays out everything it has.', true); } }
          else if (x < 0.45) { if (mine) { SS.Audio.deny(); g.toast('IT ATE YOUR COINS'); } }
          else { SS.Audio.canDrop(E.at(e, 0.3)); if (mine) { p.hp = Math.min(p.maxHp, p.hp + 40); p.stamina = 100; p.winded = false; g.toast('NIGHT COLA · +40 HEALTH'); } }
        });
      },
      update(e, dt) {
        e.busy = Math.max(0, e.busy - dt); e.flick -= dt;
        if (e.flick <= 0) { e.flick = Math.random() < 0.2 ? rand(0.04, 0.12) : rand(1.5, 6); e.dispM.emissiveIntensity = e.flick < 0.2 ? 0.12 : 0.55; } // the tube inside is dying
      },
    },

    nattmark: { // a bowl of porridge on a doorstep. It is not for you.
      place: { wall: true, roof: false, far: 8, inset: 0.3 }, block: 0.2,
      build(e) {
        const r = e.root, wood = std(0x6a4a2a, 0.6, { side: THREE.DoubleSide });
        box(r, 0.55, 0.12, 0.36, std(0x4a4a4c, 0.95), 0, 0.06, 0); // a stone step
        const bw = grp(r, -0.06, 0.12, 0.03);
        lathe(bw, [[0, 0], [0.05, 0], [0.058, 0.004], [0.075, 0.02], [0.088, 0.045], [0.094, 0.064], [0.086, 0.066], [0.08, 0.05], [0.065, 0.028], [0.001, 0.022]], wood, 0, 0, 0, 28);
        e.por = cyl(bw, 0.079, 0.07, 0.012, plain(0xd8c49a, 0.8), 0, 0.052, 0, 24);
        e.butter = box(bw, 0.028, 0.01, 0.028, plain(0xf2d870, 0.4), 0.012, 0.06, -0.006); e.butter.rotation.y = 0.4;
        const sp = grp(bw, 0.02, 0.064, 0.01); sp.rotation.set(0, 0.5, 0.22);
        const handle = cyl(sp, 0.005, 0.006, 0.16, std(0x7a5a34, 0.6), 0.085, 0, 0, 6); handle.rotation.z = PI / 2;
        const bowl = ball(sp, 0.02, std(0x7a5a34, 0.6), -0.004, -0.004, 0, 10); bowl.scale.set(1.3, 0.35, 1);
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Eat the <b>porridge</b>'),
      act(e, E, mine, by) { // the bowl is empty for everyone; the tomte only comes for whoever ate it
        e.done = true; e.por.visible = false; e.butter.visible = false; const g = E.g;
        if (mine) { g.player.hp = g.player.maxHp; SS.Audio.eat(); g.addPoints(200, 'SECRET'); }
        E.after(2.4, () => {
          if (mine) { e.curse = 8; e.steps = 0.4; SS.Audio.tomte(E.at(e, 0.5)); }
          E.found(e, "THAT WAS THE TOMTE'S PORRIDGE", 'Never eat the tomte\'s porridge. Something small is following you now.', mine, by);
        });
      },
      update(e, dt, E) {
        if (!(e.curse > 0)) return;
        const g = E.g, fl = g.flashlight, p = g.player; e.curse -= dt;
        if (fl) fl.intensity = e.curse <= 0 ? E.flashBase : (e.curse > 6.6 || e.curse < 0.8) && Math.random() < 0.5 ? E.flashBase : 0; // your light dies, flickering out and back
        e.steps -= dt; if (e.curse > 0.8 && e.steps <= 0) { e.steps = rand(0.18, 0.4); SS.Audio.tinyStep({ x: p.pos.x + rand(-2.5, 2.5), y: 0.2, z: p.pos.z + rand(-2.5, 2.5) }); } // tiny feet scurrying around you
        if (e.curse <= 0) SS.Audio.dollLaugh({ x: p.pos.x + rand(-2, 2), y: 0.4, z: p.pos.z + rand(-2, 2) });
      },
    },

    slackwater: { // a payphone on the harbour front. It rings when you walk past
      place: { wall: true, roof: false, far: 8, inset: 0.3 }, block: 0.3, reach: 1.8,
      build(e) {
        const r = e.root, steel = std(0x9aa2a4, 0.4, { metalness: 0.25 }), teal = std(0x1f5e5c, 0.5, { metalness: 0.2 }), dark = plain(0x0a0b0c, 0.5), note = std(0xd8d0b8, 0.9);
        cyl(r, 0.05, 0.06, 1.1, steel, 0, 0.55, 0, 12); cyl(r, 0.2, 0.2, 0.03, steel, 0, 0.015, 0, 18); box(r, 0.5, 0.7, 0.05, teal, 0, 1.4, -0.1); for (const s of [-1, 1]) box(r, 0.04, 0.7, 0.34, teal, s * 0.25, 1.4, 0.05); box(r, 0.54, 0.05, 0.4, teal, 0, 1.77, 0.05); box(r, 0.3, 0.46, 0.12, steel, 0, 1.4, -0.02);
        for (let i = 0; i < 12; i++) box(r, 0.026, 0.022, 0.012, dark, -0.02 + (i % 3) * 0.042, 1.45 - (i / 3 | 0) * 0.036, 0.045); box(r, 0.05, 0.012, 0.01, dark, 0.09, 1.56, 0.043); box(r, 0.09, 0.06, 0.03, dark, 0.07, 1.23, 0.04);
        const h = grp(r, -0.1, 1.42, 0.075); box(h, 0.034, 0.2, 0.03, dark, 0, 0, 0); for (const s of [-1, 1]) { const c = cyl(h, 0.026, 0.026, 0.035, dark, 0, s * 0.095, -0.012, 12); c.rotation.x = PI / 2; } e.hand = h; const cord = new THREE.CatmullRomCurve3([[-0.1, 1.31, 0.07], [-0.14, 1.1, 0.12], [-0.02, 1.02, 0.12], [0.06, 1.2, 0.05]].map((p) => new THREE.Vector3(...p))); add(new THREE.Mesh(new THREE.TubeGeometry(cord, 24, 0.007, 6), dark), r, 0, 0, 0);
        const lp = new THREE.MeshBasicMaterial({ color: 0x301008 }); ball(r, 0.022, lp, 0.1, 1.68, 0.06, 10); e.lamp = lp; const sg = SS.tex(176, 36, (x, w, hh) => { x.fillStyle = "#c4d0cc"; x.fillRect(0, 0, w, hh); x.fillStyle = "#143c3c"; x.font = "bold 28px Oswald, sans-serif"; x.textAlign = "center"; x.fillText("P H O N E", w / 2, 29); }); box(r, 0.44, 0.09, 0.012, new THREE.MeshBasicMaterial({ map: sg, color: 0xb0b8b4 }), 0, 1.71, 0.232); const t = SS.tex(128, 96, (x, w, hh) => { x.fillStyle = '#d8d0b8'; x.fillRect(0, 0, w, hh); x.fillStyle = '#7a1414'; x.font = '22px "Segoe Print", "Comic Sans MS", cursive'; ['I will', 'be back', 'at five.'].forEach((l, i) => x.fillText(l, 14, 28 + i * 28)); }); const p = add(new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.11), std(0xffffff, 0.9, { map: t })), r, 0.14, 1.34, 0.05); if (p) p.rotation.z = -0.1; void note; e.ring = 3;
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Answer the <b>payphone</b> <span>it is for you</span>'),
      act(e, E, mine, by) { e.done = true; const a = SS.Audio; if (a && a.ctx && a.bus) { const o = a.bus(E.at(e, 1.4), 0.3); a.clack && a.clack(0, 0.14, o); a.tone(350, 2.2, 'sine', 0.02, 350, 0.3, o); a.tone(440, 2.2, 'sine', 0.02, 440, 0.3, o); a.whisper && a.whisper(0.16, E.at(e, 1.4)); } if (mine) E.g.addPoints(1000, 'SECRET'); E.found(e, 'ROOM SERVICE', '"Do you have everything you need?"', mine, by); },
      update(e, dt, E) {
        const p = E.g.player.pos, q = E.at(e, 1.4), t = performance.now() / 1000; if (e.done) { e.hand.position.set(-0.1 + Math.sin(t * 1.3) * 0.02, 0.98, 0.14); e.hand.rotation.z = Math.sin(t * 1.3) * 0.1; e.lamp.color.setHex(0x301008); return; }
        const near = Math.hypot(p.x - q.x, p.z - q.z) < 11; if (!near) { e.ring = Math.min(e.ring, 0.6); e.hand.rotation.z = 0; return; }
        e.ring -= dt; const on = e.ring < 0 && e.ring > -1.8; e.hand.rotation.z = on ? Math.sin(t * 70) * 0.03 : 0; e.lamp.color.setHex(on && Math.sin(t * 22) > 0 ? 0xff5030 : 0x301008);
        if (e.ring < 0 && !e.rang) { e.rang = true; const a = SS.Audio; if (a && a.ctx && a.bus) { const o = a.bus(q, 0.35); for (let i = 0; i < 22; i++) a.tone(i % 2 ? 1180 : 1420, 0.07, 'triangle', 0.035, i % 2 ? 1180 : 1420, i * 0.08, o); } } if (e.ring < -4) { e.ring = 0.01; e.rang = false; }
      },
    },
    juniper: { // a small red letterbox for letters to Santa. One of them never got an answer, until tonight
      place: { wall: true, roof: false, far: 8, inset: 0.4 }, block: 0.2, reach: 1.7,
      build(e) {
        const r = e.root, red = std(0x7a1512, 0.45, { metalness: 0.2 }), dark = plain(0x070404, 1), wood = std(0x4a3424, 0.9), snow = std(0xe2eaf5, 1), gold = std(0xb08a3a, 0.35, { metalness: 0.7 });
        cyl(r, 0.035, 0.045, 0.9, wood, 0, 0.45, 0, 10); ball(r, 0.2, snow, 0, -0.02, 0, 14).scale.y = 0.5;
        box(r, 0.34, 0.42, 0.24, red, 0, 1.1, 0); const top = cyl(r, 0.17, 0.17, 0.24, red, 0, 1.31, 0, 20); top.rotation.x = PI / 2; const s = ball(r, 0.19, snow, 0, 1.44, 0, 16); s.scale.set(1, 0.36, 0.8); box(r, 0.2, 0.022, 0.012, dark, 0, 1.26, 0.121); box(r, 0.24, 0.05, 0.02, gold, 0, 1.33, 0.122).rotation.x = -0.5;
        const door = grp(r, -0.14, 0.92, 0.122); box(door, 0.28, 0.24, 0.014, red, 0.14, 0.12, 0); ball(door, 0.013, gold, 0.25, 0.12, 0.012, 8); e.door = door; box(r, 0.27, 0.23, 0.012, dark, 0, 1.04, 0.114);
        const t = SS.tex(192, 256, (x, w, h) => { x.fillStyle = '#e4dac0'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(70,110,170,.4)'; for (let y = 40; y < h; y += 26) { x.beginPath(); x.moveTo(8, y); x.lineTo(w - 8, y); x.stroke(); } x.fillStyle = '#9a1c18'; x.font = '24px "Segoe Print", "Comic Sans MS", cursive'; ['Dear Santa', 'I do not want', 'a bike no more.', 'Please make', 'everybody', 'come back.', '', '    Billy, 7'].forEach((l, i) => x.fillText(l, 12 + (i % 3) * 3, 36 + i * 26)); for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(90,60,20,' + Math.random() * 0.1 + ')'; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); } });
        const p = grp(r, 0, 1.06, 0.1), m = std(0xffffff, 0.9, { map: t, side: THREE.DoubleSide }); add(new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.36), m), p, 0, 0, 0); p.visible = false; e.page = p; e.k = 0;
        const f = cone(r, 0.05, 0.05, gold, 0, 1.53, 0.0, 8); f.scale.y = 0.4;
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Open the <b>letterbox</b> <span>something is scratching inside</span>'),
      act(e, E, mine, by) { e.done = true; e.page.visible = true; SS.Audio.jackBox && E.after(0.5, () => SS.Audio.dollLaugh(E.at(e, 1))); if (mine) E.g.addPoints(1000, 'SECRET'); E.found(e, 'DEAR SANTA', 'They all came back.', mine, by); },
      update(e, dt, E) {
        if (!e.done) { const q = Math.sin(performance.now() / 90); e.door.rotation.y = Math.sin(performance.now() / 1300) > 0.75 ? -Math.abs(q) * 0.07 : 0; return; }
        e.k = Math.min(1, e.k + dt * 0.6); const k = e.k * e.k * (3 - 2 * e.k); e.door.rotation.y = -2.1 * Math.min(1, e.k * 3); e.page.position.set(0, 1.06 + k * 0.62, 0.1 + k * 0.42); e.page.rotation.set(-0.1 * k + Math.sin(performance.now() / 700) * 0.05 * k, Math.sin(performance.now() / 900) * 0.16 * k, 0); e.page.scale.setScalar(0.6 + k * 0.7);
      },
    },
    kaltenberg: { // a present with your name on it
      place: { roof: true, corner: true, far: 8, inset: 0.35 }, block: 0.16, reach: 1.4,
      build(e) {
        const r = e.root, name = String((SS.Save.data && SS.Save.data.name) || '').trim() || 'Survivor'; e.name = name;
        const wrap = new THREE.MeshStandardMaterial({ map: paperTex(), roughness: 0.6 }), gold = std(0xb8902e, 0.35, { metalness: 0.7 });
        const bx = grp(r); box(bx, 0.3, 0.2, 0.26, wrap, 0, 0.1, 0); box(bx, 0.04, 0.202, 0.262, gold, 0, 0.1, 0); box(bx, 0.302, 0.202, 0.04, gold, 0, 0.1, 0);
        const lid = grp(bx, 0, 0.2, 0); e.lid = lid; e.lidV = null;
        box(lid, 0.315, 0.05, 0.275, wrap, 0, 0, 0); box(lid, 0.04, 0.052, 0.278, gold, 0, 0, 0); box(lid, 0.318, 0.052, 0.04, gold, 0, 0, 0);
        for (const s of [-1, 1]) { const loop = add(new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 14), gold), lid, s * 0.035, 0.055, 0); loop.rotation.set(0, PI / 2, s * 0.5); loop.scale.set(1, 0.7, 1.3); }
        ball(lid, 0.016, gold, 0, 0.04, 0, 8);
        const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.0625), new THREE.MeshStandardMaterial({ map: tagTex(name), roughness: 0.9, side: THREE.DoubleSide }));
        tag.position.set(0.06, -0.045, 0.142); tag.rotation.set(-0.12, 0.15, -0.3); lid.add(tag);
        class Helix extends THREE.Curve { getPoint(t, o = new V3()) { const a = t * PI * 14; return o.set(Math.cos(a) * 0.045, t * 0.3, Math.sin(a) * 0.045); } }
        const jack = grp(bx, 0, 0.18, 0); jack.visible = false; e.jack = jack; // the spring and a cracked porcelain head, folded away inside
        add(new THREE.Mesh(new THREE.TubeGeometry(new Helix(), 160, 0.005, 5, false), std(0x8a8a8a, 0.4, { metalness: 0.8 })), jack);
        const head = grp(bx, 0, 0.2, 0); head.visible = false; e.head = head;
        ball(head, 0.075, plain(0xe6dccf, 0.25), 0, 0, 0, 20);
        for (const s of [-1, 1]) ball(head, 0.018, plain(0x050404, 0.9), s * 0.028, 0.012, 0.064, 10); // hollow black eyes
        box(head, 0.03, 0.006, 0.006, plain(0x6a0a0a, 0.4), 0, -0.035, 0.07);
        const crack = box(head, 0.003, 0.07, 0.003, plain(0x2a2018, 0.9), 0.02, 0.03, 0.071); crack.rotation.z = 0.5;
        const ruff = add(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 18), plain(0x5a1018, 0.7)), head, 0, -0.07, 0); ruff.rotation.x = PI / 2;
        e.sp = 0; e.spv = 0;
      },
      prompt: (e) => (e.done ? '' : '<kbd>E</kbd> Open the <b>present</b> <span>it has your name on it</span>'),
      act(e, E, mine, by) { // it pops for everyone (on every screen it has that player's own name on it)
        e.done = true; e.pop = -0.78; SS.Audio.jackBox(E.at(e, 0.5));
        E.after(1.7, () => SS.Audio.dollLaugh(E.at(e, 0.6)));
        if (mine) E.g.addPoints(1000, 'SECRET');
        E.found(e, `FROHE WEIHNACHTEN, ${e.name.toUpperCase()}`, 'It knew your name.', mine, by);
      },
      update(e, dt, E) {
        if (!e.done) return;
        e.pop += dt; if (e.pop < 0) { e.lid.position.y = 0.2 + Math.abs(Math.sin(e.pop * 50)) * 0.006; return; } // the lid rattles as something winds up inside
        if (!e.lidV) { e.lidV = new V3(0.5, 2.4, 0.35); e.jack.visible = e.head.visible = true; }
        const L = e.lid;
        if (e.lidV.lengthSq() > 0) { e.lidV.y -= 9.8 * dt; L.position.addScaledVector(e.lidV, dt); L.rotation.x += dt * 7; L.rotation.z += dt * 3; if (L.position.y < 0.025 && e.lidV.y < 0) { L.position.y = 0.025; L.rotation.set(0, L.rotation.y, PI); e.lidV.set(0, 0, 0); } }
        e.spv += ((1 - e.sp) * 180 - e.spv * 7) * dt; e.sp += e.spv * dt; // the spring: out, past, back, settling
        e.jack.scale.set(1, Math.max(0.02, e.sp), 1); e.head.position.y = 0.18 + 0.3 * e.sp + 0.06;
        const p = E.g.player, want = Math.atan2(p.pos.x - e.x, p.pos.z - e.z) - e.ry; // it turns its head to follow you
        e.head.rotation.y += wrapA(want - e.head.rotation.y) * Math.min(1, dt * 1.5);
        e.head.rotation.z = Math.sin(e.pop * 9) * 0.3 * Math.exp(-e.pop * 1.2) + Math.sin(E.clock * 0.7) * 0.06;
      },
    },

    carnival: { // five tin ducks hidden round the pier: shoot them all and the strongman's bell will finally ring (it pays out the Calliope).
      // Madame Vesna, in her glass case at the end of the pier, reads your fortune for 500 points, as often as you dare.
      again: true,
      spot(g) { const T = g.town, s = T && T.striker; return s ? { c: Math.round(s.x / S), r: Math.round(s.z / S), x: s.x, y: 0, z: s.z, ry: 0 } : null; }, // the props are carnival.js's
      build(e, E) { e.T = E.g.town; e.hit = (e.T.ducks || []).map(() => false); e.n = 0; e.swingT = 0; e.readT = 0; e.rung = false; },
      live: (e) => e.n < e.hit.length,
      shots(e, E, o, d, max) { // a bullet's path against every duck still standing
        e.T.ducks.forEach((dk, i) => {
          if (e.hit[i]) return;
          const cx = dk.x - o.x, cy = dk.y - o.y, cz = dk.z - o.z, t = cx * d.x + cy * d.y + cz * d.z;
          if (t < 0 || t > max + 0.3) return;
          const mx = cx - d.x * t, my = cy - d.y * t, mz = cz - d.z * t;
          if (mx * mx + my * my + mz * mz < 0.22 * 0.22) E.act(e, { k: 'duck', i });
        });
      },
      near(e, E) { // two places to stand: at the high striker, or in front of Madame Vesna
        const p = E.g.player.pos, T = e.T; e.at = null;
        if (T.striker && Math.hypot(p.x - T.striker.x, p.z - T.striker.z) < 2.2) e.at = 'bell';
        else if (T.teller && Math.hypot(p.x - T.teller.x, p.z - T.teller.z) < 2.1) e.at = 'vesna';
        return !!e.at;
      },
      prompt(e, E) {
        if (e.at === 'bell') return e.swingT > 0 || e.rung ? '' : '<kbd>E</kbd> Swing the <b>mallet</b>';
        if (e.at === 'vesna') return e.readT > 0 ? '' : E.g.points >= 500 ? '<kbd>E</kbd> Ask <b>Madame Vesna</b> your fortune <span>500 points</span>' : '<b>Madame Vesna</b> <span style="color:#ff6a5a">500 points needed</span>';
        return '';
      },
      use(e, E) {
        const g = E.g;
        if (e.at === 'bell') { if (e.swingT > 0 || e.rung) return; E.act(e, { k: 'swing', p: e.n >= e.hit.length ? 1 : Math.round(rand(0.12, 0.86) * 100) / 100 }); return; }
        if (e.at === 'vesna') {
          if (e.readT > 0) return;
          if (g.points < 500) { SS.Audio.deny(); g.toast('You need 500 points'); return; }
          g.points -= 500; E.act(e, { k: 'fate', x: Math.random() }); // what she sees is decided here and sent along
        }
      },
      act(e, E, mine, by, d) {
        const g = E.g, T = e.T;
        if (d.k === 'duck') {
          if (e.hit[d.i]) return; e.hit[d.i] = true; e.n++; T.popDuck(d.i);
          if (mine) g.addPoints(100, 'TIN DUCK');
          if (e.n < e.hit.length) g.toast(`✦ TIN DUCK ${e.n} / ${e.hit.length}`);
          else { g.message('FIVE FOR FIVE', 'Somewhere out on the end of the pier, a bell is waiting to be rung.', true); SS.Audio.power(); }
          return;
        }
        if (d.k === 'swing') {
          e.swingT = 2.6; T.strike(d.p);
          if (d.p >= 1 && !e.rung) { // DING: the Calliope for whoever swung
            e.rung = true; e.done = true;
            E.after(1.0, () => {
              const s = T.striker; if (g.wonder && g.wonder.confetti) g.wonder.confetti(new V3(s.x, 4.7, s.z), 140, 5);
              if (mine) g.giveWeapon({ type: 'calliope', rar: 0 });
              E.found(e, 'THE BELL RINGS', mine ? 'Forty years it waited. The Calliope is yours: play them the carousel tune.' : `${E.who(by)} rang the bell and won the Calliope.`, mine, by, true);
            });
          } else if (mine) {
            const RUNG = ['GOOD GRIEF', 'WET NOODLE', 'LIGHTWEIGHT', 'NOT BAD', 'TOUGH COOKIE', 'BRUISER', 'IRON ARM', 'STRONGMAN'];
            E.after(0.9, () => g.toast(`${RUNG[Math.min(7, Math.floor(d.p * 9))]}!${e.n < e.hit.length ? '  The bell will not ring for you. Not yet.' : ''}`));
          }
          return;
        }
        if (d.k === 'fate') { // a card drops out of the slot: what is on it is what you get
          e.readT = 3.4; const x = d.x, kind = x < 0.3 ? 'gift' : x < 0.55 ? 'ammo' : x < 0.8 ? 'cash' : 'curse';
          T.fortune(kind);
          E.after(2.0, () => {
            if (!mine) return;
            const p = g.player;
            if (kind === 'gift') {
              const pool = SS.PERKS ? SS.PERKS.filter((k) => g.perks && !g.perks.has(k.id)) : [], k = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
              if (k && g.perks.gift(k.id)) g.message('THE STAR', `A drink on the house: ${k.name}.`, true);
              else { g.addPoints(1500, 'FORTUNE'); g.message('THE STAR', 'Nothing left to pour you. She pays you instead.', true); }
            } else if (kind === 'ammo') { p.weapons.forEach((w) => w && (w.reserve = w.max)); SS.Audio.ammo(); g.message('THE CHARIOT', 'Every gun you carry, full to the brim.', true); }
            else if (kind === 'cash') { g.addPoints(1000, 'FORTUNE'); SS.Audio.coins({ x: T.teller.x, y: 1, z: T.teller.z }); g.message('WHEEL OF FORTUNE', 'It turns your way tonight.', true); }
            else { p.hp = Math.max(1, Math.round(p.hp * 0.5)); SS.Audio.scream(); g.message('THE TOWER', 'She takes half your blood. Do not ask her again tonight.', true); }
          });
        }
      },
      update(e, dt) { e.swingT = Math.max(0, e.swingT - dt); e.readT = Math.max(0, e.readT - dt); },
    },
  };

  class Eggs {
    constructor(g) {
      this.g = g; this.list = []; this.debris = []; this.timers = []; this.near = null; this.clock = 0;
      this.flashBase = g.flashlight ? g.flashlight.intensity : 3.4;
      const def = EGGS[g.map.id]; if (!def) return;
      try {
        const spot = def.spot ? def.spot(g, this) : this.findSpot(def.place || {}, g.map.id); if (!spot) return; // (a map can put its secret on its own props)
        const e = Object.assign({ id: g.map.id, def, done: false, d: 99 }, spot);
        e.root = new THREE.Group(); e.root.position.set(e.x, e.y, e.z); e.root.rotation.y = e.ry; g.scene.add(e.root);
        def.build(e, this);
        if (def.block) (g.blockers || (g.blockers = [])).push({ x: e.x, z: e.z, r: def.block });
        this.list.push(e);
      } catch (err) { console.error('easter egg:', err); }
    }
    get shootable() { return this.list.some((e) => (e.def.shoot && !e.done) || (e.def.shots && (!e.def.live || e.def.live(e)))); }
    at(e, y = 1) { return { x: e.x, y, z: e.z }; }
    after(t, fn) { this.timers.push({ t, fn }); }
    // a reachable tile for the egg: walk the map from the start (through doors and cracked walls that can be opened,
    // and down stairs to where they come out), then pick, the same way every time, one of the farthest that fit
    findSpot(o, id) {
      const g = this.g, cols = g.cols, rows = g.rows, idx = (c, r) => r * cols + c;
      const doorAt = new Set(g.doors.map((d) => idx(d.c, d.r))), crackAt = new Set(g.secrets.map((s) => idx(s.c, s.r)));
      const dist = new Int32Array(cols * rows).fill(-1), q = [idx(g.start.c, g.start.r)]; dist[q[0]] = 0;
      for (let h = 0; h < q.length; h++) {
        const i = q[h], c = i % cols, r = (i / cols) | 0, next = [];
        for (const [dc, dr] of DIR4) { const nc = c + dc, nr = r + dr; if (nc >= 0 && nr >= 0 && nc < cols && nr < rows) next.push(idx(nc, nr)); }
        if (g.links && g.links[i] !== undefined) { const a = g.arrive[g.links[i]]; if (a) next.push(idx(Math.round(a.x / S), Math.round(a.z / S))); }
        for (const j of next) { if (dist[j] >= 0) continue; const jc = j % cols, jr = (j / cols) | 0; if (!(g.walk(jc, jr) || doorAt.has(j) || crackAt.has(j))) continue; dist[j] = dist[i] + 1; q.push(j); }
      }
      const solid = (c, r) => SOLID.includes(g.tile(c, r));
      const busy = (c, r) => { // keep clear of the start, spawns, loot, lights, stairs, doors, the Mystery Box and the wall weapons
        for (const [dc, dr] of [[0, 0], ...DIR8]) { const ch = g.tile(c + dc, r + dr), j = idx(c + dc, r + dr); if ('PG?FHL^'.includes(ch) || doorAt.has(j) || crackAt.has(j)) return true; }
        if (g.town && g.town.keep && g.town.keep(c, r)) return true; // the map wants this clear (a harvester drives here)
        if (g.boxSpots.some((s) => Math.abs(s.c - c) <= 2 && Math.abs(s.r - r) <= 2)) return true;
        if (g.wallbuys && g.wallbuys.list.some((w) => Math.abs(w.c - c) <= 2 && Math.abs(w.r - r) <= 2)) return true;
        return false;
      };
      const far = o.far || 6, cands = [];
      for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
        let d = dist[idx(c, r)];
        if (o.on) { // on top of a prop: next to a tile you can stand on
          if (g.tile(c, r) !== o.on) continue;
          d = Math.max(...DIR4.map(([dc, dr]) => dist[idx(c + dc, r + dr)]));
        } else if (!'.,'.includes(g.tile(c, r))) continue;
        if (d < far || Math.hypot(c - g.start.c, r - g.start.r) < far * 0.6 || busy(c, r)) continue;
        const roofed = g.isRoofed(c * S, r * S); if (o.roof === true && !roofed) continue; if (o.roof === false && roofed) continue;
        const walls = DIR4.filter(([dc, dr]) => solid(c + dc, r + dr));
        if (o.wall && !walls.length) continue;
        if (o.corner && !(walls.some(([a]) => a !== 0) && walls.some(([, b]) => b !== 0))) continue;
        if (o.open && DIR8.some(([dc, dr]) => !g.walk(c + dc, r + dr) || g.tile(c + dc, r + dr) === 'T')) continue;
        cands.push({ c, r, d, walls });
      }
      if (!cands.length) return null;
      cands.sort((a, b) => b.d - a.d || a.r - b.r || a.c - b.c);
      const rnd = seeded('egg:' + id), pool = cands.slice(0, Math.max(1, Math.ceil(cands.length * 0.4))), k = pool[Math.floor(rnd() * pool.length)];
      let x = k.c * S, z = k.r * S, ry = rnd() * PI * 2;
      if ((o.wall || o.corner) && k.walls.length) { // stand against the wall (into the corner), facing the room
        const inset = o.inset || 0.45, [dc, dr] = k.walls[0]; let fx = dc, fz = dr;
        x += dc * (S / 2 - inset); z += dr * (S / 2 - inset);
        const w2 = o.corner && k.walls.find(([a, b]) => (a !== 0) !== (dc !== 0));
        if (w2) { x += w2[0] * (S / 2 - inset); z += w2[1] * (S / 2 - inset); fx += w2[0]; fz += w2[1]; }
        ry = Math.atan2(-fx, -fz);
      }
      return { c: k.c, r: k.r, x, y: 0, z, ry };
    }
    // co-op: whoever sets a secret off does it here and sends it; everyone else sees the same thing happen (the host passes it on)
    act(e, d = {}) {
      if (e.done && !e.def.again) return;
      const g = this.g;
      try { e.def.act(e, this, true, g.myId, d); } catch (err) { console.error('easter egg:', err); }
      if (g.net) g.net.send({ t: 'egg', id: e.id, by: g.myId, d });
    }
    onNet(m) {
      const g = this.g; if (!m || m.by === g.myId) return;
      const e = this.list.find((x) => x.id === m.id); if (!e || (e.done && !e.def.again)) return; // two of you at once: it still only happens once
      try { e.def.act(e, this, false, m.by, m.d || {}); } catch (err) { console.error('easter egg:', err); }
    }
    who(id) { const p = this.g.net && this.g.net.players && this.g.net.players[id]; return String((p && p.name) || 'A teammate').toUpperCase(); }
    // the big message for whoever found it (for everyone when it touches everyone), the chime, and the whole team gets the ✦ on the map card
    found(e, big, sub, mine = true, by = null, team = false) {
      const g = this.g, d = SS.Save.data; d.eggs = d.eggs || {};
      if (!d.eggs[e.id] && !g.mode.unranked) { d.eggs[e.id] = 1; if (SS.Book) { const p = SS.Book.CH.find((c) => c.eggs).pages.find((q) => q[0] === e.id); if (p) { const b = d.book = d.book || {}; b.nw = (b.nw || 0) + 1; SS.Prog.feat('book', '<i class="ft-bk"></i>', 'NEW PAGE', p[1], 'The Book of the Dead · Things Found'); } SS.Book.check(g); } SS.Save.save(); }
      const n = Object.keys(d.eggs).filter((k) => EGGS[k]).length, of = Object.keys(EGGS).length;
      if (mine && SS.Prog) SS.Prog.ev(g, { k: 'secret' }); // XP
      if (mine || team) g.message(big, sub, true);
      g.toast(mine ? `✦ SECRET FOUND · ${n} / ${of}` : `✦ ${this.who(by)} FOUND A SECRET · ${n} / ${of}`); SS.Audio.secret();
    }
    burst(e, parts, y) { // shards (and coins) fly apart, bounce once or twice and lie still
      for (const [geo, mat, n, spd] of parts) for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.scale.set(rand(0.5, 1.4), rand(0.4, 1), rand(0.5, 1.3));
        m.position.set(e.x + rand(-0.06, 0.06), y + rand(-0.05, 0.08), e.z + rand(-0.06, 0.06)); m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
        this.g.scene.add(m);
        const a = rand(0, PI * 2), s = rand(0.35, 1) * spd;
        this.debris.push({ m, v: new V3(Math.sin(a) * s, rand(1.2, 3.2), Math.cos(a) * s), w: new V3(rand(-12, 12), rand(-12, 12), rand(-12, 12)), rest: false });
      }
    }
    update(dt) {
      if (!this.list.length) return;
      try {
        const g = this.g; this.clock += dt; this.near = null;
        for (const t of this.timers) { t.t -= dt; if (t.t <= 0) t.fn(); }
        this.timers = this.timers.filter((t) => t.t > 0);
        for (const e of this.list) {
          e.d = Math.hypot(g.player.pos.x - e.x, g.player.pos.z - e.z);
          if (e.def.update) e.def.update(e, dt, this);
          if (!g.isOut() && e.def.prompt && (e.def.near ? e.def.near(e, this) : e.d < (e.def.reach || 1.5)) && e.def.prompt(e, this)) this.near = e;
        }
        for (const d of this.debris) {
          if (d.rest) continue;
          const px = d.m.position.x, pz = d.m.position.z;
          d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt);
          if (g.wallAt(d.m.position.x, d.m.position.z)) { d.m.position.x = px; d.m.position.z = pz; d.v.x *= -0.3; d.v.z *= -0.3; }
          d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
          if (d.m.position.y < 0.01) { d.m.position.y = 0.01; d.v.y *= -0.35; d.v.x *= 0.55; d.v.z *= 0.55; d.w.multiplyScalar(0.5); if (Math.abs(d.v.y) < 0.4) { d.rest = true; d.m.rotation.x = 0; d.m.rotation.z = 0; } }
        }
      } catch (err) { console.error('easter egg switched off:', err); this.list = []; this.near = null; } // never let a secret take the game down with it
    }
    prompt() { const e = this.near; return e ? e.def.prompt(e, this) : ''; }
    interact() {
      const e = this.near; if (!e || this.g.isOut()) return false;
      try { if (e.def.use) e.def.use(e, this); else this.act(e); } catch (err) { console.error('easter egg:', err); }
      return true;
    }
    shot(o, d, max) { // a bullet's path from o along d, up to the wall it hits
      for (const e of this.list) {
        if (e.def.shots) { if (!e.def.live || e.def.live(e)) e.def.shots(e, this, o, d, max); continue; } // several targets of its own
        const s = e.def.shoot; if (!s || e.done) continue;
        const cx = e.x - o.x, cy = e.y + s.y - o.y, cz = e.z - o.z, t = cx * d.x + cy * d.y + cz * d.z;
        if (t < 0 || t > max + s.r) continue;
        const mx = cx - d.x * t, my = cy - d.y * t, mz = cz - d.z * t;
        if (mx * mx + my * my + mz * mz < s.r * s.r) this.act(e);
      }
    }
  }
  SS.Eggs = Eggs; SS.EGGS = EGGS;

  // ---------------- their sounds ----------------
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
  Object.assign(SS.Audio, {
    secret() { // a secret found: three cold ringing notes over a low swell
      if (!this.ctx) return; const out = this.bus(0, 0.6), t = this.ctx.currentTime;
      [[587.3, 0], [880, 0.22], [830.6, 0.44]].forEach(([f, d]) => this.tine(f, t + d, 0.09, out, 2.4));
      this.padNotes([146.8, 220], 0, 2.6, 0.05, out, 600); this.whoosh(0, 1.2, 0.05, out, 300, 1800, 0.8);
    },
    waltz(pos) { // an old record on a wind-up gramophone: a slow, original waltz in D minor, warped and crackling, running down at the end
      if (!this.ctx) return; const c = this.ctx, v = this.farVol(pos, 5, 35), out = this.bus(pos, 0.45);
      const horn = c.createBiquadFilter(); horn.type = 'bandpass'; horn.frequency.value = 1000; horn.Q.value = 0.55;
      const hg = c.createGain(); hg.gain.value = 1.6 * v; horn.connect(hg); hg.connect(out);
      const t0 = c.currentTime + 0.6, beat = 0.6, end = t0 + 24 * beat, mid = (m) => 440 * Math.pow(2, (m - 69) / 12);
      const wow = c.createOscillator(), wg = c.createGain(); wow.frequency.value = 0.5; wg.gain.value = 12; wow.connect(wg); wow.start(t0); wow.stop(end + 2);
      const note = (m, t, d, vol, type = 'triangle') => {
        const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = mid(m); wg.connect(o.detune);
        if (t + d > end - 3 * beat) { o.detune.setValueAtTime(0, t); o.detune.linearRampToValueAtTime(-Math.max(0, t + d - (end - 3 * beat)) * 150, t + d); } // the spring runs down
        env(g, t, 0.015, vol, d); o.connect(g); g.connect(horn); o.start(t); o.stop(t + d + 0.05);
      };
      const mel = [[69, 3], [65, 1], [67, 1], [69, 1], [74, 2], [72, 1], [70, 1], [69, 1], [67, 1], [69, 2], [65, 1], [64, 1], [65, 1], [67, 1], [65, 2], [64, 1], [62, 3]];
      let t = t0; for (const [m, b] of mel) { note(m, t, b * beat * 0.95, 0.1); note(m + 12, t, b * beat * 0.5, 0.018, 'sine'); t += b * beat; }
      const bass = [50, 45, 46, 43, 50, 45, 45, 50], chords = [[62, 65, 69], [62, 65, 69], [62, 65, 70], [62, 67, 70], [62, 65, 69], [61, 64, 67], [61, 64, 69], [62, 65, 69]];
      for (let bar = 0; bar < 8; bar++) { const tb = t0 + bar * 3 * beat; note(bass[bar], tb, beat * 0.8, 0.09); for (const k of [1, 2]) for (const m of chords[bar]) note(m, tb + k * beat, beat * 0.4, 0.028, 'sine'); }
      const hiss = this.src('pink', 1), hf = c.createBiquadFilter(), hgn = c.createGain(); hiss.loop = true; hf.type = 'highpass'; hf.frequency.value = 2500;
      hgn.gain.setValueAtTime(0, t0 - 0.5); hgn.gain.linearRampToValueAtTime(0.014 * v, t0 - 0.2); hgn.gain.setValueAtTime(0.014 * v, end + 1.2); hgn.gain.linearRampToValueAtTime(0, end + 1.6);
      hiss.connect(hf); hf.connect(hgn); hgn.connect(out); hiss.start(t0 - 0.5); hiss.stop(end + 1.7);
      this.thump(0.1, 0.12 * v, out, 300); // the needle drops
      for (let k = t0 - 0.5; k < end + 1.5; k += rand(0.04, 0.16)) this.burst(k - c.currentTime, rand(0.002, 0.006), rand(0.01, 0.05) * v, out, { type: 'highpass', f0: 2000, q: 0.5, atk: 0.0004 });
      for (let i = 0; i < 3; i++) this.burst(end + 0.2 + i * 0.77 - c.currentTime, 0.01, 0.06 * v, out, { type: 'bandpass', f0: 1500, q: 1.5, atk: 0.0005 }); // the run-out groove
    },
    crunch() { // biting into an apple, then chewing
      if (!this.ctx) return; const out = this.bus(0, 0.05);
      for (let k = 0; k < 3; k++) { const t = k * 0.55; for (let i = 0; i < 10; i++) this.burst(t + i * rand(0.004, 0.012), rand(0.004, 0.01), rand(0.05, 0.12), out, { type: 'bandpass', f0: rand(2200, 5200), q: 1.5, atk: 0.0004 }); this.burst(t, 0.1, 0.06, out, { color: 'pink', type: 'bandpass', f0: 1400, f1: 700, q: 1, atk: 0.005 }); }
      for (let i = 0; i < 6; i++) this.burst(1.6 + i * 0.22, 0.09, 0.025, out, { color: 'pink', type: 'lowpass', f0: 700, q: 0.8, atk: 0.02 });
    },
    scrape(pos) { // clay dragged a few degrees round on concrete
      if (!this.ctx) return; const out = this.bus(pos, 0.2), v = this.farVol(pos, 2, 14);
      this.burst(0, 0.22, 0.06 * v, out, { color: 'pink', type: 'bandpass', f0: 700, f1: 1100, q: 3, atk: 0.04 });
      for (let i = 0; i < 8; i++) this.burst(i * 0.025, 0.006, 0.03 * v, out, { type: 'bandpass', f0: rand(1500, 3000), q: 2, atk: 0.0005 });
    },
    smash(pos) { // glazed clay bursting
      if (!this.ctx) return; const out = this.bus(pos, 0.25), v = this.farVol(pos, 3, 30);
      this.thump(0, 0.3 * v, out, 160); this.burst(0, 0.18, 0.25 * v, out, { type: 'highpass', f0: 2500, q: 0.6, atk: 0.0008 });
      for (let i = 0; i < 16; i++) this.clink(rand(0, 0.35) + (i > 9 ? rand(0.25, 0.6) : 0), rand(0.04, 0.12) * v, out, rand(2600, 6800), rand(0.03, 0.08), [1, 1.73, 2.9]);
    },
    coins(pos) { // coins raining onto a hard floor
      if (!this.ctx) return; const out = this.bus(pos, 0.2), v = this.farVol(pos, 3, 30);
      for (let i = 0; i < 16; i++) this.clink(rand(0.05, 1.0), rand(0.05, 0.14) * v, out, rand(3600, 5600), rand(0.15, 0.3), [1, 1.47, 2.09, 2.76]);
    },
    kuji(pos) { // shaking the fortune box: wooden sticks rattling, one sliding out, paper unfolding
      if (!this.ctx) return; const out = this.bus(pos, 0.2), v = this.farVol(pos, 3, 20);
      for (let i = 0; i < 16; i++) this.burst(i * 0.045 + rand(0, 0.02), 0.012, rand(0.06, 0.14) * v, out, { type: 'bandpass', f0: rand(1300, 2600), q: 4, atk: 0.0005 });
      this.thump(0, 0.12 * v, out, 220); this.thump(0.36, 0.1 * v, out, 200);
      this.burst(0.85, 0.35, 0.05 * v, out, { color: 'pink', type: 'bandpass', f0: 3200, f1: 2200, q: 0.8, atk: 0.05 });
    },
    ring(pos) { // an old telephone bell: the hammer rattling between two bells, twice
      if (!this.ctx) return; const c = this.ctx, v = this.farVol(pos, 4, 30), out = this.bus(pos, 0.35);
      for (const [a, b] of [[0, 0.8], [1.2, 2.0]]) {
        const t = c.currentTime + a, dur = b - a, trem = c.createGain(), lvl = c.createGain(), am = c.createOscillator(), ag = c.createGain();
        trem.gain.value = 0.5; am.type = 'square'; am.frequency.value = 22; ag.gain.value = 0.5; am.connect(ag); ag.connect(trem.gain);
        lvl.gain.setValueAtTime(0, t); lvl.gain.linearRampToValueAtTime(0.06 * v, t + 0.01); lvl.gain.setValueAtTime(0.06 * v, t + dur - 0.05); lvl.gain.linearRampToValueAtTime(0, t + dur);
        trem.connect(lvl); lvl.connect(out); am.start(t); am.stop(t + dur + 0.05);
        for (const [f, k] of [[1080, 1], [1320, 0.8], [2980, 0.25]]) { const o = c.createOscillator(), g2 = c.createGain(); o.frequency.value = f; g2.gain.value = k; o.connect(g2); g2.connect(trem); o.start(t); o.stop(t + dur + 0.05); }
      }
    },
    answer() { // the handset comes up: a click, the line hissing, someone breathing, then a voice that is not quite a voice
      if (!this.ctx) return; const c = this.ctx, out = this.bus(0, 0.15), t = c.currentTime;
      this.clack(0, 0.3, out, 2000); this.thump(0, 0.15, out, 180);
      const tel = c.createBiquadFilter(); tel.type = 'bandpass'; tel.frequency.value = 1100; tel.Q.value = 0.8; tel.connect(out);
      const line = this.src('pink', 1), lg = c.createGain(); line.loop = true; line.connect(lg); lg.connect(tel);
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0.05, t + 0.2); lg.gain.setValueAtTime(0.05, t + 4.6); lg.gain.linearRampToValueAtTime(0, t + 5); line.start(t); line.stop(t + 5.1);
      this.burst(0.5, 0.9, 0.08, tel, { color: 'pink', type: 'bandpass', f0: 1200, f1: 1800, q: 0.9, atk: 0.5 }); this.burst(1.45, 1.0, 0.07, tel, { color: 'pink', type: 'bandpass', f0: 1600, f1: 900, q: 0.9, atk: 0.1 }); // breathing
      const vowels = [[[700, 1200, 2600], [400, 2000, 2550]], [[300, 870, 2240], [640, 1190, 2390]], [[500, 1500, 2500], [300, 2300, 3000]], [[700, 1100, 2450], [450, 900, 2400]]];
      vowels.forEach((form, i) => this.vox(2.6 + i * 0.5, 0.42, 0.25, tel, { f0: 98 - i * 3, f1: 90 - i * 4, form, breath: 0.5, rough: 0.5, drive: 2, atk: 0.04, rel: 0.15, bright: 2600 }));
      this.clack(5.0, 0.2, out, 1600); // the line goes dead
    },
    soulMoan(pos) { // a thin wail from inside the cage
      if (!this.ctx) return; const out = this.bus(pos, 0.7), v = this.farVol(pos, 3, 16);
      this.vox(0, 2.2, 0.08 * v, out, { f0: 330, curve: [[0.3, 360], [0.7, 300], [1, 250]], form: [[400, 800, 2600], [500, 900, 2500]], breath: 0.8, atk: 0.5, rel: 1.0, bright: 3000, vib: [5, 0.03] });
    },
    soulFree(pos) { // a long sigh rising away, and a shimmer
      if (!this.ctx) return; const c = this.ctx, out = this.bus(pos, 0.8), v = this.farVol(pos, 4, 30);
      this.vox(0, 2.6, 0.12 * v, out, { f0: 300, curve: [[0.5, 420], [1, 640]], form: [[500, 1000, 2700], [350, 2000, 2800]], breath: 0.6, atk: 0.4, rel: 1.4, bright: 4000, vib: [5.5, 0.02] });
      this.vox(0.1, 2.4, 0.07 * v, out, { f0: 450, curve: [[0.6, 630], [1, 960]], form: [[600, 1200, 3000]], breath: 0.7, atk: 0.5, rel: 1.2, bright: 5000 });
      [1318.5, 1760, 2093, 2637].forEach((f, i) => this.tine(f, c.currentTime + 0.6 + i * 0.18, 0.04 * v, out, 2.2));
      this.whoosh(0.2, 2.0, 0.1 * v, out, 400, 3000, 0.8); this.creak(0, 0.1 * v, out);
    },
    vend(pos) { // coins dropping in, a motor whirring, a clunk
      if (!this.ctx) return; const c = this.ctx, out = this.bus(pos, 0.2), v = this.farVol(pos, 3, 20), t = c.currentTime;
      this.clink(0, 0.12 * v, out, 4200, 0.2); this.clink(0.12, 0.08 * v, out, 3800, 0.15); this.clack(0.35, 0.2 * v, out, 1800);
      const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t + 0.45); o.frequency.linearRampToValueAtTime(120, t + 1.2); lp.type = 'lowpass'; lp.frequency.value = 600;
      g.gain.setValueAtTime(0, t + 0.45); g.gain.linearRampToValueAtTime(0.05 * v, t + 0.55); g.gain.setValueAtTime(0.05 * v, t + 1.15); g.gain.linearRampToValueAtTime(0, t + 1.25);
      o.connect(lp); lp.connect(g); g.connect(out); o.start(t + 0.45); o.stop(t + 1.3); this.thump(1.25, 0.2 * v, out, 90);
    },
    canDrop(pos) { // a can tumbling into the tray
      if (!this.ctx) return; const out = this.bus(pos, 0.2), v = this.farVol(pos, 3, 20);
      this.thump(0, 0.4 * v, out, 120); this.clink(0.02, 0.08 * v, out, 2400, 0.12, [1, 2.4, 4.1]); this.thump(0.12, 0.15 * v, out, 150);
    },
    eat() { // a wooden spoon in a bowl, and eating
      if (!this.ctx) return; const out = this.bus(0, 0.05);
      for (let k = 0; k < 4; k++) { this.clink(k * 0.45, 0.05, out, rand(1400, 1900), 0.05, [1, 2.7]); this.burst(k * 0.45 + 0.1, 0.2, 0.03, out, { color: 'pink', type: 'bandpass', f0: 900, f1: 500, q: 1.2, atk: 0.04 }); this.bubble(rand(300, 500), k * 0.45 + 0.18, 0.04, out); }
    },
    tomte(pos) { // something small and very angry
      if (!this.ctx) return; const out = this.bus(pos, 0.4), v = this.farVol(pos, 3, 25);
      this.vox(0, 1.1, 0.16 * v, out, { f0: 150, curve: [[0.3, 170], [0.6, 140], [1, 120]], form: [[500, 1100, 2600], [400, 900, 2500]], rough: 0.9, fry: true, drive: 4, atk: 0.05, rel: 0.3, bright: 3200 });
      for (let i = 0; i < 4; i++) this.vox(1.3 + i * 0.12, 0.1, 0.1 * v, out, { f0: 700 - i * 40, f1: 600 - i * 40, form: [[450, 2300, 3000]], breath: 0.5, atk: 0.01, rel: 0.06, bright: 5000 });
    },
    tinyStep(pos) { // a very small foot
      if (!this.ctx) return; const out = this.bus(pos, 0.15), v = this.farVol(pos, 2, 12);
      this.burst(0, 0.02, 0.06 * v, out, { type: 'bandpass', f0: rand(2500, 4000), q: 1.5, atk: 0.0006 }); this.thump(0, 0.04 * v, out, 240);
    },
    jackBox(pos) { // winding, four notes of a carol out of tune, and then it jumps out at you
      if (!this.ctx) return; const c = this.ctx, out = this.bus(pos, 0.3), v = this.farVol(pos, 3, 20), t = c.currentTime + 0.05;
      for (let i = 0; i < 9; i++) this.burst(i * 0.07 - i * i * 0.002, 0.008, 0.08 * v, out, { type: 'bandpass', f0: 3000, q: 4, atk: 0.0004 });
      [[392, 0], [440, 0.18], [392, 0.36], [329.6, 0.54]].forEach(([f, d], i) => this.tine(f * (i === 3 ? 0.96 : 1 + 0.015 * i), t + d, 0.12 * v, out, 0.9));
      this.thump(0.78, 0.5 * v, out, 140); this.burst(0.78, 0.08, 0.3 * v, out, { type: 'bandpass', f0: 1200, q: 0.8, atk: 0.001 });
      const o = c.createOscillator(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain(), t2 = t + 0.75; // the spring: boing
      o.frequency.setValueAtTime(420, t2); o.frequency.exponentialRampToValueAtTime(160, t2 + 0.5); vib.frequency.value = 18; vg.gain.value = 40; vib.connect(vg); vg.connect(o.frequency);
      env(g, t2, 0.01, 0.12 * v, 0.6); o.connect(g); g.connect(out); o.start(t2); o.stop(t2 + 0.65); vib.start(t2); vib.stop(t2 + 0.65);
    },
  });
})(window.SS);
