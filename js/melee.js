// DEAD HOURS — melee weapons and their wall buys.
// Eight melee weapons (machete, nail bat, crowbar, cleaver, fire axe, katana, sledgehammer, reaper scythe), each map
// has two of them hanging on its walls: walk up, press E, pay with points, and hold it like a gun (fire swings it).
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand, S = 2, UP = new V3(0, 1, 0);
  const SOLID = '#hjkg';

  // ---------------- materials ----------------
  let MM = null;
  function mats() {
    if (MM) return MM;
    const m = SS.gunMats(), std = (c, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: rough, metalness: metal }, extra || {}));
    const bloodTex = SS.tex(64, 64, (x, s) => { x.fillStyle = '#c8ccd0'; x.fillRect(0, 0, s, s); for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(${90 + Math.random() * 40 | 0},0,0,${0.6 + Math.random() * 0.4})`; x.beginPath(); x.arc(Math.random() * s, Math.random() * s, 2 + Math.random() * 9, 0, 7); x.fill(); } });
    MM = {
      wood: m.wood, rubber: m.rubber, black: m.black, steel: m.steel, brass: m.brass,
      bright: std(0xd8dde2, 0.22, 0.75), bloody: std(0xffffff, 0.3, 0.6, { map: bloodTex }), blood: std(0x5a0606, 0.25, 0.1),
      red: std(0xb8241a, 0.45, 0.3), fiber: std(0xd8b03a, 0.5, 0.05), darkWood: std(0x2e1e14, 0.7, 0.0), cord: std(0x141018, 0.85, 0),
      gold: std(0xd8aa48, 0.3, 0.7), rust: std(0x7a2e1c, 0.6, 0.5), iron: std(0x3a3c40, 0.5, 0.6), bone: std(0xd2c6a6, 0.7, 0),
      glow: new THREE.MeshBasicMaterial({ color: 0xff3a1a }),
    };
    return MM;
  }

  // ---------------- the weapons (handle in the hand at the origin, the business end toward +z) ----------------
  SS.buildMelee = function (type) {
    const g = new THREE.Group(), k = SS.gunKit(g), M = mats();
    const { box, cyl, sph } = k;
    const mesh = (geom, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geom, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
    const spike = (x, y, z, dir, len = 0.05, r = 0.0025, mat = M.steel) => { const o = mesh(SS.geo(`mspike${len}_${r}`, () => new THREE.CylinderGeometry(r * 0.4, r, len, 5).translate(0, len / 2, 0)), mat, x, y, z); o.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); return o; };
    let fore = [0, 0, -0.13], two = true;
    switch (type) {
      case 'axe': { // a red fire axe with a yellow fiberglass handle
        cyl(0.017, 0.82, 0, 0, 0.27, M.fiber, 10); cyl(0.02, 0.14, 0, 0, -0.06, M.rubber, 10);
        box(0.032, 0.075, 0.075, 0, 0, 0.66, M.red);
        box(0.012, 0.15, 0.09, 0, 0.1, 0.66, M.red); box(0.013, 0.025, 0.1, 0, 0.18, 0.66, M.bloody);   // the blade and its bloody edge
        spike(0, -0.03, 0.66, new V3(0, -1, 0), 0.12, 0.016, M.red);                                          // the pick
        box(0.014, 0.03, 0.04, 0, 0.15, 0.7, M.blood);
        break;
      }
      case 'machete': {
        box(0.026, 0.034, 0.2, 0, 0, -0.055, M.rubber); for (let i = 0; i < 5; i++) box(0.028, 0.006, 0.01, 0, 0.012, -0.14 + i * 0.04, M.black); // a long grip: room for both hands
        box(0.03, 0.05, 0.01, 0, 0.01, 0.05, M.steel);                                                         // guard
        box(0.004, 0.052, 0.42, 0, 0.014, 0.27, M.bloody); box(0.0045, 0.012, 0.42, 0, 0.038, 0.27, M.bright); // blade, sharpened edge
        box(0.004, 0.04, 0.06, 0, 0.022, 0.49, M.bloody, -0.55);                                               // the angled tip
        fore = [-0.2, -0.32, -0.1]; two = false;
        break;
      }
      case 'bat': { // a wooden bat driven through with nails and wrapped in barbed wire
        cyl(0.018, 0.8, 0, 0, 0.28, M.wood, 14, 0.036); sph(0.025, 0, 0, -0.125, M.wood); cyl(0.021, 0.16, 0, 0, -0.02, M.rubber, 12);
        for (let i = 0; i < 16; i++) { const a = rand(0, PI * 2), z = rand(0.42, 0.66), r = 0.018 + (z + 0.12) / 0.8 * 0.018; spike(Math.cos(a) * r, Math.sin(a) * r, z, new V3(Math.cos(a), Math.sin(a), rand(-0.2, 0.2)), 0.055, 0.0022); }
        for (let i = 0; i < 5; i++) mesh(SS.geo('mwire', () => new THREE.TorusGeometry(0.036, 0.0022, 4, 16)), M.iron, 0, 0, 0.3 + i * 0.035, 0, 0, i);
        box(0.05, 0.05, 0.08, 0, 0.012, 0.58, M.blood).scale.set(0.7, 0.4, 1);
        break;
      }
      case 'crowbar': {
        cyl(0.012, 0.72, 0, 0, 0.25, M.rust, 6);
        mesh(SS.geo('mcrowHook', () => new THREE.TorusGeometry(0.045, 0.012, 6, 12, PI * 1.1)), M.rust, 0, 0.045, 0.61, 0, PI / 2, -PI / 2);
        box(0.02, 0.006, 0.04, 0, 0.1, 0.6, M.iron, 0.6);                                                     // the claw
        box(0.024, 0.006, 0.05, 0, -0.008, -0.12, M.iron, 0.25);                                              // flat chisel end
        box(0.016, 0.03, 0.05, 0, 0.03, 0.6, M.blood);
        fore = [-0.2, -0.32, -0.1]; two = false;
        break;
      }
      case 'pipe': { // a length of old water pipe: threaded ends, an elbow joint on the business end, tape for a grip
        cyl(0.017, 0.62, 0, 0, 0.22, M.iron, 10);
        for (const z of [-0.08, 0.53]) cyl(0.021, 0.03, 0, 0, z, M.rust, 10);                                    // couplings
        mesh(SS.geo('mpipeElbow', () => new THREE.TorusGeometry(0.045, 0.019, 8, 12, PI / 2)), M.iron, 0, 0.045, 0.56, 0, PI / 2, -PI / 2); // the elbow
        cyl(0.021, 0.05, 0, 0.1, 0.605, M.rust, 10).rotation.x = -PI / 2;                                        // a stub of pipe off the elbow
        for (let i = 0; i < 6; i++) mesh(SS.geo('mpipeTape', () => new THREE.TorusGeometry(0.019, 0.004, 4, 12)), M.black, 0, 0, -0.05 + i * 0.022);
        box(0.03, 0.02, 0.05, 0, 0.03, 0.52, M.blood);
        break;
      }
      case 'cleaver': {
        box(0.024, 0.03, 0.2, 0, 0, -0.055, M.darkWood); for (const z of [-0.12, -0.05, 0.01]) sph(0.005, 0.013, 0, z, M.brass); // a long handle: room for both hands
        box(0.006, 0.13, 0.21, 0, 0.05, 0.16, M.bloody); box(0.0065, 0.02, 0.21, 0, 0.11, 0.16, M.bright);
        cyl(0.012, 0.008, 0, 0.0, 0.23, M.black, 10).rotation.y = PI / 2;                                      // the hanging hole
        fore = [-0.2, -0.32, -0.1]; two = false;
        break;
      }
      case 'katana': { // a cord-wrapped handle, a round guard and a long curved blade
        box(0.03, 0.034, 0.26, 0, 0, 0.0, M.cord); for (let i = 0; i < 6; i++) box(0.031, 0.036, 0.01, 0, 0, -0.1 + i * 0.04, M.gold, 0, 0, i % 2 ? 0.6 : -0.6);
        box(0.034, 0.038, 0.02, 0, 0, -0.14, M.gold);
        cyl(0.045, 0.008, 0, 0, 0.14, M.black, 20); cyl(0.046, 0.003, 0, 0, 0.145, M.gold, 20);
        for (let i = 0; i < 4; i++) { const seg = box(0.004, 0.033, 0.18, 0, 0.004 + i * i * 0.004, 0.24 + i * 0.175, M.bright, -0.025 * i); if (i === 3) seg.scale.set(1, 0.8, 1); }
        box(0.0042, 0.006, 0.68, 0, 0.016, 0.5, M.steel, -0.04);                                              // the temper line
        break;
      }
      case 'sledge': {
        cyl(0.017, 0.86, 0, 0, 0.3, M.darkWood, 10); cyl(0.02, 0.15, 0, 0, -0.06, M.rubber, 10);
        box(0.08, 0.21, 0.085, 0, 0, 0.75, M.iron); for (const y of [-0.11, 0.11]) box(0.085, 0.012, 0.09, 0, y, 0.75, M.bright);
        box(0.06, 0.03, 0.06, 0, 0.1, 0.78, M.blood);
        break;
      }
      case 'scythe': { // a long black shaft, a bone grip and a great curved blade with a burning edge
        cyl(0.018, 1.3, 0, 0, 0.36, M.darkWood, 10);
        box(0.02, 0.1, 0.02, 0, 0.05, 0.2, M.bone);                                                           // the side grip
        for (let i = 0; i < 4; i++) sph(0.016, 0, 0, 0.92 + i * 0.03, M.bone);                                // vertebrae at the head
        for (let i = 0; i < 7; i++) {
          const t = i / 6, y = 0.04 + t * 0.52, z = 1.0 - Math.sin(t * PI * 0.55) * 0.2 - t * t * 0.18;
          box(0.006, 0.08, 0.1 - t * 0.06, 0, y, z, M.iron, -0.4 - t * 0.9);
          box(0.0065, 0.012, 0.1 - t * 0.06, 0, y + 0.038, z + 0.012, M.glow, -0.4 - t * 0.9);                // the edge glows like a coal
        }
        break;
      }
    }
    k.point('muzzle', 0, 0, 0.6); k.point('eject', 0.02, 0, 0);
    g.userData.sight = new V3(0, 0.1, 0); g.userData.fore = new V3(...fore); g.userData.mag = new V3(...fore);
    // where the two hands go on the handle (along it, from the origin): [right, left]. Long handles: the left hand higher
    // up toward the head; the bat and the short blades: the left hand right below the right; the katana: guard and pommel
    const HANDS = { axe: [0, 0.17], sledge: [0, 0.2], crowbar: [0, 0.16], pipe: [0, 0.16], scythe: [0, 0.2], bat: [0, -0.095], machete: [0, -0.095], cleaver: [0, -0.095], katana: [0.06, -0.06] };
    g.userData.hands = HANDS[type] || [0, 0.2]; void two;
    g.userData.type = type; g.userData.melee = true; g.userData.twoHanded = true; // every melee weapon is held with both hands
    return g;
  };

  // ---------------- wall buys ----------------
  // where they hang is chosen the same way on every client (a seeded pick), so co-op players see them in the same places
  const seeded = (str) => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };

  class WallBuys {
    constructor(g) {
      this.g = g; this.list = []; this.near = null; this.clock = 0;
      const types = SS.WALLBUYS[g.map.id] || ['machete', 'bat']; const rnd = seeded('wall:' + g.map.id);
      const avoid = 'PG?FH';
      const cands = [];
      for (const prefer of ['hjkg', '#']) {
        for (let r = 1; r < g.rows - 1; r++) for (let c = 1; c < g.cols - 1; c++) {
          const ch = g.tile(c, r); if (!'.,-='.includes(ch)) continue;
          if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => avoid.includes(g.tile(c + dc, r + dr)))) continue;
          for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (prefer.includes(g.tile(c + dc, r + dr)) && SOLID.includes(g.tile(c + dc, r + dr))) { cands.push({ c, r, dc, dr }); break; }
        }
        if (cands.length >= 6) break;
      }
      const start = g.start;
      for (const type of types) {
        let best = null;
        for (let k = 0; k < 60 && cands.length; k++) {
          const cnd = cands[Math.floor(rnd() * cands.length)];
          if (Math.hypot(cnd.c - start.c, cnd.r - start.r) < 3) continue;
          if (this.list.some((w) => Math.hypot(w.c - cnd.c, w.r - cnd.r) < 6)) continue;
          if (g.box && g.box.spots && g.box.spots.some((s) => Math.hypot(s.c - cnd.c, s.r - cnd.r) < 2)) continue;
          best = cnd; break;
        }
        if (best) this.add(type, best);
      }
    }
    add(type, { c, r, dc, dr }) {
      const g = this.g, d = SS.WEAPONS[type], M = mats();
      const x = c * S + dc * (S / 2 - 0.04), z = r * S + dr * (S / 2 - 0.04), ry = Math.atan2(-dc, -dr); // on the wall face, looking out into the room
      const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = ry; g.scene.add(root);
      const col = '#' + d.color.toString(16).padStart(6, '0');
      const tex = SS.tex(256, 160, (cx, w, h) => { // a chalk outline board: name and price
        cx.fillStyle = '#16110e'; cx.fillRect(0, 0, w, h);
        for (let i = 0; i < 300; i++) { cx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; cx.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        cx.strokeStyle = 'rgba(235,230,220,0.85)'; cx.lineWidth = 3; cx.setLineDash([10, 5]); cx.strokeRect(10, 10, w - 20, h - 20); cx.setLineDash([]);
        cx.fillStyle = col; cx.font = 'bold 22px Oswald, sans-serif'; cx.textAlign = 'center'; cx.fillText(d.name.toUpperCase(), w / 2, h - 34);
        cx.fillStyle = '#f0e8d8'; cx.font = 'bold 20px Oswald, sans-serif'; cx.fillText(`${d.price} POINTS`, w / 2, h - 12);
        cx.fillStyle = 'rgba(120,0,0,0.6)'; cx.beginPath(); cx.arc(w * 0.85, 26, 9, 0, 7); cx.fill();
      });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.875), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32, roughness: 0.9 }));
      board.position.set(0, 1.45, 0.015); root.add(board);
      const frame = new THREE.MeshStandardMaterial({ color: d.color, emissive: d.color, emissiveIntensity: 0.6, roughness: 0.5 });
      for (const [w, h, px, py] of [[1.46, 0.04, 0, 1.885], [1.46, 0.04, 0, 1.015], [0.04, 0.9, -0.71, 1.45], [0.04, 0.9, 0.71, 1.45]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), frame); f.position.set(px, py, 0.02); root.add(f); }
      const weapon = SS.buildMelee(type); // hung across the board
      const len = { axe: 0.85, machete: 0.6, bat: 0.85, crowbar: 0.8, cleaver: 0.4, katana: 0.95, sledge: 0.95, scythe: 1.45 }[type] || 0.8;
      const sc = Math.min(1.2, 1.15 / len), hang = new THREE.Group(); hang.position.set(0, 1.5, 0.07); hang.rotation.z = 0.5; root.add(hang); // tilted across the board
      weapon.scale.setScalar(sc); weapon.rotation.y = PI / 2; weapon.position.set(-len * sc * 0.42, 0, 0); hang.add(weapon);
      for (const [px, py] of [[-0.35, 1.3], [0.3, 1.66]]) { const hook = new THREE.Mesh(SS.geo('wbHook', () => new THREE.TorusGeometry(0.025, 0.006, 4, 10, PI)), M.iron); hook.position.set(px, py, 0.04); hook.rotation.z = PI; root.add(hook); }
      const fx = new THREE.Vector3(c * S, 0, r * S); // where you stand to buy it
      this.list.push({ type, c, r, root, frame, board, pos: fx });
    }
    update(dt) {
      const g = this.g, p = g.player; this.clock += dt; this.near = null;
      for (const w of this.list) {
        w.frame.emissiveIntensity = 0.45 + Math.sin(this.clock * 2.4 + w.c) * 0.2;
        if (!g.isOut() && Math.hypot(p.pos.x - w.pos.x, p.pos.z - w.pos.z) < 1.7) this.near = w;
      }
    }
    prompt() {
      const w = this.near; if (!w) return '';
      const g = this.g, d = SS.WEAPONS[w.type], col = SS.css(d.color);
      if (g.player.weapons.some((x) => x && x.type === w.type)) return `<b style="color:${col}">${d.name}</b> <span>you already carry it</span>`;
      return g.points >= d.price ? `<kbd>E</kbd> Buy <b style="color:${col}">${d.name}</b> <span>${d.price} points · melee</span>` : `<b style="color:${col}">${d.name}</b> <span style="color:#ff6a5a">${d.price} points needed · you have ${g.points}</span>`;
    }
    interact() {
      const w = this.near, g = this.g; if (!w) return false;
      const d = SS.WEAPONS[w.type];
      if (g.player.weapons.some((x) => x && x.type === w.type)) { SS.Audio.deny(); g.toast('You already carry it'); return true; }
      if (g.points < d.price) { SS.Audio.deny(); g.toast(`You need ${d.price} points`); return true; }
      g.points -= d.price; g.giveWeapon({ type: w.type, rar: 0 }); g.toast(d.name); SS.Audio.coin(); SS.Audio.swing(true, 0.5, 0);
      return true;
    }
  }
  SS.WallBuys = WallBuys;

  // ---------------- sounds ----------------
  Object.assign(SS.Audio, {
    swing(heavy, vol = 1, pan = 0) { // the whoosh through the air, heavier and lower for the big ones
      if (!this.ctx) return; const out = this.bus(pan, 0.15);
      this.whoosh(0, heavy ? 0.34 : 0.22, (heavy ? 0.34 : 0.26) * vol, out, heavy ? 350 : 700, heavy ? 1800 : 3600, heavy ? 1.6 : 1.3);
      this.burst(heavy ? 0.12 : 0.07, 0.08, 0.05 * vol, out, { type: 'highpass', f0: 5000, q: 0.7, atk: 0.01 });
    },
    meleeHit(kind, vol = 1, pan = 0) { // into flesh: a heavy chop, a blunt crack, or a slice
      if (!this.ctx) return; const out = this.bus(pan, 0.2);
      if (kind === 'm_blunt') { this.thump(0, 0.45 * vol, out, 110); this.burst(0, 0.06, 0.45 * vol, out, { color: 'pink', type: 'bandpass', f0: 900, f1: 300, q: 2 }); this.boneCrack(0.45 * vol, out); }
      else if (kind === 'm_heavy') { this.thump(0, 0.55 * vol, out, 80); this.sub(0, 90, 40, 0.2, 0.3 * vol, out, { drive: 4 }); this.burst(0, 0.08, 0.55 * vol, out, { color: 'pink', type: 'bandpass', f0: 650, f1: 200, q: 2.5 }); this.boneCrack(0.55 * vol, out); this.splat(0.35 * vol, out); }
      else { this.burst(0, 0.05, 0.4 * vol, out, { type: 'bandpass', f0: 3200, f1: 1400, q: 2, atk: 0.0005 }); this.burst(0.01, 0.1, 0.3 * vol, out, { color: 'pink', type: 'bandpass', f0: 1100, f1: 400, q: 5 }); this.splat(0.25 * vol, out); }
    },
    meleeWall(vol = 1, pan = 0) { // hitting stone or metal instead of a body: a bright knock that rings up the handle
      if (!this.ctx) return; const out = this.bus(pan, 0.3);
      this.burst(0, 0.03, 0.4 * vol, out, { type: 'bandpass', f0: 4200, q: 3, atk: 0.0003 }); this.clink(0, 0.12 * vol, out, 1900 * rand(0.9, 1.1), 0.25, [1, 2.7, 5.2]); this.thump(0, 0.3 * vol, out, 140);
    },
  });
})(window.SS);
