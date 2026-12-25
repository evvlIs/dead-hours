// DEAD HOURS — the main menu: one list, low on the left, with the four of you standing in the chapel behind it.
// Items open a dialog over the running scene, or a short list of their own beside them. Arrow keys, Enter and Esc work everywhere.
//   SS.MainMenu.init(api)         js/main.js hands over what the menu may do: { open(tab, arg), start(map, opts), closed(), sv, act }
//   SS.MainMenu.refresh()         names, coins, the room and the dots on the list again
//   SS.MainMenu.renderPlay(body)  the maps as film posters, with the mode beside them
//   SS.MainMenu.loading(def, o)   the loading screen: the same film, now showing
(function (SS) {
  'use strict';
  const $ = (id) => document.getElementById(id), fmt = (n) => Math.round(n).toLocaleString('en-US');
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const N = () => SS.Net, room = () => !!(N() && N().active), guest = () => room() && !N().isHost, sv = () => SS.Save.data;
  const mapOf = (id) => SS.MAPS.find((m) => m.id === id), modeOf = (id) => SS.MODES.find((m) => m.id === id) || SS.MODES[0], open = (m) => (sv().bestWave || 0) >= m.unlock;
  let api = null, root = null, cur = 0, sub = null, L = [];

  // ====================================================================================================================
  // The list
  // ====================================================================================================================
  function items() {
    const s = sv(), out = [], last = s.last && mapOf(s.last.map), go = (t, a) => () => api.open(t, a);
    if (guest()) out.push({ t: `Room ${N().code}`, tag: `${N().count()} of 4`, h: 'The host picks the map. You all go in together.', go: go('online') });
    else {
      if (last && open(last)) { const m = modeOf(s.last.mode); out.push({ t: room() ? 'Same again' : 'Continue', tag: last.name + (m.id === 'classic' ? '' : ` · ${m.name}`), h: room() ? 'The whole room goes back in: same map, same rules.' : 'Straight back in: same map, same rules.', go: () => api.start(last.id, { mode: m.id, rules: s.last.rules }) }); }
      out.push({ t: room() ? 'Pick a map' : 'Play', h: room() ? 'You are the host. Your whole room goes in together.' : `${SS.MAPS.length} maps, ${SS.MODES.length - 1} sets of rules, and your own.`, go: go('play') });
      if (room()) out.push({ t: 'Custom game', h: 'Your own rules, for the whole room.', go: go('custom') });
      if (room() && SS.Grave) out.push({ t: 'Be the Dead', h: 'One of you is the horde tonight. Everybody gets a turn.', go: () => { sv().mode = 'grave'; api.open('play'); } });
      if (room()) out.push({ t: `Room ${N().code}`, tag: `${N().count()} of 4`, h: 'The code, the people, and the way out.', go: go('online') });
    }
    if (!room()) {
      const q = SS.Nightly && SS.Nightly.tonight(), S = SS.Nightly && SS.Nightly.state(); const alt = []; if (q) alt.push({ t: 'Nightly run', tag: S.w ? `wave ${S.w} tonight` : 'new tonight', dot: !S.n, h: `Tonight: ${mapOf(q.map).name} with the ${SS.WEAPONS[q.type].name}. The same for everybody.`, go: go('nightly') });
      if (SS.Custom) alt.push({ t: 'Custom game', h: 'Your own rules, and a code that carries them to anybody.', go: go('custom') });
      if (SS.Grave) alt.push({ t: 'Be the Dead', h: 'You are the horde. Three people want to see the morning.', go: () => { sv().mode = 'grave'; api.open('play'); } });
      out.push({ t: 'More ways to play', dot: !!q && !S.n, h: 'Tonight\'s run, your own rules, or the other side of it.', sub: alt });
      out.push({ t: 'Play online', h: 'Up to four of you, free. One makes a room, the others type the code.', sub: [{ t: 'Create a room', h: 'You are the host. Send the code to up to three friends.', go: go('online', 'create') }, { t: 'Find a room', h: 'Public rooms that are open right now.', go: go('online', 'find') }, { t: 'Join with a code', h: 'Your friend has five letters for you.', go: go('online', 'join') }] });
    }
    const news = SS.Prog && SS.Prog.news(), pages = SS.Book ? SS.Book.unread() : 0, bt = SS.Book ? SS.Book.total() : [0, 0], mt = SS.Mastery ? SS.Mastery.total() : [0, 0];
    out.push({ t: 'Progress', dot: news || pages > 0, h: 'Your rank, your weapons, and everything you have killed.', sub: [{ t: 'Contracts and rank', dot: news, h: 'Three contracts a day, one a week, and what the next rank pays.', go: go('contracts') }, { t: 'Leaderboards', h: 'Tonight\'s run, and the best wave on every map.', go: go('boards') }, { t: 'Weapon mastery', tag: `${mt[0]} of ${mt[1]}`, h: 'Every weapon has levels and six camos of its own.', go: go('mastery') }, { t: 'Book of the Dead', tag: `${bt[0]} of ${bt[1]}`, dot: pages > 0, h: pages ? `${pages} new page${pages > 1 ? 's' : ''} since you last looked.` : 'A page for everything that has tried to kill you.', go: go('book') }] });
    if (!room() && api.home) out.push({ t: 'Safe room', h: 'Yours. A place to walk around in, with everything you brought back on the walls.', go: () => api.home() });
    out.push({ t: 'Wardrobe', h: 'Outfits, headgear, what is on your back, and what is on your guns.', go: go('wardrobe') });
    out.push({ t: 'Shop', tag: SS.Prog && SS.Prog.keys() ? `${SS.Prog.keys()} free chest${SS.Prog.keys() > 1 ? 's' : ''}` : '', h: 'Chests, clothes, charms, sprays and small company.', go: go('shop') });
    out.push({ t: 'Perks', h: 'Bought once, yours in every match.', go: go('upgrades') });
    out.push({ t: 'Options', h: 'Picture, sound, crosshair and controls.', go: go('settings') });
    const nw = SS.Manual && SS.Manual.unread(); out.push({ t: 'Extras', dot: nw, h: 'What is new, how to play, and your account.', sub: [{ t: nw ? 'What is new' : 'How to play', dot: nw, h: nw ? 'Something has changed since you were last here.' : 'Keys, rules, and how to stay alive.', go: go('help') }, { t: 'Account', h: 'Keep your save on every device.', go: go('account') }] });
    return out;
  }
  const label = (x) => `<span>${esc(x.t)}${x.dot ? '<i class="mm-dot"></i>' : ''}</span>${x.tag ? `<small>${esc(x.tag)}</small>` : ''}`;
  let sig = '';
  function refresh() {
    if (!root) return; L = items(); const s = sv(), key = JSON.stringify(L.map((x) => [x.t, x.tag, x.dot, x.sub && x.sub.map((y) => [y.t, y.tag, y.dot])]));
    if (key !== sig) { sig = key; const was = sub; closeSub(true); $('mmList').innerHTML = L.map((x, i) => `<li style="--i:${i}"><button data-i="${i}"${x.sub ? ' aria-haspopup="true"' : ''} class="${x.sub ? 'has' : ''}">${label(x)}</button></li>`).join(''); cur = Math.min(cur, L.length - 1); if (was !== null && L[was] && L[was].sub) openSub(was); }
    const P = SS.Prog && SS.Prog.data(), nm = N() ? N().me().name : 'Survivor';
    $('mmProf').innerHTML = `${P ? SS.Prog.emblem(P.rank, P.circle, 46) : ''}<span class="mp-n"><b>${SS.Prestige ? SS.Prestige.name(nm, SS.Prestige.level()) : esc(nm)}</b><small>${P ? `${SS.Prestige && SS.Prestige.level() ? `Prestige ${SS.Prestige.ROMAN[SS.Prestige.level()]}` : SS.Prog.rankName(P.rank)}, rank ${P.rank}` : ''}</small><u><s style="width:${P ? (P.rank >= SS.Prog.MAX_RANK ? 100 : (P.xp / SS.Prog.need(P.rank)) * 100).toFixed(1) : 0}%"></s></u></span><span class="mp-c"><b>${fmt(s.coins)}</b><small>coins</small></span>${P && P.keys ? `<span class="mp-c"><b>${P.keys}</b><small>key${P.keys > 1 ? 's' : ''}</small></span>` : ''}`;
    tonight();
  }
  // the card low on the right: tonight's run
  let tk = '';
  function tonight() {
    const el = $('mmNight'); if (!SS.Nightly) return; el.classList.toggle('hidden', room()); const q = SS.Nightly.tonight(), S = SS.Nightly.state(), key = q.day + S.s + S.w + S.n; if (key === tk) return; const art = SS.Sky && SS.Sky.card(q.map); if (!art) return; tk = key;
    const t = SS.MUTATORS.find((x) => x.id === q.twist); el.innerHTML = `<i style="background-image:url(${art})"></i><span><small>Tonight's run</small><b>${esc(mapOf(q.map).name)}</b><em>${esc(SS.WEAPONS[q.type].name)}, ${esc(t.name.toLowerCase())}</em></span>${SS.Nightly.medal(S.s, 40)}`;
  }

  const hint = (h) => { $('mmHint').textContent = h || ''; };
  function mark(i, focus) { cur = i; root.querySelectorAll('#mmList > li > button').forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i && focus) b.focus({ preventScroll: true }); }); if (L[i]) hint(L[i].h); }
  const inline = () => innerWidth < 821 && innerHeight > 500; // portrait phones: the short list opens under its item
  function openSub(i, focus) {
    closeSub(true); const x = L[i], b = root.querySelector(`[data-i="${i}"]`); if (!x || !x.sub || !b) return; sub = i; mark(i); const el = document.createElement('ul'); el.id = 'mmSub'; el.innerHTML = x.sub.map((y, k) => `<li style="--i:${k}"><button data-s="${k}">${label(y)}</button></li>`).join(''); b.setAttribute('aria-expanded', 'true'); b.classList.add('open');
    if (inline()) b.parentNode.appendChild(el); else { $('mm').appendChild(el); const top = b.offsetTop + b.offsetHeight / 2 - el.offsetHeight / 2, max = $('mm').offsetHeight - el.offsetHeight; el.style.top = Math.max(0, Math.min(max, top)).toFixed(0) + 'px'; el.style.left = $('mmList').offsetWidth + 'px'; }
    el.querySelectorAll('button').forEach((e) => { const y = x.sub[+e.dataset.s]; e.addEventListener('mouseenter', () => markSub(+e.dataset.s)); e.addEventListener('focus', () => { markSub(+e.dataset.s); }); e.addEventListener('click', () => run(y)); }); if (focus) { const f = el.querySelector('button'); f.focus({ preventScroll: true }); }
  }
  const markSub = (k) => { document.querySelectorAll('#mmSub button').forEach((b, i) => b.classList.toggle('on', i === k)); if (sub !== null && L[sub].sub[k]) hint(L[sub].sub[k].h); };
  function closeSub(quiet) { const el = $('mmSub'); if (el) el.remove(); if (root) root.querySelectorAll('.open').forEach((b) => { b.classList.remove('open'); b.removeAttribute('aria-expanded'); }); const was = sub; sub = null; if (was !== null && !quiet) mark(was, true); return was !== null; }
  function run(x) { SS.Audio.init(); x.go(); }

  const free = () => api && api.closed();
  function key(e) {
    if (e.defaultPrevented || !free() || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return; const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); const d = k === 'ArrowDown' ? 1 : -1; SS.Audio.uiHover && SS.Audio.uiHover(); if (sub !== null) { const B = [...document.querySelectorAll('#mmSub button')], i = B.indexOf(document.activeElement); B[(i + d + B.length) % B.length].focus({ preventScroll: true }); } else mark((cur + d + L.length) % L.length, true); }
    else if (k === 'ArrowRight' && sub === null && L[cur] && L[cur].sub) { e.preventDefault(); SS.Audio.uiClick(); openSub(cur, true); }
    else if ((k === 'ArrowLeft' || k === 'Escape') && sub !== null) { e.preventDefault(); e.stopImmediatePropagation(); SS.Audio.uiClick(); closeSub(); }
    else if (k === 'Enter' && document.activeElement === document.body && L[cur]) { e.preventDefault(); if (L[cur].sub) openSub(cur, true); else run(L[cur]); }
  }

  function init(a) {
    api = a; root = document.createElement('div'); root.id = 'mmRoot'; root.innerHTML = `<nav id="mm" aria-label="Main menu"><ul id="mmList"></ul></nav><button id="mmProf" title="Your rank and contracts"></button><button id="mmNight" title="The Nightly Run"></button>
      <footer id="mmFoot"><p id="mmHint"></p><div class="mm-keys"><span><kbd>↑</kbd><kbd>↓</kbd>Move</span><span><kbd>Enter</kbd>Select</span><span class="k-esc"><kbd>Esc</kbd>Back</span></div></footer>`;
    const m = $('menu'); m.insertBefore(root, $('vault')); m.appendChild($('mmFoot')); // (the footer stays over an open dialog)
    $('mmList').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i, x = L[i]; mark(i); if (x.sub) { SS.Audio.init(); if (sub === i) closeSub(true); else openSub(i, e.detail === 0); } else run(x); });
    let hv = 0; $('mmList').addEventListener('mouseover', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i; if (i === cur && b.classList.contains('on')) return; mark(i); clearTimeout(hv); if (!inline() && matchMedia('(hover: hover)').matches) hv = setTimeout(() => { if (cur !== i || !free()) return; if (L[i] && L[i].sub) { if (sub !== i) openSub(i); } else if (sub !== null) { closeSub(true); mark(i); } }, 110); });
    $('mmList').addEventListener('focusin', (e) => { const b = e.target.closest('[data-i]'); if (b) mark(+b.dataset.i); });
    $('mmProf').addEventListener('click', () => { SS.Audio.init(); api.open('contracts'); }); $('mmNight').addEventListener('click', () => { SS.Audio.init(); api.open('nightly'); });
    addEventListener('keydown', key); addEventListener('resize', () => closeSub(true)); refresh(); mark(0); setTimeout(tonight, 2500);
  }

  // ====================================================================================================================
  // The posters
  // ====================================================================================================================
  const LINE = { mansion: 'Seven bells. Nobody left to answer them.', school: 'Nobody is excused.', forest: 'Stay on the path. There is no path.', town: 'It was only a test.', sakura: 'The blossoms fall. The dead do not stay down.', harvest: 'What you sow.', gakuen: 'First day of term. Last day of everything.', tasogare: 'Make a wish. Make it quick.', carnival: 'The ride does not stop.',
    abattoir: 'Clock in. Hang on.', asylum: 'Visiting hours are over.', hellmouth: 'It goes down further.', gehenna: 'This is further.', ravenmoor: 'Somebody is still at work under the street.', nattmark: 'Do not take the stairs.', kaltenberg: 'Nobody came home from mass.', hadal: 'Eleven kilometres from help.', bayou: 'Nobody is steering.', vesper: 'He left the lights on for you.', nowhere: 'Keep walking. It does not end.' };
  const CREW = ['Costumes by the dearly departed', 'Catering by the cellar', 'No understudies', 'Lighting by one candle', 'All stunts performed by the dead', 'Music by nobody you know', 'Sound recorded under the floor', 'Filmed where it happened', 'Nobody was asked'];
  const FEAT = ['The Butcher', 'The Hollow Bride', 'The Screamer', 'The Pallbearer', 'The Puppeteer', 'The Bloater'];
  const cast = () => { const me = N() ? N().me() : { name: 'Survivor', outfit: sv().equip.outfit }, L2 = room() ? Object.values(N().players).filter((p) => p && p.id !== N().myId) : []; return [me, ...L2].slice(0, 4).map((p) => ({ name: p.name || 'Survivor', role: (SS.OUTFITS.find((o) => o.id === p.outfit) || { name: 'Survivor' }).name, p })); };
  const art = (id) => (SS.Sky && SS.Sky.card(id, 3)) || '';

  // you (or somebody in your room), standing for the poster: seen from below through a wide lens, the head down, the barrel coming out of the picture
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, PIC = {}, Q = []; let busy = 0;
  const POSE = { G: new THREE.Vector3(-0.13, -0.19, 0.2), d: new THREE.Vector3(0.8, 0.13, 0.52).normalize() }, HARSH = [{ c: 0xffe2bc, i: 2.5, p: [2.2, 2.1, 1.5] }, { c: 0xff1c14, i: 4.2, p: [-2.6, 0.9, -1.1] }, { c: 0x5a6078, i: 0.3 }];
  // that map's own dead, coming up behind you: black against a red light, only their eyes
  const DEAD = {}, GLOOM = [{ c: 0x8a5a4a, i: 0.22, p: [0.6, 2, 2.4] }, { c: 0xff2a1a, i: 5.5, p: [-1.4, 1.8, -1.3] }, { c: 0x6a3a38, i: 0.7 }];
  function horde(id) {
    if (DEAD[id]) return DEAD[id]; const g = new THREE.Group(), n = SS.mobile ? 4 : 6;
    for (let i = 0; i < n; i++) { const h = SS.buildZombie('walker', false, id), J = h.J, t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, w = (i * 0.618) % 1, up = i % 2 ? 1 : 0; h.root.position.set(t * 1.05, up * 0.1 - 0.05 * w, -0.25 - (1 - Math.abs(t)) * 0.7); h.root.rotation.set(0, -t * 0.35 + (w - 0.5) * 0.4, (w - 0.5) * 0.16); if (J && J.shL && J.shR) { J.shL.rotation.set(-1.5 - w * 1.0, 0, -0.1 + w * 0.3); J.shR.rotation.set(-1.2 - (1 - w) * 1.1, 0, 0.1 - w * 0.2); if (J.elL) J.elL.rotation.x = -0.3 - w * 0.5; if (J.elR) J.elR.rotation.x = -0.6 + w * 0.3; if (J.head) J.head.rotation.set(0.05, 0, (w - 0.5) * 0.8); if (J.jaw) J.jaw.rotation.x = 0.4; } g.add(h.root); }
    return (DEAD[id] = SS.portrait(g, { n: SS.mobile ? 384 : 640, up: -0.16, side: 0, fit: 1, fov: 34, box: [0, 1.28, 0, 2.3, 2.3], lamps: GLOOM }));
  }
  function sit(p) {
    const h = SS.buildPlayer(p.outfit, p.gear || 'none', p.back || 'none', { fold: true, res: 1.5 }), J = h.J, type = ['rifle', 'shotgun', 'battle', 'smg', 'sniper', 'lmg'][SS.Prog ? SS.Prog.hash(p.name + p.outfit) % 6 : 0], sk = SS.Skins ? SS.Skins.forType(p.ws || {}, type) : null, gun = SS.buildGun(type, 0, sk, 'menu'); gun.traverse((o) => { if (o.userData.skinAura) o.visible = false; });
    J.handR.add(gun); SS.seatGun(gun); J.spine.rotation.set(0.1, 0.1, 0); SS.holdLow(J, gun, POSE); J.head.rotation.set(0.2, 0.2, 0.07); h.root.rotation.y = -0.3;
    const shot = () => SS.portrait(h.root, { n: SS.mobile ? 384 : 768, up: -0.3, side: 0.08, fit: 1, fov: 42, box: [0.05, 1.37, 0.05, 0.98, 0.98], lamps: HARSH });
    try { const u = shot(); return [u]; } finally { if (SS.Skins) SS.Skins.free(gun); if (h.free) h.free(); }
  }
  const pump = () => { busy = 0; const j = Q.shift(); if (!j) return; const [k, p, cb] = j; if (typeof p === 'string') { try { cb(horde(p)); } catch (e) { DEAD[p] = ''; console.error('poster horde', e); } if (Q.length) busy = setTimeout(pump, 16); return; } if (PIC[k] === undefined) { try { PIC[k] = sit(p) || ''; } catch (e) { PIC[k] = ''; console.error('poster portrait', e); } } if (PIC[k]) cb(...PIC[k]); if (Q.length) busy = setTimeout(pump, 16); };
  function portrait(p, cb) { const k = [p.name, p.outfit, p.gear, p.back, JSON.stringify(p.ws || {})].join('|'); if (PIC[k]) { cb(...PIC[k]); return; } const ks = Object.keys(PIC); if (ks.length > 14) delete PIC[ks[0]]; Q.push([k, p, cb]); if (!busy) busy = setTimeout(pump, 30); }

  const behind = (id, cb) => { if (DEAD[id] !== undefined) { cb(DEAD[id]); return; } for (let i = Q.length; i--;) if (typeof Q[i][1] === 'string') Q.splice(i, 1); Q.push(['', id, cb]); if (!busy) busy = setTimeout(pump, 60); }; // (only the poster on the wall)
  // the title as big as it goes: its longest word fills the sheet
  const big = (t) => { const L = Math.max(...t.split(' ').map((w) => w.length)); return Math.min(t.length > 15 ? 16.5 : 22, 176 / L).toFixed(1); };

  function bill(def, C) { const h = SS.Prog ? SS.Prog.hash(def.id) : 0, a = CREW[h % CREW.length], b = CREW[(h >>> 4) % CREW.length === h % CREW.length ? (h + 1) % CREW.length : (h >>> 4) % CREW.length], f = FEAT[(h >>> 8) % FEAT.length]; return `Dead Hours presents <b>${esc(C[0].name)}</b> in <b>${esc(def.name)}</b> with <b>${f}</b> as itself · ${a} · ${b}`; }
  const letters = (t) => { let i = 0; return t.split(' ').map((w) => `<span aria-hidden="true">${[...w].map((c) => `<i style="--i:${i++}">${esc(c)}</i>`).join('')}</span>`).join(' '); };
  function poster(def, o = {}) {
    const C = cast(), lock = !open(def), M = modeOf(o.mode);
    return `<article class="po${lock ? ' lock' : ''}" data-po="${def.id}"><div class="po-bg" style="background-image:url(${art(def.id)})"></div><img class="po-dead" alt=""><div class="po-who"><img class="po-me" alt=""></div><div class="po-sh"></div><canvas class="po-air" width="270" height="400"></canvas><div class="po-gr" aria-hidden="true"></div><div class="po-gl"></div><header>${C.map((c) => `<span><b>${esc(c.name)}</b><small>as ${esc(c.role)}</small></span>`).join('')}</header>
      <div class="po-b"><p>${LINE[def.id] || ''}</p><h3 style="font-size:${big(def.name)}cqw" aria-label="${esc(def.name)}">${letters(def.name)}</h3><em>${M.id !== 'classic' ? esc(M.name) : ''}</em><small>${bill(def, C)}</small></div>${lock ? `<div class="po-lock">Opens at wave ${def.unlock}</div>` : ''}</article>`;
  }

  // what is in the air on each map's poster
  const AIR = { nowhere: 'snow', sakura: 'petal', gakuen: 'petal', tasogare: 'petal', kaltenberg: 'snow', nattmark: 'snow', hadal: 'bubble', forest: 'fly', bayou: 'fly', harvest: 'fly', ravenmoor: 'rain', vesper: 'rain', town: 'ash', asylum: 'ash', mansion: 'ash', school: 'ash' };
  const air = { cv: null, x: null, kind: '', P: [], t: 0 }, rnd = (a, b) => a + Math.random() * (b - a);
  const born = (k, first) => { const up = k === 'bubble' || k === 'ember'; return { x: rnd(0, 270), y: first ? rnd(0, 400) : up ? 408 : -8, v: k === 'rain' ? rnd(330, 460) : k === 'fly' ? rnd(-5, 5) : up ? -rnd(16, 46) : rnd(12, 34), r: k === 'petal' ? rnd(2, 4) : k === 'bubble' ? rnd(0.8, 3) : k === 'fly' ? rnd(1, 1.8) : rnd(0.7, 2), p: rnd(0, 7), w: rnd(0.6, 2), a: rnd(0.35, 0.95) }; };
  const setAir = (cv, id) => { const k = AIR[id] || 'ember'; air.cv = cv; air.x = cv.getContext('2d'); if (air.kind !== k || !air.P.length) air.P = Array.from({ length: SS.mobile ? 18 : k === 'rain' ? 46 : 34 }, () => born(k, true)); air.kind = k; };
  function drawAir(dt) {
    const { x, kind: k, P } = air; if (!x) return; air.t += dt; x.clearRect(0, 0, 270, 400);
    for (let i = 0; i < P.length; i++) {
      const q = P[i], sw = Math.sin(air.t * q.w + q.p); q.y += q.v * dt; q.x += (k === 'rain' ? -40 : k === 'petal' ? sw * 16 - 9 : sw * 9) * dt; if (q.y > 412 || q.y < -12 || q.x < -12 || q.x > 282) { P[i] = k === 'fly' ? born(k, true) : born(k); continue; }
      x.globalAlpha = q.a * (k === 'fly' ? Math.max(0, sw) : k === 'ember' ? 0.65 + 0.35 * Math.sin(air.t * 9 + q.p) : k === 'rain' ? 0.35 : 0.75);
      if (k === 'rain') { x.strokeStyle = '#b8c4d8'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(q.x, q.y); x.lineTo(q.x + 1.4, q.y - 13); x.stroke(); continue; }
      if (k === 'bubble') { x.strokeStyle = '#a8f0e4'; x.lineWidth = 0.7; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.stroke(); continue; }
      if (k === 'petal') { x.fillStyle = '#e88a9c'; x.beginPath(); x.ellipse(q.x, q.y, q.r, q.r * (0.3 + 0.35 * Math.abs(sw)), air.t * q.w + q.p, 0, 7); x.fill(); continue; }
      x.fillStyle = k === 'snow' ? '#eef4ff' : k === 'ash' ? '#b0a498' : k === 'fly' ? '#d8f07a' : '#ff7a2a'; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.fill(); if (k === 'fly' || k === 'ember') { x.globalAlpha *= 0.22; x.beginPath(); x.arc(q.x, q.y, q.r * 3.4, 0, 7); x.fill(); }
    }
    x.globalAlpha = 1;
  }
  // the poster leans after the pointer and breathes. Runs only while the maps are on the screen
  const lean = { x: 0, y: 0, tx: 0, ty: 0, on: 0, last: 0 };
  function live(now) {
    const pk = document.querySelector('.pk'); if (!pk || !document.body.classList.contains('in-vault')) { lean.on = 0; return; } requestAnimationFrame(live); const dt = Math.min(0.05, (now - lean.last) / 1000 || 0.016); lean.last = now; if (document.hidden) return;
    const po = pk.querySelector('.pk-po > .po:not(.rip)'); if (!po) return; const k = 1 - Math.exp(-dt * 7); lean.x += (lean.tx - lean.x) * k; lean.y += (lean.ty - lean.y) * k; po.style.setProperty('--mx', lean.x.toFixed(3)); po.style.setProperty('--my', lean.y.toFixed(3)); drawAir(dt);
  }
  addEventListener('pointermove', (e) => { if (!lean.on || e.pointerType === 'touch') return; lean.tx = (e.clientX / innerWidth) * 2 - 1; lean.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  const HARD = ['', 'Easy', 'Hard', 'Brutal', 'Hopeless', 'Hopeless'], wonderOf = (id) => Object.values(SS.WEAPONS || {}).find((w) => w.wonder && (w.map === id || (w.maps || []).includes(id)));
  const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  let pick = null, seen = 0;
  function renderPlay(body) {
    const s = sv(), g = guest(), ton = SS.modeTonight ? SS.modeTonight() : ''; if (!pick || !mapOf(pick)) pick = (s.last && mapOf(s.last.map) && s.last.map) || 'mansion'; const list = SS.MAPS.slice().sort((a, b) => (b.id === 'vesper') - (a.id === 'vesper')), md0 = modeOf(s.mode), card = (id) => (SS.Sky && SS.Sky.card(id)) || '';
    body.innerHTML = `<div class="pk${lean.on && performance.now() - seen < 400 ? '' : ' in'}"><div class="pk-wash" aria-hidden="true"><i></i><i></i></div><div class="pk-list" role="listbox" aria-label="Maps"><i class="pk-cur" aria-hidden="true"></i>${list.map((m, i) => `<button role="option" data-map="${m.id}" class="pk-m${open(m) ? '' : ' lock'}" style="--i:${Math.min(i, 14)}"><i class="pk-th" style="background-image:url(${card(m.id)})"></i><b>${esc(m.name)}${s.eggs && s.eggs[m.id] ? '<i title="Secret found">✦</i>' : ''}${SS.Ways && SS.Ways.done(m.id) ? '<i class="wy" title="You found the way out"></i>' : ''}</b><small>${!open(m) ? `wave ${m.unlock} opens it` : s.best[m.id] ? `best wave ${s.best[m.id]}` : 'not played yet'}</small></button>`).join('')}</div><div class="pk-po" id="pkPo"></div><div class="pk-side" id="pkSide">
      <div class="pk-what"></div>${g ? '<p class="tip">The host picks the map and the rules.</p>' : `<h2>Rules</h2><div class="pk-modes">${SS.MODES.map((x) => `<button data-mode="${x.id}" class="${x === md0 ? 'on' : ''}${x.id === ton ? ' ton' : ''}"><span>${x.name}</span>${x.id === ton ? '<i>tonight</i>' : ''}</button>`).join('')}</div><p class="pk-md"></p><button class="btn go pk-go"></button>`}</div></div>`;
    const pk = body.firstElementChild, pl = pk.querySelector('.pk-list'), box = $('pkPo'), cur = pl.querySelector('.pk-cur'), go = pk.querySelector('.pk-go'), wash = [...pk.querySelectorAll('.pk-wash i')]; let w = 0;
    const mark = () => { const on = pl.querySelector('.pk-m.on'); if (on) cur.style.cssText = `transform:translate(${on.offsetLeft}px,${on.offsetTop}px);width:${on.offsetWidth}px;height:${on.offsetHeight}px`; };
    // the rules: what they mean, and their name stamped across the poster
    const rules = (first) => {
      if (g) return; const md = modeOf(s.mode), mb = s.mbest && s.mbest[md.id], p = pk.querySelector('.pk-md'); pk.querySelectorAll('[data-mode]').forEach((b) => { b.classList.toggle('on', b.dataset.mode === md.id); b.setAttribute('aria-pressed', b.dataset.mode === md.id); });
      p.innerHTML = `${md.custom && SS.Custom ? `${esc(SS.Custom.mode(SS.Custom.current()).name)}: ${esc(SS.Custom.words(SS.Custom.decode(SS.Custom.current())))} <a href="#" data-rules>Change the rules</a>` : md.desc} <span>${md.id === ton ? `Pays ×${Math.round(md.coins * 150) / 100} tonight.` : md.coins > 1 ? `Pays ×${md.coins}.` : ''}${mb ? ` Your best: ${mb.w ? `won ${mb.w === 1 ? 'once' : mb.w + ' times'}` : mb.t || 'wave ' + mb.n}.` : ''}</span>`;
      const ru = p.querySelector('[data-rules]'); if (ru) ru.addEventListener('click', (e) => { e.preventDefault(); SS.Audio.uiClick(); api.open('custom'); });
      if (first) return; again(p, 'new'); const em = box.querySelector('.po:not(.rip) em'); if (em) { em.textContent = md.id === 'classic' ? '' : md.name; again(em, 'stamp'); }
    };
    const show = (first) => {
      const m = mapOf(pick), lock = !open(m), old = box.querySelector('.po:not(.rip)'), gun = wonderOf(pick), best = s.best[pick] || 0;
      pl.querySelectorAll('[data-map]').forEach((b) => { const on = b.dataset.map === pick; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); mark();
      // the old poster is torn off the wall, the next one is already under it
      box.querySelectorAll('.rip').forEach((q) => q.remove()); if (old) { if (!calm) { for (const c of ['l', 'r']) { const q = old.cloneNode(true); q.className = 'po rip ' + c + (old.classList.contains('lock') ? ' lock' : ''); q.setAttribute('aria-hidden', 'true'); q.addEventListener('animationend', (e) => { if (e.target === q) q.remove(); }); box.appendChild(q); } } old.remove(); }
      box.insertAdjacentHTML('afterbegin', poster(m, { mode: s.mode })); const po = box.firstElementChild; po.classList.toggle('under', !!old); setAir(po.querySelector('canvas'), pick);
      const im = po.querySelector('.po-me'); portrait(cast()[0].p, (u) => { if (!im.isConnected) return; im.src = u; po.querySelector('.po-who').classList.add('on'); });
      const zd = po.querySelector('.po-dead'), at = pick; if (!lock) behind(at, (u) => { if (!u || !zd.isConnected) return; zd.src = u; zd.classList.add('on'); });
      w ^= 1; wash[w].style.backgroundImage = `url(${card(pick)})`; wash[w].classList.add('on'); wash[w ^ 1].classList.remove('on');
      const what = pk.querySelector('.pk-what'); what.innerHTML = `<dl><div><dt>Danger</dt><dd class="sk"><b>${'☠'.repeat(m.stars)}</b>${HARD[m.stars] || ''}</dd></div><div><dt>Best wave</dt><dd><b>${best || '–'}</b></dd></div>${gun ? `<div><dt>Special weapon</dt><dd>${esc(gun.name)}</dd></div>` : ''}${SS.Ways && SS.Ways.has(pick) ? `<div class="pk-wy${SS.Ways.done(pick) ? ' on' : ''}"><dt>The way out</dt><dd>${SS.Ways.done(pick) ? esc(SS.WAYS[pick].name) : 'Nobody has left yet'}</dd></div>` : ''}</dl><p class="pk-d">${m.desc.replace(/ Unlocks at wave \d+\.$/, '')}</p>`; if (!first) again(what, 'new');
      if (go) { go.disabled = lock; go.textContent = lock ? `Reach wave ${m.unlock} first` : room() ? 'Everybody in' : 'Start'; }
    };
    const see = (b) => { const o = pl.scrollWidth > pl.clientWidth + 4 ? { left: b.offsetLeft - pl.clientWidth / 2 + b.offsetWidth / 2 } : null; if (o) pl.scrollTo({ ...o, behavior: calm ? 'auto' : 'smooth' }); else { const t = b.offsetTop, h = b.offsetHeight; if (t < pl.scrollTop + h) pl.scrollTo({ top: t - h, behavior: calm ? 'auto' : 'smooth' }); else if (t + h > pl.scrollTop + pl.clientHeight - h) pl.scrollTo({ top: t + h * 2 - pl.clientHeight, behavior: calm ? 'auto' : 'smooth' }); } };
    pl.querySelectorAll('[data-map]').forEach((b) => { b.addEventListener('click', () => { if (pick === b.dataset.map) return; pick = b.dataset.map; show(); see(b); }); b.addEventListener('dblclick', () => { if (!g && open(mapOf(b.dataset.map))) api.start(b.dataset.map, { mode: s.mode }); }); });
    pk.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { if (s.mode === b.dataset.mode) return; s.mode = b.dataset.mode; SS.Save.save(); rules(); }));
    if (go) go.addEventListener('click', () => api.start(pick, { mode: s.mode }));
    pl.addEventListener('keydown', (e) => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); const B = [...pl.querySelectorAll('[data-map]')], i = B.indexOf(document.activeElement), b = B[(i + (e.key === 'ArrowDown' ? 1 : -1) + B.length) % B.length]; b.focus({ preventScroll: true }); b.click(); });
    cur.classList.add('still'); show(true); rules(true); const on = pl.querySelector('.pk-m.on'); if (on) { pl.scrollTop = on.offsetTop - pl.clientHeight / 2; pl.scrollLeft = on.offsetLeft - pl.clientWidth / 2 + on.offsetWidth / 2; } void cur.offsetWidth; cur.classList.remove('still');
    if (window.ResizeObserver) new ResizeObserver(() => { if (!pl.isConnected) return; mark(); if (getComputedStyle(body).overflowY === 'hidden') body.scrollTop = 0; }).observe(pl); seen = performance.now(); if (!lean.on) { lean.on = 1; requestAnimationFrame(live); }
  }

  // ---------- now showing: the loading screen ----------
  function loading(def, o = {}) {
    const C = cast(), box = $('ldCast'); $('ldArt').style.backgroundImage = `url(${art(def.id)})`; $('ldLine').textContent = o.mode === 'nightly' ? 'Tonight only.' : LINE[def.id] || ''; const M = o.mode === 'nightly' && SS.Nightly ? SS.Nightly.mode : modeOf(o.mode); $('ldMode').textContent = M.id === 'classic' ? '' : M.name; $('ldBill').innerHTML = bill(def, C);
    $('ldNames').innerHTML = C.map((c) => `<span><b>${esc(c.name)}</b><small>as ${esc(c.role)}</small></span>`).join(''); box.className = 'n' + C.length; box.innerHTML = C.map((c, i) => `<img alt="" style="--i:${i}">`).join(''); [...box.children].forEach((im, i) => portrait(C[i].p, (u) => { im.src = u; im.classList.add('on'); }));
  }

  SS.MainMenu = { init, refresh, renderPlay, loading, closeSub: () => closeSub(true), setPick(id) { pick = id; } };
})(window.SS);
