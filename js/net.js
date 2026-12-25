// DEAD HOURS — online co-op over WebRTC (PeerJS). Free: no own server needed.
// The host's browser runs the zombies/waves/loot; guests send their position, shots and hits.
(function (SS) {
  const PREFIX = 'deadhours-v1-';
  const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const MAX_PLAYERS = 4;
  // Public rooms: no server of our own keeps a list, so a public room also takes one of these well-known "slots" on
  // the signalling server. Find room asks every slot at once; the rooms that answer describe themselves.
  const PUB = 'deadhours-v1-pub-', SLOTS = 24;
  const PeerCls = () => window.Peer || (window.peerjs && window.peerjs.Peer);
  const clean = (s) => String(s || 'Survivor').replace(/[<>&"']/g, '').slice(0, 14) || 'Survivor';

  const Net = SS.Net = {
    active: false, isHost: false, code: null, myId: 'h',
    peer: null, hostConn: null, conns: {}, players: {}, nextId: 1, inGame: false,
    onLobby: null, onGame: null, onStatus: null,

    me() { const s = SS.Save.data; return { name: clean(s.name), outfit: s.equip.outfit, gear: s.equip.gear, back: s.equip.back || 'none', pet: s.equip.pet || 'none', ws: s.equip.wskins || {}, pr: SS.Prestige ? SS.Prestige.level() : 0, rk: SS.Prog ? SS.Prog.data().rank : 1 }; }, // ws: weapon skins, pr: prestige, rk: rank
    count() { return Object.keys(this.players).length; },

    create() {
      this.leave();
      return new Promise((resolve, reject) => {
        const P = PeerCls();
        if (!P) return reject(new Error('Network library failed to load (are you offline?)'));
        const code = Array.from({ length: 5 }, () => CHARS[(Math.random() * CHARS.length) | 0]).join('');
        const peer = new P(PREFIX + code, { debug: 0 });
        this.peer = peer;
        let opened = false;
        peer.on('open', () => {
          opened = true;
          Object.assign(this, { active: true, isHost: true, code, myId: 'h', conns: {}, nextId: 1 });
          this.players = { h: Object.assign({ id: 'h' }, this.me()) };
          this.emitLobby(); resolve(code);
        });
        peer.on('connection', (conn) => this.accept(conn));
        peer.on('error', (e) => {
          if (!opened) {
            if (e.type === 'unavailable-id') { this.create().then(resolve, reject); return; }
            this.leave(); reject(new Error('Could not create room (' + e.type + ')'));
          } else this.status('Network problem: ' + e.type);
        });
        peer.on('disconnected', () => { try { peer.reconnect(); } catch (err) { /* ignore */ } });
      });
    },

    accept(conn) {
      conn.on('open', () => {
        if (this.count() >= MAX_PLAYERS) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 400); return; }
        const id = 'p' + this.nextId++;
        conn.pid = id; this.conns[id] = conn;
        conn.send({ t: 'welcome', id, code: this.code, busy: this.inGame });
      });
      conn.on('data', (m) => {
        const id = conn.pid; if (!id || !m) return;
        if (m.t === 'chat') { SS.Chat.fromGuest(id, m.text); return; }
        if (m.t === 'hello' || m.t === 'upd') {
          if (m.t === 'hello') { const t = { t: 'chat', sys: 1, text: clean(m.name) + ' joined the room' }; SS.Chat.system(t.text); this.send(t); }
          this.players[id] = { id, name: clean(m.name), outfit: m.outfit, gear: m.gear, back: m.back || 'none', pet: SS.petOf && SS.petOf(m.pet) ? m.pet : 'none', ws: SS.Skins ? SS.Skins.clean(m.ws) : {}, pr: SS.Prestige ? SS.Prestige.clean(m.pr) : 0, rk: Math.max(1, Math.min(50, Math.floor(+m.rk) || 1)) };
          this.emitLobby(); return;
        }
        if (this.onGame) this.onGame(m, id);
      });
      conn.on('close', () => {
        const id = conn.pid; if (!id || !this.conns[id]) return;
        delete this.conns[id]; const who = this.players[id]; if (who) { const t = { t: 'chat', sys: 1, text: who.name + ' left' }; SS.Chat.system(t.text); this.send(t); } delete this.players[id];
        this.emitLobby();
        if (this.onGame) this.onGame({ t: 'left' }, id);
      });
    },

    join(rawCode) {
      this.leave();
      const code = String(rawCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      return new Promise((resolve, reject) => {
        const P = PeerCls();
        if (!P) return reject(new Error('Network library failed to load (are you offline?)'));
        if (code.length !== 5) return reject(new Error('Room codes have 5 characters'));
        const peer = new P({ debug: 0 });
        this.peer = peer;
        let done = false;
        const fail = (msg) => { if (done) return; done = true; this.leave(); reject(new Error(msg)); };
        peer.on('open', () => {
          const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
          this.hostConn = conn;
          conn.on('data', (m) => {
            if (!m) return;
            if (m.t === 'welcome') {
              done = true;
              Object.assign(this, { active: true, isHost: false, myId: m.id, code: m.code });
              conn.send(Object.assign({ t: 'hello' }, this.me()));
              resolve(m); return;
            }
            if (m.t === 'full') { fail('That room is full (max ' + MAX_PLAYERS + ')'); return; }
            if (m.t === 'chat') { if (m.sys) SS.Chat.system(m.text); else SS.Chat.show(m.from, m.text); return; }
            if (m.t === 'lobby') { this.players = m.players; if (this.onLobby) this.onLobby(); return; }
            if (this.onGame) this.onGame(m, 'h');
          });
          conn.on('close', () => {
            if (!this.active) return;
            this.leave(); this.status('The host closed the room.', true);
          });
        });
        peer.on('error', (e) => fail(e.type === 'peer-unavailable' ? 'Room not found — check the code' : 'Network problem (' + e.type + ')'));
        setTimeout(() => fail('Connection timed out — the room may be closed or your network blocks it'), 15000);
      });
    },

    // host → all guests, guest → host
    send(m) {
      if (!this.active) return;
      if (this.isHost) { for (const id in this.conns) { const c = this.conns[id]; if (c.open) c.send(m); } }
      else if (this.hostConn && this.hostConn.open) this.hostConn.send(m);
    },
    sendTo(id, m) { const c = this.conns[id]; if (this.isHost && c && c.open) c.send(m); },
    sendExcept(id, m) { if (!this.isHost) return; for (const k in this.conns) if (k !== id && this.conns[k].open) this.conns[k].send(m); },

    emitLobby() {
      if (this.isHost) this.send({ t: 'lobby', players: this.players });
      if (this.onLobby) this.onLobby();
    },
    updateMe() {
      if (!this.active) return;
      if (this.isHost) { this.players.h = Object.assign({ id: 'h' }, this.me()); this.emitLobby(); }
      else this.send(Object.assign({ t: 'upd' }, this.me()));
    },
    status(text, kicked) { if (this.onStatus) this.onStatus(text, kicked); },

    // ---------------- public rooms ----------------
    pub: false, pubPeer: null, pubSlot: -1, mapName: '',
    roomInfo() { const h = this.players.h; return { t: 'room', code: this.code, name: (h ? h.name : 'Survivor') + "'s room", n: this.count(), max: MAX_PLAYERS, busy: this.inGame, map: this.mapName || '' }; },
    // host: list the room in Find room (claim a free slot) or take it off the list
    setPublic(on) {
      if (!on || !this.isHost || !this.active) { this.unlist(); this.emitLobby(); return Promise.resolve(false); }
      if (this.pubPeer) return Promise.resolve(true);
      this.pub = true;
      const P = PeerCls(), order = Array.from({ length: SLOTS }, (_, i) => i).sort(() => Math.random() - 0.5);
      return new Promise((resolve) => {
        const next = () => {
          if (!this.pub || !this.active) return resolve(false);
          const slot = order.shift();
          if (slot === undefined) { this.pub = false; this.status('Every public slot is taken right now. Try again in a minute.'); return resolve(false); }
          const p = new P(PUB + slot, { debug: 0 }); let ok = false;
          p.on('open', () => {
            ok = true;
            if (!this.pub || !this.active) { try { p.destroy(); } catch (e) { /* ignore */ } return resolve(false); }
            this.pubPeer = p; this.pubSlot = slot; this.emitLobby(); resolve(true);
          });
          p.on('connection', (c) => { // someone looking for a room: tell them about this one, then hang up
            c.on('open', () => { c.send(this.roomInfo()); setTimeout(() => { try { c.close(); } catch (e) { /* ignore */ } }, 2000); });
          });
          p.on('error', (e) => {
            if (ok) return;
            try { p.destroy(); } catch (er) { /* ignore */ }
            if (e.type === 'unavailable-id') next(); // slot taken by another room: try the next one
            else { this.pub = false; this.status('Could not make the room public (' + e.type + ')'); resolve(false); }
          });
          p.on('disconnected', () => { try { p.reconnect(); } catch (er) { /* ignore */ } });
        };
        next();
      });
    },
    unlist() { this.pub = false; try { if (this.pubPeer) this.pubPeer.destroy(); } catch (e) { /* ignore */ } this.pubPeer = null; this.pubSlot = -1; },
    // anyone: ask every public slot at once and collect the rooms that answer
    findRooms(timeout = 7000) {
      return new Promise((resolve, reject) => {
        const P = PeerCls();
        if (!P) return reject(new Error('Network library failed to load (are you offline?)'));
        const peer = new P({ debug: 0 }), rooms = {}, finished = new Set();
        let done = false;
        const finish = () => { if (done) return; done = true; try { peer.destroy(); } catch (e) { /* ignore */ } resolve(Object.values(rooms).sort((a, b) => (a.busy - b.busy) || (b.n - a.n))); };
        const slotDone = (i) => { finished.add(i); if (finished.size >= SLOTS) finish(); };
        peer.on('open', () => {
          for (let i = 0; i < SLOTS; i++) {
            const c = peer.connect(PUB + i, { reliable: true, serialization: 'json' });
            c.on('data', (m) => { if (m && m.t === 'room' && m.code) rooms[m.code] = { code: String(m.code).slice(0, 5), host: clean(String(m.name || '').replace(/'s room$/, '')), n: +m.n || 1, max: +m.max || MAX_PLAYERS, busy: !!m.busy, map: String(m.map || '').replace(/[<>&"']/g, '').slice(0, 24) }; slotDone(i); try { c.close(); } catch (e) { /* ignore */ } });
            c.on('close', () => slotDone(i)); c.on('error', () => slotDone(i));
          }
        });
        peer.on('error', (e) => {
          if (e.type === 'peer-unavailable') { const m = /pub-(\d+)/.exec(e.message || ''); if (m) slotDone(+m[1]); return; } // an empty slot
          if (!done) { done = true; try { peer.destroy(); } catch (er) { /* ignore */ } reject(new Error('Could not search for rooms (' + e.type + ')')); }
        });
        setTimeout(finish, timeout);
      });
    },

    leave() {
      const wasActive = this.active;
      this.unlist(); this.mapName = '';
      this.active = false; this.inGame = false;
      try { for (const id in this.conns) this.conns[id].close(); } catch (e) { /* ignore */ }
      try { if (this.hostConn) this.hostConn.close(); } catch (e) { /* ignore */ }
      try { if (this.peer) this.peer.destroy(); } catch (e) { /* ignore */ }
      Object.assign(this, { isHost: false, code: null, myId: 'h', peer: null, hostConn: null, conns: {}, players: {} });
      if (wasActive && this.onLobby) this.onLobby();
    },
  };
})(window.SS);
