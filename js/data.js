// DEAD HOURS — game data: outfits, gear, perks, weapons, zombies, maps, save file
window.SS = window.SS || {};
(function (SS) {
  SS.TITLE = 'DEAD HOURS';

  // Phones / tablets (iPadOS reports itself as a Mac with touch points)
  SS.mobile = (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) ||
    (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));

  // ---------- Settings ----------
  // Quality presets: render resolution, flashlight shadows, lit lamps per map, max zombies on screen
  SS.QUALITY = {
    low:    { res: 0.6,  shadows: false, shadowSize: 512,  lamps: 2, crowd: 0.7,  dprCap: 1.5 },
    medium: { res: 0.8,  shadows: false, shadowSize: 1024, lamps: 3, crowd: 0.85, dprCap: 1.5 },
    high:   { res: 1.0,  shadows: true,  shadowSize: 1024, lamps: 4, crowd: 1,    dprCap: 1.5 },
    ultra:  { res: 1.0,  shadows: true,  shadowSize: 2048, lamps: 4, crowd: 1,    dprCap: 2 },
  };
  SS.defaultSettings = () => {
    const q = SS.mobile ? 'low' : 'high';
    return {
      quality: q, res: SS.QUALITY[q].res, shadows: SS.QUALITY[q].shadows, brightness: 1, grain: true, fps: false,
      mouseSens: 1, adsSens: 0.6, touchSens: 1, invertY: false, aimAssist: true, fov: 68,
      gore: 'normal', shake: true, volume: 0.8, ambience: 0.8,
      view: 'third', blur: SS.mobile ? 'off' : 'low', bob: true,
      music: 0.6, soundtrack: 'original', gunSound: 'soft',
    };
  };
  SS.settings = () => SS.Save.data.settings;
  SS.qual = () => SS.QUALITY[SS.Save.data.settings.quality] || SS.QUALITY.high;
  SS.goreMul = () => ({ low: 0.3, normal: 1, extreme: 2 })[SS.Save.data.settings.gore] || 1;

  // ---------- Outfits (player skins) ----------
  // top/legs: fabric color + pattern; hair: color + style (short, buzz, long, bald, hood)
  SS.OUTFITS = [
    { id: 'survivor', name: 'Survivor',     price: 0,    top: [0x4f5a36, 'jacket'],  legs: [0x2b3a58, 'jeans'], shoes: 0x3b2a1e, skin: 0xd9a882, hair: [0x3b2718, 'short'], sleeves: 'long' },
    { id: 'officer',  name: 'Night Officer', price: 150, top: [0x1f2a44, 'uniform'], legs: [0x18203a, 'plain'], shoes: 0x111111, skin: 0xb8805c, hair: [0x111111, 'buzz'],  sleeves: 'short' },
    { id: 'medic',    name: 'Paramedic',    price: 220,  top: [0x8c2420, 'reflective'], legs: [0x1c1c22, 'plain'], shoes: 0x1a1a1a, skin: 0xf0c8a8, hair: [0x7a4a22, 'long'], sleeves: 'long' },
    { id: 'hunter',   name: 'Deer Hunter',  price: 300,  top: [0x4a5a2a, 'camo'],    legs: [0x5a4a32, 'plain'], shoes: 0x3b2a1e, skin: 0xe0b090, hair: [0x5a3a1a, 'short'], sleeves: 'long' },
    { id: 'biker',    name: 'Road Biker',   price: 380,  top: [0x181818, 'leather'], legs: [0x2b3a58, 'jeans'], shoes: 0x111111, skin: 0xe8c0a0, hair: [0xc8a860, 'long'], sleeves: 'long' },
    { id: 'lab',      name: 'Lab Coat',     price: 450,  top: [0xdedcd2, 'coat'],    legs: [0x44444a, 'plain'], shoes: 0x2a2a2a, skin: 0xf0d0b8, hair: [0x8a8a8a, 'bald'], sleeves: 'long' },
    { id: 'soldier',  name: 'Soldier',      price: 600,  top: [0x6b6440, 'camo'],    legs: [0x5e5838, 'camo'],  shoes: 0x2a2418, skin: 0x8a5a3a, hair: [0x111111, 'buzz'],  sleeves: 'long' },
    { id: 'butcher',  name: 'The Butcher',  price: 850,  top: [0xd8d6cc, 'apron'],   legs: [0x2a2a2a, 'plain'], shoes: 0x1a1a1a, skin: 0xe0b8a0, hair: [0x222222, 'bald'], sleeves: 'short' },
    { id: 'hazmat',   name: 'Hazmat',       price: 1100, top: [0xd8b01c, 'hazmat'],  legs: [0xd8b01c, 'hazmat'], shoes: 0x222222, skin: 0xd9a882, hair: [0xd8b01c, 'hood'], sleeves: 'long', gloves: 0x222222 },
    // ---- Anime collection (original designs) ----
    { id: 'sailor',  name: 'Sailor Uniform', price: 450, anime: true, top: [0xf2f0ea, 'sailor'],  legs: [0x1c2440, 'plain'], skirt: 0x1c2a4e, shoes: 0x2a1a14, skin: 0xffe0cc, hair: [0xf2a8c8, 'twintails'], sleeves: 'long', eyes: 0xd0306a },
    { id: 'gakuran', name: 'Black Gakuran',  price: 450, anime: true, top: [0x15161c, 'gakuran'], legs: [0x15161c, 'plain'], shoes: 0x0e0e10, skin: 0xffdcc4, hair: [0x1e2850, 'spiky'], sleeves: 'long', eyes: 0x3a6ad8 },
    { id: 'shinobi', name: 'Night Shinobi',  price: 600, anime: true, top: [0x1a1e2c, 'ninja'],   legs: [0x1a1e2c, 'ninja'], shoes: 0x101014, skin: 0xf0cfb4, hair: [0x0e0e12, 'ponytail'], sleeves: 'long', gloves: 0x101014, eyes: 0x8a2030 },
    { id: 'idol',    name: 'Stage Idol',     price: 700, anime: true, top: [0xc8b0e8, 'idol'],    legs: [0xf4f0fa, 'plain'], skirt: 0xe8a0c8, shoes: 0xf4f0fa, skin: 0xffe6d6, hair: [0xb89ae8, 'longstraight'], sleeves: 'short', eyes: 0x8a4ad8 },
    { id: 'ronin',   name: 'Wandering Ronin', price: 800, anime: true, top: [0x3a2a4a, 'kimono'], legs: [0x2a2a30, 'plain'], shoes: 0x2a2018, skin: 0xe8c0a0, hair: [0xd8dce4, 'spiky'], sleeves: 'long', eyes: 0xc83030 },
    { id: 'miko',    name: 'Fox Shrine Maiden', price: 900, anime: true, top: [0xf6f2ea, 'kimono'], legs: [0xc8202a, 'plain'], skirt: 0xc8202a, skirtLen: 0.62, shoes: 0xf6f2ea, skin: 0xffe6d8, hair: [0xe8e4f0, 'longstraight'], sleeves: 'long', eyes: 0xe0a030 },
  ];

  // ---------- Headgear ----------
  SS.GEAR = [
    { id: 'none',    name: 'Nothing',      price: 0,   icon: '—' },
    { id: 'cap',     name: 'Ball Cap',     price: 80,  icon: '🧢' },
    { id: 'beanie',  name: 'Beanie',       price: 120, icon: '🧶' },
    { id: 'bandana', name: 'Bandana',      price: 180, icon: '🟥' },
    { id: 'helmet',  name: 'Army Helmet',  price: 300, icon: '🪖' },
    { id: 'hockey',  name: 'Hockey Mask',  price: 500, icon: '🎭' },
    { id: 'gasmask', name: 'Gas Mask',     price: 700, icon: '😷' },
    // ---- Anime accessories (original designs) ----
    { id: 'catears',  name: 'Cat Ears',      price: 250, icon: '🐱', anime: true },
    { id: 'hachimaki', name: 'Rising Headband', price: 200, icon: '🎌', anime: true },
    { id: 'foxmask',  name: 'Fox Mask',      price: 450, icon: '🦊', anime: true },
    { id: 'onimask',  name: 'Oni Mask',      price: 650, icon: '👹', anime: true },
    { id: 'horns',    name: 'Demon Horns',   price: 400, icon: '😈', anime: true },
  ];

  // ---------- Perks (permanent upgrades) ----------
  SS.UPGRADES = [
    { id: 'health', name: 'Thick Skin',      icon: '❤', desc: '+25 max health per level',                prices: [120, 260, 480] },
    { id: 'reload', name: 'Quick Hands',     icon: '✋', desc: 'Reload 15% faster per level',             prices: [100, 220, 400] },
    { id: 'ammo',   name: 'Ammo Belt',       icon: '▤', desc: '+30% max reserve ammo per level',         prices: [90, 200, 380] },
    { id: 'luck',   name: 'Scavenger',       icon: '☘', desc: 'More loot drops and rarer weapons',       prices: [150, 320, 600] },
    { id: 'start',  name: 'Starting Arsenal', icon: '✚', desc: 'Spawn with Revolver → SMG → Assault Rifle', prices: [200, 450, 800] },
  ];

  // ---------- Weapons ----------
  SS.WEAPONS = {
    pistol:   { name: 'Service Pistol', dmg: 34,  rpm: 380, auto: false, mag: 12, reserve: 96,  reload: 1.3, spread: 0.012, recoil: 0.018, range: 45, pellets: 1, pen: 1, sound: 'pistol' },
    revolver: { name: '.44 Revolver',   dmg: 120, rpm: 140, auto: false, mag: 6,  reserve: 42,  reload: 2.3, spread: 0.006, recoil: 0.06,  range: 60, pellets: 1, pen: 3, sound: 'magnum' },
    smg:      { name: 'Compact SMG',    dmg: 26,  rpm: 850, auto: true,  mag: 32, reserve: 224, reload: 1.8, spread: 0.032, recoil: 0.012, range: 35, pellets: 1, pen: 1, sound: 'smg' },
    shotgun:  { name: 'Pump Shotgun',   dmg: 24,  rpm: 75,  auto: false, mag: 6,  reserve: 42,  reload: 2.6, spread: 0.085, recoil: 0.09,  range: 22, pellets: 9, pen: 1, sound: 'shotgun' },
    rifle:    { name: 'Assault Rifle',  dmg: 46,  rpm: 620, auto: true,  mag: 30, reserve: 210, reload: 2.1, spread: 0.016, recoil: 0.02,  range: 60, pellets: 1, pen: 2, sound: 'rifle' },
    lmg:      { name: 'Heavy LMG',      dmg: 54,  rpm: 720, auto: true,  mag: 80, reserve: 320, reload: 4.0, spread: 0.034, recoil: 0.022, range: 55, pellets: 1, pen: 2, sound: 'rifle', slow: 0.85 },
  };
  SS.WEAPON_LOOT = ['pistol', 'revolver', 'smg', 'smg', 'shotgun', 'shotgun', 'rifle', 'rifle', 'lmg'];

  // Rarity: damage multiplier and beam color
  SS.RARITY = [
    { name: 'Rusty',       color: 0x9a9a9a, mult: 1.0,  w: 50 },
    { name: 'Sturdy',      color: 0x3ccf5a, mult: 1.25, w: 28 },
    { name: 'Tuned',       color: 0x2f8cff, mult: 1.5,  w: 14 },
    { name: 'Wicked',      color: 0xa24bff, mult: 1.85, w: 6 },
    { name: 'Bloodforged', color: 0xff8a00, mult: 2.4,  w: 2 },
  ];

  // ---------- Zombies ----------
  SS.ZOMBIES = {
    walker: { hp: 1.0, speed: 1.05, dmg: 1.0, scale: 1.0,  points: 60 },
    runner: { hp: 0.8, speed: 3.3,  dmg: 0.8, scale: 0.97, points: 80 },
    brute:  { hp: 4.0, speed: 1.55, dmg: 1.8, scale: 1.28, points: 250 },
    // Mini-bosses (one every 3 waves)
    butcher:  { name: 'The Butcher',  hp: 10, speed: 1.45, dmg: 2.0, scale: 1.45, points: 1000, boss: true },
    screamer: { name: 'The Screamer', hp: 7,  speed: 2.25, dmg: 1.3, scale: 1.12, points: 900,  boss: true },
    bloater:  { name: 'The Bloater',  hp: 7,  speed: 0.9,  dmg: 1.5, scale: 1.5,  points: 900,  boss: true },
  };
  SS.BOSS_ORDER = ['butcher', 'screamer', 'bloater'];

  // ---------- Maps ----------
  // # wall   . floor   P player   G zombie spawn grave   F weapon loot   H ammo/medkit
  // L light   d school desk   T tree   S shrine gate
  SS.MAPS = [
    {
      id: 'mansion', name: 'Hollow Manor', stars: 1, unlock: 0, hpMul: 1,
      desc: 'A rotting mansion. Whatever lived here still walks the halls.',
      theme: { style: 'indoor', wall: 'manor', floor: 'wood', fog: 0x0b0606, fogNear: 3, fogFar: 17, sky: 0x8a7070, ambient: 0.95, lamp: 0xffa860 },
      grid: [
        '######################',
        '#P...#.......#..G...F#',
        '#....#...L...#.......#',
        '#............#.......#',
        '#....#.......#....G..#',
        '##.###...H...####.####',
        '#........#...........#',
        '#.G......#....L....H.#',
        '#....................#',
        '####.#####...#####.###',
        '#F...#.........#.....#',
        '#....#....G..........#',
        '#..L...........#..G..#',
        '#G...#...F.....#....F#',
        '######################',
      ],
    },
    {
      id: 'school', name: 'Midnight School', stars: 2, unlock: 5, hpMul: 1.1,
      desc: 'Class is over. The students never left. Unlocks at wave 5.',
      theme: { style: 'indoor', wall: 'school', floor: 'tile', fog: 0x060909, fogNear: 3, fogFar: 18, sky: 0x6a8080, ambient: 0.9, lamp: 0xff2a1a },
      grid: [
        '##########################',
        '#P.......#......#.......F#',
        '#..d.d.d.#.d.d..#..d.d.d.#',
        '#........#......#.....G..#',
        '#..d.d.d...d.d.....d.d.d.#',
        '#G.......#......#........#',
        '####.#########.######.####',
        '#....L.......H.....L.....#',
        '#.G......................#',
        '####.######.#####.######.#',
        '#F.......#......#........#',
        '#..d.d.d.#.d.d..#..d.d.d.#',
        '#........#..G...#........#',
        '#..d.d.d...d.d.....d.d.dH#',
        '#G......F#......#.....G..#',
        '##########################',
      ],
    },
    {
      id: 'forest', name: 'Whispering Woods', stars: 3, unlock: 8, hpMul: 1.2,
      desc: 'An old burial shrine. The graves are open. Unlocks at wave 8.',
      theme: { style: 'forest', wall: 'forest', floor: 'grass', fog: 0x050807, fogNear: 3, fogFar: 19, sky: 0x5a7080, ambient: 0.95, lamp: 0x9fd8ff },
      grid: [
        '######################',
        '#P.....T......T.....F#',
        '#..T.......T.........#',
        '#......T.......T..G..#',
        '#.T..H.....L.....T...#',
        '#....T...T....T......#',
        '#G.........S.........#',
        '#.T..G..T.......T..T.#',
        '#.......T...T........#',
        '#..T.........L...H...#',
        '#....F..T.......T...G#',
        '#.T........T.........#',
        '#....T..........G..T.#',
        '#..L.....T..T........#',
        '#.......G.......T...F#',
        '######################',
      ],
    },
    {
      // Original map: an abandoned 1950s atomic test town at dusk
      id: 'town', name: 'Ashfall Acres', stars: 2, unlock: 0, hpMul: 1.05,
      desc: 'A 1950s atomic test town at dusk. The sirens stopped. The residents did not.',
      theme: { style: 'town', wall: 'siding', floor: 'grass', fog: 0x2a1c20, fogNear: 10, fogFar: 64, sky: 0xc08a78, ambient: 0.6, lamp: 0xffc070 },
      // h/j/k house walls  g gas station  , house floor  = road  - concrete  c/v car  p pump  b sandbags
      // f picket fence  x debris  w water tower  m test dummy  L street lamp  l ceiling lamp
      roads: [[1, 11, 28, 12], [14, 1, 15, 10]],
      grid: [
        '##############################',
        '#...T......G.-==-..T........G#',
        '#.hhhhhhhh...-==-.....gggggg.#',
        '#.h,,,h,,h...-==-.....g,l,,g.#',
        '#.h,,,,,,h...-==-.....g,,F,g.#',
        '#.h,l,,F,h...-==-G....gg,ggg.#',
        '#.h,,,,,,h...-==-------------#',
        '#.hhh,hhhh...-==----p--p-vv-H#',
        '#m..---..T...-==-------------#',
        '#ffff.fffff..-==-b-----------#',
        '#---L-----L---==----L-----L--#',
        '#b=====cc=====P==============#',
        '#b===================cc======#',
        '#------L---------L-----------#',
        '#.fff.fffff-.ffff.ffff.ff.ffG#',
        '#.jjj,jjjj.v.kkkk,kkk..f...f.#',
        '#.j,l,,j,j.v.k,,,,k,kT.f.w.f.#',
        '#Gj,,F,j,j.-.k,l,,kFk..f...f.#',
        '#.j,,,,,,j...k,,,,,,k.xfffff.#',
        '#.j,,,,H,jT..k,,,,,,k.xx.Gx..#',
        '#.jjjjjjjj...kkkkkkkk...x..G.#',
        '##############################',
      ],
    },
    {
      // Original map: a hillside Japanese shrine in full cherry blossom at golden hour
      id: 'sakura', name: 'Sakura Shrine', stars: 1, unlock: 0, hpMul: 1,
      desc: 'A hillside shrine in full cherry blossom. Lanterns glow, petals fall, and the dead still walk.',
      theme: { style: 'sakura', wall: 'wood', floor: 'grass', fog: 0xd4a4b4, fogNear: 18, fogFar: 82, sky: 0xffd4e4, ambient: 0.9, lamp: 0xffb878 },
      // h shrine hall  j tea house  k house  , tatami floor  - stone path  T sakura tree  L stone lantern
      // Y torii gate  w koi pond  n red bridge  c festival stall  x sake barrels
      grid: [
        '##############################',
        '#G..T...T...hhhhhhh...T...T.G#',
        '#..........Lh,,,,,hL.........#',
        '#..T........h,,F,,h......T...#',
        '#...........h,,,,,h..........#',
        '#..jjjjj....hhh,hhh...kkkkk..#',
        '#..j,,,j...L-------L..k,,,k.T#',
        '#T.j,F,j.....-----....k,H,k..#',
        '#..jj,jj..T...-Y-..T..kk,kk..#',
        '#....-........---.......-....#',
        '#G.T.--------------------...G#',
        '#.....T.....c.---.c....T.....#',
        '#.wwwww.....c.---.c..........#',
        '#.wwwww.T...L.---.L...T......#',
        '#.nnnnn....T..-Y-..T.......T.#',
        '#.wwwww.......---............#',
        '#.wwwww..T.x.L---L.x..T......#',
        '#....F........-P-.......F....#',
        '#..T.....T...-----...T....T..#',
        '#G....T......T...T.......H..G#',
        '#...T....T.........T....T....#',
        '##############################',
      ],
    },
  ];

  // ---------- Save file ----------
  const KEY = 'deadHours.save.v2', OLD = 'shutterSpooks.save.v1';
  const fresh = () => ({
    coins: 0, bestWave: 0, best: {}, kills: 0, matches: 0,
    owned: { outfits: ['survivor'], gear: ['none'] },
    equip: { outfit: 'survivor', gear: 'none' },
    upg: { health: 0, reload: 0, ammo: 0, luck: 0, start: 0 },
    settings: SS.defaultSettings(),
  });
  SS.Save = {
    data: fresh(),
    load() {
      try {
        const s = JSON.parse(localStorage.getItem(KEY));
        if (s) {
          const d = fresh();
          this.data = Object.assign(d, s, {
            owned: Object.assign(d.owned, s.owned), equip: Object.assign(d.equip, s.equip),
            upg: Object.assign(d.upg, s.upg), best: Object.assign({}, s.best),
            settings: Object.assign(d.settings, s.settings),
          });
        } else {
          const old = JSON.parse(localStorage.getItem(OLD)); // carry coins over from the cartoon version
          if (old && old.coins) { this.data.coins = old.coins; this.save(); }
        }
      } catch (e) { /* storage blocked: play without saving */ }
    },
    save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) {} },
    reset() { const keep = this.data.settings; this.data = fresh(); this.data.settings = keep; this.save(); }, // progress only
  };
})(window.SS);
