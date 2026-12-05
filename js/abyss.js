// DEAD HOURS — Gehenna: below Hellmouth. Built by the Hellmouth builder (js/hell.js) in its 'gore' variant, which
// swaps the lava for a river of blood, the ash for meat, the temple stone for walls of living flesh and the sky for a
// black void with a wound in it; this file adds what only lives down here: the damned hung on hook racks, broken on
// wheels, chained between posts and heaped in pits, a cauldron of boiling blood, pillars grown out of fused bodies,
// spike traps that punch up through iron grates, corpses drifting down the river, hands reaching up out of it, chains
// hanging out of the dark, and a heart the size of a house beating in the middle of it all.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, S = 2, rand = SS.rand, UP = new V3(0, 1, 0);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const std = (c, map, rough = 0.85, extra) => SS.std(c, map, rough, extra);
  const G = (k, f) => SS.geo('gh_' + k, f);
  const V = (x, y, z) => new V3(x, y, z);

  // ---------- drawing helpers (everything tiles: shapes near an edge are drawn again on the far side) ----------
  const wrap9 = (s, f) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) f(ox, oy); };
  const blot = (x, s, cx, cy, r, rgb, a) => wrap9(s, (ox, oy) => {
    if (cx + ox < -r || cx + ox > s + r || cy + oy < -r || cy + oy > s + r) return;
    const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.beginPath(); x.arc(cx + ox, cy + oy, r, 0, PI * 2); x.fill();
  });
  const speck = (x, s, n, a, light = 0.5) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < light ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * s, Math.random() * s, 1, 1); } };
  function vein(x, s, px, py, a, w, depth, rgb, al) { // a branching vein, thinning as it goes
    let len = rand(5, 11) * (0.8 + w * 0.5);
    for (let i = 0; i < 7; i++) {
      const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len;
      x.strokeStyle = `rgba(${rgb},${al})`; x.lineWidth = w; x.lineCap = 'round';
      wrap9(s, (ox, oy) => { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(nx + ox, ny + oy); x.stroke(); });
      px = nx; py = ny; a += rand(-0.55, 0.55); w *= 0.9;
      if (depth > 0 && Math.random() < 0.38) vein(x, s, px, py, a + (Math.random() < 0.5 ? 1 : -1) * rand(0.5, 1.2), w * 0.65, depth - 1, rgb, al * 0.9);
    }
  }
  const veins = (x, s, n, w, rgb, al) => { for (let i = 0; i < n; i++) vein(x, s, rand(0, s), rand(0, s), rand(0, PI * 2), w * rand(0.7, 1.2), 3, rgb, al); };
  function fibres(x, s, n, cols, wMin, wMax, bundles = 0) { // muscle: long wavy strands running one way (in bundles, if asked)
    const centres = []; for (let b = 0; b < bundles; b++) centres.push([rand(0, s), rand(0.2, 0.5)]);
    for (let i = 0; i < n; i++) {
      const bc = bundles ? pick(centres) : null, pts = []; let px = bc ? bc[0] + rand(-14, 14) : rand(0, s), py = rand(0, s);
      const len = rand(30, 110), w = rand(wMin, wMax), col = pick(cols), lean = bc ? bc[1] * 0.3 : 0;
      pts.push([px, py]); for (let k = 0; k < 8; k++) { px += rand(-2.5, 2.5) + lean; py += len / 8; pts.push([px, py]); }
      x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round';
      wrap9(s, (ox, oy) => { x.beginPath(); pts.forEach(([a, b], k) => (k ? x.lineTo(a + ox, b + oy) : x.moveTo(a + ox, b + oy))); x.stroke(); });
    }
  }

  // ---------- textures ----------
  SS.goreTex = {
    ground: () => SS.surf('ground', 256, 256, (x, s) => { // meat and black ash: clotted, wet, gritty with bone
      x.fillStyle = '#1e0d0a'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 80; i++) blot(x, s, rand(0, s), rand(0, s), rand(8, 44), pick(['46,6,4', '74,12,8', '12,4,3', '30,14,10', '96,16,10', '20,8,6']), rand(0.25, 0.65));
      speck(x, s, 5200, 0.25, 0.22);
      for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${rand(170, 215) | 0},${rand(150, 180) | 0},${rand(120, 150) | 0},${rand(0.08, 0.32)})`; x.fillRect(rand(0, s), rand(0, s), rand(1, 4), rand(1, 2)); } // bone grit
      for (let i = 0; i < 12; i++) blot(x, s, rand(0, s), rand(0, s), rand(6, 18), '140,10,6', rand(0.3, 0.55)); // fresh blood
      veins(x, s, 5, 1.6, '20,0,0', 0.7);
    }, { sat: 0.95, grade: [1.04, 0.95, 0.94] }),
    veins: () => SS.tex(256, 256, (x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); veins(x, s, 8, 2.2, '150,8,4', 0.95); }), // emissive: dim veins under the ground
    blood: () => SS.tex(256, 256, (x, s) => { // the river: deep, glossy, with darker clots and paler streaks where it runs
      x.fillStyle = '#480303'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 55; i++) blot(x, s, rand(0, s), rand(0, s), rand(10, 40), pick(['20,0,0', '92,6,4', '60,2,2', '116,12,8']), rand(0.3, 0.7));
      for (let i = 0; i < 36; i++) { const y = rand(0, s), x0 = rand(0, s), len = rand(30, 120); x.strokeStyle = `rgba(${rand(120, 170) | 0},${rand(10, 24) | 0},10,${rand(0.15, 0.35)})`; x.lineWidth = rand(1, 3); x.beginPath(); x.moveTo(x0, y); x.quadraticCurveTo(x0 + len / 2, y + rand(-6, 6), x0 + len, y + rand(-4, 4)); x.stroke(); }
      for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${rand(14, 30) | 0},0,0,${rand(0.5, 0.85)})`; x.beginPath(); const cx = rand(0, s), cy = rand(0, s), r = rand(5, 16); for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2, rr = r * rand(0.6, 1); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }
    }),
    fleshWall: () => SS.tex(256, 256, (x, s) => { // a wall of living flesh: raw muscle in bundles, dark folds, a wet sheen, fat in the creases, veins, gashes
      x.fillStyle = '#360806'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 46; i++) blot(x, s, rand(0, s), rand(0, s), rand(14, 46), pick(['92,16,12', '50,6,6', '22,2,2', '118,26,20']), rand(0.3, 0.55));
      fibres(x, s, 260, ['rgba(140,30,24,0.34)', 'rgba(26,2,2,0.42)', 'rgba(172,62,50,0.16)'], 1, 2.6, 7);
      for (let i = 0; i < 8; i++) { // folds between the bundles: a dark crease with a wet highlight beside it
        const x0 = rand(0, s), pts = []; let px = x0; for (let y = -4; y <= s + 4; y += 8) { px += rand(-3, 3); pts.push([px, y]); }
        for (const [dx, col, lw] of [[0, 'rgba(12,0,0,0.6)', rand(2.5, 4.5)], [2.5, 'rgba(210,110,96,0.16)', 1.2]]) {
          x.strokeStyle = col; x.lineWidth = lw; wrap9(s, (ox, oy) => { x.beginPath(); pts.forEach(([a, b], k) => (k ? x.lineTo(a + dx + ox, b + oy) : x.moveTo(a + dx + ox, b + oy))); x.stroke(); });
        }
      }
      for (let i = 0; i < 10; i++) blot(x, s, rand(0, s), rand(0, s), rand(10, 30), '225,150,140', rand(0.07, 0.14)); // membrane, catching the light
      for (let i = 0; i < 5; i++) { const cx = rand(0, s), cy = rand(0, s); for (let k = 0; k < 6; k++) blot(x, s, cx + rand(-9, 9), cy + rand(-12, 12), rand(3, 7), '186,146,78', rand(0.3, 0.5)); } // fat, in clusters
      veins(x, s, 6, 2.2, '44,10,40', 0.75);
      for (let i = 0; i < 3; i++) { // gashes: a dark slit with raw red lips
        const cx = rand(20, s - 20), cy = rand(20, s - 20), a = rand(-0.5, 0.5) + PI / 2, l = rand(10, 22);
        x.save(); x.translate(cx, cy); x.rotate(a);
        x.fillStyle = 'rgba(190,40,30,0.5)'; x.beginPath(); x.ellipse(0, 0, l, rand(3, 5), 0, 0, PI * 2); x.fill();
        x.fillStyle = 'rgba(8,0,0,0.9)'; x.beginPath(); x.ellipse(0, 0, l * 0.85, rand(1, 2), 0, 0, PI * 2); x.fill();
        x.restore();
      }
      speck(x, s, 1200, 0.12, 0.35);
    }),
    wallVeins: () => SS.tex(256, 256, (x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); veins(x, s, 7, 2.6, '255,30,12', 1); }), // emissive: veins that glow and pulse
    muscle: () => SS.tex(128, 128, (x, s) => { // a flayed body: red muscle in strands, white tendon, yellow fat
      x.fillStyle = '#741410'; x.fillRect(0, 0, s, s);
      fibres(x, s, 140, ['rgba(160,40,32,0.5)', 'rgba(60,4,4,0.55)', 'rgba(200,90,80,0.25)'], 0.8, 2.2);
      for (let i = 0; i < 6; i++) { x.strokeStyle = `rgba(225,215,200,${rand(0.4, 0.7)})`; x.lineWidth = rand(1, 2.5); const px = rand(0, s); x.beginPath(); x.moveTo(px, rand(0, s)); x.lineTo(px + rand(-6, 6), rand(0, s)); x.stroke(); }
      for (let i = 0; i < 8; i++) blot(x, s, rand(0, s), rand(0, s), rand(4, 12), '210,180,110', rand(0.35, 0.6));
      for (let i = 0; i < 6; i++) blot(x, s, rand(0, s), rand(0, s), rand(5, 14), '40,0,0', 0.6);
    }),
    heart: () => SS.tex(256, 256, (x, s) => { // heart muscle: dark, wet, with fat in the grooves and purple vessels over it
      x.fillStyle = '#5a0c0c'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 50; i++) blot(x, s, rand(0, s), rand(0, s), rand(10, 36), pick(['120,24,20', '40,4,6', '90,10,16', '150,40,34']), rand(0.3, 0.6));
      fibres(x, s, 120, ['rgba(140,30,26,0.35)', 'rgba(30,2,4,0.4)'], 1, 2.5);
      for (let i = 0; i < 10; i++) blot(x, s, rand(0, s), rand(0, s), rand(8, 26), '200,160,90', rand(0.3, 0.55));
      veins(x, s, 7, 3, '50,10,50', 0.85);
    }),
    fall: () => SS.tex(128, 256, (x, w, h) => { // blood pouring down: long streaks, dark and bright
      x.fillStyle = '#5a0404'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) {
        const cx = rand(0, w), len = rand(30, 150), cy = rand(0, h), wd = rand(1.5, 6), col = pick(['150,14,8', '110,6,4', '190,30,20', '30,0,0', '70,2,2']), al = rand(0.4, 0.85);
        for (const oy of [-h, 0, h]) for (const ox of [-w, 0, w]) {
          const g = x.createLinearGradient(0, cy + oy - len / 2, 0, cy + oy + len / 2); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`);
          x.fillStyle = g; x.fillRect(cx + ox - wd / 2, cy + oy - len / 2, wd, len);
        }
      }
    }),
    wound: () => SS.tex(256, 1024, (x, w, h) => { // the sky is split open: a long ragged wound, its lips glowing, black inside
      x.clearRect(0, 0, w, h);
      const ph = [rand(0, 6), rand(0, 6), rand(0, 6)], n = (y) => 0.78 + 0.16 * Math.sin(y * 0.021 + ph[0]) + 0.09 * Math.sin(y * 0.057 + ph[1]) + 0.04 * Math.sin(y * 0.13 + ph[2]);
      const half = (y) => (4 + 34 * Math.pow(Math.sin((y / h) * PI), 0.8)) * n(y), drift = (y) => Math.sin(y * 0.006 + ph[1]) * 6 + Math.sin(y * 0.017 + 1) * 2.5;
      const layer = (grow, col, blur) => {
        x.filter = blur ? `blur(${blur}px)` : 'none'; x.fillStyle = col; x.beginPath();
        for (let y = 0; y <= h; y += 2) x.lineTo(w / 2 + drift(y) - half(y) * grow, y);
        for (let y = h; y >= 0; y -= 2) x.lineTo(w / 2 + drift(y) + half(y) * grow * (0.9 + 0.1 * Math.sin(y * 0.05)), y);
        x.closePath(); x.fill();
      };
      layer(2.6, 'rgba(80,0,0,0.3)', 10); layer(1.8, 'rgba(150,8,4,0.5)', 5); layer(1.2, 'rgba(225,40,16,0.9)', 2); layer(0.82, 'rgba(255,150,100,0.95)', 1); layer(0.48, 'rgba(30,0,0,0.94)', 1.5);
      x.filter = 'none';
      for (let i = 0; i < 18; i++) { // drips running down from its lips
        const y0 = rand(h * 0.2, h * 0.85), sd = Math.random() < 0.5 ? -1 : 1, x0 = w / 2 + drift(y0) + sd * half(y0) * rand(0.9, 1.2), len = rand(30, 160);
        const g = x.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, 'rgba(170,10,6,0.8)'); g.addColorStop(1, 'rgba(120,0,0,0)'); x.fillStyle = g; x.fillRect(x0 - 1.5, y0, 3, len);
      }
    }),
    vortex: () => SS.tex(256, 256, (x, s) => { // the gate down here: a slow spiral of blood around a black heart
      x.fillStyle = '#000'; x.fillRect(0, 0, s, s); const c = s / 2;
      for (let arm = 0; arm < 4; arm++) for (let t = 0; t < 1; t += 0.006) {
        const a = arm * (PI / 2) + t * 8, r = (0.05 + t * 0.42) * s, rr = 3 + t * 16;
        const g = x.createRadialGradient(c + Math.cos(a) * r, c + Math.sin(a) * r, 0, c + Math.cos(a) * r, c + Math.sin(a) * r, rr);
        g.addColorStop(0, `rgba(${t < 0.3 ? '255,120,90' : t < 0.6 ? '200,20,10' : '110,0,0'},${(1 - t) * 0.22 + 0.05})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.beginPath(); x.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, rr, 0, PI * 2); x.fill();
      }
      const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.14, 'rgba(0,0,0,0)'); g.addColorStop(0.82, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
    }),
  };

  // ======================= the set pieces =======================
  // K, from the Hellmouth builder: { root (merged at the end), sc, scan, skullM, boneM, stone, Z (zombie materials), mobile }
  SS.buildAbyss = function (game, K) {
    const { root, sc, scan, skullM, boneM, Z, mobile } = K;
    const H = SS.hellKit, box = H.box, taperTube = H.taperTube, skullG = H.skullG, boulderG = H.boulderG;
    const fx = game.fx, W = game.cols * S, D = game.rows * S, ups = [];
    const T = SS.goreTex;
    // materials
    const muscleT = T.muscle();
    const muscle = std(0xffffff, muscleT, 0.36, { emissive: 0x1a0000, emissiveIntensity: 0.4 });
    const muscleIn = std(0xffffff, muscleT, 0.4, { side: THREE.DoubleSide, emissive: 0x100000, emissiveIntensity: 0.4 }); // a cut-open body: the inside shows
    const wet = std(0x4a0303, null, 0.16, { plain: true, metalness: 0.1 });      // fresh blood, clots, the inside of things
    const dried = std(0x240303, null, 0.55, { plain: true });
    const gut = std(0x8a4a48, null, 0.22, { plain: true, emissive: 0x1a0404, emissiveIntensity: 0.5 });
    const organ = std(0x5a0a10, null, 0.25, { plain: true });
    const tooth = std(0xd2c6a6, null, 0.4, { plain: true });
    const eyeM = std(0xcfc8bc, null, 0.12, { plain: true });
    const iron = std(0x2c2826, null, 0.55, { metalness: 0.65 });
    const rust = std(0x3a2418, null, 0.8, { metalness: 0.35 });
    const wood = std(0x241810, null, 0.9);
    const fleshT = T.fleshWall(), wallVeinT = T.wallVeins();
    const flesh = std(0xffffff, fleshT, 0.42, { emissive: 0xa00a04, emissiveMap: wallVeinT, emissiveIntensity: 0.8 });
    const skins = Z.skins, bloodSkin = skins.map((m) => { const c = m.clone(); c.color.multiplyScalar(0.7).lerp(new THREE.Color(0x5a0a08), 0.35); return c; });

    // ---------- little geometry helpers ----------
    const bar = (parent, a, b, r, mat, seg = 6) => { // a rod from a to b
      const d = b.clone().sub(a), len = d.length(), m = new THREE.Mesh(G(`bar${r}_${seg}`, () => new THREE.CylinderGeometry(1, 1, 1, seg).translate(0, 0.5, 0)), mat);
      m.scale.set(r, len, r); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.castShadow = true; parent.add(m); return m;
    };
    const seg2 = (parent, from, dir, len, r0, r1, mat) => { // a tapered segment from a point along a direction; returns its end
      const d = dir.clone().normalize(), m = new THREE.Mesh(G(`sg${r0}_${r1}`, () => new THREE.CylinderGeometry(r1, r0, 1, 7).translate(0, 0.5, 0)), mat);
      m.scale.set(1, len, 1); m.position.copy(from); m.quaternion.setFromUnitVectors(UP, d); m.castShadow = true; parent.add(m);
      const j = new THREE.Mesh(G(`jt${r1}`, () => new THREE.SphereGeometry(r1, 7, 5)), mat); j.position.copy(from).addScaledVector(d, len); parent.add(j); // a rounded joint
      return from.clone().addScaledVector(d, len);
    };
    const hand = (parent, at, dir, mat, splay = 0.5) => { // a palm and four bony fingers
      const d = dir.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, d);
      const palm = new THREE.Mesh(G('palm', () => new THREE.BoxGeometry(0.075, 0.085, 0.026).translate(0, 0.042, 0)), mat); palm.position.copy(at); palm.quaternion.copy(q); parent.add(palm);
      for (let i = 0; i < 4; i++) {
        const f = new THREE.Mesh(G('fing', () => new THREE.CylinderGeometry(0.008, 0.01, 0.07, 5).translate(0, 0.035, 0)), mat);
        f.position.copy(at).add(new V3((i - 1.5) * 0.018, 0.084, 0).applyQuaternion(q)); f.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-0.3, splay), 0, (i - 1.5) * 0.12 * splay))); parent.add(f);
      }
    };
    const guts = (parent, from, down, len, side) => { // a loop of intestine spilling out and hanging
      const pts = [from.clone()]; let p = from.clone(); const s = side || V(rand(-1, 1), 0, rand(0.2, 1)).normalize();
      for (let i = 1; i <= 8; i++) { p = p.clone().addScaledVector(down, len / 8).addScaledVector(s, Math.sin(i * 1.6) * 0.06); pts.push(p); }
      parent.add(new THREE.Mesh(taperTube(pts, 0.026, 0.02, 16, 5), gut));
    };
    const drip = (parent, at, len) => { const m = new THREE.Mesh(G('drip', () => new THREE.CylinderGeometry(0.006, 0.012, 1, 4).translate(0, -0.5, 0)), wet); m.position.copy(at); m.scale.y = len; parent.add(m); };

    // ---------- a body: built round its chest, head along +y, face along +z; limbs go where the pose points them ----------
    // o.flay: skinned (muscle) or not; o.open: cut open throat to groin; o.arms / o.legs: [[upper dir, lower dir] left, right];
    // o.head: rotation of the head [x, z]; o.lose: parts torn off ('armL', 'armR', 'legL', 'legR', 'head'); o.down: where gravity pulls
    function corpse(o = {}) {
      const g = new THREE.Group(), fl = o.flay !== false, sk = fl ? muscle : pick(bloodSkin), top = fl ? muscle : pick(Z.tops), leg = fl ? muscle : pick(Z.legs || Z.tops);
      const lose = o.lose || [], down = o.down || V(0, -1, 0);
      const mesh = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m; };
      if (o.open) { // the front opened up: the shell with a gap, ribs across it, the organs behind, guts hanging out
        mesh(G('chestO', () => new THREE.CylinderGeometry(0.17, 0.15, 0.36, 12, 1, true, 0.5, PI * 2 - 1.0)), fl ? muscleIn : sk, 0, 0.04, 0, 1, 1, 0.8);
        mesh(G('bellyO', () => new THREE.CylinderGeometry(0.15, 0.14, 0.26, 12, 1, true, 0.6, PI * 2 - 1.2)), fl ? muscleIn : sk, 0, -0.27, 0, 1, 1, 0.78);
        mesh(G('cavity', () => new THREE.BoxGeometry(0.2, 0.56, 0.04)), wet, 0, -0.1, -0.03);
        for (const [y, s] of [[0.1, 1], [-0.02, 0.9]]) for (const sd of [-1, 1]) mesh(G('lung', () => new THREE.SphereGeometry(0.07, 8, 6)), organ, sd * 0.06, y, 0.02, s, 1.3, 0.8);
        for (let i = 0; i < 5; i++) for (const sd of [0, 1]) { // the ribs, sawn through at the breastbone, still crossing the opening
          const r = mesh(G('rib', () => new THREE.TorusGeometry(0.15, 0.011, 4, 8, PI * 0.36).rotateX(PI / 2)), boneM, 0, 0.17 - i * 0.055, 0, 1, 1, 0.8);
          r.rotation.y = sd ? -0.54 * PI : -0.1 * PI;
        }
        const n = 1 + (Math.random() * 2 | 0); for (let i = 0; i < n; i++) guts(g, V(rand(-0.05, 0.05), -0.3, 0.09), down, rand(0.35, 0.8));
      } else {
        mesh(G('chest', () => new THREE.CylinderGeometry(0.17, 0.15, 0.36, 10)), top, 0, 0.04, 0, 1, 1, 0.78);
        mesh(G('belly', () => new THREE.CylinderGeometry(0.15, 0.14, 0.26, 10)), fl ? muscle : top, 0, -0.27, 0, 1, 1, 0.75);
        if (fl) for (let i = 0; i < 4; i++) mesh(G('ribF', () => new THREE.TorusGeometry(0.15, 0.008, 3, 8, PI * 0.9).rotateX(PI / 2)), boneM, 0, 0.16 - i * 0.05, 0, 1.1, 1, 0.86).rotation.y = -0.05 * PI; // ribs showing under the muscle
      }
      mesh(G('pelvis', () => new THREE.SphereGeometry(0.15, 10, 7)), leg, 0, -0.42, 0, 1, 0.62, 0.78);
      mesh(G('neck', () => new THREE.CylinderGeometry(0.05, 0.055, 0.12, 7)), sk, 0, 0.27, 0);
      if (!lose.includes('head')) {
        const hd = new THREE.Group(); hd.position.set(0, 0.33, 0); hd.rotation.set((o.head && o.head[0]) || 0, 0, (o.head && o.head[1]) || 0); g.add(hd);
        if (fl && Math.random() < 0.35) { const s = new THREE.Mesh(skullG(), skullM); s.position.set(0, 0.06, 0.01); s.scale.setScalar(1.25); hd.add(s); } // stripped to the skull
        else {
          const h = new THREE.Mesh(G('head', () => new THREE.SphereGeometry(0.1, 12, 9)), fl ? muscle : sk); h.position.set(0, 0.07, 0); h.scale.set(0.92, 1.1, 1); h.castShadow = true; hd.add(h);
          const jaw = new THREE.Mesh(G('jaw', () => new THREE.SphereGeometry(0.075, 10, 6, 0, PI * 2, PI * 0.5, PI * 0.5)), fl ? muscle : sk); jaw.position.set(0, 0.02, 0.025); jaw.rotation.x = rand(0.3, 0.7); hd.add(jaw); // hanging open
          const mouth = new THREE.Mesh(G('mouth', () => new THREE.BoxGeometry(0.06, 0.035, 0.02)), wet); mouth.position.set(0, 0.0, 0.088); hd.add(mouth);
          const teeth = new THREE.Mesh(G('teeth', () => new THREE.BoxGeometry(0.056, 0.014, 0.012)), tooth); teeth.position.set(0, 0.018, 0.094); hd.add(teeth); // no lips left
          if (fl) for (const sd of [-1, 1]) { const e = new THREE.Mesh(G('eye', () => new THREE.SphereGeometry(0.021, 8, 6)), eyeM); e.position.set(sd * 0.036, 0.085, 0.078); hd.add(e); } // no lids either
          else for (const sd of [-1, 1]) { const e = new THREE.Mesh(G('sock', () => new THREE.SphereGeometry(0.02, 6, 5)), wet); e.position.set(sd * 0.036, 0.085, 0.082); hd.add(e); }
        }
      } else { mesh(G('stump', () => new THREE.CylinderGeometry(0.05, 0.05, 0.02, 7)), wet, 0, 0.335, 0); drip(g, V(0, 0.34, 0), rand(0.1, 0.3)); }
      const arms = o.arms || [[V(-0.3, -1, 0.1), V(-0.1, -1, 0.2)], [V(0.3, -1, 0.1), V(0.1, -1, 0.2)]];
      arms.forEach(([u, l], i) => {
        const sd = i ? 1 : -1; if (lose.includes(i ? 'armR' : 'armL')) { mesh(G('stumpA', () => new THREE.SphereGeometry(0.05, 7, 5)), wet, sd * 0.21, 0.16, 0); return; }
        let p = V(sd * 0.21, 0.16, 0); p = seg2(g, p, u, 0.29, 0.047, 0.04, sk); p = seg2(g, p, l, 0.26, 0.04, 0.032, sk); hand(g, p, l, sk, 0.6);
      });
      const legs = o.legs || [[V(-0.08, -1, 0.05), V(0, -1, -0.05)], [V(0.08, -1, 0.05), V(0, -1, -0.05)]];
      let feet = -1.3;
      legs.forEach(([u, l], i) => {
        const sd = i ? 1 : -1; if (lose.includes(i ? 'legR' : 'legL')) { mesh(G('stumpL', () => new THREE.SphereGeometry(0.065, 7, 5)), wet, sd * 0.09, -0.5, 0); drip(g, V(sd * 0.09, -0.55, 0), 0.2); return; }
        let p = V(sd * 0.09, -0.45, 0); p = seg2(g, p, u, 0.42, 0.068, 0.05, fl ? muscle : leg); p = seg2(g, p, l, 0.4, 0.05, 0.038, fl ? muscle : leg);
        const ft = new THREE.Mesh(G('foot', () => new THREE.BoxGeometry(0.08, 0.06, 0.22).translate(0, 0, 0.06)), sk); ft.position.copy(p); ft.quaternion.setFromUnitVectors(UP, l.clone().normalize()); ft.rotateX(-PI / 2); g.add(ft);
        feet = p.y;
      });
      return { g, feet };
    }
    const meat = (x, z, n = 4) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(pick(fx.chunkGeo), Math.random() < 0.3 ? fx.bone : fx.meat); m.position.set(x + rand(-0.7, 0.7), 0.03, z + rand(-0.7, 0.7)); m.rotation.set(rand(0, 6), rand(0, 6), 0); m.scale.setScalar(rand(0.8, 1.6)); root.add(m); } };
    const pool = (x, z, s = rand(1.2, 2)) => fx.decal(Math.random() < 0.7 ? 'pool' : 'splat1', V(x, 0, z), UP, s, undefined, rand(0, 6), true);
    const hook = (parent, x, y, z) => { // a butcher's hook: a ring at the top, a curve and a point
      const h = new THREE.Mesh(G('hook', () => new THREE.TorusGeometry(0.06, 0.011, 5, 12, PI * 1.3).rotateZ(-PI * 0.65)), iron); h.position.set(x, y - 0.06, z); parent.add(h);
      const t = new THREE.Mesh(G('hookTip', () => new THREE.ConeGeometry(0.011, 0.05, 5)), iron); t.position.set(x + 0.05, y - 0.07, z); parent.add(t);
    };

    // ---------- hook racks: the damned hung up like meat ----------
    function rack(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = (Math.random() < 0.5 ? 0 : PI / 2) + rand(-0.1, 0.1); root.add(g);
      for (const s of [-1, 1]) { box(g, 0.13, 2.95, 0.13, rust, s * 0.9, 1.475, 0); box(g, 0.4, 0.05, 0.4, rust, s * 0.9, 0.025, 0); }
      box(g, 2.0, 0.12, 0.12, rust, 0, 2.92, 0);
      const n = Math.random() < 0.45 ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const hx = n === 2 ? (i ? 0.42 : -0.42) : (i - 1) * 0.6, drop = rand(0.12, 0.36), hy = 2.86 - drop;
        bar(g, V(hx, 2.86, 0), V(hx, hy, 0), 0.012, iron, 4); hook(g, hx, hy, 0);
        const inv = Math.random() < 0.6, b = corpse({ flay: Math.random() < 0.85, open: Math.random() < 0.7, down: inv ? V(0, 1, 0) : V(0, -1, 0),
          lose: Math.random() < 0.3 ? [pick(['armL', 'armR', 'legL', 'head'])] : [],
          arms: inv ? [[V(-0.25, 1, 0.15), V(-0.1, 1, 0.1)], [V(0.25, 1, 0.15), V(0.1, 1, 0.1)]] : undefined,
          legs: inv ? [[V(0.02, -1, 0), V(0.02, -1, 0)], [V(-0.02, -1, 0), V(-0.02, -1, 0)]] : [[V(-0.06, -1, 0.15), V(0, -1, -0.1)], [V(0.06, -1, 0.1), V(0, -1, -0.05)]],
          head: inv ? [rand(-0.3, 0.3), rand(-0.3, 0.3)] : [rand(0.5, 0.9), rand(-0.4, 0.4)] });
        if (inv) { b.g.rotation.set(0, rand(-0.5, 0.5), PI); b.g.position.set(hx, hy - 0.08 + b.feet, 0); } // hung by the ankles
        else { b.g.rotation.set(rand(0.05, 0.2), rand(-0.6, 0.6), rand(-0.08, 0.08)); b.g.position.set(hx, hy - 0.2, -0.13); } // the hook through the back
        g.add(b.g);
        const wx = x + Math.cos(g.rotation.y) * hx, wz = z - Math.sin(g.rotation.y) * hx; pool(wx, wz, rand(0.9, 1.5));
        drip(g, V(hx + rand(-0.04, 0.04), inv ? hy - 1.75 : hy - 1.6, rand(-0.05, 0.05)), rand(0.2, 0.5));
      }
      meat(x, z, 3);
      drips.push(x, z);
    }

    // ---------- breaking wheels: a cart wheel on a pole, and someone woven through its spokes ----------
    function wheel(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
      const post = new THREE.Mesh(G('wPost', () => new THREE.CylinderGeometry(0.08, 0.12, 2.75, 8).translate(0, 1.375, 0)), wood); post.castShadow = true; g.add(post);
      const y = 2.78;
      const rim = new THREE.Mesh(G('wRim', () => new THREE.TorusGeometry(0.8, 0.045, 6, 26).rotateX(PI / 2)), wood); rim.position.y = y; g.add(rim);
      const tire = new THREE.Mesh(G('wTire', () => new THREE.TorusGeometry(0.82, 0.02, 4, 26).rotateX(PI / 2)), iron); tire.position.y = y; g.add(tire);
      const hub = new THREE.Mesh(G('wHub', () => new THREE.CylinderGeometry(0.11, 0.11, 0.2, 10)), wood); hub.position.y = y; g.add(hub);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; bar(g, V(Math.cos(a) * 0.1, y, Math.sin(a) * 0.1), V(Math.cos(a) * 0.78, y, Math.sin(a) * 0.78), 0.022, wood, 5); }
      // lying on its back across the wheel, bent over the rim, limbs broken through the spokes
      const b = corpse({ flay: Math.random() < 0.4, open: Math.random() < 0.5, down: V(0, 0, -1),
        arms: [[V(-0.9, 0.1, -0.5), V(-0.2, 0.3, -1)], [V(0.9, -0.1, -0.5), V(0.3, -0.2, -1)]],
        legs: [[V(-0.2, -1, 0), V(-0.1, -0.15, -1)], [V(0.25, -1, 0.05), V(0.3, 0.2, -1)]],
        head: [-1.1, rand(-0.3, 0.3)] });
      b.g.rotation.x = -PI / 2; b.g.position.set(0, y + 0.16, 0.12); g.add(b.g);
      for (let i = 0; i < 4; i++) { const a = rand(0, 6.28), r = rand(0.1, 0.13); const st = new THREE.Mesh(G('wSt', () => new THREE.BoxGeometry(0.03, 1, 0.012).translate(0, -0.5, 0)), dried); st.position.set(Math.cos(a) * r, y - 0.1, Math.sin(a) * r); st.scale.y = rand(0.8, 2.4); st.rotation.y = -a; g.add(st); } // blood down the pole
      pool(x, z, 1.4); meat(x, z, 3);
      drips.push(x, z);
    }

    // ---------- chained between two posts, arms and legs pulled wide ----------
    function chained(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(G('cPost', () => new THREE.CylinderGeometry(0.09, 0.12, 2.8, 8).translate(0, 1.4, 0)), wood); p.position.x = s * 1.0; p.castShadow = true; g.add(p); box(g, 0.3, 0.06, 0.3, iron, s * 1.0, 2.82, 0); }
      const b = corpse({ flay: Math.random() < 0.6, open: Math.random() < 0.6,
        arms: [[V(-1, 0.6, 0), V(-1, 0.75, 0)], [V(1, 0.6, 0), V(1, 0.75, 0)]], legs: [[V(-0.45, -1, 0), V(-0.4, -1, 0)], [V(0.45, -1, 0), V(0.4, -1, 0)]],
        head: [rand(0.6, 0.9), rand(-0.3, 0.3)] });
      const cy = 1.55; b.g.position.set(0, cy, 0); g.add(b.g);
      for (const s of [-1, 1]) {
        bar(g, V(s * 0.62, cy + 0.6, 0), V(s * 0.98, 2.62, 0), 0.012, iron, 4); // wrists to the tops of the posts
        bar(g, V(s * 0.38, cy - 1.2, 0), V(s * 0.98, 0.45, 0), 0.012, iron, 4); // ankles to the bottoms
      }
      drip(g, V(0, cy - 0.5, 0.08), 0.6); pool(x, z, 1.5); meat(x, z, 2);
      drips.push(x, z);
    }

    // ---------- corpse heaps: the dead piled up in a shallow pit ----------
    const flies = [];
    function heap(x, z) {
      const mound = new THREE.Mesh(boulderG(), std(0x2a0e0a, null, 0.6)); mound.position.set(x, -0.2, z); mound.scale.set(1.0, 0.72, 1.0); mound.rotation.y = rand(0, 6); root.add(mound);
      // lay a body down: feet at (px, py, pz), lying along `dir` tipped up by `up`, turned over on its long axis by `spin`
      const lay = (b, px, py, pz, dir, up, spin) => {
        const q = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(dir.x, dir.z)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), PI / 2 - up)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
        b.g.quaternion.copy(q); b.g.position.set(px, py, pz).addScaledVector(V(0, 1, 0).applyQuaternion(q), -b.feet); root.add(b.g);
      };
      const limp = () => ({ // arms and legs fallen however they fell
        arms: [-1, 1].map((sd) => [V(sd * rand(0.15, 0.9), rand(-1, -0.2), rand(-0.3, 0.6)), V(sd * rand(0, 0.5), rand(-1, 0), rand(-0.2, 0.8))]),
        legs: [-1, 1].map((sd) => [V(sd * rand(0.02, 0.3), -1, rand(-0.2, 0.4)), V(sd * rand(0, 0.15), -1, rand(-0.5, 0.1))]),
        head: [rand(-0.5, 0.6), rand(-0.6, 0.6)],
      });
      const dead = () => corpse(Object.assign({ flay: Math.random() < 0.3, open: Math.random() < 0.45, lose: Math.random() < 0.35 ? [pick(['armL', 'armR', 'legL', 'legR', 'head'])] : [] }, limp()));
      const n = mobile ? 3 : 4, a0 = rand(0, 6.28);
      for (let i = 0; i < n; i++) { // round the sides, heads up the slope
        const a = a0 + (i / n) * PI * 2 + rand(-0.25, 0.25), r = rand(1.45, 1.65);
        lay(dead(), x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, V(-Math.cos(a), 0, -Math.sin(a)), rand(0.18, 0.32), rand(0, 6.28));
      }
      for (let i = 0; i < (mobile ? 0 : 1); i++) { // thrown across the top
        const a = a0 + rand(0, 6.28), r = 0.75;
        lay(dead(), x + Math.cos(a) * r, 0.5, z + Math.sin(a) * r, V(-Math.cos(a), 0, -Math.sin(a)), rand(-0.15, 0.05), rand(0, 6.28));
      }
      for (let i = 0; i < (mobile ? 1 : 2); i++) { const b = corpse({ flay: true, open: true, lose: ['head', pick(['armL', 'armR']), pick(['legL', 'legR'])] }); b.g.scale.setScalar(0.9); b.g.rotation.order = 'YXZ'; b.g.rotation.set(PI / 2 + rand(-0.3, 0.1), rand(0, 6.28), rand(-0.4, 0.4)); b.g.position.set(x + rand(-0.4, 0.4), 0.66, z + rand(-0.4, 0.4)); root.add(b.g); }
      for (let i = 0; i < 3; i++) guts(root, V(x + rand(-0.5, 0.5), 0.6, z + rand(-0.5, 0.5)), V(rand(-1, 1), -0.45, rand(-1, 1)).normalize(), rand(0.6, 1.1));
      pool(x, z, 2.6); meat(x, z, 10);
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(pick(fx.chunkGeo), Math.random() < 0.35 ? fx.bone : fx.meat), a = rand(0, 6.28), r = rand(0, 0.8); m.position.set(x + Math.cos(a) * r, 0.42 - r * 0.3, z + Math.sin(a) * r); m.scale.setScalar(rand(1.5, 3)); m.rotation.set(rand(0, 6), rand(0, 6), 0); root.add(m); } // and what is left of others, on top
      // flies over it
      const N = mobile ? 14 : 28, P = new Float32Array(N * 3), ph = [];
      for (let i = 0; i < N; i++) ph.push([rand(0, 6.28), rand(0.6, 1.6), rand(0.3, 1.1), rand(0.4, 1.2)]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x050302, size: 0.035 })); pts.frustumCulled = false; sc.add(pts);
      flies.push({ x, z, P, ph, geo, buzzT: rand(0, 3) });
    }

    // ---------- the cauldron: boiling blood, and what is cooking in it ----------
    const cauldrons = [];
    function cauldron(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
      const prof = [[0.02, 0.34], [0.36, 0.36], [0.6, 0.46], [0.74, 0.66], [0.76, 0.86], [0.72, 1.02], [0.79, 1.05], [0.78, 1.1], [0.68, 1.08], [0.64, 0.94]].map(([r, y]) => new THREE.Vector2(r, y));
      const pot = new THREE.Mesh(G('pot', () => new THREE.LatheGeometry(prof, 22)), std(0x1e1a18, null, 0.5, { metalness: 0.6, side: THREE.DoubleSide })); pot.castShadow = true; g.add(pot);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; bar(g, V(Math.cos(a) * 0.45, 0.42, Math.sin(a) * 0.45), V(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6), 0.05, iron, 6); }
      for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, s = new THREE.Mesh(boulderG(), std(0x1a1210, null, 0.9)); s.position.set(Math.cos(a) * 0.95, 0.06, Math.sin(a) * 0.95); s.scale.set(0.2, 0.14, 0.18); s.rotation.y = rand(0, 6); g.add(s); } // the fire pit
      const coals = new THREE.Mesh(G('coals', () => new THREE.CircleGeometry(0.62, 16).rotateX(-PI / 2)), std(0x1a0604, null, 0.9, { emissive: 0xff4a10, emissiveIntensity: 1.3, plain: true })); coals.position.y = 0.04; g.add(coals);
      const surf = new THREE.Mesh(G('pSurf', () => new THREE.CircleGeometry(0.66, 20).rotateX(-PI / 2)), riverMat); surf.position.y = 0.96; g.add(surf);
      // an arm reaching up out of it, a leg, a ribcage just breaking the surface
      let p = V(rand(-0.2, 0.2), 0.9, rand(-0.2, 0.2)); p = seg2(g, p, V(0.25, 1, 0.1), 0.3, 0.04, 0.034, muscle); p = seg2(g, p, V(0.1, 1, -0.2), 0.24, 0.034, 0.03, muscle); hand(g, p, V(0.1, 1, -0.2), muscle, 0.9);
      p = V(-0.3, 0.92, 0.15); p = seg2(g, p, V(-0.5, 1, 0.2), 0.36, 0.05, 0.04, muscle); const ft = new THREE.Mesh(G('foot', () => new THREE.BoxGeometry(0.08, 0.06, 0.22).translate(0, 0, 0.06)), muscle); ft.position.copy(p); g.add(ft);
      for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(G('rib', () => new THREE.TorusGeometry(0.15, 0.011, 4, 8, PI * 0.4).rotateX(PI / 2)), boneM); r.position.set(0.25, 0.95, -0.2 + i * 0.06); r.rotation.set(0, PI / 2, PI / 2); g.add(r); }
      // what moves: flames under it, bubbles, a skull bobbing, steam
      const fire = new THREE.MeshBasicMaterial({ map: flameT, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const fl = []; for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(G('cflame', () => new THREE.PlaneGeometry(0.5, 0.5).translate(0, 0.25, 0)), fire); f.position.set(x + rand(-0.25, 0.25), 0.04, z + rand(-0.25, 0.25)); f.rotation.y = (i / 4) * PI; sc.add(f); fl.push(f); }
      const bub = []; for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(G('bub', () => new THREE.SphereGeometry(0.05, 8, 6, 0, PI * 2, 0, PI / 2)), wet); b.position.set(x, 0.96, z); sc.add(b); bub.push({ m: b, t: rand(0, 1), sp: rand(0.8, 1.6) }); }
      const sk = new THREE.Mesh(skullG(), skullM); sk.scale.setScalar(1.3); sk.position.set(x, 0.94, z); sc.add(sk);
      const steam = []; for (let i = 0; i < (mobile ? 2 : 4); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, opacity: 0 })); sc.add(s); steam.push({ s, t: rand(0, 1) }); }
      const L = cauldrons.length < 2 ? new THREE.PointLight(0xff5a1a, 1.4, 7, 1.8) : null; if (L) { L.position.set(x, 0.7, z); sc.add(L); }
      cauldrons.push({ x, z, fl, bub, sk, steam, L, a: rand(0, 6), bubT: 0 });
      pool(x + rand(-0.6, 0.6), z + rand(-0.6, 0.6), 1.2);
    }

    // ---------- flesh pillars: columns grown out of fused bodies ----------
    function pillar(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); root.add(g);
      const h = rand(4.6, 5.6), pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(V(Math.sin(t * 5 + 1) * 0.12, t * h, Math.cos(t * 4) * 0.12)); }
      g.add(new THREE.Mesh(taperTube(pts, 0.56, 0.3, 40, 14), flesh));
      for (let i = 0; i < 12; i++) { const t = rand(0.05, 0.95), a = rand(0, 6.28), r = 0.5 - t * 0.2, lump = new THREE.Mesh(G('lump', () => new THREE.SphereGeometry(1, 10, 8)), Math.random() < 0.5 ? flesh : muscle); lump.position.set(Math.cos(a) * r * 0.8, t * h, Math.sin(a) * r * 0.8); lump.scale.set(rand(0.18, 0.3), rand(0.2, 0.36), rand(0.18, 0.3)); g.add(lump); }
      for (let i = 0; i < 3; i++) { // faces grown into it, mouths open
        const t = 0.25 + i * 0.22, a = (i / 3) * PI * 2 + rand(-0.4, 0.4), r = 0.47 - t * 0.17, sk = new THREE.Mesh(skullG(), skullM);
        sk.position.set(Math.cos(a) * r, t * h, Math.sin(a) * r); sk.rotation.y = PI / 2 - a; sk.scale.setScalar(rand(2.0, 2.6)); g.add(sk);
      }
      for (let i = 0; i < 4; i++) { // arms reaching out of it
        const t = rand(0.2, 0.7), a = rand(0, 6.28), r = 0.45 - t * 0.15, dir = V(Math.cos(a), rand(-0.2, 0.5), Math.sin(a));
        let p = V(Math.cos(a) * r, t * h, Math.sin(a) * r); p = seg2(g, p, dir, 0.3, 0.045, 0.04, muscle); const d2 = dir.clone().add(V(0, rand(-0.6, 0.4), 0)); p = seg2(g, p, d2, 0.26, 0.04, 0.032, muscle); hand(g, p, d2, muscle, 0.9);
      }
      for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + rand(-0.2, 0.2), c = [V(0, h - 0.2, 0), V(Math.cos(a) * 0.4, h + 0.5, Math.sin(a) * 0.4), V(Math.cos(a) * 0.75, h + 0.7, Math.sin(a) * 0.75), V(Math.cos(a) * 0.95, h + 0.45, Math.sin(a) * 0.95)]; g.add(new THREE.Mesh(taperTube(c, 0.05, 0.015, 10, 5), boneM)); } // a crown of ribs
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + rand(-0.3, 0.3), len = rand(0.9, 1.6), c = [V(Math.cos(a) * 0.4, 0.25, Math.sin(a) * 0.4), V(Math.cos(a) * (0.4 + len * 0.5), 0.12, Math.sin(a) * (0.4 + len * 0.5)), V(Math.cos(a + 0.3) * (0.4 + len), 0.03, Math.sin(a + 0.3) * (0.4 + len))]; g.add(new THREE.Mesh(taperTube(c, 0.13, 0.03, 12, 7), flesh)); } // roots in the ground
      pool(x, z, 1.8);
    }

    // ---------- spike traps: iron grates that punch a bed of spikes up through whoever stands on them ----------
    const traps = [];
    function trap(x, z, i) {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      const grate = std(0x1c1816, null, 0.6, { metalness: 0.6 });
      for (const s of [-1, 1]) { box(g, 1.7, 0.05, 0.1, grate, 0, 0.025, s * 0.8); box(g, 0.1, 0.05, 1.7, grate, s * 0.8, 0.025, 0); }
      for (let k = -2; k <= 2; k++) { box(g, 1.6, 0.03, 0.035, grate, 0, 0.02, k * 0.3); box(g, 0.035, 0.03, 1.6, grate, k * 0.3, 0.02, 0); }
      const pit = new THREE.Mesh(G('pit', () => new THREE.PlaneGeometry(1.6, 1.6).rotateX(-PI / 2)), std(0x050101, null, 1, { plain: true, emissive: 0x5a0000, emissiveIntensity: 0 })); pit.position.y = 0.006; g.add(pit);
      fx.decal(pick(['pool', 'splat0', 'splat2']), V(x + rand(-0.4, 0.4), 0, z + rand(-0.4, 0.4)), UP, rand(1.2, 1.8), undefined, rand(0, 6), true);
      // the spikes: one mesh, kept below the floor until it fires
      const sg = G('spikes', () => {
        const parts = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = new THREE.ConeGeometry(0.07, 1.45, 6, 4); c.translate(a * 0.45 + (b ? 0.07 : 0), 0.725, b * 0.45 + (a ? -0.07 : 0)); parts.push(c.index ? c.toNonIndexed() : c); }
        const pos = [], nor = [], col = []; for (const p of parts) { pos.push(...p.attributes.position.array); nor.push(...p.attributes.normal.array); }
        for (let i = 1; i < pos.length; i += 3) { const k = Math.min(1, Math.max(0, (pos[i] / 1.45 - 0.5) / 0.3)); col.push(0.24 + (0.32 - 0.24) * k, 0.21 - 0.2 * k, 0.19 - 0.18 * k); } // iron, then blood up the points
        const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.computeBoundingSphere(); return out;
      });
      const sp = new THREE.Mesh(sg, spikeM); sp.position.set(x, -1.5, z); sp.visible = false; sp.castShadow = true; sp.userData.noCollide = true; sc.add(sp); // (they come and go: never a wall)
      traps.push({ x, z, sp, pit: pit.material, per: 7.5 + (i % 4) * 0.9, off: (i * 2.9) % 9, st: -1, hit: new Set(), hitT: 0 });
    }

    // ---------- the heart: the size of a house, hung from arteries that go up into the dark ----------
    let heartObj = null;
    const heartGeo = () => G('heart', () => {
      const g = new THREE.SphereGeometry(1, 48, 36), P = g.attributes.position, v = new V3();
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); let { x, y, z } = v;
        y *= 1.18; if (y < 0) { const k = 1 + y * 0.5; x *= k; z *= k; x += y * y * 0.2; } else { x *= 1 + y * 0.1; }       // a blunt top and an apex pulled down and over
        const a = Math.atan2(z, x), groove = Math.exp(-Math.pow(Math.sin(a - 0.6 - y * 0.5), 2) / 0.015) * 0.07;            // the groove between the chambers
        const n = 1 + 0.045 * Math.sin(x * 3 + y * 2.2) * Math.cos(z * 4 - y) + 0.02 * Math.sin(y * 9 + x * 5) - groove;
        P.setXYZ(i, x * n, y * n, z * n);
      }
      g.computeVertexNormals(); return g;
    });
    function heart(cx, cz) {
      const g = new THREE.Group(); g.position.set(cx, 0, cz); sc.add(g);
      const hm = std(0xffffff, T.heart(), 0.24, { emissive: 0xff1208, emissiveMap: T.veins(), emissiveIntensity: 0.6 });
      const mound = new THREE.Mesh(boulderG(), flesh); mound.position.set(cx, -0.35, cz); mound.scale.set(2.2, 0.85, 2.2); root.add(mound);
      for (let i = 0; i < (mobile ? 3 : 6); i++) { // the dead half sunk in the mound, plugged into it
        const a = (i / 6) * PI * 2 + rand(-0.2, 0.2), b = corpse({ flay: Math.random() < 0.7, open: true, head: [rand(-0.6, 0.6), rand(-0.5, 0.5)] });
        b.g.position.set(cx + Math.cos(a) * 1.75, 0.45, cz + Math.sin(a) * 1.75); b.g.rotation.set(rand(-0.6, -0.2), -a + PI / 2, rand(-0.3, 0.3)); root.add(b.g);
        root.add(new THREE.Mesh(taperTube([V(cx + Math.cos(a) * 1.6, 0.6, cz + Math.sin(a) * 1.6), V(cx + Math.cos(a) * 1.2, 1.6, cz + Math.sin(a) * 1.2), V(cx + Math.cos(a) * 0.6, 2.2, cz + Math.sin(a) * 0.6)], 0.07, 0.11, 14, 6), organ));
      }
      const body = new THREE.Mesh(heartGeo(), hm); body.position.y = 2.55; body.rotation.set(0.2, rand(0, 6.28), -0.3); body.castShadow = true; g.add(body);
      const art = std(0x6a1018, null, 0.3, { plain: true, emissive: 0x2a0000, emissiveIntensity: 0.5 }), vein2 = std(0x3a0a2a, null, 0.35, { plain: true });
      const ves = new THREE.Group(), arch = [V(0.1, 3.8, 0.2), V(0.2, 5.0, 0.4), V(-0.4, 5.9, 0.1), V(-1.1, 5.6, -0.3)]; // (built apart, then merged into a couple of meshes)
      ves.add(new THREE.Mesh(taperTube(arch, 0.42, 0.34, 24, 12), art)); // the aorta arching over
      for (let i = 0; i < 3; i++) ves.add(new THREE.Mesh(taperTube([V(-0.2 - i * 0.3, 5.7, 0.1 - i * 0.12), V(-0.4 - i * 0.7, 9 + i * 2, rand(-1, 1)), V(rand(-3, 3), 18 + i * 4, rand(-3, 3)), V(rand(-6, 6), 34, rand(-6, 6))], 0.2, 0.32, 20, 8), art)); // up into the dark
      for (let i = 0; i < 2; i++) ves.add(new THREE.Mesh(taperTube([V(0.6 + i * 0.3, 4.2, -0.5), V(1.2 + i, 6, -1), V(3 + i * 2, 12, -4), V(5, 30, -8 + i * 6)], 0.3, 0.38, 20, 8), vein2));
      for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + rand(-0.4, 0.4), c = Math.cos(a), sn = Math.sin(a); ves.add(new THREE.Mesh(taperTube([V(c * 0.8, 1.55, sn * 0.8), V(c * 1.35, 1.2, sn * 1.35), V(c * 1.7, 0.72, sn * 1.7), V(c * 1.95, 0.3, sn * 1.95), V(c * 2.1, 0.0, sn * 2.1)], 0.2, 0.12, 16, 8), i % 2 ? vein2 : art)); } // and thick cords down into the mound
      ves.children.forEach((m) => (m.castShadow = true)); SS.mergeStatic(ves, g);
      const surf = new THREE.Group();
      for (let i = 0; i < 9; i++) { // vessels over its surface
        const a = rand(0, 6.28), pts = []; for (let k = 0; k < 6; k++) { const t = k / 5, aa = a + t * rand(0.6, 1.4), y = 1.3 - t * 2.0, r = 1.06 * (y < 0 ? 1 + y * 0.42 : 1.05); pts.push(V(Math.cos(aa) * r, y * 1.18, Math.sin(aa) * r)); }
        surf.add(new THREE.Mesh(taperTube(pts, 0.05, 0.02, 16, 5), i % 3 ? vein2 : art));
      }
      SS.mergeStatic(surf, body); // (children of the body, so they beat with it)
      const L = new THREE.PointLight(0xff1a0a, 0, 18, 1.7); L.position.set(0, 2.6, 0); g.add(L);
      body.scale.setScalar(1.75);
      heartObj = { x: cx, z: cz, body, mat: hm, L, last: -1 };
      fx.decal('pool', V(cx, 0, cz), UP, 6, undefined, rand(0, 6), true);
    }

    // ---------- shared things the pieces use ----------
    const riverMat = K.riverMat;
    const flameT = SS.tex(64, 64, (x, s) => { x.clearRect(0, 0, s, s); for (let i = 0; i < 30; i++) { const cx = rand(8, s - 8), cy = rand(s * 0.3, s), r = rand(5, 12); const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,170,60,0.9)'); g.addColorStop(1, 'rgba(255,60,10,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, PI * 2); x.fill(); } });
    const smokeT = SS.tex(32, 32, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(70,30,28,1)'); g.addColorStop(1, 'rgba(70,30,28,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
    const spikeM = std(0xffffff, null, 0.35, { metalness: 0.6, vertexColors: true });
    const drips = []; // where blood drips from something hanging (x, z pairs)

    for (const t of scan('M')) rack(t.c * S, t.r * S);
    for (const t of scan('W')) wheel(t.c * S, t.r * S);
    for (const t of scan('N')) chained(t.c * S, t.r * S);
    for (const t of scan('E')) heap(t.c * S, t.r * S);
    for (const t of scan('U')) cauldron(t.c * S, t.r * S);
    for (const t of scan('Z')) pillar(t.c * S, t.r * S);
    scan('X').forEach((t, i) => trap(t.c * S, t.r * S, i));
    { const ys = scan('Y'); if (ys.length) { const c = ys.reduce((a, t) => a + t.c, 0) / ys.length, r = ys.reduce((a, t) => a + t.r, 0) / ys.length; heart(c * S, r * S); } }

    // ---------- chains hanging out of the dark, some with something still on the hook ----------
    const hung = [];
    for (let i = 0; i < (mobile ? 12 : 26); i++) {
      const x = rand(-2, W), z = rand(-2, D), y0 = rand(6, 11);
      bar(root, V(x, y0, z), V(x + rand(-0.5, 0.5), 60, z + rand(-0.5, 0.5)), 0.025, iron, 4);
      if (Math.random() < 0.4) { // (built round the hook and merged, so it sways from the hook)
        const g = new THREE.Group(); hook(g, 0, 0, 0);
        const b = corpse({ flay: true, open: Math.random() < 0.6, down: V(0, 1, 0), arms: [[V(-0.2, 1, 0.1), V(-0.1, 1, 0)], [V(0.2, 1, 0.1), V(0.1, 1, 0)]], legs: [[V(0.02, -1, 0), V(0.02, -1, 0)], [V(-0.02, -1, 0), V(-0.02, -1, 0)]] });
        b.g.rotation.set(0, rand(0, 6), PI); b.g.position.set(0, -0.08 + b.feet, 0); g.add(b.g);
        const m = new THREE.Group(); SS.mergeStatic(g, m); m.children.forEach((c) => (c.castShadow = false)); m.position.set(x, y0, z); m.userData.noCollide = true; sc.add(m);
        hung.push({ m, ph: rand(0, 6), sp: rand(0.25, 0.5) });
      }
    }

    // ---------- the river: the dead drifting down it, and hands reaching up out of it ----------
    const river = scan('w'), floaters = [], hands = [];
    if (river.length) {
      const rows = [...new Set(river.map((t) => t.r))].filter((r) => river.filter((t) => t.r === r).length > game.cols / 2), x0 = Math.min(...river.map((t) => t.c)) * S - 1, x1 = Math.max(...river.map((t) => t.c)) * S + 1;
      for (let i = 0; i < (mobile ? 4 : 8); i++) {
        const b = corpse({ flay: Math.random() < 0.5, open: Math.random() < 0.4, lose: Math.random() < 0.4 ? [pick(['armL', 'legR', 'head'])] : [] });
        const g = new THREE.Group(); b.g.rotation.set(Math.random() < 0.5 ? -PI / 2 : PI / 2, 0, 0); g.add(b.g);
        const m = new THREE.Group(); SS.mergeStatic(g, m); m.children.forEach((c) => (c.castShadow = false)); m.rotation.y = rand(0, 6.28); sc.add(m); m.userData.noCollide = true;
        const r = pick(rows); floaters.push({ m, x: rand(x0, x1), y: 0, z: r * S + rand(-0.5, 0.5), sp: rand(0.15, 0.35), ph: rand(0, 6), spin: rand(-0.05, 0.05), x0, x1 });
      }
      for (let i = 0; i < (mobile ? 4 : 9); i++) {
        const t = pick(river); if (game.tile(t.c, t.r) !== 'w') continue;
        const g = new THREE.Group(), dir = V(rand(-0.3, 0.3), 1, rand(-0.3, 0.3)); let p = V(0, -0.5, 0);
        p = seg2(g, p, dir, 0.45, 0.045, 0.036, Math.random() < 0.5 ? muscle : pick(bloodSkin)); const d2 = dir.clone().add(V(rand(-0.4, 0.4), 0.2, rand(-0.4, 0.4))); p = seg2(g, p, d2, 0.3, 0.036, 0.03, muscle); hand(g, p, d2, muscle, 1.1);
        const m = new THREE.Group(); SS.mergeStatic(g, m); m.children.forEach((c) => (c.castShadow = false)); m.position.set(t.c * S + rand(-0.6, 0.6), -1, t.r * S + rand(-0.6, 0.6)); m.rotation.y = rand(0, 6.28); sc.add(m); m.userData.noCollide = true;
        hands.push({ m, ph: rand(0, 20), per: rand(9, 16) });
      }
    }

    // ---------- gore everywhere ----------
    for (let i = 0; i < (mobile ? 14 : 30); i++) { const t = pick(game.floors); if (!t) break; const key = pick(['pool', 'smear', 'splat0', 'splat1', 'splat2', 'smear']); fx.decal(key, V(t.c * S + rand(-0.8, 0.8), 0, t.r * S + rand(-0.8, 0.8)), UP, key === 'smear' ? rand(1.5, 3) : rand(0.7, 1.8), key === 'smear' ? 0.55 : undefined, rand(0, 6), true); }
    for (let i = 0; i < (mobile ? 10 : 22); i++) { const t = pick(game.floors); if (!t) break; const x = t.c * S + rand(-0.8, 0.8), z = t.r * S + rand(-0.8, 0.8); if (Math.random() < 0.5) guts(root, V(x, 0.05, z), V(rand(-1, 1), 0, rand(-1, 1)).normalize(), rand(0.4, 1.0), UP); else meat(x, z, 2); }

    // ---------- blood dripping from everything that hangs ----------
    const ND = mobile ? 24 : 60, DP = new Float32Array(ND * 3), dv = new Float32Array(ND);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(DP, 3));
    const dropM = new THREE.PointsMaterial({ color: 0x7a0606, size: 0.05 });
    const dropsP = new THREE.Points(dg, dropM); dropsP.frustumCulled = false; sc.add(dropsP);
    const respawn = (i) => { if (!drips.length) { DP[i * 3 + 1] = -5; return; } const k = (Math.random() * (drips.length / 2)) | 0; DP[i * 3] = drips[k * 2] + rand(-0.5, 0.5); DP[i * 3 + 1] = rand(0.8, 1.6); DP[i * 3 + 2] = drips[k * 2 + 1] + rand(-0.5, 0.5); dv[i] = 0; };
    for (let i = 0; i < ND; i++) { respawn(i); DP[i * 3 + 1] = rand(0, 1.6); }

    // ======================= every frame =======================
    let ambT = rand(5, 10);
    const api = { beat: 0, stopT: 0, skip(t) { api.stopT = t; } }; // the beat (0..1: the ground and the walls pulse with it); skip(t) stops the heart for t seconds
    const update = (dt, cam, clock) => {
      const now = Date.now() / 1000, A = SS.Audio, p = game.player;
      // the heart beats: lub-dub, the light swelling with it
      if (api.stopT > 0) { api.stopT -= dt; if (api.stopT <= 0 && heartObj) heartObj.last = -1; } // (it starts again with a beat)
      if (heartObj) {
        const per = 1.15, t = (now % per) / per, beat = (u) => Math.exp(-Math.pow(u / 0.05, 2)), k = api.stopT > 0 ? 0 : beat(t) + 0.75 * beat(t - 0.24) + beat(t - 1);
        api.beat = Math.min(1, k); heartObj.body.scale.setScalar(1.75 * (1 + 0.065 * k)); heartObj.mat.emissiveIntensity = 0.45 + 1.1 * k; heartObj.L.intensity = 0.6 + 3.2 * k;
        const n = Math.floor(now / per);
        if (n !== heartObj.last && api.stopT <= 0) {
          const restart = heartObj.last === -1 && api.started; heartObj.last = n; api.started = true; const d = Math.hypot(heartObj.x - cam.x, heartObj.z - cam.z);
          if (d < 34 && A.ctx) { const out = A.bus({ x: heartObj.x, y: 2.5, z: heartObj.z }, 0.4), v = 0.5 * (1 - d / 34) + 0.05; A.sub(0, 50, 30, 0.2, v, out); A.burst(0, 0.09, v * 0.4, out, { color: 'brown', type: 'lowpass', f0: 140, q: 0.8, atk: 0.004 }); A.sub(0.27, 45, 28, 0.22, v * 0.75, out); A.burst(0.27, 0.09, v * 0.3, out, { color: 'brown', type: 'lowpass', f0: 120, q: 0.8, atk: 0.004 }); }
          if (d < 7) game.shake = Math.max(game.shake, 0.12 * (1 - d / 7));
          if (restart) { game.shake = Math.max(game.shake, 0.5); if (A.ctx) { const o2 = A.bus({ x: heartObj.x, y: 2.5, z: heartObj.z }, 0.6); A.sub(0, 60, 24, 0.6, 0.6, o2, { drive: 6 }); A.burst(0, 0.4, 0.25, o2, { color: 'brown', type: 'lowpass', f0: 200, q: 0.8, atk: 0.003 }); } }
        }
      }
      // spike traps (on the wall clock, so everyone in co-op sees the same strikes): a rattle and a glow, then the spikes
      for (const tr of traps) {
        const ph = (now + tr.off) % tr.per, warn = tr.per - 2.4, st = ph < warn ? 0 : ph < warn + 1.0 ? 1 : ph < warn + 1.12 ? 2 : ph < warn + 1.85 ? 3 : 4;
        const d = Math.hypot(tr.x - cam.x, tr.z - cam.z);
        if (st !== tr.st) {
          const first = tr.st < 0; tr.st = st; if (st === 2) tr.hit.clear();
          if (!first && d < 24 && A.ctx) {
            const out = A.bus({ x: tr.x, y: 0.3, z: tr.z }, 0.3), v = 1 - d / 24;
            if (st === 1) { for (let i = 0; i < 6; i++) A.clink(i * rand(0.1, 0.16), 0.05 * v, out, rand(500, 900), 0.08); A.sub(0, 70, 50, 0.9, 0.12 * v, out); }
            if (st === 2) { A.thump(0, 0.6 * v, out, 90); A.clack(0, 0.45 * v, out, 1300, 0.12); A.burst(0, 0.18, 0.25 * v, out, { type: 'bandpass', f0: 2600, f1: 900, q: 1.2, atk: 0.001 }); }
            if (st === 4) { A.burst(0, 0.5, 0.08 * v, out, { color: 'pink', type: 'bandpass', f0: 700, f1: 300, q: 1.5, atk: 0.05 }); A.clack(0.45, 0.2 * v, out, 900, 0.1); }
          }
        }
        const k = st === 1 ? (ph - warn) / 1.0 : 0;
        tr.pit.emissiveIntensity = st === 1 ? k * (0.6 + Math.random() * 0.4) : st === 2 || st === 3 ? 0.9 : 0;
        tr.sp.visible = st >= 2;
        if (st >= 2) {
          const y = st === 2 ? -1.5 + 1.5 * Math.min(1, (ph - warn - 1.0) / 0.12) : st === 3 ? 0 : -1.5 * Math.min(1, (ph - warn - 1.85) / 0.55);
          tr.sp.position.y = y;
          if (st === 2 || st === 3) { // it goes through whoever stands on it: you (each player checks their own), and on the host the dead too
            const dx = p.pos.x - tr.x, dz = p.pos.z - tr.z;
            if (Math.abs(dx) < 0.85 && Math.abs(dz) < 0.85 && p.jy < 0.5 && !tr.hit.has('me')) { tr.hit.add('me'); game.hurtPlayer(34, dx * 4, dz * 4); if (A.ctx) A.splat(0.6, 0); }
            if (game.isHost) for (const zb of game.zombies) {
              if (zb.state === 'dead' || tr.hit.has(zb) || Math.abs(zb.pos.x - tr.x) > 0.9 || Math.abs(zb.pos.z - tr.z) > 0.9) continue;
              tr.hit.add(zb); const pt = V(zb.pos.x, 1.0, zb.pos.z);
              zb.damage(Math.round(game.zombieHp(game.wave) * (zb.boss ? 0.15 : 0.85)), 'body', pt, UP, 2, null);
              if (zb.state !== 'dead') zb.slowT = Math.max(zb.slowT || 0, 1.6); // pinned for a moment
            }
          }
        }
      }
      // the cauldrons boil
      for (const c of cauldrons) {
        const near = Math.hypot(c.x - cam.x, c.z - cam.z) < 30;
        for (const f of c.fl) f.scale.set(1, 0.7 + Math.random() * 0.6, 1);
        if (c.L) c.L.intensity = 1.2 + Math.sin(clock * 9 + c.x) * 0.2 + Math.random() * 0.3;
        if (!near) continue;
        for (const b of c.bub) { b.t += dt * b.sp; if (b.t > 1) { b.t = 0; const a = rand(0, 6.28), r = rand(0, 0.5); b.m.position.set(c.x + Math.cos(a) * r, 0.96, c.z + Math.sin(a) * r); } b.m.scale.setScalar(Math.sin(b.t * PI) * (0.6 + b.sp * 0.5)); }
        c.a += dt * 0.3; c.sk.position.set(c.x + Math.cos(c.a) * 0.3, 0.94 + Math.sin(clock * 2.1 + c.x) * 0.03, c.z + Math.sin(c.a) * 0.3); c.sk.rotation.set(-0.6 + Math.sin(clock) * 0.2, c.a * 2, 0.2);
        for (const s of c.steam) { s.t += dt * 0.25; if (s.t > 1) s.t = 0; s.s.position.set(c.x + Math.sin(s.t * 5 + c.x) * 0.2, 1.1 + s.t * 2.6, c.z + Math.cos(s.t * 4) * 0.2); s.s.scale.setScalar(0.5 + s.t * 1.6); s.s.material.opacity = Math.sin(s.t * PI) * 0.3; }
        c.bubT -= dt; const d = Math.hypot(c.x - cam.x, c.z - cam.z);
        if (c.bubT <= 0 && d < 12 && A.ctx) { c.bubT = rand(0.15, 0.45); const out = A.bus({ x: c.x, y: 1, z: c.z }, 0.3); A.bubble(rand(60, 140), 0, 0.12 * (1 - d / 12), out); }
      }
      // flies
      for (const f of flies) {
        if (Math.hypot(f.x - cam.x, f.z - cam.z) > 26) continue;
        for (let i = 0; i < f.ph.length; i++) { const [a, sp, r, h] = f.ph[i], t = clock * sp + a; f.P[i * 3] = f.x + Math.cos(t * 1.3) * r + Math.sin(t * 3.1) * 0.15; f.P[i * 3 + 1] = 0.5 + h + Math.sin(t * 2.3) * 0.25; f.P[i * 3 + 2] = f.z + Math.sin(t * 1.1) * r + Math.cos(t * 2.7) * 0.15; }
        f.geo.attributes.position.needsUpdate = true;
        f.buzzT -= dt; const d = Math.hypot(f.x - cam.x, f.z - cam.z);
        if (f.buzzT <= 0 && d < 6 && A.ctx) { f.buzzT = rand(1.5, 3); const out = A.bus({ x: f.x, y: 1, z: f.z }, 0.2); A.burst(0, rand(0.6, 1.2), 0.035 * (1 - d / 6), out, { type: 'bandpass', f0: rand(180, 240), f1: rand(200, 300), q: 6, atk: 0.2 }); }
      }
      // the river: bodies drift past, hands come up and go under again
      for (const f of floaters) { // (they go under the bridges)
        f.x += f.sp * dt; if (f.x > f.x1) { f.x = f.x0; f.y = -0.5; }
        const under = game.tile(Math.round(f.x / S), Math.round(f.z / S)) !== 'w' || f.x < S * 0.5 || f.x > (game.cols - 1.5) * S;
        f.y += ((under ? -0.5 : 0) - f.y) * Math.min(1, dt * 2.5);
        f.m.position.set(f.x, f.y + Math.sin(clock * 0.9 + f.ph) * 0.025 - 0.01, f.z + Math.sin(clock * 0.3 + f.ph) * 0.2); f.m.rotation.y += f.spin * dt;
      }
      for (const h of hands) { const t = ((clock + h.ph) % h.per) / h.per, up = t < 0.25 ? t / 0.25 : t < 0.55 ? 1 : t < 0.8 ? 1 - (t - 0.55) / 0.25 : 0; h.m.position.y = -1.05 + up * (0.85 + Math.sin(clock * 3 + h.ph) * 0.05); h.m.rotation.y += Math.sin(clock + h.ph) * dt * 0.3; }
      for (const h of hung) { h.m.rotation.z = Math.sin(clock * h.sp + h.ph) * 0.015; h.m.rotation.x = Math.sin(clock * h.sp * 0.8 + h.ph * 2) * 0.012; }
      // drips
      for (let i = 0; i < ND; i++) { dv[i] += 9.8 * dt; DP[i * 3 + 1] -= dv[i] * dt; if (DP[i * 3 + 1] < 0) respawn(i); }
      dg.attributes.position.needsUpdate = true;
      // far off: screams, chains, something dragged, whispers
      ambT -= dt;
      if (ambT <= 0 && A.ctx) {
        ambT = rand(6, 15); const r = Math.random();
        if (r < 0.4) A.scream();
        else if (r < 0.7) { const out = A.bus({ x: cam.x + rand(-30, 30), y: 6, z: cam.z + rand(-30, 30) }, 0.7); for (let i = 0; i < 8; i++) A.clink(i * rand(0.08, 0.2), 0.03, out, rand(600, 1300), 0.15); }
        else if (r < 0.85) { const out = A.bus({ x: cam.x + rand(-20, 20), y: 1, z: cam.z + rand(-20, 20) }, 0.6); A.burst(0, 1.8, 0.05, out, { color: 'brown', type: 'lowpass', f0: 380, q: 0.7, atk: 0.4 }); A.thump(1.6, 0.12, out, 70); }
        else A.whisper(0.06, { x: cam.x + rand(-4, 4), y: 1.6, z: cam.z + rand(-4, 4) });
      }
    };
    api.update = update; game.gehenna = api;
    return api;
  };
})(window.SS);
