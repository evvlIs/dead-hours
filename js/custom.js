// DEAD HOURS — custom games: your own rules, and a short code that carries them to anybody.
//   SS.Custom.encode(rules) / decode(code)   rules <-> "A7K2-9QXM" (null if the code is not one of ours)
//   SS.Custom.mode(code)                     the mode object js/game.js plays (SS.modeFor asks for it)
//   SS.Custom.render(body, api)              the page in the menu       SS.Custom.current()   the code you left there
// A rule set is an object of indexes into OPTS; whatever is not in it is normal. Only a plain number is in the code: no name,
// nothing about you. The order of OPTS, the values in them and their sizes must never change once codes are out: new rules go to
// the end, and a code of an older game still reads (what it does not mention is normal).
// What you win here counts for nothing: no coins, XP, records, contracts, secrets or places on the boards (mode.unranked).
(function (SS) {
  'use strict';
  const RM = SS.ModeRun; if (!RM) return;
  const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a) => a[(Math.random() * a.length) | 0];
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

  // ====================================================================================================================
  // The rules: [key, group, name, room for how many values, [what it says, what it is, how the summary puts it]...]
  // ====================================================================================================================
  const GUNS = ['pistol', 'revolver', 'smg', 'shotgun', 'dbarrel', 'rifle', 'battle', 'lmg', 'sniper'];
  const MAPS = ['mansion', 'school', 'forest', 'town', 'sakura', 'harvest', 'gakuen', 'tasogare', 'carnival', 'abattoir', 'asylum', 'hellmouth', 'gehenna', 'ravenmoor', 'nattmark', 'kaltenberg', 'hadal', 'bayou', 'vesper', 'nowhere', 'juniper', 'slackwater'];
  const CURSE = ['sprint', 'giants', 'tiny', 'bigheads', 'vampire', 'fury', 'roulette', 'blackout', 'volatile', 'lowgrav', 'lootrain'], low = (s) => s.charAt(0) + s.slice(1).toLowerCase();
  const OPTS = [
    ['map', '', 'Map', 32, [['Any map', ''], ...MAPS.map((id) => [id, id])]],
    ['spd', 'dead', 'Speed', 8, [['Normal', 1], ['Crawling', 0.45, 'crawl'], ['Slow', 0.7, 'are slow'], ['Quick', 1.3, 'are quick'], ['Fast', 1.7, 'run'], ['Sprinting', 2.3, 'sprint']]],
    ['size', 'dead', 'Size', 8, [['Normal', 1], ['Tiny', 0.5, 'are tiny'], ['Small', 0.75, 'are small'], ['Big', 1.32, 'are big'], ['Giant', 1.75, 'are giants'], ['Every size', 0, 'come in every size']]],
    ['hp', 'dead', 'Health', 8, [['Normal', 1], ['A quarter', 0.25, 'fall apart at a touch'], ['Half', 0.5, 'are weak'], ['One and a half', 1.5, 'are tough'], ['Double', 2, 'are very tough'], ['Four times', 4, 'hardly die'], ['Eight times', 8, 'refuse to die']]],
    ['dmg', 'dead', 'How hard they hit', 8, [['Normal', 1], ['Harmless', 0, 'cannot hurt you'], ['Half', 0.5, 'hit softly'], ['Double', 2, 'hit twice as hard'], ['One hit kills', 1e4, 'kill with one hit']]],
    ['cnt', 'dead', 'How many', 8, [['Normal', 1], ['Half', 0.5, 'are few'], ['Half again', 1.5, 'are many'], ['Double', 2, 'are twice as many'], ['Three times', 3, 'never stop coming']]],
    ['who', 'dead', 'Who comes', 16, [['Everybody', ''], ['Only walkers', 'walker'], ['Only runners', 'runner'], ['Only brutes', 'brute'], ['Only spitters', 'spitter'], ['Only bombers', 'bomber'], ['Only stalkers', 'stalker'], ['Only riot police', 'riot'], ['Only loose hands', 'hand'], ['Only shop dummies', 'dummy'], ['Only diggers', 'digger'], ['Only the strange ones', '@odd']]],
    ['boss', 'dead', 'Bosses', 8, [['Every third wave', 3], ['Never', 0, 'No bosses'], ['Every wave', 1, 'A boss every wave'], ['Every second wave', 2, 'A boss every second wave'], ['Every fifth wave', 5, 'A boss every fifth wave']]],
    ['head', 'dead', 'Heads', 2, [['Normal', 0], ['Swollen', 1, 'have swollen heads']]],
    ['gun', 'guns', 'Weapon', 32, [['Whatever you find', ''], ['Blades only', '@melee', 'Blades only'], ['Another one every wave', '@wave', 'Another gun every wave'], ['Another one every 15 seconds', '@spin', 'Another gun every 15 seconds'], ...GUNS.map((k) => [SS.WEAPONS[k].name, k, SS.WEAPONS[k].name + ' only'])]],
    ['ammo', 'guns', 'Ammo', 4, [['Normal', ''], ['Never runs out', 'spare', 'Endless ammo'], ['Never reload', 'mag', 'You never reload'], ['One magazine a wave', 'tight', 'One magazine a wave']]],
    ['hit', 'guns', 'What hurts them', 4, [['Everything', ''], ['Only the head', 'head', 'Only headshots count'], ['Anything but the head', 'body', 'Headshots do nothing']]],
    ['box', 'guns', 'Mystery Box', 2, [['Yes', 1], ['No', 0, 'No Mystery Box']]],
    ['wall', 'guns', 'Blades on the walls', 2, [['Yes', 1], ['No', 0, 'Nothing on the walls']]],
    ['forge', 'guns', 'The Witching Hour', 2, [['Yes', 1], ['No', 0]]],
    ['php', 'you', 'Your health', 8, [['Normal', 1], ['A quarter', 0.25, 'You are made of glass'], ['Half', 0.5, 'You are frail'], ['Double', 2, 'You are tough'], ['Four times', 4, 'You are nearly unkillable']]],
    ['pspd', 'you', 'Your speed', 8, [['Normal', 1], ['Slow', 0.78, 'You are slow'], ['Quick', 1.25, 'You are quick'], ['Fast', 1.55, 'You are very fast']]],
    ['reg', 'you', 'Healing', 4, [['Normal', ''], ['Fast', 'fast', 'Wounds close fast'], ['Only from kills', 'kill', 'Only kills heal'], ['None', 'none', 'Nothing heals']]],
    ['grav', 'you', 'Gravity', 8, [['Normal', 1], ['Low', 0.42, 'Low gravity'], ['The moon', 0.17, 'Gravity like on the moon'], ['Heavy', 2.2, 'Heavy gravity']]],
    ['curse', 'night', 'Curse', 16, [['None', ''], ['Another one every wave', '@roll', 'Another curse every wave'], ...CURSE.map((id) => { const m = SS.MUTATORS.find((x) => x.id === id); return [low(m.name), id, 'Curse: ' + m.name.toLowerCase()]; })]],
    ['air', 'night', 'Air', 4, [['Clear', ''], ['Thick fog', 'fog', 'Thick fog'], ['Pitch dark', 'dark', 'Pitch dark']]],
    ['wave', 'night', 'First wave', 16, [['Wave 1', 1], ['Wave 3', 3], ['Wave 5', 5], ['Wave 8', 8], ['Wave 10', 10], ['Wave 15', 15], ['Wave 20', 20], ['Wave 30', 30]].map((x, i) => (i ? [...x, 'It starts at wave ' + x[1]] : x))],
    ['end', 'night', 'You win after', 8, [['Never', 0], ['Wave 5', 5], ['Wave 10', 10], ['Wave 15', 15], ['Wave 20', 20], ['Wave 30', 30], ['Wave 50', 50]].map((x, i) => (i ? [...x, 'You win after wave ' + x[1]] : x))],
    ['rest', 'night', 'Break between waves', 8, [['12 seconds', 12], ['3 seconds', 3, 'Hardly a break'], ['30 seconds', 30], ['A minute', 60]]],
    ['cash', 'night', 'Points to start with', 8, [['None', 0], ['1,000', 1000], ['5,000', 5000], ['25,000', 25000, 'You start rich']]],
    ['pts', 'night', 'Points', 8, [['Normal', 1], ['Half', 0.5, 'Points count half'], ['Double', 2, 'Double points'], ['Five times', 5, 'Points count five times']]],
    ['door', 'night', 'Doors', 2, [['Locked', 0], ['All open', 1, 'Every door is open']]],
  ];
  const BY = {}; for (const o of OPTS) BY[o[0]] = o;
  const GROUPS = [['dead', 'The dead'], ['guns', 'Weapons'], ['you', 'You'], ['night', 'The night']];
  const val = (R, k) => BY[k][4][R[k] || 0][1], clean = (R) => { const o = {}; for (const [k, , , , L] of OPTS) { const i = Math.floor(+(R || {})[k]) || 0; if (i > 0 && i < L.length) o[k] = i; } return o; };

  // ---------- the code: one number in a mixed base, a check on it, written in 32 letters nobody mixes up ----------
  const AB = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', VER = 'D';
  const check = (n) => { let h = 7n; while (n > 0n) { h = (h * 131n + (n & 1023n) + 3n) % 1021n; n >>= 10n; } return h; };
  function encode(rules) {
    const R = clean(rules); let n = 0n; for (let i = OPTS.length - 1; i >= 0; i--) n = n * BigInt(OPTS[i][3]) + BigInt(R[OPTS[i][0]] || 0);
    let m = n * 1024n + check(n), s = ''; do { s = AB[Number(m % 32n)] + s; m /= 32n; } while (m > 0n); return (VER + s.padStart(3, AB[0])).replace(/(.{4})(?=.)/g, '$1-');
  }
  function decode(code) {
    const s = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); if (s.length < 4 || s.length > 30 || s[0] !== VER) return null; let m = 0n; for (const c of s.slice(1)) { const i = AB.indexOf(c); if (i < 0) return null; m = m * 32n + BigInt(i); }
    let n = m / 1024n; if (check(n) !== m % 1024n) return null; const R = {}; for (const [k, , , size, L] of OPTS) { const i = Number(n % BigInt(size)); n /= BigInt(size); if (i >= L.length) return null; if (i) R[k] = i; } return n > 0n ? null : R;
  }

  // ---------- in words ----------
  function words(R) {
    R = clean(R); const they = [], out = []; const w = (k) => R[k] && BY[k][4][R[k]][2];
    for (const k of ['size', 'spd', 'hp', 'cnt', 'head', 'dmg']) if (w(k)) they.push(w(k));
    const who = R.who ? BY.who[4][R.who][0] + ' come' : ''; if (who) out.push(who); if (they.length) { const l = they.pop(); out.push(`${who ? 'They' : 'The dead'} ${they.length ? they.join(', ') + ' and ' : ''}${l}`); }
    for (const [k] of OPTS) if (!['map', 'who', 'size', 'spd', 'hp', 'cnt', 'head', 'dmg'].includes(k) && w(k)) out.push(w(k));
    return out.length ? out.join('. ') + '.' : 'Everything is as it always is. Change something.';
  }
  // rules that make the others pointless are said out loud
  const note = (R) => (val(R, 'gun') && !R.box && !R.wall ? 'With a fixed weapon there is no Mystery Box and nothing on the walls.' : '');

  // ====================================================================================================================
  // Rule sets that come with the game
  // ====================================================================================================================
  const by = (o) => { const R = {}; for (const k in o) { const i = BY[k][4].findIndex((x) => x[1] === o[k]); if (i > 0) R[k] = i; } return R; };
  const PRE = [
    ['Dolls', by({ size: 0.5, spd: 1.3, cnt: 3, hp: 0.25, gun: '@melee', reg: 'kill' })],
    ['The far side of the moon', by({ map: 'town', grav: 0.17, size: 1.75, spd: 0.7, gun: 'shotgun', ammo: 'spare' })],
    ['Glass', by({ php: 0.25, hp: 0.25, spd: 1.7, dmg: 2, gun: 'revolver', reg: 'none' })],
    ['Hands', by({ who: 'hand', cnt: 3, gun: 'dbarrel', ammo: 'mag', size: 1.75 })],
    ['Visiting day', by({ boss: 1, cnt: 0.5, cash: 5000, pts: 2, php: 2 })],
    ['Something in the fog', by({ air: 'fog', who: 'stalker', cnt: 0.5, ammo: 'tight', gun: 'sniper', pspd: 0.78 })],
    ['Shooting range', by({ dmg: 0, ammo: 'mag', gun: '@spin', cnt: 2, door: 1 })],
    ['Last stand', by({ wave: 20, end: 30, cash: 25000, php: 2, reg: 'fast', door: 1 })],
  ];

  // ====================================================================================================================
  // What the match does with them
  // ====================================================================================================================
  function mode(code) {
    const R = decode(code) || {}, v = (k) => val(R, k), gun = v('gun'), sv = SS.Save.data.custom || {}, nm = (sv.own || []).find((x) => x[1] === code) || PRE.find((x) => encode(x[1]) === code || encode(Object.assign({}, x[1], { map: R.map })) === code);
    return { id: 'custom', name: nm ? nm[0] : 'Custom game', icon: '✎', coins: 0, unranked: true, custom: true, rules: encode(R), R, noBox: !!gun || !v('box'), noWall: !!gun || !v('wall'), noForge: !!gun || !v('forge'), noMarket: !!gun, desc: words(R),
      cu: { hp: v('hp'), spd: v('spd'), size: v('size'), head: v('head'), php: v('php'), pspd: v('pspd'), grav: v('grav'), pts: v('pts'), hit: v('hit'), reg: v('reg') } };
  }
  const ODD = ['hand', 'dummy', 'digger', 'stitcher', 'vigil', 'stalker'];
  RM.R.custom = class extends RM.Rule {
    constructor(g) { super(g); const R = this.R = this.m.R, v = (k) => val(R, k); this.o = {}; for (const [k] of OPTS) this.o[k] = v(k); this.breakT = this.o.rest; this.noRegen = this.o.reg === 'none' || this.o.reg === 'kill'; this.sT = 15; this.fog0 = [g.scene.fog.near]; }
    start() {
      const g = this.g, o = this.o, p = g.player; if (o.cash) g.points += o.cash; if (o.wave > 1) g.wave = o.wave - 1;
      if (o.php !== 1) { p.maxHp = Math.max(10, Math.round(p.maxHp * o.php)); p.hp = p.maxHp; }
      if (o.door) for (const d of g.doors) if (!d.open) { d.open = true; g.clearTile(d.c, d.r); if (g.town && g.town.openDoor) g.town.openDoor(d); }
      if (o.gun === '@melee') this.list = Object.keys(SS.WEAPONS).filter((k) => SS.WEAPONS[k].melee).sort(() => Math.random() - 0.5); else if (o.gun[0] === '@') this.list = GUNS.slice().sort(() => Math.random() - 0.5);
      if (this.list) this.type = this.list[0]; else if (o.gun) this.type = o.gun; if (this.type) this.keep(this.type, this.rar()); this.air(); setTimeout(() => { if (!g.over && !g.wave || g.wave === o.wave - 1) g.message(this.m.name.toUpperCase(), words(this.R).split('. ').slice(0, 3).join('. ').replace(/\.?$/, '.'), true); }, 2600);
    }
    rar() { return Math.min(4, Math.floor(Math.max(0, this.g.wave) / 3)); }
    next(say) { const L = this.list; this.i = ((this.i || 0) + 1) % L.length; this.type = L[this.i]; this.keep(this.type, this.rar()); if (say) { this.g.toast(SS.WEAPONS[this.type].name.toUpperCase()); SS.Audio.power(); } }
    count(w) { return clamp(Math.round(this.g.waveCount(w) * this.o.cnt), 1, 260); }
    rate() { return this.o.cnt > 1.5 ? 0.6 : this.o.cnt > 1 ? 0.8 : 1; }
    boss(w) { const n = this.o.boss, g = this.g; if (this.o.who) g.forceBrute = false; return n && w % n === 0 ? g.nextBoss() : null; }
    who() { const w = this.o.who, g = this.g; if (!w) return ''; if (w !== '@odd') return w; for (let i = 0; i < 6; i++) { const t = pick(ODD), n = g.zombies.filter((z) => z.type === t && z.state !== 'dead').length; if (n < (t === 'stitcher' || t === 'vigil' ? 2 : t === 'hand' ? 8 : 5) && !(t === 'digger' && g.town && g.town.noDirt)) return t; } return 'stalker'; }
    mutator() { const c = this.o.curse; if (c !== '@roll') return c || null; let m; do m = pick(CURSE); while (m === this.last); return (this.last = m); }
    hurt(d) { return this.o.dmg === 1 ? d : Math.min(1e6, d * this.o.dmg); }
    kill(z) { if (this.o.reg !== 'kill') return; const p = this.g.player; if (!this.g.isOut()) p.hp = Math.min(p.maxHp, p.hp + (z.boss ? 0.5 : 0.09) * p.maxHp); }
    air() { const F = this.g.scene.fog; if (this.o.air === 'fog') { F.far = Math.min(F.far, 11); F.near = Math.min(this.fog0[0], 0.6); } else if (this.o.air === 'dark') F.far = Math.min(F.far, 26); }
    waveStart(n) { this.air(); const w = this.g.weapon; if (n > 1 && (this.o.gun === '@wave' || this.o.gun === '@melee')) this.next(true); else if (this.type) this.keep(this.type, this.rar()); if (this.type && w && w.rar < this.rar()) { this.g.weapon.rar = this.rar(); this.g.equipModel(); } if (this.o.ammo === 'tight') this.fill(); }
    fill() { for (const w of this.g.player.weapons) if (w && SS.wdef(w).mag) { w.mag = SS.wdef(w).mag; w.reserve = 0; } }
    waveClear(n) { this.air(); if (this.o.end && n >= this.o.end && !this.g.over) this.g.winMatch('YOU WON', `${n === this.o.end ? `${n} waves` : `Wave ${n}`}, by your own rules.`); }
    update(dt) {
      const g = this.g, o = this.o; if (o.air) this.air(); if (g.over) return; if (this.list && o.gun === '@spin' && g.phase === 'wave' && !g.isOut() && (this.sT -= dt) <= 0) { this.sT = 15; this.next(true); } if (this.type) this.keep(this.type, this.rar());
      if (o.ammo) for (const w of g.player.weapons) { if (!w || !w.max) continue; if (o.ammo === 'tight') w.reserve = 0; else w.reserve = w.max; if (o.ammo === 'mag') w.mag = Math.max(w.mag, SS.wdef(w).mag); }
      if (o.air === 'dark') { this.dim(0.1); for (const l of g.lamps) if (!l.fire) l.l.intensity *= 0.3; }
      if (o.reg === 'fast' && !g.isOut()) { const p = g.player; if (p.regenT > 1.5) p.hp = Math.min(p.maxHp, p.hp + 0.25 * p.maxHp * dt); }
    }
    row() { return this.g.won ? ['Your rules', 'Won'] : null; }
  };
  // every mode that is not simply in the list: the Nightly Run, custom games, and what later files add ({ id: (opts, net) => mode })
  const X = SS.XMODES = SS.XMODES || {}; X.nightly = (o, net) => (SS.Nightly && !net ? SS.Nightly.mode : null); X.custom = (o) => mode(o.rules || current());
  SS.modeFor = (o, net) => (X[o.mode] && X[o.mode](o, net)) || SS.MODES.find((x) => x.id === o.mode) || SS.MODES[0];

  // ====================================================================================================================
  // The page
  // ====================================================================================================================
  const store = () => { const s = SS.Save.data; if (!s.custom || typeof s.custom !== 'object') s.custom = { cur: '', own: [] }; if (!Array.isArray(s.custom.own)) s.custom.own = []; return s.custom; };
  const current = () => { const c = store().cur; return decode(c) ? c : encode(PRE[0][1]); };
  const mapOf = (id) => SS.MAPS.find((m) => m.id === id), open = (m) => (SS.Save.data.bestWave || 0) >= m.unlock;
  const link = (code) => location.origin + location.pathname + '?rules=' + code.replace(/-/g, '');
  let grp = 'dead', where = '';
  function render(body, api) {
    const S = store(); let R = decode(current()); const guest = SS.Net && SS.Net.active && !SS.Net.isHost;
    const mapId = () => MAPS[(R.map || 0) - 1] || (mapOf(where) && where) || ((SS.Save.data.last || {}).map && mapOf(SS.Save.data.last.map) ? SS.Save.data.last.map : 'mansion');
    const set = (r) => { R = clean(r); S.cur = encode(R); SS.Save.save(); };
    const row = ([k, , name, , L]) => { const i = R[k] || 0; return `<div class="cg-r${i ? ' ch' : ''}" data-k="${k}"><span id="cg-${k}">${name}</span><div role="group" aria-labelledby="cg-${k}"><button data-d="-1" aria-label="${name}: the one before">‹</button><b aria-live="polite">${L[i][0]}</b><button data-d="1" aria-label="${name}: the next one">›</button></div></div>`; };
    const ch = (g) => OPTS.filter((o) => o[1] === g && R[o[0]]).length;
    body.innerHTML = `<div class="cg"><div class="cg-main"><div class="cg-pre"><small>Start from</small>${PRE.map(([n], i) => `<button data-pre="${i}">${n}</button>`).join('')}<button data-roll>Surprise me</button><button data-reset>Normal rules</button></div>
        <div class="cg-tabs" role="tablist">${GROUPS.map(([g, n]) => `<button role="tab" data-g="${g}" aria-selected="${g === grp}" class="${g === grp ? 'on' : ''}">${n}<i></i></button>`).join('')}</div><div class="cg-rows" id="cgRows"></div></div>
      <aside class="cg-side"><div class="cg-map"><button data-m="-1" aria-label="The map before">‹</button><div><small></small><b></b><label><input type="checkbox"> Keep the map in the code</label></div><button data-m="1" aria-label="The next map">›</button></div>
        <p class="cg-words"></p><div class="cg-code"><small>Your code</small><output></output><div><button data-copy="code">Copy code</button><button data-copy="link">Copy link</button></div></div>
        <form class="cg-in"><input placeholder="Somebody gave you a code?" maxlength="60" spellcheck="false" autocomplete="off" aria-label="A code"><button>Use it</button></form><p class="cg-msg" role="status"></p>
        ${guest ? '<p class="tip">The host picks the rules.</p>' : `<button class="btn go cg-go">${SS.Net && SS.Net.active ? 'Everybody in' : 'Start'}</button>`}<p class="cg-note">Custom games are for fun: no coins, no XP, and no records.</p>
        <div class="cg-own"></div></aside></div>`;
    const q = (s) => body.querySelector(s), msg = (t, bad) => { const e = q('.cg-msg'); e.textContent = t; e.className = 'cg-msg' + (bad ? ' bad' : ' ok'); };
    const own = () => { const code = encode(R), has = S.own.some((x) => x[1] === code); q('.cg-own').innerHTML = `<h4>Yours</h4>${S.own.map(([n, c], i) => `<div class="${c === code ? 'on' : ''}"><button data-own="${i}">${esc(n)}</button><button data-del="${i}" aria-label="Throw ${esc(n)} away">×</button></div>`).join('')}${has || S.own.length >= 12 ? '' : `<form data-save><input maxlength="24" placeholder="Give these rules a name" aria-label="A name for these rules"><button>Keep</button></form>`}`; };
    const paint = () => {
      const code = encode(R), m = mapOf(mapId()), lock = !open(m), n = note(R); q('.cg-code output').textContent = code; q('.cg-words').textContent = words(R) + (n ? ' ' + n : ''); const M = q('.cg-map'); M.style.backgroundImage = `linear-gradient(180deg, rgba(6,4,4,.1), rgba(6,4,4,.86)), url(${(SS.Sky && SS.Sky.card(m.id, 2)) || ''})`; M.querySelector('b').textContent = m.name; M.querySelector('small').textContent = lock ? `Opens at wave ${m.unlock}` : 'Map'; M.querySelector('input').checked = !!R.map;
      body.querySelectorAll('[data-g]').forEach((b) => { const c = ch(b.dataset.g); b.lastElementChild.textContent = c || ''; b.classList.toggle('on', b.dataset.g === grp); b.setAttribute('aria-selected', b.dataset.g === grp); });
      const go = q('.cg-go'); if (go) { go.disabled = lock; go.textContent = lock ? `Reach wave ${m.unlock} first` : SS.Net && SS.Net.active ? 'Everybody in' : 'Start'; } own();
    };
    const rows = () => { $('cgRows').innerHTML = OPTS.filter((o) => o[1] === grp).map(row).join(''); };
    const all = () => { rows(); paint(); };
    body.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => { grp = b.dataset.g; SS.Audio.uiClick(); all(); }));
    $('cgRows').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'), r = e.target.closest('.cg-r'); if (!r) return; const k = r.dataset.k, L = BY[k][4], d = b ? +b.dataset.d : 1, i = ((R[k] || 0) + d + L.length) % L.length; if (i) R[k] = i; else delete R[k]; set(R); SS.Audio.uiClick(); const t = r.querySelector('b'); t.textContent = L[i][0]; r.classList.toggle('ch', !!i); t.classList.remove('mv'); void t.offsetWidth; t.style.setProperty('--d', d); t.classList.add('mv'); paint(); });
    q('.cg-map').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; const i = (MAPS.indexOf(mapId()) + +b.dataset.m + MAPS.length) % MAPS.length; where = MAPS[i]; if (R.map) { R.map = i + 1; set(R); } SS.Audio.uiClick(); paint(); });
    q('.cg-map input').addEventListener('change', (e) => { const id = mapId(); if (e.target.checked) R.map = MAPS.indexOf(id) + 1; else { where = id; delete R.map; } set(R); paint(); });
    body.querySelectorAll('[data-pre]').forEach((b) => b.addEventListener('click', () => { const p = PRE[+b.dataset.pre]; set(p[1]); SS.Audio.uiClick(); msg(p[0]); all(); }));
    q('[data-reset]').addEventListener('click', () => { const m = R.map; set(m ? { map: m } : {}); SS.Audio.uiClick(); msg(''); all(); });
    q('[data-roll]').addEventListener('click', () => { const r = {}; if (R.map) r.map = R.map; const L = OPTS.filter((o) => !['map', 'wall', 'forge', 'box', 'wave', 'end', 'cash', 'rest', 'pts'].includes(o[0])).sort(() => Math.random() - 0.5).slice(0, 4 + ((Math.random() * 3) | 0)); for (const o of L) r[o[0]] = 1 + ((Math.random() * (o[4].length - 1)) | 0); if (val(r, 'dmg') > 100 && val(r, 'php') > 1) delete r.php; set(r); if (SS.Audio.boxTick) SS.Audio.boxTick(); else SS.Audio.uiClick(); msg(''); all(); });
    const copy = (t, what) => { const ok = () => msg(what + ' copied.'), no = () => msg('Copying is blocked here. Select the code and copy it yourself.', true); try { navigator.clipboard.writeText(t).then(ok, no); } catch (e) { no(); } };
    body.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => { SS.Audio.uiClick(); const c = encode(R); if (b.dataset.copy === 'code') copy(c, 'Code'); else copy(link(c), 'Link'); }));
    q('.cg-in').addEventListener('submit', (e) => { e.preventDefault(); const i = e.target.firstElementChild, t = i.value.trim(), m = t.match(/rules=([0-9A-Za-z-]+)/), r = decode(m ? m[1] : t); if (!t) return; if (!r) { SS.Audio.deny(); msg('That is not one of our codes. Check it letter by letter.', true); return; } set(r); i.value = ''; SS.Audio.uiClick(); msg('Those rules are in.'); all(); });
    q('.cg-own').addEventListener('submit', (e) => { e.preventDefault(); const n = e.target.firstElementChild.value.replace(/[<>&"]/g, '').trim().slice(0, 24); if (!n) return; S.own.push([n, encode(R)]); SS.Save.save(); SS.Audio.uiClick(); own(); });
    q('.cg-own').addEventListener('click', (e) => { const a = e.target.closest('[data-own]'), d = e.target.closest('[data-del]'); if (a) { set(decode(S.own[+a.dataset.own][1]) || {}); SS.Audio.uiClick(); msg(S.own[+a.dataset.own][0]); all(); } else if (d) { S.own.splice(+d.dataset.del, 1); SS.Save.save(); SS.Audio.uiClick(); own(); } });
    const go = q('.cg-go'); if (go) go.addEventListener('click', () => api.start(mapId(), encode(R))); all();
  }
  // a link with rules in it (…?rules=D4K2…): js/main.js opens the page with them
  function fromLink() { const m = /[?&]rules=([0-9A-Za-z-]+)/.exec(location.search); if (!m) return false; try { history.replaceState(null, '', location.pathname); } catch (e) { /* a file, not a page */ } const r = decode(m[1]); if (!r) return false; store().cur = encode(r); SS.Save.save(); return true; }

  SS.Custom = { OPTS, PRE, encode, decode, words, mode, render, current, fromLink, link };
})(window.SS);
