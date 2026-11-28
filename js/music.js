// DEAD HOURS — music
// 1) An original, adaptive horror score synthesized live with Web Audio (no audio files):
//    lobby piece, plus in-game layers that fade in and out with the action:
//    calm (drones, sparse piano) → tension (Phrygian bass pulse) → fight (industrial drums) → boss (choir, distorted bass).
// 2) "My music": plays audio files the player picks from their own device. Files are stored only in
//    this browser (IndexedDB) and never uploaded.
(function (SS) {
  const A = () => SS.Audio;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rand = (a, b) => a + Math.random() * (b - a);
  const chance = (p) => Math.random() < p;

  // ---------- harmony (all original) ----------
  // Lobby: Dm(add9) → Bbmaj7 → Gm6 → A7(b9), slow and sad
  const LOBBY = [
    { root: 38, tones: [50, 57, 62, 65, 69, 76] },
    { root: 34, tones: [46, 53, 58, 62, 65, 69] },
    { root: 31, tones: [43, 50, 55, 58, 62, 64] },
    { root: 33, tones: [45, 52, 57, 61, 64, 70] },
  ];
  const ARP_STEPS = [0, 3, 6, 8, 11, 14], ARP_IDX = [1, 2, 3, 2, 4, 3];
  const MINOR = [50, 52, 53, 55, 57, 58, 60, 62];        // D natural minor (piano)
  const BASS = [38, 38, 39, 38, 38, 38, 41, 39];          // D Phrygian ostinato (8ths over 1 bar)
  const CHOIR = [[62, 65, 69], [63, 67, 70], [62, 65, 69], [61, 64, 67]]; // Dm, Eb, Dm, C#dim

  const M = SS.Music = {
    mode: 'off', bus: null, layers: {}, timer: null, nextT: 0, step: 0, lastOver: false,
    state: { wave: false, intensity: 0, boss: false, low: false, over: false },

    // ---------------- engine ----------------
    init() {
      const c = A().ctx;
      if (!c) return false;
      if (this.bus) return true;
      this.bus = c.createGain(); this.bus.gain.value = 0.0001;
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.lp.Q.value = 0.4;
      this.bus.connect(this.lp); this.lp.connect(A().master);
      this.rev = c.createConvolver(); this.rev.buffer = this.impulse(3.4, 2.4);
      const wet = c.createGain(); wet.gain.value = 0.6; this.rev.connect(wet); wet.connect(this.bus);
      for (const [n, send] of [['lobby', 0.65], ['calm', 0.7], ['tension', 0.35], ['fight', 0.18], ['boss', 0.4]]) {
        const g = c.createGain(); g.gain.value = 0; g.connect(this.bus);
        const s = c.createGain(); s.gain.value = send; g.connect(s); s.connect(this.rev);
        this.layers[n] = { g, target: 0 };
      }
      const k = 30, curve = new Float32Array(1024); // soft-clip for the dirty bass
      for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x)); }
      this.curve = curve;
      return true;
    },
    impulse(sec, decay) {
      const c = A().ctx, len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
      return b;
    },
    start() {
      if (!this.init()) return;
      this.applyVolume();
      if (!this.timer) { this.nextT = A().ctx.currentTime + 0.15; this.timer = setInterval(() => this.tick(), 30); }
      this.refresh();
    },
    setMode(mode) { this.mode = mode; this.lastOver = false; this.refresh(); },
    setState(s) { Object.assign(this.state, s); },
    stepDur() { return this.mode === 'lobby' ? 0.25 : 60 / 92 / 4; },
    useOriginal() { return SS.settings().soundtrack === 'original'; },
    tick() {
      const c = A().ctx; if (!c || c.state !== 'running') return;
      if (this.nextT < c.currentTime - 0.4) this.nextT = c.currentTime + 0.05; // tab was asleep: don't burst
      const ahead = c.currentTime + 0.22;
      while (this.nextT < ahead) {
        if (this.useOriginal() && this.mode !== 'off') this.schedule(this.step, this.nextT);
        this.nextT += this.stepDur(); this.step++;
      }
      this.mix();
    },
    mix() {
      const c = A().ctx, L = this.layers, s = this.state, now = c.currentTime;
      const on = this.useOriginal(), game = on && this.mode === 'game', lobby = on && this.mode === 'lobby';
      const set = (n, v, tc = 1.6) => { if (Math.abs(L[n].target - v) > 0.002) { L[n].target = v; L[n].g.gain.setTargetAtTime(v, now, tc); } };
      set('lobby', lobby ? 1 : 0, 2);
      set('calm', game && !s.over ? (s.boss ? 0.45 : 1) : 0);
      set('tension', game && s.wave && !s.over ? (s.boss ? 0.5 : 1) : 0, 1.2);
      set('fight', game && s.wave && !s.over ? Math.max(s.boss ? 1 : 0, s.intensity) : 0, 1.0);
      set('boss', game && s.boss && !s.over ? 1 : 0, 0.7);
      const cut = s.low && game ? 650 : 18000; // nearly dead: everything goes muffled
      if (Math.abs((this._cut || 0) - cut) > 1) { this._cut = cut; this.lp.frequency.setTargetAtTime(cut, now, 0.5); }
      if (game && s.over && !this.lastOver) { this.lastOver = true; this.deathMotif(now + 0.6); }
    },
    applyVolume() {
      const s = SS.settings();
      if (this.bus) this.bus.gain.setTargetAtTime(Math.max(0.0001, s.music * 0.9), A().ctx.currentTime, 0.3);
      if (this.audio) this.audio.volume = Math.min(1, s.music * s.volume);
    },
    // Switch between the original score, the player's own files, or silence
    refresh() {
      if (!A().ctx) return;
      const st = SS.settings().soundtrack, wantCustom = st === 'custom' && this.mode !== 'off' && this.tracks && this.tracks.length;
      if (wantCustom) this.playCustom(); else this.stopCustom();
      this.mix();
    },

    // ---------------- instruments ----------------
    env(t, a, peak, hold, rel) {
      const g = A().ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
      g.gain.setValueAtTime(Math.max(0.0002, peak), t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
      return g;
    },
    piano(m, t, vel, dst) {
      const c = A().ctx, f = mtof(m), out = c.createGain();
      out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vel, t + 0.006);
      out.gain.exponentialRampToValueAtTime(vel * 0.3, t + 0.35); out.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(260, f * 1.6), t + 1.6);
      for (const [h, type, a] of [[1, 'triangle', 1], [2, 'sine', 0.38], [3, 'sine', 0.12], [4.03, 'sine', 0.05]]) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.value = f * h; o.detune.value = rand(-6, 6); g.gain.value = a;
        o.connect(g); g.connect(lp); o.start(t); o.stop(t + 3.5);
      }
      lp.connect(out); out.connect(dst);
    },
    musicBox(m, t, vel, dst) {
      const c = A().ctx, f = mtof(m);
      for (const [h, a, d] of [[1, 1, 1.6], [4.2, 0.25, 0.4], [6.8, 0.1, 0.25]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * h;
        const g = this.env(t, 0.004, vel * a, 0, d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + 0.1);
      }
    },
    pad(ms, t, dur, vol, dst, bright = 900) {
      const c = A().ctx, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = bright; lp.Q.value = 0.7;
      const g = this.env(t, dur * 0.35, vol, dur * 0.3, dur * 0.35); lp.connect(g); g.connect(dst);
      for (const m of ms) for (const det of [-9, 8]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det + rand(-3, 3);
        o.connect(lp); o.start(t); o.stop(t + dur + 0.1);
      }
    },
    bass(m, t, dur, vol, dst, dirty) {
      const c = A().ctx, f = mtof(m), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
      lp.frequency.setValueAtTime(dirty ? 1400 : 900, t); lp.frequency.exponentialRampToValueAtTime(dirty ? 260 : 160, t + dur);
      const g = this.env(t, 0.008, vol, dur * 0.4, dur * 0.6);
      let node = lp;
      if (dirty) { const sh = c.createWaveShaper(); sh.curve = this.curve; lp.connect(sh); node = sh; }
      node.connect(g); g.connect(dst);
      for (const [type, mul, det] of [['sawtooth', 1, 0], ['square', 0.5, 4]]) {
        const o = c.createOscillator(); o.type = type; o.frequency.value = f * mul; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 0.05);
      }
    },
    noiseHit(t, dur, vol, dst, type, freq, q = 1) {
      const c = A().ctx, s = c.createBufferSource(); s.buffer = A().nb;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = this.env(t, 0.002, vol, 0, dur); s.connect(f); f.connect(g); g.connect(dst); s.start(t, rand(0, 1)); s.stop(t + dur + 0.05);
    },
    kick(t, vol, dst, pitch = 1) {
      const c = A().ctx, o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(150 * pitch, t); o.frequency.exponentialRampToValueAtTime(42 * pitch, t + 0.16);
      const g = this.env(t, 0.003, vol, 0.04, 0.32); o.connect(g); g.connect(dst); o.start(t); o.stop(t + 0.4);
      this.noiseHit(t, 0.02, vol * 0.25, dst, 'highpass', 3000);
    },
    clank(t, vol, dst) { // industrial metal hit
      this.noiseHit(t, 0.18, vol, dst, 'bandpass', 1700, 1.2);
      const c = A().ctx;
      for (const f of [331, 487, 742]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; const g = this.env(t, 0.002, vol * 0.08, 0, 0.35); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; o.connect(hp); hp.connect(g); g.connect(dst); o.start(t); o.stop(t + 0.4); }
    },
    hat(t, vol, dst) { this.noiseHit(t, 0.04, vol, dst, 'highpass', 7500); },
    choir(ms, t, dur, vol, dst) { // formant-filtered "aah"
      const c = A().ctx, g = this.env(t, dur * 0.3, vol, dur * 0.45, dur * 0.25); g.connect(dst);
      const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter();
      f1.type = f2.type = 'bandpass'; f1.frequency.value = 780; f2.frequency.value = 1180; f1.Q.value = 5; f2.Q.value = 6;
      f1.connect(g); f2.connect(g);
      for (const m of ms) for (const det of [-12, 0, 11]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
        const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = rand(4.5, 5.8); lg.gain.value = 6; lfo.connect(lg); lg.connect(o.detune);
        o.connect(f1); o.connect(f2); o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
      }
    },
    scrape(t, vol, dst) { // distant metal dragging
      const c = A().ctx, s = c.createBufferSource(); s.buffer = A().nb; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9;
      f.frequency.setValueAtTime(rand(300, 600), t); f.frequency.exponentialRampToValueAtTime(rand(1800, 3200), t + 2.2);
      const g = this.env(t, 0.6, vol, 0.6, 1.2); s.connect(f); f.connect(g); g.connect(dst); s.start(t); s.stop(t + 2.6);
    },
    deathMotif(t) { // slow falling piano when the run ends
      const d = this.layers.lobby.g; this.layers.lobby.g.gain.setTargetAtTime(1, t - 0.5, 0.2);
      [74, 72, 69, 65, 62, 57, 50].forEach((m, i) => this.piano(m, t + i * 0.55, 0.16 - i * 0.012, d));
      this.pad([38, 45, 50, 53], t, 5, 0.04, d, 500);
      setTimeout(() => { if (this.mode === 'game') this.layers.lobby.g.gain.setTargetAtTime(0, A().ctx.currentTime, 1.5); }, 4500);
    },

    // ---------------- the score ----------------
    schedule(step, t) {
      if (this.mode === 'lobby') this.lobbyStep(step, t);
      else if (this.mode === 'game') this.gameStep(step, t);
    },
    lobbyStep(step, t) {
      const L = this.layers.lobby.g, bar = Math.floor(step / 16), s = step % 16, ch = LOBBY[bar % 4];
      if (s === 0) {
        this.piano(ch.root, t, 0.2, L);
        if (bar % 2 === 0) this.pad(ch.tones.slice(1, 4), t, 8.2, 0.035, L, 700);
        if (bar % 8 === 7) this.scrape(t + 1.5, 0.05, L);
      }
      const ai = ARP_STEPS.indexOf(s);
      if (ai >= 0 && !chance(0.22)) this.piano(ch.tones[ARP_IDX[ai]], t + rand(0, 0.02), rand(0.07, 0.12), L);
      if ((s === 8 || s === 12) && chance(0.35)) this.musicBox(ch.tones[5] + (chance(0.5) ? 12 : 0), t, 0.05, L);
    },
    gameStep(step, t) {
      const Ly = this.layers, bar = Math.floor(step / 16), s = step % 16, barDur = this.stepDur() * 16;
      // calm: drones, low piano, distant scrapes
      if (Ly.calm.target > 0.01) {
        if (s === 0 && bar % 4 === 0) this.pad([26, 38, 45], t, barDur * 4.2, 0.06, Ly.calm.g, 420);
        if (s === 0 && bar % 2 === 0) this.piano(MINOR[Math.floor(Math.random() * MINOR.length)] - 12, t, 0.13, Ly.calm.g);
        if (s === 10 && chance(0.25)) this.piano(chance(0.5) ? 75 : 73, t, 0.05, Ly.calm.g); // dissonant high note
        if (s === 4 && bar % 8 === 5) this.scrape(t, 0.05, Ly.calm.g);
      }
      // tension: Phrygian bass pulse + ticking
      if (Ly.tension.target > 0.01) {
        if (s % 2 === 0) this.bass(BASS[s / 2], t, this.stepDur() * 1.6, 0.09, Ly.tension.g, false);
        if (s % 4 === 2) this.hat(t, 0.025, Ly.tension.g);
      }
      // fight: industrial drums
      if (Ly.fight.target > 0.01) {
        const F = Ly.fight.g;
        if (s === 0 || s === 6 || s === 8 || (s === 14 && chance(0.5))) this.kick(t, 0.3, F);
        if (s === 4 || s === 12) this.clank(t, 0.12, F);
        if (s % 2 === 0) this.hat(t, s % 4 === 0 ? 0.018 : 0.03, F);
        if (bar % 4 === 3 && s >= 12) this.kick(t, 0.18, F, 1.8 - (s - 12) * 0.15); // tom fill
      }
      // boss: choir, dirty 16th bass, double-time kicks, stabs
      if (Ly.boss.target > 0.01) {
        const B = Ly.boss.g;
        if (s === 0 && bar % 2 === 0) this.choir(CHOIR[(bar / 2) % 4], t, barDur * 2.05, 0.06, B);
        this.bass(s % 8 < 6 ? 26 : 27, t, this.stepDur() * 0.9, 0.06, B, true);
        if (s % 4 === 0) this.kick(t, 0.26, B, 0.9);
        if (s === 0 && bar % 4 === 0) this.pad([38, 39, 45, 50], t, 0.6, 0.12, B, 2200); // brass-like stab
      }
    },

    // ---------------- "My music" (files from the player's own device) ----------------
    tracks: [], idx: 0, audio: null, url: null,
    db() {
      if (this._db) return this._db;
      this._db = new Promise((res, rej) => {
        try {
          const r = indexedDB.open('deadhours-music', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('tracks', { keyPath: 'id', autoIncrement: true });
          r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
        } catch (e) { rej(e); }
      });
      return this._db;
    },
    async loadTracks() {
      try {
        const db = await this.db();
        this.tracks = await new Promise((res) => { const q = db.transaction('tracks').objectStore('tracks').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); });
      } catch (e) { /* storage blocked: keep tracks for this session only */ }
      return this.tracks;
    },
    async addFiles(files) {
      const list = [...files].filter((f) => f.type.startsWith('audio/') || /\.(mp3|ogg|wav|m4a|aac|flac|opus|webm)$/i.test(f.name));
      for (const f of list) {
        const rec = { name: f.name.replace(/\.[^.]+$/, ''), blob: f };
        try {
          const db = await this.db();
          await new Promise((res) => { const q = db.transaction('tracks', 'readwrite').objectStore('tracks').add(rec); q.onsuccess = () => { rec.id = q.result; res(); }; q.onerror = () => res(); });
        } catch (e) { /* not persisted */ }
        this.tracks.push(rec);
      }
      return list.length;
    },
    async clearTracks() {
      this.stopCustom(); this.tracks = [];
      try { const db = await this.db(); db.transaction('tracks', 'readwrite').objectStore('tracks').clear(); } catch (e) { /* ignore */ }
    },
    playCustom() {
      if (!this.tracks.length) return;
      if (!this.audio) {
        this.audio = new Audio(); this.audio.preload = 'auto';
        this.audio.addEventListener('ended', () => { this.idx = (this.idx + 1) % this.tracks.length; this.loadCurrent(true); });
      }
      if (!this.audio.src || this.audio.paused) this.loadCurrent(true);
      this.applyVolume();
    },
    loadCurrent(play) {
      const tr = this.tracks[this.idx % this.tracks.length]; if (!tr) return;
      if (this.url) URL.revokeObjectURL(this.url);
      this.url = URL.createObjectURL(tr.blob); this.audio.src = this.url; this.nowPlaying = tr.name;
      if (play) { const p = this.audio.play(); if (p && p.catch) p.catch(() => {}); }
    },
    nextTrack() { if (!this.tracks.length || !this.audio) return; this.idx = (this.idx + 1) % this.tracks.length; this.loadCurrent(true); },
    stopCustom() { if (this.audio) { this.audio.pause(); } },
  };
})(window.SS);
