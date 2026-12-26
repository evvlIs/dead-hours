// Rank, daily contracts and medals: the reasons to play one more match.
// - Rank: everything you do in a match earns XP (kills, headshots, waves, doors, perks, the quest, medals...). 50 ranks in
//   ten tiers, each tier with its own emblem; every rank pays coins and every fifth a chest key (a free chest in the Shop).
//   At rank 50 you can prestige, ten times (js/prestige.js). In the save that is prog.circle: 1 is no prestige yet, 11 the last.
// - Contracts: three a day (easy, medium, hard; the same for everyone that day; one reroll) and one a week. Finishing a
//   contract every day keeps a streak going; a streak raises what contracts pay, and every 7th day brings a key. The first
//   match of the day earns double XP.
// - Medals: pop up in a match for multi-kills, headshot runs, long shots, close calls, waves without a scratch...
// Everything lives in the save (SS.Save.data.prog), so it follows you through the cloud save too.
(function (SS) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  let uid = 0; // gradient ids: unique on the page

  // ---------- dates (local time) and a seeded random ----------
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const weekStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); // Monday
  const weekKey = () => 'w' + dayKey(weekStart());
  const prevDay = (k) => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1)); };
  const toMidnight = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; };
  const toMonday = () => { const n = new Date(), s = weekStart(n); return new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7) - n; };
  const left = (ms) => { const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60; return h >= 48 ? `${Math.floor(h / 24)} days` : h >= 24 ? `1 day ${h - 24} h` : h ? `${h} h ${m} min` : `${Math.max(1, m)} min`; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const seeded = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];

  // ---------- ranks ----------
  const MAX_RANK = 50, ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']; // (a circle more is a prestige: js/prestige.js)
  const TIERS = ['Fresh Meat', 'Gravedigger', 'Lantern Bearer', 'Bone Collector', 'Corpse Hunter', 'Night Stalker', 'Grim Warden', 'Reaper', 'Deathless', 'Lord of the Dead Hours'];
  const need = (r) => 500 + 125 * (r - 1); // XP from rank r to the next
  const tierOf = (r) => Math.min(9, Math.floor((r - 1) / 5));
  const rankName = (r) => `${TIERS[tierOf(r)]} ${ROMAN[((r - 1) % 5) + 1]}`;
  const bonus = (c) => 1 + 0.1 * ((c || 1) - 1); // every prestige: 10% more XP and coins
  const rankCoins = (r, c) => Math.round((100 + 10 * r) * bonus(c));
  const rankKeys = (r) => (r === MAX_RANK ? 3 : r % 5 === 0 ? 1 : 0);

  // what a match pays in XP
  const XP = { kill: 10, head: 5, melee: 5, boss: 100, door: 30, perk: 30, box: 15, wall: 15, loot: 15, secret: 300, quest: 100, free: 500, forge: 250, revive: 50 };
  const PAY = [{ c: 150, xp: 400 }, { c: 300, xp: 800 }, { c: 500, xp: 1400 }]; // easy, medium, hard
  const WEEK_PAY = { c: 1000, xp: 2500, keys: 2 }, SWEEP = { c: 250, xp: 500 };
  const TIER_NAME = ['Easy', 'Medium', 'Hard'];
  const streakMul = (s) => 1 + 0.1 * (Math.min(Math.max(s, 1), 6) - 1); // day 1: ×1 ... day 6 and on: ×1.5

  // ---------- the save ----------
  const FRESH = () => ({ v: 1, rank: 1, xp: 0, circle: 1, total: 0, keys: 0, medals: {}, day: '', daily: [], rr: '', swept: '', streak: 0, last: '', week: '', weekly: null, dbl: '', seen: '' });
  function data() {
    const s = SS.Save.data;
    if (!s.prog || typeof s.prog !== 'object') s.prog = FRESH();
    else if (s.prog.v !== 1) s.prog = Object.assign(FRESH(), s.prog, { v: 1 });
    if (!s.prog.medals) s.prog.medals = {};
    return s.prog;
  }

  // ---------- medals ----------
  // c: its metal (0 iron, 1 silver, 2 gold, 3 blood); g: what is drawn on it
  const MEDALS = [
    { id: 'first', name: 'First Blood', desc: 'The first kill of the match.', xp: 10, c: 0, g: 'drop' },
    { id: 'double', name: 'Double Kill', desc: 'Two kills, each within 1.5 seconds of the last.', xp: 20, c: 0, g: 'n2' },
    { id: 'triple', name: 'Triple Kill', desc: 'Three kills like that.', xp: 40, c: 1, g: 'n3' },
    { id: 'massacre', name: 'Massacre', desc: 'Five kills like that.', xp: 90, c: 2, g: 'massacre' },
    { id: 'bloodbath', name: 'Bloodbath', desc: 'Ten kills like that.', xp: 250, c: 3, g: 'bloodbath' },
    { id: 'collat', name: 'Collateral', desc: 'Two or more with a single shot.', xp: 50, c: 1, g: 'collat' },
    { id: 'sharp', name: 'Sharpshooter', desc: 'Five headshot kills in a row.', xp: 60, c: 1, g: 'cross' },
    { id: 'deadeye', name: 'Deadeye', desc: 'Fifteen headshot kills in a row.', xp: 220, c: 3, g: 'eye' },
    { id: 'long', name: 'Long Shot', desc: 'A kill from more than 30 metres away.', xp: 40, c: 1, g: 'long' },
    { id: 'close', name: 'Close Call', desc: 'A kill with less than a fifth of your health left.', xp: 40, c: 1, g: 'heart' },
    { id: 'carver', name: 'Carver', desc: 'Five melee or knife kills in a row.', xp: 60, c: 1, g: 'blade' },
    { id: 'lights', name: 'Lights Out', desc: 'Kill the last one of a wave.', xp: 25, c: 0, g: 'candle' },
    { id: 'giant', name: 'Giant Slayer', desc: 'Kill a boss.', xp: 150, c: 2, g: 'horns' },
    { id: 'untouched', name: 'Untouched', desc: 'Clear a wave (wave 3 or later) without being hit.', xp: 100, c: 2, g: 'shield' },
    { id: 'rampage', name: 'Rampage', desc: '25 kills without being hit.', xp: 120, c: 2, g: 'flame' },
    { id: 'unstop', name: 'Unstoppable', desc: '75 kills without being hit.', xp: 400, c: 3, g: 'crown' },
    { id: 'saviour', name: 'Lifesaver', desc: 'Revive a teammate.', xp: 60, c: 1, g: 'medic' },
    { id: 'daylight', name: 'Daylight', desc: 'Win a night: live till dawn, or see the last of the Boss Parade.', xp: 700, c: 3, g: 'sun' },
  ];
  const MEDAL = {}; MEDALS.forEach((m) => (MEDAL[m.id] = m));

  // ---------- contracts ----------
  // goal: [easy, medium, hard] (null: not at that level); max: the best of one match counts instead of a running total
  const CLS = { pistol: 'a pistol or revolver', smg: 'an SMG', shotgun: 'a shotgun', rifle: 'a rifle', sniper: 'a sniper rifle', lmg: 'a machine gun' };
  const WCLS = { pistol: 'pistol', revolver: 'pistol', smg: 'smg', shotgun: 'shotgun', dbarrel: 'shotgun', rifle: 'rifle', battle: 'rifle', lmg: 'lmg', sniper: 'sniper' };
  const mapsOpen = () => { const s = SS.Save.data; return SS.MAPS.filter((m) => (s.bestWave || 0) >= m.unlock).map((m) => m.id); };
  const mapName = (id) => (SS.MAPS.find((m) => m.id === id) || { name: id }).name;
  const modeName = (id) => (SS.MODES.find((m) => m.id === id) || { name: id }).name;
  const isMedal = (e, ...ids) => e.k === 'medal' && ids.includes(e.id);
  const CT = {
    kill: { goal: [100, 250, 600], text: (c) => `Kill ${fmt(c.goal)} zombies`, on: (e) => (e.k === 'kill' ? 1 : 0) },
    head: { goal: [30, 80, 200], text: (c) => `Get ${c.goal} headshot kills`, on: (e) => (e.k === 'kill' && e.head ? 1 : 0) },
    cls: { goal: [50, 120, 300], arg: (R, t) => pick(R, t === 0 ? ['pistol', 'smg', 'shotgun', 'rifle'] : ['pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'lmg']), text: (c) => `Kill ${c.goal} zombies with ${CLS[c.a]}`, on: (e, c) => (e.k === 'kill' && e.wc === c.a ? 1 : 0) },
    melee: { goal: [20, 60, 150], text: (c) => `Kill ${c.goal} zombies with a melee weapon or the knife`, on: (e) => (e.k === 'kill' && e.wc === 'melee' ? 1 : 0) },
    wonder: { goal: [null, 40, 100], text: (c) => `Kill ${c.goal} zombies with a wonder weapon`, on: (e) => (e.k === 'kill' && e.wc === 'wonder' ? 1 : 0) },
    gib: { goal: [10, 25, 60], text: (c) => `Blow ${c.goal} zombies apart`, on: (e) => (e.k === 'kill' && e.over ? 1 : 0) },
    gore: { goal: [15, 40, 100], text: (c) => `Tear an arm or a leg off ${c.goal} zombies`, on: (e) => (e.k === 'gore' ? 1 : 0) },
    runner: { goal: [30, 80, 200], text: (c) => `Kill ${c.goal} runners`, on: (e) => (e.k === 'kill' && e.ty === 'runner' ? 1 : 0) },
    brute: { goal: [2, 6, 15], text: (c) => `Kill ${c.goal} brutes`, on: (e) => (e.k === 'kill' && e.ty === 'brute' ? 1 : 0) },
    boss: { goal: [1, 2, 5], text: (c) => (c.goal === 1 ? 'Kill a boss' : `Kill ${c.goal} bosses`), on: (e) => (e.k === 'kill' && e.boss ? 1 : 0) },
    wave: { max: true, goal: [8, 13, 18], text: (c) => `Reach wave ${c.goal}`, on: (e) => (e.k === 'wave' ? e.n : 0) },
    wmap: { max: true, goal: [6, 10, 15], arg: (R) => pick(R, mapsOpen()), text: (c) => `Reach wave ${c.goal} on ${mapName(c.a)}`, on: (e, c) => (e.k === 'wave' && e.map === c.a ? e.n : 0) },
    wmode: { max: true, goal: [6, 9, 13], arg: (R) => pick(R, ['chaos', 'gungame', 'headhunter', 'blitz', 'hardcore', 'pact', 'followed', 'lastbullet', 'borrowed', 'candle', 'butchery']), text: (c) => `Reach wave ${c.goal} in ${modeName(c.a)}`, on: (e, c) => (e.k === 'wave' && e.mode === c.a ? e.n : 0) },
    win: { goal: [null, 1, 2], text: (c) => (c.goal === 1 ? 'Win a night: Till Dawn or Boss Parade' : `Win ${c.goal} nights: Till Dawn or Boss Parade`), on: (e) => (e.k === 'win' ? 1 : 0) },
    points: { max: true, goal: [8000, 20000, 45000], text: (c) => `Earn ${fmt(c.goal)} points in one match`, on: (e) => (e.k === 'points' ? e.n : 0) },
    medals: { goal: [15, 40, 90], text: (c) => `Earn ${c.goal} medals`, on: (e) => (e.k === 'medal' ? 1 : 0) },
    multi: { goal: [3, 8, 15], text: (c) => `Get ${c.goal} Triple Kills`, on: (e) => (isMedal(e, 'triple') ? 1 : 0) },
    heads5: { goal: [1, 3, 6], text: (c) => (c.goal === 1 ? 'Earn a Sharpshooter medal (5 headshot kills in a row)' : `Earn ${c.goal} Sharpshooter medals (5 headshot kills in a row)`), on: (e) => (isMedal(e, 'sharp') ? 1 : 0) },
    chain: { max: true, goal: [10, 20, 35], text: (c) => `Build a kill chain of ${c.goal}`, on: (e) => (e.k === 'chain' ? e.n : 0) },
    clean: { goal: [1, 3, 6], text: (c) => (c.goal === 1 ? 'Clear a wave without being hit (wave 3 or later)' : `Clear ${c.goal} waves without being hit (wave 3 or later)`), on: (e) => (isMedal(e, 'untouched') ? 1 : 0) },
    rampage: { goal: [null, 1, 3], text: (c) => (c.goal === 1 ? 'Kill 25 in a row without being hit' : `Kill 25 in a row without being hit, ${c.goal} times`), on: (e) => (isMedal(e, 'rampage') ? 1 : 0) },
    doors: { goal: [3, 6, 12], text: (c) => `Buy ${c.goal} doors open`, on: (e) => (e.k === 'door' ? 1 : 0) },
    perks: { goal: [3, 6, 12], text: (c) => `Drink ${c.goal} perks`, on: (e) => (e.k === 'perk' ? 1 : 0) },
    box: { goal: [3, 6, 12], text: (c) => `Try your luck at the Mystery Box ${c.goal} times`, on: (e) => (e.k === 'box' ? 1 : 0) },
    loot: { goal: [3, 6, 12], text: (c) => `Pick up ${c.goal} power-ups`, on: (e) => (e.k === 'loot' ? 1 : 0) },
    quest: { goal: [1, 3, 5], text: (c) => (c.goal === 1 ? 'Wake The Witching Hour' : `Get ${c.goal} steps into The Witching Hour's quest`), on: (e) => (e.k === 'quest' ? 1 : 0) },
  };
  // the week's contract: one of these, the same for everyone that week
  const WEEKLY = [
    { t: 'kill', goal: 2000 }, { t: 'head', goal: 600 }, { t: 'wave', goal: 22 }, { t: 'medals', goal: 200 }, { t: 'boss', goal: 20 },
    { t: 'daily', goal: 12 }, { t: 'forge', goal: 1 }, { t: 'matches', goal: 15 }, { t: 'gib', goal: 250 }, { t: 'clean', goal: 15 },
  ];
  const CTW = { // (the weekly contract's own kinds)
    daily: { text: (c) => `Finish ${c.goal} daily contracts`, on: (e) => (e.k === 'contract' ? 1 : 0) },
    forge: { text: () => 'Forge a weapon in The Witching Hour', on: (e) => (e.k === 'forge' ? 1 : 0) },
    matches: { text: (c) => `Play ${c.goal} matches (wave 5 or later)`, on: (e) => (e.k === 'match' && e.wave >= 5 ? 1 : 0) },
  };
  const def = (c) => CTW[c.t] || CT[c.t];
  const conText = (c) => { const T = def(c); return T ? T.text(c) : '?'; };

  function makeContract(R, tier, used) {
    const ids = Object.keys(CT).filter((k) => CT[k].goal[tier] != null && !used.has(k));
    const id = pick(R, ids); used.add(id);
    const c = { t: id, tier, goal: CT[id].goal[tier], n: 0, done: false };
    if (CT[id].arg) c.a = CT[id].arg(R, tier);
    return c;
  }
  const rollDaily = (day) => { const R = seeded(hash('dead-hours/daily/' + day)), used = new Set(); return [0, 1, 2].map((t) => makeContract(R, t, used)); };
  const rollWeekly = (wk) => { const w = WEEKLY[hash('dead-hours/weekly/' + wk) % WEEKLY.length]; return { t: w.t, tier: 3, goal: w.goal, n: 0, done: false }; };
  // a new day brings new contracts, a new week a new weekly one
  function ensure() {
    const P = data(), d = dayKey(), w = weekKey(); let ch = false;
    if (P.day !== d || !Array.isArray(P.daily) || P.daily.length !== 3) { P.day = d; P.daily = rollDaily(d); P.swept = ''; ch = true; }
    if (P.week !== w || !P.weekly) { P.week = w; P.weekly = rollWeekly(w); ch = true; }
    if (ch) SS.Save.save();
    return P;
  }
  const streakNow = (P) => { const d = dayKey(); return P.last === d || P.last === prevDay(d) ? P.streak : 0; };

  // ---------- pictures: rank emblems, medals, contract seals (SVG drawn here) ----------
  const svg = (inner, size, cls) => `<svg class="${cls}" viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`;
  const star = (n, R, r) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ',' + (Math.sin(a) * q).toFixed(1); } return d + 'Z'; };
  const skull = (f, h, s = 1, x = 0, y = 0) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,-16C-10,-16 -15,-9 -15,-1C-15,5 -12,8 -10,10L-10,16L10,16L10,10C12,8 15,5 15,-1C15,-9 10,-16 0,-16Z" fill="${f}"/><ellipse cx="-5.5" cy="0" rx="4.2" ry="4.8" fill="${h}"/><ellipse cx="5.5" cy="0" rx="4.2" ry="4.8" fill="${h}"/><path d="M0,5L-2.4,9.5L2.4,9.5Z" fill="${h}"/><path d="M-6,16V12M-2,16V12M2,16V12M6,16V12" stroke="${h}" stroke-width="1.4"/></g>`;
  const METAL = [ // light, middle, dark: rusted iron, bronze, brass, bone, silver, night steel, grave violet, gold, blood, hellfire
    ['#c8a488', '#6e5040', '#2a1a12'], ['#f0b884', '#9a6230', '#3a1e0a'], ['#f6dc90', '#aa842c', '#40300a'], ['#f6eedc', '#bcae8e', '#4e4434'], ['#f6f8fc', '#a2a6b6', '#34364a'],
    ['#c8dcff', '#4c70a8', '#0e1830'], ['#e6d6ff', '#7462a4', '#1c122e'], ['#fff2b4', '#d4a234', '#4a3206'], ['#ffc8b8', '#c41c1c', '#360303'], ['#ffe48e', '#d4961a', '#140804'],
  ];
  const SHAPE = [
    'M0,-33A33,33 0 1 1 0,33A33,33 0 1 1 0,-33Z', // a disc
    'M-28,-30L28,-30L28,-2C28,16 14,28 0,35C-14,28 -28,16 -28,-2Z', // a heater shield
    'M0,-35L30.3,-17.5L30.3,17.5L0,35L-30.3,17.5L-30.3,-17.5Z', // a hexagon
    'M0,-37L35,0L0,37L-35,0Z', // a lozenge
    'M-30,-26L-10,-26L0,-35L10,-26L30,-26L30,0C30,18 14,30 0,37C-14,30 -30,18 -30,0Z', // a crowned shield
    star(8, 37, 28), // an eight-pointed star
    'M0,-37C18,-31 30,-18 30,0C30,18 16,31 0,37C-16,31 -30,18 -30,0C-30,-18 -18,-31 0,-37Z', // a vesica
    star(12, 37, 30), // a sun
    'M-30,-26L-10,-26L0,-35L10,-26L30,-26L30,0C30,18 14,30 0,37C-14,30 -30,18 -30,0Z',
    star(16, 37, 31), // a seal
  ];
  const GLYPH = {
    drop: (lo, hi) => `<path d="M0,-19C7,-8 12,-1 12,7A12,12 0 0 1 -12,7C-12,-1 -7,-8 0,-19Z" fill="${lo}"/><path d="M-6,5A7,7 0 0 0 -2,12" stroke="${hi}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".55"/>`,
    shovel: (lo) => `<rect x="-2" y="-20" width="4" height="20" fill="${lo}"/><rect x="-7.5" y="-24" width="15" height="4.5" rx="2" fill="${lo}"/><path d="M-9,-1H9V8C9,15 4,19 0,21C-4,19 -9,15 -9,8Z" fill="${lo}"/>`,
    lantern: (lo) => `<path d="M-4.5,-21A4.5,4.5 0 0 1 4.5,-21" stroke="${lo}" stroke-width="2.6" fill="none"/><rect x="-10" y="-18" width="20" height="4.5" fill="${lo}"/><path d="M-8,-13.5H8L10,13H-10Z" fill="${lo}"/><rect x="-12.5" y="13" width="25" height="4.5" fill="${lo}"/><path d="M0,-8C3,-3 5,0 5,3.5A5,5 0 0 1 -5,3.5C-5,0 -3,-3 0,-8Z" fill="#ffb24a"/>`,
    bones: (lo) => { const b = `<rect x="-2.8" y="-17" width="5.6" height="34" rx="2" fill="${lo}"/><circle cx="-3.2" cy="-17" r="4.2" fill="${lo}"/><circle cx="3.2" cy="-17" r="4.2" fill="${lo}"/><circle cx="-3.2" cy="17" r="4.2" fill="${lo}"/><circle cx="3.2" cy="17" r="4.2" fill="${lo}"/>`; return `<g transform="rotate(45)">${b}</g><g transform="rotate(-45)">${b}</g>`; },
    hunter: (lo, hi, mid) => `<circle r="21" fill="none" stroke="${lo}" stroke-width="2.6"/><path d="M0,-27V-16M0,16V27M-27,0H-16M16,0H27" stroke="${lo}" stroke-width="3.2"/>${skull(lo, mid, 0.72)}`,
    moon: (lo) => `<path d="M0.3,-19A19,19 0 1 0 17.2,8.1A16,16 0 1 1 0.3,-19Z" fill="${lo}"/><path d="${star(5, 6.5, 2.6)}" transform="translate(11,-9)" fill="${lo}"/><path d="${star(4, 4, 1.4)}" transform="translate(15,6)" fill="${lo}"/>`,
    scythe: (lo) => `<path d="M-13,20L9,-17" stroke="${lo}" stroke-width="3.8" stroke-linecap="round"/><path d="M9,-17C-1,-25 -16,-21 -22,-8C-12,-15 -2,-16 6,-11Z" fill="${lo}"/>`,
    hood: (lo) => `<path d="M0,-21C-13,-21 -18,-7 -18,8L-13,21H13L18,8C18,-7 13,-21 0,-21Z" fill="${lo}"/><path d="M0,-12C-7,-12 -9,-5 -9,2C-9,8 -5,11 0,11C5,11 9,8 9,2C9,-5 7,-12 0,-12Z" fill="#050203"/><circle cx="-3.6" cy="1" r="1.9" fill="#ff3a2a"/><circle cx="3.6" cy="1" r="1.9" fill="#ff3a2a"/>`,
    crowned: (lo, hi, mid) => `${skull(lo, mid, 0.82, 0, 5)}<path d="M-12,-10L-13,-23L-6,-16L0,-26L6,-16L13,-23L12,-10Z" fill="${hi}" stroke="${lo}" stroke-width="1.6"/>`,
    clock: (lo, hi) => { let t = ''; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, r0 = i % 3 ? 15.5 : 13.5; t += `<line x1="${(Math.sin(a) * r0).toFixed(1)}" y1="${(-Math.cos(a) * r0).toFixed(1)}" x2="${(Math.sin(a) * 18).toFixed(1)}" y2="${(-Math.cos(a) * 18).toFixed(1)}" stroke="${hi}" stroke-width="${i % 3 ? 1.2 : 2.2}"/>`; }
      const hA = (106.5 * Math.PI) / 180, mA = (198 * Math.PI) / 180; // stopped at 3:33
      return `<circle r="21" fill="#0a0404" stroke="${hi}" stroke-width="2.6"/>${t}<line x1="0" y1="0" x2="${(Math.sin(hA) * 10).toFixed(1)}" y2="${(-Math.cos(hA) * 10).toFixed(1)}" stroke="#e02020" stroke-width="2.8" stroke-linecap="round"/><line x1="0" y1="0" x2="${(Math.sin(mA) * 15).toFixed(1)}" y2="${(-Math.cos(mA) * 15).toFixed(1)}" stroke="#e02020" stroke-width="1.8" stroke-linecap="round"/><circle r="2.2" fill="${hi}"/>`; },
  };
  const TGLYPH = ['drop', 'shovel', 'lantern', 'bones', 'hunter', 'moon', 'scythe', 'hood', 'crowned', 'clock'];
  const KIT = { SHAPE, GLYPH, TGLYPH, tierOf, svg };
  function emblem(rank, circle = 1, size = 64) {
    if (circle > 1 && SS.Prestige) return SS.Prestige.emblem(rank, circle - 1, size, KIT); // black and gold
    const t = tierOf(rank), [hi, mid, lo] = METAL[t], id = 'pge' + uid++, pips = ((rank - 1) % 5) + 1;
    let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>`
      + `<radialGradient id="${id}g"><stop offset="0" stop-color="${t >= 8 ? '#ff5a1a' : hi}" stop-opacity=".6"/><stop offset="1" stop-color="${hi}" stop-opacity="0"/></radialGradient></defs>`;
    if (t >= 5) s += `<circle r="49" fill="url(#${id}g)"/>`; // the higher tiers glow
    if (t >= 6) { const w = `<path d="M-27,-8C-37,-21 -50,-19 -50,-6C-46,-10 -42,-9 -40,-6C-46,-3 -48,3 -46,9C-42,4 -38,4 -36,6C-40,10 -40,15 -38,19C-34,13 -30,11 -26,10Z" fill="url(#${id})" stroke="${lo}" stroke-width="1.5"/>`; s += w + `<g transform="scale(-1,1)">${w}</g>`; }
    if (t >= 8) { const h = `<path d="M-15,-27C-21,-36 -19,-45 -9,-49C-13,-43 -12,-37 -6,-31Z" fill="${t === 9 ? '#2a1008' : hi}" stroke="${lo}" stroke-width="1.3"/>`; s += h + `<g transform="scale(-1,1)">${h}</g>`; }
    s += `<path d="${SHAPE[t]}" fill="url(#${id})" stroke="${lo}" stroke-width="2.6"/><path d="${SHAPE[t]}" fill="none" stroke="${hi}" stroke-opacity=".5" stroke-width="1.1" transform="scale(.85)"/>`;
    s += GLYPH[TGLYPH[t]](t === 9 ? '#1a0804' : lo, hi, mid);
    for (let i = 0; i < pips; i++) s += `<path d="M0,-3.4L3.4,0L0,3.4L-3.4,0Z" transform="translate(${((i - (pips - 1) / 2) * 8.5).toFixed(1)},42)" fill="${hi}" stroke="${lo}" stroke-width="1"/>`;
    return svg(s, size, 'pg-emb');
  }
  const MCOL = [['#ecc29a', '#8e5c34', '#2c180a'], ['#f6f8fc', '#9ea4b4', '#2c2e3a'], ['#fff0a8', '#d4a234', '#4a3206'], ['#ffb4a4', '#c41818', '#300202']];
  const MSHAPE = ['M0,-34A34,34 0 1 1 0,34A34,34 0 1 1 0,-34Z', 'M0,-36L31.2,-18L31.2,18L0,36L-31.2,18L-31.2,-18Z', star(10, 38, 31), star(14, 40, 30)];
  const MGLYPH = {
    drop: (lo) => `<path d="M0,-20C7,-9 13,-1 13,7A13,13 0 0 1 -13,7C-13,-1 -7,-9 0,-20Z" fill="#9a0a0a" stroke="${lo}" stroke-width="1.6"/><path d="M-6,5A7,7 0 0 0 -2,12" stroke="#ff9a8a" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`,
    n2: (lo, hi, mid) => skull(lo, mid, 0.62, -9, 0) + skull(lo, mid, 0.62, 9, 0),
    n3: (lo, hi, mid) => skull(lo, mid, 0.5, -13, 3) + skull(lo, mid, 0.5, 13, 3) + skull(lo, mid, 0.58, 0, -4),
    massacre: (lo, hi, mid) => `<path d="M-20,-18L16,18M20,-18L-16,18" stroke="${lo}" stroke-width="4.2" stroke-linecap="round"/><path d="M-22,-20h9v6h-9zM13,-20h9v6h-9z" fill="${lo}"/>${skull(lo, mid, 0.7)}`,
    bloodbath: (lo, hi, mid) => `${skull(lo, mid, 0.78, 0, -3)}<path d="M-8,10v8a2,2 0 0 0 4,0v-8zM3,10v12a2,2 0 0 0 4,0v-12zM-1,10v5a1.6,1.6 0 0 0 3.2,0v-5z" fill="#7a0404"/>`,
    collat: (lo, hi, mid) => `${skull(lo, mid, 0.5, -11, 2)}${skull(lo, mid, 0.5, 8, 2)}<path d="M-26,2H18" stroke="${hi}" stroke-width="2" stroke-dasharray="3 2.5"/><path d="M17,-3.2H22C26,-3.2 28,2 28,2C28,2 26,7.2 22,7.2H17Z" fill="${lo}"/>`,
    cross: (lo) => `<circle r="17" fill="none" stroke="${lo}" stroke-width="3.2"/><circle r="7" fill="none" stroke="${lo}" stroke-width="2.2"/><path d="M0,-25V-11M0,11V25M-25,0H-11M11,0H25" stroke="${lo}" stroke-width="3.2"/><circle r="2.2" fill="#b01010"/>`,
    eye: (lo, hi) => `<path d="M-24,0C-13,-15 13,-15 24,0C13,15 -13,15 -24,0Z" fill="${lo}"/><circle r="9" fill="${hi}"/><circle r="4" fill="#b01010"/><path d="M0,-13V-6M0,6V13M-13,0H-6M6,0H13" stroke="${lo}" stroke-width="1.6"/>`,
    long: (lo) => `<circle cx="12" cy="-9" r="9.5" fill="none" stroke="${lo}" stroke-width="2.6"/><circle cx="12" cy="-9" r="3" fill="#b01010"/><path d="M-22,16L5,-2" stroke="${lo}" stroke-width="2.6" stroke-dasharray="4.5 3" stroke-linecap="round"/>`,
    heart: (lo, hi) => `<path d="M0,17C-19,4 -21,-7 -15,-13C-9,-18 -2,-15 0,-9C2,-15 9,-18 15,-13C21,-7 19,4 0,17Z" fill="#8e0a0a" stroke="${lo}" stroke-width="1.6"/><path d="M1,-8L-3.5,-1L3,3L-1,11" stroke="${hi}" stroke-width="1.8" fill="none" stroke-linejoin="round"/>`,
    blade: (lo, hi) => `<path d="M-13,13L13,-17C18,-13 16,-6 11,-1L-9,17Z" fill="${lo}"/><path d="M-11,15L-20,24" stroke="${lo}" stroke-width="5" stroke-linecap="round"/><path d="M-15,9L-6,20" stroke="${lo}" stroke-width="3.2" stroke-linecap="round"/><path d="M-4,7L10,-9" stroke="${hi}" stroke-width="1.2" opacity=".6"/>`,
    candle: (lo) => `<rect x="-6" y="-3" width="12" height="22" rx="1.5" fill="${lo}"/><path d="M0,-4V-8" stroke="${lo}" stroke-width="1.6"/><path d="M0,-9C-4,-13 4,-17 0,-21C-3,-24 2,-26 1,-28" stroke="${lo}" stroke-width="1.6" fill="none" opacity=".75"/><path d="M-6,3C-3,6 -2,2 -6,9Z" fill="#7a0a0a"/>`,
    horns: (lo, hi, mid) => `<path d="M-11,-11C-20,-14 -26,-22 -24,-31C-20,-25 -15,-22 -9,-20ZM11,-11C20,-14 26,-22 24,-31C20,-25 15,-22 9,-20Z" fill="${lo}"/>${skull(lo, mid, 0.78, 0, 3)}`,
    shield: (lo, hi) => `<path d="M0,-21L17,-15V0C17,11 8,17 0,21C-8,17 -17,11 -17,0V-15Z" fill="${lo}"/><path d="M-7.5,0L-2,6L8.5,-6.5" stroke="${hi}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    flame: (lo) => `<path d="M0,-22C6,-12 15,-7 13,6C12,15 6,20 0,20C-7,20 -13,15 -13,6C-13,-3 -6,-5 -4,-13C-2,-7 0,-5 2,-3C4,-9 2,-16 0,-22Z" fill="${lo}"/><path d="M0,-2C3,3 6,5 5,10C4,14 2,16 0,16C-3,16 -5,14 -5,10C-5,6 -2,4 0,-2Z" fill="#ff7a24"/>`,
    crown: (lo, hi, mid) => `${skull(lo, mid, 0.78, 0, 5)}<path d="M-12,-10L-13,-23L-6,-16L0,-26L6,-16L13,-23L12,-10Z" fill="${lo}"/>`,
    sun: (lo) => `<path d="M-13,7A13,13 0 0 1 13,7Z" fill="${lo}"/><path d="M-23,11H23M-16,17H16" stroke="${lo}" stroke-width="2.4" stroke-linecap="round"/><path d="M0,-12V-23M-9,-8L-16,-17M9,-8L16,-17M-15,0L-25,-5M15,0L25,-5" stroke="${lo}" stroke-width="2.6" stroke-linecap="round"/>`,
    medic: (lo) => `<path d="M-5.5,-19H5.5V-5.5H19V5.5H5.5V19H-5.5V5.5H-19V-5.5H-5.5Z" fill="${lo}"/>`,
  };
  function medalSVG(id, size = 48) {
    const m = MEDAL[id], [hi, mid, lo] = MCOL[m.c], gid = 'pgm' + uid++;
    let s = `<defs><radialGradient id="${gid}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${hi}"/><stop offset=".62" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient></defs>`;
    if (m.c >= 1) s += `<path d="M-16,22L-24,48L-12,42L-6,50L-2,26ZM16,22L24,48L12,42L6,50L2,26Z" fill="${m.c === 3 ? '#5a0606' : m.c === 2 ? '#7a0c10' : '#3a3a46'}"/>`; // ribbon tails
    s += `<path d="${MSHAPE[m.c]}" fill="url(#${gid})" stroke="${lo}" stroke-width="2.4"/><path d="${MSHAPE[m.c]}" transform="scale(.82)" fill="none" stroke="${hi}" stroke-opacity=".5" stroke-width="1.2"/>`;
    return svg(s + MGLYPH[m.g](lo, hi, mid), size, 'pg-mdl');
  }
  // a contract's wax seal (tier 3: the week's)
  function seal(tier, size = 54) {
    const col = [['#c8b89a', '#6a5a44'], ['#e0a040', '#7a4a10'], ['#e03030', '#5a0606'], ['#b070ff', '#3a1468']][tier] || ['#e03030', '#5a0606'], id = 'pgs' + uid++;
    return svg(`<defs><radialGradient id="${id}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${col[0]}"/><stop offset="1" stop-color="${col[1]}"/></radialGradient></defs>`
      + `<path d="${star(18, 38, 33)}" fill="url(#${id})" stroke="${col[1]}" stroke-width="2"/><circle r="25" fill="none" stroke="${col[1]}" stroke-width="2" opacity=".7"/>${skull(col[1], col[0], 0.9, 0, 1)}`, size, 'pg-seal');
  }

  // ---------- sounds ----------
  Object.assign(SS.Audio, {
    pgMedal(c = 0) { // a struck medal: a bright ring over a soft knock, richer for the rarer ones
      if (!this.ctx) return; const out = this.bus(0, 0.35), t = this.ctx.currentTime, f = [1046.5, 1174.7, 1318.5, 1568][c] || 1046.5;
      this.thump(0, 0.16, out, 150); this.clink(0, 0.2 + c * 0.04, out, f * 2, 0.22, [1, 1.5, 2.01, 2.76]);
      this.tine(f, t + 0.01, 0.06, out, 0.8);
      if (c >= 1) this.tine(f * 1.5, t + 0.07, 0.045, out, 0.9);
      if (c >= 2) { this.tine(f * 2, t + 0.13, 0.04, out, 1.1); this.sub(0, 130, 60, 0.35, 0.2, out); }
      if (c >= 3) { this.whoosh(0, 0.45, 0.07, out, 900, 4200, 0.9); this.tine(f * 2.52, t + 0.19, 0.035, out, 1.3); }
    },
    pgRank() { // rank up: air rushing in, a deep swell and a rising run of bells
      if (!this.ctx) return; const out = this.bus(0, 0.6), t = this.ctx.currentTime;
      this.whoosh(0, 0.6, 0.11, out, 300, 3600, 0.8);
      [293.7, 440, 587.3, 698.5, 880].forEach((f, i) => this.tine(f, t + 0.3 + i * 0.075, 0.065, out, 1.8));
      this.sub(0.28, 98, 49, 1.3, 0.42, out, { drive: 3 });
      this.padNotes([146.8, 220, 293.7, 349.2], 0.28, 2.6, 0.03, out, 1400);
      this.clink(0.3, 0.22, out, 3200, 0.4, [1, 1.5, 2.01, 2.76]);
    },
    pgContract() { // a contract stamped done, and paid
      if (!this.ctx) return; const out = this.bus(0, 0.45), t = this.ctx.currentTime;
      this.thump(0, 0.36, out, 105); this.burst(0, 0.07, 0.16, out, { color: 'pink', type: 'bandpass', f0: 1100, q: 0.8, atk: 0.001 });
      [587.3, 740, 880, 1174.7].forEach((f, i) => this.tine(f, t + 0.14 + i * 0.085, 0.055, out, 1.4));
      if (this.coin) setTimeout(() => this.coin(), 380);
    },
  });

  // ---------- in a match ----------
  const wclass = (g) => {
    const p = g.player; if (p.knifeT > 0) return 'melee'; // the knife
    const w = g.weapon, d = w && SS.wdef(w); if (!d) return '';
    return d.melee ? 'melee' : d.wonder ? 'wonder' : WCLS[w.type] || 'gun';
  };
  function hud(g) {
    const h = $('hud'); if (!h) return;
    const mk = (id, html) => { let e = $(id); if (!e) { e = document.createElement('div'); e.id = id; h.appendChild(e); } e.innerHTML = html; e.className = ''; return e; };
    mk('xpBar', '<i></i>'); mk('medals', ''); mk('feats', '');
    let r = $('xpRank'); // your rank under the wave counter (the bottom edge has the controls line)
    if (!r) { r = document.createElement('div'); r.id = 'xpRank'; const w = h.querySelector('.wave'), mt = $('modeTag'); if (mt && mt.parentNode === w) mt.after(r); else if (w) w.appendChild(r); }
  }
  function bar(g) {
    const P = data(), M = g.pg, el = $('xpBar'); if (!el || !M) return;
    const max = P.rank >= MAX_RANK, pct = max ? 100 : Math.min(100, (P.xp / need(P.rank)) * 100);
    el.firstChild.style.transform = `scaleX(${(pct / 100).toFixed(3)})`;
    el.classList.toggle('dbl', !!M.dbl);
    const rl = $('xpRank'), rk = `RANK ${P.rank}${P.circle > 1 ? ' · <s>PRESTIGE ' + ROMAN[P.circle - 1] + '</s>' : ''}${M.dbl ? ' · <b>DOUBLE XP</b>' : ''}`; if (rl && rl._k !== rk) { rl._k = rk; rl.innerHTML = rk; }
  }
  function feat(kind, pic, small, big, line) {
    const box = $('feats'); if (!box) return;
    const el = document.createElement('div'); el.className = 'ft ' + kind;
    el.innerHTML = `${pic}<div><small>${small}</small><b>${big}</b><span>${line}</span></div>`;
    box.appendChild(el); while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 4200); setTimeout(() => el.remove(), 4800);
  }
  // every medal is drawn once and copied from then on
  const MEL = {}, medalEl = (m) => { let t = MEL[m.id]; if (!t) { t = MEL[m.id] = document.createElement('div'); t.className = 'md c' + m.c; t.innerHTML = `${medalSVG(m.id, 52)}<b>${m.name}</b><small></small>`; } return t.cloneNode(true); };
  // behind the loading screen: one of everything that can pop up in the match, so that the browser and the graphics card have seen it (main.js)
  let kept = null; // what was up already comes back afterwards
  function warm(on) {
    const a = $('medals'), b = $('feats'); if (!a || !b) return; if (!on) { a.replaceChildren(...(kept ? kept[0] : [])); b.replaceChildren(...(kept ? kept[1] : [])); kept = null; return; }
    kept = [[...a.children], [...b.children]]; a.replaceChildren(); b.replaceChildren();
    for (const id in MEDAL) { const e = medalEl(MEDAL[id]); if (a.children.length < 6) { e.lastChild.textContent = '+50 XP'; a.appendChild(e); } }
    b.innerHTML = ['rank', 'mast', 'book', 'week'].map((k, i) => `<div class="ft ${k}">${i ? '<i class="ft-lv">IV</i>' : emblem(data().rank, data().circle, 58)}<div><small>WEAPON LEVEL</small><b>Rifle IV</b><span>+100 ¢ · +250 XP</span></div></div>`).join('') + '<div class="ft streak"><i class="ft-fl">🔥</i><div><small>STREAK</small></div></div>';
  }
  function popMedal(m, xp) {
    const box = $('medals'); if (!box) return;
    const el = medalEl(m); el.lastChild.textContent = `+${xp} XP`;
    box.appendChild(el); while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 1800); setTimeout(() => el.remove(), 2300);
  }

  const Prog = {
    data, ensure, emblem, medalSVG, seal, rankName, need, MEDALS, MAX_RANK,
    feat, warm, dayKey, toMidnight, left, hash, seeded, fmt, rankCoins, rankKeys, conText, isMax: (c) => !!(def(c) || {}).max, // (for js/mastery.js, js/book.js, js/nightly.js, js/almost.js)
    // a match begins
    start(g) {
      const P = ensure(), d = dayKey();
      g.pg = {
        day: d, dbl: P.dbl !== d, xp: 0, by: { kills: 0, waves: 0, medals: 0, contracts: 0, other: 0 }, medals: {}, coins: 0, keys: 0, ranks: [],
        r0: P.rank, x0: P.xp, c0: P.circle, before: P.daily.map((c) => c.n), wBefore: P.weekly ? P.weekly.n : 0,
        frame: 0, killFrame: -1, collatFrame: -1, chain: 0, lastK: -9, hs: 0, mel: 0, since: 0, hurt: false, inWave: false, first: false, closeT: -99, earned: 0, dirty: true, barT: 0,
      };
      hud(g); bar(g);
    },
    update(g, dt) {
      const M = g.pg; if (!M) return;
      M.frame++;
      if ((M.barT -= dt) <= 0 && M.dirty) { M.dirty = false; M.barT = 0.15; bar(g); }
    },
    // XP: raw = not doubled by the day's first match (contracts)
    addXP(g, n, why, raw) {
      const P = data(), M = g && g.pg;
      n = Math.round(n * (!raw && M && M.dbl ? 2 : 1) * (!raw && g && g.charm === 'gaku' ? 1.5 : 1) * bonus(P.circle)); if (n <= 0) return 0; // (the Study omamori)
      P.xp += n; P.total = (P.total || 0) + n;
      if (M) { M.xp += n; M.by[why] = (M.by[why] || 0) + n; M.dirty = true; }
      while (P.rank < MAX_RANK && P.xp >= need(P.rank)) {
        P.xp -= need(P.rank); P.rank++;
        const c = rankCoins(P.rank, P.circle), k = rankKeys(P.rank);
        SS.Save.data.coins += c; P.keys += k;
        if (M) { M.coins += c; M.keys += k; M.ranks.push(P.rank); }
        if (g) {
          feat('rank', emblem(P.rank, P.circle, 58), P.rank % 5 === 1 ? 'PROMOTED' : 'RANK UP', rankName(P.rank), `Rank ${P.rank} · +${c} ¢${k ? ` · ${k > 1 ? k + ' chest keys' : 'a chest key'}` : ''}`);
          SS.Audio.pgRank();
          if (P.rank === MAX_RANK && SS.Prestige && SS.Prestige.can()) setTimeout(() => feat('rank prs', emblem(1, P.circle + 1, 58), 'RANK 50', 'Prestige is open', 'In the menu: Progress, Contracts and rank'), 2600);
        }
        SS.Save.save();
      }
      if (P.rank >= MAX_RANK) P.xp = Math.min(P.xp, need(MAX_RANK));
      return n;
    },
    medal(g, id) {
      const M = g.pg, m = MEDAL[id]; if (!M || !m) return;
      const P = data(); P.medals[id] = (P.medals[id] || 0) + 1; M.medals[id] = (M.medals[id] || 0) + 1;
      const xp = this.addXP(g, m.xp, 'medals');
      popMedal(m, xp); SS.Audio.pgMedal(m.c);
      this.ev(g, { k: 'medal', id });
    },
    // something happened: contracts move, and some things pay XP
    ev(g, e) {
      const M = g && g.pg; if (!M) return;
      if (XP[e.k] && e.k !== 'kill') this.addXP(g, XP[e.k], 'other');
      const P = data();
      for (const c of P.daily) {
        if (c.done) continue;
        const T = CT[c.t], v = T ? T.on(e, c) : 0; if (!v) continue;
        c.n = T.max ? Math.max(c.n, v) : c.n + v;
        if (c.n >= c.goal) this.complete(g, c, false);
      }
      const w = P.weekly;
      if (w && !w.done) {
        const T = def(w), v = T ? T.on(e, w) : 0;
        if (v) { w.n = (T.max ? Math.max(w.n, v) : w.n + v); if (w.n >= w.goal) this.complete(g, w, true); }
      }
    },
    complete(g, c, weekly) {
      const P = data(), M = g.pg, d = dayKey(); c.done = true; c.n = c.goal;
      let coins, xp, keys = 0, line;
      if (weekly) { coins = WEEK_PAY.c; xp = WEEK_PAY.xp; keys = WEEK_PAY.keys; }
      else {
        if (P.last !== d) { // the day's first contract keeps the streak going (or starts a new one)
          P.streak = P.last === prevDay(d) ? (P.streak || 0) + 1 : 1; P.last = d;
          if (P.streak % 7 === 0) { keys = 1; }
          if (P.streak > 1) setTimeout(() => feat('streak', '<i class="ft-fl">🔥</i>', 'STREAK', `${P.streak} days in a row`, `Contracts pay +${Math.round((streakMul(P.streak) - 1) * 100)}%${keys ? ' · a chest key' : ''}`), 900);
        }
        const mul = streakMul(P.streak);
        coins = Math.round(PAY[c.tier].c * mul); xp = Math.round(PAY[c.tier].xp * mul);
      }
      coins = Math.round(coins * bonus(P.circle));
      SS.Save.data.coins += coins; P.keys += keys; M.coins += coins; M.keys += keys;
      line = `+${fmt(coins)} ¢ · +${fmt(Math.round(xp * bonus(P.circle)))} XP${keys ? ` · ${keys > 1 ? keys + ' chest keys' : 'a chest key'}` : ''}`;
      feat(weekly ? 'week' : 'con', seal(weekly ? 3 : c.tier), weekly ? 'WEEKLY CONTRACT DONE' : 'CONTRACT DONE', conText(c), line);
      SS.Audio.pgContract();
      this.addXP(g, xp, 'contracts', true);
      if (!weekly) {
        this.ev(g, { k: 'contract' });
        if (P.daily.every((x) => x.done) && P.swept !== d) { // all three: a bonus
          P.swept = d; const sc = Math.round(SWEEP.c * bonus(P.circle));
          SS.Save.data.coins += sc; M.coins += sc;
          setTimeout(() => { feat('sweep', seal(2), 'CLEAN SWEEP', "All of today's contracts", `+${sc} ¢ · +${Math.round(SWEEP.xp * bonus(P.circle))} XP`); }, 1600);
          this.addXP(g, SWEEP.xp, 'contracts', true);
        }
      }
      SS.Save.save();
    },
    // a kill of yours (js/game.js credit())
    kill(g, z, head, over) {
      const M = g.pg; if (!M) return;
      const p = g.player, wc = wclass(g), now = g.clock;
      this.addXP(g, XP.kill + (head ? XP.head : 0) + (wc === 'melee' ? XP.melee : 0) + (z.boss ? XP.boss : 0), 'kills');
      if (!M.first) { M.first = true; this.medal(g, 'first'); }
      if (M.frame === M.killFrame && M.collatFrame !== M.frame && wc !== 'melee') { M.collatFrame = M.frame; this.medal(g, 'collat'); } // two at once
      M.killFrame = M.frame;
      M.chain = now - M.lastK <= 1.5 ? M.chain + 1 : 1; M.lastK = now;
      if (M.chain === 2) this.medal(g, 'double'); else if (M.chain === 3) this.medal(g, 'triple'); else if (M.chain === 5) this.medal(g, 'massacre'); else if (M.chain === 10) this.medal(g, 'bloodbath');
      M.hs = head ? M.hs + 1 : 0; if (M.hs === 5) this.medal(g, 'sharp'); else if (M.hs === 15) this.medal(g, 'deadeye');
      M.mel = wc === 'melee' ? M.mel + 1 : 0; if (M.mel === 5) this.medal(g, 'carver');
      if (wc !== 'melee' && Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z) > 30) this.medal(g, 'long');
      if (!p.down && !p.dead && p.hp > 0 && p.hp < p.maxHp * 0.2 && now - M.closeT > 8) { M.closeT = now; this.medal(g, 'close'); }
      if (z.boss) this.medal(g, 'giant');
      M.since++; if (M.since === 25) this.medal(g, 'rampage'); else if (M.since === 75) this.medal(g, 'unstop');
      if (g.isHost && g.phase === 'wave' && g.toSpawn <= 0 && !g.zombies.some((o) => o !== z && o.state !== 'dead' && !o.t.ghost)) this.medal(g, 'lights');
      this.ev(g, { k: 'kill', head, over, boss: !!z.boss, ty: z.type, wc });
    },
    hurt(g) { const M = g.pg; if (M) { M.hurt = true; M.since = 0; } },
    earn(g, v) { const M = g.pg; if (!M || v <= 0) return; M.earned += v; this.ev(g, { k: 'points', n: M.earned }); },
    waveStart(g, n) {
      const M = g.pg; if (!M) return; const p = g.player;
      M.hurt = false; M.inWave = !p.dead && !p.down;
      this.ev(g, { k: 'wave', n, map: g.map.id, mode: g.mode.id });
    },
    waveClear(g, n) {
      const M = g.pg; if (!M) return; const p = g.player;
      this.addXP(g, Math.min(250, 10 * n), 'waves');
      if (n >= 3 && M.inWave && !M.hurt && !p.dead && !p.down) this.medal(g, 'untouched');
      M.inWave = false;
    },
    win(g) { if (!g.pg) return; this.medal(g, 'daylight'); this.ev(g, { k: 'win', mode: g.mode.id }); }, // (Till Dawn, Boss Parade: js/modes.js)
    revive(g) { if (!g.pg) return; this.ev(g, { k: 'revive' }); this.medal(g, 'saviour'); },
    // the match is over (js/game.js finish()): what the results screen shows
    end(g) {
      const M = g.pg; if (!M || M.ended) return null; M.ended = true;
      const P = data();
      this.ev(g, { k: 'match', wave: g.wave });
      if (M.dbl) P.dbl = M.day;
      SS.Save.save();
      return {
        r0: M.r0, x0: M.x0, c0: M.c0, r1: P.rank, x1: P.xp, c1: P.circle, xp: M.xp, by: M.by, medals: M.medals, coins: M.coins, keys: M.keys, dbl: M.dbl,
        cons: P.daily.map((c, i) => ({ text: conText(c), tier: c.tier, n0: Math.min(c.goal, M.before[i] || 0), n: Math.min(c.n, c.goal), goal: c.goal, done: c.done })),
        week: P.weekly ? { text: conText(P.weekly), n0: Math.min(P.weekly.goal, M.wBefore), n: Math.min(P.weekly.n, P.weekly.goal), goal: P.weekly.goal, done: P.weekly.done } : null,
      };
    },

    // ---------- the lobby ----------
    keys() { return data().keys || 0; },
    useKey() { const P = data(); if (!(P.keys > 0)) return false; P.keys--; SS.Save.save(); return true; },
    news() { const P = data(); return P.seen !== dayKey() || (P.rank >= MAX_RANK && P.askd !== P.circle && !!SS.Prestige && SS.Prestige.can()); }, // today's contracts not looked at yet, or a prestige is waiting
    // the chips in the chapel: rank and keys
    top() {
      const P = data(), el = $('stRank'); if (!el) return;
      const max = P.rank >= MAX_RANK, pct = max ? 100 : (P.xp / need(P.rank)) * 100;
      el.querySelector('i').innerHTML = emblem(P.rank, P.circle, 30);
      el.querySelector('b').textContent = P.rank; el.querySelector('u').firstChild.style.width = pct.toFixed(1) + '%';
      el.title = `${rankName(P.rank)} · ${max ? 'highest rank' : `${fmt(P.xp)} / ${fmt(need(P.rank))} XP`}`;
      const k = $('stKeys'); if (k) { k.classList.toggle('hidden', !(P.keys > 0)); k.querySelector('b').textContent = P.keys || 0; }
    },
    // a line at the top of Play
    strip() {
      const P = ensure(), d = dayKey(), done = P.daily.filter((c) => c.done).length, st = streakNow(P);
      return `<button class="pg-strip" data-pgo="1">${emblem(P.rank, P.circle, 34)}<span class="pg-s1"><b>Rank ${P.rank}</b><small>${rankName(P.rank)}</small></span>`
        + `<span class="pg-s2">Daily contracts <b>${done} / 3</b></span>${st ? `<span class="pg-s3">🔥 ${st} day${st > 1 ? 's' : ''}</span>` : ''}${P.dbl !== d ? '<span class="pg-s4">Double XP ready</span>' : ''}<em>Contracts ›</em></button>`;
    },
    // the Contracts section
    render(body, api) {
      const P = ensure(), d = dayKey(), r = P.rank, max = r >= MAX_RANK, st = streakNow(P), doneToday = P.last === d;
      if (P.seen !== d) { P.seen = d; SS.Save.save(); } if (max && P.askd !== P.circle) { P.askd = P.circle; SS.Save.save(); }
      const pct = max ? 100 : (P.xp / need(r)) * 100;
      let nk = 0; for (let k = r + 1; k <= MAX_RANK; k++) if (rankKeys(k)) { nk = k; break; }
      let h = `<div class="pg-rank">${emblem(r, P.circle, 118)}<div class="pg-ri"><small>${P.circle > 1 ? `Prestige ${ROMAN[P.circle - 1]} · ` : ''}Rank ${r} of ${MAX_RANK}</small><h3>${rankName(r)}</h3>
        <div class="pg-bar"><i style="width:${pct.toFixed(1)}%"></i></div>
        <p class="pg-xp">${max ? 'The highest rank there is.' : `<b>${fmt(P.xp)}</b> / ${fmt(need(r))} XP`}</p>
        <p class="pg-next">${max ? (SS.Prestige && SS.Prestige.can() ? 'You can prestige now. It is right below.' : 'Ten prestiges, and rank 50 again. There is nobody above you.')
          : `Rank ${r + 1}: <b>+${rankCoins(r + 1, P.circle)} ¢</b>${rankKeys(r + 1) ? ' and <b>a chest key</b>' : ''}${nk && nk !== r + 1 ? ` · next key at rank ${nk}` : ''}`}</p>
        <p class="pg-dbl ${P.dbl !== d ? 'on' : ''}">${P.dbl !== d ? '✦ Double XP is waiting: your first match today earns twice the XP.' : 'Double XP is back tomorrow, with your first match of the day.'}</p>
        ${P.keys > 0 ? `<p class="pg-keys">🗝 You have <b>${P.keys} chest key${P.keys > 1 ? 's' : ''}</b>: each opens any chest in the <a href="#" data-goshop="chests">Shop</a> for free.</p>` : ''}
        </div></div>`;
      const reward = (c) => {
        if (c.tier === 3) return `+${fmt(WEEK_PAY.c * bonus(P.circle))} ¢ · +${fmt(WEEK_PAY.xp * bonus(P.circle))} XP · 🗝 ×${WEEK_PAY.keys}`;
        const m = streakMul(Math.max(st, 1) + (doneToday ? 0 : st && P.last === prevDay(d) ? 1 : 0)), b = bonus(P.circle);
        return `+${fmt(PAY[c.tier].c * m * b)} ¢ · +${fmt(PAY[c.tier].xp * m * b)} XP`;
      };
      const PR = SS.Prestige ? SS.Prestige.html() : ''; if (SS.Prestige && SS.Prestige.can()) h += PR; // (on top as long as it waits for you)
      const card = (c, i) => `<div class="pg-con t${c.tier}${c.done ? ' done' : ''}">${seal(c.tier, 46)}<div class="pg-cx">
          <div class="pg-ct"><em>${c.tier === 3 ? 'This week' : TIER_NAME[c.tier]}</em>${c.done ? '<b class="pg-ok">Done</b>' : ''}</div>
          <p>${conText(c)}</p><div class="pg-cb"><i style="width:${Math.min(100, (c.n / c.goal) * 100).toFixed(1)}%"></i></div>
          <div class="pg-cf"><span>${fmt(Math.min(c.n, c.goal))} / ${fmt(c.goal)}</span><b>${reward(c)}</b></div></div>
          ${i !== 'w' && !c.done && P.rr !== d ? `<button class="pg-rr" data-rr="${i}" title="Swap it for another one (once a day)">↻</button>` : ''}</div>`;
      h += `<h2>Daily contracts</h2><div class="pg-cons">${P.daily.map(card).join('')}</div>`
        + `<div class="pg-meta"><span>New contracts in <b>${left(toMidnight())}</b></span><span>${P.rr === d ? 'Reroll used today' : 'One reroll a day (↻)'}</span><span>All three: <b>+${fmt(SWEEP.c * bonus(P.circle))} ¢ +${fmt(SWEEP.xp * bonus(P.circle))} XP</b></span></div>`;
      const dots = Array.from({ length: 7 }, (_, i) => `<i class="${st && i < ((st - 1) % 7) + 1 ? 'on' : ''}${i === 6 ? ' key' : ''}">${i === 6 ? '🗝' : ''}</i>`).join('');
      h += `<div class="pg-streak ${st ? 'on' : ''}"><i class="pg-fl">🔥</i><div class="pg-sx"><b>${st ? `${st}-day streak` : 'No streak yet'}</b><span>${st
        ? `Contracts pay <b>+${Math.round((streakMul(st) - 1) * 100)}%</b>${st < 6 ? ' (up to +50%)' : ''}. ${doneToday ? 'Today is safe.' : 'Finish a contract today to keep it.'}`
        : 'Finish a contract today to start one. Every day in a row makes contracts pay more, up to +50%, and every 7th day brings a chest key.'}</span></div><div class="pg-days">${dots}</div></div>`;
      h += `<h2>Contract of the week</h2><div class="pg-cons one">${card(P.weekly, 'w')}</div><div class="pg-meta"><span>A new one in <b>${left(toMonday())}</b></span></div>`;
      h += `<h2>Rank rewards</h2><div class="pg-road" id="pgRoad">` + Array.from({ length: MAX_RANK }, (_, i) => {
        const k = i + 1, ky = rankKeys(k);
        return `<div class="pg-rd${k < r ? ' past' : k === r ? ' now' : ''}${ky ? ' key' : ''}">${emblem(k, P.circle, 44)}<b>${k}</b><small>${k === 1 ? 'Start' : `+${rankCoins(k, P.circle)} ¢`}</small>${ky ? `<em>🗝 ×${ky}</em>` : ''}</div>`;
      }).join('') + `</div>`;
      if (SS.Prestige && !SS.Prestige.can()) h += PR;
      const got = MEDALS.filter((m) => P.medals[m.id]).length;
      h += `<h2>Medals · ${got} / ${MEDALS.length}</h2><div class="pg-medals">` + MEDALS.map((m) => `<div class="pg-md${P.medals[m.id] ? '' : ' lock'}">${medalSVG(m.id, 46)}<div><b>${m.name}</b><small>${m.desc}</small></div><em>${P.medals[m.id] ? '×' + fmt(P.medals[m.id]) : `+${m.xp} XP`}</em></div>`).join('') + `</div>`;
      h += `<p class="tip">Everything you do in a match earns XP: kills (more for headshots, melee and bosses), every wave you survive, doors, perks, the Mystery Box, power-ups, secrets, The Witching Hour, medals and contracts. Daily contracts are the same for everyone that day.</p>`;
      body.innerHTML = `<div class="pg">${h}</div>`;
      body.querySelectorAll('[data-rr]').forEach((b) => b.addEventListener('click', () => {
        const i = +b.dataset.rr, P2 = data(); if (P2.rr === dayKey() || !P2.daily[i] || P2.daily[i].done) return;
        const used = new Set(P2.daily.map((c) => c.t)), c = makeContract(Math.random, P2.daily[i].tier, used);
        P2.daily[i] = c; P2.rr = dayKey(); SS.Save.save(); SS.Audio.uiClick(); if (SS.Audio.boxTick) SS.Audio.boxTick();
        api.rerender();
      }));
      if (SS.Prestige) SS.Prestige.bind(body, api);
      body.querySelectorAll('[data-goshop]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); api.goShop(b.dataset.goshop); }));
      const road = $('pgRoad'), now = road && road.querySelector('.now');
      if (now) requestAnimationFrame(() => { road.scrollLeft = Math.max(0, now.offsetLeft - road.clientWidth / 2 + now.offsetWidth / 2); });
    },

    // ---------- the results screen ----------
    resultHTML(pr) {
      if (!pr) return '';
      const by = pr.by, parts = [['Kills', by.kills], ['Waves', by.waves], ['Medals', by.medals], ['Contracts', by.contracts], ['Other', by.other]].filter((x) => x[1] > 0);
      const md = Object.keys(pr.medals).sort((a, b) => MEDAL[b].c - MEDAL[a].c || pr.medals[b] - pr.medals[a]);
      const pct = pr.r0 >= MAX_RANK ? 100 : (pr.x0 / need(pr.r0)) * 100;
      return `<div class="pg-res">
        <div class="pg-rt"><span class="pg-rem">${emblem(pr.r0, pr.c0, 70)}</span><div class="pg-rtx"><small class="pg-rsub">Rank ${pr.r0}</small><b class="pg-rname">${rankName(pr.r0)}</b>
          <div class="pg-bar"><i class="pg-rbar" style="width:${pct.toFixed(1)}%"></i></div><span class="pg-rxp">+0 XP${pr.dbl ? ' <em>double XP</em>' : ''}</span></div></div>
        ${parts.length ? `<div class="pg-by">${parts.map(([n, v]) => `<span>${n} <b>+${fmt(v)}</b></span>`).join('')}</div>` : ''}
        ${pr.coins || pr.keys ? `<div class="pg-rw">Rank and contract rewards: <b>+${fmt(pr.coins)} ¢</b>${pr.keys ? ` · <b>🗝 ${pr.keys} chest key${pr.keys > 1 ? 's' : ''}</b>` : ''}</div>` : ''}
        ${md.length ? `<div class="pg-rmd">${md.map((id) => `<span title="${MEDAL[id].name}: ${MEDAL[id].desc}">${medalSVG(id, 34)}${pr.medals[id] > 1 ? `<i>×${pr.medals[id]}</i>` : ''}</span>`).join('')}</div>` : ''}
        <div class="pg-rcs">${pr.cons.concat(pr.week ? [Object.assign({ tier: 3 }, pr.week)] : []).map((c) => `<div class="pg-rc t${c.tier}${c.done ? ' done' : ''}"><span>${c.text}</span>
          <div class="pg-cb"><i style="width:${((c.n0 / c.goal) * 100).toFixed(1)}%" data-to="${((c.n / c.goal) * 100).toFixed(1)}"></i></div><b>${c.done ? '✓' : `${fmt(c.n)} / ${fmt(c.goal)}`}</b></div>`).join('')}</div>
      </div>`;
    },
    // the bar fills, rank by rank
    animateResult(root, pr) {
      if (!pr || !root) return;
      const em = root.querySelector('.pg-rem'), sub = root.querySelector('.pg-rsub'), nm = root.querySelector('.pg-rname'), br = root.querySelector('.pg-rbar'), tx = root.querySelector('.pg-rxp');
      const segs = []; // [rank, from %, to %]
      for (let r = pr.r0; r <= pr.r1; r++) {
        const from = r === pr.r0 ? pr.x0 / need(r) : 0, to = r === pr.r1 ? (r >= MAX_RANK ? 1 : pr.x1 / need(r)) : 1;
        segs.push([r, Math.min(1, from), Math.min(1, to)]);
      }
      const per = Math.max(0.45, Math.min(1.1, 3.2 / segs.length)), t0 = performance.now() + 450, total = segs.length * per;
      let si = -1;
      const dbl = pr.dbl ? ' <em>double XP</em>' : '';
      const step = (now) => {
        if (!root.isConnected) return;
        const t = Math.max(0, (now - t0) / 1000), i = Math.min(segs.length - 1, Math.floor(t / per)), u = Math.min(1, (t - i * per) / per), e = 1 - Math.pow(1 - u, 3);
        if (i !== si) {
          if (si >= 0 && i > si) { // a rank up
            em.innerHTML = emblem(segs[i][0], pr.c1, 70); em.classList.remove('up'); void em.offsetWidth; em.classList.add('up');
            sub.textContent = `Rank ${segs[i][0]} · rank up!`; nm.textContent = rankName(segs[i][0]);
            if (i === 1) SS.Audio.pgRank(); else SS.Audio.pgMedal(2);
          }
          si = i;
        }
        const [, a, b] = segs[i]; br.style.width = ((a + (b - a) * e) * 100).toFixed(1) + '%';
        tx.innerHTML = `+${fmt(pr.xp * Math.min(1, t / total))} XP${dbl}`;
        if (t < total) requestAnimationFrame(step);
        else { tx.innerHTML = `+${fmt(pr.xp)} XP${dbl}`; root.querySelectorAll('.pg-rcs [data-to]').forEach((x) => (x.style.width = x.dataset.to + '%')); }
      };
      requestAnimationFrame(step);
      setTimeout(() => root.querySelectorAll('.pg-rcs [data-to]').forEach((x) => (x.style.width = x.dataset.to + '%')), 700);
    },
  };
  SS.Prog = Prog;
})(window.SS);
