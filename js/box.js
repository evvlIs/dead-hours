// DEAD HOURS — the Mystery Box. Spend points at the box: the lid creaks open, a warped music box plays and guns flicker
// above it faster than you can read them, slowing down until one stays. Take it before it sinks back into the box.
// Sometimes a grinning doll pops out instead: you get your points back and the box vanishes to another spot on the map.
// In co-op the player who opens it rolls the result and tells everyone, so all players see the same show.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, S = 2;
  const clamp01 = (t) => Math.min(1, Math.max(0, t));
  const ease = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const OPEN = 0.55, CYCLE = 4.2, READY = 12, CLOSE = 0.6, DOLL = 6.2;
  const BW = 1.5, BH = 0.62, BD = 0.72;
  // what this box can give: the standard pool plus the wonder weapon of the current map (only ever found here)
  SS.boxPool = (g) => { const p = Object.assign({}, SS.BOX.pool), w = SS.wonderFor(g.map.id); if (w) p[w] = SS.BOX.wonder; return p; };

  // ---------------- every map dresses its box differently ----------------
  // paint: the chest's skin; mark: the painted "?" (dark) and how it glows; glow: the light, beam and halo colour;
  // trim: feet, lock and bands; lid: flat or a domed trunk lid; props: what stands round it on the floor; extra: a few
  // pieces of its own (straps, a ribbon, horns...)
  const planks = (r, g, b, band = '#34343a', rivet = '#5a5a62') => (x, w, h) => {
    x.fillStyle = '#1a120c'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 21) { x.fillStyle = `rgb(${rand(r[0], r[1]) | 0},${rand(g[0], g[1]) | 0},${rand(b[0], b[1]) | 0})`; x.fillRect(0, y, w, 19); x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(0, y + 19, w, 2); }
    for (let i = 0; i < 50; i++) { x.strokeStyle = 'rgba(0,0,0,0.22)'; x.beginPath(); const y = rand(0, h); x.moveTo(0, y); x.lineTo(w, y + rand(-3, 3)); x.stroke(); }
    if (!band) return;
    x.fillStyle = band; x.fillRect(0, 0, w, 9); x.fillRect(0, h - 9, w, 9); x.fillRect(w * 0.06, 0, 11, h); x.fillRect(w * 0.94 - 11, 0, 11, h);
    x.fillStyle = rivet; for (const bx of [w * 0.06 + 5.5, w * 0.94 - 5.5]) for (let y = 16; y < h; y += 24) { x.beginPath(); x.arc(bx, y, 2.6, 0, 7); x.fill(); }
  };
  const blots = (x, w, h, n, col) => { for (let i = 0; i < n; i++) { x.fillStyle = col(); x.beginPath(); x.ellipse(rand(0, w), rand(0, h), rand(4, 14), rand(3, 9), rand(0, 3), 0, 7); x.fill(); } };
  const blood = (x, w, h, n = 5) => blots(x, w, h, n, () => `rgba(70,0,0,${rand(0.4, 0.8)})`);
  const grit = (x, w, h, n = 500) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.12})`; x.fillRect(rand(0, w), rand(0, h), 2, 2); } };
  const STYLES = {
    mansion: { paint: (x, w, h) => { planks([38, 58], [24, 34], [16, 22])(x, w, h); blood(x, w, h); }, mark: ['#5a0a10', '#ff2a3a'], glow: 0xb040ff, q: '#ff4050', trim: [0x2a2a2e, 0.7], props: 'candles' },
    school: { // a dented army-green footlocker, stencilled, chalk scribbles on it
      paint: (x, w, h) => { x.fillStyle = '#3e4a2c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, i * 22 + 8, w, 2); } x.fillStyle = '#8a8a7a'; x.fillRect(0, 0, w, 7); x.fillRect(0, h - 7, w, 7);
        x.strokeStyle = 'rgba(230,230,220,0.55)'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(rand(0, w), rand(0, h)); for (let k = 0; k < 4; k++) x.lineTo(rand(0, w), rand(0, h)); x.stroke(); }
        x.font = 'bold 12px "Special Elite", monospace'; x.fillStyle = 'rgba(220,220,200,0.7)'; x.fillText('PROPERTY OF ROOM 13', 70, 18); blots(x, w, h, 8, () => `rgba(110,60,20,${rand(0.3, 0.6)})`); grit(x, w, h); },
      mark: ['#c8c8b0', '#9aff70'], font: 'bold 74px "Special Elite", monospace', glow: 0x7aff60, q: '#9aff70', trim: [0x6a6a60, 0.6], props: 'books' },
    forest: { // an old hunter's chest gone green with moss, carved with runes
      paint: (x, w, h) => { planks([40, 52], [34, 44], [20, 26], '#2a2a22', '#4a4a3a')(x, w, h); blots(x, w, h, 26, () => `rgba(${rand(40, 70) | 0},${rand(80, 110) | 0},${rand(30, 50) | 0},${rand(0.4, 0.8)})`); x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { const cx = 30 + i * 40; x.beginPath(); x.moveTo(cx, 96); x.lineTo(cx, 116); x.moveTo(cx - 6, 102); x.lineTo(cx + 6, 110); x.stroke(); } },
      mark: ['#1a2a10', '#b8ff9a'], glow: 0x9dff8a, q: '#b8ff9a', trim: [0x3a3a30, 0.5], props: 'mushrooms' },
    town: { // a rusted steel tool chest with hazard stripes
      paint: (x, w, h) => { x.fillStyle = '#5a2a1a'; x.fillRect(0, 0, w, h); for (let i = -h; i < w; i += 26) { x.fillStyle = '#c8a020'; x.beginPath(); x.moveTo(i, h); x.lineTo(i + 13, h); x.lineTo(i + 13 + 14, h - 14); x.lineTo(i + 14, h - 14); x.fill(); } x.fillStyle = '#111'; x.fillRect(0, h - 15, w, 1);
        blots(x, w, h, 16, () => `rgba(${rand(110, 150) | 0},${rand(50, 70) | 0},20,${rand(0.4, 0.8)})`); x.fillStyle = '#3a3a3a'; for (const bx of [12, w - 12]) for (let y = 10; y < h - 16; y += 18) { x.beginPath(); x.arc(bx, y, 3, 0, 7); x.fill(); } grit(x, w, h); },
      mark: ['#e8d8b8', '#ffa040'], font: 'bold 76px Oswald, sans-serif', glow: 0xff8a30, q: '#ffa040', trim: [0x4a4a4a, 0.7], props: 'flares' },
    sakura: { // black lacquer, gold corner fittings, a red crest
      paint: (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a0a0c'); gr.addColorStop(1, '#050203'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(0, 8, w, 6);
        x.fillStyle = '#c8a040'; for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h]]) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + (cx ? -24 : 24), cy); x.lineTo(cx, cy + (cy ? -24 : 24)); x.fill(); }
        x.strokeStyle = '#c8a040'; x.lineWidth = 2; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#8a1018'; x.beginPath(); x.arc(w / 2, h / 2, 16, 0, 7); x.fill(); },
      mark: ['#c8a040', '#ff8ad0'], font: 'bold 72px "Yu Mincho", "MS Mincho", Georgia, serif', glow: 0xff70c0, q: '#ff8ad0', trim: [0xc8a040, 0.85], props: 'lanterns' },
    carnival: { // a circus trunk: red and cream stripes, gold stars, brass corners
      paint: (x, w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#e8dcc0' : '#a81a24'; x.fillRect((i * w) / 12, 0, w / 12 + 1, h); } x.fillStyle = '#2a3a8a'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14);
        x.fillStyle = '#e8c040'; for (let i = 0; i < 8; i++) { const cx = 16 + i * 32, cy = 7; x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 2.5 : 6; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.fill(); }
        blots(x, w, h, 10, () => `rgba(40,20,10,${rand(0.2, 0.4)})`); grit(x, w, h); },
      mark: ['#1a0a20', '#ffd040'], font: 'bold 80px "Pirata One", Georgia, serif', glow: 0xffc040, q: '#ffd040', trim: [0xd8a838, 0.8], lid: 'dome', props: 'bulbs' },
    abattoir: { // a stained steel meat crate with bloody handprints
      paint: (x, w, h) => { x.fillStyle = '#6a6e70'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(255,255,255,0.08)'; x.beginPath(); const y = rand(0, h); x.moveTo(rand(0, w), y); x.lineTo(rand(0, w), y + rand(-4, 4)); x.stroke(); }
        blood(x, w, h, 14); for (let i = 0; i < 3; i++) { const cx = rand(20, w - 20), cy = rand(30, h - 20); x.fillStyle = 'rgba(110,0,0,0.75)'; x.beginPath(); x.ellipse(cx, cy, 9, 11, 0, 0, 7); x.fill(); for (let f = 0; f < 4; f++) x.fillRect(cx - 9 + f * 5, cy - 22, 3.5, 12); }
        for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(90,0,0,0.6)'; x.fillRect(rand(0, w), rand(0, h * 0.5), 2, rand(10, 50)); } grit(x, w, h); },
      mark: ['#3a0006', '#ff3030'], glow: 0xff3030, q: '#ff3a3a', trim: [0x8a8e90, 0.8], props: 'candles', flame: 0xff4a2a },
    asylum: { // a padded trunk in dirty white canvas, leather straps and buckles
      paint: (x, w, h) => { x.fillStyle = '#5a584c'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(20,18,14,0.7)'; x.lineWidth = 1.5; for (let i = -h; i < w + h; i += 20) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); }
        x.fillStyle = '#3a2618'; for (const bx of [w * 0.22, w * 0.78]) { x.fillRect(bx - 8, 0, 16, h); x.fillStyle = '#b8b0a0'; x.fillRect(bx - 9, h * 0.6, 18, 10); x.fillStyle = '#3a2618'; } blots(x, w, h, 10, () => `rgba(120,100,60,${rand(0.2, 0.4)})`); grit(x, w, h); },
      mark: ['#141420', '#80c0ff'], font: 'bold 76px "Special Elite", monospace', glow: 0x60a8ff, q: '#80c0ff', trim: [0x8a8a8a, 0.6], props: 'pills' },
    hellmouth: { // blackened iron with lava glowing through the cracks
      paint: (x, w, h) => { x.fillStyle = '#141010'; x.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(60,40,30,${rand(0.2, 0.5)})`; x.fillRect(rand(0, w), rand(0, h), rand(4, 20), rand(2, 6)); } x.fillStyle = '#2a2020'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10); },
      glowPaint: (x, w, h) => { x.strokeStyle = '#ff6a10'; x.lineWidth = 2; for (let i = 0; i < 7; i++) { x.beginPath(); let px = rand(0, w), py = rand(0, h); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += rand(-18, 18); py += rand(-12, 12); x.lineTo(px, py); } x.stroke(); } },
      mark: ['#2a0a04', '#ff7a1a'], glow: 0xff5a10, q: '#ff7a20', trim: [0x1a1414, 0.8], props: 'skulls' },
    gehenna: { // an ossuary box: rows of skulls and bones set in old mortar
      paint: (x, w, h) => { x.fillStyle = '#2a1a14'; x.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const cx = 14 + c * 29 + (r % 2) * 14, cy = 22 + r * 40; x.fillStyle = '#c8b898'; x.beginPath(); x.arc(cx, cy, 11, 0, 7); x.fill(); x.fillRect(cx - 6, cy + 6, 12, 7); x.fillStyle = '#1a0e0a'; x.beginPath(); x.arc(cx - 4, cy, 3, 0, 7); x.arc(cx + 4, cy, 3, 0, 7); x.fill(); } blood(x, w, h, 6); },
      mark: ['#4a0a0a', '#ff2a50'], glow: 0xff2050, q: '#ff3a5a', trim: [0x6a5a4a, 0.4], props: 'skulls', flame: 0xff2a40 },
    ravenmoor: { // a silver reliquary furred with frost
      paint: (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#6a7480'); gr.addColorStop(0.5, '#a8b4c0'); gr.addColorStop(1, '#4a525c'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(30,34,40,0.6)'; x.lineWidth = 2; for (let i = 0; i < 4; i++) x.strokeRect(10 + i * 62, 12, 52, h - 24);
        for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(230,245,255,${rand(0.1, 0.5)})`; x.fillRect(rand(0, w), rand(0, h) * (Math.random() < 0.6 ? 0.3 : 1), 1.5, 1.5); } },
      mark: ['#2a3440', '#b0f0ff'], font: 'bold 78px Cinzel, Georgia, serif', glow: 0x9fe8ff, q: '#b0f0ff', trim: [0xb8c4d0, 0.9], lid: 'dome', props: 'candles', flame: 0x9fe8ff },
    nattmark: { // a carved Norse chest: dark wood, knotwork, iron straps
      paint: (x, w, h) => { planks([30, 40], [22, 30], [16, 22], '#2a2a2e', '#6a6a70')(x, w, h); x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 3; for (let i = 0; i < 10; i++) { const cx = 24 + i * 23; x.beginPath(); x.moveTo(cx - 10, 110); x.bezierCurveTo(cx - 5, 92, cx + 5, 128, cx + 10, 110); x.stroke(); x.beginPath(); x.moveTo(cx - 10, 18); x.bezierCurveTo(cx - 5, 36, cx + 5, 0, cx + 10, 18); x.stroke(); } },
      mark: ['#0a1a14', '#8affd0'], font: 'bold 78px Cinzel, Georgia, serif', glow: 0x8affd0, q: '#8affd0', trim: [0x3a3a40, 0.7], props: 'candles', flame: 0xffc070 },
    kaltenberg: { // a wrapped present the size of a coffin, its paper torn
      paint: (x, w, h) => { x.fillStyle = '#5a0a10'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(230,220,200,0.35)'; x.lineWidth = 1.5; for (let y = 12; y < h; y += 28) for (let xx = (y / 28) % 2 ? 26 : 12; xx < w; xx += 30) for (let a = 0; a < 3; a++) { const an = (a * Math.PI) / 3; x.beginPath(); x.moveTo(xx - Math.cos(an) * 6, y - Math.sin(an) * 6); x.lineTo(xx + Math.cos(an) * 6, y + Math.sin(an) * 6); x.stroke(); }
        x.fillStyle = '#c8a040'; x.fillRect(w / 2 - 9, 0, 18, h); x.fillStyle = '#1a1008'; for (let i = 0; i < 4; i++) x.fillRect(rand(0, w), rand(0, h), rand(10, 30), rand(4, 10)); },
      mark: ['#e8dcc0', '#d8ecff'], glow: 0xd0e8ff, q: '#e8f4ff', trim: [0xc8a040, 0.8], props: 'presents' },
    slackwater: { // a white cool box off a boat, taped shut, stencilled, with a wet ring round the bottom
      paint: (x, w, h) => { x.fillStyle = '#9ca8a4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(60,80,76,.16)' : 'rgba(230,240,236,.14)'; x.fillRect(rand(0, w), rand(0, h), rand(3, 40), 1.4); } const g = x.createLinearGradient(0, h * 0.6, 0, h); g.addColorStop(0, 'rgba(20,40,40,0)'); g.addColorStop(1, 'rgba(14,34,34,.75)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#1c5a58'; x.fillRect(0, h * 0.14, w, h * 0.09); x.fillRect(0, h * 0.26, w, 3);
        x.save(); x.translate(w * 0.5, h * 0.5); x.rotate(-0.05); x.fillStyle = 'rgba(150,160,164,.75)'; x.fillRect(-w, h * 0.16, w * 2, h * 0.13); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(-w, h * 0.17, w * 2, 2); x.restore(); x.fillStyle = 'rgba(110,16,18,.6)'; for (let i = 0; i < 5; i++) { const a = rand(w * 0.6, w * 0.95); x.fillRect(a, h * 0.02, rand(2, 4), rand(h * 0.1, h * 0.5)); }
        x.font = `bold ${h * 0.13 | 0}px Oswald, sans-serif`; x.fillStyle = 'rgba(16,40,42,.85)'; x.fillText('KEEP ON ICE', w * 0.04, h * 0.5); },
      mark: ['#12383a', '#70fff0'], font: 'bold 78px Oswald, sans-serif', glow: 0x48e8e0, q: '#a0fff4', trim: [0x8a9498, 0.7], props: 'ice' },
    juniper: { // a parcel that has been round the world and come back: brown paper, string, stamps, RETURN TO SENDER
      paint: (x, w, h) => { x.fillStyle = '#6e5232'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '150,120,80' : '40,26,12'},${Math.random() * 0.22})`; x.fillRect(rand(0, w), rand(0, h), rand(4, 26), 1.2); } for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(30,20,10,${rand(0.15, 0.4)})`; x.lineWidth = rand(1, 2); x.beginPath(); const a = rand(0, w), b = rand(0, h); x.moveTo(a, b); x.lineTo(a + rand(-60, 60), b + rand(-40, 40)); x.stroke(); }
        for (let i = 0; i < w / 14; i++) { x.fillStyle = i % 2 ? '#8a1c1c' : '#1e3458'; for (const y of [0, h - 9]) { x.beginPath(); x.moveTo(i * 14, y); x.lineTo(i * 14 + 9, y); x.lineTo(i * 14 + 5, y + 9); x.lineTo(i * 14 - 4, y + 9); x.fill(); } }
        for (const [a, b, c] of [[w * 0.84, h * 0.24, '#8a2a24'], [w * 0.76, h * 0.25, '#2c5a44'], [w * 0.9, h * 0.5, '#8a6a24']]) { x.fillStyle = '#d8ccb0'; x.fillRect(a - 12, b - 15, 24, 30); x.fillStyle = c; x.fillRect(a - 9, b - 12, 18, 24); } x.strokeStyle = 'rgba(16,12,10,.7)'; x.lineWidth = 2; for (const r of [15, 19]) { x.beginPath(); x.arc(w * 0.72, h * 0.34, r, 0, 7); x.stroke(); } x.save(); x.translate(w * 0.22, h * 0.72); x.rotate(-0.12); x.strokeStyle = x.fillStyle = 'rgba(150,24,20,.85)'; x.lineWidth = 2.5; x.strokeRect(-46, -13, 92, 26); x.font = 'bold 12px Oswald, sans-serif'; x.textAlign = 'center'; x.fillText('RETURN TO SENDER', 0, 5, 84); x.restore(); x.textAlign = 'left'; x.fillStyle = '#c8b080'; x.fillRect(w * 0.36, 0, 4, h); x.fillRect(w * 0.64, 0, 4, h); },
      mark: ['#e8dcc0', '#ffb45a'], font: 'bold 78px Oswald, sans-serif', glow: 0xff9a4a, q: '#ffb45a', trim: [0x5a4224, 0.2], props: 'presents' },
    bayou: { // a passenger's steamer trunk: oilcloth over pine slats, brass corners, luggage labels faded past reading, the river's mud up its side
      paint: (x, w, h) => { x.fillStyle = '#3a2a1c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '90,70,50' : '20,14,8'},${Math.random() * 0.3})`; x.fillRect(rand(0, w), rand(0, h), rand(2, 8), 1.5); }
        x.fillStyle = '#6a4a2a'; for (const bx of [w * 0.16, w * 0.5, w * 0.84]) x.fillRect(bx - 7, 0, 14, h); x.fillRect(0, 10, w, 10); x.fillRect(0, h - 20, w, 10);
        x.fillStyle = '#b8903e'; for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h]]) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + (cx ? -20 : 20), cy); x.lineTo(cx, cy + (cy ? -20 : 20)); x.fill(); }
        for (const [lx, ly, c] of [[w * 0.34, 30, '#c8b890'], [w * 0.6, 100, '#8a2a20'], [w * 0.74, 28, '#2a4a6a']]) { x.fillStyle = c; x.beginPath(); x.ellipse(lx, ly, 18, 11, rand(-0.3, 0.3), 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(lx - 10, ly - 2, 20, 1.5); x.fillRect(lx - 8, ly + 2, 16, 1.5); }
        const gr = x.createLinearGradient(0, h * 0.55, 0, h); gr.addColorStop(0, 'rgba(40,46,30,0)'); gr.addColorStop(1, 'rgba(40,46,30,0.75)'); x.fillStyle = gr; x.fillRect(0, h * 0.55, w, h * 0.45); grit(x, w, h); },
      mark: ['#1a1008', '#c8ff6a'], font: 'bold 78px "Pirata One", Georgia, serif', glow: 0xb8ff60, q: '#c8ff6a', trim: [0xb8903e, 0.8], lid: 'dome', props: 'candles', flame: 0xffb060 },
  };
  for (const k in STYLES) STYLES[k].id = k;
  const byStyle = { vesper: 'mansion', carnival: 'carnival', sakura: 'sakura', gakuen: 'sakura', tasogare: 'sakura', harvest: 'town', hell: 'hellmouth', nordic: 'nattmark', city: 'nattmark', town: 'town' };
  SS.boxStyle = (map) => STYLES[map.id] || STYLES[byStyle[map.theme && map.theme.style]] || STYLES.mansion;
  // the chest's skin and its emissive copy (only the glowing marks)
  function chestTex(st, glow) {
    return SS.tex(256, 128, (x, w, h) => {
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); if (st.glowPaint) st.glowPaint(x, w, h); }
      else st.paint(x, w, h);
      x.font = st.font || 'bold 80px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = glow ? st.mark[1] : st.mark[0];
      x.fillText('?', w * 0.3, h * 0.56); x.fillText('?', w * 0.7, h * 0.56);
    });
  }

  class MysteryBox {
    constructor(g) {
      this.g = g; this.state = 'idle'; this.t = 0; this.clock = 0; this.uses = 0; this.near = false;
      this.spots = g.boxSpots.map(({ c, r }) => ({ c, r, ry: this.facing(c, r) }));
      const st = g.start, d = (s) => Math.hypot(s.c - st.c, s.r - st.r);
      this.spot = this.spots.reduce((b, s, i) => (d(s) < d(this.spots[b]) ? i : b), 0); // starts next to the players
      this.build();
      this.place(this.spot);
    }
    // turn the box so its back is against the nearest wall
    facing(c, r) {
      const g = this.g, wall = (cc, rr) => '#hjkg'.includes(g.tile(cc, rr));
      if (wall(c, r - 1)) return 0;
      if (wall(c, r + 1)) return Math.PI;
      if (wall(c - 1, r)) return Math.PI / 2;
      if (wall(c + 1, r)) return -Math.PI / 2;
      return 0;
    }
    build() {
      const g = this.g, root = this.root = new THREE.Group(), st = this.style = SS.boxStyle(g.map);
      const mat = SS.std(0xffffff, chestTex(st, false), st.lid === 'dome' ? 0.55 : 0.8, { emissive: 0xffffff, emissiveMap: chestTex(st, true), emissiveIntensity: 1 });
      this.mat = mat;
      const body = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, BD).translate(0, BH / 2 + 0.06, 0), mat); body.castShadow = true; body.receiveShadow = true; root.add(body);
      const iron = SS.std(st.trim[0], null, 0.4, { metalness: st.trim[1] });
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), iron); f.position.set(a * (BW / 2 - 0.06), 0.04, b * (BD / 2 - 0.06)); root.add(f); }
      // the lid hinges at the back edge: a flat plank lid, or the rounded lid of a trunk
      this.lid = new THREE.Group(); this.lid.position.set(0, BH + 0.06, -BD / 2); root.add(this.lid);
      const lidGeo = st.lid === 'dome' ? new THREE.CylinderGeometry(BD / 2 + 0.02, BD / 2 + 0.02, BW + 0.04, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.55, 1).translate(0, 0, BD / 2) : new THREE.BoxGeometry(BW + 0.04, 0.1, BD + 0.04).translate(0, 0.05, BD / 2);
      const lidMesh = new THREE.Mesh(lidGeo, mat); lidMesh.castShadow = true; this.lid.add(lidMesh);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.04), SS.std(0x8a7030, null, 0.3, { metalness: 0.8 })); lock.position.set(0, -0.02, BD + 0.03); this.lid.add(lock);
      if (st.lid === 'dome') for (const s of [-1, 1]) { const band = new THREE.Mesh(new THREE.TorusGeometry(BD / 2 + 0.03, 0.018, 6, 20, Math.PI), iron); band.rotation.y = Math.PI / 2; band.scale.set(1, 0.55, 1); band.position.set(s * (BW / 2 - 0.12), 0, BD / 2); this.lid.add(band); } // brass bands over the dome
      this.extras(st, root, iron);
      // light inside: the map's own glow floods out when it opens
      const gc = new THREE.Color(st.glow);
      this.glowMat = new THREE.MeshBasicMaterial({ color: gc.clone().lerp(new THREE.Color(0xffffff), 0.15), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.12, BD - 0.12).rotateX(-Math.PI / 2), this.glowMat); glow.position.y = BH + 0.04; root.add(glow);
      this.light = new THREE.PointLight(st.glow, 0.7, 7, 2); this.light.position.set(0, 1.1, 0.3); g.scene.add(this.light); // in the scene, not the root: hiding the box must not change the light count (that recompiles every shader and freezes the game)
      // a tall faint beam so you can find the box from across the map
      this.beamMat = new THREE.MeshBasicMaterial({ color: gc.clone().multiplyScalar(0.9), transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.6, 18, 16, 1, true), this.beamMat); beam.position.y = 9; root.add(beam); this.beam = beam;
      // a floating question mark in the map's colour
      const qTex = SS.tex(64, 64, (x, s) => { x.font = 'bold 56px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = st.q; x.shadowBlur = 12; x.fillStyle = st.q; x.fillText('?', s / 2, s / 2 + 3); });
      this.q = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, transparent: true, depthWrite: false, fog: false })); this.q.scale.setScalar(0.55); this.q.position.y = 1.5; root.add(this.q);
      this.flames = [];
      this.props(st, root);
      // what floats out of the box: every possible gun (for the spin) and a doll
      this.disp = new THREE.Group(); this.disp.position.y = 0.6; this.disp.visible = false; root.add(this.disp);
      this.models = {};
      for (const type of Object.keys(SS.boxPool(g))) { // every gun it can give, including this map's wonder weapon
        const m = SS.buildGun(type, 0); m.rotation.y = Math.PI / 2; m.scale.setScalar(1.45); m.visible = false; this.disp.add(m); this.models[type] = m;
      }
      this.doll = this.buildDoll(); this.doll.visible = false; this.disp.add(this.doll);
      this.ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      this.ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.46, 32), this.ringMat); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = -0.12; this.disp.add(this.ring);
      g.scene.add(root);
    }
    // a few pieces of each map's own on the chest itself (the lid group moves with the lid)
    extras(st, root, iron) {
      const lid = this.lid, R = BD / 2 + 0.02, dome = st.lid === 'dome';
      const top = (z) => (dome ? 0.55 * Math.sqrt(Math.max(0, R * R - (z - BD / 2) * (z - BD / 2))) : 0.1); // height of the lid's top at depth z
      const add = (par, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); par.add(m); return m; };
      const handles = (mat) => { for (const s of [-1, 1]) add(root, new THREE.TorusGeometry(0.07, 0.014, 6, 14), mat, s * (BW / 2 + 0.02), 0.44, 0, 0, Math.PI / 2, 0); };
      switch (st.id) {
        case 'carnival': { // a gilded star on top and brass caps on the corners
          const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.045 : 0.11; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
          const gold = SS.std(0xffd040, null, 0.25, { metalness: 0.9, emissive: 0x5a3a00, emissiveIntensity: 0.6, plain: true });
          add(lid, new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015), gold, 0, top(BD / 2) + 0.1, BD / 2);
          for (const a of [-1, 1]) for (const b of [-1, 1]) add(root, new THREE.BoxGeometry(0.1, 0.1, 0.1), iron, a * (BW / 2 - 0.03), BH + 0.02, b * (BD / 2 - 0.03));
          break;
        }
        case 'kaltenberg': { // a gold ribbon across the lid and a bow on top
          const rib = SS.std(0xc8a040, null, 0.35, { metalness: 0.5, plain: true });
          add(lid, new THREE.BoxGeometry(0.12, 0.012, BD + 0.06), rib, 0, 0.106, BD / 2);
          for (const s of [-1, 1]) add(lid, new THREE.TorusGeometry(0.08, 0.025, 6, 14), rib, s * 0.08, 0.17, BD / 2, 0, 0, s * 0.5);
          add(lid, new THREE.SphereGeometry(0.035, 8, 6), rib, 0, 0.13, BD / 2);
          break;
        }
        case 'slackwater': { // a rope handle, two clasps and a strip of tape somebody has already cut once
          const rope = SS.std(0xb0a07a, null, 0.9, { plain: true }), duct = SS.std(0x8a9498, null, 0.35, { metalness: 0.4 }); for (const s of [-1, 1]) { add(lid, new THREE.TorusGeometry(0.09, 0.014, 6, 16, Math.PI), rope, s * (BW / 2 + 0.01), 0.02, BD / 2, 0, Math.PI / 2, 0); add(lid, new THREE.BoxGeometry(0.09, 0.12, 0.03), duct, s * 0.5, -0.02, BD + 0.045); } add(lid, new THREE.BoxGeometry(0.16, 0.006, BD + 0.06), duct, 0.36, 0.106, BD / 2);
          break;
        }
        case 'juniper': { // string over the lid, tied in a bow, and somebody has put fairy lights round it
          const cord = SS.std(0xb89a62, null, 0.9, { plain: true }); for (const x of [-0.24, 0.24]) add(lid, new THREE.BoxGeometry(0.022, 0.014, BD + 0.05), cord, x, 0.106, BD / 2); add(lid, new THREE.BoxGeometry(BW + 0.04, 0.014, 0.022), cord, 0, 0.108, BD / 2); for (const s of [-1, 1]) { const b = new THREE.TorusGeometry(0.055, 0.008, 5, 16); add(lid, b, cord, 0.24 + s * 0.05, 0.135, BD / 2, 1.2, 0, s * 0.4); }
          for (let i = 0; i < 16; i++) { const M = new THREE.MeshBasicMaterial({ color: [0xff3a24, 0x38e060, 0xffc23a, 0x3a86ff][i % 4] }); add(lid, new THREE.SphereGeometry(0.017, 6, 5), M, -BW / 2 + 0.05 + i * (BW - 0.1) / 15, 0.05 - Math.sin(i / 15 * Math.PI * 3) * 0.022, BD + 0.045); }
          break;
        }
        case 'sakura': { // a red silk cord and tassel hanging from the lock
          const silk = SS.std(0xb01020, null, 0.8, { plain: true });
          add(lid, new THREE.CylinderGeometry(0.007, 0.007, 0.16, 5), silk, 0.02, -0.16, BD + 0.055);
          add(lid, new THREE.ConeGeometry(0.03, 0.09, 8), silk, 0.02, -0.28, BD + 0.055, Math.PI, 0, 0);
          add(lid, new THREE.SphereGeometry(0.018, 8, 6), SS.std(0xc8a040, null, 0.3, { metalness: 0.8 }), 0.02, -0.235, BD + 0.055);
          break;
        }
        case 'hellmouth': { // two blackened horns curling off the lid, glowing at the tips
          const horn = SS.std(0x1a1210, null, 0.5, { emissive: 0x3a0800, emissiveIntensity: 1, plain: true });
          for (const s of [-1, 1]) { const h = add(lid, new THREE.ConeGeometry(0.06, 0.34, 10).translate(0, 0.17, 0), horn, s * (BW / 2 - 0.1), 0.08, BD * 0.75, -0.35, 0, -s * 0.6); h.scale.set(1, 1, 0.8); }
          break;
        }
        case 'gehenna': { // crossed thighbones and a skull on the lid
          const bone = SS.std(0xc8b898, null, 0.7);
          for (const s of [-1, 1]) { const b = add(lid, new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), bone, 0, 0.125 + (s > 0 ? 0.02 : 0), BD / 2, 0, s * 0.7, Math.PI / 2); for (const e of [-1, 1]) add(b, new THREE.SphereGeometry(0.03, 6, 5), bone, 0, e * 0.25, 0); }
          this.skull(lid, 0, 0.17, BD / 2, 0.75, bone);
          break;
        }
        case 'asylum': { // buckled leather straps over the lid
          const leather = SS.std(0x3a2618, null, 0.75), buckle = SS.std(0xb8b0a0, null, 0.3, { metalness: 0.8 });
          for (const s of [-1, 1]) { add(lid, new THREE.BoxGeometry(0.11, 0.012, BD + 0.07), leather, s * BW * 0.28, 0.107, BD / 2); add(lid, new THREE.BoxGeometry(0.13, 0.02, 0.06), buckle, s * BW * 0.28, 0.11, BD - 0.06); }
          break;
        }
        case 'abattoir': { // a cleaver left buried in the lid
          const steel = SS.std(0x9aa0a4, null, 0.3, { metalness: 0.9 }), cl = new THREE.Group(); cl.position.set(0.38, 0.1, BD * 0.6); cl.rotation.set(0.15, 0.4, 0.25); lid.add(cl);
          add(cl, new THREE.BoxGeometry(0.22, 0.13, 0.008), steel, 0, 0.03, 0);
          add(cl, new THREE.CylinderGeometry(0.016, 0.018, 0.15, 8), SS.std(0x2a1a10, null, 0.7), 0.17, 0.08, 0, 0, 0, Math.PI / 2);
          add(cl, new THREE.BoxGeometry(0.1, 0.05, 0.01), SS.std(0x5a0000, null, 0.4, { plain: true }), -0.03, 0.0, 0);
          break;
        }
        case 'forest': { // moss growing over the lid's corners
          const moss = SS.std(0x2a4a1a, null, 1, { plain: true });
          for (const [x, z, s] of [[-0.62, 0.12, 1], [0.58, 0.6, 0.8], [-0.3, 0.64, 0.6], [0.66, 0.1, 0.7]]) add(lid, new THREE.SphereGeometry(0.1 * s, 8, 6).scale(1.4, 0.4, 1), moss, x, 0.1, z);
          handles(iron);
          break;
        }
        case 'ravenmoor': { // icicles along the front of the lid
          const ice = SS.std(0xd8f4ff, null, 0.1, { transparent: true, opacity: 0.75, emissive: 0x3a6a8a, emissiveIntensity: 0.6 });
          for (let i = 0; i < 9; i++) { const len = rand(0.05, 0.15); add(lid, new THREE.ConeGeometry(0.014, len, 5), ice, -0.64 + i * 0.16 + rand(-0.03, 0.03), -len / 2, BD / 2 + R - 0.005, Math.PI, 0, 0); }
          break;
        }
        case 'nattmark': case 'town': case 'school': handles(iron); break;
      }
    }
    // a little skull: used on the floor round some boxes and on the gehenna lid
    skull(par, x, y, z, s = 1, mat = SS.std(0xd8ccb0, null, 0.7)) {
      const k = new THREE.Group(); k.position.set(x, y, z); k.scale.setScalar(s); par.add(k);
      const dark = new THREE.MeshBasicMaterial({ color: 0x080404 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10).scale(1, 0.92, 1.1), mat); k.add(head);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.08), mat); jaw.position.set(0, -0.075, 0.035); k.add(jaw);
      for (const e of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), dark); eye.position.set(e * 0.035, 0.0, 0.085); k.add(eye); }
      return k;
    }
    // what stands on the floor round the box
    props(st, root) {
      const fls = this.flames, flameMat = new THREE.MeshBasicMaterial({ color: st.flame || 0xffb040 }), wax = SS.std(0xd8d0b8, null, 0.7);
      const candle = (a, b, hh, base = 0) => { // a melted candle with a flickering flame
        const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, hh, 8), wax); cd.position.set(a, base + hh / 2, b);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 6), flameMat); fl.position.set(a, base + hh + 0.045, b);
        root.add(cd, fl); fls.push({ fl, cd, ph: rand(0, 6) });
      };
      const mesh = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); root.add(m); return m; };
      switch (st.props) {
        case 'books': { // stacks of old textbooks, one with a candle on top
          const cols = [0x5a1a14, 0x1a2a4a, 0x2a3a1a, 0x4a3a20, 0x3a1a3a];
          let y = 0;
          for (let i = 0; i < 4; i++) { const t = rand(0.04, 0.06); mesh(new THREE.BoxGeometry(0.3, t, 0.22), SS.std(SS.pick(cols), null, 0.85), -1.0, y + t / 2, 0.22, 0, rand(-0.3, 0.3)); y += t; }
          candle(-1.0, 0.22, 0.18, y);
          y = 0; for (let i = 0; i < 2; i++) { const t = rand(0.04, 0.06); mesh(new THREE.BoxGeometry(0.28, t, 0.2), SS.std(SS.pick(cols), null, 0.85), 1.0, y + t / 2, 0.05, 0, rand(-0.4, 0.4)); y += t; }
          mesh(new THREE.BoxGeometry(0.26, 0.03, 0.2), SS.std(0xe8e0c8, null, 0.9), 1.05, 0.015, 0.4, 0, 0.6); // a loose exercise book
          candle(1.0, 0.05, 0.12, y);
          break;
        }
        case 'mushrooms': { // clusters of glowing toadstools
          const stem = SS.std(0xd8d0b8, null, 0.8), cap = new THREE.MeshBasicMaterial({ color: new THREE.Color(st.glow).multiplyScalar(0.8) });
          for (const [cx, cz, n] of [[-1.0, 0.2, 4], [1.0, 0.0, 3], [0.95, 0.42, 2]]) {
            const grp = new THREE.Group(); grp.position.set(cx, 0, cz); root.add(grp);
            for (let i = 0; i < n; i++) { const h = rand(0.08, 0.22), x = rand(-0.1, 0.1), z = rand(-0.1, 0.1), r = rand(0.035, 0.07);
              const s = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.4, h, 6), stem); s.position.set(x, h / 2, z); grp.add(s);
              const c = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), cap); c.position.set(x, h, z); grp.add(c); }
            fls.push({ fl: grp, ph: rand(0, 6), mode: 'pulse' });
          }
          break;
        }
        case 'flares': { // road flares spluttering red on the asphalt
          const tube = SS.std(0xb01810, null, 0.6), fire = new THREE.MeshBasicMaterial({ color: 0xff3a2a });
          for (const [x, z, ry] of [[-1.0, 0.25, 0.4], [1.02, 0.0, -0.6], [0.92, 0.42, 2.2]]) {
            const f = new THREE.Group(); f.position.set(x, 0.025, z); f.rotation.y = ry; root.add(f);
            const t = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), tube); t.rotation.z = Math.PI / 2; f.add(t);
            const fl = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.13, 6).translate(0, 0.065, 0), fire); fl.position.set(0.13, 0, 0); f.add(fl);
            fls.push({ fl, ph: rand(0, 6) });
          }
          break;
        }
        case 'lanterns': { // paper lanterns on bamboo poles
          const pole = SS.std(0x5a4a2a, null, 0.7), capM = SS.std(0x1a1008, null, 0.6);
          for (const [x, z, col] of [[-1.0, 0.15, 0xff8ab0], [1.0, 0.15, 0xffb070]]) {
            mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.75, 6), pole, x, 0.375, z);
            const lan = mesh(new THREE.SphereGeometry(0.13, 14, 10).scale(1, 1.25, 1), new THREE.MeshBasicMaterial({ color: col }), x, 0.9, z);
            for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10), capM, x, 0.9 + s * 0.16, z);
            fls.push({ fl: lan, ph: rand(0, 6), mode: 'pulse' });
          }
          candle(0.9, 0.42, 0.14);
          break;
        }
        case 'bulbs': { // marquee bulbs round the trunk and two striped poles
          let i = 0; const B3 = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: 0xffe080 })), row = [], bg = new THREE.SphereGeometry(0.028, 8, 6);
          const bulb = (x, y, z) => { const m = new THREE.Mesh(bg, B3[i++ % 3]); m.position.set(x, y, z); row.push(m); }; // (every third one lights together)
          for (let k = 0; k <= 9; k++) bulb(-0.66 + k * (1.32 / 9), BH + 0.01, BD / 2 + 0.02);
          for (const s of [1, -1]) for (let k = 0; k < 4; k++) bulb(s * (BW / 2 + 0.02), BH + 0.01, BD / 2 - 0.1 - k * 0.16);
          SS.mergeStatic.row(row, root).forEach((m, k) => fls.push({ fl: m, mode: 'chase', i: k, on: 0xffe080, off: 0x3a2008 }));
          const red = SS.std(0xa81a24, null, 0.6), cream = SS.std(0xe8dcc0, null, 0.6);
          for (const x of [-1.0, 1.0]) {
            for (let k = 0; k < 6; k++) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.15, 8), k % 2 ? cream : red, x, 0.075 + k * 0.15, 0.15);
            const b = mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd040 }), x, 0.96, 0.15); fls.push({ fl: b, mode: 'chase', i: i++, on: 0xffd040, off: 0x5a3a08 });
          }
          break;
        }
        case 'pills': { // spilt pill bottles and a syringe
          const bottle = SS.std(0xd86a10, null, 0.2, { transparent: true, opacity: 0.85 }), lidM = SS.std(0xf0f0e8, null, 0.5), pill = SS.std(0xf0f0e8, null, 0.4);
          for (const [x, z, tip] of [[-0.98, 0.25, 0], [-1.06, 0.02, 0], [0.98, 0.3, 1]]) {
            const b = new THREE.Group(); b.position.set(x, tip ? 0.035 : 0.06, z); if (tip) b.rotation.set(0, 0.8, Math.PI / 2); root.add(b);
            b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), bottle)); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 10), lidM); c.position.y = 0.07; b.add(c);
          }
          for (let k = 0; k < 9; k++) mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.035, 6), pill, 1.08 + rand(-0.12, 0.12), 0.01, 0.38 + rand(-0.1, 0.1), Math.PI / 2, rand(0, 3), 0);
          const syr = new THREE.Group(); syr.position.set(0.95, 0.018, -0.05); syr.rotation.y = 1.2; root.add(syr);
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), SS.std(0xe8f0f0, null, 0.1, { transparent: true, opacity: 0.6 })); barrel.rotation.z = Math.PI / 2; syr.add(barrel);
          const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.08, 4), SS.std(0xc0c0c0, null, 0.2, { metalness: 1 })); needle.rotation.z = Math.PI / 2; needle.position.x = 0.12; syr.add(needle);
          candle(-1.0, -0.12, 0.1);
          break;
        }
        case 'skulls': { // skulls with candles melted onto them
          for (const [x, z, s, c] of [[-1.0, 0.2, 1.1, 0.14], [1.0, 0.05, 1, 0.2], [0.9, 0.42, 0.85, 0]]) {
            const k = this.skull(root, x, 0.085 * s, z, s); k.rotation.y = rand(-0.6, 0.6);
            if (c) candle(x, z, c, 0.17 * s);
          }
          break;
        }
        case 'ice': { // it has been opened before: ice all over the floor round it
          const M = SS.std(0xd0ecf6, null, 0.1, { transparent: true, opacity: 0.66, depthWrite: false }), geo = new THREE.BoxGeometry(1, 1, 1);
          for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), r = rand(0.75, 1.25), s = rand(0.035, 0.085), m = new THREE.Mesh(geo, M); m.position.set(Math.cos(a) * r * 1.1, s * 0.42, Math.sin(a) * r * 0.62); m.scale.set(s, s * 0.85, s); m.rotation.set(rand(-0.2, 0.2), a, rand(-0.2, 0.2)); root.add(m); }
          break;
        }
        case 'presents': { // wrapped presents piled by the box
          const ribbon = SS.std(0xc8a040, null, 0.35, { metalness: 0.5 });
          let y0 = 0;
          for (const [x, z, sz, col, stack] of [[-1.0, 0.2, 0.26, 0x1a4a2a, 0], [-1.0, 0.2, 0.16, 0xe8dcc0, 1], [1.0, 0.1, 0.22, 0x8a1018, 0], [0.98, 0.45, 0.14, 0x1a2a5a, 0]]) {
            const y = stack ? y0 : 0, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rand(-0.5, 0.5); root.add(g);
            const b = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz).translate(0, sz / 2, 0), SS.std(col, null, 0.7)); g.add(b);
            for (const r of [0, Math.PI / 2]) { const rb = new THREE.Mesh(new THREE.BoxGeometry(sz + 0.006, sz + 0.006, 0.03).translate(0, sz / 2, 0), ribbon); rb.rotation.y = r; g.add(rb); }
            y0 = y + sz;
          }
          candle(0.92, -0.15, 0.16);
          candle(-0.9, -0.12, 0.1);
          break;
        }
        default: // candles
          for (const [a, b, hh] of [[-0.98, 0.32, 0.26], [-1.05, -0.05, 0.16], [0.98, 0.36, 0.2], [1.02, -0.12, 0.3]]) candle(a, b, hh);
      }
    }
    // a cracked porcelain doll with a stitched grin
    buildDoll() {
      const d = new THREE.Group(), porc = SS.std(0xf0e6dc, null, 0.3), dark = new THREE.MeshBasicMaterial({ color: 0x050202 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), porc); head.position.y = 0.2; d.add(head);
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8).scale(1, 1.2, 0.5), dark); eye.position.set(s * 0.055, 0.23, 0.13); d.add(eye);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 })); glint.position.set(s * 0.055, 0.23, 0.15); d.add(glint);
        const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), new THREE.MeshBasicMaterial({ color: 0xe87890 })); cheek.position.set(s * 0.085, 0.17, 0.128); cheek.rotation.y = s * 0.55; d.add(cheek);
        const curl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8).scale(0.8, 1.6, 0.8), SS.std(0x2a1408, null, 0.7)); curl.position.set(s * 0.14, 0.14, -0.03); d.add(curl);
      }
      const grin = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 16, Math.PI), new THREE.MeshBasicMaterial({ color: 0x8a0010 })); grin.rotation.z = Math.PI; grin.position.set(0, 0.165, 0.128); d.add(grin);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.158, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), SS.std(0x2a1408, null, 0.7)); hair.position.y = 0.21; hair.rotation.x = -0.3; d.add(hair);
      const bow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(1.6, 0.8, 0.6), SS.std(0x7a1020, null, 0.6)); bow.position.set(0.07, 0.35, 0.02); d.add(bow);
      const dress = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 14), SS.std(0xffffff, SS.fabricTex(0xb88aa0, 'lace', 1.2), 0.9)); dress.position.y = -0.06; d.add(dress);
      for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.2, 6), porc); arm.position.set(s * 0.13, 0.06, 0.02); arm.rotation.z = s * -2.3; d.add(arm); }
      return d;
    }
    place(i) {
      const s = this.spots[i]; this.spot = i;
      this.root.position.set(s.c * S, 0, s.r * S); this.root.rotation.set(0, s.ry, 0); this.root.scale.setScalar(1); this.root.visible = true;
    }
    get pos() { return this.root.position; }
    sound() { return { x: this.pos.x, y: 1, z: this.pos.z }; }

    // ---------- local player ----------
    prompt() {
      const g = this.g, cost = g.charm === 'hissho' && !g.freeSpun ? 0 : SS.BOX.cost; // (the Certain Victory omamori: the first spin is free)
      if (this.state === 'idle' && !cost) return `<kbd>E</kbd> Mystery Box <b style="color:#ffd76a">FREE</b> <span>必勝 · your omamori pays for this spin</span>`;
      if (this.state === 'idle') return g.points >= cost ? `<kbd>E</kbd> Mystery Box <b>${cost}</b> <span>points — random weapon</span>` : `Mystery Box <b style="color:#ff5a5a">${cost}</b> <span>points needed · you have ${g.points}</span>`;
      if (this.state === 'ready' && this.owner === g.myId) {
        const r = this.res, d = SS.WEAPONS[r.w], rar = SS.RARITY[r.r];
        if (d.wonder) return `<kbd>E</kbd> Take <b style="color:${SS.css(d.color)}">✦ ${d.name} ✦</b> <span>${d.odd ? 'ONE OF A KIND' : 'WONDER WEAPON'} · ${Math.ceil(READY - this.t)}s</span>`;
        return `<kbd>E</kbd> Take <b style="color:${SS.css(rar.color)}">${rar.name} ${d.name}</b> <span>DMG ${Math.round(d.dmg * rar.mult)}${d.pellets > 1 ? '×' + d.pellets : ''} · ${Math.ceil(READY - this.t)}s</span>`;
      }
      if (this.state === 'open') return '<span>The box is choosing…</span>';
      return '';
    }
    interact() {
      const g = this.g, free = g.charm === 'hissho' && !g.freeSpun, cost = free ? 0 : SS.BOX.cost;
      if (this.state === 'ready' && this.owner === g.myId) { this.take(); return; }
      if (this.state !== 'idle') return;
      if (g.points < cost) { SS.Audio.deny(); g.toast(`You need ${cost} points — kill more zombies`); return; }
      g.points -= cost; if (SS.Prog) SS.Prog.ev(g, { k: 'box' });
      if (free) { g.freeSpun = true; g.toast('必勝 · this spin is on the house'); }
      const r = this.roll(), m = { t: 'box', a: 'o', by: g.myId, w: r.w, r: r.r, d: r.doll ? 1 : 0, mv: r.mv, pd: cost };
      if (g.net) g.net.send(m);
      this.start(m);
    }
    roll() {
      const g = this.g, have = g.player.weapons.filter(Boolean).map((w) => w.type);
      let pool = Object.entries(SS.boxPool(g)).filter(([t]) => !have.includes(t)); // never the gun you already carry
      if (!pool.length) pool = Object.entries(SS.boxPool(g));
      let x = Math.random() * pool.reduce((a, [, w]) => a + w, 0), w = pool[0][0];
      for (const [t, wt] of pool) { x -= wt; if (x <= 0) { w = t; break; } }
      const r = SS.WEAPONS[w].wonder ? 0 : Math.min(4, Math.max(1, SS.rollRarity(g.wave + 4, 1)));
      const doll = this.spots.length > 1 && this.uses >= 3 && Math.random() < 0.2;
      let mv = this.spot;
      if (doll) { do { mv = Math.floor(Math.random() * this.spots.length); } while (mv === this.spot); }
      return { w, r, doll, mv };
    }
    take() {
      const g = this.g, r = this.res;
      g.giveWeapon({ type: r.w, rar: r.r });
      g.toast(SS.wname(r.w, r.r));
      if (g.net) g.net.send({ t: 'box', a: 't', by: g.myId });
      this.close();
    }
    onNet(m) {
      if (m.a === 'o') this.start(m);
      else if (m.a === 't' && this.state === 'ready') this.close();
    }

    // ---------- the show (runs on every client) ----------
    start(m) {
      const g = this.g;
      this.res = m; this.owner = m.by; this.state = 'open'; this.t = 0; this.uses++; this.swapT = 0; this.cur = null;
      if (this.final) { this.disp.remove(this.final); this.final = null; }
      if (!m.d) { this.final = SS.buildGun(m.w, m.r); this.final.rotation.y = Math.PI / 2; this.final.scale.setScalar(1.45); this.final.visible = false; this.disp.add(this.final); this.ringMat.color.setHex(SS.wcolor(m.w, m.r)); }
      this.disp.visible = false; this.disp.position.y = 0.55; this.doll.visible = false; this.doll.scale.setScalar(0.01); this.ringMat.opacity = 0;
      SS.Audio.boxOpen(this.sound()); SS.Audio.musicBox(this.sound());
      const top = new V3(this.pos.x, BH + 0.1, this.pos.z);
      g.fx.dirtBurst(top, 26);
      if (m.by === g.myId) g.message('', 'The box is choosing…');
    }
    showModel(type) {
      if (this.cur) this.cur.visible = false;
      this.cur = type ? this.models[type] : null;
      if (this.cur) this.cur.visible = true;
    }
    reveal() {
      const g = this.g, m = this.res;
      this.showModel(null);
      if (m.d) { // the doll: refund, laugh, and the box leaves
        this.state = 'doll'; this.t = 0; this.doll.visible = true;
        SS.Audio.dollLaugh(this.sound());
        if (m.by === g.myId) { if (m.pd === 0) g.freeSpun = false; else g.points += m.pd === undefined ? SS.BOX.cost : m.pd; g.message('BYE BYE', m.pd === 0 ? 'The box moved. Your free spin is still yours.' : 'The box moved. Your points came back.', true); }
        else g.message('', 'The box is moving...');
        return;
      }
      this.state = 'ready'; this.t = 0; this.final.visible = true;
      SS.Audio.boxReveal(this.sound());
      const wd = SS.WEAPONS[m.w];
      if (wd.wonder) { // the jackpot: a choir, a burst of its color, and everyone hears about it
        if (SS.Audio.wonderReveal) SS.Audio.wonderReveal(this.sound());
        if (g.wonder) g.wonder.burst(new V3(this.pos.x, this.disp.position.y + 0.2, this.pos.z), wd.color, 50, 3.5, 0.3, 1.1);
        g.message(wd.odd ? '✦ ONE OF A KIND ✦' : '✦ WONDER WEAPON ✦', m.by === g.myId ? `${wd.name} — ${wd.desc}` : `Someone found the ${wd.name}`, true);
      }
      for (let i = 0; i < 14; i++) g.fx.sparks.emit(new V3(this.pos.x, this.disp.position.y + 0.1, this.pos.z), new V3(rand(-2, 2), rand(1, 3.5), rand(-2, 2)), rand(0.3, 0.7), 0.02, 0.4);
    }
    close() { this.state = 'close'; this.t = 0; if (this.final) this.final.visible = false; this.disp.visible = false; }

    update(dt) {
      const g = this.g; this.t += dt; this.clock += dt;
      for (const m of [this.cur, this.final]) if (m && m.visible && m.userData.tick) m.userData.tick(dt, this.clock); // animated wonder models
      for (const f of this.flames) {
        f.ph += dt * 9;
        if (f.mode === 'pulse') f.fl.scale.setScalar(1 + Math.sin(f.ph * 0.25) * 0.08); // glowing caps and lanterns breathe
        else if (f.mode === 'chase') f.fl.material.color.setHex(Math.floor(this.clock * 6 + f.i) % 3 === 0 ? f.on : f.off); // marquee bulbs chase round the trunk
        else f.fl.scale.set(1, 0.8 + Math.sin(f.ph) * 0.2 + Math.random() * 0.1, 1);
      }
      const st = this.state;
      let lid = 0, glow = 0.12 + Math.sin(this.clock * 2.2) * 0.05;
      if (st === 'idle') {
        this.q.visible = true; this.q.position.y = 1.5 + Math.sin(this.clock * 2) * 0.08; this.q.material.rotation = Math.sin(this.clock * 1.3) * 0.15;
        this.beamMat.opacity = 0.13 + Math.sin(this.clock * 1.7) * 0.03;
        this.mat.emissiveIntensity = 0.75 + Math.sin(this.clock * 3) * 0.25;
      } else this.q.visible = false;
      if (st === 'open') {
        lid = ease(this.t / OPEN); glow = 0.2 + 0.7 * lid;
        const c = this.t - OPEN * 0.6;
        if (c > 0) {
          this.disp.visible = true;
          this.disp.position.y = 0.55 + 0.75 * ease(c / CYCLE);
          this.disp.rotation.y = Math.sin(this.clock * 2.5) * 0.25;
          this.swapT -= dt;
          if (this.swapT <= 0) { // flick through the guns, slowing down as it decides
            const types = Object.keys(this.models).filter((t) => !this.cur || this.models[t] !== this.cur);
            this.showModel(types[Math.floor(Math.random() * types.length)]);
            this.swapT = 0.05 + 0.32 * Math.pow(clamp01(c / CYCLE), 2.2);
            SS.Audio.boxTick(this.sound());
          }
          if (c >= CYCLE) this.reveal();
        }
      } else if (st === 'ready') {
        lid = 1; glow = 0.75 + Math.sin(this.clock * 6) * 0.15;
        this.disp.visible = true; this.disp.rotation.y = Math.sin(this.clock * 1.5) * 0.35;
        { const pk = clamp01(this.t / 0.45); this.disp.rotation.y += (1 - ease(pk)) * Math.PI * 2; if (this.final) this.final.scale.setScalar(1.45 * (1 + Math.sin(pk * Math.PI) * 0.28)); } // the pick pops up spinning
        this.disp.position.y = 1.3 - 0.72 * clamp01(this.t / READY); // it sinks back into the box
        this.ringMat.opacity = 0.55 + Math.sin(this.clock * 8) * 0.2;
        if (this.t >= READY) this.close();
      } else if (st === 'doll') {
        lid = 1; glow = 0.9;
        this.disp.visible = true; this.disp.position.y = 1.0 + Math.sin(this.t * 10) * 0.03;
        this.doll.scale.setScalar(ease(this.t / 0.35)); this.doll.rotation.y = Math.sin(this.t * 6) * 0.6; this.doll.rotation.z = Math.sin(this.t * 13) * 0.15;
        const up = clamp01((this.t - 1.8) / 1.4); // then the whole box rises, spins and is gone
        if (up > 0) {
          if (!this.goneFx) { this.goneFx = true; SS.Audio.boxGone(this.sound()); g.fx.dirtBurst(new V3(this.pos.x, 0.1, this.pos.z), 60); }
          this.root.position.y = up * up * 6; this.root.rotation.y = this.spots[this.spot].ry + up * up * 9; this.root.scale.setScalar(Math.max(0.01, 1 - up));
        }
        if (this.t > 3.3) this.root.visible = false;
        if (this.t >= DOLL) {
          this.goneFx = false; this.state = 'idle'; this.t = 0; this.uses = 0;
          this.disp.visible = false; this.doll.visible = false;
          this.place(this.res.mv);
          this.dropT = 0.55; this.landed = false; // it drops in at its new spot (below)
        }
      } else if (st === 'close') {
        lid = 1 - ease(this.t / CLOSE); glow = 0.2 + 0.6 * lid;
        if (this.t >= CLOSE) { this.state = 'idle'; this.t = 0; this.ringMat.opacity = 0; this.slamT = 0.18; g.fx.dirtBurst(new V3(this.pos.x, BH, this.pos.z), 8); if (SS.Audio.slam) SS.Audio.slam(0.08, this.sound()); } // the lid slams
      }
      // a life of its own: a jolt as it opens, a rattle while it chooses, a peek at you when you come close, a slam, a drop from above
      let hop = 0, rx = 0, rz = 0;
      if (st === 'open') {
        hop = this.t < 0.3 ? Math.sin((this.t / 0.3) * Math.PI) * 0.07 : 0;
        const c = this.t - OPEN * 0.6, r = c > 0 ? 1 - clamp01(c / CYCLE) * 0.7 : 0;
        if (r > 0) { rz = Math.sin(this.clock * 47) * 0.014 * r; rx = Math.sin(this.clock * 39 + 1) * 0.01 * r; lid -= Math.abs(Math.sin(this.clock * 23)) * 0.03 * r; }
      } else if (st === 'idle') {
        if (this.near && (this.peekT = (this.peekT === undefined ? 2 : this.peekT) - dt) <= 0) { this.peekT = rand(3, 6); this.peek = 0.4; if (SS.Audio.creak) try { SS.Audio.creak(0, 0.16, SS.Audio.bus(this.sound(), 0.3)); } catch (e) { /* (no sound is fine) */ } }
        if (this.peek > 0) { this.peek -= dt; const k = Math.sin(clamp01(1 - this.peek / 0.4) * Math.PI); lid = 0.05 * k; rz = Math.sin(this.clock * 40) * 0.006 * k; }
      }
      if (this.slamT > 0) { this.slamT -= dt; hop = Math.sin(clamp01(this.slamT / 0.18) * Math.PI) * 0.035; }
      if (this.dropT > 0) {
        this.dropT = Math.max(0, this.dropT - dt); const k = 1 - this.dropT / 0.55;
        hop = k < 0.75 ? 2.6 * Math.pow(1 - k / 0.75, 2) : Math.sin(((k - 0.75) / 0.25) * Math.PI) * 0.1;
        if (k >= 0.75 && !this.landed) {
          this.landed = true; SS.Audio.boxAppear(this.sound()); g.fx.dirtBurst(new V3(this.pos.x, 0.1, this.pos.z), 70); this.light.intensity = 9; this.flashT = 0.6;
          const pd = Math.hypot(g.player.pos.x - this.pos.x, g.player.pos.z - this.pos.z); if (pd < 14) g.shake = Math.max(g.shake || 0, 0.45 * (1 - pd / 14));
        }
      }
      if (st !== 'doll') { this.root.position.y = hop; this.root.rotation.x = rx; this.root.rotation.z = rz; }
      this.lid.rotation.x = -1.95 * lid;
      this.glowMat.opacity = Math.max(0, glow - 0.1) * (st === 'idle' ? 0 : 1);
      this.flashT = Math.max(0, (this.flashT || 0) - dt);
      this.light.intensity = !this.root.visible ? 0 : this.flashT > 0 ? 2 + this.flashT * 12 : 0.6 + glow * 3.2;
      this.light.position.set(0, 1.1, 0.3); this.root.localToWorld(this.light.position);
      // can the local player use it?
      const p = g.player;
      this.near = this.root.visible && !g.isOut() && Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z) < 2.6 &&
        (st === 'idle' || (st === 'ready' && this.owner === g.myId) || st === 'open');
    }
  }
  SS.MysteryBox = MysteryBox;
})(window.SS);
