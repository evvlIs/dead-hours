// DEAD HOURS — procedural textures, human/zombie bodies, headgear (the sound engine lives in js/audio.js)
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
    const id = x.getImageData(0, 0, x.canvas.width, x.canvas.height), d = id.data; // the whole canvas, even when it is drawn scaled up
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
  SS.fabricTex = function (color, pat, gore = 0, wear = 0) {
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
        // ---- more outfits (the front of a torso or a skirt is at the left/right edges, the collar at the top) ----
        case 'hoodie': // a heavy hoodie: the hood folded down on the shoulders, drawstrings, a kangaroo pocket, a ribbed hem
          x.fillStyle = 'rgba(0,0,0,0.38)'; x.fillRect(0, 0, s, 9); x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(0, 9, s, 2);
          for (const cx of [5, s - 5]) { x.strokeStyle = '#c8c4bc'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx, 8); x.lineTo(cx + rand(-1.5, 1.5), 32); x.stroke(); x.fillStyle = '#8a8680'; x.fillRect(cx - 1.5, 31, 3, 4); }
          x.fillStyle = 'rgba(0,0,0,0.26)'; x.beginPath(); x.moveTo(-1, s * 0.6); x.lineTo(15, s * 0.6); x.lineTo(21, s * 0.86); x.lineTo(-1, s * 0.86); x.fill();
          x.beginPath(); x.moveTo(s + 1, s * 0.6); x.lineTo(s - 15, s * 0.6); x.lineTo(s - 21, s * 0.86); x.lineTo(s + 1, s * 0.86); x.fill();
          for (let i = 0; i < s; i += 3) { x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(i, s - 9, 1, 9); x.fillRect(i, 0, 1, 3); }
          break;
        case 'guard': // a night watchman shirt: epaulettes, a silver badge, two flap pockets, a dark tie
          x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(s * 0.2, 0, 15, 6); x.fillRect(s * 0.7, 0, 15, 6);
          x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 2; x.strokeRect(s * 0.06, s * 0.24, 18, 16); x.strokeRect(s * 0.8, s * 0.24, 18, 16);
          x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(s * 0.06, s * 0.24, 18, 5); x.fillRect(s * 0.8, s * 0.24, 18, 5);
          x.fillStyle = '#c8ccd0'; x.beginPath(); x.moveTo(s * 0.86, s * 0.12); x.lineTo(s * 0.86 + 9, s * 0.12); x.lineTo(s * 0.86 + 9, s * 0.12 + 7); x.lineTo(s * 0.86 + 4.5, s * 0.12 + 12); x.lineTo(s * 0.86, s * 0.12 + 7); x.fill();
          x.fillStyle = '#14161a'; for (const cx of [0, s]) { x.beginPath(); x.moveTo(cx - 4, 3); x.lineTo(cx + 4, 3); x.lineTo(cx + 3.5, s * 0.58); x.lineTo(cx, s * 0.63); x.lineTo(cx - 3.5, s * 0.58); x.fill(); }
          x.fillStyle = '#d8d0b8'; x.fillRect(s * 0.62, s * 0.1, 15, 5);
          break;
        case 'track': // a nylon tracksuit: a sheen, two white stripes down the sides, a zip
          for (let y = 0; y < s; y += 6) { x.fillStyle = `rgba(255,255,255,${0.035 + 0.035 * Math.sin(y * 0.4)})`; x.fillRect(0, y, s, 3); }
          x.fillStyle = '#e4e4e0'; for (const cx of [s * 0.25, s * 0.75]) { x.fillRect(cx - 6, 0, 3.5, s); x.fillRect(cx + 2.5, 0, 3.5, s); }
          x.fillStyle = '#b8bcc0'; x.fillRect(0, 0, 1.5, s); x.fillRect(s - 1.5, 0, 1.5, s);
          break;
        case 'raincoat': // an oilskin raincoat: the shine running down, a storm flap, toggles, a yoke seam
          for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(255,255,255,${rand(0.05, 0.13)})`; x.fillRect(rand(0, s), 0, rand(2, 6), s); }
          x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, 0, 8, s); x.fillRect(s - 8, 0, 8, s);
          x.fillStyle = '#3a2a1a'; for (let y = 20; y < s - 10; y += 22) { x.fillRect(2, y, 6, 3); x.fillRect(s - 8, y, 6, 3); }
          x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, s * 0.18); x.lineTo(s, s * 0.18); x.stroke();
          break;
        case 'suit': // an undertaker suit: a white shirt in the V, a thin black tie, lapels, a pocket square
          x.fillStyle = '#e6e4de'; for (const [cx, d] of [[0, 1], [s, -1]]) { x.beginPath(); x.moveTo(cx - d, 0); x.lineTo(cx + d * 10, 0); x.lineTo(cx + d * 3, s * 0.46); x.lineTo(cx - d, s * 0.46); x.fill(); }
          x.fillStyle = '#060608'; x.fillRect(0, 2, 2.5, s * 0.52); x.fillRect(s - 2.5, 2, 2.5, s * 0.52);
          x.fillStyle = 'rgba(255,255,255,0.07)'; for (const [cx, d] of [[0, 1], [s, -1]]) { x.beginPath(); x.moveTo(cx + d * 10, 0); x.lineTo(cx + d * 17, 0); x.lineTo(cx + d * 5, s * 0.47); x.lineTo(cx + d * 3, s * 0.46); x.fill(); }
          x.fillStyle = '#d8d4cc'; x.fillRect(s * 0.8, s * 0.24, 8, 3); x.fillStyle = '#26262a'; for (const cx of [5, s - 5]) { x.beginPath(); x.arc(cx, s * 0.62, 1.8, 0, 7); x.fill(); }
          break;
        case 'peacoat': // a double-breasted wool coat: the felt, wide lapels, two rows of dark buttons
          for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.08)`; x.fillRect(rand(0, s), rand(0, s), 1, 1); }
          x.fillStyle = 'rgba(0,0,0,0.3)'; for (const [cx, d] of [[0, 1], [s, -1]]) { x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx + d * 20, 0); x.lineTo(cx + d * 6, s * 0.34); x.lineTo(cx, s * 0.3); x.fill(); }
          x.fillStyle = '#0e0c10'; for (let y = s * 0.34; y < s * 0.7; y += 13) for (const bx of [6, 15, s - 6, s - 15]) { x.beginPath(); x.arc(bx, y, 2.4, 0, 7); x.fill(); }
          break;
        case 'windbreaker': // a running jacket: a lighter yoke, a reflective band, a zip
          x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, 0, s, s * 0.24);
          x.fillStyle = '#cfd4c4'; x.fillRect(0, s * 0.42, s, 4); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(0, s * 0.42, s, 1);
          x.fillStyle = '#9aa0a4'; x.fillRect(0, 0, 1.5, s); x.fillRect(s - 1.5, 0, 1.5, s);
          break;
        case 'leggings': // running tights: a sheen and a seam down the side
          for (let y = 0; y < s; y += 5) { x.fillStyle = `rgba(255,255,255,${0.03 + 0.03 * Math.sin(y * 0.5)})`; x.fillRect(0, y, s, 2); }
          x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(s * 0.25, 0, 1, s); x.fillRect(s * 0.75, 0, 1, s);
          break;
        case 'diner': // a waitress dress: a white collar and cuffs, buttons, a name tag
          x.fillStyle = '#f2eee6'; for (const [cx, d] of [[0, 1], [s, -1]]) { x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx + d * 18, 0); x.lineTo(cx + d * 14, 10); x.lineTo(cx, 14); x.fill(); }
          x.fillRect(0, s * 0.92, s, s * 0.08);
          for (let y = 20; y < s; y += 14) { x.beginPath(); x.arc(3, y, 1.8, 0, 7); x.fill(); x.beginPath(); x.arc(s - 3, y, 1.8, 0, 7); x.fill(); }
          x.fillStyle = '#f0e6cc'; x.fillRect(s * 0.82, s * 0.26, 14, 6); x.fillStyle = '#8a1a1a'; x.fillRect(s * 0.82 + 2, s * 0.26 + 2.2, 10, 1.5);
          break;
        case 'waistapron': // over the skirt: a white apron at the front with a frilled hem
          x.fillStyle = '#f2eee6'; x.fillRect(0, 0, s * 0.2, s * 0.86); x.fillRect(s * 0.8, 0, s * 0.2, s * 0.86);
          for (let i = -s * 0.2; i < s * 0.2; i += 6) { x.beginPath(); x.arc((i + s) % s, s * 0.86, 3.5, 0, Math.PI); x.fill(); }
          x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(s * 0.2, 0, 1, s * 0.86); x.fillRect(s * 0.8 - 1, 0, 1, s * 0.86);
          gore = Math.max(gore, 0.4);
          break;
        case 'mourning': // a high-necked mourning dress: black crepe, a lace collar, jet buttons down the front
          for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(rand(0, s), rand(0, s), rand(1, 3), 1); }
          x.fillStyle = 'rgba(200,190,210,0.45)'; for (let i = 0; i < s; i += 5) { x.beginPath(); x.arc(i + 2.5, 2.5, 2.5, 0, 7); x.fill(); }
          x.fillStyle = '#2a2a30'; for (let y = 10; y < s * 0.8; y += 7) { x.beginPath(); x.arc(2, y, 1.4, 0, 7); x.fill(); x.beginPath(); x.arc(s - 2, y, 1.4, 0, 7); x.fill(); }
          break;
        case 'maid': // a cafe maid dress: a white apron bib with frills, a round collar, a bow at the neck
          x.fillStyle = '#f6f2ee'; x.fillRect(0, s * 0.16, 14, s * 0.84); x.fillRect(s - 14, s * 0.16, 14, s * 0.84);
          for (let y = s * 0.16; y < s; y += 6) { x.beginPath(); x.arc(14, y, 3, -Math.PI / 2, Math.PI / 2); x.fill(); x.beginPath(); x.arc(s - 14, y, 3, Math.PI / 2, Math.PI * 1.5); x.fill(); }
          x.beginPath(); x.ellipse(0, 4, 16, 9, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(s, 4, 16, 9, 0, 0, 7); x.fill();
          x.fillStyle = '#b01c3a'; for (const cx of [0, s]) { x.beginPath(); x.ellipse(cx, 14, 8, 4.5, 0, 0, 7); x.fill(); }
          break;
        case 'maidskirt': // black with the apron front panel and a frilled white petticoat hem
          x.fillStyle = '#f6f2ee'; x.fillRect(0, 0, s * 0.16, s * 0.8); x.fillRect(s * 0.84, 0, s * 0.16, s * 0.8);
          for (let i = 0; i < s; i += 6) { x.beginPath(); x.arc(i + 3, s - 3, 3.5, Math.PI, 0); x.fill(); }
          x.fillRect(0, s - 4, s, 4);
          break;
        case 'neon': // a courier in techwear: straps, neon lines along the seams, a glowing chest logo
          x.strokeStyle = '#20e0f0'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, s * 0.3); x.lineTo(s * 0.3, s * 0.36); x.lineTo(s * 0.7, s * 0.36); x.lineTo(s, s * 0.3); x.stroke();
          x.beginPath(); x.moveTo(s * 0.25, 0); x.lineTo(s * 0.25, s); x.moveTo(s * 0.75, 0); x.lineTo(s * 0.75, s); x.stroke();
          x.fillStyle = '#2a2c32'; x.fillRect(0, s * 0.52, s, 7); x.fillStyle = '#8a8c90'; x.fillRect(s * 0.06, s * 0.52, 6, 7);
          x.fillStyle = '#ff3aa0'; x.beginPath(); x.moveTo(s * 0.84, s * 0.16); x.lineTo(s * 0.84 + 10, s * 0.16 + 5); x.lineTo(s * 0.84, s * 0.16 + 10); x.fill();
          break;
        case 'magical': // a starlit witch dress: gold trim, a big bow, a star brooch at the chest
          x.fillStyle = '#e8c050'; x.fillRect(0, 0, s, 3); x.fillRect(0, s - 4, s, 4);
          x.fillStyle = '#f0d8ff'; for (const cx of [0, s]) { x.beginPath(); x.ellipse(cx, 18, 13, 7, 0, 0, 7); x.fill(); }
          x.fillStyle = '#ffd860'; x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 3 : 7.5; x.lineTo(s * 0.86 + Math.cos(a) * r, s * 0.3 + Math.sin(a) * r); } x.fill();
          break;
        case 'stars': // a night-sky skirt: stars, a gold hem
          x.fillStyle = 'rgba(255,250,220,0.9)'; for (let i = 0; i < 22; i++) { const sx = rand(4, s - 4), sy = rand(4, s - 10), r = rand(1.2, 2.8); x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, rr = k % 2 ? r * 0.4 : r; x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.fill(); }
          x.fillStyle = '#e8c050'; x.fillRect(0, s - 5, s, 5);
          break;
        case 'plague': // a waxed leather longcoat: the shine, a belt, a strap across the chest, brass buckles
          for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(255,255,255,${rand(0.03, 0.09)})`; x.lineWidth = rand(1, 3); x.beginPath(); const y = rand(0, s); x.moveTo(0, y); x.bezierCurveTo(s / 3, y + rand(-9, 9), s / 2, y + rand(-9, 9), s, y + rand(-5, 5)); x.stroke(); }
          x.fillStyle = '#0c0a08'; x.fillRect(0, s * 0.62, s, 7); x.save(); x.translate(s / 2, s * 0.3); x.rotate(0.5); x.fillRect(-s, -3, s * 2, 6); x.restore();
          x.fillStyle = '#a08040'; x.fillRect(3, s * 0.62 + 1, 6, 5); x.fillRect(s - 9, s * 0.62 + 1, 6, 5);
          break;
        case 'patched': // scarecrow clothes: mismatched patches sewn on with big stitches, straw poking out
          for (let i = 0; i < 7; i++) {
            const px = rand(0, s - 22), py = rand(0, s - 22), w = rand(12, 22), h = rand(10, 20);
            x.fillStyle = ['#6a5a3a', '#3a4a5a', '#5a2a1a', '#7a6a4a', '#3a3a2a'][i % 5]; x.fillRect(px, py, w, h);
            x.strokeStyle = '#1a140c'; x.lineWidth = 1; x.setLineDash([2, 2]); x.strokeRect(px + 1, py + 1, w - 2, h - 2); x.setLineDash([]);
          }
          x.strokeStyle = '#d8b858'; x.lineWidth = 1.2; for (let i = 0; i < 16; i++) { const px = rand(0, s), py = rand(s * 0.85, s); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(-4, 4), py + rand(4, 9)); x.stroke(); }
          grime(x, s, s, 6, '40,30,15', 0.35);
          break;
        case 'victorian': // a doll dress, victorian: a lace collar, puffed shoulders, a ribbon, pearl buttons
          x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(s * 0.15, 0, s * 0.2, s * 0.2); x.fillRect(s * 0.65, 0, s * 0.2, s * 0.2);
          x.fillStyle = '#f2ece2'; for (let i = 0; i < s; i += 6) { x.beginPath(); x.arc(i + 3, 4, 4, 0, 7); x.fill(); }
          x.fillStyle = '#e8d8a8'; for (const cx of [0, s]) { x.beginPath(); x.ellipse(cx, 16, 9, 5, 0, 0, 7); x.fill(); }
          x.fillStyle = '#f4f0e8'; for (let y = 24; y < s * 0.8; y += 9) { x.beginPath(); x.arc(2.5, y, 1.8, 0, 7); x.fill(); x.beginPath(); x.arc(s - 2.5, y, 1.8, 0, 7); x.fill(); }
          gore = Math.max(gore, 0.5);
          break;
        case 'burlap': // a coarse sack weave
          for (let i = 0; i < s; i += 3) { x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(i, 0, 1, s); x.fillRect(0, i, s, 1); }
          for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,240,200' : '20,12,4'},0.15)`; x.fillRect(rand(0, s), rand(0, s), rand(1, 4), 1); }
          grime(x, s, s, 6, '30,20,10', 0.3);
          break;
        case 'straw': // dry straw for a hat
          for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? '250,220,120' : '120,80,20'},0.5)`; x.lineWidth = rand(0.6, 1.6); const px = rand(0, s), py = rand(0, s), a = rand(-0.4, 0.4); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 14, py + Math.sin(a) * 14); x.stroke(); }
          break;
        // ---- the second wardrobe ----
        case 'turnout': // a firefighter's turnout coat: lime and silver bands round the chest and the hem, a storm flap with clasps, soot
          for (const y of [0.4, 0.84]) { x.fillStyle = '#b8d030'; x.fillRect(0, s * y, s, s * 0.075); x.fillStyle = '#d4d8d2'; x.fillRect(0, s * y + s * 0.024, s, s * 0.027); }
          x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 0, 6, s); x.fillRect(s - 6, 0, 6, s);
          x.fillStyle = '#9a9a94'; for (let y = 10; y < s; y += 22) { x.fillRect(1, y, 4, 7); x.fillRect(s - 5, y, 4, 7); }
          grime(x, s, s, 10, '14,12,10', 0.5);
          break;
        case 'chef': // a cook's double-breasted jacket: a band collar, two rows of knotted buttons, grease and worse
          x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(0, 0, s, 7);
          x.strokeStyle = 'rgba(0,0,0,0.14)'; x.lineWidth = 1; x.beginPath(); x.moveTo(s - 22, 7); x.lineTo(s - 22, s); x.stroke();
          x.fillStyle = '#c8c4b8'; for (let y = 16; y < s - 10; y += 15) for (const bx of [6, 17, s - 6, s - 17]) { x.beginPath(); x.arc(bx, y, 2.3, 0, 7); x.fill(); }
          grime(x, s, s, 6, '120,90,40', 0.22);
          break;
        case 'check': // a cook's trousers: small black and white checks
          x.fillStyle = 'rgba(10,10,10,0.55)'; for (let i = 0; i < s; i += 4) for (let j = (i / 4) % 2 * 4; j < s; j += 8) x.fillRect(i, j, 4, 4);
          break;
        case 'scrubs': // hospital scrubs: a V neck, a chest pocket with two pens, washed thin
          x.fillStyle = css(color, 0.55);
          x.beginPath(); x.moveTo(0, 0); x.lineTo(s * 0.1, 0); x.lineTo(0, s * 0.24); x.fill();
          x.beginPath(); x.moveTo(s, 0); x.lineTo(s * 0.9, 0); x.lineTo(s, s * 0.24); x.fill();
          x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1.5; x.strokeRect(s * 0.14, s * 0.32, 15, 13);
          x.fillStyle = '#1c2026'; x.fillRect(s * 0.16, s * 0.27, 2, 8); x.fillStyle = '#b02828'; x.fillRect(s * 0.19, s * 0.28, 2, 7);
          break;
        case 'cheer': // a cheer top: a white and gold chevron across the chest, a trimmed hem
          for (const [c, w] of [['#f2eee6', 10], ['#d8b04a', 3]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-2, s * 0.38); x.lineTo(s * 0.24, s * 0.06); x.moveTo(s + 2, s * 0.38); x.lineTo(s * 0.76, s * 0.06); x.stroke(); }
          x.fillStyle = '#f2eee6'; x.fillRect(0, s - 12, s, 4); x.fillStyle = '#d8b04a'; x.fillRect(0, s - 7, s, 2);
          break;
        case 'xmas': // a knitted holiday sweater: bands of white zigzags between green stripes, little snowflakes
          x.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < s; i += 4) for (let j = (i / 4) % 2 * 2; j < s; j += 4) x.fillRect(i, j, 2, 2);
          for (const y of [s * 0.3, s * 0.84]) {
            x.fillStyle = '#24502a'; x.fillRect(0, y - 10, s, 4); x.fillRect(0, y + 7, s, 4);
            x.strokeStyle = '#ece6da'; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i <= s; i += 8) x.lineTo(i, y + ((i / 8) % 2 ? 3.5 : -3.5)); x.stroke();
          }
          x.strokeStyle = '#ece6da'; x.lineWidth = 1.3;
          for (let i = 0; i < 7; i++) { const cx = 9 + i * 18, cy = s * 0.57 + (i % 2) * 9; x.beginPath(); for (let a = 0; a < 3; a++) { const r = (a * Math.PI) / 3; x.moveTo(cx - Math.cos(r) * 4.5, cy - Math.sin(r) * 4.5); x.lineTo(cx + Math.cos(r) * 4.5, cy + Math.sin(r) * 4.5); } x.stroke(); }
          break;
        case 'corset': // a goth top: a laced bodice, boning seams, a black choker band at the neck
          x.fillStyle = css(color, 1.9); for (const px of [s * 0.16, s * 0.33, s * 0.67, s * 0.84]) x.fillRect(px, s * 0.28, 1.5, s * 0.72);
          x.fillStyle = '#060506'; x.fillRect(0, 0, s, 6); x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, s * 0.28, 4, s); x.fillRect(s - 4, s * 0.28, 4, s);
          x.strokeStyle = '#a89ab8'; x.lineWidth = 1.2; x.beginPath();
          for (let y = s * 0.3; y < s - 8; y += 9) { x.moveTo(0, y + 4.5); x.lineTo(7, y); x.moveTo(0, y + 4.5); x.lineTo(7, y + 9); x.moveTo(s, y + 4.5); x.lineTo(s - 7, y); x.moveTo(s, y + 4.5); x.lineTo(s - 7, y + 9); }
          x.stroke();
          break;
        case 'bandages': // old linen strips wound round and round, yellowed, stained through
          for (let y = -8; y < s + 8; y += 6.5) { x.save(); x.translate(0, y); x.rotate(rand(-0.07, 0.07)); x.fillStyle = `rgba(${rand(120, 200) | 0},${rand(105, 170) | 0},${rand(70, 120) | 0},0.32)`; x.fillRect(-6, 0, s + 12, rand(5, 8)); x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(-6, 0, s + 12, 1); x.restore(); }
          grime(x, s, s, 12, '80,56,24', 0.35);
          for (let i = 0; i < 5; i++) blob(x, rand(0, s), rand(0, s), rand(4, 9), '70,30,10', 0.3);
          break;
        case 'fur': // short fur: a thousand little strokes
          for (let i = 0; i < 1100; i++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${rand(0.06, 0.2)})`; x.lineWidth = 1; const px = rand(0, s), py = rand(0, s); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(-2, 2), py + rand(3, 6)); x.stroke(); }
          break;
        case 'blazer': // a school blazer: lapels, the white shirt and a striped tie in the V, a gold crest on the chest, two buttons
          x.fillStyle = '#f2f0ea'; x.beginPath(); x.moveTo(0, 0); x.lineTo(s * 0.12, 0); x.lineTo(0, s * 0.44); x.fill(); x.beginPath(); x.moveTo(s, 0); x.lineTo(s * 0.88, 0); x.lineTo(s, s * 0.44); x.fill();
          x.fillStyle = '#9a1428'; x.beginPath(); x.moveTo(0, s * 0.05); x.lineTo(s * 0.035, s * 0.07); x.lineTo(s * 0.025, s * 0.38); x.lineTo(0, s * 0.42); x.fill(); x.beginPath(); x.moveTo(s, s * 0.05); x.lineTo(s * 0.965, s * 0.07); x.lineTo(s * 0.975, s * 0.38); x.lineTo(s, s * 0.42); x.fill();
          x.strokeStyle = '#e8c860'; x.lineWidth = 1.5; for (let y = s * 0.1; y < s * 0.4; y += 7) { x.beginPath(); x.moveTo(0, y); x.lineTo(s * 0.03, y - 3); x.moveTo(s, y); x.lineTo(s * 0.97, y - 3); x.stroke(); }
          x.strokeStyle = css(color, 0.5); x.lineWidth = 2; x.beginPath(); x.moveTo(s * 0.12, 0); x.lineTo(s * 0.02, s * 0.46); x.moveTo(s * 0.88, 0); x.lineTo(s * 0.98, s * 0.46); x.stroke();
          x.fillStyle = '#d8b040'; x.beginPath(); x.moveTo(s * 0.8 - 6, s * 0.3); x.lineTo(s * 0.8 + 6, s * 0.3); x.lineTo(s * 0.8 + 6, s * 0.36); x.lineTo(s * 0.8, s * 0.4); x.lineTo(s * 0.8 - 6, s * 0.36); x.fill();
          x.fillStyle = '#c8a040'; for (const y of [s * 0.58, s * 0.72]) { x.beginPath(); x.arc(s * 0.04, y, 2.2, 0, 7); x.arc(s * 0.96, y, 2.2, 0, 7); x.fill(); }
          break;
        case 'plugsuit': // a pilot's bodysuit: hard panels traced in dark seams, teal accent stripes, a glowing node at the chest
          x.strokeStyle = 'rgba(8,10,16,0.8)'; x.lineWidth = 2;
          x.beginPath(); x.moveTo(0, s * 0.32); x.quadraticCurveTo(s * 0.25, s * 0.4, s * 0.5, s * 0.32); x.quadraticCurveTo(s * 0.75, s * 0.4, s, s * 0.32); x.stroke();
          for (const px of [s * 0.25, s * 0.75]) { x.beginPath(); x.moveTo(px, s * 0.37); x.lineTo(px, s); x.stroke(); }
          x.fillStyle = '#18c8b0'; x.fillRect(0, s * 0.52, s, 5); x.fillRect(s * 0.22, s * 0.37, 3, s * 0.63); x.fillRect(s * 0.78 - 3, s * 0.37, 3, s * 0.63);
          x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, s * 0.06, s, 4);
          x.fillStyle = '#60f0ff'; for (const px of [5, s - 5]) { x.beginPath(); x.arc(px, s * 0.2, 4, 0, 7); x.fill(); }
          break;
        // ---- gothic ----
        case 'vampire': { // a black tailcoat: satin lapels, a crimson waistcoat at the front, a lace jabot, a ruby pin, silver buttons, a faint damask
          x.strokeStyle = 'rgba(120,20,30,0.14)'; x.lineWidth = 1;
          for (let i = 0; i < 14; i++) { const cx = rand(s * 0.22, s * 0.78), cy = rand(10, s - 10); x.beginPath(); x.ellipse(cx, cy, 5, 8, 0, 0, 7); x.moveTo(cx, cy - 8); x.lineTo(cx, cy + 8); x.stroke(); }
          x.fillStyle = '#4a0a12'; x.fillRect(0, 0, s * 0.09, s * 0.7); x.fillRect(s * 0.91, 0, s * 0.09, s * 0.7);
          x.fillStyle = 'rgba(255,255,255,0.1)'; for (const [cx, d] of [[0, 1], [s, -1]]) { x.beginPath(); x.moveTo(cx + d * s * 0.09, 0); x.lineTo(cx + d * s * 0.2, 0); x.lineTo(cx + d * s * 0.1, s * 0.5); x.lineTo(cx + d * s * 0.09, s * 0.5); x.fill(); }
          x.fillStyle = '#e6e0d4'; for (const [cx, d] of [[0, 1], [s, -1]]) { x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx + d * 9, 0); for (let y = 0; y <= s * 0.32; y += 4) x.lineTo(cx + d * (9 - y * 0.12 + (y % 8 ? 2 : 0)), y); x.lineTo(cx, s * 0.34); x.fill(); }
          x.strokeStyle = 'rgba(80,70,60,0.35)'; x.lineWidth = 1; for (let y = 6; y < s * 0.32; y += 6) { x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(4, y + 3, 8 - y * 0.1, y); x.moveTo(s, y); x.quadraticCurveTo(s - 4, y + 3, s - 8 + y * 0.1, y); x.stroke(); }
          x.fillStyle = '#9a0c18'; for (const cx of [0, s]) { x.beginPath(); x.arc(cx, 9, 4.5, 0, 7); x.fill(); } x.fillStyle = '#ff7080'; x.fillRect(0, 7, 1.5, 2); x.fillRect(s - 1.5, 7, 1.5, 2);
          x.fillStyle = '#8a8e96'; for (let y = s * 0.4; y < s * 0.7; y += 9) for (const bx of [5, s - 5]) { x.beginPath(); x.arc(bx, y, 0.9, 0, 7); x.fill(); }
          break;
        }
        case 'gravedigger': { // a long oilcloth coat gone grey with grave dirt: a rope for a belt, an iron key ring, mud caked toward the hem
          for (let i = 0; i < 20; i++) { x.fillStyle = `rgba(255,255,255,${rand(0.02, 0.06)})`; x.fillRect(rand(0, s), 0, rand(2, 5), s); }
          x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 0, 7, s); x.fillRect(s - 7, 0, 7, s);
          x.strokeStyle = '#6a5432'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= s; i += 4) x.lineTo(i, s * 0.62 + Math.sin(i * 0.3) * 1.2); x.stroke();
          x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1; for (let i = 0; i < s; i += 5) { x.beginPath(); x.moveTo(i, s * 0.62 - 2); x.lineTo(i + 3, s * 0.62 + 2); x.stroke(); }
          x.strokeStyle = '#5a5a58'; x.lineWidth = 1.5; x.beginPath(); x.arc(s * 0.3, s * 0.68, 5, 0, 7); x.stroke(); for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(s * 0.3 - 3 + k * 2, s * 0.7); x.lineTo(s * 0.3 - 5 + k * 3, s * 0.8); x.stroke(); }
          const d = x.createLinearGradient(0, s * 0.55, 0, s); d.addColorStop(0, 'rgba(40,30,18,0)'); d.addColorStop(1, 'rgba(40,30,18,0.7)'); x.fillStyle = d; x.fillRect(0, 0, s, s);
          grime(x, s, s, 14, '46,36,22', 0.5);
          break;
        }
        case 'headsman': // a headsman's leather jerkin: crossed straps with iron rivets, a heavy belt, old blood worked into the grain
          for (let i = 0; i < 30; i++) { x.strokeStyle = `rgba(255,255,255,${rand(0.02, 0.07)})`; x.lineWidth = rand(1, 3); const y = rand(0, s); x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(s / 3, y + rand(-9, 9), s / 2, y + rand(-9, 9), s, y + rand(-5, 5)); x.stroke(); }
          for (const ox of [0, s / 2, s]) for (const a of [0.6, -0.6]) {
            x.save(); x.translate(ox, s * 0.42); x.rotate(a); x.fillStyle = '#0c0806'; x.fillRect(-s * 0.6, -5, s * 1.2, 10);
            x.fillStyle = '#8a8a86'; for (let k = -6; k <= 6; k++) { x.beginPath(); x.arc(k * 9, 0, 1.5, 0, 7); x.fill(); } x.restore();
          }
          x.fillStyle = '#0c0806'; x.fillRect(0, s * 0.78, s, 9); x.fillStyle = '#6a6a66'; x.fillRect(0, s * 0.78, 6, 9); x.fillRect(s - 6, s * 0.78, 6, 9);
          for (let i = 0; i < 7; i++) blob(x, rand(0, s), rand(s * 0.2, s), rand(5, 12), '50,6,6', 0.55); // old blood, gone dark
          break;
        case 'widow': // a black lace wedding bodice: rose lace over net, a high lace collar, jet beads, a dead red rose at the breast
          x.strokeStyle = 'rgba(150,140,160,0.16)'; x.lineWidth = 1; for (let i = -s; i < s * 2; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + s * 0.3, s); x.moveTo(i, 0); x.lineTo(i - s * 0.3, s); x.stroke(); }
          x.strokeStyle = 'rgba(170,160,180,0.16)'; for (let i = 0; i < 24; i++) { const cx = rand(0, s), cy = rand(12, s); x.beginPath(); for (let a = 0; a < 12; a += 0.4) x.lineTo(cx + Math.cos(a) * a * 0.55, cy + Math.sin(a) * a * 0.55); x.stroke(); }
          x.fillStyle = '#141016'; x.fillRect(0, 0, s, 8); x.fillStyle = 'rgba(200,190,210,0.5)'; for (let i = 0; i < s; i += 5) { x.beginPath(); x.arc(i + 2.5, 9, 2.5, 0, Math.PI); x.fill(); }
          x.fillStyle = '#2e2a34'; for (let y = 14; y < s * 0.8; y += 6) { x.beginPath(); x.arc(2, y, 1.5, 0, 7); x.fill(); x.beginPath(); x.arc(s - 2, y, 1.5, 0, 7); x.fill(); }
          x.fillStyle = '#1a2a14'; x.beginPath(); x.ellipse(s * 0.86 - 6, s * 0.33, 5, 2.5, 0.6, 0, 7); x.fill();
          for (let k = 3; k >= 0; k--) { x.fillStyle = ['#3a0408', '#5a0810', '#740c16', '#8a1420'][k]; x.beginPath(); x.ellipse(s * 0.86, s * 0.3, 2 + k * 1.6, 1.8 + k * 1.4, k, 0, 7); x.fill(); }
          break;
        case 'widowskirt': // the long lace skirt: tiers of scalloped lace, spirals of lace roses, a torn hem dragging behind
          x.strokeStyle = 'rgba(170,160,180,0.22)'; x.lineWidth = 1; for (let i = 0; i < 16; i++) { const cx = rand(0, s), cy = rand(0, s * 0.85); x.beginPath(); for (let a = 0; a < 12; a += 0.4) x.lineTo(cx + Math.cos(a) * a * 0.55, cy + Math.sin(a) * a * 0.55); x.stroke(); }
          for (let t = 0; t < 4; t++) { const y = s * (0.18 + t * 0.22); x.fillStyle = 'rgba(180,170,190,0.2)'; for (let i = 0; i < s; i += 8) { x.beginPath(); x.arc(i + 4, y, 4, 0, Math.PI); x.fill(); } }
          x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < s; i += 7) { const h = rand(3, s * 0.16); x.beginPath(); x.moveTo(i, s); x.lineTo(i + 3.5, s - h); x.lineTo(i + 7, s); x.fill(); } x.globalCompositeOperation = 'source-over';
          break;
        case 'feathers': // a mantle of black feathers laid over each other like a crow's, a blue-green sheen on them, the quills showing
          for (let row = 14; row >= 0; row--) for (let i = 0; i < 13; i++) {
            const cx = i * (s / 12) + (row % 2) * 5 + rand(-2, 2), cy = row * (s / 13) + rand(-1, 1);
            x.fillStyle = `rgb(${10 + rand(0, 12) | 0},${10 + rand(0, 14) | 0},${14 + rand(0, 16) | 0})`; x.beginPath(); x.ellipse(cx, cy, 5.5, 9, rand(-0.2, 0.2), 0, 7); x.fill();
            x.strokeStyle = `rgba(${Math.random() < 0.5 ? '40,70,80' : '50,40,70'},0.3)`; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, cy - 8); x.lineTo(cx, cy + 8); x.stroke();
          }
          break;
        case 'rags': // a skirt of torn strips of different lengths
          for (let i = 0; i < s; i += 6) { x.fillStyle = `rgba(0,0,0,${rand(0.15, 0.45)})`; x.fillRect(i, 0, rand(2, 5), s); }
          x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < s; i += 7) { const h = rand(4, s * 0.3); x.beginPath(); x.moveTo(i, s); x.lineTo(i + 3.5, s - h); x.lineTo(i + 7, s); x.fill(); } x.globalCompositeOperation = 'source-over';
          break;
        case 'habit': { // a nun's habit: a wide white collar over the shoulders, a string of dark beads with a tarnished medal, old blood dried in runs from the collar
          x.fillStyle = '#e8e4da'; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= s; i += 4) x.lineTo(i, s * 0.14 + Math.cos((i / s) * Math.PI * 2) * s * 0.06 + s * 0.02); x.lineTo(s, 0); x.fill();
          x.fillStyle = '#3a2a20'; for (let k = 0; k < 14; k++) { const y = s * 0.28 + k * 5, o = Math.sin(k * 0.4) * 2; x.beginPath(); x.arc(4 + o, y, 1.7, 0, 7); x.fill(); x.beginPath(); x.arc(s - 4 - o, y, 1.7, 0, 7); x.fill(); }
          x.fillStyle = '#8a7a5a'; for (const cx of [3, s - 3]) { x.beginPath(); x.ellipse(cx, s * 0.28 + 74, 3.5, 4.5, 0, 0, 7); x.fill(); }
          for (let i = 0; i < 6; i++) { const px = rand(0, s), py = s * 0.16 + Math.cos((px / s) * Math.PI * 2) * s * 0.06, L = rand(10, 40); x.strokeStyle = 'rgba(110,8,12,0.9)'; x.lineWidth = rand(1.2, 2.6); x.beginPath(); x.moveTo(px, py - 6); x.lineTo(px + rand(-1.5, 1.5), py + L); x.stroke(); x.fillStyle = 'rgba(110,8,12,0.9)'; x.beginPath(); x.arc(px, py + L, 1.8, 0, 7); x.fill(); }
          break;
        }
        case 'habitskirt': // the habit's long skirt: heavy folds, dust at the hem
          for (let i = 0; i < 12; i++) { const xx = rand(0, s), g = x.createLinearGradient(xx - 6, 0, xx + 6, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(xx - 6, 0, 12, s); }
          { const d = x.createLinearGradient(0, s * 0.7, 0, s); d.addColorStop(0, 'rgba(90,80,70,0)'); d.addColorStop(1, 'rgba(90,80,70,0.35)'); x.fillStyle = d; x.fillRect(0, 0, s, s); }
          break;
        case 'shroud': { // a saint's robe gone yellow in the crypt: gold thread at the neck and hem, a red heart sewn on the breast with nails through it, stains weeping down
          for (let i = 0; i < 10; i++) { const xx = rand(0, s), g = x.createLinearGradient(xx - 6, 0, xx + 6, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(xx - 6, 0, 12, s); }
          x.fillStyle = '#b8902a'; x.fillRect(0, 0, s, 4); x.fillRect(0, s - 6, s, 6); x.fillStyle = 'rgba(255,220,120,0.6)'; for (let i = 0; i < s; i += 6) { x.fillRect(i, 1, 3, 1); x.fillRect(i + 3, s - 4, 3, 1); }
          const hx = s * 0.86, hy = s * 0.3; x.fillStyle = '#7a0a10'; x.beginPath(); x.moveTo(hx, hy + 9); x.bezierCurveTo(hx - 12, hy, hx - 7, hy - 9, hx, hy - 3); x.bezierCurveTo(hx + 7, hy - 9, hx + 12, hy, hx, hy + 9); x.fill();
          x.strokeStyle = '#3a3a38'; x.lineWidth = 1.4; for (const a of [-0.6, 0.2, 0.9]) { x.beginPath(); x.moveTo(hx + Math.cos(a) * 12, hy + Math.sin(a) * 12 - 4); x.lineTo(hx - Math.cos(a) * 4, hy - Math.sin(a) * 4); x.stroke(); }
          for (let i = 0; i < 7; i++) { const px = rand(0, s), L = rand(30, 80); const g = x.createLinearGradient(0, 4, 0, 4 + L); g.addColorStop(0, 'rgba(70,40,20,0.45)'); g.addColorStop(1, 'rgba(70,40,20,0)'); x.fillStyle = g; x.fillRect(px, 4, rand(2, 5), L); }
          grime(x, s, s, 10, '120,96,40', 0.3);
          break;
        }
        default: break;
      }
      if (wear > 0) { // lived in for days: creases, sweat and dirt toward the hem, smudges, pilling and scuffs, a few dried spots
        x.globalAlpha = wear;
        for (let i = 0; i < 9; i++) {
          const y = rand(0, s), h = rand(3, 9), g = x.createLinearGradient(0, -h, 0, h); // a crease, drawn round its own centre line
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(0,0,0,${rand(0.1, 0.2)})`); g.addColorStop(0.62, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          x.save(); x.translate(s / 2, y); x.rotate(rand(-0.4, 0.4)); x.fillStyle = g; x.fillRect(-s, -h, s * 2, h * 2); x.restore();
        }
        const d = x.createLinearGradient(0, s * 0.5, 0, s); d.addColorStop(0, 'rgba(32,26,16,0)'); d.addColorStop(1, 'rgba(32,26,16,0.32)'); x.fillStyle = d; x.fillRect(0, 0, s, s);
        grime(x, s, s, 6, '34,27,17', 0.22);
        for (let i = 0; i < 50; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.1)`; x.fillRect(rand(0, s), rand(0, s), rand(1, 3), 1); }
        for (let i = 0; i < 4; i++) { x.fillStyle = `rgba(${rand(55, 80) | 0},6,6,0.6)`; x.beginPath(); x.arc(rand(0, s), rand(0, s), rand(0.8, 2.4), 0, 7); x.fill(); }
        x.globalAlpha = 1;
      }
      const anime = ['sailor', 'gakuran', 'ninja', 'idol', 'kimono', 'pleats', 'maid', 'maidskirt', 'neon', 'magical', 'stars', 'blazer', 'plugsuit'].includes(pat);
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
    return SS.surf(style === 'manor' ? 'wallpaper' : 'plaster', 256, 256, (x, s) => {
      if (style === 'manor') { // Victorian damask wallpaper over a wood wainscot, torn and stained
        const top = s * 0.62;
        x.fillStyle = '#3e1e20'; x.fillRect(0, 0, s, top);
        const motif = (cx, cy, k) => { // one damask medallion: a lily between curling leaves
          x.save(); x.translate(cx, cy); x.scale(k, k);
          x.beginPath(); x.moveTo(0, -15); x.bezierCurveTo(6, -9, 6, -2, 0, 4); x.bezierCurveTo(-6, -2, -6, -9, 0, -15); x.fill();
          for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(0, 4); x.bezierCurveTo(sd * 10, 0, sd * 13, 8, sd * 6, 13); x.bezierCurveTo(sd * 9, 7, sd * 5, 6, 0, 8); x.fill(); x.beginPath(); x.arc(sd * 9, -6, 2.2, 0, 7); x.fill(); }
          x.fillRect(-1, 8, 2, 10); x.restore();
        };
        x.fillStyle = 'rgba(130,84,62,0.16)'; // tone on tone, as real damask is
        for (let r = 0, y = 12; y < top; y += 24, r++) for (let cx = (r % 2) * 11; cx < s + 11; cx += 22) motif(cx, y, 0.62);
        x.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < s; i += 64) x.fillRect(i, 0, 1.5, top); // the seams between strips
        x.fillStyle = 'rgba(255,220,200,0.08)'; for (let i = 0; i < s; i += 64) x.fillRect(i + 1.5, 0, 1, top);
        for (let k = 0; k < 3; k++) { // torn: the plaster underneath, a curled edge of paper
          const tx = rand(10, s - 60), ty = rand(10, top - 50), tw = rand(18, 44), th = rand(22, 50);
          x.fillStyle = '#5c544a'; x.beginPath(); x.moveTo(tx, ty); for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2; x.lineTo(tx + tw / 2 + Math.cos(a) * tw * rand(0.35, 0.55), ty + th / 2 + Math.sin(a) * th * rand(0.35, 0.55)); } x.fill();
          x.strokeStyle = 'rgba(230,210,190,0.35)'; x.lineWidth = 1.2; x.stroke();
          x.fillStyle = 'rgba(60,50,40,0.5)'; for (let i = 0; i < 6; i++) x.fillRect(tx + rand(4, tw - 4), ty + rand(4, th - 4), rand(1, 3), rand(1, 3));
        }
        for (let i = 0; i < 2; i++) { const cx = rand(20, s - 20); x.strokeStyle = 'rgba(70,45,20,0.35)'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, rand(4, 30), rand(20, 40), rand(10, 22), 0, 0, Math.PI); x.stroke(); } // tide marks from a leak
        // the chair rail
        x.fillStyle = '#2a1a10'; x.fillRect(0, top - 3, s, 11); x.fillStyle = 'rgba(255,220,180,0.14)'; x.fillRect(0, top - 3, s, 2); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, top + 7, s, 2);
        // the wainscot: raised panels with bevelled frames and grain
        x.fillStyle = '#24160c'; x.fillRect(0, top + 9, s, s - top - 9);
        for (let i = 0; i < s; i += 4) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '120,80,40'},0.18)`; x.lineWidth = 1; x.beginPath(); x.moveTo(i + rand(-1, 1), top + 9); x.bezierCurveTo(i + rand(-2, 2), top + 40, i + rand(-2, 2), s - 40, i + rand(-1, 1), s); x.stroke(); }
        for (let i = 6; i < s; i += 64) {
          const py = top + 20, pw = 52, ph = s - top - 44;
          x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(i, py, pw, 2); x.fillRect(i, py, 2, ph);
          x.fillStyle = 'rgba(255,210,160,0.1)'; x.fillRect(i, py + ph - 2, pw, 2); x.fillRect(i + pw - 2, py, 2, ph);
          x.fillStyle = 'rgba(255,210,160,0.06)'; x.fillRect(i + 6, py + 6, pw - 12, 2); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(i + 6, py + ph - 8, pw - 12, 2);
        }
        x.fillStyle = '#140c06'; x.fillRect(0, s - 12, s, 12); x.fillStyle = 'rgba(255,210,160,0.12)'; x.fillRect(0, s - 12, s, 1.5); // skirting board
      } else { // an institution: pale green paint over cracked glazed tiles, a dark rubber skirting
        const top = s * 0.58;
        x.fillStyle = '#5d6e64'; x.fillRect(0, 0, s, top);
        for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.04)`; x.fillRect(rand(0, s), 0, rand(8, 22), top); } // roller marks
        for (let k = 0; k < 4; k++) { // paint flaking off the plaster
          const fx = rand(0, s - 30), fy = rand(0, top - 30);
          x.fillStyle = '#76705f'; x.beginPath(); for (let i = 0; i <= 9; i++) { const a = (i / 9) * Math.PI * 2, rr = rand(4, 13); x.lineTo(fx + Math.cos(a) * rr, fy + Math.sin(a) * rr); } x.fill();
          x.strokeStyle = 'rgba(30,40,34,0.6)'; x.lineWidth = 1; x.stroke();
        }
        x.strokeStyle = 'rgba(20,24,20,0.55)'; x.lineWidth = 1; for (let k = 0; k < 2; k++) { let cx = rand(0, s), cy = rand(0, top * 0.5); x.beginPath(); x.moveTo(cx, cy); for (let i = 0; i < 9; i++) { cx += rand(-9, 9); cy += rand(4, 12); x.lineTo(cx, cy); } x.stroke(); } // hairline cracks
        x.fillStyle = '#26332c'; x.fillRect(0, top - 6, s, 8); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, top - 6, s, 1.5);
        const ts = 16; // glazed tiles with grout
        for (let y = top + 2; y < s - 10; y += ts) for (let i = 0; i < s; i += ts) {
          const sh = rand(0.92, 1.06); x.fillStyle = `rgb(${120 * sh | 0},${132 * sh | 0},${124 * sh | 0})`; x.fillRect(i + 1, y + 1, ts - 2, ts - 2);
          x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(i + 2, y + 2, ts - 6, 2); // the glaze catching the light
          if (Math.random() < 0.05) { x.fillStyle = '#3a3830'; x.fillRect(i + 1, y + 1, ts - 2, ts - 2); x.fillStyle = 'rgba(120,110,90,0.5)'; for (let d = 0; d < 4; d++) x.fillRect(i + 3 + d * 3, y + 3, 1.5, ts - 6); } // a missing tile, the adhesive combed behind it
          else if (Math.random() < 0.08) { x.strokeStyle = 'rgba(20,24,20,0.7)'; x.beginPath(); x.moveTo(i + rand(1, ts - 1), y + 1); x.lineTo(i + rand(1, ts - 1), y + ts - 1); x.stroke(); }
        }
        x.fillStyle = 'rgba(60,56,46,0.75)'; for (let y = top + 2; y < s - 10; y += ts) x.fillRect(0, y, s, 1); for (let i = 0; i < s; i += ts) x.fillRect(i, top + 2, 1, s - top - 12);
        x.fillStyle = '#121412'; x.fillRect(0, s - 10, s, 10);
      }
      grime(x, s, s, 8, '20,16,10', 0.3);
      const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(0,0,0,0.4)'); g.addColorStop(0.25, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,5,0,0.4)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      if (variant === 1) stains(x, s, s, 2, 0.1);
      if (variant === 2) { splat(x, rand(60, 190), rand(90, 160), 22, 8); }
    });
  };
  SS.floorTex = function (style) {
    if (SS.FLOOR_STYLES && SS.FLOOR_STYLES[style]) return SS.FLOOR_STYLES[style]();
    return SS.surf(style === 'wood' ? 'wood' : style === 'tile' ? 'floor' : 'ground', 256, 256, (x, s) => {
      if (style === 'wood') { // old floorboards: each its own tone, grain, knots, nail holes, worn pale down the middle of the room
        const pw = 32;
        for (let r = 0; r < s / pw; r++) {
          const y = r * pw, off = (r * 97) % 160 + 20, tone = ['#3e2a18', '#35230f', '#2f1f12', '#43301c'][r % 4];
          for (const [x0, x1] of [[0, off], [off, s]]) {
            x.fillStyle = tone; x.fillRect(x0, y, x1 - x0, pw);
            const sh = rand(-0.06, 0.06); x.fillStyle = sh > 0 ? `rgba(255,220,170,${sh})` : `rgba(0,0,0,${-sh})`; x.fillRect(x0, y, x1 - x0, pw);
            for (let k = 0; k < 9; k++) { x.strokeStyle = `rgba(${Math.random() < 0.6 ? '0,0,0' : '150,100,55'},${rand(0.1, 0.25)})`; x.lineWidth = rand(0.5, 1.4); const gy = y + rand(2, pw - 2); x.beginPath(); x.moveTo(x0, gy); x.bezierCurveTo(x0 + (x1 - x0) * 0.3, gy + rand(-4, 4), x0 + (x1 - x0) * 0.6, gy + rand(-4, 4), x1, gy + rand(-2, 2)); x.stroke(); }
            if (Math.random() < 0.5) { const kx = rand(x0 + 10, x1 - 10), ky = y + rand(8, pw - 8); x.fillStyle = '#1c1008'; x.beginPath(); x.ellipse(kx, ky, rand(2.5, 4.5), rand(1.5, 2.5), 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(20,10,4,0.4)'; x.beginPath(); x.ellipse(kx, ky, 8, 4, 0, 0, 7); x.stroke(); } // a knot
            x.fillStyle = '#0c0806'; for (const nx of [x0 + 5, x1 - 5]) { x.beginPath(); x.arc(nx, y + 8, 1.1, 0, 7); x.arc(nx, y + pw - 8, 1.1, 0, 7); x.fill(); } // nail heads
          }
          x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(0, y, s, 2); x.fillRect(off, y, 2, pw); // the gaps
        }
        const wear = x.createLinearGradient(0, 0, 0, s); wear.addColorStop(0, 'rgba(160,120,80,0)'); wear.addColorStop(0.5, 'rgba(160,120,80,0.12)'); wear.addColorStop(1, 'rgba(160,120,80,0)'); x.fillStyle = wear; x.fillRect(0, 0, s, s);
      } else if (style === 'tile') { // speckled vinyl floor tiles, a checker of two worn colours, scuffed and cracked
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
          const light = (r + c) % 2, base = light ? [122, 116, 100] : [84, 80, 70];
          x.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; x.fillRect(c * 64, r * 64, 64, 64);
          for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '30,28,24' : '200,195,180'},${rand(0.15, 0.4)})`; x.fillRect(c * 64 + rand(0, 63), r * 64 + rand(0, 63), rand(1, 2.5), rand(1, 2.5)); } // the speckle
          if (Math.random() < 0.15) { x.strokeStyle = 'rgba(20,18,14,0.7)'; x.lineWidth = 1; x.beginPath(); let cx = c * 64 + rand(4, 60), cy = r * 64 + 1; x.moveTo(cx, cy); for (let i = 0; i < 6; i++) { cx += rand(-8, 8); cy += rand(6, 12); x.lineTo(cx, Math.min(cy, r * 64 + 63)); } x.stroke(); }
        }
        x.strokeStyle = 'rgba(20,18,12,0.75)'; x.lineWidth = 1.5;
        for (let i = 0; i <= s; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, s); x.moveTo(0, i); x.lineTo(s, i); x.stroke(); }
        for (let i = 0; i < 14; i++) { x.strokeStyle = `rgba(10,8,6,${rand(0.1, 0.3)})`; x.lineWidth = rand(1, 3); x.beginPath(); const sx = rand(0, s), sy = rand(0, s); x.moveTo(sx, sy); x.quadraticCurveTo(sx + rand(-20, 20), sy + rand(-20, 20), sx + rand(-40, 40), sy + rand(-12, 12)); x.stroke(); } // black heel scuffs
      } else { // a forest floor: dark earth, dead leaves, twigs, roots and thin grass
        x.fillStyle = '#231e14'; x.fillRect(0, 0, s, s);
        grime(x, s, s, 14, '50,40,24', 0.5); grime(x, s, s, 10, '18,24,12', 0.5);
        for (let i = 0; i < 260; i++) { // dead leaves, curled and lying every way
          const lx = rand(0, s), ly = rand(0, s), lw = rand(3, 7), a = rand(0, 7), col = ['#5a3a18', '#6a4a20', '#3a2a14', '#7a5a2a', '#4a3a1a'][i % 5];
          x.save(); x.translate(lx, ly); x.rotate(a); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, lw, lw * 0.45, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(-lw, 0); x.lineTo(lw, 0); x.stroke(); x.restore();
        }
        x.strokeStyle = 'rgba(40,28,16,0.9)'; for (let i = 0; i < 26; i++) { x.lineWidth = rand(0.8, 2); const tx = rand(0, s), ty = rand(0, s), a = rand(0, 7), l = rand(8, 26); x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + Math.cos(a) * l, ty + Math.sin(a) * l); x.stroke(); } // twigs
        x.strokeStyle = 'rgba(30,20,12,0.8)'; x.lineWidth = 3; for (let i = 0; i < 2; i++) { let rx = rand(0, s), ry = rand(0, s); x.beginPath(); x.moveTo(rx, ry); for (let k = 0; k < 6; k++) { rx += rand(-10, 30); ry += rand(-12, 12); x.lineTo(rx, ry); } x.stroke(); } // a root
        for (let i = 0; i < 700; i++) { x.strokeStyle = Math.random() < 0.5 ? 'rgba(60,78,36,0.7)' : 'rgba(34,46,20,0.7)'; x.lineWidth = 0.8; const gx = rand(0, s), gy = rand(0, s); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + rand(-2, 2), gy - rand(3, 7)); x.stroke(); } // thin grass
      }
      grime(x, s, s, 10, '15,10,5', 0.35);
      if (Math.random() < 0.9) stains(x, s, s, 1, 0.08);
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
  // ---- helpers for the second batch of headgear ----
  const _au = new THREE.Vector3(0, 1, 0), _ad = new THREE.Vector3();
  const stick = (parent, mat, a, b, r0, r1, seg = 6) => { // a tapered rod from point a to point b
    _ad.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _ad.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, L, seg, 1).translate(0, L / 2, 0), mat);
    m.position.set(a[0], a[1], a[2]); m.quaternion.setFromUnitVectors(_au, _ad.normalize()); m.castShadow = true; parent.add(m); return m;
  };
  // an antler: a beam sweeping up, out and back, tines off its front, a fork at the top (the antlers on a band, and the stag's skull)
  SS.antler = (parent, mat, s, x, y, z, k = 1) => {
    const P = (px, py, pz) => [x + s * px * k, y + py * k, z + pz * k];
    const beam = [P(0, 0, 0), P(0.045, 0.07, -0.02), P(0.08, 0.15, -0.05), P(0.09, 0.23, -0.09), P(0.075, 0.3, -0.13)], r = [0.015, 0.0128, 0.0108, 0.009, 0.0072];
    for (let i = 0; i < beam.length - 1; i++) stick(parent, mat, beam[i], beam[i + 1], r[i] * k, r[i + 1] * k);
    for (let i = 1; i < beam.length; i++) { const j = new THREE.Mesh(new THREE.SphereGeometry(r[i] * k, 6, 4), mat); j.position.set(beam[i][0], beam[i][1], beam[i][2]); parent.add(j); }
    const tine = (i, dx, dy, dz, rr) => { const a = beam[i]; stick(parent, mat, a, [a[0] + s * dx * k, a[1] + dy * k, a[2] + dz * k], rr * k, 0.0014 * k); };
    tine(1, 0.01, 0.045, 0.065, 0.009); // the brow tine, forward over the eyes
    tine(2, 0.03, 0.075, 0.035, 0.008);
    tine(3, 0.045, 0.07, 0.005, 0.007);
    stick(parent, mat, beam[4], P(0.065, 0.36, -0.12), r[4] * k, 0.0014 * k); // the fork at the top
    stick(parent, mat, beam[4], P(0.1, 0.34, -0.17), r[4] * k, 0.0014 * k);
  };
  let NET = null, PUMP = null;
  const netTex = () => NET || (NET = (() => { // a black net for a veil (an alpha map: white is thread)
    const t = SS.tex(64, 64, (x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.strokeStyle = '#fff'; x.lineWidth = 1.3; x.beginPath(); for (let i = -s; i <= s; i += 8) { x.moveTo(i, 0); x.lineTo(i + s, s); x.moveTo(i + s, 0); x.lineTo(i, s); } x.stroke(); });
    t.repeat.set(6, 2); return t;
  })());
  const pumpkinTex = () => PUMP || (PUMP = (() => { // the pumpkin's skin and its carved face (the face lit from inside through an emissive map)
    const face = (x, c) => {
      x.fillStyle = c;
      for (const s of [-1, 1]) { const ex = 64 + s * 13; x.beginPath(); x.moveTo(ex - 8, 66); x.lineTo(ex + 8, 66); x.lineTo(ex + s * 2, 53); x.closePath(); x.fill(); }
      x.beginPath(); x.moveTo(60, 76); x.lineTo(68, 76); x.lineTo(64, 70); x.closePath(); x.fill();
      const yu = (px) => { const d = (px - 64) / 20; return 80 + 6 * (1 - d * d); }, yl = (px) => { const d = (px - 64) / 20; return 80 + 16 * (1 - d * d); };
      x.beginPath(); x.moveTo(44, 80);
      for (let px = 44; px <= 84; px++) x.lineTo(px, yu(px) + (Math.abs(px - 57) < 3 || Math.abs(px - 71) < 3 ? 5 : 0)); // two teeth hang from the top of the grin
      for (let px = 84; px >= 44; px--) x.lineTo(px, yl(px) - (Math.abs(px - 64) < 3 ? 6 : 0)); // and one stands up from the bottom
      x.closePath(); x.fill();
    };
    const map = SS.tex(256, 128, (x, w, h) => {
      x.fillStyle = '#c8640e'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) { const g = x.createLinearGradient(i * 25.6, 0, i * 25.6 + 25.6, 0); g.addColorStop(0, 'rgba(80,30,0,0.4)'); g.addColorStop(0.5, 'rgba(255,190,90,0.14)'); g.addColorStop(1, 'rgba(80,30,0,0.4)'); x.fillStyle = g; x.fillRect(i * 25.6, 0, 25.6, h); }
      grime(x, w, h, 10, '60,30,0', 0.25); grain(x, w, h, 14);
      face(x, '#ffd070');
    });
    const glow = SS.tex(256, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.filter = 'blur(1.5px)'; face(x, '#ff9a20'); x.filter = 'none'; face(x, '#ffcc70'); });
    return { map, glow };
  })());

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
      // ---- more headgear ----
      case 'fedora': { // a worn felt fedora: wide brim, a dented crown, a dark band
        const felt = std(0x2e2620, SS.fabricTex(0x2e2620, 'plain', 0, 1), 0.9), band = std(0x0c0a08, null, 0.6);
        add(new THREE.CylinderGeometry(0.185, 0.185, 0.008, 28).scale(1, 1, 0.92), felt, 0, 0.08, 0, -0.08);
        add(new THREE.CylinderGeometry(0.096, 0.11, 0.095, 22).scale(1, 1, 1.08), felt, 0, 0.128, -0.004, -0.08);
        add(new THREE.SphereGeometry(0.098, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.22, 1.08), felt, 0, 0.174, -0.008, -0.08);
        add(new THREE.BoxGeometry(0.012, 0.02, 0.15), std(0x1e1814, null, 0.9), 0, 0.19, -0.01, -0.08); // the dent along the crown
        add(new THREE.CylinderGeometry(0.111, 0.112, 0.022, 22, 1, true).scale(1, 1, 1.08), band, 0, 0.095, -0.001, -0.08);
        break;
      }
      case 'balaclava': { // a black knit balaclava: only the eyes show
        const knit = std(0x141414, SS.fabricTex(0x141414, 'plain', 0, 1), 0.95, { side: THREE.DoubleSide }), S = new THREE.SphereGeometry(1, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.44);
        add(S, knit, 0, 0.02, 0).scale.set(0.106, 0.128, 0.117);
        add(new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, Math.PI * 0.53, Math.PI * 0.42), knit, 0, 0.02, 0).scale.set(0.106, 0.128, 0.119);
        add(new THREE.SphereGeometry(1, 16, 4, Math.PI / 2 + 0.8, Math.PI * 2 - 1.6, Math.PI * 0.43, Math.PI * 0.11), knit, 0, 0.02, 0).scale.set(0.106, 0.128, 0.117); // the band round the back of the head
        for (let i = 0; i < 6; i++) add(new THREE.TorusGeometry(0.106, 0.0018, 4, 28, Math.PI), std(0x050505, null, 1), 0, 0.12 - i * 0.004, 0, Math.PI / 2).scale.set(1, 1.1, 1); // ribbing at the top
        break;
      }
      case 'headlamp': { // a miner's headlamp on an elastic strap, lit
        const strap = std(0x2a2a2e, null, 0.8);
        add(new THREE.TorusGeometry(0.113, 0.009, 6, 30).scale(0.94, 1, 1.04), strap, 0, 0.065, 0, Math.PI / 2);
        add(new THREE.BoxGeometry(0.05, 0.034, 0.03), std(0xd8b020, null, 0.5), 0, 0.068, 0.12);
        add(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 16).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff4c8 }), 0, 0.068, 0.137);
        break;
      }
      case 'bandage': { // gauze wound round the head, a dark stain bleeding through
        const gauze = std(0xe8e2d4, SS.fabricTex(0xe8e2d4, 'plain', 0, 1), 0.95);
        add(new THREE.TorusGeometry(0.112, 0.016, 8, 30).scale(0.95, 1, 1.05), gauze, 0, 0.07, 0, Math.PI / 2 - 0.12);
        add(new THREE.TorusGeometry(0.112, 0.013, 8, 30).scale(0.95, 1, 1.05), gauze, 0, 0.055, 0, Math.PI / 2 + 0.2, 0.25);
        add(new THREE.SphereGeometry(1, 12, 8), std(0x5a0808, null, 0.5), 0.07, 0.075, 0.085).scale.set(0.022, 0.016, 0.006);
        add(new THREE.SphereGeometry(1, 10, 6), std(0x7a1010, null, 0.4), 0.08, 0.072, 0.082).scale.set(0.011, 0.009, 0.005);
        break;
      }
      case 'glasses': { // round wire glasses, one lens cracked
        const wire = std(0x1a1a1a, null, 0.3, { metalness: 0.7 }), lens = std(0xb8c8c8, null, 0.05, { transparent: true, opacity: 0.25, metalness: 0.5 });
        for (const s of [-1, 1]) {
          add(new THREE.TorusGeometry(0.019, 0.0025, 6, 20), wire, s * 0.037, 0.024, 0.116);
          add(new THREE.CircleGeometry(0.018, 18), lens, s * 0.037, 0.024, 0.1165);
          add(new THREE.BoxGeometry(0.003, 0.003, 0.11), wire, s * 0.1, 0.03, 0.06);
        }
        add(new THREE.BoxGeometry(0.018, 0.0025, 0.003), wire, 0, 0.03, 0.118);
        const crack = std(0xf0f0f0, null, 0.2);
        for (const [a, l] of [[0.6, 0.03], [-0.5, 0.022], [1.8, 0.018]]) add(new THREE.BoxGeometry(l, 0.0012, 0.001), crack, 0.037, 0.024, 0.118, 0, a);
        break;
      }
      case 'headphones': { // big closed headphones, the band over the top
        const plastic = std(0x1c1c20, null, 0.4), pad = std(0x2a2a2e, null, 0.9);
        add(new THREE.TorusGeometry(0.128, 0.009, 8, 24, Math.PI), plastic, 0, 0.015, -0.004);
        for (const s of [-1, 1]) {
          add(new THREE.CylinderGeometry(0.04, 0.04, 0.028, 18).rotateZ(Math.PI / 2), plastic, s * 0.118, 0.008, 0);
          add(new THREE.TorusGeometry(0.03, 0.009, 8, 18).rotateY(Math.PI / 2), pad, s * 0.103, 0.008, 0);
        }
        break;
      }
      case 'eyepatch': { // a black patch over the left eye on a cord
        const blk = std(0x0a0a0a, null, 0.7);
        add(new THREE.SphereGeometry(1, 14, 10), blk, 0.037, 0.024, 0.104).scale.set(0.024, 0.021, 0.008);
        add(new THREE.TorusGeometry(0.112, 0.0025, 4, 30).scale(0.95, 1, 1.05), blk, 0, 0.05, 0, Math.PI / 2 - 0.3, -0.25);
        break;
      }
      case 'surgical': { // a pale blue surgical mask over the nose and mouth, pleated, with ear loops
        const cloth = std(0x9ac4d8, SS.fabricTex(0x9ac4d8, 'plain'), 0.95, { side: THREE.DoubleSide }), loop = std(0xe8eef0, null, 0.8);
        add(new THREE.CylinderGeometry(0.108, 0.1, 0.072, 20, 1, true, -1.35, 2.7).scale(1, 1, 1.16), cloth, 0, -0.035, 0.002);
        for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.109 + i * 0.0005, 0.109, 0.003, 20, 1, true, -1.3, 2.6).scale(1, 1, 1.16), std(0x7aa4b8, null, 0.9, { side: THREE.DoubleSide }), 0, -0.015 - i * 0.02, 0.002);
        for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.024, 0.0018, 4, 14).rotateY(Math.PI / 2), loop, s * 0.1, -0.005, 0.0);
        break;
      }
      case 'crown': { // a crown of rusted iron spikes, slightly askew
        const iron = std(0x6a4a2a, null, 0.45, { metalness: 0.6 });
        add(new THREE.CylinderGeometry(0.104, 0.108, 0.032, 24, 1, true), iron, 0, 0.115, 0, 0, 0.12);
        for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, h = 0.035 + (i % 2) * 0.02; add(new THREE.ConeGeometry(0.01, h, 6), iron, Math.sin(a) * 0.102 + 0.013 * 0, 0.131 + h / 2 + Math.sin(a) * 0.012, Math.cos(a) * 0.102, 0, 0.12); }
        add(new THREE.SphereGeometry(0.009, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8a0a0a }), 0, 0.115, 0.108);
        break;
      }
      // ---- more anime accessories (original designs) ----
      case 'bunnyears': { // tall bunny ears on a band, one bent over
        const fur = std(0xf2eef0, null, 0.85), pink = std(0xf0a0b8, null, 0.7), band = std(0x111114, null, 0.4);
        add(new THREE.TorusGeometry(0.126, 0.006, 6, 20, Math.PI), band, 0, 0.03, 0);
        for (const s of [-1, 1]) {
          const e = add(new THREE.SphereGeometry(1, 12, 10), fur, s * 0.045, 0.235, -0.01, 0, s * -0.18); e.scale.set(0.024, 0.095, 0.012);
          const i = add(new THREE.SphereGeometry(1, 12, 10), pink, s * 0.045, 0.232, 0.004, 0, s * -0.18); i.scale.set(0.013, 0.075, 0.006);
          if (s > 0) { e.rotation.x = -0.9; e.position.set(0.05, 0.215, -0.05); i.rotation.x = -0.9; i.position.set(0.05, 0.213, -0.04); }
        }
        break;
      }
      case 'halo': { // a glowing halo floating over the head
        const glow = new THREE.MeshBasicMaterial({ color: 0xffe28a });
        add(new THREE.TorusGeometry(0.075, 0.008, 8, 32), glow, 0, 0.215, -0.01, Math.PI / 2 - 0.15);
        add(new THREE.TorusGeometry(0.075, 0.016, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.215, -0.01, Math.PI / 2 - 0.15);
        break;
      }
      case 'ribbon': { // a big satin bow on the top of the head
        const satin = std(0xd02040, null, 0.3);
        for (const s of [-1, 1]) { const l = add(new THREE.SphereGeometry(1, 14, 10), satin, s * 0.05, 0.15, -0.03, 0, s * 0.35); l.scale.set(0.05, 0.034, 0.016); }
        add(new THREE.SphereGeometry(0.016, 10, 8), satin, 0, 0.145, -0.025);
        for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.018, 0.06, 0.004), satin, s * 0.016, 0.11, -0.045, 0.3, s * 0.35);
        break;
      }
      case 'goggles': { // aviator goggles pushed up on the forehead
        const strap = std(0x3a2a1a, null, 0.8), brass = std(0xb08d3c, null, 0.3, { metalness: 0.85 }), lens = std(0x2a6a7a, null, 0.05, { metalness: 0.6, emissive: 0x0a2a30 });
        add(new THREE.TorusGeometry(0.114, 0.01, 6, 30).scale(0.95, 1, 1.05), strap, 0, 0.09, 0, Math.PI / 2 - 0.25);
        for (const s of [-1, 1]) {
          add(new THREE.CylinderGeometry(0.024, 0.026, 0.02, 18).rotateX(Math.PI / 2), brass, s * 0.036, 0.1, 0.108, -0.5);
          add(new THREE.CircleGeometry(0.02, 18), lens, s * 0.036, 0.107, 0.117, -0.5);
        }
        add(new THREE.BoxGeometry(0.02, 0.008, 0.01), brass, 0, 0.1, 0.112, -0.5);
        break;
      }
      // ---- the second batch of headgear ----
      case 'cowboy': { // a dusty cowboy hat: the brim rolled up at the sides and dipping at the front, a pinched crown, a plaited band
        const felt = std(0xffffff, SS.fabricTex(0x6a4a2e, 'plain', 0, 1), 0.95), band = std(0xffffff, SS.fabricTex(0x2a1a10, 'plaid'), 0.8);
        const brim = new THREE.CylinderGeometry(0.205, 0.205, 0.008, 36, 1).scale(1, 1, 0.88), bp = brim.attributes.position;
        for (let i = 0; i < bp.count; i++) { const bx = bp.getX(i), bz = bp.getZ(i), side = Math.max(0, Math.abs(bx) - 0.085) / 0.12; bp.setY(i, bp.getY(i) + side * side * 0.075 - Math.max(0, bz - 0.06) * 0.22 * (1 - Math.min(1, side))); }
        brim.computeVertexNormals(); add(brim, felt, 0, 0.088, 0);
        const crown = new THREE.CylinderGeometry(0.084, 0.102, 0.105, 24, 3).scale(1, 1, 1.14), cp = crown.attributes.position;
        for (let i = 0; i < cp.count; i++) { const y = cp.getY(i), t = (y + 0.0525) / 0.105, cx = cp.getX(i), cz = cp.getZ(i); cp.setX(i, cx * (1 - t * Math.max(0, cz) * 2.2)); if (t > 0.99) cp.setY(i, y - 0.022 * Math.max(0, 1 - Math.abs(cx) / 0.05)); }
        crown.computeVertexNormals(); add(crown, felt, 0, 0.142, -0.004);
        add(new THREE.CylinderGeometry(0.101, 0.1045, 0.02, 24, 1, true).scale(1, 1, 1.14), band, 0, 0.1, -0.004);
        g.rotation.x = -0.07;
        break;
      }
      case 'tophat': { // a tall black top hat, the silk gone dull, a faded band, the brim curled at the sides
        const silk = std(0xffffff, SS.fabricTex(0x141214, 'plain', 0, 1), 0.5), band = std(0x2a1418, null, 0.7);
        const brim = new THREE.CylinderGeometry(0.155, 0.155, 0.007, 32, 1).scale(1, 1, 0.9), bp = brim.attributes.position;
        for (let i = 0; i < bp.count; i++) { const side = Math.max(0, Math.abs(bp.getX(i)) - 0.09) / 0.065; bp.setY(i, bp.getY(i) + side * side * 0.028); }
        brim.computeVertexNormals(); add(brim, silk, 0, 0.09, 0);
        add(new THREE.CylinderGeometry(0.1, 0.092, 0.2, 26).scale(1, 1, 1.1), silk, 0, 0.192, -0.004);
        add(new THREE.CylinderGeometry(0.0938, 0.0938, 0.032, 26, 1, true).scale(1, 1, 1.1), band, 0, 0.11, -0.004);
        g.rotation.set(-0.05, 0, 0.04);
        break;
      }
      case 'beret': { // a soft wool beret pulled down to one side, a little stalk on top
        const wool = std(0xffffff, SS.fabricTex(0x18181c, 'plain', 0, 1), 0.95);
        add(new THREE.SphereGeometry(0.135, 24, 12).scale(1, 0.28, 1.02), wool, 0.028, 0.128, -0.01, 0, -0.24);
        add(new THREE.TorusGeometry(0.1, 0.01, 8, 28).scale(1, 1.06, 1).rotateX(Math.PI / 2), wool, 0.008, 0.098, -0.004, 0, -0.2);
        add(new THREE.CylinderGeometry(0.003, 0.005, 0.016, 6), wool, 0.05, 0.168, -0.01, 0, -0.24);
        break;
      }
      case 'ushanka': { // a fur trapper hat, the ear flaps tied up over the crown, a tin badge at the front
        const fur = std(0xffffff, SS.fabricTex(0x4a3a2a, 'fur'), 1), felt = std(0xffffff, SS.fabricTex(0x2a2a30, 'plain', 0, 1), 0.9);
        add(new THREE.SphereGeometry(0.128, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.95, 1.06), felt, 0, 0.055, 0);
        add(new THREE.TorusGeometry(0.124, 0.03, 10, 30).scale(1, 1.06, 1).rotateX(Math.PI / 2), fur, 0, 0.066, 0);
        for (const s of [-1, 1]) add(new THREE.SphereGeometry(1, 12, 10), fur, s * 0.078, 0.145, -0.005, 0, s * 0.75).scale.set(0.028, 0.06, 0.07);
        add(new THREE.SphereGeometry(1, 14, 10), fur, 0, 0.108, 0.122, -0.45).scale.set(0.1, 0.045, 0.025);
        add(new THREE.CylinderGeometry(0.013, 0.013, 0.004, 5).rotateX(Math.PI / 2), std(0xb89a50, null, 0.3, { metalness: 0.8 }), 0, 0.108, 0.148, -0.45);
        add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.1, 4).rotateZ(Math.PI / 2), std(0x1a1410, null, 0.9), 0, 0.176, -0.005);
        break;
      }
      case 'strawhat': { // a wide straw hat, frayed at the edge, a faded red band
        const straw = std(0xffffff, SS.fabricTex(0xc8a050, 'straw'), 1, { side: THREE.DoubleSide }), band = std(0xffffff, SS.fabricTex(0x8a1a1a, 'plain', 0, 1), 0.85);
        const brim = new THREE.RingGeometry(0.095, 0.235, 40, 3).rotateX(-Math.PI / 2), bp = brim.attributes.position;
        for (let i = 0; i < bp.count; i++) { const bx = bp.getX(i), bz = bp.getZ(i), r = Math.hypot(bx, bz); bp.setY(i, -Math.max(0, r - 0.12) * 0.32 + (r > 0.22 ? Math.sin(Math.atan2(bz, bx) * 7) * 0.005 : 0)); }
        brim.computeVertexNormals(); add(brim, straw, 0, 0.088, 0);
        add(new THREE.SphereGeometry(0.106, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1), straw, 0, 0.086, 0);
        add(new THREE.CylinderGeometry(0.1065, 0.107, 0.022, 26, 1, true), band, 0, 0.098, 0);
        break;
      }
      case 'buckethat': { // a canvas bucket hat, the brim sloping down all round, rows of stitching
        const cv = std(0xffffff, SS.fabricTex(0x5a6248, 'plain', 0, 1), 0.95, { side: THREE.DoubleSide }), st = std(0x2a2e22, null, 1);
        add(new THREE.CylinderGeometry(0.108, 0.17, 0.052, 30, 1, true), cv, 0, 0.07, 0);
        add(new THREE.CylinderGeometry(0.098, 0.108, 0.075, 26), cv, 0, 0.133, -0.002);
        for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.118 + i * 0.02, 0.0011, 3, 32).rotateX(Math.PI / 2), st, 0, 0.0886 - i * 0.0168, 0);
        break;
      }
      case 'santa': { // a Santa hat gone wrong: the tip flopped over, the white fur grey with dirt, a spatter of blood
        const red = std(0xffffff, SS.fabricTex(0x9a1418, 'plain', 1.3, 1), 0.95), fur = std(0xffffff, SS.fabricTex(0xd0ccc2, 'fur', 0.5, 1), 1);
        const cone = new THREE.ConeGeometry(0.108, 0.25, 22, 10, true).translate(0, 0.125, 0), cp = cone.attributes.position;
        for (let i = 0; i < cp.count; i++) { const y = cp.getY(i), t = y / 0.25; cp.setX(i, cp.getX(i) + t * t * 0.1); cp.setY(i, y - t * t * t * 0.09); }
        cone.computeVertexNormals(); add(cone, red, 0, 0.088, -0.006);
        add(new THREE.TorusGeometry(0.11, 0.024, 10, 30).scale(1, 1.08, 1).rotateX(Math.PI / 2), fur, 0, 0.088, -0.004);
        add(new THREE.SphereGeometry(0.03, 12, 10), fur, 0.1, 0.248, -0.006);
        g.rotation.x = -0.14;
        break;
      }
      case 'pumpkin': { // a carved pumpkin over the whole head, lit from inside
        const P = pumpkinTex(), pg = new THREE.SphereGeometry(0.152, 32, 20), pp = pg.attributes.position, uv = pg.attributes.uv;
        for (let i = 0; i < pp.count; i++) { const y = pp.getY(i), k = 1 - 0.06 * Math.cos(uv.getX(i) * Math.PI * 20) * (1 - Math.pow(Math.abs(y) / 0.152, 3)); pp.setXYZ(i, pp.getX(i) * k, y * 0.84, pp.getZ(i) * k); }
        pg.computeVertexNormals();
        add(pg, std(0xffffff, P.map, 0.55, { emissive: 0xffffff, emissiveMap: P.glow, emissiveIntensity: 1.1 }), 0, 0.02, 0);
        add(new THREE.CylinderGeometry(0.011, 0.017, 0.05, 6), std(0x3a4218, null, 0.9), 0.004, 0.16, 0, 0, 0.25);
        g.userData.hideHead = true; // the face and the hair are inside
        break;
      }
      case 'antlers': { // a pair of real antlers wired to a leather headband
        const bone = std(0xffffff, SS.fabricTex(0xb8a282, 'plain', 0, 1), 0.75), band = std(0x2a1e16, null, 0.6);
        add(new THREE.TorusGeometry(0.124, 0.007, 6, 22, Math.PI), band, 0, 0.03, 0);
        for (const s of [-1, 1]) SS.antler(g, bone, s, s * 0.07, 0.128, -0.004, 0.85);
        break;
      }
      case 'barbed': { // barbed wire wound round the head, the barbs rusted, a little blood where it bites
        const wire = std(0x5a5650, null, 0.45, { metalness: 0.75 }), rust = std(0x5a3418, null, 0.85, { metalness: 0.3 });
        for (const ph of [0, Math.PI]) {
          const pts = [];
          for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2, w = a * 12 + ph, rr = 0.111 + 0.0034 * Math.cos(w); pts.push(new THREE.Vector3(Math.cos(a) * rr, 0.085 + 0.0034 * Math.sin(w) + Math.sin(a * 2 + 0.6) * 0.008, Math.sin(a) * rr * 1.05)); }
          add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 320, 0.0027, 5, true), wire, 0, 0, 0);
        }
        const barb = new THREE.BoxGeometry(0.026, 0.0026, 0.0026);
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * Math.PI * 2 + 0.2, bx = Math.cos(a) * 0.112, bz = Math.sin(a) * 0.112 * 1.05, by = 0.085 + Math.sin(a * 2 + 0.6) * 0.008;
          for (const t of [0.7, -0.7]) add(barb, rust, bx, by, bz).rotation.set(t, -a, t * 0.8);
        }
        const drop = std(0x5a0606, null, 0.3);
        add(new THREE.SphereGeometry(1, 8, 6), drop, 0.03, 0.072, 0.113).scale.set(0.004, 0.009, 0.003);
        add(new THREE.SphereGeometry(1, 8, 6), drop, -0.062, 0.068, 0.096).scale.set(0.003, 0.007, 0.003);
        break;
      }
      case 'nvg': { // a combat helmet, night-vision goggles flipped down over the eyes, the lenses faintly green
        const shell = std(0xffffff, SS.fabricTex(0x3a3c34, 'plain', 0, 1), 0.75), blk = std(0x141414, null, 0.5), lens = std(0x0a1a0e, null, 0.05, { metalness: 0.6, emissive: 0x1a6a2a, emissiveIntensity: 0.7 });
        add(new THREE.SphereGeometry(0.136, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.96, 0.92, 1.05), shell, 0, 0.03, 0);
        add(new THREE.TorusGeometry(0.129, 0.007, 6, 28).scale(0.96, 1.05, 1).rotateX(Math.PI / 2), blk, 0, 0.028, 0);
        add(new THREE.BoxGeometry(0.04, 0.03, 0.012), blk, 0, 0.098, 0.124, -0.5);
        add(new THREE.BoxGeometry(0.014, 0.06, 0.012), blk, 0, 0.066, 0.142, 0.3);
        for (const s of [-1, 1]) {
          add(new THREE.CylinderGeometry(0.016, 0.017, 0.06, 14).rotateX(Math.PI / 2), blk, s * 0.032, 0.028, 0.16);
          add(new THREE.CircleGeometry(0.013, 14), lens, s * 0.032, 0.028, 0.1905);
        }
        add(new THREE.BoxGeometry(0.05, 0.02, 0.03), blk, 0, 0.042, 0.155);
        add(new THREE.BoxGeometry(0.03, 0.04, 0.03), std(0x26281e, null, 0.7), 0, 0.07, -0.138);
        break;
      }
      case 'welder': { // a welding helmet flipped down over the face: a scorched shell, the dark glass, pivot knobs
        const sh = std(0xffffff, SS.fabricTex(0x24262a, 'plain', 0, 1), 0.6, { side: THREE.DoubleSide }), blk = std(0x101010, null, 0.5);
        const glass = std(0x0a120c, null, 0.04, { metalness: 0.7, emissive: 0x05140a });
        add(new THREE.CylinderGeometry(0.136, 0.126, 0.22, 22, 1, true, -1.25, 2.5).scale(1, 1, 1.12), sh, 0, -0.012, 0.004);
        add(new THREE.SphereGeometry(0.136, 18, 8, Math.PI / 2 - 1.25, 2.5, 0, Math.PI / 2).scale(1, 0.3, 1.12), sh, 0, 0.098, 0.004);
        add(new THREE.BoxGeometry(0.1, 0.045, 0.012), blk, 0, 0.03, 0.152);
        add(new THREE.BoxGeometry(0.086, 0.032, 0.004), glass, 0, 0.03, 0.159);
        for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 12).rotateZ(Math.PI / 2), blk, s * 0.133, 0.04, 0.045);
        add(new THREE.TorusGeometry(0.112, 0.008, 6, 26).scale(0.95, 1.05, 1).rotateX(Math.PI / 2), blk, 0, 0.065, 0);
        break;
      }
      case 'skullmask': { // a half mask carved from bone: brow, cheekbones, dark sockets, a row of teeth over the lip
        const bone = std(0xffffff, SS.fabricTex(0xd8ccb0, 'plain', 0.2, 1), 0.6), dark = new THREE.MeshBasicMaterial({ color: 0x050302 });
        add(new THREE.SphereGeometry(0.12, 22, 16, Math.PI / 2 - 1.0, 2.0, Math.PI * 0.2, Math.PI * 0.42).scale(1, 1.08, 1.08), bone, 0, 0.02, 0.006);
        for (const s of [-1, 1]) {
          add(new THREE.SphereGeometry(1, 12, 10), dark, s * 0.038, 0.026, 0.127).scale.set(0.025, 0.021, 0.0045);
          add(new THREE.SphereGeometry(1, 10, 8), bone, s * 0.066, -0.008, 0.104).scale.set(0.026, 0.014, 0.01);
          add(new THREE.SphereGeometry(1, 8, 6), dark, s * 0.007, -0.012, 0.128).scale.set(0.006, 0.012, 0.004);
        }
        const tooth = new THREE.BoxGeometry(0.0085, 0.013, 0.006);
        for (let i = 0; i < 8; i++) { const t = (i - 3.5) / 3.5; add(tooth, bone, t * 0.034, -0.034 + Math.abs(t) * 0.003, 0.121 - t * t * 0.012).rotation.y = t * 0.4; }
        add(new THREE.TorusGeometry(0.112, 0.0025, 4, 30, Math.PI).rotateX(-Math.PI / 2), std(0x1a1410, null, 0.8), 0, 0.03, 0);
        break;
      }
      case 'veil': { // a small black hat pinned to one side, a net veil over the eyes, a black rose
        const blk = std(0xffffff, SS.fabricTex(0x0c0a0c, 'plain', 0, 1), 0.7);
        const net = new THREE.MeshStandardMaterial({ color: 0x050405, roughness: 0.9, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaMap: netTex() });
        add(new THREE.CylinderGeometry(0.058, 0.064, 0.04, 20), blk, 0.045, 0.156, 0.008, 0.15, -0.3);
        add(new THREE.CylinderGeometry(0.128, 0.126, 0.1, 26, 1, true, -1.4, 2.8).scale(1, 1, 1.1), net, 0, 0.05, 0.002);
        const rose = std(0x1a0608, null, 0.6);
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(new THREE.SphereGeometry(1, 8, 6), rose, 0.08 + Math.cos(a) * 0.008, 0.155 + Math.sin(a) * 0.008, 0.045).scale.set(0.011, 0.011, 0.006); }
        add(new THREE.SphereGeometry(0.007, 8, 6), rose, 0.08, 0.155, 0.05);
        break;
      }
      case 'riot': { // a riot helmet: a dark shell, the clear visor down, a padded guard round the neck
        const shell = std(0x1a1c20, null, 0.35), pad = std(0xffffff, SS.fabricTex(0x141414, 'plain', 0, 1), 0.95, { side: THREE.DoubleSide });
        const visor = new THREE.MeshStandardMaterial({ color: 0x9ab0c0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
        add(new THREE.SphereGeometry(0.142, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.96, 0.95, 1.06), shell, 0, 0.03, 0);
        add(new THREE.SphereGeometry(0.152, 20, 12, Math.PI / 2 - 1.15, 2.3, Math.PI * 0.4, Math.PI * 0.32).scale(0.96, 1.1, 1.08), visor, 0, 0.02, 0.006);
        for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12).rotateZ(Math.PI / 2), shell, s * 0.137, 0.04, 0.02);
        add(new THREE.CylinderGeometry(0.128, 0.138, 0.07, 18, 1, true, Math.PI - 1.3, 2.6), pad, 0, -0.025, -0.01);
        break;
      }
      // ---- more anime accessories (original designs) ----
      case 'witchhat': { // a big witch hat: a wavy brim, the tall point bent over backwards, a band with a gold buckle
        const felt = std(0xffffff, SS.fabricTex(0x2a1a3a, 'plain'), 0.85, { side: THREE.DoubleSide }), band = std(0x8a3ab8, null, 0.5), gold = std(0xe0b84a, null, 0.3, { metalness: 0.8 });
        const brim = new THREE.RingGeometry(0.09, 0.24, 40, 2).rotateX(-Math.PI / 2), bp = brim.attributes.position;
        for (let i = 0; i < bp.count; i++) { const bx = bp.getX(i), bz = bp.getZ(i), r = Math.hypot(bx, bz); bp.setY(i, Math.max(0, r - 0.14) * (0.25 + 0.2 * Math.sin(Math.atan2(bz, bx) * 2 + 0.5))); }
        brim.computeVertexNormals(); add(brim, felt, 0, 0.088, 0);
        const cone = new THREE.ConeGeometry(0.105, 0.34, 24, 12, true).translate(0, 0.17, 0), cp = cone.attributes.position;
        for (let i = 0; i < cp.count; i++) { const y = cp.getY(i), t = y / 0.34; cp.setZ(i, cp.getZ(i) - t * t * 0.1); if (t > 0.6) { const u = (t - 0.6) / 0.4; cp.setY(i, y - u * u * 0.09); cp.setZ(i, cp.getZ(i) - u * u * 0.05); } }
        cone.computeVertexNormals(); add(cone, felt, 0, 0.088, -0.004);
        add(new THREE.CylinderGeometry(0.1015, 0.1065, 0.03, 24, 1, true), band, 0, 0.104, -0.004);
        add(new THREE.BoxGeometry(0.03, 0.026, 0.006), gold, 0, 0.104, 0.104);
        add(new THREE.BoxGeometry(0.018, 0.015, 0.008), band, 0, 0.104, 0.105);
        g.rotation.x = -0.08;
        break;
      }
      case 'headset': { // a stage headset: a thin band, one ear cup with a pink light, a mic arm to the corner of the mouth
        const pl = std(0xf0eef4, null, 0.35), blk = std(0x1a1a22, null, 0.5), led = new THREE.MeshBasicMaterial({ color: 0xff5ab4 });
        add(new THREE.TorusGeometry(0.124, 0.005, 6, 24, Math.PI), pl, 0, 0.02, 0);
        add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 18).rotateZ(Math.PI / 2), pl, 0.118, 0.005, 0);
        add(new THREE.TorusGeometry(0.022, 0.006, 6, 16).rotateY(Math.PI / 2), blk, 0.106, 0.005, 0);
        add(new THREE.CircleGeometry(0.008, 12).rotateY(Math.PI / 2), led, 0.1285, 0.005, 0);
        add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.12, -0.005, 0.01), new THREE.Vector3(0.115, -0.06, 0.08), new THREE.Vector3(0.04, -0.062, 0.12)), 16, 0.0028, 5), blk, 0, 0, 0);
        add(new THREE.SphereGeometry(0.009, 10, 8), blk, 0.035, -0.062, 0.122);
        break;
      }
      case 'cybermask': { // a techwear half mask over the mouth and nose: armoured plates, a vent, glowing cyan lines, filter caps
        const plate = std(0x16181e, null, 0.35, { metalness: 0.5 }), glow = new THREE.MeshBasicMaterial({ color: 0x30e8ff });
        add(new THREE.CylinderGeometry(0.116, 0.1, 0.085, 22, 1, true, -1.3, 2.6).scale(1, 1, 1.16), std(0x16181e, null, 0.35, { metalness: 0.5, side: THREE.DoubleSide }), 0, -0.045, 0.004);
        add(new THREE.BoxGeometry(0.05, 0.03, 0.02), plate, 0, -0.052, 0.128);
        for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.04, 0.003, 0.004), std(0x050506, null, 1), 0, -0.042 - i * 0.0065, 0.139);
        for (const s of [-1, 1]) {
          add(new THREE.BoxGeometry(0.05, 0.0025, 0.003), glow, s * 0.06, -0.03, 0.109).rotation.y = s * 0.55;
          add(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 12).rotateX(Math.PI / 2), plate, s * 0.07, -0.06, 0.095).rotation.y = s * 0.74;
        }
        add(new THREE.TorusGeometry(0.11, 0.003, 4, 26, Math.PI).rotateX(-Math.PI / 2), std(0x0a0a0c, null, 0.8), 0, -0.03, 0);
        break;
      }
      case 'sakura': { // a sprig of cherry blossom pinned over one ear
        const petal = std(0xf6c0d4, null, 0.6, { side: THREE.DoubleSide }), mid = std(0xe86a9a, null, 0.5), leaf = std(0x5a8a4a, null, 0.7, { side: THREE.DoubleSide });
        const pg = new THREE.CircleGeometry(0.019, 10).scale(1, 0.7, 1).translate(0.019, 0, 0);
        for (const [fx, fy, fz, k] of [[0.104, 0.062, 0.03, 1], [0.108, 0.088, -0.006, 0.85], [0.098, 0.04, -0.032, 0.75]]) {
          for (let i = 0; i < 5; i++) { const m = add(pg, petal, fx, fy, fz); m.rotation.set(0, Math.PI / 2, (i / 5) * Math.PI * 2); m.scale.setScalar(k); }
          add(new THREE.SphereGeometry(0.007 * k, 8, 6), mid, fx + 0.002, fy, fz);
        }
        for (const [lx, ly, lz, a] of [[0.1, 0.03, 0.05, 0.6], [0.104, 0.1, 0.02, -0.5]]) { const m = add(new THREE.CircleGeometry(0.012, 8).scale(0.45, 1.3, 1), leaf, lx, ly, lz); m.rotation.set(0, Math.PI / 2, a); }
        break;
      }
      case 'wolfears': { // big grey wolf ears on a band, pale fur inside
        const fur = std(0xffffff, SS.fabricTex(0x6a6a72, 'fur'), 0.9), inner = std(0xffffff, SS.fabricTex(0xe8e4e0, 'fur'), 0.9), band = std(0x111114, null, 0.4);
        add(new THREE.TorusGeometry(0.126, 0.006, 6, 20, Math.PI), band, 0, 0.03, 0);
        for (const s of [-1, 1]) {
          add(new THREE.ConeGeometry(0.05, 0.12, 4).scale(1, 1, 0.42), fur, s * 0.072, 0.17, -0.005, 0, s * -0.32).rotation.y = s * 0.3;
          add(new THREE.ConeGeometry(0.032, 0.085, 4).scale(1, 1, 0.3), inner, s * 0.07, 0.162, 0.009, 0, s * -0.32).rotation.y = s * 0.3;
        }
        break;
      }
      case 'tiara': { // a thin silver circlet with a gold crescent moon at the brow, glowing stones
        const silver = std(0xd8dce8, null, 0.2, { metalness: 0.9 }), gold = std(0xf0cc6a, null, 0.25, { metalness: 0.85 }), gem = new THREE.MeshBasicMaterial({ color: 0x9a7aff });
        add(new THREE.TorusGeometry(0.113, 0.0035, 6, 36).scale(0.95, 1.05, 1).rotateX(Math.PI / 2), silver, 0, 0.075, 0, 0.12);
        const moon = new THREE.Shape(); moon.absarc(0, 0, 0.022, Math.PI * 0.25, Math.PI * 1.75, false); moon.absarc(0.01, 0, 0.0166, Math.PI * 1.61, Math.PI * 0.39, true);
        add(new THREE.ExtrudeGeometry(moon, { depth: 0.003, bevelEnabled: false }), gold, -0.004, 0.08, 0.118, 0.12);
        add(new THREE.SphereGeometry(0.0055, 10, 8), gem, 0.004, 0.08, 0.123);
        for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.0035, 8, 6), gem, s * 0.05, 0.063, 0.107);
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
      if (k === 'h' || f) { // upper lids a little low: tired, not wide awake
        p.push(P(geo('lid', () => new THREE.SphereGeometry(0.0188, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.36)), s * 0.037, 0.022, 0.088, f ? 0.2 : 0.26));
      }
    }
    if (k === 'a') p.push(E(0.005, 0.012, 0.008, 0, -0.004, 0.104, -0.3), E(0.005, 0.004, 0.005, 0, -0.014, 0.109));
    else if (z) { if (k !== 'z1') p.push(E(0.008, 0.026, 0.013, 0, 0.004, 0.099, -0.25), E(0.0105, 0.009, 0.009, 0, -0.016, 0.108)); } // thin, rotting nose
    else {
      const n = f ? 0.85 : 1; // a smaller, finer nose for the girls
      p.push(E(0.0088 * n, 0.03 * n, 0.0148 * n, 0, 0.006, 0.1, -0.25), E(0.0108 * n, 0.0098 * n, 0.0108 * n, 0, -0.0155, 0.1095)); // a long, narrow bridge and a small tip
      for (const s of [-1, 1]) p.push(E(0.0085 * n, 0.007 * n, 0.0085 * n, s * 0.0112 * n, -0.019, 0.104));                 // nostril wings
    }
    return p;
  });
  // The faces of people who have not slept for days, painted into the head as vertex colours (so the nose, chin,
  // brows and lids all get it too): dark hollows round the eyes, sunken cheeks, a raw nose, a scabbed cut at the
  // hairline, and stubble over the jaw and upper lip on the men.
  const grimHead = (k) => geo('grim_' + k, () => {
    const g = headGeo(k).clone(), p = g.attributes.position, col = new Float32Array(p.count * 3), male = k === 'h';
    const g2 = (x, y, cx, cy, r) => Math.exp(-((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (r * r));
    const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), front = sm(-0.01, 0.05, z);
      let r = 1, gg = 1, b = 1, e = 0, c = 0;
      for (const s of [-1, 1]) { e += g2(x, y, s * 0.037, 0.003, 0.02) + 0.5 * g2(x, y, s * 0.042, 0.03, 0.026); c += g2(x, y, s * 0.054, -0.036, 0.022); }
      e *= front * (male ? 1 : 0.65); r -= 0.42 * e; gg -= 0.5 * e; b -= 0.38 * e;           // tired eyes
      c *= front; r -= 0.12 * c; gg -= 0.14 * c; b -= 0.12 * c;                               // hollow cheeks
      const n = g2(x, y, 0, -0.014, 0.016) * front; gg -= 0.12 * n; b -= 0.13 * n;           // a nose rubbed raw by the cold
      if (male) { const st = sm(-0.024, -0.042, y) * sm(-0.035, 0.0, z) * 0.36; r -= st; gg -= st * 0.95; b -= st * 0.84; } // stubble
      const cut = g2(x, y, 0.05, 0.072, 0.011) * front; r -= 0.15 * cut; gg -= 0.5 * cut; b -= 0.5 * cut;
      col[i * 3] = Math.max(0.3, r); col[i * 3 + 1] = Math.max(0.3, gg); col[i * 3 + 2] = Math.max(0.3, b);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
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
    : both((s) => P(BOX(0.038, 0.0065, 0.01), s * 0.038, 0.047, 0.106, -0.2, 0, s * 0.1))); // low, the inner ends raised: worried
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
  // ---- merging with matrices (indexed: far fewer vertices) and optional vertex colours ----
  // list: [[geometry, Matrix4, colour?], ...]; mirror: flip left/right without turning the triangles inside out
  const _MIR = new THREE.Matrix4().makeScale(-1, 1, 1);
  function mergeM(key, build, mirror) {
    return geo(key, () => {
      const pos = [], nor = [], uv = [], col = [], idx = [], nm = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color();
      let colored = false;
      for (const [g, m0, color] of build()) {
        const m = mirror ? _MIR.clone().multiply(m0).multiply(_MIR) : m0, base = pos.length / 3;
        nm.getNormalMatrix(m); if (color !== undefined) { colored = true; c.set(color); }
        const P0 = g.attributes.position.array, N0 = g.attributes.normal.array, U0 = g.attributes.uv ? g.attributes.uv.array : null, n = g.attributes.position.count;
        for (let i = 0; i < n; i++) {
          v.fromArray(P0, i * 3).applyMatrix4(m); pos.push(v.x, v.y, v.z);
          v.fromArray(N0, i * 3).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
          uv.push(U0 ? U0[i * 2] : 0, U0 ? U0[i * 2 + 1] : 0);
          if (color !== undefined) col.push(c.r, c.g, c.b); else col.push(1, 1, 1);
        }
        if (g.index) for (const k of g.index.array) idx.push(base + k); else for (let i = 0; i < n; i++) idx.push(base + i);
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      if (colored) out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      out.setIndex(idx); out.computeBoundingSphere();
      return out;
    });
  }
  SS.mergeM = mergeM;
  const _hv = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hs = new THREE.Vector3(), _he = new THREE.Euler(), _hY = new THREE.Vector3(0, 1, 0), _hX = new THREE.Vector3(1, 0, 0);

  // ---- hands: a real hand, bone by bone: the palm, the pads under the thumb and the little finger, a knuckle and three
  //      bones per finger, a three-bone thumb, in a pose. Canonical right hand: wrist at the origin, fingers along -y,
  //      the palm facing +x, the thumb on the +z side. s = -1 right hand, +1 left (mirrored).
  const FINGERS = [ // base [x, y, z], bone lengths, bone radii, how far it fans out
    { b: [0.001, -0.09, 0.028], L: [0.04, 0.024, 0.019], R: [0.0098, 0.0088, 0.0077], sp: 0.07 },   // index
    { b: [0.0, -0.094, 0.0095], L: [0.044, 0.028, 0.02], R: [0.0102, 0.0091, 0.008], sp: 0.0 },      // middle
    { b: [0.0, -0.092, -0.0095], L: [0.041, 0.026, 0.019], R: [0.0096, 0.0086, 0.0076], sp: -0.06 }, // ring
    { b: [0.002, -0.086, -0.027], L: [0.032, 0.02, 0.017], R: [0.0086, 0.0076, 0.0068], sp: -0.14 }, // little
  ];
  // each finger's bend at its three joints (index → little) and the directions of the thumb's three bones
  SS.HAND_POSES = {
    relax:   { f: [[0.2, 0.28, 0.16], [0.26, 0.34, 0.2], [0.32, 0.4, 0.24], [0.4, 0.46, 0.28]], th: [[0.22, -0.68, 0.66], [0.3, -0.86, 0.4], [0.24, -0.94, 0.24]] },
    grip:    { f: [[0.72, 0.9, 0.42], [1.28, 1.52, 0.9], [1.36, 1.58, 0.94], [1.42, 1.6, 0.96]], th: [[0.5, -0.7, 0.5], [0.66, -0.74, 0.12], [0.44, -0.9, -0.04]] }, // index finger out on the trigger
    fist:    { f: [[1.3, 1.5, 0.9], [1.34, 1.54, 0.92], [1.38, 1.58, 0.94], [1.42, 1.6, 0.96]], th: [[0.5, -0.7, 0.5], [0.66, -0.74, 0.12], [0.44, -0.9, -0.04]] }, // round a handle
    cup:     { f: [[1.1, 1.3, 0.75], [1.15, 1.36, 0.8], [1.2, 1.4, 0.84], [1.26, 1.44, 0.88]], th: [[0.45, -0.76, 0.46], [0.6, -0.78, 0.1], [0.42, -0.9, -0.06]] }, // the other hand round the shooting hand, thumb forward
    support: { f: [[1.42, 1.08, 0.6], [1.45, 1.1, 0.62], [1.47, 1.12, 0.64], [1.5, 1.15, 0.66]], th: [[0.4, -0.35, 0.85], [0.3, -0.1, 0.95], [0.2, 0.0, 0.98]] }, // under a handguard: fingers straight up its far side and over the top, thumb forward along the near side
    claw:    { f: [[-0.25, 1.05, 0.85], [-0.2, 1.12, 0.9], [-0.15, 1.05, 0.85], [-0.1, 1.0, 0.8]], th: [[0.2, -0.6, 0.78], [0.5, -0.7, 0.5], [0.72, -0.6, 0.3]], spread: 2.4 },
  };
  function handMats(pose) {
    const H = SS.HAND_POSES[pose] || SS.HAND_POSES.relax, out = [];
    const ell = (sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => out.push([0, new THREE.Matrix4().compose(_hv.set(x, y, z), _hq.setFromEuler(_he.set(rx, ry, rz)), _hs.set(sx, sy, sz))]);
    const bone = (p, d, L, r) => out.push([1, new THREE.Matrix4().compose(_hv.copy(p).addScaledVector(d, L / 2), _hq.setFromUnitVectors(_hY, d), _hs.set(r * 0.92, L / 2 + r * 0.7, r * 0.84))]); // a pill per bone, overlapping at the joints
    ell(0.0165, 0.05, 0.042, 0, -0.05, 0);                  // palm
    ell(0.0145, 0.031, 0.019, 0.008, -0.034, 0.024, 0, 0, 0.12); // the ball of the thumb
    ell(0.012, 0.035, 0.014, 0.006, -0.052, -0.028);         // the pad under the little finger
    ell(0.019, 0.017, 0.033, -0.002, -0.007, 0);             // the heel of the hand, into the wrist
    H.f.forEach((curl, i) => {
      const F = FINGERS[i], sp = F.sp * (H.spread || 1), d = new THREE.Vector3(0, -Math.cos(sp), Math.sin(sp));
      const axis = new THREE.Vector3().crossVectors(d, _hX).normalize(), p = new THREE.Vector3(...F.b);
      ell(F.R[0] * 1.1, F.R[0] * 1.0, F.R[0] * 1.08, p.x - 0.002, p.y + 0.003, p.z); // the knuckle
      for (let k = 0; k < 3; k++) { d.applyAxisAngle(axis, curl[k]); bone(p, d, F.L[k], F.R[k]); p.addScaledVector(d, F.L[k]); }
    });
    const tp = new THREE.Vector3(0.012, -0.022, 0.03), TL = [0.036, 0.03, 0.026], TR = [0.0128, 0.0114, 0.0098];
    H.th.forEach((dv, k) => { const d = new THREE.Vector3(...dv).normalize(); bone(tp, d, TL[k], TR[k]); tp.addScaledVector(d, TL[k]); });
    return out;
  }
  const handGeo = (s, pose = 'relax', hi = false) => {
    const sph = hi ? geo('hSegHi', () => new THREE.SphereGeometry(1, 12, 9)) : geo('hSeg', () => new THREE.SphereGeometry(1, 8, 6));
    const PILL = [[0, -1], [0.42, -0.96], [0.72, -0.86], [0.92, -0.7], [1, -0.48], [1, 0.48], [0.92, 0.7], [0.72, 0.86], [0.42, 0.96], [0, 1]].map(([a, b]) => new THREE.Vector2(a, b));
    const pill = hi ? geo('hPillHi', () => new THREE.LatheGeometry(PILL, 12)) : geo('hPill', () => new THREE.LatheGeometry(PILL, 7));
    return mergeM(`hand_${pose}_${s}_${hi ? 1 : 0}`, () => handMats(pose).map(([k, m]) => [k ? pill : sph, m]), s > 0);
  };
  SS.handGeo = handGeo; SS.handMats = handMats;

  // ---- shoes: a rubber sole with a heel and toe spring, a rounded upper, heel counter and toe cap, tongue and laces,
  //      and dirt along the welt. Vertex colours: the sole is dark rubber (or off-white under light shoes).
  const shoeGeo = (color = 0x2a2420) => mergeM('shoe_' + color, () => {
    const C0 = new THREE.Color(color), lum = C0.r * 0.3 + C0.g * 0.59 + C0.b * 0.11;
    const shade = (k) => C0.clone().multiplyScalar(k).getHex(), sole = lum > 0.5 ? 0xcfcabd : 0x141210, lace = lum > 0.5 ? shade(0.82) : 0x2a2622;
    const solTop = -0.044, parts = [];
    const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(_hv.set(x, y, z), _hq.setFromEuler(_he.set(rx, ry, rz)), _hs.set(sx, sy, sz));
    // the outsole: a foot-shaped outline, extruded, bevelled, the toe bent up a little
    const sg = geo('soleG', () => {
      const W = [[-0.086, 0.0], [-0.08, 0.024], [-0.068, 0.033], [-0.045, 0.036], [-0.01, 0.034], [0.03, 0.039], [0.08, 0.047], [0.12, 0.048], [0.15, 0.043], [0.175, 0.032], [0.192, 0.017], [0.198, 0.0]];
      const pts = []; for (const [z, w] of W) pts.push(new THREE.Vector2(w, z)); for (let i = W.length - 2; i > 0; i--) pts.push(new THREE.Vector2(-W[i][1], W[i][0]));
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.SplineCurve(pts.concat([pts[0]])).getPoints(48)), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.0035, bevelSegments: 2, curveSegments: 4 });
      g.rotateX(Math.PI / 2); g.translate(0, -0.004, 0);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z > 0.12) p.setY(i, p.getY(i) + (z - 0.12) * (z - 0.12) * 2.4); }
      g.computeVertexNormals(); return g;
    });
    parts.push([sg, M(0, solTop, 0), sole]);
    // the upper: a stretched sphere, flat on the sole, lower over the toes
    const ug = geo('shoeUp', () => {
      const g = new THREE.SphereGeometry(1, 18, 12); g.scale(0.046, 0.046, 0.128); g.translate(0, -0.018, 0.048);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i); const z = p.getZ(i), t = Math.min(1, Math.max(0, (z - 0.03) / 0.13));
        y = solTop + (y - solTop) * (1 - 0.5 * t); p.setY(i, Math.max(solTop - 0.002, y));
        if (z < -0.03) p.setX(i, p.getX(i) * (0.92 + 0.08 * (1 + z / 0.08))); // a narrower heel
      }
      g.computeVertexNormals(); return g;
    });
    parts.push([ug, M(0, 0, 0), color]);
    parts.push([geo('shoeWelt', () => new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.16)), M(0, solTop + 0.006, 0.055, 0, 0, 0, 0.049, 0.03, 0.13), shade(0.55)]); // dirt along the welt
    parts.push([geo('sphLo', () => new THREE.SphereGeometry(1, 12, 8)), M(0, -0.026, -0.062, 0, 0, 0, 0.046, 0.03, 0.03), shade(0.82)]); // heel counter
    parts.push([geo('sphLo', () => new THREE.SphereGeometry(1, 12, 8)), M(0, -0.036, 0.138, 0, 0, 0, 0.041, 0.017, 0.04), shade(0.86)]); // toe cap, almost flush
    parts.push([geo('ankleCol', () => new THREE.CylinderGeometry(0.047, 0.05, 0.05, 14, 1, true)), M(0, 0.004, -0.012), shade(0.9)]);   // the collar round the ankle
    parts.push([geo('tongue', () => new THREE.BoxGeometry(0.026, 0.006, 0.07)), M(0, 0.0235, 0.05, 0.26), shade(0.95)]);
    for (let i = 0; i < 4; i++) parts.push([geo('laceBar', () => new THREE.BoxGeometry(0.03, 0.004, 0.006)), M(0, 0.0275 - i * 0.0052, 0.026 + i * 0.019, 0.26), lace]); // laces
    return parts;
  });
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
    const head = j(neck, 'head', 0, 0.14, 0); if (!o.anime && !o.dummy) head.scale.setScalar(0.94); // a real-sized head, not a doll's
    const zv = o.faceVar || 0;
    const grim = o.grim && (face === 'h' || face === 'f');
    m(head, grim ? grimHead(face) : headGeo(face === 'z' ? 'z' + zv : face), grim ? o.grim : o.skin);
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
    else if (HAIR[hs]) m(head, mergeParts('hair_' + hs, HAIR[hs]), o.hair).userData.hair = true;
    if (o.gear && o.gear !== 'none') { const hg = SS.buildGear(o.gear); head.add(hg); if (hg.userData.hideHead) head.children.forEach((c) => { if (c.isMesh) c.visible = false; }); } // a pumpkin hides the whole head
    if (o.mask && SS.buildMask) SS.buildMask(o.mask, head);

    for (const s of [-1, 1]) {
      const n = s < 0 ? 'R' : 'L';
      const sh = j(chest, 'sh' + n, s * (fem ? 0.172 : 0.19), -0.02, 0); // girls: narrower shoulders, slimmer arms
      const ball = m(sh, G.ball(), o.shoulder || o.top); if (fem) ball.scale.setScalar(0.86);
      m(sh, fem ? SS.limb(0.05, 0.041, 0.27) : SS.limb(0.058, 0.047, 0.27), o.sleeve);
      const el = j(sh, 'el' + n, 0, -0.28, 0); m(el, fem ? SS.limb(0.04, 0.03, 0.24) : SS.limb(0.046, 0.035, 0.24), o.fore);
      const hd = j(el, 'hand' + n, 0, -0.25, 0); const hm = m(hd, handGeo(s, o.zombie ? 'claw' : s < 0 ? (o.poseR || 'grip') : (o.poseL || 'relax')), o.hand); if (fem) hm.scale.setScalar(0.9);
      const th = j(hips, 'th' + n, s * (fem ? 0.1 : 0.095), -0.03, 0); m(th, fem ? SS.limb(0.09, 0.058, 0.42) : SS.limb(0.088, 0.062, 0.42), o.legs);
      const kn = j(th, 'kn' + n, 0, -0.43, 0); m(kn, fem ? SS.limb(0.058, 0.04, 0.41) : SS.limb(0.062, 0.045, 0.41), o.legs);
      const ft = j(kn, 'ft' + n, 0, -0.43, 0); m(ft, shoeGeo(o.shoeColor), o.shoe);
    }
    if (o.wounds) for (let i = 0; i < o.wounds; i++) {
      const w = m(spine, G.wound(), o.blood, rand(-0.09, 0.09), rand(0.12, 0.4), 0.1);
      w.rotation.y = rand(-0.4, 0.4);
    }
    return { root, J };
  };

  // the gritty look: an outfit's colours a little faded and darker (the anime collection keeps its colours)
  SS.grit = (o, c) => { if (o.anime || c === undefined) return c; const k = new THREE.Color(c), h = {}; k.getHSL(h); k.setHSL(h.h, h.s * 0.7, h.l * 0.9); return k.getHex(); };
  // Player body from an outfit
  SS.buildPlayer = function (outfitId, gearId) {
    const o = SS.OUTFITS.find((x) => x.id === outfitId) || SS.OUTFITS[0];
    // the gritty look: everything a little faded and grimy, worn for days (the anime collection keeps its colours)
    const W = o.anime ? 0.25 : 1, grit = (c) => SS.grit(o, c);
    const top = std(0xffffff, SS.fabricTex(grit(o.top[0]), o.top[1], 0, W), o.top[1] === 'leather' ? 0.45 : 0.88);
    const legs = std(0xffffff, SS.fabricTex(grit(o.legs[0]), o.legs[1], 0, W), 0.9);
    const skinC = o.anime ? o.skin : new THREE.Color(o.skin).lerp(new THREE.Color(0xa8987f), 0.14).getHex(); // a little sallow: no sleep, no sun
    const doll = o.mask === 'porcelain'; // glazed white porcelain instead of skin
    const skin = doll ? std(0xf4efe8, SS.porcelainTex(), 0.22) : std(skinC, SS.skinTex(0xffffff, false), o.anime ? 0.6 : 0.7), grim = o.anime || doll ? null : skin.clone(); if (grim) grim.vertexColors = true;
    const hand = o.gloves ? std(o.gloves, null, 0.6) : skin, female = o.body === 'f';
    // sleeves: 'none' = bare arms (tank tops, vests), sleeveColor = two-tone jackets
    const sleeve = o.sleeves === 'none' ? skin : o.plainSleeves ? std(0xffffff, SS.fabricTex(grit(o.top[0]), o.plainSleeves === true ? 'plain' : o.plainSleeves, 0, W), 0.8) : o.sleeveColor ? std(0xffffff, SS.fabricTex(grit(o.sleeveColor), 'plain', 0, W), 0.6) : top;
    const sp = o.skirtPat || 'pleats';
    const body = SS.buildHuman({
      skin, top, legs, hand, sleeve, fore: o.sleeves === 'long' ? sleeve : skin, shoulder: o.sleeves === 'none' ? skin : sleeve,
      shoe: std(0xffffff, null, 0.62, { vertexColors: true }), shoeColor: grit(o.shoes), hair: std(o.hair[0], SS.hairTex(), o.anime ? 0.5 : 0.8), hairStyle: o.hair[1],
      eyeWhite: std(0xf2eee8, null, 0.25), mouth: std(doll ? 0x9a1424 : o.anime ? 0x3a1a1a : female ? 0xc25a68 : 0xa0544c, null, doll ? 0.2 : female ? 0.35 : 0.5),
      iris: o.anime ? std(o.eyes || 0x3a6ad8, null, 0.3, { emissive: o.eyes || 0x3a6ad8, emissiveIntensity: 0.35 }) : std(o.eyes || (female ? 0x3a5a7a : 0x4a3220), null, 0.25),
      anime: !!o.anime, female, gear: o.mask && o.mask !== 'porcelain' ? 'none' : gearId, grim, mask: o.mask, // a mask takes the place of headgear
      skirt: o.skirt ? std(0xffffff, SS.fabricTex(grit(o.skirt), sp, sp === 'gown' ? 1.4 : 0, W), sp === 'gown' ? 0.4 : 0.85, sp === 'rags' || sp === 'widowskirt' ? { side: THREE.DoubleSide, alphaTest: 0.5 } : { side: THREE.DoubleSide }) : null, skirtLen: o.skirtLen,
      belt: o.anime || o.skirt || o.top[1] === 'overalls' || o.top[1] === 'trench' || o.top[1] === 'gravedigger' ? null : std(0x2a1e16, null, 0.5),
    });
    if (o.adorn) for (const a of o.adorn) SS.buildAdorn(a, body.J, o, grit);
    return body;
  };

  // ---------- Gothic: capes and collars worn on the body ----------
  SS.buildAdorn = function (kind, J, o, grit) {
    const add = (p, g, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const me = new THREE.Mesh(g, mat); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); me.castShadow = true; p.add(me); return me; };
    const back = [Math.PI / 2 + 0.2, Math.PI - 0.4]; // the back half of a cylinder (the body faces +z)
    if (kind === 'cape') { // a long cape from the shoulders to the calves, blood-red silk inside, and a tall stiff collar standing up behind the head
      const out = std(0xffffff, SS.fabricTex(grit(o.top[0]), 'plain', 0, 0.6), 0.55, { side: THREE.FrontSide });
      const lin = std(o.lining || 0x6a0a14, null, 0.3, { side: THREE.BackSide });
      const capeG = geo('adCape', () => { const g = new THREE.CylinderGeometry(0.2, 0.36, 1.0, 20, 6, true, back[0], back[1]), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.3) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 18) * 0.012); } g.computeVertexNormals(); return g; });
      for (const m of [out, lin]) add(J.chest, capeG, m, 0, -0.48, -0.02);
      const colG = geo('adCollar', () => new THREE.CylinderGeometry(0.2, 0.12, 0.24, 18, 1, true, back[0] - 0.35, back[1] + 0.7));
      for (const m of [out, lin]) add(J.chest, colG, m, 0, 0.13, -0.005, -0.12);
      const clasp = std(0xb8bcc4, null, 0.25, { metalness: 0.9 });
      for (const sx of [-1, 1]) add(J.chest, geo('adClasp', () => new THREE.SphereGeometry(0.018, 10, 8)), clasp, sx * 0.13, 0.02, 0.09);
      add(J.chest, geo('adChain', () => new THREE.CylinderGeometry(0.004, 0.004, 0.26, 6).rotateZ(Math.PI / 2)), clasp, 0, 0.0, 0.11);
    }
    if (kind === 'feathers') { // a ruff of long black feathers round the shoulders, sticking out and down like a crow's hackles
      const fm = std(0x0e0e12, null, 0.35, { metalness: 0.3, emissive: 0x04080a, side: THREE.DoubleSide });
      const fg = geo('adFeather', () => new THREE.ConeGeometry(0.035, 0.22, 4).scale(1, 1, 0.25).translate(0, -0.11, 0));
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + ring * 0.14, r = 0.17 + ring * 0.03;
        const f = add(J.chest, fg, fm, Math.sin(a) * r, 0.06 - ring * 0.05, Math.cos(a) * r * 0.8);
        f.rotation.order = 'YXZ'; f.rotation.set(-0.42 - ring * 0.22 + rand(-0.1, 0.1), a, rand(-0.1, 0.1)); // out from the neck and down over the shoulders
      }
    }
  };

  // ---------- Nightmares: masks and faces that are not faces ----------
  let MK = null;
  const maskMats = () => MK || (MK = {
    burlap: std(0xffffff, SS.fabricTex(0x8a7050, 'burlap', 0.3), 1),
    straw: std(0xffffff, SS.fabricTex(0xc8a050, 'straw'), 1),
    leather: std(0x1c1612, null, 0.42),
    hat: std(0x121010, null, 0.7),
    glass: std(0x1a2a20, null, 0.05, { metalness: 0.6, emissive: 0x061008 }),
    brass: std(0xa08040, null, 0.3, { metalness: 0.85 }),
    dark: new THREE.MeshBasicMaterial({ color: 0x040302 }),
    rope: std(0x6a5432, null, 1),
    thread: std(0x1a120a, null, 1),
  });
  // a lumpy sack pulled over the head, tied at the neck
  const sackGeo = () => geo('sackG', () => {
    const g = new THREE.SphereGeometry(0.128, 22, 16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.045 * Math.sin(x * 61 + y * 23) * Math.cos(z * 47 - y * 31);
      const pinch = y < -0.05 ? 1 - Math.min(0.45, (-0.05 - y) * 5.5) : 1; // gathered under the chin
      p.setXYZ(i, x * k * pinch, y * k, z * k * pinch);
    }
    g.computeVertexNormals(); return g;
  });
  SS.buildMask = function (kind, head) {
    const M = maskMats(), add = (g, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const me = new THREE.Mesh(g, mat); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); me.scale.set(sx, sy, sz); me.castShadow = true; head.add(me); return me; };
    const ball = geo('mkBall', () => new THREE.SphereGeometry(1, 10, 8));
    const face = { porcelain: 1, veil: 1, gravehat: 1, crowcrown: 1, wimple: 1 }; // these frame the face instead of covering it
    if (!face[kind]) head.children.forEach((c) => { if (c.isMesh) c.visible = false; }); // the face (and its hair) is under the mask
    else if (kind === 'wimple') head.children.forEach((c) => { if (c.isMesh && c.userData.hair) c.visible = false; });
    if (kind === 'sack' || kind === 'scarecrow') {
      add(sackGeo(), M.burlap, 0, 0.022, 0.004);
      add(geo('mkRope', () => new THREE.TorusGeometry(0.064, 0.009, 6, 20)), M.rope, 0, -0.088, 0.0, Math.PI / 2 + 0.15);
      for (const s of [-1, 1]) add(ball, M.dark, s * 0.042, 0.03, 0.118, 0, 0, s * 0.2, 0.019, kind === 'sack' ? 0.012 : 0.016, 0.008); // eye holes
      if (kind === 'sack') for (let i = 0; i < 6; i++) add(geo('mkStitch', () => new THREE.BoxGeometry(0.003, 0.016, 0.003)), M.thread, -0.027 + i * 0.011, -0.04, 0.121, 0, 0, (i % 2 ? 1 : -1) * 0.5); // a sewn-shut mouth
      else { // a stitched grin from ear to ear, a straw hat, straw poking out at the neck
        for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; add(geo('mkStitch', () => new THREE.BoxGeometry(0.003, 0.016, 0.003)), M.thread, t * 0.052, -0.038 + t * t * 0.016, 0.118 - Math.abs(t) * 0.022, 0, t * 0.5, 0); }
        add(geo('mkBrim', () => new THREE.CylinderGeometry(0.21, 0.22, 0.012, 22)), M.straw, 0, 0.1, 0, -0.08);
        add(geo('mkCrown', () => new THREE.ConeGeometry(0.11, 0.13, 16)), M.straw, 0, 0.17, -0.01, -0.08);
        for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; add(geo('mkTuft', () => new THREE.ConeGeometry(0.006, 0.07, 4)), M.straw, Math.sin(a) * 0.06, -0.12, Math.cos(a) * 0.06, Math.PI + Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); }
      }
      return;
    }
    if (kind === 'plague') { // a leather hood, a long beak, round glass eyes, a wide-brimmed hat
      add(geo('mkHood', () => new THREE.SphereGeometry(0.127, 20, 14)), M.leather, 0, 0.016, -0.004, 0, 0, 0, 1, 1.05, 1);
      const beak = add(geo('mkBeak', () => new THREE.ConeGeometry(0.036, 0.2, 14).translate(0, 0.1, 0)), M.leather, 0, -0.012, 0.1, Math.PI / 2 + 0.32);
      beak.scale.set(1, 1, 0.8);
      for (const s of [-1, 1]) {
        add(geo('mkGog', () => new THREE.CylinderGeometry(0.022, 0.022, 0.016, 16).rotateX(Math.PI / 2)), M.brass, s * 0.04, 0.026, 0.112);
        add(geo('mkLens', () => new THREE.CircleGeometry(0.017, 16)), M.glass, s * 0.04, 0.026, 0.1205);
      }
      add(geo('mkHatBrim', () => new THREE.CylinderGeometry(0.2, 0.2, 0.01, 24)), M.hat, 0, 0.112, 0);
      add(geo('mkHatTop', () => new THREE.CylinderGeometry(0.098, 0.108, 0.11, 20)), M.hat, 0, 0.17, 0);
      add(geo('mkBand', () => new THREE.CylinderGeometry(0.109, 0.109, 0.02, 20, 1, true)), M.brass, 0, 0.125, 0);
    }
    if (kind === 'wrapped') { // the head wound round and round in old linen, a dark slit for the eyes with something glinting in it, a loose end hanging down the back
      const lin = M.linen || (M.linen = std(0xffffff, SS.fabricTex(0xc8b890, 'bandages', 0.5), 1)), lin2 = M.linen2 || (M.linen2 = std(0xffffff, SS.fabricTex(0xb8a880, 'bandages', 0.3), 1, { side: THREE.DoubleSide }));
      add(geo('mkWrap', () => new THREE.SphereGeometry(0.125, 22, 16)), lin, 0, 0.02, 0.002, 0, 0, 0, 1, 1.07, 1.03);
      add(ball, M.dark, 0, 0.028, 0.119, 0, 0, 0, 0.062, 0.011, 0.012);
      for (const s of [-1, 1]) add(ball, M.ember || (M.ember = new THREE.MeshBasicMaterial({ color: 0xd8a040 })), s * 0.033, 0.028, 0.1295, 0, 0, 0, 0.0055, 0.004, 0.0015);
      add(geo('mkTail', () => new THREE.PlaneGeometry(0.032, 0.2).translate(0, -0.1, 0)), lin2, 0.04, -0.03, -0.11, 0.25, 0.35, 0.1);
      return;
    }
    if (kind === 'stag') { // a stag's skull worn over the face, the antlers still on it, a ragged dark hood behind
      const bone = M.bone || (M.bone = std(0xffffff, SS.fabricTex(0xe0d4ba, 'plain', 0.35, 1), 0.6)), hood = M.hood || (M.hood = std(0xffffff, SS.fabricTex(0x1a1612, 'burlap', 0.2), 1));
      add(geo('mkHood2', () => new THREE.SphereGeometry(0.132, 20, 14)), hood, 0, 0.016, -0.014, 0, 0, 0, 1, 1.04, 1);
      add(geo('mkCran', () => new THREE.SphereGeometry(0.1, 18, 14)), bone, 0, 0.042, 0.04, 0, 0, 0, 0.92, 0.82, 1.0);
      add(geo('mkSnout', () => new THREE.CylinderGeometry(0.026, 0.05, 0.17, 14, 1).rotateX(Math.PI / 2)), bone, 0, -0.01, 0.148, 0.32, 0, 0, 0.85, 0.7, 1);
      for (const s of [-1, 1]) add(ball, M.dark, s * 0.054, 0.03, 0.11, 0, s * 0.5, 0, 0.022, 0.019, 0.012);
      add(ball, M.dark, 0, -0.043, 0.226, 0.3, 0, 0, 0.015, 0.009, 0.008);
      for (const s of [-1, 1]) SS.antler(head, bone, s, s * 0.05, 0.1, 0.02, 1.2);
    }
    // ---- gothic ----
    const open = (r, k) => geo('mkOpen' + r + k, () => new THREE.SphereGeometry(r, 22, 16, Math.PI / 2 + k, Math.PI * 2 - 2 * k, 0, Math.PI * 0.8)); // a hood round the head, open at the face
    if (kind === 'hangman') { // a black leather hood laced up the back, two ragged eye holes, a short cape over the shoulders
      const lea = M.hide || (M.hide = std(0x0e0b0a, null, 0.38));
      add(geo('mkHang', () => { const g = new THREE.SphereGeometry(0.13, 22, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.04) { const k = 1 + (-0.04 - y) * 0.6; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } g.computeVertexNormals(); return g; }), lea, 0, 0.018, 0, 0, 0, 0, 1, 1.08, 1.04);
      add(geo('mkHangCape', () => { const g = new THREE.CylinderGeometry(0.112, 0.2, 0.22, 24, 3, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + (0.11 - y) * 0.25 * Math.sin(a * 7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.85); if (y < 0) p.setY(i, y + Math.sin(a * 5) * 0.012); } g.computeVertexNormals(); return g; }), lea, 0, -0.18, 0);
      for (const s of [-1, 1]) { add(ball, M.dark, s * 0.042, 0.03, 0.122, 0, 0, s * 0.25, 0.024, 0.014, 0.01); add(ball, M.ember || (M.ember = new THREE.MeshBasicMaterial({ color: 0xd8a040 })), s * 0.042, 0.03, 0.127, 0, 0, 0, 0.004, 0.004, 0.002); }
      for (let i = 0; i < 6; i++) add(geo('mkLace', () => new THREE.BoxGeometry(0.03, 0.004, 0.004)), M.rope, 0, 0.1 - i * 0.03, -0.134, 0, 0, (i % 2 ? 1 : -1) * 0.5);
      return;
    }
    if (kind === 'gravehat') { // a battered wide hat pulled low, a filthy rag tied over the nose and mouth
      const felt = M.felt || (M.felt = std(0xffffff, SS.fabricTex(0x2a2620, 'burlap', 0), 0.95)), rag = M.rag || (M.rag = std(0xffffff, SS.fabricTex(0x3a3428, 'burlap', 0), 1, { side: THREE.DoubleSide }));
      add(geo('mkGBrim', () => { const g = new THREE.CylinderGeometry(0.23, 0.24, 0.012, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > 0.15) p.setY(i, p.getY(i) - (r - 0.15) * 0.5 * (1 + Math.sin(Math.atan2(z, x) * 3))); } g.computeVertexNormals(); return g; }), felt, 0, 0.1, 0.01, 0.08);
      add(geo('mkGCrown', () => new THREE.CylinderGeometry(0.1, 0.118, 0.12, 20)), felt, 0, 0.16, 0, 0.08, 0, 0.06);
      add(geo('mkGRag', () => new THREE.CylinderGeometry(0.128, 0.122, 0.075, 22, 1, true, -Math.PI / 2 - 0.3, Math.PI + 0.6)), rag, 0, -0.035, 0.004);
      add(geo('mkGTail', () => new THREE.PlaneGeometry(0.04, 0.16).translate(0, -0.08, 0)), rag, 0.03, -0.03, -0.12, 0.3, 0.3, 0.1);
      return;
    }
    if (kind === 'veil') { // a black lace veil over the face and down the back, held by a little comb of black roses
      const lace = M.lace || (M.lace = new THREE.MeshStandardMaterial({ color: 0x0c0a0e, roughness: 0.8, transparent: true, depthWrite: false, side: THREE.DoubleSide, map: SS.tex(128, 128, (x, s) => {
        x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 1; for (let i = -s; i < s * 2; i += 7) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + s * 0.5, s); x.moveTo(i, 0); x.lineTo(i - s * 0.5, s); x.stroke(); }
        x.lineWidth = 1.4; for (let i = 0; i < 18; i++) { const cx = rand(0, s), cy = rand(0, s); x.beginPath(); for (let a = 0; a < 12; a += 0.4) x.lineTo(cx + Math.cos(a) * a * 0.5, cy + Math.sin(a) * a * 0.5); x.stroke(); }
        x.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < s; i += 6) { x.beginPath(); x.arc(i + 3, s - 3, 3, 0, Math.PI * 2); x.fill(); }
      }) }));
      add(geo('mkVeilF', () => new THREE.SphereGeometry(0.142, 22, 14, Math.PI / 2 - 1.1 + Math.PI, 2.2, 0.15, Math.PI * 0.62)), lace, 0, 0.012, 0.004, 0, Math.PI, 0);
      add(geo('mkVeilB', () => { const g = new THREE.PlaneGeometry(0.3, 0.62, 4, 8).translate(0, -0.31, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + -p.getY(i) * 0.9)); return g; }), lace, 0, 0.11, -0.12, 0.18);
      const rose = M.rose || (M.rose = std(0x1a0206, null, 0.4, { emissive: 0x0a0002 })), leaf = M.leaf || (M.leaf = std(0x0e1a0c, null, 0.6));
      for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.45; add(geo('mkRose', () => new THREE.DodecahedronGeometry(0.022, 0)), rose, Math.sin(a) * 0.12, 0.11, -0.03 + Math.cos(a) * 0.02, i, i * 2, 0); add(ball, leaf, Math.sin(a) * 0.12 + 0.015, 0.1, -0.04, 0, 0, 0.6, 0.016, 0.005, 0.01); }
      return;
    }
    if (kind === 'crowcrown') { // a crow's skull worn on the brow, its beak over the forehead, a fan of black feathers rising behind like a crown
      const bone = M.bone || (M.bone = std(0xffffff, SS.fabricTex(0xe0d4ba, 'plain', 0.35, 1), 0.6));
      add(geo('mkCrowSk', () => new THREE.SphereGeometry(0.04, 14, 10)), bone, 0, 0.115, 0.07, 0, 0, 0, 1, 0.8, 1.1);
      add(geo('mkCrowBk', () => new THREE.ConeGeometry(0.018, 0.1, 10).translate(0, 0.05, 0)), bone, 0, 0.11, 0.105, Math.PI / 2 + 0.45);
      for (const s of [-1, 1]) add(ball, M.dark, s * 0.022, 0.122, 0.098, 0, 0, 0, 0.009, 0.008, 0.006);
      const fm = M.crowF || (M.crowF = std(0x0c0c10, null, 0.35, { metalness: 0.3, emissive: 0x04080a, side: THREE.DoubleSide }));
      const fg = geo('mkCrowF', () => new THREE.ConeGeometry(0.024, 0.24, 4).scale(1, 1, 0.25).translate(0, 0.12, 0));
      for (let i = 0; i < 11; i++) { const t = (i - 5) / 5; add(fg, fm, t * 0.09, 0.09, -0.02 - Math.abs(t) * 0.02, -0.25, 0, -t * 0.75); }
      add(geo('mkBand2', () => new THREE.TorusGeometry(0.118, 0.008, 6, 26)), fm, 0, 0.07, 0, Math.PI / 2 + 0.25);
      return;
    }
    if (kind === 'wimple') { // a white coif tight round the face, a black veil over it falling down the back
      const white = M.coif || (M.coif = std(0xe8e4da, null, 0.85, { side: THREE.DoubleSide })), black = M.nunV || (M.nunV = std(0xffffff, SS.fabricTex(0x0c0c0e, 'plain', 0, 0.4), 0.8, { side: THREE.DoubleSide }));
      add(open(0.128, 0.8), white, 0, 0.004, 0.004, 0, 0, 0, 1, 1.06, 1.04);
      add(geo('mkBib', () => new THREE.CylinderGeometry(0.098, 0.17, 0.15, 24, 1, true)), white, 0, -0.16, 0.005);
      add(open(0.142, 1.0), black, 0, 0.02, -0.004, -0.08, 0, 0, 1, 1.04, 1.06);
      add(geo('mkNunTail', () => { const g = new THREE.CylinderGeometry(0.135, 0.19, 0.36, 16, 3, true, Math.PI / 2 + 0.35, Math.PI - 0.7); g.translate(0, -0.18, 0); return g; }), black, 0, -0.02, 0.0, -0.06);
      return;
    }
    if (kind === 'saint') { // a gilded mask, cracked, eyes shut, black tears running from them; a pale hood; a halo of nails behind the head
      const gold = M.gold2 || (M.gold2 = std(0xc89838, null, 0.28, { metalness: 0.85, emissive: 0x1a1004 })), cloth = M.saintC || (M.saintC = std(0xffffff, SS.fabricTex(0xb8ac90, 'plain', 0, 0.9), 0.9, { side: THREE.DoubleSide }));
      add(geo('mkSaint', () => new THREE.SphereGeometry(0.124, 22, 16, Math.PI / 2 + Math.PI - 1.15, 2.3, 0.3, Math.PI * 0.62)), gold, 0, 0.004, 0.006, 0, Math.PI, 0, 1, 1.12, 1.02);
      add(open(0.138, 1.05), cloth, 0, 0.018, -0.006, 0, 0, 0, 1, 1.08, 1.04);
      add(geo('mkSaintCape', () => new THREE.CylinderGeometry(0.105, 0.17, 0.16, 22, 1, true)), cloth, 0, -0.16, 0.0);
      const tar = M.tar || (M.tar = std(0x060404, null, 0.15));
      for (const s of [-1, 1]) { add(ball, tar, s * 0.04, 0.03, 0.123, 0, 0, s * 0.15, 0.022, 0.0035, 0.004); add(geo('mkTear', () => new THREE.BoxGeometry(0.006, 0.09, 0.004).translate(0, -0.045, 0)), tar, s * 0.042, 0.026, 0.121, -0.15, 0, s * 0.05); }
      add(geo('mkCrack', () => new THREE.BoxGeometry(0.002, 0.08, 0.003)), tar, 0.018, 0.07, 0.112, -0.5, 0, 0.5);
      add(geo('mkHalo', () => new THREE.TorusGeometry(0.2, 0.008, 6, 36)), gold, 0, 0.05, -0.12);
      const nail = M.nail || (M.nail = std(0x3a3632, null, 0.45, { metalness: 0.7 }));
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; add(geo('mkNail', () => new THREE.ConeGeometry(0.006, 0.08, 5).translate(0, 0.04, 0)), nail, Math.cos(a) * 0.2, 0.05 + Math.sin(a) * 0.2, -0.12, 0, 0, a - Math.PI / 2); }
      return;
    }
  };
  // a porcelain doll: glazed white, hairline cracks, a chip off one cheek
  SS.porcelainTex = () => SS.tex(128, 128, (x, s) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s);
    blob(x, s * 0.3, s * 0.55, s * 0.12, '255,150,150', 0.25); blob(x, s * 0.7, s * 0.55, s * 0.12, '255,150,150', 0.25);
    x.strokeStyle = 'rgba(40,30,30,0.7)'; x.lineCap = 'round';
    for (let i = 0; i < 9; i++) { x.lineWidth = rand(0.5, 1.1); vein(x, rand(0, s), rand(0, s), rand(0, 7), rand(14, 40), rand(0.5, 1), 2); }
    x.fillStyle = 'rgba(120,100,90,0.5)'; x.beginPath(); x.moveTo(s * 0.6, s * 0.6); x.lineTo(s * 0.66, s * 0.58); x.lineTo(s * 0.68, s * 0.66); x.lineTo(s * 0.62, s * 0.68); x.fill();
    grain(x, s, s, 6);
  });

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
      shoe: std(0xffffff, null, 0.75, { vertexColors: true }), shoeCols: [0x1a1a1a, 0x3a2a1e, 0x2e2a26],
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
      skin, top, sleeve: type === 'abom' ? B.stitch2 : top, fore: type === 'abom' ? B.stitch2 : shortSleeve ? skin : top, legs, shoe: Z.shoe, shoeColor: pick(Z.shoeCols), hand: hand || skin,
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
        const claw = new THREE.Mesh(handGeo(s, 'claw'), Z.blood); claw.position.y = -0.32; claw.scale.set(1, 1.6, 1); el.add(claw);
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
})(window.SS);
