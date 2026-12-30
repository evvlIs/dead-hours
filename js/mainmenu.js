// DEAD HOURS — the main menu: a bar across the top with PLAY in the middle of it, and the four of you standing under it.
// Items open a dialog over the running scene, or a short list that drops out of the bar. Arrow keys, Enter and Esc work everywhere.
//   SS.MainMenu.init(api)         js/main.js hands over what the menu may do: { open(tab, arg), start(map, opts), closed(), sv, act }
//   SS.MainMenu.refresh()         names, coins, the room and the dots on the list again
//   SS.MainMenu.renderPlay(body)  the maps as photographs over the whole page, the mode as a card beside them
//   SS.MainMenu.loading(def, o)   the loading screen: the same film, now showing
(function (SS) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = (id) => document.getElementById(id), fmt = (n) => Math.round(n).toLocaleString('en-US');
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const N = () => SS.Net, room = () => !!(N() && N().active), guest = () => room() && !N().isHost, sv = () => SS.Save.data;
  const mapOf = (id) => SS.MAPS.find((m) => m.id === id), modeOf = (id) => SS.MODES.find((m) => m.id === id) || SS.MODES[0], open = (m) => (sv().bestWave || 0) >= m.unlock;
  let api = null, root = null, cur = 0, sub = null, L = [];

  // ====================================================================================================================
  // The bar. at: 'l' left of PLAY, 'm' the plate in the middle, 'r' right of it
  // ====================================================================================================================
  function items() {
    const out = [], go = (t, a) => () => api.open(t, a);
    if (guest()) out.push({ at: 'm', t: `Room ${N().code}`, tag: `${N().count()} of 4`, go: go('online') });
    else {
      out.push({ at: 'm', t: 'Play', fs: 1, go: go('play') });
      if (room()) out.push({ at: 'l', t: `Room ${N().code}`, n: N().count(), go: go('online') });
      if (room()) out.push({ at: 'l', t: 'Custom game', go: go('custom') });
      if (room() && SS.Grave) out.push({ at: 'l', t: 'Be the Dead', go: () => { sv().mode = 'grave'; api.open('play'); } });
    }
    if (!room()) {
      const q = SS.Nightly && SS.Nightly.tonight(), S = SS.Nightly && SS.Nightly.state(); const alt = []; if (SS.LongNight) alt.push({ t: 'The Long Night', tag: SS.LongNight.tag(), dot: !SS.LongNight.state().n, fs: 1, go: go('long') }); if (q) alt.push({ t: 'Nightly run', tag: S.w ? `wave ${S.w} tonight` : 'new tonight', dot: !S.n, fs: 1, go: go('nightly') });
      if (SS.Custom) alt.push({ t: 'Custom game', fs: 1, go: go('custom') });
      if (SS.Grave) alt.push({ t: 'Be the Dead', fs: 1, go: () => { sv().mode = 'grave'; api.open('play'); } });
      out.push({ at: 'l', t: 'More modes', dot: (!!q && !S.n) || (SS.LongNight && !SS.LongNight.state().n), sub: alt });
      out.push({ at: 'l', t: 'Online', sub: [{ t: 'Create a room', fs: 1, go: go('online', 'create') }, { t: 'Find a room', fs: 1, go: go('online', 'find') }, { t: 'Join with a code', fs: 1, go: go('online', 'join') }] });
    }
    const news = SS.Prog && SS.Prog.news(), pages = SS.Book ? SS.Book.unread() : 0, bt = SS.Book ? SS.Book.total() : [0, 0], mt = SS.Mastery ? SS.Mastery.total() : [0, 0];
    out.push({ at: 'l', t: 'Progress', dot: news || pages > 0, sub: [{ t: 'Contracts and rank', dot: news, go: go('contracts') }, { t: 'Leaderboards', go: go('boards') }, { t: 'Weapon mastery', tag: `${mt[0]} of ${mt[1]}`, go: go('mastery') }, { t: 'Book of the Dead', tag: `${bt[0]} of ${bt[1]}`, dot: pages > 0, go: go('book') }] });
    if (!room() && api.home) out.push({ at: 'l', t: 'Safe room', fs: 1, snd: 'uiGo', go: () => api.home() });
    out.push({ at: guest() ? 'l' : 'r', t: 'Wardrobe', go: go('wardrobe') });
    out.push({ at: 'r', t: 'Shop', go: go('shop') });
    out.push({ at: 'r', t: 'Perks', go: go('upgrades') });
    out.push({ at: 'r', t: 'Options', dot: SS.Manual && SS.Manual.unread(), go: go('settings') }); // (what is new, how to play and the account are pages in there)
    return ['l', 'm', 'r'].flatMap((a) => out.filter((x) => x.at === a));
  }
  const label = (x) => `<span>${esc(x.t)}${x.dot ? '<i class="mm-dot"></i>' : ''}${x.n ? `<i class="mm-n">${x.n}</i>` : ''}</span>${x.tag ? `<small>${esc(x.tag)}</small>` : ''}`;
  let sig = '';
  function refresh() {
    if (!root) return; L = items(); $('menu').classList.toggle('inroom', room()); const s = sv(), key = JSON.stringify(L.map((x) => [x.t, x.tag, x.dot, x.n, x.sub && x.sub.map((y) => [y.t, y.tag, y.dot])]));
    if (key !== sig) { sig = key; const was = sub; closeSub(true); const mid = main(), B = (a) => L.map((x, i) => (x.at === a ? `<li style="--i:${Math.abs(i - mid)}"><button data-i="${i}"${x.snd ? ` data-snd="${x.snd}"` : ''}${x.sub ? ' aria-haspopup="true"' : ''} class="mm-b${a === 'm' ? ' mm-go' : ''}${x.sub ? ' has' : ''}">${label(x)}</button></li>` : '')).join(''); $('mmList').innerHTML = `<ul class="mm-l">${B('l')}</ul><ul class="mm-c">${B('m')}</ul><ul class="mm-r">${B('r')}</ul>`; if (cur < 0 || cur >= L.length) cur = mid; mark(cur); if (was !== null && L[was] && L[was].sub) openSub(was); }
    const P = SS.Prog && SS.Prog.data(), nm = N() ? N().me().name : 'Survivor';
    const lv = SS.Prestige ? SS.Prestige.level() : 0; $('mmProf').innerHTML = `${P ? SS.Prog.emblem(P.rank, P.circle, 104) : ''}<span class="mp-l"><b>${SS.Prestige ? SS.Prestige.name(nm, lv) : esc(nm)}</b>${P ? `<em>Rank <strong>${P.rank}</strong><i></i><span>${lv ? `Prestige ${SS.Prestige.ROMAN[lv]}` : SS.Prog.rankName(P.rank)}</span></em>` : ''}</span><u><s style="width:${P ? (P.rank >= SS.Prog.MAX_RANK ? 100 : (P.xp / SS.Prog.need(P.rank)) * 100).toFixed(1) : 0}%"></s></u>`;
    $('mmCoins').innerHTML = `<em title="Coins"><q>¢</q><strong>${fmt(s.coins)}</strong></em>${P && P.keys ? `<em title="Free chests"><svg viewBox="0 0 26 12" aria-hidden="true"><path d="M6 .8a5.2 5.2 0 1 0 5 6.7h6.2v3h3v-3h2.2v2.3h2.8V4.5H11A5.2 5.2 0 0 0 6 .8Zm0 3.2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" fill="currentColor"/></svg><strong>${P.keys}</strong></em>` : ''}`;
    tonight();
  }
  // low on the right: tonight's run
  let tk = '';
  function tonight() {
    const el = $('mmNight'); if (!SS.Nightly) return; el.classList.toggle('hidden', room()); const q = SS.Nightly.tonight(), S = SS.Nightly.state(), key = q.day + S.s + S.w + S.n; if (key === tk) return; tk = key;
    const t = SS.MUTATORS.find((x) => x.id === q.twist); const N2 = mapOf(q.map).name; el.innerHTML = `<small>Tonight's run</small><b style="--n:${N2.length}">${esc(N2)}</b><em>${esc(SS.WEAPONS[q.type].name)}<i></i>${esc(t.name.toLowerCase())}</em>${S.s ? SS.Nightly.medal(S.s, 44) : ''}`;
  }

  const main = () => L.findIndex((x) => x.at === 'm');
  function mark(i, focus) { cur = i; root.querySelectorAll('.mm-b').forEach((b) => { const me = +b.dataset.i === i; b.classList.toggle('on', me); if (me && focus) b.focus({ preventScroll: true }); }); }
  function openSub(i, focus) {
    closeSub(true); const x = L[i], b = root.querySelector(`[data-i="${i}"]`); if (!x || !x.sub || !b) return; sub = i; mark(i); const el = document.createElement('ul'); el.id = 'mmSub'; el.innerHTML = x.sub.map((y, k) => `<li style="--i:${k}"><button data-s="${k}">${label(y)}</button></li>`).join(''); b.setAttribute('aria-expanded', 'true'); b.classList.add('open');
    $('mm').appendChild(el); { const r = b.getBoundingClientRect(), p = $('mm').getBoundingClientRect(), k = p.width / $('mm').offsetWidth || 1, w = el.offsetWidth, mid = ((r.left + r.right) / 2 - p.left) / k; el.style.top = ((r.bottom - p.top) / k).toFixed(0) + 'px'; el.style.left = clamp(mid - w / 2, 8, $('mm').offsetWidth - w - 8).toFixed(0) + 'px'; } // drops out of the bar, under its word
    el.querySelectorAll('button').forEach((e) => { const y = x.sub[+e.dataset.s]; e.addEventListener('mouseenter', () => markSub(+e.dataset.s)); e.addEventListener('focus', () => { markSub(+e.dataset.s); }); e.addEventListener('click', () => run(y)); }); if (focus) { const f = el.querySelector('button'); f.focus({ preventScroll: true }); }
  }
  const markSub = (k) => { document.querySelectorAll('#mmSub button').forEach((b, i) => b.classList.toggle('on', i === k)); };
  function closeSub(quiet) { const el = $('mmSub'); if (el) el.remove(); if (root) root.querySelectorAll('.open').forEach((b) => { b.classList.remove('open'); b.removeAttribute('aria-expanded'); }); const was = sub; sub = null; if (was !== null && !quiet) mark(was, true); return was !== null; }
  function run(x) { SS.Audio.init(); if (x.fs && SS.Touch) SS.Touch.fullscreen(); x.go(); } // (whatever leads into a match fills the screen)

  const free = () => api && api.closed();
  function key(e) {
    if (e.defaultPrevented || !free() || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return; const k = e.key;
    const snd = () => SS.Audio.uiHover && SS.Audio.uiHover();
    if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); snd(); closeSub(true); const n = L.length; mark((cur + (k === 'ArrowRight' ? 1 : -1) + n) % n, true); }
    else if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault(); snd(); const d = k === 'ArrowDown' ? 1 : -1;
      if (sub !== null) { const B = [...document.querySelectorAll('#mmSub button')], i = B.indexOf(document.activeElement); if (d < 0 && i <= 0) closeSub(); else B[Math.min(B.length - 1, i + d)].focus({ preventScroll: true }); }
      else if (d > 0 && L[cur] && L[cur].sub) openSub(cur, true);
    }
    else if (k === 'Escape' && sub !== null) { e.preventDefault(); e.stopImmediatePropagation(); SS.Audio.uiClick(); closeSub(); }
    else if (k === 'Enter' && document.activeElement === document.body && L[cur]) { e.preventDefault(); if (L[cur].sub) openSub(cur, true); else run(L[cur]); }
  }

  function init(a) {
    api = a; root = document.createElement('div'); root.id = 'mmRoot'; root.innerHTML = `<nav id="mm" aria-label="Main menu"><div id="mmList"></div><button id="mmCoins" title="Your coins"></button></nav><button id="mmProf" title="Your rank and contracts"></button><button id="mmNight" title="The Nightly Run"></button>`;
    const m = $('menu'); m.insertBefore(root, $('vault'));
    $('mmList').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i, x = L[i]; mark(i); if (x.sub) { SS.Audio.init(); if (sub === i) closeSub(true); else openSub(i, e.detail === 0); } else run(x); });
    let hv = 0; $('mmList').addEventListener('mouseover', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i; if (i === cur && b.classList.contains('on')) return; mark(i); clearTimeout(hv); if (matchMedia('(hover: hover)').matches) hv = setTimeout(() => { if (cur !== i || !free()) return; if (L[i] && L[i].sub) { if (sub !== i) openSub(i); } else if (sub !== null) { closeSub(true); mark(i); } }, 110); });
    $('mmList').addEventListener('focusin', (e) => { const b = e.target.closest('[data-i]'); if (b) mark(+b.dataset.i); });
    let lv = 0; $('mm').addEventListener('mouseleave', () => { clearTimeout(hv); lv = setTimeout(() => { if (sub !== null) closeSub(true); mark(main()); }, 380); }); $('mm').addEventListener('mouseenter', () => clearTimeout(lv));
    addEventListener('pointerdown', (e) => { if (sub !== null && !e.target.closest('#mm')) closeSub(true); });
    $('mmCoins').addEventListener('click', () => { SS.Audio.init(); api.open('shop'); });
    $('mmProf').addEventListener('click', () => { SS.Audio.init(); api.open('contracts'); }); $('mmNight').addEventListener('click', () => { SS.Audio.init(); api.open('nightly'); });
    addEventListener('keydown', key); addEventListener('resize', () => closeSub(true)); refresh(); mark(main()); setTimeout(tonight, 2500);
  }

  // ====================================================================================================================
  // The posters
  // ====================================================================================================================
  const LINE = { mansion: 'Seven bells. Nobody left to answer them.', school: 'Nobody is excused.', forest: 'Stay on the path. There is no path.', town: 'It was only a test.', sakura: 'The blossoms fall. The dead do not stay down.', harvest: 'What you sow.', gakuen: 'First day of term. Last day of everything.', tasogare: 'Make a wish. Make it quick.', carnival: 'The ride does not stop.',
    abattoir: 'Clock in. Hang on.', asylum: 'Visiting hours are over.', hellmouth: 'It goes down further.', gehenna: 'This is further.', ravenmoor: 'Somebody is still at work under the street.', nattmark: 'Do not take the stairs.', kaltenberg: 'Nobody came home from mass.', hadal: 'Eleven kilometres from help.', bayou: 'Nobody is steering.', vesper: 'He left the lights on for you.', nowhere: 'Keep walking. It does not end.', juniper: 'Dinner is still warm.', slackwater: 'Room Six has been cleaned.', home: 'Lock it behind you.' };
  const CREW = ['Costumes by the dearly departed', 'Catering by the cellar', 'No understudies', 'Lighting by one candle', 'All stunts performed by the dead', 'Music by nobody you know', 'Sound recorded under the floor', 'Filmed where it happened', 'Nobody was asked'];
  const FEAT = ['The Butcher', 'The Hollow Bride', 'The Screamer', 'The Pallbearer', 'The Puppeteer', 'The Bloater'];
  const cast = () => { const me = N() ? N().me() : { name: 'Survivor', outfit: sv().equip.outfit }, L2 = room() ? Object.values(N().players).filter((p) => p && p.id !== N().myId) : []; return [me, ...L2].slice(0, 4).map((p) => ({ name: p.name || 'Survivor', role: (SS.OUTFITS.find((o) => o.id === p.outfit) || { name: 'Survivor' }).name, p })); };
  const art = (id) => (SS.Sky && SS.Sky.card(id, 3)) || '';

  // you (or somebody in your room), standing for the poster: seen from below through a wide lens, the head down, the barrel coming out of the picture
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, PIC = {}, Q = []; let busy = 0;
  const POSE = { G: new THREE.Vector3(-0.13, -0.19, 0.2), d: new THREE.Vector3(0.8, 0.13, 0.52).normalize() }, HARSH = [{ c: 0xffe2bc, i: 2.5, p: [2.2, 2.1, 1.5] }, { c: 0xff1c14, i: 4.2, p: [-2.6, 0.9, -1.1] }, { c: 0x5a6078, i: 0.3 }];
  function sit(p) {
    const h = SS.buildPlayer(p.outfit, p.gear || 'none', p.back || 'none', { fold: true, res: 1.5 }), J = h.J, type = ['rifle', 'shotgun', 'battle', 'smg', 'sniper', 'lmg'][SS.Prog ? SS.Prog.hash(p.name + p.outfit) % 6 : 0], sk = SS.Skins ? SS.Skins.forType(p.ws || {}, type) : null, gun = SS.buildGun(type, 0, sk, 'menu'); gun.traverse((o) => { if (o.userData.skinAura) o.visible = false; });
    J.handR.add(gun); SS.seatGun(gun); J.spine.rotation.set(0.1, 0.1, 0); SS.holdLow(J, gun, POSE); J.head.rotation.set(0.2, 0.2, 0.07); h.root.rotation.y = -0.3;
    const shot = () => SS.portrait(h.root, { n: SS.mobile ? 512 : innerHeight * (devicePixelRatio || 1) > 800 ? 1440 : 1024, up: -0.3, side: 0.08, fit: 1, fov: 42, box: [0.05, 1.37, 0.05, 0.98, 0.98], lamps: HARSH });
    try { const u = shot(); return [u]; } finally { if (SS.Skins) SS.Skins.free(gun); if (h.free) h.free(); }
  }
  const pump = () => { busy = 0; const j = Q.shift(); if (!j) return; const [k, p, cb] = j; if (PIC[k] === undefined) { try { PIC[k] = sit(p) || ''; } catch (e) { PIC[k] = ''; console.error('poster portrait', e); } } if (PIC[k]) cb(...PIC[k]); if (Q.length) busy = setTimeout(pump, 16); };
  function portrait(p, cb) { const k = [p.name, p.outfit, p.gear, p.back, JSON.stringify(p.ws || {})].join('|'); if (PIC[k]) { cb(...PIC[k]); return; } const ks = Object.keys(PIC); if (ks.length > 14) delete PIC[ks[0]]; Q.push([k, p, cb]); if (!busy) busy = setTimeout(pump, 30); }

  function bill(def, C) { const h = SS.Prog ? SS.Prog.hash(def.id) : 0, a = CREW[h % CREW.length], b = CREW[(h >>> 4) % CREW.length === h % CREW.length ? (h + 1) % CREW.length : (h >>> 4) % CREW.length], f = FEAT[(h >>> 8) % FEAT.length]; return `Dead Hours presents <b>${esc(C[0].name)}</b> in <b>${esc(def.name)}</b> with <b>${f}</b> as itself · ${a} · ${b}`; }
  // ---------- Play: a photograph of every map, taken inside it (img/maps), and the rules as a deck of cards (img/cards) ----------
  const photo = (id) => `url(img/maps/${id}.webp), url(img/maps/${id}-s.webp)`, thumb = (id) => `url(img/maps/${id}-s.webp)`;
  // the name as big as the page allows: on one line if it is short, otherwise broken where both halves come out alike
  const lines = (t) => { const w = t.split(' '); if (t.length < 13 || w.length < 2) return [t]; let b = null; for (let i = 1; i < w.length; i++) { const L = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(L[0].length, L[1].length); if (!b || m < b.m) b = { L, m }; } return b.L; };
  const title = (t) => { let i = 0; const L = lines(t), n = Math.max(...L.map((q) => q.length)); return `<h3 aria-label="${esc(t)}" style="--n:${n};--l:${L.length}">${L.map((q) => `<span aria-hidden="true">${[...q].map((c) => `<i style="--i:${i++}">${c === ' ' ? '&nbsp;' : esc(c)}</i>`).join('')}</span>`).join('')}</h3>`; };
  // what is in the air there: it drifts through in front of the picture
  const AIR = { slackwater: 'fly', nowhere: 'snow', juniper: 'snow', sakura: 'petal', gakuen: 'petal', tasogare: 'petal', kaltenberg: 'snow', nattmark: 'snow', hadal: 'bubble', forest: 'fly', bayou: 'fly', harvest: 'fly', ravenmoor: 'rain', vesper: 'rain', town: 'ash', asylum: 'ash', mansion: 'ash', school: 'ash' };
  const air = { cv: null, x: null, kind: '', P: [], t: 0, w: 1, h: 1, k: 1 }, rnd = (a, b) => a + Math.random() * (b - a);
  const born = (k, first) => { const up = k === 'bubble' || k === 'ember', { w, h, k: u } = air; return { x: rnd(0, w * 1.06), y: first ? rnd(0, h) : up ? h + 8 : -8, v: (k === 'rain' ? rnd(520, 760) : k === 'fly' ? rnd(-5, 5) : up ? -rnd(16, 52) : rnd(14, 44)) * u, r: (k === 'petal' ? rnd(1.8, 4.2) : k === 'bubble' ? rnd(0.8, 3.4) : k === 'fly' ? rnd(1, 1.9) : rnd(0.6, 2.1)) * u, p: rnd(0, 7), w: rnd(0.6, 2), a: rnd(0.3, 0.9) }; };
  function setAir(cv, id) { const k = AIR[id] || 'ember', w = Math.round(cv.clientWidth * 0.6) || 640, h = Math.round(cv.clientHeight * 0.6) || 360, same = air.kind === k && air.w === w && air.h === h && air.P.length; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } air.cv = cv; air.x = cv.getContext('2d'); if (same) return; air.w = w; air.h = h; air.k = clamp(h / 420, 0.6, 1.5); air.kind = k; air.P = Array.from({ length: Math.round((k === 'rain' ? 90 : k === 'snow' ? 80 : 46) * (SS.mobile ? 0.5 : 1)) }, () => born(k, true)); }
  function drawAir(dt) {
    const { x, kind: k, P, w, h, k: u } = air; if (!x) return; air.t += dt; x.clearRect(0, 0, w, h); x.lineCap = 'round';
    for (let i = 0; i < P.length; i++) {
      const q = P[i], sw = Math.sin(air.t * q.w + q.p); q.y += q.v * dt; q.x += (k === 'rain' ? -60 : k === 'petal' ? sw * 18 - 14 : sw * 9) * u * dt; if (q.y > h + 12 || q.y < -14 || q.x < -14 || q.x > w * 1.08) { P[i] = k === 'fly' ? born(k, true) : born(k); continue; }
      x.globalAlpha = q.a * (k === 'fly' ? Math.max(0, sw) : k === 'ember' ? 0.65 + 0.35 * Math.sin(air.t * 9 + q.p) : k === 'rain' ? 0.3 : 0.75);
      if (k === 'rain') { x.strokeStyle = '#b8c4d8'; x.lineWidth = 0.9 * u; x.beginPath(); x.moveTo(q.x, q.y); x.lineTo(q.x + 1.7 * u, q.y - 20 * u); x.stroke(); continue; }
      if (k === 'bubble') { x.strokeStyle = '#a8f0e4'; x.lineWidth = 0.7 * u; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.stroke(); continue; }
      if (k === 'petal') { x.fillStyle = '#e88a9c'; x.beginPath(); x.ellipse(q.x, q.y, q.r, q.r * (0.3 + 0.35 * Math.abs(sw)), air.t * q.w + q.p, 0, 7); x.fill(); continue; }
      x.fillStyle = k === 'snow' ? '#eef4ff' : k === 'ash' ? '#b0a498' : k === 'fly' ? '#d8f07a' : '#ff7a2a'; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.fill(); if (k === 'fly' || k === 'ember') { x.globalAlpha *= 0.22; x.beginPath(); x.arc(q.x, q.y, q.r * 3.4, 0, 7); x.fill(); }
    }
    x.globalAlpha = 1;
  }
  // the picture and the card lean after the pointer. Runs only while the maps are on the screen
  const lean = { x: 0, y: 0, tx: 0, ty: 0, on: 0, last: 0 }, up = () => { const p = document.querySelector('.pm'); return p && document.body.classList.contains('in-vault') ? p : null; };
  function live(now) {
    const pm = up(); if (!pm) { lean.on = 0; return; } requestAnimationFrame(live); const dt = Math.min(0.05, (now - lean.last) / 1000 || 0.016); lean.last = now; if (document.hidden) return;
    const k = 1 - Math.exp(-dt * 6); if (Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > 0.002) { lean.x += (lean.tx - lean.x) * k; lean.y += (lean.ty - lean.y) * k; pm.style.setProperty('--mx', lean.x.toFixed(3)); pm.style.setProperty('--my', lean.y.toFixed(3)); } drawAir(dt);
  }
  addEventListener('pointermove', (e) => { if (!lean.on || e.pointerType === 'touch') return; lean.tx = (e.clientX / innerWidth) * 2 - 1; lean.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  // the keys: left and right through the maps; while the cards are spread out, Esc gathers them up again
  const PMK = {}; addEventListener('keydown', (e) => {
    const pm = up(); if (!pm || !PMK.step || e.altKey || e.ctrlKey || e.metaKey || !$('result').classList.contains('hidden')) return; const deck = pm.classList.contains('dealt');
    if (e.key === 'Escape' && deck) { e.preventDefault(); e.stopImmediatePropagation(); SS.Audio.uiBack(); PMK.deal(false); return; }
    if (deck) { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: PMK.cols(), ArrowUp: -PMK.cols() }[e.key], B = [...pm.querySelectorAll('.pm-deck [data-mode]')], i = B.indexOf(document.activeElement); if (d && B.length) { e.preventDefault(); B[i < 0 ? 0 : clamp(i + d, 0, B.length - 1)].focus(); } return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); PMK.step(e.key === 'ArrowRight' ? 1 : -1); } else if (e.key === 'Enter' && document.activeElement === document.body) { const b = pm.querySelector('.pm-go'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
  }, true);

  const HARD = ['', 'Easy', 'Hard', 'Brutal', 'Hopeless', 'Hopeless'], wonderOf = (id) => Object.values(SS.WEAPONS || {}).find((w) => w.wonder && (w.map === id || (w.maps || []).includes(id)));
  const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  let pick = null, seen = 0;
  function renderPlay(body) {
    const s = sv(), g = guest(), ton = SS.modeTonight ? SS.modeTonight() : ''; if (!pick || !mapOf(pick)) pick = (s.last && mapOf(s.last.map) && s.last.map) || 'mansion'; const list = SS.MAPS.slice().sort((a, b) => (b.id === 'vesper') - (a.id === 'vesper')), back = lean.on && performance.now() - seen < 400;
    body.innerHTML = `<div class="pm${back ? '' : ' in'}"><div class="pm-bg" aria-hidden="true"></div><canvas class="pm-air" aria-hidden="true"></canvas><div class="pm-sh" aria-hidden="true"></div>
      <section class="pm-l" aria-live="polite"></section>
      <aside class="pm-r">${g ? '<div class="pm-card no"><img src="img/cards/back.webp" alt=""></div><div class="pm-md"><p>The host picks the map and the rules.</p></div>' : '<button class="pm-card" data-snd="uiCard" data-deal title="Choose a game mode"><img alt=""><span>Change</span></button><div class="pm-md"></div><button class="btn go pm-go" data-snd="uiGo"></button>'}</aside>
      <div class="pm-strip" role="listbox" aria-label="Maps" aria-orientation="horizontal">${list.map((m, i) => `<button role="option" data-map="${m.id}" data-snd="uiPick" class="pm-s${open(m) ? '' : ' lock'}" style="--i:${i}" aria-label="${esc(m.name)}"><i style="background-image:${thumb(m.id)}"></i><b>${esc(m.name)}</b>${(s.eggs && s.eggs[m.id]) || (SS.Ways && SS.Ways.done(m.id)) ? `<em>${s.eggs && s.eggs[m.id] ? '<u title="Secret found">✦</u>' : ''}${SS.Ways && SS.Ways.done(m.id) ? '<u class="wy" title="You found the way out"></u>' : ''}</em>` : ''}</button>`).join('')}</div>${g ? '' : `
      <div class="pm-deck" aria-hidden="true"><div class="pm-dt">Choose a game mode</div><div class="pm-cards">${SS.MODES.map((x, i) => `<button data-mode="${x.id}" data-snd="uiCard" tabindex="-1" style="--i:${i};--r:${(((i * 7919) % 11) - 5) * 0.42}deg" aria-label="${esc(x.name)}"><img data-src="img/cards/${x.id}.webp" alt="">${x.id === ton ? '<span>Tonight</span>' : x.online ? '<span class="ol">Online</span>' : ''}</button>`).join('')}</div><p class="pm-say"></p></div>`}</div>`;
    const pm = body.firstElementChild, st = pm.querySelector('.pm-strip'), bg = pm.querySelector('.pm-bg'), left = pm.querySelector('.pm-l'), go = pm.querySelector('.pm-go'), card = pm.querySelector('.pm-card'), deck = pm.querySelector('.pm-deck'), cv = pm.querySelector('.pm-air');
    const slides = () => getComputedStyle(st).overflowX !== 'visible'; // (on a touch screen the strip is pushed along with a finger)
    const words = (md) => { const mb = s.mbest && s.mbest[md.id], pay = md.id === ton ? `Pays ×${Math.round(md.coins * 150) / 100} tonight.` : md.coins > 1 ? `Pays ×${md.coins}.` : ''; return { d: md.custom && SS.Custom ? `${esc(SS.Custom.mode(SS.Custom.current()).name)}: ${esc(SS.Custom.words(SS.Custom.decode(SS.Custom.current())))}` : md.desc, x: `${pay}${mb ? ` Your best: ${mb.w ? `won ${mb.w === 1 ? 'once' : mb.w + ' times'}` : mb.t || 'wave ' + mb.n}.` : ''}`.trim() }; };
    // the card on the table
    const rules = (first) => {
      if (g) return; const md = modeOf(s.mode), w = words(md), im = card.querySelector('img'), src = `img/cards/${md.id}.webp`, p = pm.querySelector('.pm-md'); card.setAttribute('aria-label', `Game mode: ${md.name}. Choose another`);
      if (go && !first) { const m = mapOf(pick); if (open(m)) go.textContent = SS.needsMates && SS.needsMates(s.mode) ? 'Find somebody first' : room() ? 'Everybody in' : 'Start'; }
      if (first || calm) im.src = src; else { again(card, 'turn'); setTimeout(() => { im.src = src; }, 190); }
      p.innerHTML = `<p>${w.d}${md.custom && SS.Custom ? ' <a href="#" data-rules>Change the rules</a>' : ''}</p>${w.x ? `<small>${w.x}</small>` : ''}`; const ru = p.querySelector('[data-rules]'); if (ru) ru.addEventListener('click', (e) => { e.preventDefault(); SS.Audio.uiClick(); api.open('custom'); }); if (!first) again(p, 'new');
      deck.querySelectorAll('[data-mode]').forEach((b) => { b.classList.toggle('on', b.dataset.mode === md.id); b.setAttribute('aria-pressed', b.dataset.mode === md.id); });
    };
    // all of them, dealt out over the picture
    const say = (id) => { const md = modeOf(id), w = words(md); deck.querySelector('.pm-say').innerHTML = `<b>${esc(md.name)}</b> ${w.d}${w.x ? ` <small>${w.x}</small>` : ''}`; };
    const deal = (on) => { if (!deck || pm.classList.contains('dealt') === on) return; pm.classList.toggle('dealt', on); deck.setAttribute('aria-hidden', !on); deck.querySelectorAll('[data-mode]').forEach((b) => { b.tabIndex = on ? 0 : -1; const im = b.querySelector('img'); if (on && im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } }); if (on) { say(s.mode); const b = deck.querySelector('.on'); if (b) b.focus({ preventScroll: true }); } else card.focus({ preventScroll: true }); };
    // the slice you took out of the strip opens up over the whole page
    const reveal = (b) => {
      const n = document.createElement('i'); n.style.backgroundImage = photo(pick); n.classList.toggle('lock', !open(mapOf(pick))); const old = [...bg.children]; bg.appendChild(n); if (!old.length) return; const done = () => old.forEach((q) => q.remove()); if (calm || !b || !n.animate) { done(); return; }
      const W = bg.clientWidth, H = bg.clientHeight, P = bg.getBoundingClientRect(), r = b.getBoundingClientRect(), t = r.top - P.top, k = 0.19, poly = (x0, x1, y0, y1) => { const sk = (y1 - y0) * k; return `polygon(${x0 + sk}px ${y0}px, ${x1 + sk}px ${y0}px, ${x1}px ${y1}px, ${x0}px ${y1}px)`; }, x0 = r.left - P.left, x1 = r.right - P.left - (H - t) * k;
      const a = n.animate([{ clipPath: poly(x0, x1, t, H), filter: 'brightness(1.7)' }, { clipPath: poly(x0 - 30, x1 + 30, -10, H), filter: 'brightness(1.25)', offset: 0.38, easing: 'cubic-bezier(.6, 0, .2, 1)' }, { clipPath: poly(-H * k - 60, W + 60, -10, H + 10), filter: 'none' }], { duration: 640, easing: 'cubic-bezier(.3, 0, .3, 1)' }); a.onfinish = done; a.oncancel = done;
    };
    const show = (first) => {
      const m = mapOf(pick), lock = !open(m), gun = wonderOf(pick), best = s.best[pick] || 0, i = list.indexOf(m), W = SS.Ways && SS.Ways.has(pick), b = st.children[i];
      [...st.children].forEach((q, k) => { q.classList.toggle('on', k === i); q.setAttribute('aria-selected', k === i); q.tabIndex = k === i ? 0 : -1; });
      reveal(first ? null : b); setAir(cv, pick); pm.classList.toggle('lock', lock);
      left.innerHTML = `<small class="pm-n"><b>${i + 1}</b> / ${list.length}</small><p class="pm-li">${LINE[pick] || ''}</p>${title(m.name)}<dl><div><dt>Danger</dt><dd class="sk"><u style="--c:${m.stars}"></u><s style="--c:${Math.max(0, 5 - m.stars)}"></s>${HARD[m.stars] || ''}</dd></div><div><dt>Best wave</dt><dd>${best || '–'}</dd></div>${gun ? `<div><dt>Special weapon</dt><dd>${esc(gun.name)}</dd></div>` : ''}${W ? `<div class="wo${SS.Ways.done(pick) ? ' on' : ''}"><dt>The way out</dt><dd>${SS.Ways.done(pick) ? esc(SS.WAYS[pick].name) : 'Not found yet'}</dd></div>` : ''}</dl><p class="pm-d">${m.desc.replace(/ Unlocks at wave \d+\.$/, '')}</p>`; if (!first) again(left, 'new');
      if (go) { go.disabled = lock; go.textContent = lock ? `Reach wave ${m.unlock} first` : SS.needsMates && SS.needsMates(s.mode) ? 'Find somebody first' : room() ? 'Everybody in' : 'Start'; }
      if (slides()) st.scrollTo({ left: b.offsetLeft - st.clientWidth / 2 + b.offsetWidth / 2, behavior: first || calm ? 'auto' : 'smooth' });
      for (const d of [1, -1]) { const q = list[(i + d + list.length) % list.length]; new Image().src = `img/maps/${q.id}.webp`; } // (the ones next to it are ready before you ask)
    };
    const take = (id) => { if (id === pick) return; pick = id; show(); };
    st.addEventListener('click', (e) => { const b = e.target.closest('[data-map]'); if (b) take(b.dataset.map); }); st.addEventListener('dblclick', (e) => { const b = e.target.closest('[data-map]'); if (b && go && !go.disabled) go.click(); });
    let wh = 0; const step = (d) => { const i = list.findIndex((m) => m.id === pick), n = list[(i + d + list.length) % list.length]; SS.Audio.uiPick(); take(n.id); const f = document.activeElement; if (f && f.classList.contains('pm-s')) st.querySelector('.on').focus({ preventScroll: true }); };
    pm.addEventListener('wheel', (e) => { if (pm.classList.contains('dealt') || Math.abs(e.deltaY) < 8 || performance.now() < wh || slides()) return; wh = performance.now() + 170; step(e.deltaY > 0 ? 1 : -1); }, { passive: true });
    if (!g) {
      card.addEventListener('click', () => deal(true)); deck.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) { const ch = s.mode !== b.dataset.mode; s.mode = b.dataset.mode; if (ch) SS.Save.save(); deal(false); if (ch) rules(); } else if (!e.target.closest('.pm-say')) { SS.Audio.uiBack(); deal(false); } });
      for (const ev of ['mouseover', 'focusin']) deck.addEventListener(ev, (e) => { const b = e.target.closest('[data-mode]'); if (b) say(b.dataset.mode); }); go.addEventListener('click', () => (SS.needsMates && SS.needsMates(s.mode) ? api.open('online') : api.start(pick, { mode: s.mode })));
    }
    PMK.step = step; PMK.deal = deal; PMK.cols = () => { const c = deck && deck.querySelector('.pm-cards'); return c ? +getComputedStyle(c).getPropertyValue('--nc') || 1 : 1; };
    show(true); rules(true); if (window.ResizeObserver) new ResizeObserver(() => { if (pm.isConnected) setAir(cv, pick); }).observe(pm); seen = performance.now(); if (!lean.on) { lean.on = 1; lean.last = seen; requestAnimationFrame(live); }
  }

  // ---------- now showing: the loading screen ----------
  // The name of the place is the loading bar: it stands there empty and blood comes up in it. Whoever is going in stands in front of it, a shadow first.
  // The map is built meanwhile, which holds the page up for whole seconds, so nothing here is drawn by a script: only things moved about by the graphics card.
  const TILE = {}, FALL = { snow: [-9, 1, 13], ash: [-24, 1, 24], petal: [38, 1, 15], rain: [7, 1, 0.75], ember: [14, -1, 13], bubble: [0, -1, 13], fly: [64, -1, 34] }; // which way it leans, down or up, seconds for one tile
  function tile(k, near) { // one square of what is in the air, without a seam
    const id = k + near; if (TILE[id]) return TILE[id]; const S = 512, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = S; x.lineCap = 'round';
    const n = { snow: 46, ash: 26, petal: 13, rain: 40, ember: 20, bubble: 14, fly: 9 }[k], q = near ? 2.5 : 1, col = { snow: '236,242,255', ash: '176,164,152', petal: '232,138,156', rain: '184,196,216', ember: '255,122,42', bubble: '168,240,228', fly: '216,240,122' }[k];
    for (let i = 0; i < (near ? n * 0.3 : n); i++) {
      const X = rnd(0, S), Y = rnd(0, S), r = (k === 'petal' ? rnd(2.4, 5) : k === 'bubble' ? rnd(1.4, 4.4) : k === 'fly' ? rnd(1.4, 2.4) : rnd(0.8, 2.4)) * q, a = rnd(0.35, 0.9) * (near ? 0.5 : 1), t = rnd(0, 6.3), len = rnd(26, 60) * q, sq = rnd(0.35, 0.65);
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
        const u = X + dx, v = Y + dy; if (u < -90 || v < -160 || u > S + 90 || v > S + 160) continue;
        if (k === 'rain') { x.strokeStyle = `rgba(${col},${a * 0.42})`; x.lineWidth = 0.9 * q; x.beginPath(); x.moveTo(u, v); x.lineTo(u, v - len); x.stroke(); continue; }
        if (k === 'bubble') { x.strokeStyle = `rgba(${col},${a * 0.7})`; x.lineWidth = 0.9; x.beginPath(); x.arc(u, v, r, 0, 7); x.stroke(); continue; }
        if (k === 'petal' && !near) { x.fillStyle = `rgba(${col},${a})`; x.beginPath(); x.ellipse(u, v, r, r * sq, t, 0, 7); x.fill(); continue; }
        const R = r * (near ? 2 : k === 'fly' || k === 'ember' ? 4.5 : 1.3), g = x.createRadialGradient(u, v, 0, u, v, R); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(near ? 0.45 : k === 'fly' || k === 'ember' ? 0.2 : 0.6, `rgba(${col},${a * (near ? 0.55 : k === 'fly' || k === 'ember' ? 0.45 : 0.8)})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(u, v, R, 0, 7); x.fill();
      }
    }
    return (TILE[id] = `url(${c.toDataURL()})`);
  }
  let ruler = null; const wide = (t) => { ruler = ruler || document.createElement('canvas').getContext('2d'); ruler.font = '100px Anton, Oswald, Impact, sans-serif'; return ruler.measureText(t).width / 100; };
  const halves = (t) => { const w = t.split(' '); let b = [t]; for (let i = 1; i < w.length; i++) { const L = [w.slice(0, i).join(' '), w.slice(i).join(' ')]; if (b.length < 2 || Math.max(...L.map(wide)) < Math.max(...b.map(wide))) b = L; } return b; };
  function stencil(L) { // the letters as a mask for what rises in them, set exactly like the page sets them (.ld-n: a line is 1.02 em)
    const f = SS.mobile ? 160 : 300, c = document.createElement('canvas'), x = c.getContext('2d'), p = [0.02, 0.05, 0.05], font = `${f}px Anton, Oswald, Impact, sans-serif`; c.width = Math.ceil((Math.max(...L.map(wide)) + p[1] * 2) * f); c.height = Math.ceil((L.length * 1.02 + p[0] + p[2]) * f);
    x.font = font; const m = x.measureText('H'), up = m.fontBoundingBoxAscent, dn = m.fontBoundingBoxDescent; L.forEach((t, i) => x.fillText(t, p[1] * f, (p[0] + i * 1.02) * f + (1.02 * f - up - dn) / 2 + up)); return `url(${c.toDataURL()})`;
  }
  function loading(def, o = {}) {
    const C = cast(), box = $('ldCast'), M = o.mode === 'nightly' && SS.Nightly ? SS.Nightly.mode : o.mode === 'long' ? SS.LongNight.mode : modeOf(o.mode), L2 = halves(def.name.toUpperCase()), T = L2.map((t) => `<span>${esc(t)}</span>`).join(''), k = AIR[def.id] || 'ember', F = FALL[k], MN = M.id === 'classic' || def.home ? '' : esc(M.name);
    $('ldArt').style.backgroundImage = `url(img/maps/${def.id}.webp), url(${art(def.id)})`;
    $('ldMap').innerHTML = `<p class="ld-line">${esc(o.mode === 'nightly' ? 'Tonight only.' : o.mode === 'long' ? SS.LongNight.line() : LINE[def.id] || '')}</p><div class="ld-w"><h1 class="ld-n">${T}</h1><div class="ld-ink"><div class="ld-up"><i class="bk"></i><i></i></div><u></u></div></div><p class="ld-mode">${MN}</p>`;
    $('ldEdge').innerHTML = `<p class="ld-line">${esc(o.mode === 'nightly' ? 'Tonight only.' : o.mode === 'long' ? SS.LongNight.line() : LINE[def.id] || '')}</p><div class="ld-w"><b class="ld-n">${T}</b></div><p class="ld-mode">${MN}</p>`;
    $('ldMap').querySelector('.ld-ink').style.setProperty('--m', stencil(L2));
    for (const e of [$('ldMap'), $('ldEdge')]) { e.style.setProperty('--em', Math.max(...L2.map(wide)).toFixed(3)); e.style.setProperty('--l', L2.length); }
    for (const [e, near] of [[$('ldFar'), 0], [$('ldNear'), 1]]) { const i = e.firstElementChild, s = near ? 640 : 460; i.style.cssText = `--s:${F[1] * s}px;rotate:${F[0]}deg;animation-duration:${(F[2] * (near ? 0.62 : 1)).toFixed(2)}s;background-size:${s}px;background-image:${tile(k, near)}`; }
    $('ldBill').innerHTML = bill(def, C);
    $('ldNames').innerHTML = C.map((c) => `<span><b>${esc(c.name)}</b><small>as ${esc(c.role)}</small></span>`).join('');
    box.className = 'n' + C.length; box.innerHTML = C.map((c, i) => `<div style="--i:${i}"><img class="sh" alt=""><img alt=""></div>`).join(''); [...box.children].forEach((d, i) => portrait(C[i].p, (u) => { for (const im of d.children) im.src = u; d.classList.add('on'); }));
  }

  SS.MainMenu = { init, refresh, renderPlay, loading, closeSub: () => closeSub(true), setPick(id) { pick = id; } };
})(window.SS);
