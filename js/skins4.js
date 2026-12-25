// DEAD HOURS: weapon skins, part four
// What Do You See? (Sinister, legendary): black ink pressed between the two halves of a yellowed test card, the same on
// both sides, and it never dries. The ink is not painted on: a few lines added to the gun's own shader work it out as it
// is drawn, so it creeps, swells and splits while you hold it. The card hanging off the gun turns its blot into something
// for a moment (a moth with eyes on its wings, a skull, a ribcage, a horned head) and lets it go again, and every kill
// leaves a blot hanging in the air over the body while something whispers the question.
(function (SS) {
  'use strict';
  const K = SS.SkinKit; if (!K || !SS.Skins) return;
  const { P, KILL, SND, NORM, osc, rnd, pick, rdir, mul32, env, CHARM_CSS, V0 } = K;
  const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, NOOP = () => {};
  const ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

  // ======================= the ink, in GLSL =======================
  // value noise in three dimensions (the third one is time), three octaves: enough to read as ink, cheap enough for a phone
  const NOISE = `
float inkH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float inkN(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(inkH(i), inkH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(inkH(i + vec3(0.0, 1.0, 0.0)), inkH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(inkH(i + vec3(0.0, 0.0, 1.0)), inkH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(inkH(i + vec3(0.0, 1.0, 1.0)), inkH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float inkF(vec3 p) { return inkN(p) * 0.56 + inkN(p * 2.07 + vec3(5.2, 1.3, 2.9)) * 0.28 + inkN(p * 4.31 + vec3(1.7, 9.2, 4.4)) * 0.16; }
`;
  // On the gun. A skin's UVs are the gun's own space in even 10 cm tiles (js/skins.js), so each tile along the gun is one
  // card, folded down its middle: the noise is read from the fold outwards, so both halves are the same. The ink gathers
  // on the fold and thins out towards the card's edges, pools darker at its rim, throws a few specks, and here and there
  // it is red. The time runs through the noise, so nothing ever settles.
  const BODY = `
float inkWet = 0.0, inkRed = 0.0;
#ifdef USE_MAP
{
  vec4 texelColor = mapTexelToLinear(texture2D(map, vUv));
  float cI = floor(vUv.x), mx = abs(fract(vUv.x) - 0.5), z = uInkT * 0.12 + cI * 7.31;
  float edge = smoothstep(0.32, 0.5, mx); // a margin of clean card between one card and the next
  float n = inkF(vec3(mx * 2.8, vUv.y * 2.8, z)) + 0.26 - mx * 0.5 - edge * 0.5;
  float th = 0.6 + 0.025 * sin(uInkT * 0.8 + cI * 1.7);
  float a = smoothstep(th, th + 0.016, n), rim = 1.0 - smoothstep(th + 0.01, th + 0.075, n);
  a = max(a, smoothstep(0.8, 0.82, inkN(vec3(mx * 26.0, vUv.y * 26.0, z * 0.7 + 3.0))) * smoothstep(th - 0.16, th - 0.05, n) * (1.0 - edge));
  float rn = inkF(vec3(mx * 3.4 + 13.0, vUv.y * 3.4 + 4.0, uInkT * 0.09 + cI * 3.7)) + 0.1 - abs(mx - 0.2) * 1.2 - edge * 0.5;
  float r = smoothstep(0.66, 0.675, rn);
  texelColor.rgb = mix(texelColor.rgb, mix(vec3(0.1, 0.088, 0.094), vec3(0.035, 0.03, 0.034), rim), a);
  texelColor.rgb = mix(texelColor.rgb, mix(vec3(0.3, 0.015, 0.035), vec3(0.52, 0.05, 0.07), smoothstep(0.675, 0.73, rn)), r);
  diffuseColor *= texelColor;
  inkWet = max(a, r); inkRed = r;
}
#endif
`;
  // On the test card: the same ink, folded the same way, but every few seconds it is pulled into a figure and let go again
  const CARD = `
float inkWet = 0.0;
#ifdef USE_MAP
{
  vec4 texelColor = mapTexelToLinear(texture2D(map, vUv));
  float mx = abs(vUv.x - 0.5), vy = abs(vUv.y - 0.5);
  float n = inkF(vec3(mx * 4.6, vUv.y * 4.6, uInkT * 0.22)) + 0.3 - mx * 1.2 - vy * 0.95;
  vec2 wv = vec2(inkN(vec3(mx * 11.0, vUv.y * 11.0, uInkT * 0.3)), inkN(vec3(mx * 11.0 + 7.0, vUv.y * 11.0, uInkT * 0.3))) - 0.5;
  vec2 fu = vec2((uFigI + clamp(vUv.x + sign(vUv.x - 0.5) * wv.x * 0.04, 0.03, 0.97)) * 0.25, clamp((vUv.y - 0.5) * 1.32 + 0.5 + wv.y * 0.04, 0.03, 0.97));
  float fig = mix(texture2D(uFig, fu).r, texture2D(uFig, fu, 2.0).r, 0.5);
  n = mix(n, fig * 0.62 + 0.29 + (n - 0.5) * 0.45, uFigK * 0.92);
  float a = smoothstep(0.6, 0.62, n), rim = 1.0 - smoothstep(0.61, 0.68, n);
  texelColor.rgb = mix(texelColor.rgb, mix(vec3(0.1, 0.088, 0.094), vec3(0.035, 0.03, 0.034), rim), a);
  diffuseColor *= texelColor;
  inkWet = a;
}
#endif
`;
  // In the air, where something died: a pale card, ink blooming out from its fold, a figure for a moment, then it runs
  const KVS = `uniform float uSize; varying vec2 vP;
void main() { vP = position.xy; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * uSize; gl_Position = projectionMatrix * mv; }`;
  const KFS = `uniform float uAge; uniform float uSeed; uniform float uFigI; uniform sampler2D uFig; varying vec2 vP;
${NOISE}
void main() {
  float age = uAge, mx = abs(vP.x);
  float run = smoothstep(0.7, 1.7, age) * (0.08 + 0.3 * inkN(vec3(mx * 16.0, 2.0, uSeed)));
  vec2 q = vec2(mx, vP.y + run);
  float n = inkF(vec3(q * 3.8, uSeed + age * 0.3)) + 0.4 - length(vec2(mx * 1.45, q.y * 1.1)) * 1.1;
  vec2 wv = vec2(inkN(vec3(mx * 11.0, q.y * 11.0, uSeed)), inkN(vec3(mx * 11.0 + 7.0, q.y * 11.0, uSeed + 3.0))) - 0.5;
  vec2 fu = vec2((uFigI + clamp(vP.x * 1.05 + 0.5 + sign(vP.x) * wv.x * 0.045, 0.02, 0.98)) * 0.25, clamp(q.y * 1.05 + 0.5 + wv.y * 0.045, 0.02, 0.98));
  float fig = mix(texture2D(uFig, fu).r, texture2D(uFig, fu, 3.0).r, 0.6);
  float fk = smoothstep(0.12, 0.42, age) * (1.0 - smoothstep(0.95, 1.4, age)) * 0.85;
  n = mix(n, fig * 0.62 + 0.29 + (n - 0.5) * 0.55, fk);
  float th = mix(1.15, 0.6, smoothstep(0.0, 0.28, age));
  float a = smoothstep(th, th + 0.02, n), rim = a * (1.0 - smoothstep(th + 0.01, th + 0.06, n));
  vec2 cq = abs(vP) / vec2(0.44, 0.42);
  float cardA = (1.0 - smoothstep(0.8, 1.0, max(cq.x, cq.y))) * (smoothstep(0.04, 0.2, age) - smoothstep(0.35, 0.85, age)) * 0.5;
  float fade = 1.0 - smoothstep(1.2, 1.8, age);
  vec3 col = mix(vec3(0.86, 0.81, 0.7), mix(vec3(0.04, 0.032, 0.036), vec3(0.32, 0.03, 0.045), rim), a);
  float alpha = max(a, cardA) * fade;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}`;

  // ======================= the figures the ink becomes =======================
  // White on black, four to a strip: a moth with eyes on its wings, a skull, a ribcage, a horned head. Mipmapped, so the
  // shaders can read a sharp copy and a soft one and cut the slope between them wherever the noise pushes it.
  let FIG = null;
  function figTex() {
    if (FIG) return FIG;
    const c = SS.canvas(512, 128, (x) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, 512, 128);
      const cell = (i, fn) => { x.save(); x.translate(i * 128 + 64, 64); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round'; fn(); x.restore(); };
      const both = (fn) => { fn(1); fn(-1); };
      const hole = (fn) => { x.save(); x.fillStyle = '#000'; x.strokeStyle = '#000'; fn(); x.restore(); };
      cell(0, () => { // a moth
        both((s) => {
          x.beginPath(); x.moveTo(s * 4, -16); x.bezierCurveTo(s * 20, -50, s * 56, -52, s * 58, -30); x.bezierCurveTo(s * 60, -12, s * 44, 2, s * 6, 4); x.closePath(); x.fill();
          x.beginPath(); x.moveTo(s * 4, 4); x.bezierCurveTo(s * 34, 6, s * 50, 26, s * 38, 42); x.bezierCurveTo(s * 28, 54, s * 12, 40, s * 4, 22); x.closePath(); x.fill();
          x.lineWidth = 2.5; x.beginPath(); x.moveTo(s * 2, -36); x.quadraticCurveTo(s * 10, -52, s * 22, -57); x.stroke();
        });
        x.beginPath(); x.ellipse(0, 2, 6, 30, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(0, -32, 7, 0, TAU); x.fill();
        hole(() => both((s) => { x.beginPath(); x.arc(s * 33, -24, 8.5, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(s * 33, -24, 3.2, 0, TAU); x.fill(); x.fillStyle = '#000'; }));
      });
      cell(1, () => { // a skull
        x.beginPath(); x.arc(0, -12, 38, PI * 0.82, PI * 2.18); x.lineTo(28, 22); x.quadraticCurveTo(26, 46, 0, 48); x.quadraticCurveTo(-26, 46, -28, 22); x.closePath(); x.fill();
        hole(() => {
          both((s) => { x.beginPath(); x.ellipse(s * 15, -6, 11, 12, s * 0.2, 0, TAU); x.fill(); });
          x.beginPath(); x.moveTo(0, 8); x.lineTo(5, 20); x.lineTo(-5, 20); x.closePath(); x.fill();
          x.fillRect(-18, 31, 36, 2.5); for (let i = -3; i <= 3; i++) x.fillRect(i * 5.5 - 1, 26, 2, 15);
        });
      });
      cell(2, () => { // a ribcage
        x.fillRect(-4, -54, 8, 106);
        both((s) => { x.lineWidth = 6; x.beginPath(); x.moveTo(s * 4, -50); x.quadraticCurveTo(s * 24, -56, s * 42, -46); x.stroke(); });
        for (let i = 0; i < 6; i++) { const yy = -38 + i * 14, w = 44 - Math.abs(i - 2) * 5; x.lineWidth = 7 - i * 0.6; both((s) => { x.beginPath(); x.moveTo(s * 3, yy); x.bezierCurveTo(s * w * 0.6, yy - 8, s * w, yy + 4, s * w * 0.8, yy + 18); x.stroke(); }); }
      });
      cell(3, () => { // a horned head
        x.beginPath(); x.moveTo(0, -30); x.bezierCurveTo(24, -30, 30, -6, 22, 18); x.quadraticCurveTo(12, 44, 0, 48); x.quadraticCurveTo(-12, 44, -22, 18); x.bezierCurveTo(-30, -6, -24, -30, 0, -30); x.fill();
        both((s) => {
          x.lineWidth = 9; x.beginPath(); x.moveTo(s * 14, -24); x.bezierCurveTo(s * 26, -50, s * 46, -52, s * 54, -36); x.stroke();
          x.lineWidth = 5; x.beginPath(); x.moveTo(s * 51, -40); x.lineTo(s * 58, -26); x.stroke();
          x.beginPath(); x.moveTo(s * 20, -10); x.lineTo(s * 44, -6); x.lineTo(s * 24, 4); x.closePath(); x.fill();
        });
        hole(() => { both((s) => { x.beginPath(); x.ellipse(s * 10, -4, 7, 4, s * 0.45, 0, TAU); x.fill(); }); x.beginPath(); x.ellipse(0, 32, 6, 3, 0, 0, TAU); x.fill(); });
      });
    });
    FIG = new THREE.CanvasTexture(c); FIG.minFilter = THREE.LinearMipmapLinearFilter; FIG.wrapS = FIG.wrapT = THREE.ClampToEdgeWrapping;
    return FIG;
  }

  // ======================= blots on canvas (sprites and the Shop picture) =======================
  // Ink pushed out from a fold: soft balls walked outwards from the middle, added up and cut at one level (so they run
  // together like ink, necks and all), a few drops thrown further, then one half mirrored onto the other
  function blotCanvas(n, seed, o = {}) {
    const R = mul32(seed), h = n / 2;
    const f = SS.canvas(n, n, (x) => {
      x.globalCompositeOperation = 'lighter';
      const ball = (px, py, r, k) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
      for (let w = 0; w < (o.walks || 7); w++) {
        let px = h + R() * n * 0.04, py = n * (0.22 + R() * 0.56), r = n * (0.09 + R() * 0.07), a = (R() - 0.5) * 2.4;
        const steps = 5 + Math.floor(R() * 7);
        for (let k = 0; k < steps; k++) { ball(px, py, r, 0.55); a += (R() - 0.5) * 0.9; px += Math.cos(a) * r * 0.55; py += Math.sin(a) * r * 0.55; r *= 0.88; }
      }
      for (let i = 0; i < (o.drops || 10); i++) ball(h + n * (0.12 + R() * 0.32), n * (0.12 + R() * 0.76), n * (0.012 + R() * 0.03), 0.9);
      const id = x.getImageData(0, 0, n, n), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const a = Math.max(0, Math.min(255, (d[i + 3] - 118) * 10)); d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a; }
      x.globalCompositeOperation = 'source-over'; x.putImageData(id, 0, 0);
    });
    return SS.canvas(n, n, (x) => { x.drawImage(f, h, 0, h, n, h, 0, h, n); x.translate(n, 0); x.scale(-1, 1); x.drawImage(f, h, 0, h, n, h, 0, h, n); });
  }
  const tint = (c, col) => SS.canvas(c.width, c.height, (x) => { x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); });
  // sprites (cells of the shared atlas): three blots and a speck of ink
  const SPR = {
    blotA: K.sprite((x) => x.drawImage(blotCanvas(64, 11), -32, -32)),
    blotB: K.sprite((x) => x.drawImage(blotCanvas(64, 23, { walks: 9, drops: 6 }), -32, -32)),
    blotC: K.sprite((x) => x.drawImage(blotCanvas(64, 37, { walks: 5, drops: 14 }), -32, -32)),
    speck: K.sprite((x, W) => { x.fillStyle = W; x.beginPath(); x.arc(0, 0, 12, 0, TAU); x.fill(); for (let k = 0; k < 7; k++) { const a = k * 0.9, d = 11 + (k % 3) * 4; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 2.5 + (k % 2) * 2, 0, TAU); x.fill(); } }),
  };

  // ======================= painting =======================
  // something drawn near a tile's edge is drawn on the far side too, so the tile meets itself
  const wrap = (s, X, Y, r, fn) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { const px = X + dx, py = Y + dy; if (px > -r && px < s + r && py > -r && py < s + r) fn(px, py); } };
  function card(x, s, R, tone) { // yellowed card stock: clouds of age, fibres every way, a little foxing
    P.fill(x, s, tone);
    for (let i = 0; i < 22; i++) {
      const X = R() * s, Y = R() * s, r = 20 + R() * 60, c = R() < 0.5 ? 'rgba(255,250,230,0.12)' : 'rgba(150,120,70,0.1)';
      wrap(s, X, Y, r, (px, py) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); });
    }
    x.lineWidth = 0.7;
    for (let i = 0; i < 1100; i++) {
      const X = R() * s, Y = R() * s, a = R() * TAU, L = 2 + R() * 7, c = `rgba(${R() < 0.55 ? '255,252,240' : '120,98,62'},${(0.05 + R() * 0.09).toFixed(3)})`;
      x.strokeStyle = c; wrap(s, X, Y, L, (px, py) => { x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); });
    }
    for (let i = 0; i < 9; i++) {
      const X = R() * s, Y = R() * s, r = 1.5 + R() * 4, k = (0.12 + R() * 0.16).toFixed(3);
      wrap(s, X, Y, r * 2, (px, py) => { x.fillStyle = 'rgba(140,96,48,0.06)'; x.beginPath(); x.arc(px, py, r * 2, 0, TAU); x.fill(); x.fillStyle = `rgba(140,96,48,${k})`; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); });
    }
    P.noise(x, s, R, 2200, 0.06, '255,250,235', '90,70,40');
  }
  function lacquer(x, s, R) { // black lacquer like the doctor's fountain pen, with the ghost of his notes written in the coat
    P.fill(x, s, '#0e0c0e');
    for (let i = 0; i < 12; i++) {
      const X = R() * s, Y = R() * s, r = 20 + R() * 50;
      wrap(s, X, Y, r, (px, py) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(70,62,72,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); });
    }
    x.strokeStyle = 'rgba(150,138,146,0.16)'; x.lineWidth = 0.8; x.lineCap = 'round';
    for (let l = 0; l < 16; l++) {
      const X = R() * s, Y = R() * s, pts = []; let dx = 0;
      for (let k = 0; k < 12; k++) { dx += 2 + R() * 3; pts.push([dx, (R() - 0.5) * 6, R() * 5]); }
      wrap(s, X, Y, 60, (px, py) => { x.beginPath(); x.moveTo(px, py); for (const [ox, oy, lp] of pts) x.quadraticCurveTo(px + ox - 2, py + oy - lp, px + ox, py + oy); x.stroke(); });
    }
    P.noise(x, s, R, 900, 0.05);
  }
  function padded(x, s, R) { // the wall of a padded cell: canvas quilted in diamonds, a button sunk at every crossing, a few smudges of ink
    P.fill(x, s, '#cdc5b2');
    const w = s / 4;
    for (let a = -1; a <= 9; a++) for (let b = -1; b <= 9; b++) if ((a + b) % 2) {
      const px = (a * w) / 2, py = (b * w) / 2, g = x.createRadialGradient(px - w * 0.06, py - w * 0.08, 0, px, py, w * 0.52);
      g.addColorStop(0, 'rgba(255,253,244,0.3)'); g.addColorStop(0.6, 'rgba(255,253,244,0.05)'); g.addColorStop(1, 'rgba(70,58,44,0.28)'); x.fillStyle = g; x.fillRect(px - w / 2, py - w / 2, w, w);
    }
    const seams = (lw, col, dash) => { x.lineWidth = lw; x.strokeStyle = col; x.setLineDash(dash); for (let k = -4; k <= 8; k++) { x.beginPath(); x.moveTo(k * w, 0); x.lineTo(k * w - s, s); x.stroke(); x.beginPath(); x.moveTo(k * w, 0); x.lineTo(k * w + s, s); x.stroke(); } x.setLineDash([]); };
    seams(7, 'rgba(70,58,44,0.18)', []); seams(1.2, 'rgba(60,50,40,0.55)', [4, 3]);
    for (let a = -1; a <= 9; a++) for (let b = -1; b <= 9; b++) if (!((a + b) % 2)) {
      const px = (a * w) / 2, py = (b * w) / 2;
      x.fillStyle = 'rgba(50,40,30,0.25)'; x.beginPath(); x.arc(px, py, 7, 0, TAU); x.fill();
      x.fillStyle = '#b4aa94'; x.beginPath(); x.arc(px, py, 3.6, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,250,0.5)'; x.beginPath(); x.arc(px - 1, py - 1.2, 1.3, 0, TAU); x.fill();
    }
    for (let i = 0; i < 3; i++) { // inky fingers
      const X = R() * s, Y = R() * s, a = R() * TAU;
      wrap(s, X, Y, 20, (px, py) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = 'rgba(20,16,20,0.16)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.ellipse(k * 5 - 7, -Math.abs(k - 1.5) * 2, 2.4, 4.5, 0, 0, TAU); x.fill(); } x.restore(); });
    }
    P.noise(x, s, R, 2600, 0.08, '255,250,240', '60,50,40');
  }
  function plateFace(x, w, h) { // the test card the charm holds: a ruled border and its number, which reads the same from behind
    x.fillStyle = '#e4dac2'; x.fillRect(0, 0, w, h);
    const R = mul32(77); P.noise(x, Math.max(w, h), R, 900, 0.06, '255,250,235', '90,70,40');
    x.strokeStyle = 'rgba(30,24,22,0.8)'; x.lineWidth = 2; x.strokeRect(6, 6, w - 12, h - 12); x.lineWidth = 0.8; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = 'rgba(30,24,22,0.85)'; x.font = '600 13px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('X', w / 2, h - 15);
  }

  // ======================= materials =======================
  const UB = { uInkT: { value: 0 }, uInkG: { value: 0.2 } }, UC = { uFigI: { value: 0 }, uFigK: { value: 0 } };
  const tick = (t) => { // the ink's clock, and the card's figure: 3 s of ink, a second to become something, a moment, and back
    UB.uInkT.value = t % 3600;
    const k = t % 7; UC.uFigI.value = Math.floor(t / 7) % 4;
    UC.uFigK.value = k < 3.2 ? 0 : k < 4.2 ? ease(k - 3.2) : k < 5.8 ? 1 : k < 6.8 ? ease(6.8 - k) : 0;
  };
  function inkBody(m) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uInkT = UB.uInkT; sh.uniforms.uInkG = UB.uInkG;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uInkT;\nuniform float uInkG;\n' + NOISE)
        .replace('#include <map_fragment>', BODY)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.2, inkWet);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.55, 0.03, 0.045) * inkRed * uInkG;');
    };
    m.customProgramCacheKey = () => 'inkblot-body';
  }
  let CARDM = null;
  function cardMat() {
    if (CARDM) return CARDM;
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: SS.tex(128, 160, plateFace), roughness: 0.82, metalness: 0, emissive: 0x1e1a14 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uInkT = UB.uInkT; sh.uniforms.uFigI = UC.uFigI; sh.uniforms.uFigK = UC.uFigK; sh.uniforms.uFig = { value: figTex() };
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uInkT;\nuniform float uFigI;\nuniform float uFigK;\nuniform sampler2D uFig;\n' + NOISE)
        .replace('#include <map_fragment>', CARD)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.2, inkWet);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 - inkWet;');
    };
    m.customProgramCacheKey = () => 'inkblot-card';
    return (CARDM = m);
  }
  const killMat = () => new THREE.ShaderMaterial({ uniforms: { uAge: { value: 9 }, uSeed: { value: 0 }, uFigI: { value: 0 }, uSize: { value: 1.25 }, uFig: { value: figTex() } },
    vertexShader: KVS, fragmentShader: KFS, transparent: true, depthWrite: false });
  const quad = () => K.G('x_inkquad', () => new THREE.PlaneGeometry(1, 1));

  // ======================= the charm: a test card in a bulldog clip =======================
  const MC = {};
  const mat = (k, color, r, m, extra) => MC[k] || (MC[k] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: r, metalness: m }, extra || {})));
  K.charms.plate = ({ add, bx, to, chain, C }) => {
    const y = chain(C.steel(), 1), clip = mat('x_clipblack', 0x0e0c0e, 0.25, 0.5, { envMap: env(), envMapIntensity: 0.8 });
    add(to(0.0024, 0.0003, 10, PI), C.chrome(), 0, y - 0.0004);
    add(bx(0.0094, 0.0034, 0.0024), clip, 0, y - 0.002);
    const cardM = add(bx(0.0155, 0.0205, 0.0005), cardMat(), 0, y - 0.0028 - 0.01025);
    return (t) => { tick(t); cardM.rotation.y = Math.sin(t * 0.7) * 0.3; };
  };
  CHARM_CSS.plate = '#e2d8c0';

  // ======================= the kill =======================
  // The blot that blooms where something died: a few planes per match, each its own copy of the shader (they age apart),
  // turned to face you in their vertex shader, so they cost nothing until they are used
  function blooms(F) {
    if (F._ink) return F._ink;
    const pool = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(quad(), killMat());
      m.frustumCulled = false; m.visible = false; m.renderOrder = 4; m.raycast = NOOP; m.userData.t0 = 0;
      m.onBeforeRender = () => { const a = (performance.now() - m.userData.t0) / 1000; m.material.uniforms.uAge.value = a; if (a > 1.85) m.visible = false; };
      F.scene.add(m); pool.push(m);
    }
    const d0 = F.dispose; F.dispose = function () { for (const m of pool) { this.scene.remove(m); m.material.dispose(); } return d0.call(this); };
    return (F._ink = { pool, i: 0, last: 0, fig: 0 });
  }
  const TR = new V3(), TU = new V3(), TD = new V3(), TP = new V3(), UP = new V3(0, 1.2, 0);
  KILL.inkblot = (F, p, sk, g) => {
    const cam = g && g.camera;
    if (cam) { TR.setFromMatrixColumn(cam.matrixWorld, 0).normalize(); TU.setFromMatrixColumn(cam.matrixWorld, 1).normalize(); TD.copy(cam.position).sub(p); } else { TR.set(1, 0, 0); TU.set(0, 1, 0); TD.set(0, 0, 1); }
    const dist = TD.length(); TD.normalize();
    const B = blooms(F), t = performance.now();
    if (t - B.last > 350) {
      const m = B.pool[B.i++ % B.pool.length], u = m.material.uniforms; B.last = t;
      m.position.copy(p).addScaledVector(TD, Math.min(0.6, dist * 0.3)); m.position.y += 0.2;
      m.userData.t0 = t; m.visible = true; u.uAge.value = 0; u.uSeed.value = Math.random() * 50; u.uFigI.value = B.fig = (B.fig + 1 + Math.floor(Math.random() * 3)) % 4; // never the same figure twice running
    }
    // ink thrown out, every drop with its twin on the other side of you
    const mirror = (v) => v.clone().addScaledVector(TR, -2 * v.dot(TR));
    for (let i = 0; i < 10; i++) {
      const d = rdir(rnd(1, 2.6)).add(UP), o = { life: rnd(0.9, 1.4), s0: rnd(0.05, 0.1), s1: 0.03, frame: SPR.speck, col: i % 4 ? 0x0a0809 : 0x5a0810, grav: 7.5, drag: 0.5, rot: 0 };
      F.emit(false, p, d, o); F.emit(false, p, mirror(d), o);
    }
    for (let i = 0; i < 3; i++) {
      const ox = rnd(0.45, 0.8), oy = rnd(-0.3, 0.55), sz = rnd(0.14, 0.22), o = { life: rnd(1.1, 1.6), s0: sz * 0.3, s1: sz, frame: pick([SPR.blotA, SPR.blotB, SPR.blotC]), col: 0x0a0809, drag: 2, grav: 0.5, rot: 0, a: 0.95, fadeIn: 0.08 };
      for (const s of [-1, 1]) F.emit(false, TP.copy(p).addScaledVector(TR, s * ox).addScaledVector(TU, oy).addScaledVector(TD, 0.4), V0, o);
    }
  };
  // the loading screen compiles the kill's shader too, so the first kill does not stutter
  const warm0 = SS.Skins.warm;
  SS.Skins.warm = function (ids) {
    const g = warm0.call(this, ids);
    if ((ids || []).some((id) => SS.WSKIN[id] && SS.WSKIN[id].kill === 'inkblot')) { const m = new THREE.Mesh(quad(), killMat()); m.frustumCulled = false; g.add(m); }
    return g;
  };

  // ======================= sounds =======================
  // a whisper: white noise through the shapes of a mouth (three moving formants), no voice in it at all
  function hush(a, t0, dur, vol, out, form, atk) {
    const c = a.ctx, t = c.currentTime + t0, s = a.src('white', rnd(0.9, 1.1)), hp = c.createBiquadFilter(), sum = c.createGain(), env = c.createGain();
    hp.type = 'highpass'; hp.frequency.value = 450; s.connect(hp);
    for (let i = 0; i < 3; i++) {
      const bp = c.createBiquadFilter(), g = c.createGain(); bp.type = 'bandpass'; bp.Q.value = form[0][i] / [110, 160, 230][i];
      bp.frequency.setValueAtTime(form[0][i], t); form.forEach((f, k) => { if (k) bp.frequency.linearRampToValueAtTime(f[i], t + dur * (k / (form.length - 1))); });
      g.gain.value = [1.6, 1.1, 0.6][i]; hp.connect(bp); bp.connect(g); g.connect(sum);
    }
    env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(vol, t + (atk || dur * 0.3)); env.gain.setValueAtTime(vol, t + dur * 0.62); env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    sum.connect(env); env.connect(out); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }
  function question(a, t0, out, v) { // "what do you see?"
    hush(a, t0, 0.2, v, out, [[320, 720, 2300], [720, 1100, 2500], [700, 1150, 2500]], 0.06);
    a.burst(t0 + 0.2, 0.025, v * 0.3, out, { type: 'highpass', f0: 3400, q: 0.8, atk: 0.001 });
    a.burst(t0 + 0.28, 0.02, v * 0.25, out, { type: 'bandpass', f0: 2600, q: 1.2, atk: 0.001 });
    hush(a, t0 + 0.29, 0.13, v * 0.85, out, [[400, 1100, 2300], [320, 880, 2250]]);
    hush(a, t0 + 0.44, 0.17, v * 0.85, out, [[280, 2200, 2950], [300, 1000, 2300], [320, 880, 2250]]);
    a.burst(t0 + 0.66, 0.16, v * 0.42, out, { type: 'highpass', f0: 4800, q: 0.7, atk: 0.03 });
    hush(a, t0 + 0.8, 0.32, v * 0.9, out, [[300, 2200, 2900], [280, 2350, 3050], [300, 2450, 3150]], 0.04);
  }
  const plip = (a, t0, out, v, f = rnd(600, 900)) => osc(a, t0, f, 0.06, v, out, { to: f * rnd(2.1, 2.6), glide: 0.045 }); // a drop of ink
  SND.inkblot = {
    fire(a, o) { a.burst(0, 0.07, 0.1, o, { color: 'pink', type: 'lowpass', f0: 1600, f1: 380, q: 1.4, atk: 0.001 }); a.burst(0, 0.03, 0.035, o, { type: 'bandpass', f0: 4200, f1: 2800, q: 2.5, atk: 0.001 }); plip(a, 0.004, o, 0.016); },
    kill(a, o) {
      a.burst(0, 0.32, 0.12, o, { color: 'pink', type: 'lowpass', f0: 2000, f1: 260, q: 1.1, atk: 0.002, mid: [0.05, 0.4] }); a.thump(0, 0.14, o, 90); // the splash
      for (let i = 0; i < 5; i++) plip(a, 0.05 + i * rnd(0.05, 0.09), o, 0.012);
      a.padNotes([69.3, 98], 0.25, 1.5, 0.022, o, 700); // a low tritone under it
      question(a, 0.3, o, 0.19);
    },
    equip(a, o) {
      a.burst(0, 0.05, 0.13, o, { type: 'bandpass', f0: 2400, f1: 1500, q: 1.3, atk: 0.003 }); a.clack(0.03, 0.08, o, 1800); // a card laid down
      a.burst(0.14, 0.09, 0.1, o, { type: 'bandpass', f0: 3000, f1: 1800, q: 1.1, atk: 0.01 }); // and turned over
      plip(a, 0.32, o, 0.02, 640); plip(a, 0.44, o, 0.016, 560);
      a.padNotes([69.3, 98, 138.6], 0.55, 1.5, 0.02, o, 800);
      question(a, 0.6, o, 0.13);
    },
  };
  NORM.inkblot = [3.3, 3.2, 5.02]; // measured like js/skins.js: the loudest quarter second (a shot: 80 ms) against the middle of the other skins

  // ======================= the skin =======================
  const BODY_PATH = 'M14 30 L148 30 L154 36 L188 36 L188 46 L154 46 L148 52 L92 52 L88 60 L72 60 L68 52 L14 52 Z'; // the gun in the Shop picture (js/skins.js)
  const DEF = [{
    id: 'inkblot', name: 'What Do You See?', cat: 'sinister', rar: 'legendary', isNew: true,
    desc: 'Yellowed test cards with black ink pressed between them, the same on both sides, and it never dries: the blots creep, swell and split while you hold it. The card that hangs off it shows you something for a moment, then takes it back. Black lacquer like the doctor\'s pen, a grip off the wall of a padded cell. Every kill leaves a blot hanging in the air, and something whispers the question.',
    body: { tex: (x, s, R) => card(x, s, R, '#dacfb2'), r: 0.9, m: 0, env: 1,
      anim: (m, t) => { tick(t); const b = Math.pow(Math.max(0, Math.sin(t * 2.2)), 10) + 0.6 * Math.pow(Math.max(0, Math.sin(t * 2.2 - 0.6)), 12); UB.uInkG.value = 0.15 + b * 0.55; } },
    parts: { tex: lacquer, r: 0.16, m: 0.3, env: 1 },
    furn: { tex: padded, r: 0.95, m: 0 },
    post: (M) => inkBody(M.body),
    charm: 'plate', flash: 0xf2e8d4, tracer: () => (Math.random() < 0.3 ? 0x5a0a10 : 0x141012), kill: 'inkblot', snd: 'inkblot', gap: 120,
    trail: { frame: SPR.speck, col: [0x0a0809, 0x0a0809, 0x140e10, 0x5a0810], s: [0.026, 0.018], life: [0.6, 1], n: 7, per: 0.8, add: false, drag: 0.6, grav: 6, a: 0.9, spread: 0.12 },
    aura: [{ icon: 15, mode: 'drip', n: 4, col: [0x0a0809, 0x120e10, 0x4a0810], size: [0.009, 0.014], life: [1.4, 2.2], blend: 'normal', a: 0.95 },
      { icon: SPR.blotA, mode: 'blink', n: 3, col: [0x0a0809], size: [0.02, 0.03], life: [1.8, 2.8], blend: 'normal', a: 0.9 }],
    iconFx: (x) => {
      x.save(); x.clip(new Path2D(BODY_PATH));
      [[48, 5, '#141012'], [100, 9, '#5a0a10'], [150, 13, '#141012']].forEach(([cx, sd, col]) => x.drawImage(tint(blotCanvas(64, sd, { walks: 6 }), col), cx - 24, 23, 48, 36));
      x.restore();
      x.save(); x.translate(182, 20); x.shadowColor = 'rgba(0,0,0,0.8)'; x.shadowBlur = 4; x.fillStyle = '#e2d8c0'; x.fillRect(-13, -10, 26, 20); x.shadowBlur = 0;
      x.drawImage(tint(blotCanvas(64, 21), '#141012'), -11, -9, 22, 18); x.restore();
    },
  }];

  for (const sk of DEF) { SS.WSKINS.push(sk); SS.WSKIN[sk.id] = sk; }
  const SIN = SS.SKIN_CATS.find((c) => c.id === 'sinister');
  if (SIN) SIN.desc = 'A butcher, eyes that follow you, a soul-eater, a stitched smile, and a test with no right answers.';
})(window.SS);
