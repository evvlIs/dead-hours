// DEAD HOURS — perk drinks. Old vending machines from a travelling medicine show stand against the walls of every map,
// still humming in the dark. Pay points: the machine shudders, plays its own tune and drops a bottle; you pop the cap and
// knock it back (in first person you see the bottle come up and the tonic go down), and it changes how you fight until
// you go down. You can hold four. The machines stand in the same places every match (seeded by the map), against a wall
// somewhere you can reach; a map can also place them itself (Midway of the Damned does).
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, S = 2, rand = SS.rand;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const seeded = (str) => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
  const SOLID = '#hjkg', DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

  // ---------------- the drinks ----------------
  // crown: the shape of the machine's top (0 an arch, 1 stepped, 2 a gable). fresh: a perk that is new to this kind of game.
  SS.PERKS = [
    { id: 'lazarus', name: 'Lazarus Fizz', sign: 'LAZARUS', cost: 2000, solo: 750, color: 0x46d2ff, crown: 0, tag: 'Rise and shine', desc: 'Solo: when you die you get back up, three times a match. Co-op: revive teammates twice as fast and bleed out slower.' },
    { id: 'iron', name: 'Ironhide Stout', sign: 'IRONHIDE', cost: 3000, color: 0xd0242c, crown: 1, tag: 'Thick as a coffin lid', desc: '+150 max health: you can take well over twice the hits.' },
    { id: 'quick', name: 'Quicksilver Soda', sign: 'QUICKSILVER', cost: 3500, color: 0x48f0a0, crown: 2, tag: 'Faster than the grave', desc: 'Reload twice as fast and swap weapons faster.' },
    { id: 'hammer', name: 'Hammerfall Ale', sign: 'HAMMERFALL', cost: 2500, color: 0xff9a1a, crown: 1, tag: 'Hits like a coffin nail', desc: 'Every gun fires a third faster.' },
    { id: 'jack', name: 'Jackrabbit Juice', sign: 'JACKRABBIT', cost: 2500, color: 0xffe23a, crown: 0, tag: 'Run, rabbit, run', desc: 'Sprint 20% faster and twice as long, and jumping costs half the breath.' },
    { id: 'blood', name: 'Bloodwine', sign: 'BLOODWINE', cost: 2500, color: 0xb0143e, crown: 2, fresh: true, tag: 'A vintage of the damned', desc: 'Every kill heals you (a headshot more), and you start healing sooner after a hit.' },
    { id: 'third', name: 'Third Hand Tonic', sign: 'THIRD HAND', cost: 4500, color: 0x3cb46a, crown: 1, tag: 'Grow a spare', desc: 'Carry a third weapon (press 3, or Q / the wheel to cycle).' },
    { id: 'phantom', name: 'Phantom Phosphate', sign: 'PHANTOM', cost: 3000, color: 0xb48cff, crown: 0, fresh: true, tag: 'Now you see me', desc: 'Drop below a third of your health and you fade away: the dead lose you for 4 seconds (once every 30 s).' },
    { id: 'lucky', name: 'Lucky Seven Sarsaparilla', sign: 'LUCKY 7', cost: 2500, color: 0x2ed6c4, crown: 2, fresh: true, tag: 'Fortune favours the dead', desc: 'Every 7th shot costs no ammo and hits three times as hard.' },
  ];
  SS.PERK_MAX = 4;
  const PK = {}; SS.PERKS.forEach((k, i) => { k.i = i; PK[k.id] = k; });
  const hexCss = (hex) => '#' + new THREE.Color(hex).getHexString();
  const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
  const mix = (hex, to, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color(to), k).getHexString();
  const DRINK = 2.7, APPLY = 2.0; // seconds: the whole drink, and when the perk kicks in

  // each perk's emblem, drawn with paths (no emoji fonts): a cross, a shield, a circular arrow, a hammer, a rabbit,
  // a drop of wine, three fingers, a sheet ghost and a seven
  function glyph(x, id, cx, cy, r, fill) {
    x.save(); x.translate(cx, cy); x.scale(r / 50, r / 50); x.fillStyle = fill; x.strokeStyle = fill; x.lineJoin = 'round'; x.lineCap = 'round';
    x.beginPath();
    switch (id) {
      case 'lazarus': x.rect(-11, -40, 22, 80); x.rect(-36, -16, 72, 22); x.fill(); x.beginPath(); x.arc(0, -40, 14, PI, 0); x.fill(); break; // a cross with a rounded head
      case 'iron': x.moveTo(0, -42); x.lineTo(36, -30); x.quadraticCurveTo(36, 20, 0, 44); x.quadraticCurveTo(-36, 20, -36, -30); x.closePath(); x.fill();
        x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(0, -26); x.lineTo(22, -18); x.quadraticCurveTo(22, 12, 0, 28); x.closePath(); x.fill(); break; // a shield, its right half cut back
      case 'quick': x.lineWidth = 13; x.arc(0, 2, 30, -PI * 0.3, PI * 1.25); x.stroke(); x.beginPath(); x.moveTo(30, -36); x.lineTo(34, -6); x.lineTo(6, -14); x.closePath(); x.fill(); break; // a circular arrow
      case 'hammer': x.rect(-34, -38, 52, 24); x.fill(); x.beginPath(); x.rect(-5, -16, 14, 58); x.fill(); x.beginPath(); x.moveTo(18, -38); x.lineTo(38, -30); x.lineTo(38, -22); x.lineTo(18, -14); x.fill(); break;
      case 'jack': x.ellipse(0, 16, 22, 24, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(-11, -20, 7, 24, -0.18, 0, 7); x.fill(); x.beginPath(); x.ellipse(12, -20, 7, 24, 0.22, 0, 7); x.fill(); // a rabbit's head
        x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(-8, 12, 4.5, 0, 7); x.arc(9, 12, 4.5, 0, 7); x.fill(); break;
      case 'blood': x.moveTo(0, -44); x.bezierCurveTo(6, -20, 34, 0, 30, 18); x.arc(0, 16, 30, 0.05, PI - 0.05); x.bezierCurveTo(-34, 0, -6, -20, 0, -44); x.fill(); break; // a drop
      case 'third': for (const [fx, h] of [[-22, 50], [0, 62], [22, 50]]) { x.beginPath(); x.rect(fx - 8, 30 - h, 16, h); x.arc(fx, 30 - h, 8, PI, 0); x.fill(); } x.beginPath(); x.rect(-32, 24, 64, 18); x.fill(); break; // three fingers up
      case 'phantom': x.moveTo(-30, 40); x.lineTo(-30, -8); x.arc(0, -8, 30, PI, 0); x.lineTo(30, 40); for (let i = 0; i < 4; i++) x.lineTo(30 - (i + 0.5) * 15, i % 2 ? 40 : 28); x.closePath(); x.fill(); // a sheet ghost
        x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(-11, -8, 6, 9, 0, 0, 7); x.ellipse(11, -8, 6, 9, 0, 0, 7); x.fill(); break;
      case 'lucky': x.font = 'bold 96px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('7', 0, 6); break;
    }
    x.restore();
  }
  // a round badge for the HUD and the menu: the perk's colour, a dark rim and its emblem
  const iconCache = {};
  SS.perkIcon = (id) => {
    if (iconCache[id]) return iconCache[id];
    const k = PK[id], c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
    const gr = x.createRadialGradient(40, 34, 6, 48, 48, 46); gr.addColorStop(0, mix(k.color, 0xffffff, 0.35)); gr.addColorStop(0.6, hexCss(k.color)); gr.addColorStop(1, shade(k.color, 0.35));
    x.fillStyle = '#0c0808'; x.beginPath(); x.arc(48, 48, 47, 0, 7); x.fill();
    x.fillStyle = gr; x.beginPath(); x.arc(48, 48, 41, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,240,210,0.55)'; x.lineWidth = 2; x.beginPath(); x.arc(48, 48, 37, 0, 7); x.stroke();
    x.shadowColor = 'rgba(0,0,0,0.7)'; x.shadowBlur = 4; glyph(x, id, 48, 50, 27, '#fff8ea');
    return (iconCache[id] = c.toDataURL());
  };

  // ---------------- textures ----------------
  const grime = (x, w, h, n = 700) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,240,220' : '0,0,0'},${Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  // the front: a name banner, a big emblem in a ring of bulbs, the slogan, a window of bottles, the price plate and the slot.
  // glow = the emissive copy (only what lights up).
  function faceTex(k, glow) {
    return SS.tex(256, 512, (x, w, h) => {
      const col = hexCss(k.color), dk = shade(k.color, 0.22), md = shade(k.color, 0.45);
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
      else {
        const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, md); g.addColorStop(0.5, dk); g.addColorStop(1, shade(k.color, 0.12)); x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(255,230,180,0.5)'; x.lineWidth = 3; x.strokeRect(9, 9, w - 18, h - 18); x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 2; x.strokeRect(14, 14, w - 28, h - 28); // pinstripe trim
        for (const [cx, cy] of [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20]]) { x.fillStyle = '#c8a050'; x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill(); } // brass corner studs
      }
      // name banner
      x.fillStyle = glow ? col : shade(k.color, 0.12); x.fillRect(24, 26, w - 48, 54);
      x.font = `bold ${k.sign.length > 9 ? 30 : 36}px "Pirata One", Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = glow ? '#fff4d8' : '#f0e0c0'; x.fillText(k.sign, w / 2, 55);
      // the emblem in a ring of bulbs
      const ey = 170;
      x.fillStyle = glow ? '#000' : shade(k.color, 0.1); x.beginPath(); x.arc(w / 2, ey, 76, 0, 7); x.fill();
      x.strokeStyle = glow ? col : '#c8a050'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, ey, 70, 0, 7); x.stroke();
      for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; x.fillStyle = glow ? (i % 2 ? '#ffe8a0' : col) : '#e8d8b0'; x.beginPath(); x.arc(w / 2 + Math.cos(a) * 82, ey + Math.sin(a) * 82, 5, 0, 7); x.fill(); }
      glyph(x, k.id, w / 2, ey + 4, 52, glow ? '#fff0d0' : col);
      // slogan
      x.font = 'italic 20px "IM Fell English", Georgia, serif'; x.fillStyle = glow ? shade(k.color, 0.55) : '#e8d8b8'; x.fillText(k.tag, w / 2, 280);
      // a window of bottles
      x.fillStyle = glow ? '#000' : '#0a0606'; x.fillRect(34, 300, w - 68, 104);
      for (let i = 0; i < 5; i++) {
        const bx = 52 + i * 38, by = 312;
        x.fillStyle = glow ? shade(k.color, 0.6) : shade(k.color, 0.75);
        x.fillRect(bx - 8, by + 30, 16, 58); x.beginPath(); x.moveTo(bx - 8, by + 31); x.quadraticCurveTo(bx - 7, by + 16, bx - 3, by + 10); x.lineTo(bx + 3, by + 10); x.quadraticCurveTo(bx + 7, by + 16, bx + 8, by + 31); x.fill();
        x.fillRect(bx - 3, by, 6, 12);
        if (!glow) { x.fillStyle = '#e8dcc0'; x.fillRect(bx - 8, by + 50, 16, 14); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(bx - 6, by + 34, 2, 46); }
      }
      if (!glow) { x.strokeStyle = 'rgba(200,220,255,0.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(40, 398); x.lineTo(110, 306); x.moveTo(70, 400); x.lineTo(130, 320); x.stroke(); } // glare on the glass
      // price plate
      x.fillStyle = glow ? '#000' : '#d8c8a0'; x.fillRect(64, 416, w - 128, 34);
      x.font = 'bold 24px Oswald, sans-serif'; x.fillStyle = glow ? '#000' : '#2a1008'; x.fillText(`${k.cost} POINTS`, w / 2, 434);
      // the slot the bottle drops into
      x.fillStyle = '#000'; x.fillRect(70, 462, w - 140, 34);
      if (!glow) { grime(x, w, h); for (let i = 0; i < 7; i++) { x.fillStyle = `rgba(60,30,10,${rand(0.15, 0.35)})`; x.fillRect(rand(20, w - 20), rand(80, h - 40), rand(2, 4), rand(20, 70)); } } // rust runs
    });
  }
  function sideTex(k) {
    return SS.tex(128, 256, (x, w, h) => {
      x.fillStyle = shade(k.color, 0.28); x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) { x.fillStyle = shade(k.color, 0.38); x.fillRect(12, 18 + i * 60, w - 24, 46); x.strokeStyle = 'rgba(0,0,0,0.5)'; x.strokeRect(12, 18 + i * 60, w - 24, 46); } // embossed panels
      x.fillStyle = '#8a7040'; for (let y = 8; y < h; y += 24) for (const rx of [5, w - 5]) { x.beginPath(); x.arc(rx, y, 2.2, 0, 7); x.fill(); } // rivets
      for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(20,12,8,0.55)'; x.beginPath(); x.ellipse(rand(0, w), rand(0, h), rand(3, 12), rand(2, 7), rand(0, 3), 0, 7); x.fill(); } // flaked paint
      grime(x, w, h, 400);
    });
  }
  function signTex(k) { // the crown's sign (upper half of the texture), lit
    return SS.tex(256, 256, (x, w, h) => {
      x.fillStyle = shade(k.color, 0.18); x.fillRect(0, 0, w, h);
      x.font = `bold ${k.sign.length > 9 ? 34 : 42}px "Pirata One", Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = hexCss(k.color); x.shadowBlur = 14; x.fillStyle = '#fff2d0'; x.fillText(k.sign, w / 2, h * 0.3);
      x.shadowBlur = 0; x.font = 'italic 18px "IM Fell English", Georgia, serif'; x.fillStyle = mix(k.color, 0xffffff, 0.5); x.fillText('~ perk tonic ~', w / 2, h * 0.43);
    });
  }
  function labelTex(k) { // the paper label round the bottle
    return SS.tex(256, 64, (x, w, h) => {
      x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, w, h); x.fillStyle = hexCss(k.color); x.fillRect(0, 0, w, 8); x.fillRect(0, h - 8, w, 8);
      x.fillStyle = '#2a1008'; x.font = 'bold 22px "Pirata One", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const cx of [w * 0.25, w * 0.75]) x.fillText(k.sign, cx, h / 2 + 1);
      grime(x, w, h, 200);
    });
  }

  // ---------------- the bottle ----------------
  const BOT_H = 0.212;
  const lathe = (pts, seg = 18) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg);
  const bottleMats = {};
  function bmats(k) {
    if (bottleMats[k.id]) return bottleMats[k.id];
    const c = new THREE.Color(k.color);
    return (bottleMats[k.id] = {
      glass: new THREE.MeshStandardMaterial({ color: c.clone().lerp(new THREE.Color(0x2a2a2a), 0.45), transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0.3, depthWrite: false }),
      liquid: new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.3 }),
      label: new THREE.MeshStandardMaterial({ map: labelTex(k), roughness: 0.85 }),
      cap: new THREE.MeshStandardMaterial({ color: 0xb8902a, roughness: 0.35, metalness: 0.85 }),
    });
  }
  // an old soda bottle: base at y 0, mouth at BOT_H. userData: liquid (scale y to drain it), cap
  function buildBottle(k) {
    const M = bmats(k), g = new THREE.Group();
    const glass = new THREE.Mesh(SS.geo('pkGlass', () => lathe([[0, 0], [0.027, 0], [0.032, 0.006], [0.033, 0.09], [0.031, 0.118], [0.02, 0.155], [0.0125, 0.188], [0.0125, 0.204], [0.0148, 0.206], [0.0148, 0.212], [0.009, 0.212], [0.009, 0.2], [0, 0.2]])), M.glass);
    const liquid = new THREE.Mesh(SS.geo('pkLiquid', () => lathe([[0, 0.004], [0.029, 0.004], [0.03, 0.09], [0.027, 0.118], [0.017, 0.15], [0, 0.15]], 14)), M.liquid);
    const label = new THREE.Mesh(SS.geo('pkLabel', () => new THREE.CylinderGeometry(0.0336, 0.0336, 0.05, 18, 1, true)), M.label); label.position.y = 0.062;
    const cap = new THREE.Mesh(SS.geo('pkCap', () => new THREE.CylinderGeometry(0.0158, 0.0162, 0.01, 12)), M.cap); cap.position.y = BOT_H + 0.003;
    liquid.renderOrder = 1; glass.renderOrder = 2;
    g.add(liquid, label, cap, glass);
    g.userData = { liquid, cap };
    return g;
  }
  SS.buildPerkBottle = (id) => buildBottle(PK[id]);

  // ---------------- the machine ----------------
  const MW = 1.1, MH = 1.95, MD = 0.74, FEET = 0.08;
  const glowSprite = (() => { let t = null; return () => t || (t = SS.tex(64, 64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); })); })();
  function buildMachine(k) {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body); // body shudders when it sells
    const side = SS.std(0xffffff, sideTex(k), 0.7, { metalness: 0.25 });
    const face = SS.std(0xffffff, faceTex(k, false), 0.6, { emissive: 0xffffff, emissiveMap: faceTex(k, true), emissiveIntensity: 1 });
    const dark = SS.std(0x120c0a, null, 0.8), brass = SS.std(0xc8a050, null, 0.3, { metalness: 0.85 });
    const add = (geo, mat, x, y, z, p = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
    add(new THREE.BoxGeometry(MW, MH, MD), [side, side, dark, dark, face, side], 0, FEET + MH / 2, 0);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(SS.geo('pkFoot', () => new THREE.CylinderGeometry(0.05, 0.065, FEET, 10)), brass, a * (MW / 2 - 0.08), FEET / 2, b * (MD / 2 - 0.08));
    // brass edging up the front corners and along the base
    for (const s of [-1, 1]) add(SS.geo('pkEdge', () => new THREE.CylinderGeometry(0.022, 0.022, MH, 8)), brass, s * MW / 2, FEET + MH / 2, MD / 2);
    add(SS.geo('pkSkirt', () => new THREE.BoxGeometry(MW + 0.06, 0.1, MD + 0.06)), dark, 0, FEET + 0.05, 0);
    // the tray: a dark hood over the slot
    add(SS.geo('pkTray', () => new THREE.BoxGeometry(0.66, 0.06, 0.16)), brass, 0, FEET + 0.42, MD / 2 + 0.07);
    add(SS.geo('pkHood', () => new THREE.BoxGeometry(0.7, 0.05, 0.2)), dark, 0, FEET + 0.25, MD / 2 + 0.09);
    // a coin box on the side of the front, with a crank handle
    add(SS.geo('pkCoin', () => new THREE.BoxGeometry(0.14, 0.24, 0.1)), brass, MW / 2 - 0.13, FEET + 1.05, MD / 2 + 0.05);
    add(SS.geo('pkSlot', () => new THREE.BoxGeometry(0.06, 0.012, 0.01)), dark, MW / 2 - 0.13, FEET + 1.12, MD / 2 + 0.102);
    const crank = add(SS.geo('pkCrank', () => new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6).rotateZ(PI / 2).translate(0.08, 0, 0)), brass, MW / 2 + 0.02, FEET + 1.0, MD / 2 - 0.05);
    // the crown, its sign and its bulbs
    const signMat = new THREE.MeshBasicMaterial({ map: signTex(k) }), crownY = FEET + MH;
    const bulbA = new THREE.MeshBasicMaterial({ color: 0xffe8a0 }), bulbB = new THREE.MeshBasicMaterial({ color: k.color }), bulbs = [];
    const bulbGeo = SS.geo('pkBulb', () => new THREE.SphereGeometry(0.03, 8, 6));
    const bulb = (x, y, z) => { const b = new THREE.Mesh(bulbGeo, bulbs.length % 2 ? bulbB : bulbA); b.position.set(x, y, z); bulbs.push(b); };
    if (k.crown === 0) { // an arch
      const R = MW / 2;
      const arch = new THREE.Mesh(SS.geo('pkArch', () => { const s = new THREE.Shape(); s.moveTo(-R, 0); s.absarc(0, 0, R, PI, 0, true); s.lineTo(-R, 0); return new THREE.ExtrudeGeometry(s, { depth: MD - 0.06, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -(MD - 0.06) / 2); }), side);
      arch.position.y = crownY; arch.castShadow = true; body.add(arch);
      const sg = new THREE.Mesh(SS.geo('pkArchSign', () => new THREE.CircleGeometry(R - 0.05, 24, 0, PI)), signMat); sg.position.set(0, crownY, MD / 2 - 0.02); body.add(sg);
      for (let i = 0; i <= 12; i++) { const a = PI - (i / 12) * PI; bulb(Math.cos(a) * (R - 0.01), crownY + Math.sin(a) * (R - 0.01), MD / 2 - 0.015); }
    } else if (k.crown === 1) { // stepped, like an old cinema front
      for (const [w, h, y] of [[MW, 0.22, 0.11], [MW * 0.74, 0.2, 0.32], [MW * 0.42, 0.18, 0.51]]) add(new THREE.BoxGeometry(w, h, MD - 0.08), side, 0, crownY + y, 0);
      const sg = new THREE.Mesh(SS.geo('pkStepSign', () => new THREE.PlaneGeometry(MW * 0.72, 0.36)), signMat); sg.position.set(0, crownY + 0.24, MD / 2 - 0.035); body.add(sg);
      signMat.map.repeat.set(1, 0.42); signMat.map.offset.set(0, 0.52);
      for (let i = 0; i < 9; i++) bulb(-MW / 2 + 0.06 + i * ((MW - 0.12) / 8), crownY + 0.02, MD / 2 - 0.03);
      add(SS.geo('pkStar', () => new THREE.OctahedronGeometry(0.08, 0)), brass, 0, crownY + 0.68, 0);
    } else { // a gable with a peaked sign
      const gab = new THREE.Mesh(SS.geo('pkGable', () => { const s = new THREE.Shape(); s.moveTo(-MW / 2, 0); s.lineTo(MW / 2, 0); s.lineTo(0, 0.52); s.lineTo(-MW / 2, 0); return new THREE.ExtrudeGeometry(s, { depth: MD - 0.06, bevelEnabled: false }).translate(0, 0, -(MD - 0.06) / 2); }), side);
      gab.position.y = crownY; gab.castShadow = true; body.add(gab);
      const sg = new THREE.Mesh(SS.geo('pkGableSign', () => new THREE.PlaneGeometry(MW * 0.62, 0.24)), signMat); sg.position.set(0, crownY + 0.17, MD / 2 - 0.02); body.add(sg);
      signMat.map.repeat.set(1, 0.32); signMat.map.offset.set(0, 0.56);
      for (let i = 0; i <= 10; i++) { const t = i / 10, x = lerp(-MW / 2, MW / 2, t), y = 0.52 * (1 - Math.abs(t - 0.5) * 2); bulb(x * 0.97, crownY + y * 0.97, MD / 2 - 0.015); }
      add(SS.geo('pkFinial', () => new THREE.SphereGeometry(0.06, 10, 8)), brass, 0, crownY + 0.6, 0);
    }
    const ring = SS.mergeStatic.row(bulbs, body); // (every other one lights together: two things to draw, not thirteen)
    // the emblem again on a medallion on top, turning slowly
    const medal = new THREE.Group(); medal.position.set(0, crownY + (k.crown === 0 ? MW / 2 + 0.2 : k.crown === 1 ? 0.88 : 0.82), 0); body.add(medal);
    const mt = SS.tex(128, 128, (x, s) => { x.fillStyle = '#c8a050'; x.beginPath(); x.arc(s / 2, s / 2, s / 2, 0, 7); x.fill(); x.fillStyle = shade(k.color, 0.35); x.beginPath(); x.arc(s / 2, s / 2, s * 0.42, 0, 7); x.fill(); glyph(x, k.id, s / 2, s / 2 + 2, 34, hexCss(k.color)); });
    const disc = new THREE.Mesh(SS.geo('pkMedal', () => new THREE.CylinderGeometry(0.17, 0.17, 0.03, 24).rotateX(PI / 2)), [brass, new THREE.MeshBasicMaterial({ map: mt }), new THREE.MeshBasicMaterial({ map: mt })]); medal.add(disc);
    // the glow it throws (no real light: sprites and an additive pool on the floor)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite(), color: k.color, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(2.6); halo.position.set(0, 1.25, MD / 2 + 0.25); root.add(halo);
    const pool = new THREE.Mesh(SS.geo('pkPool', () => new THREE.CircleGeometry(1.25, 28).rotateX(-PI / 2)), new THREE.MeshBasicMaterial({ map: glowSprite(), color: k.color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.position.set(0, 0.025, MD / 2 + 0.45); root.add(pool);
    // the bottle it drops (shown for a moment in the tray)
    const out = buildBottle(k); out.rotation.z = PI / 2; out.position.set(-0.1, FEET + 0.47, MD / 2 + 0.07); out.visible = false; body.add(out);
    return { root, body, face, bulbs: ring, bulbA, bulbB, halo, pool, medal, crank, out };
  }

  // ---------------- where they stand ----------------
  function findSpots(g) {
    const cols = g.cols, rows = g.rows, idx = (c, r) => r * cols + c;
    const doorAt = new Set(g.doors.map((d) => idx(d.c, d.r))), crackAt = new Set(g.secrets.map((s) => idx(s.c, s.r)));
    const dist = new Int32Array(cols * rows).fill(-1), q = [idx(g.start.c, g.start.r)]; dist[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { // walk the map from the start: through doors you can buy and walls you can break, down stairs
      const i = q[h], c = i % cols, r = (i / cols) | 0, next = [];
      for (const [dc, dr] of DIR4) { const nc = c + dc, nr = r + dr; if (nc >= 0 && nr >= 0 && nc < cols && nr < rows) next.push(idx(nc, nr)); }
      if (g.links && g.links[i] !== undefined) { const a = g.arrive[g.links[i]]; if (a) next.push(idx(Math.round(a.x / S), Math.round(a.z / S))); }
      for (const j of next) { if (dist[j] >= 0) continue; const jc = j % cols, jr = (j / cols) | 0; if (!(g.walk(jc, jr) || doorAt.has(j) || crackAt.has(j))) continue; dist[j] = dist[i] + 1; q.push(j); }
    }
    const taken = [];
    for (const s of g.boxSpots) taken.push([s.c, s.r, 2.5]);
    if (g.wallbuys) for (const w of g.wallbuys.list) taken.push([w.c, w.r, 2.2]);
    if (g.eggs) for (const e of g.eggs.list) taken.push([e.c, e.r, 2.2]);
    taken.push([g.start.c, g.start.r, 2.2]);
    const busy = (c, r) => {
      for (const [dc, dr] of [[0, 0], ...DIR8]) { const ch = g.tile(c + dc, r + dr), j = idx(c + dc, r + dr); if ('GFHL^?'.includes(ch) || doorAt.has(j) || crackAt.has(j)) return true; }
      return taken.some(([tc, tr, d]) => Math.hypot(tc - c, tr - r) < d);
    };
    const cands = [];
    for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
      if (dist[idx(c, r)] < 0 || !'.,-='.includes(g.tile(c, r)) || busy(c, r)) continue;
      const walls = DIR4.filter(([dc, dr]) => SOLID.includes(g.tile(c + dc, r + dr)) && !doorAt.has(idx(c + dc, r + dr)) && !crackAt.has(idx(c + dc, r + dr)));
      if (walls.length !== 1) continue; // flat against one wall, not tucked in a corner
      const [dc, dr] = walls[0];
      if (!g.walk(c - dc, r - dr) || !g.walk(c - 2 * dc, r - 2 * dr) || !g.walk(c + dr, r + dc) || !g.walk(c - dr, r - dc)) continue; // room in front and to both sides: never in a corridor
      if (!g.canStand(c * S, r * S, 0.5) || !g.canStand(c * S + dc * 0.55, r * S + dr * 0.55, 0.3)) continue; // nothing else standing there
      cands.push({ c, r, d: dist[idx(c, r)], dc, dr });
    }
    const rnd = seeded('perks:' + g.map.id), out = [];
    if (!cands.length) return out;
    const near = cands.filter((s) => s.d >= 3).sort((a, b) => a.d - b.d || a.r - b.r || a.c - b.c);
    out.push(near[0] || cands[0]);
    while (out.length < SS.PERKS.length) { // then spread them out: each one as far from the others as it can be
      let best = null, bs = -1;
      for (const s of cands) {
        if (out.includes(s)) continue;
        const m = Math.min(...out.map((o) => Math.hypot(o.c - s.c, o.r - s.r))), score = m + rnd() * 1.5;
        if (m >= 4 && score > bs) { bs = score; best = s; }
      }
      if (!best) break;
      out.push(best);
    }
    return out;
  }

  // ---------------- the system ----------------
  class Perks {
    constructor(g) {
      this.g = g; this.list = []; this.near = null; this.owned = []; this.clock = 0; this.selfRevives = 0; this.ghostCd = 0; this.shards = [];
      this.remoteBottles = {};
      try { this.place(); } catch (err) { console.error('perk machines:', err); this.list = []; }
      try { this.buildVM(); } catch (err) { console.error('perk viewmodel:', err); }
      this.renderHud();
    }
    // ---- placing the machines ----
    place() {
      const g = this.g, map = g.map;
      let spots;
      if (map.perkSpots) spots = map.perkSpots.map(([c, r]) => { const w = DIR4.find(([dc, dr]) => SOLID.includes(g.tile(c + dc, r + dr))) || [0, -1]; return { c, r, dc: w[0], dr: w[1] }; });
      else spots = findSpots(g);
      const rnd = seeded('perkorder:' + map.id), rest = SS.PERKS.slice(3).map((k) => k.id).sort((a, b) => rnd() - 0.5 + (a < b ? 0.001 : -0.001));
      const order = map.perkOrder || ['lazarus', 'iron', 'quick', ...rest];
      spots.slice(0, order.length).forEach((s, i) => this.addMachine(PK[order[i]], s));
    }
    addMachine(k, s) {
      const g = this.g, m = buildMachine(k);
      const x = s.c * S + s.dc * (S / 2 - MD / 2 - 0.06), z = s.r * S + s.dr * (S / 2 - MD / 2 - 0.06);
      m.root.position.set(x, 0, z); m.root.rotation.y = Math.atan2(-s.dc, -s.dr); // its back to the wall
      g.scene.add(m.root);
      (g.blockers || (g.blockers = [])).push({ x, z, r: 0.55 });
      const e = Object.assign(m, { i: this.list.length, k, c: s.c, r: s.r, x, z, fx: -s.dc, fz: -s.dr, shake: 0, sold: 0, flick: 0, ph: rand(0, 6) });
      this.list.push(e);
    }
    has(id) { return this.owned.includes(id); }
    cost(k) { return k.solo && !this.g.net ? k.solo : k.cost; }
    sound(m) { return { x: m.x, y: 1.4, z: m.z }; }
    // ---- buying ----
    prompt() {
      const m = this.near, g = this.g; if (!m) return '';
      const k = m.k, c = this.cost(k), col = hexCss(k.color);
      if (this.has(k.id)) return `<b style="color:${col}">${k.name}</b> <span>you already have it</span>`;
      if (g.player.drinkT > 0) return '';
      if (this.owned.length >= SS.PERK_MAX) return `<b style="color:${col}">${k.name}</b> <span>you can only hold ${SS.PERK_MAX} drinks</span>`;
      if (k.id === 'lazarus' && !g.net && this.selfRevives >= 3) return `<b style="color:${col}">${k.name}</b> <span>sold out</span>`;
      if (g.points < c) return `<b style="color:${col}">${k.name}</b> <b style="color:#ff5a5a">${c}</b> <span>points needed · ${k.desc}</span>`;
      return `<kbd>E</kbd> Drink <b style="color:${col}">${k.name}</b> <b>${c}</b> <span>${k.desc}</span>`;
    }
    interact() {
      const m = this.near, g = this.g, p = g.player; if (!m || g.isOut()) return false;
      const k = m.k, c = this.cost(k);
      if (p.drinkT > 0) return true;
      if (this.has(k.id)) { g.toast(`YOU ALREADY HAVE ${k.name.toUpperCase()}`); SS.Audio.deny(); return true; }
      if (this.owned.length >= SS.PERK_MAX) { g.toast(`YOU CAN ONLY HOLD ${SS.PERK_MAX} DRINKS`); SS.Audio.deny(); return true; }
      if (k.id === 'lazarus' && !g.net && this.selfRevives >= 3) { g.toast('LAZARUS FIZZ IS SOLD OUT'); SS.Audio.deny(); return true; }
      if (g.points < c) { g.toast(`YOU NEED ${c} POINTS`); SS.Audio.deny(); return true; }
      g.points -= c; if (SS.Prog) SS.Prog.ev(g, { k: 'perk' });
      this.vend(m);
      if (g.net) g.net.send({ t: 'perk', by: g.myId, i: m.i });
      this.startDrink(k);
      return true;
    }
    onNet(m) { if (m.by === this.g.myId) return; const e = this.list[m.i]; if (e) this.vend(e); }
    vend(m) { // the machine sells one: it shudders, its lights race, it plays its tune and a bottle drops into the tray
      m.shake = 0.7; m.sold = 2.4; m.out.visible = true; m.outT = 0.9;
      SS.Audio.perkVend(this.sound(m)); SS.Audio.perkJingle(m.k.i, this.sound(m));
      if (SS.WorldFx) SS.WorldFx.vend(this.g, m); // sparks and a ring of its colour
    }
    // a free drink (the fortune teller, a secret): straight to the drinking
    gift(id) { const k = PK[id]; if (!k || this.has(id) || this.owned.length >= SS.PERK_MAX || this.g.isOut()) return false; this.startDrink(k); return true; }
    startDrink(k) {
      const g = this.g, p = g.player;
      p.drinkT = DRINK; p.reloadT = 0; g.adsHeld = false; g.firing = false;
      this.drink = { k, t: 0, popped: false, gulps: 0, applied: false, tossed: false };
      this.setBottle(k);
    }
    give(id) {
      if (this.has(id)) return;
      this.owned.push(id); this.apply();
      const k = PK[id], g = this.g;
      g.message(k.name.toUpperCase(), k.desc, true);
      SS.Audio.perkGain(k.i);
      this.flash = { col: k.color, t: 0.9 };
      this.renderHud(id);
    }
    // what the drinks you hold do to you right now (health, weapon slots)
    apply() {
      const g = this.g, p = g.player, base = 100 + (g.charm === 'choju' ? 50 : 0) + (this.has('iron') ? 150 : 0), max = g.pact ? g.pact.maxHp(base) : g.cu ? Math.max(10, Math.round(base * g.cu.php)) : base; // (the Long Life omamori: +50) // (Blood Pact: Second Heart, Glass Heart)
      if (max > p.maxHp) p.hp += max - p.maxHp;
      p.maxHp = max; p.hp = Math.min(p.hp, p.maxHp);
      if (this.has('third') && p.weapons.length < 3) p.weapons.push(null);
      else if (!this.has('third') && p.weapons.length > 2) { // the third hand goes, and the gun in it
        const lost = p.weapons[2]; p.weapons.length = 2;
        if (p.cur >= 2) { p.cur = 0; g.equipModel(); }
        if (lost) g.toast(`YOU DROPPED THE ${SS.WEAPONS[lost.type].name.toUpperCase()}`);
      }
    }
    // going down takes every drink with it
    lose(quiet) {
      if (this.drink) this.endDrink();
      if (!this.owned.length) return;
      this.owned = []; this.apply(); this.renderHud();
      if (!quiet) { this.g.toast('YOUR DRINKS WORE OFF'); SS.Audio.perkLose(); }
    }
    // solo with Lazarus Fizz: you fall, and three seconds later you are back on your feet (the other drinks are gone)
    selfRevive() {
      const g = this.g, p = g.player;
      if (g.net || !this.has('lazarus')) return false;
      this.selfRevives++;
      this.lose(true);
      p.hp = 0; p.down = true; p.bleed = 99; p.deadT = 0; p.selfRevT = 3.2; g.firing = false; g.adsHeld = false; p.reloadT = 0;
      g.message('LAZARUS FIZZ', 'The tonic is not done with you yet...', true);
      SS.Audio.death(); SS.Audio.perkLose();
      return true;
    }
    standUp() { // the end of a self-revive: back up at full health with a shove that clears room around you
      const g = this.g, p = g.player; p.selfRevT = 0;
      g.revived(); p.hp = p.maxHp;
      for (const z of g.zombies) {
        if (z.state === 'dead') continue;
        const dx = z.pos.x - p.pos.x, dz = z.pos.z - p.pos.z, d = Math.hypot(dx, dz);
        if (d < 5.5) { z.kb.add(new V3(dx / (d || 1), 0, dz / (d || 1)).multiplyScalar(9 * (1 - d / 6))); z.stag = Math.max(z.stag || 0, 1.4); }
      }
      if (g.fx.dirtBurst) g.fx.dirtBurst(new V3(p.pos.x, 0.1, p.pos.z), 40);
      g.shake = Math.max(g.shake, 0.6); SS.Audio.pulse();
    }
    onHurt() { // Phantom Phosphate: below a third of your health, you fade
      const g = this.g, p = g.player;
      if (!this.has('phantom') || this.ghostCd > 0 || p.hp <= 0 || p.hp > p.maxHp / 3) return;
      p.ghostT = 4; this.ghostCd = 30;
      g.message('PHANTOM', 'They cannot see you. Move!', true); SS.Audio.perkGhost();
    }
    reviveTime() { return this.has('lazarus') ? 1.5 : 3; }
    bleedTime() { return this.has('lazarus') ? 45 : 30; }
    regenDelay() { return this.has('blood') ? 2.5 : 5; }
    onKill(head) { if (this.has('blood')) { const p = this.g.player; p.hp = Math.min(p.maxHp, p.hp + (head ? 12 : 6)); } }
    luckyShot() { // every 7th shot with Lucky Seven: free, and three times the damage
      if (!this.has('lucky')) return false;
      this.luckyN = (this.luckyN || 0) + 1;
      if (this.luckyN % 7) return false;
      SS.Audio.perkLucky(); return true;
    }

    // ---- the drink ----
    // first person: a hand with the bottle, drawn with the gun in the viewmodel scene
    buildVM() {
      const vm = this.g.vm; if (!vm) return;
      const G = new THREE.Group(); G.visible = false; G.scale.setScalar(0.9); vm.root.add(G);
      const hand = new THREE.Mesh(SS.Hands.hand(-1, 'grip', this.g.vmArm), vm.handR.material); G.add(hand);
      const B = new THREE.Matrix4().makeBasis(new V3(-1, 0, 0), new V3(0, 0, 1), new V3(0, 1, 0)); // grip axis up the bottle, the wrist toward you
      hand.quaternion.setFromRotationMatrix(B);
      const onBottle = new V3(0, -0.14, 0); // round the lower body, so the neck points at your mouth past the hand
      hand.position.copy(onBottle).sub(new V3(0.03, -0.066, 0).applyQuaternion(hand.quaternion));
      const fore = new THREE.Mesh(vm.foreR.geometry, vm.foreR.material); fore.visible = false; vm.root.add(fore);
      this.vmd = { G, hand, fore, bottle: null };
    }
    setBottle(k) {
      const g = this.g;
      if (this.vmd) { // first person: mouth of the bottle at the group's origin
        if (this.vmd.bottle) this.vmd.G.remove(this.vmd.bottle);
        const b = buildBottle(k); b.scale.setScalar(0.86); b.position.y = -BOT_H * 0.86; this.vmd.G.add(b); this.vmd.bottle = b;
        b.traverse((o) => { if (o.isMesh) o.material = o.material.clone(); }); // the cap flies off and the drink goes down on this one only
      }
      if (this.tpBottle) g.pJ.handR.remove(this.tpBottle);
      const t = this.tpBottle = buildBottle(k); t.rotation.x = PI / 2; t.position.set(0.03, -0.066, -0.11); g.pJ.handR.add(t); // third person: in the right hand
    }
    endDrink() {
      const g = this.g, p = g.player;
      p.drinkT = 0; this.drink = null;
      if (this.vmd) { this.vmd.G.visible = false; this.vmd.fore.visible = false; }
      if (this.tpBottle) { g.pJ.handR.remove(this.tpBottle); this.tpBottle = null; }
      if (g.gunMesh) g.gunMesh.visible = true;
    }
    // how far the gun is lowered out of view (0..1)
    vmLower() { const d = this.drink; if (!d) return 0; return sm(0, 0.3, d.t) * (1 - sm(2.25, 2.7, d.t)); }
    updateDrink(dt) {
      const g = this.g, p = g.player, d = this.drink; if (!d) return;
      if (g.isOut()) { this.endDrink(); return; } // knocked down mid-drink: the bottle is gone
      d.t += dt; p.drinkT = Math.max(0, DRINK - d.t); p.sprint = false;
      const t = d.t, ear = { x: p.pos.x, y: 1.6, z: p.pos.z };
      if (!d.popped && t >= 0.8) { d.popped = true; SS.Audio.capPop(); }
      const gulpAt = [1.18, 1.48, 1.78];
      if (d.gulps < 3 && t >= gulpAt[d.gulps]) { d.gulps++; SS.Audio.gulp(d.gulps); }
      if (!d.applied && t >= APPLY) { d.applied = true; this.give(d.k.id); }
      if (!d.tossed && t >= 2.15) { d.tossed = true; this.toss(d.k); SS.Audio.perkAah(); }
      if (g.gunMesh) g.gunMesh.visible = t > 2.3 || t < 0.25;
      if (this.tpBottle) this.tpBottle.visible = t > 0.25 && t < 2.15;
      if (t >= DRINK) this.endDrink();
      void ear;
    }
    // the empty bottle goes over your shoulder, bounces and breaks
    toss(k) {
      const g = this.g, p = g.player, b = buildBottle(k); b.userData.liquid.visible = false; b.userData.cap.visible = false;
      const right = new V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw)), fwd = new V3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
      b.position.set(p.pos.x, 1.35, p.pos.z).addScaledVector(right, 0.3).addScaledVector(fwd, 0.25); g.scene.add(b);
      this.shards.push({ m: b, v: right.multiplyScalar(2.2).addScaledVector(fwd, 0.6).add(new V3(0, 2.4, 0)), w: new V3(rand(-9, 9), rand(-4, 4), rand(-9, 9)), t: 0, bottle: k });
    }
    // first-person animation of the hand and the bottle
    updateVM() {
      const vmd = this.vmd, d = this.drink, g = this.g; if (!vmd) return;
      const show = !!d && g.fp && d.t > 0.28 && d.t < 2.32;
      vmd.G.visible = show; vmd.fore.visible = show; if (!show) return;
      const t = d.t, G = vmd.G, b = vmd.bottle;
      // up from below the screen, to the mouth, tipped up while you drink, then away over the shoulder
      const up = sm(0.28, 0.72, t), lift = sm(0.85, 1.12, t), away = sm(1.98, 2.3, t);
      const gulp = t > 1.1 && t < 1.95 ? Math.sin((t - 1.1) * PI * 2 / 0.3) * 0.05 : 0;
      G.position.set(lerp(lerp(0.17, 0.1, up), 0.01, lift) + away * 0.3, lerp(lerp(-0.5, 0.0, up), -0.135, lift) - away * 0.45 + gulp * 0.06, lerp(lerp(-0.36, -0.34, up), -0.13, lift) - away * 0.1);
      G.rotation.set(lerp(0.12, 1.8, lift) - away * 1.2 + gulp, lerp(-0.35, 0, lift), lerp(-0.12, 0.05, lift) - away * 1.3);
      // the cap pops off and the drink drains
      const cap = b.userData.cap, ct = t - 0.8;
      if (ct < 0) { cap.visible = true; cap.position.set(0, BOT_H + 0.003, 0); }
      else if (ct < 0.45) { cap.visible = true; cap.position.set(ct * 0.25, BOT_H + 0.003 + ct * 0.5 - ct * ct * 1.6, ct * 0.15); cap.rotation.x = ct * 20; }
      else cap.visible = false;
      b.userData.liquid.scale.y = Math.max(0.04, 1 - sm(1.1, 1.95, t));
      // the forearm runs from the wrist down to an elbow below the screen
      G.updateMatrix(); vmd.hand.updateMatrix();
      const wrist = new V3().setFromMatrixPosition(vmd.hand.matrix).applyMatrix4(G.matrix);
      const elbow = wrist.clone().add(new V3(lerp(0.08, 0.17, lift), lerp(-0.24, -0.2, lift), lerp(0.18, 0.05, lift)));
      g.vmLimb(vmd.fore, wrist, elbow, new THREE.Quaternion().multiplyQuaternions(G.quaternion, vmd.hand.quaternion));
    }
    // third person: the arm brings the bottle to the mouth and the head goes back (for you and for teammates)
    static pose(J, t) {
      const raise = sm(0.25, 0.7, t), tip = sm(0.85, 1.12, t), down = sm(1.98, 2.3, t);
      const k = raise * (1 - down);
      J.shR.rotation.set(lerp(-0.35, -1.15 - tip * 0.55, k), 0, lerp(0.1, 0.42, k));
      J.elR.rotation.x = lerp(-0.2, -2.25 + tip * 0.35, k);
      J.handR.rotation.set(lerp(0, 0.5 + tip * 0.9, k), 0, 0);
      J.shL.rotation.set(-0.35, 0, -0.2); J.elL.rotation.x = -0.3;
      J.head.rotation.x = -tip * (1 - down) * 0.45;
    }
    // teammates drinking: a bottle in their hand while their drink flag is up
    updateRemotes(dt) {
      const g = this.g;
      for (const id in g.remotes) {
        const r = g.remotes[id], on = r.dk > 0 && r.drinkT !== undefined;
        let b = this.remoteBottles[id];
        if (r.dk > 0 && !b) {
          const k = SS.PERKS[r.dk - 1]; if (!k) continue;
          b = this.remoteBottles[id] = buildBottle(k); b.rotation.x = PI / 2; b.position.set(0.03, -0.066, -0.11); r.J.handR.add(b); r.drinkT = 0;
        }
        if (b && !(r.dk > 0)) { r.J.handR.remove(b); delete this.remoteBottles[id]; r.drinkT = undefined; if (r.gun) r.gun.visible = true; continue; }
        if (on) { r.drinkT += dt; b.visible = r.drinkT > 0.25 && r.drinkT < 2.15; if (r.gun) r.gun.visible = r.drinkT > 2.3 || r.drinkT < 0.25; }
      }
    }

    // ---- every frame ----
    update(dt) {
      const g = this.g, p = g.player; this.clock += dt;
      this.ghostCd = Math.max(0, this.ghostCd - dt); p.ghostT = Math.max(0, (p.ghostT || 0) - dt);
      document.body.classList.toggle('phantom', p.ghostT > 0);
      if (p.selfRevT > 0) { p.selfRevT -= dt; if (p.selfRevT <= 0) this.standUp(); }
      this.updateDrink(dt);
      this.updateRemotes(dt);
      // the machines: lights chasing, the sign flickering now and then, a shudder when they sell
      const wasNear = this.near; this.near = null; let nd = 1.75;
      const chase = Math.floor(this.clock * 4);
      for (const m of this.list) {
        m.ph += dt; m.sold = Math.max(0, m.sold - dt); m.shake = Math.max(0, m.shake - dt);
        const fast = m.sold > 0, on = fast ? Math.floor(this.clock * 14) : chase;
        m.bulbs.forEach((b, i) => { const q = (i + on) % 2 ? m.bulbB : m.bulbA; if (b.material !== q) b.material = q; });
        if (m.flick > 0) m.flick -= dt; else if (Math.random() < dt * 0.08) m.flick = rand(0.05, 0.35);
        const lit = m.flick > 0 ? 0.25 + Math.random() * 0.3 : 0.85 + Math.sin(m.ph * 2.3) * 0.12;
        m.nk = (m.nk || 0) + ((m === wasNear ? 1 : 0) - (m.nk || 0)) * Math.min(1, dt * 5); // it brightens when you walk up to it
        m.face.emissiveIntensity = lit * (fast ? 1.5 : 1) * (1 + 0.35 * m.nk); m.halo.material.opacity = 0.3 * lit * (fast ? 1.6 : 1); m.pool.material.opacity = 0.26 * lit * (fast ? 1.5 : 1);
        m.medal.rotation.y += dt * (fast ? 6 : 0.8 + 2.2 * m.nk);
        m.body.position.set(m.shake > 0 ? rand(-1, 1) * 0.015 * m.shake : 0, 0, m.shake > 0 ? rand(-1, 1) * 0.01 * m.shake : 0);
        m.crank.rotation.x = fast ? m.sold * 12 : 0;
        if (m.outT > 0) { m.outT -= dt; if (m.outT <= 0) m.out.visible = false; }
        const d = Math.hypot(p.pos.x - (m.x + m.fx * 0.7), p.pos.z - (m.z + m.fz * 0.7));
        if (!g.isOut() && d < nd) { nd = d; this.near = m; }
      }
      // thrown bottles: fly, bounce once, shatter
      for (const s of this.shards) {
        s.t += dt; s.v.y -= 9.8 * dt; s.m.position.addScaledVector(s.v, dt);
        s.m.rotation.x += s.w.x * dt; s.m.rotation.y += s.w.y * dt; s.m.rotation.z += s.w.z * dt;
        if (s.bottle && s.m.position.y < 0.05) { // it breaks
          s.m.position.y = 0.05; this.smash(s); s.dead = true;
        } else if (!s.bottle && s.m.position.y < 0.008) { s.m.position.y = 0.008; s.v.multiplyScalar(0.3); s.v.y = 0; s.w.multiplyScalar(0); }
        if (!s.bottle && s.t > 6) s.dead = true;
      }
      this.shards = this.shards.filter((s) => { if (s.dead) g.scene.remove(s.m); return !s.dead; });
      if (this.flash && (this.flash.t -= dt) <= 0) this.flash = null;
      this.hudTick();
    }
    smash(s) {
      const g = this.g, pos = s.m.position, M = bmats(s.bottle).glass;
      for (let i = 0; i < 9; i++) {
        const m = new THREE.Mesh(SS.geo('pkShard', () => new THREE.TetrahedronGeometry(0.018, 0)), M); m.position.copy(pos); m.scale.set(rand(0.6, 1.6), rand(0.3, 0.8), rand(0.6, 1.4)); g.scene.add(m);
        const a = rand(0, PI * 2), v = rand(0.5, 2);
        this.shards.push({ m, v: new V3(Math.cos(a) * v, rand(0.6, 1.8), Math.sin(a) * v), w: new V3(rand(-12, 12), rand(-12, 12), rand(-12, 12)), t: 0 });
      }
      SS.Audio.glassBreak({ x: pos.x, y: 0.2, z: pos.z });
    }

    // ---- the HUD: a row of badges above your health ----
    renderHud(fresh) {
      const el = document.getElementById('perkRow'); if (!el) return;
      el.innerHTML = this.owned.map((id) => `<img src="${SS.perkIcon(id)}" alt="" title="${PK[id].name}" data-perk="${id}" class="${id === fresh ? 'new' : ''}">`).join('');
    }
    hudTick() {
      const el = document.getElementById('perkRow'); if (!el) return;
      const ph = el.querySelector('[data-perk="phantom"]'); if (ph) ph.style.opacity = this.ghostCd > 0 && !(this.g.player.ghostT > 0) ? 0.4 : 1;
      const fl = document.getElementById('perkFlash');
      if (fl) { const f = this.flash; fl.style.opacity = f ? (f.t / 0.9 * 0.35).toFixed(3) : 0; if (f) fl.style.background = `radial-gradient(ellipse at center, transparent 35%, ${hexCss(f.col)} 100%)`; }
    }
  }
  SS.Perks = Perks;

  // ======================= sounds =======================
  const EPS = 0.0001;
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(EPS, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(EPS, t + d); };
  Object.assign(SS.Audio, {
    // one note on an old steam calliope: a reedy square through a soft filter, a sine an octave up, a slow wobble
    calliope(f, t, dur, v, out) {
      const c = this.ctx, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.8; lp.connect(out);
      const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.5; vg.gain.value = f * 0.012; vib.connect(vg);
      for (const [type, mul, a] of [['square', 1, 0.5], ['sine', 2, 0.35], ['triangle', 0.5, 0.4]]) {
        const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f * mul; vg.connect(o.frequency);
        env(g, t, 0.02, v * a, dur); o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + 0.05);
      }
      vib.start(t); vib.stop(t + dur + 0.05);
      this.burst(Math.max(0, t - c.currentTime), dur * 0.6, v * 0.08, out, { type: 'bandpass', f0: f * 3, q: 2, atk: 0.01 }); // the hiss of the steam in the pipe
    },
    // every machine has its own short tune: a waltz-time motif made up the same way every time from its number
    perkJingle(i, pos) {
      if (!this.ctx) return; const c = this.ctx, vol = this.farVol(pos, 4, 34), out = this.bus(pos, 0.35), t0 = c.currentTime + 0.25;
      const g = c.createGain(); g.gain.value = vol; g.connect(out);
      const rnd = seeded('tune' + i), scale = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], root = 220 * Math.pow(2, ((i * 5) % 12) / 12), beat = 0.19 - (i % 3) * 0.015;
      let deg = Math.floor(rnd() * 4), t = t0;
      const notes = [];
      for (let n = 0; n < 11; n++) { deg = clamp(deg + Math.round(rnd() * 4 - 2) || 1, 0, scale.length - 1); notes.push([scale[deg], n % 3 === 2 ? 2 : 1]); }
      notes.push([12, 3]);
      for (const [st, len] of notes) { this.calliope(root * 2 * Math.pow(2, st / 12), t, beat * len * 0.92, 0.09, g); t += beat * len; }
      for (let b = 0; b < notes.length; b += 3) { const tb = t0 + b * beat; this.calliope(root / 2, tb, beat * 0.8, 0.07, g); this.calliope(root, tb + beat, beat * 0.5, 0.035, g); this.calliope(root * 1.5, tb + beat * 2, beat * 0.5, 0.035, g); } // oom-pah-pah
      this.tine(root * 4, t, 0.05, g, 1.4);
    },
    perkVend(pos) { // the machine takes your money: coins, a deep clunk inside, a rattle, a bottle dropping into the tray
      if (!this.ctx) return; const v = this.farVol(pos, 4, 30), out = this.bus(pos, 0.25);
      for (let i = 0; i < 4; i++) this.clink(i * 0.05, 0.12 * v, out, rand(3600, 5000), 0.18, [1, 1.47, 2.09]);
      this.thump(0.25, 0.45 * v, out, 90); this.creak(0.3, 0.08 * v, out);
      for (let i = 0; i < 6; i++) this.clack(0.35 + i * 0.045, 0.1 * v, out, rand(900, 1500));
      this.thump(0.72, 0.3 * v, out, 160); this.clink(0.72, 0.22 * v, out, 2100, 0.25, [1, 2.4, 4.1]); // glass on the tray
    },
    capPop() { // the cap comes off and the drink fizzes
      if (!this.ctx) return; const out = this.bus(0, 0.08), c = this.ctx;
      this.burst(0, 0.03, 0.35, out, { type: 'bandpass', f0: 1800, q: 2.5, atk: 0.001 });
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(1400, t + 0.04); env(g, t, 0.002, 0.18, 0.07); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.1);
      this.clink(0.25, 0.06, out, 4800, 0.12, [1, 2.7]);
      this.burst(0.02, 0.9, 0.05, out, { type: 'highpass', f0: 5000, q: 0.5, atk: 0.01 }); // fizz
      for (let i = 0; i < 10; i++) this.bubble(rand(2000, 4200), rand(0.05, 0.8), 0.02, out);
    },
    gulp(n = 1) { // a swallow: a throat closing on a mouthful
      if (!this.ctx) return; const out = this.bus(0, 0.04), c = this.ctx, t = c.currentTime;
      this.burst(0, 0.11, 0.22, out, { color: 'pink', type: 'bandpass', f0: 420, f1: 190, q: 3.5, atk: 0.008 });
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(240 - n * 12, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.09); env(g, t, 0.006, 0.22, 0.12); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.15);
      this.bubble(rand(700, 1000), 0.06, 0.05, out);
    },
    perkAah() { // done: a breath out, and the glass flying off
      if (!this.ctx) return; const out = this.bus(0, 0.1);
      this.vox(0, 0.55, 0.06, out, { f0: 150, f1: 120, form: [[730, 1090, 2440], [600, 1000, 2400]], bw: [90, 120, 160], breath: 0.75, rough: 0.1, atk: 0.04, rel: 0.3, bright: 3000 });
      this.whoosh(0.1, 0.25, 0.08, out, 700, 2200, 1);
    },
    perkGain(i) { // the drink takes hold: a rising shimmer in the perk's key, a deep swell
      if (!this.ctx) return; const out = this.bus(0, 0.45), t = this.ctx.currentTime, root = 220 * Math.pow(2, ((i * 5) % 12) / 12);
      [1, 1.25, 1.5, 2].forEach((m, k) => this.tine(root * 2 * m, t + k * 0.06, 0.05, out, 1.4));
      this.whoosh(0, 0.9, 0.1, out, 300, 2600, 0.9); this.sub(0, 90, 45, 0.8, 0.3, out); this.heartbeat(0.25, 0.1);
    },
    perkLose() { // the drinks wear off: a falling, sour chord
      if (!this.ctx) return; const out = this.bus(0, 0.5), t = this.ctx.currentTime;
      [523, 494, 415, 330].forEach((f, k) => this.tine(f, t + k * 0.12, 0.05, out, 1.1));
      this.sub(0.1, 80, 40, 1.2, 0.25, out);
    },
    perkGhost() { // Phantom Phosphate: the world goes muffled and something breathes out
      if (!this.ctx) return; const out = this.bus(0, 0.8);
      this.whoosh(0, 1.2, 0.12, out, 2400, 300, 1.5); this.vox(0.1, 1.4, 0.04, out, { f0: 220, f1: 160, form: [[400, 800, 2600]], breath: 0.9, atk: 0.3, rel: 0.6 });
    },
    perkLucky() { // a free shot: a bright little bell
      if (!this.ctx) return; const out = this.bus(0, 0.2), t = this.ctx.currentTime;
      this.tine(1568, t, 0.05, out, 0.7); this.tine(2093, t + 0.05, 0.04, out, 0.7);
    },
    glassBreak(pos) {
      if (!this.ctx) return; const v = this.farVol(pos, 3, 22), out = this.bus(pos, 0.2);
      this.burst(0, 0.04, 0.25 * v, out, { type: 'highpass', f0: 3000, q: 0.6, atk: 0.0005 });
      for (let i = 0; i < 8; i++) this.clink(rand(0, 0.25), rand(0.05, 0.14) * v, out, rand(2800, 6500), rand(0.06, 0.2), [1, 2.32, 4.25]);
    },
  });
})(window.SS);
