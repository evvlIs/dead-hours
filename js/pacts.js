// DEAD HOURS — Blood Pact (a game mode). After every wave you sign one of three pacts: powers that stack, and now and
// then a cursed one that gives a lot and takes something back. Kills close together build a combo that multiplies what
// they are worth. In co-op everyone signs their own. js/game.js asks this file for its numbers where damage, fire rate,
// reloads, speed, health, healing, points and drops are worked out; js/main.js hands it the keys and the mouse while
// the signing table is open.
(function (SS) {
  const $ = (id) => document.getElementById(id);
  const V3 = THREE.Vector3, rand = SS.rand;

  // max: how many times one pact can be signed. cursed: power with a price (at most one of each)
  const PACTS = [
    { id: 'teeth',  name: 'Sharpened Teeth', icon: '🦷', desc: '+20% damage.', max: 5 },
    { id: 'hands',  name: 'Quick Hands',     icon: '✋', desc: '+15% fire rate.', max: 5 },
    { id: 'slick',  name: 'Slick Fingers',   icon: '🔄', desc: 'Reload 25% faster.', max: 3 },
    { id: 'hunger', name: 'Hunger',          icon: '🩸', desc: 'Every kill heals 4 health.', max: 5 },
    { id: 'skull',  name: 'Skull Popper',    icon: '💀', desc: 'Headshots hit 40% harder.', max: 4 },
    { id: 'mist',   name: 'Red Mist',        icon: '💥', desc: 'A headshot kill bursts the head and tears into everything around it.', max: 3 },
    { id: 'fleet',  name: 'Fleet Foot',      icon: '👣', desc: 'Move 12% faster.', max: 3 },
    { id: 'hide',   name: 'Iron Hide',       icon: '🛡', desc: 'Take 15% less damage.', max: 4 },
    { id: 'vital',  name: 'Second Heart',    icon: '❤', desc: '+30 max health.', max: 4 },
    { id: 'feed',   name: 'Feeding Mag',     icon: '🔋', desc: 'Every kill puts 2 rounds back in the magazine.', max: 3 },
    { id: 'chain',  name: 'Arc of Teeth',    icon: '⚡', desc: 'A quarter of your hits leap on to another zombie close by.', max: 3 },
    { id: 'exec',   name: 'Executioner',     icon: '🪓', desc: 'Anything left under 15% health by a hit dies.', max: 3 },
    { id: 'greed',  name: 'Greed',           icon: '💰', desc: '+30% points for kills.', max: 4 },
    { id: 'keep',   name: 'Long Memory',     icon: '⏳', desc: 'Your combo lasts 1.5 seconds longer.', max: 3 },
    { id: 'luck',   name: 'Grave Luck',      icon: '🎲', desc: 'The dead drop something 60% more often.', max: 3 },
    { id: 'wind',   name: 'Second Wind',     icon: '🌬', desc: 'Once a wave, the blow that would finish you leaves you on 40 health.', max: 2 },
    { id: 'glass',  name: 'Glass Heart',     icon: '💔', desc: '+60% damage, but your max health is halved.', cursed: true, max: 1 },
    { id: 'frenzy', name: 'Frenzy',          icon: '😈', desc: '+40% fire rate and 15% speed, but your health never comes back by itself.', cursed: true, max: 1 },
    { id: 'bait',   name: 'Fresh Meat',      icon: '🍖', desc: 'Double points for kills, but they hit you 40% harder.', cursed: true, max: 1 },
    { id: 'thirst', name: 'Blood Thirst',    icon: '🧛', desc: 'Kills heal 8 and your combo never drops below ×2, but above 30 health you bleed 1 a second.', cursed: true, max: 1 },
  ];
  const BY = {}; for (const p of PACTS) BY[p.id] = p;
  const TIER = 4; // kills per combo step: ×2 at 4 kills, ×3 at 8...
  const MAX_MUL = 8;
  SS.PACTS = PACTS;

  class Pacts {
    constructor(g) {
      this.g = g; this.n = {}; this.list = []; // n: how often each pact is signed; list: the order you signed them in
      this.combo = 0; this.comboT = 0; this.best = 0; this.bonus = 0; this.windLeft = 0;
      this.open = false; this.cards = []; this.sel = 1; this.acc = 0; this.shown = '';
      const el = this.el = document.createElement('div'); el.id = 'pactHud';
      el.innerHTML = `<div id="combo"><b></b><span></span><i><u></u></i></div><div id="pactRow"></div>
        <div id="pactPick" class="hidden"><div class="pp-t">SIGN IN BLOOD</div><div class="pp-s"></div><div class="pp-cards"></div></div>`;
      $('hud').appendChild(el);
      this.comboEl = el.querySelector('#combo'); this.rowEl = el.querySelector('#pactRow'); this.pickEl = el.querySelector('#pactPick');
      this.pickEl.addEventListener('pointerdown', (e) => {
        const c = e.target.closest('.pp-card'); if (!c) return;
        e.preventDefault(); e.stopPropagation(); this.choose(+c.dataset.i);
      });
      this.pickEl.addEventListener('mouseover', (e) => { const c = e.target.closest('.pp-card'); if (c) this.highlight(+c.dataset.i); });
    }
    k(id) { return this.n[id] || 0; }

    // ---------- the numbers js/game.js asks for ----------
    dmg() { return (1 + 0.2 * this.k('teeth')) * (this.k('glass') ? 1.6 : 1); }
    head() { return 1 + 0.4 * this.k('skull'); }
    rate() { return (1 + 0.15 * this.k('hands')) * (this.k('frenzy') ? 1.4 : 1); }
    reload() { return Math.pow(0.75, this.k('slick')); }
    speed() { return (1 + 0.12 * this.k('fleet')) * (this.k('frenzy') ? 1.15 : 1); }
    luck() { return 1 + 0.6 * this.k('luck'); }
    noRegen() { return this.k('frenzy') > 0; }
    maxHp(base) { return Math.round((base + 30 * this.k('vital')) * (this.k('glass') ? 0.5 : 1)); }
    mul() { return Math.min(MAX_MUL, Math.max(this.k('thirst') ? 2 : 1, 1 + Math.floor(this.combo / TIER))); }
    window() { return 3 + 1.5 * this.k('keep'); }
    // damage you take, after your armor: Iron Hide, Fresh Meat, and Second Wind catching the last blow
    hurt(dmg) {
      dmg *= Math.pow(0.85, this.k('hide')) * (this.k('bait') ? 1.4 : 1);
      const p = this.g.player;
      if (p.hp - dmg <= 0 && this.windLeft > 0) {
        this.windLeft--; p.hp = Math.max(p.hp, 40); this.g.toast('SECOND WIND'); SS.Audio.power();
        return 0;
      }
      return dmg;
    }
    // Executioner: a hit that would leave it under the line kills it
    execute(z, dmg) {
      const t = 0.15 * this.k('exec');
      if (!t || z.hp == null || !z.maxHp) return dmg;
      return (z.hp - dmg) / z.maxHp < t * (z.boss ? 0.5 : 1) ? Math.max(dmg, Math.ceil(z.hp) + 1) : dmg;
    }
    // Arc of Teeth: after a shot, some of the zombies it hit pass half the damage on to their nearest neighbour
    chain(hits) {
      const n = this.k('chain'); if (!n) return;
      const g = this.g, chance = Math.min(0.75, 0.25 * n);
      for (const [z, h] of hits) {
        if (Math.random() > chance) continue;
        let best = null, bd = 5;
        for (const o of g.zombies) {
          if (o === z || hits.has(o) || o.state === 'dead' || o.state === 'blink' || o.state === 'rise') continue;
          const d = Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z); if (d < bd) { bd = d; best = o; }
        }
        if (!best) continue;
        const a = new V3(z.pos.x, 1.2 * (z.scale || 1), z.pos.z), b = new V3(best.pos.x, 1.2 * (best.scale || 1), best.pos.z);
        g.fx.tracer(a, b, 0xff2a3a); g.fx.tracer(a, b.clone().add(new V3(rand(-0.2, 0.2), rand(-0.2, 0.2), rand(-0.2, 0.2))), 0xff8a9a);
        g.dealDamage(best, Math.round(h.dmg * 0.5), 'body', b, b.clone().sub(a).normalize(), 3);
      }
    }
    // a kill of yours: the combo, healing, rounds back, Red Mist. Returns what the kill's points are multiplied by.
    onKill(z, head) {
      const g = this.g, p = g.player, before = this.mul();
      this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = this.window(); this.best = Math.max(this.best, this.combo);
      const after = this.mul();
      if (after > before && after > 1) { g.toast('COMBO ×' + after); SS.Audio.tone(330 * Math.pow(1.122, after), 0.18, 'triangle', 0.12, 660 * Math.pow(1.122, after)); }
      const heal = 4 * this.k('hunger') + (this.k('thirst') ? 8 : 0);
      if (heal && !g.isOut()) p.hp = Math.min(p.maxHp, p.hp + heal);
      const w = g.weapon, d = w && SS.WEAPONS[w.type];
      if (this.k('feed') && d && !d.melee && !d.wonder) w.mag = Math.min(d.mag, w.mag + 2 * this.k('feed'));
      if (head && this.k('mist')) this.mist(z);
      return after * (1 + 0.3 * this.k('greed')) * (this.k('bait') ? 2 : 1);
    }
    mist(z) { // the head goes in a red cloud and takes the ones round it with it
      const g = this.g, at = new V3(z.pos.x, 1.4 * (z.scale || 1), z.pos.z), r = 3 + 0.5 * this.k('mist');
      g.fx.bleed(at, new V3(0, 1, 0), 40, 6, 0.03); g.fx.chunks(at, 8, 5);
      SS.Audio.splat(0.7, g.panOf(at));
      const dmg = Math.round(g.zombieHp(g.wave) * (0.35 + 0.3 * this.k('mist')));
      for (const o of g.zombies) {
        if (o === z || o.state === 'dead' || o.state === 'blink') continue;
        const d = Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z); if (d > r) continue;
        const pt = new V3(o.pos.x, 1.2 * (o.scale || 1), o.pos.z);
        g.dealDamage(o, Math.round(dmg * (1 - (d / r) * 0.5)), 'body', pt, pt.clone().sub(at).normalize(), 2);
      }
    }

    // ---------- the signing table ----------
    offer(wave) {
      if (this.open) this.choose(this.sel); // (a table still open from the last break)
      const free = PACTS.filter((p) => this.k(p.id) < p.max), good = free.filter((p) => !p.cursed), bad = free.filter((p) => p.cursed);
      const cards = [], from = (arr) => { const c = arr.filter((p) => !cards.includes(p)); return c.length ? c[Math.floor(Math.random() * c.length)] : null; };
      if (wave >= 2 && bad.length && Math.random() < 0.35) cards.push(from(bad)); // now and then a cursed one sits on the table
      for (const arr of [good, bad]) while (cards.length < 3) { const p = from(arr); if (!p) break; cards.push(p); } // (cursed ones fill in once the rest are all signed)
      if (!cards.length) return;
      cards.sort(() => Math.random() - 0.5);
      this.cards = cards; this.sel = Math.min(1, cards.length - 1); this.acc = 0; this.open = true;
      const touch = SS.Touch && SS.Touch.enabled;
      this.pickEl.querySelector('.pp-s').textContent = touch ? 'Tap the one you want.' : 'Press 1 · 2 · 3, or move the mouse and click.';
      this.pickEl.querySelector('.pp-cards').innerHTML = cards.map((p, i) => {
        const k = this.k(p.id);
        return `<button class="pp-card${p.cursed ? ' cursed' : ''}" data-i="${i}"><em>${i + 1}</em><i>${p.icon}</i><b>${p.name}</b><p>${p.desc}</p><small>${p.cursed ? 'CURSED' : k ? 'SIGNED ×' + k + ' → ×' + (k + 1) : 'NEW'}</small></button>`;
      }).join('');
      this.pickEl.classList.remove('hidden', 'go'); void this.pickEl.offsetWidth; this.pickEl.classList.add('go');
      this.highlight(this.sel);
      SS.Audio.tone(98, 1.2, 'sawtooth', 0.05, 73); SS.Audio.tone(147, 1.0, 'sine', 0.08, 110, 0.05);
    }
    highlight(i) {
      if (!this.open) return;
      this.sel = Math.max(0, Math.min(this.cards.length - 1, i));
      this.pickEl.querySelectorAll('.pp-card').forEach((c, j) => c.classList.toggle('sel', j === this.sel));
    }
    nudge(dx) { // with the mouse locked, moving it walks the highlight along the cards
      this.acc += dx;
      if (Math.abs(this.acc) > 70) { const s = this.sel + Math.sign(this.acc); this.acc = 0; if (s !== this.sel && s >= 0 && s < this.cards.length) { this.highlight(s); SS.Audio.uiHover(); } }
    }
    choose(i) {
      if (!this.open || !this.cards[i]) return;
      const p = this.cards[i], g = this.g;
      this.open = false; this.pickEl.classList.add('hidden');
      this.n[p.id] = this.k(p.id) + 1; this.list.push(p.id);
      if (p.id === 'wind') this.windLeft++;
      if (p.id === 'vital' || p.id === 'glass') { // new health limits (Iron perk included)
        const pl = g.player;
        if (g.perks) g.perks.apply(); // (it works the pacts in, and heals you by whatever the limit went up)
        else { const max = this.maxHp(100 + (g.charm === 'choju' ? 50 : 0)); if (max > pl.maxHp) pl.hp += max - pl.maxHp; pl.maxHp = max; pl.hp = Math.min(pl.hp, max); }
      }
      g.message(p.name.toUpperCase(), p.desc, true);
      SS.Audio.power(); if (p.cursed) SS.Audio.tone(55, 1.4, 'sawtooth', 0.09, 41);
      this.renderRow(p.id);
    }
    renderRow(fresh) {
      const seen = [];
      for (const id of this.list) if (!seen.includes(id)) seen.push(id);
      this.rowEl.innerHTML = seen.map((id) => `<i class="${BY[id].cursed ? 'cursed' : ''}${id === fresh ? ' new' : ''}" title="${BY[id].name}: ${BY[id].desc}">${BY[id].icon}${this.k(id) > 1 ? `<u>${this.k(id)}</u>` : ''}</i>`).join('');
    }
    waveStart() { // the table closes when the dead come back (co-op: the break runs on without you): your highlight is signed
      if (this.open) this.choose(this.sel);
      this.windLeft = this.k('wind');
    }

    // ---------- every frame ----------
    update(dt) {
      const g = this.g, p = g.player;
      if (!g.paused) {
        if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
        if (this.k('thirst') && p.hp > 30 && !g.isOut() && !g.over) p.hp = Math.max(30, p.hp - dt);
      }
      if (g.over || g.isOut()) { if (this.open) { this.open = false; this.pickEl.classList.add('hidden'); } }
      const m = this.mul(), on = this.combo > 0 || m > 1, key = on ? m + '|' + this.combo : '';
      if (key !== this.shown) {
        this.shown = key;
        this.comboEl.querySelector('b').textContent = '×' + m;
        this.comboEl.querySelector('span').textContent = this.combo ? this.combo + (this.combo === 1 ? ' KILL' : ' KILLS') : '';
        this.comboEl.className = (on ? 'on' : '') + ' t' + Math.min(4, Math.floor((m - 1) / 2));
      }
      if (on) this.comboEl.querySelector('u').style.width = (this.combo ? Math.max(0, this.comboT / this.window()) * 100 : 0).toFixed(1) + '%';
    }
    names() { return this.list.map((id) => BY[id].icon); }
    dispose() { this.el.remove(); }
  }
  SS.Pacts = Pacts;
})(window.SS);
