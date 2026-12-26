// DEAD HOURS — music
// 1) An original, adaptive horror score synthesized live with Web Audio (no audio files):
//    a menu song, plus in-game layers that fade in and out with the action:
//    calm (drones, sparse piano) → tension (Phrygian bass pulse) → fight (industrial drums) → boss (choir, distorted bass),
//    and a demonic ritual layer (tritone chant, ritual drums, bells) under the hell map and the thickest hordes.
// 2) "My music": plays audio files the player picks from their own device. Files are stored only in
//    this browser (IndexedDB) and never uploaded.
(function (SS) {
  const A = () => SS.Audio;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rand = (a, b) => a + Math.random() * (b - a);
  const chance = (p) => Math.random() < p;

  // ---------- harmony (all original) ----------
  const MINOR = [50, 52, 53, 55, 57, 58, 60, 62];        // D natural minor (piano)
  const BASS = [38, 38, 39, 38, 38, 38, 41, 39];          // D Phrygian ostinato (8ths over 1 bar)
  const CHOIR = [[62, 65, 69], [63, 67, 70], [62, 65, 69], [61, 64, 67]]; // Dm, Eb, Dm, C#dim
  const CHANT = [[38, 44, 50], [38, 45, 50], [37, 44, 49], [36, 42, 48]];  // low male voices: D–Ab tritone, D–A, C#–Ab, C–F# (ritual layer)

  // ---------- original melodies: [step in a 4-bar phrase (0–63), midi note, length in steps] ----------
  const phrase = (arr) => { const m = {}; for (const [s, n, l] of arr) (m[s] = m[s] || []).push([n, l || 4]); return m; };
  const THEMES = {
    mansion: phrase([[0, 74], [4, 77], [8, 76], [12, 74], [16, 73], [20, 74], [24, 69], [32, 70], [36, 74], [40, 72], [44, 70], [48, 69], [52, 67], [56, 69], [60, 65]]),            // a broken music box waltz
    school: phrase([[0, 76], [2, 76], [4, 79], [8, 76], [12, 74], [16, 72], [18, 72], [20, 74], [24, 72], [28, 71], [32, 69], [36, 72], [40, 71], [44, 69], [48, 68], [56, 69]]),   // a nursery tune on a cracked celesta
    forest: phrase([[0, 62, 8], [8, 65, 4], [12, 67, 10], [24, 65, 4], [28, 64, 4], [32, 62, 12], [48, 60, 6], [56, 57, 8]]),                                                          // a lonely wooden flute
    town: phrase([[0, 69, 12], [16, 72, 8], [24, 71, 8], [32, 68, 14], [48, 64, 8], [56, 65, 8]]),                                                                                       // a 1950s theremin
    carnival: phrase([[0, 67, 2], [2, 66, 2], [4, 67, 2], [6, 71, 6], [16, 69, 2], [18, 68, 2], [20, 69, 2], [22, 72, 6], [32, 74, 2], [34, 73, 2], [36, 74, 2], [38, 79, 4], [42, 78, 2], [44, 76, 4], [48, 75, 4], [52, 74, 4], [56, 70, 8]]), // a calliope waltz, half a step out of tune
    sakura: phrase([[0, 74, 8], [8, 75, 4], [12, 74, 4], [16, 70, 12], [32, 69, 8], [40, 67, 4], [44, 69, 4], [48, 62, 16]]),                                                         // shakuhachi over koto
    asylum: phrase([[0, 72], [4, 71], [8, 67], [12, 68], [16, 67], [20, 63], [24, 65], [28, 67], [32, 72], [36, 71], [40, 68], [44, 67], [48, 63], [56, 60]]),                       // an out-of-tune lullaby
    ravenmoor: phrase([[0, 64, 8], [8, 63, 8], [16, 60, 12], [32, 64, 6], [38, 67, 2], [40, 66, 8], [48, 63, 16]]),
    nattmark: phrase([[0, 69, 8], [20, 68, 8], [40, 64, 14]]),                                                                                                             // three notes in an empty flat, far apart                                                                      // a lonely piano in the rain
    gakuen: phrase([[0, 76, 4], [4, 79, 4], [8, 81, 2], [10, 79, 2], [12, 76, 4], [16, 74, 6], [22, 72, 2], [24, 74, 4], [28, 76, 4], [32, 77, 4], [36, 76, 2], [38, 74, 2], [40, 72, 6], [48, 69, 4], [52, 72, 4], [56, 74, 8]]), // a gentle piano tune after school
    tasogare: phrase([[0, 76, 4], [4, 77, 2], [6, 76, 2], [8, 72, 4], [12, 71, 4], [16, 69, 6], [22, 71, 2], [24, 72, 4], [28, 69, 4], [32, 76, 4], [36, 81, 4], [40, 77, 2], [42, 76, 2], [44, 72, 4], [48, 71, 4], [52, 72, 2], [54, 71, 2], [56, 69, 8]]), // a festival flute on a summer evening, A minor
    harvest: phrase([[0, 69, 4], [4, 72, 4], [8, 71, 2], [10, 69, 2], [12, 67, 4], [16, 64, 8], [24, 67, 4], [28, 69, 4], [32, 72, 6], [38, 74, 2], [40, 72, 4], [44, 71, 4], [48, 69, 12]]), // a lone fiddle on the porch
    slackwater: phrase([[0, 62, 3], [3, 65, 3], [6, 69, 6], [14, 68, 2], [16, 65, 8], [28, 64, 2], [30, 65, 2], [32, 62, 3], [35, 65, 3], [38, 70, 6], [46, 69, 2], [48, 64, 10], [60, 61, 4]]), // something slow, played well after closing time
    juniper: phrase([[0, 69, 4], [4, 76, 2], [6, 74, 2], [8, 72, 4], [12, 71, 2], [14, 72, 2], [16, 69, 8], [26, 65, 2], [28, 69, 4], [32, 77, 4], [36, 76, 2], [38, 74, 2], [40, 71, 4], [44, 68, 4], [48, 69, 10], [60, 64, 2], [62, 68, 2]]), // a carol nobody taught them
    vesper: phrase([[0, 67, 3], [3, 70, 1], [4, 72, 6], [12, 70, 2], [14, 67, 2], [16, 68, 8], [28, 65, 2], [30, 63, 2], [32, 67, 3], [35, 65, 1], [36, 63, 6], [44, 62, 2], [46, 60, 2], [48, 59, 8], [58, 62, 2], [60, 65, 4]]), // a muted horn on an empty avenue, C minor
    bayou: phrase([[0, 69, 4], [4, 72, 2], [6, 74, 6], [16, 76, 3], [20, 74, 2], [22, 72, 6], [32, 69, 4], [36, 67, 2], [38, 64, 10], [48, 69, 8]]), // a slide guitar on a porch somewhere across the water
    hellmouth: phrase([[0, 74, 4], [4, 75, 4], [8, 74, 2], [10, 72, 2], [12, 70, 4], [16, 69, 8], [24, 70, 4], [28, 72, 4], [32, 74, 6], [38, 77, 2], [40, 75, 4], [44, 74, 4], [48, 73, 8], [56, 74, 8]]), // the metal lead
  };
  const KOTO = [62, 63, 67, 69, 70, 74, 75, 79];                       // a Japanese pentatonic on D (koto arpeggios)
  const DOOM = [35, 35, 36, 33]; // Gehenna: B B C A, as low and slow as a riff goes
  const METAL = [38, 38, 46, 45], CHUG = [1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0]; // D D Bb A power chords, palm-muted 16ths
  const BOSS_RIFF = [50, 51, 50, 0, 53, 51, 50, 0, 50, 51, 53, 55, 56, 55, 53, 51]; // the boss theme's organ riff (D Phrygian)
  const BOSS_MEL = phrase([[0, 62, 6], [6, 63, 2], [8, 65, 8], [16, 63, 4], [20, 62, 4], [24, 61, 8], [32, 62, 6], [38, 63, 2], [40, 67, 8], [48, 68, 4], [52, 67, 4], [56, 63, 8]]);
  // ---------- the menu song (original): "Wind It Up" ----------
  // 96 bpm in D minor, 45 bars (about 1:52) that loop. Someone winds a music box and it plays the theme alone; a heart
  // starts, a choir comes in, and the band drops in under a Phrygian riff. The theme comes back on a lead guitar over
  // the choir; it all falls away to a piano nobody tuned and a chant on a tritone, builds again, twin guitars take the
  // theme home, and the music box runs down until someone winds it again.
  const SONG = [['wind', 1], ['box', 8], ['verse', 8], ['chorus', 8], ['fall', 4], ['build', 4], ['final', 8], ['end', 4]];
  const SONG_BARS = SONG.reduce((n, x) => n + x[1], 0);
  const PROG = [38, 46, 43, 45, 38, 46, 39, 45]; // power chords on D Bb G A, D Bb Eb A (the low string of a guitar in drop D)
  const LOWS = [38, 34, 31, 33, 38, 34, 39, 33]; // the same roots, low on the piano
  const VOX = [[62, 65, 69], [62, 65, 70], [62, 67, 70], [61, 64, 69], [62, 65, 69], [62, 65, 70], [63, 67, 70], [61, 64, 67]]; // the choir: Dm Bb Gm A, Dm Bb Eb A7
  const HOOK = phrase([ // the theme, 8 bars: a lullaby leaning on its neighbour notes, that turns Phrygian and climbs a diminished chord
    [0, 77], [4, 76, 2], [6, 77, 2], [8, 81], [12, 74], [16, 77], [20, 76, 2], [22, 77, 2], [24, 82], [28, 74],
    [32, 79], [36, 77, 2], [38, 76, 2], [40, 74], [44, 70], [48, 73], [52, 76], [56, 81], [60, 79, 2], [62, 76, 2],
    [64, 77], [68, 76, 2], [70, 77, 2], [72, 81], [76, 74], [80, 77], [84, 76, 2], [86, 77, 2], [88, 82], [92, 74],
    [96, 79], [100, 77, 2], [102, 75, 2], [104, 74], [108, 70], [112, 73], [116, 76], [120, 79], [124, 82]]);
  const HARM = phrase([ // the second guitar, a third above it
    [0, 81], [4, 79, 2], [6, 81, 2], [8, 84], [12, 77], [16, 81], [20, 79, 2], [22, 81, 2], [24, 86], [28, 77],
    [32, 82], [36, 81, 2], [38, 79, 2], [40, 77], [44, 74], [48, 76], [52, 79], [56, 85], [60, 82, 2], [62, 79, 2],
    [64, 81], [68, 79, 2], [70, 81, 2], [72, 84], [76, 77], [80, 81], [84, 79, 2], [86, 81, 2], [88, 86], [92, 77],
    [96, 82], [100, 81, 2], [102, 79, 2], [104, 77], [108, 74], [112, 76], [116, 79], [120, 82], [124, 85]]);
  const RIFF = [ // the verse: palm-muted D and the Phrygian Eb, answered by F–E, then by Bb–A ([step, root, accented])
    [[0, 38, 1], [2, 38], [3, 38], [5, 38], [6, 39, 1], [8, 38], [10, 38], [11, 38], [12, 41, 1], [14, 40, 1]],
    [[0, 38, 1], [2, 38], [3, 38], [5, 38], [6, 39, 1], [8, 38], [10, 38], [11, 38], [12, 46, 1], [14, 45, 1]]];
  const GALLOP = [0, 3, 6, 8, 11, 14], GALLOP_LEN = [3, 3, 2, 3, 3, 2]; // the chorus pushes in 3+3+2
  const CLIMB = { 0: [45, 4], 4: [46, 4], 8: [47, 2], 10: [48, 2], 12: [49, 1.5] }; // A Bb B C C#, then a breath before the last chorus
  const ARPS = [[86, 89, 93, 98], [86, 89, 94, 98], [86, 91, 94, 98], [85, 88, 93, 97], [86, 89, 93, 98], [86, 89, 94, 98], [87, 91, 94, 99], [85, 88, 91, 94]];
  const ARP_I = [0, 1, 2, 3, 2, 1, 2, 1];
  const RUN_DOWN = { 32: [77, 0.05], 37: [75.92, 0.045], 43: [76.82, 0.04], 51: [80.68, 0.034], 61: [73.5, 0.028] }; // the box running down: slower and flatter

  const M = SS.Music = {
    mode: 'off', bus: null, layers: {}, timer: null, nextT: 0, step: 0, lastOver: false,
    state: { wave: false, intensity: 0, boss: false, low: false, over: false, hell: false, map: '' },

    // ---------------- engine ----------------
    init() {
      const c = A().ctx;
      if (!c) return false;
      if (this.bus) return true;
      this.bus = c.createGain(); this.bus.gain.value = 0.0001;
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.lp.Q.value = 0.4;
      this.bus.connect(this.lp); this.lp.connect(A().master);
      this.rev = c.createConvolver(); this.rev.buffer = A().makeIR ? A().makeIR('hall') : this.impulse(3.4, 2.4); // a concert-hall tail: early reflections, highs dying first
      const wet = c.createGain(); wet.gain.value = 0.6; this.rev.connect(wet); wet.connect(this.bus);
      for (const [n, send] of [['lobby', 0.65], ['menu', 0.22], ['calm', 0.7], ['tension', 0.35], ['fight', 0.18], ['boss', 0.4], ['ritual', 0.6], ['theme', 0.45]]) {
        const g = c.createGain(); g.gain.value = 0; g.connect(this.bus);
        const s = c.createGain(); s.gain.value = send; g.connect(s); s.connect(this.rev);
        this.layers[n] = { g, target: 0 };
      }
      const curve = new Float32Array(2048), soft = new Float32Array(2048); // round saturation for the dirty bass and the guitar, a gentle one for drums
      for (let i = 0; i < 2048; i++) { const x = (i / 2047) * 2 - 1; curve[i] = Math.tanh(5 * x) / Math.tanh(5); soft[i] = Math.tanh(1.8 * x) / Math.tanh(1.8); }
      this.curve = curve; this.soft = soft;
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
    setMode(mode) { if (mode === 'lobby' && this.mode !== 'lobby') this.lobbyAt = this.step; this.mode = mode; this.lastOver = false; this.refresh(); }, // the menu song starts from the top every time the menu opens
    setState(s) { Object.assign(this.state, s); },
    stepDur() { return 60 / (this.mode === 'lobby' ? 96 : 92) / 4; },
    useOriginal() { return SS.settings().soundtrack === 'original'; },
    tick() {
      const c = A().ctx; if (!c || c.state !== 'running') return;
      if (this.nextT < c.currentTime - 0.4) this.nextT = c.currentTime + 0.05; // tab was asleep: don't burst
      const ahead = c.currentTime + 0.4; // far enough ahead that a frame hitch (a new boss's shaders compiling) never starves the music
      while (this.nextT < ahead) {
        if (this.useOriginal() && this.mode !== 'off') this.schedule(this.step, this.nextT);
        this.nextT += this.stepDur(); this.step++;
      }
      this.mix();
    },
    mix() {
      if (!A().ctx || !this.layers || !this.layers.lobby) return; // not built yet (you came straight into a room)
      const c = A().ctx, L = this.layers, s = this.state, now = c.currentTime;
      const on = this.useOriginal(), game = on && this.mode === 'game', lobby = on && this.mode === 'lobby';
      const set = (n, v, tc = 1.6) => { if (Math.abs(L[n].target - v) > 0.002) { L[n].target = v; L[n].g.gain.setTargetAtTime(v, now, tc); } };
      set('lobby', lobby ? 1 : 0, 2); set('menu', lobby ? 1 : 0, 2);
      const quiet = s.map === 'nattmark' || s.map === 'kaltenberg' || s.map === 'hadal' || s.map === 'bayou'; // Nattmark and Kaltenberg are almost silent: the score keeps to the background (on the riverboat the saloon piano plays instead)
      // in a match only the map's own song plays: the old shared score (calm, tension, fight, boss, ritual) stays silent
      void quiet; set('calm', 0);
      set('tension', 0, 1.2);
      set('fight', 0, 1.0);
      set('boss', 0, 0.7);
      // the ritual: chanting, tolling and drums (silent now: the menu song has its own chant, and in a match the map's song plays)
      set('ritual', 0, 2.2);
      // each map's own theme: softer under a wave (Hellmouth's metal gets louder instead), gone for the boss song
      set('theme', game && !s.over ? 1 : 0, 1.8); // (the whole match, waves and bosses too)
      if (false && game && s.boss && !this.lastBoss && !s.over) this.bossSting(now + 0.05); // a boss arrives: a huge hit before its song
      this.lastBoss = game && s.boss;
      const cut = s.low && game ? 650 : 18000; // nearly dead: everything goes muffled
      if (Math.abs((this._cut || 0) - cut) > 1) { this._cut = cut; this.lp.frequency.setTargetAtTime(cut, now, 0.5); }
      if (game && s.over && !this.lastOver) { this.lastOver = true; if (!s.quit) this.deathMotif(now + 0.6); } // the sad piece only for a real death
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
    // a struck string's spectrum: strong low partials and a ragged top (where the hammer hits the string)
    pianoWave() {
      if (this._pw) return this._pw;
      const n = 18, re = new Float32Array(n + 1), im = new Float32Array(n + 1);
      for (let h = 1; h <= n; h++) im[h] = Math.pow(h, -1.15) * (1 + 0.3 * Math.sin(h * 1.9)) * (h === 1 ? 1.2 : 1);
      return (this._pw = A().ctx.createPeriodicWave(re, im));
    },
    piano(m, t, vel, dst) { // a piano: two or three slightly detuned strings, a felt hammer, a bright attack that mellows, a long two-stage ring
      const c = A().ctx, f = mtof(m), out = c.createGain(), dec = Math.max(1.6, Math.min(6, 5.6 - (m - 40) * 0.08));
      out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vel, t + 0.004);
      out.gain.exponentialRampToValueAtTime(vel * 0.32, t + 0.28); out.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.4;
      lp.frequency.setValueAtTime(Math.min(12000, f * (5 + vel * 40)), t); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.8), t + dec * 0.6);
      const board = c.createBiquadFilter(); board.type = 'peaking'; board.frequency.value = 240; board.Q.value = 0.8; board.gain.value = 3; // the soundboard
      for (const det of m < 48 ? [-1.2, 1.1] : [-1.6, 0, 1.4]) {
        const o = c.createOscillator(); o.setPeriodicWave(this.pianoWave()); o.frequency.value = f; o.detune.value = det + rand(-0.6, 0.6);
        const og = c.createGain(); og.gain.value = m < 48 ? 0.55 : 0.42; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dec + 0.1);
      }
      this.noiseHit(t, 0.03, vel * 0.16, out, 'bandpass', Math.min(4000, f * 3), 1.2); // the felt hammer
      lp.connect(board); board.connect(out); out.connect(dst);
    },
    musicBox(m, t, vel, dst) {
      const c = A().ctx, f = mtof(m);
      for (const [h, a, d] of [[1, 1, 1.6], [4.2, 0.25, 0.4], [6.8, 0.1, 0.25]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * h;
        const g = this.env(t, 0.004, vel * a, 0, d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + 0.1);
      }
    },
    pad(ms, t, dur, vol, dst, bright = 900) { // strings / synth pad: three drifting voices per note under a slowly breathing filter
      const c = A().ctx, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
      lp.frequency.setValueAtTime(bright * 0.55, t); lp.frequency.linearRampToValueAtTime(bright, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(bright * 0.65, t + dur);
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 65;
      const g = this.env(t, dur * 0.35, vol, dur * 0.3, dur * 0.35); lp.connect(hp); hp.connect(g); g.connect(dst);
      for (const m of ms) for (const det of [-11, -1, 10]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det + rand(-3, 3);
        const drift = c.createOscillator(), dg = c.createGain(); drift.frequency.value = rand(0.08, 0.25); dg.gain.value = rand(3, 6); drift.connect(dg); dg.connect(o.detune);
        const og = c.createGain(); og.gain.value = 0.7; o.connect(og); og.connect(lp); o.start(t); drift.start(t); o.stop(t + dur + 0.1); drift.stop(t + dur + 0.1);
      }
    },
    bass(m, t, dur, vol, dst, dirty) { // a filtered saw for the growl and a clean sine under it for the weight
      const c = A().ctx, f = mtof(m), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = dirty ? 2 : 0.9;
      lp.frequency.setValueAtTime(dirty ? 1400 : 700, t); lp.frequency.exponentialRampToValueAtTime(dirty ? 300 : 180, t + dur);
      const g = this.env(t, 0.008, vol, dur * 0.4, dur * 0.6);
      let node = lp;
      if (dirty) { const sh = c.createWaveShaper(); sh.curve = this.curve; lp.connect(sh); node = sh; }
      node.connect(g); g.connect(dst);
      const saw = c.createOscillator(); saw.type = 'sawtooth'; saw.frequency.value = f; const sg = c.createGain(); sg.gain.value = 0.55; saw.connect(sg); sg.connect(lp);
      const sub = c.createOscillator(); sub.frequency.value = f; const subg = c.createGain(); subg.gain.value = 0.7; sub.connect(subg); subg.connect(g);
      for (const o of [saw, sub]) { o.start(t); o.stop(t + dur + 0.05); }
    },
    noiseHit(t, dur, vol, dst, type, freq, q = 1) {
      const c = A().ctx, s = c.createBufferSource(); s.buffer = A().nb;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = this.env(t, 0.002, vol, 0, dur); s.connect(f); f.connect(g); g.connect(dst); s.loop = true; s.start(t, rand(0, 1)); s.stop(t + dur + 0.05);
    },
    kick(t, vol, dst, pitch = 1) { // a drum: the beater's click, a fast pitch drop, a little saturation for weight
      const c = A().ctx, o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(165 * pitch, t); o.frequency.exponentialRampToValueAtTime(44 * pitch, t + 0.12);
      const sh = c.createWaveShaper(); sh.curve = this.soft; const g = this.env(t, 0.002, vol, 0.04, 0.3); o.connect(sh); sh.connect(g); g.connect(dst); o.start(t); o.stop(t + 0.4);
      this.noiseHit(t, 0.012, vol * 0.28, dst, 'bandpass', 2500, 0.8);
    },
    clank(t, vol, dst) { // industrial metal hit: a struck beam ringing with inharmonic partials
      this.noiseHit(t, 0.06, vol * 0.8, dst, 'bandpass', 1700, 1.2);
      const c = A().ctx, base = rand(160, 240);
      for (const [r, a, d] of [[1, 1, 0.9], [2.76, 0.6, 0.6], [5.4, 0.35, 0.4], [8.93, 0.2, 0.25]]) { const o = c.createOscillator(); o.frequency.value = base * r * rand(0.99, 1.01); const g = this.env(t, 0.001, vol * 0.12 * a, 0, d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + 0.1); }
    },
    hat(t, vol, dst) { this.noiseHit(t, 0.04, vol, dst, 'highpass', 7500); },
    voices(ms, t, dur, vol, dst, forms, dets, vib, breath) { // a choir: soft glottal voices and breath through the formants of a vowel
      const c = A().ctx, g = this.env(t, dur * 0.3, vol, dur * 0.45, dur * 0.25); g.connect(dst);
      const pre = c.createBiquadFilter(); pre.type = 'lowpass'; pre.frequency.value = 2600; pre.Q.value = 0.5;
      for (const [f, q, a] of forms) { const b = c.createBiquadFilter(); b.type = f < 400 ? 'lowpass' : 'bandpass'; b.frequency.value = f; b.Q.value = q; const bg = c.createGain(); bg.gain.value = a; pre.connect(b); b.connect(bg); bg.connect(g); }
      for (const m of ms) for (const det of dets) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det + rand(-3, 3);
        const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = rand(vib[0], vib[1]); lg.gain.value = vib[2]; lfo.connect(lg); lg.connect(o.detune);
        const og = c.createGain(); og.gain.value = 0.6; o.connect(og); og.connect(pre); o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
      }
      const s = c.createBufferSource(); s.buffer = A().pnk || A().nb; s.loop = true; const sg = c.createGain(); sg.gain.value = breath; s.connect(sg); sg.connect(pre); s.start(t, rand(0, 2)); s.stop(t + dur + 0.1);
    },
    choir(ms, t, dur, vol, dst) { this.voices(ms, t, dur, vol, dst, [[780, 5, 2.2], [1180, 6, 1.5], [2700, 9, 0.5]], [-12, 0, 11], [4.5, 5.8, 6], 0.2); }, // "aah"
    scrape(t, vol, dst) { // distant metal dragging
      const c = A().ctx, s = c.createBufferSource(); s.buffer = A().nb; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9;
      f.frequency.setValueAtTime(rand(300, 600), t); f.frequency.exponentialRampToValueAtTime(rand(1800, 3200), t + 2.2);
      const g = this.env(t, 0.6, vol, 0.6, 1.2); s.connect(f); f.connect(g); g.connect(dst); s.start(t); s.stop(t + 2.6);
    },
    deathMotif(t) { // the run is over: a slow, sad piece (~11 s) under the slideshow — strings, a lonely piano melody, a last low chord
      const d = this.layers.lobby.g; d.gain.setTargetAtTime(1, t - 0.5, 0.3);
      const B = 1.15; // seconds per beat, very slow
      const CH = [[38, 50, 53, 57], [34, 46, 50, 53], [31, 43, 46, 50], [33, 45, 49, 52], [26, 38, 45, 50]]; // Dm, Bb, Gm, A, Dm (low)
      CH.forEach((ch, i) => { this.pad(ch.slice(1), t + i * B * 2, B * 2.7, 0.05, d, 620); this.piano(ch[0], t + i * B * 2, 0.15, d); });
      const MEL = [[69, 0], [65, 1], [64, 1.5], [62, 2], [61, 3.5], [62, 4], [64, 5], [65, 5.5], [64, 6], [62, 7], [60, 7.5], [57, 8.5]]; // original melody
      MEL.forEach(([m, b], i) => this.piano(m, t + b * B + 0.02, 0.12 - i * 0.004, d));
      this.musicBox(81, t + 9.6 * B, 0.04, d); this.musicBox(74, t + 10.1 * B, 0.03, d);
      setTimeout(() => { if (this.mode === 'game') d.gain.setTargetAtTime(0, A().ctx.currentTime, 2.5); }, 12500);
    },
    // ---- demonic instruments ----
    chant(ms, t, dur, vol, dst) { this.voices(ms, t, dur, vol, dst, [[420, 6, 2.4], [760, 7, 1.6], [280, 0.7, 1.2]], [-16, -5, 6, 17], [3.6, 4.8, 9], 0.25); }, // a low male choir holding "ohh"
    tom(t, vol, dst, pitch = 1) { // a huge ritual drum
      const c = A().ctx, o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(95 * pitch, t); o.frequency.exponentialRampToValueAtTime(42 * pitch, t + 0.45);
      const g = this.env(t, 0.004, vol, 0.08, 0.7); o.connect(g); g.connect(dst); o.start(t); o.stop(t + 0.9);
      this.noiseHit(t, 0.25, vol * 0.4, dst, 'lowpass', 400);
    },
    toll(m, t, vol, dst) { // a big, out-of-tune bell
      const c = A().ctx, f = mtof(m);
      for (const [h, a, d] of [[0.5, 0.6, 6], [1, 1, 5], [1.19, 0.5, 3.5], [1.56, 0.35, 2.5], [2.01, 0.25, 2], [2.67, 0.15, 1.4]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * h; o.detune.value = rand(-8, 8);
        const g = this.env(t, 0.006, vol * a, 0, d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + 0.1);
      }
    },
    sonar(t, vol, dst) { // an active sonar ping: a pure tone with a soft attack, its echoes coming back fainter off the trench walls
      const c = A().ctx;
      for (const [d, v] of [[0, 1], [0.7, 0.4], [1.45, 0.16], [2.2, 0.06]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(1320, t + d); o.frequency.exponentialRampToValueAtTime(1290, t + d + 0.9);
        const g = this.env(t + d, 0.012, vol * v, 0.05, 0.85); o.connect(g); g.connect(dst); o.start(t + d); o.stop(t + d + 1.1);
      }
    },
    roar(t, dur, vol, dst) { // something enormous growling far away
      const c = A().ctx, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 8; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(120, t + dur);
      const sh = c.createWaveShaper(); sh.curve = this.curve; const g = this.env(t, dur * 0.3, vol, dur * 0.3, dur * 0.4);
      lp.connect(sh); sh.connect(g); g.connect(dst);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 7; lg.gain.value = 60; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t); lfo.stop(t + dur + 0.1);
      for (const [f, det] of [[73, 0], [74, 12], [110, -10]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + dur); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 0.1); }
    },

    // ---- more instruments for the map themes ----
    koto(m, t, vel, dst) { // plucked silk string: bright attack, pitch settles, long ring
      const c = A().ctx, f = mtof(m);
      for (const [h, type, a, d] of [[1, 'triangle', 1, 1.4], [2, 'sine', 0.35, 0.6], [3, 'sine', 0.12, 0.3]]) {
        const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f * h * 1.015, t); o.frequency.exponentialRampToValueAtTime(f * h, t + 0.06);
        const g = this.env(t, 0.003, vel * a, 0, d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + 0.1);
      }
      this.noiseHit(t, 0.02, vel * 0.3, dst, 'bandpass', 3000, 2);
    },
    flute(m, t, dur, vol, dst, breath = 0.5) { // shakuhachi / wooden flute: breathy, slow vibrato that grows
      const c = A().ctx, f = mtof(m), o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.985, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.7); v.connect(vg); vg.connect(o.frequency);
      const g = this.env(t, 0.09, vol, dur * 0.6, dur * 0.4); o.connect(g); g.connect(dst); o.start(t); v.start(t); o.stop(t + dur + 0.1); v.stop(t + dur + 0.1);
      const s = c.createBufferSource(); s.buffer = A().nb; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
      const bg = this.env(t, 0.05, vol * breath, dur * 0.4, dur * 0.5); s.connect(bp); bp.connect(bg); bg.connect(dst); s.start(t, rand(0, 1)); s.stop(t + dur + 0.1);
    },
    theremin(m, t, dur, vol, dst) { // a wavering sine, sliding in from below
      const c = A().ctx, f = mtof(m), o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.18);
      const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 6.2; vg.gain.value = f * 0.018; v.connect(vg); vg.connect(o.frequency);
      const g = this.env(t, 0.15, vol, dur * 0.55, dur * 0.4); o.connect(g); g.connect(dst); o.start(t); v.start(t); o.stop(t + dur + 0.1); v.stop(t + dur + 0.1);
    },
    guitar(ms, t, dur, vol, dst, bright = 2200) { // distorted electric guitar power chord through an amp and a 4x12 cabinet
      const c = A().ctx, sh = c.createWaveShaper(); sh.curve = this.curve;
      const tight = c.createBiquadFilter(); tight.type = 'highpass'; tight.frequency.value = 110;
      const scoop = c.createBiquadFilter(); scoop.type = 'peaking'; scoop.frequency.value = 520; scoop.Q.value = 1; scoop.gain.value = -4;
      const bite = c.createBiquadFilter(); bite.type = 'peaking'; bite.frequency.value = 1900; bite.Q.value = 1.1; bite.gain.value = 4;
      const cab = c.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = Math.min(5000, bright * 1.6); cab.Q.value = 0.9;
      const g = this.env(t, 0.004, vol, dur * 0.5, dur * 0.5);
      tight.connect(sh); sh.connect(scoop); scoop.connect(bite); bite.connect(cab); cab.connect(g); g.connect(dst);
      for (const m of ms) for (const det of [-7, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; const og = c.createGain(); og.gain.value = 0.5; o.connect(og); og.connect(tight); o.start(t); o.stop(t + dur + 0.05); }
    },
    dobro(m, t, dur, vel, dst) { // a resonator guitar played with a bottleneck: each note slides in from below, a slow vibrato grows, the metal body rings
      const c = A().ctx, f = mtof(m), d = Math.max(0.9, Math.min(3.2, dur * 1.5));
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.5; lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(800, t + d);
      const g = this.env(t, 0.004, vel, 0, d); lp.connect(g); g.connect(dst);
      const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(20, t + d * 0.6); v.connect(vg); v.start(t); v.stop(t + d + 0.1);
      for (const [h, type, a] of [[1, 'sawtooth', 0.35], [1, 'triangle', 0.8], [2.004, 'sine', 0.22], [3.012, 'sine', 0.1], [4.03, 'sine', 0.05]]) {
        const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f * h * 0.943, t); o.frequency.exponentialRampToValueAtTime(f * h, t + 0.13); vg.connect(o.detune);
        const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + d + 0.1);
      }
      this.noiseHit(t, 0.03, vel * 0.25, dst, 'bandpass', 2400, 3); // the pick, and the slide touching the string
    },
    snare(t, vol, dst) { this.noiseHit(t, 0.16, vol, dst, 'bandpass', 1900, 0.8); this.noiseHit(t, 0.06, vol * 0.5, dst, 'highpass', 5000); const c = A().ctx, o = c.createOscillator(); o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08); const g = this.env(t, 0.002, vol * 0.6, 0, 0.1); o.connect(g); g.connect(dst); o.start(t); o.stop(t + 0.15); },
    organ(ms, t, dur, vol, dst) { // church organ: stacked harmonics, slow swell
      const c = A().ctx, g = this.env(t, Math.min(0.06, dur * 0.2), vol, dur * 0.6, dur * 0.3); g.connect(dst);
      for (const m of ms) for (const [h, a] of [[0.5, 0.5], [1, 1], [2, 0.5], [3, 0.25], [4, 0.15]]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m) * h; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.1); }
    },
    bossSting(t) { // a boss arrives: drums, a low bell and a brass wall
      const B = this.layers.boss.g;
      this.tom(t, 0.4, B, 0.7); this.tom(t + 0.18, 0.3, B, 0.6); this.toll(38, t, 0.08, B);
      this.pad([26, 38, 44, 50], t, 2.2, 0.12, B, 1800); this.noiseHit(t, 1.2, 0.08, B, 'lowpass', 900);
    },

    // ---- the menu song's instruments ----
    side(name, p) { // a fixed place in the stereo field inside a layer (made once per layer and place)
      const L = this.layers[name], k = String(p); L.pans = L.pans || {};
      if (!L.pans[k]) { const n = A().ctx.createStereoPanner(); n.pan.value = p; n.connect(L.g); L.pans[k] = n; }
      return L.pans[k];
    },
    echo() { // a dotted-eighth echo for the lead guitar, darker on every repeat
      if (this.dly) return this.dly;
      const c = A().ctx, inp = c.createGain(), d = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter();
      inp.gain.value = 0.3; d.delayTime.value = 60 / 96 * 0.75; fb.gain.value = 0.3; lp.type = 'lowpass'; lp.frequency.value = 2400;
      inp.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.layers.menu.g);
      return (this.dly = inp);
    },
    lead(m, t, dur, vol, dst, from) { // a lead guitar: two saws into a driven amp, picked or slid into from the last note, a vibrato blooming on the long ones
      const c = A().ctx, f = mtof(m), end = t + dur + 0.3;
      const pre = c.createBiquadFilter(); pre.type = 'highpass'; pre.frequency.value = 200;
      const drive = c.createGain(); drive.gain.value = 1.6;
      const sh = c.createWaveShaper(); sh.curve = this.curve;
      const bite = c.createBiquadFilter(); bite.type = 'peaking'; bite.frequency.value = 1700; bite.Q.value = 1; bite.gain.value = 4;
      const cab = c.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 4000; cab.Q.value = 0.7;
      const g = this.env(t, 0.006, vol, Math.max(0.02, dur - 0.05), 0.24);
      pre.connect(drive); drive.connect(sh); sh.connect(bite); bite.connect(cab); cab.connect(g); g.connect(dst); g.connect(this.echo());
      const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.3;
      vg.gain.setValueAtTime(0, t); vg.gain.setValueAtTime(0, t + Math.min(0.18, dur * 0.4)); vg.gain.linearRampToValueAtTime(f * (dur > 0.4 ? 0.015 : 0.005), t + dur + 0.1); vib.connect(vg);
      for (const det of [-6, 7]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = det; vg.connect(o.frequency);
        o.frequency.setValueAtTime(from ? mtof(from) : f * 0.985, t); o.frequency.exponentialRampToValueAtTime(f, t + (from ? 0.07 : 0.03));
        const og = c.createGain(); og.gain.value = 0.5; o.connect(og); og.connect(pre); o.start(t); o.stop(end);
      }
      vib.start(t); vib.stop(end);
    },
    hymn(ms, t, dur, vol, dst) { // the menu song's choir: the same "aah", two voices a note sharing one vibrato on their frequency (light on the audio thread)
      const c = A().ctx, g = this.env(t, dur * 0.3, vol, dur * 0.45, dur * 0.25); g.connect(dst);
      const pre = c.createBiquadFilter(); pre.type = 'lowpass'; pre.frequency.value = 2600; pre.Q.value = 0.5;
      for (const [f, q, a] of [[780, 5, 2.2], [1180, 6, 1.5], [2700, 9, 0.5]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const bg = c.createGain(); bg.gain.value = a; pre.connect(b); b.connect(bg); bg.connect(g); }
      for (const m of ms) {
        const f = mtof(m), lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = rand(4.5, 5.8); lg.gain.value = f * 0.0035; lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 0.1);
        for (const det of [-9, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det + rand(-3, 3); lg.connect(o.frequency); const og = c.createGain(); og.gain.value = 0.75; o.connect(og); og.connect(pre); o.start(t); o.stop(t + dur + 0.1); }
      }
      const s = c.createBufferSource(); s.buffer = A().pnk || A().nb; s.loop = true; const sg = c.createGain(); sg.gain.value = 0.2; s.connect(sg); sg.connect(pre); s.start(t, rand(0, 2)); s.stop(t + dur + 0.1);
    },
    glint(m, t, vel, dst) { // a lighter music-box tine for fast arpeggios: two partials and a shorter ring
      const c = A().ctx, f = mtof(m);
      for (const [h, a, d] of [[1, 1, 0.9], [4.2, 0.25, 0.3]]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * h; const g = this.env(t, 0.004, vel * a, 0, d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + 0.1); }
    },
    crash(t, vol, dst, dur = 2) { // a crash cymbal: a wash of bright noise with a clang in it, and a long tail
      const c = A().ctx, s = c.createBufferSource(); s.buffer = A().nb; s.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4000; hp.Q.value = 0.5;
      const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 6200; pk.Q.value = 1.4; pk.gain.value = 5;
      const g = this.env(t, 0.002, vol, 0.03, dur); s.connect(hp); hp.connect(pk); pk.connect(g); g.connect(dst); s.start(t, rand(0, 2)); s.stop(t + dur + 0.1);
      this.noiseHit(t, 0.3, vol * 0.45, dst, 'bandpass', 2400, 1.3);
    },
    swell(t, dur, vol, dst) { // a cymbal played backwards, rising into the next downbeat
      const c = A().ctx, s = c.createBufferSource(); s.buffer = A().nb; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.setValueAtTime(8000, t); f.frequency.exponentialRampToValueAtTime(3000, t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.03);
      s.connect(f); f.connect(g); g.connect(dst); s.start(t, rand(0, 2)); s.stop(t + dur + 0.08);
    },
    riser(t, dur, vol, dst) { // noise climbing into the drop
      const c = A().ctx, s = c.createBufferSource(); s.buffer = A().pnk || A().nb; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.8; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05);
      s.connect(f); f.connect(g); g.connect(dst); s.start(t, rand(0, 2)); s.stop(t + dur + 0.1);
    },
    boom(t, vol, dst) { // the drop: a sub falling away under the first chord
      const c = A().ctx, o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.3);
      const sh = c.createWaveShaper(); sh.curve = this.soft; const g = this.env(t, 0.004, vol, 0.12, 1.4); o.connect(sh); sh.connect(g); g.connect(dst); o.start(t); o.stop(t + 1.7);
    },
    drop(t, dst, big) { this.crash(t, big ? 0.06 : 0.05, dst); this.boom(t, big ? 0.28 : 0.24, dst); this.kick(t, 0.2, dst, 0.9); }, // the band lands
    wind(t, vol, dst) { // someone winds the music box: three turns of the key, the ratchet clicking against the spring
      for (let i = 0, at = t; i < 9; i++, at += i % 3 ? 0.085 : 0.3) {
        this.noiseHit(at, 0.014, vol * (i % 3 === 2 ? 1 : 0.7), dst, 'bandpass', rand(3400, 4200), 3);
        this.noiseHit(at + 0.003, 0.05, vol * 0.35, dst, 'bandpass', 1250, 4); // the box's wood
      }
    },

    // map themes: each map has its own instrument and melody on top of the shared score
    themeStep(map, step, t, dst, wave) {
      const bar = Math.floor(step / 16), s = step % 16, p = step % 64, mel = THEMES[map], sd = this.stepDur();
      const notes = mel && mel[p];
      switch (map) {
        case 'mansion':
          if (notes) for (const [n] of notes) { this.musicBox(n, t + rand(0, 0.015), 0.06, dst); if (chance(0.3)) this.musicBox(n - 12, t + 0.02, 0.025, dst); }
          if (s === 0) this.piano([38, 34, 31, 33][bar % 4], t, 0.1, dst);
          break;
        case 'school':
          if (notes) for (const [n] of notes) { this.musicBox(n, t, 0.05, dst); this.musicBox(n - 11.7, t + 0.01, 0.025, dst); } // a second, out-of-tune voice
          if (s % 4 === 0) this.hat(t, 0.012, dst);                                                                   // the classroom clock
          if (s === 0 && bar % 8 === 7) this.toll(84, t, 0.02, dst);                                                  // a far-off school bell
          break;
        case 'forest':
          if (notes) for (const [n, l] of notes) this.flute(n, t, l * sd * 1.1, 0.035, dst);
          if (s === 0 && bar % 4 === 0) this.pad([38, 45], t, sd * 64, 0.03, dst, 380);
          if (s === 8 && bar % 4 === 2 && chance(0.6)) { this.flute(81, t, 0.25, 0.012, dst, 0.2); this.flute(77, t + 0.32, 0.4, 0.01, dst, 0.2); } // an owl
          break;
        case 'town':
          if (notes) for (const [n, l] of notes) this.theremin(n, t, l * sd * 1.05, 0.03, dst);
          if (s % 4 === 0) this.bass([45, 48, 52, 51][s / 4], t, sd * 1.5, 0.05, dst, false);                       // a walking bass
          if (s === 4 || s === 12) this.hat(t, 0.014, dst);
          break;
        case 'carnival': // a wheezing calliope over an oom-pah bass, a music box tinkling
          if (notes) for (const [n, l] of notes) this.organ([n - 0.3, n + 12.2], t, l * sd * 0.9, 0.016, dst);
          if (s % 8 === 0) this.bass([43, 38, 43, 39][bar % 4], t, sd * 1.4, 0.05, dst, false);
          if (s % 8 === 3 || s % 8 === 6) this.organ([[55, 59, 62], [50, 54, 57], [55, 59, 62], [51, 55, 58]][bar % 4], t, sd * 0.7, 0.008, dst);
          if (s % 2 === 0 && bar % 8 >= 6 && chance(0.6)) this.koto([79, 83, 86, 91][(bar * 5 + s) % 4], t, 0.03, dst);
          break;
        case 'gakuen': { // a soft piano over broken chords (F, G, Em, Am), and now and then the school chime
          if (notes) for (const [n] of notes) this.piano(n, t, 0.07, dst);
          const ch = [[53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 64], [57, 60, 64, 69]][bar % 4];
          if (s % 2 === 0 && chance(0.9)) this.piano(ch[(s / 2) % 4] - (s % 8 === 0 ? 12 : 0), t, 0.026, dst);
          if (s === 0) this.bass([41, 43, 40, 45][bar % 4], t, sd * 2, 0.026, dst, false);
          if (bar % 16 === 15 && s % 4 === 0) { const c2 = [76, 72, 74, 67][s / 4]; this.piano(c2, t, 0.06, dst); this.musicBox(c2 + 12, t + 0.01, 0.02, dst); } // キンコンカンコン
          break;
        }
        case 'tasogare': { // a festival flute over koto (Am F G E), taiko from the riverbank, her music box taking the tune, and now and then the crossing bell far off
          if (notes && bar % 8 < 6) for (const [n, l] of notes) this.flute(n, t, l * sd * 1.1, 0.03, dst, 0.8);
          if (notes && bar % 8 >= 6) for (const [n] of notes) this.musicBox(n + 12, t, 0.045, dst);
          const ch = [[57, 64, 69, 72], [53, 60, 65, 69], [55, 62, 67, 71], [52, 59, 64, 68]][bar % 4];
          if (s % 2 === 0 && chance(0.8)) this.koto(ch[(s / 2) % 4] + (s % 8 === 6 ? 12 : 0), t, 0.045, dst);
          if (s === 0 || (s === 10 && bar % 2 === 1)) this.tom(t, 0.07, dst, 1.1);
          if (bar % 8 === 7 && s % 4 === 0) this.toll(88, t, 0.012, dst); // カンカン
          break;
        }
        case 'harvest': // a fiddle over a banjo picking in A minor, a jug thumping the downbeat
          if (notes && bar % 4 >= 1) for (const [n, l] of notes) this.flute(n, t, l * sd * 1.1, 0.028, dst, 0.7);
          if (s % 2 === 0 && chance(0.75)) this.koto([57, 60, 64, 69, 64, 60, 57, 64][(s / 2) % 8] + [0, 0, -2, -4][bar % 4], t, 0.05, dst);
          if (s === 0 || s === 8) this.bass([45, 45, 43, 41][bar % 4], t, sd * 1.6, 0.05, dst, false);
          break;
        case 'sakura':
          if (s % 2 === 0 && !(s === 6 || s === 14) && chance(0.85)) this.koto(KOTO[(bar * 3 + s / 2 * (bar % 2 ? 2 : 3)) % KOTO.length] - (s % 8 === 0 ? 12 : 0), t, 0.07, dst);
          if (notes && bar % 8 >= 4) for (const [n, l] of notes) this.flute(n, t, l * sd * 1.1, 0.03, dst, 0.8);
          if (s === 0 || (s === 10 && bar % 2)) this.tom(t, 0.09, dst, 1.2);                                          // taiko
          break;
        case 'abattoir': // industrial: hooks and chains clanking, a meat grinder droning
          if (s === 0 || s === 6 || s === 10) this.clank(t, s ? 0.05 : 0.08, dst);
          if (s % 4 === 0) this.bass(26, t, sd * 1.2, 0.035, dst, true);
          if (s % 2 === 1 && chance(0.25)) this.hat(t, 0.02, dst);
          if (s === 0 && bar % 8 === 3) this.scrape(t, 0.05, dst);
          break;
        case 'asylum':
          if (notes) for (const [n] of notes) { this.piano(n, t, 0.07, dst); this.piano(n + 0.35, t + 0.012, 0.04, dst); } // a piano nobody tuned
          if (s === 0 && bar % 4 === 0) this.choir([62, 65, 69], t, sd * 60, 0.015, dst);
          break;
        case 'ravenmoor': // the dead city: a lonely piano, a cold high drone, a slow heartbeat, a far-off bell
          if (notes) for (const [n] of notes) { this.piano(n, t, 0.08, dst); if (chance(0.4)) this.piano(n - 12, t + 0.02, 0.04, dst); }
          if (s === 0 && bar % 4 === 0) { this.pad([76, 77], t, sd * 60, 0.012, dst, 2600); this.pad([28, 35], t, sd * 60, 0.04, dst, 300); }
          if (s === 0 || (s === 3 && wave)) this.kick(t, wave ? 0.16 : 0.09, dst, 0.7);
          if (s === 8 && bar % 8 === 6) this.toll(62, t, 0.02, dst);
          break;
        case 'nattmark': // almost nothing: a drone under the street, a bell far away, now and then a piano note in an empty flat
          if (s === 0 && bar % 4 === 0) this.pad([26, 33], t, sd * 62, 0.035, dst, 260);
          if (notes && chance(0.7)) for (const [n] of notes) this.piano(n, t + rand(0, 0.03), 0.045, dst);
          if (s === 0 && bar % 16 === 9) this.toll(50, t, 0.022, dst);
          if (wave && (s === 0 || s === 3)) this.kick(t, s ? 0.05 : 0.08, dst, 0.6); // a slow heartbeat under the waves
          break;
        case 'kaltenberg': { // a music box in an empty room playing "Stille Nacht" (Gruber, 1818, public domain), a little flatter every time round
          const N = SS.SILENT_NIGHT;
          if (N) {
            const k = this.kb || (this.kb = { i: 0, wait: 8, drop: 0 });
            if (--k.wait <= 0) {
              if (k.i >= N.length) { k.i = 0; k.wait = 40; k.drop = (k.drop + 0.18) % 1.1; } // it stops, and after a while someone winds it again
              else { const [n, l] = N[k.i++], off = -k.drop - (chance(0.06) ? 0.6 : 0); this.musicBox(n + off, t + rand(0, 0.02), wave ? 0.035 : 0.055, dst); if (chance(0.25)) this.musicBox(n - 12 + off, t + 0.02, 0.02, dst); k.wait = l; }
            }
          }
          if (s === 0 && bar % 4 === 0) this.pad([28, 35], t, sd * 62, 0.03, dst, 280);   // a cold low drone
          if (s === 8 && bar % 16 === 11) this.toll(48, t, 0.02, dst);                    // the church bell, far off
          if (s === 0 && bar % 8 === 5) this.choir([55, 60, 63], t, sd * 60, 0.012, dst);  // voices humming in the dark
          if (wave && (s === 0 || s === 3)) this.kick(t, s ? 0.05 : 0.08, dst, 0.6);      // a slow heartbeat under the waves
          break;
        }
        case 'slackwater': // a slow, warm bass line, glass struck softly, a hi-hat like water dripping, one long chord that never quite resolves
          if (notes) for (const [n] of notes) { this.musicBox(n, t + rand(0, 0.02), wave ? 0.03 : 0.044, dst); if (bar % 8 >= 4) this.glint(n + 12, t + sd * 1.5, 0.012, dst); }
          if (s === 0 || s === 6 || s === 11) this.bass([26, 26, 22, 25][(bar >> 1) % 4] + (s === 11 ? 7 : s === 6 ? 12 : 0), t, sd * (s === 0 ? 5 : 3), wave ? 0.05 : 0.034, dst, wave);
          if (s % 4 === 2) this.hat(t, 0.008, dst); if (s === 15 && bar % 2) this.hat(t, 0.005, dst); if (s === 0 && bar % 2 === 0) this.pad([[50, 53, 57, 64], [50, 53, 57, 61], [46, 50, 57, 62], [45, 49, 55, 61]][(bar >> 1) % 4], t, sd * 31, 0.024, dst, 620);
          if (s === 8 && bar % 8 === 6) this.choir([57, 61, 65], t, sd * 40, 0.01, dst); if (wave) { if (s === 0 || s === 10) this.kick(t, s ? 0.05 : 0.09, dst, 0.7); if (s === 4 || s === 12) this.tom(t, 0.045, dst, 1.6); }
          break;
        case 'juniper': // a music box behind a lit window, sleigh bells, a choir two streets away, and an engine that never quite stops
          if (notes) for (const [n] of notes) { if (bar % 8 < 6) this.musicBox(n, t + rand(0, 0.015), wave ? 0.032 : 0.046, dst); if (bar % 8 >= 4) this.musicBox(n - 12, t + 0.02, 0.02, dst); }
          if (s % 4 === 0 && bar % 4 !== 3) { this.hat(t, 0.011, dst); this.hat(t + sd * 0.5, 0.006, dst); if (s % 8 === 4) this.glint(93 + (bar % 2) * 3, t, 0.008, dst); }
          if (s === 0 && bar % 2 === 0) this.pad([[45, 52, 57], [41, 48, 57], [38, 45, 53], [40, 47, 56]][(bar >> 1) % 4], t, sd * 31, 0.026, dst, 520);
          if (s === 0 && bar % 8 === 4) this.choir([57, 60, 64], t, sd * 60, 0.012, dst); if (s === 8 && bar % 16 === 13) this.toll(45, t, 0.022, dst);
          if (wave) { if (s === 0) this.bass([33, 29, 26, 28][(bar >> 1) % 4], t, sd * 13, 0.032, dst, true); if (s === 0 || s === 6 || s === 8) this.kick(t, s === 6 ? 0.04 : 0.085, dst, 0.65); }
          break;
        case 'hadal': // the deep: a sonar ping and its echoes, a drone you feel more than hear, something vast calling far off, a slow heartbeat under the waves
          if (s === 0 && bar % 2 === 0) this.sonar(t, 0.028, dst);
          if (s === 0 && bar % 4 === 0) this.pad([24, 31], t, sd * 64, 0.04, dst, 220);
          if (s === 8 && bar % 8 === 3) this.pad([67, 68], t, sd * 40, 0.008, dst, 1600); // a thin, wrong interval up high
          if (s === 0 && bar % 16 === 10) this.roar(t, 5, 0.05, dst);
          if (notes && bar % 4 >= 2 && chance(0.5)) for (const [n] of notes) this.musicBox(n - 12 - 0.4, t + rand(0, 0.03), 0.02, dst); // a music box under water, out of tune
          if (wave && (s === 0 || s === 3)) this.kick(t, s ? 0.06 : 0.09, dst, 0.55);
          break;
        case 'nowhere': if ((A().redMoon || 0) > 0.35) { // the moon is red: a drum that does not let you rest, two low notes that do not fit, people singing somewhere they cannot be
            if (s === 0 || s === 3 || s === 8 || s === 11) this.tom(t, s % 8 ? 0.1 : 0.17, dst, s === 11 ? 1.25 : 1); if (s === 6 || s === 14) this.kick(t, 0.05, dst, 0.7);
            if (s === 0 && bar % 2 === 0) this.pad(bar % 4 ? [27, 34, 40] : [28, 35, 41], t, sd * 31, 0.04, dst, 420);
            if (s === 0 && bar % 4 === 2) this.choir(bar % 8 === 2 ? [52, 59, 60] : [51, 58, 59], t, sd * 30, 0.02, dst);
            if (s === 0 && bar % 4 === 0) this.toll(40, t, 0.03, dst); if (s === 8 && bar % 8 === 5) this.roar(t, 4, 0.06, dst); break;
          } // wind, and under it one low note that never quite stops. Now and then somebody very far away remembers three notes of something
          if (s === 0 && bar % 4 === 0) this.pad([28, 35], t, sd * 62, 0.026, dst, 240);
          if (s === 0 && bar % 8 === 5) this.pad([71, 76], t, sd * 46, 0.006, dst, 1500);
          if (bar % 12 === 7 && (s === 0 || s === 5 || s === 11)) this.piano(s === 0 ? 64 : s === 5 ? 62 : 57, t + rand(0, 0.04), 0.04, dst);
          if (wave && (s === 0 || s === 3)) this.kick(t, s ? 0.045 : 0.07, dst, 0.6);
          break;
        case 'vesper': { // after hours: a walking bass under a far-off horn, a brush on a cymbal, chords left hanging on a piano, a church bell across the roofs
          const R = [36, 41, 32, 43][bar % 4], WB = [0, 7, 12, 11];
          if (s % 4 === 0) this.bass(R + WB[s / 4], t, sd * 3.4, wave ? 0.05 : 0.036, dst);
          if (s % 4 === 0 || s % 8 === 7) this.hat(t, s % 8 === 4 ? 0.012 : 0.006, dst);
          if (s === 0 && bar % 2 === 0) [0, 3, 7, 10, 14].forEach((n, i) => this.piano(R + 24 + n, t + i * 0.035, wave ? 0.03 : 0.022, dst));
          if (notes && bar % 16 < 10) for (const [n, l] of notes) this.theremin(n, t + rand(0, 0.03), l * sd * 1.1, wave ? 0.02 : 0.026, dst);
          if (s === 0 && bar % 4 === 0) this.pad([36, 43, 51], t, sd * 64, 0.02, dst, 420);
          if (s === 8 && bar % 16 === 11) this.toll(48, t, 0.014, dst);
          if (wave && (s === 0 || s === 3)) this.kick(t, s ? 0.06 : 0.1, dst, 0.6);
          break;
        }
        case 'bayou': // the river: a slide guitar somewhere across the water, a drone like the current, a bell from another boat that is not there
          if (notes) for (const [n, l] of notes) this.dobro(n - 12, t + rand(0, 0.02), l * sd, wave ? 0.03 : 0.045, dst);
          if (s % 8 === 0 && bar % 2 === 1 && chance(0.55)) this.dobro([45, 52][s / 8], t, sd * 6, 0.02, dst); // a low string picked under it
          if (s === 0 && bar % 4 === 0) this.pad([33, 40], t, sd * 64, 0.035, dst, 280);
          if (s === 8 && bar % 16 === 13) this.toll(57, t, 0.014, dst);
          if (wave && (s === 0 || s === 3)) this.kick(t, s ? 0.05 : 0.08, dst, 0.6); // a slow heartbeat under the waves
          break;
        case 'hellmouth': { // heavy metal: chugging power chords, double kick, backbeat, a screaming lead
          const root = METAL[bar % 4], ch = [root, root + 7, root + 12];
          if (wave) {
            if (s === 0 || s === 8) this.guitar(ch, t, sd * (s ? 1.8 : 3.6), 0.05, dst, 2600);
            else if (CHUG[s]) this.guitar(ch.slice(0, 2), t, sd * 0.55, 0.04, dst, 1300);
            this.kick(t, 0.2, dst, 0.95);
            if (s === 4 || s === 12) this.snare(t, 0.12, dst);
            if (s % 2 === 0) this.hat(t, 0.015, dst);
            if (notes && bar % 8 >= 4) for (const [n, l] of notes) this.guitar([n], t, l * sd, 0.025, dst, 3400);
          } else if (s === 0 && bar % 2 === 0) this.guitar(ch, t, sd * 30, 0.035, dst, 1800); // between waves: slow open chords ringing out
          break;
        }
        case 'gehenna': { // doom: one crushing chord a bar, half-time drums, a choir of the damned, a bell; between waves only a heartbeat
          const root = DOOM[bar % 4], ch = [root, root + 7, root + 12];
          if (wave) {
            if (s === 0) this.guitar(ch, t, sd * 7.5, 0.055, dst, 1500);
            else if (s === 8 && bar % 2 === 0) this.guitar(ch, t, sd * 3.5, 0.045, dst, 1300);
            else if (s === 12 && bar % 2 === 1) this.guitar([root + 1, root + 8], t, sd * 3.8, 0.045, dst, 1300); // the half step that drags it down
            if (s === 0 || s === 10) this.kick(t, 0.22, dst, 0.8);
            if (s === 8) this.snare(t, 0.13, dst);
            if (s === 0 && bar % 4 === 0) this.choir([root + 36, root + 39, root + 43], t, sd * 60, 0.02, dst);
            if (s === 0 && bar % 8 === 4) this.toll(root + 24, t, 0.03, dst);
          } else {
            if (s === 0 || s === 3) this.kick(t, s ? 0.08 : 0.11, dst, 0.6);
            if (s === 0 && bar % 4 === 0) { this.pad([root + 12, root + 19], t, sd * 64, 0.035, dst, 260); this.choir([root + 36, root + 39], t, sd * 56, 0.014, dst); }
            if (s === 8 && bar % 8 === 6) this.toll(root + 24, t, 0.02, dst);
          }
          break;
        }
      }
    },

    // ---------------- the score ----------------
    schedule(step, t) {
      if (this.mode === 'lobby') this.lobbyStep(step, t);
      else if (this.mode === 'game') this.gameStep(step, t);
    },
    lobbyStep(step, t) { // the menu song, bar by bar from where the menu opened
      const ls = step - (this.lobbyAt || 0), sd = this.stepDur(), barT = sd * 16, s = ls % 16;
      let b = Math.floor(ls / 16) % SONG_BARS, name = '';
      for (const [n, len] of SONG) { if (b < len) { name = n; break; } b -= len; }
      const L = this.layers.lobby.g, D = this.layers.menu.g;
      switch (name) {
        case 'wind': // someone winds the music box, and a low D starts to hum
          if (s === 0) this.pad([38, 45], t, barT * 9.3, 0.028, L, 380);
          if (s === 6) this.wind(t, 0.5, L);
          break;
        case 'box': { // the theme alone on the music box, a little out of tune; halfway a heart starts, the piano and the choir come in, and it all rises into the drop
          const n = HOOK[b * 16 + s];
          if (n) for (const [m] of n) this.musicBox(m + rand(-0.1, 0.1), t + rand(0, 0.012), 0.08, L);
          if (b >= 4) {
            if (s === 0) { this.piano(LOWS[b], t, 0.12, L); this.hymn(VOX[b], t, barT * 1.15, 0.012 + (b - 4) * 0.004, L); }
            if (s === 0 || s === 3) this.kick(t, s ? 0.07 : 0.1, D, 0.55);
          }
          if (b === 7) {
            if (s === 0) this.riser(t, barT, 0.03, D);
            if (s === 8) this.swell(t, barT / 2, 0.045, D);
            if (s === 8 || s === 10 || s >= 12) this.tom(t, 0.08 + (s - 8) * 0.012, D, 1.15 + (s - 8) * 0.06);
          }
          break;
        }
        case 'verse': { // the drop: a palm-muted Phrygian riff on D over half-time drums, the music box calling the theme
          if (s === 0 && b === 0) { this.drop(t, D); this.pad([81, 82], t, barT * 8, 0.006, L, 2600); } // and a cold, wrong interval up high
          const hit = RIFF[b % 2].find((x) => x[0] === s), fill = b === 7 && s >= 8;
          if (hit || fill) {
            const r = hit ? hit[1] : 38, acc = hit && hit[2];
            this.guitar(acc ? [r, r + 7, r + 12] : [r, r + 7], t, sd * (acc ? 1.9 : 0.6), acc ? 0.06 : 0.046, D, acc ? 2400 : 1200);
            this.bass(r - 12, t, sd * (acc ? 1.8 : 0.8), 0.05, D, false);
          }
          if (s === 0 || s === 2 || s === 3 || s === 5 || s === 10 || s === 11 || (fill && s % 2 === 0)) this.kick(t, 0.15, D, 0.95);
          if (s === 8) { this.snare(t, 0.12, D); this.clank(t, 0.025, D); }
          if (fill && s >= 12) this.snare(t, 0.05 + (s - 12) * 0.02, D);
          if (s % 2 === 0) this.hat(t, s % 4 === 0 ? 0.018 : 0.011, this.side('menu', 0.25));
          if (b === 4 || b === 6) { const n = HOOK[(b - 4) / 2 * 16 + s]; if (n) for (const [m] of n) this.musicBox(m + 12 + rand(-0.08, 0.08), t + rand(0, 0.01), 0.026, L); }
          break;
        }
        case 'chorus': case 'final': { // the theme on a lead guitar over the choir; the last time twin guitars in thirds, the music box running arpeggios, the double kick
          const fin = name === 'final', root = PROG[b], i = GALLOP.indexOf(s);
          if (s === 0 && b === 0) { this.drop(t, D, fin); this._last = this._lastH = 0; }
          if (i >= 0) {
            this.guitar(s % 8 ? [root, root + 7] : [root, root + 7, root + 12], t, sd * GALLOP_LEN[i], s % 8 ? 0.052 : 0.062, D, 2400);
            this.bass(root - 12, t, sd * GALLOP_LEN[i] * 0.9, 0.05, D, false);
            this.kick(t, 0.15, D, 0.95);
          } else if (fin && b >= 6) this.kick(t, 0.08, D, 1.05);
          if (s === 4 || s === 12) this.snare(t, 0.13, D);
          if (s % 2 === 0 && s % 8) this.hat(t, 0.013, this.side('menu', 0.25));
          if (s === 0 && b % 2 === 0 && b) this.crash(t, 0.04, this.side('menu', -0.2));
          if (s === 0) this.hymn(VOX[b], t, barT * 1.12, fin ? 0.038 : 0.032, L);
          const n = HOOK[b * 16 + s];
          if (n) for (const [m, l] of n) {
            const fr = this._last && Math.abs(this._last - m) <= 5 ? this._last : 0;
            this.lead(m, t, l * sd, 0.042, this.side('menu', fin ? -0.3 : -0.1), fr); this._last = m;
            if (!fin) this.glint(m + 12, t, 0.02, L);
          }
          if (fin) {
            const h = HARM[b * 16 + s];
            if (h) for (const [m, l] of h) { const fr = this._lastH && Math.abs(this._lastH - m) <= 5 ? this._lastH : 0; this.lead(m, t + 0.006, l * sd, 0.032, this.side('menu', 0.3), fr); this._lastH = m; }
            if (s % 2 === 0) this.glint(ARPS[b][ARP_I[s / 2]], t, 0.04, this.side('lobby', 0.2));
          }
          if (b === 7 && s >= 12) this.tom(t, 0.12, D, 1.6 - (s - 12) * 0.12);
          break;
        }
        case 'fall': // it all falls away: a piano nobody tuned plays the theme at half speed, a chant on a tritone, a bell, a heartbeat
          if (s === 0 && b === 0) this.pad([26, 33], t, barT * 4.2, 0.035, L, 300);
          if (s === 0 && b % 2 === 0) { this.chant(CHANT[b], t, barT * 2.1, 0.03, L); this.toll(b ? 56 : 50, t, 0.035, L); }
          if (s === 0 || s === 3) this.kick(t, s ? 0.07 : 0.11, D, 0.55);
          if (s % 2 === 0) { const n = HOOK[(b * 16 + s) / 2]; if (n) for (const [m] of n) { this.piano(m - 12, t + rand(0, 0.01), 0.075, L); this.piano(m - 11.65, t + 0.014, 0.04, L); } }
          break;
        case 'build': { // and builds again: a tremolo guitar swelling, the snare closing in, a climb to the leading note, then one breath of silence
          const last = b === 3, g = Math.min(1, (b * 16 + s) / 48), quiet = last && s >= 12;
          if (!last) this.guitar([38, 45, 50], t, sd * 0.9, 0.016 + g * 0.04, D, 900 + g * 1700);
          else if (CLIMB[s]) { const [r, l] = CLIMB[s]; this.guitar([r, r + 7, r + 12], t, sd * l, 0.06, D, 2600); this.bass(r - 12, t, sd * l, 0.05, D, false); this.kick(t, 0.15, D, 0.95); }
          if (b >= 1 && !last && s % 4 === 0) this.bass(26, t, sd * 3.6, 0.025 + g * 0.02, D, false);
          if (s === 0 && b === 0) this.riser(t, barT * 3.75, 0.035, D);
          if (!quiet && (b >= 2 || s % (b ? 2 : 4) === 0)) { this.snare(t, 0.03 + g * 0.08, D); if (b >= 2) this.snare(t + sd / 2, 0.02 + g * 0.06, D); }
          if (s % 4 === 0 && !quiet) this.tom(t, 0.1, D, 0.9);
          if (last && s === 12) this.swell(t, sd * 4, 0.06, D);
          if (s === 0) this.hymn(b < 2 ? [62, 65, 69] : b === 2 ? [63, 67, 70] : [61, 64, 69], t, barT * (last ? 0.8 : 1.05), 0.02 + b * 0.006, L);
          break;
        }
        case 'end': { // the last chord rings out, and the music box runs down until someone winds it again
          if (s === 0 && b === 0) {
            this.drop(t, D, true); this.guitar([38, 45, 50], t, barT * 2, 0.065, D, 2000); this.bass(26, t, barT * 2, 0.05, D, false);
            this.hymn([62, 65, 69], t, barT * 2.2, 0.038, L); this.toll(50, t + 0.05, 0.04, L);
          }
          const w = RUN_DOWN[b * 16 + s]; if (w) this.musicBox(w[0], t, w[1], L);
          break;
        }
      }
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
      // the map's own theme
      if (Ly.theme.target > 0.01 && this.state.map) this.themeStep(this.state.map, step, t, Ly.theme.g, this.state.wave);
      // boss song: choir, an organ riff, a doom melody, taiko and double kicks (with guitars in hell)
      if (Ly.boss.target > 0.01) {
        const B = Ly.boss.g, sd = this.stepDur(), p = step % 64;
        if (s === 0 && bar % 2 === 0) this.choir(CHOIR[(bar / 2) % 4], t, barDur * 2.05, 0.06, B);
        this.bass(s % 8 < 6 ? 26 : 27, t, sd * 0.9, 0.05, B, true);
        if (s % 4 === 0) this.kick(t, 0.26, B, 0.9);
        if (s % 2 === 1) this.kick(t, 0.12, B, 1.1);
        if (s === 0 || s === 3 || s === 6 || s === 10) this.tom(t, s ? 0.12 : 0.2, B, s ? 1.1 : 0.85);
        if (s === 4 || s === 12) this.snare(t, 0.1, B);
        if (BOSS_RIFF[s]) this.organ([BOSS_RIFF[s] - 12], t, sd * 0.8, 0.02, B);
        const n = BOSS_MEL[p]; if (n && bar % 8 >= 2) for (const [m, l] of n) this.organ([m + 12, m + 19], t, l * sd, 0.022, B);
        if (this.state.hell && (s === 0 || s === 8)) this.guitar([38, 45, 50], t, sd * 3, 0.04, B, 2400);
        if (s === 0 && bar % 4 === 0) this.pad([38, 39, 45, 50], t, 0.6, 0.12, B, 2200); // brass-like stab
      }
      // ritual: a demonic chant on tritones, huge drums in 3+3+2, tolling bells, and in hell something roaring under the ground
      if (Ly.ritual.target > 0.01) {
        const R = Ly.ritual.g;
        if (s === 0 && bar % 2 === 0) this.chant(CHANT[(bar / 2) % 4], t, barDur * 2.1, 0.034, R);
        if (s === 0) this.tom(t, 0.2, R, 0.85);
        if (s === 6) this.tom(t, 0.12, R, 1.05);
        if (s === 12) this.tom(t, 0.15, R, 0.95);
        if (bar % 2 === 1 && (s === 14 || s === 15)) this.tom(t, 0.08, R, 1.3);
        if (s === 0 && bar % 4 === 0) this.toll(50, t, 0.05, R);
        if (s === 8 && bar % 4 === 2) this.toll(56, t, 0.035, R);
        if (this.state.hell && s === 4 && bar % 8 === 6 && chance(0.7)) this.roar(t, 2.8, 0.03, R);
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
