// DEAD HOURS — the Nightly Run: one match a night, the same for everybody.
// The date picks a map, a weapon and a curse. The weapon is all you get, its ammo does not run out, and it comes back stronger
// every second wave. Reach wave 4, 8 and 12 for tonight's bronze, silver and gold seal (each pays once a night). You can go in as
// often as you like. A night you skip costs nothing: there is no streak here.
//   SS.Nightly.tonight()         { day, map, type, twist }          SS.Nightly.state()        what you have done tonight
//   SS.Nightly.mode              the mode object (js/game.js asks for it by the id "nightly"; it is not in SS.MODES)
// In the save: SS.Save.data.nightly = { day, w best wave, p points of that run, k kills, s seal 0-3, n tries, tot: [bronze, silver, gold] }
(function (SS) {
  'use strict';
  const { Rule, R } = SS.ModeRun, fmt = (n) => Math.round(n).toLocaleString('en-US');
  const P = SS.Prog, DAY = 864e5;
  const SEALS = [null, { name: 'Bronze', wave: 4, coins: 150 }, { name: 'Silver', wave: 8, coins: 300 }, { name: 'Gold', wave: 12, coins: 600, key: 1 }];
  const GUNS = ['revolver', 'katana', 'smg', 'shotgun', 'wonder', 'rifle', 'axe', 'sniper', 'dbarrel', 'lmg', 'scythe', 'battle', 'wonder', 'chainsaw', 'pistol', 'sledge'];
  const mode = { id: 'nightly', name: 'Nightly Run', icon: '☾', coins: 1.4, noBox: true, noWall: true, noForge: true, noMarket: true, desc: 'Tonight\'s map, tonight\'s weapon, tonight\'s curse. The same for everybody.' };

  // every map (and weapon, and curse) once before any comes back
  const nth = (list, n, salt) => { const L = list.length, r = P.seeded(P.hash(`dead-hours/nightly/${salt}/${Math.floor(n / L)}`)), a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a[n % L]; };
  function night(day = P.dayKey()) {
    const [y, m, d] = day.split('-').map(Number), n = Math.round(Date.UTC(y, m - 1, d) / DAY), map = nth(SS.MAPS.filter((x) => !x.bare).map((x) => x.id), n, 'map'); let type = nth(GUNS, n, 'gun'); if (type === 'wonder') type = SS.wonderFor(map) || 'lmg';
    return { day, map, type, twist: nth(SS.MUTATORS.filter((x) => x.id !== 'roulette').map((x) => x.id), n, 'curse') };
  }
  const state = () => { const s = SS.Save.data, d = P.dayKey(); if (!s.nightly || typeof s.nightly !== 'object') s.nightly = { tot: [0, 0, 0] }; const N = s.nightly; if (!Array.isArray(N.tot)) N.tot = [0, 0, 0]; if (N.day !== d) Object.assign(N, { day: d, w: 0, p: 0, k: 0, s: 0, n: 0 }); return N; };
  const sealFor = (w) => (w >= SEALS[3].wave ? 3 : w >= SEALS[2].wave ? 2 : w >= SEALS[1].wave ? 1 : 0);

  // a struck seal: a moon with a face, in its metal (0: an empty ring)
  let uid = 0;
  function medal(k, size = 64) {
    const C = [['#3a3230', '#241e1d', '#554a46'], ['#d99a5e', '#6e3c18', '#f4c690'], ['#dfe3ea', '#666c78', '#ffffff'], ['#ffd76a', '#8a5a10', '#fff3c0']][k], id = 'nr' + uid++; let teeth = ''; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = i % 2 ? 46 : 43; teeth += `${i ? 'L' : 'M'}${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}`; }
    return `<svg class="nr-seal s${k}" viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C[2]}"/><stop offset=".45" stop-color="${C[0]}"/><stop offset="1" stop-color="${C[1]}"/></linearGradient></defs>
      <path d="${teeth}Z" fill="${k ? `url(#${id})` : 'none'}" stroke="${C[1]}" stroke-width="2" ${k ? '' : 'stroke-dasharray="4 4"'}/><circle r="36" fill="none" stroke="${C[1]}" stroke-width="2" opacity=".8"/>
      <g fill="${k ? C[1] : C[0]}"><path d="M8,-27 A27,27 0 1,0 8,27 A33,33 0 0,1 8,-27Z"/><circle cx="-9" cy="-7" r="3" fill="${k ? C[2] : '#120e0e'}"/><path d="M-13,11 Q-6,15 1,9" fill="none" stroke="${k ? C[2] : '#120e0e'}" stroke-width="2.6" stroke-linecap="round"/><path d="M20,-14l2.4,5.4 5.8,.6 -4.4,4 1.3,5.8 -5.1,-3 -5.1,3 1.3,-5.8 -4.4,-4 5.8,-.6z"/></g></svg>`;
  }

  R.nightly = class extends Rule {
    constructor(g) { super(g); this.N = night(); this.label = 'WAVE'; this.breakT = 9; this.seal = state().s; this.lv = 0; }
    start() { const S = state(); S.n++; SS.Save.save(); this.give(0); const t = SS.MUTATORS.find((x) => x.id === this.N.twist); setTimeout(() => { if (!this.g.over) this.g.message(SS.WEAPONS[this.N.type].name.toUpperCase(), `${t.name.charAt(0) + t.name.slice(1).toLowerCase()}. ${t.sub}`); }, 3600); }
    mutator() { return this.N.twist; }
    rar(n) { return Math.min(4, Math.floor(n / 2)); } // Rusty, and a step up after every second wave
    give(n) {
      const g = this.g, w = this.keep(this.N.type, this.rar(n)), f = n >= 10; if (w.rar === this.rar(n) && !!w.forged === f && this.lv === n) return; const up = w.rar !== this.rar(n) || !!w.forged !== f; w.rar = this.rar(n); this.lv = n;
      if (f && !w.forged) { w.forged = true; const d = SS.wdef(w); w.max = Math.round(d.reserve * (1 + 0.3 * g.upg.ammo)); w.mag = d.mag; w.reserve = w.max; }
      if (up && n) { g.equipModel(); const d = SS.WEAPONS[w.type]; g.toast(f ? `IT HAS A NAME NOW · ${SS.forgedName(w.type).toUpperCase()}` : d.wonder || d.melee ? `YOUR WEAPON HITS HARDER · ×${SS.RARITY[w.rar].mult}` : SS.wname(w.type, w.rar).toUpperCase()); SS.Audio.power(); }
    }
    update() { const w = this.keep(this.N.type, this.rar(this.lv)); if (this.lv >= 10 && !w.forged) this.give(this.lv); w.reserve = w.max; }
    waveStart(n) { this.reach(n); }
    waveClear(n) { this.give(n); }
    reach(n) { // a seal, the moment you get there
      const g = this.g, k = sealFor(n), S = state(); if (this.N.day !== S.day || k <= S.s) return;
      for (let i = S.s + 1; i <= k; i++) { const D = SEALS[i]; SS.Save.data.coins += D.coins; if (g.pg) g.pg.coins += D.coins; if (D.key) { P.data().keys += D.key; if (g.pg) g.pg.keys += D.key; } P.feat('night', medal(i, 58), 'NIGHTLY RUN', `${D.name} seal`, `+${D.coins} ¢${D.key ? ' · a chest key' : ''}`); }
      if (S.s) S.tot[S.s - 1]--; S.tot[k - 1]++; S.s = k; SS.Save.save(); SS.Audio.pgContract();
    }
    where() { return `wave ${this.g.wave}`; }
    // the results: tonight's best, and whether this was it
    result() { const g = this.g, S = state(), old = { w: S.w, p: S.p }, best = this.N.day === S.day && (g.wave > S.w || (g.wave === S.w && g.points > S.p)); if (best) { S.w = g.wave; S.p = g.points; S.k = g.kills; SS.Save.save(); } return { best, old, w: S.w, p: S.p, s: S.s, next: SEALS[S.s + 1] || null, type: this.N.type, twist: this.N.twist }; }
  };

  SS.Nightly = {
    mode, tonight: night, state, SEALS, medal,
    left: () => P.left(P.toMidnight()),
    near() { const S = state(), D = SEALS[S.s + 1]; return !D || !S.n ? [] : [{ kind: 'night', k: Math.min(0.97, S.w / D.wave), icon: medal(S.s + 1, 46), title: `${D.name} seal`, sub: `Tonight's run · +${D.coins} ¢${D.key ? ' and a chest key' : ''}`, left: `reach wave ${D.wave}`, go: 'nightly' }]; },
    render(body, api) {
      const N = night(), S = state(), m = SS.MAPS.find((x) => x.id === N.map), t = SS.MUTATORS.find((x) => x.id === N.twist), w = SS.WEAPONS[N.type], sk = SS.Skins ? SS.Skins.forType(SS.Save.data.equip.wskins, N.type) : null, art = SS.Sky && SS.Sky.card(m.id, 2), room = SS.Net && SS.Net.active, tom = P.dayKey(new Date(Date.now() + P.toMidnight() + 36e5)), T = night(tom), tot = S.tot;
      body.innerHTML = `<div class="nr"><div class="nr-art" style="background-image:url(${art || ''})"><i></i></div>
        <div class="nr-in"><small>${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</small><h3>${m.name}</h3>
          <div class="nr-two"><div><em>Your weapon</em><img data-look="gun:${N.type}|${sk || ''}" alt=""><b>${w.name}</b><span>Never runs dry. Comes back stronger every second wave.</span></div><div><em>Tonight's curse</em><i class="nr-c">${medal(0, 74)}</i><b>${t.name.charAt(0) + t.name.slice(1).toLowerCase()}</b><span>${t.sub}</span></div></div>
          <div class="nr-seals">${[1, 2, 3].map((i) => `<div class="${S.s >= i ? 'got' : ''}">${medal(S.s >= i ? i : 0, 58)}<b>Wave ${SEALS[i].wave}</b><span>${SEALS[i].name} · +${SEALS[i].coins} ¢${SEALS[i].key ? ' and a key' : ''}</span></div>`).join('')}</div>
          <div class="nr-go"><button class="btn go" data-run ${room ? 'disabled' : ''}>${S.n ? 'Go in again' : 'Go in'}</button><p>${room ? 'You go in alone. Leave your room first.' : S.w ? `Your best tonight: <b>wave ${S.w}</b>, ${fmt(S.p)} points.` : 'You have not been in tonight.'}${SS.Boards ? ' <a href="#" data-board>Who is ahead tonight</a>' : ''}</p></div>
          <p class="tip">Another one in ${this.left()}: ${SS.MAPS.find((x) => x.id === T.map).name}, ${SS.WEAPONS[T.type].name}.${tot[0] + tot[1] + tot[2] ? ` Seals so far: ${tot[2]} gold, ${tot[1]} silver, ${tot[0]} bronze.` : ''} Skipping a night costs nothing.</p></div></div>`;
      if (SS.Pics) SS.Pics.fill(body); const lb = body.querySelector('[data-board]'); if (lb) lb.addEventListener('click', (e) => { e.preventDefault(); api.board(); }); const b = body.querySelector('[data-run]'); if (b && !room) b.addEventListener('click', () => api.play(N.map));
    },
  };
})(window.SS);
