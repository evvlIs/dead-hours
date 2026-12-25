// DEAD HOURS — the leaderboards: tonight's Nightly Run, and the best wave on every map, alone or together.
//   SS.Boards.start(g) / end(g)   a match begins / is over (js/game.js); end gives { ask } for the results screen, or null
//   SS.Boards.result(el, bd)      writes where you landed into the results screen (js/main.js)
//   SS.Boards.render(body, api)   the page in the menu
// The scores live in the same Supabase project as the cloud saves, behind the functions in supabase/leaderboards.sql. Until that
// file has been run there, every call answers "not found" and the page says so. Only players who are signed in are on a board;
// anybody can read them. What goes up: your name in the game, rank, prestige, outfit, and the wave, kills and points of a match.
(function (SS) {
  'use strict';
  const fmt = (n) => Math.round(n || 0).toLocaleString('en-US'), P = () => SS.Prog, C = () => SS.Cloud;
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const day = () => P().dayKey(), mapOf = (id) => SS.MAPS.find((m) => m.id === id), num = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v) || 0));
  const who = () => { const m = SS.Net.me(); return { p_name: m.name || 'Survivor', p_prestige: m.pr || 0, p_rank: m.rk || 1, p_outfit: m.outfit || 'survivor' }; };
  const missing = (e) => e && (e.status === 404 || e.code === 'PGRST202'); // the functions are not in the database (yet)
  const nth = (n) => { const a = n % 100, b = n % 10; return fmt(n) + (a > 10 && a < 14 ? 'th' : b === 1 ? 'st' : b === 2 ? 'nd' : b === 3 ? 'rd' : 'th'); };
  const plain = (e) => { const m = String((e && e.message) || e); return /nobody has that code/.test(m) ? 'Nobody has that code. Check it letter by letter.' : /your own code/.test(m) ? 'That is your own code.' : /list is full/.test(m) ? 'Your list is full: a hundred people.' : /too fast|too few|too many/.test(m) ? 'The board did not accept this one.' : /failed to fetch|network/i.test(m) ? 'No connection to the boards. Check your internet.' : 'The boards did not answer. Try again in a moment.'; };
  let off = false; // the boards are not set up

  // ---------- a match ----------
  function boardOf(g) { if (g.mode.unranked) return null; if (g.mode.id === 'nightly') return 'n:' + ((g.md && g.md.N && g.md.N.day) || day()); return g.mode.id === 'classic' ? (g.net ? 'c:' : 'm:') + g.map.id : null; }
  const start = (g) => { g.bd = null; const b = boardOf(g); if (!b || off || !C() || !C().rpc || !C().signedIn()) return; g.bd = { board: b, run: C().rpc('dh_start', { p_board: b, ...who() }).catch((e) => { if (missing(e)) off = true; return null; }) }; };
  const end = (g) => {
    const b = g.bd; if (!b || g.quit && g.wave < 2 || g.wave < 1) return null; const w = g.wave, k = g.kills, p = Math.max(0, Math.round(g.points)); cache = {};
    return { board: b.board, ask: b.run.then((run) => (run ? C().rpc('dh_finish', { p_run: run, p_wave: w, p_kills: k, p_points: Math.min(2e9, p) }) : null)).catch((e) => ({ err: plain(e) })) };
  };
  const nameOf = (b) => (b[0] === 'n' ? 'tonight' : `${mapOf(b.slice(2)).name}${b[0] === 'c' ? ', together' : ''}`);
  async function result(el, bd) {
    const r = await bd.ask; if (!el || !el.isConnected || !r) return; if (r.err) { el.innerHTML = `<p>${esc(r.err)}</p>`; el.classList.add('on'); return; }
    el.innerHTML = `<button data-so="boards" data-arg="${esc(bd.board)}"><b>${nth(r.pos)}</b><span>of ${fmt(r.n)} on the board, ${esc(nameOf(bd.board))}<small>${r.new ? 'Your best one there.' : `Your best there is wave ${num(r.w, 1, 999)}.`}</small></span></button>`; el.classList.add('on'); if (r.pos <= 3 && r.new) SS.Audio.pgContract();
  }

  // ---------- the page ----------
  let cache = {}, at = null, coop = false, pals = false, me = null, crowns = null, msg = '', seq = 0;
  const read = async (b, f) => { const k = b + (f ? '|f' : ''), c = cache[k]; if (c && Date.now() - c.t < 45e3) return c.r; const r = await C().rpc('dh_board', { p_board: b, p_friends: !!f }); cache[k] = { t: Date.now(), r }; return r; };
  const row = (x) => { const p = num(x.pr, 0, 10), rk = num(x.rk, 1, 50), o = SS.OUTFITS.find((q) => q.id === SS.nowId('outfits', x.fit)); return `<li class="${x.me ? 'me' : ''}${x.pos < 4 ? ' p' + x.pos : ''}"><i>${fmt(x.pos)}</i>${P().emblem(rk, p + 1, 30)}<span><b>${SS.Prestige ? SS.Prestige.name(String(x.name), p) : esc(x.name)}</b><small>${o ? esc(o.name) : ''}${x.pal ? `${o ? ', ' : ''}on your list` : ''}</small></span><em>${fmt(x.t)}</em><strong>${num(x.w, 1, 999)}</strong></li>`; };
  function render(body, api) {
    if (api.arg) { const a = api.arg; coop = a[0] === 'c'; at = a[0] === 'n' ? 'n' : a.slice(2); } if (!at) at = 'n';
    const inn = C() && C().signedIn(), b = () => (at === 'n' ? 'n:' + day() : (coop ? 'c:' : 'm:') + at), q = (s) => body.querySelector(s), my = ++seq, live = () => my === seq && body.querySelector('.lb');
    const N = SS.Nightly.tonight(), best = SS.Save.data.best || {}, item = (id, name, sub, art) => `<button data-b="${id}" class="lb-m${at === id ? ' on' : ''}"><i style="background-image:url(${art})"></i><b>${esc(name)}</b><small>${sub}</small></button>`, card = (id) => (SS.Sky && SS.Sky.card(id)) || '';
    body.innerHTML = `<div class="lb"><nav class="lb-l" aria-label="Boards">${item('n', "Tonight's run", mapOf(N.map).name, card(N.map))}${SS.MAPS.map((m) => item(m.id, m.name, '', card(m.id))).join('')}</nav>
      <section class="lb-c"><header><h3></h3><div class="lb-sw"><span class="lb-co"><button data-co="0">Alone</button><button data-co="1">Together</button></span><span><button data-pal="0">Everybody</button><button data-pal="1">Friends</button></span></div></header><div class="lb-cap" aria-hidden="true"><span></span><span>Wave</span></div><ol class="lb-t" aria-live="polite"></ol><div class="lb-me"></div></section>
      <aside class="lb-r"></aside></div>`;
    const paintL = () => { body.querySelectorAll('[data-b]').forEach((x) => { const id = x.dataset.b, k = crowns && (id === 'n' ? crowns['n:' + day()] : crowns[(coop ? 'c:' : 'm:') + id]); x.classList.toggle('on', id === at); x.setAttribute('aria-current', id === at); if (id === 'n' && !k) return; x.lastElementChild.innerHTML = k ? `${SS.Prestige ? SS.Prestige.name(String(k.name), num(k.pr, 0, 10)) : esc(k.name)}, wave ${num(k.w, 1, 999)}` : best[id] ? `your best: wave ${best[id]}` : 'nobody yet'; }); };
    const load = async () => {
      const id = b(), tonight = at === 'n', T = q('.lb-t'), M = q('.lb-me'); q('.lb-c h3').textContent = tonight ? `Tonight: ${mapOf(N.map).name}` : mapOf(at).name; q('.lb-co').style.display = tonight ? 'none' : ''; body.querySelectorAll('[data-co]').forEach((x) => x.classList.toggle('on', (x.dataset.co === '1') === coop)); body.querySelectorAll('[data-pal]').forEach((x) => { x.classList.toggle('on', (x.dataset.pal === '1') === pals); if (x.dataset.pal === '1') x.disabled = !inn; }); paintL(); M.innerHTML = ''; q('.lb-cap span').textContent = tonight ? 'Points' : 'Kills';
      T.innerHTML = '<li class="lb-no">Reading the names…</li>'; let r; try { if (!C() || !C().rpc) throw new Error('network'); r = await read(id, pals && inn); off = false; } catch (e) { if (!live() || b() !== id) return; if (missing(e)) off = true; T.innerHTML = `<li class="lb-no">${off ? 'The boards are not switched on yet. Your records are still kept on this device.' : plain(e)}</li>`; return; }
      if (!live() || b() !== id) return; const L = (r && r.top) || [];
      T.innerHTML = L.length ? L.map(row).join('') : `<li class="lb-no">${pals ? 'None of your friends is on this board.' : tonight ? 'Nobody has been in tonight. Be the first.' : 'Nobody is on this board yet.'}</li>`;
      if (r && r.me && r.me.pos > 100) { const m = SS.Net.me(); M.innerHTML = `<ol class="lb-t">${row({ pos: r.me.pos, name: m.name || 'Survivor', pr: m.pr, rk: m.rk, fit: m.outfit, w: r.me.w, t: r.me.t, me: true })}</ol>`; } else if (inn && L.length && !(r && r.me)) M.innerHTML = `<p>${tonight ? 'You are not on tonight\'s board yet.' : 'You are not on this board yet. Play this map with the normal rules' + (coop ? ' in a room.' : ', alone.')}</p>`;
    };
    const side = () => {
      const S = q('.lb-r'); if (!S) return; if (!inn) { S.innerHTML = '<h4>Get your name on it</h4><p>You need an account, so a score belongs to somebody. It is free, and it keeps your save on every device.</p><button class="btn go" data-acc>Log in or sign up</button><p class="lb-s">Everybody sees the name you use in the game, your rank and your scores. Nobody sees your email.</p>'; q('[data-acc]').addEventListener('click', () => api.open('account')); return; }
      if (off) { S.innerHTML = ''; return; } if (!me) { S.innerHTML = '<p>…</p>'; return; }
      S.innerHTML = `<h4>Your code</h4><output class="lb-code">${esc(me.code)}</output><p>Friends type it in here, and you are on their list.</p><form><input maxlength="6" placeholder="A friend's code" aria-label="A friend's code" autocomplete="off" spellcheck="false"><button>Add</button></form><p class="lb-msg" role="status">${esc(msg)}</p>
        ${me.friends.length ? `<ul>${me.friends.map((f) => `<li>${P().emblem(num(f.rk, 1, 50), num(f.pr, 0, 10) + 1, 24)}<span>${SS.Prestige ? SS.Prestige.name(String(f.name), num(f.pr, 0, 10)) : esc(f.name)}</span><button data-off="${esc(f.code)}" aria-label="Take ${esc(f.name)} off your list">×</button></li>`).join('')}</ul>` : ''}
        <label class="lb-hide"><input type="checkbox" ${me.hidden ? 'checked' : ''}> Hide me from everybody</label><p class="lb-s">Everybody sees the name you use in the game, your rank and your scores. Nobody sees your email. <button data-leave>Delete my scores</button></p>`;
      const did = async (fn, a, t) => { try { const r = await C().rpc(fn, a); msg = t(r); cache = {}; me = await C().rpc('dh_me', who()); SS.Audio.uiClick(); } catch (e) { msg = plain(e); SS.Audio.deny(); } if (live()) { side(); load(); } };
      S.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const c = e.target.firstElementChild.value.trim(); if (c) did('dh_friend', { p_code: c, p_on: true }, (n) => `${n} is on your list.`); });
      S.querySelectorAll('[data-off]').forEach((x) => x.addEventListener('click', () => did('dh_friend', { p_code: x.dataset.off, p_on: false }, (n) => `${n} is off your list.`)));
      S.querySelector('.lb-hide input').addEventListener('change', (e) => did('dh_hide', { p_on: e.target.checked }, (r) => (r ? 'Only you see your scores now.' : 'Everybody sees your scores again.')));
      let sure = 0; S.querySelector('[data-leave]').addEventListener('click', (e) => { if (!sure) { sure = 1; e.target.textContent = 'Really? Every score of yours goes, for good'; return; } did('dh_leave', {}, () => 'Your scores and your list are gone.'); });
    };
    body.querySelectorAll('[data-b]').forEach((x) => x.addEventListener('click', () => { at = x.dataset.b; SS.Audio.uiClick(); load(); })); body.querySelectorAll('[data-co]').forEach((x) => x.addEventListener('click', () => { coop = x.dataset.co === '1'; SS.Audio.uiClick(); load(); })); body.querySelectorAll('[data-pal]').forEach((x) => x.addEventListener('click', () => { pals = x.dataset.pal === '1'; SS.Audio.uiClick(); load(); }));
    msg = ''; side(); const first = load(); { const on = q('.lb-m.on'), l = q('.lb-l'); if (on) { l.scrollTop = on.offsetTop - l.offsetTop - 120; l.scrollLeft = on.offsetLeft - l.offsetLeft - 60; } }
    first.then(async () => { if (!live() || off || !C() || !C().rpc) { if (live()) side(); return; } try { crowns = await C().rpc('dh_crowns', { p_day: day() }); if (live()) paintL(); if (inn) { me = await C().rpc('dh_me', who()); if (live()) side(); } } catch (e) { if (live()) side(); } });
  }

  SS.Boards = { start, end, result, render, boardOf };
})(window.SS);
