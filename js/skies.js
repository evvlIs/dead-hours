// DEAD HOURS - the skies. Every map has its own: painted once on a canvas (gradients, glows, far silhouettes) and finished
// in one shader that adds what moves: clouds drifting and lit by the moon or by lightning, stars that twinkle, an aurora,
// a storm turning overhead, meteors, searchlights, an eye that opens in the sky, marine snow in the deep... The sky is a
// dome that follows the camera. The indoor maps see theirs through windows in their outer walls; a window picks the sky by
// the direction you look through it, so it behaves like a real opening onto a sky far away. Fireworks, lanterns, ravens
// and a sleigh are things in the scene. Nothing here adds a light. SS.Sky.card(id) paints a map's sky for its menu card.
(function (SS) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3, S = 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dir = (az, el) => new V3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); // az = atan2(z, x)
  const azOf = (x, z) => Math.atan2(z, x), elOf = (x, y, z) => Math.asin(y / Math.hypot(x, y, z));
  const rng = (seed) => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const hash = (str) => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 2147483647; return h; };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const blot = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  const rgbOf = (hex) => { const c = new THREE.Color(hex); return `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`; };

  // a smooth wobble round the horizon (whole-number frequencies, so it closes on itself)
  function wave(seed, n = 7, base = 3) {
    const r = rng(seed), k = [];
    for (let i = 0; i < n; i++) k.push([Math.max(1, Math.round(base * Math.pow(1.9, i))), r() * TAU, 1 / Math.pow(1.6, i)]);
    const tot = k.reduce((a, q) => a + q[2], 0);
    return (az) => { let v = 0; for (const [f, p, a] of k) v += Math.sin(az * f + p) * a; return v / tot; };
  }

  // ---------------- painting in sky coordinates: the same painter fills the panorama and a menu card ----------------
  function view(x, w, h, az0, az1, el0, el1, seed) {
    const kx = w / (az1 - az0), ky = h / (el1 - el0);
    const X = (az) => (az - az0) * kx, Y = (el) => (el1 - el) * ky;
    const V = {
      x, w, h, X, Y, kx, ky, az0, az1, el0, el1, r: rng(seed), px: kx / 326, // px: how much bigger a pixel is drawn than on the 2048 panorama
      grad(stops) { // [[elevation, colour], ...] from the top down
        const y0 = Y(stops[0][0]), y1 = Y(stops[stops.length - 1][0]), g = x.createLinearGradient(0, y0, 0, y1);
        for (const [el, c] of stops) g.addColorStop(Math.min(1, Math.max(0, (Y(el) - y0) / (y1 - y0))), c);
        x.fillStyle = g; x.fillRect(0, 0, w, h);
      },
      at(az, f) { for (const a of [az, az + TAU, az - TAU]) { const p = X(a); if (p > -w * 0.5 && p < w * 1.5) f(p); } },
      glow(az, el, ra, re, rgb, a, op) { // a soft ellipse of light; ra and re are its radii in radians
        const rx = (ra * kx) / Math.max(0.3, Math.cos(el)), ry = Math.max(1, re * ky), cy = Y(el);
        V.at(az, (cx) => {
          if (cx + rx < 0 || cx - rx > w || cy + ry < 0 || cy - ry > h) return;
          x.save(); if (op) x.globalCompositeOperation = op; x.translate(cx, cy); x.scale(rx, ry);
          const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
          x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
        });
      },
      ridge(fn, fill, step = 2) { // a silhouette along the horizon; fn(az) is the elevation of its top
        x.fillStyle = fill; x.beginPath(); x.moveTo(-2, h + 2);
        for (let p = -2; p <= w + 4; p += step) x.lineTo(p, Y(fn(az0 + p / kx)));
        x.lineTo(w + 4, h + 2); x.closePath(); x.fill();
      },
      streaks(n, e0, e1, rgb, a, len = [0.15, 0.5], th = [0.008, 0.025]) { // long thin cloud banks
        for (let i = 0; i < n; i++) V.glow(V.r() * TAU - PI, e0 + V.r() * (e1 - e0), len[0] + V.r() * (len[1] - len[0]), th[0] + V.r() * (th[1] - th[0]), rgb, a * (0.5 + V.r() * 0.5));
      },
      spot(az, el, f) { V.at(az, (cx) => f(cx, Y(el))); }, // draw something in pixels at a point of the sky
      line(pts, style, width) { // a polyline through [az, el] points, drawn whole on each side of the seam
        x.strokeStyle = style; x.lineWidth = width;
        for (const off of [-TAU, 0, TAU]) { x.beginPath(); pts.forEach(([a, e], i) => (i ? x.lineTo(X(a + off), Y(e)) : x.moveTo(X(a + off), Y(e)))); x.stroke(); }
      },
    };
    return V;
  }

  // ---------------- far silhouettes on the horizon (each one seeded, so both sides of the seam draw it the same) ----------------
  function deadTrees(V, n, col, hMin, hMax) {
    const x = V.x; x.strokeStyle = col; x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const az = V.r() * TAU - PI, el0 = 0.004 + V.r() * 0.01, ht = hMin + V.r() * (hMax - hMin), seed = V.r() * 1e9;
      V.spot(az, el0, (px, py) => {
        const r = rng(seed), H = ht * V.ky;
        const limb = (x0, y0, a, len, w, d) => { const x1 = x0 + Math.sin(a) * len, y1 = y0 - Math.cos(a) * len; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); if (d > 0) for (let k = 0; k < 2; k++) limb(x1, y1, a + (k ? 1 : -1) * (0.3 + r() * 0.5), len * (0.55 + r() * 0.2), w * 0.6, d - 1); };
        limb(px, py, (r() - 0.5) * 0.2, H * 0.55, Math.max(1, H * 0.06), 3);
      });
    }
  }
  function houses(V, n, col, lit, hMin, hMax, opts = {}) { // rooftops, now and then a lit window
    const x = V.x;
    for (let i = 0; i < n; i++) {
      const az = V.r() * TAU - PI, w = 0.02 + V.r() * 0.05, ht = hMin + V.r() * (hMax - hMin), roof = opts.flat ? 0 : ht * (0.5 + V.r() * 0.6), seed = V.r() * 1e9;
      V.spot(az, 0, (px, py) => {
        const r = rng(seed), W = w * V.kx, H = ht * V.ky, R = roof * V.ky;
        x.fillStyle = col; x.beginPath(); x.moveTo(px - W / 2, py + 2); x.lineTo(px - W / 2, py - H); if (R) x.lineTo(px, py - H - R); x.lineTo(px + W / 2, py - H); x.lineTo(px + W / 2, py + 2); x.fill();
        if (opts.spire && r() < 0.12) { x.beginPath(); x.moveTo(px - W * 0.12, py - H); x.lineTo(px, py - H - R - H * 1.6); x.lineTo(px + W * 0.12, py - H); x.fill(); }
        if (lit && r() < 0.45) { x.fillStyle = lit; const k = 1 + Math.floor(r() * 3); for (let j = 0; j < k; j++) x.fillRect(px - W / 2 + W * (0.15 + r() * 0.6), py - H * (0.25 + r() * 0.6), Math.max(1, W * 0.08), Math.max(1, H * 0.12)); }
      });
    }
  }
  function chimneys(V, n, col, smoke, lit) { // factory stacks and sheds, smoke leaning in the wind
    const x = V.x;
    for (let i = 0; i < n; i++) {
      const az = V.r() * TAU - PI, ht = 0.03 + V.r() * 0.06, w = 0.004 + V.r() * 0.006;
      for (let k = 0; k < 9; k++) V.glow(az + k * 0.02 + V.r() * 0.01, ht + 0.01 + k * 0.012, 0.025 + k * 0.012, 0.012 + k * 0.006, smoke, 0.5 - k * 0.04);
      V.spot(az, 0, (px, py) => { x.fillStyle = col; x.fillRect(px - (w * V.kx) / 2, py - ht * V.ky, w * V.kx, ht * V.ky + 2); x.fillStyle = lit; x.fillRect(px - V.px, py - ht * V.ky + 2 * V.px, 2 * V.px, 2 * V.px); });
    }
    houses(V, n * 4, col, lit, 0.008, 0.025, { flat: true });
  }

  // ---------------- what hangs in the sky ----------------
  function moon(o) { // limb-darkened, seas and craters, clear round it (the shader adds the glow)
    return canvas(512, 512, (x, s) => {
      const c = s / 2, R = c * 0.92, r = rng(o.seed || 7);
      x.save(); x.beginPath(); x.arc(c, c, R, 0, TAU); x.clip();
      const g = x.createRadialGradient(c - R * 0.22, c - R * 0.25, R * 0.05, c, c, R * 1.02); g.addColorStop(0, o.hi); g.addColorStop(0.65, o.mid); g.addColorStop(1, o.lo);
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      for (let i = 0; i < (o.seas == null ? 7 : o.seas); i++) blot(x, c + (r() - 0.5) * R * 1.3, c + (r() - 0.5) * R * 1.3, R * (0.15 + r() * 0.32), o.sea, 0.42);
      for (let i = 0; i < (o.craters == null ? 46 : o.craters); i++) {
        const cx = c + (r() - 0.5) * R * 1.9, cy = c + (r() - 0.5) * R * 1.9, rr = R * (0.015 + r() * r() * 0.11);
        x.fillStyle = `rgba(${o.sea},0.45)`; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.fill();
        x.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.1})`; x.lineWidth = Math.max(1, rr * 0.25); x.beginPath(); x.arc(cx + rr * 0.15, cy + rr * 0.15, rr * 0.9, PI * 0.9, PI * 1.9); x.stroke();
      }
      if (o.crescent) { x.fillStyle = o.crescent; x.beginPath(); x.arc(c + R * 0.42, c - R * 0.12, R * 0.97, 0, TAU); x.fill(); }
      x.restore();
      x.strokeStyle = o.rim || 'rgba(255,255,255,0.25)'; x.lineWidth = s / 128; x.beginPath(); x.arc(c, c, R - s / 256, 0, TAU); x.stroke();
    });
  }
  function leviathan() { // something long in the dark: an eel's body, ragged fins, a lure and one pale eye
    return canvas(512, 256, (x) => {
      x.fillStyle = 'rgba(1,6,8,0.96)'; x.beginPath(); x.moveTo(30, 130);
      x.bezierCurveTo(80, 70, 200, 80, 300, 110); x.bezierCurveTo(390, 135, 450, 120, 505, 96); x.bezierCurveTo(470, 140, 400, 168, 300, 160); x.bezierCurveTo(200, 160, 90, 190, 30, 140); x.fill();
      for (let i = 0; i < 9; i++) { const px = 120 + i * 38; x.beginPath(); x.moveTo(px, 100 - i); x.lineTo(px + 26, 62 + Math.sin(i) * 12); x.lineTo(px + 34, 104 - i); x.fill(); x.beginPath(); x.moveTo(px, 160); x.lineTo(px + 20, 196 + Math.cos(i) * 10); x.lineTo(px + 30, 158); x.fill(); }
      x.strokeStyle = 'rgba(1,6,8,0.96)'; x.lineWidth = 3; x.beginPath(); x.moveTo(60, 112); x.quadraticCurveTo(40, 40, 8, 52); x.stroke();
      blot(x, 9, 52, 14, '120,255,230', 0.9); blot(x, 9, 52, 5, '230,255,250', 1);
      blot(x, 62, 124, 9, '200,255,240', 0.9); blot(x, 62, 124, 3, '255,255,255', 1);
      x.fillStyle = 'rgba(0,0,0,0.9)'; for (let i = 0; i < 7; i++) x.fillRect(36 + i * 5, 140, 2, 6 + (i % 2) * 4);
    });
  }
  let SLEIGH = null;
  function sleighArt() { // a hooded rider, a sack, and what pulls the sleigh is not reindeer
    return SLEIGH || (SLEIGH = canvas(512, 160, (x) => {
      x.fillStyle = '#05070c'; x.strokeStyle = '#05070c'; x.lineCap = 'round';
      x.lineWidth = 5; x.beginPath(); x.moveTo(330, 118); x.quadraticCurveTo(420, 128, 470, 104); x.quadraticCurveTo(486, 92, 474, 84); x.stroke();
      x.beginPath(); x.moveTo(350, 112); x.lineTo(450, 112); x.lineTo(462, 74); x.lineTo(346, 80); x.fill();
      x.beginPath(); x.arc(410, 56, 18, 0, TAU); x.fill(); x.beginPath(); x.moveTo(398, 48); x.lineTo(410, 6); x.lineTo(424, 48); x.fill();
      x.beginPath(); x.ellipse(440, 66, 18, 22, 0.3, 0, TAU); x.fill();
      x.lineWidth = 2; x.beginPath(); x.moveTo(346, 92); x.lineTo(40, 70); x.stroke();
      for (let i = 0; i < 4; i++) { // gaunt beasts with too many antler points
        const bx = 60 + i * 72, by = 72 + (i % 2) * 6;
        x.beginPath(); x.ellipse(bx, by, 26, 9, -0.1, 0, TAU); x.fill();
        x.lineWidth = 3; for (const [lx, a] of [[-16, 0.6], [-10, -0.2], [14, 0.4], [20, -0.5]]) { x.beginPath(); x.moveTo(bx + lx, by + 4); x.lineTo(bx + lx + Math.sin(a) * 26, by + 30); x.stroke(); }
        x.beginPath(); x.moveTo(bx - 22, by - 2); x.lineTo(bx - 36, by - 16); x.stroke(); x.beginPath(); x.ellipse(bx - 40, by - 18, 8, 5, -0.4, 0, TAU); x.fill();
        x.lineWidth = 2; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(bx - 40, by - 22); x.lineTo(bx - 40 + s * 10, by - 44); x.lineTo(bx - 40 + s * 18, by - 52); x.moveTo(bx - 40 + s * 6, by - 34); x.lineTo(bx - 40 + s * 16, by - 38); x.stroke(); }
      }
    }));
  }
  const dotTex = () => new THREE.CanvasTexture(canvas(64, 64, (x, s) => { blot(x, s / 2, s / 2, s / 2, '255,255,255', 1); blot(x, s / 2, s / 2, s / 6, '255,255,255', 1); }));

  // ---------------- one shared tileable noise: R and G are cloudy, B is ridged ----------------
  let NOISE = null;
  function noise() {
    if (NOISE) return NOISE;
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), im = x.createImageData(N, N), D = im.data;
    const layer = (base, oct, seed) => {
      const out = new Float32Array(N * N), r = rng(seed); let amp = 0.5;
      for (let o = 0; o < oct; o++) {
        const f = base << o, L = new Float32Array(f * f); for (let i = 0; i < L.length; i++) L[i] = r();
        for (let py = 0; py < N; py++) {
          const v = (py / N) * f, y0 = v | 0, ty = v - y0, sy = ty * ty * (3 - 2 * ty), r0 = y0 * f, r1 = ((y0 + 1) % f) * f;
          for (let px = 0; px < N; px++) {
            const u = (px / N) * f, x0 = u | 0, tx = u - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % f;
            const a = L[r0 + x0], top = a + (L[r0 + x1] - a) * sx, cc = L[r1 + x0], bot = cc + (L[r1 + x1] - cc) * sx;
            out[py * N + px] += amp * (top + (bot - top) * sy);
          }
        }
        amp *= 0.5;
      }
      let lo = 9, hi = -9; for (let i = 0; i < out.length; i++) { if (out[i] < lo) lo = out[i]; if (out[i] > hi) hi = out[i]; }
      for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
      return out;
    };
    const R = layer(4, 6, 1234567), G = layer(8, 5, 7654321), B = layer(5, 5, 3141592);
    for (let i = 0; i < N * N; i++) { D[i * 4] = R[i] * 255; D[i * 4 + 1] = G[i] * 255; D[i * 4 + 2] = (1 - Math.abs(B[i] * 2 - 1)) * 255; D[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return (NOISE = t);
  }

  // ---------------- the shader ----------------
  const VERT = `
    varying vec3 vWorld;
    varying float vDepth;
    #include <common>
    #include <fog_pars_vertex>
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      vec4 mvPosition = viewMatrix * wp;
      vDepth = -mvPosition.z;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`;
  const FRAG = `
    uniform sampler2D tSky, tNoise, tBody;
    uniform float uTime, uFlash, uStars, uStarThr, uCover, uCloudAmt, uCloudScale, uBodyRad, uBodyVis, uGlass, uHorizon;
    uniform vec2 uWind, uBodySize;
    uniform vec3 uTint; uniform float uDusk;
    uniform float uMilky; uniform vec3 uMilkyA, uMilkyB;
    uniform vec3 uBodyDir, uBodyGlow, uCloudDark, uCloudLit, uFlashCol, uStarCol, uAccA, uAccB, uAccC, uGlassTint, uFogCol;
    uniform vec4 uEye, uExtra;
    varying vec3 vWorld;
    varying float vDepth;
    #include <common>
    #include <fog_pars_fragment>
    float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec4 nz(vec2 p) { return texture2D(tNoise, p); }
    #if __VERSION__ >= 300
    vec4 nz0(vec2 p) { return textureLod(tNoise, p, 0.0); }
    #else
    vec4 nz0(vec2 p) { return texture2D(tNoise, p); }
    #endif
    float fall(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); } // 1 below a, 0 above b
    void main() {
      vec3 d = normalize(vWorld - cameraPosition);
      float el = asin(clamp(d.y, -1.0, 1.0));
      vec3 col = texture2D(tSky, vec2(atan(d.z, d.x) / 6.2831853 + 0.5, 0.5 + el / 3.14159265)).rgb;
      col *= uTint; // a map whose day goes by (Hoshikawa Academy) tints its sky toward sunset and night
      if (uDusk > 0.0) { float f = max(dot(normalize(d.xz + 1e-4), normalize(uBodyDir.xz + 1e-4)), 0.0); col += uDusk * (vec3(1.0, 0.42, 0.16) * fall(-0.02, 0.34, el) * (0.3 + 0.7 * f * f) + vec3(0.42, 0.16, 0.34) * fall(0.0, 0.9, el) * 0.3); }
      if (uHorizon > 0.0) col = mix(col, uFogCol, fall(-0.01, uHorizon, el)); // the horizon melts into the map's fog
      #ifdef STARS
      {
        float vis = smoothstep(0.03, 0.3, d.y) * uStars;
        if (vis > 0.0) {
          vec3 p = d * 120.0, id = floor(p);
          float h = h3(id);
          if (h > uStarThr) {
            vec3 o = vec3(h3(id + 1.7), h3(id + 4.1), h3(id + 8.3)) - 0.5;
            float s = fall(0.0, mix(0.12, 0.22, h3(id + 2.2)), length(p - id - 0.5 - o * 0.5));
            float tw = 0.55 + 0.45 * sin(uTime * (1.2 + 3.5 * h3(id + 3.3)) + h * 40.0);
            col += uStarCol * mix(vec3(1.0), vec3(0.8, 0.86, 1.0), h3(id + 6.6)) * s * tw * vis * (0.45 + 0.55 * h3(id + 5.5));
          }
          #ifndef LITE
          p = d * 52.0; id = floor(p); h = h3(id + 31.0);
          if (h > 0.986) {
            vec3 o = vec3(h3(id + 1.3), h3(id + 4.7), h3(id + 8.9)) - 0.5;
            float s = fall(0.0, mix(0.1, 0.2, h3(id + 2.9)), length(p - id - 0.5 - o * 0.5));
            float tw = 0.7 + 0.3 * sin(uTime * (0.8 + 2.0 * h3(id + 3.9)) + h * 60.0);
            col += uStarCol * mix(vec3(1.0, 0.9, 0.8), vec3(0.8, 0.9, 1.0), h3(id + 7.1)) * s * tw * vis * 1.2;
          }
          #endif
        }
      }
      #endif
      #ifdef BEAMS
      for (int i = 0; i < 2; i++) { // searchlights swaying up from behind the horizon
        float fi = float(i), sw = sin(uTime * (0.23 + fi * 0.09) + fi * 2.3) * 0.55;
        vec3 base = vec3(cos(uExtra.x + fi * 0.9), 0.0, sin(uExtra.x + fi * 0.9));
        vec3 up = normalize(vec3(0.0, 1.0, 0.0) + vec3(base.z, 0.0, -base.x) * sw + base * 0.1);
        vec3 nrm = normalize(cross(base, up));
        float along = dot(d, up), off = abs(dot(d, nrm)), wdt = 0.012 + 0.03 * max(along, 0.0);
        col += uAccC * exp(-off * off / (wdt * wdt)) * smoothstep(-0.02, 0.2, along) * fall(0.55, 1.0, along) * step(0.0, dot(d, base) + 0.15) * 0.32;
      }
      #endif
      #ifdef AURORA
      if (d.y > 0.02) {
        vec3 acc = vec3(0.0);
        #ifdef LITE
        const int AN = 7;
        #else
        const int AN = 12;
        #endif
        for (int i = 0; i < AN; i++) {
          float fi = float(i) / float(AN), hgt = 1.0 + fi * 0.55;
          vec2 p = d.xz / (d.y + 0.15) * hgt * 0.13 + vec2(uTime * 0.0021, uTime * 0.0008);
          float n = nz(p).r;
          float band = fall(0.0, 0.045, abs(n - 0.5 - 0.04 * sin(uTime * 0.17 + p.x * 4.0)));
          float ray = 0.45 + 0.55 * nz(vec2(p.x * 6.0 + n * 2.0, fi * 0.4 + uTime * 0.006)).g;
          acc += mix(uAccA, uAccB, fi) * band * ray * (1.0 - fi * 0.8);
        }
        col += acc * (12.0 / float(AN)) * 0.13 * smoothstep(0.02, 0.22, d.y) * (0.85 + 0.15 * sin(uTime * 0.5));
      }
      #endif
      #ifdef SHAFTS
      { // daylight from very far above, in shafts
        float a = atan(d.z, d.x), s = nz0(vec2(a / 6.2831853 * 9.0 + sin(uTime * 0.05) * 0.15, uTime * 0.008)).g;
        col += uAccB * (pow(max(d.y, 0.0), 1.5) * smoothstep(0.45, 0.8, s) * 0.45 + pow(max(d.y, 0.0), 4.0) * 0.22);
      }
      #endif
      #ifdef BODY
      vec3 bX = normalize(cross(uBodyDir, vec3(0.0, 1.0, 0.0))), bY = cross(bX, uBodyDir);
      float bc = dot(d, uBodyDir), ba = acos(clamp(bc, -1.0, 1.0));
      vec2 bq = vec2(dot(d, bX), dot(d, bY)) / max(bc, 0.001) / uBodySize;
      float bt = ba / uBodyRad;
      #ifdef GLOW
      col += uBodyGlow * (0.5 * exp(-max(bt - 1.0, 0.0) * 3.5) + 0.12 * exp(-bt * 0.3)) * uBodyVis;
      #endif
      #ifdef HALO
      { float hr = (ba - 0.384) / (ba < 0.384 ? 0.012 : 0.04); col += (uBodyGlow * 0.3 + vec3(0.05, 0.0, -0.02) * step(ba, 0.384)) * exp(-hr * hr) * uBodyVis; col += uBodyGlow * 0.05 * step(ba, 0.384) * smoothstep(0.1, 0.38, ba); } // the 22-degree ring round a frozen moon (the sky inside it a shade lighter)
      #endif
      #ifdef TEXBODY
      if (bc > 0.0 && abs(bq.x) < 1.0 && abs(bq.y) < 1.0) { vec4 b = texture2D(tBody, bq * 0.5 + 0.5); col = mix(col, b.rgb, b.a * uBodyVis); }
      #endif
      #ifdef BLACKSUN
      {
        float ang = atan(bq.y, bq.x), st = nz0(vec2(ang / 6.2831853 * 6.0, uTime * 0.004)).r, ob = max(bt - 1.0, 0.0);
        col += (uBodyGlow * exp(-ob * (2.4 - st * 1.5)) * (0.7 + 0.7 * st) + uAccA * exp(-ob * 28.0) * 1.3) * step(1.0, bt);
        col = mix(col, vec3(0.008, 0.005, 0.004), fall(0.97, 1.03, bt));
      }
      #endif
      #ifdef EYE
      if (bc > 0.0 && abs(bq.y) < 1.0) { // the sky split open, and an eye in the wound
        float lens = 1.0 - bq.y * bq.y, ax = abs(bq.x);
        float lip = 0.44 * pow(lens, 0.8), open = uEye.z * 0.36 * pow(lens, 1.05);
        float fl = fall(lip * 0.75, lip * 0.75 + max(lip * 0.25, 0.002), ax);
        float tf = clamp((ax - open) / max(lip - open, 0.002), 0.0, 1.0);
        vec3 flesh = mix(vec3(0.78, 0.1, 0.05), vec3(0.14, 0.0, 0.01), smoothstep(0.1, 0.9, tf)) * (0.75 + 0.5 * nz0(bq * 0.4 + uTime * 0.004).r);
        col += vec3(0.6, 0.05, 0.02) * exp(-max(ax - lip, 0.0) * 14.0) * smoothstep(0.0, 0.2, lens) * 0.3;
        col = mix(col, flesh, fl);
        if (ax < open + 0.01) {
          vec2 a = vec2(bq.x, bq.y * uBodySize.y / uBodySize.x), c = vec2(uEye.x * 0.22, uEye.y * 1.3);
          float r = length(a - c);
          vec3 eye = mix(vec3(0.62, 0.48, 0.3), vec3(0.2, 0.03, 0.02), smoothstep(0.3, 1.2, abs(a.x) * 2.0 + abs(a.y) * 0.25));
          eye += vec3(0.35, 0.0, 0.0) * smoothstep(0.82, 0.95, nz0(a * 0.3).b);
          vec3 ic = mix(vec3(1.0, 0.62, 0.08), vec3(0.55, 0.02, 0.0), smoothstep(0.08, 0.7, r)) * (0.75 + 0.5 * nz0(vec2(atan(a.y - c.y, a.x - c.x) / 6.2831853 * 3.0, r * 0.6)).g);
          eye = mix(eye, ic, fall(0.7, 0.76, r));
          float qx = (a.x - c.x) / (0.09 + uEye.w * 0.2), qy = (a.y - c.y) / 0.6;
          eye *= smoothstep(0.8, 1.0, qx * qx + qy * qy);
          col = mix(col, eye * (1.0 + uFlash), fall(open * 0.8, open + 0.01, ax));
        }
      }
      #endif
      #endif
      #ifdef MILKY
      { // the river of heaven (Tasogare Crossing on Tanabata night), and Orihime and Hikoboshi either side of it
        float mv = uMilky * smoothstep(0.0, 0.25, d.y);
        if (mv > 0.0) {
          vec3 n = vec3(0.9207, 0.1501, 0.3603), u = normalize(cross(n, vec3(0.0, 1.0, 0.0))), v = cross(n, u);
          float b = dot(d, n), a = atan(dot(d, v), dot(d, u));
          vec2 q = vec2(a * 1.6, b * 7.0);
          float cl = nz(q * 0.35 + 0.1).r * 0.6 + nz(q * 1.1 + 0.37).g * 0.4;
          float w = 0.12 + 0.05 * sin(a * 2.0 + 1.0), band = exp(-b * b / (w * w));
          float rq = (b - 0.02 * sin(a * 3.0)) / 0.026, rift = 1.0 - 0.75 * exp(-rq * rq) * smoothstep(-0.2, 0.6, sin(a + 0.6)); // (the dark lane down the middle)
          col += uMilkyA * band * (0.2 + 0.8 * cl * cl) * rift * mv * 0.5;
          vec3 p = d * 300.0, id = floor(p); float h = h3(id + 77.0);
          if (h > mix(0.996, 0.94, band * cl)) { vec3 o = vec3(h3(id + 1.9), h3(id + 4.4), h3(id + 8.8)) - 0.5; col += uMilkyB * fall(0.0, 0.2, length(p - id - 0.5 - o * 0.5)) * band * mv * (0.55 + 0.45 * sin(uTime * 2.0 + h * 50.0)); }
          float kv = max(dot(d, normalize(vec3(-0.469, 0.879, 0.084))), 0.0), ka = max(dot(d, normalize(vec3(-0.107, 0.653, 0.75))), 0.0);
          col += (vec3(0.85, 0.92, 1.0) * (pow(kv, 400000.0) * 3.0 + pow(kv, 8000.0) * 0.16) + vec3(1.0, 0.95, 0.86) * (pow(ka, 400000.0) * 2.6 + pow(ka, 8000.0) * 0.14) * (0.85 + 0.15 * sin(uTime * 3.1))) * mv;
        }
      }
      #endif
      #ifdef METEORS
      #ifdef MILKY
      float mVis = clamp(uStars * 1.5, 0.0, 1.0); // (no falling stars in a sunset)
      #else
      float mVis = 1.0;
      #endif
      for (int i = 0; i < 3; i++) { // now and then a star falls
        float fi = float(i), per = 5.0 + fi * 3.3, k = uTime / per + fi * 0.37, cyc = floor(k), ph = fract(k);
        if (ph < 0.11) {
          vec3 s0 = normalize(vec3(h2(vec2(cyc, fi)) - 0.5, 0.3 + 0.45 * h2(vec2(cyc, fi + 3.0)), h2(vec2(cyc + 1.7, fi)) - 0.5));
          vec3 fall3 = normalize(normalize(cross(s0, vec3(0.0, 1.0, 0.0))) * sign(h2(vec2(cyc, 9.0 + fi)) - 0.5) + vec3(0.0, -0.55, 0.0));
          float t = ph / 0.11;
          vec3 head = normalize(s0 + fall3 * t * 0.45), tail = normalize(s0 + fall3 * max(t * 0.45 - 0.16, 0.0));
          vec3 ab = head - tail; float u = clamp(dot(d - tail, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
          col += uAccA * fall(0.0, 0.003, length(d - tail - ab * u)) * u * u * sin(t * 3.14159) * 1.8 * mVis;
        }
      }
      #endif
      #ifdef JELLY
      for (int i = 0; i < 5; i++) { // things that glow, drifting far off
        float fi = float(i), a = fi * 1.257 + uTime * (0.006 + fi * 0.002), e = 0.03 + 0.2 * (0.5 + 0.5 * sin(uTime * 0.03 + fi * 2.1));
        vec3 c = vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a));
        float g = max(dot(d, c), 0.0), pulse = 0.55 + 0.45 * sin(uTime * (0.8 + fi * 0.13) + fi);
        col += mix(uAccA, uAccC, fract(fi * 0.37 + 0.2)) * (pow(g, 5000.0) * 1.4 + pow(g, 300.0) * 0.18) * pulse;
      }
      #endif
      #ifdef CLOUDS
      if (d.y > 0.0) {
        vec2 cp = d.xz / (d.y + 0.07) * uCloudScale, w = uWind * uTime;
        float n = nz(cp * 0.05 + w).r * 0.62;
        #ifndef LITE
        n += nz(cp * 0.14 + w * 1.8).g * 0.38;
        #else
        n += 0.19;
        #endif
        float n2 = nz(cp * 0.05 + w + vec2(0.012, 0.006)).r;
        float c = smoothstep(uCover, uCover + 0.2, n) * smoothstep(0.0, 0.16, d.y) * uCloudAmt;
        vec3 cc = mix(uCloudDark, uCloudLit, clamp(0.35 + (n2 - n * 1.6 + 0.62) * 2.2 + 0.35 * (1.0 - c), 0.0, 1.0));
        #ifdef BODY
        cc += uBodyGlow * pow(max(bc, 0.0), 26.0) * 0.8 * (1.0 - c * 0.4) * uBodyVis;
        #endif
        cc += uFlashCol * uFlash * (0.5 + 0.5 * c);
        col = mix(col, cc, c);
      }
      #endif
      #ifdef VORTEX
      if (d.y > 0.2) { // a storm of fire turning overhead (over the clouds: it is the storm), a burning eye in its middle
        float r = acos(clamp(d.y, -1.0, 1.0)), a = atan(d.z, d.x);
        float sp = a / 6.2831853 - log(r + 0.03) * 0.42 + uTime * 0.011;
        float v = nz0(vec2(sp * 2.0, r * 0.8 - uTime * 0.018)).r * 0.62 + nz0(vec2(sp * 5.0, r * 2.2 - uTime * 0.04)).g * 0.38;
        float arm = smoothstep(0.44, 0.74, v) * fall(0.5, 1.3, r), core = fall(0.0, 0.42, r);
        col = mix(col, vec3(0.03, 0.0, 0.0), fall(0.25, 0.9, r) * (1.0 - arm) * 0.6); // the dark throat between the arms
        col = mix(col, mix(uAccA, uAccB, smoothstep(0.55, 0.85, v)) * (0.7 + 0.6 * v), arm * 0.85);
        col += uAccB * core * core * (0.55 + 0.2 * sin(uTime * 1.7) + 0.3 * v) + vec3(1.0, 0.9, 0.6) * fall(0.0, 0.06, r) * 0.6;
        col += uFlashCol * uFlash * arm * 0.5;
      }
      #endif
      #ifdef SNOW
      for (int i = 0; i < 3; i++) { // marine snow sinking through the dark
        float fi = float(i), sc = 24.0 + fi * 20.0;
        vec3 p = d * sc + vec3(sin(uTime * 0.07 + fi) * 0.6, uTime * (0.2 + fi * 0.09), cos(uTime * 0.05 + fi) * 0.6), id = floor(p);
        float h = h3(id + fi * 7.0);
        if (h > 0.8) { vec3 o = vec3(h3(id + 1.3), h3(id + 2.9), h3(id + 5.3)) - 0.5; col += uAccB * fall(0.0, 0.1 + fi * 0.025, length(p - id - 0.5 - o * 0.6)) * (0.22 + fi * 0.13); }
      }
      #endif
      col += uFlashCol * uFlash * 0.1;
      #ifdef GLASS
      { // old dirty glass, rain running down it
        vec2 gp = vec2(vWorld.x + vWorld.z, vWorld.y);
        col = mix(col, uGlassTint, smoothstep(0.3, 0.85, nz(gp * 0.3).g) * uGlass);
        #ifdef RAIN
        col += vec3(0.06, 0.06, 0.07) * smoothstep(0.8, 0.97, nz(vec2(gp.x * 1.7, gp.y * 0.45 + uTime * 0.3)).b);
        #endif
      }
      #endif
      gl_FragColor = vec4(col, 1.0);
      #ifdef USE_FOG
      { // (a window glows through the dark a little more than the wall round it)
        #ifdef FOG_EXP2
        float ff = 1.0 - exp(-fogDensity * fogDensity * vDepth * vDepth);
        #else
        float ff = smoothstep(fogNear, fogFar, vDepth);
        #endif
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, ff * 0.8);
      }
      #endif
    }`;

  // ---------------- every map's sky ----------------
  // paint: the panorama, in elevation and azimuth. body: what hangs in it ('win': where most windows look). acc: accent
  // colours for the parts that need them. Everything else switches on a part of the shader.
  const SUN_TOWN = azOf(-0.9, 0.35), SUN_SAKURA = azOf(0.85, -0.5);
  const MOON_CARN = [azOf(-0.55, -0.75), elOf(-0.55, 0.32, -0.75)], MOON_HELL = [azOf(-0.55, -0.72), elOf(-0.55, 0.42, -0.72)];
  const SUN_GAKUEN = azOf(-0.42, 0.72), SUN_GAKUEN_EL = elOf(-0.42, 0.55, 0.72); // (js/gakuen.js lights the school from the same sun)
  const MOON_HARV = azOf(-0.55, -0.76); // (js/harvest.js lights the farm from the same moon)
  const SUN_TASO = azOf(-0.86, -0.4), MOON_TASO = azOf(0.45, 0.55); // (js/tasogare.js lights the town from the same sun, then the same moon)
  const MOON_BAY = azOf(0.85, -0.5); // (js/bayou.js lights the river from the same moon, ahead of the boat and a little to port)
  const CFG = {
    mansion: {
      name: 'blood moon storm', window: 'gothic', glass: [0x0a0506, 0.32], rain: true,
      paint(V) {
        V.grad([[1.57, '#050102'], [0.9, '#090204'], [0.45, '#180508'], [0.18, '#2c0a0c'], [0.06, '#3a1010'], [0.0, '#1c0808'], [-0.05, '#0b0606'], [-1.57, '#050303']]);
        V.streaks(40, 0.02, 0.3, '18,3,5', 0.7, [0.2, 0.7], [0.01, 0.04]);
        V.streaks(18, 0.04, 0.2, '90,20,22', 0.18, [0.15, 0.4], [0.005, 0.012]);
        const hills = wave(11, 6, 2); V.ridge((a) => 0.018 + hills(a) * 0.012, '#060203');
        deadTrees(V, 34, '#040102', 0.025, 0.07);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#ff9a6a', mid: '#d8402a', lo: '#6a0c08', sea: '110,12,6', rim: 'rgba(255,170,140,0.7)', seed: 3 }), az: 'win', el: 0.12, cardEl: 0.42, rad: 0.05, glow: 0xb02414 },
      stars: [0.975, 0.5, 0xffd0c8], clouds: { dark: 0x0b0305, lit: 0x45121a, cover: 0.47, scale: 1, wind: [0.0035, 0.0012] },
      flash: { col: 0xd8c8ff, every: [6, 14], thunder: 0.5, lit: 1.4 }, sil: 'mansion',
    },
    school: {
      name: 'black sun', window: 'school', glass: [0x0a1010, 0.28],
      paint(V) {
        V.grad([[1.57, '#020405'], [0.8, '#040809'], [0.35, '#08100f'], [0.12, '#0c1816'], [0.03, '#12221f'], [0.0, '#0a1412'], [-0.05, '#060909'], [-1.57, '#030404']]);
        V.streaks(14, 0.05, 0.35, '30,60,52', 0.12, [0.3, 0.8], [0.004, 0.01]);
        houses(V, 60, '#030505', 'rgba(220,190,90,0.7)', 0.01, 0.03, { spire: true });
        const hills = wave(23, 5, 2); V.ridge((a) => 0.006 + hills(a) * 0.005, '#030505');
      },
      body: { kind: 'blacksun', az: 'win', el: 0.12, cardEl: 0.55, rad: 0.07, glow: 0xb8aa88 },
      acc: [0xfff4d8], stars: [0.955, 0.9, 0xd8ffe8], meteors: true, sil: 'school',
    },
    forest: {
      name: 'the halo moon', horizon: 0.05,
      paint(V) {
        V.grad([[1.57, '#020304'], [0.9, '#03070a'], [0.4, '#06100f'], [0.15, '#0a1614'], [0.04, '#0c1612'], [0.0, '#070b09'], [-0.04, '#050807'], [-1.57, '#030403']]);
        V.streaks(24, 0.0, 0.09, '40,62,56', 0.22, [0.2, 0.6], [0.01, 0.03]);
        const t1 = wave(5, 7, 9), t2 = wave(6, 7, 13);
        V.ridge((a) => 0.035 + t1(a) * 0.02 + Math.abs(Math.sin(a * 61)) * 0.02, '#030605', 1);
        V.ridge((a) => 0.02 + t2(a) * 0.012 + Math.abs(Math.sin(a * 97 + 1)) * 0.018, '#020403', 1);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#f4fff0', mid: '#c8d8c4', lo: '#7a8a78', sea: '110,130,115', seed: 5 }), az: azOf(0.4, -0.7), el: 0.62, rad: 0.06, glow: 0x6a8a7a, halo: true },
      stars: [0.965, 0.7, 0xe0f0ff], clouds: { dark: 0x0a1412, lit: 0x5a7068, cover: 0.58, scale: 1.3, wind: [0.0012, 0.0006] }, sil: 'forest',
    },
    town: {
      name: 'fallout dusk', cardAz: SUN_TOWN + 0.35,
      paint(V) {
        V.grad([[1.57, '#06040c'], [0.9, '#0e0818'], [0.45, '#2a1430'], [0.2, '#5a2238'], [0.08, '#8a3a34'], [0.02, '#b8602c'], [0.0, '#6a3a2c'], [-0.03, '#2a1c20'], [-1.57, '#120c0c']]);
        V.glow(SUN_TOWN, 0.04, 1.5, 0.38, '240,130,60', 0.55); V.glow(SUN_TOWN, 0.0, 0.6, 0.08, '255,200,120', 0.7);
        V.glow(SUN_TOWN + PI, 0.06, 1.6, 0.3, '90,50,110', 0.35);
        V.glow(azOf(230, -190), 0.08, 0.35, 0.2, '120,255,120', 0.12, 'lighter'); // the sky over the blast is the wrong colour
        V.streaks(30, 0.03, 0.3, '200,90,50', 0.3, [0.2, 0.6], [0.006, 0.02]);
        V.streaks(20, 0.05, 0.35, '60,24,44', 0.5, [0.2, 0.6], [0.01, 0.03]);
      },
      body: { kind: 'glow', az: SUN_TOWN, el: 0.06, rad: 0.05, glow: 0xa04a20 },
      stars: [0.985, 0.4, 0xffe0d0], clouds: { dark: 0x2a1418, lit: 0xe08a4a, cover: 0.55, scale: 1, wind: [0.0009, 0.0004] }, sil: 'town',
    },
    sakura: {
      name: 'crimson moonrise', cardAz: SUN_SAKURA + PI,
      paint(V) {
        V.grad([[1.57, '#18163a'], [0.9, '#262250'], [0.5, '#544680'], [0.25, '#a476a6'], [0.1, '#dea0b8'], [0.03, '#eab4c2'], [0.0, '#d4a4b4'], [-1.57, '#6a5060']]);
        V.glow(SUN_SAKURA, 0.08, 1.3, 0.42, '255,200,170', 0.5); V.glow(SUN_SAKURA + PI, 0.1, 1.2, 0.35, '200,120,200', 0.3);
        V.streaks(26, 0.04, 0.35, '255,190,210', 0.3, [0.25, 0.7], [0.006, 0.02]);
        const far = wave(31, 5, 3); V.ridge((a) => 0.012 + far(a) * 0.012, 'rgba(150,110,150,0.55)');
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#fff0f4', mid: '#f0b8c8', lo: '#b8607a', sea: '190,100,130', rim: 'rgba(255,80,110,0.6)', seed: 9 }), az: SUN_SAKURA + PI, el: 0.36, rad: 0.1, glow: 0xc05070 },
      stars: [0.985, 0.35, 0xfff0f8], clouds: { dark: 0x6a4a7a, lit: 0xffc8d8, cover: 0.62, scale: 1.1, wind: [0.001, 0.0005] }, lanterns: true, sil: 'sakura',
    },
    carnival: {
      name: 'fireworks over the pier', cardAz: MOON_CARN[0],
      paint(V) {
        V.grad([[1.57, '#04020a'], [0.9, '#0a0618'], [0.45, '#1a0c2e'], [0.2, '#2e1440'], [0.08, '#4a1c48'], [0.02, '#5a2244'], [0.0, '#2a1230'], [-0.03, '#140a1e'], [-1.57, '#050308']]);
        V.glow(MOON_CARN[0] + PI, 0.02, 1.4, 0.12, '200,60,140', 0.3);
        V.streaks(30, 0.03, 0.3, '70,30,90', 0.35, [0.2, 0.6], [0.008, 0.025]);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#fff0d8', mid: '#f0c090', lo: '#b8704a', sea: '170,100,70', rim: 'rgba(255,200,150,0.5)', seed: 13 }), az: MOON_CARN[0], el: MOON_CARN[1], rad: 0.09, glow: 0x9a5a40 },
      acc: [0, 0, 0xc8b8ff], stars: [0.96, 0.8, 0xe8e0ff], clouds: { dark: 0x140a1e, lit: 0x7a3a6a, cover: 0.6, scale: 1.1, wind: [0.0014, 0.0005] },
      beams: MOON_CARN[0] + 2.4, fireworks: true, sil: 'carnival',
    },
    abattoir: {
      name: 'furnace smog', window: 'factory', glass: [0x1a1208, 0.55],
      paint(V) {
        V.grad([[1.57, '#0a0503'], [0.9, '#140a05'], [0.4, '#2a1608'], [0.15, '#4a260c'], [0.05, '#6a3810'], [0.0, '#3a1e0a'], [-0.05, '#0c0606'], [-1.57, '#060303']]);
        chimneys(V, 14, '#080403', '40,26,18', 'rgba(255,150,60,0.8)');
        V.streaks(30, 0.02, 0.2, '120,60,20', 0.2, [0.2, 0.6], [0.01, 0.03]);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#f0a050', mid: '#b86a28', lo: '#5a2a0a', sea: '90,40,10', seed: 17 }), az: 'win', el: 0.2, cardEl: 0.5, rad: 0.06, glow: 0x8a4a14 },
      clouds: { dark: 0x1a0d06, lit: 0x8a4a1a, cover: 0.38, scale: 0.8, wind: [0.002, 0.0008] }, sil: 'abattoir',
    },
    asylum: {
      name: 'the moon too close', window: 'barred', glass: [0x0c140e, 0.42],
      paint(V) {
        V.grad([[1.57, '#030504'], [0.9, '#060a08'], [0.4, '#0c1410'], [0.15, '#142018'], [0.04, '#1a2a20'], [0.0, '#0e1612'], [-0.05, '#070a08'], [-1.57, '#040504']]);
        const wall = wave(41, 4, 2); V.ridge((a) => 0.01 + wall(a) * 0.004, '#030504');
        deadTrees(V, 20, '#030504', 0.03, 0.06);
        houses(V, 10, '#030504', 'rgba(200,255,200,0.5)', 0.02, 0.035, { flat: true });
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#eefff0', mid: '#b8ccb8', lo: '#5a6a5a', sea: '90,110,95', craters: 90, seed: 19 }), az: 'win', el: 0.22, cardEl: 0.3, rad: 0.27, glow: 0x4a6a54, breathe: true },
      stars: [0.98, 0.4, 0xd8ffe0], clouds: { dark: 0x050806, lit: 0x2a3a30, cover: 0.56, scale: 0.9, wind: [0.006, 0.002] }, sil: 'asylum',
    },
    hellmouth: {
      name: 'the maelstrom', cardAz: MOON_HELL[0] + 0.4,
      paint(V) {
        V.grad([[1.57, '#080000'], [0.9, '#120101'], [0.45, '#3a0503'], [0.2, '#6a0c06'], [0.06, '#a8200a'], [0.01, '#c03010'], [0.0, '#6a1006'], [-0.03, '#2a0604'], [-1.57, '#120202']]);
        for (let i = 0; i < 40; i++) V.glow(V.r() * TAU - PI, V.r() * 0.04, 0.05 + V.r() * 0.12, 0.01 + V.r() * 0.03, '255,90,20', 0.3);
        V.streaks(40, 0.03, 0.4, '16,2,2', 0.6, [0.2, 0.6], [0.01, 0.04]);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#ff9070', mid: '#d22812', lo: '#6a0604', sea: '100,0,0', rim: 'rgba(255,120,80,0.5)', seed: 23 }), az: MOON_HELL[0], el: MOON_HELL[1], rad: 0.11, glow: 0xb01a08 },
      acc: [0x5a0602, 0xffa030], clouds: { dark: 0x0a0101, lit: 0x5a0c06, cover: 0.52, scale: 1, wind: [0.002, 0.0009] }, vortex: true, flashCol: 0xffd8c8, sil: 'hellmouth',
    },
    gehenna: {
      name: 'the eye above', cardAz: MOON_HELL[0],
      paint(V) {
        V.grad([[1.57, '#000000'], [0.8, '#030000'], [0.4, '#0c0101'], [0.12, '#2a0403'], [0.03, '#3a0604'], [0.0, '#140101'], [-0.03, '#0a0202'], [-1.57, '#030000']]);
        V.x.lineCap = 'round'; V.x.lineJoin = 'round';
        const vein = (az, el, wdt, n, depth) => { // veins across the sky, as if it were the inside of something
          const pts = [[az, el]];
          for (let k = 0; k < n; k++) {
            az += (V.r() - 0.5) * 0.12; el += (V.r() - 0.55) * 0.08; pts.push([az, el]);
            if (depth < 3 && V.r() < 0.16) vein(az, el, wdt * 0.6, Math.max(2, ((n - k) * 0.6) | 0), depth + 1);
          }
          V.line(pts, `rgba(150,12,10,${0.22 + V.r() * 0.2})`, wdt * V.px);
        };
        for (let i = 0; i < 26; i++) vein(V.r() * TAU - PI, 0.08 + V.r() * 0.9, 2 + V.r() * 3, 14, 0);
        V.glow(MOON_HELL[0] + PI, 0.02, 1.8, 0.1, '120,8,6', 0.35);
      },
      body: { kind: 'eye', az: MOON_HELL[0], el: MOON_HELL[1], size: [0.1, 0.3], rad: 0.1, glow: 0x6a0806 },
      clouds: { dark: 0x050000, lit: 0x3a0402, cover: 0.6, scale: 1, wind: [0.0008, 0.0004] }, flashCol: 0xff5a48, sil: 'gehenna',
    },
    nowhere: { flat: true, cardAz: 0.4, sil: 'nowhere', paint(V) { V.grad([[1.57, '#b9bdc0'], [0.3, '#b4b8bb'], [0.0, '#c0c4c7'], [-1.57, '#d2d5d7']]); } },
    vesper: {
      name: 'neon thunderhead', cardAz: azOf(-0.7, -0.5),
      paint(V) {
        V.grad([[1.57, '#05040c'], [0.9, '#0a0716'], [0.45, '#160d2a'], [0.2, '#2c1440'], [0.08, '#4a1a48'], [0.0, '#5a1c3e'], [-0.05, '#1c0e20'], [-1.57, '#08060c']]);
        for (const [a, c, k] of [[0.3, '255,50,110', 0.4], [1.5, '150,60,255', 0.4], [2.7, '255,120,50', 0.3], [3.9, '60,120,255', 0.36], [5.2, '255,40,80', 0.42]]) V.glow(a, 0.0, 0.9, 0.16, c, k); // the city's own light on the underside of the storm
        V.streaks(46, 0.08, 0.7, '20,12,34', 0.5, [0.3, 0.9], [0.015, 0.05]); V.streaks(16, 0.04, 0.3, '190,70,130', 0.16, [0.2, 0.6], [0.008, 0.02]);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#ffe8ec', mid: '#d8a8b8', lo: '#7a5a70', sea: '110,70,90', crescent: 'rgba(10,6,16,0.9)', rim: 'rgba(255,255,255,0)', seed: 47 }), az: azOf(-0.7, -0.5), el: 0.62, rad: 0.05, glow: 0x8a4a7a },
      stars: [0.985, 0.35, 0xd8d0ff], clouds: { dark: 0x0a0716, lit: 0x4a2a5c, cover: 0.62, scale: 1, wind: [0.007, 0.002] }, flash: { col: 0xc8b8ff, every: [16, 38], thunder: 0.5, lit: 1.4 }, flashCol: 0xc8b8ff, sil: 'vesper',
    },
    ravenmoor: {
      name: 'storm of ravens', cardAz: azOf(-0.7, -0.5),
      paint(V) {
        V.grad([[1.57, '#020304'], [0.9, '#05070a'], [0.4, '#0a0d12'], [0.15, '#12161d'], [0.04, '#171c24'], [0.0, '#141820'], [-0.03, '#161a21'], [-1.57, '#08090c']]);
        V.glow(0.8, 0.02, 1.0, 0.12, '200,80,30', 0.32); V.glow(0.8, 0.0, 0.4, 0.04, '255,140,60', 0.4); // something burns past the hills
        for (let i = 0; i < 8; i++) V.glow(0.65 + V.r() * 0.3, 0.05 + i * 0.03, 0.08 + i * 0.02, 0.02 + i * 0.006, '20,16,16', 0.6);
        V.streaks(30, 0.02, 0.25, '30,36,46', 0.5, [0.2, 0.6], [0.01, 0.03]);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#f4f8ff', mid: '#c8d0e0', lo: '#7a8494', sea: '120,128,140', crescent: 'rgba(6,8,12,0.97)', rim: 'rgba(255,255,255,0)', seed: 29 }), az: azOf(-0.7, -0.5), el: 0.55, rad: 0.06, glow: 0x5a6a8a },
      stars: [0.98, 0.5, 0xd8e0ff], clouds: { dark: 0x07090c, lit: 0x2a3240, cover: 0.45, scale: 1, wind: [0.004, 0.0015] }, flashCol: 0xd0dcff, ravens: true, sil: 'ravenmoor',
    },
    nattmark: {
      name: 'aurora of the dead', cardAz: 0.6,
      paint(V) {
        V.grad([[1.57, '#010204'], [0.9, '#02040a'], [0.4, '#050810'], [0.15, '#080c14'], [0.03, '#0c1018'], [0.0, '#0a0c12'], [-0.03, '#08090c'], [-1.57, '#040406']]);
        V.glow(0.6, 0.05, 1.6, 0.2, '20,120,80', 0.2);
        const far = wave(53, 5, 3); V.ridge((a) => 0.008 + far(a) * 0.008, '#050608');
      },
      acc: [0x18ff9a, 0x9a30ff], stars: [0.93, 1.1, 0xe8f0ff], aurora: true, sil: 'nattmark',
    },
    kaltenberg: {
      name: 'frost moon', cardAz: azOf(-0.5, -0.67),
      paint(V) {
        V.grad([[1.57, '#02040a'], [0.9, '#050a14'], [0.4, '#0c1424'], [0.15, '#162034'], [0.04, '#1c2638'], [0.0, '#161c28'], [-0.03, '#131720'], [-1.57, '#0a0c10']]);
        const alp = wave(61, 7, 3), peak = (a) => 0.03 + alp(a) * 0.04 + Math.abs(Math.sin(a * 23)) * 0.012;
        V.ridge(peak, '#0c1018');
        const x = V.x; x.strokeStyle = 'rgba(160,180,220,0.35)'; x.lineWidth = 2 * V.px; x.beginPath(); // snow on the high ridges
        for (let p = 0; p <= V.w; p += 2) { const e = peak(V.az0 + p / V.kx); if (e > 0.05) { x.moveTo(p, V.Y(e)); x.lineTo(p, V.Y(e) + 3 * V.px); } }
        x.stroke();
        V.streaks(30, 0.03, 0.3, '110,130,170', 0.18, [0.2, 0.6], [0.008, 0.02]);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#ffffff', mid: '#d0dcf0', lo: '#7a88a8', sea: '120,136,170', seed: 31 }), az: azOf(-0.5, -0.67), el: 0.42, rad: 0.075, glow: 0x6a7aa8, halo: true },
      stars: [0.96, 0.8, 0xe8f0ff], clouds: { dark: 0x0e1420, lit: 0x6a7a98, cover: 0.55, scale: 1.1, wind: [0.0016, 0.0006] }, sleigh: true, sil: 'kaltenberg',
    },
    slackwater: { // a hot night over the bay: the city's pink and orange on the underside of thunderheads, a low yellow moon, lightning too far off to hear
      name: 'heat lightning', cardAz: azOf(0.3, 0.84),
      paint(V) {
        V.grad([[1.57, '#070818'], [0.9, '#0c0c24'], [0.5, '#171338'], [0.25, '#2c1c4c'], [0.1, '#54285c'], [0.03, '#8a3e5e'], [0.0, '#a04c58'], [-0.03, '#3a2038'], [-1.57, '#0a0a14']]);
        for (const [x, z, c, k] of [[60, 150, '255,110,120', 0.42], [-90, 130, '255,150,70', 0.3], [-60, -20, '60,210,210', 0.16], [40, -60, '255,80,150', 0.26], [100, 20, '255,120,80', 0.22]]) V.glow(azOf(x, z), 0.0, 0.95, 0.15, c, k); V.glow(azOf(0.3, 0.84), 0.46, 0.7, 0.42, '255,206,150', 0.2);
        V.streaks(34, 0.05, 0.5, '30,16,44', 0.42, [0.3, 0.9], [0.012, 0.04]); V.streaks(18, 0.02, 0.24, '255,120,120', 0.16, [0.2, 0.7], [0.006, 0.02]);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#fff2d8', mid: '#f0cf98', lo: '#a87850', sea: '150,110,70', seed: 26 }), az: azOf(0.3, 0.84), el: 0.46, rad: 0.062, glow: 0x9a6a58 },
      stars: [0.975, 0.5, 0xffeedd], clouds: { dark: 0x140e28, lit: 0x9a5470, cover: 0.52, scale: 1.05, wind: [0.0012, 0.0006] }, flash: { col: 0xffc8d8, every: [9, 22], thunder: 0.12, lit: 0.8 }, flashCol: 0xffc8d8, sil: 'slackwater',
    },
    juniper: { // the last clear hour before the next front: a hard small moon, a green ribbon of northern light, the glow of a town that is not there any more
      name: 'the night before', cardAz: azOf(-26, 20) + 0.5,
      paint(V) {
        V.grad([[1.57, '#02040c'], [0.9, '#050a18'], [0.45, '#0a1428'], [0.2, '#14223c'], [0.08, '#1e2f4c'], [0.02, '#2a3a54'], [0.0, '#202c40'], [-0.03, '#182338'], [-1.57, '#0c1220']]);
        V.glow(azOf(2, 60), 0.0, 1.0, 0.16, '255,150,80', 0.22); V.glow(azOf(-26, 20), 0.42, 0.9, 0.5, '120,160,230', 0.22);
        for (let i = 0; i < 3; i++) V.glow(azOf(20, -60) + i * 0.5 - 0.4, 0.34 + i * 0.05, 0.55, 0.16, i === 1 ? '70,220,160' : '50,150,170', 0.12, 'lighter');
        V.streaks(26, 0.03, 0.26, '90,110,160', 0.2, [0.2, 0.6], [0.006, 0.02]); const far = wave(67, 6, 3); V.ridge((a) => 0.02 + far(a) * 0.022, '#111a2c');
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#ffffff', mid: '#dfe6f4', lo: '#8a98b4', sea: '128,142,172', seed: 43 }), az: azOf(-26, 20), el: 0.62, rad: 0.06, glow: 0x5a72a8, halo: true },
      stars: [0.95, 0.9, 0xeaf2ff], clouds: { dark: 0x101a2e, lit: 0x5c74a0, cover: 0.42, scale: 1.1, wind: [0.0014, 0.0005] }, sil: 'juniper',
    },
    gakuen: { // a clear spring afternoon: soft clouds, the sun a little low, blue mountains far off, pink haze at the horizon
      name: 'spring afternoon', cardAz: SUN_GAKUEN + 0.6, horizon: 0.03,
      paint(V) {
        V.grad([[1.57, '#4e8ed8'], [0.9, '#6aa6e6'], [0.5, '#90c0f0'], [0.25, '#bcd8f4'], [0.1, '#e8dcec'], [0.03, '#ffe2ea'], [0.0, '#f4dae2'], [-0.04, '#e6d2d8'], [-1.57, '#c4b4ba']]);
        V.glow(SUN_GAKUEN, SUN_GAKUEN_EL, 1.0, 0.6, '255,244,220', 0.45); V.glow(SUN_GAKUEN, 0.08, 1.6, 0.16, '255,214,206', 0.35);
        V.streaks(16, 0.1, 0.45, '255,255,255', 0.4, [0.3, 0.8], [0.008, 0.02]);
        const far = wave(23, 5, 3); V.ridge((a) => 0.022 + far(a) * 0.02, 'rgba(126,150,196,0.7)');
        const near = wave(57, 7, 4); V.ridge((a) => 0.009 + near(a) * 0.01, 'rgba(112,148,132,0.75)');
      },
      body: { kind: 'glow', az: SUN_GAKUEN, el: SUN_GAKUEN_EL, rad: 0.04, glow: 0xfff0d0 },
      stars: [0.962, 0, 0xf0f4ff], // (none by day: the school's day goes by, and they come out at night, js/gakuen.js)
      clouds: { dark: 0xc4d0e4, lit: 0xffffff, cover: 0.36, scale: 1.25, wind: [0.0012, 0.0005] }, sil: 'gakuen',
    },
    tasogare: { // a summer evening on Tanabata: the sun low over the river, long clouds lit from underneath, the pink belt opposite; later the Milky Way
      name: 'tanabata sunset', cardAz: SUN_TASO + 0.35, horizon: 0.03,
      paint(V) {
        V.grad([[1.57, '#3a5a9a'], [0.9, '#5a78b6'], [0.5, '#8a9ece'], [0.28, '#c4b4d0'], [0.15, '#eec4ae'], [0.07, '#ffc894'], [0.025, '#ffb070'], [0.0, '#f2a070'], [-0.04, '#c88a70'], [-1.57, '#6a4a48']]);
        V.glow(SUN_TASO, 0.24, 0.9, 0.5, '255,222,160', 0.5); V.glow(SUN_TASO, 0.05, 2.2, 0.16, '255,168,96', 0.5); // the sun, and its glow all along the horizon
        V.glow(SUN_TASO + PI, 0.09, 2.2, 0.13, '226,156,196', 0.32); // the pink belt in the east
        V.streaks(20, 0.06, 0.38, '255,186,140', 0.42, [0.25, 0.8], [0.006, 0.018]);
        const far = wave(41, 5, 3); V.ridge((a) => 0.02 + far(a) * 0.02, 'rgba(122,100,150,0.72)');
        const near = wave(73, 7, 4); V.ridge((a) => 0.008 + near(a) * 0.008, 'rgba(92,70,110,0.8)');
      },
      body: { kind: 'glow', az: SUN_TASO, el: 0.24, cardEl: 0.3, rad: 0.045, glow: 0xffc070 },
      acc: [0xfff4e8], stars: [0.958, 0, 0xfff4e8], meteors: true, milky: [0xb4c0ff, 0xfff4e8], // (no stars yet: they come out with the waves)
      clouds: { dark: 0xb08a8a, lit: 0xffd0a0, cover: 0.42, scale: 1.2, wind: [0.001, 0.0004] }, sil: 'tasogare',
    },
    harvest: {
      name: 'harvest moon', cardAz: MOON_HARV + 0.4, horizon: 0.04,
      paint(V) {
        V.grad([[1.57, '#05040c'], [0.9, '#0a0818'], [0.45, '#1a1230'], [0.2, '#3a2038'], [0.08, '#6a3428'], [0.02, '#8a4a24'], [0.0, '#3a2418'], [-0.04, '#1a1210'], [-1.57, '#0a0808']]);
        V.glow(MOON_HARV, 0.25, 1.2, 0.5, '255,140,50', 0.35); V.glow(MOON_HARV, 0.02, 1.6, 0.1, '255,120,40', 0.3);
        V.streaks(22, 0.05, 0.3, '120,60,50', 0.3, [0.2, 0.6], [0.008, 0.02]);
        const far = wave(17, 5, 4); V.ridge((a) => 0.012 + far(a) * 0.01 + Math.abs(Math.sin(a * 83)) * 0.006, '#07060a', 1);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#ffe0a0', mid: '#f0a050', lo: '#a85020', sea: '170,80,30', rim: 'rgba(255,170,90,0.6)', seed: 41 }), az: MOON_HARV, el: 0.35, cardEl: 0.4, rad: 0.12, glow: 0xc05a1a },
      stars: [0.975, 0.55, 0xfff0d8], clouds: { dark: 0x0c0812, lit: 0x7a4a3a, cover: 0.45, scale: 1.1, wind: [0.002, 0.0008] }, ravens: true, sil: 'harvest',
    },
    bayou: {
      name: 'moon over the bayou', cardAz: MOON_BAY + 0.45, horizon: 0.045,
      paint(V) {
        V.grad([[1.57, '#020405'], [0.9, '#040a0a'], [0.4, '#0a1614'], [0.15, '#132420'], [0.05, '#1c3029'], [0.01, '#1a2b25'], [0.0, '#13201b'], [-0.03, '#0b1410'], [-1.57, '#040705']]);
        V.glow(MOON_BAY, 0.36, 0.9, 0.45, '120,160,135', 0.22); V.glow(MOON_BAY, 0.02, 1.4, 0.08, '110,150,125', 0.2); // the moon through the damp air, and the mist it lights on the water
        V.streaks(30, 0.0, 0.05, '58,86,74', 0.32, [0.3, 0.9], [0.006, 0.02]); // mist lying on the swamp
        V.streaks(14, 0.08, 0.3, '30,48,42', 0.3, [0.2, 0.6], [0.01, 0.03]);
        const t1 = wave(81, 7, 9), t2 = wave(83, 7, 13); // the cypress line, two deep: flat crowns, now and then one standing taller
        V.ridge((a) => 0.028 + t1(a) * 0.014 + Math.pow(Math.abs(Math.sin(a * 71)), 6) * 0.03, '#08110d', 1);
        V.ridge((a) => 0.016 + t2(a) * 0.009 + Math.pow(Math.abs(Math.sin(a * 113 + 1)), 6) * 0.024, '#050a08', 1);
        deadTrees(V, 22, '#040806', 0.03, 0.065);
      },
      body: { kind: 'tex', tex: () => moon({ hi: '#f6fff2', mid: '#d2e2cc', lo: '#7c927a', sea: '112,138,118', rim: 'rgba(220,255,225,0.4)', seed: 37 }), az: MOON_BAY, el: 0.36, cardEl: 0.42, rad: 0.065, glow: 0x5a7a62, halo: true },
      stars: [0.972, 0.6, 0xe0ffe8], clouds: { dark: 0x08110e, lit: 0x5a7a6a, cover: 0.6, scale: 1.2, wind: [0.0009, 0.0003] }, sil: 'bayou',
    },
    hadal: {
      name: 'the abyss', cardAz: 0, horizon: 0,
      paint(V) {
        V.grad([[1.57, '#0a3440'], [0.9, '#06262e'], [0.4, '#041c24'], [0.1, '#03171c'], [-0.1, '#03171c'], [-0.4, '#020c10'], [-1.57, '#010406']]);
        const cl = wave(71, 6, 3); V.ridge((a) => -0.02 + cl(a) * 0.12 + Math.abs(Math.sin(a * 17)) * 0.04, '#021014');
        for (let i = 0; i < 70; i++) V.glow(V.r() * TAU - PI, -0.05 + V.r() * 0.3, 0.003, 0.003, '120,255,230', 0.4 + V.r() * 0.4);
      },
      body: { kind: 'tex', tex: leviathan, az: 0, el: -1.2, rad: 0.32, size: [0.36, 0.18], glow: 0x000000, swim: true },
      acc: [0x40ffd0, 0x5aa0a8, 0xff40c0], shafts: true, snow: true, jelly: true, sil: 'hadal',
    },
  };

  // ---------------- the panorama (only the current map's is kept: it is big) ----------------
  let pano = null;
  function skyTexture(id, big) {
    const key = id + (big ? ':big' : '');
    if (pano && pano.key === key) return pano.tex;
    if (pano) pano.tex.dispose();
    const W = big ? 4096 : 2048, H = W / 2, cv = canvas(W, H, (x) => CFG[id].paint(view(x, W, H, -PI, PI, -PI / 2, PI / 2, hash(id))));
    const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; // (no mipmaps: no seam where the panorama closes)
    pano = { key, tex: t };
    return t;
  }
  function material(c, tex, o) {
    const b = c.body, col = (h) => new THREE.Color(h || 0), defines = {}, acc = c.acc || [];
    if (o.lite) defines.LITE = '';
    for (const k of ['stars', 'clouds', 'aurora', 'vortex', 'beams', 'meteors', 'shafts', 'snow', 'jelly', 'milky']) if (c[k] != null && c[k] !== false) defines[k.toUpperCase()] = '';
    if (b) { defines.BODY = ''; defines.GLOW = ''; if (b.kind === 'tex') defines.TEXBODY = ''; if (b.kind === 'blacksun') defines.BLACKSUN = ''; if (b.kind === 'eye') defines.EYE = ''; if (b.halo) defines.HALO = ''; }
    if (o.window) { defines.GLASS = ''; if (c.rain) defines.RAIN = ''; }
    const rad = b ? b.rad : 0.1, size = b && b.size ? b.size : [rad / 0.92, rad / 0.92], cl = c.clouds || {};
    const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    Object.assign(U, {
      tSky: { value: tex.tSky }, tNoise: { value: noise() }, tBody: { value: tex.tBody },
      uTime: { value: 0 }, uFlash: { value: 0 },
      uStars: { value: c.stars ? c.stars[1] : 0 }, uStarThr: { value: c.stars ? c.stars[0] : 1 }, uStarCol: { value: col(c.stars ? c.stars[2] : 0xffffff) },
      uCover: { value: cl.cover || 0.6 }, uCloudAmt: { value: c.clouds ? 0.95 : 0 }, uCloudScale: { value: cl.scale || 1 },
      uWind: { value: new THREE.Vector2(...(cl.wind || [0, 0])) }, uCloudDark: { value: col(cl.dark) }, uCloudLit: { value: col(cl.lit) },
      uBodyDir: { value: new V3(0, 1, 0) }, uBodyRad: { value: rad }, uBodyGlow: { value: col(b ? b.glow : 0) }, uBodyVis: { value: 1 },
      uBodySize: { value: new THREE.Vector2(Math.tan(size[0]), Math.tan(size[1])) },
      uFlashCol: { value: col(c.flashCol || (c.flash && c.flash.col) || 0xd8d8ff) },
      uAccA: { value: col(acc[0] || 0xffffff) }, uAccB: { value: col(acc[1] || 0xffffff) }, uAccC: { value: col(acc[2] || 0xffffff) },
      uEye: { value: new THREE.Vector4(0, 0, 1, 0) }, uExtra: { value: new THREE.Vector4(c.beams || 0, 0, 0, 0) },
      uGlassTint: { value: col(c.glass ? c.glass[0] : 0) }, uGlass: { value: c.glass ? c.glass[1] : 0 },
      uTint: { value: new THREE.Color(1, 1, 1) }, uDusk: { value: 0 },
      uMilky: { value: 0 }, uMilkyA: { value: col(c.milky ? c.milky[0] : 0) }, uMilkyB: { value: col(c.milky ? c.milky[1] : 0) },
      uFogCol: { value: o.fogCol }, uHorizon: { value: o.window ? 0 : c.horizon != null ? c.horizon : 0.03 },
    });
    return new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, defines, fog: !!o.window, side: o.window ? THREE.FrontSide : THREE.BackSide, depthWrite: !!o.window });
  }

  // ---------------- windows in the outer walls of the indoor maps ----------------
  const STYLE = { // pane size and height, its frame, the glazing bars (x fractions of the width, y fractions of the height)
    gothic: { w: 1.05, h: 1.3, arch: 0.55, y: 0.92, frame: 0x1c120c, bars: [[0], [0.62]], sill: true },
    school: { w: 1.5, h: 1.35, arch: 0, y: 1.0, frame: 0x6a6a60, bars: [[-0.25, 0.25], [0.5]], sill: true },
    factory: { w: 1.7, h: 0.9, arch: 0, y: 2.05, frame: 0x2a2826, bars: [[-0.375, -0.125, 0.125, 0.375], [0.33, 0.66]] },
    barred: { w: 0.8, h: 1.05, arch: 0, y: 1.45, frame: 0x3a3e38, bars: [[], [0.5]], rods: 6 },
  };
  function paneShape(st, grow) {
    const w = st.w / 2 + grow, h = st.h + grow, s = new THREE.Shape();
    s.moveTo(-w, -grow); s.lineTo(w, -grow); s.lineTo(w, h);
    if (st.arch) { const a = st.arch + grow; s.quadraticCurveTo(w, h + a * 0.75, 0, h + a); s.quadraticCurveTo(-w, h + a * 0.75, -w, h); }
    else s.lineTo(-w, h);
    s.lineTo(-w, -grow);
    return s;
  }
  function addWindows(g, c, mat, trash) {
    const st = STYLE[c.window];
    const used = [].concat(g.wallbuys ? g.wallbuys.list : [], g.perks ? g.perks.list : [], g.forge && g.forge.used ? g.forge.used : [], g.boxSpots || [], g.start ? [g.start] : []);
    const busy = (cc, rr) => used.some((u) => u && Math.abs(u.c - cc) <= 1 && Math.abs(u.r - rr) <= 1);
    const cand = [];
    for (let cc = 1; cc < g.cols - 1; cc++) { cand.push({ c: cc, r: 0, dc: 0, dr: 1, side: 0 }); cand.push({ c: cc, r: g.rows - 1, dc: 0, dr: -1, side: 1 }); }
    for (let rr = 1; rr < g.rows - 1; rr++) { cand.push({ c: 0, r: rr, dc: 1, dr: 0, side: 2 }); cand.push({ c: g.cols - 1, r: rr, dc: -1, dr: 0, side: 3 }); }
    const ok = cand.filter((f) => g.tile(f.c, f.r) === '#' && '.,-=G'.includes(g.tile(f.c + f.dc, f.r + f.dr)) && !busy(f.c + f.dc, f.r + f.dr));
    const picked = [];
    for (const f of ok) if (!picked.some((p) => p.side === f.side && Math.abs(p.c - f.c) + Math.abs(p.r - f.r) < 3)) picked.push(f);
    while (picked.length > 18) picked.splice(Math.floor(Math.random() * picked.length), 1);
    if (!picked.length) return null;
    const panes = new THREE.Group(), frames = new THREE.Group(), fm = SS.std(st.frame, null, 0.85), sillM = SS.std(0x2a2420, null, 0.9);
    const geos = [new THREE.ShapeGeometry(paneShape(st, 0), 6)], ring = paneShape(st, 0.07); ring.holes.push(paneShape(st, 0));
    geos.push(new THREE.ExtrudeGeometry(ring, { depth: 0.07, bevelEnabled: false, curveSegments: 6 }));
    const top = st.h + (st.arch ? st.arch * 0.85 : 0);
    geos.push(new THREE.BoxGeometry(0.035, top, 0.04), new THREE.BoxGeometry(st.w, 0.035, 0.04), new THREE.CylinderGeometry(0.014, 0.014, st.h, 6), new THREE.BoxGeometry(st.w + 0.26, 0.06, 0.14));
    const [paneGeo, ringGeo, vBar, hBar, rod, sill] = geos;
    for (const f of picked) {
      const x = f.c * S + (f.dc * S) / 2 + f.dc * 0.012, z = f.r * S + (f.dr * S) / 2 + f.dr * 0.012, ry = Math.atan2(f.dc, f.dr);
      const p = new THREE.Mesh(paneGeo, mat); p.position.set(x, st.y, z); p.rotation.y = ry; panes.add(p);
      const fr = new THREE.Group(); fr.position.set(x, st.y, z); fr.rotation.y = ry; frames.add(fr);
      const add = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); fr.add(o); };
      add(ringGeo, fm, 0, 0, -0.02);
      for (const bx of st.bars[0]) add(vBar, fm, bx * st.w, top / 2, 0.02);
      for (const by of st.bars[1]) add(hBar, fm, 0, by * st.h, 0.02);
      for (let i = 0; i < (st.rods || 0); i++) add(rod, fm, -st.w / 2 + (st.w * (i + 0.5)) / st.rods, st.h / 2, 0.05);
      if (st.sill) add(sill, sillM, 0, -0.06, 0.06);
      f.out = azOf(-f.dc, -f.dr); // looking out through it
    }
    const before = new Set(g.scene.children);
    SS.mergeStatic(panes, g.scene); SS.mergeStatic(frames, g.scene);
    for (const o of g.scene.children) if (!before.has(o)) { o.userData.noCollide = true; trash.push(o.geometry); }
    for (const geo of geos) geo.dispose();
    trash.push(fm, sillM);
    const count = [0, 0, 0, 0]; for (const f of picked) count[f.side]++; // the moon hangs where the most windows look
    const f0 = picked.find((f) => f.side === count.indexOf(Math.max(...count)));
    return { az: f0.out + rand(-0.35, 0.35), n: picked.length };
  }

  // ---------------- things that move in the sky ----------------
  function fireworks(game, cx, cz, moonAz, trash) {
    const N = SS.mobile ? 500 : 1100, pos = new Float32Array(N * 3), colA = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), base = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) pos[i * 3 + 1] = -999;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(colA, 3).setUsage(THREE.DynamicDrawUsage));
    const map = dotTex(), mat = new THREE.PointsMaterial({ size: 3.4, map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.raycast = () => {}; game.scene.add(pts); trash.push(geo, mat, map);
    let next = 0, wait = 1.5; const rockets = [];
    const PAL = [[1, 0.2, 0.15], [0.3, 1, 0.4], [1, 0.75, 0.25], [0.75, 0.3, 1], [1, 1, 0.9], [0.3, 0.9, 1]];
    const skull = []; // now and then one bursts into a grinning skull
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; skull.push([Math.cos(a), Math.sin(a) * 1.05 + 0.25]); }
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; skull.push([s * 0.38 + Math.cos(a) * 0.22, 0.25 + Math.sin(a) * 0.25]); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; skull.push([Math.cos(a) * 0.09, -0.15 + Math.sin(a) * 0.12]); }
    for (let i = 0; i < 9; i++) skull.push([-0.5 + i * 0.125, -0.62], [-0.5 + i * 0.125, -0.5]);
    const burst = (p, c) => {
      const isSkull = Math.random() < 0.18, n = isSkull ? skull.length : Math.floor(rand(90, 140)), sp = isSkull ? 24 : rand(18, 27);
      const fx = -Math.sin(azOf(p.x - cx, p.z - cz)), fz = Math.cos(azOf(p.x - cx, p.z - cz)); // a skull faces the pier
      for (let k = 0; k < n; k++) {
        const i = next; next = (next + 1) % N;
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        if (isSkull) { const [u, v] = skull[k]; vel[i * 3] = fx * u * sp; vel[i * 3 + 1] = v * sp; vel[i * 3 + 2] = fz * u * sp; }
        else { const th = rand(0, TAU), ph = Math.acos(rand(-1, 1)), s = sp * rand(0.85, 1); vel[i * 3] = Math.sin(ph) * Math.cos(th) * s; vel[i * 3 + 1] = Math.cos(ph) * s; vel[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * s; }
        const cc = isSkull ? [0.9, 1, 0.85] : c; base[i * 3] = cc[0]; base[i * 3 + 1] = cc[1]; base[i * 3 + 2] = cc[2];
        life[i] = max[i] = rand(1.6, 2.4) * (isSkull ? 1.5 : 1);
      }
      const A = SS.Audio; if (A && A.ctx) { const d = Math.min(1.2, p.distanceTo(game.camera.position) / 340), out = A.bus(p, 0.5); A.noise(0.8, 0.08, 240, 'lowpass', d, out, 0.6, 55); A.noise(1.3, 0.025, 2600, 'highpass', d + 0.15, out, 0.5, 900); }
    };
    return (dt) => {
      wait -= dt;
      if (wait <= 0) { wait = rand(1.2, 3.6); const a = moonAz + rand(-1.2, 1.2), R = rand(90, 170); rockets.push({ p: new V3(cx + Math.cos(a) * R, 4, cz + Math.sin(a) * R), v: rand(38, 48), t: rand(1.6, 2.2), c: PAL[Math.floor(Math.random() * PAL.length)] }); }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]; r.t -= dt; r.p.y += r.v * dt; r.v *= 1 - dt * 0.4;
        const k = next; next = (next + 1) % N; pos[k * 3] = r.p.x; pos[k * 3 + 1] = r.p.y; pos[k * 3 + 2] = r.p.z; vel[k * 3] = vel[k * 3 + 1] = vel[k * 3 + 2] = 0; base[k * 3] = 1; base[k * 3 + 1] = 0.7; base[k * 3 + 2] = 0.4; life[k] = max[k] = 0.35;
        if (r.t <= 0) { burst(r.p, r.c); rockets.splice(i, 1); }
      }
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt; const j = i * 3;
        vel[j + 1] -= 5 * dt; const drag = 1 - dt * 0.9; vel[j] *= drag; vel[j + 1] *= drag; vel[j + 2] *= drag;
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        const f = Math.max(0, life[i] / max[i]), fl = f * f * (0.75 + Math.random() * 0.5);
        colA[j] = base[j] * fl; colA[j + 1] = base[j + 1] * fl; colA[j + 2] = base[j + 2] * fl;
        if (life[i] <= 0) { colA[j] = colA[j + 1] = colA[j + 2] = 0; pos[j + 1] = -999; }
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    };
  }
  function lanterns(game, cx, cz, trash) { // sky lanterns rising over the shrine, all night
    const N = SS.mobile ? 26 : 48, pos = new Float32Array(N * 3), L = [], R0 = Math.hypot(cx, cz);
    const map = new THREE.CanvasTexture(canvas(64, 64, (x) => { blot(x, 32, 34, 30, '255,140,50', 0.45); x.fillStyle = '#ffb050'; x.beginPath(); x.moveTo(22, 22); x.lineTo(42, 22); x.lineTo(40, 46); x.lineTo(24, 46); x.closePath(); x.fill(); blot(x, 32, 38, 10, '255,240,190', 1); }));
    const spawn = (o, y) => { const a = rand(0, TAU), R = rand(R0 * 0.4, R0 * 1.5); o.x = cx + Math.cos(a) * R; o.z = cz + Math.sin(a) * R; o.y = y; o.v = rand(1.2, 2.3); o.w = rand(0, TAU); };
    for (let i = 0; i < N; i++) { const o = {}; spawn(o, rand(14, 140)); L.push(o); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.PointsMaterial({ size: 4.4, map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.raycast = () => {}; game.scene.add(pts); trash.push(geo, mat, map);
    return (dt, t) => {
      L.forEach((o, i) => { o.y += o.v * dt; if (o.y > 150) spawn(o, rand(12, 22)); pos[i * 3] = o.x + Math.sin(t * 0.3 + o.w) * 2; pos[i * 3 + 1] = o.y; pos[i * 3 + 2] = o.z + Math.cos(t * 0.25 + o.w) * 2; });
      geo.attributes.position.needsUpdate = true;
    };
  }
  function ravens(game, cx, cz, trash) { // a flock circling over the town, wings beating, each turned the way it flies
    const N = SS.mobile ? 20 : 40, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), ph = new Float32Array(N), R = [];
    for (let i = 0; i < N; i++) { R.push({ c: [cx + rand(-30, 30), cz + rand(-30, 30)], r: rand(26, 95), h: rand(24, 60), a: rand(0, TAU), s: rand(0.12, 0.28) * (Math.random() < 0.5 ? -1 : 1) }); ph[i] = Math.random(); }
    const atlas = new THREE.CanvasTexture(canvas(128, 64, (x) => {
      x.fillStyle = '#020203';
      for (const [ox, up] of [[0, 1], [64, 0]]) {
        x.beginPath(); x.ellipse(ox + 32, 34, 9, 4, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(ox + 42, 32, 3.5, 0, TAU); x.fill(); x.beginPath(); x.moveTo(ox + 45, 31); x.lineTo(ox + 50, 33); x.lineTo(ox + 45, 34); x.fill();
        x.beginPath(); x.moveTo(ox + 23, 34); x.lineTo(ox + 15, 30); x.lineTo(ox + 16, 38); x.fill();
        for (const s of [-1, 1]) { x.beginPath(); x.moveTo(ox + 30, 33); x.quadraticCurveTo(ox + 32 + s * 10, up ? 14 : 44, ox + 32 + s * 28, up ? 8 : 50); x.quadraticCurveTo(ox + 32 + s * 12, up ? 26 : 40, ox + 36, 35); x.fill(); }
      }
    }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aVel', new THREE.BufferAttribute(vel, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { tAtlas: { value: atlas }, uTime: { value: 0 }, uSize: { value: 900 } },
      vertexShader: `attribute float aPhase; attribute vec3 aVel; uniform float uTime, uSize; varying float vF, vFlip;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0), mv2 = modelViewMatrix * vec4(position + aVel, 1.0);
          gl_Position = projectionMatrix * mv; gl_PointSize = uSize / max(1.0, -mv.z);
          vF = step(0.5, fract(uTime * 2.4 + aPhase));
          vFlip = step(mv2.x / max(0.001, -mv2.z), mv.x / max(0.001, -mv.z)); // 1 when it flies to the left of the screen
        }`,
      fragmentShader: `uniform sampler2D tAtlas; varying float vF, vFlip;
        void main() { float u = mix(gl_PointCoord.x, 1.0 - gl_PointCoord.x, vFlip); vec4 t = texture2D(tAtlas, vec2((u + vF) * 0.5, 1.0 - gl_PointCoord.y)); if (t.a < 0.45) discard; gl_FragColor = vec4(t.rgb, 1.0); }`,
    });
    const pts = new THREE.Points(geo, mat), v2 = new THREE.Vector2(); pts.frustumCulled = false; pts.raycast = () => {}; game.scene.add(pts); trash.push(geo, mat, atlas);
    pts.onBeforeRender = (r, s, cam) => { const rt = r.getRenderTarget(), h = rt ? rt.height : r.getDrawingBufferSize(v2).y; mat.uniforms.uSize.value = (h * 3.4) / (2 * Math.tan(((cam.fov || 68) * PI) / 360)); };
    return (dt, t) => {
      mat.uniforms.uTime.value = t;
      R.forEach((o, i) => {
        o.a += o.s * dt; const k = i * 3;
        pos[k] = o.c[0] + Math.cos(o.a) * o.r; pos[k + 1] = o.h + Math.sin(t * 0.7 + i) * 2; pos[k + 2] = o.c[1] + Math.sin(o.a) * o.r;
        vel[k] = -Math.sin(o.a) * o.r * o.s; vel[k + 1] = 0; vel[k + 2] = Math.cos(o.a) * o.r * o.s;
      });
      geo.attributes.position.needsUpdate = true; geo.attributes.aVel.needsUpdate = true;
    };
  }
  function sleigh(game, az, el, trash) { // now and then something crosses the moon
    const map = new THREE.CanvasTexture(sleighArt()), mat = new THREE.SpriteMaterial({ map, fog: false, depthWrite: false, transparent: true });
    const sp = new THREE.Sprite(mat); sp.scale.set(46, 14, 1); sp.visible = false; sp.raycast = () => {}; game.scene.add(sp); trash.push(mat, map);
    let wait = rand(12, 25), t = -1;
    return (dt) => {
      if (t < 0) { wait -= dt; if (wait <= 0) { t = 0; sp.visible = true; } else return; }
      t += dt / 14; const a = az + 0.55 - t * 1.1, e = el + Math.sin(t * PI) * 0.05 - 0.02;
      sp.position.copy(dir(a, e).multiplyScalar(300)).add(game.camera.position);
      if (t >= 1) { t = -1; sp.visible = false; wait = rand(40, 75); }
    };
  }

  // ---------------- building a map's sky ----------------
  SS.Sky = {
    CFG,
    build(game) {
      const id = game.map.id, c = CFG[id]; if (!c || c.flat) return null; /* (flat: no sky, only fog) */
      const q = (SS.settings && SS.settings().quality) || 'high', lite = SS.mobile || q === 'low', big = !SS.mobile && (q === 'high' || q === 'ultra');
      const cx = (game.cols * S) / 2, cz = (game.rows * S) / 2, b = c.body, trash = [], sky = { id, flash: 0, lit: 0 };
      let bodyTex = null;
      if (b && b.kind === 'tex') { bodyTex = new THREE.CanvasTexture(b.tex()); bodyTex.minFilter = THREE.LinearFilter; bodyTex.generateMipmaps = false; trash.push(bodyTex); }
      const tex = { tSky: skyTexture(id, big), tBody: bodyTex }, fogCol = game.scene.fog ? game.scene.fog.color : new THREE.Color(0);
      const mat = material(c, tex, { lite, fogCol }), mats = [mat]; trash.push(mat);
      // the dome round the camera, wherever it goes: outdoors it goes down first, like the old skies; indoors (Hadal) last, so
      // only what shows through the glass gets shaded
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat); trash.push(dome.geometry);
      dome.frustumCulled = false; dome.raycast = () => {}; dome.userData.noCollide = true; dome.renderOrder = game.indoor ? 1e5 : -1e5;
      dome.onBeforeRender = (r, s, cam) => { dome.position.copy(cam.position); dome.scale.setScalar((cam.far || 80) * 0.88); dome.updateMatrixWorld(); };
      game.scene.add(dome);
      let bodyAz = b && typeof b.az === 'number' ? b.az : 0;
      if (game.indoor && c.window) { // the old buildings: no sky overhead, windows instead
        const wm = material(c, tex, { lite, fogCol, window: true }); mats.push(wm); trash.push(wm);
        const w = addWindows(game, c, wm, trash);
        if (w && b && b.az === 'win') bodyAz = w.az;
        sky.windows = w ? w.n : 0;
        dome.visible = false;
      }
      if (game.town && game.town.glassMat) { // a house with windows of its own (js/rooms.js): they look out on this same sky
        const wm = material(c, tex, { lite, fogCol, window: true }); mats.push(wm); trash.push(wm); game.scene.traverse((o) => { if (o.material === game.town.glassMat) o.material = wm; }); if (b && b.az === 'win') bodyAz = game.town.moonAz || 0;
      }
      const set = (k, v) => { for (const m of mats) { const u = m.uniforms[k]; if (u.value && u.value.copy) u.value.copy(v); else u.value = v; } };
      if (b) set('uBodyDir', dir(bodyAz, b.el));
      if (b && b.swim) set('uBodyVis', 0);
      const movers = [];
      if (c.fireworks) movers.push(fireworks(game, cx, cz, bodyAz, trash));
      if (c.lanterns) movers.push(lanterns(game, cx, cz, trash));
      if (c.ravens) movers.push(ravens(game, cx, cz, trash));
      if (c.sleigh && b) movers.push(sleigh(game, bodyAz, b.el, trash));
      // Hollow Manor has lightning of its own; Hellmouth, Gehenna and Ravenmoor set sky.flash from their storms
      let T = 0, boltT = c.flash ? rand(3, 8) : 0, bolt = null;
      const eye = { look: [0, 0], to: [0, 0], next: 2, blink: rand(4, 8), bt: 0, stare: rand(18, 28), st: 0 }, v4 = new THREE.Vector4(), v2 = new THREE.Vector2();
      const swim = { wait: rand(8, 16), t: -1, az: 0 };
      sky.update = (dt) => {
        dt = Math.min(dt, 0.1); T += dt;
        if (c.flash) {
          boltT -= dt;
          if (boltT <= 0) {
            boltT = rand(c.flash.every[0], c.flash.every[1]); bolt = { t: 0, seq: Math.random() < 0.6 ? [[0, 0.12, 1], [0.2, 0.1, 0.7]] : [[0, 0.16, 1]] };
            const A = SS.Audio; if (c.flash.thunder && A && A.ctx) { const d = rand(0.4, 1.6), out = A.bus(0, c.flash.thunder); A.noise(3, 0.16, 130, 'lowpass', d, out, 0.7, 45); A.noise(0.45, 0.08, 600, 'lowpass', d, out, 0.7, 180); }
          }
          sky.flash = 0;
          if (bolt) { bolt.t += dt; for (const [s0, du, amp] of bolt.seq) if (bolt.t >= s0 && bolt.t < s0 + du) sky.flash = Math.max(sky.flash, amp * (1 - (bolt.t - s0) / du)); if (bolt.t > 0.5) bolt = null; }
          sky.lit = sky.flash * (c.flash.lit || 0);
        }
        set('uFlash', sky.flash); set('uTime', T);
        if (b && b.kind === 'eye') { // it looks about, blinks, and now and then it stares straight at you
          eye.next -= dt; if (eye.next <= 0) { eye.next = rand(1.5, 4); eye.to = [rand(-1, 1), rand(-1, 1)]; }
          eye.stare -= dt; if (eye.stare <= 0) { eye.st = 4.5; eye.stare = rand(20, 34); }
          if (eye.st > 0) { eye.st -= dt; eye.to = [0, 0]; }
          const k = Math.min(1, dt * 3); eye.look[0] += (eye.to[0] - eye.look[0]) * k; eye.look[1] += (eye.to[1] - eye.look[1]) * k;
          eye.blink -= dt; if (eye.blink <= 0) { eye.bt = 0.4; eye.blink = rand(4, 9); }
          let open = 1; if (eye.bt > 0) { eye.bt -= dt; open = Math.min(1, Math.abs(eye.bt / 0.2 - 1)); }
          set('uEye', v4.set(eye.look[0], eye.look[1], open, eye.st > 0 ? Math.min(1, eye.st) : 0));
        }
        if (b && b.swim) { // something long passes the windows of Hadal Station
          if (swim.t < 0) { swim.wait -= dt; if (swim.wait <= 0) { swim.t = 0; const W = game.hadal && game.hadal.windows; const H = W && W.length ? W[Math.floor(Math.random() * W.length)] : null; swim.az = H ? azOf(-H.dc, -H.dr) : rand(-PI, PI); set('uBodyVis', 1); } }
          else { swim.t += dt / 26; set('uBodyDir', dir(swim.az + 1.1 - swim.t * 2.2, 0.02 + Math.sin(swim.t * PI * 2) * 0.03)); if (swim.t >= 1) { swim.t = -1; swim.wait = rand(30, 55); set('uBodyVis', 0); } }
        }
        if (b && b.breathe) { const r = b.rad * (1 + Math.sin(T * 0.35) * 0.03), s = Math.tan(r / 0.92); set('uBodyRad', r); set('uBodySize', v2.set(s, s)); } // the moon over Ward 13 breathes
        for (const m of movers) m(dt, T);
      };
      sky.dispose = () => { for (const t of trash) if (t && t.dispose) t.dispose(); trash.length = 0; };
      sky.dome = dome; sky.mats = mats; sky.set = set; sky.dir = dir; sky.body0 = b ? [bodyAz, b.el] : null;
      return sky;
    },
  };

  // ---------------- the menu cards: a map's sky, its skyline in front ----------------
  const SIL = {
    mansion(x, w, h) { x.fillStyle = '#040102'; x.fillRect(0, h * 0.86, w, h); x.beginPath(); x.moveTo(200, h * 0.87); x.lineTo(200, 150); x.lineTo(232, 118); x.lineTo(232, 92); x.lineTo(244, 64); x.lineTo(256, 92); x.lineTo(256, 112); x.lineTo(300, 96); x.lineTo(346, 112); x.lineTo(346, 84); x.lineTo(360, 56); x.lineTo(374, 84); x.lineTo(374, 128); x.lineTo(410, 150); x.lineTo(410, h * 0.87); x.fill(); x.fillRect(318, 80, 8, 22); x.fillStyle = 'rgba(255,150,70,0.85)'; x.fillRect(240, 126, 6, 9); x.fillRect(282, 140, 7, 10); x.fillStyle = 'rgba(230,40,30,0.8)'; x.fillRect(356, 104, 5, 8); x.strokeStyle = '#040102'; x.lineWidth = 2; for (let i = 0; i < 48; i++) { x.beginPath(); x.moveTo(i * 10, h); x.lineTo(i * 10, h * 0.82); x.lineTo(i * 10 + 2, h * 0.8); x.stroke(); } },
    school(x, w, h) { x.fillStyle = '#030505'; x.fillRect(0, h * 0.88, w, h); x.fillRect(110, 150, 300, 70); x.fillRect(240, 96, 40, 60); x.beginPath(); x.moveTo(234, 98); x.lineTo(260, 66); x.lineTo(286, 98); x.fill(); x.fillStyle = 'rgba(210,220,190,0.85)'; x.beginPath(); x.arc(260, 116, 9, 0, TAU); x.fill(); x.strokeStyle = '#030505'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(260, 116); x.lineTo(260, 109); x.moveTo(260, 116); x.lineTo(265, 118); x.stroke(); for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { x.fillStyle = i === 7 && r === 0 ? 'rgba(255,40,30,0.9)' : 'rgba(150,190,170,0.08)'; x.fillRect(122 + i * 24, 162 + r * 24, 12, 14); } },
    forest(x, w, h) { for (const [c, y0, k] of [['#030605', 0.68, 0.9], ['#020403', 0.78, 1.2], ['#010201', 0.88, 1.5]]) { x.fillStyle = c; for (let i = -1; i < 26; i++) { const px = i * 20 + ((y0 * 97) % 13), ht = (40 + ((i * 37) % 30)) * k; x.beginPath(); x.moveTo(px - 13 * k, h * y0 + 30); x.lineTo(px, h * y0 - ht + 30); x.lineTo(px + 13 * k, h * y0 + 30); x.fill(); } x.fillRect(0, h * y0 + 28, w, h); } blot(x, 120, 190, 2, '255,60,40', 1); blot(x, 128, 190, 2, '255,60,40', 1); blot(x, 352, 200, 2, '255,230,120', 1); blot(x, 359, 200, 2, '255,230,120', 1); },
    town(x, w, h) { x.fillStyle = '#120a0a'; x.fillRect(0, h * 0.86, w, h); x.fillStyle = 'rgba(255,170,80,0.6)'; x.beginPath(); x.moveTo(60, h * 0.86); x.lineTo(68, 130); x.lineTo(76, h * 0.86); x.fill(); blot(x, 72, 120, 34, '255,140,60', 0.55); blot(x, 72, 120, 18, '255,210,140', 0.5); x.fillStyle = '#0c0606'; for (const [px, wd, ht] of [[150, 46, 26], [220, 40, 30], [330, 52, 24], [420, 36, 22]]) { x.fillRect(px, h * 0.86 - ht, wd, ht); x.beginPath(); x.moveTo(px - 4, h * 0.86 - ht); x.lineTo(px + wd / 2, h * 0.86 - ht - 16); x.lineTo(px + wd + 4, h * 0.86 - ht); x.fill(); } x.fillRect(278, 120, 34, 26); x.strokeStyle = '#0c0606'; x.lineWidth = 3; for (const s of [282, 308]) { x.beginPath(); x.moveTo(s, 146); x.lineTo(s - (s - 295) * 0.4, h * 0.86); x.stroke(); } x.lineWidth = 1; x.beginPath(); x.moveTo(0, 176); x.quadraticCurveTo(120, 190, 240, 172); x.quadraticCurveTo(360, 190, 480, 174); x.stroke(); },
    sakura(x, w, h) { x.fillStyle = '#2a1424'; x.fillRect(0, h * 0.88, w, h); for (let i = 0; i < 5; i++) { const y = 110 + i * 20, wd = 70 - i * 10; x.beginPath(); x.moveTo(330 - wd, y + 6); x.quadraticCurveTo(330, y - 10, 330 + wd, y + 6); x.lineTo(330 + wd - 8, y + 10); x.lineTo(330 - wd + 8, y + 10); x.fill(); x.fillRect(330 - wd * 0.6, y + 8, wd * 1.2, 12); } x.fillRect(326, 80, 8, 32); x.fillStyle = '#5a0c18'; x.fillRect(110, 150, 8, 62); x.fillRect(176, 150, 8, 62); x.fillRect(96, 146, 102, 9); x.fillRect(104, 164, 86, 6); x.fillStyle = 'rgba(70,20,50,0.9)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(20 + i * 52, 196 - (i % 3) * 8, 24 + (i % 2) * 8, 0, TAU); x.fill(); } },
    gakuen(x, w, h) { // the school in the afternoon sun: cream walls, blue windows, the clock tower, cherry trees on either side
      const gy = h * 0.86; x.fillStyle = '#7a9a62'; x.fillRect(0, gy, w, h); x.fillStyle = '#c8b8a8'; x.fillRect(0, gy - 3, w, 3);
      x.fillStyle = '#efe7da'; x.fillRect(120, 140, 240, gy - 140); x.fillRect(222, 98, 36, 44); x.fillStyle = '#d8cfc2'; x.fillRect(120, 140, 240, 4); x.fillRect(222, 98, 36, 3);
      x.fillStyle = '#3a7a64'; x.beginPath(); x.moveTo(216, 100); x.lineTo(240, 74); x.lineTo(264, 100); x.fill();
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(240, 118, 10, 0, TAU); x.fill(); x.strokeStyle = '#4a4a52'; x.lineWidth = 1.5; x.beginPath(); x.arc(240, 118, 10, 0, TAU); x.moveTo(240, 118); x.lineTo(240, 111); x.moveTo(240, 118); x.lineTo(245, 120); x.stroke();
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { x.fillStyle = r === 2 && i === 4 ? '#b8d4ec' : '#8eb8e2'; x.fillRect(132 + i * 26, 150 + r * 20, 16, 11); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(132 + i * 26, 150 + r * 20, 16, 2); }
      x.fillStyle = '#5a3a3a'; x.fillRect(58, 176, 6, gy - 176); x.fillRect(408, 178, 6, gy - 178);
      for (const [cx, cy, rr, c] of [[60, 150, 40, '#f6b4cc'], [96, 168, 30, '#f2a4c0'], [30, 176, 26, '#f8bed4'], [410, 150, 42, '#f6b4cc'], [446, 172, 30, '#f2a4c0'], [376, 174, 26, '#f8bed4'], [52, 138, 22, '#ffd6e4'], [404, 136, 22, '#ffd6e4']]) { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.fill(); }
      x.fillStyle = 'rgba(255,196,214,0.95)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse((i * 97) % w, 60 + ((i * 53) % 150), 2.2, 1.3, i, 0, TAU); x.fill(); }
    },
    tasogare(x, w, h) { // the level crossing at sunset: one lamp lit, the barrier down, wires against the sky, a girl waiting, Tanabata bamboo hung with wishes
      const k = '#2a1626', gy = h * 0.86;
      x.fillStyle = '#3a2232';
      for (const [rx, ry, rw, kind] of [[0, 150, 60, 'g'], [52, 160, 50, 'h'], [96, 146, 64, 'g'], [150, 158, 44, 'h'], [190, 128, 30, 'f'], [214, 164, 56, 'g'], [262, 152, 40, 'h'], [420, 148, 60, 'g'], [446, 162, 40, 'h']]) {
        x.fillRect(rx, ry + 10, rw, gy - ry); x.beginPath();
        if (kind === 'g') { x.moveTo(rx - 4, ry + 12); x.lineTo(rx + rw / 2, ry); x.lineTo(rx + rw + 4, ry + 12); } else if (kind === 'h') { x.moveTo(rx - 4, ry + 12); x.lineTo(rx + rw * 0.25, ry + 2); x.lineTo(rx + rw * 0.75, ry + 2); x.lineTo(rx + rw + 4, ry + 12); } else x.rect(rx, ry, rw, 12);
        x.fill();
      }
      x.fillStyle = 'rgba(255,200,120,0.85)'; for (const [px, py] of [[20, 176], [120, 170], [236, 182], [436, 172], [460, 180], [198, 144]]) x.fillRect(px, py, 6, 5);
      x.fillStyle = k; x.fillRect(0, gy, w, h - gy);
      x.fillStyle = '#4a3040'; x.fillRect(0, gy + 6, w, 3); x.fillRect(0, gy + 16, w, 3); x.fillStyle = 'rgba(255,170,110,0.6)'; x.fillRect(0, gy + 6, w, 1); x.fillRect(0, gy + 16, w, 1); // the rails catch the light
      x.fillStyle = k; for (const px of [150, 330]) { x.fillRect(px - 2, 40, 4, gy - 40); x.fillRect(px - 16, 50, 32, 3); x.fillRect(px - 12, 62, 24, 2); }
      x.strokeStyle = 'rgba(42,22,38,0.85)'; x.lineWidth = 1;
      for (const [y0, sag] of [[51, 10], [55, 12], [63, 9]]) { x.beginPath(); x.moveTo(-10, y0 + 6); x.quadraticCurveTo(70, y0 + sag + 12, 150, y0); x.quadraticCurveTo(240, y0 + sag + 6, 330, y0); x.quadraticCurveTo(420, y0 + sag + 8, w + 10, y0 + 4); x.stroke(); }
      x.strokeStyle = '#2e4a26'; x.lineWidth = 3; x.beginPath(); x.moveTo(60, gy); x.quadraticCurveTo(56, 120, 84, 52); x.stroke();
      x.fillStyle = '#2e4a26'; for (let i = 0; i < 18; i++) { const t = 0.3 + (i / 18) * 0.7, bx = 60 + 24 * t * t, by = gy - (gy - 52) * t; x.save(); x.translate(bx + (i % 2 ? 8 : -8), by); x.rotate((i % 2 ? 0.6 : -0.6) + ((i * 0.37) % 0.4)); x.beginPath(); x.ellipse(0, 0, 11, 2.6, 0, 0, TAU); x.fill(); x.restore(); }
      const tz = ['#ff6a8a', '#ffd040', '#6ac8ff', '#8ae070', '#c08aff', '#ffffff', '#ff9a40']; for (let i = 0; i < 12; i++) { const t = 0.35 + (i / 12) * 0.6; x.fillStyle = tz[i % tz.length]; x.fillRect(60 + 24 * t * t + ((i * 13) % 22) - 11, gy - (gy - 52) * t + 6, 4, 11); }
      const sx = 380; x.fillStyle = k; x.fillRect(sx - 2, 96, 4, gy - 96);
      x.save(); x.translate(sx, 104); for (const a of [PI / 4, -PI / 4]) { x.save(); x.rotate(a); x.fillRect(-20, -3, 40, 6); x.restore(); } x.restore();
      x.beginPath(); x.arc(sx, 92, 5, PI, 0); x.fill(); x.fillRect(sx - 18, 120, 36, 11);
      blot(x, sx - 10, 125, 20, '255,40,20', 0.75); x.fillStyle = '#ff3a20'; x.beginPath(); x.arc(sx - 10, 125, 4, 0, TAU); x.fill(); x.fillStyle = '#3a0a08'; x.beginPath(); x.arc(sx + 10, 125, 4, 0, TAU); x.fill();
      for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#e8c818' : '#1a0e14'; x.fillRect(sx - 2 - i * 14, 178, 14, 4); } x.fillStyle = k; x.fillRect(sx + 2, 172, 9, gy - 172); // the barrier, down
      const gx = 300, fy = gy; x.fillStyle = '#1e0e1a';
      x.fillRect(gx - 4, fy - 16, 3, 16); x.fillRect(gx + 1, fy - 16, 3, 16);
      x.beginPath(); x.moveTo(gx - 8, fy - 14); x.lineTo(gx + 8, fy - 14); x.lineTo(gx + 5, fy - 24); x.lineTo(gx - 5, fy - 24); x.fill();
      x.fillRect(gx - 5, fy - 38, 10, 15); x.beginPath(); x.arc(gx, fy - 43, 5.5, 0, TAU); x.fill();
      x.beginPath(); x.moveTo(gx - 6, fy - 46); x.quadraticCurveTo(gx - 9, fy - 30, gx - 6, fy - 22); x.lineTo(gx + 6, fy - 22); x.quadraticCurveTo(gx + 9, fy - 30, gx + 6, fy - 46); x.fill();
      x.fillRect(gx + 5, fy - 26, 7, 8); // her school bag
      x.fillStyle = '#c8203a'; x.beginPath(); x.moveTo(gx + 2, fy - 49); x.lineTo(gx + 8, fy - 54); x.lineTo(gx + 8, fy - 46); x.closePath(); x.moveTo(gx + 2, fy - 49); x.lineTo(gx - 4, fy - 54); x.lineTo(gx - 3, fy - 46); x.closePath(); x.fill(); // a red ribbon in her hair
      x.strokeStyle = k; x.lineWidth = 1.3; for (const [bx, by, s] of [[210, 70, 4], [228, 62, 3], [246, 74, 3.5], [262, 66, 2.6]]) { x.beginPath(); x.moveTo(bx - s, by - s * 0.5); x.quadraticCurveTo(bx - s * 0.4, by - s * 0.8, bx, by); x.quadraticCurveTo(bx + s * 0.4, by - s * 0.8, bx + s, by - s * 0.5); x.stroke(); } // crows going home
    },
    harvest(x, w, h) {
      const k = '#08060a', gy = h * 0.86; x.fillStyle = k; x.fillRect(0, gy, w, h);
      for (let i = 0; i < 120; i++) { const px = i * 4 + (i % 3), ht = 14 + ((i * 37) % 9); x.fillRect(px, gy - ht, 1.6, ht); x.beginPath(); x.moveTo(px, gy - ht * 0.6); x.lineTo(px + 5, gy - ht * 0.75); x.lineTo(px + 1, gy - ht * 0.55); x.fill(); } // the corn
      x.beginPath(); x.moveTo(70, gy); x.lineTo(70, 160); x.lineTo(84, 138); x.lineTo(110, 126); x.lineTo(136, 138); x.lineTo(150, 160); x.lineTo(150, gy); x.fill(); // the barn
      x.fillRect(156, 120, 24, 90); x.beginPath(); x.arc(168, 120, 12, PI, 0); x.fill(); // the silo
      x.fillStyle = 'rgba(255,150,60,0.85)'; x.fillRect(104, 146, 12, 10);
      x.strokeStyle = k; x.lineWidth = 2; x.beginPath(); x.moveTo(392, gy); x.lineTo(404, 120); x.lineTo(416, gy); x.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; x.beginPath(); x.moveTo(404, 116); x.lineTo(404 + Math.cos(a) * 20, 116 + Math.sin(a) * 20); x.stroke(); } // the windmill
      x.fillStyle = k; x.fillRect(258, 160, 3, 50); x.fillRect(244, 172, 31, 3); x.beginPath(); x.arc(259.5, 160, 6, 0, TAU); x.fill(); x.fillRect(250, 153, 19, 2); x.fillRect(255, 147, 9, 7); // a scarecrow
      x.fillStyle = 'rgba(255,170,60,0.9)'; for (const [px, py] of [[210, 210], [300, 214], [340, 209]]) { x.beginPath(); x.arc(px, py, 3.5, 0, TAU); x.fill(); }
    },
    carnival(x, w, h) { x.fillStyle = '#07040c'; x.fillRect(0, h * 0.88, w, h); x.strokeStyle = '#07040c'; x.lineWidth = 3; const cx = 340, cy = 120, R = 66; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.stroke(); x.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.stroke(); x.fillStyle = '#07040c'; x.fillRect(cx + Math.cos(a) * R - 5, cy + Math.sin(a) * R, 10, 8); } x.lineWidth = 4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx - 40, h * 0.88); x.moveTo(cx, cy); x.lineTo(cx + 40, h * 0.88); x.stroke(); x.fillStyle = '#07040c'; x.beginPath(); x.moveTo(60, h * 0.88); x.lineTo(140, 128); x.lineTo(220, h * 0.88); x.fill(); x.fillStyle = 'rgba(160,20,30,0.5)'; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(140, 128); x.lineTo(76 + i * 40, h * 0.88); x.lineTo(92 + i * 40, h * 0.88); x.fill(); } for (let i = 0; i < 24; i++) { const px = i * 20 + 10, py = 176 + Math.sin(i * 0.8) * 6; blot(x, px, py, 4, i % 2 ? '255,200,90' : '255,80,120', 0.9); } },
    abattoir(x, w, h) { x.fillStyle = '#070302'; x.fillRect(0, h * 0.84, w, h); for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(20 + i * 64, h * 0.84); x.lineTo(20 + i * 64, 168); x.lineTo(70 + i * 64, 150); x.lineTo(70 + i * 64, h * 0.84); x.fill(); } for (const [px, ht] of [[90, 96], [300, 120], [350, 80]]) x.fillRect(px, h * 0.84 - ht, 14, ht); x.fillStyle = 'rgba(255,150,60,0.8)'; for (let i = 0; i < 9; i++) x.fillRect(40 + i * 48, 186, 5, 4); },
    asylum(x, w, h) { x.fillStyle = '#030504'; x.fillRect(0, h * 0.86, w, h); x.fillRect(90, 140, 300, 72); x.fillRect(215, 100, 50, 50); x.beginPath(); x.arc(240, 100, 25, PI, 0); x.fill(); x.fillStyle = 'rgba(200,255,200,0.12)'; for (let i = 0; i < 12; i++) x.fillRect(102 + i * 24, 154, 10, 14); x.fillStyle = 'rgba(210,255,210,0.85)'; x.fillRect(222, 116, 8, 10); x.strokeStyle = '#030504'; x.lineWidth = 1.5; for (let i = 0; i < 60; i++) { x.beginPath(); x.moveTo(i * 8, h); x.lineTo(i * 8, h * 0.78); x.stroke(); } x.beginPath(); for (let i = 0; i < 60; i++) { x.moveTo(i * 8, h * 0.78); x.lineTo(i * 8 + 8, h * 0.79); } x.stroke(); },
    hellmouth(x, w, h) { x.fillStyle = '#1a0202'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 24; i++) x.lineTo(i * 20, 150 + Math.sin(i * 1.7) * 18 + ((i * 37) % 23)); x.lineTo(w, h); x.fill(); const g = x.createLinearGradient(0, 200, 0, h); g.addColorStop(0, 'rgba(255,120,20,0.0)'); g.addColorStop(1, 'rgba(255,90,10,0.9)'); x.fillStyle = g; x.fillRect(0, 200, w, 40); x.fillStyle = '#0c0101'; x.beginPath(); x.moveTo(300, h * 0.9); x.lineTo(350, 100); x.lineTo(372, 100); x.lineTo(430, h * 0.9); x.fill(); blot(x, 361, 98, 26, '255,120,30', 0.8); x.strokeStyle = '#0c0101'; x.lineWidth = 3; for (const px of [60, 120, 190]) { x.beginPath(); x.moveTo(px, h); x.lineTo(px + 4, 150); x.stroke(); } },
    gehenna(x, w, h) { x.fillStyle = '#050000'; x.fillRect(0, h * 0.86, w, h); for (let i = 0; i < 30; i++) { const px = i * 17, ht = 20 + ((i * 53) % 50); x.beginPath(); x.moveTo(px - 5, h * 0.87); x.lineTo(px + 2, h * 0.87 - ht); x.lineTo(px + 6, h * 0.87); x.fill(); } x.strokeStyle = '#050000'; for (const px of [110, 380]) { x.lineWidth = 3; x.beginPath(); x.moveTo(px, h); x.lineTo(px, 110); x.lineTo(px + 40, 110); x.stroke(); x.lineWidth = 1; x.beginPath(); x.moveTo(px + 34, 110); x.lineTo(px + 34, 128); x.stroke(); x.lineWidth = 2; x.strokeRect(px + 24, 128, 20, 30); } },
    nowhere(x, w, h) { // trunks, each row paler than the one in front of it, and snow
      const f = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, base = h * 0.84; x.fillStyle = 'rgba(214,218,220,0.8)'; x.fillRect(0, base, w, h);
      [[34, '#a4a9ac', 1.6, 0.8], [22, '#8b9093', 2.6, 0.86], [13, '#666b6e', 4.4, 0.93], [6, '#33373a', 8.5, 1.04]].forEach(([n, c, t, y], k) => {
        for (let i = 0; i < n; i++) { const px = ((i + f(i, k)) / n) * w * 1.04 - 8, q = t * (0.7 + f(i, k + 9) * 0.7), g = h * y - f(i, k + 5) * 6; x.fillStyle = c; x.beginPath(); x.moveTo(px - q * 0.5, g); x.lineTo(px - q * 0.26, -4); x.lineTo(px + q * 0.26, -4); x.lineTo(px + q * 0.5, g); x.fill(); x.strokeStyle = c; for (let b = 0; b < 9; b++) { const by = f(i * 9 + b, k) * h * 0.62, s = f(b, i + k) < 0.5 ? -1 : 1, l = q * (2.2 + f(b, i) * 4.5); x.lineWidth = Math.max(0.5, q * 0.13); x.beginPath(); x.moveTo(px, by); x.quadraticCurveTo(px + s * l * 0.5, by - l * 0.1, px + s * l, by + l * 0.16); x.stroke(); } x.fillStyle = 'rgba(226,230,232,0.55)'; x.fillRect(px + q * 0.12, 0, q * 0.14, g); }
        const m = x.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(180,184,187,0.34)'); m.addColorStop(1, 'rgba(196,200,203,0.2)'); if (k < 3) { x.fillStyle = m; x.fillRect(0, 0, w, h); }
      });
      for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(255,255,255,${0.35 + f(i, 3) * 0.6})`; x.beginPath(); x.arc(f(i, 1) * w, f(i, 2) * h, 0.5 + f(i, 4) * 1.1, 0, 7); x.fill(); }
    },
    vesper(x, w, h) { // the skyline over the canal: stepped towers, lit windows, a blade of neon, the elevated train
      const b = h * 0.86; for (let i = 0; i < 24; i++) { const px = i * 22 - 6, ht = 40 + ((i * 67) % 96), bw = 22 + (i * 13) % 12; x.fillStyle = i % 2 ? '#0c0814' : '#120a1c'; x.fillRect(px, b - ht, bw, h); x.fillRect(px + bw * 0.25, b - ht - 12, bw * 0.5, 14); if (i % 5 === 2) x.fillRect(px + bw * 0.47, b - ht - 36, 2, 30); for (let k = 0; k < ht / 9; k++) for (let j = 0; j < 3; j++) if ((i * 7 + k * 5 + j * 11) % 4 === 0) { x.fillStyle = ['#ffc070', '#ff9a50', '#ff5a90', '#80c8ff'][(i + k + j) % 4]; x.fillRect(px + 4 + j * 7, b - ht + 6 + k * 9, 3, 4); } }
      blot(x, 366, 130, 60, '255,40,110', 0.5); x.fillStyle = '#0a0610'; x.fillRect(352, 66, 28, 150); x.strokeStyle = '#ff4a8a'; x.lineWidth = 3; x.strokeRect(355, 70, 22, 120); x.fillStyle = '#ffd0e0'; for (let i = 0; i < 6; i++) x.fillRect(361, 78 + i * 19, 10, 11);
      x.fillStyle = '#07040c'; x.fillRect(0, b - 24, w, 6); for (let i = 0; i < 9; i++) x.fillRect(i * 62 + 10, b - 24, 5, 40); x.fillRect(120, b - 42, 128, 19); x.fillStyle = '#ffd890'; for (let i = 0; i < 12; i++) x.fillRect(125 + i * 10.3, b - 37, 6, 6); x.fillStyle = '#07040c'; x.fillRect(0, b + 8, w, h);
    },
    ravenmoor(x, w, h) { x.fillStyle = '#05070a'; x.fillRect(0, h * 0.86, w, h); for (let i = 0; i < 18; i++) { const px = i * 28, ht = 30 + ((i * 41) % 60); x.fillRect(px, h * 0.86 - ht, 24, ht); } x.beginPath(); x.moveTo(250, h * 0.86); x.lineTo(250, 120); x.lineTo(262, 70); x.lineTo(274, 120); x.lineTo(274, h * 0.86); x.fill(); x.fillStyle = 'rgba(255,150,60,0.75)'; for (let i = 0; i < 26; i++) x.fillRect((i * 97) % w, 160 + ((i * 31) % 40), 3, 4); blot(x, 400, 212, 40, '255,100,30', 0.5); },
    nattmark(x, w, h) { x.fillStyle = '#040508'; x.fillRect(0, h * 0.86, w, h); for (let i = 0; i < 9; i++) { const px = 10 + i * 54, wd = 40, ht = 30 + (i % 3) * 8; x.fillRect(px, h * 0.86 - ht, wd, ht); x.beginPath(); x.moveTo(px - 4, h * 0.86 - ht); x.lineTo(px + wd / 2, h * 0.86 - ht - 30); x.lineTo(px + wd + 4, h * 0.86 - ht); x.fill(); if (i % 2) { x.fillStyle = 'rgba(255,190,90,0.7)'; x.fillRect(px + 14, h * 0.86 - ht + 10, 6, 6); x.fillStyle = '#040508'; } } },
    slackwater(x, w, h) { // the sign, the palms, the lit pool, and towers on the other side of the water
      const b = h * 0.8, palm = (px, py, s, l) => { x.strokeStyle = x.fillStyle = '#0c0818'; x.lineWidth = 5 * s; x.beginPath(); x.moveTo(px, b + 30); x.quadraticCurveTo(px + l * 0.2, py + 60 * s, px + l, py); x.stroke(); for (let i = 0; i < 11; i++) { const a = -PI + i / 10 * PI * 1.12 - 0.18, q = 46 * s; x.lineWidth = 4 * s; x.beginPath(); x.moveTo(px + l, py); x.quadraticCurveTo(px + l + Math.cos(a) * q * 0.7, py + Math.sin(a) * q * 0.7 - 10 * s, px + l + Math.cos(a) * q, py + Math.sin(a) * q * 0.5 + 16 * s); x.stroke(); } };
      for (let i = 0; i < 26; i++) { const px = i * 20 - 4, ht = 16 + ((i * 53) % 60) * (i > 8 && i < 19 ? 1.2 : 0.5), bw = 16; x.fillStyle = '#160e26'; x.fillRect(px, b - ht, bw, ht); for (let k = 0; k < ht / 7; k++) for (let j = 0; j < 3; j++) if ((i * 7 + k * 5 + j * 3) % 3 === 0) { x.fillStyle = ['#ffd090', '#ff9a70', '#80e0e0', '#ff80b0'][(i + k) % 4]; x.fillRect(px + 2 + j * 5, b - ht + 4 + k * 7, 2, 2); } }
      x.fillStyle = '#0a1420'; x.fillRect(0, b, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = ['rgba(255,130,150,.4)', 'rgba(80,220,220,.35)', 'rgba(255,200,130,.4)'][i % 3]; x.fillRect((i * 83) % w, b + 3 + (i * 7) % 34, 8 + (i % 5) * 5, 1.4); }
      palm(60, 78, 1.1, 22); palm(120, 104, 0.8, -12); palm(462, 84, 1.05, -22); x.fillStyle = '#100a1a'; x.fillRect(396, 88, 6, 150); x.fillRect(418, 88, 6, 150); blot(x, 410, 82, 66, '255,60,140', 0.5); x.fillStyle = '#12202a'; x.beginPath(); x.ellipse(410, 80, 52, 20, -0.06, 0, TAU); x.fill(); x.strokeStyle = '#ffb060'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#ff6aa8'; x.font = 'italic 25px "Brush Script MT", cursive'; x.textAlign = 'center'; x.fillText('Low Tide', 410, 88); x.fillStyle = '#48e8e0'; x.font = 'bold 17px Impact, sans-serif'; x.fillText('MOTEL', 410, 122); x.textAlign = 'left';
    },
    juniper(x, w, h) { // a street of low houses with snow on the roofs, coloured lights along the gutters, the big tree in the middle
      const b = h * 0.86; x.fillStyle = '#c8d6ec'; x.fillRect(0, b, w, h); x.fillStyle = 'rgba(40,60,100,.55)'; x.fillRect(0, b, w, h); const C = ['#ff5a3a', '#4ae070', '#ffc84a', '#5a96ff'];
      [[8, 92, 34, 1], [116, 100, 24, 0], [292, 104, 26, 0], [408, 66, 36, 1]].forEach(([px, wd, ht], i) => { x.fillStyle = ['#1c2838', '#2a2620', '#1e2a24', '#2a1a1a'][i]; x.fillRect(px, b - ht, wd, ht); x.fillStyle = '#b8c8e2'; x.beginPath(); x.moveTo(px - 7, b - ht + 3); x.lineTo(px + wd * 0.5, b - ht - 30); x.lineTo(px + wd + 7, b - ht + 3); x.closePath(); x.fill(); x.fillStyle = '#ffb45a'; for (let k = 0; k < 3; k++) x.fillRect(px + wd * (0.18 + k * 0.26), b - ht + 9, 9, 10); for (let k = 0; k < 12; k++) { x.fillStyle = C[k % 4]; x.beginPath(); x.arc(px - 5 + (wd + 10) * k / 11, b - ht + 5, 1.7, 0, TAU); x.fill(); } });
      x.fillStyle = '#0c1a18'; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(252, b - 128 + k * 20); x.lineTo(252 - 14 - k * 8, b - 84 + k * 21); x.lineTo(252 + 14 + k * 8, b - 84 + k * 21); x.fill(); } for (let k = 0; k < 46; k++) { const y = (k / 46), q = 6 + y * 38; blot(x, 252 + Math.sin(k * 2.4) * q, b - 112 + y * 108, 3.4, ['255,90,60', '80,230,120', '255,200,80', '100,150,255'][k % 4], 0.95); } blot(x, 252, b - 130, 16, '255,215,130', 0.95); blot(x, 252, b - 60, 90, '255,170,90', 0.22);
      for (let i = 0; i < 70; i++) blot(x, (i * 89) % w, (i * 47) % (h * 0.94), 1.5 + (i % 3) * 0.5, '255,255,255', 0.8);
    },
    kaltenberg(x, w, h) { x.fillStyle = '#080b12'; x.fillRect(0, h * 0.86, w, h); for (let i = 0; i < 8; i++) { const px = 20 + i * 58, wd = 42, ht = 26 + (i % 3) * 6; x.fillRect(px, h * 0.86 - ht, wd, ht); x.beginPath(); x.moveTo(px - 6, h * 0.86 - ht); x.lineTo(px + wd / 2, h * 0.86 - ht - 26); x.lineTo(px + wd + 6, h * 0.86 - ht); x.fill(); x.strokeStyle = 'rgba(220,235,255,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px - 6, h * 0.86 - ht); x.lineTo(px + wd / 2, h * 0.86 - ht - 26); x.lineTo(px + wd + 6, h * 0.86 - ht); x.stroke(); x.fillStyle = '#080b12'; } x.fillRect(384, 90, 18, 120); x.beginPath(); x.arc(393, 88, 13, 0, TAU); x.fill(); x.fillRect(391, 62, 4, 16); for (let i = 0; i < 60; i++) blot(x, (i * 89) % w, (i * 47) % (h * 0.8), 1.6, '255,255,255', 0.8); },
    bayou(x, w, h) { // a stern-wheeler going down the river in front of the cypress, every window lit, the moon's path on the water
      const wl = 200, ink = '#030605';
      x.fillStyle = '#060c0a'; x.fillRect(0, wl - 12, w, 14);
      for (let i = 0; i < 17; i++) { const px = i * 30 + ((i * 17) % 13), ht = 28 + ((i * 37) % 34); if (px > 96 && px < 156) continue; x.fillRect(px - 2, wl - ht, 4, ht); x.beginPath(); x.ellipse(px, wl - ht, 16 + (i % 3) * 3, 6, 0, 0, TAU); x.fill(); for (let k = 0; k < 6; k++) x.fillRect(px - 15 + k * 6, wl - ht + 3, 1.5, 6 + ((i + k) * 7) % 14); }
      const g = x.createLinearGradient(0, wl, 0, h); g.addColorStop(0, '#0f1c17'); g.addColorStop(1, '#030605'); x.fillStyle = g; x.fillRect(0, wl, w, h - wl);
      for (let i = 0; i < 12; i++) { const y = wl + 3 + i * 3.2, hw = 9 - i * 0.4 + ((i * 7) % 5); x.fillStyle = `rgba(205,235,210,${0.5 - i * 0.03})`; x.fillRect(126 - hw + ((i * 5) % 7) - 3, y, hw * 2, 1.2); }
      x.fillStyle = ink;
      x.beginPath(); x.moveTo(226, wl - 5); x.lineTo(452, wl - 5); x.lineTo(450, wl + 3); x.lineTo(240, wl + 3); x.fill();               // the hull
      x.fillRect(244, wl - 21, 192, 3); x.fillRect(258, wl - 36, 172, 3); x.fillRect(306, wl - 46, 66, 10); x.fillRect(318, wl - 60, 14, 14); // the decks, the texas, the pilothouse
      for (let i = 0; i < 13; i++) x.fillRect(248 + i * 15, wl - 21, 2, 16); for (let i = 0; i < 12; i++) x.fillRect(262 + i * 15, wl - 36, 1.5, 15);
      x.fillRect(266, wl - 34, 160, 13);
      for (const [sx, top] of [[276, 104], [290, 110]]) { x.fillRect(sx - 3, top, 6, wl - 36 - top); x.beginPath(); x.moveTo(sx - 7, top - 6); x.lineTo(sx + 7, top - 6); x.lineTo(sx + 3, top + 4); x.lineTo(sx - 3, top + 4); x.fill(); }
      x.fillRect(228, wl - 30, 1.5, 26); blot(x, 229, wl - 30, 5, '255,190,110', 0.9);                                                   // the jackstaff and its lantern
      x.strokeStyle = ink; x.lineWidth = 2; x.beginPath(); x.arc(458, wl - 9, 13, 0, TAU); x.stroke(); x.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const a = (i / 8) * PI; x.beginPath(); x.moveTo(458 - Math.cos(a) * 13, wl - 9 - Math.sin(a) * 13); x.lineTo(458 + Math.cos(a) * 13, wl - 9 + Math.sin(a) * 13); x.stroke(); }
      x.fillStyle = 'rgba(255,190,110,0.9)'; for (let i = 0; i < 11; i++) x.fillRect(272 + i * 14, wl - 31, 5, 6); for (let i = 0; i < 4; i++) x.fillRect(312 + i * 15, wl - 43, 4, 4); x.fillRect(321, wl - 56, 8, 5);
      blot(x, 300, wl - 10, 16, '255,120,40', 0.7); blot(x, 300, wl - 10, 5, '255,200,120', 0.9);                                         // the fires under the boilers
      for (let i = 0; i < 11; i++) x.fillStyle = 'rgba(255,180,100,0.28)', x.fillRect(274 + i * 14 + ((i * 3) % 4), wl + 5 + (i % 3) * 3, 3, 6 + (i % 4) * 3); // the windows in the water
      for (let k = 0; k < 9; k++) blot(x, 290 + k * 16, 98 - k * 4 + Math.sin(k) * 3, 9 + k * 2.5, '26,34,30', 0.55 - k * 0.04);          // smoke trailing back
      x.save(); x.globalCompositeOperation = 'lighter'; const sb = x.createLinearGradient(318, wl - 58, 150, wl - 20); sb.addColorStop(0, 'rgba(220,235,255,0.3)'); sb.addColorStop(1, 'rgba(220,235,255,0)'); x.fillStyle = sb; x.beginPath(); x.moveTo(320, wl - 60); x.lineTo(150, wl - 40); x.lineTo(160, wl - 6); x.lineTo(320, wl - 56); x.fill(); x.restore(); // the searchlight on the bank
      for (let i = 0; i < 26; i++) blot(x, (i * 83) % w, wl - 6 - ((i * 29) % 40), 1.8, '200,255,110', 0.9);                               // fireflies
    },
    hadal(x, w, h) { x.fillStyle = '#010608'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 16; i++) x.lineTo(i * 30, 190 + Math.sin(i * 1.3) * 10); x.lineTo(w, h); x.fill(); x.beginPath(); x.arc(250, 196, 54, PI, 0); x.fill(); x.fillRect(120, 186, 260, 12); for (let i = 0; i < 6; i++) blot(x, 210 + i * 16, 180 - Math.sin((i / 5) * PI) * 22, 3, '120,255,230', 0.9); x.strokeStyle = 'rgba(2,14,16,0.9)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(30 + i * 50, h); x.quadraticCurveTo(40 + i * 50 + Math.sin(i) * 20, 150, 26 + i * 50, 110 + (i % 3) * 20); x.stroke(); } },
  };
  const cards = {};
  const keep = [];
  SS.Sky.card = function (id, k = 1) { // (k: how many times sharper than a card, for the posters)
    const key = k === 1 ? id : id + '@' + k; if (cards[key] !== undefined) return cards[key];
    const c = CFG[id]; if (!c) return (cards[key] = null);
    try {
      const W = 480, H = 240, b = c.body, az = c.cardAz != null ? c.cardAz : b && typeof b.az === 'number' ? b.az : 0.6;
      const bAz = b ? (typeof b.az === 'number' ? b.az : az - 0.5) : az, bEl = b ? (b.cardEl != null ? b.cardEl : b.el) : 0;
      const cv = canvas(W * k, H * k, (x) => {
        x.scale(k, k); const V = view(x, W, H, az - 0.95, az + 0.95, -0.1, 0.85, hash(id)), r = rng(hash(id) + 99);
        c.paint(V);
        const add = (f) => { x.save(); x.globalCompositeOperation = 'lighter'; f(); x.restore(); };
        if (c.stars) { const n = Math.round((1 - c.stars[0]) * 3200 * c.stars[1]); for (let i = 0; i < n; i++) { x.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`; const s = r() < 0.08 ? 1.6 : 0.9; x.fillRect(r() * W, r() * V.Y(0.08), s, s); } }
        if (c.aurora) add(() => { for (let k = 0; k < 4; k++) { const y0 = V.Y(0.18 + k * 0.08); for (let px = 0; px < W; px += 2) { const top = y0 - 40 - Math.sin(px * 0.02 + k) * 18 - Math.sin(px * 0.05 + k * 2) * 8, g = x.createLinearGradient(0, top, 0, y0 + Math.sin(px * 0.03 + k) * 10); g.addColorStop(0, 'rgba(154,48,255,0)'); g.addColorStop(0.6, `rgba(40,255,160,${0.06 + 0.05 * Math.sin(px * 0.11 + k)})`); g.addColorStop(1, 'rgba(24,255,154,0)'); x.fillStyle = g; x.fillRect(px, top, 2, y0 - top + 14); } } });
        if (c.vortex) add(() => { for (let k = 0; k < 7; k++) { x.strokeStyle = `rgba(255,${120 - k * 10},30,${0.35 - k * 0.03})`; x.lineWidth = 9 - k; x.beginPath(); for (let t = 0; t < 1; t += 0.02) { const a = t * 5 + k * 0.9, R = 30 + t * 330, px = W / 2 + Math.cos(a) * R, py = -70 + Math.sin(a) * R * 0.28; t ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } blot(x, W / 2, -10, 120, '255,170,60', 0.55); });
        if (c.clouds) { const cl = c.clouds, dk = rgbOf(cl.dark), lt = rgbOf(cl.lit); for (let i = 0; i < 26; i++) V.glow(az - 0.95 + r() * 1.9, 0.05 + r() * 0.5, 0.1 + r() * 0.22, 0.025 + r() * 0.05, r() < 0.3 ? lt : dk, 0.25 + (1 - cl.cover) * 0.6); }
        if (c.beams) add(() => { for (const [bx, lean] of [[110, 0.35], [380, -0.25]]) { const g = x.createLinearGradient(bx, H, bx + lean * 200, 0); g.addColorStop(0, 'rgba(200,184,255,0.35)'); g.addColorStop(1, 'rgba(200,184,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(bx - 4, H); x.lineTo(bx + lean * 260 - 30, 0); x.lineTo(bx + lean * 260 + 30, 0); x.lineTo(bx + 4, H); x.fill(); } });
        if (b && b.kind === 'tex' && !b.swim) {
          const art = b.tex(), R = Math.max(14, b.rad * V.ky * 1.05);
          V.glow(bAz, bEl, b.rad * 3, b.rad * 3, rgbOf(b.glow), 0.6, 'lighter');
          V.spot(bAz, bEl, (px, py) => x.drawImage(art, px - R, py - R, R * 2, R * 2));
          if (b.halo) V.spot(bAz, bEl, (px, py) => { x.strokeStyle = 'rgba(200,220,255,0.14)'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 0.384 * V.ky, 0, TAU); x.stroke(); });
          if (c.sleigh) V.spot(bAz, bEl, (px, py) => x.drawImage(sleighArt(), px - R * 2.4, py - R * 0.55, R * 3.6, R * 1.12));
        }
        if (b && b.kind === 'glow') V.glow(bAz, bEl, 0.12, 0.12, '255,200,120', 0.8, 'lighter');
        if (b && b.kind === 'blacksun') V.spot(bAz, bEl, (px, py) => { const R = b.rad * V.ky * 1.3; add(() => { blot(x, px, py, R * 3.2, '200,186,140', 0.55); blot(x, px, py, R * 1.5, '255,244,216', 0.7); }); x.fillStyle = '#020101'; x.beginPath(); x.arc(px, py, R, 0, TAU); x.fill(); });
        if (b && b.kind === 'eye') V.spot(bAz, bEl, (px, py) => { const hh = b.size[1] * V.ky, ww = b.size[0] * V.ky * 0.9; blot(x, px, py, hh * 1.3, '160,10,8', 0.3); x.fillStyle = '#5a0606'; x.beginPath(); x.moveTo(px, py - hh); x.quadraticCurveTo(px + ww, py, px, py + hh); x.quadraticCurveTo(px - ww, py, px, py - hh); x.fill(); x.fillStyle = '#c89a5a'; x.beginPath(); x.moveTo(px, py - hh * 0.8); x.quadraticCurveTo(px + ww * 0.6, py, px, py + hh * 0.8); x.quadraticCurveTo(px - ww * 0.6, py, px, py - hh * 0.8); x.fill(); x.fillStyle = '#e06010'; x.beginPath(); x.arc(px, py, ww * 0.32, 0, TAU); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.ellipse(px, py, ww * 0.07, ww * 0.26, 0, 0, TAU); x.fill(); });
        if (c.meteors) add(() => { for (const [mx, my] of [[300, 40], [360, 80]]) { const g = x.createLinearGradient(mx, my, mx + 70, my + 30); g.addColorStop(0, 'rgba(255,244,216,0)'); g.addColorStop(1, 'rgba(255,244,216,0.9)'); x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + 70, my + 30); x.stroke(); } });
        if (c.fireworks) add(() => { for (const [fx, fy, col] of [[110, 60, '255,80,60'], [400, 46, '120,255,140'], [170, 26, '255,200,90']]) for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; for (let k = 1; k < 5; k++) blot(x, fx + Math.cos(a) * k * 8, fy + Math.sin(a) * k * 8 + k * k * 0.6, 1.8, col, 0.9 - k * 0.15); } });
        if (c.lanterns) for (let i = 0; i < 22; i++) { const px = r() * W, py = 30 + r() * 140; blot(x, px, py, 6, '255,150,60', 0.5); blot(x, px, py, 2, '255,230,170', 1); }
        if (c.ravens) { x.strokeStyle = '#020203'; x.lineWidth = 1.6; for (let i = 0; i < 14; i++) { const px = 120 + r() * 300, py = 30 + r() * 110, s = 3 + r() * 4; x.beginPath(); x.moveTo(px - s, py - s * 0.5); x.quadraticCurveTo(px - s * 0.4, py - s * 0.6, px, py); x.quadraticCurveTo(px + s * 0.4, py - s * 0.6, px + s, py - s * 0.5); x.stroke(); } }
        if (c.shafts) add(() => { for (let i = 0; i < 6; i++) { const sx = 40 + i * 80 + r() * 30, g = x.createLinearGradient(0, 0, 0, H * 0.8); g.addColorStop(0, 'rgba(42,122,138,0.4)'); g.addColorStop(1, 'rgba(42,122,138,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx + 26, 0); x.lineTo(sx + 70, H * 0.8); x.lineTo(sx + 10, H * 0.8); x.fill(); } });
        if (c.snow) for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(154,200,200,${0.2 + r() * 0.5})`; x.fillRect(r() * W, r() * H, 1.3, 1.3); }
        if (c.jelly) for (let i = 0; i < 4; i++) { const px = 60 + r() * 360, py = 50 + r() * 100, col = i % 2 ? '64,255,208' : '255,64,192'; blot(x, px, py, 18, col, 0.35); blot(x, px, py, 4, col, 0.9); }
        if (b && b.swim) { x.globalAlpha = 0.85; x.drawImage(b.tex(), 150, 70, 300, 150); x.globalAlpha = 1; }
        (SIL[c.sil] || (() => {}))(x, W, H);
        const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
      });
      cards[key] = cv.toDataURL('image/jpeg', 0.86); if (k > 1) return cards[key]; const im = new Image(); im.src = cards[key]; if (im.decode) im.decode().catch(() => {}); keep.push(im); return cards[key]; // decoded now, not mid-scroll
    } catch (e) { console.error('sky card', id, e); return (cards[key] = null); }
  };
  // paint the cards a little after the page is up, one at a time, so the Deploy page opens without a stall
  addEventListener('load', () => { const ids = Object.keys(CFG); let i = 0; const next = () => { if (i < ids.length) { SS.Sky.card(ids[i++]); setTimeout(next, 60); } }; setTimeout(next, 1500); });
})(window.SS);
