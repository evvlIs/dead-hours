// DEAD HOURS — the Book of the Dead: a page for everything that has tried to kill you, and for every secret.
// Four chapters. A page opens with the first kill, says more as you go on, and is full at its number. A full chapter pays coins and
// something to wear that no shop sells; the whole book pays once more. Nothing in it is ever taken back.
//   SS.Book.kill(g, z)        a kill of yours (js/game.js credit())      SS.Book.check(g)      a secret was found (js/eggs.js)
//   SS.Book.render(body, api) the page in the menu                       SS.Book.near()        what is nearly full (results screen)
// In the save: SS.Save.data.book = { k: { walker: 12, ... }, pay: { parish: 1, ... }, nw: pages not looked at yet }
(function (SS) {
  'use strict';
  const fmt = (n) => Math.round(n).toLocaleString('en-US'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI;

  // [id, name, how many fill the page, what it is, what it does, what to do about it]
  const CH = [
    { id: 'parish', num: 'I', name: 'The Parish', line: 'The ones who used to have names.', coins: 600, kind: 'gear', item: 'toetag', pages: [
      ['walker', 'The Walker', 150, 'He had somewhere to be. He is still on his way.', 'Slow, and never alone. It is always the second one that gets you.', 'Anything works. Headshots work once.'],
      ['runner', 'The Runner', 60, 'Whoever she was running from, she is not running from it any more.', 'Three times as fast as a walker. She comes round the crowd, not through it.', 'Listen for the feet. Take the legs and she has to crawl.'],
      ['brute', 'The Brute', 12, 'Two men, most likely. Nobody has got close enough to count.', 'Four times the flesh, and he hits like a door coming off.', 'Back away and keep shooting. He leads every fifth wave.'],
      ['spitter', 'The Spitter', 30, 'It drank something in the cellar, and it has not stopped.', 'It hangs back and spits acid. The puddle goes on burning after it lands.', 'Get off the puddle first. Then look for where it came from.'],
      ['stalker', 'The Stalker', 30, 'It forgot how to stand up, and found it did not need to.', 'All fours, low and quick, and it leaps the last few metres.', 'Step aside when it crouches. It lands where you were.'],
      ['bomber', 'The Bomber', 20, 'It carries what killed it. There is some left.', 'It blows up when it is close to you, and when it dies.', 'Shoot it while it is still among its friends.'],
      ['riot', 'The Riot', 20, 'The last ones sent in. The armour held. They did not.', 'Bullets glance off the plates.', 'Aim over the collar.'] ] },
    { id: 'uninvited', num: 'II', name: 'The Uninvited', line: 'They did not come out of a grave.', coins: 900, kind: 'gear', item: 'helpinghand', pages: [
      ['hand', 'The Loose Hand', 20, 'Left, mostly.', 'They come in packs along the floor and jump for your face.', 'Shoot them as they run. If one is on you, knife it off.'],
      ['dummy', 'The Shop Dummy', 8, 'Size 38. The window has been empty for years.', 'It only moves while nobody is looking at it.', 'Look at it. The shell turns most bullets, the head does not.'],
      ['digger', 'The Digger', 8, 'No eyes, and a nose like a flower.', 'It goes under the floor and comes up where you stand.', 'When the ground shakes, be somewhere else.'],
      ['stitcher', 'The Stitcher', 6, 'She was very good at mending.', 'She stays behind the others and sews the dead ones up again.', 'Her first. Always her first.'],
      ['vigil', 'The Vigil', 6, 'Somebody has to sit up with the dead.', 'Inside the light of its candles bullets hardly hurt anybody.', 'Put it out, or draw the others out of the circle.'],
      ['thief', 'The Thief', 1, 'He was here for the silver before any of this.', 'He will not touch you. He runs, and he giggles.', 'Every hit shakes money out of the sack.'],
      ['turned', 'Someone You Knew', 1, 'You heard them shouting. You were busy.', 'Quick, and it knows you.', 'Get there in time next time.'] ] },
    { id: 'named', num: 'III', name: 'The Named', line: 'One comes with every third wave.', coins: 1500, kind: 'back', item: 'trophypole', pages: [
      ['butcher', 'The Butcher', 2, 'The shop is shut. He has not been told.', 'He charges, and from further off he hooks you and pulls you in.', 'Step out of the charge. He is stunned after it: that is when.'],
      ['screamer', 'The Screamer', 2, 'It was one long night, and she never stopped.', 'The scream hurts, slows you and calls the others.', 'Keep a wall between you, and shoot when she breathes in.'],
      ['bloater', 'The Bloater', 2, 'Nine weeks in the water.', 'He spits bile from afar, and he bursts when he dies.', 'Keep moving, and be far away at the end.'],
      ['abom', 'The Abomination', 2, 'Whoever was left over.', 'It leaps from a long way off and breaks the ground where it lands.', 'It has to get up again afterwards. Shoot it then.'],
      ['bride', 'The Hollow Bride', 2, 'He did come, in the end. She did not recognise him.', 'She is right behind you. Her wail drinks your life.', 'Keep turning, and keep away.'],
      ['bearer', 'The Pallbearer', 2, 'He has carried it so long that he has forgotten who is in it. They have not.', 'The coffin on his back stops bullets, and it opens. If he points at you, you are next.', 'Get out of his sight when he points. Shoot him from the front.'],
      ['puppeteer', 'The Puppeteer', 2, 'Follow the strings up. Something is holding them.', 'He pulls the others about, and sometimes you.', 'The first time he falls does not count.'] ] },
    { id: 'found', num: 'IV', name: 'Things Found', line: 'One on almost every map, and none of them on the map.', coins: 1500, kind: 'gear', item: 'thirdeye', eggs: true, pages: [
      ['mansion', 'The Last Dance', 1, 'A gramophone in the corner. Wind it, and the dead stop to listen.', 'In a corner of the house, something wants winding.'],
      ['school', 'An Apple for the Teacher', 1, 'Still crisp. Nobody has been here to eat it in years.', 'Somebody left something on a desk.'],
      ['forest', 'The Woods Let You Pass', 1, 'A ring of pale mushrooms. They wanted you to stand still, and you did.', 'A ring of pale caps. Stand in the middle and wait.'],
      ['town', 'It Was Watching You', 1, 'A garden gnome. Every time you looked away.', 'Look away and look back. It has turned round.'],
      ['sakura', 'A Slip of Paper', 1, 'The box gives everybody a fortune. It does not say whose.', 'A wooden box full of fortunes. Shake one out.'],
      ['abattoir', 'This Little Piggy', 1, 'Somebody here was saving up.', 'One pig in the place is still whole. Shoot it.'],
      ['asylum', 'Ward 13', 1, 'They kept your bed.', 'Something is ringing. Answer it.'],
      ['hellmouth', 'A Soul Set Free', 1, 'It left you its rage, which was all it had.', 'Something is behind bars that does not belong here.'],
      ['gehenna', 'It Skipped a Beat', 1, 'The big one stopped with it.', 'A small heart, keeping time with the big one.'],
      ['ravenmoor', 'Night Cola', 1, 'Ice cold. The machine still has power, and nobody knows from where.', 'One machine in the city is still lit.'],
      ['nattmark', "The Tomte's Porridge", 1, 'It was not for you, and something small has been following you since.', 'A bowl on a doorstep. It is not for you.'],
      ['kaltenberg', 'To You, With Love', 1, 'It knew your name.', 'There is a present with your name on it.'],
      ['slackwater', 'Room Service', 1, 'He rang to ask whether you had everything you needed.', 'A payphone by the harbour that rings when you walk past.'],
      ['juniper', 'Dear Santa', 1, 'He asked for everybody to come back. They all did.', 'A small red letterbox. Something is scratching inside.'],
      ['carnival', 'The Bell Rings', 1, 'Forty years it waited for somebody who could shoot a duck.', 'Five tin ducks, and then the bell.'] ] },
  ];
  const WHOLE = { coins: 3000, kind: 'back', item: 'deadbook' };
  const PAGE = {}; for (const c of CH) for (const p of c.pages) if (!c.eggs) PAGE[p[0]] = { c, p };

  // what only the book gives
  const ITEMS = [
    ['GEAR', { id: 'toetag', name: 'Toe Tag', price: 0, icon: '🏷️', sinister: true, earned: 'The Book of the Dead: finish The Parish' }],
    ['GEAR', { id: 'helpinghand', name: 'Helping Hand', price: 0, icon: '🖐️', sinister: true, earned: 'The Book of the Dead: finish The Uninvited' }],
    ['GEAR', { id: 'thirdeye', name: 'Third Eye', price: 0, icon: '👁️', zone: 'face', sinister: true, earned: 'The Book of the Dead: finish Things Found' }],
    ['BACK', { id: 'trophypole', name: 'Trophy Pole', price: 0, icon: '💀', sinister: true, earned: 'The Book of the Dead: finish The Named' }],
    ['BACK', { id: 'deadbook', name: 'Book of the Dead', price: 0, icon: '📕', sinister: true, earned: 'The Book of the Dead: finish every chapter' }],
  ];
  for (const [L, it] of ITEMS) SS[L].push(it);
  const itemName = (id) => ITEMS.find((i) => i[1].id === id)[1].name;

  const data = () => { const s = SS.Save.data, b = s.book || (s.book = { k: {}, pay: {} }); b.k = b.k || {}; b.pay = b.pay || {}; return b; };
  const have = (c, p) => (c.eggs ? (SS.Save.data.eggs && SS.Save.data.eggs[p[0]] ? 1 : 0) : Math.min(p[2], data().k[p[0]] || 0));
  const full = (c, p) => have(c, p) >= p[2];
  const count = (c) => c.pages.filter((p) => full(c, p)).length, done = (c) => count(c) >= c.pages.length;
  const give = (kind, id) => { const o = SS.Save.data.owned[kind]; if (o && !o.includes(id)) o.push(id); };

  const Book = SS.Book = {
    CH, WHOLE, itemName, count, done,
    total() { let n = 0, of = 0; for (const c of CH) { n += count(c); of += c.pages.length; } return [n, of]; },
    unread: () => data().nw || 0,
    kill(g, z) {
      const e = PAGE[z.type]; if (!e || g.mode.unranked) return; const b = data(), k = (b.k[z.type] || 0) + 1, [, name, goal] = e.p; b.k[z.type] = k; if (k !== 1 && k !== goal) return;
      if (k === 1 || k === goal) { b.nw = (b.nw || 0) + 1; SS.Prog.feat('book', '<i class="ft-bk"></i>', k >= goal ? 'PAGE FULL' : 'NEW PAGE', name, k >= goal ? `${count(e.c)} of ${e.c.pages.length} in ${e.c.name}` : `The Book of the Dead · full at ${goal}`); SS.Audio.bookPage(k >= goal); }
      this.check(g); SS.Save.save();
    },
    // pay every chapter that is full and not paid yet
    check(g) {
      const b = data(); let late = 1200; for (const c of CH) if (!b.pay[c.id] && done(c)) { b.pay[c.id] = 1; this.reward(g, c.coins, c.kind, c.item, `CHAPTER ${c.num} COMPLETE`, c.name, late); late += 2600; }
      if (!b.pay.whole && CH.every((c) => b.pay[c.id])) { b.pay.whole = 1; this.reward(g, WHOLE.coins, WHOLE.kind, WHOLE.item, 'THE BOOK IS FULL', 'Every page', late); }
    },
    reward(g, coins, kind, id, small, big, wait) {
      SS.Save.data.coins += coins; if (g && g.pg) g.pg.coins += coins; give(kind, id); if (g) (g.got || (g.got = [])).push(itemName(id)); SS.Save.save();
      setTimeout(() => { SS.Prog.feat('book big', '<i class="ft-bk"></i>', small, big, `+${fmt(coins)} ¢ · ${itemName(id)} is in your Wardrobe`); SS.Audio.pgRank(); }, wait);
    },
    near() {
      const L = []; for (const c of CH) {
        if (c.eggs || done(c)) continue; const n = count(c), of = c.pages.length;
        if (of - n <= 2 && n) L.push({ kind: 'book', k: (n + 0.5) / of, icon: '<i class="ft-bk"></i>', title: itemName(c.item), sub: `Chapter ${c.num}, ${c.name}`, left: `${of - n} more page${of - n > 1 ? 's' : ''}`, go: 'book', arg: c.id });
        for (const p of c.pages) { const h = have(c, p); if (h && h < p[2]) L.push({ kind: 'page', k: h / p[2], icon: '<i class="ft-bk"></i>', title: p[1], sub: 'A page in the Book of the Dead', left: `${p[2] - h} more kill${p[2] - h > 1 ? 's' : ''}`, go: 'book', arg: c.id }); }
      }
      return L;
    },

    // ---------- the open book ----------
    render(body, api) {
      const b = data(); if (b.nw) { b.nw = 0; SS.Save.save(); } const c = CH.find((x) => x.id === api.ch) || CH[0], pg = c.pages.find((p) => p[0] === api.pg) || c.pages.find((p) => have(c, p) && !full(c, p)) || c.pages.find((p) => have(c, p)) || c.pages[0], [n, of] = this.total();
      const pic = (p, cls = '') => (c.eggs ? `<img class="on now ${cls}" src="${(SS.Sky && SS.Sky.card(p[0])) || ''}" alt="">` : `<img class="${cls}" data-look="dead:${p[0]}" alt="">`);
      const h = have(c, pg), f = full(c, pg), k = h / pg[2], known = h > 0, mapName = c.eggs ? (SS.MAPS.find((m) => m.id === pg[0]) || {}).name : '';
      const say = c.eggs ? (known ? `<p class="bk-lead">${pg[3]}</p>` : `<p class="bk-lead">${pg[4]}</p><p class="bk-hid">Find it and the page writes itself.</p>`)
        : known ? `<p class="bk-lead">${pg[3]}</p>${k >= 0.34 || f ? `<h5>What it does</h5><p>${pg[4]}</p>` : '<h5>What it does</h5><p class="bk-hid">Kill a few more to find out.</p>'}${f ? `<h5>What to do about it</h5><p>${pg[5]}</p>` : '<h5>What to do about it</h5><p class="bk-hid">The page says so when it is full.</p>'}`
          : `<p class="bk-hid">Nothing is written here yet. You have not killed one.</p>`;
      const open = c.eggs ? `<div class="bk-n">${mapName}</div>` : `<div class="bk-n">${fmt(data().k[pg[0]] || 0)} killed${f ? '' : ` <span>of ${pg[2]}</span>`}</div>`;
      body.innerHTML = `<div class="bk"><nav class="bk-ch">${CH.map((x) => `<button class="${x === c ? 'on' : ''}${done(x) ? ' done' : ''}" data-ch="${x.id}"><i>${x.num}</i><span>${x.name}</span><em>${count(x)}/${x.pages.length}</em></button>`).join('')}<p>${n} of ${of} pages</p></nav>
        <div class="bk-open"><div class="bk-l"><div class="bk-plate${known ? '' : ' dark'}${c.eggs ? ' sky' : ''}">${pic(pg)}${f ? '<b class="bk-stamp">Buried</b>' : ''}</div>${open}<div class="bk-bar"><i style="width:${(k * 100).toFixed(1)}%"></i></div></div>
        <div class="bk-r"><small>Chapter ${c.num}, page ${c.pages.indexOf(pg) + 1}</small><h3>${known ? pg[1] : c.eggs ? mapName : 'Unknown'}</h3>${say}</div></div>
        <div class="bk-strip">${c.pages.map((p) => `<button class="${p === pg ? 'on' : ''}${have(c, p) ? '' : ' dark'}${full(c, p) ? ' full' : ''}" data-pg="${p[0]}" title="${have(c, p) ? p[1] : c.eggs ? (SS.MAPS.find((m) => m.id === p[0]) || {}).name : 'Unknown'}">${pic(p)}</button>`).join('')}</div>
        <p class="bk-pay${done(c) ? ' got' : ''}">${done(c) ? `Chapter full. <b>${itemName(c.item)}</b> is in your Wardrobe.` : `Fill the chapter: <b>+${fmt(c.coins)} ¢</b> and <b>${itemName(c.item)}</b>, which no shop sells.`} ${b.pay.whole ? '' : `The whole book: <b>+${fmt(WHOLE.coins)} ¢</b> and <b>${itemName(WHOLE.item)}</b>.`}</p></div>`;
      if (SS.Pics) SS.Pics.fill(body);
      body.querySelectorAll('[data-ch]').forEach((e) => e.addEventListener('click', () => { SS.Audio.bookPage(); api.pick(e.dataset.ch, null); }));
      body.querySelectorAll('[data-pg]').forEach((e) => e.addEventListener('click', () => { SS.Audio.bookPage(); api.pick(c.id, e.dataset.pg); }));
    },
  };
  Object.assign(SS.Audio, {
    bookPage(big) { // a heavy leaf turned over
      if (!this.ctx) return; const o = this.bus(0, 0.25); this.burst(0, 0.3, 0.13, o, { color: 'pink', type: 'bandpass', f0: 900, f1: 3400, q: 0.7, atk: 0.09 }); this.burst(0.22, 0.09, 0.12, o, { color: 'pink', type: 'bandpass', f0: 2600, f1: 700, q: 0.8, atk: 0.004 }); this.thump(0.27, 0.12, o, 120);
      if (big) { this.sub(0.28, 90, 45, 0.7, 0.24, o); [0, 3, 7].forEach((s, i) => this.tine(294 * Math.pow(2, s / 12), this.ctx.currentTime + 0.3 + i * 0.09, 0.05, o, 1.4)); }
    },
  });

  // ====================================================================================================================
  // The five things (head space: eyes at y 0.022, crown at 0.14, face toward +z; back items in the chest's space)
  // ====================================================================================================================
  const K = SS.trinketKit; if (!K) return; const { GEAR_X, BACK_X, geo } = K, MC = {}, mat = (k, f) => MC[k] || (MC[k] = f()), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const std = (c, r = 0.8, ex) => mat('s' + c + r + (ex ? JSON.stringify(ex) : ''), () => SS.std(c, null, r, ex)), metal = (c, r = 0.4) => std(c, r, { metalness: 0.85 });
  const texM = (k, w, h, draw, r = 0.8, ex) => mat('t' + k, () => SS.std(0xffffff, SS.tex(w, h, draw), r, ex));
  const basic = (c, op = 1, add) => mat('b' + c + op + (add ? 1 : 0), () => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1 || !!add, opacity: op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !add }));
  const put = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
  const grp = (p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(s); p.add(g); return g; };
  const BALL = () => geo('bkBall', () => new THREE.SphereGeometry(1, 16, 12)), CYL = () => geo('bkCyl', () => new THREE.CylinderGeometry(1, 1, 1, 14)), now = () => performance.now() / 1000;
  const flesh = () => texM('deadflesh', 128, 128, (x, w, h) => { x.fillStyle = '#7f877a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = ['rgba(70,82,74,0.25)', 'rgba(120,70,80,0.18)', 'rgba(160,165,140,0.2)'][i % 3]; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 14, 0, 7); x.fill(); } x.strokeStyle = 'rgba(60,70,110,0.35)'; for (let i = 0; i < 7; i++) { x.beginPath(); let a = Math.random() * w, b = 0; x.moveTo(a, b); while (b < h) { a += Math.random() * 16 - 8; b += 14; x.lineTo(a, b); } x.stroke(); } }, 0.62);
  // an eye that looks about and blinks: the ball, its lids, and what it does
  function eye(p, r, lid) {
    const g = grp(p), ball = grp(g); put(ball, BALL(), texM('eyeW', 128, 64, (x, w, h) => { x.fillStyle = '#e8e0cc'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(170,20,24,0.55)'; for (let i = 0; i < 26; i++) { x.lineWidth = 0.6 + Math.random(); x.beginPath(); let a = Math.random() * w, b = Math.random() * h; x.moveTo(a, b); for (let k = 0; k < 5; k++) { a += Math.random() * 12 - 6; b += Math.random() * 10 - 5; x.lineTo(a, b); } x.stroke(); } }, 0.16), 0, 0, 0, 0, 0, 0, r);
    put(ball, BALL(), std(0x9a1a10, 0.2), 0, 0, r * 0.62, 0, 0, 0, r * 0.52, r * 0.52, r * 0.42); put(ball, BALL(), std(0x030202, 0.1), 0, 0, r * 0.84, 0, 0, 0, r * 0.2, r * 0.3, r * 0.24); put(ball, BALL(), basic(0xffffff), r * 0.24, r * 0.26, r * 0.96, 0, 0, 0, r * 0.07);
    const LG = geo('bkLid', () => new THREE.SphereGeometry(1, 18, 8, 0, PI * 2, 0, PI / 2)), up = put(g, LG, lid, 0, 0, 0, 0, 0, 0, r * 1.1), dn = put(g, LG, lid, 0, 0, 0, PI, 0, 0, r * 1.1); let tx = 0, ty = 0, next = 0, blink = 2;
    up.onBeforeRender = () => { const t = now(); if (t > next) { next = t + 0.5 + Math.random() * 2.2; tx = (Math.random() - 0.5) * 1.1; ty = (Math.random() - 0.5) * 0.6; } ball.rotation.y += (tx - ball.rotation.y) * 0.2; ball.rotation.x += (ty - ball.rotation.x) * 0.2; if (t > blink + 0.22) blink = t + 1.4 + Math.random() * 4; const k = t > blink ? Math.sin(clamp((t - blink) / 0.22, 0, 1) * PI) : 0; up.rotation.x = -0.72 + k * 0.86; dn.rotation.x = PI + 0.8 - k * 0.6; };
    return g;
  }
  GEAR_X.toetag = (g) => { // tied through the ear with butcher's string
    const card = texM('toetag', 128, 224, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#cdb383'; x.beginPath(); x.moveTo(26, 0); x.lineTo(w - 26, 0); x.lineTo(w, 30); x.lineTo(w, h); x.lineTo(0, h); x.lineTo(0, 30); x.fill(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(90,60,30,${Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 2); } x.fillStyle = 'rgba(110,10,14,0.75)'; x.beginPath(); x.arc(104, 196, 20, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(w / 2, 22, 8, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.strokeStyle = '#8a1a14'; x.lineWidth = 4; x.beginPath(); x.arc(w / 2, 22, 12, 0, 7); x.stroke(); x.fillStyle = '#1c1410'; x.textAlign = 'center'; x.font = '700 22px "Special Elite", monospace'; x.fillText('MORGUE', w / 2, 66); x.font = '15px "Special Elite", monospace'; ['NAME', 'CAUSE', 'DATE'].forEach((s, i) => { x.textAlign = 'left'; x.fillText(s, 10, 98 + i * 36); x.fillRect(10, 118 + i * 36, w - 20, 1.6); }); x.font = 'italic 700 19px "Segoe Script", cursive'; x.fillStyle = '#23307a'; x.fillText('not yet', 58, 150); }, 0.9, { side: THREE.DoubleSide, alphaTest: 0.4 });
    const str = std(0xc8b894, 0.95), h = grp(g, 0.093, 0.012, -0.002); put(h, geo('bkLoop', () => new THREE.TorusGeometry(0.016, 0.0018, 5, 16)), str, 0, -0.006, 0, 0, 0.4, 0); const sw = grp(h, 0.004, -0.022, 0); put(sw, CYL(), str, 0, -0.012, 0, 0, 0, 0, 0.0014, 0.026, 0.0014);
    const c = put(sw, geo('bkTag', () => new THREE.PlaneGeometry(0.046, 0.08)), card, 0, -0.062, 0, 0, 0.55, 0); c.onBeforeRender = () => { const t = now(); sw.rotation.z = 0.06 + Math.sin(t * 1.7) * 0.12; sw.rotation.x = Math.sin(t * 1.2 + 1) * 0.1; c.rotation.y = 0.55 + Math.sin(t * 0.8) * 0.5; };
  };
  GEAR_X.helpinghand = (g) => { // somebody's, holding on
    const sk = flesh(), nail = std(0x3a3430, 0.35), blood = std(0x5a0608, 0.22), bone = std(0xd8ccb0, 0.6), h = grp(g, 0.004, 0.142, -0.02, 0.16, 0.2, 0.04), fing = [];
    put(h, geo('bkPalm', () => { const b = new THREE.SphereGeometry(1, 18, 12), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y < 0 ? y * 0.5 : y); } b.computeVertexNormals(); return b; }), sk, 0, 0.012, 0, 0, 0, 0, 0.047, 0.021, 0.05);
    const seg = (p, L, r) => { put(p, BALL(), sk, 0, 0, 0, 0, 0, 0, r * 1.06); put(p, CYL(), sk, 0, 0, L / 2, PI / 2, 0, 0, r, L, r); return grp(p, 0, 0, L); };
    [-0.033, -0.011, 0.011, 0.032].forEach((x, i) => { const L = [0.03, 0.034, 0.032, 0.026][i], r = 0.0098, a = grp(h, x, 0.011, 0.04, 0.32, x * 4, 0), b = seg(a, L, r); b.rotation.x = 0.62; const c = seg(b, L * 0.8, r * 0.92); c.rotation.x = 0.52; const d = seg(c, L * 0.55, r * 0.84); put(d, BALL(), sk, 0, 0, 0, 0, 0, 0, r * 0.84); put(d, BALL(), nail, 0, r * 0.52, 0.002, 0.2, 0, 0, r * 0.62, r * 0.3, r * 0.85); fing.push([a, b, i]); });
    { const a = grp(h, 0.04, 0.004, 0.0, 0.5, 1.15, 0), b = seg(a, 0.034, 0.0112); b.rotation.x = 0.7; const c = seg(b, 0.026, 0.01); put(c, BALL(), sk, 0, 0, 0, 0, 0, 0, 0.0095); put(c, BALL(), nail, 0, 0.0055, 0.002, 0.2, 0, 0, 0.007, 0.003, 0.0085); }
    const w = grp(h, 0, 0.012, -0.045, -0.35, 0, 0); put(w, CYL(), sk, 0, 0, -0.02, PI / 2, 0, 0, 0.027, 0.055, 0.021); put(w, CYL(), blood, 0, 0, -0.049, PI / 2, 0, 0, 0.0255, 0.004, 0.0195); for (const s of [-1, 1]) { put(w, CYL(), bone, s * 0.009, 0, -0.056, PI / 2, 0, 0, 0.0055, 0.024, 0.0055); } for (let i = 0; i < 4; i++) put(w, BALL(), blood, (i - 1.5) * 0.012, -0.018 - (i % 2) * 0.006, -0.048, 0, 0, 0, 0.0036, 0.009 + (i % 2) * 0.005, 0.0036);
    fing[0][0].children[0].onBeforeRender = () => { const t = now(), u = t % 7; for (const [a, b, i] of fing) { const k = u < 1.5 ? Math.max(0, Math.sin((u - i * 0.09) * 13)) * Math.max(0, 1 - u / 1.5) : 0; a.rotation.x = 0.32 - k * 0.4 + Math.sin(t * 0.9 + i) * 0.02; b.rotation.x = 0.62 + k * 0.12; } }; // it drums its fingers, thinking
  };
  GEAR_X.thirdeye = (g) => { const lid = std(0x6a3038, 0.5), h = grp(g, 0, 0.082, 0.0905, -0.3, 0, 0); put(h, geo('bkSock', () => new THREE.TorusGeometry(0.0185, 0.0048, 8, 24)), std(0x5a1a20, 0.4), 0, 0, 0.001, 0, 0, 0, 1.12, 0.92, 1); const e = eye(h, 0.0165, lid); e.position.z = -0.001; for (let i = 0; i < 3; i++) put(h, BALL(), std(0x6a0608, 0.15), -0.008 + i * 0.008, -0.021 - (i % 2) * 0.008, 0.003, 0, 0, 0, 0.0016, 0.006 + (i % 2) * 0.007, 0.0016); };
  const straps = (c) => { for (const s of [-1, 1]) put(c.root, geo('bkStrap', () => new THREE.TorusGeometry(0.124, 0.006, 4, 18, PI).rotateY(PI / 2).scale(3, 1, 1)), c.B.leather, s * 0.1, -0.01, 0, 0, 0, 0, 1, 1, c.fem ? 0.88 : 1); };
  function skull(p, m, horns) { const dk = basic(0x050303); put(p, BALL(), m, 0, 0.012, -0.006, 0, 0, 0, 0.062, 0.06, 0.07); put(p, BALL(), m, 0, -0.028, 0.026, 0, 0, 0, 0.042, 0.032, 0.036); put(p, K.BOX(), m, 0, -0.058, 0.026, 0.12, 0, 0, 0.056, 0.02, 0.044); for (const s of [-1, 1]) { put(p, BALL(), dk, s * 0.024, 0, 0.05, 0, 0, 0, 0.0155, 0.0165, 0.012); put(p, BALL(), m, s * 0.043, -0.02, 0.03, 0, 0, 0, 0.016, 0.013, 0.02); if (horns) put(p, geo('bkHorn', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.045, 0.02, 0), V(0.075, 0.065, 0.01), V(0.068, 0.12, 0.024)]), 12, 0.0095, 7)), std(0x2a221c, 0.6), s * 0.045, 0.042, 0, 0, s < 0 ? PI : 0, 0); } put(p, geo('bkNose', () => new THREE.ConeGeometry(0.009, 0.018, 4)), dk, 0, -0.024, 0.06); for (let i = 0; i < 6; i++) put(p, K.BOX(), m, -0.02 + i * 0.008, -0.044, 0.057, 0, 0, 0, 0.006, 0.011, 0.006); }
  BACK_X.trophypole = (c) => { // three of them, on a pole, one still lit
    const { root, bz } = c, wood = std(0x3a2618, 0.9), bone = texM('oldbone', 64, 64, (x, w, h) => { x.fillStyle = '#c8b993'; x.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(80,56,30,${Math.random() * 0.3})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 0, 7); x.fill(); } }, 0.75), rope = std(0x8a744c, 0.95), iron = metal(0x3a3634, 0.6), h = grp(root, 0.05, 0.02, bz - 0.06, -0.05, 0, -0.16);
    put(h, CYL(), wood, 0, 0, 0, 0, 0, 0, 0.0125, 0.98, 0.0125); for (const y of [0.31, 0.12, -0.06]) put(h, geo('bkRope', () => new THREE.TorusGeometry(0.0155, 0.0055, 6, 14).rotateX(PI / 2)), rope, 0, y, 0);
    skull(grp(h, 0, 0.5, 0.004, 0.05, PI + 0.15, 0.05, 1.05), bone, true); skull(grp(h, -0.075, 0.285, -0.014, 0.1, PI - 0.4, 0.22, 0.88), bone); skull(grp(h, 0.07, 0.16, -0.016, 0.12, PI + 0.5, -0.2, 0.84), bone);
    const cd = grp(h, 0, 0.575, 0); put(cd, CYL(), std(0xe2d6ba, 0.6), 0, 0.02, 0, 0, 0, 0, 0.013, 0.05, 0.013); const fl = put(cd, BALL(), basic(0xffb050, 0.95), 0, 0.062, 0, 0, 0, 0, 0.006, 0.015, 0.006), ha = put(cd, BALL(), basic(0xff8a30, 0.22, true), 0, 0.062, 0, 0, 0, 0, 0.04); fl.castShadow = ha.castShadow = false;
    fl.onBeforeRender = () => { const t = now(), k = 1 + Math.sin(t * 17) * 0.12 + Math.sin(t * 41) * 0.08; fl.scale.set(0.006, 0.015 * k, 0.006); fl.position.x = Math.sin(t * 6) * 0.0015; ha.scale.setScalar(0.04 * k); };
    const hk = grp(h, 0.02, -0.14, -0.016); put(hk, geo('bkHook', () => new THREE.TorusGeometry(0.035, 0.0055, 7, 20, PI * 1.35)), iron, 0, -0.06, 0, 0, 0, 2.6); put(hk, CYL(), iron, 0, 0, 0, 0, 0, 0, 0.004, 0.075, 0.004); hk.children[0].onBeforeRender = () => { hk.rotation.z = Math.sin(now() * 1.8) * 0.16; }; straps(c);
  };
  BACK_X.deadbook = (c) => { // it is heavy, it is chained, and it is awake
    const { root, bz } = c, hide = texM('bookhide', 256, 256, (x, w, h) => { x.fillStyle = '#4a1512'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '10,2,2' : '150,60,44'},${Math.random() * 0.16})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); x.fill(); } x.strokeStyle = 'rgba(214,168,84,0.75)'; x.lineWidth = 5; x.strokeRect(18, 18, w - 36, h - 36); x.lineWidth = 2; x.strokeRect(28, 28, w - 56, h - 56); x.strokeStyle = 'rgba(20,4,4,0.8)'; x.lineWidth = 3; for (const [a, b, l] of [[60, 200, 40], [150, 60, 46], [190, 180, 30]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + l, b + 12); x.stroke(); for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(a + k * l / 5, b - 5 + k * 2); x.lineTo(a + k * l / 5 + 3, b + 9 + k * 2); x.stroke(); } } }, 0.62);
    const leaf = texM('bookleaf', 64, 64, (x, w, h) => { x.fillStyle = '#c9b88e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) { x.fillStyle = `rgba(70,46,20,${0.15 + Math.random() * 0.35})`; x.fillRect(0, i * 2, w, 0.9); } }, 0.95), iron = metal(0x4a4642, 0.5), brass = metal(0xb08a48, 0.35), B = K.BOX(), h = grp(root, 0, -0.03, bz - 0.062, 0, 0, 0.05);
    const pages = put(h, B, leaf, 0.006, 0, 0, 0, 0, 0, 0.25, 0.33, 0.056), lit = put(h, B, basic(0xff3a18, 0.5, true), 0.012, 0, 0, 0, 0, 0, 0.253, 0.332, 0.02); lit.castShadow = false; put(h, B, hide, 0, 0, 0.033, 0, 0, 0, 0.272, 0.35, 0.011); const cov = grp(h, -0.136, 0, -0.03), cv = put(cov, B, hide, 0.136, 0, -0.004, 0, 0, 0, 0.272, 0.35, 0.011); put(h, CYL(), hide, -0.132, 0, 0, 0, 0, 0, 0.022, 0.35, 0.038);
    for (const y of [-0.12, -0.04, 0.04, 0.12]) put(h, geo('bkBand', () => new THREE.TorusGeometry(0.0255, 0.0045, 6, 16).rotateX(PI / 2)), brass, -0.132, y, 0, 0, 0, 0, 1, 1, 1.55); for (const a of [-1, 1]) for (const b of [-1, 1]) put(cov, B, brass, 0.136 + a * 0.116, b * 0.155, -0.011, 0, 0, PI / 4, 0.045, 0.045, 0.006);
    const e = eye(grp(cov, 0.136, 0.01, -0.012, 0, PI, 0), 0.036, std(0x3a0e0e, 0.55)); put(e, geo('bkRim', () => new THREE.TorusGeometry(0.042, 0.007, 8, 28)), brass, 0, 0, 0.002);
    const link = geo('bkLink', () => new THREE.TorusGeometry(0.0105, 0.0031, 6, 12).scale(1, 1.5, 1)); for (const s of [-1, 1]) for (let i = -6; i <= 6; i++) { if (Math.abs(i) < 2) continue; put(h, link, iron, i * 0.0225, s * i * 0.0258, -0.046, i % 2 ? PI / 2 : 0, i % 2 ? 0.7 * s : 0, -s * 0.72); } // two chains across it, crossing behind the eye
    cv.onBeforeRender = () => { const t = now(), k = Math.max(0, Math.sin(t * 0.7)) ** 6; cov.rotation.y = k * 0.075; lit.material.opacity = 0.18 + k * 0.6 + Math.sin(t * 9) * 0.04; }; pages.name = 'pages'; straps(c);
  };
})(window.SS);
