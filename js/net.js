// DEAD HOURS — online co-op over WebRTC (PeerJS). Free: no own server needed.
// The host's browser runs the zombies/waves/loot; guests send their position, shots and hits.
(function (SS) {
  const PREFIX = 'deadhours-v1-';
  const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const MAX_PLAYERS = 4;
  const PeerCls = () => window.Peer || (window.peerjs && window.peerjs.Peer);
  const clean = (s) => String(s || 'Survivor').replace(/[<>&"']/g, '').slice(0, 14) || 'Survivor';

  const Net = SS.Net = {
    active: false, isHost: false, code: null, myId: 'h',
    peer: null, hostConn: null, conns: {}, players: {}, nextId: 1, inGame: false,
    onLobby: null, onGame: null, onStatus: null,

    me() { const s = SS.Save.data; return { name: clean(s.name), outfit: s.equip.outfit, gear: s.equip.gear }; },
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
          this.players[id] = { id, name: clean(m.name), outfit: m.outfit, gear: m.gear };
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

    leave() {
      const wasActive = this.active;
      this.active = false; this.inGame = false;
      try { for (const id in this.conns) this.conns[id].close(); } catch (e) { /* ignore */ }
      try { if (this.hostConn) this.hostConn.close(); } catch (e) { /* ignore */ }
      try { if (this.peer) this.peer.destroy(); } catch (e) { /* ignore */ }
      Object.assign(this, { isHost: false, code: null, myId: 'h', peer: null, hostConn: null, conns: {}, players: {} });
      if (wasActive && this.onLobby) this.onLobby();
    },
  };
})(window.SS);
