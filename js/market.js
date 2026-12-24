// DEAD HOURS — more things to spend your money on.
//  · In a match: THE NIGHT PEDDLER. After every wave a tall masked merchant rolls his lantern cart to a new spot on the
//    map and lays three of his six wares out on the counter, paid for with points: a Hired Gun that shoots from the
//    dark behind you, a coin that Bribes one of the Dead into fighting for you, a Blood Bond that pays back more two
//    waves later, a Bounty on one of them, a Will-o'-Wisp that leads you to the Mystery Box, and a Love Letter from
//    someone who watches over you a little too closely.
//  · In the menu (Shop, for coins): OMAMORI charms (each blesses one match) and SPRAY TAGS you paint on the walls (T).
// js/game.js calls in here from its update, prompt, interact, net, wave and hurt code; js/main.js draws the Shop pages.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, S = 2, rand = SS.rand;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const r2 = (v) => Math.round(v * 100) / 100, arr = (v) => [r2(v.x), r2(v.y), r2(v.z)], vec = (a) => new V3(a[0], a[1], a[2]);
  const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const UP = new V3(0, 1, 0);

  // =========================== omamori (menu, coins) ===========================
  SS.CHARMS = [
    { id: 'kinun', kanji: '金運', name: 'Fortune', read: "Kin'un", col: '#c9a227', ink: '#4a1206', price: 150, desc: '+25% points for the whole match.' },
    { id: 'yaku', kanji: '厄除', name: 'Warding', read: 'Yakuyoke', col: '#efe9da', ink: '#9a1212', price: 200, desc: 'The first hit you take in every wave does nothing.' },
    { id: 'choju', kanji: '長寿', name: 'Long Life', read: 'Chōju', col: '#2f7a46', ink: '#f6eed2', price: 200, desc: '+50 max health for the whole match.' },
    { id: 'gaku', kanji: '学業', name: 'Study', read: 'Gakugyō', col: '#27478e', ink: '#f6eed2', price: 120, desc: '+50% XP for the whole match.' },
    { id: 'kotsu', kanji: '交通安全', name: 'Safe Travels', read: 'Kōtsū Anzen', col: '#e2b21c', ink: '#1c1c1c', price: 120, desc: 'Move 10% faster, and sprinting tires you a fifth less.' },
    { id: 'hissho', kanji: '必勝', name: 'Certain Victory', read: 'Hisshō', col: '#a8141e', ink: '#f7d97a', price: 150, desc: 'Your first Mystery Box spin of the match is free.' },
  ];

  // =========================== spray tags (menu, coins; T in a match) ===========================
  // 256×256, transparent: drawn like spray paint, with a soft overspray halo, speckles and drips
  const paint = (c, col, blur) => { c.shadowColor = col; c.shadowBlur = blur; };
  const line = (c, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const drip = (c, x, y, len, w, col) => { // paint running down the wall
    c.save(); c.shadowBlur = 0; c.fillStyle = col; c.beginPath(); c.moveTo(x - w * 0.5, y);
    c.quadraticCurveTo(x - w * 0.22, y + len * 0.6, x - w * 0.3, y + len); c.arc(x, y + len, w * 0.3 + 0.6, PI, 0, true);
    c.quadraticCurveTo(x + w * 0.22, y + len * 0.6, x + w * 0.5, y); c.closePath(); c.fill(); c.restore();
  };
  const speckle = (c, x, y, r, n, col) => { c.save(); c.shadowBlur = 0; c.fillStyle = col; for (let i = 0; i < n; i++) { const a = rand(0, PI * 2), d = r * Math.sqrt(rand(0.55, 1.15)); c.globalAlpha = rand(0.25, 0.8); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rand(0.6, 2), 0, PI * 2); c.fill(); } c.restore(); };
  const heart = (c, x, y, s) => {
    c.beginPath(); c.moveTo(x, y + s * 0.28);
    c.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
    c.bezierCurveTo(x - s * 0.5, y + s * 0.58, x - s * 0.12, y + s * 0.78, x, y + s);
    c.bezierCurveTo(x + s * 0.12, y + s * 0.78, x + s * 0.5, y + s * 0.58, x + s * 0.5, y + s * 0.3);
    c.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.28); c.closePath(); c.fill();
  };
  const catHead = (c, x, y, k) => {
    c.beginPath(); c.ellipse(x, y, 80 * k, 68 * k, 0, 0, PI * 2); c.fill();
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 74 * k, y - 18 * k); c.lineTo(x + s * 64 * k, y - 100 * k); c.lineTo(x + s * 14 * k, y - 60 * k); c.closePath(); c.fill(); }
  };
  const blossom = (c, x, y, r, a) => { // a sakura flower: five notched petals and a dark heart
    c.save(); c.shadowBlur = 0;
    for (let k = 0; k < 5; k++) {
      const q = a + (k * PI * 2) / 5; c.save(); c.translate(x + Math.cos(q) * r * 0.48, y + Math.sin(q) * r * 0.48); c.rotate(q);
      c.fillStyle = '#ffb3cc'; c.beginPath(); c.ellipse(0, 0, r * 0.52, r * 0.36, 0, 0, PI * 2); c.fill();
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(r * 0.56, 0); c.lineTo(r * 0.3, -r * 0.1); c.lineTo(r * 0.3, r * 0.1); c.closePath(); c.fill(); c.restore();
    }
    c.fillStyle = '#d84a7a'; c.beginPath(); c.arc(x, y, r * 0.2, 0, PI * 2); c.fill(); c.restore();
  };
  SS.SPRAYS = [
    { id: 'alive', name: 'Still Alive', price: 150, draw(c) {
      c.save(); c.translate(128, 118); c.rotate(-0.07); paint(c, 'rgba(241,238,228,.7)', 7);
      c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = '#f1eee4';
      for (const gx of [-84, 10]) { for (let i = 0; i < 4; i++) line(c, gx + i * 15, -76 + rand(-3, 3), gx + i * 15 + rand(-3, 3), -16 + rand(-3, 3)); line(c, gx - 10, -26, gx + 58, -68); }
      c.font = '900 46px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f1eee4';
      c.fillText('STILL', 0, 30); c.fillText('ALIVE', 0, 78); c.restore();
      for (const [x, l] of [[84, 22], [122, 36], [170, 18]]) drip(c, x, 214, l, 7, '#ece8dc');
      speckle(c, 128, 128, 108, 50, '#f1eee4');
    } },
    { id: 'shi', name: '死 · Death', price: 200, draw(c) {
      paint(c, 'rgba(196,22,28,.8)', 12); c.fillStyle = '#c4161c'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 200px "Yu Mincho", "Hiragino Mincho ProN", "MS Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif';
      c.fillText('死', 128, 120);
      for (const [x, l] of [[70, 30], [104, 48], [150, 24], [186, 40]]) drip(c, x, 198, l, 9, '#a8121a');
      speckle(c, 128, 120, 112, 70, '#c4161c');
    } },
    { id: 'senpai', name: 'Senpai ♥', price: 300, draw(c) {
      paint(c, 'rgba(255,79,154,.8)', 12); c.fillStyle = '#ff4f9a'; heart(c, 128, 16, 164);
      c.save(); c.translate(132, 104); c.rotate(-0.76); c.shadowBlur = 0; // the knife, buried in it from the top right
      c.fillStyle = '#d9dde2'; c.beginPath(); c.moveTo(0, 0); c.lineTo(80, -9); c.lineTo(80, 8); c.closePath(); c.fill();
      c.fillStyle = '#9aa2ac'; c.fillRect(80, -13, 6, 26); c.fillStyle = '#3a2416'; c.fillRect(86, -8, 46, 16);
      c.fillStyle = '#5a3a22'; for (let i = 0; i < 3; i++) c.fillRect(94 + i * 12, -8, 3, 16); c.restore();
      for (const [x, y, l] of [[126, 116, 30], [140, 124, 18], [128, 176, 40], [100, 150, 22]]) drip(c, x, y, l, 7, '#b0101e');
      c.shadowBlur = 0; c.font = 'italic 900 34px "Brush Script MT", "Segoe Script", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#ff6fae'; c.fillText('Senpai ♥', 128, 228);
    } },
    { id: 'neko', name: 'Neko', price: 200, draw(c) {
      paint(c, 'rgba(255,255,255,.6)', 6); c.fillStyle = '#f4f4f4'; catHead(c, 128, 142, 1.07);
      c.shadowBlur = 0; c.fillStyle = '#121014'; catHead(c, 128, 142, 1);
      for (const s of [-1, 1]) {
        c.fillStyle = '#d8f03a'; c.beginPath(); c.ellipse(128 + s * 30, 134, 18, 22, s * 0.15, 0, PI * 2); c.fill();
        c.fillStyle = '#121014'; c.beginPath(); c.ellipse(128 + s * 30, 134, 4.5, 18, 0, 0, PI * 2); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(128 + s * 30 + 6, 125, 4, 0, PI * 2); c.fill();
      }
      c.fillStyle = '#ff8fb0'; c.beginPath(); c.moveTo(120, 160); c.lineTo(136, 160); c.lineTo(128, 169); c.closePath(); c.fill();
      c.strokeStyle = '#ff8fb0'; c.lineWidth = 3; c.beginPath(); c.arc(121, 170, 7, 0.15, PI - 0.15); c.stroke(); c.beginPath(); c.arc(135, 170, 7, 0.15, PI - 0.15); c.stroke();
      c.strokeStyle = '#f4f4f4'; c.lineWidth = 2.5; for (const s of [-1, 1]) for (const k of [-1, 0, 1]) line(c, 128 + s * 46, 164 + k * 7, 128 + s * 100, 156 + k * 15);
      c.font = '900 30px "Yu Gothic", "Meiryo", "Hiragino Sans", sans-serif'; c.fillStyle = '#ff8fb0'; c.textAlign = 'center'; c.fillText('にゃ', 212, 44);
    } },
    { id: 'xeyes', name: 'Bitten', price: 150, draw(c) {
      paint(c, 'rgba(255,210,31,.8)', 12); c.fillStyle = '#ffd21f'; c.beginPath(); c.arc(128, 118, 86, 0, PI * 2); c.fill();
      c.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of [[198, 58, 18], [214, 84, 16], [216, 110, 13]]) { c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); } c.globalCompositeOperation = 'source-over';
      c.shadowBlur = 0; c.strokeStyle = '#1a1408'; c.lineWidth = 11; c.lineCap = 'round';
      for (const s of [-1, 1]) { const ex = 128 + s * 32, ey = 94; line(c, ex - 15, ey - 15, ex + 15, ey + 15); line(c, ex + 15, ey - 15, ex - 15, ey + 15); }
      c.lineWidth = 8; c.beginPath(); c.moveTo(78, 146); c.quadraticCurveTo(108, 178, 132, 150); c.quadraticCurveTo(156, 124, 182, 154); c.stroke();
      c.lineWidth = 4; const q = (a, b, cc, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * cc;
      for (const t of [0.3, 0.62]) { const x = q(78, 108, 132, t), y = q(146, 178, 150, t); line(c, x, y - 9, x, y + 9); }
      for (const t of [0.36, 0.7]) { const x = q(132, 156, 182, t), y = q(150, 124, 154, t); line(c, x, y - 9, x, y + 9); }
      for (const [x, l] of [[92, 34], [128, 56], [164, 26]]) drip(c, x, 196, l, 10, '#7ad21f');
    } },
    { id: 'oni', name: 'Oni', price: 250, draw(c) {
      paint(c, 'rgba(241,230,200,.6)', 6); c.fillStyle = '#f1e6c8';
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 36, 74); c.quadraticCurveTo(128 + s * 74, 44, 128 + s * 66, 6); c.quadraticCurveTo(128 + s * 52, 46, 128 + s * 16, 70); c.closePath(); c.fill(); }
      paint(c, 'rgba(208,28,28,.8)', 12); c.fillStyle = '#d01c1c'; c.beginPath(); c.ellipse(128, 144, 84, 92, 0, 0, PI * 2); c.fill();
      c.shadowBlur = 0; c.fillStyle = '#1a0a0a';
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 10, 108); c.lineTo(128 + s * 74, 84); c.lineTo(128 + s * 70, 102); c.lineTo(128 + s * 14, 122); c.closePath(); c.fill(); }
      for (const s of [-1, 1]) { c.fillStyle = '#ffd23a'; c.beginPath(); c.ellipse(128 + s * 38, 130, 20, 13, s * -0.2, 0, PI * 2); c.fill(); c.fillStyle = '#1a0a0a'; c.beginPath(); c.arc(128 + s * 35, 131, 6, 0, PI * 2); c.fill(); }
      c.fillStyle = '#8e0e0e'; c.beginPath(); c.ellipse(128, 166, 22, 13, 0, 0, PI * 2); c.fill();
      c.fillStyle = '#1a0a0a'; c.beginPath(); c.moveTo(70, 190); c.quadraticCurveTo(128, 236, 186, 190); c.quadraticCurveTo(128, 204, 70, 190); c.fill();
      c.fillStyle = '#f6f0e0'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 40, 214); c.lineTo(128 + s * 28, 214); c.lineTo(128 + s * 33, 190); c.closePath(); c.fill(); }
    } },
    { id: 'sakura', name: 'Skull & Sakura', price: 250, draw(c) {
      paint(c, 'rgba(244,241,234,.6)', 8); c.fillStyle = '#f4f1ea';
      c.beginPath(); c.arc(128, 112, 70, 0, PI * 2); c.fill();
      c.beginPath(); c.moveTo(96, 150); c.lineTo(160, 150); c.quadraticCurveTo(166, 196, 150, 200); c.lineTo(106, 200); c.quadraticCurveTo(90, 196, 96, 150); c.fill();
      c.shadowBlur = 0; c.fillStyle = '#16120f';
      for (const s of [-1, 1]) { c.beginPath(); c.ellipse(128 + s * 28, 118, 20, 23, s * 0.2, 0, PI * 2); c.fill(); }
      c.beginPath(); c.moveTo(128, 140); c.lineTo(119, 158); c.lineTo(137, 158); c.closePath(); c.fill();
      c.lineWidth = 4; c.strokeStyle = '#16120f'; for (let i = 0; i < 5; i++) line(c, 104 + i * 12, 168, 104 + i * 12, 194); line(c, 98, 181, 158, 181);
      for (const [x, y, r, a] of [[48, 58, 28, 0.2], [210, 72, 22, 1.1], [204, 192, 28, 0.6], [52, 198, 20, 1.4], [152, 28, 15, 0.9]]) blossom(c, x, y, r, a);
      c.fillStyle = '#ffb3cc'; for (let i = 0; i < 8; i++) { c.save(); c.translate(rand(20, 236), rand(20, 236)); c.rotate(rand(0, PI)); c.beginPath(); c.ellipse(0, 0, rand(5, 8), rand(3, 4.5), 0, 0, PI * 2); c.fill(); c.restore(); }
    } },
    { id: 'clock', name: 'Dead Hours', price: 350, draw(c) {
      const red = '#d3181f'; paint(c, 'rgba(211,24,31,.8)', 12); c.strokeStyle = red; c.fillStyle = red; c.lineCap = 'round';
      c.lineWidth = 12; c.beginPath(); c.arc(128, 104, 74, 0, PI * 2); c.stroke();
      c.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = (i * PI) / 6, r0 = i % 3 ? 58 : 48; line(c, 128 + Math.sin(a) * r0, 104 - Math.cos(a) * r0, 128 + Math.sin(a) * 64, 104 - Math.cos(a) * 64); }
      c.lineWidth = 9; line(c, 128, 104, 128, 52); line(c, 128, 104, 170, 104);
      c.beginPath(); c.arc(128, 104, 7, 0, PI * 2); c.fill();
      c.font = '900 40px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DEAD HOURS', 128, 210);
      for (const [x, l] of [[56, 16], [100, 28], [180, 22]]) drip(c, x, 222, l, 6, red);
    } },
  ];
  const SPRAY = {}; SS.SPRAYS.forEach((s) => { SPRAY[s.id] = s; });
  const sprayCanvas = {}, sprayThumbs = {}, sprayTexs = {};
  const sprayCv = (id) => sprayCanvas[id] || (sprayCanvas[id] = SS.canvas(256, 256, (c) => { c.save(); SPRAY[id].draw(c); c.restore(); }));

  const Market = SS.Market = {
    sprayThumb(id) { return sprayThumbs[id] || (sprayThumbs[id] = sprayCv(id).toDataURL()); },
    sprayTex(id) {
      if (!SPRAY[id]) return null;
      if (!sprayTexs[id]) { const t = new THREE.CanvasTexture(sprayCv(id)); t.anisotropy = 4; sprayTexs[id] = t; }
      return sprayTexs[id];
    },
    // the charm you carry is used up as the match begins (null: none)
    takeCharm() {
      const s = SS.Save.data, id = s.charm;
      if (!id || id === 'none' || !s.charms || !(s.charms[id] > 0) || !SS.CHARMS.some((k) => k.id === id)) return null;
      s.charms[id]--; if (s.charms[id] <= 0) { delete s.charms[id]; s.charm = 'none'; }
      SS.Save.save(); return id;
    },
    charm(id) { return SS.CHARMS.find((k) => k.id === id) || null; },
    // the Shop's Charms and Sprays pages
    renderShop(body, s, head, view, refresh, toast) {
      s.charms = s.charms || {}; s.owned.sprays = s.owned.sprays || []; s.equip.spray = s.equip.spray || 'none';
      let html = head;
      const nope = (el) => { SS.Audio.deny(); el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); };
      if (view === 'charms') {
        html += `<p class="tip">Omamori from the shrine: each one blesses <b>one match</b>. Pick one to carry: it is used up when your next match begins. You can stock up on as many as you like.</p><div class="grid wide">`;
        html += SS.CHARMS.map((k) => {
          const n = s.charms[k.id] || 0, on = s.charm === k.id && n > 0;
          return `<div class="item charm ${on ? 'eq' : ''} ${n ? 'own' : ''}" data-charm="${k.id}">
            <div class="omamori${k.kanji.length > 2 ? ' four' : ''}" style="--c:${k.col};--k:${k.ink}"><b>${k.kanji}</b></div>
            <div class="nm">${k.name}</div><div class="rd">${k.read}</div><div class="ds">${k.desc}</div>
            <div class="pr" data-st="buy">${k.price} ¢ · buy one</div>
            ${n ? `<button class="btn carry ${on ? 'go' : ''}" data-carry="${k.id}">${on ? '✓ Carrying' : 'Carry'} · ×${n}</button>` : ''}</div>`;
        }).join('') + '</div>';
      } else {
        const eq = s.equip.spray;
        html += `<p class="tip">Spray tags: press <kbd>T</kbd> in a match (🎨 on a phone) to paint the one you wear on the wall or floor in front of you. Your team sees it too.</p><div class="grid">`;
        html += `<div class="item spray own ${eq === 'none' ? 'eq' : ''}" data-spray="none"><div class="emoji">∅</div><div class="nm">None</div><div class="pr" data-st="${eq === 'none' ? 'eq' : 'own'}">${eq === 'none' ? 'Equipped' : 'Owned'}</div></div>`;
        html += SS.SPRAYS.map((k) => {
          const own = s.owned.sprays.includes(k.id), on = eq === k.id;
          return `<div class="item spray ${on ? 'eq' : ''} ${own ? 'own' : ''}" data-spray="${k.id}"><img class="sp" src="${Market.sprayThumb(k.id)}" alt=""><div class="nm">${k.name}</div><div class="pr" data-st="${on ? 'eq' : own ? 'own' : 'buy'}">${on ? 'Equipped' : own ? 'Owned' : k.price + ' ¢'}</div></div>`;
        }).join('') + '</div>';
      }
      body.innerHTML = html;
      body.querySelectorAll('[data-charm]').forEach((el) => el.addEventListener('click', (e) => {
        if (e.target.closest('[data-carry]')) return;
        SS.Audio.init(); const k = Market.charm(el.dataset.charm);
        if (s.coins < k.price) { nope(el); return; }
        s.coins -= k.price; s.charms[k.id] = (s.charms[k.id] || 0) + 1;
        if (!s.charm || s.charm === 'none' || !(s.charms[s.charm] > 0)) s.charm = k.id;
        SS.Save.save(); SS.Audio.coin(); refresh();
        toast(`${k.kanji} ${k.name} omamori bought${s.charm === k.id ? ' — you carry it into your next match' : ''}.`);
      }));
      body.querySelectorAll('[data-carry]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation(); SS.Audio.uiClick(); s.charm = s.charm === b.dataset.carry ? 'none' : b.dataset.carry; SS.Save.save(); refresh();
      }));
      body.querySelectorAll('[data-spray]').forEach((el) => el.addEventListener('click', () => {
        SS.Audio.init(); const id = el.dataset.spray, k = SPRAY[id];
        if (k && !s.owned.sprays.includes(id)) {
          if (s.coins < k.price) { nope(el); return; }
          s.coins -= k.price; s.owned.sprays.push(id); SS.Audio.coin(); toast(`${k.name} is yours. Press T in a match to spray it.`);
        } else SS.Audio.uiClick();
        s.equip.spray = id; SS.Save.save(); refresh();
      }));
    },
  };

  // =========================== the Night Peddler (in a match, points) ===========================
  const WARES = {
    gun: { name: 'Hired Gun', icon: '⌖', cost: 2000, desc: () => 'for 25 s a gun for hire shoots them from the dark behind you',
      buy(M) { M.gunT = 25; M.say('HIRED GUN', 'Somebody is standing behind you now. Do not turn around.'); M.hostDo('gun'); } },
    bribe: { name: 'Bribe the Dead', icon: '¤', cost: 1500, desc: () => 'a coin for one of them: it fights on your side for 40 s',
      buy(M) { M.say('BRIBE THE DEAD', 'Everyone has a price. The next one to come close takes the coin.'); M.hostDo('bribe'); } },
    bond: { name: 'Blood Bond', icon: '✍', cost: 1000, desc: (g) => `he pays you 1800 when wave ${g.wave + 2} begins, unless you go down first`,
      buy(M) { const due = M.g.wave + 2; M.bonds.push({ due, pay: 1800 }); M.say('BLOOD BOND', `Signed in blood: 1800 points when wave ${due} begins, if you are still on your feet.`); } },
    bounty: { name: 'Bounty', icon: '☠', cost: 750, desc: () => 'he hangs a red lantern on one of them: kill it within 60 s for 2500',
      buy(M) { M.g.toast('"I will mark one of them for you. Watch for the red lantern."'); M.hostDo('bounty'); } },
    wisp: { name: "Will-o'-Wisp", icon: '✧', cost: 250, desc: () => 'a ghost light leads you to the Mystery Box',
      can(M) { if (M.wisp && !M.wisp.end) { SS.Audio.deny(); M.g.toast('You already have a wisp to follow'); return false; } return true; },
      buy(M) { M.startWisp(); } },
    love: { name: 'Love Letter', icon: '♥', cost: 1200, desc: () => '"Nobody touches you, senpai." For 60 s whatever hits you is cut down',
      buy(M) { M.loveT = 60; M.say('A LOVE LETTER', '"I am always watching you, senpai. Nobody touches you. Nobody."'); SS.Audio.whisper(0.6, 0); } },
  };
  SS.WARES = WARES;
  // don't park on the level crossing
  const AVOID = { tasogare: (x, z) => Math.abs(z - 37) < 4.5 };

  // ---- textures ----
  const TX = {};
  const glowTex = () => TX.glow || (TX.glow = SS.tex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }));
  const beamTex = () => TX.beam || (TX.beam = SS.tex(32, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.75, 'rgba(0,0,0,.6)'); v.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = v; c.fillRect(0, 0, w, h); }));
  const norenTex = () => TX.noren || (TX.noren = SS.tex(256, 64, (c, w, h) => {
    c.fillStyle = '#1b2240'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < w; x += 64) c.fillRect(x + 62, 0, 2, h); // split into panels
    c.fillStyle = '#efe6d2'; c.font = '900 40px "Yu Mincho", "MS Mincho", "Noto Serif JP", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('萬 屋', w / 2, h / 2 + 2);
    c.strokeStyle = '#efe6d2'; c.lineWidth = 3; for (const x of [34, w - 34]) { c.beginPath(); c.arc(x, h / 2, 14, 0, PI * 2); c.stroke(); c.beginPath(); c.arc(x, h / 2, 5, 0, PI * 2); c.stroke(); }
  }));
  const maskTex = () => TX.mask || (TX.mask = SS.tex(128, 128, (c, w, h) => { // a white mask: shut, smiling eyes, rouged cheeks and a thin red grin far too wide
    c.fillStyle = '#f4efe6'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#141014'; c.lineWidth = 6; c.lineCap = 'round';
    for (const s of [-1, 1]) { c.beginPath(); c.arc(64 + s * 24, 58, 12, PI * 1.12, PI * 1.88); c.stroke(); }
    c.fillStyle = 'rgba(220,40,60,.35)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(64 + s * 34, 74, 11, 7, 0, 0, PI * 2); c.fill(); }
    c.strokeStyle = '#b0101c'; c.lineWidth = 5; c.beginPath(); c.moveTo(30, 84); c.quadraticCurveTo(64, 112, 98, 84); c.stroke();
    c.strokeStyle = '#141014'; c.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const x = 40 + i * 8, y = 84 + Math.sin((i / 6) * PI) * 12; line(c, x, y - 3, x, y + 3); }
    c.fillStyle = '#b0101c'; c.beginPath(); c.moveTo(64, 20); c.lineTo(60, 34); c.lineTo(64, 40); c.lineTo(68, 34); c.closePath(); c.fill(); // a mark on the brow
  }));
  const posterTex = () => TX.poster || (TX.poster = SS.tex(128, 128, (c, w, h) => {
    c.fillStyle = '#d9c9a0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5a4020'; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#1a1410'; c.font = '900 26px "Yu Mincho", "MS Mincho", serif'; c.textAlign = 'center'; c.fillText('懸賞', w / 2, 32);
    c.beginPath(); c.arc(w / 2, 62, 19, 0, PI * 2); c.fill(); c.fillRect(w / 2 - 11, 72, 22, 13); // a skull
    c.fillStyle = '#d9c9a0'; for (const s of [-1, 1]) { c.beginPath(); c.arc(w / 2 + s * 7, 60, 5.5, 0, PI * 2); c.fill(); }
    c.fillStyle = '#b0101c'; c.font = '900 30px Impact, "Arial Black", sans-serif'; c.fillText('2500', w / 2, 114);
  }));
  const bondTex = () => TX.bond || (TX.bond = SS.tex(128, 128, (c, w, h) => {
    c.fillStyle = '#efe4c8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a2016'; c.lineWidth = 2;
    for (let x = 18; x < w - 30; x += 13) { c.beginPath(); c.moveTo(x, 10); for (let y = 14; y < h - 12; y += 6) c.lineTo(x + rand(-2, 2), y); c.stroke(); } // lines of brushed writing
    c.fillStyle = 'rgba(176,16,28,.85)'; c.beginPath(); c.ellipse(w - 22, h - 26, 11, 14, 0.3, 0, PI * 2); c.fill(); // a thumbprint in blood
    c.strokeStyle = 'rgba(120,8,16,.8)'; c.lineWidth = 1; for (let k = 3; k < 12; k += 3) { c.beginPath(); c.ellipse(w - 22, h - 26, k * 0.8, k, 0.3, 0, PI * 2); c.stroke(); }
  }));
  const envTex = () => TX.env || (TX.env = SS.tex(128, 128, (c, w, h) => {
    c.fillStyle = '#f7c0d6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d88aa8'; c.lineWidth = 3; c.beginPath(); c.moveTo(2, 2); c.lineTo(w / 2, h * 0.58); c.lineTo(w - 2, 2); c.stroke();
    c.fillStyle = '#c8102e'; heart(c, w / 2, h * 0.44, 34);
  }));
  const tagTex = (k) => TX['tag' + k] || (TX['tag' + k] = SS.tex(128, 64, (c, w, h) => {
    const W = WARES[k]; c.fillStyle = '#ecdcb6'; c.beginPath(); c.moveTo(14, 8); c.lineTo(w - 6, 8); c.lineTo(w - 6, h - 8); c.lineTo(14, h - 8); c.lineTo(4, h / 2); c.closePath(); c.fill();
    c.strokeStyle = '#6a4a22'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#2a1408'; c.beginPath(); c.arc(16, h / 2, 4, 0, PI * 2); c.fill();
    c.fillStyle = '#3a1a0a'; c.font = '900 30px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(W.cost), w / 2 + 10, h / 2 + 1);
  }));
  const girlTex = () => TX.girl || (TX.girl = SS.tex(128, 256, (c, w, h) => { // her: long hair, a sailor uniform, the knife up
    const ink = 'rgba(14,0,6,0.94)'; c.fillStyle = ink; c.strokeStyle = ink; c.shadowColor = 'rgba(255,30,70,.8)'; c.shadowBlur = 8;
    c.beginPath(); c.moveTo(38, 46); c.quadraticCurveTo(26, 118, 36, 150); c.lineTo(92, 150); c.quadraticCurveTo(102, 118, 90, 46); c.fill(); // hair down her back
    c.beginPath(); c.ellipse(64, 44, 23, 26, 0, 0, PI * 2); c.fill();
    c.beginPath(); c.moveTo(46, 72); c.lineTo(82, 72); c.lineTo(88, 136); c.lineTo(40, 136); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(40, 132); c.lineTo(88, 132); c.lineTo(104, 178); c.lineTo(24, 178); c.closePath(); c.fill(); // the pleated skirt
    c.fillRect(45, 176, 12, 66); c.fillRect(71, 176, 12, 66); c.fillRect(42, 238, 18, 8); c.fillRect(68, 238, 18, 8);
    c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(48, 80); c.lineTo(26, 62); c.lineTo(28, 34); c.stroke(); // the arm, raised
    c.beginPath(); c.moveTo(82, 80); c.lineTo(92, 112); c.lineTo(90, 134); c.stroke();
    c.shadowBlur = 0; c.fillStyle = '#e6e8ee'; c.beginPath(); c.moveTo(24, 34); c.lineTo(32, 34); c.lineTo(29, 2); c.closePath(); c.fill(); // the blade
    c.fillStyle = '#ff2040'; c.shadowColor = '#ff0030'; c.shadowBlur = 6; c.fillRect(53, 42, 6, 2); c.fillRect(69, 42, 6, 2); // her eyes
  }));

  // ---- the cart and the man ----
  let MAT = null;
  const mats = () => {
    if (MAT) return MAT;
    MAT = {
      wood: SS.std(0x4a3220, null, 0.85), dark: SS.std(0x24180f, null, 0.8), cloth: SS.std(0x5c1018, null, 0.95), robe: SS.std(0x0b090b, null, 0.95, { plain: true }),
      metal: SS.std(0x6a6a70, null, 0.4, { metalness: 0.7 }), gold: SS.std(0xe8b83c, null, 0.25, { plain: true, metalness: 0.9, emissive: 0x3a2400 }),
      skin: SS.std(0xd8d2c6, null, 0.6, { plain: true }), lantern: SS.std(0xffc070, null, 0.6, { emissive: 0xff7a1a, emissiveIntensity: 1.2 }),
      red: SS.std(0xd0141c, null, 0.6, { emissive: 0xa00808, emissiveIntensity: 1.1 }), brass: SS.std(0xc8a050, null, 0.35, { plain: true, metalness: 0.8 }),
      glass: SS.std(0xbfe8ff, null, 0.1, { transparent: true, opacity: 0.3, depthWrite: false }), pink: SS.std(0xf4a6c4, null, 0.7, { plain: true }),
      blade: SS.std(0xd8dce2, null, 0.25, { plain: true, metalness: 0.8 }), paper: SS.std(0xefe6cf, null, 0.9, { plain: true }),
    };
    return MAT;
  };
  const add = (m, p, x = 0, y = 0, z = 0, shadow = true) => { m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; p.add(m); return m; };
  const box = (p, w, h, d, mat, x, y, z) => add(new THREE.Mesh(SS.geo(`pdBox${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat), p, x, y, z);
  const cyl = (p, rt, rb, h, mat, x, y, z, seg = 12) => add(new THREE.Mesh(SS.geo(`pdCyl${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat), p, x, y, z);
  const ball = (p, r, mat, x, y, z, seg = 12) => add(new THREE.Mesh(SS.geo(`pdBall${r}_${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.75)))), mat), p, x, y, z);
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const glow = (p, color, size, x, y, z, op = 0.6) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); s.position.set(x, y, z); p.add(s); return s; };
  const limb = (p, a, b, r0, r1, mat) => { // a round bar from a to b
    const d = b.clone().sub(a), m = cyl(p, r1, r0, d.length(), mat, 0, 0, 0, 8);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  };
  const plane = (p, w, h, mat, x, y, z) => add(new THREE.Mesh(SS.geo(`pdPl${w}_${h}`, () => new THREE.PlaneGeometry(w, h)), mat), p, x, y, z, false);
  function lantern(p, M, x, y, z, lamps) {
    const g = grp(p, x, y, z);
    const b = ball(g, 0.15, M.lantern, 0, 0, 0, 14); b.scale.set(1, 1.3, 1); b.castShadow = false;
    cyl(g, 0.085, 0.085, 0.04, M.dark, 0, 0.2, 0, 10); cyl(g, 0.085, 0.085, 0.04, M.dark, 0, -0.2, 0, 10); cyl(g, 0.006, 0.006, 0.2, M.dark, 0, 0.32, 0, 4);
    lamps.push(glow(g, 0xff9a40, 0.95, 0, 0, 0, 0.55));
    return g;
  }
  function buildFigure(M) {
    const f = new THREE.Group();
    cyl(f, 0.17, 0.44, 1.45, M.robe, 0, 0.73, 0, 14);
    const ch = cyl(f, 0.21, 0.19, 0.36, M.robe, 0, 1.56, 0, 12); ch.scale.z = 0.75;
    const head = grp(f, 0, 1.9, 0.04); f.userData.head = head; head.rotation.x = 0.12; // (he looks down at you over the counter)
    const hood = ball(head, 0.2, M.robe, 0, 0.02, -0.03, 14); hood.scale.set(1, 1.2, 1.08);
    const mask = new THREE.Mesh(SS.geo('pdMask', () => new THREE.SphereGeometry(0.16, 16, 12, PI / 2 - 0.85, 1.7, PI / 2 - 0.8, 1.6)), SS.std(0x6a6660, maskTex(), 0.8, { plain: true }));
    add(mask, head, 0, -0.01, 0.05);
    for (const s of [-1, 1]) { // long sleeves down to the counter, and long pale fingers resting on it
      limb(f, new V3(s * 0.25, 1.62, 0.02), new V3(s * 0.25, 0.97, 0.48), 0.075, 0.055, M.robe);
      box(f, 0.09, 0.025, 0.13, M.skin, s * 0.25, 0.925, 0.52);
      for (let k = 0; k < 4; k++) box(f, 0.013, 0.013, 0.1, M.skin, s * 0.25 + (k - 1.5) * 0.021, 0.92, 0.62);
    }
    return f;
  }
  function buildCart(M) {
    const root = new THREE.Group();
    box(root, 1.5, 0.62, 0.7, M.wood, 0, 0.56, 0);
    box(root, 1.64, 0.05, 0.82, M.dark, 0, 0.895, 0); // the counter
    for (const x of [-0.45, 0.45]) box(root, 0.04, 0.5, 0.02, M.dark, x, 0.56, 0.355); // boards on its face
    for (const s of [-1, 1]) {
      const w = cyl(root, 0.32, 0.32, 0.06, M.dark, s * 0.8, 0.32, -0.05, 18); w.rotation.z = PI / 2;
      const hub = cyl(root, 0.07, 0.07, 0.1, M.metal, s * 0.82, 0.32, -0.05, 10); hub.rotation.z = PI / 2;
      for (let k = 0; k < 4; k++) { const sp = box(root, 0.03, 0.56, 0.03, M.wood, s * 0.8, 0.32, -0.05); sp.rotation.x = (k * PI) / 4; }
    }
    for (const [x, z] of [[-0.76, 0.38], [0.76, 0.38], [-0.76, -0.38], [0.76, -0.38]]) cyl(root, 0.025, 0.03, 1.52, M.dark, x, 1.66, z, 6);
    const roof = box(root, 1.86, 0.04, 1.06, M.cloth, 0, 2.44, 0); roof.rotation.x = -0.1;
    const nor = plane(root, 1.66, 0.3, SS.std(0xffffff, norenTex(), 0.95, { side: THREE.DoubleSide }), 0, 2.26, 0.52); nor.rotation.x = -0.05;
    const lamps = []; for (const s of [-1, 1]) lantern(root, M, s * 0.84, 1.86, 0.46, lamps);
    const slots = [-0.52, 0, 0.52].map((x) => grp(root, x, 0.92, 0.14));
    const fig = buildFigure(M); fig.position.set(0, 0, -0.8); root.add(fig);
    return { root, fig, slots, lamps };
  }
  // what lies on the counter
  function buildWare(k, g, M) {
    if (k === 'gun') { // a long scope on a little stand, three brass rounds standing by it
      const sc = cyl(g, 0.026, 0.026, 0.3, M.metal, -0.02, 0.07, 0, 12); sc.rotation.z = PI / 2;
      for (const x of [-0.17, 0.13]) { const l = cyl(g, 0.034, 0.034, 0.04, M.metal, x, 0.07, 0, 12); l.rotation.z = PI / 2; }
      box(g, 0.02, 0.05, 0.02, M.dark, -0.08, 0.025, 0); box(g, 0.02, 0.05, 0.02, M.dark, 0.04, 0.025, 0);
      for (let i = 0; i < 3; i++) { cyl(g, 0.009, 0.009, 0.055, M.brass, -0.06 + i * 0.03, 0.028, 0.09, 8); cyl(g, 0.0, 0.009, 0.02, M.dark, -0.06 + i * 0.03, 0.065, 0.09, 8); }
    } else if (k === 'bribe') { // a stack of holed gold coins, and one stood on its edge, turning
      for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(SS.geo('pdCoin', () => new THREE.TorusGeometry(0.075, 0.032, 8, 20)), M.gold); c.scale.setScalar(0.42); c.rotation.x = PI / 2; add(c, g, -0.06 + rand(-0.004, 0.004), 0.008 + i * 0.012, 0); }
      const st = new THREE.Mesh(SS.geo('pdCoin', () => new THREE.TorusGeometry(0.075, 0.032, 8, 20)), M.gold); st.scale.setScalar(0.5); add(st, g, 0.08, 0.055, 0.02); g.userData.spin = st;
    } else if (k === 'bond') { // a bond with a bloody thumbprint, a scroll and a brush
      const pp = plane(g, 0.26, 0.19, SS.std(0xffffff, bondTex(), 0.9, { plain: true }), 0, 0.004, 0.02); pp.rotation.x = -PI / 2; pp.rotation.z = 0.12;
      const sc = cyl(g, 0.025, 0.025, 0.24, M.paper, 0, 0.025, -0.1, 10); sc.rotation.z = PI / 2;
      const br = cyl(g, 0.006, 0.004, 0.2, M.dark, 0.1, 0.008, 0.06, 6); br.rotation.z = PI / 2; br.rotation.y = 0.5;
    } else if (k === 'bounty') { // a wanted poster on a little easel
      const pp = plane(g, 0.2, 0.27, SS.std(0xffffff, posterTex(), 0.9, { plain: true }), 0, 0.17, 0); pp.rotation.x = -0.18;
      limb(g, new V3(-0.07, 0, 0.03), new V3(-0.06, 0.3, -0.02), 0.007, 0.007, M.dark); limb(g, new V3(0.07, 0, 0.03), new V3(0.06, 0.3, -0.02), 0.007, 0.007, M.dark);
      limb(g, new V3(0, 0, -0.1), new V3(0, 0.28, -0.03), 0.007, 0.007, M.dark);
    } else if (k === 'wisp') { // a jar with a blue flame in it
      const jar = cyl(g, 0.06, 0.06, 0.15, M.glass, 0, 0.075, 0, 14); jar.castShadow = false;
      cyl(g, 0.064, 0.064, 0.02, M.dark, 0, 0.16, 0, 14);
      g.userData.flame = glow(g, 0x7ae0ff, 0.22, 0, 0.07, 0, 0.95); g.userData.halo = glow(g, 0x2aa8ff, 0.55, 0, 0.07, 0, 0.45);
    } else if (k === 'love') { // a pink envelope sealed with a heart, and a little kitchen knife beside it
      const env = plane(g, 0.19, 0.13, SS.std(0xffffff, envTex(), 0.8, { plain: true }), -0.03, 0.006, 0.02); env.rotation.x = -PI / 2; env.rotation.z = -0.15;
      box(g, 0.13, 0.004, 0.026, M.blade, 0.1, 0.006, -0.06).rotation.y = 0.6; box(g, 0.07, 0.014, 0.02, M.dark, 0.17, 0.008, -0.11).rotation.y = 0.6;
    }
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex(k), transparent: true, depthWrite: false })); tag.scale.set(0.26, 0.13, 1); tag.position.set(0, 0.36, 0); g.add(tag); g.userData.tag = tag;
  }

  class MatchMarket {
    constructor(g) {
      this.g = g; this.t = 0; this.active = false; this.near = null; this.sold = {}; this.stock = [];
      this.bonds = []; this.gunT = 0; this.loveT = 0; this.loveCd = 0; this.wisp = null; this.sprayCd = 0; this.wardWave = -1;
      this.guns = []; this.pendBribe = []; this.pendMark = []; this.allies = []; this.marks = []; this.streaks = []; this.ghosts = []; this.sprays = {};
      this.visits = 0; this.bowT = 0; this.grow = 1; this.beamT = 0; this._o = new V3(); this._d = new V3(); this._w = new V3();
      this.off = !!g.mode.noMarket; // (Gun Game: nothing to buy with)
      if (!this.off) {
        try {
          const M = mats(), c = buildCart(M); this.root = c.root; this.fig = c.fig; this.slots = c.slots; this.lamps = c.lamps; this.lampMat = M.lantern; this.root.visible = false; g.scene.add(this.root);
          this.beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: beamTex(), color: 0xffb060, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
          this.beam.center.set(0.5, 0); this.beam.scale.set(0.55, 22, 1); this.beam.visible = false; g.scene.add(this.beam);
        } catch (e) { console.error('night peddler:', e); this.off = true; }
      }
    }
    say(big, sub) { this.g.message(big, sub, true); }
    // sounds made of the game's own pieces
    chime(pos, v = 1) { const A = SS.Audio; if (!A.ctx) return; const out = A.bus({ x: pos.x, y: 1.8, z: pos.z }, 0.6), t = A.ctx.currentTime; [1568, 2093, 2637, 3136].forEach((f, i) => A.tine(f * rand(0.99, 1.01), t + i * rand(0.07, 0.12), 0.16 * v, out, 1.8)); }
    hiss(pos, v = 1) {
      const A = SS.Audio; if (!A.ctx) return; const out = A.bus({ x: pos.x, y: pos.y, z: pos.z }, 0.2);
      for (let i = 0; i < 3; i++) A.clink(i * 0.07, 0.08 * v, out, rand(2300, 2900), 0.05, [1, 2.2]); // the ball rattles in the can
      A.burst(0.25, 0.6, 0.17 * v, out, { color: 'white', type: 'highpass', f0: 3000, f1: 4400, q: 0.5, atk: 0.03 });
    }
    posOf(by) {
      const g = this.g, t = g.targets().find((x) => x.id === by); if (t) return t;
      if (by === g.myId) return { id: by, pos: g.player.pos, yaw: g.player.yaw };
      const r = g.remotes[by]; return r ? { id: by, pos: r.pos, yaw: (r.last && r.last.y) || 0 } : null;
    }

    // ---------------- where he sets up (host) ----------------
    busy(c, r, loose) { // something of the map's own already stands there or needs the room (loose: a small map, so keep just a tile clear)
      const g = this.g, k = loose ? 1 : 2, near = (o) => o && Math.abs((o.c !== undefined ? o.c : o.x / S) - c) <= k && Math.abs((o.r !== undefined ? o.r : o.z / S) - r) <= k;
      if (Math.abs(g.start.c - c) <= k + 1 && Math.abs(g.start.r - r) <= k + 1) return true;
      for (const [dc, dr] of [[0, 0], ...(loose ? DIR4 : DIR8)]) if (/[A-Z?^]/.test(g.tile(c + dc, r + dr))) return true; // (capitals mark spawns, doors, machines...)
      if (g.boxSpots.some(near) || g.doors.some(near) || (g.secrets || []).some(near)) return true;
      for (const L of [g.wallbuys && g.wallbuys.list, g.perks && g.perks.list, g.eggs && g.eggs.list]) if (L && L.some(near)) return true;
      if ((g.blockers || []).some((b) => b !== this.blk && Math.hypot(b.x - c * S, b.z - r * S) < (loose ? 1.9 : 2.6))) return true;
      if (g.town && g.town.keep && g.town.keep(c, r)) return true; // (the map wants this clear)
      const av = AVOID[g.map.id]; return !!(av && av(c * S, r * S));
    }
    pickSpot() {
      const g = this.g, F = g.flow, cols = g.cols, last = this.lastSpot; if (!F) return null;
      const fl = (c, r) => F[r * cols + c], w = (c, r) => g.walk(c, r);
      const face = (c, r) => { let best = fl(c, r), f = null; for (const [dc, dr] of DIR4) { const v = fl(c + dc, r + dr); if (w(c + dc, r + dr) && v >= 0 && v < best) { best = v; f = [dc, dr]; } } return f; }; // the way the living will come from
      // [flow range in tiles, how open]: 2 open ground all round and not where he just was, 1 open ground anywhere,
      // 0 a corridor will do (room in front of the counter and behind him, and a way past on one side): for schools and woods
      for (const [lo, hi, open, loose] of [[5, 16, 2], [3, 24, 2], [3, 40, 1], [2, 60, 0], [1, 60, 0, true]]) {
        const cands = [];
        for (let r = 2; r < g.rows - 2; r++) for (let c = 2; c < cols - 2; c++) {
          const d = fl(c, r); if (d < lo || d > hi || !w(c, r)) continue;
          if (open && DIR8.some(([dc, dr]) => !w(c + dc, r + dr))) continue;
          const f = face(c, r); if (!f) continue;
          if (!open && (!w(c - f[0], r - f[1]) || !(w(c + f[1], r - f[0]) || w(c - f[1], r + f[0])))) continue;
          if (open === 2 && last && Math.hypot(last.c - c, last.r - r) < 6) continue;
          if (this.busy(c, r, loose)) continue;
          cands.push({ c, r, f });
        }
        if (!cands.length) continue;
        const k = cands[Math.floor(Math.random() * cands.length)]; this.lastSpot = k;
        return { x: k.c * S, z: k.r * S, ry: Math.atan2(k.f[0], k.f[1]) };
      }
      return null;
    }
    relocate() {
      const g = this.g, spot = this.pickSpot(); if (!spot) return;
      const pool = Object.keys(WARES).filter((k) => k !== 'wisp' || g.box), s = [];
      while (s.length < 3 && pool.length) s.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      const m = { t: 'ped', x: r2(spot.x), z: r2(spot.z), ry: r2(spot.ry), s };
      this.place(m); if (g.net) g.net.send(m);
    }
    place(m) {
      const g = this.g, R = this.root; if (!R) return;
      if (this.active) this.poof(R.position, false); // he packs up where he was
      this.active = true; this.visits++; this.sold = {}; this.greeted = false; this.stock = (m.s || []).filter((k) => WARES[k]).slice(0, 3);
      R.position.set(m.x, 0, m.z); R.rotation.y = m.ry; R.visible = true; this.grow = 0;
      this.slots.forEach((sl, i) => { while (sl.children.length) sl.remove(sl.children[0]); sl.userData = {}; sl.rotation.y = 0; if (this.stock[i]) buildWare(this.stock[i], sl, mats()); });
      const B = g.blockers || (g.blockers = []); if (this.blk) { const i = B.indexOf(this.blk); if (i >= 0) B.splice(i, 1); }
      this.blk = { x: m.x, z: m.z, r: 0.9 }; B.push(this.blk); // his cart is in everyone's way
      this.beamT = 16; this.beam.position.set(m.x - Math.sin(m.ry) * 0.8, 0, m.z - Math.cos(m.ry) * 0.8); this.beam.visible = true; this.beam.material.opacity = 0;
      this.poof(R.position, true);
      if (this.visits === 1) setTimeout(() => { if (!g.over && g.phase === 'break') this.say('THE NIGHT PEDDLER', 'A lantern cart has opened somewhere in the dark. Follow the light: he sells to anyone with points.'); }, 3200);
      else g.toast('🏮 The Night Peddler has moved his cart');
    }
    poof(p, arriving) {
      const g = this.g;
      for (let i = 0; i < 18; i++) g.fx.sparks.emit(new V3(p.x + rand(-0.8, 0.8), rand(0.2, 1.8), p.z + rand(-0.8, 0.8)), new V3(rand(-0.6, 0.6), rand(1, 2.6), rand(-0.6, 0.6)), rand(0.5, 1), 0.02, -0.2); // embers going up like from a lantern
      if (arriving) this.chime(p, 0.9); else SS.Audio.vanish(0.5, { x: p.x, y: 1.2, z: p.z });
    }

    // ---------------- every frame ----------------
    update(dt) {
      const g = this.g; this.t += dt;
      if (this.sprayCd > 0) this.sprayCd -= dt;
      if (this.pend) this.sprayWork();
      if (this.gunT > 0) this.gunT -= dt;
      if (this.loveT > 0) this.loveT -= dt;
      if (this.loveCd > 0) this.loveCd -= dt;
      if (this.root && this.active) this.updateCart(dt); else this.near = null;
      if (g.isHost) this.hostUpdate(dt);
      this.updateMarks(dt); this.updateWisp(dt); this.updateFx(dt);
    }
    updateCart(dt) {
      const g = this.g, R = this.root, p = g.player, ry = R.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
      if (this.grow < 1) { this.grow = Math.min(1, this.grow + dt / 0.6); const k = this.grow; R.scale.setScalar(Math.max(0.01, 1 + Math.sin(k * PI) * 0.08 * (1 - k) - (1 - k) * (1 - k))); }
      const fl = 0.85 + Math.sin(this.t * 7.3) * 0.06 + Math.sin(this.t * 13.1) * 0.05; this.lampMat.emissiveIntensity = 1.2 * fl; for (const L of this.lamps) L.material.opacity = 0.5 * fl;
      const dx = p.pos.x - R.position.x, dz = p.pos.z - R.position.z, d = Math.hypot(dx, dz), front = dx * fx + dz * fz, side = dx * fz - dz * fx;
      if (this.beamT > 0) { // a thin column of lantern light over the cart for a while after he moves: seen from afar, gone as you walk up
        this.beamT -= dt; this.beam.material.opacity = 0.55 * clamp(this.beamT / 3, 0, 1) * clamp((d - 6) / 10, 0, 1) * (0.85 + Math.sin(this.t * 3) * 0.15);
        if (this.beamT <= 0) this.beam.visible = false;
      }
      if (d < 7 && !this.greeted && !g.isOut()) { this.greeted = true; this.chime(R.position, 0.6); g.toast('"Heh heh... come closer, come closer. Everything has a price."'); }
      if (d > 14) this.greeted = false;
      // he turns his head to follow you, and bows when you buy
      const F = this.fig, want = d < 9 ? clamp(wrapA(Math.atan2(dx, dz) - ry), -0.9, 0.9) : 0;
      F.rotation.y += (want * 0.5 - F.rotation.y) * (1 - Math.exp(-3 * dt));
      const H = F.userData.head; H.rotation.y += (want * 0.6 - H.rotation.y) * (1 - Math.exp(-4 * dt)); H.rotation.z = Math.sin(this.t * 0.6) * 0.16 + Math.sin(this.t * 2.3) * 0.02;
      if (this.bowT > 0) this.bowT = Math.max(0, this.bowT - dt * 1.3); F.rotation.x = Math.sin((1 - this.bowT) * PI) * 0.3 * (this.bowT > 0 ? 1 : 0);
      this.near = null;
      if (!g.isOut() && front > 0.3 && front < 2.1 && Math.abs(side) < 1.15) {
        const cam = g.camera, o = cam.getWorldPosition(this._o), dir = cam.getWorldDirection(this._d); let best = -2, bi = -1;
        this.slots.forEach((sl, i) => { if (!this.stock[i]) return; sl.getWorldPosition(this._w); this._w.y += 0.1; const dot = this._w.sub(o).normalize().dot(dir); if (dot > best) { best = dot; bi = i; } });
        if (bi >= 0) this.near = { i: bi, k: this.stock[bi] };
      }
      this.slots.forEach((sl, i) => {
        const on = this.near && this.near.i === i, U = sl.userData;
        sl.position.y += (0.92 + (on ? 0.05 : 0) - sl.position.y) * (1 - Math.exp(-10 * dt));
        sl.rotation.y = on ? sl.rotation.y + dt * 0.9 : sl.rotation.y * Math.exp(-4 * dt);
        if (U.spin) U.spin.rotation.y += dt * 2.5;
        if (U.flame) { U.flame.scale.setScalar(0.2 + Math.sin(this.t * 9) * 0.02 + Math.random() * 0.02); U.halo.material.opacity = 0.35 + Math.sin(this.t * 5) * 0.1; }
        if (U.tag) U.tag.material.opacity = this.sold[this.stock[i]] ? 0.3 : 1;
      });
    }
    prompt() {
      const n = this.near, g = this.g; if (!n) return '';
      const w = WARES[n.k];
      if (this.sold[n.k]) return `${w.icon} <b>${w.name}</b> <span>sold to you: he restocks after the next wave</span>`;
      const ok = g.points >= w.cost;
      return `<kbd>E</kbd> ${w.icon} <b>${w.name}</b> <b style="color:${ok ? '#ffd76a' : '#ff5a5a'}">${w.cost}</b> <span>${w.desc(g)}</span>`;
    }
    interact() {
      const n = this.near, g = this.g; if (!n) return false;
      const w = WARES[n.k];
      if (this.sold[n.k]) { SS.Audio.deny(); g.toast('"One to a customer, one to a customer."'); return true; }
      if (g.points < w.cost) { SS.Audio.deny(); g.toast(`${w.name} costs ${w.cost} points`); return true; }
      if (w.can && !w.can(this)) return true;
      g.points -= w.cost; this.sold[n.k] = 1; this.bowT = 1; SS.Audio.coin(); this.chime(this.root.position, 0.45);
      if (SS.Prog) SS.Prog.ev(g, { k: 'peddler' });
      w.buy(this);
      return true;
    }
    hostDo(k) { const g = this.g; if (g.isHost) this.hostBuy(k, g.myId); else if (g.net) g.net.send({ t: 'pbuy', k, by: g.myId }); }
    hostBuy(k, by) {
      if (k === 'gun') this.guns.push({ by, t: 25, cd: 0.6 });
      else if (k === 'bribe') { if (!this.tryBribe(by, 12)) this.pendBribe.push({ by, t: 150 }); }
      else if (k === 'bounty') { if (!this.tryMark(by)) this.pendMark.push({ by, t: 240 }); }
    }
    waveCleared() { if (this.g.isHost && !this.off && !this.g.over) this.relocate(); }
    waveStarted(n) {
      const due = this.bonds.filter((b) => b.due <= n); if (!due.length) return;
      this.bonds = this.bonds.filter((b) => b.due > n);
      let pay = 0; for (const b of due) pay += b.pay;
      this.g.addPoints(pay, 'BLOOD BOND'); SS.Audio.coin(); setTimeout(() => SS.Audio.coin(), 160);
      this.say('BLOOD BOND PAID', `"A deal is a deal." +${pay} points.`);
    }
    fell() { if (this.bonds.length) { this.bonds = []; this.g.toast('You went down: your Blood Bond is void'); } } // (going down voids your bonds)

    // ---------------- the host runs the services that touch the dead ----------------
    hostUpdate(dt) {
      for (let i = this.guns.length - 1; i >= 0; i--) {
        const s = this.guns[i]; s.t -= dt; s.cd -= dt;
        if (s.t <= 0) { this.guns.splice(i, 1); continue; }
        if (s.cd <= 0) s.cd = this.snipe(s.by) ? 1.4 : 0.25;
      }
      for (let i = this.pendBribe.length - 1; i >= 0; i--) { const b = this.pendBribe[i]; b.t -= dt; if (b.t <= 0 || this.tryBribe(b.by, 9)) this.pendBribe.splice(i, 1); }
      for (let i = this.pendMark.length - 1; i >= 0; i--) { const b = this.pendMark[i]; b.t -= dt; if (b.t <= 0 || this.tryMark(b.by)) this.pendMark.splice(i, 1); }
    }
    hostile(z) { return z.state !== 'dead' && z.state !== 'rise' && !z.hidden && !z.ally && !z.t.ghost; }
    snipe(by) { // a shot from the dark over your shoulder: it never misses a head
      const g = this.g, o = this.posOf(by); if (!o) return false;
      let best = null, bd = 24;
      for (const z of g.zombies) { if (!this.hostile(z)) continue; const d = Math.hypot(z.pos.x - o.pos.x, z.pos.z - o.pos.z); if (d < bd && g.clearLine(o.pos.x, o.pos.z, z.pos.x, z.pos.z)) { bd = d; best = z; } }
      if (!best) return false;
      const bx = Math.sin(o.yaw || 0), bz = Math.cos(o.yaw || 0); // behind you (you look along -sin, -cos)
      const a = new V3(o.pos.x + bx * 1.4 + bz * 0.45, 2.5, o.pos.z + bz * 1.4 - bx * 0.45), h = new V3(); best.J.head.getWorldPosition(h);
      const dir = h.clone().sub(a).normalize();
      best.damage(best.boss ? Math.round(best.maxHp * 0.05 + 80) : best.maxHp * 3, 'head', h, dir, 20, by);
      this.streak(a, h); if (g.net) g.net.send({ t: 'snp', a: arr(a), b: arr(h) });
      return true;
    }
    streak(a, b) {
      const g = this.g; let s = this.streaks.find((x) => x.t <= 0);
      if (!s) {
        if (this.streaks.length >= 4) s = this.streaks[0];
        else { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)); s = { l: new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 1 })), t: 0 }; s.l.frustumCulled = false; g.scene.add(s.l); this.streaks.push(s); }
      }
      const P = s.l.geometry.attributes.position; P.setXYZ(0, a.x, a.y, a.z); P.setXYZ(1, b.x, b.y, b.z); P.needsUpdate = true; s.t = 0.25; s.l.visible = true;
      SS.Audio.shot('sniper', 0.4, { x: a.x, y: a.y, z: a.z });
    }
    tryBribe(by, range) {
      const g = this.g, o = this.posOf(by); if (!o) return false;
      let best = null, bd = range;
      for (const z of g.zombies) {
        if (!this.hostile(z) || z.mark || z.boss || z.crawler || z.quad || z.type === 'bride' || z.type === 'bomber') continue;
        const d = Math.hypot(z.pos.x - o.pos.x, z.pos.z - o.pos.z); if (d < bd && g.clearLine(o.pos.x, o.pos.z, z.pos.x, z.pos.z)) { bd = d; best = z; }
      }
      if (!best) return false;
      this.makeAlly(best, by, 40); if (g.net) g.net.send({ t: 'zally', id: best.id, by }); return true;
    }
    makeAlly(z, by, T) {
      const g = this.g, M = mats(); if (z.allyFx) return;
      z.ally = true; z.allyBy = by; z.allyT = T; z.prey = null; z.greedy = false; z.atCash = false; z.navP = null;
      if (!z.puppet && z.state !== 'chase') z.set('chase');
      const coin = new THREE.Mesh(SS.geo('pdCoin', () => new THREE.TorusGeometry(0.075, 0.032, 8, 20)), M.gold); coin.position.set(0, 2.12, 0); z.root.add(coin);
      const gl = glow(z.root, 0xffc24a, 0.75, 0, 2.12, 0, 0.6);
      z.allyFx = { coin, gl }; this.allies.push({ z, coin, gl, by, t: T });
      if (by === g.myId) { this.say('BRIBED', `It takes your coin. For ${T} seconds it fights for you.`); SS.Audio.coin(); }
      this.chime(z.pos, 0.6);
    }
    // a bribed zombie (host): it goes for the nearest of its own kind it can see, else it keeps to your side
    allyThink(z, dt) {
      const g = this.g, rad = z.rad || 0.25;
      z.allyT -= dt;
      if (z.allyT <= 0) { const c = new V3(); z.J.chest.getWorldPosition(c); z.damage(z.hp + 99999, 'body', c, UP, 1, 'expire'); return; } // the coin is spent: it drops where it stands
      z.preyT = (z.preyT || 0) - dt;
      if (z.preyT <= 0 || !z.prey || !this.hostile(z.prey)) {
        z.preyT = 0.3; let best = null, bd = 13;
        for (const o of g.zombies) { if (o === z || !this.hostile(o)) continue; const d = Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z); if (d < bd && (d < 2.5 || g.clearLine(z.pos.x, z.pos.z, o.pos.x, o.pos.z))) { bd = d; best = o; } }
        z.prey = best;
      }
      const prey = z.prey, pd = prey ? Math.hypot(prey.pos.x - z.pos.x, prey.pos.z - z.pos.z) : 99;
      if (z.state === 'attack') {
        if (prey) z.face = lerpA(z.face, Math.atan2(prey.pos.x - z.pos.x, prey.pos.z - z.pos.z), 1 - Math.exp(-10 * dt));
        if (!z.attackHit && z.st > 0.38) {
          z.attackHit = true;
          if (prey && pd < 1.9 * Math.max(1, z.scale)) {
            const c = new V3(); prey.J.chest.getWorldPosition(c); const dir = new V3(prey.pos.x - z.pos.x, 0.2, prey.pos.z - z.pos.z).normalize();
            prey.kb.set(dir.x, 0, dir.z).multiplyScalar(prey.boss ? 1 : 4);
            prey.damage(prey.boss ? Math.round(prey.maxHp * 0.03 + 40) : Math.round(prey.maxHp * 0.55 + 25), 'body', c, dir, 1, z.allyBy);
          }
        }
        if (z.st > 0.85) z.set('chase');
        return;
      }
      if (z.state !== 'chase') z.set('chase');
      let tx, tz;
      if (prey) {
        if (pd < 1.15 * z.scale + (prey.rad || 0.25)) { z.set('attack'); z.attackHit = false; return; }
        tx = prey.pos.x; tz = prey.pos.z;
      } else {
        const o = this.posOf(z.allyBy) || g.targetFor(z.pos); if (!o) { z.anim += dt * 0.3; return; }
        const d = Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z);
        if (d < 2.4) { z.face = lerpA(z.face, Math.atan2(o.pos.x - z.pos.x, o.pos.z - z.pos.z), 1 - Math.exp(-3 * dt)); return; } // at your side, waiting
        if (d < 9 && g.clearPath(z.pos.x, z.pos.z, o.pos.x, o.pos.z, rad * 0.8)) { tx = o.pos.x; tz = o.pos.z; }
        else { z.navT = (z.navT || 0) - dt; if (z.navT <= 0 || !z.navP) { z.navT = 0.2; z.navP = g.pathPoint(z.pos.x, z.pos.z, rad * 0.8); } tx = z.navP ? z.navP.x : o.pos.x; tz = z.navP ? z.navP.z : o.pos.z; }
      }
      const ang = g.steer(z, Math.atan2(tx - z.pos.x, tz - z.pos.z), rad, Math.hypot(tx - z.pos.x, tz - z.pos.z));
      const dA = wrapA(ang - z.face), mx = (z.runGait ? 6 : 3.8) * dt;
      z.face += clamp(dA * (1 - Math.exp(-7 * dt)), -mx, mx);
      const spd = Math.max(z.speed, 1.7) * 1.15 * clamp(1 - (Math.abs(dA) - 0.6) / 1.4, 0.25, 1) * (z.stag > 0 ? 0.15 : 1);
      g.moveCircle(z.pos, Math.sin(ang) * spd * dt, Math.cos(ang) * spd * dt, rad);
      z.anim += dt * spd * (z.runGait ? 2.0 : 3.4);
    }
    tryMark(by) {
      const g = this.g, o = this.posOf(by) || { pos: g.player.pos };
      const list = g.zombies.filter((z) => this.hostile(z) && !z.mark && !z.boss); if (!list.length) return false;
      const dd = (z) => Math.hypot(z.pos.x - o.pos.x, z.pos.z - o.pos.z), close = list.filter((z) => dd(z) < 30);
      const z = close.length ? close.reduce((b, x) => (dd(x) > dd(b) ? x : b)) : list.reduce((b, x) => (dd(x) < dd(b) ? x : b)); // the furthest one in reach: a hunt
      this.applyMark(z, by, true); if (g.net) g.net.send({ t: 'zmark', id: z.id, by }); return true;
    }
    applyMark(z, by, host) {
      const g = this.g, M = mats(); if (z.mark) return;
      z.mark = { by };
      if (host) { z.maxHp *= 2.5; z.hp *= 2.5; z.speed *= 1.1; }
      const l = grp(z.root, 0, 2.3, 0);
      const b = ball(l, 0.13, M.red, 0, 0, 0, 12); b.scale.set(1, 1.3, 1); b.castShadow = false;
      cyl(l, 0.075, 0.075, 0.035, M.dark, 0, 0.175, 0, 10); cyl(l, 0.075, 0.075, 0.035, M.dark, 0, -0.175, 0, 10);
      glow(l, 0xff3020, 1.2, 0, 0, 0, 0.6);
      this.marks.push({ z, l, by, t: 60 });
      if (by === g.myId) this.say('BOUNTY', '"That one. The red lantern. You have sixty seconds."');
      this.chime(z.pos, 0.4);
    }
    updateMarks(dt) {
      const g = this.g;
      for (let i = this.allies.length - 1; i >= 0; i--) {
        const A = this.allies[i]; A.t -= dt; A.coin.rotation.y += dt * 3; A.coin.position.y = 2.12 + Math.sin(this.t * 3) * 0.04;
        if (A.z.state === 'dead' || !A.z.root.parent) { A.z.root.remove(A.coin); A.z.root.remove(A.gl); A.z.allyFx = null; this.allies.splice(i, 1); }
      }
      for (let i = this.marks.length - 1; i >= 0; i--) {
        const B = this.marks[i]; B.t -= dt; B.l.position.y = 2.3 + Math.sin(this.t * 2.2) * 0.06; B.l.rotation.y += dt;
        const dead = B.z.state === 'dead' || !B.z.root.parent; if (!dead && B.t > 0) continue;
        B.z.root.remove(B.l); B.z.mark = null; this.marks.splice(i, 1);
        if (B.by !== g.myId) continue;
        if (dead && B.t > 0 && B.z.state === 'dead') { g.addPoints(2500, 'BOUNTY'); this.say('BOUNTY CLAIMED', '"A pleasure doing business."'); SS.Audio.coin(); }
        else g.toast('The bounty ran out: the red lantern goes dark');
      }
    }

    // ---------------- Will-o'-Wisp ----------------
    doorAt(c, r) { return (this.g.doors || []).find((d) => d.c === c && d.r === r) || null; }
    routeTo(tx, tz, thruDoors) { // tiles to walk from every tile to there (thruDoors: shut doors count as open, so it can show you which one to buy)
      const g = this.g, cols = g.cols, rows = g.rows, N = cols * rows, D = new Int16Array(N).fill(-1), q = new Int32Array(N);
      const ok = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && (g.walk(c, r) || (thruDoors && !!this.doorAt(c, r)));
      let h = 0, t = 0; const c0 = Math.round(tx / S), r0 = Math.round(tz / S);
      const seed = (c, r) => { if (!ok(c, r)) return; const i = r * cols + c; if (D[i] === 0) return; D[i] = 0; q[t++] = i; };
      seed(c0, r0); if (!t) for (const [dc, dr] of DIR8) seed(c0 + dc, r0 + dr);
      while (h < t) { const i = q[h++], c = i % cols, r = (i / cols) | 0; for (const [dc, dr] of DIR4) { const nc = c + dc, nr = r + dr; if (!ok(nc, nr)) continue; const j = nr * cols + nc; if (D[j] >= 0) continue; D[j] = D[i] + 1; q[t++] = j; } }
      return D;
    }
    startWisp() {
      const g = this.g, from = this.root && this.active ? this.root.position : g.player.pos, add2 = (s) => { g.scene.add(s); return s; };
      const sp = (col, op, sc) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(sc); return add2(s); };
      const pos = new V3(from.x, 1.5, from.z), W = { pos, core: sp(0xe8fbff, 1, 0.32), halo: sp(0x5ad8ff, 0.55, 1.3), trail: [], hist: [], t: 0, life: 100, end: 0, key: '', D: null, circle: 0 };
      for (let i = 0; i < 7; i++) W.trail.push(sp(0x7ae0ff, 0.42 * (1 - i / 7), 0.24 * (1 - i / 9)));
      this.wisp = W; this.chime(pos, 0.7); SS.Audio.whisper(0.25, 0);
      this.say("WILL-O'-WISP", 'Follow the little light. It knows where the box is.');
    }
    endWisp() { const W = this.wisp; if (!W) return; for (const s of [W.core, W.halo, ...W.trail]) { this.g.scene.remove(s); s.material.dispose(); } this.wisp = null; }
    updateWisp(dt) {
      const W = this.wisp, g = this.g; if (!W) return;
      W.t += dt; W.life -= dt;
      const bp = g.box && g.box.root && g.box.root.visible ? g.box.pos : null;
      if ((!bp || W.life <= 0) && !W.end) W.end = 0.001;
      if (W.end) {
        W.end += dt; const k = Math.max(0, 1 - W.end / 1.4);
        W.core.material.opacity = k; W.halo.material.opacity = 0.55 * k; W.trail.forEach((s, i) => { s.material.opacity = 0.42 * (1 - i / 7) * k; });
        W.pos.y += dt * 0.6; this.placeWisp(W);
        if (W.end > 1.4) this.endWisp(); return;
      }
      const p = g.player.pos, cols = g.cols, key = Math.round(bp.x) + ',' + Math.round(bp.z);
      W.reT = (W.reT || 0) - dt;
      if (key !== W.key || W.reT <= 0) { // (again now and then: a door may have opened)
        W.key = key; W.reT = 2; const pi = Math.round(p.z / S) * cols + Math.round(p.x / S);
        W.D = this.routeTo(bp.x, bp.z, false); if (!(W.D[pi] >= 0)) W.D = this.routeTo(bp.x, bp.z, true);
      }
      const D = W.D, c = Math.round(W.pos.x / S), r = Math.round(W.pos.z / S), here = c >= 0 && r >= 0 && c < cols && r < g.rows ? D[r * cols + c] : -1;
      const lead = Math.hypot(p.x - W.pos.x, p.z - W.pos.z), dBox = Math.hypot(bp.x - W.pos.x, bp.z - W.pos.z);
      let tx = p.x, tz = p.z, spd = lead < 5 ? 3.6 : lead < 9 ? 1.3 : 0; // it waits for you
      if (dBox < 1.8 || W.circle) { // there: it circles the box once and goes out
        W.circle += dt; const a = W.circle * 3.2; tx = bp.x + Math.cos(a) * 1.05; tz = bp.z + Math.sin(a) * 1.05; spd = 4.5;
        if (W.circle > 2.4) { W.end = 0.001; g.toast('✧ The wisp goes out by the Mystery Box'); }
      } else if (here > 0) {
        let best = here, bc = c, br = r;
        for (const [dc, dr] of DIR8) { const nc = c + dc, nr = r + dr; if (nc < 0 || nr < 0 || nc >= cols || nr >= g.rows) continue; const v = D[nr * cols + nc]; if (v < 0 || v >= best) continue; if (dc && dr && (D[r * cols + nc] < 0 || D[nr * cols + c] < 0)) continue; best = v; bc = nc; br = nr; }
        const dr = this.doorAt(bc, br);
        if (dr && !dr.open && !g.walk(bc, br)) { // a shut door in the way: it waits there for you to buy it
          tx = (c + (bc - c) * 0.3) * S; tz = (r + (br - r) * 0.3) * S; spd = Math.min(spd, 1.5);
          if (W.door !== dr && lead < 8) { W.door = dr; g.toast(`✧ The wisp waits at the ${dr.name} door (${dr.cost})`); }
        } else { tx = bc * S; tz = br * S; }
      } else if (here === 0) { tx = bp.x; tz = bp.z; }
      else spd = Math.max(spd, 2); // off the way: back to you first
      const dx = tx - W.pos.x, dz = tz - W.pos.z, L = Math.hypot(dx, dz);
      if (L > 0.01) { const m = Math.min(L, spd * dt); W.pos.x += (dx / L) * m; W.pos.z += (dz / L) * m; }
      W.pos.y = 1.45 + Math.sin(W.t * 2.4) * 0.12;
      this.placeWisp(W);
      W.core.scale.setScalar(0.3 + Math.sin(W.t * 11) * 0.03 + Math.random() * 0.02); W.halo.material.opacity = 0.45 + Math.sin(W.t * 6) * 0.1;
    }
    placeWisp(W) {
      W.core.position.copy(W.pos); W.halo.position.copy(W.pos);
      W.hist.unshift(W.pos.clone()); if (W.hist.length > 30) W.hist.length = 30;
      W.trail.forEach((s, i) => { const h = W.hist[Math.min(W.hist.length - 1, (i + 1) * 3)]; s.position.copy(h); s.position.y += Math.sin(this.t * 4 + i) * 0.02; });
    }

    // ---------------- the Love Letter, the omamori that wards ----------------
    hurt(dmg) { // (js/game.js hurtPlayer) what reaches you now
      const g = this.g;
      if (dmg > 0 && g.charm === 'yaku' && this.wardWave !== g.wave) { this.wardWave = g.wave; this.ward(); return 0; }
      if (this.loveT > 0 && this.loveCd <= 0) { const z = this.attacker(); if (z) { this.loveCd = 0.35; this.stab(z); return dmg * 0.5; } }
      return dmg;
    }
    ward() {
      const g = this.g, p = g.player.pos;
      for (let i = 0; i < 18; i++) g.fx.sparks.emit(new V3(p.x + rand(-0.3, 0.3), rand(0.8, 1.6), p.z + rand(-0.3, 0.3)), new V3(rand(-1.5, 1.5), rand(0.5, 2.5), rand(-1.5, 1.5)), rand(0.4, 0.8), rand(0.02, 0.04), 0.3);
      this.chime(p, 0.8); SS.Audio.vanish(0.4, 0);
      g.toast('厄除 · your omamori takes the blow (ready again next wave)');
    }
    attacker() {
      const g = this.g, p = g.player.pos; let best = null, bd = 2.9;
      for (const z of g.zombies) { if (!this.hostile(z)) continue; const d = Math.hypot(z.pos.x - p.x, z.pos.z - p.z) - (z.state === 'attack' ? 0.6 : 0); if (d < bd) { bd = d; best = z; } }
      return best;
    }
    stab(z) { // she is suddenly right behind it
      const g = this.g, p = g.player.pos, dx = z.pos.x - p.x, dz = z.pos.z - p.z, L = Math.hypot(dx, dz) || 1, sc = z.scale || 1;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: girlTex(), transparent: true, opacity: 0, depthWrite: false }));
      const sd = Math.random() < 0.5 ? -1 : 1; // at its shoulder, where you can see her
      s.center.set(0.5, 0); s.scale.set(0.82, 1.64, 1); s.position.set(z.pos.x + (dx / L) * 0.3 * sc + (dz / L) * 0.55 * sd * sc, 0, z.pos.z + (dz / L) * 0.3 * sc - (dx / L) * 0.55 * sd * sc); g.scene.add(s); this.ghosts.push({ s, t: 0 });
      const c = new V3(); z.J.chest.getWorldPosition(c); const dir = new V3(-dx / L, 0.15, -dz / L).normalize();
      const dmg = z.boss ? Math.round(z.maxHp * 0.08 + 100) : Math.ceil((z.puppet ? z.maxHp * (z.hpPct || 1) : z.hp) + 2); // one clean stab: it drops
      if (g.isHost) z.damage(dmg, 'body', c, dir, 1, g.myId);
      else if (g.net) g.net.send({ t: 'hit', id: z.id, dmg, pt: 'body', p: arr(c), d: arr(dir), ds: 1 });
      SS.Audio.knife(); SS.Audio.whisper(0.5, g.panOf(z.pos));
    }

    // ---------------- spray tags ----------------
    spray() {
      const g = this.g, s = SS.Save.data, id = s.equip && s.equip.spray;
      if (!id || id === 'none' || !SPRAY[id]) { SS.Audio.deny(); g.toast('No spray tag on: buy one in the Shop (Sprays), then press T'); return; }
      if (g.isOut() || g.over) return;
      if (this.sprayCd > 0 || this.pend) { SS.Audio.deny(); return; }
      // what is really in front of you: the meshes themselves (the map's tile walls can stand taller than what you see, a hedge is
      // a wall to bullets). The town is big merged meshes, so they are checked a few a frame (sprayWork), never all in one frame.
      const cam = g.camera, o = cam.getWorldPosition(new V3()), d = cam.getWorldDirection(new V3()), p = g.player.pos;
      const far = Math.hypot(o.x - p.x, o.z - p.z) + 3.6; // (third person: the camera stands behind you)
      const rc = this._rc || (this._rc = new THREE.Raycaster()); rc.layers.enable(2); rc.set(o, d); rc.near = 0; rc.far = far; rc.camera = cam;
      const skip = new Set([g.pRoot, this.root, this.beam, g.box && g.box.root]); for (const z of g.zombies) skip.add(z.root); for (const k in g.remotes) skip.add(g.remotes[k].root);
      const list = [], sph = new THREE.Sphere(), ray = rc.ray;
      const walk = (ob) => {
        if (!ob.visible || skip.has(ob)) return;
        if (ob.isMesh && !ob.isInstancedMesh && !ob.isSkinnedMesh && (ob.layers.mask & 1 || ob._fz) && !ob.userData.fuse) { /* (_fz: drawn as part of a baked mesh, js/turbo.js) */
          const mt = ob.material;
          if (mt && !Array.isArray(mt) && !mt.transparent) {
            const ge = ob.geometry; if (!ge.boundingSphere) ge.computeBoundingSphere();
            sph.copy(ge.boundingSphere).applyMatrix4(ob.matrixWorld);
            if (ray.intersectsSphere(sph) && ray.origin.distanceTo(sph.center) < far + sph.radius) list.push(ob);
          }
        }
        for (const c of ob.children) walk(c);
      };
      walk(g.scene);
      this.pend = { id, list, i: 0, best: null, yaw: g.player.yaw }; this.sprayCd = 3;
    }
    sprayWork() { // a slice of the spray check (about a millisecond a frame)
      const P = this.pend, rc = this._rc, g = this.g, t0 = performance.now();
      while (P.i < P.list.length && performance.now() - t0 < 1.2) { const h = rc.intersectObject(P.list[P.i++], false)[0]; if (h && h.face && (!P.best || h.distance < P.best.distance)) P.best = h; }
      if (P.i < P.list.length) return;
      this.pend = null;
      const h = P.best, p = g.player.pos, n = h ? h.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(h.object.matrixWorld)).normalize() : null;
      if (n && n.dot(rc.ray.direction) > 0) n.negate(); // (a two-sided face seen from behind)
      if (!h || n.y < -0.5 || Math.hypot(h.point.x - p.x, h.point.z - p.z) > 3.4) { this.sprayCd = 0; SS.Audio.deny(); g.toast('Nothing close enough to spray on'); return; }
      const m = { t: 'spr', id: P.id, by: g.myId, p: arr(h.point), n: arr(n), r: r2(P.yaw) };
      this.putSpray(m, true); if (g.net) g.net.send(m);
      if (SS.Prog) SS.Prog.ev(g, { k: 'spray' });
    }
    putSpray(m, mine) {
      const g = this.g, tex = Market.sprayTex(m.id); if (!tex) return;
      const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const mesh = new THREE.Mesh(g.fx.decalGeo, mat), n = vec(m.n), P = vec(m.p);
      mesh.position.copy(P).addScaledVector(n, 0.012 + Math.random() * 0.004);
      if (n.y > 0.9) mesh.rotation.set(-PI / 2, 0, m.r || 0); else mesh.lookAt(mesh.position.clone().add(n));
      const sz = n.y > 0.9 ? 1.1 : 0.95; mesh.scale.set(sz, sz, 1); mesh.renderOrder = 2; mesh.receiveShadow = true; g.scene.add(mesh);
      const list = this.sprays[m.by] || (this.sprays[m.by] = []); list.push({ mesh, t: 0 });
      while (list.length > 8) { const old = list.shift(); g.scene.remove(old.mesh); old.mesh.material.dispose(); }
      this.hiss(P, mine ? 1 : 0.7);
    }
    updateFx(dt) {
      for (const k in this.sprays) for (const s of this.sprays[k]) if (s.t < 0.6) { s.t += dt; s.mesh.material.opacity = Math.min(1, s.t / 0.5) * 0.96; }
      for (const s of this.streaks) if (s.t > 0) { s.t -= dt; s.l.material.opacity = Math.max(0, s.t / 0.25); if (s.t <= 0) s.l.visible = false; }
      for (let i = this.ghosts.length - 1; i >= 0; i--) {
        const G = this.ghosts[i]; G.t += dt;
        G.s.material.opacity = G.t < 0.08 ? G.t / 0.08 : G.t < 0.45 ? 1 : Math.max(0, 1 - (G.t - 0.45) / 0.5);
        if (G.t > 0.95) { this.g.scene.remove(G.s); G.s.material.dispose(); this.ghosts.splice(i, 1); }
      }
    }

    // ---------------- the HUD and the net ----------------
    hud() {
      const g = this.g; let s = '';
      if (this.gunT > 0) s += `<div class="pu pd-gun">⌖ HIRED GUN ${Math.ceil(this.gunT)}</div>`;
      if (this.loveT > 0) s += `<div class="pu pd-love">♥ LOVE LETTER ${Math.ceil(this.loveT)}</div>`;
      const al = this.allies.find((a) => a.by === g.myId); if (al) s += `<div class="pu pd-ally">¤ BRIBED ${Math.max(0, Math.ceil(al.t))}</div>`;
      const mk = this.marks.find((b) => b.by === g.myId); if (mk) s += `<div class="pu pd-bounty">☠ BOUNTY ${Math.max(0, Math.ceil(mk.t))}</div>`;
      if (this.bonds.length) s += `<div class="pu pd-bond">✍ BLOOD BOND · WAVE ${this.bonds[0].due}</div>`;
      if (this.wisp && !this.wisp.end) s += '<div class="pu pd-wisp">✧ FOLLOW THE WISP</div>';
      return s;
    }
    onNet(m, from) {
      const g = this.g, host = g.isHost;
      if (m.t === 'ped') { if (!host) this.place(m); }
      else if (m.t === 'pbuy') { if (host) this.hostBuy(m.k, from); }
      else if (m.t === 'zally') { const z = g.zmap[m.id]; if (z && !host) this.makeAlly(z, m.by, 40); }
      else if (m.t === 'zmark') { const z = g.zmap[m.id]; if (z && !host) this.applyMark(z, m.by, false); }
      else if (m.t === 'snp') { if (!host) this.streak(vec(m.a), vec(m.b)); }
      else if (m.t === 'spr') { if (host && g.net) g.net.sendExcept(from, m); if (m.by !== g.myId) this.putSpray(m, false); }
    }
  }
  const lerpA = (a, b, t) => a + wrapA(b - a) * t;
  SS.MatchMarket = MatchMarket;
})(window.SS);
