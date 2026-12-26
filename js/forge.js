// DEAD HOURS — The Witching Hour. On every map an old clock-forge stands against a wall, dead and bound shut with chains:
// its furnace cold, its clock stopped at 3:33. Touch it and it wakes, and it wants things. The three relics of the map,
// found and brought back. Souls, fed into its furnace by killing the dead close to it. Its four ghost clocks, struck in the
// order it chimes. A witch-flame, carried to it through the dead without running. And then a long last stand in a circle
// round it while you wind its clock and the whole map comes for you. Then the chains burst, and for 5000 points it takes
// your weapon in and gives back another one: a new model, a new name, far deadlier (js/guns.js builds them, js/data.js
// holds their stats). The machine stands in the same place every match (seeded by the map); what it asks for hides
// somewhere else each time. In co-op the host lays it all out and decides every step, and the team sees the same.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, S = 2, rand = SS.rand;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const la = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; // turn an angle toward another
  const seeded = (str) => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
  const bez = (a, c, b, t) => new V3().copy(a).multiplyScalar((1 - t) * (1 - t)).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(b, t * t);
  const SOLID = '#hjkg', DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const TEAL = 0x3cf2e4, TC = '#3cf2e4', GOLD = 0xffc860;
  // how each weapon changes in the fire (and a little of its own: which way it spins, how far its pieces fly)
  const forgeStyle = (type) => {
    const d = SS.WEAPONS[type] || {}, h = [...type].reduce((a, c) => a + c.charCodeAt(0), 0), sign = h % 2 ? 1 : -1;
    if (d.wonder) return { kind: 'vortex', sign };
    if (d.melee) return { kind: 'hammer', sign };
    return Object.assign({ sign }, {
      pistol: { kind: 'shatter', spread: 0.2 }, smg: { kind: 'shatter', spread: 0.3, dir: 'length' }, battle: { kind: 'shatter', spread: 0.26, dir: 'up' },
      revolver: { kind: 'melt' }, lmg: { kind: 'melt' }, shotgun: { kind: 'burn' }, dbarrel: { kind: 'burn' }, rifle: { kind: 'stretch' }, sniper: { kind: 'stretch' },
    }[type] || { kind: 'burn' });
  };
  const COST = 5000, FORGE_T = 3.6, WIND_T = 70, SOUL_R = 9, RING_R = 4.5, CLOCK_Y = 2.0;
  const HOURS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const hourA = (h) => (h / 12) * PI * 2; // XII at the top, clockwise (a hand turns by -angle about z)

  // ---------------- every map's three relics ----------------
  const QUESTS = {
    mansion: [['locket', 'Silver Locket'], ['mirror', 'Cracked Mirror'], ['candle', 'Black Candle']],
    school: [['bell', 'Detention Bell'], ['key', "Janitor's Key"], ['book', 'Torn Diary']],
    forest: [['skull', 'Stag Skull'], ['doll', "Witch's Doll"], ['lantern', 'Hollow Lantern']],
    town: [['key', "Mayor's Key"], ['doll', 'Burnt Doll'], ['bell', 'Chapel Bell']],
    sakura: [['charm', 'Paper Talisman'], ['bell', 'Shrine Bell'], ['lantern', 'Spirit Lantern']],
    harvest: [['doll', 'Straw Effigy'], ['lantern', 'Harvest Lantern'], ['heart', 'Pickled Heart']],
    gakuen: [['charm', 'Omamori Charm'], ['bell', 'Class Bell'], ['book', "Student's Diary"]],
    tasogare: [['charm', 'Tanabata Wish'], ['key', 'His Spare Key'], ['locket', 'Heart Locket']],
    carnival: [['skull', "Clown's Skull"], ['key', "Fortune Teller's Key"], ['bell', "Ringmaster's Bell"]],
    abattoir: [['heart', "Butcher's Heart"], ['key', 'Cold Room Key'], ['skull', 'Pig Skull']],
    asylum: [['book', 'Patient File'], ['key', 'Ward Key'], ['doll', 'Rag Doll']],
    hellmouth: [['hskull', 'Horned Skull'], ['heart', 'Ember Heart'], ['candle', 'Black Candle']],
    gehenna: [['bell', "Sinner's Bell"], ['heart', 'Burning Heart'], ['hskull', 'Damned Skull']],
    ravenmoor: [['skull', 'Raven Skull'], ['locket', 'Frozen Locket'], ['lantern', "Watchman's Lantern"]],
    nattmark: [['bell', 'Troll Bell'], ['doll', 'Bog Effigy'], ['book', 'Rune Book']],
    kaltenberg: [['heart', 'Frozen Heart'], ['key', 'Music Box Key'], ['candle', 'Advent Candle']],
    hadal: [['lantern', 'Drowned Lantern'], ['locket', "Diver's Locket"], ['gear', 'Pressure Gear']],
    vesper: [['key', 'Room 213 Key'], ['heart', 'Glass Heart'], ['lantern', "Lamplighter's Lamp"]],
    slackwater: [['key', 'Key to Room Six'], ['heart', 'Something on Ice'], ['book', 'Tide Table']],
    juniper: [['doll', "Somebody's Christmas Doll"], ['key', 'Key to Number Five'], ['bell', 'Sleigh Bell']],
    bayou: [['doll', 'Voodoo Doll'], ['key', "Captain's Key"], ['bell', 'Riverboat Bell']],
    _: [['candle', 'Black Candle'], ['skull', 'Old Skull'], ['key', 'Iron Key']],
  };

  // ---------------- painted textures ----------------
  const grime = (x, w, h, n = 600, a = 0.12) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,240,220' : '0,0,0'},${Math.random() * a})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const rune = (x, cx, cy, r) => { // a made-up rune: a stave and a branch or two
    x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx, cy + r); const k = Math.random();
    if (k < 0.33) { x.moveTo(cx, cy - r * 0.4); x.lineTo(cx + r * 0.6, cy - r); x.moveTo(cx, cy + r * 0.1); x.lineTo(cx + r * 0.6, cy - r * 0.4); }
    else if (k < 0.66) { x.moveTo(cx - r * 0.6, cy - r * 0.2); x.lineTo(cx + r * 0.6, cy - r * 0.8); x.moveTo(cx - r * 0.6, cy + r * 0.6); x.lineTo(cx, cy); }
    else { x.moveTo(cx, cy); x.lineTo(cx + r * 0.6, cy + r * 0.6); x.moveTo(cx, cy); x.lineTo(cx - r * 0.6, cy + r * 0.6); x.moveTo(cx, cy - r * 0.5); x.lineTo(cx + r * 0.5, cy - r); }
    x.stroke();
  };
  const SERIF = '"Pirata One", "IM Fell English", Georgia, serif';
  let TX = null;
  function texs() {
    if (TX) return TX;
    const iron = SS.tex(256, 256, (x, w, h) => { // riveted iron plates, rust running down them
      x.fillStyle = '#141212'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const px = i * 64, py = j * 64, gr = x.createLinearGradient(px, py, px + 64, py + 64); gr.addColorStop(0, '#2e2a28'); gr.addColorStop(1, '#181515'); x.fillStyle = gr; x.fillRect(px + 2, py + 2, 60, 60);
        x.fillStyle = '#56504a'; for (const [rx, ry] of [[7, 7], [57, 7], [7, 57], [57, 57]]) { x.beginPath(); x.arc(px + rx, py + ry, 2.5, 0, 7); x.fill(); }
      }
      for (let i = 0; i < 18; i++) { const gx = Math.random() * w, y0 = Math.random() * h * 0.6, gr = x.createLinearGradient(0, y0, 0, y0 + 90); gr.addColorStop(0, 'rgba(120,52,20,0.4)'); gr.addColorStop(1, 'rgba(120,52,20,0)'); x.fillStyle = gr; x.fillRect(gx, y0, 1.5 + Math.random() * 3, 90); }
      grime(x, w, h, 1600, 0.14);
    });
    const stone = SS.tex(256, 128, (x, w, h) => { // dark dressed stone
      x.fillStyle = '#2a2724'; x.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const ox = (r % 2) * 32, l = 30 + Math.random() * 14; x.fillStyle = `rgb(${l + 6},${l + 2},${l})`; x.fillRect(c * 64 + ox + 2, r * 32 + 2, 60, 28); }
      grime(x, w, h, 1400, 0.16);
    });
    const runeStrip = (glow) => SS.tex(512, 64, (x, w, h) => {
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); } else { x.fillStyle = '#2c2925'; x.fillRect(0, 0, w, h); grime(x, w, h, 900, 0.16); }
      x.strokeStyle = glow ? '#ffffff' : '#0e0c0a'; x.lineWidth = glow ? 2.4 : 3; x.lineCap = 'round';
      for (let i = 0; i < 22; i++) rune(x, 14 + i * 22.6 + Math.random() * 4, h / 2, 13);
    });
    const face = (glow) => SS.tex(512, 512, (x, w) => { // the great clock: Roman hours, a crack, memento mori
      const c = w / 2;
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, w, w); }
      else {
        const gr = x.createRadialGradient(c, c, 20, c, c, c); gr.addColorStop(0, '#e6dabe'); gr.addColorStop(0.72, '#c4b088'); gr.addColorStop(1, '#5e4e32'); x.fillStyle = gr; x.fillRect(0, 0, w, w);
        for (let i = 0; i < 9; i++) { const sx = rand(60, 450), sy = rand(60, 450), r = rand(15, 55), g2 = x.createRadialGradient(sx, sy, 0, sx, sy, r); g2.addColorStop(0, 'rgba(90,60,30,0.28)'); g2.addColorStop(1, 'rgba(90,60,30,0)'); x.fillStyle = g2; x.fillRect(sx - r, sy - r, r * 2, r * 2); }
        grime(x, w, w, 2200, 0.1);
      }
      const ink = glow ? '#ffffff' : '#1a120c';
      x.strokeStyle = ink; x.lineWidth = 5; x.beginPath(); x.arc(c, c, c * 0.94, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(c, c, c * 0.6, 0, 7); x.stroke();
      for (let i = 0; i < 60; i++) { const a = (i / 60) * PI * 2, big = i % 5 === 0, r0 = c * (big ? 0.83 : 0.88), r1 = c * 0.92; x.lineWidth = big ? 5 : 1.6; x.beginPath(); x.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); x.lineTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); x.stroke(); }
      x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold 52px ${SERIF}`;
      HOURS.forEach((n, i) => { const a = hourA(i); x.save(); x.translate(c + Math.sin(a) * c * 0.71, c - Math.cos(a) * c * 0.71); x.rotate(a); x.fillText(n, 0, 0); x.restore(); });
      if (!glow) {
        x.font = 'italic 24px "IM Fell English", Georgia, serif'; x.fillText('memento mori', c, c + c * 0.36);
        x.strokeStyle = 'rgba(20,10,5,0.75)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(c * 0.42, c * 0.2); x.lineTo(c * 0.62, c * 0.55); x.lineTo(c * 0.57, c * 0.8); x.lineTo(c * 0.8, c * 1.12); x.moveTo(c * 0.62, c * 0.55); x.lineTo(c * 0.8, c * 0.6); x.stroke();
      } else { x.lineWidth = 2; x.strokeStyle = '#ffffff'; for (let i = 0; i < 12; i++) rune(x, c + Math.sin(hourA(i) + 0.26) * c * 0.48, c - Math.cos(hourA(i) + 0.26) * c * 0.48, 9); }
    });
    const plate = (glow) => SS.tex(1024, 64, (x, w, h) => { // the brass name plate along the plinth
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
      else { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d8b060'); gr.addColorStop(0.5, '#9a7430'); gr.addColorStop(1, '#5a4018'); x.fillStyle = gr; x.fillRect(0, 0, w, h); grime(x, w, h, 1500, 0.18); x.strokeStyle = 'rgba(40,24,6,0.8)'; x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12); }
      x.fillStyle = glow ? '#ffffff' : '#2a1806'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `bold 46px ${SERIF}`; x.fillText('THE  WITCHING  HOUR', w / 2, h / 2 + 2);
      x.font = 'italic 22px "IM Fell English", Georgia, serif'; x.fillText('forged at the dead of night', 160, h / 2 + 2); x.fillText(`${COST}  points`, w - 150, h / 2 + 2);
    });
    const fire = SS.tex(128, 128, (x, w, h) => { // cold witch-fire licking up inside the furnace (added on top: black is nothing)
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      const base = x.createLinearGradient(0, h, 0, h * 0.55); base.addColorStop(0, 'rgba(200,255,250,1)'); base.addColorStop(0.35, 'rgba(60,242,228,0.8)'); base.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = base; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) { const fx = 8 + i * 14 + Math.random() * 6, fh = 40 + Math.random() * 60, gr = x.createRadialGradient(fx, h, 2, fx, h - fh * 0.5, fh * 0.6); gr.addColorStop(0, 'rgba(230,255,252,0.95)'); gr.addColorStop(0.4, 'rgba(60,242,228,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.beginPath(); x.moveTo(fx - 9, h); x.quadraticCurveTo(fx - 12, h - fh * 0.5, fx, h - fh); x.quadraticCurveTo(fx + 12, h - fh * 0.5, fx + 9, h); x.fill(); }
    });
    const glowT = SS.tex(64, 64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
    const flame = SS.tex(64, 128, (x, w, h) => { // a candle flame: a white heart in a teal teardrop
      const g = x.createRadialGradient(w / 2, h * 0.68, 2, w / 2, h * 0.6, h * 0.5); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(200,255,250,0.9)'); g.addColorStop(0.6, 'rgba(60,242,228,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(w / 2, 4); x.bezierCurveTo(w * 0.9, h * 0.45, w * 0.86, h * 0.9, w / 2, h - 4); x.bezierCurveTo(w * 0.14, h * 0.9, w * 0.1, h * 0.45, w / 2, 4); x.fill();
    });
    const sigil = SS.tex(256, 256, (x, w) => { // a circle of runes burnt into the floor (white on black: it is added)
      const c = w / 2; x.fillStyle = '#000'; x.fillRect(0, 0, w, w); x.strokeStyle = '#ffffff'; x.lineCap = 'round';
      x.lineWidth = 4; x.beginPath(); x.arc(c, c, c * 0.9, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(c, c, c * 0.72, 0, 7); x.stroke();
      for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; x.lineWidth = 2.2; rune(x, c + Math.cos(a) * c * 0.81, c + Math.sin(a) * c * 0.81, 8); }
      x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 7; i++) { const a = (i * 3 / 7) * PI * 2 - PI / 2; const px = c + Math.cos(a) * c * 0.68, py = c + Math.sin(a) * c * 0.68; if (!i) x.moveTo(px, py); else x.lineTo(px, py); } x.stroke(); // a seven-point star
    });
    const ring = SS.tex(512, 512, (x, w) => { // the circle of the last stand: a faint glow inside it, spokes, runes round the rim
      const c = w / 2; x.fillStyle = '#000'; x.fillRect(0, 0, w, w); x.strokeStyle = '#ffffff'; x.lineCap = 'round';
      const gr = x.createRadialGradient(c, c, 0, c, c, c * 0.95); gr.addColorStop(0, 'rgba(255,255,255,0.05)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.1)'); gr.addColorStop(0.93, 'rgba(255,255,255,0.26)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(c, c, c * 0.95, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 1.6; x.beginPath(); x.arc(c, c, c * 0.22, 0, 7); x.stroke();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.22, c + Math.sin(a) * c * 0.22); x.lineTo(c + Math.cos(a) * c * 0.86, c + Math.sin(a) * c * 0.86); x.stroke(); }
      x.strokeStyle = '#ffffff';
      x.lineWidth = 7; x.beginPath(); x.arc(c, c, c * 0.95, 0, 7); x.stroke(); x.lineWidth = 2.5; x.beginPath(); x.arc(c, c, c * 0.885, 0, 7); x.stroke();
      for (let i = 0; i < 48; i++) { const a = (i / 48) * PI * 2; x.lineWidth = 2.4; rune(x, c + Math.cos(a) * c * 0.918, c + Math.sin(a) * c * 0.918, 7); }
    });
    const gauge = SS.tex(128, 128, (x, w) => { // a pressure gauge with a red zone
      const c = w / 2; x.fillStyle = '#e4d8bc'; x.beginPath(); x.arc(c, c, c, 0, 7); x.fill(); grime(x, w, w, 500, 0.12);
      x.strokeStyle = '#8a1010'; x.lineWidth = 9; x.beginPath(); x.arc(c, c, c * 0.72, -0.4, 0.75); x.stroke();
      x.strokeStyle = '#1a120c'; x.lineWidth = 2; for (let i = 0; i <= 10; i++) { const a = -PI * 1.2 + (i / 10) * PI * 1.4 + PI / 2; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.62, c + Math.sin(a) * c * 0.62); x.lineTo(c + Math.cos(a) * c * 0.82, c + Math.sin(a) * c * 0.82); x.stroke(); }
      x.fillStyle = '#1a120c'; x.font = 'bold 14px Georgia, serif'; x.textAlign = 'center'; x.fillText('SOULS', c, c + 30);
    });
    const paper = SS.tex(64, 192, (x, w, h) => { // a talisman: brush strokes in red and black on old paper
      x.fillStyle = '#e8dcbc'; x.fillRect(0, 0, w, h); grime(x, w, h, 300, 0.12); x.strokeStyle = '#8a1410'; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10);
      x.strokeStyle = '#141010'; x.lineCap = 'round'; for (let i = 0; i < 7; i++) { x.lineWidth = 2 + Math.random() * 3; x.beginPath(); const y = 22 + i * 22; x.moveTo(14 + Math.random() * 8, y); x.quadraticCurveTo(w / 2, y + rand(-8, 8), w - 14 - Math.random() * 8, y + rand(-4, 8)); x.stroke(); if (i % 2) { x.beginPath(); x.moveTo(w / 2, y - 8); x.lineTo(w / 2 + rand(-6, 6), y + 10); x.stroke(); } }
      x.fillStyle = '#a01810'; x.beginPath(); x.arc(w / 2, h - 30, 10, 0, 7); x.fill();
    });
    return (TX = { iron, stone, rune: runeStrip(false), runeG: runeStrip(true), face: face(false), faceG: face(true), plate: plate(false), plateG: plate(true), fire, glow: glowT, flame, sigil, ring, gauge, paper });
  }
  const ghostFace = (num, glow) => SS.tex(256, 256, (x, w) => { // one of the four ghost clocks: one hour, big
    const c = w / 2;
    if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, w, w); }
    else { const gr = x.createRadialGradient(c, c, 10, c, c, c); gr.addColorStop(0, '#d8ccb0'); gr.addColorStop(1, '#5a4a32'); x.fillStyle = gr; x.fillRect(0, 0, w, w); grime(x, w, w, 900, 0.12); }
    const ink = glow ? '#ffffff' : '#1a120c';
    x.strokeStyle = ink; x.lineWidth = 4; x.beginPath(); x.arc(c, c, c * 0.92, 0, 7); x.stroke();
    for (let i = 0; i < 12; i++) { const a = hourA(i); x.lineWidth = 4; x.beginPath(); x.moveTo(c + Math.sin(a) * c * 0.76, c - Math.cos(a) * c * 0.76); x.lineTo(c + Math.sin(a) * c * 0.88, c - Math.cos(a) * c * 0.88); x.stroke(); }
    x.fillStyle = ink; x.font = `bold ${num.length > 3 ? 62 : 80}px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(num, c, c + 6);
  });

  // ---------------- materials ----------------
  let MT = null;
  function mats() {
    if (MT) return MT;
    const T = texs();
    return (MT = {
      iron: SS.std(0xffffff, T.iron, 0.62, { metalness: 0.55 }), stone: SS.std(0xffffff, T.stone, 0.92),
      brass: SS.std(0xc8a04e, null, 0.32, { metalness: 0.88 }), chain: SS.std(0x3c3632, null, 0.5, { metalness: 0.8 }),
      bone: SS.std(0xd8ccb0, null, 0.7), horn: SS.std(0x2e241c, null, 0.5), wood: SS.std(0x2a1a12, null, 0.7),
      void: new THREE.MeshBasicMaterial({ color: 0x030303 }), hands: SS.std(0x16110d, null, 0.35, { metalness: 0.7, plain: true }),
      wax: SS.std(0xe6dccb, null, 0.55, { plain: true }), blackWax: SS.std(0x16120f, null, 0.45, { plain: true }),
      glass: new THREE.MeshStandardMaterial({ color: 0x9cc8d0, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.14, depthWrite: false }),
      gauge: new THREE.MeshStandardMaterial({ map: T.gauge, roughness: 0.6 }), needle: new THREE.MeshBasicMaterial({ color: 0x8a1010 }),
      paper: new THREE.MeshStandardMaterial({ map: T.paper, roughness: 0.9, side: THREE.DoubleSide }),
      burlap: SS.std(0x8a7350, null, 0.95), leather: SS.std(0x4a1e14, null, 0.7), cloth: SS.std(0x7a1a1a, null, 0.85),
      heart: SS.std(0x7a0e10, null, 0.4, { emissive: 0x300000, emissiveIntensity: 0.6 }), mirror: new THREE.MeshStandardMaterial({ color: 0x1c2a30, roughness: 0.05, metalness: 1 }),
      teal: new THREE.MeshBasicMaterial({ color: TEAL }), tealDim: new THREE.MeshBasicMaterial({ color: 0x0c3a36 }),
      liquid: new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.22, depthWrite: false }),
    });
  }
  const glowMat = (color, op = 0, tex) => new THREE.SpriteMaterial({ map: tex || texs().glow, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  function gearGeo(R, n, t) { // a cog in the y-z plane (its face toward x), with spoke holes
    return SS.geo(`fgMGear${R}_${n}_${t}`, () => {
      const sh = new THREE.Shape(), r = R * 0.84;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2, w = (PI * 2) / n;
        [[r, a], [R, a + w * 0.14], [R, a + w * 0.42], [r, a + w * 0.56]].forEach(([rr, aa], j) => { const px = Math.cos(aa) * rr, py = Math.sin(aa) * rr; if (!i && !j) sh.moveTo(px, py); else sh.lineTo(px, py); });
      }
      sh.closePath();
      const hole = new THREE.Path(); hole.absarc(0, 0, R * 0.16, 0, PI * 2, true); sh.holes.push(hole);
      for (let i = 0; i < 5; i++) { const h = new THREE.Path(), a = (i * PI * 2) / 5; h.absarc(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, R * 0.17, 0, PI * 2, true); sh.holes.push(h); }
      return new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: true, bevelThickness: t * 0.15, bevelSize: t * 0.15, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -t / 2).rotateY(PI / 2);
    });
  }

  // ---------------- the machine ----------------
  // In its own space: the back against the wall at z -0.5, the front toward +z, standing on the floor. 2.96 m to the tip of its spire.
  function buildMachine() {
    const M = mats(), T = texs(), root = new THREE.Group(), body = new THREE.Group(); root.add(body); // the body shudders when it works
    const add = (geo, mat, x, y, z, p = body, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
    const spr = (color, size, x, y, z, p, op = 0, tex) => { const s = new THREE.Sprite(glowMat(color, op, tex)); s.scale.setScalar(size); s.position.set(x, y, z); p.add(s); return s; };
    const P = { root, body, gears: [], sockets: [], flames: [], eyes: [], eyeGlow: [], chains: [], needles: [], steam: [] };
    const rivet = SS.geo('fgRivet', () => new THREE.SphereGeometry(0.012, 8, 6));

    // the plinth: two steps of dark stone, runes cut round the lower one, the name on a brass plate along the upper one
    P.runeMat = new THREE.MeshStandardMaterial({ map: T.rune, emissive: TEAL, emissiveMap: T.runeG, emissiveIntensity: 0, roughness: 0.92 });
    add(new THREE.BoxGeometry(1.76, 0.12, 1.0), [M.stone, M.stone, M.stone, M.stone, P.runeMat, M.stone], 0, 0.06, 0, root);
    P.plateMat = new THREE.MeshStandardMaterial({ map: T.plate, roughness: 0.35, metalness: 0.75, emissive: TEAL, emissiveMap: T.plateG, emissiveIntensity: 0 });
    add(new THREE.BoxGeometry(1.6, 0.11, 0.92), [M.stone, M.stone, M.stone, M.stone, P.plateMat, M.stone], 0, 0.175, -0.04, root);

    // the furnace housing: riveted iron with brass straps and four pillars
    add(new THREE.BoxGeometry(1.4, 1.07, 0.78), M.iron, 0, 0.765, -0.06); // its front at z 0.33
    for (const y of [0.3, 1.24]) add(new THREE.BoxGeometry(1.44, 0.05, 0.82), M.brass, 0, y, -0.06);
    for (const sx of [-1, 1]) {
      add(new THREE.BoxGeometry(0.05, 0.9, 0.012), M.brass, sx * 0.56, 0.77, 0.336);
      for (let i = 0; i < 6; i++) add(rivet, M.brass, sx * 0.56, 0.38 + i * 0.155, 0.344);
      for (const z of [0.31, -0.43]) {
        add(SS.geo('fgPillar', () => new THREE.CylinderGeometry(0.058, 0.068, 1.1, 14)), M.iron, sx * 0.7, 0.79, z);
        add(SS.geo('fgPillarB', () => new THREE.CylinderGeometry(0.085, 0.09, 0.07, 14)), M.brass, sx * 0.7, 0.265, z);
        add(SS.geo('fgPillarC', () => new THREE.SphereGeometry(0.078, 14, 10)), M.brass, sx * 0.7, 1.37, z);
      }
    }
    // the furnace mouth: an arch framed in brass, bone fangs above and below, a grille, cold fire behind it
    const MY = 0.34, MW = 0.3, MH = 0.3;
    const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, PI, false); s.lineTo(-w, 0); return s; };
    const inner = new THREE.ShapeGeometry(arch(MW, MH), 18);
    add(inner, M.void, 0, MY, 0.333).castShadow = false;
    T.fire.repeat.set(1 / (2 * MW), 1 / (MH + MW)); T.fire.offset.set(0.5, 0);
    P.fireMat = new THREE.MeshBasicMaterial({ map: T.fire, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const fireM = add(inner, P.fireMat, 0, MY, 0.338); fireM.castShadow = false; fireM.renderOrder = 2;
    const fr = new THREE.Shape(); fr.moveTo(-MW - 0.07, -0.05); fr.lineTo(MW + 0.07, -0.05); fr.lineTo(MW + 0.07, MH); fr.absarc(0, MH, MW + 0.07, 0, PI, false); fr.lineTo(-MW - 0.07, -0.05);
    const hole = new THREE.Path(); hole.moveTo(-MW, 0); hole.lineTo(-MW, MH); hole.absarc(0, MH, MW, PI, 0, true); hole.lineTo(MW, 0); hole.lineTo(-MW, 0); fr.holes.push(hole);
    add(new THREE.ExtrudeGeometry(fr, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 22 }), M.brass, 0, MY, 0.33);
    for (let i = 0; i < 9; i++) { const a = PI * (i / 8); add(rivet, M.brass, Math.cos(a) * (MW + 0.035), MY + MH + Math.sin(a) * (MW + 0.035), 0.39); }
    for (let i = -3; i <= 3; i++) { const x = i * 0.075, top = MH + Math.sqrt(Math.max(0, MW * MW - x * x)) - 0.01; add(new THREE.CylinderGeometry(0.009, 0.009, top, 8), M.iron, x, MY + top / 2, 0.346); }
    const fang = SS.geo('fgMFang', () => new THREE.ConeGeometry(0.028, 0.13, 6));
    for (let i = 0; i < 7; i++) {
      const a = PI * (0.12 + (0.76 * i) / 6), d = new V3(-Math.cos(a), -Math.sin(a), 0);
      const m = add(fang, M.bone, Math.cos(a) * (MW - 0.01), MY + MH + Math.sin(a) * (MW - 0.01), 0.365); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d); m.position.addScaledVector(d, 0.05); m.scale.setScalar(i === 3 ? 1.25 : 0.85 + (i % 2) * 0.2);
    }
    for (let i = 0; i < 5; i++) add(fang, M.bone, -0.22 + i * 0.11, MY + 0.05, 0.365).scale.setScalar(i % 2 ? 0.7 : 0.92);
    P.mouthGlow = spr(TEAL, 1.0, 0, MY + 0.3, 0.45, body);
    // two pressure gauges above the mouth: their needles climb as the furnace fills
    for (const s of [-1, 1]) {
      const gg = new THREE.Group(); gg.position.set(s * 0.43, 1.1, 0.335); body.add(gg);
      add(SS.geo('fgGaugeR', () => new THREE.TorusGeometry(0.055, 0.012, 8, 20)), M.brass, 0, 0, 0.01, gg);
      add(SS.geo('fgGaugeF', () => new THREE.CircleGeometry(0.052, 20)), M.gauge, 0, 0, 0.004, gg).castShadow = false;
      const nd = new THREE.Group(); nd.position.z = 0.012; gg.add(nd); add(SS.geo('fgNeedle', () => new THREE.BoxGeometry(0.005, 0.045, 0.003).translate(0, 0.02, 0)), M.needle, 0, 0, 0, nd);
      nd.rotation.z = 1.25; P.needles.push(nd);
    }

    // the clock tower
    add(new THREE.BoxGeometry(1.12, 1.06, 0.6), M.iron, 0, 1.83, -0.12); // its front at z 0.18
    for (const y of [1.31, 2.35]) add(new THREE.BoxGeometry(1.16, 0.04, 0.04), M.brass, 0, y, 0.19);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.04, 1.06, 0.04), M.brass, s * 0.56, 1.83, 0.19);
    const CY = 1.92;
    P.faceMat = new THREE.MeshStandardMaterial({ map: T.face, roughness: 0.75, emissive: TEAL, emissiveMap: T.faceG, emissiveIntensity: 0 });
    add(SS.geo('fgFace', () => new THREE.CircleGeometry(0.34, 48)), P.faceMat, 0, CY, 0.2).castShadow = false;
    add(SS.geo('fgBezel', () => new THREE.TorusGeometry(0.36, 0.034, 10, 48)), M.brass, 0, CY, 0.205);
    add(SS.geo('fgBezel2', () => new THREE.TorusGeometry(0.395, 0.012, 6, 48)), M.brass, 0, CY, 0.195);
    for (let i = 0; i < 12; i++) { const a = hourA(i); add(SS.geo('fgStud', () => new THREE.SphereGeometry(0.018, 10, 8)), i % 3 ? M.brass : M.bone, Math.sin(a) * 0.43, CY + Math.cos(a) * 0.43, 0.2); }
    const hand = (len, w, tip, mat) => {
      const g = new THREE.Group(), s = new THREE.Shape();
      s.moveTo(-w, -0.05); s.lineTo(w, -0.05); s.lineTo(w * 0.7, len - tip * 1.4); s.lineTo(tip, len - tip); s.lineTo(0, len); s.lineTo(-tip, len - tip); s.lineTo(-w * 0.7, len - tip * 1.4); s.lineTo(-w, -0.05);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat); g.add(m); return g;
    };
    P.hour = hand(0.19, 0.017, 0.036, M.hands); P.hour.position.set(0, CY, 0.214); body.add(P.hour);
    P.minute = hand(0.29, 0.011, 0.026, M.hands); P.minute.position.set(0, CY, 0.22); body.add(P.minute);
    P.secMat = new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0 });
    P.second = hand(0.31, 0.003, 0.008, P.secMat); P.second.position.set(0, CY, 0.226); body.add(P.second);
    add(SS.geo('fgPivot', () => new THREE.CylinderGeometry(0.022, 0.022, 0.03, 14).rotateX(PI / 2)), M.brass, 0, CY, 0.228);
    add(SS.geo('fgGlass', () => new THREE.CircleGeometry(0.35, 40)), M.glass, 0, CY, 0.238).renderOrder = 3;
    P.faceGlow = spr(TEAL, 1.2, 0, CY, 0.3, body);
    // three sockets under the clock, where the relics go
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.3;
      add(SS.geo('fgSockR', () => new THREE.TorusGeometry(0.048, 0.013, 8, 20)), M.brass, x, 1.405, 0.19);
      add(SS.geo('fgSockD', () => new THREE.CircleGeometry(0.044, 18)), M.void, x, 1.405, 0.183).castShadow = false;
      const orb = add(SS.geo('fgOrb', () => new THREE.SphereGeometry(0.034, 14, 10)), M.teal, x, 1.405, 0.2); orb.visible = false;
      P.sockets.push({ orb, glow: spr(TEAL, 0.32, x, 1.405, 0.24, body) });
    }
    // great gears on both sides of the tower, a smaller one meshing with each
    for (const s of [-1, 1]) {
      const big = add(gearGeo(0.26, 16, 0.05), M.brass, s * 0.585, 1.7, -0.1); big.userData.k = 1; P.gears.push(big);
      const sml = add(gearGeo(0.14, 9, 0.04), M.brass, s * 0.6, 2.08, 0.06); sml.userData.k = -0.26 / 0.14 * 16 / 9 * 9 / 16; P.gears.push(sml);
      for (const [y, z] of [[1.7, -0.1], [2.08, 0.06]]) add(SS.geo('fgAxle', () => new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12).rotateZ(PI / 2)), M.iron, s * 0.6, y, z);
      // a brass pipe rising behind it, an organ-pipe mouth at the top, a valve wheel
      add(SS.geo('fgPipe', () => new THREE.CylinderGeometry(0.045, 0.045, 1.32, 14)), M.brass, s * 0.68, 1.96, -0.36);
      add(SS.geo('fgPipeM', () => new THREE.CylinderGeometry(0.075, 0.048, 0.12, 14, 1, true)), M.brass, s * 0.68, 2.68, -0.36).material = M.brass;
      add(SS.geo('fgPipeR', () => new THREE.TorusGeometry(0.075, 0.01, 6, 16).rotateX(PI / 2)), M.brass, s * 0.68, 2.74, -0.36);
      for (const y of [1.45, 2.2]) add(SS.geo('fgPipeB', () => new THREE.TorusGeometry(0.05, 0.012, 6, 14).rotateX(PI / 2)), M.iron, s * 0.68, y, -0.36);
      const wh = new THREE.Group(); wh.position.set(s * 0.735, 2.42, -0.36); body.add(wh);
      add(SS.geo('fgWheel', () => new THREE.TorusGeometry(0.05, 0.008, 6, 16).rotateY(PI / 2)), M.iron, 0, 0, 0, wh);
      for (let i = 0; i < 3; i++) add(SS.geo('fgSpoke', () => new THREE.BoxGeometry(0.008, 0.1, 0.008)), M.iron, 0, 0, 0, wh, (i * PI) / 3, 0, 0);
      P.steam.push(new V3(s * 0.68, 2.78, -0.36));
    }
    // the gable: a pointed iron roof with brass edges, spires, and a horned skull with glowing eyes
    const gs = new THREE.Shape(); gs.moveTo(-0.6, 0); gs.lineTo(0.6, 0); gs.lineTo(0, 0.4); gs.lineTo(-0.6, 0);
    add(new THREE.ExtrudeGeometry(gs, { depth: 0.5, bevelEnabled: false }), M.iron, 0, 2.36, -0.37);
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(0.74, 0.035, 0.04), M.brass, s * -0.3, 2.56, 0.14, body, 0, 0, s * -0.588);
      add(SS.geo('fgFinial', () => new THREE.ConeGeometry(0.035, 0.16, 8)), M.brass, s * 0.6, 2.44, -0.12);
    }
    add(SS.geo('fgSpireB', () => new THREE.SphereGeometry(0.045, 12, 8)), M.brass, 0, 2.77, -0.12);
    add(SS.geo('fgSpire', () => new THREE.ConeGeometry(0.045, 0.2, 8)), M.brass, 0, 2.86, -0.12);
    const sk = new THREE.Group(); sk.position.set(0, 2.5, 0.17); body.add(sk);
    add(SS.geo('fgSkullC', () => new THREE.SphereGeometry(0.1, 18, 14).scale(1, 0.95, 0.9)), M.bone, 0, 0.02, 0, sk);
    add(SS.geo('fgSkullJ', () => new THREE.BoxGeometry(0.11, 0.05, 0.08)), M.bone, 0, -0.07, 0.02, sk);
    for (let i = -2; i <= 2; i++) add(SS.geo('fgSkullTooth', () => new THREE.BoxGeometry(0.014, 0.02, 0.01)), M.wax, i * 0.019, -0.048, 0.063, sk);
    add(SS.geo('fgNose', () => new THREE.CircleGeometry(0.016, 3)), M.void, 0, -0.022, 0.087, sk, 0, 0, -PI / 2).castShadow = false;
    P.eyeMat = new THREE.MeshBasicMaterial({ color: 0x0b2624 });
    for (const s of [-1, 1]) {
      add(SS.geo('fgSock', () => new THREE.CircleGeometry(0.027, 14)), M.void, s * 0.038, 0.008, 0.087, sk).castShadow = false;
      P.eyes.push(add(SS.geo('fgEye', () => new THREE.SphereGeometry(0.012, 8, 6)), P.eyeMat, s * 0.038, 0.008, 0.09, sk));
      P.eyeGlow.push(spr(TEAL, 0.14, s * 0.038, 0.008, 0.12, sk));
      const curve = new THREE.CatmullRomCurve3([new V3(s * 0.07, 0.06, -0.01), new V3(s * 0.15, 0.13, -0.03), new V3(s * 0.19, 0.24, -0.05), new V3(s * 0.15, 0.32, -0.07)]);
      add(new THREE.TubeGeometry(curve, 14, 0.019, 8, false), M.horn, 0, 0, 0, sk);
      const tip = add(SS.geo('fgHornT', () => new THREE.ConeGeometry(0.019, 0.07, 8)), M.horn, s * 0.135, 0.35, -0.075, sk); tip.rotation.z = s * 0.7;
    }

    // chains crossed over the furnace and across the clock, a padlock where they cross
    const linkGeo = SS.geo('fgLinkB', () => new THREE.TorusGeometry(0.026, 0.0075, 6, 12).scale(1, 1.55, 1));
    const chain = (a, b) => {
      const dir = b.clone().sub(a), len = dir.length(); dir.normalize();
      const n = Math.max(2, Math.round(len / 0.068)), q0 = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir);
      for (let i = 0; i < n; i++) {
        const m = add(linkGeo, M.chain, 0, 0, 0); m.position.copy(a).addScaledVector(dir, ((i + 0.5) * len) / n);
        m.quaternion.copy(q0).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), i % 2 ? PI / 2 : 0)); P.chains.push(m);
      }
    };
    chain(new V3(-0.66, 1.2, 0.41), new V3(0.66, 0.3, 0.41)); chain(new V3(0.66, 1.2, 0.41), new V3(-0.66, 0.3, 0.41));
    chain(new V3(-0.55, 1.6, 0.25), new V3(0.55, 1.6, 0.25));
    const lock = P.lock = new THREE.Group(); lock.position.set(0, 0.75, 0.44); body.add(lock);
    add(SS.geo('fgLockB', () => new THREE.BoxGeometry(0.16, 0.14, 0.06)), M.iron, 0, 0, 0, lock);
    add(SS.geo('fgLockP', () => new THREE.BoxGeometry(0.13, 0.11, 0.008)), M.brass, 0, 0, 0.032, lock);
    add(SS.geo('fgLockS', () => new THREE.TorusGeometry(0.05, 0.013, 8, 16, PI)), M.chain, 0, 0.07, 0, lock);
    P.keyMat = new THREE.MeshBasicMaterial({ color: 0x072624 });
    add(SS.geo('fgKeyH', () => new THREE.CircleGeometry(0.014, 12)), P.keyMat, 0, 0.012, 0.037, lock).castShadow = false;
    add(SS.geo('fgKeyS', () => new THREE.PlaneGeometry(0.01, 0.03)), P.keyMat, 0, -0.012, 0.037, lock).castShadow = false;
    P.keyGlow = spr(TEAL, 0.2, 0, 0, 0.06, lock);

    // candles on the corners of the plinth (they light when the relics are given)
    for (const s of [-1, 1]) {
      const cg = new THREE.Group(); cg.position.set(s * 0.79, 0.12, 0.42); root.add(cg);
      add(SS.geo('fgDish', () => new THREE.CylinderGeometry(0.08, 0.085, 0.015, 16)), M.brass, 0, 0.008, 0, cg);
      for (const [dx, dz, h, r] of [[0, -0.01, 0.21, 0.026], [-s * 0.052, 0.03, 0.14, 0.022], [s * 0.04, 0.038, 0.09, 0.02]]) {
        add(SS.geo(`fgCandle${h}`, () => new THREE.CylinderGeometry(r * 0.95, r, h, 12)), M.wax, dx, 0.015 + h / 2, dz, cg);
        for (let k = 0; k < 2; k++) { const a = rand(0, PI * 2); add(SS.geo('fgDrip', () => new THREE.SphereGeometry(0.008, 6, 5).scale(1, 2.2, 1)), M.wax, dx + Math.cos(a) * r, 0.015 + h - 0.015, dz + Math.sin(a) * r, cg); }
        add(SS.geo('fgWick', () => new THREE.BoxGeometry(0.003, 0.014, 0.003)), M.void, dx, 0.015 + h + 0.007, dz, cg);
        const f = new THREE.Sprite(glowMat(0xffffff, 0, T.flame)); f.scale.set(0.05, 0.09, 1); f.position.set(dx, 0.015 + h + 0.04, dz); cg.add(f);
        P.flames.push({ s: f, h: 0.09, ph: rand(0, 6) });
      }
    }
    // the glow it throws: a halo, a pool on the floor, and the circle of the last stand (all hidden while it sleeps)
    P.halo = spr(TEAL, 2.4, 0, 0.9, 0.8, root);
    P.pool = new THREE.Mesh(SS.geo('fgPool', () => new THREE.CircleGeometry(1.5, 32).rotateX(-PI / 2)), new THREE.MeshBasicMaterial({ map: T.glow, color: TEAL, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    P.pool.position.set(0, 0.022, 1.05); root.add(P.pool);
    P.ring = new THREE.Mesh(SS.geo('fgRing', () => new THREE.PlaneGeometry(RING_R * 2 + 0.6, RING_R * 2 + 0.6).rotateX(-PI / 2)), new THREE.MeshBasicMaterial({ map: T.ring, color: TEAL, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    P.ring.position.set(0, 0.04, 1.2); P.ring.visible = false; root.add(P.ring);
    return P;
  }

  // ---------------- the relics ----------------
  function relicModel(kind) {
    const M = mats(), g = new THREE.Group();
    const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
    const geo = SS.geo;
    switch (kind) {
      case 'candle':
        add(geo('rcDish', () => new THREE.CylinderGeometry(0.07, 0.075, 0.015, 16)), M.brass, 0, -0.11);
        add(geo('rcCup', () => new THREE.CylinderGeometry(0.03, 0.026, 0.04, 14)), M.brass, 0, -0.085);
        add(geo('rcRing', () => new THREE.TorusGeometry(0.022, 0.005, 6, 12)), M.brass, 0.085, -0.105, 0, PI / 2, 0, 0);
        add(geo('rcWax', () => new THREE.CylinderGeometry(0.023, 0.025, 0.17, 14)), M.blackWax, 0, 0.0);
        for (let i = 0; i < 3; i++) { const a = i * 2.1; add(geo('rcDrip', () => new THREE.SphereGeometry(0.007, 6, 5).scale(1, 2.4, 1)), M.blackWax, Math.cos(a) * 0.023, 0.07, Math.sin(a) * 0.023); }
        g.userData.flameY = 0.12; break;
      case 'skull': case 'hskull':
        add(geo('rsC', () => new THREE.SphereGeometry(0.075, 16, 12).scale(1, 0.95, 1.12)), M.bone, 0, 0.02, 0);
        add(geo('rsJ', () => new THREE.BoxGeometry(0.075, 0.034, 0.06)), M.bone, 0, -0.048, 0.035);
        for (const s of [-1, 1]) { add(geo('rsS', () => new THREE.CircleGeometry(0.019, 12)), M.void, s * 0.028, 0.012, 0.083); add(geo('rsE', () => new THREE.SphereGeometry(0.008, 8, 6)), M.teal, s * 0.028, 0.012, 0.085); }
        for (let i = -2; i <= 2; i++) add(geo('rsT', () => new THREE.BoxGeometry(0.01, 0.014, 0.008)), M.wax, i * 0.013, -0.032, 0.066);
        if (kind === 'hskull') for (const s of [-1, 1]) {
          const c = new THREE.CatmullRomCurve3([new V3(s * 0.05, 0.06, 0), new V3(s * 0.1, 0.11, -0.01), new V3(s * 0.12, 0.18, -0.03), new V3(s * 0.09, 0.23, -0.05)]);
          add(new THREE.TubeGeometry(c, 10, 0.012, 6, false), M.horn);
        }
        break;
      case 'key':
        add(geo('rkS', () => new THREE.CylinderGeometry(0.011, 0.011, 0.24, 10)), M.brass, 0, -0.01);
        add(geo('rkB', () => new THREE.TorusGeometry(0.045, 0.011, 8, 18)), M.brass, 0, 0.15);
        add(geo('rkG', () => new THREE.SphereGeometry(0.018, 10, 8)), M.teal, 0, 0.15);
        add(geo('rkC', () => new THREE.TorusGeometry(0.016, 0.006, 6, 12).rotateX(PI / 2)), M.brass, 0, 0.1);
        add(geo('rkT1', () => new THREE.BoxGeometry(0.05, 0.028, 0.012)), M.brass, 0.03, -0.1);
        add(geo('rkT2', () => new THREE.BoxGeometry(0.02, 0.016, 0.012)), M.brass, 0.048, -0.12);
        break;
      case 'bell':
        add(geo('rbB', () => new THREE.LatheGeometry([[0, 0.07], [0.025, 0.068], [0.04, 0.05], [0.045, 0.02], [0.058, -0.03], [0.07, -0.052], [0.062, -0.054], [0.04, -0.02], [0.03, 0.03], [0, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 22)), M.brass, 0, 0);
        add(geo('rbH', () => new THREE.CylinderGeometry(0.012, 0.014, 0.09, 10)), M.wood, 0, 0.11);
        add(geo('rbK', () => new THREE.SphereGeometry(0.02, 10, 8)), M.wood, 0, 0.16);
        add(geo('rbC', () => new THREE.SphereGeometry(0.016, 10, 8)), M.teal, 0, -0.045);
        break;
      case 'heart':
        add(geo('rhJ', () => new THREE.CylinderGeometry(0.07, 0.07, 0.17, 18, 1, true)), M.glass, 0, 0).renderOrder = 2;
        add(geo('rhL', () => new THREE.CylinderGeometry(0.065, 0.065, 0.14, 16)), M.liquid, 0, -0.012).renderOrder = 1;
        add(geo('rhLid', () => new THREE.CylinderGeometry(0.075, 0.075, 0.02, 18)), M.brass, 0, 0.095);
        add(geo('rhKnob', () => new THREE.SphereGeometry(0.016, 8, 6)), M.brass, 0, 0.112);
        add(geo('rhBase', () => new THREE.CylinderGeometry(0.072, 0.072, 0.012, 18)), M.brass, 0, -0.088);
        for (const s of [-1, 1]) add(geo('rhA', () => new THREE.SphereGeometry(0.03, 12, 10)), M.heart, s * 0.018, 0.012, 0);
        add(geo('rhP', () => new THREE.ConeGeometry(0.043, 0.06, 14)), M.heart, 0, -0.03, 0, PI, 0, 0);
        add(geo('rhV', () => new THREE.CylinderGeometry(0.008, 0.01, 0.04, 8)), M.heart, 0.012, 0.05, 0, 0, 0, -0.3);
        break;
      case 'doll':
        add(geo('rdB', () => new THREE.CylinderGeometry(0.035, 0.048, 0.11, 10)), M.burlap, 0, -0.02);
        add(geo('rdH', () => new THREE.SphereGeometry(0.045, 12, 10)), M.burlap, 0, 0.072);
        for (const s of [-1, 1]) {
          add(geo('rdEye', () => new THREE.CylinderGeometry(0.009, 0.009, 0.004, 10).rotateX(PI / 2)), M.void, s * 0.016, 0.08, 0.043);
          add(geo('rdArm', () => new THREE.CylinderGeometry(0.011, 0.012, 0.08, 8)), M.burlap, s * 0.055, 0.0, 0, 0, 0, s * 1.15);
          add(geo('rdLeg', () => new THREE.CylinderGeometry(0.013, 0.014, 0.07, 8)), M.burlap, s * 0.02, -0.105, 0);
        }
        add(geo('rdM', () => new THREE.BoxGeometry(0.03, 0.003, 0.003)), M.void, 0, 0.055, 0.044);
        add(geo('rdX', () => new THREE.BoxGeometry(0.06, 0.012, 0.004)), M.cloth, 0, 0.0, 0.034, 0, 0, 0.4);
        for (const [x, y, z, rx, rz] of [[0.02, 0.1, 0.02, 0.5, -0.4], [-0.03, 0.02, 0.03, 0.9, 0.3], [0.03, -0.03, 0.035, 1.2, -0.2]]) {
          const pin = new THREE.Group(); pin.position.set(x, y, z); pin.rotation.set(rx, 0, rz); g.add(pin);
          const sh = new THREE.Mesh(geo('rdPin', () => new THREE.CylinderGeometry(0.0018, 0.0018, 0.07, 5)), M.brass); sh.position.y = 0.02; pin.add(sh);
          const hd = new THREE.Mesh(geo('rdPinH', () => new THREE.SphereGeometry(0.007, 8, 6)), M.teal); hd.position.y = 0.056; pin.add(hd);
        }
        break;
      case 'book':
        add(geo('rbkC', () => new THREE.BoxGeometry(0.17, 0.23, 0.045)), M.leather, 0, 0);
        add(geo('rbkP', () => new THREE.BoxGeometry(0.155, 0.22, 0.036)), M.wax, 0.01, 0);
        for (const [x, y] of [[-0.08, 0.11], [0.08, 0.11], [-0.08, -0.11], [0.08, -0.11]]) add(geo('rbkK', () => new THREE.BoxGeometry(0.026, 0.026, 0.05)), M.brass, x, y, 0);
        add(geo('rbkS', () => new THREE.BoxGeometry(0.05, 0.03, 0.052)), M.brass, 0.085, 0, 0);
        add(geo('rbkR', () => new THREE.TorusGeometry(0.04, 0.005, 6, 24)), M.teal, 0, 0.0, 0.0235);
        add(geo('rbkR2', () => new THREE.TorusGeometry(0.022, 0.003, 6, 3)), M.teal, 0, 0.0, 0.0235);
        break;
      case 'mirror':
        add(geo('rmF', () => new THREE.TorusGeometry(0.068, 0.012, 8, 28).scale(1, 1.3, 1)), M.brass, 0, 0.04);
        add(geo('rmG', () => new THREE.CircleGeometry(0.068, 28).scale(1, 1.3, 1)), M.mirror, 0, 0.04, 0.002);
        add(geo('rmCr', () => new THREE.BoxGeometry(0.004, 0.1, 0.001)), M.teal, 0.01, 0.05, 0.004, 0, 0, 0.5);
        add(geo('rmCr2', () => new THREE.BoxGeometry(0.003, 0.05, 0.001)), M.teal, -0.012, 0.02, 0.004, 0, 0, -0.7);
        add(geo('rmH', () => new THREE.CylinderGeometry(0.011, 0.013, 0.12, 10)), M.brass, 0, -0.1);
        add(geo('rmK', () => new THREE.SphereGeometry(0.017, 10, 8)), M.brass, 0, -0.165);
        break;
      case 'charm':
        add(geo('rtP', () => new THREE.PlaneGeometry(0.07, 0.21)), M.paper, 0, -0.01);
        add(geo('rtC', () => new THREE.TorusGeometry(0.02, 0.003, 6, 12)), M.cloth, 0, 0.115);
        add(geo('rtB', () => new THREE.SphereGeometry(0.014, 10, 8)), M.brass, 0, 0.09);
        add(geo('rtT', () => new THREE.ConeGeometry(0.012, 0.05, 8)), M.cloth, 0.03, -0.12, 0.005);
        break;
      case 'lantern':
        add(geo('rlB', () => new THREE.CylinderGeometry(0.05, 0.055, 0.02, 12)), M.brass, 0, -0.09);
        add(geo('rlT', () => new THREE.ConeGeometry(0.058, 0.05, 12)), M.brass, 0, 0.085);
        add(geo('rlG', () => new THREE.CylinderGeometry(0.042, 0.042, 0.15, 12, 1, true)), M.glass, 0, -0.005).renderOrder = 2;
        for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4; add(geo('rlBar', () => new THREE.BoxGeometry(0.006, 0.16, 0.006)), M.brass, Math.cos(a) * 0.044, -0.005, Math.sin(a) * 0.044); }
        add(geo('rlF', () => new THREE.SphereGeometry(0.02, 10, 8).scale(1, 1.5, 1)), M.teal, 0, -0.01);
        add(geo('rlH', () => new THREE.TorusGeometry(0.03, 0.005, 6, 12, PI)), M.brass, 0, 0.11);
        break;
      case 'locket':
        add(geo('roC', () => new THREE.CylinderGeometry(0.045, 0.045, 0.016, 20).rotateX(PI / 2).scale(1, 1.25, 1)), M.brass, 0, 0);
        add(geo('roR', () => new THREE.TorusGeometry(0.035, 0.004, 6, 20).scale(1, 1.25, 1)), M.brass, 0, 0, 0.009);
        add(geo('roG', () => new THREE.SphereGeometry(0.014, 10, 8)), M.teal, 0, 0, 0.01);
        for (let i = 0; i < 6; i++) add(geo('roL', () => new THREE.TorusGeometry(0.008, 0.002, 4, 8)), M.brass, Math.sin(i * 0.5) * 0.01, 0.065 + i * 0.013, 0, 0, i % 2 ? PI / 2 : 0, 0);
        break;
      case 'gear':
        add(gearGeo(0.1, 12, 0.025), M.brass, 0, 0, 0, 0, PI / 2, 0);
        add(geo('rgH', () => new THREE.CylinderGeometry(0.02, 0.02, 0.035, 12).rotateX(PI / 2)), M.teal, 0, 0, 0);
        break;
    }
    return g;
  }
  // one of the four ghost clocks: a round wall clock in a dark wooden case, a pendulum box under it
  function clockModel(num) {
    const M = mats(), g = new THREE.Group(), idx = HOURS.indexOf(num);
    const add = (geo, mat, x, y, z, p = g, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; p.add(m); return m; };
    const faceMat = new THREE.MeshStandardMaterial({ map: ghostFace(num, false), emissive: TEAL, emissiveMap: ghostFace(num, true), emissiveIntensity: 0, roughness: 0.75 });
    add(SS.geo('gcCase', () => new THREE.CylinderGeometry(0.23, 0.23, 0.07, 28).rotateX(PI / 2)), M.wood, 0, 0, 0.035);
    add(SS.geo('gcBezel', () => new THREE.TorusGeometry(0.205, 0.018, 8, 32)), M.brass, 0, 0, 0.072);
    add(SS.geo('gcFace', () => new THREE.CircleGeometry(0.19, 28)), faceMat, 0, 0, 0.071).castShadow = false;
    // no hands: its hour is the one thing you must read, so it stands alone on the face (a pointer on the rim marks it)
    const tick = add(SS.geo('gcTick', () => new THREE.ConeGeometry(0.016, 0.04, 3)), M.brass, Math.sin(hourA(idx)) * 0.17, Math.cos(hourA(idx)) * 0.17, 0.078); tick.rotation.z = PI - hourA(idx);
    add(SS.geo('gcCase2', () => new THREE.BoxGeometry(0.16, 0.28, 0.06)), M.wood, 0, -0.35, 0.03);
    add(SS.geo('gcWin', () => new THREE.PlaneGeometry(0.11, 0.2)), M.void, 0, -0.355, 0.061).castShadow = false;
    const pend = new THREE.Group(); pend.position.set(0, -0.25, 0.064); g.add(pend);
    add(SS.geo('gcRod', () => new THREE.BoxGeometry(0.005, 0.15, 0.003).translate(0, -0.075, 0)), M.brass, 0, 0, 0, pend);
    add(SS.geo('gcBob', () => new THREE.CylinderGeometry(0.03, 0.03, 0.006, 16).rotateX(PI / 2)), M.brass, 0, -0.155, 0, pend);
    add(SS.geo('gcTop', () => new THREE.ConeGeometry(0.03, 0.07, 8)), M.brass, 0, 0.26, 0.035);
    const glow = new THREE.Sprite(glowMat(TEAL, 0)); glow.scale.setScalar(1.0); glow.position.set(0, 0, 0.16); g.add(glow);
    const flame = new THREE.Sprite(glowMat(GOLD, 0, texs().flame)); flame.scale.set(0.14, 0.24, 1); flame.position.set(0, 0.36, 0.05); g.add(flame);
    return { root: g, faceMat, glow, flame, pend };
  }
  // the brazier the witch-flame burns in: an iron bowl on three legs
  function brazierModel() {
    const M = mats(), T = texs(), g = new THREE.Group();
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    const rod = (a, b, r) => { const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(r, r, d.length(), 8), M.chain, 0, 0, 0); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); return m; };
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3; rod(new V3(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3), new V3(Math.cos(a) * 0.1, 0.92, Math.sin(a) * 0.1), 0.016);
      add(SS.geo('bzFoot', () => new THREE.SphereGeometry(0.03, 8, 6)), M.chain, Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3);
    }
    add(SS.geo('bzRing', () => new THREE.TorusGeometry(0.2, 0.01, 6, 20).rotateX(PI / 2)), M.chain, 0, 0.36, 0);
    add(SS.geo('bzBowl', () => new THREE.LatheGeometry([[0, 0], [0.1, 0.0], [0.22, 0.07], [0.28, 0.16], [0.29, 0.175], [0.27, 0.175], [0.21, 0.09], [0.1, 0.03], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 22)), M.chain, 0, 0.9, 0);
    add(SS.geo('bzRim', () => new THREE.TorusGeometry(0.285, 0.014, 6, 24).rotateX(PI / 2)), M.brass, 0, 1.075, 0);
    const coal = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.9, emissive: TEAL, emissiveIntensity: 0 });
    for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.12 : 0; add(SS.geo('bzCoal', () => new THREE.DodecahedronGeometry(0.06, 0)), coal, Math.cos(a) * r, 0.99 + (i ? 0 : 0.03), Math.sin(a) * r).rotation.set(rand(0, 3), rand(0, 3), 0); }
    const flames = [];
    for (let i = 0; i < 3; i++) { const f = new THREE.Sprite(glowMat(0xffffff, 0, T.flame)); f.position.set((i - 1) * 0.08, 1.25, (i % 2) * 0.05); f.scale.set(0.3, 0.55, 1); g.add(f); flames.push({ s: f, ph: rand(0, 6), k: i === 1 ? 1.2 : 0.85 }); }
    const glow = new THREE.Sprite(glowMat(TEAL, 0)); glow.scale.setScalar(1.8); glow.position.y = 1.2; g.add(glow);
    return { root: g, flames, glow, coal };
  }

  // ---------------- where everything goes ----------------
  // Only the map's own grid decides where things may go. The machine takes the first spot of a seeded order that is free,
  // so it stands in the same place every match (what this match put down, perk machines, wall weapons and the props
  // scattered at random, only rules a spot out). The relics, the ghost clocks and the brazier are somewhere else every
  // match, so the hunt never goes stale. In co-op the host's layout is the one everyone builds.
  function survey(g, rnd) {
    const cols = g.cols, rows = g.rows, idx = (c, r) => r * cols + c;
    const doorAt = new Set(g.doors.map((d) => idx(d.c, d.r))), crackAt = new Set(g.secrets.map((s) => idx(s.c, s.r)));
    const bfs = (c0, r0) => { // walk the map (through doors you can buy, walls you can break and down stairs), like the perk machines do
      const dist = new Int32Array(cols * rows).fill(-1), q = [idx(c0, r0)]; dist[q[0]] = 0;
      for (let h = 0; h < q.length; h++) {
        const i = q[h], c = i % cols, r = (i / cols) | 0, next = [];
        for (const [dc, dr] of DIR4) { const nc = c + dc, nr = r + dr; if (nc >= 0 && nr >= 0 && nc < cols && nr < rows) next.push(idx(nc, nr)); }
        if (g.links && g.links[i] !== undefined) { const a = g.arrive[g.links[i]]; if (a) next.push(idx(Math.round(a.x / S), Math.round(a.z / S))); }
        for (const j of next) { if (dist[j] >= 0) continue; const jc = j % cols, jr = (j / cols) | 0; if (!(g.walk(jc, jr) || doorAt.has(j) || crackAt.has(j))) continue; dist[j] = dist[i] + 1; q.push(j); }
      }
      return dist;
    };
    const home = bfs(g.start.c, g.start.r);
    const special = (c, r) => [[0, 0], ...DIR8].some(([dc, dr]) => { const ch = g.tile(c + dc, r + dr), j = idx(c + dc, r + dr); return 'GFHL^?P'.includes(ch) || doorAt.has(j) || crackAt.has(j); });
    const floor = [], wall = [], open = [];
    for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
      const d = home[idx(c, r)];
      if (d < 0 || !'.,-='.includes(g.tile(c, r)) || special(c, r) || Math.hypot(c - g.start.c, r - g.start.r) < 2.5) continue;
      const t = { c, r, d, j: rnd() }; floor.push(t); // (j: its place in the seeded order)
      const w = DIR4.find(([dc, dr]) => g.tile(c + dc, r + dr) === '#' && !doorAt.has(idx(c + dc, r + dr)) && !crackAt.has(idx(c + dc, r + dr)));
      if (w) wall.push(Object.assign({}, t, { dc: w[0], dr: w[1] }));
      if (DIR8.every(([dc, dr]) => g.walk(c + dc, r + dr) && g.tile(c + dc, r + dr) !== 'T')) open.push(t);
    }
    const used = [];
    for (const b of g.boxSpots || []) used.push([b.c, b.r, 2.5]);
    if (g.wallbuys) for (const w of g.wallbuys.list) used.push([w.c, w.r, 2]);
    if (g.eggs) for (const e of g.eggs.list) if (e.x !== undefined) used.push([Math.round(e.x / S), Math.round(e.z / S), 2]);
    if (g.perks) for (const p of g.perks.list) used.push([p.c, p.r, 2.2]);
    const free = (c, r, rad = 0.45) => !(g.town && g.town.keep && g.town.keep(c, r)) && !used.some(([uc, ur, dd]) => Math.hypot(uc - c, ur - r) < dd) && g.canStand(c * S, r * S, rad);
    return { idx, doorAt, crackAt, bfs, home, floor, wall, open, free };
  }
  // against a wall (a real one behind it), room in front and to both sides, about half way out into the map
  function machineSpot(g, sv) {
    for (const strict of [true, false]) {
      const cands = [];
      for (const t of sv.floor) {
        const { c, r } = t;
        const walls = DIR4.filter(([dc, dr]) => SOLID.includes(g.tile(c + dc, r + dr)) && !sv.doorAt.has(sv.idx(c + dc, r + dr)) && !sv.crackAt.has(sv.idx(c + dc, r + dr)));
        if (walls.length !== 1) continue;
        const [dc, dr] = walls[0];
        if (strict && g.tile(c + dc, r + dr) !== '#') continue;
        if (!g.walk(c - dc, r - dr) || !g.walk(c - 2 * dc, r - 2 * dr) || !g.walk(c + dr, r + dc) || !g.walk(c - dr, r - dc)) continue;
        cands.push(Object.assign({}, t, { dc, dr }));
      }
      if (!cands.length) continue;
      const max = Math.max(...cands.map((k) => k.d)), mid = cands.filter((k) => k.d >= max * 0.3 && k.d <= max * 0.75);
      for (const pool of [mid, cands]) {
        const k = pool.slice().sort((a, b) => a.j - b.j).find((t) => sv.free(t.c, t.r, 0.8) && g.canStand((t.c - t.dc) * S, (t.r - t.dr) * S, 0.45) && g.canStand(t.c * S - t.dc * 1.3, t.r * S - t.dr * 1.3, 0.45));
        if (k) return k;
      }
    }
    // no free wall (open ground, its walls lined with graves, trees and machines): it stands on its own in a clearing,
    // its back to the edge of the map and its face to the middle
    const cc = (g.cols - 1) / 2, cr = (g.rows - 1) / 2, base = sv.open.length ? sv.open : sv.floor, max = Math.max(1, ...base.map((t) => t.d));
    for (const pool of [base.filter((t) => t.d >= max * 0.25 && t.d <= max * 0.8), base]) {
      for (const t of pool.slice().sort((a, b) => a.j - b.j)) {
        const dx = t.c - cc, dz = t.r - cr, [dc, dr] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1];
        if (sv.free(t.c, t.r, 0.9) && g.canStand((t.c - dc) * S, (t.r - dr) * S, 0.45) && g.walk(t.c - 2 * dc, t.r - 2 * dr)) return Object.assign({}, t, { dc, dr });
      }
    }
    return null;
  }
  // n spots far from what is already taken and from each other: among the farthest that are free, one at random
  function spread(cands, n, taken, minD, ok) {
    const out = [], jit = new Map(cands.map((t) => [t, Math.random() * 6]));
    for (let k = 0; k < n; k++) {
      let best = null;
      for (const want of [minD, minD * 0.5, 1]) { // (never on the very tile of something else)
        let bs = -1;
        for (const t of cands) {
          if (out.includes(t)) continue;
          const m = Math.min(...taken.map(([c, r]) => Math.hypot(c - t.c, r - t.r)));
          const sc = m + jit.get(t);
          if (m < want || sc <= bs || !ok(t)) continue;
          bs = sc; best = t;
        }
        if (best) break;
      }
      if (!best) break;
      out.push(best); taken.push([best.c, best.r]);
    }
    return out;
  }

  // ======================= the quest =======================
  class Forge {
    constructor(g) {
      this.g = g; this.ok = false; this.near = null; this.clock = 0; this.step = 0;
      this.relics = []; this.clocks = []; this.taken = 0; this.souls = 0; this.need = 24; this.seq = null; this.rung = 0;
      this.flame = null; this.wind = null; this.open = false; this.forging = null; this.anim = null; this.myBlockers = [];
      this.wisps = []; this.parts = []; this.debris = []; this.flare = 0; this.jolt = 0; this.reqCd = 0; this.tickT = 0; this.tock = false;
      this.hh = hourA(3 + 33 / 60); this.hm = (33 / 60) * PI * 2; this.offerT = -1; this.doneT = 0;
      this.def = QUESTS[g.map.id] || QUESTS._;
      const old = document.getElementById('quest'); if (old) old.remove();
      if (g.mode && g.mode.noForge) { this.off = true; return; } // the ladder hands you its guns: no forge in Gun Game
      try { this.layout = this.plan(); this.build(this.layout); this.ok = true; }
      catch (err) { console.error('the witching hour:', err); this.teardown(); this.layout = null; }
      if (this.ok && g.isHost && g.net) g.net.send({ t: 'q', o: 'lay', L: this.layout }); // the team builds it all where the host has it
      if (this.ok) this.buildHud();
    }
    // ---- where it all goes (plain tile numbers, so the host can send it to the team) ----
    plan() {
      const g = this.g, sv = survey(g, seeded('witching:' + g.map.id));
      const m = machineSpot(g, sv); if (!m) throw new Error('no wall for the machine');
      const taken = [[m.c, m.r]], ok = (t) => sv.free(t.c, t.r, 0.45);
      const rel = spread(sv.floor, 3, taken, 6, ok).map((t) => [t.c, t.r]); // the relics: far apart
      const rh = seeded('hours:' + g.map.id), hrs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
      for (let i = hrs.length - 1; i > 0; i--) { const j = Math.floor(rh() * (i + 1)); [hrs[i], hrs[j]] = [hrs[j], hrs[i]]; }
      // the ghost clocks: on walls far apart, each showing its own hour (any the walls have no room for float in the open)
      const ct = spread(sv.wall, 4, taken, 5, ok);
      if (ct.length < 4) ct.push(...spread(sv.floor.filter((t) => !taken.some(([c, r]) => c === t.c && r === t.r)), 4 - ct.length, taken, 5, ok));
      const clk = ct.map((t, i) => [t.c, t.r, t.dc || 0, t.dr || 0, hrs[i]]);
      // the brazier: in the open, as far from the machine as you can walk
      const fromM = sv.bfs(m.c, m.r), far = (t) => fromM[sv.idx(t.c, t.r)];
      const pool = (sv.open.length ? sv.open : sv.floor).filter((t) => far(t) > 0 && Math.min(...taken.map(([c, r]) => Math.hypot(c - t.c, r - t.r))) >= 3);
      pool.sort((a, b) => far(b) - far(a) || a.r - b.r || a.c - b.c);
      const top = pool.slice(0, Math.max(1, Math.ceil(pool.length * 0.3))).sort(() => Math.random() - 0.5);
      const bt = top.find((t) => sv.free(t.c, t.r, 0.5)) || pool.find((t) => sv.free(t.c, t.r, 0.5)) || pool[0] || sv.floor[0];
      if (!bt) throw new Error('no room for the brazier');
      return { m: [m.c, m.r, m.dc, m.dr], rel, clk, brz: [bt.c, bt.r], fT: clamp(Math.round(16 + (Math.max(1, far(bt)) * S) / 2.4), 30, 110) }; // fT: seconds to carry the flame home
    }
    // ---- putting it all in the world ----
    build(L) {
      const g = this.g, def = this.def;
      this.group = new THREE.Group(); g.scene.add(this.group);
      const block = (x, z, r) => { const b = { x, z, r }; (g.blockers || (g.blockers = [])).push(b); this.myBlockers.push(b); };
      const [mc, mr, mdc, mdr] = L.m;
      const P = this.P = buildMachine(), x = mc * S + mdc * (S / 2 - 0.54), z = mr * S + mdr * (S / 2 - 0.54);
      P.root.position.set(x, 0, z); P.root.rotation.y = Math.atan2(-mdc, -mdr); this.group.add(P.root); P.root.updateMatrixWorld(true);
      this.m = { c: mc, r: mr, x, z, fx: -mdc, fz: -mdr };
      this.front = P.root.localToWorld(new V3(0, 0, 1.25)); this.front.y = 0; // where you stand to use it
      this.ringC = P.root.localToWorld(new V3(0, 0, 1.2)); this.mouthW = P.root.localToWorld(new V3(0, 0.62, 0.36));
      for (const lx of [-0.42, 0.42]) { const w = P.root.localToWorld(new V3(lx, 0, -0.04)); block(w.x, w.z, 0.56); }
      // the relics: floating over a burnt sigil (hidden until it wakes)
      L.rel.forEach(([c, r], i) => {
        const [kind, name] = def[i % def.length], root = new THREE.Group(); root.position.set(c * S, 1.05, r * S); root.visible = false; this.group.add(root);
        const model = relicModel(kind); model.scale.setScalar(1.7); root.add(model);
        const glow = new THREE.Sprite(glowMat(TEAL, 0.5)); glow.scale.setScalar(1.0); root.add(glow);
        let fl = null; if (model.userData.flameY) { fl = new THREE.Sprite(glowMat(0xffffff, 0.9, texs().flame)); fl.scale.set(0.07, 0.13, 1); fl.position.y = model.userData.flameY * 1.7 + 0.04; root.add(fl); }
        const sig = new THREE.Mesh(SS.geo('fgSigil', () => new THREE.PlaneGeometry(1.5, 1.5).rotateX(-PI / 2)), new THREE.MeshBasicMaterial({ map: texs().sigil, color: TEAL, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
        sig.position.set(c * S, 0.03, r * S); sig.visible = false; this.group.add(sig);
        this.relics.push({ root, model, glow, fl, sig, x: c * S, z: r * S, c, r, kind, name, taken: false, takeT: -1, ph: i * 2.1, wT: rand(2, 6) });
      });
      // the four ghost clocks
      L.clk.forEach(([c, r, dc, dr, h], i) => {
        const num = HOURS[h % 12], C = clockModel(num);
        let px = c * S, pz = r * S, py = CLOCK_Y, ry;
        if (dc || dr) { px += dc * (S / 2 - 0.02); pz += dr * (S / 2 - 0.02); ry = Math.atan2(-dc, -dr); }
        else { py = 2.1; ry = Math.atan2(this.m.x - px, this.m.z - pz); } // (no walls to hang on: it floats, facing the machine)
        C.root.position.set(px, py, pz); C.root.rotation.y = ry; C.root.scale.setScalar(1.3); this.group.add(C.root);
        this.clocks.push(Object.assign(C, { x: px, y: py, z: pz, c, r, num, lit: false, cd: 0, flashT: 0, bad: 0, ph: i * 1.7 }));
      });
      // the brazier
      const B = this.brz = brazierModel(); B.x = L.brz[0] * S; B.z = L.brz[1] * S; B.root.position.set(B.x, 0, B.z); this.group.add(B.root);
      block(B.x, B.z, 0.34);
      this.flameT = L.fT || 45;
      this.used = [{ c: mc, r: mr }].concat(this.clocks.map((k) => ({ c: k.c, r: k.r }))); // (js/skies.js keeps its windows clear of these)
      // the flame you carry: in the world over the carrier's shoulder, and in first person in your left hand
      this.carryW = new THREE.Group(); this.carryW.visible = false; this.group.add(this.carryW);
      const cf = new THREE.Sprite(glowMat(0xffffff, 0.95, texs().flame)); cf.scale.set(0.16, 0.28, 1); this.carryW.add(cf);
      const cg = new THREE.Sprite(glowMat(TEAL, 0.5)); cg.scale.setScalar(0.9); this.carryW.add(cg);
      if (g.vm && g.vm.root) {
        this.carryV = new THREE.Group(); this.carryV.position.set(-0.17, -0.11, -0.4); this.carryV.visible = false; g.vm.root.add(this.carryV);
        const vf = new THREE.Sprite(glowMat(0xffffff, 0.95, texs().flame)); vf.scale.set(0.07, 0.12, 1); this.carryV.add(vf);
        const vg = new THREE.Sprite(glowMat(TEAL, 0.45)); vg.scale.setScalar(0.3); this.carryV.add(vg);
      }
    }
    teardown() {
      const g = this.g;
      if (this.group) g.scene.remove(this.group);
      if (this.carryV && this.carryV.parent) this.carryV.parent.remove(this.carryV);
      if (g.blockers) for (const b of this.myBlockers) { const i = g.blockers.indexOf(b); if (i >= 0) g.blockers.splice(i, 1); }
      this.group = null; this.carryV = null; this.myBlockers = []; this.relics = []; this.clocks = []; this.ok = false; this.near = null;
    }
    // a guest: the host's layout came (props fall differently on every screen, so it may stand elsewhere here)
    relayout(L) {
      if (!L || !Array.isArray(L.m) || !Array.isArray(L.rel) || !Array.isArray(L.clk) || !Array.isArray(L.brz)) return;
      if (this.ok && JSON.stringify(this.layout) === JSON.stringify(L)) return; // (it already stands there)
      this.teardown();
      try { this.layout = L; this.build(L); this.ok = true; if (!this.hud) this.buildHud(); }
      catch (err) { console.error('the witching hour (the host\'s layout):', err); this.teardown(); }
    }
    at(y = 1.2) { return { x: this.m.x, y, z: this.m.z }; }
    who(id) { const g = this.g; if (id === g.myId) return 'YOU'; const p = g.net && g.net.players && g.net.players[id]; return String((p && p.name) || 'A TEAMMATE').toUpperCase(); }
    get shootable() { return this.ok && this.step === 4; }
    get carrying() { return !!(this.ok && this.flame && this.flame.by === this.g.myId); } // (no running with the witch-flame)

    // ---- co-op: ask the host (or decide, when we are the host); the host tells everyone what happened ----
    req(ev, d = {}) {
      const g = this.g;
      if (g.isHost) this.handle(ev, d, g.myId);
      else if (g.net) g.net.send(Object.assign({ t: 'q', r: ev, by: g.myId }, d));
    }
    out(o, d = {}) { this.apply(o, d); if (this.g.net) this.g.net.send(Object.assign({ t: 'q', o }, d)); }
    onNet(m, from) {
      if (!m) return;
      if (m.o === 'lay') { if (!this.g.isHost && !this.off) this.relayout(m.L); return; }
      if (!this.ok) return;
      if (m.r !== undefined) { if (this.g.isHost) this.handle(m.r, m, from || m.by); return; }
      if (m.o !== undefined && !this.g.isHost) this.apply(m.o, m);
    }
    handle(ev, d, by) { // the host: is it allowed, and what happens
      const g = this.g;
      switch (ev) {
        case 'wake': if (this.step === 0) this.out('step', { s: 1, by }); break;
        case 'take': { const R = this.relics[d.i | 0]; if (this.step === 1 && R && !R.taken) { this.out('take', { i: d.i | 0, by }); if (this.taken >= this.relics.length) this.out('step', { s: 2 }); } break; }
        case 'offer': if (this.step === 2) this.out('step', { s: 3, by, need: 20 + 5 * (g.players - 1) }); break;
        case 'clk': {
          const i = d.i | 0, C = this.clocks[i]; if (this.step !== 4 || !this.seq || !C || C.lit) break;
          if (this.seq[this.rung] === i) { this.out('clk', { i, n: this.rung + 1, by }); if (this.rung >= this.clocks.length) this.out('step', { s: 5 }); }
          else { this.out('clkx', { i, by }); for (let k = 0; k < 3; k++) g.spawnZombie(g.pickType(Math.max(3, g.wave))); } // the wrong hour: they come
          break;
        }
        case 'flame': if (this.step === 5 && !this.flame) this.out('flame', { by, T: this.flameT }); break;
        case 'deliver': if (this.step === 5 && this.flame && this.flame.by === by) { this.out('lit', { by }); this.out('step', { s: 6 }); } break;
        case 'drop': if (this.step === 5 && this.flame && this.flame.by === by) this.out('snuff', { why: 'down' }); break;
        case 'wind': if (this.step === 6 && !this.wind) this.out('wind', { by }); break;
        case 'forge': if (this.open) this.out('forge', { by, ty: d.ty, ra: d.ra | 0 }); break;
      }
    }
    apply(o, d) { // everyone (the host included): what happened
      const g = this.g;
      switch (o) {
        case 'step': this.enter(d.s | 0, d); break;
        case 'take': this.takeRelic(d.i | 0, d.by); break;
        case 'soul': this.souls = Math.max(this.souls, d.n | 0); this.hudDirty = true; break;
        case 'clk': this.rung = d.n | 0; this.ringClock(d.i | 0, d.by); break;
        case 'clkx': this.rung = 0; this.wrongClock(d.i | 0, d.by); break;
        case 'flame': this.flame = { by: d.by, t: d.T || this.flameT, T: d.T || this.flameT }; this.sent = false; this.flameTaken(d.by); break;
        case 'snuff': if (this.flame) { this.flame = null; this.flameOut(d.why); } break;
        case 'lit': this.flame = null; this.flare = 1.6; this.jolt = 0.025; SS.Audio.fgFlame(this.at(0.6)); SS.Audio.fgBell(this.at(2), 98, 0.9, 0.3); break;
        case 'wind': if (!this.wind) this.startWind(d.by); break;
        case 'wp': if (this.wind) this.wind.p = Math.max(this.wind.p, +d.p || 0); break;
        case 'forge': if (d.by !== g.myId) this.startAnim(d.ty, d.ra | 0); break;
      }
      this.hudDirty = true;
    }
    // ---- the steps ----
    enter(s, d = {}) {
      if (s <= this.step) return;
      const g = this.g, at = this.at(1.4);
      this.step = s; this.flashHud();
      if (SS.Prog) SS.Prog.ev(g, { k: s >= 7 ? 'free' : 'quest', s }); // XP for everyone in the match, and contracts
      switch (s) {
        case 1: // it wakes
          this.jolt = 0.03; this.flare = 0.5;
          for (const R of this.relics) { R.root.visible = true; R.sig.visible = true; }
          g.message('THE WITCHING HOUR', `It wakes, cold and bound in chains. Bring it the three relics of ${g.map.name}.`, true);
          SS.Audio.fgWake(at); SS.Audio.fgBell(at, 73, 0.8, 1.2);
          break;
        case 2: g.message('THE RELICS ARE FOUND', 'Bring them back to The Witching Hour.', true); SS.Audio.fgChime(at, 2); break;
        case 3: // the relics go into their sockets, one by one; the candles catch
          this.need = d.need || this.need; this.offerT = 0;
          g.message('FEED THE FURNACE', `Kill the dead close to the machine. It hungers for ${this.need} souls.`, true);
          break;
        case 4: // its four clocks wake up
          this.seq = Array.isArray(d.seq) ? d.seq.map((v) => v | 0) : [0, 1, 2, 3]; this.rung = 0;
          g.message('RING THE HOURS', `Find its four ghost clocks. Strike or shoot them in this order: ${this.seq.map((i) => this.clocks[i] ? this.clocks[i].num : '?').join(' · ')}`, true);
          SS.Audio.fgBell(at, 98, 1); this.flare = 0.6;
          break;
        case 5:
          g.message('THE WITCH-FLAME', `Take the flame from the brazier and carry it into the furnace. It lasts ${this.flameT} seconds and you cannot run with it.`, true);
          SS.Audio.fgFlame({ x: this.brz.x, y: 1.2, z: this.brz.z });
          break;
        case 6: g.message('WIND THE CLOCK', 'Wind it at the machine, then hold the circle around it until the hour strikes.', true); break;
        case 7: this.unlock(); break;
      }
    }
    takeRelic(i, by) {
      const R = this.relics[i], g = this.g; if (!R || R.taken) return;
      R.taken = true; R.takeT = 0; this.taken++;
      g.toast(`${this.who(by)} FOUND THE ${R.name.toUpperCase()} · ${this.taken} / ${this.relics.length}`);
      SS.Audio.fgRelic({ x: R.x, y: 1.05, z: R.z });
    }
    ringClock(i, by) {
      const C = this.clocks[i], g = this.g; if (!C) return;
      C.lit = true; C.flashT = 1;
      SS.Audio.fgChime({ x: C.x, y: C.y, z: C.z }, this.rung); SS.Audio.fgBell(this.at(2), 110 + this.rung * 18, 0.5, 0.2);
      g.toast(`${C.num} RINGS · ${this.rung} / ${this.clocks.length}${by !== g.myId ? ' · ' + this.who(by) : ''}`);
    }
    wrongClock(i, by) {
      const C = this.clocks[i], g = this.g;
      for (const k of this.clocks) { k.lit = false; }
      if (C) { C.bad = 1.2; SS.Audio.fgWrong({ x: C.x, y: C.y, z: C.z }); }
      g.toast(`THE WRONG HOUR${by !== g.myId ? ' · ' + this.who(by) : ''} · THE CLOCKS RESET AND THE DEAD COME`);
      g.shake = Math.max(g.shake, 0.3);
    }
    flameTaken(by) {
      const g = this.g;
      g.toast(by === g.myId ? `YOU CARRY THE WITCH-FLAME · ${this.flame.T} SECONDS · NO RUNNING` : `${this.who(by)} CARRIES THE WITCH-FLAME`);
      SS.Audio.fgFlame({ x: this.brz.x, y: 1.2, z: this.brz.z });
    }
    flameOut(why) {
      this.g.toast(why === 'time' ? 'THE WITCH-FLAME BURNED OUT · IT IS BACK IN THE BRAZIER' : 'THE WITCH-FLAME DIED · IT IS BACK IN THE BRAZIER');
      SS.Audio.fgSnuff({ x: this.brz.x, y: 1.2, z: this.brz.z });
    }
    startWind(by) {
      const g = this.g;
      this.wind = { p: 0, by, spawnT: 2.5, brute: false, sendT: 0, q: 0, in: true };
      this.P.ring.visible = true; this.jolt = 0.02;
      g.message('HOLD THE CIRCLE', 'Stay inside the ring until the hour strikes. It only turns while one of you stands in it.', true);
      SS.Audio.fgBell(this.at(2), 82, 1); SS.Audio.fgWake(this.at(1.4));
    }
    unlock() {
      const g = this.g, P = this.P, at = this.at(1.4);
      this.open = true; this.wind = null; this.flame = null; P.ring.visible = false; this.doneT = 22;
      // the chains burst off it and the padlock falls
      P.root.updateMatrixWorld(true);
      const fling = (o, spd) => {
        const wp = new V3(), wq = new THREE.Quaternion(); o.getWorldPosition(wp); o.getWorldQuaternion(wq);
        o.parent.remove(o); o.position.copy(wp); o.quaternion.copy(wq); this.group.add(o);
        const out = new V3(this.m.fx, 0, this.m.fz);
        this.debris.push({ m: o, v: out.multiplyScalar(rand(1, 3) * spd).add(new V3(rand(-1.5, 1.5), rand(1.5, 4), rand(-1.5, 1.5))), w: new V3(rand(-9, 9), rand(-9, 9), rand(-9, 9)), t: 0 });
      };
      for (const L of P.chains) fling(L, 1);
      fling(P.lock, 0.6);
      P.chains = [];
      this.flare = 2; this.jolt = 0.05;
      g.message('THE WITCHING HOUR STRIKES', `The chains are broken. For ${COST} points it forges your weapon into something else.`, true);
      SS.Audio.fgChains(at); SS.Audio.fgBell(at, 65, 1.3); SS.Audio.fgBell(at, 98, 0.8, 0.9); SS.Audio.fgBell(at, 131, 0.6, 1.8);
      g.shake = Math.max(g.shake, 0.5);
      if (!g.isOut()) g.addPoints(2500, 'THE WITCHING HOUR');
    }

    // ---- what you can use, and what it says ----
    scan() {
      const g = this.g, p = g.player; this.near = null;
      if (g.isOut()) return;
      let best = null, bd = 1e9;
      const see = (o, d, reach) => { if (d < reach && d < bd) { bd = d; best = o; } };
      const dm = Math.hypot(p.pos.x - this.front.x, p.pos.z - this.front.z);
      const act = this.step === 0 || this.step === 2 || (this.step === 6 && !this.wind) || (this.open && !this.forging);
      see({ k: 'machine', act }, dm, 1.55);
      if (this.step === 1) this.relics.forEach((R, i) => { if (!R.taken) see({ k: 'relic', i, act: true }, Math.hypot(p.pos.x - R.x, p.pos.z - R.z), 1.6); });
      if (this.step === 4) this.clocks.forEach((C, i) => { if (!C.lit) see({ k: 'clock', i, act: true }, Math.hypot(p.pos.x - C.x, p.pos.z - C.z), 2.3); });
      if (this.step === 5 && !this.flame) see({ k: 'brazier', act: true }, Math.hypot(p.pos.x - this.brz.x, p.pos.z - this.brz.z), 1.75);
      this.near = best;
    }
    prompt() {
      const n = this.near, g = this.g; if (!n) return '';
      const name = `<b style="color:${TC}">The Witching Hour</b>`;
      if (n.k === 'relic') return `<kbd>E</kbd> Take the <b style="color:${TC}">${this.relics[n.i].name}</b> <span>a relic for the machine</span>`;
      if (n.k === 'clock') return `<kbd>E</kbd> Strike the clock <b style="color:${TC}">${this.clocks[n.i].num}</b> <span>or shoot it · order: ${this.seqText()}</span>`;
      if (n.k === 'brazier') return `<kbd>E</kbd> Take the <b style="color:${TC}">witch-flame</b> <span>${this.flameT} seconds to carry it to the furnace · no running</span>`;
      if (this.forging || this.anim) return '';
      switch (this.step) {
        case 0: return `<kbd>E</kbd> Touch ${name} <span>a dead clock-forge, bound in chains</span>`;
        case 1: return `${name} <span>it wants the three relics of ${g.map.name} · ${this.taken} / ${this.relics.length}</span>`;
        case 2: return `<kbd>E</kbd> Give the relics to ${name}`;
        case 3: return `${name} <span>feed its furnace: kill the dead close to it · ${this.souls} / ${this.need}</span>`;
        case 4: return `${name} <span>strike its four clocks in order: ${this.seqText()}</span>`;
        case 5: return `${name} <span>${this.flame ? 'bring the flame into its mouth' : 'it wants the witch-flame from the brazier'}</span>`;
        case 6: return this.wind ? `${name} <span>hold the circle · ${Math.floor(this.wind.p * 100)}%</span>` : `<kbd>E</kbd> Wind the clock of ${name} <span>then hold the circle until it strikes</span>`;
      }
      const w = g.weapon; if (!w) return '';
      if (g.hexed('roulette')) return `${name} <span>Gun Roulette: no weapon stays in your hands long enough to forge</span>`;
      if (w.forged) return `${name} <span>${SS.wname(w.type, w.rar, true)} is already forged · switch to another weapon</span>`;
      const into = SS.forgedName(w.type);
      if (g.points < COST) return `${name} <b style="color:#ff5a5a">${COST}</b> <span>points needed to forge it into ${into}</span>`;
      return `<kbd>E</kbd> Forge it into <b style="color:${TC}">${into}</b> <b>${COST}</b> <span>points · a new weapon, far deadlier</span>`;
    }
    seqText() { return this.seq ? this.seq.map((i, k) => (k < this.rung ? '✓' : '') + (this.clocks[i] ? this.clocks[i].num : '?')).join(' · ') : ''; }
    interact() {
      const n = this.near, g = this.g; if (!this.ok || g.isOut()) return false;
      if (this.forging) return true;
      if (!n || !n.act) return false;
      if (this.reqCd > 0) return true;
      this.reqCd = 0.4;
      if (n.k === 'relic') { this.req('take', { i: n.i }); return true; }
      if (n.k === 'clock') { this.req('clk', { i: n.i }); return true; }
      if (n.k === 'brazier') { this.req('flame'); return true; }
      if (this.step === 0) { this.req('wake'); return true; }
      if (this.step === 2) { this.req('offer'); return true; }
      if (this.step === 6 && !this.wind) { this.req('wind'); return true; }
      if (this.open) return this.tryForge();
      return false;
    }
    // a bullet's path from o along d, up to the wall it hits: the ghost clocks can be shot
    shot(o, d, max) {
      if (!this.shootable) return;
      this.clocks.forEach((C, i) => {
        if (C.lit || C.cd > 0) return;
        const cx = C.x - o.x, cy = C.y - o.y, cz = C.z - o.z, t = cx * d.x + cy * d.y + cz * d.z;
        if (t < 0 || t > max + 0.35) return;
        const mx = cx - d.x * t, my = cy - d.y * t, mz = cz - d.z * t;
        if (mx * mx + my * my + mz * mz < 0.09) { C.cd = 0.8; this.req('clk', { i }); }
      });
    }
    // a zombie died (on every screen): close to the machine while it hungers, its soul flies into the furnace
    zdied(z) {
      if (!this.ok || this.step !== 3 || !z || !z.pos) return;
      if (Math.hypot(z.pos.x - this.front.x, z.pos.z - this.front.z) > SOUL_R) return;
      this.wisp(z);
      if (!this.g.isHost) return;
      this.souls = Math.min(this.need, this.souls + 1);
      this.out('soul', { n: this.souls });
      if (this.souls >= this.need) this.out('step', { s: 4, seq: [0, 1, 2, 3].slice(0, this.clocks.length).sort(() => Math.random() - 0.5) });
    }

    // ---- forging ----
    tryForge() {
      const g = this.g, p = g.player, w = g.weapon;
      if (!w || p.drinkT > 0 || p.forgeT > 0) return true;
      if (g.hexed('roulette')) { g.toast('GUN ROULETTE: NO WEAPON STAYS LONG ENOUGH TO FORGE'); SS.Audio.deny(); return true; }
      if (w.forged) { g.toast(`${SS.wname(w.type, w.rar, true).toUpperCase()} IS ALREADY FORGED`); SS.Audio.deny(); return true; }
      if (this.anim) { g.toast('THE MACHINE IS STILL WORKING'); SS.Audio.deny(); return true; }
      if (g.points < COST) { g.toast(`YOU NEED ${COST} POINTS`); SS.Audio.deny(); return true; }
      g.points -= COST; if (SS.Prog) SS.Prog.ev(g, { k: 'forge' });
      this.forging = { t: 0, w, done: false, paid: COST };
      p.forgeT = FORGE_T; p.reloadT = 0; g.adsHeld = false; g.firing = false;
      this.startAnim(w.type, w.rar);
      this.req('forge', { ty: w.type, ra: w.rar });
      return true;
    }
    endForge() { const g = this.g; g.player.forgeT = 0; this.forging = null; if (g.gunMesh) g.gunMesh.visible = true; }
    vmLower() { const f = this.forging; return f ? sm(0, 0.3, f.t) * (1 - sm(3.1, 3.5, f.t)) : 0; }
    updateForging(dt) {
      const f = this.forging; if (!f) return;
      const g = this.g, p = g.player;
      if (g.isOut() || (!f.done && p.weapons[p.cur] !== f.w)) { if (!f.done) { g.points += f.paid; g.toast('THE FORGE SPAT IT BACK OUT · POINTS RETURNED'); } this.endForge(); return; }
      f.t += dt; p.forgeT = Math.max(0, FORGE_T - f.t); p.sprint = false;
      if (!f.done && f.t >= 3.0) {
        f.done = true;
        const w = f.w; w.forged = true;
        const d = SS.wdef(w);
        if (!d.melee) { w.mag = d.mag; w.max = Math.round(d.reserve * (1 + 0.3 * ((g.upg && g.upg.ammo) || 0))); w.reserve = w.max; }
        if (p.weapons[p.cur] === w) g.equipModel();
        g.message(SS.forgedName(w.type).toUpperCase(), d.wonder ? 'Unbound in the witching hour.' : 'Forged in the witching hour.', true);
        SS.Audio.fgDone();
      }
      if (g.gunMesh) g.gunMesh.visible = f.t < 0.25 || f.t > 3.15;
      if (f.t >= FORGE_T) this.endForge();
    }
    // the machine at work (for whoever is forging, and for everyone watching): your weapon floats up, it is swallowed by
    // the furnace, the machine hammers and roars, and the new one rises out of its mouth
    startAnim(type, rar) {
      if (!SS.WEAPONS[type]) return;
      if (this.anim) this.endAnim();
      const P = this.P, mk = (forged) => { const o = SS.buildGun(type, rar, null, 'world', forged); o.visible = false; P.body.add(o); return o; };
      const S = forgeStyle(type), A = this.anim = { t: 0, gun: mk(false), out: mk(true), hits: 0, S, spin: 0, flashed: false };
      // every piece of both weapons, and which way it flies when the weapon comes apart
      for (const o of [A.gun, A.out]) {
        const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new V3());
        o.userData.kids = o.children.map((k) => {
          const away = k.position.clone().sub(c); away.y *= 0.6;
          const d = S.dir === 'length' ? new V3(rand(-0.2, 0.2), rand(-0.1, 0.2), Math.sign(away.z || 1)) : S.dir === 'up' ? new V3(rand(-0.4, 0.4), rand(0.6, 1.2), rand(-0.4, 0.4)) : away.normalize().multiplyScalar(0.7).add(new V3(rand(-0.4, 0.4), rand(-0.2, 0.5), rand(-0.4, 0.4)));
          return { c: k, p: k.position.clone(), r: k.rotation.clone(), s: k.scale.clone(), d: d.normalize(), w: new V3(rand(-2, 2), rand(-2, 2), rand(-2, 2)) };
        });
      }
      SS.Audio.fgForge(this.at(1));
    }
    restore(o) { for (const k of o.userData.kids || []) { k.c.position.copy(k.p); k.c.rotation.copy(k.r); k.c.scale.copy(k.s); } }
    // the change, u from 0 to 1: the old weapon goes (its own way), the forged one comes out of the same thing
    transform(A, u, dt, stage) {
      const S = A.S, base = 0.91, rotY = PI / 2 + 2.2 + (A.t - 1) * 0.9, swap = u >= (S.kind === 'hammer' ? 0.47 : 0.5);
      const o = swap ? A.out : A.gun; A.gun.visible = !swap; A.out.visible = swap;
      o.position.copy(stage); o.rotation.set(0, rotY, 0); o.scale.setScalar(base);
      const kids = (f) => { for (const k of o.userData.kids) f(k); };
      if (swap && !A.flashed) { // the moment it turns: a burst of sparks out of the mouth
        A.flashed = true; this.flare = Math.min(2.5, this.flare + 1); const w = this.P.body.localToWorld(stage.clone()), n = new V3(this.m.fx, 0.5, this.m.fz).normalize();
        for (let i = 0; i < 8; i++) this.g.fx.spark(w.clone().add(new V3(rand(-0.15, 0.15), rand(-0.1, 0.15), rand(-0.15, 0.15))), n);
      }
      if (S.kind === 'shatter') { // it comes apart into its pieces, and the forged one flies back together out of them
        const e = swap ? 1 - sm(0.5, 0.92, u) : sm(0.05, 0.42, u);
        kids((k) => { k.c.position.copy(k.p).addScaledVector(k.d, e * S.spread); k.c.rotation.set(k.r.x + e * k.w.x, k.r.y + e * k.w.y, k.r.z + e * k.w.z); });
      } else if (S.kind === 'melt') { // it sags and runs into a pool of witch-fire; the forged one rises out of the pool
        const m = swap ? 1 - sm(0.5, 0.95, u) : sm(0.05, 0.5, u), b = swap ? Math.sin(sm(0.5, 0.95, u) * PI) * 0.12 : 0;
        o.scale.set(base * (1 + 0.5 * m), base * Math.max(0.06, 1 - 0.94 * m + b), base * (1 + 0.25 * m)); o.position.y -= 0.12 * m;
      } else if (S.kind === 'burn') { // it shakes and burns down to nothing; the forged one spins up out of the flames
        if (!swap) { const m = sm(0.08, 0.5, u); o.scale.setScalar(base * Math.max(0.02, 1 - 0.95 * m)); o.rotation.set(rand(-0.15, 0.15) * m, rotY + rand(-0.2, 0.2) * m, rand(-0.15, 0.15) * m); if (Math.random() < 0.25) this.g.fx.spark(this.P.body.localToWorld(stage.clone()), new V3(0, 1, 0)); }
        else { const m = sm(0.5, 0.9, u); o.scale.setScalar(base * (0.1 + 0.9 * m)); o.rotation.y = rotY + (1 - m) * 7 * S.sign; }
      } else if (S.kind === 'stretch') { // drawn out into a thread of light, and the forged one snaps back out of it
        const m = swap ? 1 - sm(0.55, 0.95, u) : sm(0.05, 0.45, u);
        o.scale.set(base * (1 - 0.8 * m), base * (1 - 0.8 * m), base * (1 + 1.5 * m));
      } else if (S.kind === 'vortex') { // a wonder weapon: spun faster and faster into a point, and unbound out of it the other way
        A.spin += dt * (swap ? 30 * (1 - sm(0.5, 1, u)) + 1 : 3 + 40 * u) * S.sign;
        const m = swap ? 1 - sm(0.5, 0.9, u) : sm(0.1, 0.5, u);
        o.scale.setScalar(base * Math.max(0.02, 1 - 0.98 * m)); o.rotation.set(Math.sin(A.t * 9) * 0.3 * m, rotY + A.spin, Math.cos(A.t * 7) * 0.25 * m);
      } else { // a melee weapon: hammered on each blow (flattened and springing back), and it turns on the third
        let q = 0; for (const h of [1.15, 1.5, 1.85, 2.2, 2.55]) if (A.t >= h) q = Math.max(q, Math.exp(-(A.t - h) * 14));
        o.rotation.set(0, PI / 2 + 2.2 + 0.4 * S.sign, 0); o.scale.set(base * (1 + 0.22 * q), base * (1 - 0.4 * q), base * (1 + 0.1 * q)); o.position.y -= 0.03 * q;
      }
    }
    endAnim() { const A = this.anim; if (!A) return; this.P.body.remove(A.gun); this.P.body.remove(A.out); this.anim = null; }
    updateAnim(dt) {
      const A = this.anim; if (!A) return;
      A.t += dt; const t = A.t, hover = new V3(0, 1.2, 0.85), stage = new V3(0, 0.8, 0.52); // (stage: hanging in the furnace's open mouth)
      if (t < 1.0) { const k = sm(0.3, 1.0, t); A.gun.visible = true; A.gun.position.lerpVectors(hover, stage, k); A.gun.scale.setScalar(Math.max(0.001, 1.3 * sm(0, 0.35, t) * (1 - 0.3 * k))); A.gun.rotation.set(0, PI / 2 + t * 2.2, 0); }
      else if (t < 2.8) this.transform(A, (t - 1.0) / 1.8, dt, stage); // each weapon changes its own way, in the fire where you can see it
      if (t >= 2.8) {
        if (A.gun.visible) { A.gun.visible = false; this.restore(A.out); }
        const k = sm(2.8, 3.3, t), gone = sm(3.55, 3.95, t); A.out.visible = gone < 1; A.out.position.lerpVectors(stage, hover, k); A.out.scale.setScalar(Math.max(0.001, (0.91 + 0.39 * k) * (1 - gone))); A.out.rotation.set(0, PI / 2 + 3.82 + (t - 2.8) * 1.6, 0);
      }
      const hits = [1.15, 1.5, 1.85, 2.2, 2.55];
      while (A.hits < hits.length && t >= hits[A.hits]) {
        A.hits++; this.jolt = 0.03; this.flare = Math.min(2, this.flare + 0.4);
        const n = new V3(this.m.fx, 0.4, this.m.fz).normalize();
        for (let i = 0; i < 3; i++) this.g.fx.spark(this.mouthW.clone().add(new V3(rand(-0.2, 0.2), rand(-0.15, 0.2), rand(-0.2, 0.2))), n);
      }
      if (t >= 4.0) this.endAnim();
    }

    // ---- every frame ----
    update(dt) {
      if (!this.ok) return;
      try {
        const g = this.g; this.clock += dt; this.reqCd = Math.max(0, this.reqCd - dt);
        this.scan();
        this.updateForging(dt);
        this.updateAnim(dt);
        this.updateFlame(dt);
        this.updateWind(dt);
        this.updateMachine(dt);
        this.updateThings(dt);
        this.updateFx(dt);
        this.hudTick(dt);
        void g;
      } catch (err) { console.error('the witching hour switched off:', err); this.ok = false; this.near = null; if (this.forging) this.endForge(); if (this.hud) this.hud.remove(); }
    }
    updateFlame(dt) {
      const g = this.g, F = this.flame, B = this.brz, mine = F && F.by === g.myId;
      // the brazier burns while the flame waits in it
      const lit = this.step === 5 && !F ? 1 : this.step >= 5 && !F ? 0.25 : 0;
      B.lit = lerp(B.lit || 0, lit, 1 - Math.exp(-4 * dt));
      B.flames.forEach((f) => { const fl = 0.85 + Math.sin(this.clock * 9 + f.ph) * 0.1 + Math.sin(this.clock * 23 + f.ph) * 0.05; f.s.material.opacity = B.lit * 0.95; f.s.scale.set(0.3 * f.k * fl, 0.55 * f.k * fl * (0.4 + 0.6 * B.lit), 1); });
      B.glow.material.opacity = B.lit * 0.45; B.coal.emissiveIntensity = B.lit * 0.8 + 0.05;
      if (B.lit > 0.5 && Math.random() < dt * 6) this.puff(new V3(B.x + rand(-0.1, 0.1), 1.2, B.z + rand(-0.1, 0.1)), new V3(rand(-0.2, 0.2), rand(0.8, 1.6), rand(-0.2, 0.2)), 0.07, rand(0.6, 1.2), TEAL, 0.9);
      // the flame being carried
      this.carryW.visible = !!F && !(mine && g.fp);
      if (this.carryV) this.carryV.visible = !!mine && g.fp && !g.isOut();
      if (F) {
        F.t -= dt;
        let pos = null;
        if (mine) pos = g.player.pos; else { const r = g.remotes[F.by]; if (r) pos = r.pos; }
        if (pos) { this.carryW.position.set(pos.x, 1.35 + Math.sin(this.clock * 3) * 0.03, pos.z); const fl = 0.9 + Math.sin(this.clock * 17) * 0.08; this.carryW.children[0].scale.set(0.16 * fl, 0.28 * fl, 1); }
        if (this.carryV) { const fl = 0.9 + Math.sin(this.clock * 17) * 0.08; this.carryV.children[0].scale.set(0.07 * fl, 0.12 * fl, 1); this.carryV.position.y = -0.11 + Math.sin(this.clock * 2.4) * 0.006; }
        if (mine) {
          g.player.sprint = false;
          if (g.isOut()) { if (!this.sent) { this.sent = true; this.req('drop'); } }
          else if (Math.hypot(g.player.pos.x - this.front.x, g.player.pos.z - this.front.z) < 1.7 && this.reqCd <= 0) { this.reqCd = 0.5; this.req('deliver'); }
        }
        if (g.isHost && this.flame) {
          const gone = F.by !== g.myId && !g.remotes[F.by];
          if (F.t <= 0 || gone) this.out('snuff', { why: F.t <= 0 ? 'time' : 'down' });
        }
      }
    }
    updateWind(dt) {
      const W = this.wind, g = this.g; if (!W || this.step !== 6) return;
      const c = this.ringC, inR = (pos) => Math.hypot(pos.x - c.x, pos.z - c.z) < RING_R;
      let inside = !g.isOut() && inR(g.player.pos);
      for (const id in g.remotes) { const r = g.remotes[id]; if (!r.dn && !r.dd && r.pos && inR(r.pos)) inside = true; }
      W.in = inside;
      if (g.isHost) {
        if (inside) W.p = Math.min(1, W.p + dt / WIND_T);
        W.spawnT -= dt;
        const alive = g.zombies.filter((z) => z.state !== 'dead').length;
        if (W.spawnT <= 0) { W.spawnT = Math.max(0.75, 2.3 - 0.06 * g.wave) / Math.sqrt(g.players); if (alive < 30) g.spawnZombie(g.pickType(Math.max(4, g.wave))); }
        if (!W.brute && W.p >= 0.5) { W.brute = true; g.spawnZombie('brute'); }
        W.sendT -= dt; if (W.sendT <= 0 && g.net) { W.sendT = 0.4; g.net.send({ t: 'q', o: 'wp', p: Math.round(W.p * 1000) / 1000 }); }
        if (W.p >= 1) { this.out('step', { s: 7 }); return; }
      }
      const q = Math.floor(W.p * 4); if (q > W.q) { W.q = q; if (q < 4) { SS.Audio.fgBell(this.at(2), 98 + q * 22, 0.7); this.flare = 0.8; } }
      this.hudDirty = true;
    }
    updateMachine(dt) {
      const P = this.P, st = this.step, t = this.clock, g = this.g, A = this.anim;
      const awake = st >= 1, busy = A ? sm(0.4, 0.9, A.t) * (1 - sm(3.0, 3.7, A.t)) : 0;
      this.flare = Math.max(0, this.flare - dt * 1.2); this.jolt = Math.max(0, this.jolt - dt * 0.05);
      // the furnace fills as the quest goes on
      const base = st < 3 ? (awake ? 0.06 : 0) : st === 3 ? 0.18 + 0.52 * (this.souls / Math.max(1, this.need)) : st < 6 ? 0.72 : 1;
      const fire = Math.min(1.8, base + busy * 0.9 + this.flare * 0.5), flick = 0.78 + 0.22 * Math.sin(t * 13) * Math.sin(t * 7.3);
      P.fireMat.opacity = Math.min(1, fire * flick); P.fireMat.map.offset.x = 0.5 + Math.sin(t * 5.1) * 0.012;
      P.mouthGlow.material.opacity = fire * 0.42 * flick; P.mouthGlow.scale.setScalar(0.9 + fire * 0.4);
      P.halo.material.opacity = (awake ? 0.06 : 0) + fire * 0.14; P.pool.material.opacity = (awake ? 0.05 : 0) + fire * 0.2;
      P.needles.forEach((n, i) => { n.rotation.z = la(n.rotation.z, 1.25 - Math.min(1.2, fire) * 2.1 + Math.sin(t * (9 + i * 4)) * 0.04 * fire, 1 - Math.exp(-5 * dt)); });
      // the keyhole, the skull's eyes, the runes and the plate
      const pulse = 0.7 + 0.3 * Math.sin(t * 2.4);
      P.keyMat.color.setHex(awake ? TEAL : 0x072624); P.keyGlow.material.opacity = awake && !this.open ? 0.5 * pulse : 0;
      const eye = awake ? Math.min(1, 0.3 + st * 0.12) : 0.06;
      P.eyeMat.color.setRGB(0.24 * eye + 0.03, 0.95 * eye + 0.05, 0.89 * eye + 0.05); P.eyeGlow.forEach((s) => { s.material.opacity = awake ? eye * 0.6 * pulse + busy * 0.4 : 0; });
      P.runeMat.emissiveIntensity = Math.min(1.3, (st / 7) * 1.1 + (this.open ? 0.25 * pulse : 0) + busy * 0.5);
      P.plateMat.emissiveIntensity = this.open ? 0.6 + 0.3 * pulse : awake ? 0.08 : 0;
      P.faceMat.emissiveIntensity = awake ? 0.25 + st * 0.06 + busy * 0.6 + (this.wind ? 0.3 : 0) : 0; P.faceGlow.material.opacity = awake ? 0.05 + busy * 0.3 + (this.open ? 0.08 : 0) : 0;
      // the hands: stopped at 3:33, twitching once it wakes; the hours it wants; spinning while it is wound or works
      let th = null, tm = null;
      if (busy > 0) { this.hm += dt * 22 * busy; this.hh += dt * 2 * busy; }
      else if (this.wind) { if (this.wind.in) { this.hm += dt * 6; this.hh += dt * 0.5; } }
      else if (this.open) { this.hm += (dt * PI * 2) / 60; this.hh += (dt * PI * 2) / 720; }
      else if (st === 4 && this.seq) {
        const ph = Math.floor(t / 1.1) % (this.seq.length + 2), i = ph < this.seq.length ? this.seq[ph] : -1;
        th = i >= 0 && this.clocks[i] ? hourA(HOURS.indexOf(this.clocks[i].num)) : 0; tm = 0;
        if (ph !== this.lastPh) { this.lastPh = ph; if (i >= 0 && Math.hypot(g.player.pos.x - this.m.x, g.player.pos.z - this.m.z) < 14) SS.Audio.fgTick(this.at(1.9), true); }
      } else { th = hourA(3 + 33 / 60); tm = (33 / 60) * PI * 2 + (awake && Math.sin(t * 1.3) > 0.9 ? Math.sin(t * 40) * 0.06 : 0); }
      if (th !== null) { const k = 1 - Math.exp(-10 * dt); this.hh = la(this.hh, th, k); this.hm = la(this.hm, tm, k); }
      P.hour.rotation.z = -this.hh; P.minute.rotation.z = -this.hm;
      P.secMat.opacity = this.open ? 1 : 0; P.second.rotation.z = -Math.floor(t) * (PI / 30);
      // ticking when you are close and it is awake
      this.tickT -= dt;
      if (awake && this.tickT <= 0) { this.tickT = this.wind && this.wind.in ? 0.25 : 1; this.tock = !this.tock; if (Math.hypot(g.player.pos.x - this.m.x, g.player.pos.z - this.m.z) < 10) SS.Audio.fgTick(this.at(1.9), this.tock); }
      // the gears turn once the furnace is fed
      const gs = (st >= 3 ? 0.25 : 0) + (this.open ? 0.35 : 0) + busy * 5 + (this.wind && this.wind.in ? 1.6 : 0);
      P.gears.forEach((G) => { G.rotation.x += dt * gs * G.userData.k; });
      // the relics settle into their sockets one by one, and the candles catch
      if (this.offerT >= 0) {
        const before = this.offerT; this.offerT += dt;
        P.sockets.forEach((s, i) => { const at = 0.4 + i * 0.5; if (before < at && this.offerT >= at) { s.orb.visible = true; SS.Audio.fgSocket(this.at(1.4), i); this.flare = 0.6; } });
        if (this.offerT > 2) this.offerT = -1;
      }
      P.sockets.forEach((s) => { s.glow.material.opacity = s.orb.visible ? 0.45 * pulse + busy * 0.3 : 0; });
      const candles = st >= 3 || this.offerT >= 0;
      P.flames.forEach((f) => { const fl = 0.85 + Math.sin(t * 11 + f.ph) * 0.1 + Math.sin(t * 27 + f.ph) * 0.05; f.s.material.opacity = candles ? 0.9 : 0; f.s.scale.set(0.05 * fl, f.h * fl, 1); });
      // the ring of the last stand
      if (P.ring.visible) { P.ring.material.opacity = (this.wind && this.wind.in ? 0.55 : 0.3) * (0.75 + 0.25 * Math.sin(t * 3)); P.ring.rotation.y += dt * 0.12; }
      // it shudders while it works (and when something happens to it)
      const sh = busy * 0.012 + this.jolt + (this.wind && this.wind.in ? 0.002 : 0);
      P.body.position.set(sh ? rand(-1, 1) * sh : 0, 0, sh ? rand(-1, 1) * sh * 0.6 : 0);
      // steam from the pipes
      if ((awake && Math.random() < dt * (busy ? 9 : this.open ? 0.8 : 0.35)) || (this.wind && this.wind.in && Math.random() < dt * 2)) {
        const sp = P.root.localToWorld(P.steam[Math.random() < 0.5 ? 0 : 1].clone());
        this.puff(sp, new V3(rand(-0.15, 0.15), rand(0.6, 1.1), rand(-0.15, 0.15)), 0.35, rand(1.2, 2), 0x6a8a88, 0.22);
      }
    }
    updateThings(dt) {
      const g = this.g, t = this.clock, p = g.player.pos;
      // relics: bobbing, turning, whispering; taken ones fly up and are gone
      for (const R of this.relics) {
        if (!R.root.visible) continue;
        if (R.taken) {
          R.takeT += dt; const k = R.takeT / 0.8;
          R.root.position.y = 1.05 + k * k * 1.5; R.root.scale.setScalar(Math.max(0.001, 1 - k)); R.sig.material.opacity = 0.45 * (1 - k);
          if (k >= 1) { R.root.visible = false; R.sig.visible = false; }
          continue;
        }
        R.root.position.y = 1.05 + Math.sin(t * 1.6 + R.ph) * 0.06; R.model.rotation.y += dt * 0.9;
        R.glow.material.opacity = 0.35 + 0.15 * Math.sin(t * 2.3 + R.ph); R.sig.material.opacity = 0.3 + 0.15 * Math.sin(t * 1.7 + R.ph); R.sig.rotation.y += dt * 0.2;
        if (R.fl) R.fl.scale.set(0.06 * (0.9 + Math.sin(t * 13 + R.ph) * 0.1), 0.11 * (0.9 + Math.sin(t * 9 + R.ph) * 0.1), 1);
        R.wT -= dt;
        if (R.wT <= 0) { R.wT = rand(5, 9); const d = Math.hypot(p.x - R.x, p.z - R.z); if (d < 18) SS.Audio.whisper(0.16 * clamp(1.2 - d / 18, 0, 1), { x: R.x, y: 1.05, z: R.z }); }
        if (Math.random() < dt * 2) this.puff(new V3(R.x + rand(-0.25, 0.25), rand(0.2, 0.9), R.z + rand(-0.25, 0.25)), new V3(0, rand(0.2, 0.5), 0), 0.06, rand(1, 1.8), TEAL, 0.7);
      }
      // the ghost clocks: dark until the machine wants them, then glowing, ticking and swinging; struck ones burn gold
      for (const C of this.clocks) {
        C.cd = Math.max(0, C.cd - dt); C.flashT = Math.max(0, C.flashT - dt); C.bad = Math.max(0, C.bad - dt);
        const want = this.step === 4, lit = C.lit || (this.step > 4);
        C.pend.rotation.z = want || lit ? Math.sin(t * 2.4 + C.ph) * 0.28 : 0.04;
        const e = C.bad > 0 ? 1.4 * (C.bad % 0.3 > 0.15 ? 1 : 0.2) : lit ? 0.9 + C.flashT : want ? 0.45 + 0.25 * Math.sin(t * 3 + C.ph) : 0;
        C.faceMat.emissiveIntensity = e; C.faceMat.emissive.setHex(C.bad > 0 ? 0xff2a1a : lit ? GOLD : TEAL);
        C.glow.material.color.setHex(C.bad > 0 ? 0xff2a1a : lit ? GOLD : TEAL); C.glow.material.opacity = C.bad > 0 ? 0.6 : lit ? 0.35 + C.flashT * 0.5 : want ? 0.3 + 0.12 * Math.sin(t * 3 + C.ph) : 0;
        C.flame.material.opacity = lit ? 0.85 : 0; C.flame.scale.set(0.14 * (0.9 + Math.sin(t * 12 + C.ph) * 0.1), 0.24 * (0.9 + Math.sin(t * 8 + C.ph) * 0.12), 1);
        if (want && !C.lit) { C.tT = (C.tT || rand(0, 1)) - dt; if (C.tT <= 0) { C.tT = 1; if (Math.hypot(p.x - C.x, p.z - C.z) < 9) SS.Audio.fgTick({ x: C.x, y: C.y, z: C.z }, false); } }
      }
    }
    // ---- little effects: souls flying home, steam, sparks of fire, chains falling ----
    sprite(color, size, pos, op, tex) { const s = new THREE.Sprite(glowMat(color, op, tex)); s.scale.setScalar(size); s.position.copy(pos); this.group.add(s); return s; }
    kill(s) { this.group.remove(s); s.material.dispose(); }
    puff(pos, v, size, life, color, op) { if (this.parts.length > 90) return; this.parts.push({ s: this.sprite(color, size, pos, op), v, t: 0, T: life, size, op }); }
    wisp(z) {
      const a = new V3(z.pos.x, 1.1 * (z.scale || 1), z.pos.z), b = this.mouthW.clone(), c = a.clone().lerp(b, 0.5); c.y += 1.4 + Math.random();
      this.wisps.push({ s: this.sprite(TEAL, 0.55, a, 0.95), tr: [0.36, 0.24, 0.15].map((k) => this.sprite(TEAL, k, a, 0.5)), a, b, c, t: 0, T: 0.7 + a.distanceTo(b) * 0.06 });
      SS.Audio.fgSoul(a);
    }
    updateFx(dt) {
      for (const W of this.wisps) {
        W.t += dt; const k = Math.min(1, W.t / W.T), e = k * k * (3 - 2 * k);
        W.s.position.copy(bez(W.a, W.c, W.b, e)); W.tr.forEach((s, i) => s.position.copy(bez(W.a, W.c, W.b, Math.max(0, e - 0.05 * (i + 1)))));
        if (k >= 1) { W.dead = true; this.flare = Math.min(1.5, this.flare + 0.3); this.kill(W.s); W.tr.forEach((s) => this.kill(s)); SS.Audio.fgFurnace(this.at(0.6)); }
      }
      this.wisps = this.wisps.filter((W) => !W.dead);
      for (const q of this.parts) {
        q.t += dt; q.s.position.addScaledVector(q.v, dt); const k = q.t / q.T;
        q.s.material.opacity = q.op * (1 - k) * Math.min(1, q.t * 6); q.s.scale.setScalar(q.size * (1 + k * 1.4));
        if (k >= 1) { q.dead = true; this.kill(q.s); }
      }
      this.parts = this.parts.filter((q) => !q.dead);
      for (const d of this.debris) {
        d.t += dt; d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt);
        d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
        if (d.m.position.y < 0.03) { d.m.position.y = 0.03; d.v.y *= -0.3; d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.6); }
        if (d.t > 2.6) d.m.scale.setScalar(Math.max(0.001, 1 - (d.t - 2.6) / 0.6));
        if (d.t > 3.2) { d.dead = true; this.group.remove(d.m); }
      }
      this.debris = this.debris.filter((d) => !d.dead);
    }

    // ---- the tracker on the HUD ----
    buildHud() {
      const hud = document.getElementById('hud'); if (!hud) return;
      const el = this.hud = document.createElement('div'); el.id = 'quest';
      el.innerHTML = '<b>⧗ THE WITCHING HOUR</b><p></p><div class="qb"><i></i></div>';
      if (this.g.mode && this.g.mode.id === 'pact') el.classList.add('low'); // (on phones: under the pact row)
      hud.appendChild(el); this.hudP = el.querySelector('p'); this.hudBar = el.querySelector('.qb'); this.hudFill = el.querySelector('.qb i');
    }
    flashHud() { const el = this.hud; if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
    hudState() {
      const F = this.flame, g = this.g;
      switch (this.step) {
        case 0: return ['A dead machine stands somewhere here, bound in chains. Find it.', null];
        case 1: return [`Find the three relics: ${this.relics.map((R) => `<i class="${R.taken ? 'ok' : ''}">${R.taken ? '✓' : '◇'} ${R.name}</i>`).join(' ')}`, this.taken / Math.max(1, this.relics.length)];
        case 2: return ['Bring the relics back to the machine.', 1];
        case 3: return [`Feed the furnace: kill the dead close to the machine <u>${this.souls} / ${this.need}</u>`, this.souls / Math.max(1, this.need)];
        case 4: return [`Strike its clocks in order: ${(this.seq || []).map((i, k) => `<i class="${k < this.rung ? 'ok' : ''}">${this.clocks[i] ? this.clocks[i].num : '?'}</i>`).join(' → ')}`, this.rung / Math.max(1, this.clocks.length)];
        case 5: if (F) return [F.by === g.myId ? `Carry the flame into the furnace! No running. <u>${Math.max(0, Math.ceil(F.t))}s</u>` : `${this.who(F.by)} carries the witch-flame <u>${Math.max(0, Math.ceil(F.t))}s</u>`, clamp(F.t / F.T, 0, 1)];
          return ['Take the witch-flame from the brazier and carry it to the machine.', null];
        case 6: return this.wind ? [`Hold the circle until the hour strikes <u>${Math.floor(this.wind.p * 100)}%</u>${this.wind.in ? '' : ' <em>· nobody in the circle!</em>'}`, this.wind.p] : ['Wind the clock at the machine, then hold the circle.', null];
        default: return [`It is awake. ${COST} points forge a weapon into another.`, null];
      }
    }
    hudTick(dt) {
      if (!this.hud) return;
      if (this.open) { this.doneT -= dt; this.hud.classList.toggle('done', this.doneT <= 0); }
      const [html, frac] = this.hudState();
      if (html !== this._hh) { this._hh = html; this.hudP.innerHTML = html; }
      const bar = frac !== null && frac !== undefined;
      if (bar !== this._hb) { this._hb = bar; this.hudBar.style.display = bar ? '' : 'none'; }
      if (bar) { const w = (clamp(frac, 0, 1) * 100).toFixed(1) + '%'; if (w !== this._hw) { this._hw = w; this.hudFill.style.width = w; } }
    }
    // for testing: jump straight to a step (the host only)
    skipTo(s) {
      if (!this.g.isHost) return;
      while (this.step < s) {
        const n = this.step + 1;
        if (n === 2) for (let i = 0; i < this.relics.length; i++) if (!this.relics[i].taken) this.out('take', { i, by: this.g.myId });
        if (n === 4) { this.souls = this.need; this.out('soul', { n: this.need }); }
        if (n === 5) this.clocks.forEach((C, i) => { if (!C.lit) this.out('clk', { i, n: this.rung + 1, by: this.g.myId }); });
        this.out('step', { s: n, need: 20 + 5 * (this.g.players - 1), seq: [0, 1, 2, 3].slice(0, this.clocks.length) });
      }
    }
  }
  SS.Forge = Forge; SS.relicModel = relicModel; // (js/ways.js puts some of them on the ground)

  // ======================= sounds =======================
  const env = (gn, t, a, v, d) => { gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); gn.gain.exponentialRampToValueAtTime(0.0001, t + d); };
  Object.assign(SS.Audio, {
    fgBell(pos, f = 110, v = 1, dl = 0) { // a great clock bell: the strike, the hum, the long beating shimmer of its partials
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime + dl, vol = v * this.farVol(pos, 6, 70); if (vol < 0.01) return;
      const out = this.bus(pos, 0.75);
      for (const [r, a, d] of [[0.5, 0.5, 6.5], [1, 1, 5], [1.19, 0.45, 3.6], [1.5, 0.28, 3], [2, 0.38, 2.4], [2.52, 0.15, 1.6], [3.01, 0.1, 1.2]]) for (const det of [-1.4, 1.4]) {
        const o = c.createOscillator(), gn = c.createGain(); o.frequency.value = f * r; o.detune.value = det; env(gn, t, 0.004, 0.06 * a * vol, d); o.connect(gn); gn.connect(out); o.start(t); o.stop(t + d + 0.1);
      }
      this.burst(dl, 0.05, 0.2 * vol, out, { type: 'bandpass', f0: 1600, q: 0.8, atk: 0.0005 }); this.sub(dl, 58, 42, 2.2, 0.26 * vol, out);
    },
    fgTick(pos, hi) { if (!this.ctx) return; const v = this.farVol(pos, 2, 12); if (v < 0.02) return; this.clack(0, 0.15 * v, this.bus(pos, 0.2), hi ? 3400 : 2500); },
    fgWake(pos) { // iron groaning awake: a long creak, something huge turning over inside, a breath through the furnace
      if (!this.ctx) return; const v = this.farVol(pos, 4, 40), out = this.bus(pos, 0.5);
      this.creak(0, 0.3 * v, out); this.creak(0.7, 0.22 * v, out);
      this.sub(0, 70, 34, 2.4, 0.4 * v, out, { drive: 6 });
      this.burst(0.2, 2.2, 0.16 * v, out, { color: 'brown', type: 'lowpass', f0: 300, f1: 900, q: 0.8, atk: 0.8 });
      this.vox(0.4, 2.4, 0.07 * v, out, { f0: 82, curve: [[0.4, 96], [1, 70]], form: [[400, 800, 2400], [500, 900, 2300]], breath: 0.7, rough: 0.6, atk: 0.6, rel: 1.0, bright: 1600 });
      for (let i = 0; i < 6; i++) this.clack(0.3 + i * 0.25, 0.12 * v, out, 1800 + i * 150);
    },
    fgRelic(pos) { // a relic taken: a cold shimmer rising, a sigh going out of it
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, v = this.farVol(pos, 4, 30), out = this.bus(pos, 0.5);
      [587.3, 740, 880, 1174.7].forEach((f, i) => this.tine(f, t + i * 0.09, 0.07 * v, out, 1.6));
      this.whoosh(0, 0.9, 0.1 * v, out, 400, 2600, 0.9);
      this.vox(0.15, 1.3, 0.06 * v, out, { f0: 280, curve: [[0.5, 340], [1, 420]], form: [[500, 1000, 2700]], breath: 0.8, atk: 0.3, rel: 0.7, bright: 3500 });
    },
    fgSocket(pos, i = 0) { if (!this.ctx) return; const c = this.ctx, v = this.farVol(pos, 4, 30), out = this.bus(pos, 0.4); this.thump(0, 0.4 * v, out, 110); this.clink(0, 0.15 * v, out, 2400, 0.3, [1, 2.4, 4.1]); this.tine([440, 554.4, 659.3][i % 3], c.currentTime + 0.05, 0.08 * v, out, 1.8); },
    fgSoul(pos) { // a soul torn loose: a thin wail sliding up and away
      if (!this.ctx) return; const v = this.farVol(pos, 4, 26); if (v < 0.03) return; const out = this.bus(pos, 0.6);
      this.vox(0, 0.9, 0.06 * v, out, { f0: 380, curve: [[0.4, 520], [1, 760]], form: [[450, 900, 2700], [350, 2000, 2800]], breath: 0.85, atk: 0.12, rel: 0.5, bright: 4000, vib: [6, 0.03] });
      this.whoosh(0.05, 0.7, 0.07 * v, out, 500, 3000, 1);
    },
    fgFurnace(pos) { if (!this.ctx) return; const v = this.farVol(pos, 4, 30), out = this.bus(pos, 0.3); this.burst(0, 0.7, 0.16 * v, out, { color: 'brown', type: 'lowpass', f0: 500, f1: 220, q: 0.7, atk: 0.04 }); this.sub(0, 75, 45, 0.6, 0.2 * v, out); },
    fgChime(pos, n = 0) { // a ghost clock struck: a bright chord of bells
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, v = this.farVol(pos, 5, 45), out = this.bus(pos, 0.6), r = 392 * Math.pow(2, (n * 2) / 12);
      [1, 1.25, 1.5, 2].forEach((m, i) => this.tine(r * m, t + i * 0.05, 0.08 * v, out, 2.4));
      this.clink(0, 0.12 * v, out, 1800, 0.6, [1, 2.76, 5.4]);
    },
    fgWrong(pos) { // the wrong hour: a torn shriek, a sour cluster, a blow
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, v = this.farVol(pos, 5, 45), out = this.bus(pos, 0.5);
      this.vox(0, 1.1, 0.12 * v, out, { f0: 520, curve: [[0.3, 620], [1, 300]], form: [[700, 1200, 2600]], rough: 0.9, fry: true, drive: 4, atk: 0.02, rel: 0.4, bright: 3500 });
      [311, 330, 349, 466].forEach((f, i) => this.tine(f, t + i * 0.02, 0.07 * v, out, 1.2));
      this.thump(0, 0.5 * v, out, 70);
    },
    fgFlame(pos) { if (!this.ctx) return; const v = this.farVol(pos, 4, 30), out = this.bus(pos, 0.3); this.whoosh(0, 0.7, 0.16 * v, out, 250, 1800, 0.9); this.burst(0.05, 0.9, 0.12 * v, out, { color: 'brown', type: 'lowpass', f0: 700, f1: 300, q: 0.6, atk: 0.06 }); for (let i = 0; i < 8; i++) this.burst(0.1 + Math.random() * 0.8, 0.006, 0.05 * v, out, { type: 'highpass', f0: 3000, q: 0.5, atk: 0.0005 }); },
    fgSnuff(pos) { if (!this.ctx) return; const v = this.farVol(pos, 4, 40), out = this.bus(pos, 0.4); this.burst(0, 0.8, 0.12 * v, out, { type: 'highpass', f0: 2500, f1: 6000, q: 0.5, atk: 0.02 }); this.vox(0.2, 1.2, 0.05 * v, out, { f0: 200, curve: [[1, 120]], form: [[500, 900, 2400]], breath: 0.9, atk: 0.2, rel: 0.6, bright: 2000 }); },
    fgForge(pos) { // the forging: drawn in, the fire roars, five hammer blows, the bellows, a quench and a bell
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, v = this.farVol(pos, 4, 40), out = this.bus(pos, 0.45);
      this.whoosh(0, 0.9, 0.12 * v, out, 300, 1400, 0.8);
      this.burst(0.6, 2.4, 0.14 * v, out, { color: 'brown', type: 'lowpass', f0: 400, f1: 1400, q: 0.7, atk: 0.3 });
      [1.15, 1.5, 1.85, 2.2, 2.55].forEach((h, i) => { this.thump(h, 0.55 * v, out, 85 + i * 6); this.clink(h, 0.2 * v, out, 2200 + i * 140, 0.35, [1, 2.76, 5.4]); this.burst(h + 0.01, 0.08, 0.08 * v, out, { type: 'highpass', f0: 4000, q: 0.6, atk: 0.0005 }); });
      for (let i = 0; i < 3; i++) this.whoosh(0.9 + i * 0.6, 0.45, 0.1 * v, out, 200, 900, 1.2);
      this.burst(2.75, 0.6, 0.12 * v, out, { type: 'highpass', f0: 3000, f1: 6000, q: 0.5, atk: 0.02 });
      [523.3, 659.3, 784, 1046.5].forEach((f, i) => this.tine(f, t + 2.95 + i * 0.07, 0.06 * v, out, 1.8));
      this.fgBell(pos, 147, 0.5, 2.9);
    },
    fgDone() { // your new weapon in your hands: a deep swell and a cold shimmer
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, out = this.bus(0, 0.5);
      this.sub(0, 90, 40, 1.2, 0.35, out); this.whoosh(0, 1, 0.12, out, 300, 3000, 0.9);
      [293.7, 440, 587.3, 880].forEach((f, i) => this.tine(f, t + 0.1 + i * 0.08, 0.07, out, 2));
    },
    fgChains(pos) { // the chains burst: iron links raining down, the padlock hitting the floor
      if (!this.ctx) return; const v = this.farVol(pos, 4, 50), out = this.bus(pos, 0.4);
      this.thump(0, 0.7 * v, out, 60); this.burst(0, 0.12, 0.3 * v, out, { type: 'bandpass', f0: 1800, q: 0.8, atk: 0.0005 });
      for (let i = 0; i < 28; i++) this.clink(Math.random() * 1.4, (0.06 + Math.random() * 0.1) * v, out, 1500 + Math.random() * 2500, 0.15, [1, 2.4, 4.1]);
      this.thump(0.7, 0.45 * v, out, 120); this.clink(0.7, 0.2 * v, out, 1200, 0.4, [1, 2.3, 3.9]);
    },
  });
})(window.SS);
