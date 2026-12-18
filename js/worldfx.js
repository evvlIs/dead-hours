// DEAD HOURS — the world moves. Power-ups pop up out of the floor and each idles its own way (the skull grins and
// shudders, the coin spins on its edge, the watch swings on its ring, the medkit beats like a heart, the ammo can hops,
// the hot mag jitters, the cross burns), blink faster as they run out and burst when they are taken. A bought door's
// chain snaps and falls, its padlock clattering on the floor. A perk machine that sells throws sparks and a ring of its
// colour. (The Mystery Box, the wall weapons and the points do their part in js/box.js, js/melee.js and js/game.js.)
(function (SS) {
  const V3 = THREE.Vector3, rand = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const W = SS.WorldFx = {};

  // short-lived things, kept per match: { t, dur, tick(k, dt), done() }
  W.L = (g) => g._worldFx || (g._worldFx = []);
  W.add = (g, it) => { it.t = 0; W.L(g).push(it); return it; };
  W.update = (g, dt) => {
    const L = g._worldFx; if (!L || !L.length) return;
    for (const it of L) { it.t += dt; it.tick(clamp01(it.t / it.dur), dt); if (it.t >= it.dur) { it.dead = true; if (it.done) it.done(); } }
    g._worldFx = L.filter((it) => !it.dead);
  };

  // an expanding ring of light on the floor (or in the air)
  let RING = null;
  W.ring = (g, x, y, z, color, r0, r1, dur, op = 0.7) => {
    if (!RING) RING = new THREE.RingGeometry(0.82, 1, 40).rotateX(-PI / 2);
    const m = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.scale.setScalar(r0); g.scene.add(m);
    W.add(g, { dur, tick(k) { m.scale.setScalar(r0 + (r1 - r0) * (1 - (1 - k) * (1 - k))); m.material.opacity = op * (1 - k); }, done() { g.scene.remove(m); m.material.dispose(); } });
  };

  // ---------------- power-ups and dropped weapons ----------------
  W.lootIn = (g, l) => { // it pushes up out of the floor with a ring of its colour
    l.inT = 0; l.g.scale.setScalar(0.01);
    W.ring(g, l.x, 0.04, l.z, l.color || 0xffffff, 0.15, 1.3, 0.55, 0.75);
  };
  W.lootIdle = (g, l, dt) => {
    const it = l.item, t = l.ph;
    if (l.inT !== undefined && l.inT < 1) { // the pop: up past its size and back
      l.inT = Math.min(1, l.inT + dt / 0.5); const k = l.inT;
      l.g.scale.setScalar(Math.max(0.01, k < 0.65 ? (k / 0.65) * 1.22 : 1.22 - 0.22 * sm01((k - 0.65) / 0.35)));
    }
    let y = 0.45 + Math.sin(t * 2.5) * 0.07;
    switch (l.kind) {
      case 'bounty': it.rotation.y += dt * 7; y += Math.sin(t * 5) * 0.03; break; // the coin spins on its edge
      case 'fury': { // the skull turns to look about, and now and then shudders and swells
        const fit = Math.sin(t * 0.9) > 0.7 ? 1 : 0;
        it.rotation.y = Math.sin(t * 1.3) * 0.7; it.rotation.z = Math.sin(t * 31) * 0.06 * fit; it.rotation.x = Math.sin(t * 27) * 0.05 * fit;
        it.scale.setScalar(1 + Math.max(0, Math.sin(t * 4)) * 0.07 + fit * 0.05); break;
      }
      case 'clock': it.rotation.y = Math.sin(t * 0.7) * 0.6; it.rotation.z = Math.sin(t * 2.2) * 0.38; y = 0.58 + Math.cos(t * 4.4) * 0.015; break; // swings on its ring like a pendulum
      case 'medkit': { // a heartbeat: two quick beats, then a rest
        const b = (t * 1.1) % 1, beat = Math.exp(-((b - 0.1) ** 2) / 0.0018) * 0.14 + Math.exp(-((b - 0.3) ** 2) / 0.0018) * 0.09;
        it.rotation.y += dt * 1.1; it.scale.setScalar(1 + beat); break;
      }
      case 'ammo': { const hop = Math.abs(Math.sin(t * 3.1)); y = 0.3 + hop * 0.22; it.rotation.y += dt * 1.4; it.rotation.z = (1 - hop) * Math.sin(t * 1.55) * 0.12; break; } // hops, landing a little crooked
      case 'adren': it.rotation.y += dt * 1.6; it.rotation.z = 0.5 + Math.sin(t * 1.4) * 0.6; break; // the syringe tips end over end
      case 'mag': it.rotation.y += dt * 2.4; it.position.x = Math.sin(t * 53) * 0.006; it.position.z = Math.cos(t * 47) * 0.006; break; // too hot to hold still
      case 'armor': it.rotation.y += dt * 0.9; it.rotation.z = Math.sin(t * 1.4) * 0.09; break;
      case 'rites': { // the cross turns slowly and its fire licks up
        it.rotation.y = Math.sin(t * 0.8) * 0.5;
        if (l._fire === undefined) l._fire = it.children.find((c) => c.material && c.material.blending === THREE.AdditiveBlending) || null;
        if (l._fire) l._fire.scale.set(1 + rand(-0.12, 0.12), 0.8 + Math.random() * 0.45, 1 + rand(-0.12, 0.12));
        break;
      }
      default: it.rotation.y += dt * 1.5; it.rotation.x = Math.sin(t * 1.2) * 0.08;
    }
    it.position.y = y;
    if (l.ring) { l.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.09); l.ring.material.opacity = 0.42 + Math.sin(t * 3) * 0.12; } // the ring breathes
    if (l.beam) l.beam.material.opacity = 0.25 + Math.sin(t * 5.3) * 0.035 + Math.sin(t * 13.7) * 0.02; // the beam shimmers
    l.g.visible = l.life > 6 || Math.sin(l.life * (l.life > 3 ? 12 : l.life > 1.5 ? 20 : 30)) > 0; // running out: faster and faster
  };
  const sm01 = (k) => k * k * (3 - 2 * k);
  W.lootOut = (g, l) => { // taken: it leaps up, swells and is gone in a burst of its colour
    const it = l.item, y0 = it.position.y, s0 = it.scale.x, col = l.color || 0xffffff;
    W.ring(g, l.x, 0.04, l.z, col, 0.3, 2.3, 0.5, 0.85); W.ring(g, l.x, y0, l.z, col, 0.1, 1.0, 0.3, 0.5);
    if (g.fx && g.fx.sparks) for (let i = 0; i < 12; i++) g.fx.sparks.emit(new V3(l.x, y0, l.z), new V3(rand(-1.6, 1.6), rand(1, 3.2), rand(-1.6, 1.6)), rand(0.3, 0.6), 0.02, 0.3);
    l.g.visible = true;
    W.add(g, {
      dur: 0.38,
      tick(k) {
        it.position.y = y0 + k * 1.1; it.rotation.y += 0.35;
        it.scale.setScalar(Math.max(0.01, s0 * (1 + Math.sin(k * PI) * 0.6) * (1 - k * k)));
        if (l.beam) { l.beam.scale.set(Math.max(0.01, 1 - k), 1, Math.max(0.01, 1 - k)); l.beam.material.opacity = 0.28 * (1 - k); }
        if (l.ring) l.ring.material.opacity = 0.5 * (1 - k);
      },
      done() { g.scene.remove(l.g); },
    });
  };

  // ---------------- doors: the chain snaps, the padlock drops ----------------
  W.drop = (g, objs, at) => {
    let n = 0;
    for (const ob of objs) {
      if (!ob || !ob.visible) continue;
      ob.updateWorldMatrix(true, true);
      ob.traverse((m) => {
        if (!m.isMesh || !m.visible) return;
        const c = new THREE.Mesh(m.geometry, m.material); m.matrixWorld.decompose(c.position, c.quaternion, c.scale); g.scene.add(c); n++;
        const v = new V3(rand(-1, 1), rand(0.4, 1.4), rand(-1, 1)), w = new V3(rand(-7, 7), rand(-7, 7), rand(-7, 7)), q = new THREE.Quaternion(), e = new THREE.Euler(), s0 = c.scale.clone();
        let hits = 0;
        W.add(g, {
          dur: 4.5,
          tick(k, dt) {
            v.y -= 9.8 * dt; c.position.addScaledVector(v, dt);
            e.set(w.x * dt, w.y * dt, w.z * dt); q.setFromEuler(e); c.quaternion.multiply(q);
            if (c.position.y < 0.04) { // it hits the floor, bounces and settles
              c.position.y = 0.04;
              if (v.y < -1.2 && hits < 2) { hits++; if (SS.Audio.meleeWall) SS.Audio.meleeWall(0.16 / hits, { x: c.position.x, y: 0.1, z: c.position.z }); }
              v.y = Math.abs(v.y) * 0.32; v.x *= 0.55; v.z *= 0.55; w.multiplyScalar(0.45);
              if (v.y < 0.5) { v.y = 0; v.x *= 0.5; v.z *= 0.5; w.multiplyScalar(0.3); }
            }
            if (k > 0.85) c.scale.copy(s0).multiplyScalar(Math.max(0.01, (1 - k) / 0.15)); // and is gone a few seconds later
          },
          done() { g.scene.remove(c); },
        });
      });
    }
    if (n && at && SS.Audio.meleeWall) SS.Audio.meleeWall(0.5, { x: at.x, y: 1.1, z: at.z }); // the snap
    return n;
  };
  W.doorOpen = (g, d) => { // every bought door: a cloud of dust from the frame and a jolt if you are close
    const S = 2, x = d.c * S, z = d.r * S, p = g.player; // (a map tile is 2 m)
    if (g.fx) { for (const y of [0.3, 1.2, 2.1]) g.fx.dirtBurst(new V3(x, y, z), 10); }
    const near = Math.hypot(p.pos.x - x, p.pos.z - z);
    if (near < 9) g.shake = Math.max(g.shake || 0, 0.25 * (1 - near / 9));
  };

  // ---------------- a perk machine sells one ----------------
  W.vend = (g, m) => {
    const col = (m.k && m.k.color) || 0xffffff, fx = m.fx || 0, fz = m.fz || 0;
    W.ring(g, m.x + fx * 0.6, 0.04, m.z + fz * 0.6, col, 0.3, 2.0, 0.7, 0.7);
    if (g.fx && g.fx.sparks) for (let i = 0; i < 18; i++) g.fx.sparks.emit(new V3(m.x + fx * 0.3 + rand(-0.3, 0.3), rand(1.7, 2.2), m.z + fz * 0.3 + rand(-0.3, 0.3)), new V3(fx * rand(0.5, 2) + rand(-1, 1), rand(0.5, 2.5), fz * rand(0.5, 2) + rand(-1, 1)), rand(0.4, 0.9), 0.02, 0.6);
  };
})(window.SS = window.SS || {});
