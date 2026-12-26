// DEAD HOURS — realistic surfaces. Every wall, floor, ceiling and prop texture of the maps goes through SS.surf():
// it is drawn at a much higher resolution (the drawing code runs on a scaled canvas, so lines and shapes stay
// sharp), then weathered like a real, neglected place: patchy discolouration, grime gathering in blotches, water
// streaks running down from the top, damp creeping up from the floor, fine grain (sand in concrete, pores in
// plaster, grain in wood), and a grim, washed-out grade. A bump map is made from the result, so mortar joints,
// cracks, grout, planks and grit catch the light of your flashlight.
(function (SS) {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // ---------- tileable noise: smooth value noise summed over octaves (fBm), baked once into 256×256 tiles ----------
  const N = 256;
  const hash = (i, j, seed) => {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  function octave(period, seed, out, amp) { // `period` cells across the tile; it wraps, so the tile repeats without a seam
    const cell = N / period;
    for (let y = 0; y < N; y++) {
      const fy = y / cell, iy = Math.floor(fy), ty = fy - iy, sy = ty * ty * (3 - 2 * ty), y0 = iy % period, y1 = (iy + 1) % period;
      for (let x = 0; x < N; x++) {
        const fx = x / cell, ix = Math.floor(fx), tx = fx - ix, sx = tx * tx * (3 - 2 * tx), x0 = ix % period, x1 = (ix + 1) % period;
        const a = hash(x0, y0, seed), b = hash(x1, y0, seed), c = hash(x0, y1, seed), d = hash(x1, y1, seed);
        out[y * N + x] += (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * amp;
      }
    }
  }
  function fbm(base, octaves, seed) {
    const out = new Float32Array(N * N); let amp = 0.5, tot = 0;
    for (let o = 0; o < octaves; o++) { octave(base << o, seed + o * 31, out, amp); tot += amp; amp *= 0.5; }
    let lo = 1, hi = 0; for (let i = 0; i < out.length; i++) { out[i] /= tot; lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); }
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo || 1); // stretched to 0..1
    return out;
  }
  let T = null;
  const tiles = () => T || (T = { big: fbm(2, 5, 3), mid: fbm(4, 5, 11), fine: fbm(16, 3, 23), streak: fbm(8, 3, 41) });
  SS.noiseTiles = () => tiles(); // (js/real.js makes its grain from the same noise)
  const at = (t, u, v) => t[((v * N) & 255) * N + ((u * N) & 255)]; // u, v in tile units (wrap)

  // ---------- presets: how each kind of surface ages ----------
  // vary: patchy discolouration · grime: dirt blotches · fine: grain strength · fineScale: grain size (higher = finer)
  // streaks: water stains from the top · damp: darkening up from the floor · speck: aggregate / grit · sat: colour kept
  // bump: depth · aniso: stretch the grain along x ('x') or y ('y') (wood, brushed metal)
  const KIND = {
    plaster:  { vary: 0.16, grime: 0.34, fine: 9, fineScale: 2, streaks: 0.42, damp: 0.38, speck: 0.15, sat: 0.66, bump: 0.02 },
    wallpaper:{ vary: 0.14, grime: 0.3, fine: 6, fineScale: 2, streaks: 0.5, damp: 0.42, speck: 0, sat: 0.62, bump: 0.012 },
    brick:    { vary: 0.16, grime: 0.32, fine: 14, fineScale: 3, streaks: 0.32, damp: 0.34, speck: 0.4, sat: 0.74, bump: 0.04 },
    concrete: { vary: 0.15, grime: 0.36, fine: 16, fineScale: 3, streaks: 0.46, damp: 0.3, speck: 0.7, sat: 0.55, bump: 0.03 },
    tile:     { vary: 0.08, grime: 0.3, fine: 5, fineScale: 2, streaks: 0.22, damp: 0.3, speck: 0.05, sat: 0.7, bump: 0.035 },
    floor:    { vary: 0.12, grime: 0.34, fine: 10, fineScale: 2.5, streaks: 0, damp: 0, speck: 0.3, sat: 0.66, bump: 0.03, scuff: 1 },
    wood:     { vary: 0.12, grime: 0.26, fine: 12, fineScale: 2, aniso: 'x', streaks: 0.15, damp: 0.2, speck: 0.05, sat: 0.74, bump: 0.035 },
    woodV:    { vary: 0.12, grime: 0.26, fine: 12, fineScale: 2, aniso: 'y', streaks: 0.15, damp: 0.25, speck: 0.05, sat: 0.74, bump: 0.035 },
    metal:    { vary: 0.12, grime: 0.32, fine: 7, fineScale: 3, aniso: 'x', streaks: 0.6, damp: 0.3, speck: 0.2, sat: 0.62, bump: 0.018, rust: 1 },
    asphalt:  { vary: 0.12, grime: 0.24, fine: 22, fineScale: 4, streaks: 0, damp: 0, speck: 1, sat: 0.45, bump: 0.035 },
    ground:   { vary: 0.22, grime: 0.24, fine: 20, fineScale: 3, streaks: 0, damp: 0, speck: 0.6, sat: 0.72, bump: 0.05 },
    stone:    { vary: 0.16, grime: 0.32, fine: 15, fineScale: 3, streaks: 0.25, damp: 0.3, speck: 0.5, sat: 0.66, bump: 0.045 },
    roof:     { vary: 0.15, grime: 0.32, fine: 11, fineScale: 3, streaks: 0.35, damp: 0, speck: 0.3, sat: 0.66, bump: 0.04 },
    fabric:   { vary: 0.08, grime: 0.2, fine: 7, fineScale: 4, streaks: 0, damp: 0.15, speck: 0, sat: 0.74, bump: 0.012 },
    ceiling:  { vary: 0.2, grime: 0.4, fine: 8, fineScale: 2, streaks: 0, damp: 0, speck: 0.1, sat: 0.6, bump: 0.02, mould: 1 },
    bark:     { vary: 0.14, grime: 0.2, fine: 18, fineScale: 3, aniso: 'y', streaks: 0, damp: 0.2, speck: 0.2, sat: 0.7, bump: 0.06 },
    snow:     { vary: 0.1, grime: 0.07, fine: 11, fineScale: 4, streaks: 0, damp: 0, speck: 0.25, sat: 0.85, bump: 0.05 },
  };
  SS.SURF_KINDS = KIND;
  const BUMP = new WeakMap(); // canvas → { tex, scale } (clones of a texture share the canvas, so they share the bump map)

  // The realism pass, on raw pixels, as a job done a few rows at a time in the background (a map has up to ~70 of
  // these: done all at once they would freeze the loading screen for seconds). Until a texture is done it shows its
  // sharp, upscaled drawing; then the weathered version and its bump map replace it.
  function weatherJob(ctx, W, H, P, o, done) {
    const t = tiles(), img = ctx.getImageData(0, 0, W, H), d = img.data, height = new Float32Array(W * H), rough = new Uint8Array(W * H).fill(235); /* (what is left unpainted is a gap: dull) */
    const fs = (W / N) * (P.fineScale || 2) * (o.fineMul || 1), sat = o.sat !== undefined ? o.sat : P.sat; // the grain tile repeats fs times across: a few pixels per grain
    const grade = o.grade || [0.97, 1.0, 0.97]; // a cold, slightly green cast in the mid-tones
    const ox = Math.random(), oy = Math.random(), cl = 1 - (o.clean || 0); // every texture gets its own part of the noise; clean: a kept place weathers less
    const fsu = P.aniso === 'x' ? fs * 0.25 : fs, fsv = P.aniso === 'y' ? fs * 0.25 : fs;
    const colStreak = new Float32Array(W), colRust = new Float32Array(W); // things that only depend on the column
    for (let x = 0; x < W; x++) { const u = x / W; colStreak[x] = P.streaks ? sstep(0.55, 0.85, at(t.streak, u * 2 + ox, 0.37 + oy)) * P.streaks : 0; colRust[x] = P.rust ? sstep(0.62, 0.9, at(t.streak, u * 3 + 0.2, 0.6)) * 0.5 : 0; }
    let y = 0;
    return {
      step(rows) {
        const end = Math.min(H, y + rows);
        for (; y < end; y++) {
          const v = y / H, topS = Math.pow(1 - v, 0.8), topR = Math.pow(1 - v, 0.6), dampV = P.damp ? sstep(0.7, 1, v) * P.damp : 0;
          for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            if (d[i + 3] === 0) continue;
            const u = x / W;
            let r = d[i], g = d[i + 1], b = d[i + 2];
            const lum0 = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
            const big = at(t.big, u + ox, v + oy), mid = at(t.mid, u * 1.3 + ox * 3, v * 1.3 + oy * 3);
            const fine = at(t.fine, u * fsu + ox * 7, v * fsv + oy * 7) - 0.5;
            let k = 1 + (big - 0.5) * 2 * P.vary;                                  // 1. patchy discolouration
            const grime = sstep(0.5, 0.82, mid * 0.75 + big * 0.25) * P.grime;     // 2. grime gathering in blotches
            const wet = colStreak[x] ? colStreak[x] * topS * (0.6 + 0.4 * at(t.fine, u * 6, v * 1.5)) : 0; // 3. water streaks from the top
            const damp = dampV ? dampV * (0.55 + 0.45 * big) : 0;                   // 4. damp creeping up from the floor
            const mould = P.mould ? sstep(0.6, 0.85, at(t.mid, u * 2.2 + 0.5, v * 2.2)) * 0.5 : 0; // 5. mould on a ceiling
            k *= 1 - (grime * 0.62 + wet * 0.34 + damp * 0.5 + mould * 0.5) * cl;
            const tm = (grime * 0.5 + damp * 0.4 + mould * 0.6) * cl;
            r = r * k * (1 - tm) + 34 * tm; g = g * k * (1 - tm) + (mould ? 38 : 30) * tm; b = b * k * (1 - tm) + 20 * tm;
            if (P.rust) { const rs = colRust[x] * topR + sstep(0.7, 0.92, mid) * 0.4; r = r * (1 - rs) + 96 * rs; g = g * (1 - rs) + 46 * rs; b = b * (1 - rs) + 22 * rs; } // 6. rust
            const grain = fine * P.fine * 2; r += grain; g += grain; b += grain;  // 7. grain, grit, scuffs
            let speck = 0;
            if (P.speck) { const hsh = hash(x, y, 7); if (hsh > 1 - P.speck * 0.03) speck = -38; else if (hsh < P.speck * 0.012) speck = 26; r += speck; g += speck; b += speck * 0.9; }
            if (P.scuff) { const sc = sstep(0.75, 0.95, at(t.streak, u * 5 + v * 0.7, v * 5 - u * 0.7)) * 0.25; r *= 1 - sc; g *= 1 - sc; b *= 1 - sc; }
            const lum = r * 0.3 + g * 0.59 + b * 0.11;                               // 8. the grade
            r = (lum + (r - lum) * sat) * grade[0]; g = (lum + (g - lum) * sat) * grade[1]; b = (lum + (b - lum) * sat) * grade[2];
            d[i] = clamp((r - 118) * 1.07 + 112, 0, 255); d[i + 1] = clamp((g - 118) * 1.07 + 112, 0, 255); d[i + 2] = clamp((b - 118) * 1.07 + 112, 0, 255);
            height[y * W + x] = lum0 + fine * 0.3 + (speck < 0 ? -0.12 : speck > 0 ? 0.08 : 0) + grime * 0.04; // dark joints sit lower
            rough[y * W + x] = clamp(205 + grime * 90 * cl - wet * 150 + damp * 30 + fine * 60 + (lum0 < 0.16 ? 25 : 0) - big * 34, 70, 255); // dry dirt is dull, water stains and worn paint shine
          }
        }
        if (y >= H) { cavity(d, height, W, H); ctx.putImageData(img, 0, 0); done(height, rough); return true; }
        return false;
      },
    };
  }
  // whatever lies lower than what is round it gets less light: joints, cracks and grooves darken, their edges stay bright
  function cavity(d, h, W, H) {
    const R = Math.max(2, W >> 7), n = R * 2 + 1, a = new Float32Array(W * H), b = new Float32Array(W * H);
    for (let y = 0; y < H; y++) { const o = y * W; let s = 0; for (let k = -R; k <= R; k++) s += h[o + ((k + W) % W)]; for (let x = 0; x < W; x++) { a[o + x] = s / n; s += h[o + ((x + R + 1) % W)] - h[o + ((x - R + W) % W)]; } }
    for (let x = 0; x < W; x++) { let s = 0; for (let k = -R; k <= R; k++) s += a[((k + H) % H) * W + x]; for (let y = 0; y < H; y++) { b[y * W + x] = s / n; s += a[((y + R + 1) % H) * W + x] - a[((y - R + H) % H) * W + x]; } }
    for (let i = 0; i < W * H; i++) { const e = h[i] - b[i], k = e < 0 ? Math.max(0.55, 1 + e * 1.1) : Math.min(1.12, 1 + e * 0.45), j = i * 4; d[j] *= k; d[j + 1] *= k; d[j + 2] *= k; }
  }
  const JOBS = []; let pumping = false;
  function pump() { // ~2 ms of weathering per tick, so the game keeps running smoothly (and far more behind the loading screen)
    if (pumping) return; pumping = true;
    const tick = () => {
      const t0 = performance.now();
      const ms = SS.surfHurry ? 24 : 2; while (JOBS.length && performance.now() - t0 < ms) if (JOBS[0].step(SS.surfHurry ? 24 : 4)) JOBS.shift();
      if (JOBS.length) setTimeout(tick, SS.surfHurry ? 0 : 6); else pumping = false;
    };
    setTimeout(tick, 0);
  }
  SS.surfPending = () => JOBS.length;

  // SS.surf(kind, w, h, draw, opts): like SS.tex, but realistic. opts: { res, sat, grade, bump, fineMul, clean, now }
  SS.surf = function (kind, w, h, draw, opts = {}) {
    const P = KIND[kind] || KIND.plaster, q = SS.qual ? SS.qual() : null, low = q && q.res < 0.7, big = Math.max(w, h);
    const target = opts.res || (low ? 256 : big >= 256 ? 512 : big >= 100 ? 384 : 256), k = clamp(Math.round(target / big), 1, 8);
    const W = w * k, H = h * k, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    // drawn k times bigger, so shapes and lines stay sharp; tiny specks (1–2 px grit) stay tiny instead of turning into blocks
    const fr = x.fillRect; if (k > 1) x.fillRect = function (a, b, rw, rh) { if (rw * rh <= 12 && rw <= 3.5 && rh <= 3.5 && rw > 0 && rh > 0) { const sw = Math.max(rw * 1.6 / k, 1.2 / k), sh = Math.max(rh * 1.6 / k, 1.2 / k); return fr.call(this, a + (rw - sw) / 2, b + (rh - sh) / 2, sw, sh); } return fr.call(this, a, b, rw, rh); };
    x.save(); x.scale(k, k); draw(x, w, h); x.restore(); x.fillRect = fr;
    const tex = new THREE.CanvasTexture(c); tex.surfKind = kind; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
    const bumpS = opts.bump !== undefined ? opts.bump : P.bump;
    let bt = null, bc = null;
    if (bumpS > 0) { // flat until the weathering is done (a grey canvas has no slope, so no bump)
      bc = document.createElement('canvas'); bc.width = W; bc.height = H; const bx = bc.getContext('2d'); bx.fillStyle = '#80dcff'; bx.fillRect(0, 0, W, H); // (red: height, green: roughness)
      bt = new THREE.CanvasTexture(bc); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.anisotropy = 4;
      BUMP.set(c, { tex: bt, scale: bumpS });
    }
    const job = weatherJob(x, W, H, P, opts, (height, rough) => {
      tex.needsUpdate = true;
      if (!bt) return;
      const bx = bc.getContext('2d'), bi = bx.createImageData(W, H), bd = bi.data;
      let lo = 9, hi = -9; for (let i = 0; i < height.length; i++) { const v = height[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
      const sc = 255 / (hi - lo || 1);
      for (let i = 0; i < height.length; i++) { const v = (height[i] - lo) * sc, j = i * 4; bd[j] = v; bd[j + 1] = rough[i]; bd[j + 2] = 255; bd[j + 3] = 255; }
      bx.putImageData(bi, 0, 0); bt.needsUpdate = true;
    });
    if (opts.now) while (!job.step(H)); // needed at once (e.g. a preview)
    else { JOBS.push(job); pump(); }
    return tex;
  };
  SS.bumpOf = (map) => (map && map.image ? BUMP.get(map.image) : null);
  // Plain-coloured props (desks, crates, pipes, cars, furniture, fences...) get a shared, white-based weathered skin
  // that their colour shows through: dirt gathered along the edges and in the corners of every face (heaviest at the
  // bottom), scuffs and grit, and on metal, scratches and rust bleeding down.
  const PROP = {};
  const propTex = (kind) => PROP[kind] || (PROP[kind] = SS.surf(kind === 'metal' ? 'metal' : 'plaster', 128, 128, (x, s) => {
    x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, s, s);
    const edge = (x0, y0, x1, y1, a) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(40,32,22,${a})`); g.addColorStop(1, 'rgba(40,32,22,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); };
    edge(0, s, 0, s * 0.8, 0.45); edge(0, 0, 0, s * 0.12, 0.22); edge(0, 0, s * 0.1, 0, 0.25); edge(s, 0, s * 0.9, 0, 0.25); // the bottom, top and sides
    for (let i = 0; i < 18; i++) { x.strokeStyle = `rgba(${kind === 'metal' ? '255,255,255' : '30,24,16'},${0.06 + Math.random() * 0.1})`; x.lineWidth = 0.5 + Math.random(); const sx = Math.random() * s, sy = Math.random() * s, a = Math.random() * 6.3, l = 4 + Math.random() * 20; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); x.stroke(); }
    if (kind === 'metal') for (let i = 0; i < 6; i++) { const rx = Math.random() * s, ry = Math.random() * s * 0.6; x.fillStyle = 'rgba(110,52,20,0.35)'; x.beginPath(); x.arc(rx, ry, 1 + Math.random() * 3, 0, 7); x.fill(); x.fillRect(rx - 0.8, ry, 1.6, 6 + Math.random() * 26); }
  }, { res: 256, bump: kind === 'metal' ? 0.012 : 0.016 }));
  SS.propTex = propTex;
  // every material made with a realistic surface picks up its bump map; plain ones get the weathered skin
  const std0 = SS.std;
  SS.std = function (color, map, rough, extra) {
    if (!map && !(extra && (extra.transparent || extra.emissive !== undefined || extra.emissiveMap || extra.plain || extra.map || extra.vertexColors))) map = propTex(extra && extra.metalness > 0.3 ? 'metal' : 'matte');
    let ex = extra; if (ex && ex.plain) { ex = Object.assign({}, ex); delete ex.plain; } // plain: true asks for no weathering
    const m = std0(color, map, rough, ex), b = SS.bumpOf(map);
    if (b && !m.bumpMap) { m.bumpMap = b.tex; m.bumpScale = b.scale; if (!m.roughnessMap) m.roughnessMap = b.tex; }
    return m;
  };
  // a material made with new THREE.MeshStandardMaterial({ map }) can ask for it too
  SS.addBump = (m) => { const b = SS.bumpOf(m.map); if (b && !m.bumpMap) { m.bumpMap = b.tex; m.bumpScale = b.scale; m.needsUpdate = true; } return m; };
})(window.SS);
