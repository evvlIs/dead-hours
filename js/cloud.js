// DEAD HOURS — accounts and cloud save (optional). Log in with an email and a password and your save follows you to
// every device: browser, phone, the desktop app. Accounts and saves live in Supabase (auth + one row per player in a
// "saves" table that only its owner can read or write). The local save stays the one the game plays from; this file
// copies it up a few seconds after every change and pulls the cloud copy down when you log in or open the game.
// If this device and the cloud both changed since they last matched, you choose which one to keep.
(function (SS) {
  'use strict';
  const URL = 'https://ficpiryssfmwkzwgkoed.supabase.co';
  const KEY = 'sb_publishable_AIVaKsvzhNtXw7jDH4s46g_pwhT6PAo'; // the public key: safe in the page, the table's rules do the guarding
  const SESS = 'deadHours.cloud.session', SYNC = 'deadHours.cloud.sync', SAVE = 'deadHours.save.v2';

  const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full or blocked */ } };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ':' + s.length; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let sess = get(SESS), busy = false, msg = '', msgBad = false, lastSync = 0, pushT = 0, conflict = null;
  const C = SS.Cloud = { onChange: null }; // main.js sets onChange to redraw the lobby when the save or the account changes
  const changed = () => { try { C.onChange && C.onChange(); } catch (e) { /* ignore */ } };

  // ---------- talking to Supabase ----------
  async function call(path, { method = 'GET', body, token, prefer, keepalive } = {}) {
    const h = { apikey: KEY, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    if (prefer) h.Prefer = prefer;
    const r = await fetch(URL + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, keepalive });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { /* not json */ }
    if (!r.ok) { const e = new Error((j && (j.msg || j.error_description || j.message || j.error)) || 'HTTP ' + r.status); e.status = r.status; e.code = j && (j.error_code || j.code); throw e; }
    return j;
  }
  function keep(j) { // a session from the auth server
    sess = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, id: j.user.id, email: j.user.email };
    put(SESS, sess);
  }
  async function token() {
    if (!sess) return null;
    if (Date.now() < sess.exp - 60000) return sess.access;
    try { keep(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: sess.refresh } })); return sess.access; }
    catch (e) { if (e.status === 400 || e.status === 401) { sess = null; put(SESS, null); changed(); } throw e; }
  }
  function nice(e) { // the auth server's messages, in plain words
    const m = String((e && e.message) || e), c = e && e.code;
    if (c === 'invalid_credentials' || /invalid login/i.test(m)) return 'Wrong email or password.';
    if (c === 'user_already_exists' || /already registered/i.test(m)) return 'There is already an account with this email. Log in instead.';
    if (c === 'weak_password' || /password should/i.test(m)) return 'The password needs at least 6 characters.';
    if (c === 'email_not_confirmed') return 'Confirm your email first: there is a link in your inbox.';
    if (c === 'email_provider_disabled' || /signups not allowed|provider is disabled/i.test(m)) return 'Accounts are switched off on the server right now.';
    if (c === 'over_email_send_rate_limit' || /rate limit/i.test(m)) return 'Too many tries. Wait a minute and try again.';
    if (/failed to fetch|network/i.test(m)) return 'No connection to the save server. Check your internet.';
    return m;
  }

  // ---------- the save ----------
  const localStr = () => JSON.stringify(SS.Save.data);
  const summary = (d) => ({ coins: d.coins || 0, wave: d.bestWave || 0, kills: d.kills || 0, outfits: ((d.owned && d.owned.outfits) || []).length, skins: ((d.owned && d.owned.wskins) || []).length });
  const fresh = (d) => { const s = summary(d); return !s.coins && !s.wave && !s.kills && s.outfits <= 1 && !s.skins; };
  async function pull() {
    const rows = await call('/rest/v1/saves?select=data,updated_at&user_id=eq.' + sess.id, { token: await token() });
    return rows && rows[0] ? rows[0] : null;
  }
  async function push(keepalive) {
    const s = localStr();
    await call('/rest/v1/saves', { method: 'POST', token: await token(), prefer: 'resolution=merge-duplicates,return=minimal', keepalive, body: { user_id: sess.id, data: SS.Save.data, updated_at: new Date().toISOString() } });
    put(SYNC, { id: sess.id, h: hash(s) }); lastSync = Date.now();
  }
  function apply(data) { // the cloud copy becomes this device's save
    localStorage.setItem(SAVE, JSON.stringify(data));
    SS.Save.load(); if (SS.Prestige) SS.Prestige.catchUp(); // the same loading (and old-save upgrades) as at startup
  }

  // compare this device with the cloud and do the right thing; returns once settled (or a choice is waiting)
  async function sync() {
    if (!sess || busy || conflict) return;
    busy = true; changed();
    try {
      const row = await pull(), rec = get(SYNC), ls = localStr();
      if (!row) await push(); // a new account: this device's save goes up
      else {
        const cs = JSON.stringify(row.data), mine = rec && rec.id === sess.id ? rec.h : null;
        if (cs === ls) { put(SYNC, { id: sess.id, h: hash(ls) }); lastSync = Date.now(); }
        else if (mine && hash(ls) === mine) { apply(row.data); await push(); say('Your save was updated from the cloud.'); } // only the cloud moved on
        else if (mine && hash(cs) === mine) await push(); // only this device moved on
        else if (!mine && fresh(SS.Save.data)) { apply(row.data); await push(); say('Your cloud save is loaded.'); } // a new device with nothing on it yet
        else conflict = { local: SS.Save.data, cloud: row.data, at: row.updated_at };
      }
    } catch (e) { say(nice(e), true); }
    busy = false; changed();
    if (conflict) ask();
  }
  function say(t, bad) { msg = t; msgBad = !!bad; changed(); }

  // every local save goes up a few seconds later (one upload for a burst of changes)
  const save0 = SS.Save.save.bind(SS.Save);
  SS.Save.save = function () {
    save0();
    if (!sess || conflict) return;
    clearTimeout(pushT); pushT = setTimeout(() => { if (!busy) push().then(changed, (e) => say(nice(e), true)); }, 3000);
  };
  // leaving the page: send what is still waiting
  addEventListener('pagehide', () => { if (sess && pushT && !conflict && sess.exp > Date.now()) { clearTimeout(pushT); pushT = 0; push(true).catch(() => {}); } });
  addEventListener('online', () => sync());

  // ---------- this device or the cloud? ----------
  function ask() {
    if (document.getElementById('cloudPick')) return;
    const box = document.createElement('div'); box.id = 'cloudPick'; box.className = 'screen modal';
    const card = (label, d, k) => { const s = summary(d); return `<button class="cp-opt" data-keep="${k}"><b>${label}</b><span>¢ ${s.coins} coins</span><span>best wave ${s.wave} · ${s.kills} kills</span><span>${s.outfits} outfits · ${s.skins} weapon skins</span></button>`; };
    box.innerHTML = `<div class="card wide"><h2>Which save do you keep?</h2><p class="tip">This device and your account both have progress the other one does not. Pick the one to keep: the other is replaced everywhere.</p>
      <div class="cp-row">${card('This device', conflict.local, 'local')}${card('Your account (cloud)', conflict.cloud, 'cloud')}</div>
      <button class="btn small" data-keep="later">Decide later</button></div>`;
    document.body.appendChild(box);
    box.querySelectorAll('[data-keep]').forEach((b) => b.addEventListener('click', async () => {
      const k = b.dataset.keep, c = conflict; box.remove();
      if (k === 'later') { say('Cloud save is paused until you choose a save.', true); return; }
      conflict = null; busy = true; changed();
      try { if (k === 'cloud') apply(c.cloud); await push(); say(k === 'cloud' ? 'Your cloud save is loaded.' : 'This device\'s save is now in the cloud.'); } catch (e) { say(nice(e), true); }
      busy = false; changed();
    }));
  }

  // ---------- the Account tab ----------
  C.render = function (body) {
    const status = msg ? `<p class="cl-msg ${msgBad ? 'bad' : ''}">${esc(msg)}</p>` : '';
    if (sess) {
      const when = lastSync ? new Date(lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
      body.innerHTML = `<h2>Your account</h2><p class="cl-who">Signed in as <b>${esc(sess.email)}</b></p>
        <p class="tip">Your save is in the cloud. Log in with the same email on another device (phone, browser, the desktop app) and you play on with the same coins, outfits, perks and records. Last synced: ${busy ? 'syncing…' : when}.</p>${status}
        <button class="btn go" id="clSync" ${busy ? 'disabled' : ''}>Sync now</button> <button class="btn" id="clOut">Log out</button>
        ${conflict ? '<p><button class="btn go" id="clPick">Choose which save to keep</button></p>' : ''}`;
      body.querySelector('#clSync').addEventListener('click', () => { msg = ''; sync(); });
      body.querySelector('#clOut').addEventListener('click', () => {
        const t = sess.access; clearTimeout(pushT); pushT = 0;
        call('/auth/v1/logout', { method: 'POST', token: t }).catch(() => {});
        sess = null; conflict = null; put(SESS, null); put(SYNC, null); say('Logged out. Your save stays on this device.');
      });
      const pk = body.querySelector('#clPick'); if (pk) pk.addEventListener('click', ask);
      return;
    }
    body.innerHTML = `<h2>Account</h2><p class="tip">Optional. With an account your save is kept in the cloud and follows you to every device: phone, browser and the desktop app. Without one, everything still works and stays on this device.</p>
      <form id="clForm" autocomplete="on">
        <label class="fld">Email <input id="clMail" type="email" autocomplete="email" required maxlength="120"></label>
        <label class="fld">Password <input id="clPass" type="password" autocomplete="current-password" required minlength="6" maxlength="72"></label>
        ${status}
        <button class="btn go" type="submit" data-act="in" ${busy ? 'disabled' : ''}>Log in</button> <button class="btn" type="submit" data-act="up" ${busy ? 'disabled' : ''}>Create account</button>
      </form><p class="tip">When you log in on a device that already has progress, the game asks which save to keep. Use at least 6 characters for the password, and not one you use anywhere else.</p>`;
    let act = 'in';
    body.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => { act = b.dataset.act; }));
    body.querySelector('#clForm').addEventListener('submit', async (e) => {
      e.preventDefault(); if (busy) return;
      const email = body.querySelector('#clMail').value.trim(), password = body.querySelector('#clPass').value;
      busy = true; say(act === 'up' ? 'Creating your account…' : 'Logging in…');
      try {
        const j = act === 'up' ? await call('/auth/v1/signup', { method: 'POST', body: { email, password } }) : await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
        if (!j.access_token) { busy = false; say('Account created. Confirm it with the link in your email, then log in.'); return; }
        keep(j); put(SYNC, null); busy = false; say(act === 'up' ? 'Account created. Your save is going up to the cloud.' : 'Logged in.');
        await sync();
      } catch (err) { busy = false; say(nice(err), true); }
    });
  };
  C.signedIn = () => !!sess;
  C.rpc = async (fn, body) => call('/rest/v1/rpc/' + fn, { method: 'POST', body: body || {}, token: await token() }); // the leaderboards' functions (js/boards.js)

  // opening the game while logged in: catch up with the cloud
  if (sess) setTimeout(sync, 1500);
})(window.SS);
