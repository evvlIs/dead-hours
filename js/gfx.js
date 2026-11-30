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
        // ---- anime outfits (the front of a torso is at the left/right edge of the texture, the collar at the top) ----
        case 'sailor': {
          const navy = '#1c2a4e';
          x.fillStyle = navy; x.fillRect(0, 0, s, s * 0.13);
          x.beginPath(); x.moveTo(0, 0); x.lineTo(s * 0.16, 0); x.lineTo(0, s * 0.36); x.fill();
          x.beginPath(); x.moveTo(s, 0); x.lineTo(s - s * 0.16, 0); x.lineTo(s, s * 0.36); x.fill();
          x.strokeStyle = '#f2f0ea'; x.lineWidth = 1.5;
          for (const d of [5, 9]) { x.beginPath(); x.moveTo(0, s * 0.13 - d * 0.6); x.lineTo(s, s * 0.13 - d * 0.6); x.stroke(); }
          x.fillStyle = '#c8203a'; // scarf bow
          for (const cx of [0, s]) { x.beginPath(); x.ellipse(cx, s * 0.34, 9, 6, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - 4, s * 0.36); x.lineTo(cx - 7, s * 0.5); x.lineTo(cx + 7, s * 0.5); x.lineTo(cx + 4, s * 0.36); x.fill(); }
          x.fillStyle = navy; x.fillRect(0, s * 0.93, s, s * 0.07); // cuffs
          break;
        }
        case 'gakuran':
          x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(0, 0, s, s * 0.08);
          x.fillStyle = '#d8b040';
          for (let y = s * 0.16; y < s * 0.92; y += s * 0.15) { x.beginPath(); x.arc(2, y, 3, 0, 7); x.fill(); x.beginPath(); x.arc(s - 2, y, 3, 0, 7); x.fill(); }
          x.fillStyle = 'rgba(216,176,64,0.7)'; x.fillRect(0, s * 0.075, s, 1.5);
          break;
        case 'ninja':
          x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = 2;
          for (let i = -s; i < s * 2; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i - s * 0.6, s); x.stroke(); }
          x.fillStyle = '#5a1418'; x.fillRect(0, s * 0.8, s, s * 0.12); // sash
          x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, s * 0.8, s, 2); x.fillRect(0, s * 0.92, s, 2);
          break;
        case 'idol':
          x.fillStyle = '#f8f4fc'; // frills
          for (let i = 0; i < s; i += 10) { x.beginPath(); x.arc(i + 5, s * 0.07, 6, 0, 7); x.fill(); x.beginPath(); x.arc(i + 5, s * 0.94, 6, 0, 7); x.fill(); }
          x.fillStyle = 'rgba(255,255,255,0.75)';
          for (let i = 0; i < 18; i++) { const sx = rand(10, s - 10), sy = rand(20, s - 20), r = rand(1.5, 3.2); x.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, rr = k % 2 ? r * 0.4 : r; x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.fill(); }
          x.fillStyle = '#e8508a'; for (const cx of [0, s]) { x.beginPath(); x.ellipse(cx, s * 0.22, 10, 6, 0, 0, 7); x.fill(); }
          break;
        case 'kimono': {
          const light = C(color).getHSL({}).l > 0.6, collar = light ? '#c8202a' : '#ece6da', obi = light ? '#c8202a' : '#1a1218';
          x.fillStyle = collar; x.lineWidth = 0;
          x.beginPath(); x.moveTo(0, 0); x.lineTo(s * 0.12, 0); x.lineTo(s * 0.02, s * 0.62); x.lineTo(0, s * 0.62); x.fill();
          x.beginPath(); x.moveTo(s, 0); x.lineTo(s - s * 0.12, 0); x.lineTo(s - s * 0.02, s * 0.62); x.lineTo(s, s * 0.62); x.fill();
          x.fillStyle = obi; x.fillRect(0, s * 0.62, s, s * 0.24);
          x.fillStyle = light ? '#f4e0a0' : '#c8a040'; x.fillRect(0, s * 0.73, s, 2);
          x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 1;
          for (let i = 0; i < 10; i++) { x.beginPath(); const xx = rand(0, s); x.moveTo(xx, 0); x.lineTo(xx + rand(-6, 6), s * 0.6); x.stroke(); }
          break;
        }
        case 'pleats':
          for (let i = 0; i < s; i += 8) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(i, 0, 1.5, s); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(i + 2, 0, 2, s); }
          x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(0, s * 0.9, s, 2);
          break;
        // ---- new outfits ----
        case 'varsity': { // letterman jacket: striped collar and waistband, snaps, a big chest letter
          const cream = '#e8dcc0';
          x.fillStyle = cream; for (const y of [1, 7, s - 13, s - 7]) x.fillRect(0, y, s, 3);
          x.fillStyle = '#f4f0e4'; for (let y = 18; y < s - 16; y += 15) { x.beginPath(); x.arc(3, y, 2, 0, 7); x.fill(); x.beginPath(); x.arc(s - 3, y, 2, 0, 7); x.fill(); }
          x.font = 'bold 34px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.lineWidth = 4; x.strokeStyle = '#141414'; x.strokeText('D', s * 0.16, s * 0.38); x.fillStyle = cream; x.fillText('D', s * 0.16, s * 0.38);
          break;
        }
        case 'overalls': // work coveralls: zip, pockets, name patch, grease
          x.fillStyle = 'rgba(200,200,200,0.6)'; x.fillRect(0, 0, 2, s); x.fillRect(s - 2, 0, 2, s);
          x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 2; x.strokeRect(s * 0.6, s * 0.3, 22, 20); x.strokeRect(s * 0.08, s * 0.62, 24, 22);
          x.fillStyle = '#ece8dc'; x.beginPath(); x.ellipse(s * 0.16, s * 0.3, 14, 7, 0, 0, 7); x.fill();
          x.strokeStyle = '#b02020'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(s * 0.11, s * 0.3); x.bezierCurveTo(s * 0.14, s * 0.26, s * 0.17, s * 0.34, s * 0.21, s * 0.29); x.stroke();
          grime(x, s, s, 7, '10,10,12', 0.45);
          break;
        case 'priest': // black cassock with the white collar tab and a row of buttons
          x.fillStyle = '#2a2a2e'; x.fillRect(0, 0, s, 10);
          x.fillStyle = '#f4f4f0'; x.fillRect(0, 2, 7, 8); x.fillRect(s - 7, 2, 7, 8);
          x.fillStyle = '#3a3a40'; for (let y = 16; y < s; y += 8) { x.beginPath(); x.arc(3, y, 1.6, 0, 7); x.fill(); x.beginPath(); x.arc(s - 3, y, 1.6, 0, 7); x.fill(); }
          break;
        case 'punk': // studded black leather vest with patches and safety pins
          for (let i = 0; i < 24; i++) { x.strokeStyle = `rgba(255,255,255,${rand(0.02, 0.08)})`; x.lineWidth = rand(1, 3); x.beginPath(); const y = rand(0, s); x.moveTo(0, y); x.bezierCurveTo(s / 3, y + rand(-9, 9), s / 2, y + rand(-9, 9), s, y + rand(-5, 5)); x.stroke(); }
          x.fillStyle = '#cfd2d6'; for (let i = 0; i < s; i += 7) { x.beginPath(); x.arc(i, 5, 1.8, 0, 7); x.fill(); x.beginPath(); x.arc(i + 3, 11, 1.8, 0, 7); x.fill(); }
          for (let y = 16; y < s; y += 7) { x.beginPath(); x.arc(4, y, 1.6, 0, 7); x.fill(); x.beginPath(); x.arc(s - 4, y, 1.6, 0, 7); x.fill(); }
          x.fillStyle = '#c8203a'; x.fillRect(s * 0.3, s * 0.45, 20, 18); x.fillStyle = '#e8d040'; x.fillRect(s * 0.62, s * 0.55, 18, 16);
          x.strokeStyle = '#111'; x.lineWidth = 2; x.beginPath(); x.moveTo(s * 0.3 + 3, s * 0.45 + 15); x.lineTo(s * 0.3 + 10, s * 0.45 + 3); x.lineTo(s * 0.3 + 17, s * 0.45 + 15); x.stroke();
          break;
        case 'ripped': // torn jeans with frayed holes at the knees
          x.strokeStyle = 'rgba(255,255,255,0.06)'; for (let i = -s; i < s; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + s, s); x.stroke(); }
          for (let i = 0; i < 4; i++) {
            const cx = rand(s * 0.1, s * 0.9), cy = rand(s * 0.42, s * 0.62);
            x.fillStyle = 'rgba(210,190,170,0.95)'; x.beginPath(); x.ellipse(cx, cy, rand(7, 12), rand(4, 7), 0, 0, 7); x.fill();
            x.strokeStyle = 'rgba(240,240,235,0.9)'; x.lineWidth = 1; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(cx - 10, cy - 5 + k * 2); x.lineTo(cx + 10, cy - 5 + k * 2); x.stroke(); }
          }
          break;
        case 'trench': // trench coat: lapels, two rows of buttons, a belt
          x.fillStyle = 'rgba(60,40,20,0.35)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(s * 0.14, 0); x.lineTo(0, s * 0.4); x.fill(); x.beginPath(); x.moveTo(s, 0); x.lineTo(s - s * 0.14, 0); x.lineTo(s, s * 0.4); x.fill();
          x.fillStyle = '#3a2a18'; for (let y = s * 0.3; y < s * 0.62; y += 13) for (const bx of [8, 16, s - 8, s - 16]) { x.beginPath(); x.arc(bx, y, 2.4, 0, 7); x.fill(); }
          x.fillStyle = 'rgba(70,50,28,0.75)'; x.fillRect(0, s * 0.66, s, 9); x.fillStyle = '#8a6a3a'; x.fillRect(0, s * 0.66, 7, 9); x.fillRect(s - 7, s * 0.66, 7, 9);
          x.fillStyle = 'rgba(70,50,28,0.6)'; x.fillRect(s * 0.22, 0, 14, 5); x.fillRect(s * 0.72, 0, 14, 5);
          break;
        case 'tank': // dirty white tank top
          x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 0, s, 4);
          gore = Math.max(gore, 1.1); grime(x, s, s, 5, '60,50,40', 0.25);
          break;
        case 'nurse': // white uniform with a red cross, buttons and blood
          x.fillStyle = '#c81a1a'; x.fillRect(s * 0.13, s * 0.27, 4, 14); x.fillRect(s * 0.13 - 5, s * 0.27 + 5, 14, 4);
          x.fillStyle = '#9aa0a8'; for (let y = 14; y < s; y += 12) { x.beginPath(); x.arc(4, y, 1.8, 0, 7); x.fill(); x.beginPath(); x.arc(s - 4, y, 1.8, 0, 7); x.fill(); }
          x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, s * 0.7, s, 5);
          gore = Math.max(gore, 0.9);
          break;
        case 'ranger': // khaki ranger shirt: flap pockets, a badge, shoulder patches
          x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 2; x.strokeRect(s * 0.06, s * 0.3, 20, 20); x.strokeRect(s * 0.78, s * 0.3, 20, 20);
          x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(s * 0.06, s * 0.3, 20, 6); x.fillRect(s * 0.78, s * 0.3, 20, 6);
          x.fillStyle = '#d8b040'; x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 3 : 7; x.lineTo(s * 0.16 + Math.cos(a) * r, s * 0.22 + Math.sin(a) * r); } x.fill();
          x.fillStyle = '#3a5a2a'; x.beginPath(); x.ellipse(s * 0.25, s * 0.12, 8, 10, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(s * 0.75, s * 0.12, 8, 10, 0, 0, 7); x.fill();
          x.fillStyle = '#5a4a2a'; for (let y = 14; y < s; y += 13) { x.beginPath(); x.arc(3, y, 1.8, 0, 7); x.fill(); }
          break;
        case 'witch': // lace-trimmed black dress with a laced corset and a crescent pendant
          x.strokeStyle = 'rgba(200,180,230,0.5)'; x.lineWidth = 1;
          for (let i = 0; i < 8; i++) { const y = s * 0.3 + i * 8; x.beginPath(); x.moveTo(0, y); x.lineTo(9, y + 8); x.moveTo(9, y); x.lineTo(0, y + 8); x.moveTo(s, y); x.lineTo(s - 9, y + 8); x.moveTo(s - 9, y); x.lineTo(s, y + 8); x.stroke(); }
          x.fillStyle = 'rgba(220,210,240,0.55)'; for (let i = 0; i < s; i += 6) { x.beginPath(); x.arc(i + 3, 3, 3, 0, Math.PI); x.fill(); x.beginPath(); x.arc(i + 3, s - 2, 3, Math.PI, 0); x.fill(); }
          x.fillStyle = '#d8d8e8'; for (const cx of [0, s]) { x.beginPath(); x.arc(cx, s * 0.2, 6, 0, 7); x.fill(); } x.fillStyle = '#1c1424'; for (const cx of [2, s + 2]) { x.beginPath(); x.arc(cx, s * 0.19, 5, 0, 7); x.fill(); }
          break;
        case 'gown': { // satin prom gown with sequins, soaked in blood
          for (let y = 0; y < s; y += 10) { x.fillStyle = `rgba(255,255,255,${0.06 + 0.06 * Math.sin(y * 0.2)})`; x.fillRect(0, y, s, 5); }
          x.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 120; i++) x.fillRect(rand(0, s), rand(0, s), 1.2, 1.2);
          gore = Math.max(gore, 1.6);
          break;
        }
        case 'tartan': // red tartan for skirts
          for (let i = 0; i < s; i += 16) { x.fillStyle = 'rgba(10,30,20,0.45)'; x.fillRect(i, 0, 7, s); x.fillRect(0, i, s, 7); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(i + 10, 0, 2, s); x.fillRect(0, i + 10, s, 2); x.fillStyle = 'rgba(240,210,80,0.5)'; x.fillRect(i + 13, 0, 1, s); x.fillRect(0, i + 13, s, 1); }
          break;
        case 'lace': // tattered old wedding lace
          x.strokeStyle = 'rgba(120,110,100,0.35)'; x.lineWidth = 1;
          for (let y = 4; y < s; y += 12) for (let i = (y / 12) % 2 ? 6 : 0; i < s; i += 12) { x.beginPath(); x.arc(i, y, 4, 0, 7); x.stroke(); x.beginPath(); x.arc(i, y, 1.5, 0, 7); x.stroke(); }
          gore = Math.max(gore, 1.2); grime(x, s, s, 8, '70,60,40', 0.35);
          break;
        default: break;
      }
      const anime = pat === 'sailor' || pat === 'gakuran' || pat === 'ninja' || pat === 'idol' || pat === 'kimono' || pat === 'pleats';
      grain(x, s, s, anime ? 12 : 22);
      grime(x, s, s, anime ? 2 : 4, '25,20,12', anime ? 0.1 : 0.18);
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
  // branching vein, thinner at every fork
  function vein(x, px, py, a, len, w, depth) {
    x.lineWidth = w; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 6; k++) { a += rand(-0.5, 0.5); px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6; x.lineTo(px, py); }
    x.stroke();
    if (depth > 0) for (let i = 0; i < 2; i++) vein(x, px, py, a + rand(-0.9, 0.9), len * 0.62, w * 0.65, depth - 1);
  }
  SS.skinTex = function (color, zombie) {
    const n = zombie ? 256 : 128;
    return SS.tex(n, n, (x, s) => {
      x.fillStyle = css(color); x.fillRect(0, 0, s, s);
      if (!zombie) {
        grime(x, s, s, 8, '150,70,60', 0.06); // warm blotches
        grime(x, s, s, 5, '255,220,200', 0.05);
        grain(x, s, s, 8);
        return;
      }
      // dead skin: livor mottling, bruises, bloodless patches
      grime(x, s, s, 26, '70,80,52', 0.35);
      grime(x, s, s, 12, '80,40,80', 0.38);
      grime(x, s, s, 8, '205,200,185', 0.25);
      grime(x, s, s, 8, '40,30,22', 0.4);
      // dark veins showing through
      x.lineCap = 'round';
      for (let i = 0; i < 18; i++) { x.strokeStyle = `rgba(${rand(30, 60) | 0},${rand(20, 40) | 0},${rand(50, 80) | 0},${rand(0.35, 0.6)})`; vein(x, rand(0, s), rand(0, s), rand(0, 7), rand(30, 70), rand(1.5, 2.6), 2); }
      // open sores: raw red flesh with a yellowed, rotten rim
      for (let i = 0; i < 7; i++) {
        const cx = rand(0, s), cy = rand(0, s), r = rand(5, 14);
        blob(x, cx, cy, r * 2.1, '120,110,50', 0.45);
        x.fillStyle = 'rgba(70,6,6,0.95)'; x.beginPath();
        for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI * 2, rr = r * rand(0.6, 1.1); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        x.fill();
        blob(x, cx, cy, r * 0.6, '150,30,20', 0.7);
        x.fillStyle = 'rgba(220,200,150,0.5)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(cx + rand(-r, r) * 0.6, cy + rand(-r, r) * 0.6, rand(0.8, 2), 0, 7); x.fill(); }
      }
      // scratches and dried blood trails
      x.strokeStyle = 'rgba(90,10,10,0.7)';
      for (let i = 0; i < 10; i++) { const px = rand(0, s), py = rand(0, s), a = rand(0, 7), l = rand(10, 34); x.lineWidth = rand(0.8, 1.8); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
      stains(x, s, s, 4, 0.1);
      grain(x, s, s, 26);
    });
  };
  // Clouded, bloodshot eye (the front of a sphere is at u = 0.25)
  SS.milkyEyeTex = function () {
    return SS.tex(128, 64, (x, w, h) => {
      x.fillStyle = '#c9c2a8'; x.fillRect(0, 0, w, h);
      blob(x, w * 0.25, h * 0.5, h * 0.24, '185,195,200', 0.85); // cataract haze where the iris was
      x.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        const a = rand(0, 7), r0 = rand(h * 0.42, h * 0.7);
        x.strokeStyle = `rgba(${rand(150, 200) | 0},20,20,${rand(0.4, 0.85)})`;
        vein(x, w * 0.25 + Math.cos(a) * r0 * 1.6, h * 0.5 + Math.sin(a) * r0, a + Math.PI + rand(-0.4, 0.4), rand(6, 12), rand(0.5, 1), 1);
      }
      blob(x, w * 0.75, h * 0.5, h * 0.6, '120,20,20', 0.5);
    });
  };
  // Thinning, torn-out hair (transparent gaps, used with alphaTest)
  SS.patchyHairTex = function () {
    return SS.tex(128, 128, (x, s) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s);
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1;
      for (let i = 0; i < 260; i++) { const px = rand(0, s), py = rand(0, s); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(-2, 2), py + rand(6, 16)); x.stroke(); }
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 15; i++) { x.beginPath(); x.ellipse(rand(0, s), rand(0, s), rand(10, 30), rand(8, 24), rand(0, 3), 0, 7); x.fill(); }
      for (let i = 0; i < 40; i++) { x.beginPath(); const px = rand(0, s); x.moveTo(px, s); x.lineTo(px + rand(-3, 3), s - rand(10, 40)); x.lineWidth = rand(1, 3); x.stroke(); }
      x.globalCompositeOperation = 'source-over';
    });
  };
  // Hair strands (multiplied by the hair colour)
  let HT = null;
  SS.hairTex = () => HT || (HT = SS.tex(64, 64, (x, s) => {
    x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { x.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.3)'; x.lineWidth = rand(0.5, 1.5); const px = rand(0, s); x.beginPath(); x.moveTo(px, 0); x.lineTo(px + rand(-3, 3), s); x.stroke(); }
  }));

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
    SS.WRITINGS = ['HELP US', 'RUN', 'THEY HEAR YOU', 'NOT DEAD', "DON'T LOOK", 'NO ESCAPE', 'FRESH MEAT', 'LET ME OUT'];
    SS.WRITINGS.forEach((txt, i) => {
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
    if (SS.WALL_STYLES && SS.WALL_STYLES[style]) return SS.WALL_STYLES[style](variant); // extra styles live in js/horror.js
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
    if (SS.FLOOR_STYLES && SS.FLOOR_STYLES[style]) return SS.FLOOR_STYLES[style]();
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
      // ---- anime accessories (original designs) ----
      case 'catears': {
        const fur = std(0x1c1a20, SS.hairTex(), 0.8), pink = std(0xe8a0b4, null, 0.7), band = std(0x111114, null, 0.4);
        add(new THREE.TorusGeometry(0.126, 0.006, 6, 20, Math.PI), band, 0, 0.03, 0.0);
        for (const s of [-1, 1]) {
          const e = add(new THREE.ConeGeometry(0.04, 0.085, 4).scale(1, 1, 0.45), fur, s * 0.07, 0.148, 0.0, 0, s * -0.42);
          e.rotation.y = s * 0.25;
          const i = add(new THREE.ConeGeometry(0.026, 0.06, 4).scale(1, 1, 0.3), pink, s * 0.068, 0.143, 0.012, 0, s * -0.42);
          i.rotation.y = s * 0.25;
        }
        break;
      }
      case 'hachimaki': {
        const cloth = std(0xf2f0ea, SS.fabricTex(0xf2f0ea, 'plain'), 0.9), red = std(0xc81e28, null, 0.7);
        add(new THREE.TorusGeometry(0.119, 0.013, 6, 28).scale(0.94, 1, 1.04), cloth, 0, 0.065, 0, Math.PI / 2);
        add(new THREE.CircleGeometry(0.019, 18), red, 0, 0.065, 0.1255);
        for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.022, 0.13, 0.004), cloth, s * 0.022, 0.0, -0.128, 0.25, s * 0.3);
        break;
      }
      case 'foxmask': {
        const white = std(0xf2eee6, null, 0.45), red = std(0xc81e28, null, 0.6), blk = std(0x050505, null, 1);
        add(new THREE.SphereGeometry(0.118, 16, 12, Math.PI / 2 - 1.05, 2.1, Math.PI * 0.12, Math.PI * 0.72).scale(0.95, 1.12, 1.1), white, 0, 0.012, 0.004);
        add(new THREE.ConeGeometry(0.04, 0.075, 8).rotateX(Math.PI / 2).scale(1, 0.75, 1), white, 0, -0.03, 0.148);
        add(new THREE.SphereGeometry(0.008, 8, 6), blk, 0, -0.028, 0.186);
        for (const s of [-1, 1]) {
          add(new THREE.ConeGeometry(0.03, 0.07, 4).scale(1, 1, 0.45), white, s * 0.06, 0.135, 0.05, 0, s * -0.3);
          add(new THREE.ConeGeometry(0.018, 0.045, 4).scale(1, 1, 0.3), red, s * 0.06, 0.13, 0.062, 0, s * -0.3);
          const eye = add(new THREE.BoxGeometry(0.036, 0.007, 0.01), blk, s * 0.038, 0.03, 0.124, 0, s * -0.32);
          eye.rotation.y = s * 0.3;
          add(new THREE.BoxGeometry(0.03, 0.004, 0.006), red, s * 0.04, 0.042, 0.122, 0, s * -0.4);
          for (const k of [0, 1]) add(new THREE.BoxGeometry(0.03, 0.004, 0.006), red, s * 0.06, -0.025 - k * 0.012, 0.11, 0, s * 0.2).rotation.y = s * 0.7;
        }
        break;
      }
      case 'onimask': {
        const red = std(0x8e1016, null, 0.45), ivory = std(0xe8dcc0, null, 0.5), gold = new THREE.MeshBasicMaterial({ color: 0xf0c030 }), blk = std(0x080606, null, 0.8);
        add(new THREE.SphereGeometry(0.12, 18, 12, Math.PI / 2 - 1.1, 2.2, Math.PI * 0.1, Math.PI * 0.76).scale(0.98, 1.12, 1.12), red, 0, 0.012, 0.004);
        for (const s of [-1, 1]) {
          add(new THREE.ConeGeometry(0.022, 0.12, 8), ivory, s * 0.05, 0.16, 0.06, -0.3, s * -0.35);
          add(new THREE.SphereGeometry(0.014, 10, 8).scale(1.3, 0.8, 0.5), gold, s * 0.04, 0.026, 0.128);
          add(new THREE.SphereGeometry(0.005, 6, 4), blk, s * 0.04, 0.026, 0.135);
          add(new THREE.BoxGeometry(0.05, 0.012, 0.016), blk, s * 0.042, 0.052, 0.126, 0, s * 0.45);
          add(new THREE.ConeGeometry(0.009, 0.034, 6).rotateX(Math.PI), ivory, s * 0.026, -0.066, 0.122);
        }
        add(new THREE.BoxGeometry(0.07, 0.016, 0.02), blk, 0, -0.058, 0.124);
        for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(0.008, 0.01, 0.008), ivory, i * 0.012, -0.05, 0.132);
        break;
      }
      case 'horns': {
        const horn = std(0x2a1c1c, null, 0.35, { metalness: 0.2 }), tip = std(0x120a0a, null, 0.3);
        for (const s of [-1, 1]) {
          add(new THREE.CylinderGeometry(0.012, 0.022, 0.07, 10), horn, s * 0.06, 0.13, 0.03, -0.25, s * -0.55);
          add(new THREE.ConeGeometry(0.012, 0.07, 10), tip, s * 0.087, 0.192, 0.018, -0.5, s * -0.25);
        }
        break;
      }
      default: break;
    }
    return g;
  };

  // ======================= Human / zombie body =======================
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _sv = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  // Bake several rigid parts into one cached geometry, so a detailed face costs only a few draw calls
  function mergeParts(key, build) {
    return geo(key, () => {
      const pos = [], nor = [], uv = [];
      for (const [g0, x, y, z, rx, ry, rz, sx, sy, sz] of build()) {
        const g = g0.index ? g0.toNonIndexed() : g0.clone();
        _m4.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _sv.set(sx, sy, sz));
        g.applyMatrix4(_m4);
        const n = g.attributes.position.count, Pa = g.attributes.position.array, Na = g.attributes.normal.array, Ua = g.attributes.uv ? g.attributes.uv.array : null;
        for (let i = 0; i < n * 3; i++) { pos.push(Pa[i]); nor.push(Na[i]); }
        for (let i = 0; i < n * 2; i++) uv.push(Ua ? Ua[i] : 0);
        g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      out.computeBoundingSphere();
      return out;
    });
  }
  SS.mergeParts = mergeParts;
  // a part: [geometry, x, y, z, rx, ry, rz, sx, sy, sz]
  const P = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => [g, x, y, z, rx, ry, rz, sx, sy, sz];
  const UNIT = () => geo('unitSph', () => new THREE.SphereGeometry(1, 14, 10));
  const E = (sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => P(UNIT(), x, y, z, rx, ry, rz, sx, sy, sz); // ellipsoid
  const BOX = (w, h, d) => geo(`box${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
  // a cone growing out of (x,y,z) along a direction
  const spike = (x, y, z, dx, dy, dz, len, r) => {
    const d = _v.set(dx, dy, dz).normalize(); _e.setFromQuaternion(_q.setFromUnitVectors(_up, d));
    return P(geo(`cone${r}_${len}`, () => new THREE.ConeGeometry(r, len, 6)), x + d.x * len * 0.5, y + d.y * len * 0.5, z + d.z * len * 0.5, _e.x, _e.y, _e.z);
  };

  // ---- faces: 'h' human, 'a' anime, 'z' zombie ----
  const EYE = {
    h: { x: 0.037, y: 0.022, z: 0.088, r: 0.017, sx: 1, sy: 1, sz: 1 },
    f: { x: 0.037, y: 0.022, z: 0.088, r: 0.0176, sx: 1.04, sy: 1.04, sz: 1 },
    a: { x: 0.039, y: 0.017, z: 0.093, r: 0.017, sx: 1.12, sy: 1.45, sz: 0.75 },
    z: { x: 0.037, y: 0.02, z: 0.083, r: 0.0145, sx: 1, sy: 1, sz: 1 },
  };
  const both = (f) => [f(-1), f(1)];
  // Skull, jaw, brow ridge, cheekbones, ears, eyelids and nose as one mesh.
  // Zombie variants: z0 intact, z1 nose rotted away, z2 an ear torn off (zombie jaws are separate so they can move)
  // One smooth sculpted skull for living faces: the lower half narrows into a jaw and comes forward into a chin
  // k: 'h' boy, 'f' girl (narrower jaw, softer chin), 'a' anime (small pointed chin)
  const SKULL = { h: [0.28, 0.125, 0.024], f: [0.37, 0.121, 0.019], a: [0.4, 0.122, 0.018] };
  const faceSkull = (k) => geo('faceSkull' + k, () => {
    const g = new THREE.SphereGeometry(1, 28, 22), p = g.attributes.position, [narrow, low, fwd] = SKULL[k];
    for (let i = 0; i < p.count; i++) {
      const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i), t2 = uy < 0 ? uy * uy : 0;
      p.setXYZ(i, ux * 0.097 * (1 - narrow * t2), 0.02 + uy * (uy < 0 ? low : 0.119), uz * 0.108 + fwd * t2);
    }
    g.computeVertexNormals();
    return g;
  });
  // The dead skull: deep eye sockets, hollow cheeks and jutting cheekbones carved into the surface
  const deadSkull = () => geo('deadSkull', () => {
    const g = new THREE.SphereGeometry(1, 28, 22), p = g.attributes.position;
    const dent = (x, y, cx, cy, r) => Math.exp(-((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (r * r));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * 0.097, y = 0.02 + p.getY(i) * 0.119; let z = p.getZ(i) * 0.108;
      if (z > 0) {
        let d = 0;
        for (const s of [-1, 1]) {
          d += 0.013 * dent(x, y, s * 0.037, 0.02, 0.02);    // eye sockets
          d += 0.008 * dent(x, y, s * 0.05, -0.036, 0.022);  // hollow cheeks
          d -= 0.004 * dent(x, y, s * 0.054, -0.006, 0.012); // cheekbones
          d -= 0.005 * dent(x, y, s * 0.036, 0.047, 0.015);  // brow ridge
        }
        z -= d * (z / 0.108);
      }
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  });
  const headGeo = (k) => mergeParts('head_' + k, () => {
    const z = k[0] === 'z', a = k === 'a', f = k === 'f', p = [z ? P(deadSkull()) : P(faceSkull(k))];
    if (k === 'h') p.push(E(0.026, 0.018, 0.02, 0, -0.088, 0.058)); // chin
    if (f) p.push(E(0.02, 0.014, 0.017, 0, -0.087, 0.058));
    for (const s of [-1, 1]) {
      if (!z) p.push(E(0.034, a || f ? 0.01 : 0.012, 0.02, s * 0.038, a ? 0.044 : 0.046, 0.088)); // brow ridge
      if (!(k === 'z2' && s > 0)) p.push(P(G.ear(), s * 0.098, 0.005, -0.005));
      if (k === 'h' || f) p.push(P(geo('lid', () => new THREE.SphereGeometry(0.0188, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.36)), s * 0.037, 0.022, 0.088, 0.1)); // upper eyelids
    }
    if (k === 'a') p.push(E(0.005, 0.012, 0.008, 0, -0.004, 0.104, -0.3), E(0.005, 0.004, 0.005, 0, -0.014, 0.109));
    else if (z) { if (k !== 'z1') p.push(E(0.008, 0.026, 0.013, 0, 0.004, 0.099, -0.25), E(0.0105, 0.009, 0.009, 0, -0.016, 0.108)); } // thin, rotting nose
    else {
      const n = f ? 0.85 : 1; // a smaller, finer nose for the girls
      p.push(E(0.0105 * n, 0.028 * n, 0.016 * n, 0, 0.006, 0.1, -0.25), E(0.0135 * n, 0.0115 * n, 0.012 * n, 0, -0.015, 0.11)); // bridge + tip
      for (const s of [-1, 1]) p.push(E(0.0085 * n, 0.007 * n, 0.0085 * n, s * 0.0112 * n, -0.019, 0.104));                 // nostril wings
    }
    return p;
  });
  const eyesGeo = (k) => mergeParts('eyes_' + k, () => { const e = EYE[k]; return both((s) => E(e.r * e.sx, e.r * e.sy, e.r * e.sz, s * e.x, e.y, e.z)); });
  const irisGeo = (k) => mergeParts('iris_' + k, () => k === 'a'
    ? both((s) => E(0.0118, 0.0163, 0.0035, s * 0.039, 0.016, 0.1052))
    : both((s) => E(0.0085, 0.0085, 0.003, s * 0.037, 0.022, 0.1035)));
  const pupilGeo = (k) => mergeParts('pupil_' + k, () => k === 'a'
    ? both((s) => E(0.0062, 0.008, 0.0019, s * 0.039, 0.016, 0.1074))
    : k === 'z' ? both((s) => E(0.0058, 0.0058, 0.0016, s * 0.037, 0.02, 0.0965))
    : both((s) => E(0.0042, 0.0042, 0.0013, s * 0.037, 0.022, 0.106)));
  const shineGeo = (k) => mergeParts('shine_' + k, () => k === 'a'
    ? [].concat(...both((s) => [E(0.0034, 0.0034, 0.0017, s * 0.039 + 0.0042, 0.0235, 0.109), E(0.0018, 0.0018, 0.001, s * 0.039 - 0.0035, 0.0095, 0.1088)]))
    : both((s) => E(0.0017, 0.0017, 0.0009, s * 0.037 + 0.0032, 0.0254, 0.1072)));
  const browsGeo = (k) => mergeParts('brows_' + k, () => k === 'a'
    ? both((s) => P(BOX(0.034, 0.0045, 0.006), s * 0.04, 0.06, 0.095, 0, 0, s * 0.12))
    : k === 'f' ? both((s) => P(BOX(0.036, 0.0055, 0.008), s * 0.038, 0.053, 0.105, -0.2, 0, s * -0.17)) // thin, arched
    : both((s) => P(BOX(0.04, 0.009, 0.012), s * 0.038, 0.051, 0.106, -0.2, 0, s * -0.08)));
  const lipsGeo = (k) => mergeParts('lips_' + k, () => k === 'f'
    ? [E(0.021, 0.0068, 0.0095, 0, -0.047, 0.093), E(0.019, 0.0082, 0.0098, 0, -0.0567, 0.0895)] // fuller lips
    : [E(0.022, 0.0062, 0.009, 0, -0.047, 0.0925), E(0.019, 0.0072, 0.0095, 0, -0.0565, 0.089)]);
  const lashGeo = () => mergeParts('lash_f', () => [ // a soft lash line with a little flick at the outer corner
    ...both((s) => P(BOX(0.034, 0.0032, 0.006), s * 0.037, 0.0385, 0.1005, 0.2, 0, s * -0.12)),
    ...both((s) => P(BOX(0.009, 0.0026, 0.004), s * 0.0545, 0.0365, 0.0965, 0, s * 0.6, s * -0.6)),
  ]);
  // anime: bold upper lash line, thin brows, small mouth
  const animeLinesGeo = () => mergeParts('lines_a', () => [
    ...both((s) => P(BOX(0.04, 0.0065, 0.008), s * 0.039, 0.0405, 0.1, 0, 0, s * -0.14)),
    ...both((s) => P(BOX(0.012, 0.004, 0.006), s * 0.058, 0.035, 0.096, 0, s * 0.5, s * -0.7)),
    P(BOX(0.02, 0.0035, 0.006), 0, -0.053, 0.0915),
  ]);
  // zombie: sunken sockets, the gaping mouth (and the nose hole / torn ear)
  const cavityGeo = (v) => mergeParts('cav_' + v, () => {
    const p = both((s) => E(0.021, 0.018, 0.006, s * 0.037, 0.02, 0.0845));
    p.push(E(0.03, 0.022, 0.009, 0, -0.056, 0.086));
    if (v === 1) p.push(E(0.012, 0.014, 0.008, 0, -0.008, 0.1), E(0.006, 0.01, 0.004, 0, -0.004, 0.107));
    if (v === 2) p.push(E(0.012, 0.026, 0.02, 0.094, 0.005, -0.005));
    return p;
  });
  // rotten, uneven teeth (a few missing) with no lips left to hide them
  const teethGeo = (row) => mergeParts('teeth_' + row, () => {
    const p = [], up = row === 'up', n = up ? 8 : 7, miss = up ? [2, 6] : [1, 4];
    const H = [0.012, 0.015, 0.011, 0.016, 0.014, 0.012, 0.015, 0.011];
    for (let i = 0; i < n; i++) {
      if (miss.includes(i)) continue;
      const a = -0.62 + (i / (n - 1)) * 1.24, h = H[i] * (up ? 1 : 0.8), r = up ? 0.04 : 0.036;
      p.push(P(BOX(0.0075, h, 0.006), Math.sin(a) * r, up ? -0.046 - h / 2 : -0.0415 + h / 2, (up ? 0.055 : 0.053) + Math.cos(a) * r, (i % 2 ? 0.12 : -0.08), a, (i % 3 - 1) * 0.12));
    }
    return p;
  });
  const jawCavityGeo = () => mergeParts('jawCav', () => [E(0.028, 0.017, 0.026, 0, -0.03, 0.06)]);
  // blood: tears from the eyes and nose, drool down the chin, an exposed rib cage
  const bloodFaceGeo = () => mergeParts('bloodFace', () => [
    E(0.0035, 0.022, 0.003, -0.035, -0.006, 0.0985), E(0.003, 0.015, 0.003, 0.038, -0.0, 0.0975),
    E(0.004, 0.012, 0.003, -0.008, -0.031, 0.1), E(0.0035, 0.009, 0.003, 0.009, -0.029, 0.1),
  ]);
  const chinBloodGeo = () => mergeParts('bloodChin', () => [P(G.wound(), 0, -0.073, 0.07, -0.5, 0, 0, 0.8, 1.3, 0.3), E(0.005, 0.026, 0.004, 0.012, -0.078, 0.078, -0.6), E(0.004, 0.018, 0.004, -0.014, -0.074, 0.08, -0.6)]);
  const ribMeatGeo = () => mergeParts('ribMeat', () => [P(G.wound(), 0.07, 0.29, 0.093, 0, 0.3, 0, 2.0, 2.8, 1), E(0.006, 0.026, 0.004, 0.05, 0.2, 0.097), E(0.005, 0.02, 0.004, 0.09, 0.19, 0.088)]);
  const ribBoneGeo = () => mergeParts('ribBone', () => [0, 1, 2, 3, 4].map((i) => P(BOX(0.085 - Math.abs(i - 2) * 0.008, 0.009, 0.01), 0.07, 0.225 + i * 0.03, 0.097, 0, 0.3, -0.2)));

  // ---- hair ----
  // a shell that follows the skull at m times its size, open below a tilted line (rx tilts the hairline up at the front)
  const cap = (m, rx) => P(geo(`hairCap${m}_${rx}`, () => new THREE.SphereGeometry(1, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56).rotateX(rx).scale(0.097 * m, 0.119 * m, 0.108 * m).translate(0, 0.02, 0)));
  const bangs = (n, len = 0.055) => { const p = []; for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 0.12; p.push(spike(x, 0.088, 0.088 - Math.abs(x) * 0.25, x * 1.6, -1, 0.42, len, 0.017)); } return p; };
  const HAIR = {
    buzz: () => [cap(1.05, -0.8)],
    short: () => [cap(1.09, -0.75), E(0.07, 0.03, 0.055, 0.008, 0.112, 0.05, 0.6, 0, -0.18), E(0.085, 0.035, 0.08, 0, 0.128, -0.01)],
    long: () => [cap(1.1, -0.6), E(0.1, 0.17, 0.055, 0, -0.07, -0.075), E(0.028, 0.13, 0.05, -0.094, -0.035, -0.012), E(0.028, 0.13, 0.05, 0.094, -0.035, -0.012)],
    spiky: () => {
      const p = [cap(1.12, -0.5), ...bangs(4, 0.065)];
      [[0, 1, -0.2], [0.45, 0.85, -0.3], [-0.45, 0.85, -0.3], [0.25, 0.75, 0.45], [-0.25, 0.75, 0.45], [0.8, 0.45, -0.35], [-0.8, 0.45, -0.35],
        [0, 0.55, -0.9], [0.45, 0.25, -0.85], [-0.45, 0.25, -0.85], [0, -0.05, -1], [0.95, -0.3, -0.15], [-0.95, -0.3, -0.15]].forEach(([dx, dy, dz]) => {
        const d = new THREE.Vector3(dx, dy, dz).normalize();
        p.push(spike(d.x * 0.095, 0.04 + d.y * 0.1, -0.01 + d.z * 0.1, dx, dy, dz, 0.1, 0.032));
      });
      return p;
    },
    twintails: () => [cap(1.1, -0.5), ...bangs(5),
      ...both((s) => E(0.045, 0.19, 0.045, s * 0.15, -0.06, -0.04, 0, 0, s * 0.2)), ...both((s) => E(0.05, 0.05, 0.05, s * 0.122, 0.07, -0.035)),
      E(0.11, 0.09, 0.06, 0, -0.02, -0.09)],
    ponytail: () => [cap(1.1, -0.55), ...bangs(4), E(0.028, 0.028, 0.028, 0, 0.06, -0.125), E(0.045, 0.17, 0.045, 0, -0.07, -0.175, 0.35), E(0.035, 0.1, 0.04, 0.09, -0.01, -0.02), E(0.035, 0.1, 0.04, -0.09, -0.01, -0.02)],
    longstraight: () => [cap(1.11, -0.5), ...bangs(6, 0.05), E(0.115, 0.28, 0.06, 0, -0.14, -0.08), ...both((s) => E(0.026, 0.17, 0.035, s * 0.094, -0.07, 0.022))],
    curly: () => { // tight curls over the whole top of the head
      const p = [cap(1.1, -0.65)];
      for (let i = 0; i < 28; i++) {
        const a = i * 2.39996, e = 0.12 + Math.sqrt(i / 28) * 1.25;
        const d = new THREE.Vector3(Math.sin(a) * Math.sin(e), Math.cos(e), Math.cos(a) * Math.sin(e) - 0.3).normalize();
        p.push(E(0.034, 0.03, 0.034, d.x * 0.108, 0.03 + d.y * 0.12, -0.01 + d.z * 0.112));
      }
      return p;
    },
    undercut: () => [cap(1.04, -0.85), E(0.085, 0.045, 0.1, 0.012, 0.125, 0.0, 0.15, 0, -0.12), E(0.06, 0.03, 0.05, 0.03, 0.118, 0.065, 0.5, 0, -0.35)],
    mohawk: () => { // shaved sides, a crest of spikes from the forehead to the neck
      const p = [cap(1.02, -0.9)];
      for (let i = 0; i < 8; i++) { const t = i / 7, a = -0.3 + t * 2.0; p.push(spike(0, 0.02 + Math.cos(a) * 0.112, -Math.sin(a) * 0.105, 0, Math.cos(a), -Math.sin(a) - 0.1, 0.13 - Math.abs(t - 0.4) * 0.07, 0.024)); }
      return p;
    },
    slick: () => [cap(1.08, -0.7), E(0.09, 0.05, 0.11, 0, 0.112, -0.03, -0.25), E(0.07, 0.03, 0.06, 0, 0.12, 0.045, 0.4)],
    bob: () => [cap(1.1, -0.45), ...bangs(6, 0.042), ...both((s) => E(0.034, 0.1, 0.075, s * 0.096, -0.025, -0.008)), E(0.112, 0.1, 0.06, 0, -0.025, -0.075)],
    bun: () => [cap(1.08, -0.62), E(0.055, 0.05, 0.055, 0, 0.128, -0.1), E(0.036, 0.012, 0.036, 0, 0.098, -0.098)],
    braid: () => { const p = [cap(1.1, -0.55), ...bangs(4, 0.05)]; for (let i = 0; i < 6; i++) p.push(E(0.032 - i * 0.002, 0.04, 0.03 - i * 0.002, 0, -0.04 - i * 0.065, -0.125 - i * 0.008, (i % 2 ? 0.2 : -0.2))); return p; },
    hag: () => [cap(1.11, -0.4), E(0.12, 0.34, 0.06, 0, -0.17, -0.08), ...both((s) => E(0.03, 0.22, 0.035, s * 0.095, -0.1, 0.02)), // long black hair hanging over the face
      ...both((s) => E(0.03, 0.15, 0.014, s * 0.026, -0.035, 0.118, 0.06)), E(0.022, 0.12, 0.012, -0.0, -0.02, 0.122)],
  };

  // ---- body parts ----
  const torsoGeo = (f) => mergeParts(f ? 'torsoF' : 'torsoT', () => f
    ? [P(geo('torsoFL', () => new THREE.LatheGeometry([[0, -0.05], [0.14, -0.03], [0.158, 0.04], [0.138, 0.14], [0.126, 0.21], [0.14, 0.29], [0.158, 0.36], [0.168, 0.42], [0.162, 0.47], [0.12, 0.51], [0.06, 0.53], [0, 0.535]].map(([a, b]) => new THREE.Vector2(a, b)), 16).scale(1, 1, 0.64))),
      E(0.11, 0.04, 0.068, 0, 0.5, -0.012)] // narrow waist, wider hips, softer shoulders
    : [P(G.torso()), E(0.13, 0.045, 0.075, 0, 0.5, -0.012)]); // + trapezius slope
  const handGeo = (s) => mergeParts('hand' + s, () => [
    E(0.038, 0.05, 0.021, 0, -0.045, 0),                                  // palm
    E(0.035, 0.036, 0.018, 0, -0.092, 0.006, 0.25),                       // fingers, slightly curled
    E(0.013, 0.028, 0.013, -s * 0.033, -0.04, 0.012, -0.4, 0, -s * 0.5),  // thumb
  ]);
  const shoeGeo = () => mergeParts('shoe', () => [
    P(BOX(0.09, 0.062, 0.19), 0, -0.016, 0.03), E(0.046, 0.034, 0.065, 0, -0.024, 0.118),
    P(BOX(0.1, 0.022, 0.26), 0, -0.055, 0.05), E(0.045, 0.03, 0.035, 0, -0.022, -0.045),
  ]);
  const beltGeo = () => mergeParts('belt', () => [P(geo('beltT', () => new THREE.TorusGeometry(0.152, 0.015, 6, 28)), 0, 0, 0, Math.PI / 2, 0, 0, 1, 0.68, 1), P(BOX(0.042, 0.032, 0.01), 0, 0, 0.11)]);
  const skirtGeo = (len) => geo('skirt' + len, () => new THREE.CylinderGeometry(0.162, 0.162 + len * (len < 0.4 ? 0.42 : 0.3), len, 22, 1, true).scale(1, 1, 0.8));

  let FM = null;
  const faceMats = () => FM || (FM = { pupil: new THREE.MeshBasicMaterial({ color: 0x060404 }), shine: new THREE.MeshBasicMaterial({ color: 0xffffff }), line: new THREE.MeshBasicMaterial({ color: 0x120a0c }) });

  // o: materials { skin, top, sleeve, fore, legs, shoe, hand, hair, eyeWhite, iris, mouth, teeth, skirt, belt },
  //    hairStyle, anime, zombie, faceVar, dummy, gear, wounds
  SS.buildHuman = function (o) {
    const J = {}, F = faceMats(), fem = !!o.female, face = o.zombie ? 'z' : o.anime ? 'a' : fem ? 'f' : 'h';
    const root = new THREE.Group(); root.rotation.order = 'YXZ';
    const j = (p, name, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); J[name] = g; return g; };
    const m = (p, g, mat, x = 0, y = 0, z = 0, shadow = true) => { const me = new THREE.Mesh(g, mat); me.position.set(x, y, z); me.castShadow = shadow; p.add(me); return me; };
    const d = (p, g, mat) => m(p, g, mat, 0, 0, 0, false); // small detail: no shadow pass

    const hips = j(root, 'hips', 0, 0.95, 0); const pelvis = m(hips, G.pelvis(), o.legs);
    if (fem) pelvis.scale.set(1.1, 1, 1.06); // wider hips
    const spine = j(hips, 'spine', 0, 0.04, 0); m(spine, torsoGeo(fem), o.top);
    if (o.skirt) { const len = o.skirtLen || 0.27; m(hips, skirtGeo(len), o.skirt, 0, 0.09 - len / 2, 0); }
    else if (o.belt) m(hips, beltGeo(), o.belt, 0, 0.06, 0);
    const chest = j(spine, 'chest', 0, 0.42, 0);
    const neck = j(chest, 'neck', 0, 0.07, 0); m(neck, fem ? SS.limb(0.043, 0.05, 0.09) : SS.limb(0.05, 0.056, 0.09), o.skin, 0, 0.09, 0);
    const head = j(neck, 'head', 0, 0.14, 0);
    const zv = o.faceVar || 0;
    m(head, headGeo(face === 'z' ? 'z' + zv : face), o.skin);
    d(head, eyesGeo(face), o.eyeWhite);
    if (face === 'z') {
      d(head, pupilGeo('z'), o.iris);
      d(head, cavityGeo(zv), o.mouth);
      if (o.teeth) d(head, teethGeo('up'), o.teeth);
      const jaw = j(head, 'jaw', 0, -0.012, 0);
      m(jaw, G.jaw(), o.skin, 0, -0.033, 0.018);
      if (o.teeth) d(jaw, teethGeo('lo'), o.teeth);
      d(jaw, jawCavityGeo(), o.mouth);
    } else if (!o.dummy) {
      d(head, irisGeo(face), o.iris);
      d(head, pupilGeo(face), F.pupil);
      d(head, shineGeo(face), F.shine);
      d(head, browsGeo(face), o.hair);
      if (face === 'a') d(head, animeLinesGeo(), F.line);
      else d(head, lipsGeo(face), o.mouth);
      if (face === 'f') d(head, lashGeo(), F.line);
    }

    const hs = o.hairStyle;
    if (hs === 'hood') m(head, geo('hood', () => new THREE.SphereGeometry(0.135, 16, 12, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.78).scale(0.95, 1.08, 1.05)), o.hair, 0, 0.0, -0.005);
    else if (HAIR[hs]) m(head, mergeParts('hair_' + hs, HAIR[hs]), o.hair);
    if (o.gear && o.gear !== 'none') head.add(SS.buildGear(o.gear));

    for (const s of [-1, 1]) {
      const n = s < 0 ? 'R' : 'L';
      const sh = j(chest, 'sh' + n, s * (fem ? 0.172 : 0.19), -0.02, 0); // girls: narrower shoulders, slimmer arms
      const ball = m(sh, G.ball(), o.shoulder || o.top); if (fem) ball.scale.setScalar(0.86);
      m(sh, fem ? SS.limb(0.05, 0.041, 0.27) : SS.limb(0.058, 0.047, 0.27), o.sleeve);
      const el = j(sh, 'el' + n, 0, -0.28, 0); m(el, fem ? SS.limb(0.04, 0.03, 0.24) : SS.limb(0.046, 0.035, 0.24), o.fore);
      const hd = j(el, 'hand' + n, 0, -0.25, 0); const hm = m(hd, handGeo(s), o.hand); if (fem) hm.scale.setScalar(0.9);
      const th = j(hips, 'th' + n, s * (fem ? 0.1 : 0.095), -0.03, 0); m(th, fem ? SS.limb(0.09, 0.058, 0.42) : SS.limb(0.088, 0.062, 0.42), o.legs);
      const kn = j(th, 'kn' + n, 0, -0.43, 0); m(kn, fem ? SS.limb(0.058, 0.04, 0.41) : SS.limb(0.062, 0.045, 0.41), o.legs);
      const ft = j(kn, 'ft' + n, 0, -0.43, 0); m(ft, shoeGeo(), o.shoe);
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
    const skin = std(o.skin, SS.skinTex(0xffffff, false), 0.6);
    const hand = o.gloves ? std(o.gloves, null, 0.6) : skin, female = o.body === 'f';
    // sleeves: 'none' = bare arms (tank tops, vests), sleeveColor = two-tone jackets
    const sleeve = o.sleeves === 'none' ? skin : o.sleeveColor ? std(0xffffff, SS.fabricTex(o.sleeveColor, 'plain'), 0.6) : top;
    const sp = o.skirtPat || 'pleats';
    return SS.buildHuman({
      skin, top, legs, hand, sleeve, fore: o.sleeves === 'long' ? sleeve : skin, shoulder: o.sleeves === 'none' ? skin : sleeve,
      shoe: std(o.shoes, null, 0.55), hair: std(o.hair[0], SS.hairTex(), o.anime ? 0.5 : 0.8), hairStyle: o.hair[1],
      eyeWhite: std(0xf2eee8, null, 0.25), mouth: std(o.anime ? 0x3a1a1a : female ? 0xc25a68 : 0xa0544c, null, female ? 0.35 : 0.5),
      iris: o.anime ? std(o.eyes || 0x3a6ad8, null, 0.3, { emissive: o.eyes || 0x3a6ad8, emissiveIntensity: 0.35 }) : std(o.eyes || (female ? 0x3a5a7a : 0x4a3220), null, 0.25),
      anime: !!o.anime, female, gear: gearId,
      skirt: o.skirt ? std(0xffffff, SS.fabricTex(o.skirt, sp, sp === 'gown' ? 1.4 : 0), sp === 'gown' ? 0.4 : 0.85, { side: THREE.DoubleSide }) : null, skirtLen: o.skirtLen,
      belt: o.anime || o.skirt || o.top[1] === 'overalls' || o.top[1] === 'trench' ? null : std(0x2a1e16, null, 0.5),
    });
  };

  // Shared zombie material pools (built once)
  let ZM = null;
  SS.zombieMats = function () {
    if (ZM) return ZM;
    const tops = [[0x5a5a6a, 'plaid'], [0x6a5a40, 'plain'], [0x2a3a5a, 'jacket'], [0xbdb8a8, 'plain'], [0x5a1a1a, 'plain'], [0x3a4a2a, 'camo'], [0xcfcfc0, 'coat']];
    const legs = [[0x2b3a58, 'jeans'], [0x3a3328, 'plain'], [0x222226, 'plain'], [0x4a4a3a, 'camo']];
    const hairMap = SS.patchyHairTex();
    ZM = {
      skins: [0x6e7462, 0x868072, 0x5e6452, 0x8c8072, 0x707060].map((c) => std(c, SS.skinTex(0xffffff, true), 0.58)),
      tops: tops.map(([c, p]) => std(0xffffff, SS.fabricTex(c, p, rand(0.8, 1.6)))),
      legs: legs.map(([c, p]) => std(0xffffff, SS.fabricTex(c, p, rand(0.6, 1.2)))),
      hair: [0x1a1410, 0x3a2a1a, 0x55504a, 0x2a1a10].map((c) => std(c, hairMap, 1, { alphaTest: 0.5, side: THREE.DoubleSide })),
      shoe: [0x1a1a1a, 0x3a2a1e].map((c) => std(c, null, 0.7)),
      eye: std(0xc0bca8, SS.milkyEyeTex(), 0.2, { emissive: 0x24241c }), // clouded dead eyes, wet and faintly catching the light
      pupil: std(0x4a5058, null, 0.2), // the iris clouded over grey
      iris: new THREE.MeshBasicMaterial({ color: 0x5a0000 }),
      teeth: std(0x9c8c64, null, 0.5),
      mouth: std(0x070101, null, 0.85),
      blood: std(0x2c0000, null, 0.3),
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
      // The Abomination: patchwork skin sewn together from several bodies
      stitch: std(0x9a685a, stitchTex(), 0.45),
      stitch2: std(0x76785a, stitchTex(), 0.45),
      hook: std(0x6a6a70, null, 0.35, { metalness: 0.8 }),
      // The Hollow Bride: grey corpse skin, rotten lace, a torn veil
      corpse: std(0xb8bcc8, SS.skinTex(0xffffff, true), 0.45),
      lace: std(0xffffff, SS.fabricTex(0xe4dfd2, 'lace', 1.3), 0.9),
      laceSkirt: std(0xffffff, SS.fabricTex(0xe4dfd2, 'lace', 1.6), 0.9, { side: THREE.DoubleSide }),
      veil: new THREE.MeshStandardMaterial({ color: 0xf4f0ea, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, roughness: 1 }),
      blackHair: std(0x08080a, SS.hairTex(), 0.6),
      bloodHand: std(0x4a0606, null, 0.3),
      rose: std(0x2a0408, null, 0.6),
    };
    return BM;
  }
  // skin with thick surgical seams, staples and mismatched patches
  function stitchTex() {
    return SS.tex(256, 256, (x, s) => {
      const base = SS.skinTex(0xffffff, true).image; x.drawImage(base, 0, 0, s, s);
      for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(${rand(80, 160) | 0},${rand(50, 90) | 0},${rand(50, 90) | 0},0.3)`; x.fillRect(rand(0, s), rand(0, s), rand(40, 110), rand(40, 110)); }
      x.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        let px = rand(0, s), py = rand(0, s); const a = rand(0, 6.28), len = rand(60, 160), steps = Math.round(len / 9);
        const dx = Math.cos(a) * 9, dy = Math.sin(a) * 9, nx = -Math.sin(a) * 5, ny = Math.cos(a) * 5;
        x.strokeStyle = 'rgba(70,10,10,0.9)'; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + dx * steps, py + dy * steps); x.stroke();
        x.strokeStyle = 'rgba(20,12,10,0.95)'; x.lineWidth = 1.6;
        for (let k = 0; k < steps; k++) { x.beginPath(); x.moveTo(px - nx, py - ny); x.lineTo(px + nx, py + ny); x.stroke(); px += dx; py += dy; }
      }
      x.fillStyle = 'rgba(190,190,200,0.85)'; for (let i = 0; i < 14; i++) x.fillRect(rand(0, s), rand(0, s), 6, 2); // staples
    });
  }
  SS.buildZombie = function (type, corpse) {
    const Z = SS.zombieMats(), B = SS.ZOMBIES[type] && SS.ZOMBIES[type].boss ? bossMats() : null;
    let skin = pick(Z.skins), top = type === 'brute' || type === 'butcher' ? Z.brute : pick(Z.tops), legs = pick(Z.legs);
    let hairStyle = pick(['short', 'long', 'bald', 'long', 'buzz', 'short']), hair = pick(Z.hair), eye = corpse ? Z.mouth : Z.eye, pupil = corpse ? Z.mouth : Z.pupil;
    let hand = null, skirt = null, skirtLen;
    if (type === 'butcher') { hairStyle = 'bald'; pupil = B.redEye; }
    if (type === 'screamer') { skin = B.paleSkin; top = B.gown; legs = B.gown; hairStyle = 'long'; hair = Z.hair[0]; eye = B.whiteEye; }
    if (type === 'bloater') { skin = B.sickSkin; top = B.sickSkin; hairStyle = 'bald'; pupil = B.redEye; }
    if (type === 'abom') { skin = B.stitch; top = B.stitch; hairStyle = 'bald'; pupil = B.redEye; }
    if (type === 'bride') { skin = B.corpse; top = B.lace; legs = B.lace; hairStyle = 'hag'; hair = B.blackHair; eye = B.whiteEye; pupil = B.whiteEye; hand = B.bloodHand; skirt = B.laceSkirt; skirtLen = 0.95; }
    const SP = ['spitter', 'stalker', 'bomber', 'riot'].includes(type) ? speciesMats() : null; // the new species
    if (type === 'spitter') { skin = SP.sickGreen; hairStyle = pick(['bald', 'buzz']); pupil = SP.yellowEye; }
    if (type === 'stalker') { skin = SP.ashBlue; top = SP.ashBlue; hairStyle = 'bald'; eye = Z.mouth; pupil = Z.mouth; }
    if (type === 'bomber') { skin = SP.burnt; hairStyle = 'bald'; pupil = SP.orangeEye; }
    if (type === 'riot') { top = SP.navy; legs = SP.navy; hairStyle = 'short'; }
    const shortSleeve = type === 'bloater' || type === 'butcher' || type === 'abom' || type === 'stalker' || type === 'bomber' || (type !== 'riot' && Math.random() < 0.4);
    const faceVar = type === 'screamer' || type === 'bride' ? 1 : Math.random() < 0.2 ? 1 : Math.random() < 0.2 ? 2 : 0;
    const h = SS.buildHuman({
      skin, top, sleeve: type === 'abom' ? B.stitch2 : top, fore: type === 'abom' ? B.stitch2 : shortSleeve ? skin : top, legs, shoe: pick(Z.shoe), hand: hand || skin,
      hair, hairStyle, eyeWhite: eye, iris: pupil, mouth: Z.mouth, teeth: Z.teeth, blood: Z.blood, zombie: true, faceVar, skirt, skirtLen,
      wounds: (B ? 4 : 1) + Math.floor(Math.random() * 3),
    });
    const J = h.J, mesh = (g, mat, parent, shadow = false) => { const me = new THREE.Mesh(g, mat); me.castShadow = shadow; parent.add(me); return me; };
    // the jaw: most hang slack and snap, some are dislocated and dangle crooked
    h.jawBase = type === 'screamer' ? 0.7 : corpse ? 0.45 : Math.random() < 0.3 ? 0.4 : 0.08;
    J.jaw.rotation.x = h.jawBase;
    if (h.jawBase > 0.3 && type !== 'screamer') J.jaw.rotation.z = rand(-0.18, 0.18);
    // blood from the eyes and nose and down the chin
    mesh(bloodFaceGeo(), Z.blood, J.head);
    mesh(chinBloodGeo(), Z.blood, J.jaw);
    // torn-open chest with the ribs showing
    if (!B && type !== 'brute' && Math.random() < 0.38) {
      const side = Math.random() < 0.5 ? -1 : 1;
      mesh(ribMeatGeo(), Z.meat, J.spine).scale.x = side;
      mesh(ribBoneGeo(), Z.bone, J.spine).scale.x = side;
    }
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
      const maw = new THREE.Mesh(SS.G.mouthOpen(), Z.mouth); maw.scale.set(0.04, 0.05, 0.012); maw.position.set(0, -0.07, 0.082); J.head.add(maw);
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
    if (type === 'abom') {
      // a hunched giant sewn together from several bodies: extra arms out of its back, a second head, hooks still in the flesh
      J.spine.children[0].scale.set(1.45, 1.08, 1.5);
      for (const s of ['L', 'R']) { J['sh' + s].position.x *= 1.32; J['sh' + s].scale.setScalar(1.22); J['hand' + s].scale.setScalar(1.35); }
      for (const s of ['L', 'R']) { J['th' + s].scale.set(1.45, 1, 1.45); J['kn' + s].scale.set(0.92, 1, 0.92); }
      for (const s of [-1, 1]) {
        const n = s < 0 ? 'R' : 'L';
        const xa = new THREE.Group(); xa.position.set(s * 0.15, 0.04, -0.13); xa.rotation.set(-0.45, 0, s * 2.0); J.chest.add(xa); J['xa' + n] = xa; // out and up like a spider's legs
        const up = new THREE.Mesh(SS.limb(0.05, 0.04, 0.34), B.stitch2); up.castShadow = true; xa.add(up);
        const el = new THREE.Group(); el.position.y = -0.35; el.rotation.z = s * -1.69; xa.add(el); J['xe' + n] = el; // claws hanging down
        const lo = new THREE.Mesh(SS.limb(0.04, 0.028, 0.32), B.stitch); lo.castShadow = true; el.add(lo);
        const claw = new THREE.Mesh(handGeo(s), Z.blood); claw.position.y = -0.32; claw.scale.set(1, 1.6, 1); el.add(claw);
      }
      const h2 = new THREE.Group(); h2.position.set(0.16, 0.14, 0.03); h2.rotation.set(0.25, 0.7, -0.75); h2.scale.setScalar(0.68); J.chest.add(h2);
      const hd2 = new THREE.Mesh(headGeo('z1'), B.stitch2); hd2.castShadow = true; h2.add(hd2);
      h2.add(new THREE.Mesh(eyesGeo('z'), Z.eye), new THREE.Mesh(pupilGeo('z'), B.redEye), new THREE.Mesh(cavityGeo(1), Z.mouth), new THREE.Mesh(teethGeo('up'), Z.teeth));
      const jaw2 = new THREE.Mesh(G.jaw(), B.stitch2); jaw2.position.set(0, -0.075, 0.03); jaw2.rotation.x = 0.55; h2.add(jaw2);
      for (let i = 0; i < 3; i++) { // meat hooks stuck in the back, chains dangling
        const hk = new THREE.Mesh(SS.geo('hookT', () => new THREE.TorusGeometry(0.06, 0.009, 6, 14, Math.PI * 1.4)), B.hook); hk.position.set(rand(-0.15, 0.15), rand(0.15, 0.4), -0.17); hk.rotation.set(0, Math.PI / 2, rand(0, 3)); J.spine.add(hk);
        const ch = new THREE.Mesh(SS.geo('chainC', () => new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4)), B.hook); ch.position.set(hk.position.x, hk.position.y - 0.3, -0.2); J.spine.add(ch);
      }
      for (const side of [-1, 1]) { mesh(ribMeatGeo(), Z.meat, J.spine).scale.set(side * 1.1, 1, 1.4); mesh(ribBoneGeo(), Z.bone, J.spine).scale.set(side * 1.1, 1, 1.4); }
    }
    if (type === 'bride') {
      // a drowned-grey bride floating a little above the floor: lace gown to the ground, a torn veil, hair over her face
      for (const s of ['L', 'R']) J['el' + s].scale.set(1, 1.28, 1);
      const veil = new THREE.Mesh(SS.geo('veil', () => new THREE.CylinderGeometry(0.11, 0.42, 1.35, 18, 1, true, Math.PI * 0.55, Math.PI * 0.9)), B.veil);
      veil.position.set(0, -0.55, -0.05); J.head.add(veil);
      const crown = new THREE.Mesh(SS.geo('bcrown', () => new THREE.TorusGeometry(0.1, 0.012, 6, 18)), B.veil); crown.rotation.x = Math.PI / 2 - 0.3; crown.position.set(0, 0.11, -0.01); J.head.add(crown);
      const bq = new THREE.Group(); bq.position.set(0, -0.08, 0.04); J.handL.add(bq); // a bouquet of dead black roses
      bq.add(new THREE.Mesh(SS.geo('stem', () => new THREE.CylinderGeometry(0.012, 0.01, 0.22, 5)), Z.bone));
      for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(SS.geo('roseB', () => new THREE.SphereGeometry(0.03, 7, 5)), B.rose); r.position.set(rand(-0.05, 0.05), -0.13 + rand(-0.02, 0.02), rand(-0.05, 0.05)); bq.add(r); }
      h.floats = true;
    }
    if (type === 'spitter') { // thin, hunched, a swollen glowing sac in its throat and acid drooling from the jaw
      J.spine.children[0].scale.x = 0.85;
      const sac = new THREE.Mesh(SS.geo('spitSac', () => new THREE.SphereGeometry(0.09, 12, 10).scale(1.15, 0.85, 1.1)), SP.sac); sac.position.set(0, -0.12, 0.05); J.head.add(sac);
      for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(SS.geo('spitPus', () => new THREE.SphereGeometry(0.018, 6, 5)), SP.sac); p.position.set(rand(-0.06, 0.06), -0.08 - rand(0, 0.08), 0.1 + rand(0, 0.03)); J.head.add(p); }
      const drool = new THREE.Mesh(SS.geo('drool', () => new THREE.CylinderGeometry(0.006, 0.002, 0.22, 5).translate(0, -0.11, 0)), SP.sac); drool.position.set(0.01, -0.03, 0.06); J.jaw.add(drool);
    }
    if (type === 'stalker') { // starved and grey, arms too long, claws for fingers
      for (const s of ['L', 'R']) { J['el' + s].scale.set(1, 1.45, 1); J['sh' + s].scale.set(1, 1.15, 1); }
      J.spine.children[0].scale.set(0.8, 1.05, 0.85);
      for (const s of ['L', 'R']) for (let i = 0; i < 4; i++) { const cl = new THREE.Mesh(SS.geo('stalkClaw', () => new THREE.ConeGeometry(0.008, 0.09, 5)), Z.bone); cl.position.set((i - 1.5) * 0.018, -0.1, 0.02); cl.rotation.x = Math.PI; J['hand' + s].add(cl); }
    }
    if (type === 'bomber') { // a gut swollen to bursting, burning veins glowing under the skin
      J.spine.children[0].scale.set(1.5, 1.08, 1.7); J.hips.children[0].scale.set(1.25, 1, 1.35);
      h.belly = SP.belly.clone(); // its own glow, so it can flash on the fuse
      for (let i = 0; i < 14; i++) { const a = rand(-1.2, 1.2), y = 0.05 + Math.random() * 0.3, v = new THREE.Mesh(SS.geo('bombVein', () => new THREE.SphereGeometry(0.025, 6, 5).scale(1, 2.2, 0.6)), h.belly); v.position.set(Math.sin(a) * 0.26, y, Math.cos(a) * 0.22); v.rotation.z = rand(-1, 1); J.spine.add(v); }
    }
    if (type === 'riot') { // a dead riot officer: helmet and visor, armored vest, shoulder pads
      const helmet = new THREE.Mesh(SS.geo('riotHelm', () => new THREE.SphereGeometry(0.142, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1, 1.05, 1.1)), SP.helmet); helmet.position.y = 0.03; helmet.castShadow = true; J.head.add(helmet);
      const visor = new THREE.Mesh(SS.geo('riotVisor', () => new THREE.SphereGeometry(0.152, 16, 10, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.32, Math.PI * 0.34)), SP.visor); J.head.add(visor);
      const vest = new THREE.Mesh(SS.geo('riotVest', () => new THREE.BoxGeometry(0.4, 0.42, 0.3)), SP.vest); vest.position.set(0, 0.22, 0); vest.castShadow = true; J.spine.add(vest);
      const stripe = new THREE.Mesh(SS.geo('riotStripe', () => new THREE.BoxGeometry(0.405, 0.04, 0.305)), SP.reflect); stripe.position.set(0, 0.3, 0); J.spine.add(stripe);
      for (const s of ['L', 'R']) { const pad = new THREE.Mesh(SS.geo('riotPad', () => new THREE.SphereGeometry(0.09, 10, 8).scale(1, 0.7, 1)), SP.helmet); pad.position.y = -0.02; J['sh' + s].add(pad); }
    }
    return h;
  };
  let SPM = null;
  function speciesMats() {
    if (SPM) return SPM;
    SPM = {
      sickGreen: std(0x8a9a5a, SS.skinTex(0xffffff, true), 0.5), ashBlue: std(0x6e7c86, SS.skinTex(0xffffff, true), 0.55), burnt: std(0x8a5a44, SS.skinTex(0xffffff, true), 0.6),
      yellowEye: new THREE.MeshBasicMaterial({ color: 0xd8ff3a }), orangeEye: new THREE.MeshBasicMaterial({ color: 0xff8a1a }),
      sac: std(0x8aff3a, null, 0.3, { emissive: 0x4aff10, emissiveIntensity: 0.8 }),
      belly: std(0xff6a1a, null, 0.4, { emissive: 0xff4a08, emissiveIntensity: 1 }),
      navy: std(0xffffff, SS.fabricTex(0x1a2232, 'plain', 1.0), 0.8), vest: std(0x161c28, null, 0.6, { metalness: 0.2 }), helmet: std(0x0e121a, null, 0.35, { metalness: 0.3 }),
      visor: new THREE.MeshStandardMaterial({ color: 0x20303c, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.6, side: THREE.DoubleSide }),
      reflect: std(0xc8c8b0, null, 0.3, { emissive: 0x404030 }),
    };
    return SPM;
  }

  // Guns live in js/guns.js

  // ======================= Synth audio =======================
  SS.Audio = {
    ctx: null, master: null, nb: null, amb: null, vol: 0.8, ambVol: 0.8,
    zVol: 0.32, // zombie voices sit well under the guns and music: quiet, close, creepy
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
        const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(this.ctx.destination);
        this.master = this.ctx.createGain(); this.master.gain.value = 0.7 * this.vol; this.master.connect(comp);
        const len = this.ctx.sampleRate * 2;
        this.nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        // shared reverb so gunshots, voices and gore sit in the room
        this.verb = this.ctx.createConvolver(); this.verbIn = this.ctx.createGain(); this.verbIn.connect(this.verb);
        const vg = this.ctx.createGain(); vg.gain.value = 0.5; this.verb.connect(vg); vg.connect(this.master);
        this.setRoom('indoor');
      } catch (e) { this.ctx = null; }
    },
    // indoor: dense short reverb; outdoor: thin decay with a distant slap-back echo
    setRoom(kind) {
      if (!this.ctx || this.room === kind) return; this.room = kind;
      const c = this.ctx, outside = kind === 'outdoor', sec = outside ? 1.7 : 1.3, len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = b.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          let v = (Math.random() * 2 - 1) * Math.pow(1 - i / len, outside ? 7 : 3.2);
          const e = i / c.sampleRate; if (outside && e > 0.24 && e < 0.34) v += (Math.random() * 2 - 1) * 0.3 * (1 - (e - 0.24) / 0.1);
          d[i] = v;
        }
      }
      this.verb.buffer = b;
    },
    // Where a sound comes from: number = stereo pan, {x,y,z} = 3D position (HRTF), AudioNode = route as-is
    out(pan) {
      if (pan && pan.connect) return pan;
      if (pan && typeof pan === 'object') {
        const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 0; // loudness is set by the game
        if (p.positionX) { p.positionX.value = pan.x; p.positionY.value = pan.y; p.positionZ.value = pan.z; } else p.setPosition(pan.x, pan.y, pan.z);
        p.connect(this.master); return p;
      }
      if (!pan || !this.ctx.createStereoPanner) return this.master;
      const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.master); return p;
    },
    // One mix bus per composite sound: its position plus how much goes to the reverb
    bus(pan, wet = 0) {
      const g = this.ctx.createGain(); g.connect(this.out(pan));
      if (wet > 0 && this.verbIn) { const s = this.ctx.createGain(); s.gain.value = wet; g.connect(s); s.connect(this.verbIn); }
      return g;
    },
    // The ears follow the camera, so zombies behind you sound behind you
    setListener(cam) {
      if (!this.ctx) return;
      const L = this.ctx.listener, p = cam.position, e = cam.matrixWorld.elements;
      if (L.positionX) {
        L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z;
        L.forwardX.value = -e[8]; L.forwardY.value = -e[9]; L.forwardZ.value = -e[10]; L.upX.value = e[4]; L.upY.value = e[5]; L.upZ.value = e[6];
      } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
    },
    distort(amount = 40) {
      if (!this._curves) this._curves = {};
      if (!this._curves[amount]) { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; c[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x)); } this._curves[amount] = c; }
      const w = this.ctx.createWaveShaper(); w.curve = this._curves[amount]; return w;
    },
    tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0, pan = 0) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.01, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.out(pan)); o.start(t); o.stop(t + dur + 0.05);
    },
    noise(dur, vol, freq = 1000, type = 'bandpass', delay = 0, pan = 0, q = 1, sweepTo = null) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const s = this.ctx.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = rand(0.85, 1.15);
      const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
      if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(Math.max(0.0002, vol), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.out(pan)); s.start(t, rand(0, 0.3)); s.stop(t + dur + 0.05);
    },

    // ---------------- weapons: crack + body + punch + tail, then the mechanism ----------------
    GUNS: {
      pistol:  { crack: 0.5,  cf: 3800, body: 0.5,  bf: 1150, q: 0.9, punch: 0.55, pf: 165, bd: 0.08, tail: 0.25, wet: 0.32, mech: 'slide' },
      magnum:  { crack: 0.7,  cf: 3000, body: 0.75, bf: 760,  q: 0.8, punch: 0.9,  pf: 105, bd: 0.15, tail: 0.55, wet: 0.5,  mech: 'none' },
      smg:     { crack: 0.36, cf: 4300, body: 0.38, bf: 1450, q: 1.1, punch: 0.42, pf: 190, bd: 0.05, tail: 0.14, wet: 0.22, mech: 'none' },
      shotgun: { crack: 0.6,  cf: 2400, body: 0.9,  bf: 520,  q: 0.6, punch: 1.0,  pf: 82,  bd: 0.2,  tail: 0.6,  wet: 0.48, mech: 'pump' },
      rifle:   { crack: 0.62, cf: 4600, body: 0.55, bf: 980,  q: 0.9, punch: 0.62, pf: 135, bd: 0.09, tail: 0.35, wet: 0.38, mech: 'none' },
      dbarrel: { crack: 0.65, cf: 2200, body: 1.0,  bf: 460,  q: 0.6, punch: 1.1,  pf: 72,  bd: 0.24, tail: 0.75, wet: 0.55, mech: 'none' },
      sniper:  { crack: 0.8,  cf: 4200, body: 0.75, bf: 820,  q: 0.8, punch: 0.95, pf: 95,  bd: 0.14, tail: 0.8,  wet: 0.6,  mech: 'bolt' },
      battle:  { crack: 0.7,  cf: 4100, body: 0.65, bf: 860,  q: 0.85, punch: 0.75, pf: 115, bd: 0.11, tail: 0.45, wet: 0.45, mech: 'none' },
    },
    // "Soft" profile (default): suppressed, round and warm with a long gentle tail and a faint chime. Nothing sharp.
    SOFT: {
      pistol:  { body: 0.3,  lf: 820,  punch: 0.3,  pf: 118, d: 0.11, wet: 0.5,  note: 1,   chime: 0.85 },
      magnum:  { body: 0.4,  lf: 640,  punch: 0.42, pf: 84,  d: 0.18, wet: 0.6,  note: 0.5, chime: 1 },
      smg:     { body: 0.22, lf: 980,  punch: 0.22, pf: 136, d: 0.07, wet: 0.4,  note: 2,   chime: 0.3 },
      shotgun: { body: 0.42, lf: 560,  punch: 0.46, pf: 68,  d: 0.24, wet: 0.65, note: 0.5, chime: 1 },
      rifle:   { body: 0.32, lf: 760,  punch: 0.34, pf: 102, d: 0.12, wet: 0.5,  note: 1,   chime: 0.6 },
      dbarrel: { body: 0.46, lf: 520,  punch: 0.5,  pf: 60,  d: 0.26, wet: 0.7,  note: 0.5, chime: 1 },
      sniper:  { body: 0.4,  lf: 700,  punch: 0.45, pf: 78,  d: 0.2,  wet: 0.75, note: 0.5, chime: 1 },
      battle:  { body: 0.35, lf: 720,  punch: 0.38, pf: 92,  d: 0.13, wet: 0.55, note: 1,   chime: 0.6 },
    },
    PENTA: [220, 261.6, 293.7, 329.6, 392, 440], // A minor pentatonic: any two notes sound fine together
    softGuns() { const s = SS.Save && SS.Save.data && SS.Save.data.settings; return !s || s.gunSound !== 'punchy'; },
    zOn() { const s = SS.Save && SS.Save.data && SS.Save.data.settings; return !s || s.zombieSounds !== false; }, // Settings → Zombie sounds
    shotSoft(kind, vol, pan) {
      const c = this.ctx, k = this.SOFT[kind] || this.SOFT.pistol, j = rand(0.97, 1.03), out = this.bus(pan, k.wet), t = c.currentTime;
      // muffled "thup": low-passed air with a 4 ms fade-in so there is no click
      const s = c.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = rand(0.8, 1);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.setValueAtTime(k.lf * j, t); f.frequency.exponentialRampToValueAtTime(k.lf * 0.3, t + k.d * 2);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(k.body * vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + k.d * 2.2);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, rand(0, 0.5)); s.stop(t + k.d * 2.4);
      this.tone(k.pf * j, k.d * 2.6, 'sine', k.punch * vol, k.pf * 0.55, 0, out);        // round, warm thump
      this.noise(k.d * 3.5, k.body * 0.12 * vol, 1200, 'bandpass', 0.02, out, 0.5, 420); // soft exhale tail
      if (Math.random() < k.chime) { // a quiet bell-like note
        const n = this.PENTA[(Math.random() * this.PENTA.length) | 0] * k.note;
        this.tone(n, 0.9, 'sine', 0.028 * vol, null, 0.012, out); this.tone(n * 1.5, 0.55, 'sine', 0.01 * vol, null, 0.012, out);
      }
      if (kind === 'pistol') this.mech('slide', 0.06, vol * 0.14, out);
      if (kind === 'shotgun') { this.mech('pumpBack', 0.36, vol * 0.28, out); this.mech('pumpFwd', 0.52, vol * 0.28, out); }
      if (kind === 'sniper') { this.mech('boltOpen', 0.5, vol * 0.25, out); this.mech('boltClose', 0.7, vol * 0.25, out); }
    },
    shot(kind, vol = 1, pan = 0) {
      if (!this.ctx) return;
      if (kind && kind.startsWith('w_')) return this.wShot && this.wShot(kind.slice(2), vol, pan); // wonder weapons (js/wonder.js)
      if (this.softGuns()) return this.shotSoft(kind, vol, pan);
      const k = this.GUNS[kind] || this.GUNS.pistol, j = rand(0.96, 1.04), out = this.bus(pan, k.wet);
      this.noise(0.016, k.crack * vol, k.cf * j, 'highpass', 0, out, 0.7);                    // supersonic crack
      this.noise(k.bd, k.body * vol, k.bf * j, 'bandpass', 0, out, k.q, k.bf * 0.55 * j);     // muzzle blast body
      this.tone(k.pf * j, k.bd * 1.7, 'sine', k.punch * vol, k.pf * 0.33, 0, out);            // punch you feel
      this.noise(k.tail, k.body * 0.16 * vol, 700, 'lowpass', 0.015, out, 0.7, 250);         // dark tail
      if (k.mech === 'slide') this.mech('slide', 0.055, vol * 0.45, out);
      if (k.mech === 'pump') { this.mech('pumpBack', 0.36, vol * 0.65, out); this.mech('pumpFwd', 0.52, vol * 0.65, out); }
      if (k.mech === 'bolt') { this.mech('boltOpen', 0.5, vol * 0.6, out); this.mech('boltClose', 0.7, vol * 0.6, out); }
    },
    mech(type, delay = 0, v = 0.5, out = 0) {
      switch (type) {
        case 'slide': this.noise(0.022, v * 0.6, 5200, 'bandpass', delay, out, 4); this.tone(3100, 0.018, 'square', v * 0.05, null, delay, out); break;
        case 'pumpBack': this.noise(0.07, v * 0.5, 1500, 'bandpass', delay, out, 3); this.noise(0.025, v * 0.7, 3800, 'bandpass', delay + 0.06, out, 6); break;
        case 'pumpFwd': this.noise(0.05, v * 0.5, 1800, 'bandpass', delay, out, 3); this.noise(0.025, v * 0.8, 4300, 'bandpass', delay + 0.045, out, 6); break;
        case 'magOut': this.noise(0.022, v * 0.7, 3300, 'bandpass', delay, out, 5); this.noise(0.16, v * 0.18, 950, 'bandpass', delay + 0.04, out, 1.5, 600); break;
        case 'magIn': this.noise(0.1, v * 0.16, 1100, 'bandpass', delay, out, 1.5); this.tone(190, 0.07, 'sine', v * 0.45, 95, delay + 0.09, out); this.noise(0.022, v * 0.75, 2700, 'bandpass', delay + 0.09, out, 5); break;
        case 'charge': this.noise(0.05, v * 0.4, 2200, 'bandpass', delay, out, 3, 4500); this.noise(0.02, v * 0.8, 4800, 'bandpass', delay + 0.06, out, 6); this.tone(2600, 0.02, 'square', v * 0.05, null, delay + 0.06, out); break;
        case 'shell': this.noise(0.03, v * 0.5, 2800, 'bandpass', delay, out, 4); this.tone(240, 0.05, 'sine', v * 0.25, 160, delay + 0.02, out); break;
        case 'boltOpen': this.noise(0.02, v * 0.6, 3600, 'bandpass', delay, out, 5); this.noise(0.08, v * 0.35, 1500, 'bandpass', delay + 0.03, out, 2, 2600); break;
        case 'boltClose': this.noise(0.07, v * 0.35, 1800, 'bandpass', delay, out, 2, 1000); this.noise(0.02, v * 0.8, 4200, 'bandpass', delay + 0.06, out, 6); this.tone(2400, 0.02, 'square', v * 0.04, null, delay + 0.06, out); break;
        case 'breakOpen': this.noise(0.03, v * 0.6, 2400, 'bandpass', delay, out, 4); this.noise(0.14, v * 0.25, 900, 'bandpass', delay + 0.02, out, 2, 500); break;
        case 'snapShut': this.noise(0.025, v * 0.9, 3000, 'bandpass', delay, out, 5); this.tone(160, 0.08, 'sine', v * 0.4, 90, delay, out); break;
        default: break;
      }
    },
    reload(t, kind = 'pistol') {
      if (!this.ctx) return;
      let out = this.bus(0, 0.12);
      if (this.softGuns()) { const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.Q.value = 0.5; const g = this.ctx.createGain(); g.gain.value = 0.6; lp.connect(g); g.connect(this.bus(0, 0.25)); out = lp; } // mellow clicks
      if (kind === 'shotgun') { const n = 4; for (let i = 0; i < n; i++) this.mech('shell', 0.15 + (i * (t - 0.55)) / n, 0.6, out); this.mech('pumpBack', t - 0.32, 0.6, out); this.mech('pumpFwd', t - 0.16, 0.6, out); return; }
      if (kind === 'revolver') { this.mech('magOut', 0, 0.5, out); for (let i = 0; i < 6; i++) this.mech('shell', 0.35 + i * ((t - 0.7) / 6), 0.35, out); this.mech('charge', t - 0.12, 0.5, out); return; }
      if (kind === 'dbarrel') { this.mech('breakOpen', 0.05, 0.6, out); this.mech('shell', t * 0.45, 0.5, out); this.mech('shell', t * 0.62, 0.5, out); this.mech('snapShut', t - 0.18, 0.6, out); return; }
      if (kind === 'sniper') { this.mech('boltOpen', 0.05, 0.6, out); for (let i = 0; i < 5; i++) this.mech('shell', 0.4 + i * ((t - 0.9) / 5), 0.4, out); this.mech('boltClose', t - 0.2, 0.6, out); return; }
      this.mech('magOut', 0, 0.6, out); this.mech('magIn', t * 0.5, 0.6, out); this.mech('charge', t * 0.88, 0.55, out);
    },
    dry() { this.noise(0.012, 0.35, 6000, 'highpass'); this.tone(1600, 0.014, 'square', 0.04); },
    swap() { this.noise(0.18, 0.1, 700, 'bandpass', 0, 0, 1.2); this.noise(0.025, 0.35, 3000, 'bandpass', 0.12, 0, 5); this.tone(420, 0.05, 'sine', 0.1, 260, 0.12); },
    knife() { this.noise(0.2, 0.28, 2400, 'bandpass', 0, 0, 1.2, 6500); this.noise(0.03, 0.15, 7000, 'highpass', 0.12); },

    // ---------------- blood and gore ----------------
    // ---- liquid gore building blocks ----
    bubble(f, delay, vol, out) { // one wet bubble popping: a sine that chirps up and dies fast
      const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * rand(1.6, 2.4), t + 0.035);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.07);
    },
    gush(dur, vol, out, delay = 0, freq = 650) { // pouring liquid: band-passed noise with a fast, uneven flutter
      const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = rand(0.7, 0.9);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(freq * 1.4, t); f.frequency.exponentialRampToValueAtTime(freq * 0.6, t + dur);
      const flutter = c.createGain(); flutter.gain.value = 0.55;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'square'; lfo.frequency.setValueAtTime(rand(16, 24), t); lfo.frequency.linearRampToValueAtTime(rand(7, 11), t + dur); lg.gain.value = 0.45; lfo.connect(lg); lg.connect(flutter.gain);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(flutter); flutter.connect(g); g.connect(out); s.start(t, rand(0, 1)); s.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
    },
    fleshHit(v = 0.35, pan = 0) { // bullet into a body: a dull thwack, a wet squelch and a little spurt
      if (!this.ctx) return;
      const out = this.bus(pan, 0.15);
      this.noise(0.018, v * 0.6, 1400, 'bandpass', 0, out, 2);
      this.noise(0.11, v * 0.85, 1100, 'bandpass', 0.004, out, 9, 180); // squelch
      this.tone(110, 0.08, 'sine', v * 0.5, 50, 0, out);
      this.gush(0.12, v * 0.22, out, 0.01, 900);
      for (let i = 0; i < 2; i++) this.bubble(rand(380, 700), rand(0.01, 0.08), v * 0.12, out);
    },
    splat(v = 0.4, pan = 0) { // the kill: a thick wet slap, blood gushing and bubbling out, then dripping and pattering on the floor
      if (!this.ctx) return;
      const out = this.bus(pan, 0.28);
      this.noise(0.09, v * 0.85, 850, 'bandpass', 0, out, 4, 220);   // thick wet slap
      this.noise(0.05, v * 0.4, 2600, 'bandpass', 0, out, 1.4, 1100); // the splashy top of it
      this.tone(78, 0.2, 'sine', v * 0.55, 38, 0, out);                // body thud
      this.gush(rand(0.45, 0.7), v * 0.4, out, 0.03, rand(520, 760));  // blood pouring out
      for (let i = 0; i < 7; i++) this.bubble(rand(220, 650), rand(0.04, 0.55), v * rand(0.08, 0.16), out); // gurgling bubbles
      for (let i = 0; i < 5; i++) { const d = rand(0.35, 1.1); this.noise(0.03, v * 0.12, rand(1800, 3200), 'bandpass', d, out, 3); this.bubble(rand(900, 1500), d, v * 0.05, out); } // drips hitting the floor
    },
    boneCrack(v = 0.5, pan = 0) {
      if (!this.ctx) return;
      const out = this.bus(pan, 0.15);
      for (let i = 0; i < 4; i++) this.noise(0.012, v * rand(0.5, 0.9), rand(2600, 4200), 'bandpass', i * rand(0.012, 0.026), out, 3);
      this.tone(320, 0.06, 'square', v * 0.08, 110, 0.01, out);
      this.noise(0.18, v * 0.6, 800, 'bandpass', 0.03, out, 5, 180);
    },
    grain(t0, dur, vol, f0, f1, q, out, type = 'bandpass', atk = 0.002, rate = 1) { // one short burst of filtered noise: soft attack, optional sweep
      const c = this.ctx, t = c.currentTime + t0, s = c.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = rate;
      const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = c.createGain(), a = Math.min(atk, dur * 0.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, rand(0, 1.8 - Math.min(1.5, dur * rate))); s.stop(t + dur + 0.02);
    },
    // A realistic headshot kill: the bullet cracks the skull, the bone crunches, the head bursts wet like a split
    // melon, a mist of blood sprays, the neck pumps a few more times and the gore rains back down. Every one is different.
    headPop(pan = 0, v = 1, spurts = true) {
      if (!this.ctx) return;
      const c = this.ctx, now = c.currentTime, out = this.bus(pan, 0.3);
      this._heads = (this._heads || []).filter((t) => now - t < 0.3); this._heads.push(now);
      const full = this._heads.length <= 3; // a shotgun or a wonder weapon taking out a crowd: skip the long tails
      // the crack of the skull
      this.grain(0, 0.014, 0.7 * v, rand(3000, 3800), 2000, 1.2, out, 'bandpass', 0.0008);
      this.grain(0, 0.007, 0.45 * v, 6000, null, 0.7, out, 'highpass', 0.0005);
      // the bone gives way: a fast burst of tiny cracks like snapping celery, and the dense knock of the skull
      const n = 8 + Math.floor(Math.random() * 7); let tc = 0.003;
      for (let i = 0; i < n; i++) { tc += rand(0.002, 0.011); this.grain(tc, rand(0.003, 0.008), v * rand(0.22, 0.5) * (1 - (i / n) * 0.6), rand(1300, 4800), null, rand(2, 5), out, 'bandpass', 0.0005); }
      this.grain(0.005, 0.03, 0.42 * v, rand(550, 850), 300, 2.5, out, 'bandpass', 0.001);
      // the head bursts: a swept, fluttering wet splash with a meaty low end
      const t = now + 0.008, s = c.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = rand(0.85, 1.05);
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(rand(2000, 2600), t); bp.frequency.exponentialRampToValueAtTime(rand(300, 420), t + 0.16);
      const am = c.createGain(); am.gain.value = 0.6;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'triangle'; lfo.frequency.value = rand(26, 42); lg.gain.value = 0.42; lfo.connect(lg); lg.connect(am.gain);
      const env = c.createGain(); env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.8 * v), t + 0.004); env.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.21 * v), t + 0.07); env.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      s.connect(bp); bp.connect(am); am.connect(env); env.connect(out); s.start(t, rand(0, 1.6)); s.stop(t + 0.27); lfo.start(t); lfo.stop(t + 0.27);
      this.grain(0.006, 0.17, 0.5 * v, 700, 200, 0.7, out, 'lowpass', 0.003);
      for (let i = 0; i < 12; i++) { const d = rand(0.004, 0.2), f = rand(350, 1500); this.grain(d, rand(0.015, 0.045), v * rand(0.12, 0.28) * (1 - d * 2.5), f, f * rand(0.5, 0.75), rand(4, 9), out, 'bandpass', 0.003); } // squelch
      this.tone(rand(85, 100), 0.12, 'sine', 0.32 * v, 42, 0, out); // weight you feel more than hear
      // a mist of blood
      this.grain(0.02, 0.38, 0.2 * v, 6500, 2400, 0.9, out, 'bandpass', 0.02);
      this.grain(0.05, 0.25, 0.11 * v, 3800, 1600, 1.4, out, 'bandpass', 0.015);
      if (!full) return;
      if (spurts) { // the neck keeps pumping in time with the fountain, weaker every beat
        let ts = rand(0.28, 0.36), k = 1;
        for (let i = 0; i < 5; i++) {
          this.grain(ts, rand(0.14, 0.2), 0.3 * v * k, rand(1300, 1700), rand(650, 800), 1.8, out, 'bandpass', 0.012);
          this.gush(rand(0.18, 0.26), 0.22 * v * k, out, ts + 0.01, rand(700, 950));
          if (Math.random() < 0.8) this.bubble(rand(260, 520), ts + rand(0.05, 0.15), 0.08 * v * k, out);
          ts += rand(0.36, 0.46) + i * 0.03; k *= 0.72;
        }
      }
      for (let i = 0; i < 16; i++) { // gore raining back down: wet chunks slapping the floor, droplets pattering
        const d = 0.16 + Math.pow(Math.random(), 1.6) * 1.2, w = v * rand(0.5, 1) * (1.2 - d * 0.6);
        if (Math.random() < 0.4) { this.grain(d, rand(0.03, 0.06), 0.26 * w, rand(500, 900), rand(220, 320), 3, out, 'bandpass', 0.001); this.tone(rand(120, 170), 0.05, 'sine', 0.09 * w, 60, d, out); }
        else { this.grain(d, rand(0.008, 0.02), 0.15 * w, rand(1500, 3200), null, 3, out, 'bandpass', 0.0008); if (Math.random() < 0.6) this.bubble(rand(900, 1700), d + 0.004, 0.045 * w, out); }
      }
    },
    // A headshot that does not kill: a crack, a short crunch, a wet spit of blood and a few drops
    headHit(pan = 0, v = 0.5) {
      if (!this.ctx) return;
      const out = this.bus(pan, 0.2);
      this.grain(0, 0.011, 0.6 * v, rand(2900, 3600), 2000, 1.2, out, 'bandpass', 0.0008);
      let tc = 0.003; for (let i = 0; i < 4; i++) { tc += rand(0.003, 0.01); this.grain(tc, rand(0.003, 0.007), v * rand(0.2, 0.4), rand(1500, 4500), null, 3, out, 'bandpass', 0.0005); }
      this.grain(0.006, 0.1, 0.5 * v, rand(1700, 2200), rand(350, 450), 1.3, out, 'bandpass', 0.003);
      for (let i = 0; i < 5; i++) { const d = rand(0.005, 0.1), f = rand(400, 1300); this.grain(d, rand(0.015, 0.035), v * rand(0.1, 0.22), f, f * 0.6, rand(4, 8), out, 'bandpass', 0.003); }
      this.tone(rand(90, 110), 0.08, 'sine', 0.22 * v, 50, 0, out);
      this.grain(0.02, 0.2, 0.12 * v, 6000, 2600, 0.9, out, 'bandpass', 0.015);
      for (let i = 0; i < 3; i++) { const d = rand(0.18, 0.6); this.grain(d, 0.012, 0.06 * v, rand(1500, 3000), null, 3, out, 'bandpass', 0.0008); this.bubble(rand(900, 1600), d, 0.025 * v, out); }
    },
    gibSlap(v = 0.3, pan = 0) { if (!this.ctx) return; const out = this.bus(pan, 0.1); this.noise(0.09, v, 650, 'bandpass', 0, out, 4, 180); this.tone(140, 0.06, 'sine', v * 0.3, 70, 0, out); },
    hitmark() { if (this.softGuns()) { this.tone(rand(870, 890), 0.12, 'sine', 0.035); return; } this.tone(2200, 0.03, 'triangle', 0.06); this.noise(0.012, 0.08, 6000, 'highpass'); },
    hurt() { this.tone(170, 0.28, 'sawtooth', 0.14, 110); this.noise(0.2, 0.3, 600, 'bandpass', 0, 0, 3, 200); this.tone(70, 0.2, 'sine', 0.45, 40); },
    death() { this.tone(160, 1.6, 'sawtooth', 0.16, 50); this.noise(1.2, 0.35, 300, 'lowpass'); this.tone(55, 3, 'sine', 0.5, 30, 0.3); this.splat(0.7); },

    // ---------------- zombie voices ----------------
    // Two rough voices through vowel formants that slide from "oo" to "aah", with a wet throat gurgle
    groan(vol = 0.3, pan = 0, pitch = 1) {
      vol *= this.zVol;
      if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const c = this.ctx, t = c.currentTime, dur = rand(1.3, 2.6), out0 = this.bus(pan, 0.45);
      const dark = c.createBiquadFilter(); dark.type = 'lowpass'; dark.frequency.value = 900 + Math.min(1, vol / (0.3 * this.zVol)) * 2600; dark.connect(out0); const out = dark; // far away = darker
      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(vol, t + rand(0.25, 0.6));
      if (Math.random() < 0.5) { const k = t + dur * rand(0.3, 0.5); env.gain.setValueAtTime(vol, k); env.gain.exponentialRampToValueAtTime(vol * 0.15, k + 0.04); env.gain.exponentialRampToValueAtTime(vol, k + 0.12); } // a catch in the throat
      env.gain.setValueAtTime(vol, t + dur * 0.6); env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const fry = c.createGain(); fry.gain.value = 0.5; // vocal fry: the voice breaks into slow creaking pulses
      const fl = c.createOscillator(); fl.type = 'square'; fl.frequency.setValueAtTime(rand(22, 34), t); fl.frequency.linearRampToValueAtTime(rand(11, 18), t + dur); const fg = c.createGain(); fg.gain.value = 0.5; fl.connect(fg); fg.connect(fry.gain); fl.start(t); fl.stop(t + dur + 0.1);
      fry.connect(env);
      const gurgle = c.createGain(); gurgle.gain.value = 0.65;
      const gl = c.createOscillator(); gl.frequency.value = rand(13, 26); const gd = c.createGain(); gd.gain.value = 0.35; gl.connect(gd); gd.connect(gurgle.gain);
      gurgle.connect(fry); env.connect(out);
      const f0 = rand(52, 84) * pitch, crack = Math.random() < 0.4 ? t + dur * rand(0.3, 0.6) : 0;
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 6; f1.frequency.setValueAtTime(rand(380, 460), t); f1.frequency.linearRampToValueAtTime(rand(520, 600), t + dur * 0.7); // "ohh" sliding to "uhh"
      const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 8; f2.frequency.setValueAtTime(rand(760, 860), t); f2.frequency.linearRampToValueAtTime(rand(880, 980), t + dur * 0.7);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
      const sh = this.distort(8);
      for (const det of [0, rand(9, 18)]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = det;
        o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * rand(0.72, 0.88), t + dur);
        if (crack) { o.frequency.setValueAtTime(f0 * 1.45, crack); o.frequency.linearRampToValueAtTime(f0 * 0.8, crack + 0.3); }
        const wob = c.createOscillator(); wob.frequency.value = rand(3.5, 6.5); const wg = c.createGain(); wg.gain.value = f0 * 0.05; wob.connect(wg); wg.connect(o.frequency);
        o.connect(sh); o.start(t); wob.start(t); o.stop(t + dur + 0.1); wob.stop(t + dur + 0.1);
      }
      sh.connect(f1); sh.connect(f2); sh.connect(lp); f1.connect(gurgle); f2.connect(gurgle); lp.connect(gurgle);
      gl.start(t); gl.stop(t + dur + 0.1);
      this.noise(dur * 0.85, vol * 0.3, 1900, 'bandpass', 0.05, out, 2.5); // throat rasp
      this.noise(0.5, vol * 0.25, 1200, 'bandpass', 0, out, 3, 2600); // wet inhale before it
    },
    whisper(vol = 0.2, pan = 0) { // something breathing words right next to you
      vol *= this.zVol; if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const c = this.ctx, t = c.currentTime, out = this.bus(pan, 0.5), dur = rand(0.9, 1.6);
      const s = c.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = rand(0.9, 1.1);
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5; f1.frequency.setValueAtTime(rand(1100, 1500), t); f1.frequency.linearRampToValueAtTime(rand(2000, 2600), t + dur * 0.5); f1.frequency.linearRampToValueAtTime(rand(900, 1300), t + dur);
      const f2 = c.createBiquadFilter(); f2.type = 'highpass'; f2.frequency.value = 3800;
      const syl = c.createGain(); syl.gain.value = 0.5; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = rand(4, 6.5); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(syl.gain);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.9, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f1); s.connect(f2); f1.connect(syl); f2.connect(syl); syl.connect(g); g.connect(out);
      s.start(t, rand(0, 1)); s.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
    },
    clicks(vol = 0.2, pan = 0) { // bony clicking from a throat that is not working any more
      vol *= this.zVol; if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const out = this.bus(pan, 0.3); let d = 0;
      for (let i = 0, n = 4 + (Math.random() * 6 | 0); i < n; i++) { d += rand(0.04, 0.13); this.noise(0.012, vol * rand(0.5, 1), rand(1700, 3200), 'bandpass', d, out, 9); this.tone(rand(180, 260), 0.02, 'sine', vol * 0.25, null, d, out); }
    },
    breathe(vol = 0.2, pan = 0) { // wet, rattling inhale when one is close
      vol *= this.zVol;
      if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const out = this.bus(pan, 0.15);
      this.noise(0.8, vol, 800, 'bandpass', 0, out, 3, 2100);
      this.noise(0.6, vol * 0.5, 300, 'lowpass', 0.15, out, 1);
      for (let i = 0; i < 5; i++) this.noise(0.03, vol * 0.4, rand(600, 1200), 'bandpass', 0.1 + i * 0.09, out, 6); // rattle
    },
    screech(vol = 0.3, pan = 0) { // the lunge: a distorted shriek that climbs and breaks
      vol *= this.zVol;
      if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const c = this.ctx, t = c.currentTime, out = this.bus(pan, 0.35), sh = this.distort(60);
      const env = c.createGain(); env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.04); env.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.2;
      sh.connect(bp); bp.connect(env); env.connect(out);
      for (const f of [rand(420, 520), rand(620, 760), rand(980, 1150)]) {
        const o = c.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.22); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.6);
        o.connect(sh); o.start(t); o.stop(t + 0.65);
      }
      this.noise(0.45, vol * 0.45, 2600, 'bandpass', 0, out, 2);
    },
    shriek(vol = 0.3, pan = 0) { // runners announce themselves
      vol *= this.zVol;
      if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const out = this.bus(pan, 0.4);
      this.tone(rand(900, 1100), 0.9, 'sawtooth', vol * 0.12, rand(1700, 2000), 0, out);
      this.tone(rand(1300, 1500), 0.8, 'sawtooth', vol * 0.08, rand(2300, 2600), 0.05, out);
      this.noise(0.8, vol * 0.4, 3000, 'bandpass', 0, out, 2, 1400);
    },
    scream() { if (!this.ctx || !this.zOn()) return; const out = this.bus({ x: rand(-40, 40), y: 2, z: rand(-40, 40) }, 0.8); this.tone(rand(700, 900), 1.4, 'sawtooth', 0.025, 380, 0, out); this.noise(1.2, 0.05, 1800, 'bandpass', 0, out, 3); },
    bell() { if (!this.ctx) return; const out = this.bus(0, 0.6); [110, 221, 331.5, 452, 587].forEach((f, i) => this.tone(f, 4 - i * 0.5, 'sine', 0.22 / (i + 1), null, 0, out)); this.tone(55, 2.5, 'sine', 0.5, 35, 0, out); this.noise(1.5, 0.2, 200, 'lowpass', 0, out); },
    waveEnd() { if (!this.ctx) return; const out = this.bus(0, 0.6); [98, 147, 196].forEach((f, i) => this.tone(f, 3, 'sine', 0.12, null, i * 0.25, out)); },
    pickup() { this.noise(0.04, 0.3, 2600, 'bandpass', 0, 0, 4); this.noise(0.05, 0.35, 1800, 'bandpass', 0.09, 0, 4); this.tone(300, 0.06, 'sine', 0.15, 200, 0.09); },
    ammo() { this.noise(0.08, 0.3, 1500, 'bandpass', 0, 0, 2); this.tone(500, 0.1, 'square', 0.04, null, 0.05); },
    power() { [220, 277, 330, 440].forEach((f, i) => this.tone(f, 0.5, 'sawtooth', 0.05, null, i * 0.07)); this.tone(55, 1, 'sine', 0.4, 30); },
    heartbeat(v = 0.4) { this.tone(60, 0.14, 'sine', v); this.tone(52, 0.16, 'sine', v * 0.75, null, 0.18); },
    teamDown() { // a teammate went down: two falling notes over a low thud
      if (!this.ctx) return;
      this.tone(740, 0.16, 'triangle', 0.05, 690); this.tone(494, 0.42, 'triangle', 0.055, 466, 0.17);
      this.tone(92, 0.5, 'sine', 0.16, 60, 0.17); this.noise(0.3, 0.05, 900, 'bandpass', 0.17, 0, 1.5, 300);
    },
    step(v = 0.08) { this.noise(0.06, v, 300, 'lowpass', 0, 0, 1, 120); this.noise(0.02, v * 0.3, 2000, 'bandpass', 0, 0, 2); },

    // ---------------- menu ----------------
    uiHover() { if (!this.ctx) return; this.tone(rand(205, 225), 0.07, 'sine', 0.05, 150); this.noise(0.015, 0.03, 3400, 'bandpass', 0, 0, 3); },
    uiClick() { // a satisfying press: soft thump, crisp tick, a short warm pluck that rises slightly
      if (!this.ctx) return; const out = this.bus(0, 0.25), n = [523.3, 587.3, 659.3][(Math.random() * 3) | 0];
      this.tone(140, 0.12, 'sine', 0.32, 70, 0, out);
      this.noise(0.018, 0.16, 4200, 'bandpass', 0, out, 3);
      this.tine(n, this.ctx.currentTime + 0.01, 0.07, out, 0.35); this.tine(n * 1.5, this.ctx.currentTime + 0.05, 0.035, out, 0.3);
    },
    uiOpen() { // switching menu sections: a deep whoosh and a two-note chime
      if (!this.ctx) return; const out = this.bus(0, 0.35), t = this.ctx.currentTime;
      this.noise(0.28, 0.1, 300, 'bandpass', 0, out, 1.2, 1400); this.tone(90, 0.25, 'sine', 0.22, 60, 0, out);
      this.tine(392, t + 0.02, 0.06, out, 0.5); this.tine(587.3, t + 0.09, 0.05, out, 0.6);
    },
    click() { this.uiClick(); },
    deny() { this.tone(130, 0.22, 'square', 0.07); this.tone(98, 0.25, 'square', 0.05, null, 0.08); },
    coin() { this.noise(0.04, 0.2, 4000, 'bandpass', 0, 0, 5); this.noise(0.04, 0.2, 5000, 'bandpass', 0.06, 0, 5); },
    tink() { this.tone(rand(3200, 4600), 0.05, 'triangle', 0.025); },
    // ---- mini-boss sounds ----
    bossRoar(v = 1, pan = 0) { if (!this.ctx || !this.zOn()) return; v *= 0.75; const out = this.bus(pan, 0.5); this.groan(0.55 * v, out, 0.45); this.tone(62, 1.6, 'sawtooth', 0.2 * v, 38, 0, out); this.noise(1.3, 0.3 * v, 260, 'lowpass', 0, out); this.tone(48, 2.2, 'sine', 0.45 * v, 30, 0.1, out); },
    charge(v = 1, pan = 0) { if (!this.ctx) return; const out = this.bus(pan, 0.3); this.noise(0.9, 0.35 * v, 600, 'bandpass', 0, out, 0.8, 1400); this.tone(90, 0.8, 'sawtooth', 0.12 * v, 160, 0, out); },
    slam(v = 1, pan = 0) { if (!this.ctx) return; const out = this.bus(pan, 0.4); this.tone(70, 0.5, 'sine', 0.7 * v, 30, 0, out); this.noise(0.5, 0.6 * v, 300, 'lowpass', 0, out); this.noise(0.15, 0.3 * v, 2000, 'bandpass', 0, out, 2); },
    bossScream(v = 1, pan = 0) {
      if (!this.ctx) return;
      v *= 0.75;
      const out = this.bus(pan, 0.6);
      if (this.zOn()) { // the scream itself (Zombie sounds setting); the ringing in your ears always stays
        [620, 870, 1310].forEach((f, i) => this.tone(f, 1.6, 'sawtooth', 0.06 * v, f * 1.6, i * 0.04, out));
        this.noise(1.5, 0.45 * v, 2600, 'bandpass', 0, out, 1.5);
      }
      this.tone(3800, 1.4, 'sine', 0.03 * v, 3500, 0.1, 0); // tinnitus ring
    },
    explode(v = 1, pan = 0) { if (!this.ctx) return; const out = this.bus(pan, 0.6); this.noise(1.2, 0.95 * v, 500, 'lowpass', 0, out); this.tone(55, 1.2, 'sine', 0.8 * v, 25, 0, out); this.splat(0.9 * v, out); this.boneCrack(0.6 * v, out); this.noise(0.6, 0.4 * v, 1200, 'bandpass', 0.05, out, 1); },

    loadingSting(dur = 5) { // the loading screen: a drone that rises, a heartbeat that speeds up, whispers in the dark
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, out = this.bus(0, 0.6);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4; lp.frequency.setValueAtTime(140, t); lp.frequency.exponentialRampToValueAtTime(900, t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 1.2); g.gain.setValueAtTime(0.07, t + dur - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.3);
      lp.connect(g); g.connect(out);
      for (const [f, det] of [[41.2, 0], [41.2, 14], [58.3, -9], [61.7, 6]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.06, t + dur); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 0.4); }
      let beat = 0.25; for (let i = 0, gap = 0.95; beat < dur - 0.3; i++) { this.tone(58, 0.14, 'sine', 0.32, 40, beat, out); this.tone(50, 0.16, 'sine', 0.24, 36, beat + 0.17, out); beat += gap; gap = Math.max(0.42, gap * 0.86); }
      for (let i = 0; i < 3; i++) setTimeout(() => this.whisper(0.6, { x: rand(-3, 3), y: 1.6, z: rand(-3, 3) }), rand(600, dur * 1000 - 800));
      this.noise(1.6, 0.12, 400, 'bandpass', dur - 1.6, out, 0.8, 4000); // swelling rush into the world
    },
    stinger() { // the title hit: a deep boom, a metal scrape and a dissonant swell
      if (!this.ctx) return; const out = this.bus(0, 0.7);
      this.tone(52, 2.6, 'sine', 0.85, 28, 0, out); this.noise(1.8, 0.5, 420, 'lowpass', 0, out, 0.7, 70);
      this.noise(1.3, 0.16, 2600, 'bandpass', 0.05, out, 7, 700);
      [110, 116.5, 164.8, 233].forEach((f, i) => this.tone(f, 3, 'sawtooth', 0.045, f * 0.96, 0.04 + i * 0.03, out));
      this.tone(1760, 2.4, 'sine', 0.018, 1690, 0.1, out);
    },
    // ---- mystery box ----
    tine(f, t, v, out, dur = 0.9) { // one plucked music-box tine: fundamental + bright partials, slightly out of tune
      const c = this.ctx, d = rand(-14, 14);
      for (const [mul, a] of [[1, 1], [2, 0.32], [3.02, 0.12], [5.4, 0.05]]) {
        const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * mul; o.detune.value = d;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * a, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / mul ** 0.3);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
      }
    },
    boxOpen(pan = 0) { // creaking hinge, heavy latch, a cold shimmer
      if (!this.ctx) return; const out = this.bus(pan, 0.4);
      this.noise(0.55, 0.22, 340, 'bandpass', 0, out, 9, 900); this.noise(0.4, 0.12, 1400, 'bandpass', 0.08, out, 12, 700);
      this.tone(70, 0.3, 'sine', 0.35, 40, 0, out); this.noise(0.03, 0.3, 2200, 'bandpass', 0, out, 4);
      this.noise(1.2, 0.08, 4000, 'highpass', 0.15, out, 0.7, 9000);
      [880, 1320, 1760].forEach((f, i) => this.tone(f, 1.2, 'sine', 0.025, f * 1.01, 0.2 + i * 0.07, out));
    },
    musicBox(pan = 0) { // an original, slightly warped lullaby in A minor that slows down at the end
      if (!this.ctx) return; const c = this.ctx, out = this.bus(pan, 0.55), t0 = c.currentTime + 0.05;
      const N = { A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784, A5: 880, B5: 987.8, C6: 1046.5, E6: 1318.5, Gs5: 830.6 };
      const tune = ['E5', 'A5', 'C6', 'B5', 'A5', 'E5', 'F5', 'E5', 'D5', 'C5', 'E5', 'A4', 'B4', 'C5', 'Gs5', 'A5'];
      let t = t0;
      tune.forEach((n, i) => { this.tine(N[n], t, 0.11, out); if (i % 4 === 0) this.tine(N[n] / 2, t, 0.05, out, 1.4); t += 0.2 + Math.max(0, i - 11) * 0.05; });
      const drone = c.createOscillator(), dg = c.createGain(); drone.type = 'triangle'; drone.frequency.value = 55; // a low drone under it
      dg.gain.setValueAtTime(0.0001, t0); dg.gain.exponentialRampToValueAtTime(0.06, t0 + 0.6); dg.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      drone.connect(dg); dg.connect(out); drone.start(t0); drone.stop(t + 0.7);
    },
    boxTick(pan = 0) { if (!this.ctx) return; this.noise(0.012, 0.05, 3600, 'bandpass', 0, this.bus(pan, 0.1), 5); },
    boxReveal(pan = 0) { // the weapon lands: a bright chord and a rush of air
      if (!this.ctx) return; const out = this.bus(pan, 0.5), t = this.ctx.currentTime;
      [880, 1108.7, 1318.5, 1760].forEach((f, i) => this.tine(f, t + i * 0.03, 0.09, out, 1.6));
      this.noise(0.6, 0.18, 1800, 'bandpass', 0, out, 0.8, 5000); this.tone(110, 0.5, 'sine', 0.3, 55, 0, out);
    },
    dollLaugh(pan = 0) { // a child's giggle from something that is not a child
      if (!this.ctx) return; const c = this.ctx, out = this.bus(pan, 0.7), sh = this.distort(4);
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 900; f1.Q.value = 3;
      const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1700; f2.Q.value = 4;
      sh.connect(f1); sh.connect(f2); f1.connect(out); f2.connect(out);
      for (let i = 0; i < 7; i++) {
        const t = c.currentTime + 0.05 + i * 0.14, o = c.createOscillator(), g = c.createGain(), p = 560 - i * 28;
        o.type = 'sawtooth'; o.frequency.setValueAtTime(p * 1.15, t); o.frequency.exponentialRampToValueAtTime(p * 0.8, t + 0.11);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        o.connect(g); g.connect(sh); o.start(t); o.stop(t + 0.14);
        this.noise(0.06, 0.05, 3000, 'bandpass', 0.05 + i * 0.14, out, 2);
      }
      this.tone(98, 1.6, 'sawtooth', 0.04, 92, 1.1, out); // and a low hum after
    },
    boxGone(pan = 0) { if (!this.ctx) return; const out = this.bus(pan, 0.7); this.noise(1.4, 0.35, 300, 'bandpass', 0, out, 0.7, 2400); this.tone(55, 2, 'sine', 0.5, 28, 0.2, out); this.noise(2.2, 0.3, 200, 'lowpass', 0.3, out); },
    boxAppear(pan = 0) { if (!this.ctx) return; const out = this.bus(pan, 0.6); this.noise(0.08, 0.5, 2500, 'highpass', 0, out); this.noise(1.6, 0.4, 260, 'lowpass', 0.05, out); this.tone(48, 1.4, 'sine', 0.5, 30, 0, out); },
    // ---- abilities and the new bosses ----
    pulse() { // Shockwave: a deep blast and a crackling rush
      if (!this.ctx) return; const out = this.bus(0, 0.5);
      this.tone(80, 0.7, 'sine', 0.8, 28, 0, out); this.noise(0.8, 0.55, 600, 'lowpass', 0, out, 0.7, 120);
      this.noise(0.5, 0.25, 900, 'bandpass', 0, out, 0.8, 5200);
      for (let i = 0; i < 6; i++) this.noise(0.02, 0.12, rand(3000, 6000), 'bandpass', 0.03 + i * 0.05, out, 6);
    },
    vanish(v = 1, pan = 0) { if (!this.ctx) return; v *= 0.8; const out = this.bus(pan, 0.8); this.noise(0.9, 0.3 * v, 1800, 'bandpass', 0, out, 2, 300); this.tone(220, 0.8, 'sine', 0.08 * v, 110, 0, out); },
    appear(v = 1, pan = 0) { // the bride is suddenly right there
      if (!this.ctx) return; v *= 0.8; const out = this.bus(pan, 0.6), sh = this.distort(40), c = this.ctx, t = c.currentTime;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12 * v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.4; sh.connect(bp); bp.connect(g); g.connect(out);
      for (const f of [880, 1250, 1720]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.35, t + 0.25); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.9); o.connect(sh); o.start(t); o.stop(t + 0.95); }
      this.tone(46, 1.2, 'sine', 0.55 * v, 30, 0, out); this.noise(0.4, 0.2 * v, 4200, 'highpass', 0, out);
    },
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
