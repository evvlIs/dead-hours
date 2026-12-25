// DEAD HOURS — sound. Every sound in the game is made live (no audio files), built the way film sound is layered:
// a sharp transient, a body, a low end you feel, and the room it happens in.
// The engine: a mastering chain (clean-up EQ, gentle tape saturation, glue compression, a limiter), two convolution
// reverbs (a close room and an open street) that crossfade as you walk in and out, white / pink / brown noise, air
// absorption on every positioned sound (far away = duller and more room), and building blocks: shaped noise bursts,
// low punches, modal metal (small resonating parts), formant voices (throats), thumps and whooshes.
(function (SS) {
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const EPS = 0.0001;
  const ramp = (p, t, v) => p.exponentialRampToValueAtTime(Math.max(EPS * 2, v), t);
  // exponential attack, optional hold, exponential release on a gain parameter
  const ad = (p, t, a, peak, d, hold = 0) => { p.setValueAtTime(EPS, t); ramp(p, t + Math.max(0.0004, a), peak); if (hold > 0) p.setValueAtTime(Math.max(EPS * 2, peak), t + a + hold); ramp(p, t + a + hold + Math.max(0.005, d), EPS); };

  SS.Audio = {
    ctx: null, master: null, nb: null, pnk: null, brn: null, amb: null, vol: 0.8, ambVol: 0.8, inside: -1, surface: 'stone',
    zVol: 0.32, // zombie voices sit well under the guns and music: quiet, close, creepy
    lis: { x: 0, y: 1.6, z: 0 },
    setVolume(v, amb) {
      this.vol = v; this.ambVol = amb;
      if (this.master) this.master.gain.value = 0.7 * v;
      if (this.amb) this.amb.g.gain.value = this.amb.level * amb;
    },
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      // 48 kHz, whatever the sound card runs at: on a 192 kHz device the browser would otherwise synthesize every voice and
      // reverb at 4x the work, the audio thread falls behind and everything stutters (worst when a boss and its song arrive)
      try { const AC = window.AudioContext || window.webkitAudioContext; let ctx, slow = 0; try { slow = +localStorage.getItem('ss_audbuf') || 0; } catch (e) { slow = 0; }
        const hint = ['interactive', 0.02, 0.03][Math.min(2, slow)]; // the shortest delay between the trigger and the bang; only a machine that was seen dropping out keeps more sound in hand (guard)
        try { ctx = new AC({ latencyHint: hint, sampleRate: 48000 }); } catch (e) { ctx = new AC({ latencyHint: hint }); } this.setup(ctx); this.guard(ctx, slow); } catch (e) { this.ctx = null; }
    },
    guard(c, slow) { // sound that has gone away comes back, and a machine that cannot keep up gets a longer buffer from the next start on
      const wake = () => { if (this.ctx === c && !document.hidden && c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {}); };
      c.addEventListener('statechange', () => setTimeout(wake, 120)); document.addEventListener('visibilitychange', wake); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true, capture: true });
      if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => setTimeout(wake, 400));
      let last = 0, bad = 0; setInterval(() => { wake(); const p = c.playbackStats, n = p ? p.underrunEvents || 0 : 0; if (n - last > 2 && !document.hidden && c.currentTime > 8) bad++; last = n; if (bad >= 2 && !this.lite) { this.lite = true; this.lighten(); try { localStorage.setItem('ss_audbuf', String(Math.min(2, slow + 1))); } catch (e) { /* no storage */ } } }, 4000);
    },
    lighten() { // it still drops out: less work for the audio thread, straight away
      if (this.tape) this.tape.oversample = 'none'; if (this.cvStreet) { try { this.cvStreet.disconnect(); this.verbPre.disconnect(this.cvStreet); } catch (e) { /* already off */ } const t = this.ctx.currentTime; this.gRoom.gain.cancelScheduledValues(t); this.gRoom.gain.setTargetAtTime(0.3, t, 0.4); }
    },
    setup(c) { // builds the whole engine on a context (a live one, or an offline one for measuring sounds)
      {
        this.ctx = c; this.inside = -1;
        // ---- mastering: clean the very low rumble and the fizz, warm saturation, glue, and a limiter so nothing ever clips ----
        this.master = c.createGain(); this.master.gain.value = 0.7 * this.vol;
        const hp = this.filter('highpass', 30, 0.7), low = this.filter('lowshelf', 110, 0, 1.5), mud = this.filter('peaking', 340, 0.9, -1.5), air = this.filter('highshelf', 9000, 0, -2.5);
        const tape = c.createWaveShaper(); tape.curve = this.curve('tape'); tape.oversample = '2x'; this.tape = tape;
        const glue = c.createDynamicsCompressor(); glue.threshold.value = -18; glue.knee.value = 10; glue.ratio.value = 2.5; glue.attack.value = 0.01; glue.release.value = 0.22;
        const lim = c.createDynamicsCompressor(); lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.0015; lim.release.value = 0.09;
        this.master.connect(hp); hp.connect(low); low.connect(mud); mud.connect(air); air.connect(tape); tape.connect(glue); glue.connect(lim); lim.connect(c.destination);
        // ---- noise: white (bright, crisp), pink (natural: air, wind, cloth), brown (deep rumble) ----
        const sr = c.sampleRate, len = sr * 3;
        const buf = (fill) => { const b = c.createBuffer(1, len, sr), d = b.getChannelData(0); fill(d); let m = 0; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= m || 1; return b; };
        this.nb = buf((d) => { for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; });
        this.pnk = buf((d) => { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926; } });
        this.brn = buf((d) => { let y = 0; for (let i = 0; i < len; i++) { y = (y + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = y; } });
        // ---- reverb: a close room and an open street between buildings, crossfaded (no clicks) ----
        this.verbIn = c.createGain();
        const pre = c.createDelay(0.1); pre.delayTime.value = 0.012; this.verbIn.connect(pre); this.verbPre = pre;
        this.cvRoom = c.createConvolver(); this.cvRoom.buffer = this.makeIR('room');
        this.cvStreet = c.createConvolver(); this.cvStreet.buffer = this.makeIR('street');
        this.gRoom = c.createGain(); this.gStreet = c.createGain(); this.gRoom.gain.value = 0.6; this.gStreet.gain.value = 0;
        pre.connect(this.cvRoom); pre.connect(this.cvStreet); this.cvRoom.connect(this.gRoom); this.cvStreet.connect(this.gStreet);
        const vhp = this.filter('highpass', 140, 0.6); this.gRoom.connect(vhp); this.gStreet.connect(vhp); vhp.connect(this.master); // keep the low end of the reverb clean
        this.out0 = lim; this.setRoom('indoor');
      }
    },
    filter(type, f, q = 0.7, gain = 0) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; },
    curve(kind, k = 1.2) {
      this._curves = this._curves || {}; const key = kind + k; if (this._curves[key]) return this._curves[key];
      const n = 2048, cv = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; cv[i] = kind === 'tape' ? Math.tanh(k * x) / k : Math.tanh(k * x) / Math.tanh(k); }
      return (this._curves[key] = cv);
    },
    // a reverb impulse: a few early bounces off nearby walls, then a dense tail whose highs die first (air, soft walls)
    makeIR(kind) {
      const c = this.ctx, sr = c.sampleRate;
      const P = {
        room: { sec: 1.4, decay: 3.4, hi: 7500, lo: 1500, tail: 0.9, er: [[0.006, 0.5], [0.011, 0.42], [0.017, 0.33], [0.024, 0.27], [0.032, 0.2], [0.045, 0.15]] },
        street: { sec: 2.6, decay: 5, hi: 5200, lo: 800, tail: 0.42, er: [[0.016, 0.22], [0.09, 0.3], [0.165, 0.22], [0.27, 0.16], [0.41, 0.1], [0.58, 0.06]] }, // slap-back off the facades
        hall: { sec: 3.4, decay: 2.6, hi: 6500, lo: 1100, tail: 1, er: [[0.011, 0.3], [0.02, 0.26], [0.031, 0.22], [0.044, 0.17], [0.06, 0.12]] },
      }[kind] || {};
      const len = Math.floor(sr * P.sec), b = c.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = b.getChannelData(ch); let y = 0;
        for (let i = 0; i < len; i++) {
          const k = i / len, fc = P.hi * Math.pow(P.lo / P.hi, k), a = Math.exp((-2 * Math.PI * fc) / sr);
          y = a * y + (1 - a) * (Math.random() * 2 - 1);
          d[i] = y * Math.sqrt((1 + a) / (1 - a)) * Math.pow(1 - k, P.decay) * P.tail * Math.min(1, i / (sr * 0.006));
        }
        for (const [tm, g] of P.er) { const at = Math.floor(tm * (ch ? rand(1.03, 1.13) : 1) * sr); for (let j = 0; j < 64 && at + j < len; j++) d[at + j] += (Math.random() * 2 - 1) * g * Math.exp(-j / 12); }
      }
      return b;
    },
    // the map's acoustics: 'indoor' or 'outdoor'; setSpace() then follows you in and out of buildings
    setRoom(kind) { this.room = kind; this.setSpace(kind === 'indoor', true); },
    setSpace(inside, now) {
      if (!this.ctx || !this.gRoom) return; const v = inside || this.lite ? 1 : 0;
      if (v === this.inside && !now) return; this.inside = v;
      const t = this.ctx.currentTime, tc = now ? 0.01 : 0.4;
      this.gRoom.gain.setTargetAtTime(v ? 0.62 : 0.1, t, tc); this.gStreet.gain.setTargetAtTime(v ? 0.06 : 0.55, t, tc);
    },
    // Where a sound comes from: number = stereo pan, {x,y,z} = 3D position (HRTF), AudioNode = route as-is
    out(pan) {
      if (pan && pan.connect) return pan;
      if (pan && typeof pan === 'object') {
        const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 0; // loudness is set by the game
        if (p.positionX) { p.positionX.value = pan.x; p.positionY.value = pan.y; p.positionZ.value = pan.z; } else p.setPosition(pan.x, pan.y, pan.z);
        p.connect(this.master); return p;
      }
      if (!pan || !this.ctx.createStereoPanner) return this.master;
      const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(this.master); return p;
    },
    // One mix bus per composite sound: where it is, how dull the distance makes it, and how much goes to the room
    bus(pan, wet = 0) {
      const c = this.ctx, g = c.createGain(); let dst = this.out(pan);
      if (pan && typeof pan === 'object' && !pan.connect) {
        const d = Math.hypot(pan.x - this.lis.x, (pan.y || 0) - this.lis.y, pan.z - this.lis.z);
        if (d > 4) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = clamp(20000 / (1 + (d - 4) / 6), 650, 20000); lp.connect(dst); dst = lp; }
        wet = Math.min(1, wet + Math.max(0, d - 4) * 0.015);
      }
      g.connect(dst);
      if (wet > 0 && this.verbIn) { const s = c.createGain(); s.gain.value = wet; g.connect(s); s.connect(this.verbIn); }
      return g;
    },
    // The ears follow the camera, so zombies behind you sound behind you
    setListener(cam) {
      if (!this.ctx) return;
      const L = this.ctx.listener, p = cam.position, e = cam.matrixWorld.elements;
      this.lis.x = p.x; this.lis.y = p.y; this.lis.z = p.z;
      if (L.positionX) {
        L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z;
        L.forwardX.value = -e[8]; L.forwardY.value = -e[9]; L.forwardZ.value = -e[10]; L.upX.value = e[4]; L.upY.value = e[5]; L.upZ.value = e[6];
      } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
    },
    distort(amount = 40) { // a saturator: soft and round, never fizzy
      const w = this.ctx.createWaveShaper(); w.curve = this.curve('sat', 1 + amount * 0.12); w.oversample = '2x'; return w;
    },
    farVol(pos, near = 6, gone = 45) { if (!pos || typeof pos !== 'object' || pos.connect) return 1; const d = Math.hypot(pos.x - this.lis.x, pos.z - this.lis.z); return clamp(1 - (d - near) / (gone - near), 0.08, 1); }, // how loud something is from where you stand
    drive(amount, out, level = 0.8) { const w = this.distort(amount), g = this.ctx.createGain(); g.gain.value = level; w.connect(g); g.connect(out); return w; },

    // ---------------- building blocks ----------------
    // a tone; square and saw waves get an analog treatment (bright edges filtered off, a second voice beating against the first)
    tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0, pan = 0) {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime + delay, g = c.createGain(), rough = type === 'square' || type === 'sawtooth';
      ad(g.gain, t, Math.min(0.008, dur * 0.25), vol, dur - Math.min(0.008, dur * 0.25));
      let dst = g;
      if (rough) {
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
        lp.frequency.setValueAtTime(clamp(freq * 4.5, 500, 9000), t); if (slideTo) lp.frequency.exponentialRampToValueAtTime(clamp(slideTo * 4.5, 400, 9000), t + dur);
        lp.connect(g); dst = lp;
      }
      for (const det of rough ? [0, rand(6, 11)] : [0]) {
        const o = c.createOscillator(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        if (rough) { const og = c.createGain(); og.gain.value = 0.62; o.connect(og); og.connect(dst); } else o.connect(dst);
        o.start(t); o.stop(t + dur + 0.05);
      }
      g.connect(this.out(pan));
    },
    // filtered white noise with an optional sweep (kept for every sound that already uses it); a tiny attack removes the click
    noise(dur, vol, freq = 1000, type = 'bandpass', delay = 0, pan = 0, q = 1, sweepTo = null) {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime + delay, s = this.src('white', rand(0.85, 1.15));
      const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
      if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
      const g = c.createGain(); ad(g.gain, t, type === 'highpass' ? 0.0005 : Math.min(0.002, dur * 0.2), vol, dur);
      s.connect(f); f.connect(g); g.connect(this.out(pan)); s.start(t, rand(0, 2.5)); s.stop(t + dur + 0.05);
    },
    src(color = 'white', rate = 1) { const s = this.ctx.createBufferSource(); s.buffer = color === 'pink' ? this.pnk : color === 'brown' ? this.brn : this.nb; s.playbackRate.value = rate; s.loop = true; return s; }, // (looped: a sound that starts late in the noise and lasts longer than what is left of it was cut off dead)
    // one shaped burst of coloured noise: o = { color, type, f0, f1, sweep, q, atk, mid: [time, level] for a two-stage decay, rate }
    burst(t0, dur, vol, out, o = {}) {
      const c = this.ctx, t = c.currentTime + t0, rate = o.rate || rand(0.9, 1.1), s = this.src(o.color, rate);
      const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q === undefined ? 1 : o.q;
      f.frequency.setValueAtTime(o.f0 || 1000, t); if (o.f1 && o.f1 !== o.f0) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur * (o.sweep || 1));
      const g = c.createGain(), a = Math.min(o.atk === undefined ? 0.002 : o.atk, dur * 0.5);
      g.gain.setValueAtTime(EPS, t); ramp(g.gain, t + Math.max(0.0002, a), vol);
      if (o.mid) ramp(g.gain, t + o.mid[0], vol * o.mid[1]);
      ramp(g.gain, t + dur, EPS);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * Math.max(0.01, 2.8 - dur * rate)); s.stop(t + dur + 0.05);
      return g;
    },
    grain(t0, dur, vol, f0, f1, q, out, type = 'bandpass', atk = 0.002, rate = 1) { return this.burst(t0, dur, vol, out, { type, f0, f1, q, atk, rate }); },
    // the low end you feel: a sine that drops in pitch, optionally driven for weight on small speakers
    sub(t0, f0, f1, dur, vol, out, o = {}) {
      const c = this.ctx, t = c.currentTime + t0, osc = c.createOscillator(), g = c.createGain();
      osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + (o.drop || dur * 0.6));
      ad(g.gain, t, o.atk || 0.002, vol, dur);
      osc.connect(g); g.connect(o.drive ? this.drive(o.drive, out) : out); osc.start(t); osc.stop(t + dur + 0.05);
    },
    // a dull knock: a short low sine and a puff of dark noise (a body, a footstep, a magazine seating)
    thump(t0, vol, out, f = 120) { this.sub(t0, f * 1.6, f * 0.6, 0.09, vol, out, { drop: 0.04 }); this.burst(t0, 0.05, vol * 0.5, out, { color: 'pink', type: 'lowpass', f0: f * 4, q: 0.7, atk: 0.001 }); },
    // modal metal: a tiny click, then a few inharmonic partials ringing out (gun parts, casings, coins, chains)
    // a dull mechanical click: steel parts knocking together without ringing (no tones: a short filtered snap and a knock)
    clack(t0, vol, out, f = 2600) {
      this.burst(t0, 0.006, vol * 0.7, out, { type: 'bandpass', f0: f, q: 0.9, atk: 0.0003 });
      this.burst(t0 + 0.001, 0.018, vol * 0.35, out, { color: 'pink', type: 'bandpass', f0: f * 0.45, q: 1.6, atk: 0.0006 });
      this.thump(t0, vol * 0.25, out, 180);
    },
    clink(t0, vol, out, f = 3000, dec = 0.06, ratios = [1, 2.32, 4.25, 6.63]) {
      const c = this.ctx, t = c.currentTime + t0, amps = [0.4, 0.22, 0.12, 0.07, 0.05]; // (sines ring far louder than noise: kept low)
      this.burst(t0, 0.004, vol * 0.6, out, { type: 'highpass', f0: Math.min(9000, f * 0.8), q: 0.6, atk: 0.0002 });
      ratios.forEach((r, i) => {
        const fr = f * r * rand(0.99, 1.01); if (fr > 18000) return;
        const o = c.createOscillator(), g = c.createGain(), d = dec / (1 + i * 0.55);
        o.frequency.value = fr; ad(g.gain, t, 0.0004, vol * (amps[i] || 0.1), d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.03);
      });
    },
    // air moving: pink noise through a moving band, swelling in and out
    whoosh(t0, dur, vol, out, f0 = 400, f1 = 2400, q = 1.2) { return this.burst(t0, dur, vol * 2.2, out, { color: 'pink', type: 'bandpass', f0, f1, q, atk: dur * 0.45 }); },
    // a throat: two glottal sources (filtered so they are breathy, never buzzy), breath, vibrato and jitter,
    // through three moving formants (the vowel), with roughness / vocal fry and optional drive
    vox(t0, dur, vol, out, o) {
      const c = this.ctx, t = c.currentTime + t0, end = t + dur, atk = o.atk || 0.04, rel = o.rel || dur * 0.35;
      const env = c.createGain(); env.gain.setValueAtTime(EPS, t); ramp(env.gain, t + atk, vol);
      if (o.catchAt) { const k = t + dur * o.catchAt; env.gain.setValueAtTime(vol, k); ramp(env.gain, k + 0.04, vol * 0.15); ramp(env.gain, k + 0.12, vol); }
      env.gain.setValueAtTime(vol, Math.max(t + atk + 0.001, end - rel)); ramp(env.gain, end, EPS);
      env.connect(o.drive ? this.drive(o.drive, out, 0.7) : out);
      const pre = c.createBiquadFilter(); pre.type = 'lowpass'; pre.frequency.value = o.bright || 3000; pre.Q.value = 0.5;
      const amp = c.createGain(); pre.connect(amp); const lfos = [];
      if (o.fry || o.rough) { // the voice breaking into creaks: two unrelated slow wobbles on the level
        const r1 = c.createOscillator(), r2 = c.createOscillator(), rg = c.createGain();
        r1.frequency.setValueAtTime(o.fry ? rand(18, 30) : rand(8, 13), t); r2.frequency.value = rand(5, 9); rg.gain.value = 0.32 * (o.rough || 0.6);
        if (o.fry) r1.frequency.linearRampToValueAtTime(rand(10, 15), end); // the creak slows as the breath runs out
        r1.connect(rg); r2.connect(rg); rg.connect(amp.gain); lfos.push(r1, r2);
      }
      const sum = c.createGain(); sum.gain.value = o.gainForm || 3.2; sum.connect(env);
      const F = o.form, BW = o.bw || [90, 120, 170], GA = [1, 0.55, 0.28];
      for (let i = 0; i < 3; i++) {
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(F[0][i], t); bp.Q.value = F[0][i] / BW[i];
        F.forEach((set, k) => { if (k) bp.frequency.linearRampToValueAtTime(set[i], t + dur * (k / (F.length - 1))); });
        const fg = c.createGain(); fg.gain.value = GA[i]; amp.connect(bp); bp.connect(fg); fg.connect(sum);
      }
      const chest = c.createBiquadFilter(); chest.type = 'lowpass'; chest.frequency.value = 280; const cg = c.createGain(); cg.gain.value = o.chest === undefined ? 0.3 : o.chest; amp.connect(chest); chest.connect(cg); cg.connect(env);
      const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = o.vib ? o.vib[0] : rand(4, 6); vg.gain.value = o.f0 * (o.vib ? o.vib[1] : 0.025); vib.connect(vg); lfos.push(vib);
      const jit = this.src('pink', 0.05); jit.loop = true; const jl = c.createBiquadFilter(); jl.type = 'lowpass'; jl.frequency.value = 25; const jg = c.createGain(); jg.gain.value = o.f0 * (o.jitter === undefined ? 0.06 : o.jitter) * 3; jit.connect(jl); jl.connect(jg);
      for (const det of [0, rand(7, 15)]) {
        const s = c.createOscillator(); s.type = 'sawtooth'; s.detune.value = det; s.frequency.setValueAtTime(o.f0, t);
        if (o.curve) for (const [k, f] of o.curve) s.frequency.linearRampToValueAtTime(f, t + dur * k); else s.frequency.linearRampToValueAtTime(o.f1 || o.f0, end);
        vg.connect(s.frequency); jg.connect(s.frequency);
        const sg = c.createGain(); sg.gain.value = 0.5; s.connect(sg); sg.connect(pre); s.start(t); s.stop(end + 0.05);
      }
      if (o.breath) { const b = this.src('pink', rand(0.9, 1.1)); b.loop = true; const bh = c.createBiquadFilter(); bh.type = 'highpass'; bh.frequency.value = 400; const bg = c.createGain(); bg.gain.value = o.breath; b.connect(bh); bh.connect(bg); bg.connect(amp); b.start(t, rand(0, 2)); b.stop(end + 0.05); }
      jit.start(t, rand(0, 2)); jit.stop(end + 0.05);
      for (const l of lfos) { l.start(t); l.stop(end + 0.05); }
    },
    // a pad: detuned saws under a soft, slowly opening lowpass (warm, never buzzy)
    padNotes(freqs, t0, dur, vol, out, bright = 900) {
      const c = this.ctx, t = c.currentTime + t0, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.6;
      lp.frequency.setValueAtTime(bright * 0.5, t); lp.frequency.linearRampToValueAtTime(bright, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(bright * 0.6, t + dur);
      const g = c.createGain(); ad(g.gain, t, dur * 0.35, vol, dur * 0.4, dur * 0.25); lp.connect(g); g.connect(out);
      for (const f of freqs) for (const det of [-10, 0, 9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det + rand(-3, 3); const og = c.createGain(); og.gain.value = 0.33; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.1); }
    },

    // ---------------- weapons ----------------
    // snap (the transient), crack (supersonic), blast (the muzzle: bright for an instant, then dark), low (the punch), tail (the room)
    GUN: {
      pistol:  { snap: 0.7,  crack: 0.2,  cf: 4200, blast: 0.85, b0: 7000, b1: 900, bd: 0.08, low: 0.7,  lf: 92, ld: 0.13, tail: 0.35, td: 0.55, wet: 0.32, drive: 5, mech: 'slide' },
      magnum:  { snap: 0.85, crack: 0.25, cf: 3600, blast: 1.0,  b0: 6000, b1: 600, bd: 0.13, low: 0.95, lf: 68, ld: 0.22, tail: 0.6,  td: 0.95, wet: 0.48, drive: 7, mech: 'none' },
      smg:     { snap: 0.55, crack: 0.18, cf: 4800, blast: 0.7,  b0: 8000, b1: 1200, bd: 0.055, low: 0.55, lf: 108, ld: 0.09, tail: 0.22, td: 0.35, wet: 0.24, drive: 4, mech: 'none' },
      shotgun: { snap: 0.9,  crack: 0.12, cf: 3000, blast: 1.1,  b0: 5000, b1: 380, bd: 0.17, low: 1.05, lf: 56, ld: 0.3,  tail: 0.75, td: 1.15, wet: 0.48, drive: 8, mech: 'pump' },
      rifle:   { snap: 0.8,  crack: 0.55, cf: 5200, blast: 0.85, b0: 7500, b1: 800, bd: 0.085, low: 0.75, lf: 84, ld: 0.16, tail: 0.45, td: 0.75, wet: 0.38, drive: 5, mech: 'none' },
      dbarrel: { snap: 1.0,  crack: 0.12, cf: 2800, blast: 1.2,  b0: 4500, b1: 340, bd: 0.21, low: 1.15, lf: 50, ld: 0.34, tail: 0.85, td: 1.35, wet: 0.52, drive: 9, mech: 'none' },
      sniper:  { snap: 0.9,  crack: 0.8,  cf: 5600, blast: 1.0,  b0: 6500, b1: 600, bd: 0.12, low: 0.95, lf: 66, ld: 0.24, tail: 0.8,  td: 1.5, wet: 0.58, drive: 7, mech: 'bolt' },
      battle:  { snap: 0.85, crack: 0.6,  cf: 5000, blast: 0.95, b0: 7000, b1: 700, bd: 0.1,  low: 0.85, lf: 76, ld: 0.2,  tail: 0.55, td: 0.95, wet: 0.44, drive: 6, mech: 'none' },
    },
    softGuns() { const s = SS.Save && SS.Save.data && SS.Save.data.settings; return !s || s.gunSound !== 'punchy'; },
    zOn() { const s = SS.Save && SS.Save.data && SS.Save.data.settings; return !s || s.zombieSounds !== false; }, // Settings → Zombie sounds
    shot(kind, vol = 1, pan = 0) {
      if (!this.ctx) return;
      if (kind && kind.startsWith('w_')) return this.wShot && this.wShot(kind.slice(2), vol, pan); // wonder weapons (js/wonder.js)
      const k = this.GUN[kind] || this.GUN.pistol, soft = this.softGuns(), j = rand(0.95, 1.05);
      const out = this.bus(pan, k.wet * (soft ? 1.15 : 1)), hot = this.drive(k.drive, out, 0.75);
      if (!soft) {
        this.burst(0, 0.004, 0.9 * k.snap * vol, out, { type: 'highpass', f0: 2500, q: 0.5, atk: 0.0002 });
        if (k.crack) this.burst(0.0006, 0.014, k.crack * vol, out, { type: 'bandpass', f0: k.cf * j, q: 0.7, atk: 0.0002 });
      } else this.burst(0, 0.006, 0.22 * k.snap * vol, out, { type: 'bandpass', f0: 1700, q: 0.6, atk: 0.0006 }); // suppressed: a soft "thup", no crack
      this.burst(0, k.bd * 3, k.blast * vol * (soft ? 0.55 : 1), hot, { color: 'pink', type: 'lowpass', f0: k.b0 * j * (soft ? 0.32 : 1), f1: k.b1 * j * (soft ? 0.6 : 1), sweep: 0.35, q: 0.6, atk: 0.0008, mid: [k.bd, 0.28] });
      this.sub(0, k.lf * 2.6 * j, k.lf * j, k.ld, k.low * vol * (soft ? 0.7 : 1), hot, { drop: 0.03 });
      this.burst(0.01, k.td, k.tail * vol * 0.35 * (soft ? 0.6 : 1), out, { color: 'brown', type: 'lowpass', f0: 700, f1: 160, q: 0.5, atk: 0.012 });
      const m = vol * (soft ? 0.32 : 0.42);
      if (k.mech === 'slide') this.mech('slide', 0.05, m, out);
      if (k.mech === 'pump') { this.mech('pumpBack', 0.36, m * 1.4, out); this.mech('pumpFwd', 0.52, m * 1.4, out); }
      if (k.mech === 'bolt') { this.mech('boltOpen', 0.5, m * 1.4, out); this.mech('boltClose', 0.7, m * 1.4, out); }
    },
    mech(type, delay = 0, v = 0.5, out) {
      if (!this.ctx) return; const o = out || this.bus(0, 0.12);
      switch (type) {
        case 'slide': this.burst(delay, 0.03, v * 0.35, o, { type: 'bandpass', f0: 2200, f1: 3800, q: 1.4 }); this.clack(delay + 0.028, v * 0.5, o, rand(2600, 3000), 0.03); break;
        case 'pumpBack': this.burst(delay, 0.08, v * 0.4, o, { color: 'pink', type: 'bandpass', f0: 900, f1: 1600, q: 1.2 }); this.clack(delay + 0.07, v * 0.6, o, 1700, 0.05); this.thump(delay + 0.07, v * 0.3, o, 160); break;
        case 'pumpFwd': this.burst(delay, 0.06, v * 0.4, o, { color: 'pink', type: 'bandpass', f0: 1500, f1: 1000, q: 1.2 }); this.clack(delay + 0.055, v * 0.7, o, 2100, 0.06); this.thump(delay + 0.055, v * 0.35, o, 140); break;
        case 'magOut': this.clack(delay, v * 0.5, o, 2400, 0.03); this.burst(delay + 0.02, 0.14, v * 0.25, o, { color: 'pink', type: 'bandpass', f0: 1200, f1: 700, q: 1.4 }); break;
        case 'magIn': this.burst(delay, 0.09, v * 0.25, o, { color: 'pink', type: 'bandpass', f0: 800, f1: 1400, q: 1.4 }); this.thump(delay + 0.085, v * 0.5, o, 170); this.clack(delay + 0.088, v * 0.75, o, 2300, 0.04); break;
        case 'charge': this.burst(delay, 0.06, v * 0.35, o, { type: 'bandpass', f0: 1800, f1: 3600, q: 1.3 }); this.clack(delay + 0.065, v * 0.8, o, 2700, 0.045); this.clack(delay + 0.072, v * 0.4, o, 1900, 0.03); break;
        case 'shell': this.clack(delay, v * 0.5, o, rand(2400, 3200), 0.05); this.burst(delay + 0.015, 0.05, v * 0.2, o, { color: 'pink', type: 'bandpass', f0: 900, q: 2 }); break;
        case 'boltOpen': this.clack(delay, v * 0.6, o, 2500, 0.03); this.burst(delay + 0.02, 0.09, v * 0.3, o, { type: 'bandpass', f0: 1400, f1: 2600, q: 1.3 }); break;
        case 'boltClose': this.burst(delay, 0.08, v * 0.3, o, { type: 'bandpass', f0: 2400, f1: 1200, q: 1.3 }); this.clack(delay + 0.075, v * 0.8, o, 2800, 0.05); this.thump(delay + 0.075, v * 0.3, o, 200); break;
        case 'breakOpen': this.clack(delay, v * 0.6, o, 2100, 0.05); this.burst(delay + 0.02, 0.15, v * 0.25, o, { color: 'pink', type: 'bandpass', f0: 900, f1: 500, q: 1.5 }); break;
        case 'snapShut': this.clack(delay, v * 0.9, o, 2000, 0.07); this.thump(delay, v * 0.5, o, 150); break;
        default: break;
      }
    },
    // your hands on a weapon (js/anims.js): every part that moves has its own sound, played the moment it moves
    hand(name, v = 0.5) {
      if (!this.ctx) return;
      let o = this.ctx.createGain(); o.gain.value = 0.42; o.connect(this.bus(0, 0.14)); // close, but well under the shots
      if (this.softGuns()) { const lp = this.filter('lowpass', 4500, 0.5); lp.connect(o); o = lp; }
      switch (name) {
        case 'slideBack': this.burst(0, 0.07, v * 0.3, o, { type: 'bandpass', f0: 3200, f1: 1900, q: 1.4 }); this.clack(0.065, v * 0.35, o, 2300); break; // eased back against the spring
        case 'slide': this.burst(0, 0.03, v * 0.3, o, { type: 'bandpass', f0: 2000, f1: 3600, q: 1.3 }); this.clack(0.028, v * 0.9, o, rand(2600, 3000)); this.thump(0.028, v * 0.35, o, 190); break; // let go: it slams home
        case 'clatter': this.clack(0, v * 0.6, o, 1700); this.thump(0, v * 0.4, o, 140); this.clack(0.09, v * 0.3, o, 1900); this.clack(0.16, v * 0.14, o, 2100); break; // a magazine on the floor
        case 'casings': for (let i = 0; i < 6; i++) this.clink(0.035 * i + Math.random() * 0.05, v * 0.25 * (1 - i * 0.1), o, rand(4200, 6200), 0.09); break; // brass on the floor
        case 'click': this.clack(0, v * 0.5, o, 3200); break;
        case 'cylOut': this.clack(0, v * 0.5, o, 2600); this.burst(0.01, 0.1, v * 0.25, o, { type: 'bandpass', f0: 1800, f1: 1100, q: 1.6 }); this.clink(0.07, v * 0.2, o, 2600, 0.12); break;
        case 'cylIn': this.burst(0, 0.05, v * 0.25, o, { type: 'bandpass', f0: 1200, f1: 2200, q: 1.4 }); this.clack(0.045, v * 0.95, o, 2300); this.thump(0.045, v * 0.4, o, 170); this.clink(0.05, v * 0.18, o, 3100, 0.1); break;
        case 'eject': this.burst(0, 0.06, v * 0.3, o, { type: 'bandpass', f0: 2600, f1: 1600, q: 1.2 }); for (let i = 0; i < 4; i++) this.clink(0.03 + i * 0.012, v * 0.12, o, rand(3800, 5200), 0.05); break; // the ejector rod pushes the empties out
        case 'cock': this.clack(0, v * 0.35, o, 2900); this.clack(0.05, v * 0.75, o, 3300); break; // a hammer drawn back: two clicks
        case 'spin': for (let i = 0; i < 14; i++) this.clack(i * 0.035 + i * i * 0.0016, v * 0.3 * (1 - i / 16), o, 3600); break; // a cylinder spun: the pawl clicking, slowing
        case 'slap': this.burst(0, 0.03, v * 0.5, o, { color: 'pink', type: 'bandpass', f0: 900, q: 0.8, atk: 0.001 }); this.thump(0, v * 0.6, o, 130); this.clack(0.005, v * 0.4, o, 2100); break; // a palm on steel
        case 'pouch': this.burst(0, 0.18, v * 0.25, o, { color: 'pink', type: 'bandpass', f0: 700, f1: 500, q: 0.9, atk: 0.03 }); this.thump(0.15, v * 0.2, o, 120); break; // a magazine into a pouch
        case 'tap': this.clack(0, v * 0.6, o, 2500); break;
        case 'clink': this.clink(0, v * 0.45, o, 4200, 0.25); break; // a blade leaving its sheath
        case 'draw': this.whoosh(0, 0.22, v * 0.3, o, 500, 1700, 1); this.burst(0.02, 0.16, v * 0.12, o, { color: 'pink', type: 'bandpass', f0: 2200, q: 0.8 }); break; // cloth and air
        case 'grip': this.clack(0, v * 0.4, o, 1900); this.thump(0, v * 0.3, o, 180); break; // hands settling on it
        case 'heavy': this.thump(0, v * 0.8, o, 110); this.clack(0.01, v * 0.4, o, 1500); this.clink(0.02, v * 0.12, o, 1800, 0.1); break;
        case 'thud': this.thump(0, v * 0.9, o, 90); this.burst(0, 0.08, v * 0.3, o, { color: 'brown', type: 'lowpass', f0: 500, q: 0.7 }); break;
        case 'coverOpen': this.clack(0, v * 0.6, o, 2200); this.burst(0.02, 0.14, v * 0.25, o, { type: 'bandpass', f0: 1500, f1: 900, q: 1.5 }); this.clink(0.1, v * 0.15, o, 2400, 0.1); break;
        case 'coverClose': this.burst(0, 0.05, v * 0.3, o, { type: 'bandpass', f0: 1000, f1: 2000, q: 1.3 }); this.clack(0.045, v, o, 1800); this.thump(0.045, v * 0.6, o, 140); break; // slammed shut
        case 'boxOut': this.clack(0, v * 0.5, o, 2000); this.burst(0.02, 0.12, v * 0.3, o, { color: 'pink', type: 'bandpass', f0: 1000, f1: 600, q: 1.2 }); this.clink(0.03, v * 0.15, o, 2800, 0.08); break;
        case 'boxIn': this.burst(0, 0.06, v * 0.3, o, { color: 'pink', type: 'bandpass', f0: 700, f1: 1300, q: 1.3 }); this.clack(0.06, v * 0.8, o, 1900); this.thump(0.06, v * 0.5, o, 150); break;
        case 'belt': for (let i = 0; i < 7; i++) this.clink(i * 0.028 + Math.random() * 0.01, v * 0.16, o, rand(3200, 4600), 0.05); break; // brass links laid over the tray
        case 'lever': this.clack(0, v * 0.5, o, 2700); this.burst(0.01, 0.05, v * 0.2, o, { type: 'bandpass', f0: 2400, q: 1.5 }); break;
        case 'whoosh': this.whoosh(0, 0.2, v * 0.4, o, 400, 1800, 1); break;
        case 'hum': this.sub(0, 220, 180, 0.35, v * 0.25, o); this.burst(0, 0.3, v * 0.15, o, { type: 'bandpass', f0: 1800, f1: 2600, q: 3, atk: 0.08 }); break; // a wonder weapon waking
        case 'zap': this.burst(0, 0.12, v * 0.35, o, { type: 'highpass', f0: 3000, q: 0.7 }); this.clink(0, v * 0.2, o, 5200, 0.05); break;
        default: this.mech(name, 0, v, o); // magOut, magIn, charge, shell, boltOpen, boltClose, breakOpen, snapShut, pumpBack, pumpFwd
      }
    },
    reload(t, kind = 'pistol') {
      if (!this.ctx) return;
      let out = this.ctx.createGain(); out.gain.value = 0.42; out.connect(this.bus(0, 0.14)); // hands on the gun: close, but well under the shots
      if (this.softGuns()) { const lp = this.filter('lowpass', 4500, 0.5); lp.connect(out); out = lp; } // a little gentler
      if (kind === 'shotgun') { const n = 4; for (let i = 0; i < n; i++) this.mech('shell', 0.15 + (i * (t - 0.55)) / n, 0.6, out); this.mech('pumpBack', t - 0.32, 0.6, out); this.mech('pumpFwd', t - 0.16, 0.6, out); return; }
      if (kind === 'revolver') { this.mech('magOut', 0, 0.5, out); for (let i = 0; i < 6; i++) this.mech('shell', 0.35 + i * ((t - 0.7) / 6), 0.35, out); this.mech('charge', t - 0.12, 0.5, out); return; }
      if (kind === 'dbarrel') { this.mech('breakOpen', 0.05, 0.6, out); this.mech('shell', t * 0.45, 0.5, out); this.mech('shell', t * 0.62, 0.5, out); this.mech('snapShut', t - 0.18, 0.6, out); return; }
      if (kind === 'sniper') { this.mech('boltOpen', 0.05, 0.6, out); for (let i = 0; i < 5; i++) this.mech('shell', 0.4 + i * ((t - 0.9) / 5), 0.4, out); this.mech('boltClose', t - 0.2, 0.6, out); return; }
      this.mech('magOut', 0, 0.6, out); this.mech('magIn', t * 0.5, 0.6, out); this.mech('charge', t * 0.88, 0.55, out);
    },
    dry() { if (!this.ctx) return; const out = this.bus(0, 0.08); this.clack(0, 0.35, out, 2600); this.thump(0, 0.12, out, 220); }, // the hammer falls on nothing
    swap() { if (!this.ctx) return; const out = this.ctx.createGain(); out.gain.value = 0.6; out.connect(this.bus(0, 0.1)); this.whoosh(0, 0.2, 0.16, out, 600, 1800, 1); this.burst(0.02, 0.16, 0.08, out, { color: 'pink', type: 'bandpass', f0: 2200, q: 0.8 }); this.clack(0.13, 0.35, out, 1900); this.thump(0.13, 0.25, out, 180); },
    knife() { if (!this.ctx) return; const out = this.bus(0, 0.1); this.whoosh(0, 0.2, 0.3, out, 900, 4200, 1.4); this.clink(0.1, 0.06, out, 6200, 0.12, [1, 1.53]); },

    // ---------------- blood and gore ----------------
    bubble(f, delay, vol, out) { // one wet bubble popping: a sine that chirps up and dies fast
      const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * rand(1.6, 2.4), t + 0.035);
      ad(g.gain, t, 0.004, vol, 0.045); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.07);
    },
    gush(dur, vol, out, delay = 0, freq = 650) { // pouring liquid: band-passed noise with a fast, uneven flutter
      const c = this.ctx, t = c.currentTime + delay, s = this.src('pink', rand(0.7, 0.9));
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(freq * 1.4, t); f.frequency.exponentialRampToValueAtTime(freq * 0.6, t + dur);
      const flutter = c.createGain(); flutter.gain.value = 0.55;
      const l1 = c.createOscillator(), l2 = c.createOscillator(), lg = c.createGain(); l1.frequency.setValueAtTime(rand(16, 24), t); l1.frequency.linearRampToValueAtTime(rand(7, 11), t + dur); l2.frequency.value = rand(29, 37); lg.gain.value = 0.3; l1.connect(lg); l2.connect(lg); lg.connect(flutter.gain);
      const g = c.createGain(); g.gain.setValueAtTime(EPS, t); ramp(g.gain, t + 0.02, vol); g.gain.setValueAtTime(vol, t + dur * 0.4); ramp(g.gain, t + dur, EPS);
      s.connect(f); f.connect(flutter); flutter.connect(g); g.connect(out); s.start(t, rand(0, 1.5)); s.stop(t + dur + 0.05); l1.start(t); l2.start(t); l1.stop(t + dur + 0.05); l2.stop(t + dur + 0.05);
    },
    fleshHit(v = 0.35, pan = 0) { // a bullet into a body: a dull thwack, a wet squelch and a little spurt
      if (!this.ctx) return; const out = this.bus(pan, 0.15);
      this.burst(0, 0.018, v * 0.6, out, { type: 'bandpass', f0: 1400, q: 2, atk: 0.0006 });
      this.burst(0.004, 0.11, v * 0.85, out, { color: 'pink', type: 'bandpass', f0: 1100, f1: 180, q: 6, atk: 0.001 }); // squelch
      this.thump(0, v * 0.5, out, 100);
      this.gush(0.12, v * 0.22, out, 0.01, 900);
      for (let i = 0; i < 2; i++) this.bubble(rand(380, 700), rand(0.01, 0.08), v * 0.12, out);
    },
    splat(v = 0.4, pan = 0) { // the kill: a thick wet slap, blood gushing and bubbling out, then dripping on the floor
      if (!this.ctx) return; const out = this.bus(pan, 0.28);
      this.burst(0, 0.09, v * 0.85, out, { color: 'pink', type: 'bandpass', f0: 850, f1: 220, q: 3.5, atk: 0.001 });
      this.burst(0, 0.05, v * 0.4, out, { type: 'bandpass', f0: 2600, f1: 1100, q: 1.4, atk: 0.001 });
      this.sub(0, 90, 38, 0.2, v * 0.55, out);
      this.gush(rand(0.45, 0.7), v * 0.4, out, 0.03, rand(520, 760));
      for (let i = 0; i < 7; i++) this.bubble(rand(220, 650), rand(0.04, 0.55), v * rand(0.08, 0.16), out);
      for (let i = 0; i < 5; i++) { const d = rand(0.35, 1.1); this.burst(d, 0.03, v * 0.12, out, { type: 'bandpass', f0: rand(1800, 3200), q: 3, atk: 0.0006 }); this.bubble(rand(900, 1500), d, v * 0.05, out); }
    },
    boneCrack(v = 0.5, pan = 0) { // a quick run of small splintering cracks and the dense crunch under them
      if (!this.ctx) return; const out = this.bus(pan, 0.15);
      let tc = 0; for (let i = 0; i < 6; i++) { tc += rand(0.006, 0.02); this.burst(tc, rand(0.004, 0.01), v * rand(0.4, 0.8), out, { type: 'bandpass', f0: rand(2000, 4600), q: 3, atk: 0.0003 }); }
      this.burst(0.01, 0.16, v * 0.55, out, { color: 'pink', type: 'bandpass', f0: 800, f1: 220, q: 4, atk: 0.001 });
      this.thump(0.01, v * 0.35, out, 140);
    },
    // A realistic headshot kill: the bullet cracks the skull, the bone crunches, the head bursts wet, a mist of blood
    // sprays, the neck pumps a few more times and the gore rains back down. Every one is different.
    headPop(pan = 0, v = 1, spurts = true) {
      if (!this.ctx) return;
      const c = this.ctx, now = c.currentTime, out = this.bus(pan, 0.3);
      this._heads = (this._heads || []).filter((t) => now - t < 0.3); this._heads.push(now);
      const full = this._heads.length <= 3; // a shotgun or a wonder weapon taking out a crowd: skip the long tails
      this.grain(0, 0.014, 0.7 * v, rand(3000, 3800), 2000, 1.2, out, 'bandpass', 0.0008);
      this.grain(0, 0.007, 0.45 * v, 6000, null, 0.7, out, 'highpass', 0.0005);
      const n = 8 + Math.floor(Math.random() * 7); let tc = 0.003;
      for (let i = 0; i < n; i++) { tc += rand(0.002, 0.011); this.grain(tc, rand(0.003, 0.008), v * rand(0.22, 0.5) * (1 - (i / n) * 0.6), rand(1300, 4800), null, rand(2, 5), out, 'bandpass', 0.0005); }
      this.grain(0.005, 0.03, 0.42 * v, rand(550, 850), 300, 2.5, out, 'bandpass', 0.001);
      const t = now + 0.008, s = this.src('pink', rand(0.85, 1.05));
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(rand(2000, 2600), t); bp.frequency.exponentialRampToValueAtTime(rand(300, 420), t + 0.16);
      const am = c.createGain(); am.gain.value = 0.6;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'triangle'; lfo.frequency.value = rand(26, 42); lg.gain.value = 0.42; lfo.connect(lg); lg.connect(am.gain);
      const env = c.createGain(); env.gain.setValueAtTime(EPS, t); ramp(env.gain, t + 0.004, 0.8 * v); ramp(env.gain, t + 0.07, 0.21 * v); ramp(env.gain, t + 0.25, EPS);
      s.connect(bp); bp.connect(am); am.connect(env); env.connect(out); s.start(t, rand(0, 2)); s.stop(t + 0.27); lfo.start(t); lfo.stop(t + 0.27);
      this.grain(0.006, 0.17, 0.5 * v, 700, 200, 0.7, out, 'lowpass', 0.003);
      for (let i = 0; i < 12; i++) { const d = rand(0.004, 0.2), f = rand(350, 1500); this.grain(d, rand(0.015, 0.045), v * rand(0.12, 0.28) * (1 - d * 2.5), f, f * rand(0.5, 0.75), rand(4, 9), out, 'bandpass', 0.003); }
      this.sub(0, rand(85, 100), 42, 0.12, 0.32 * v, out);
      this.burst(0.02, 0.38, 0.2 * v, out, { type: 'bandpass', f0: 6500, f1: 2400, q: 0.9, atk: 0.02 }); // a mist of blood
      this.burst(0.05, 0.25, 0.11 * v, out, { type: 'bandpass', f0: 3800, f1: 1600, q: 1.4, atk: 0.015 });
      if (!full) return;
      if (spurts) { let ts = rand(0.28, 0.36), k = 1; for (let i = 0; i < 5; i++) { this.grain(ts, rand(0.14, 0.2), 0.3 * v * k, rand(1300, 1700), rand(650, 800), 1.8, out, 'bandpass', 0.012); this.gush(rand(0.18, 0.26), 0.22 * v * k, out, ts + 0.01, rand(700, 950)); if (Math.random() < 0.8) this.bubble(rand(260, 520), ts + rand(0.05, 0.15), 0.08 * v * k, out); ts += rand(0.36, 0.46) + i * 0.03; k *= 0.72; } }
      for (let i = 0; i < 16; i++) {
        const d = 0.16 + Math.pow(Math.random(), 1.6) * 1.2, w = v * rand(0.5, 1) * (1.2 - d * 0.6);
        if (Math.random() < 0.4) { this.grain(d, rand(0.03, 0.06), 0.26 * w, rand(500, 900), rand(220, 320), 3, out, 'bandpass', 0.001); this.thump(d, 0.07 * w, out, 140); }
        else { this.grain(d, rand(0.008, 0.02), 0.15 * w, rand(1500, 3200), null, 3, out, 'bandpass', 0.0008); if (Math.random() < 0.6) this.bubble(rand(900, 1700), d + 0.004, 0.045 * w, out); }
      }
    },
    headHit(pan = 0, v = 0.5) { // a headshot that does not kill: a crack, a short crunch, a wet spit of blood and a few drops
      if (!this.ctx) return; const out = this.bus(pan, 0.2);
      this.grain(0, 0.011, 0.6 * v, rand(2900, 3600), 2000, 1.2, out, 'bandpass', 0.0008);
      let tc = 0.003; for (let i = 0; i < 4; i++) { tc += rand(0.003, 0.01); this.grain(tc, rand(0.003, 0.007), v * rand(0.2, 0.4), rand(1500, 4500), null, 3, out, 'bandpass', 0.0005); }
      this.grain(0.006, 0.1, 0.5 * v, rand(1700, 2200), rand(350, 450), 1.3, out, 'bandpass', 0.003);
      for (let i = 0; i < 5; i++) { const d = rand(0.005, 0.1), f = rand(400, 1300); this.grain(d, rand(0.015, 0.035), v * rand(0.1, 0.22), f, f * 0.6, rand(4, 8), out, 'bandpass', 0.003); }
      this.sub(0, rand(90, 110), 50, 0.08, 0.22 * v, out);
      this.burst(0.02, 0.2, 0.12 * v, out, { type: 'bandpass', f0: 6000, f1: 2600, q: 0.9, atk: 0.015 });
      for (let i = 0; i < 3; i++) { const d = rand(0.18, 0.6); this.grain(d, 0.012, 0.06 * v, rand(1500, 3000), null, 3, out, 'bandpass', 0.0008); this.bubble(rand(900, 1600), d, 0.025 * v, out); }
    },
    gibSlap(v = 0.3, pan = 0) { if (!this.ctx) return; const out = this.bus(pan, 0.1); this.burst(0, 0.09, v, out, { color: 'pink', type: 'bandpass', f0: 650, f1: 180, q: 4, atk: 0.001 }); this.thump(0, v * 0.3, out, 120); },
    hitmark() { // a crisp little tick when a bullet lands (softer in the soft gun profile)
      if (!this.ctx) return; const out = this.bus(0, 0), soft = this.softGuns();
      this.burst(0, 0.006, soft ? 0.1 : 0.15, out, { type: 'bandpass', f0: soft ? 2600 : 3400, q: 1.2, atk: 0.0003 });
    },
    hurt(girl) { // you get hit: the blow, and a grunt through the teeth (a girl's outfit: a sharp, high cry of pain)
      if (!this.ctx) return; const out = this.bus(0, 0.08);
      this.thump(0, 0.32, out, 95); this.burst(0, 0.12, 0.32, out, { color: 'pink', type: 'bandpass', f0: 700, f1: 250, q: 1.6, atk: 0.002 });
      if (girl) { const k = Math.random(); this.vox(0.015, k < 0.5 ? 0.26 : 0.36, 0.15, out, { f0: rand(330, 390), f1: rand(240, 280), form: k < 0.5 ? [[850, 1650, 2950], [700, 1300, 2800]] : [[750, 1500, 2900], [520, 1100, 2700], [420, 950, 2600]], breath: 0.55, rough: 0.25, atk: 0.012, bright: 3400 }); return; }
      this.vox(0.02, 0.3, 0.14, out, { f0: rand(105, 125), f1: rand(85, 95), form: [[640, 1190, 2390], [500, 1000, 2300]], breath: 0.6, rough: 0.5, atk: 0.02, bright: 2200 });
    },
    death(girl) { // the body hits the floor, a last breath goes out, the world drops away, the ears ring
      if (!this.ctx) return; const out = this.bus(0, 0.4);
      this.thump(0, 0.9, out, 70); this.burst(0, 0.5, 0.5, out, { color: 'brown', type: 'lowpass', f0: 500, f1: 90, q: 0.6, atk: 0.003 });
      this.vox(0.1, 1.1, 0.11, out, { f0: girl ? 320 : 110, f1: girl ? 190 : 70, form: [[600, 1000, 2400], [400, 800, 2300]], breath: 0.9, rough: 0.6, atk: 0.04, bright: 1800 });
      this.sub(0.3, 50, 32, 3, 0.45, out);
      this.tone(3900, 2.8, 'sine', 0.012, 3700, 0.2, 0);
      this.splat(0.6);
    },

    // ---------------- zombie voices ----------------
    VOWELS: [[[420, 800, 2400], [560, 900, 2500]], [[380, 700, 2300], [620, 1100, 2400]], [[500, 850, 2500], [420, 760, 2400]], [[600, 1000, 2500], [450, 800, 2300], [520, 900, 2400]]], // ohh→uhh, ooh→aah, uhh→ohh, aah→oh→uh
    groan(vol = 0.3, pan = 0, pitch = 1) { // a throat that no longer works: low, wet, creaking
      vol *= this.zVol;
      if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const dur = rand(1.3, 2.6), out = this.bus(pan, 0.4);
      this.vox(0, dur, vol * 1.1, out, { f0: rand(52, 84) * pitch, f1: rand(40, 62) * pitch, form: pick(this.VOWELS), breath: rand(0.35, 0.6), rough: rand(0.5, 0.9), fry: true, atk: rand(0.25, 0.5), drive: 6, bright: 2600, catchAt: Math.random() < 0.4 ? rand(0.3, 0.6) : 0, jitter: 0.08 });
      this.burst(0, 0.45, vol * 0.22, out, { color: 'pink', type: 'bandpass', f0: 1100, f1: 2400, q: 2.5, atk: 0.06 }); // the wet inhale before it
      this.burst(0.1, dur * 0.8, vol * 0.18, out, { color: 'pink', type: 'bandpass', f0: 1900, q: 2.5, atk: 0.2 }); // throat rasp
    },
    whisper(vol = 0.2, pan = 0) { // something breathing words right next to you
      vol *= this.zVol; if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const c = this.ctx, t = c.currentTime, out = this.bus(pan, 0.5), dur = rand(0.9, 1.6);
      const s = this.src('pink', rand(0.9, 1.1));
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5; f1.frequency.setValueAtTime(rand(1100, 1500), t); f1.frequency.linearRampToValueAtTime(rand(2000, 2600), t + dur * 0.5); f1.frequency.linearRampToValueAtTime(rand(900, 1300), t + dur);
      const f2 = c.createBiquadFilter(); f2.type = 'highpass'; f2.frequency.value = 3800;
      const syl = c.createGain(); syl.gain.value = 0.5; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = rand(4, 6.5); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(syl.gain);
      const g = c.createGain(); g.gain.setValueAtTime(EPS, t); ramp(g.gain, t + 0.15, vol * 1.6); ramp(g.gain, t + dur, EPS);
      s.connect(f1); s.connect(f2); f1.connect(syl); f2.connect(syl); syl.connect(g); g.connect(out);
      s.start(t, rand(0, 2)); s.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
    },
    clicks(vol = 0.2, pan = 0) { // bony clicking from a throat that is not working any more
      vol *= this.zVol; if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const out = this.bus(pan, 0.3); let d = 0;
      for (let i = 0, n = 4 + (Math.random() * 6 | 0); i < n; i++) { d += rand(0.04, 0.13); this.burst(d, 0.014, vol * rand(2, 4), out, { type: 'bandpass', f0: rand(1500, 3000), q: 9, atk: 0.0004 }); this.burst(d, 0.02, vol * 1.2, out, { color: 'pink', type: 'bandpass', f0: rand(400, 700), q: 4, atk: 0.0006 }); }
    },
    breathe(vol = 0.2, pan = 0) { // a wet, rattling inhale when one is close
      vol *= this.zVol;
      if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const out = this.bus(pan, 0.15);
      this.burst(0, 0.8, vol * 2, out, { color: 'pink', type: 'bandpass', f0: 800, f1: 2100, q: 3, atk: 0.25 });
      this.burst(0.15, 0.6, vol * 0.5, out, { color: 'brown', type: 'lowpass', f0: 300, q: 1, atk: 0.1 });
      for (let i = 0; i < 5; i++) this.burst(0.1 + i * 0.09, 0.03, vol * 0.4, out, { type: 'bandpass', f0: rand(600, 1200), q: 6, atk: 0.002 }); // rattle
    },
    screech(vol = 0.3, pan = 0) { // the lunge: a torn shriek that climbs and breaks
      vol *= this.zVol;
      if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const out = this.bus(pan, 0.35), d = rand(0.5, 0.7);
      this.vox(0, d, vol * 1.0, out, { f0: rand(330, 420), curve: [[0.3, rand(620, 760)], [1, rand(380, 460)]], form: [[750, 1150, 2700], [850, 1250, 2900], [650, 1050, 2500]], bw: [140, 180, 240], breath: 0.7, rough: 0.6, atk: 0.03, rel: d * 0.5, drive: 14, bright: 4200, vib: [rand(6, 8), 0.04], jitter: 0.12 });
      this.burst(0, d, vol * 0.28, out, { color: 'pink', type: 'bandpass', f0: 2600, q: 1.5, atk: 0.02 });
    },
    shriek(vol = 0.3, pan = 0) { // runners announce themselves: a high, thin howl
      vol *= this.zVol;
      if (!this.ctx || vol < 0.01 || !this.zOn()) return;
      const out = this.bus(pan, 0.4), d = rand(0.7, 0.95);
      this.vox(0, d, vol * 1.1, out, { f0: rand(520, 640), curve: [[0.4, rand(880, 1000)], [1, rand(600, 700)]], form: [[420, 2100, 3000], [750, 1600, 2800]], bw: [120, 200, 260], breath: 0.8, rough: 0.5, atk: 0.06, drive: 10, bright: 5000, vib: [7, 0.05], jitter: 0.1 });
    },
    scream() { // somewhere far off in the dark, someone (something) screams
      if (!this.ctx || !this.zOn()) return;
      const out = this.bus({ x: this.lis.x + rand(-45, 45), y: 2, z: this.lis.z + rand(-45, 45) }, 0.85), d = rand(1.2, 1.7);
      this.vox(0, d, 0.05, out, { f0: rand(700, 900), curve: [[0.25, rand(950, 1100)], [1, rand(380, 480)]], form: [[850, 1250, 2900], [700, 1100, 2700]], bw: [150, 200, 260], breath: 0.6, rough: 0.4, atk: 0.08, rel: d * 0.6, drive: 6, bright: 4500, vib: [6, 0.05] });
    },

    // ---------------- the world ----------------
    bell() { // a church bell tolls somewhere in the city: the strike, the hum and the long shimmer of its partials
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, out = this.bus(0, 0.75), f = 146.8;
      for (const [r, a, d] of [[0.5, 0.45, 7], [1, 1, 5.5], [1.2, 0.55, 4], [1.5, 0.32, 3.2], [2, 0.42, 2.6], [2.52, 0.18, 1.8], [2.98, 0.14, 1.4], [4.07, 0.08, 0.9]]) {
        for (const det of [-1.6, 1.6]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * r; o.detune.value = det + rand(-1.5, 1.5); ad(g.gain, t, 0.003, 0.065 * a, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.1); }
      }
      this.burst(0, 0.05, 0.22, out, { type: 'bandpass', f0: 1800, q: 0.8, atk: 0.0005 }); // the clapper
      this.sub(0, 60, 44, 2.4, 0.3, out);
    },
    waveEnd() { // the wave is over: a slow, low swell of relief
      if (!this.ctx) return; const out = this.bus(0, 0.6);
      this.padNotes([73.4, 110, 146.8, 174.6], 0, 3.4, 0.05, out, 700); this.sub(0, 55, 50, 2.5, 0.18, out, { atk: 0.6 });
    },
    pickup() { if (!this.ctx) return; const out = this.ctx.createGain(); out.gain.value = 0.55; out.connect(this.bus(0, 0.08)); this.burst(0, 0.12, 0.14, out, { color: 'pink', type: 'bandpass', f0: 1600, q: 0.9, atk: 0.01 }); this.clink(0.07, 0.3, out, 1800, 0.08); this.thump(0.07, 0.25, out, 170); }, // taking a gun: cloth and metal
    ammo() { if (!this.ctx) return; const out = this.bus(0, 0.08); this.thump(0, 0.25, out, 200); for (let i = 0; i < 6; i++) this.clink(0.02 + i * rand(0.018, 0.035), rand(0.08, 0.16), out, rand(2800, 4200), 0.05); }, // a box of rounds rattling
    power() { // a power-up: air rushing in, a deep hit, a shimmer
      if (!this.ctx) return; const out = this.bus(0, 0.45);
      this.burst(0, 0.55, 0.22, out, { color: 'pink', type: 'bandpass', f0: 300, f1: 3200, q: 1, atk: 0.45 });
      this.sub(0.48, 90, 40, 0.9, 0.55, out, { drive: 4 }); this.burst(0.48, 0.12, 0.3, out, { type: 'highpass', f0: 2500, q: 0.5, atk: 0.001 });
      this.burst(0.5, 1.4, 0.06, out, { type: 'bandpass', f0: 7000, f1: 4000, q: 1.2, atk: 0.05 });
    },
    heartbeat(v = 0.4, t0 = 0) { // lub-dub, felt more than heard
      if (!this.ctx) return; const out = this.bus(0, 0);
      v *= 0.6; this.sub(t0, 62, 44, 0.16, v, out); this.burst(t0, 0.08, v * 0.4, out, { color: 'brown', type: 'lowpass', f0: 180, q: 0.8, atk: 0.003 });
      this.sub(t0 + 0.19, 56, 40, 0.18, v * 0.72, out); this.burst(t0 + 0.19, 0.08, v * 0.3, out, { color: 'brown', type: 'lowpass', f0: 160, q: 0.8, atk: 0.003 });
    },
    teamDown() { // a teammate went down: a heavy thud and a dark swell
      if (!this.ctx) return; const out = this.bus(0, 0.45);
      this.thump(0, 0.5, out, 80); this.padNotes([98, 103.8, 146.8], 0.05, 1.3, 0.06, out, 900);
      this.burst(0.05, 0.6, 0.06, out, { color: 'pink', type: 'bandpass', f0: 600, f1: 300, q: 1.2, atk: 0.1 });
    },
    // footsteps: what you walk on changes how they sound (the game sets SS.Audio.surface, or passes it)
    step(v = 0.08, surf) {
      if (!this.ctx) return; surf = surf || this.surface || 'stone'; const out = this.bus(0, 0.06), r = rand(0.9, 1.1);
      switch (surf) {
        case 'wood': this.burst(0, 0.05, v * 1.1, out, { color: 'pink', type: 'bandpass', f0: 380 * r, q: 2.5, atk: 0.002 }); this.thump(0, v * 0.9, out, 120 * r); if (Math.random() < 0.1) this.creak(0.04, v * 0.5, out); break;
        case 'tile': this.burst(0, 0.012, v * 0.6, out, { type: 'bandpass', f0: 3200 * r, q: 1.2, atk: 0.0005 }); this.thump(0, v * 0.8, out, 140 * r); this.burst(0.05, 0.01, v * 0.25, out, { type: 'bandpass', f0: 3600 * r, q: 1.4, atk: 0.0005 }); break;
        case 'metal': this.clink(0, v * 0.5, out, rand(700, 1100), 0.12, [1, 2.7, 4.1]); this.thump(0, v * 0.7, out, 130); break;
        case 'wet': this.burst(0, 0.12, v * 0.8, out, { color: 'pink', type: 'bandpass', f0: 1600, f1: 600, q: 1.5, atk: 0.004 }); for (let i = 0; i < 2; i++) this.bubble(rand(500, 900), rand(0.02, 0.08), v * 0.3, out); this.thump(0, v * 0.5, out, 110); break;
        case 'snow': { // packed snow: a soft, squeaky crunch under the boot
          this.burst(0, 0.1, v * 0.75, out, { color: 'pink', type: 'bandpass', f0: 950 * r, f1: 480 * r, q: 0.9, atk: 0.014 });
          for (let i = 0; i < 7; i++) this.burst(0.012 + i * rand(0.008, 0.014), rand(0.004, 0.008), v * rand(0.1, 0.22), out, { type: 'bandpass', f0: rand(1800, 3800), q: 1.6, atk: 0.0006 });
          this.thump(0, v * 0.4, out, 85 * r); break;
        }
        case 'dirt': case 'gravel': { const n = surf === 'gravel' ? 9 : 5; for (let i = 0; i < n; i++) this.burst(i * rand(0.004, 0.009), rand(0.004, 0.01), v * rand(0.25, 0.5), out, { type: 'bandpass', f0: rand(1500, 4500), q: 2, atk: 0.0004 }); this.thump(0, v * 0.8, out, 100 * r); break; }
        default: // stone, concrete, asphalt: the heel, then the toe, with a little grit
          this.thump(0, v * 0.9, out, 115 * r); this.burst(0, 0.025, v * 0.5, out, { type: 'bandpass', f0: 2200 * r, q: 1, atk: 0.001 });
          this.burst(0.045, 0.02, v * 0.3, out, { type: 'bandpass', f0: 2800 * r, q: 1.2, atk: 0.001 }); this.thump(0.045, v * 0.4, out, 140 * r);
      }
    },
    jump(surf) { // pushing off: the scuff of the take-off, a short breath out, the gear shifting
      if (!this.ctx) return; const out = this.bus(0, 0.05);
      this.step(0.07, surf);
      this.burst(0.015, 0.15, 0.03, out, { color: 'pink', type: 'bandpass', f0: 1300, f1: 650, q: 0.8, atk: 0.02 });
      this.whoosh(0.02, 0.2, 0.018, out, 500, 1500, 1);
    },
    slide(surf) { // dropping into a slide: the knee and hip hit, then cloth and grit scraping along the ground, fading as you slow
      if (!this.ctx) return; surf = surf || this.surface || 'stone'; const out = this.bus(0, 0.07);
      const soft = surf === 'snow' || surf === 'dirt' || surf === 'gravel' || surf === 'wet' || surf === 'wood';
      this.thump(0, 0.12, out, 90); this.step(0.06, surf);
      this.burst(0.02, 0.8, soft ? 0.05 : 0.04, out, { color: 'pink', type: 'bandpass', f0: soft ? 1300 : 2300, f1: soft ? 500 : 800, q: 0.7, atk: 0.04 });
      this.burst(0.03, 0.6, soft ? 0.016 : 0.024, out, { type: 'highpass', f0: soft ? 2600 : 4000, q: 0.5, atk: 0.03 }); // the grit
      if (surf === 'gravel' || surf === 'dirt' || surf === 'snow') for (let i = 0; i < 12; i++) this.burst(0.04 + i * rand(0.03, 0.06), rand(0.004, 0.01), 0.022 * (1 - i / 14), out, { type: 'bandpass', f0: rand(1600, 4200), q: 2, atk: 0.0005 });
      if (surf === 'wet') for (let i = 0; i < 3; i++) this.bubble(rand(500, 900), 0.06 + i * 0.12, 0.03, out);
      this.whoosh(0, 0.35, 0.02, out, 300, 1300, 1);
    },
    land(v = 0.5, surf) { // touching down: both feet at once, the knees giving, the gear settling a beat later
      if (!this.ctx) return; const out = this.bus(0, 0.08);
      this.step(0.09 + v * 0.13, surf); this.thump(0, 0.06 + v * 0.16, out, 85);
      this.burst(0.03, 0.12, 0.012 + v * 0.025, out, { color: 'pink', type: 'bandpass', f0: 900, f1: 500, q: 0.9, atk: 0.01 });
      if (v > 0.4) this.clink(0.05, 0.015 * v, out, rand(2200, 3000), 0.05, [1, 2.4]);
    },
    creak(t0, vol, out) { // old wood (or a hinge) under strain: a stick-slip run of tiny clicks through a resonance
      const n = 14 + (Math.random() * 10 | 0), f = rand(700, 1300); let d = t0;
      for (let i = 0; i < n; i++) { d += rand(0.008, 0.02) * (1 - i / n * 0.5); this.burst(d, 0.012, vol * rand(0.3, 0.6) * Math.sin(Math.PI * (i + 1) / (n + 1)), out, { type: 'bandpass', f0: f * rand(0.9, 1.15), q: 8, atk: 0.0006 }); }
    },

    // ---------------- menu ----------------
    // The whole menu is one machine: resting on something is a light tick, pressing it a latch that goes in and catches (two small steel
    // knocks, thirty milliseconds apart, on something heavy). One press is one sound, however many parts of the page answer it.
    ui(key, gap, f) { if (!this.ctx) return; const t = this.ctx.currentTime; if (t - (this._ui || (this._ui = {}))[key] < gap) return; this._ui[key] = t; f.call(this, rand(0.96, 1.04)); },
    uiHover() { this.ui('h', 0.035, function (k) { const out = this.bus(0, 0.03); this.burst(0, 0.003, 0.05, out, { type: 'bandpass', f0: 3600 * k, q: 2.4, atk: 0.0003 }); this.sub(0, 520 * k, 300 * k, 0.014, 0.022, out); }); },
    uiClick() {
      this.ui('c', 0.07, function (k) {
        const out = this.bus(0, 0.09), low = this.bus(0, 0.02);
        this.burst(0, 0.004, 0.2, out, { type: 'bandpass', f0: 2900 * k, q: 1.1, atk: 0.0002 }); this.burst(0.0008, 0.016, 0.11, out, { color: 'pink', type: 'bandpass', f0: 1250 * k, q: 1.8, atk: 0.0006 }); this.sub(0, 210 * k, 92, 0.05, 0.3, low, { drop: 0.022 });
        const d = 0.031 * k; this.burst(d, 0.005, 0.15, out, { type: 'bandpass', f0: 1900 * k, q: 1.4, atk: 0.0002 }); this.clink(d, 0.034, out, 2350 * k, 0.035, [1, 1.83, 3.12]); this.sub(d, 150 * k, 58, 0.085, 0.3, low, { drop: 0.035 });
      });
    },
    uiBack() { this.ui('c', 0.07, function (k) { const out = this.bus(0, 0.08); this.burst(0, 0.005, 0.13, out, { type: 'bandpass', f0: 1500 * k, q: 1.3, atk: 0.0003 }); this.sub(0, 170 * k, 60, 0.08, 0.3, out, { drop: 0.03 }); this.burst(0.004, 0.09, 0.03, out, { color: 'pink', type: 'bandpass', f0: 1300, f1: 420, q: 0.9, atk: 0.01 }); }); }, // the latch lets go
    uiPick() { this.ui('c', 0.05, function (k) { const out = this.bus(0, 0.07); this.burst(0, 0.02, 0.07, out, { color: 'pink', type: 'bandpass', f0: 2600 * k, f1: 1400, q: 0.9, atk: 0.002 }); this.burst(0.022, 0.004, 0.17, out, { type: 'bandpass', f0: 2300 * k, q: 1.2, atk: 0.0002 }); this.sub(0.022, 180 * k, 74, 0.055, 0.26, out, { drop: 0.024 }); }); }, // the next slide drops into the projector
    uiCard() { this.ui('c', 0.05, function (k) { const out = this.bus(0, 0.1); this.burst(0, 0.075, 0.09, out, { color: 'pink', type: 'bandpass', f0: 1500 * k, f1: 5200 * k, q: 0.8, atk: 0.03 }); this.burst(0.08, 0.006, 0.12, out, { type: 'bandpass', f0: 1700 * k, q: 1, atk: 0.0004 }); this.sub(0.08, 130 * k, 66, 0.07, 0.24, out, { drop: 0.03 }); }); }, // a card turned over and laid down
    uiGo() { // there is no way back from this one: the latch, a door the size of a house behind it, and the iron ringing after
      this.ui('g', 0.3, function (k) {
        const out = this.bus(0, 0.45), dry = this.bus(0, 0.05); this.burst(0, 0.005, 0.24, dry, { type: 'bandpass', f0: 2500 * k, q: 1.1, atk: 0.0002 }); this.sub(0, 200, 80, 0.06, 0.34, dry, { drop: 0.025 });
        this.sub(0.045, 92, 34, 0.75, 0.62, out, { drop: 0.3 }); this.burst(0.045, 0.3, 0.2, out, { color: 'brown', type: 'lowpass', f0: 420, f1: 90, q: 0.7, atk: 0.003 }); this.clink(0.045, 0.07, out, 186 * k, 1.3, [1, 2.76, 5.4, 8.9]); this.whoosh(0.05, 0.5, 0.05, out, 1600, 260, 0.9);
      });
    },
    uiOpen() { // switching menu sections: a deep whoosh opening up
      if (!this.ctx) return; const out = this.bus(0, 0.3);
      this.whoosh(0, 0.38, 0.12, out, 260, 2600, 1.1); this.sub(0.02, 80, 45, 0.42, 0.25, out, { atk: 0.04 });
      this.burst(0.18, 0.5, 0.025, out, { type: 'bandpass', f0: 5200, f1: 3000, q: 1.2, atk: 0.05 });
    },
    click() { this.uiClick(); },
    deny() { if (!this.ctx) return; const out = this.bus(0, 0.1); this.thump(0, 0.3, out, 110); this.thump(0.11, 0.24, out, 92); this.burst(0, 0.15, 0.05, out, { color: 'pink', type: 'lowpass', f0: 500, q: 0.8, atk: 0.005 }); }, // a muted "nuh-uh"
    coin() { if (!this.ctx) return; const out = this.bus(0, 0.15); for (let i = 0; i < 3; i++) this.clink(i * rand(0.04, 0.07), 0.26, out, rand(3800, 5200), 0.3, [1, 1.47, 2.09, 2.76]); }, // coins ringing against each other
    tink() { if (!this.ctx) return; const out = this.bus(0, 0.1); this.clink(0, 0.15, out, rand(4200, 5600), 0.14, [1, 2.68, 5.1]); if (Math.random() < 0.6) this.clink(rand(0.08, 0.13), 0.07, out, rand(4200, 5600), 0.08, [1, 2.68]); }, // a brass casing bouncing on the floor

    // ---------------- bosses ----------------
    bossRoar(v = 1, pan = 0) {
      if (!this.ctx || !this.zOn()) return; v *= 0.75; const out = this.bus(pan, 0.5), d = rand(1.4, 1.9);
      this.vox(0, d, 0.5 * v, out, { f0: rand(48, 62), f1: rand(36, 44), form: [[420, 780, 2300], [600, 1000, 2400], [450, 800, 2300]], bw: [120, 160, 220], breath: 0.6, rough: 1, fry: true, atk: 0.08, drive: 22, bright: 2200 });
      this.vox(0.05, d * 0.9, 0.3 * v, out, { f0: rand(90, 110), f1: 70, form: [[700, 1100, 2600]], breath: 0.9, rough: 0.8, atk: 0.1, drive: 30, bright: 3000 }); // a second throat over it
      this.sub(0, 70, 34, d, 0.5 * v, out, { drop: d }); this.burst(0, d, 0.25 * v, out, { color: 'brown', type: 'lowpass', f0: 400, f1: 120, q: 0.7, atk: 0.1 });
    },
    charge(v = 1, pan = 0) { // a boss charging: the floor shaking under it and a roar building
      if (!this.ctx) return; const out = this.bus(pan, 0.3);
      for (let i = 0; i < 4; i++) this.thump(i * 0.18, 0.45 * v, out, 70);
      this.burst(0, 0.9, 0.3 * v, out, { color: 'brown', type: 'lowpass', f0: 300, f1: 900, q: 0.7, atk: 0.2 });
      if (this.zOn()) this.vox(0.1, 0.8, 0.22 * v, out, { f0: 80, f1: 120, form: [[600, 1000, 2400]], breath: 0.8, rough: 0.9, atk: 0.2, drive: 20, bright: 2400 });
    },
    slam(v = 1, pan = 0) { // something enormous hits the ground
      if (!this.ctx) return; const out = this.bus(pan, 0.4);
      this.sub(0, 80, 30, 0.6, 0.75 * v, out, { drive: 5 }); this.burst(0, 0.5, 0.6 * v, out, { color: 'brown', type: 'lowpass', f0: 600, f1: 120, q: 0.6, atk: 0.001 });
      this.burst(0, 0.02, 0.4 * v, out, { type: 'highpass', f0: 1500, q: 0.5, atk: 0.0003 });
      for (let i = 0; i < 10; i++) this.burst(rand(0.05, 0.6), rand(0.008, 0.02), v * rand(0.05, 0.12), out, { type: 'bandpass', f0: rand(1200, 3500), q: 2, atk: 0.0005 }); // debris
    },
    bossScream(v = 1, pan = 0) {
      if (!this.ctx) return;
      v *= 0.75; const out = this.bus(pan, 0.6);
      if (this.zOn()) { // the scream itself (Zombie sounds setting); the ringing in your ears always stays
        for (const f0 of [rand(380, 460), rand(560, 640), rand(820, 900)]) this.vox(rand(0, 0.06), 1.6, 0.16 * v, out, { f0, curve: [[0.3, f0 * 1.45], [1, f0 * 0.9]], form: [[800, 1200, 2800], [900, 1300, 3000]], bw: [160, 200, 280], breath: 0.7, rough: 0.7, atk: 0.06, rel: 0.9, drive: 18, bright: 4500, vib: [7, 0.05] });
        this.burst(0, 1.5, 0.3 * v, out, { color: 'pink', type: 'bandpass', f0: 2600, q: 1.5, atk: 0.1 });
      }
      this.tone(3800, 1.4, 'sine', 0.03 * v, 3500, 0.1, 0); // tinnitus ring
    },
    explode(v = 1, pan = 0) { // a crack, a heavy dark blast, the low end rolling away, debris raining down
      if (!this.ctx) return; const out = this.bus(pan, 0.6), hot = this.drive(8, out, 0.8);
      this.burst(0, 0.008, 0.9 * v, out, { type: 'highpass', f0: 1800, q: 0.5, atk: 0.0002 });
      this.burst(0, 1.4, 1.0 * v, hot, { color: 'pink', type: 'lowpass', f0: 4000, f1: 120, sweep: 0.5, q: 0.6, atk: 0.001, mid: [0.15, 0.35] });
      this.sub(0, 70, 28, 1.3, 0.9 * v, hot, { drop: 0.5 });
      this.burst(0.05, 2.2, 0.35 * v, out, { color: 'brown', type: 'lowpass', f0: 500, f1: 80, q: 0.5, atk: 0.05 });
      for (let i = 0; i < 18; i++) this.burst(rand(0.1, 1.4), rand(0.006, 0.02), v * rand(0.05, 0.14), out, { type: 'bandpass', f0: rand(1200, 4500), q: 2, atk: 0.0005 });
      this.splat(0.7 * v, out); this.boneCrack(0.5 * v, out);
    },
    loadingSting(dur = 5) { // the loading screen: a dark drone rising, a heartbeat that speeds up, whispers, then the world rushing in
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, out = this.bus(0, 0.6);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.setValueAtTime(120, t); lp.frequency.exponentialRampToValueAtTime(800, t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(EPS, t); ramp(g.gain, t + 1.2, 0.06); g.gain.setValueAtTime(0.06, t + dur - 0.4); ramp(g.gain, t + dur + 0.3, EPS);
      lp.connect(g); g.connect(out);
      for (const [f, det] of [[41.2, 0], [41.2, 12], [58.3, -8], [61.7, 5]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.06, t + dur); o.detune.value = det; const og = c.createGain(); og.gain.value = 0.5; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.4); }
      this.burst(0, dur, 0.05, out, { color: 'brown', type: 'lowpass', f0: 160, f1: 400, q: 0.8, atk: 1 });
      for (let beat = 0.25, gap = 0.95; beat < dur - 0.3; beat += gap, gap = Math.max(0.42, gap * 0.86)) this.heartbeat(0.3, beat);
      for (let i = 0; i < 3; i++) setTimeout(() => this.whisper(0.6, { x: this.lis.x + rand(-3, 3), y: 1.6, z: this.lis.z + rand(-3, 3) }), rand(600, dur * 1000 - 800));
      this.burst(dur - 1.6, 1.6, 0.12, out, { color: 'pink', type: 'bandpass', f0: 400, f1: 4000, q: 0.8, atk: 1.4 }); // the rush into the world
    },
    stinger() { // the title hit: a deep boom, a metal scrape and a dark, dissonant swell
      if (!this.ctx) return; const out = this.bus(0, 0.7), hot = this.drive(5, out, 0.8);
      this.burst(0, 0.006, 0.6, out, { type: 'highpass', f0: 1500, q: 0.5, atk: 0.0002 });
      this.sub(0, 60, 28, 2.6, 0.85, hot, { drop: 1.2 }); this.burst(0, 1.8, 0.5, hot, { color: 'pink', type: 'lowpass', f0: 600, f1: 70, q: 0.7, atk: 0.001 });
      this.burst(0.05, 1.3, 0.12, out, { type: 'bandpass', f0: 2600, f1: 700, q: 7, atk: 0.1 }); // metal scraping
      this.padNotes([110, 116.5, 164.8, 233], 0.04, 3, 0.07, out, 1400);
      this.tone(1760, 2.4, 'sine', 0.014, 1690, 0.1, out);
    },
    // ---- mystery box ----
    tine(f, t, v, out, dur = 0.9) { // one plucked music-box tine: a tiny click, the fundamental and bright partials, slightly out of tune
      const c = this.ctx, d = rand(-14, 14);
      this.burst(Math.max(0, t - c.currentTime), 0.003, v * 0.4, out, { type: 'highpass', f0: 5000, q: 0.6, atk: 0.0002 });
      for (const [mul, a] of [[1, 1], [2, 0.3], [3.02, 0.12], [5.4, 0.05]]) {
        const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * mul; o.detune.value = d;
        ad(g.gain, t, 0.004, v * a, dur / mul ** 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
      }
    },
    boxOpen(pan = 0) { // a creaking hinge, a heavy latch, a cold shimmer
      if (!this.ctx) return; const out = this.bus(pan, 0.4);
      this.creak(0, 0.14, out); this.clink(0, 0.2, out, 1400, 0.08); this.thump(0, 0.2, out, 110);
      this.burst(0.15, 1.2, 0.05, out, { type: 'bandpass', f0: 6000, f1: 9000, q: 1, atk: 0.3 });
      [880, 1320, 1760].forEach((f, i) => this.tine(f, this.ctx.currentTime + 0.2 + i * 0.07, 0.022, out, 1.2));
    },
    musicBox(pan = 0) { // an original, slightly warped lullaby in A minor that slows down at the end
      if (!this.ctx) return; const c = this.ctx, out = this.bus(pan, 0.55), t0 = c.currentTime + 0.05;
      const N = { A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784, A5: 880, B5: 987.8, C6: 1046.5, E6: 1318.5, Gs5: 830.6 };
      const tune = ['E5', 'A5', 'C6', 'B5', 'A5', 'E5', 'F5', 'E5', 'D5', 'C5', 'E5', 'A4', 'B4', 'C5', 'Gs5', 'A5'];
      let t = t0;
      tune.forEach((n, i) => { this.tine(N[n], t, 0.11, out); if (i % 4 === 0) this.tine(N[n] / 2, t, 0.05, out, 1.4); t += 0.2 + Math.max(0, i - 11) * 0.05; });
      for (let k = t0; k < t; k += 0.1) this.burst(k - c.currentTime, 0.006, 0.012, out, { type: 'bandpass', f0: 3000, q: 4, atk: 0.0004 }); // the comb's mechanism ticking under it
      this.padNotes([55], 0, t - t0 + 0.6, 0.04, out, 300);
    },
    boxTick(pan = 0) { if (!this.ctx) return; this.burst(0, 0.012, 0.05, this.bus(pan, 0.1), { type: 'bandpass', f0: 3600, q: 5, atk: 0.0004 }); },
    boxReveal(pan = 0) { // the weapon lands: a bright, ringing chord and a rush of air
      if (!this.ctx) return; const out = this.bus(pan, 0.5), t = this.ctx.currentTime;
      [880, 1108.7, 1318.5, 1760].forEach((f, i) => this.tine(f, t + i * 0.03, 0.08, out, 1.6));
      this.whoosh(0, 0.6, 0.16, out, 1800, 5000, 0.8); this.sub(0, 110, 55, 0.5, 0.3, out);
    },
    dollLaugh(pan = 0) { // a child's giggle from something that is not a child
      if (!this.ctx) return; const out = this.bus(pan, 0.7);
      for (let i = 0; i < 6; i++) this.vox(0.05 + i * 0.15, 0.12, 0.18, out, { f0: 560 - i * 30, f1: 440 - i * 30, form: [[400, 2200, 2900], [600, 1700, 2700]], bw: [110, 180, 240], breath: 0.6, rough: 0.2, atk: 0.012, rel: 0.08, bright: 4500, drive: 3 });
      this.vox(1.0, 1.4, 0.05, out, { f0: 98, f1: 92, form: [[500, 900, 2400]], breath: 0.4, atk: 0.3 }); // and a low hum after
    },
    boxGone(pan = 0) { if (!this.ctx) return; const out = this.bus(pan, 0.7); this.whoosh(0, 1.4, 0.3, out, 300, 2400, 0.7); this.sub(0.2, 55, 28, 2, 0.5, out); this.burst(0.3, 2.2, 0.25, out, { color: 'brown', type: 'lowpass', f0: 200, q: 0.7, atk: 0.2 }); },
    boxAppear(pan = 0) { if (!this.ctx) return; const out = this.bus(pan, 0.6); this.burst(0, 0.08, 0.4, out, { type: 'highpass', f0: 2500, q: 0.5, atk: 0.001 }); this.burst(0.05, 1.6, 0.35, out, { color: 'brown', type: 'lowpass', f0: 260, q: 0.7, atk: 0.02 }); this.sub(0, 48, 30, 1.4, 0.5, out); },
    // ---- abilities and the new bosses ----
    pulse() { // Shockwave: a deep blast, a crackling rush of air
      if (!this.ctx) return; const out = this.bus(0, 0.5), hot = this.drive(6, out, 0.8);
      this.sub(0, 85, 28, 0.7, 0.8, hot, { drop: 0.3 }); this.burst(0, 0.8, 0.55, hot, { color: 'pink', type: 'lowpass', f0: 2500, f1: 120, q: 0.7, atk: 0.001, mid: [0.1, 0.35] });
      this.whoosh(0, 0.5, 0.25, out, 900, 5200, 0.8);
      for (let i = 0; i < 6; i++) this.burst(0.03 + i * 0.05, 0.02, 0.12, out, { type: 'bandpass', f0: rand(3000, 6000), q: 6, atk: 0.0005 });
    },
    vanish(v = 1, pan = 0) { if (!this.ctx) return; v *= 0.8; const out = this.bus(pan, 0.8); this.whoosh(0, 0.9, 0.3 * v, out, 1800, 300, 2); this.burst(0, 0.8, 0.08 * v, out, { type: 'bandpass', f0: 6000, f1: 2000, q: 1.5, atk: 0.02 }); },
    appear(v = 1, pan = 0) { // the bride is suddenly right there
      if (!this.ctx) return; v *= 0.8; const out = this.bus(pan, 0.6);
      if (this.zOn()) this.vox(0, 0.9, 0.22 * v, out, { f0: 880, curve: [[0.25, 1200], [1, 620]], form: [[850, 1250, 2900], [700, 1100, 2700]], bw: [160, 200, 280], breath: 0.8, rough: 0.5, atk: 0.02, rel: 0.6, drive: 16, bright: 5000, vib: [8, 0.05] });
      this.sub(0, 46, 30, 1.2, 0.55 * v, out); this.burst(0, 0.4, 0.2 * v, out, { type: 'highpass', f0: 4200, q: 0.5, atk: 0.005 });
    },
    // the background: a dark room tone and two low drones beating slowly
    startAmbient(kind) {
      if (!this.ctx || this.amb) return;
      const c = this.ctx, t = c.currentTime, level = kind === 'lobby' ? 0.12 : 0.16;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * this.ambVol, t + 2.5); g.connect(this.master);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 0.5; f.connect(g);
      const nodes = [];
      for (const [fr, type, a] of [[41.2, 'triangle', 0.5], [43.65, 'sine', 0.6], [61.9, 'sine', 0.22]]) { const o = c.createOscillator(); o.type = type; o.frequency.value = fr; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(f); nodes.push(o); }
      const n = this.src('brown'); n.loop = true; const nf = c.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 220; nf.Q.value = 0.6; const ng = c.createGain(); ng.gain.value = 0.9; n.connect(nf); nf.connect(ng); ng.connect(g); nodes.push(n);
      const air = this.src('pink'); air.loop = true; const af = c.createBiquadFilter(); af.type = 'bandpass'; af.frequency.value = 500; af.Q.value = 0.5; const ag = c.createGain(); ag.gain.value = 0.12; air.connect(af); af.connect(ag); ag.connect(g); nodes.push(air);
      const lfo = c.createOscillator(); lfo.frequency.value = 0.05; const lg = c.createGain(); lg.gain.value = 90; lfo.connect(lg); lg.connect(f.frequency); nodes.push(lfo);
      nodes.forEach((x) => x.start());
      this.amb = { g, nodes, level };
    },
    stopAmbient() {
      if (!this.amb) return;
      const a = this.amb, t = this.ctx.currentTime; this.amb = null;
      a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(a.g.gain.value, t); a.g.gain.linearRampToValueAtTime(0, t + 0.8);
      a.nodes.forEach((n) => n.stop(t + 0.9));
    },
  };

  // ======================= Baked sounds (no more stutter) =======================
  // The sounds that fire many times a second (bullets landing, kills, gunfire, casings, zombie voices) used to build
  // 20–80 audio nodes each, live, every time: an SMG or a shotgun into a crowd overloaded the audio thread and the sound
  // stuttered. Now each of them is rendered a few times in the background (off the main thread) into a small sample
  // and played back as one buffer: 3–4 nodes per sound, with a different take and a little pitch change every time.
  // Until a sound is ready it is still made live, so nothing is ever missing. Too many copies at once are skipped
  // (in a crowd nobody hears the 7th wet hit) and repeats closer than a few milliseconds merge.
  const A = SS.Audio;
  Object.assign(A, {
    baked: {}, _voice: {}, _act: {}, _last: {}, _queue: [], _bakeT: 0, _baking: false,
    // can one more copy of this sound play now?
    allow(key, max, gap) {
      if (!this.ctx) return false;
      const now = this.ctx.currentTime;
      if ((this._act[key] || 0) >= max) return false;
      if (gap && now - (this._last[key] || -1) < gap) return false;
      this._last[key] = now; return true;
    },
    yield(key) { // no room for another one: the oldest, which is nearly over anyway, fades out for it. The new sound is the one you are listening for
      const L = this._voice[key], v = L && L.shift(); if (!v) return false; const t = this.ctx.currentTime; v.on = false; this._act[key]--; v.g.gain.setTargetAtTime(0, t, 0.018); try { v.s.stop(t + 0.11); } catch (e) { /* it has just ended */ } return true;
    },
    playBaked(key, vol, pan, rate = 1) {
      const set = this.baked[key]; if (!set || set.length < set.n) return false;
      let i = Math.floor(Math.random() * set.length); if (set.length > 1 && i === set.prev) i = (i + 1) % set.length; set.prev = i;
      const s = this.ctx.createBufferSource(); s.buffer = set[i]; s.playbackRate.value = rate * rand(0.965, 1.035);
      const g = this.bus(pan, set.wet); g.gain.value = vol; s.connect(g);
      const v = { s, g, on: true }, L = this._voice[key] || (this._voice[key] = []); L.push(v); this._act[key] = (this._act[key] || 0) + 1; s.onended = () => { if (v.on) { v.on = false; this._act[key]--; const i = L.indexOf(v); if (i >= 0) L.splice(i, 1); } g.disconnect(); };
      s.start(); return true;
    },
    // render `n` takes of a sound into buffers: the sound's own code runs on an offline context, dry (the room is added live)
    bake(key, n, sec, sr, make) {
      if (this.baked[key] || !this.ctx || !window.OfflineAudioContext) return;
      const set = this.baked[key] = []; set.n = n; set.wet = 0;
      for (let i = 0; i < n; i++) this._queue.push({ key, sec, sr, make, set });
      this.pump();
    },
    pump() { // one take at a time, spread out, so building the graphs never causes a hitch either
      if (this._bakeT || !this._queue.length) return;
      this._bakeT = setTimeout(() => {
        this._bakeT = 0; const job = this._queue.shift(); if (!job) return;
        try { this.renderJob(job); } catch (e) { job.set.n = 0; }
        this.pump();
      }, 30);
    },
    renderJob(job) {
      const off = new OfflineAudioContext(1, Math.ceil(job.sec * job.sr), job.sr);
      const keep = { ctx: this.ctx, master: this.master, verbIn: this.verbIn, _heads: this._heads, zVol: this.zVol };
      this.ctx = off; this.master = off.createGain(); this.master.connect(off.destination); this.verbIn = null; this._heads = []; this._baking = true; this._bakeWet = 0;
      try { job.make.call(this); } finally { job.set.wet = Math.max(job.set.wet, this._bakeWet); Object.assign(this, keep); this._baking = false; this._forceSoft = undefined; }
      off.startRendering().then((buf) => { // trim the silent end so the samples stay small
        const d = buf.getChannelData(0); let end = d.length - 1; while (end > 0 && Math.abs(d[end]) < 0.0002) end--;
        const len = Math.min(d.length, end + 64), out = new AudioBuffer({ length: Math.max(64, len), sampleRate: buf.sampleRate, numberOfChannels: 1 });
        out.copyToChannel(d.subarray(0, len), 0); job.set.push(out);
      }).catch(() => { job.set.n = 0; });
    },
  });
  // while baking: no live checks, no room send (it is added at playback), remember how wet the sound wanted to be
  const bus0 = A.bus;
  A.bus = function (pan, wet = 0) {
    if (this._baking) { this._bakeWet = Math.max(this._bakeWet, wet); const g = this.ctx.createGain(); g.connect(this.master); return g; }
    return bus0.call(this, pan, wet);
  };
  const zOn0 = A.zOn, soft0 = A.softGuns;
  A.zOn = function () { return this._baking || zOn0.call(this); };
  A.softGuns = function () { return this._forceSoft !== undefined ? this._forceSoft : soft0.call(this); };
  // 3D panning: equal-power instead of HRTF (HRTF is a convolution per sound, far too heavy for dozens at once)
  const out0 = A.out;
  A.out = function (pan) {
    const p = out0.call(this, pan);
    if (p && p.panningModel === 'HRTF') p.panningModel = 'equalpower';
    return p;
  };

  // wrap(name, cfg): cfg.key(args) → which sample set, cfg.vol(args) → loudness relative to the baked take,
  // cfg.pan(args), cfg.rate(args), cfg.make → renders one take, cfg.n / sec / sr / max / gap
  const SR_LO = 32000; // voices and gore have nothing up there that 16 kHz cannot hold; half the memory
  const WR = {};
  function wrap(name, cfg) {
    const live = A['_' + name] = A[name]; WR[name] = cfg;
    A[name] = function (...args) {
      if (!this.ctx || this._baking || (cfg.skip && cfg.skip.apply(this, args))) return live.apply(this, args);
      const key = cfg.key ? cfg.key.apply(this, args) : name, vol = cfg.vol.apply(this, args);
      if (!(vol > 0.004)) return;
      const max = cfg.max || 6, gap = cfg.gap === undefined ? 0.018 : cfg.gap; if ((this._act[key] || 0) >= max && this.ctx.currentTime - (this._last[key] || -1) >= gap) this.yield(key);
      if (!this.allow(key, max, gap)) return;
      if (this.playBaked(key, vol, cfg.pan.apply(this, args), cfg.rate ? cfg.rate.apply(this, args) : 1)) return;
      this.prebake(name, ...args);
      this._act[key] = (this._act[key] || 0) + 1; setTimeout(() => { this._act[key]--; }, 250); // live copies count too
      return live.apply(this, args);
    };
  }
  A.prebake = function (name, ...args) { // queue the sample set this call would need (does nothing once it exists)
    const cfg = WR[name]; if (!cfg || !this.ctx) return;
    const key = cfg.key ? cfg.key.apply(this, args) : name;
    const n = typeof cfg.n === 'function' ? cfg.n.apply(this, args) : cfg.n || 4, sec = typeof cfg.sec === 'function' ? cfg.sec.apply(this, args) : cfg.sec;
    if (!this.baked[key]) this.bake(key, n, sec, cfg.sr || SR_LO, cfg.make.apply(this, args));
  };
  A.wrapBaked = wrap; // for sounds defined in other files (js/skins.js)
  // gore: baked at a typical loudness and scaled at playback
  wrap('fleshHit', { vol: (v = 0.35) => v / 0.35, pan: (v, pan = 0) => pan, sec: 0.32, n: 6, max: 5, gap: 0.025, make: () => function () { A._fleshHit(0.35, 0); } });
  wrap('splat', { vol: (v = 0.4) => v / 0.4, pan: (v, pan = 0) => pan, sec: 1.25, n: 5, max: 5, gap: 0.03, make: () => function () { A._splat(0.4, 0); } });
  wrap('boneCrack', { vol: (v = 0.5) => v / 0.5, pan: (v, pan = 0) => pan, sec: 0.3, n: 4, max: 4, gap: 0.03, make: () => function () { A._boneCrack(0.5, 0); } });
  wrap('headHit', { vol: (pan, v = 0.5) => v / 0.5, pan: (pan = 0) => pan, sec: 0.75, n: 5, max: 4, gap: 0.03, make: () => function () { A._headHit(0, 0.5); } });
  wrap('headPop', { key: (pan, v, spurts = true) => (spurts ? 'headPop' : 'headPopDry'), vol: (pan, v = 1) => v, pan: (pan = 0) => pan, sec: 2.6, n: 4, max: 5, gap: 0.04,
    make: (pan, v, spurts = true) => function () { A._headPop(0, 1, spurts); } });
  wrap('gibSlap', { vol: (v = 0.3) => v / 0.3, pan: (v, pan = 0) => pan, sec: 0.22, n: 4, max: 4, gap: 0.04, make: () => function () { A._gibSlap(0.3, 0); } });
  wrap('tink', { vol: () => 1, pan: () => 0, sec: 0.32, n: 5, max: 3, gap: 0.05, sr: 44100, make: () => function () { A._tink(); } });
  wrap('hitmark', { key: () => 'hitmark' + (A.softGuns() ? 1 : 0), vol: () => 1, pan: () => 0, sec: 0.07, n: 3, max: 2, gap: 0.04, sr: 44100,
    make: () => { const soft = A.softGuns(); return function () { A._forceSoft = soft; A._hitmark(); }; } });
  // gunfire: one sample set per gun and per gun sound setting (wonder weapons stay live, they are their own thing)
  wrap('shot', { skip: (kind) => !!(kind && kind.startsWith('w_')), key: (kind) => 'shot_' + (A.GUN[kind] ? kind : 'pistol') + (A.softGuns() ? 1 : 0),
    vol: (kind, vol = 1) => vol, pan: (kind, vol, pan = 0) => pan, n: 4, max: 12, gap: 0.012, sr: 44100,
    sec: 1.75, make: (kind) => { const soft = A.softGuns(); return function () { A._forceSoft = soft; A._shot(A.GUN[kind] ? kind : 'pistol', 1, 0); }; } });
  // zombie voices: baked at a typical level (zVol × default), pitch through the playback rate
  const zv = (def) => function (vol = def) { const v = vol * this.zVol; return this.zOn() && v >= 0.01 ? v / (def * 0.32) : 0; };
  wrap('groan', { vol: zv(0.3), pan: (v, pan = 0) => pan, rate: (v, pan, pitch = 1) => pitch, sec: 2.8, n: 6, max: 5, gap: 0.08, make: () => function () { A.zVol = 0.32; A._groan(0.3, 0, 1); } });
  wrap('screech', { vol: zv(0.3), pan: (v, pan = 0) => pan, sec: 0.8, n: 4, max: 3, gap: 0.08, make: () => function () { A.zVol = 0.32; A._screech(0.3, 0); } });
  wrap('shriek', { vol: zv(0.3), pan: (v, pan = 0) => pan, sec: 1.05, n: 3, max: 3, gap: 0.08, make: () => function () { A.zVol = 0.32; A._shriek(0.3, 0); } });
  wrap('breathe', { vol: zv(0.2), pan: (v, pan = 0) => pan, sec: 0.95, n: 3, max: 3, gap: 0.08, make: () => function () { A.zVol = 0.32; A._breathe(0.2, 0); } });
  wrap('whisper', { vol: zv(0.2), pan: (v, pan = 0) => pan, sec: 1.7, n: 3, max: 2, gap: 0.1, make: () => function () { A.zVol = 0.32; A._whisper(0.2, 0); } });
  wrap('clicks', { vol: zv(0.2), pan: (v, pan = 0) => pan, sec: 1.1, n: 3, max: 3, gap: 0.08, make: () => function () { A.zVol = 0.32; A._clicks(0.2, 0); } });
  // bake the common ones as soon as the sound is switched on, a little at a time
  const init0 = A.init;
  A.init = function () {
    const first = !this.ctx; init0.call(this);
    if (!first || !this.ctx) return;
    setTimeout(() => {
      for (const [n, args] of [['hitmark', []], ['fleshHit', []], ['headHit', [0, 0.5]], ['splat', []], ['headPop', [0, 1, true]], ['boneCrack', []], ['shot', ['pistol']], ['groan', []], ['breathe', []], ['screech', []], ['headPop', [0, 1, false]], ['gibSlap', []], ['shriek', []]]) this.prebake(n, ...args);
    }, 800);
  };
})(window.SS);
