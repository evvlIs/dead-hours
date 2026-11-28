// DEAD HOURS — procedural textures, human/zombie bodies, guns, headgear, synth audio
(function (SS) {
  const rand = (a, b) => a + Math.random() * (b - a);
  SS.rand = rand;
  const C = (c) => new THREE.Color(c);
  const css = (c, f = 1) => {
    const k = C(c);
    return `rgb(${Math.min(255, k.r * 255 * f) | 0},${Math.min(255, k.g * 255 * f) | 0},${Math.min(255, k.b * 255 * f) | 0})`;
  };
  SS.css = css;

  // ======================= Canvas texture helpers =======================
  SS.canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  SS.tex = (w, h, draw) => {
    const t = new THREE.CanvasTexture(SS.canvas(w, h, draw));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  };
  function grain(x, w, h, amt) {
    const id = x.getImageData(0, 0, w, h), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    x.putImageData(id, 0, 0);
  }
  function blob(x, cx, cy, r, rgb, a) {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.55, `rgba(${rgb},${a * 0.75})`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  }
  // Irregular blood splatter with satellites, streaks and drips
  function splat(x, cx, cy, r, drips = 0) {
    x.fillStyle = 'rgba(105,2,2,0.95)';
    x.beginPath();
    for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, rr = r * rand(0.55, 1.05); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.fill();
    for (let k = 0; k < 16; k++) {
      const a = rand(0, 7), d = r * rand(0.9, 2.2), s = r * rand(0.03, 0.17) + 1;
      x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, 0, 7); x.fill();
    }
    x.strokeStyle = 'rgba(95,2,2,0.9)'; x.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const a = rand(0, 7); x.lineWidth = rand(1, r * 0.14);
      x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r * rand(1.3, 2.1), cy + Math.sin(a) * r * rand(1.3, 2.1)); x.stroke();
    }
    for (let k = 0; k < drips; k++) {
      const dx = cx + rand(-r, r) * 0.8; x.lineWidth = rand(1.5, 4);
      x.beginPath(); x.moveTo(dx, cy); x.lineTo(dx, cy + r * rand(1, 3.5)); x.stroke();
      x.beginPath(); x.arc(dx, cy + r * rand(1, 3.5), x.lineWidth * 0.8, 0, 7); x.fill();
    }
    blob(x, cx, cy, r * 0.7, '45,0,0', 0.55);
  }
  function stains(x, w, h, n, scale = 0.12) {
    for (let i = 0; i < n; i++) splat(x, rand(0, w), rand(0, h), w * rand(scale * 0.4, scale), Math.random() < 0.6 ? 3 : 0);
  }
  function grime(x, w, h, n, rgb = '30,22,12', a = 0.25) {
    for (let i = 0; i < n; i++) blob(x, rand(0, w), rand(0, h), rand(w * 0.05, w * 0.3), rgb, rand(a * 0.3, a));
  }

  // ---------- Fabric for clothes ----------
  SS.fabricTex = function (color, pat, gore = 0) {
    return SS.tex(128, 128, (x, s) => {
      x.fillStyle = css(color); x.fillRect(0, 0, s, s);
      switch (pat) {
        case 'jeans':
          x.strokeStyle = 'rgba(255,255,255,0.06)';
          for (let i = -s; i < s; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + s, s); x.stroke(); }
          x.strokeStyle = 'rgba(200,150,60,0.4)'; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(s / 2, 0); x.lineTo(s / 2, s); x.stroke(); x.setLineDash([]);
          break;
        case 'camo':
          for (let i = 0; i < 46; i++) {
            x.fillStyle = [css(color, 0.55), css(color, 1.35), 'rgba(40,30,20,0.8)'][i % 3];
            x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(5, 16), rand(3, 9), rand(0, 3), 0, 7); x.fill();
          }
          break;
        case 'jacket':
          x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 0, 2, s); x.fillRect(s - 2, 0, 2, s);
          x.fillStyle = 'rgba(160,160,160,0.6)'; for (let y = 0; y < s; y += 4) { x.fillRect(0, y, 2, 2); x.fillRect(s - 2, y + 2, 2, 2); }
          x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 2; x.strokeRect(10, s * 0.55, 22, 20); x.strokeRect(s - 32, s * 0.55, 22, 20);
          x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 0, s, 7);
          break;
        case 'uniform':
          x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 2; x.strokeRect(8, s * 0.2, 18, 16); x.strokeRect(s - 26, s * 0.2, 18, 16);
          x.fillStyle = '#c9a43a'; x.fillRect(s - 22, s * 0.12, 8, 10);
          for (let y = 10; y < s; y += 14) { x.fillStyle = 'rgba(220,220,220,0.5)'; x.beginPath(); x.arc(3, y, 1.6, 0, 7); x.fill(); }
          break;
        case 'reflective':
          x.fillStyle = '#c9cf88'; x.fillRect(0, s * 0.52, s, s * 0.08); x.fillRect(0, s * 0.3, s, s * 0.05);
          x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, s * 0.53, s, 2);
          break;
        case 'leather':
          for (let i = 0; i < 30; i++) { x.strokeStyle = `rgba(255,255,255,${rand(0.02, 0.09)})`; x.lineWidth = rand(1, 3); x.beginPath(); const y = rand(0, s); x.moveTo(0, y); x.bezierCurveTo(s / 3, y + rand(-9, 9), s / 2, y + rand(-9, 9), s, y + rand(-5, 5)); x.stroke(); }
          x.fillStyle = 'rgba(190,190,190,0.7)'; x.fillRect(1, 0, 2, s);
          break;
        case 'coat':
          for (let y = 14; y < s; y += 22) { x.fillStyle = '#888'; x.beginPath(); x.arc(5, y, 2.5, 0, 7); x.fill(); }
          x.strokeStyle = 'rgba(0,0,0,0.2)'; x.lineWidth = 2; x.strokeRect(s * 0.15, s * 0.6, 22, 18);
          break;
        case 'apron':
          x.fillStyle = 'rgba(60,40,30,0.25)'; x.fillRect(0, 0, s, s);
          gore = Math.max(gore, 1.4);
          break;
        case 'hazmat':
          x.fillStyle = '#1a1a1a'; x.fillRect(0, s * 0.42, s, s * 0.06);
          x.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 12; i++) x.fillRect(rand(0, s), rand(0, s), rand(10, 40), 2);
          break;
        case 'plaid':
          for (let i = 0; i < s; i += 16) { x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(i, 0, 6, s); x.fillRect(0, i, s, 6); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(i + 10, 0, 2, s); }
          break;
        default: break;
      }
      grain(x, s, s, 22);
      grime(x, s, s, 4, '25,20,12', 0.18);
      if (gore > 0) {
        stains(x, s, s, Math.round(gore * 6), 0.16);
        for (let i = 0; i < Math.round(gore * 4); i++) { // tears
          x.fillStyle = 'rgba(15,8,8,0.92)'; x.beginPath();
          const cx = rand(0, s), cy = rand(0, s);
          for (let k = 0; k < 7; k++) x.lineTo(cx + rand(-9, 9), cy + rand(-6, 6));
          x.fill();
        }
      }
    });
  };

  // ---------- Skin ----------
  SS.skinTex = function (color, zombie) {
    return SS.tex(128, 128, (x, s) => {
      x.fillStyle = css(color); x.fillRect(0, 0, s, s);
      grime(x, s, s, 8, '120,60,50', 0.08);
      if (zombie) {
        grime(x, s, s, 10, '50,60,30', 0.35);
        grime(x, s, s, 6, '70,20,60', 0.35);
        x.strokeStyle = 'rgba(60,20,50,0.45)'; x.lineWidth = 1;
        for (let i = 0; i < 14; i++) { let px = rand(0, s), py = rand(0, s); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += rand(-8, 8); py += rand(-8, 8); x.lineTo(px, py); } x.stroke(); }
        stains(x, s, s, 3, 0.15);
      }
      grain(x, s, s, 14);
    });
  };

  // ---------- Decals ----------
  SS.DECAL_TEX = {};
  SS.makeDecals = function () {
    if (SS.DECAL_TEX.splat0) return SS.DECAL_TEX;
    const D = SS.DECAL_TEX;
    for (let i = 0; i < 3; i++) D['splat' + i] = SS.tex(128, 128, (x, s) => splat(x, s / 2, s / 2, s * 0.2, 0));
    D.drip = SS.tex(128, 128, (x, s) => splat(x, s / 2, s * 0.3, s * 0.16, 6));
    D.pool = SS.tex(128, 128, (x, s) => {
      x.fillStyle = 'rgba(70,0,0,0.96)'; x.beginPath();
      for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 2, r = s * 0.4 * rand(0.82, 1); x.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r * 0.85); }
      x.fill(); blob(x, s / 2, s / 2, s * 0.3, '30,0,0', 0.6);
      x.fillStyle = 'rgba(255,200,200,0.12)'; x.beginPath(); x.ellipse(s * 0.4, s * 0.38, s * 0.12, s * 0.04, -0.5, 0, 7); x.fill();
    });
    D.hand = SS.tex(128, 128, (x, s) => {
      x.fillStyle = 'rgba(110,4,4,0.9)';
      x.beginPath(); x.ellipse(s * 0.5, s * 0.62, s * 0.15, s * 0.17, 0, 0, 7); x.fill();
      [[-0.13, 0.36, 0.25], [-0.045, 0.3, 0.07], [0.045, 0.31, -0.05], [0.12, 0.37, -0.25], [0.21, 0.6, -0.9]].forEach(([dx, dy, rot]) => {
        x.beginPath(); x.ellipse(s * (0.5 + dx), s * dy, s * 0.035, s * 0.11, rot, 0, 7); x.fill();
      });
      x.strokeStyle = 'rgba(100,3,3,0.8)'; x.lineWidth = 3;
      for (let i = 0; i < 4; i++) { const dx = s * rand(0.38, 0.62); x.beginPath(); x.moveTo(dx, s * 0.7); x.lineTo(dx, s * rand(0.8, 0.98)); x.stroke(); }
    });
    D.smear = SS.tex(256, 64, (x, w, h) => {
      for (let i = 0; i < 9; i++) {
        x.strokeStyle = `rgba(${rand(70, 110) | 0},0,0,${rand(0.4, 0.9)})`; x.lineWidth = rand(3, 12);
        x.beginPath(); const y = h / 2 + rand(-14, 14); x.moveTo(10, y); x.bezierCurveTo(w * 0.3, y + rand(-10, 10), w * 0.6, y + rand(-10, 10), w * rand(0.7, 0.97), y + rand(-6, 6)); x.stroke();
      }
    });
    D.hole = SS.tex(64, 64, (x, s) => {
      blob(x, s / 2, s / 2, s * 0.35, '20,15,10', 0.7);
      x.fillStyle = '#050505'; x.beginPath(); x.arc(s / 2, s / 2, s * 0.09, 0, 7); x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.6)'; for (let i = 0; i < 5; i++) { const a = rand(0, 7); x.beginPath(); x.moveTo(s / 2, s / 2); x.lineTo(s / 2 + Math.cos(a) * s * 0.3, s / 2 + Math.sin(a) * s * 0.3); x.stroke(); }
    });
    ['HELP US', 'RUN', 'THEY HEAR YOU', 'NOT DEAD', "DON'T LOOK", 'NO ESCAPE'].forEach((txt, i) => {
      D['write' + i] = SS.tex(512, 192, (x, w, h) => {
        x.font = 'bold 92px Impact, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = 'rgba(115,4,4,0.92)';
        x.save(); x.translate(w / 2, h * 0.42); x.rotate(rand(-0.06, 0.06)); x.scale(Math.min(1, 440 / x.measureText(txt).width), 1); x.fillText(txt, 0, 0); x.restore();
        x.strokeStyle = 'rgba(105,3,3,0.85)'; x.lineCap = 'round';
        for (let k = 0; k < 18; k++) { const dx = rand(40, w - 40); x.lineWidth = rand(2, 5); x.beginPath(); x.moveTo(dx, h * 0.55); x.lineTo(dx, h * rand(0.62, 0.98)); x.stroke(); }
      });
    });
    D.flash = SS.tex(64, 64, (x, s) => {
      blob(x, s / 2, s / 2, s / 2, '255,210,120', 1);
      x.strokeStyle = 'rgba(255,240,200,0.9)'; x.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + rand(-0.2, 0.2); x.beginPath(); x.moveTo(s / 2, s / 2); x.lineTo(s / 2 + Math.cos(a) * s * 0.48, s / 2 + Math.sin(a) * s * 0.48); x.stroke(); }
    });
    return D;
  };

  // ---------- Environment ----------
  SS.wallTex = function (style, variant) {
    return SS.tex(256, 256, (x, s) => {
      if (style === 'manor') {
        x.fillStyle = '#4a2424'; x.fillRect(0, 0, s, s * 0.64);
        for (let i = 0; i < s; i += 32) { x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(i, 0, 12, s * 0.64); }
        for (let y = 16; y < s * 0.64; y += 32) for (let i = 0; i < s; i += 32) {
          x.fillStyle = 'rgba(160,110,60,0.18)'; x.beginPath(); x.moveTo(i + 22, y - 7); x.lineTo(i + 28, y); x.lineTo(i + 22, y + 7); x.lineTo(i + 16, y); x.fill();
        }
        x.fillStyle = '#2b1a10'; x.fillRect(0, s * 0.64, s, s * 0.36);
        for (let i = 0; i < s; i += 42) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(i, s * 0.64, 3, s); x.strokeStyle = 'rgba(255,220,180,0.06)'; x.strokeRect(i + 8, s * 0.7, 26, s * 0.24); }
        x.fillStyle = '#3b2414'; x.fillRect(0, s * 0.62, s, 9);
        for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(120,100,80,0.25)'; x.fillRect(rand(0, s), rand(0, s * 0.5), rand(20, 60), rand(20, 70)); } // peeling
      } else {
        x.fillStyle = '#56685f'; x.fillRect(0, 0, s, s * 0.6);
        x.fillStyle = '#7f8a80'; x.fillRect(0, s * 0.6, s, s * 0.4);
        x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 1;
        for (let y = s * 0.6; y < s; y += 16) { x.beginPath(); x.moveTo(0, y); x.lineTo(s, y); x.stroke(); }
        for (let i = 0; i < s; i += 16) { x.beginPath(); x.moveTo(i, s * 0.6); x.lineTo(i, s); x.stroke(); }
        x.fillStyle = '#2c3a33'; x.fillRect(0, s * 0.58, s, 8);
      }
      grime(x, s, s, 10, '20,16,10', 0.35);
      const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,5,0,0.5)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 3; i++) { const cx = rand(0, s); blob(x, cx, 0, rand(20, 50), '50,40,20', 0.35); x.fillStyle = 'rgba(50,40,20,0.2)'; x.fillRect(cx - 4, 0, 8, rand(40, 140)); } // water stains
      if (variant === 1) stains(x, s, s, 2, 0.1);
      if (variant === 2) { splat(x, rand(60, 190), rand(90, 160), 22, 8); }
      grain(x, s, s, 20);
    });
  };
  SS.floorTex = function (style) {
    return SS.tex(256, 256, (x, s) => {
      if (style === 'wood') {
        for (let i = 0; i < 8; i++) {
          x.fillStyle = ['#3a2516', '#33200f', '#2c1c10'][i % 3]; x.fillRect(0, i * 32, s, 32);
          x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, i * 32, s, 2); x.fillRect(((i * 77) % 200) + 20, i * 32, 2, 32);
          for (let k = 0; k < 6; k++) { x.strokeStyle = 'rgba(0,0,0,0.15)'; x.beginPath(); const y = i * 32 + rand(4, 28); x.moveTo(0, y); x.lineTo(s, y + rand(-3, 3)); x.stroke(); }
        }
      } else if (style === 'tile') {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = (r + c) % 2 ? '#5a5548' : '#77705f'; x.fillRect(c * 64, r * 64, 64, 64); }
        x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 2;
        for (let i = 0; i <= s; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, s); x.moveTo(0, i); x.lineTo(s, i); x.stroke(); }
      } else {
        x.fillStyle = '#1f2a18'; x.fillRect(0, 0, s, s);
        grime(x, s, s, 14, '50,38,22', 0.6);
        for (let i = 0; i < 900; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(60,80,40,0.7)' : 'rgba(20,28,14,0.7)'; x.fillRect(rand(0, s), rand(0, s), 1.5, rand(3, 7)); }
      }
      grime(x, s, s, 12, '15,10,5', 0.4);
      if (Math.random() < 0.9) stains(x, s, s, 1, 0.08);
      grain(x, s, s, 24);
    });
  };

  // ======================= Geometry cache =======================
  const GC = {};
  const geo = (k, f) => GC[k] || (GC[k] = f());
  SS.geo = geo;
  // Tapered capsule hanging down from a joint (top at y=0, bottom at y=-len)
  SS.limb = (r1, r2, len, seg = 10) => geo(`limb${r1}_${r2}_${len}`, () => {
    const p = [], n = 4;
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * (Math.PI / 2); p.push(new THREE.Vector2(Math.max(1e-4, r2 * Math.cos(a)), -len + r2 * Math.sin(a))); }
    for (let i = 0; i <= n; i++) { const a = (i / n) * (Math.PI / 2); p.push(new THREE.Vector2(Math.max(1e-4, r1 * Math.cos(a)), r1 * Math.sin(a))); }
    return new THREE.LatheGeometry(p, seg);
  });
  const sphere = (k, r, sx, sy, sz, w = 14, h = 10) => geo(k, () => new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz));
  const G = {
    torso: () => geo('torso', () => {
      const p = [[0, -0.05], [0.13, -0.03], [0.15, 0.05], [0.145, 0.15], [0.155, 0.24], [0.175, 0.34], [0.195, 0.42], [0.19, 0.47], [0.14, 0.51], [0.07, 0.53], [0, 0.535]];
      return new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 16).scale(1, 1, 0.62);
    }),
    pelvis: () => sphere('pelvis', 0.152, 1, 0.72, 0.68, 16, 10),
    skull: () => sphere('skull', 0.108, 0.9, 1.1, 1.0, 20, 16),
    jaw: () => sphere('jaw', 0.075, 0.95, 0.8, 1.0),
    nose: () => geo('nose', () => new THREE.ConeGeometry(0.017, 0.045, 4).rotateX(Math.PI / 2)),
    ear: () => sphere('ear', 0.028, 0.45, 1, 0.75, 8, 6),
    eye: () => sphere('eye', 0.017, 1, 1, 1, 10, 8),
    iris: () => sphere('iris', 0.009, 1, 1, 1, 8, 6),
    brow: () => geo('brow', () => new THREE.BoxGeometry(0.04, 0.009, 0.012)),
    mouth: () => geo('mouth', () => new THREE.BoxGeometry(0.042, 0.007, 0.01)),
    mouthOpen: () => sphere('mouthO', 1, 0.032, 0.024, 0.012, 10, 8),
    ball: () => sphere('ball', 0.068, 1, 1, 1, 12, 8),
    hand: () => geo('hand', () => new THREE.SphereGeometry(1, 10, 8).scale(0.04, 0.062, 0.022).translate(0, -0.05, 0)),
    foot: () => geo('foot', () => new THREE.BoxGeometry(0.095, 0.08, 0.25).translate(0, -0.02, 0.05)),
    wound: () => sphere('wound', 0.04, 1, 1, 0.18, 8, 6),
    hitHead: () => geo('hH', () => new THREE.SphereGeometry(0.14, 8, 6)),
    hitTorso: () => geo('hT', () => new THREE.BoxGeometry(0.42, 0.56, 0.3).translate(0, 0.26, 0)),
    hitPelvis: () => geo('hP', () => new THREE.BoxGeometry(0.38, 0.22, 0.28)),
    hitArm: () => geo('hA', () => new THREE.BoxGeometry(0.13, 0.3, 0.13).translate(0, -0.14, 0)),
    hitLeg: () => geo('hL', () => new THREE.BoxGeometry(0.18, 0.45, 0.18).translate(0, -0.21, 0)),
  };
  SS.G = G;

  const std = (color, map, rough = 0.85, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, map: map || null, roughness: rough, metalness: 0 }, extra || {}));
  SS.std = std;

  // ======================= Headgear =======================
  SS.buildGear = function (id) {
    const g = new THREE.Group();
    const add = (geom, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geom, mat); m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; m.castShadow = true; g.add(m); return m; };
    switch (id) {
      case 'cap': {
        const m = std(0x2a3550, SS.fabricTex(0x2a3550, 'plain'));
        add(new THREE.SphereGeometry(0.118, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.95, 0.95, 1.05), m, 0, 0.035, 0);
        add(new THREE.BoxGeometry(0.17, 0.012, 0.11), m, 0, 0.04, 0.115, 0.12);
        break;
      }
      case 'beanie': {
        const m = std(0x3a3a3a, SS.fabricTex(0x3a3a3a, 'plaid'));
        add(new THREE.SphereGeometry(0.122, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.95, 1.15, 1.05), m, 0, 0.02, 0);
        add(new THREE.TorusGeometry(0.104, 0.016, 8, 24).scale(1, 1.12, 1), m, 0, 0.045, 0, Math.PI / 2);
        break;
      }
      case 'bandana': {
        const m = std(0x6a0f10, SS.fabricTex(0x6a0f10, 'plain'), 0.9, { side: THREE.DoubleSide });
        add(new THREE.CylinderGeometry(0.106, 0.096, 0.08, 18, 1, true, -1.55, 3.1).scale(1, 1, 1.14), m, 0, -0.04, 0.0);
        break;
      }
      case 'helmet': {
        const m = std(0x4a4f33, null, 0.7);
        add(new THREE.SphereGeometry(0.138, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.53).scale(0.95, 0.95, 1.05), m, 0, 0.025, 0);
        add(new THREE.TorusGeometry(0.128, 0.008, 6, 26).scale(1, 1.1, 1), m, 0, 0.025, 0, Math.PI / 2);
        break;
      }
      case 'hockey': {
        const m = std(0xe2ded0, null, 0.5);
        add(new THREE.SphereGeometry(0.118, 16, 12, Math.PI / 2 - 1.05, 2.1, Math.PI * 0.12, Math.PI * 0.72).scale(0.95, 1.12, 1.08), m, 0, 0.012, 0.004);
        const blk = std(0x050505, null, 1);
        for (const s of [-1, 1]) add(G.eye(), blk, s * 0.037, 0.024, 0.112).scale.set(1.3, 0.8, 0.5);
        for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.004, 6, 4), blk, rand(-0.03, 0.03), rand(-0.07, -0.03), 0.11);
        const red = std(0x9a0a0a, null, 0.6);
        for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.03, 0.006, 0.006), red, s * 0.022, 0.08, 0.1, 0, s * 0.6);
        break;
      }
      case 'gasmask': {
        const rub = std(0x161616, null, 0.6);
        add(new THREE.SphereGeometry(0.117, 16, 12, Math.PI / 2 - 1.2, 2.4, Math.PI * 0.32, Math.PI * 0.5).scale(0.98, 1.12, 1.12), rub, 0, 0.012, 0.004);
        const glass = new THREE.MeshStandardMaterial({ color: 0x223322, emissive: 0x0d2a14, roughness: 0.1, metalness: 0.5 });
        for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 16).rotateX(Math.PI / 2), glass, s * 0.038, 0.024, 0.108);
        add(new THREE.CylinderGeometry(0.03, 0.036, 0.06, 14).rotateX(Math.PI / 2), std(0x555555, null, 0.5), 0, -0.058, 0.128);
        add(new THREE.TorusGeometry(0.104, 0.007, 6, 24).scale(1, 1.1, 1), rub, 0, 0.03, -0.01, Math.PI / 2);
        break;
      }
      default: break;
    }
    return g;
  };

  // ======================= Human / zombie body =======================
  // o: materials { skin, top, sleeve, fore, legs, shoe, hand, hair, eyeWhite, iris, mouth }, hairStyle, zombie, gear, wounds
  SS.buildHuman = function (o) {
    const J = {};
    const root = new THREE.Group(); root.rotation.order = 'YXZ';
    const j = (p, name, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); J[name] = g; return g; };
    const m = (p, g, mat, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(g, mat); me.position.set(x, y, z); me.castShadow = true; p.add(me); return me; };

    const hips = j(root, 'hips', 0, 0.95, 0); m(hips, G.pelvis(), o.legs);
    const spine = j(hips, 'spine', 0, 0.04, 0); m(spine, G.torso(), o.top);
    const chest = j(spine, 'chest', 0, 0.42, 0);
    const neck = j(chest, 'neck', 0, 0.07, 0); m(neck, SS.limb(0.05, 0.056, 0.09), o.skin, 0, 0.09, 0);
    const head = j(neck, 'head', 0, 0.14, 0);
    m(head, G.skull(), o.skin, 0, 0.02, 0);
    m(head, G.jaw(), o.skin, 0, -0.045, 0.018);
    m(head, G.nose(), o.skin, 0, 0.0, 0.1);
    for (const s of [-1, 1]) {
      m(head, G.ear(), o.skin, s * 0.098, 0.005, -0.005);
      m(head, G.eye(), o.eyeWhite, s * 0.037, 0.022, 0.083);
      m(head, G.iris(), o.iris, s * 0.037, 0.022, 0.099);
      if (!o.zombie) m(head, G.brow(), o.hair, s * 0.037, 0.047, 0.097).rotation.z = s * -0.08;
    }
    if (o.zombie) m(head, G.mouthOpen(), o.mouth, 0, -0.054, 0.09);
    else m(head, G.mouth(), o.mouth, 0, -0.05, 0.099);

    const hs = o.hairStyle;
    if (hs === 'short' || hs === 'buzz' || hs === 'long') {
      const r = hs === 'buzz' ? 0.112 : 0.117;
      const h = m(head, geo('hair' + r, () => new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.92, 1.1, 1.04)), o.hair, 0, 0.022, -0.006);
      h.rotation.x = -0.38;
      if (hs === 'long') m(head, sphere('hairL', 1, 0.1, 0.16, 0.055), o.hair, 0, -0.07, -0.07);
    } else if (hs === 'hood') {
      m(head, geo('hood', () => new THREE.SphereGeometry(0.135, 16, 12, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.78).scale(0.95, 1.08, 1.05)), o.hair, 0, 0.0, -0.005);
    }
    if (o.gear && o.gear !== 'none') head.add(SS.buildGear(o.gear));

    for (const s of [-1, 1]) {
      const n = s < 0 ? 'R' : 'L';
      const sh = j(chest, 'sh' + n, s * 0.19, -0.02, 0);
      m(sh, G.ball(), o.top);
      m(sh, SS.limb(0.058, 0.047, 0.27), o.sleeve);
      const el = j(sh, 'el' + n, 0, -0.28, 0); m(el, SS.limb(0.046, 0.035, 0.24), o.fore);
      const hd = j(el, 'hand' + n, 0, -0.25, 0); m(hd, G.hand(), o.hand);
      const th = j(hips, 'th' + n, s * 0.095, -0.03, 0); m(th, SS.limb(0.088, 0.062, 0.42), o.legs);
      const kn = j(th, 'kn' + n, 0, -0.43, 0); m(kn, SS.limb(0.062, 0.045, 0.41), o.legs);
      const ft = j(kn, 'ft' + n, 0, -0.43, 0); m(ft, G.foot(), o.shoe);
    }
    if (o.wounds) for (let i = 0; i < o.wounds; i++) {
      const w = m(spine, G.wound(), o.blood, rand(-0.09, 0.09), rand(0.12, 0.4), 0.1);
      w.rotation.y = rand(-0.4, 0.4);
    }
    return { root, J };
  };

  // Player body from an outfit
  SS.buildPlayer = function (outfitId, gearId) {
    const o = SS.OUTFITS.find((x) => x.id === outfitId) || SS.OUTFITS[0];
    const top = std(0xffffff, SS.fabricTex(o.top[0], o.top[1]), o.top[1] === 'leather' ? 0.45 : 0.85);
    const legs = std(0xffffff, SS.fabricTex(o.legs[0], o.legs[1]));
    const skin = std(o.skin, SS.skinTex(0xffffff, false), 0.65);
    const hand = o.gloves ? std(o.gloves, null, 0.6) : skin;
    return SS.buildHuman({
      skin, top, legs, hand, sleeve: top, fore: o.sleeves === 'short' ? skin : top,
      shoe: std(o.shoes, null, 0.6), hair: std(o.hair[0], null, 0.9), hairStyle: o.hair[1],
      eyeWhite: std(0xe8e4dc, null, 0.3), iris: std(0x3a2a1a, null, 0.2), mouth: std(0x7a3a34, null, 0.6), gear: gearId,
    });
  };

  // Shared zombie material pools (built once)
  let ZM = null;
  SS.zombieMats = function () {
    if (ZM) return ZM;
    const tops = [[0x5a5a6a, 'plaid'], [0x6a5a40, 'plain'], [0x2a3a5a, 'jacket'], [0xbdb8a8, 'plain'], [0x5a1a1a, 'plain'], [0x3a4a2a, 'camo'], [0xcfcfc0, 'coat']];
    const legs = [[0x2b3a58, 'jeans'], [0x3a3328, 'plain'], [0x222226, 'plain'], [0x4a4a3a, 'camo']];
    ZM = {
      skins: [0x8a9474, 0x9a9a88, 0x7a8468, 0xa49a8a].map((c) => std(c, SS.skinTex(0xffffff, true), 0.75)),
      tops: tops.map(([c, p]) => std(0xffffff, SS.fabricTex(c, p, rand(0.8, 1.6)))),
      legs: legs.map(([c, p]) => std(0xffffff, SS.fabricTex(c, p, rand(0.6, 1.2)))),
      hair: [0x1a1410, 0x3a2a1a, 0x55504a, 0x2a1a10].map((c) => std(c, null, 1)),
      shoe: [0x1a1a1a, 0x3a2a1e].map((c) => std(c, null, 0.7)),
      eye: new THREE.MeshBasicMaterial({ color: 0xd8d0a0 }),
      iris: new THREE.MeshBasicMaterial({ color: 0x5a0000 }),
      mouth: std(0x1a0000, null, 0.3),
      blood: std(0x3a0000, null, 0.25),
      meat: std(0x6a0a0a, null, 0.35),
      bone: std(0xd8d0bc, null, 0.6),
      brute: std(0xffffff, SS.fabricTex(0xc8c4b8, 'apron', 1.8)),
    };
    return ZM;
  };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  SS.pick = pick;
  // Extra materials for the mini-bosses (built once)
  let BM = null;
  function bossMats() {
    if (BM) return BM;
    BM = {
      redEye: new THREE.MeshBasicMaterial({ color: 0xff2410 }),
      whiteEye: new THREE.MeshBasicMaterial({ color: 0xf0f4ff }),
      sack: std(0xffffff, SS.fabricTex(0x6a5236, 'plain', 1.1), 1),
      paleSkin: std(0xd8d6d0, SS.skinTex(0xffffff, true), 0.6),
      gown: std(0xffffff, SS.fabricTex(0xc8c2b4, 'plain', 1.6), 0.9),
      sickSkin: std(0x9aa45a, SS.skinTex(0xffffff, true), 0.45),
      pus: std(0xc8c040, null, 0.25, { emissive: 0x2a2800 }),
      blade: std(0x9aa0a8, null, 0.25, { metalness: 0.9 }),
      bloodSteel: std(0x6a1010, null, 0.3, { metalness: 0.6 }),
      handle: std(0x2a1a10, null, 0.8),
    };
    return BM;
  }
  SS.buildZombie = function (type, corpse) {
    const Z = SS.zombieMats(), B = type === 'butcher' || type === 'screamer' || type === 'bloater' ? bossMats() : null;
    let skin = pick(Z.skins), top = type === 'brute' || type === 'butcher' ? Z.brute : pick(Z.tops), legs = pick(Z.legs);
    let hairStyle = pick(['short', 'long', 'bald', 'short', 'buzz']), hair = pick(Z.hair), eye = corpse ? Z.mouth : Z.eye;
    if (type === 'butcher') { hairStyle = 'bald'; eye = B.redEye; }
    if (type === 'screamer') { skin = B.paleSkin; top = B.gown; legs = B.gown; hairStyle = 'long'; hair = Z.hair[0]; eye = B.whiteEye; }
    if (type === 'bloater') { skin = B.sickSkin; top = B.sickSkin; hairStyle = 'bald'; eye = B.redEye; }
    const shortSleeve = type === 'bloater' || type === 'butcher' || Math.random() < 0.4;
    const h = SS.buildHuman({
      skin, top, sleeve: top, fore: shortSleeve ? skin : top, legs, shoe: pick(Z.shoe), hand: skin,
      hair, hairStyle, eyeWhite: eye, iris: corpse ? Z.mouth : B ? eye : Z.iris, mouth: Z.mouth, blood: Z.blood, zombie: true,
      wounds: (B ? 4 : 1) + Math.floor(Math.random() * 3),
    });
    const J = h.J;
    // blood running down the chin
    const chin = new THREE.Mesh(SS.G.wound(), Z.blood); chin.position.set(0, -0.085, 0.072); chin.rotation.x = -0.5; chin.scale.set(0.75, 1.3, 0.3); J.head.add(chin);
    if (type === 'butcher') {
      // burlap sack hood with eye holes, and a huge bloody cleaver
      const sack = new THREE.Mesh(SS.geo('sack', () => new THREE.SphereGeometry(0.128, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.82).scale(0.95, 1.12, 1.05)), B.sack);
      sack.position.y = 0.012; sack.castShadow = true; J.head.add(sack);
      for (const s of [-1, 1]) { const hole = new THREE.Mesh(SS.G.eye(), Z.mouth); hole.scale.set(1.5, 1.1, 0.5); hole.position.set(s * 0.04, 0.026, 0.13); J.head.add(hole); const e = new THREE.Mesh(SS.G.iris(), B.redEye); e.position.set(s * 0.04, 0.026, 0.136); J.head.add(e); }
      const rope = new THREE.Mesh(SS.geo('rope', () => new THREE.TorusGeometry(0.1, 0.008, 6, 20)), B.handle); rope.rotation.x = Math.PI / 2; rope.position.y = -0.08; J.head.add(rope);
      const cleaver = new THREE.Group(); cleaver.position.set(0, -0.07, 0.02); J.handR.add(cleaver);
      const hnd = new THREE.Mesh(SS.geo('clvH', () => new THREE.CylinderGeometry(0.014, 0.016, 0.14, 8)), B.handle); hnd.position.y = 0; cleaver.add(hnd);
      const bl = new THREE.Mesh(SS.geo('clvB', () => new THREE.BoxGeometry(0.008, 0.24, 0.16)), B.blade); bl.position.set(0, -0.17, 0.05); bl.castShadow = true; cleaver.add(bl);
      const bloodEdge = new THREE.Mesh(SS.geo('clvE', () => new THREE.BoxGeometry(0.0085, 0.16, 0.06)), B.bloodSteel); bloodEdge.position.set(0, -0.2, 0.1); cleaver.add(bloodEdge);
    }
    if (type === 'screamer') {
      // gaunt body, long arms, jaw hanging wide open
      J.spine.children[0].scale.x = 0.82;
      for (const s of ['L', 'R']) J['el' + s].scale.set(1, 1.35, 1);
      const maw = new THREE.Mesh(SS.G.mouthOpen(), Z.mouth); maw.scale.set(0.045, 0.06, 0.02); maw.position.set(0, -0.07, 0.085); J.head.add(maw);
    }
    if (type === 'bloater') {
      // swollen gut covered in pustules
      J.spine.children[0].scale.set(1.75, 1.12, 2.0);
      J.hips.children[0].scale.set(1.45, 1.0, 1.55);
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2, y = 0.06 + Math.random() * 0.38;
        const p = new THREE.Mesh(SS.geo('pus', () => new THREE.SphereGeometry(0.03, 8, 6)), B.pus);
        p.position.set(Math.sin(a) * 0.27, y, Math.cos(a) * 0.19); p.scale.setScalar(0.6 + Math.random() * 1.1); J.spine.add(p);
      }
      for (const s of ['L', 'R']) J['sh' + s].position.x *= 1.45;
    }
    return h;
  };

  // Guns live in js/guns.js

  // ======================= Synth audio =======================
  SS.Audio = {
    ctx: null, master: null, nb: null, amb: null, vol: 0.8, ambVol: 0.8,
    setVolume(v, amb) {
      this.vol = v; this.ambVol = amb;
      if (this.master) this.master.gain.value = 0.7 * v;
      if (this.amb) this.amb.g.gain.value = this.amb.level * amb;
    },
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor(); comp.connect(this.ctx.destination);
        this.master = this.ctx.createGain(); this.master.gain.value = 0.7 * this.vol; this.master.connect(comp);
        const len = this.ctx.sampleRate * 2;
        this.nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { this.ctx = null; }
    },
    out(pan) {
      if (!pan || !this.ctx.createStereoPanner) return this.master;
      const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.master); return p;
    },
    tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0, pan = 0) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.out(pan)); o.start(t); o.stop(t + dur + 0.05);
    },
    noise(dur, vol, freq = 1000, type = 'bandpass', delay = 0, pan = 0, q = 1) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const s = this.ctx.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = rand(0.8, 1.2);
      const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(Math.max(0.0002, vol), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.out(pan)); s.start(t, rand(0, 0.3)); s.stop(t + dur + 0.05);
    },
    shot(kind, vol = 1, pan = 0) {
      const k = { pistol: [0.5, 1200, 0.18, 150], magnum: [0.75, 900, 0.4, 100], smg: [0.35, 1500, 0.1, 180], shotgun: [0.8, 650, 0.55, 80], rifle: [0.5, 1100, 0.22, 130] }[kind] || [0.5, 1200, 0.2, 140];
      const v = k[0] * vol;
      this.noise(0.05, v, 3200, 'highpass', 0, pan); this.noise(k[2], v * 0.9, k[1], 'lowpass', 0, pan); this.tone(k[3], k[2] * 0.7, 'sine', v * 0.8, 30, 0, pan);
      this.noise(k[2] * 2.5, v * 0.12, 500, 'lowpass', 0.05, pan); // room tail
    },
    dry() { this.tone(2400, 0.03, 'square', 0.05); },
    reload(t) { this.noise(0.05, 0.25, 2500, 'bandpass', 0, 0, 3); this.noise(0.06, 0.3, 1800, 'bandpass', t * 0.55, 0, 3); this.noise(0.08, 0.35, 1400, 'bandpass', t * 0.95, 0, 3); },
    swap() { this.noise(0.06, 0.25, 2000, 'bandpass', 0, 0, 2); this.noise(0.05, 0.2, 1500, 'bandpass', 0.12, 0, 2); },
    knife() { this.noise(0.18, 0.35, 3000, 'highpass'); },
    splat(v = 0.4, pan = 0) { this.noise(0.18, v, 380, 'lowpass', 0, pan); this.tone(220, 0.12, 'sine', v * 0.4, 60, 0, pan); this.noise(0.1, v * 0.5, 900, 'bandpass', 0.04, pan, 2); },
    headPop(pan = 0) { this.noise(0.06, 0.6, 1500, 'bandpass', 0, pan, 2); this.splat(0.6, pan); this.noise(0.4, 0.25, 300, 'lowpass', 0.08, pan); },
    hitmark() { this.tone(1800, 0.04, 'triangle', 0.08); },
    hurt() { this.tone(170, 0.28, 'sawtooth', 0.18, 110); this.noise(0.25, 0.35, 500, 'lowpass'); this.noise(0.12, 0.25, 300, 'lowpass', 0.05); },
    death() { this.tone(160, 1.6, 'sawtooth', 0.2, 50); this.noise(1.2, 0.4, 300, 'lowpass'); this.tone(55, 3, 'sine', 0.5, 30, 0.3); },
    groan(vol = 0.3, pan = 0, pitch = 1) {
      if (!this.ctx || vol < 0.01) return;
      const c = this.ctx, t = c.currentTime, dur = rand(0.8, 1.7);
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(rand(85, 115) * pitch, t); o.frequency.linearRampToValueAtTime(rand(60, 80) * pitch, t + dur);
      const lfo = c.createOscillator(); lfo.frequency.value = rand(4, 8); const lg = c.createGain(); lg.gain.value = 7; lfo.connect(lg); lg.connect(o.frequency);
      const env = c.createGain(); env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(vol, t + 0.2); env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const out = this.out(pan);
      [[rand(450, 650), 6], [rand(900, 1200), 7]].forEach(([f, q]) => { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; o.connect(bp); bp.connect(env); });
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; o.connect(lp); lp.connect(env);
      env.connect(out);
      o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
      this.noise(dur * 0.8, vol * 0.25, 700, 'bandpass', 0.05, pan, 2);
    },
    screech(vol = 0.3, pan = 0) { this.tone(rand(500, 700), 0.45, 'sawtooth', vol * 0.25, 1100, 0, pan); this.noise(0.4, vol * 0.4, 2200, 'bandpass', 0, pan, 2); },
    scream() { const p = rand(-1, 1); this.tone(rand(700, 900), 1.4, 'sawtooth', 0.025, 380, 0, p); this.noise(1.2, 0.05, 1800, 'bandpass', 0, p, 3); },
    bell() { [110, 221, 331.5, 452, 587].forEach((f, i) => this.tone(f, 4 - i * 0.5, 'sine', 0.22 / (i + 1), null, 0)); this.tone(55, 2.5, 'sine', 0.5, 35); this.noise(1.5, 0.2, 200, 'lowpass'); },
    waveEnd() { [98, 147, 196].forEach((f, i) => this.tone(f, 3, 'sine', 0.12, null, i * 0.25)); },
    pickup() { this.noise(0.05, 0.3, 2500, 'bandpass', 0, 0, 3); this.noise(0.06, 0.35, 1800, 'bandpass', 0.1, 0, 3); },
    ammo() { this.noise(0.08, 0.3, 1500, 'bandpass', 0, 0, 2); this.tone(500, 0.1, 'square', 0.04, null, 0.05); },
    power() { [220, 277, 330, 440].forEach((f, i) => this.tone(f, 0.5, 'sawtooth', 0.05, null, i * 0.07)); this.tone(55, 1, 'sine', 0.4, 30); },
    heartbeat(v = 0.4) { this.tone(60, 0.14, 'sine', v); this.tone(52, 0.16, 'sine', v * 0.75, null, 0.18); },
    step(v = 0.08) { this.noise(0.07, v, 260, 'lowpass'); },
    click() { this.tone(900, 0.04, 'square', 0.04); },
    deny() { this.tone(130, 0.22, 'square', 0.08); },
    coin() { this.noise(0.04, 0.2, 4000, 'bandpass', 0, 0, 5); this.noise(0.04, 0.2, 5000, 'bandpass', 0.06, 0, 5); },
    tink() { this.tone(rand(3200, 4600), 0.05, 'triangle', 0.025); },
    // ---- mini-boss sounds ----
    bossRoar(v = 1, pan = 0) { this.groan(0.55 * v, pan, 0.45); this.tone(62, 1.6, 'sawtooth', 0.22 * v, 38, 0, pan); this.noise(1.3, 0.3 * v, 260, 'lowpass', 0, pan); this.tone(48, 2.2, 'sine', 0.45 * v, 30, 0.1, pan); },
    charge(v = 1, pan = 0) { this.noise(0.9, 0.35 * v, 600, 'bandpass', 0, pan, 0.8); this.tone(90, 0.8, 'sawtooth', 0.12 * v, 160, 0, pan); },
    slam(v = 1, pan = 0) { this.tone(70, 0.5, 'sine', 0.7 * v, 30, 0, pan); this.noise(0.5, 0.6 * v, 300, 'lowpass', 0, pan); this.noise(0.15, 0.3 * v, 2000, 'bandpass', 0, pan, 2); },
    bossScream(v = 1, pan = 0) {
      [620, 870, 1310].forEach((f, i) => this.tone(f, 1.6, 'sawtooth', 0.06 * v, f * 1.6, i * 0.04, pan));
      this.noise(1.5, 0.45 * v, 2600, 'bandpass', 0, pan, 1.5); this.tone(3800, 1.4, 'sine', 0.03 * v, 3500, 0.1, 0); // tinnitus ring
    },
    explode(v = 1, pan = 0) { this.noise(1.2, 0.95 * v, 500, 'lowpass', 0, pan); this.tone(55, 1.2, 'sine', 0.8 * v, 25, 0, pan); this.splat(0.9 * v, pan); this.noise(0.6, 0.4 * v, 1200, 'bandpass', 0.05, pan, 1); },
    startAmbient(kind) {
      if (!this.ctx || this.amb) return;
      const c = this.ctx, t = c.currentTime;
      const level = kind === 'lobby' ? 0.12 : 0.16;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * this.ambVol, t + 2.5); g.connect(this.master);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; f.connect(g);
      const nodes = [];
      [41.2, 43.65, 61.7 * 1.01].forEach((fr) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); nodes.push(o); });
      const n = c.createBufferSource(); n.buffer = this.nb; n.loop = true;
      const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 260; nf.Q.value = 0.6;
      const ng = c.createGain(); ng.gain.value = 0.5; n.connect(nf); nf.connect(ng); ng.connect(g); nodes.push(n);
      const lfo = c.createOscillator(); lfo.frequency.value = 0.05; const lg = c.createGain(); lg.gain.value = 160; lfo.connect(lg); lg.connect(f.frequency); nodes.push(lfo);
      if (kind === 'lobby') { const b = c.createOscillator(); b.type = 'square'; b.frequency.value = 120; const bg = c.createGain(); bg.gain.value = 0.012; b.connect(bg); bg.connect(this.master); nodes.push(b); this.buzz = bg; }
      nodes.forEach((x) => x.start());
      this.amb = { g, nodes, level };
    },
    stopAmbient() {
      if (!this.amb) return;
      const a = this.amb, t = this.ctx.currentTime; this.amb = null; this.buzz = null;
      a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(a.g.gain.value, t); a.g.gain.linearRampToValueAtTime(0, t + 0.8);
      a.nodes.forEach((n) => n.stop(t + 0.9));
    },
  };
})(window.SS);
