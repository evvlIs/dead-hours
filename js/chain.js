// DEAD HOURS — the kill chain: kill again before the chain lets go, and it grows.
// Every link rings a little higher. From the third link on your kills pay more points (up to twice as much), the long chains have
// names, and each name pays once. The chain lets go when you are too slow, and is banked when the wave ends. Your longest is kept.
// Blood Pact has a combo of its own, so there is no chain there.
//   SS.Chain.start(g)            a match begins                  SS.Chain.mul(g)            what a kill is worth right now
//   SS.Chain.kill(g, z, head)    one more link (credit())        SS.Chain.update(g, dt)     the time runs
// In the save: SS.Save.data.chain = { n the longest, map, mode }
(function (SS) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  // [links, what it is called, points for getting there, what kills are worth from here on]
  const TIER = [[3, '', 0, 1.1], [6, 'Warm hands', 60, 1.2], [12, 'No breath', 150, 1.35], [20, 'Red work', 300, 1.5], [30, 'Procession', 600, 1.7], [45, 'Feast day', 1000, 1.85], [70, 'The whole parish', 2500, 2]];
  const windowOf = (n) => Math.max(2.6, 4.6 - n * 0.045); // seconds to the next kill: shorter the longer it gets
  const tierOf = (n) => { let t = -1; for (let i = 0; i < TIER.length; i++) if (n >= TIER[i][0]) t = i; return t; };
  const best = () => (SS.Save.data.chain && SS.Save.data.chain.n) || 0;

  let el = null, num, bar, name, mulEl;
  function build() {
    el = $('chain'); if (!el) { el = document.createElement('div'); el.id = 'chain'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="ch-n"><b></b><span>chain</span></div><div class="ch-t"><i></i></div><div class="ch-s"><em></em><u></u></div>'; $('hud').appendChild(el); }
    num = el.querySelector('b'); bar = el.querySelector('.ch-t i'); name = el.querySelector('em'); mulEl = el.querySelector('u'); el.className = '';
  }
  const show = (c, tr) => { // (the page is only touched when a link is added or lost)
    const t = tierOf(c.n); num.textContent = c.n; name.textContent = t > 0 ? TIER[t][1] : ''; mulEl.textContent = t >= 0 ? `×${TIER[t][3]}` : ''; el.className = `on t${t}${c.n > c.best0 && c.best0 > 5 ? ' rec' : ''}`; el.style.setProperty('--h', Math.min(1, c.n / 45).toFixed(2));
    SS.hit(num, { transform: ['scale(1.38)', 'scale(1)'] }, 160);
  };

  SS.Chain = {
    TIER, best, tierOf,
    start(g) { build(); g.ch = g.mode.id === 'pact' ? null : { n: 0, t: 0, w: 1, top: 0, best0: g.mode.unranked ? 1e9 : best(), bonus: 0, told: false, k: -1 }; },
    mul(g) { const c = g.ch; if (!c) return 1; const t = tierOf(c.n + 1); return t < 0 ? 1 : TIER[t][3]; },
    kill(g) {
      const c = g.ch; if (!c) return; const t0 = tierOf(c.n); c.n++; c.w = c.t = windowOf(c.n); if (c.n > c.top) c.top = c.n; const t1 = tierOf(c.n);
      if (c.n >= 2) { show(c); SS.Audio.chainLink(c.n); }
      if (t1 > t0 && TIER[t1][2]) { g.addPoints(TIER[t1][2], TIER[t1][1].toUpperCase()); c.bonus += TIER[t1][2]; SS.Audio.chainTier(t1); if (g.camFx) g.camFx.fovPunch = Math.max(g.camFx.fovPunch || 0, 0.4); }
      if (c.n > c.best0) { // a new longest: kept at once, said once
        SS.Save.data.chain = { n: c.n, map: g.map.id, mode: g.mode.id }; if (!c.told && c.best0 >= 5) { c.told = true; g.toast(`LONGEST CHAIN YET · ${c.n}`); }
      }
      if (SS.Prog) SS.Prog.ev(g, { k: 'chain', n: c.n });
    },
    update(g, dt) {
      const c = g.ch; if (!c || !c.n || !el) return;
      if (g.phase !== 'wave' && !(g.md && g.md.waves)) { this.end(g, true); return; } // the wave is over: it counts
      if (g.isOut()) { this.end(g, false); return; }
      c.t -= dt * (g.frozen > 0 ? 0.5 : 1); if (c.t <= 0) { this.end(g, false); return; }
      const k = Math.round((c.t / c.w) * 50) * 2; if (k !== c.k) { c.k = k; bar.style.transform = `scaleX(${k / 100})`; el.classList.toggle('low', k < 30); }
    },
    end(g, banked) {
      const c = g.ch; if (!c || !c.n) return; const n = c.n; c.n = 0; c.t = 0; c.k = -1; if (n < 2) return;
      el.classList.remove('low', 'on'); el.classList.add(banked ? 'bank' : 'snap'); if (n >= 6) SS.Audio.chainEnd(banked, n);
    },
    warm(on) { build(); if (on) { num.textContent = 12; name.textContent = TIER[2][1]; mulEl.textContent = '×2'; el.className = 'on t2'; } }, // (behind the loading screen: main.js)
    dispose() { if (el) el.className = ''; },
  };

  // ---------- how it sounds: one iron link over another, tuned, climbing a minor scale ----------
  const SC = [0, 2, 3, 5, 7, 8, 10], hz = (n) => 220 * Math.pow(2, (SC[n % 7] + 12 * Math.floor(n / 7)) / 12);
  Object.assign(SS.Audio, {
    chainLink(n) {
      if (!this.ctx) return; const t = this.ctx.currentTime; if (t - (this._chT || 0) < 0.03) return; this._chT = t; const o = this.bus(0.12, 0.2), i = n < 22 ? n - 2 : 14 + ((n - 2) % 7), f = hz(i), v = Math.min(1, 0.55 + n * 0.02);
      this.clink(0, 0.1 * v, o, 1900 + i * 90, 0.07, [1, 1.47, 2.09, 2.56]); this.tine(f, t + 0.012, 0.055 * v, o, 0.5); if (n >= 12) this.tine(f * 1.5, t + 0.02, 0.022 * v, o, 0.45); if (n >= 20) this.sub(0, f / 2, f / 2.1, 0.2, 0.1, o);
    },
    chainTier(k) {
      if (!this.ctx) return; const o = this.bus(0, 0.5), t = this.ctx.currentTime; this.whoosh(0, 0.34, 0.06 + k * 0.012, o, 260, 2600 + k * 400, 0.9); this.thump(0.16, 0.3 + k * 0.05, o, 96); this.sub(0.16, 110, 44, 0.7, 0.24 + k * 0.05, o, { drive: 2 + k });
      [0, 3, 7].forEach((s, i) => this.tine(220 * Math.pow(2, (s + 12 + k) / 12), t + 0.17 + i * 0.05, 0.05, o, 1.1)); this.clink(0.16, 0.14, o, 900 + k * 60, 0.6, [1, 1.47, 2.09, 2.56]);
    },
    chainEnd(ok, n) {
      if (!this.ctx) return; const o = this.bus(0, 0.35), t = this.ctx.currentTime;
      if (ok) { [0, 7, 12].forEach((s, i) => this.tine(330 * Math.pow(2, s / 12), t + i * 0.07, 0.05, o, 1)); return; }
      this.clack(0, 0.5, o, 1300); for (let i = 0; i < 5; i++) this.clink(0.03 + i * 0.055 + i * i * 0.008, 0.16 - i * 0.024, o, 1500 - i * 170, 0.08, [1, 1.47, 2.09]); this.sub(0, 120, 48, 0.4, 0.16, o);
    },
  });
})(window.SS);
