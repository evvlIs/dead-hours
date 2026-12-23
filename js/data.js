// DEAD HOURS — game data: outfits, gear, perks, weapons, zombies, maps, save file
window.SS = window.SS || {};
(function (SS) {
  SS.TITLE = 'DEAD HOURS';

  // Phones / tablets: a touchscreen and no mouse or touchpad. Touchscreen laptops are computers (Firefox on Windows calls
  // their main pointer "coarse", so that alone is not enough). iPadOS reports itself as a Mac with touch points.
  // Which controls show is decided live in js/touch.js: a finger on the screen brings the touch controls, a mouse takes them away.
  const mq = (q) => typeof matchMedia !== 'undefined' && matchMedia(q).matches;
  SS.hasTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
  SS.finePointer = mq('(any-pointer: fine)'); // a mouse or touchpad is there
  SS.mobile = (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)) || (mq('(pointer: coarse)') && !SS.finePointer);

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
      music: 0.6, soundtrack: 'original', gunSound: 'soft', zombieSounds: true, happenings: true, talk: 'on', slowmo: true,
      fpsCap: 'off', autoRes: true, crowdCap: 'auto', lampsMax: 'auto', decals: SS.mobile ? 'low' : 'normal', menuFx: !SS.mobile,
      crosshair: 'classic', crossColor: 'white', crossSize: 1, vmFov: 54, crouch: 'hold', flashlight: true,
    };
  };
  // crosshairs to pick from in Settings (drawn in style.css: .xh.cx-<id>), and their colours
  SS.CROSSHAIRS = [['classic', 'Classic'], ['dot', 'Dot'], ['plus', 'Plus'], ['tee', 'T'], ['x', 'X'], ['thick', 'Bold'], ['fine', 'Fine'], ['circle', 'Circle'],
    ['scope', 'Scope'], ['holo', 'Holo'], ['bracket', 'Brackets'], ['chevron', 'Chevron'], ['diamond', 'Diamond'], ['skull', 'Skull'], ['heart', 'Heart'], ['none', 'None']];
  SS.CROSS_COLORS = { white: 'rgba(255,255,255,.9)', red: '#ff3a3a', green: '#46ff6e', cyan: '#3ae8ff', yellow: '#ffe03a', pink: '#ff5ad0', purple: '#b06aff', orange: '#ff9a2a' };
  SS.settings = () => SS.Save.data.settings;
  SS.qual = () => SS.QUALITY[SS.Save.data.settings.quality] || SS.QUALITY.high;
  SS.goreMul = () => ({ low: 0.3, normal: 1, extreme: 2 })[SS.Save.data.settings.gore] || 1;

  // ---------- Outfits (player skins) ----------
  // top/legs: fabric color + pattern; hair: color + style (gfx.js HAIR, and the newer ones in js/hairdos.js); hairAcc: the colour of a style's clip, ribbon or flowers
  SS.OUTFITS = [
    // body: 'm' boy / 'f' girl. sleeves: long, short or none (bare arms). sleeveColor: a different colour for the sleeves.
    // ---- Boys ----
    { id: 'survivor', name: 'Survivor',     price: 0,    body: 'm', top: [0x4f5a36, 'jacket'],  legs: [0x2b3a58, 'jeans'], shoes: 0x3b2a1e, skin: 0xd9a882, hair: [0x3b2718, 'short'], sleeves: 'long' },
    { id: 'officer',  name: 'Night Officer', price: 150, body: 'm', top: [0x1f2a44, 'uniform'], legs: [0x18203a, 'plain'], shoes: 0x111111, skin: 0xb8805c, hair: [0x111111, 'buzz'],  sleeves: 'short' },
    { id: 'hunter',   name: 'Deer Hunter',  price: 300,  body: 'm', top: [0x4a5a2a, 'camo'],    legs: [0x5a4a32, 'plain'], shoes: 0x3b2a1e, skin: 0xe0b090, hair: [0x5a3a1a, 'short'], sleeves: 'long' },
    { id: 'jock',     name: 'Varsity Jock', price: 350,  body: 'm', top: [0x6a1420, 'varsity'], legs: [0x2b3a58, 'jeans'], shoes: 0xe8e4dc, skin: 0xc8946a, hair: [0x2a1a10, 'curly'], sleeves: 'long', sleeveColor: 0xe8dcc0 },
    { id: 'biker',    name: 'Road Biker',   price: 380,  body: 'm', top: [0x181818, 'leather'], legs: [0x2b3a58, 'jeans'], shoes: 0x111111, skin: 0xe8c0a0, hair: [0xc8a860, 'long'], sleeves: 'long' },
    { id: 'mechanic', name: 'Grease Monkey', price: 400, body: 'm', top: [0x2a3a5a, 'overalls'], legs: [0x2a3a5a, 'overalls'], shoes: 0x2a2018, skin: 0x8a5a3a, hair: [0x111111, 'undercut'], sleeves: 'short' },
    { id: 'lab',      name: 'Lab Coat',     price: 450,  body: 'm', top: [0xdedcd2, 'coat'],    legs: [0x44444a, 'plain'], shoes: 0x2a2a2a, skin: 0xf0d0b8, hair: [0x8a8a8a, 'bald'], sleeves: 'long' },
    { id: 'punk',     name: 'Gutter Punk',  price: 500,  body: 'm', top: [0x141414, 'punk'],    legs: [0x3a4a6a, 'ripped'], shoes: 0x101010, skin: 0xe8c8b0, hair: [0x5ad040, 'mohawk'], sleeves: 'none' },
    { id: 'detective', name: 'Night Detective', price: 550, body: 'm', top: [0xa08a64, 'trench'], legs: [0x3a3024, 'plain'], shoes: 0x2a1a10, skin: 0xd8a880, hair: [0x1a1410, 'slick'], sleeves: 'long' },
    { id: 'soldier',  name: 'Soldier',      price: 600,  body: 'm', top: [0x6b6440, 'camo'],    legs: [0x5e5838, 'camo'],  shoes: 0x2a2418, skin: 0x8a5a3a, hair: [0x111111, 'buzz'],  sleeves: 'long' },
    { id: 'exorcist', name: 'The Exorcist', price: 700,  body: 'm', top: [0x121214, 'priest'],  legs: [0x121214, 'plain'], shoes: 0x0a0a0a, skin: 0xe0c0a8, hair: [0x9a9a9a, 'slick'], sleeves: 'long' },
    { id: 'butcher',  name: 'The Butcher',  price: 850,  body: 'm', top: [0xd8d6cc, 'apron'],   legs: [0x2a2a2a, 'plain'], shoes: 0x1a1a1a, skin: 0xe0b8a0, hair: [0x222222, 'bald'], sleeves: 'short' },
    { id: 'hazmat',   name: 'Hazmat',       price: 1100, body: 'm', top: [0xd8b01c, 'hazmat'],  legs: [0xd8b01c, 'hazmat'], shoes: 0x222222, skin: 0xd9a882, hair: [0xd8b01c, 'hood'], sleeves: 'long', gloves: 0x222222 },
    { id: 'insomniac', name: 'The Insomniac', price: 320, body: 'm', top: [0x2a2e38, 'hoodie'], legs: [0x2b3448, 'jeans'], shoes: 0x2a2a2a, skin: 0xdcb49a, hair: [0x2a1e16, 'short'], sleeves: 'long' },
    { id: 'guard',    name: 'Night Watchman', price: 420, body: 'm', top: [0x4a5260, 'guard'],  legs: [0x23262c, 'plain'], shoes: 0x121212, skin: 0xc8946a, hair: [0x3a2a1c, 'buzz'], sleeves: 'short' },
    { id: 'tracksuit', name: 'Corner Boy',   price: 480, body: 'm', top: [0x1c2a4a, 'track'],   legs: [0x1c2a4a, 'track'], shoes: 0xe0ddd4, skin: 0xb07850, hair: [0x111111, 'buzz'], sleeves: 'long' },
    { id: 'fisher',   name: 'Harbour Fisherman', price: 620, body: 'm', top: [0xc8a020, 'raincoat'], legs: [0x2a2e2a, 'plain'], shoes: 0x1a2a1a, skin: 0xd8a07a, hair: [0x8a6a4a, 'curly'], sleeves: 'long', gloves: 0xc87020 },
    { id: 'undertaker', name: 'The Undertaker', price: 900, body: 'm', top: [0x16161a, 'suit'], legs: [0x16161a, 'plain'], shoes: 0x0c0c0c, skin: 0xe6d0c0, hair: [0x2a2a2a, 'slick'], sleeves: 'long', gloves: 0x101010 },
    { id: 'firefighter', name: 'Last Fire Crew', price: 640, body: 'm', top: [0x8a7a52, 'turnout'], legs: [0x8a7a52, 'turnout'], shoes: 0x111111, skin: 0xc89470, hair: [0x2a1a10, 'buzz'], sleeves: 'long', gloves: 0x3a2c1c },
    { id: 'chef',     name: 'Graveyard Cook', price: 460, body: 'm', top: [0xe8e4da, 'chef'],    legs: [0xd8d4cc, 'check'], shoes: 0x1a1a1a, skin: 0xd8a07a, hair: [0x3a2a1a, 'short'], sleeves: 'long' },
    { id: 'trucker',  name: 'Long Haul Trucker', price: 360, body: 'm', top: [0x7a2020, 'plaid'], legs: [0x2b3a58, 'jeans'], shoes: 0x3b2a1e, skin: 0xd0a080, hair: [0x5a4030, 'curly'], sleeves: 'long' },
    { id: 'surgeon',  name: 'Night Surgeon', price: 560, body: 'm', top: [0x3a6a62, 'scrubs'],   legs: [0x3a6a62, 'plain'], shoes: 0xd8d8d4, skin: 0xe8c0a0, hair: [0x1a1410, 'slick'], sleeves: 'short', gloves: 0x9ac0d8 },
    { id: 'skater',   name: 'Skate Rat',    price: 280,  body: 'm', top: [0xc8901c, 'hoodie'],  legs: [0x3a4a6a, 'ripped'], shoes: 0x1a1a1a, skin: 0xe0b48e, hair: [0x6a3a1a, 'curly'], sleeves: 'long' },
    // ---- Girls ----
    { id: 'medic',    name: 'Paramedic',    price: 220,  body: 'f', top: [0x8c2420, 'reflective'], legs: [0x1c1c22, 'plain'], shoes: 0x1a1a1a, skin: 0xf0c8a8, hair: [0x7a4a22, 'ponytail'], sleeves: 'long' },
    { id: 'ranger',   name: 'Park Ranger',  price: 300,  body: 'f', top: [0x8a7a4a, 'ranger'],  legs: [0x4a4a2a, 'plain'], shoes: 0x4a3020, skin: 0xf2d0b4, hair: [0x9a3a14, 'braid'], sleeves: 'short' },
    { id: 'finalgirl', name: 'Final Girl',  price: 400,  body: 'f', top: [0xeeeae2, 'tank'],    legs: [0x3a4a70, 'jeans'], shoes: 0xe8e4dc, skin: 0xe8b898, hair: [0x4a2a14, 'long'], sleeves: 'none' },
    { id: 'nurse',    name: 'Night Nurse',  price: 450,  body: 'f', top: [0xe8eef0, 'nurse'],   legs: [0xe8e4e0, 'plain'], skirt: 0xe8eef0, shoes: 0xe8e4e0, skin: 0xffdcc8, hair: [0xe0c070, 'bun'], sleeves: 'short' },
    { id: 'rocker',   name: 'Riot Girl',    price: 500,  body: 'f', top: [0x161616, 'leather'], legs: [0x141418, 'plain'], skirt: 0x8a1420, skirtPat: 'tartan', shoes: 0x101010, skin: 0xf4d4c0, hair: [0xff6ab4, 'bob'], sleeves: 'long' },
    { id: 'witch',    name: 'Hex Witch',    price: 650,  body: 'f', top: [0x1c1424, 'witch'],   legs: [0x1c1424, 'plain'], skirt: 0x1c1424, skirtLen: 0.6, shoes: 0x0a0a0a, skin: 0xe8dcd8, hair: [0x101014, 'longstraight'], sleeves: 'long', eyes: 0x6a2a8a },
    { id: 'prom',     name: 'Bloody Prom Queen', price: 800, body: 'f', top: [0xe880a8, 'gown'], legs: [0xffd8e0, 'plain'], skirt: 0xe880a8, skirtLen: 0.66, skirtPat: 'gown', shoes: 0xe8c8d0, skin: 0xffe0d0, hair: [0xf0d890, 'long'], sleeves: 'none' },
    { id: 'commuter', name: 'Last Train Home', price: 340, body: 'f', top: [0x3a3046, 'peacoat'], legs: [0x1a1a20, 'plain'], skirt: 0x2a2a32, skirtPat: 'tartan', shoes: 0x141414, skin: 0xf0cfb8, hair: [0x2a1a12, 'bob'], sleeves: 'long' },
    { id: 'jogger',   name: 'Night Jogger',  price: 420, body: 'f', top: [0x2a3a3a, 'windbreaker'], legs: [0x141418, 'leggings'], shoes: 0xd8d4cc, skin: 0xc89070, hair: [0x111111, 'ponytail'], sleeves: 'long' },
    { id: 'waitress', name: 'Diner Waitress', price: 520, body: 'f', top: [0x7aa8a0, 'diner'], legs: [0xe8d8c8, 'plain'], skirt: 0x7aa8a0, skirtLen: 0.36, skirtPat: 'waistapron', shoes: 0xe8e4dc, skin: 0xf2d2bc, hair: [0xc86a2a, 'bun'], sleeves: 'short' },
    { id: 'mourner',  name: 'The Mourner',   price: 880, body: 'f', top: [0x111014, 'mourning'], legs: [0x111014, 'plain'], skirt: 0x111014, skirtLen: 0.7, skirtPat: 'lace', shoes: 0x0a0a0a, skin: 0xece0dc, hair: [0x0c0c0e, 'longstraight'], sleeves: 'long', gloves: 0x0e0e10, eyes: 0x5a6a7a },
    { id: 'cheer',    name: 'Cheer Captain', price: 480, body: 'f', top: [0x8a1424, 'cheer'],   legs: [0xf0e8e0, 'plain'], skirt: 0x8a1424, skirtLen: 0.32, shoes: 0xf0ece4, skin: 0xf2d0b8, hair: [0xe0b860, 'ponytail'], sleeves: 'none' },
    { id: 'goth',     name: 'Gloom Goth',    price: 560, body: 'f', top: [0x141016, 'corset'],  legs: [0x0e0e10, 'plain'], skirt: 0x2a1438, skirtLen: 0.4, skirtPat: 'tartan', shoes: 0x0a0a0a, skin: 0xf0e4e4, hair: [0x2a1440, 'longstraight'], sleeves: 'none', eyes: 0x6a3a8a },
    { id: 'sweater',  name: 'Yule Sweater',  price: 380, body: 'f', top: [0x8a1a1c, 'xmas'],    legs: [0x22252e, 'leggings'], shoes: 0x3a2a1e, skin: 0xf0cdb4, hair: [0x9a5a2a, 'braid'], sleeves: 'long' },
    { id: 'farmhand', name: 'Harvest Girl',  price: 340, body: 'f', top: [0x8a3a1a, 'plaid'],   legs: [0x3a4a6a, 'overalls'], shoes: 0x3b2a1e, skin: 0xe8b898, hair: [0xc87a30, 'bob'], sleeves: 'long' },
    // ---- Anime collection (original designs) ----
    { id: 'sailor',  name: 'Sailor Uniform', price: 450, anime: true, body: 'f', top: [0xf2f0ea, 'sailor'],  legs: [0x1c2440, 'plain'], skirt: 0x1c2a4e, shoes: 0x2a1a14, skin: 0xffe0cc, hair: [0xf2a8c8, 'twintails'], sleeves: 'long', eyes: 0xd0306a },
    { id: 'gakuran', name: 'Black Gakuran',  price: 450, anime: true, body: 'm', top: [0x15161c, 'gakuran'], legs: [0x15161c, 'plain'], shoes: 0x0e0e10, skin: 0xffdcc4, hair: [0x1e2850, 'spiky'], sleeves: 'long', eyes: 0x3a6ad8 },
    { id: 'shinobi', name: 'Night Shinobi',  price: 600, anime: true, body: 'f', top: [0x1a1e2c, 'ninja'],   legs: [0x1a1e2c, 'ninja'], shoes: 0x101014, skin: 0xf0cfb4, hair: [0x0e0e12, 'ponytail'], sleeves: 'long', gloves: 0x101014, eyes: 0x8a2030 },
    { id: 'idol',    name: 'Stage Idol',     price: 700, anime: true, body: 'f', top: [0xc8b0e8, 'idol'],    legs: [0xf4f0fa, 'plain'], skirt: 0xe8a0c8, shoes: 0xf4f0fa, skin: 0xffe6d6, hair: [0xb89ae8, 'longstraight'], sleeves: 'short', eyes: 0x8a4ad8 },
    { id: 'ronin',   name: 'Wandering Ronin', price: 800, anime: true, body: 'm', top: [0x3a2a4a, 'kimono'], legs: [0x2a2a30, 'plain'], shoes: 0x2a2018, skin: 0xe8c0a0, hair: [0xd8dce4, 'spiky'], sleeves: 'long', eyes: 0xc83030 },
    { id: 'miko',    name: 'Fox Shrine Maiden', price: 900, anime: true, body: 'f', top: [0xf6f2ea, 'kimono'], legs: [0xc8202a, 'plain'], skirt: 0xc8202a, skirtLen: 0.62, shoes: 0xf6f2ea, skin: 0xffe6d8, hair: [0xe8e4f0, 'longstraight'], sleeves: 'long', eyes: 0xe0a030 },
    { id: 'maid',    name: 'Café Maid',      price: 520, anime: true, body: 'f', top: [0x18161c, 'maid'],    legs: [0xf4f0ec, 'plain'], skirt: 0x18161c, skirtLen: 0.34, skirtPat: 'maidskirt', shoes: 0x141012, skin: 0xffe4d4, hair: [0x6a4a3a, 'bob'], sleeves: 'short', eyes: 0x8a4a2a },
    { id: 'courier', name: 'Neon Courier',   price: 650, anime: true, body: 'm', top: [0x121418, 'neon'],    legs: [0x121418, 'neon'], shoes: 0x101014, skin: 0xffdcc8, hair: [0xe8ecf4, 'spiky'], sleeves: 'long', gloves: 0x101014, eyes: 0x20d8e8 },
    { id: 'starlit', name: 'Starlit Witch',  price: 850, anime: true, body: 'f', top: [0x2a1e4a, 'magical'], legs: [0x2a1e4a, 'plain'], skirt: 0x3a2a6a, skirtLen: 0.4, skirtPat: 'stars', shoes: 0x1a1430, skin: 0xffe6dc, hair: [0xd8c8f8, 'twintails'], sleeves: 'short', eyes: 0xb070ff },
    { id: 'blazer',  name: 'Academy Blazer', price: 520, anime: true, body: 'm', top: [0x1a2440, 'blazer'], legs: [0x2a2a34, 'plain'], shoes: 0x2a1a14, skin: 0xffdcc8, hair: [0x6a4a3a, 'short'], sleeves: 'long', eyes: 0x8a5a2a },
    { id: 'pilot',   name: 'Unit Pilot',     price: 780, anime: true, body: 'f', top: [0x22262e, 'plugsuit'], legs: [0x22262e, 'plugsuit'], shoes: 0x2a2a34, skin: 0xffe2d4, hair: [0xc8d0e8, 'bob'], sleeves: 'long', gloves: 0x22262e, eyes: 0x20c8b0 },
    { id: 'butler',  name: 'Midnight Butler', price: 750, anime: true, body: 'm', top: [0x121216, 'butler'], legs: [0x121216, 'plain'], shoes: 0x0a0a0c, skin: 0xffe0cc, hair: [0x1a1a22, 'slick'], sleeves: 'long', plainSleeves: true, gloves: 0xf4f2ee, eyes: 0xc81a2a },
    { id: 'banchou', name: 'Rooftop Delinquent', price: 680, anime: true, body: 'm', top: [0x16182a, 'banchou'], legs: [0x16182a, 'plain'], shoes: 0x2a1e14, skin: 0xf6d2b8, hair: [0xe8a020, 'wildmane'], sleeves: 'long', plainSleeves: true, eyes: 0xe86a10, adorn: ['chain'] },
    { id: 'onmyoji', name: 'Talisman Exorcist', price: 950, anime: true, body: 'm', top: [0x101014, 'ofuda'], legs: [0x101014, 'plain'], shoes: 0x0a0a0c, skin: 0xffe2d0, hair: [0xeef0f6, 'longstraight'], sleeves: 'long', plainSleeves: true, gloves: 0x101014, eyes: 0xe8b020 },
    { id: 'festival', name: 'Lantern Festival', price: 900, anime: true, body: 'f', top: [0x2a1e5a, 'furisode'], legs: [0xf4efe4, 'plain'], skirt: 0x2a1e5a, skirtLen: 0.7, skirtPat: 'blossom', shoes: 0xf4efe4, skin: 0xffe6d8, hair: [0x14101a, 'hime'], sleeves: 'long', plainSleeves: 'blossom', eyes: 0xd83a6a },
    { id: 'kitty',   name: 'Sleepy Kitty Hoodie', price: 560, anime: true, body: 'f', top: [0xd8c8f0, 'cathoodie'], legs: [0x2a2a38, 'leggings'], skirt: 0x2a2a38, skirtLen: 0.26, skirtPat: 'pleats', shoes: 0xf4f0f4, skin: 0xffe6da, hair: [0xf0a8c8, 'sidetail'], sleeves: 'long', eyes: 0x8a5ae8 },
    { id: 'roseknight', name: 'Rose Knight', price: 1000, anime: true, body: 'f', top: [0x1e3a8a, 'knight'], legs: [0x1e2a4a, 'plain'], skirt: 0x1e3a8a, skirtLen: 0.46, skirtPat: 'pleats', shoes: 0x6a7280, skin: 0xffe4d4, hair: [0xf2d070, 'ponytail'], sleeves: 'long', plainSleeves: 'mail', gloves: 0x9aa2ae, eyes: 0x2a8ad8 },
    // ---- Nightmares (a new type: masks and things that should not be walking around) ----
    { id: 'plague',   name: 'Plague Doctor',  price: 1200, nightmare: true, body: 'm', top: [0x1a1612, 'plague'], legs: [0x1a1612, 'plain'], shoes: 0x0e0c0a, skin: 0xd8c0a8, hair: [0x1a1a1a, 'slick'], sleeves: 'long', gloves: 0x2a2016, mask: 'plague' },
    { id: 'sackhead', name: 'Sackhead',       price: 1000, nightmare: true, body: 'm', top: [0x4a4a3a, 'overalls'], legs: [0x3a3a2e, 'overalls'], shoes: 0x2a2016, skin: 0xc8a888, hair: [0x2a2016, 'bald'], sleeves: 'short', mask: 'sack' },
    { id: 'scarecrow', name: 'The Scarecrow', price: 1100, nightmare: true, body: 'm', top: [0x6a4a2a, 'patched'], legs: [0x3a3a4a, 'patched'], shoes: 0x2a1a10, skin: 0xc8a070, hair: [0xc8a040, 'bald'], sleeves: 'long', gloves: 0x6a5a30, mask: 'scarecrow' },
    { id: 'doll',     name: 'Porcelain Doll', price: 1400, nightmare: true, body: 'f', top: [0x5a1a2a, 'victorian'], legs: [0xf0ece4, 'plain'], skirt: 0x5a1a2a, skirtLen: 0.5, skirtPat: 'lace', shoes: 0x1a1010, skin: 0xf4efe8, hair: [0xd8b070, 'curly'], sleeves: 'long', eyes: 0x3a7ad8, mask: 'porcelain' },
    { id: 'mummy',    name: 'The Wrapped',    price: 1150, nightmare: true, body: 'm', top: [0xc8b890, 'bandages'], legs: [0xc8b890, 'bandages'], shoes: 0x6a5a40, skin: 0x8a7a5a, hair: [0x2a2016, 'bald'], sleeves: 'long', gloves: 0xb8a880, mask: 'wrapped' },
    { id: 'stag',     name: 'The Stag',       price: 1300, nightmare: true, body: 'm', top: [0x3a2e22, 'trench'], legs: [0x2a2620, 'plain'], shoes: 0x1a120c, skin: 0xc8b8a0, hair: [0x1a1410, 'bald'], sleeves: 'long', gloves: 0x1a1410, mask: 'stag' },
    // ---- Gothic (dressed for a funeral, some of them their own) ----
    { id: 'count',     name: 'The Count',        price: 1250, gothic: true, body: 'm', top: [0x121014, 'vampire'], legs: [0x0e0c10, 'plain'], shoes: 0x080808, skin: 0xeee4e2, hair: [0x0a0a0c, 'slick'], sleeves: 'long', gloves: 0xe8e4dc, eyes: 0x9a1018, adorn: ['cape'], lining: 0x6a0a14 , plainSleeves: true },
    { id: 'digger',    name: 'The Gravedigger',  price: 950,  gothic: true, body: 'm', top: [0x2e2e26, 'gravedigger'], legs: [0x2a261e, 'plain'], shoes: 0x1e160e, skin: 0xc8a890, hair: [0x5a5a54, 'long'], sleeves: 'long', gloves: 0x3a2a1a, eyes: 0x6a7a6a, mask: 'gravehat' },
    { id: 'headsman',  name: 'The Headsman',     price: 1150, gothic: true, body: 'm', top: [0x2a1a12, 'headsman'], legs: [0x1a1410, 'plain'], shoes: 0x100c08, skin: 0xd0a888, hair: [0x1a1410, 'bald'], sleeves: 'none', gloves: 0x1a1008, mask: 'hangman' },
    { id: 'widow',     name: 'Black Widow Bride', price: 1300, gothic: true, body: 'f', top: [0x0e0c10, 'widow'], legs: [0x0e0c10, 'plain'], skirt: 0x0e0c10, skirtLen: 0.74, skirtPat: 'widowskirt', shoes: 0x080808, skin: 0xf2e6e2, hair: [0x0a0a0c, 'longstraight'], sleeves: 'long', gloves: 0x0c0a0c, eyes: 0x4a5a6a, mask: 'veil' , plainSleeves: true },
    { id: 'crowmother', name: 'Crow Mother',     price: 1200, gothic: true, body: 'f', top: [0x101012, 'feathers'], legs: [0x101012, 'plain'], skirt: 0x141216, skirtLen: 0.68, skirtPat: 'rags', shoes: 0x0a0a0a, skin: 0xe2d6d2, hair: [0x08080a, 'longstraight'], sleeves: 'long', eyes: 0x1a1a1a, mask: 'crowcrown', adorn: ['feathers'] },
    { id: 'sister',    name: 'Crypt Sister',     price: 1100, gothic: true, body: 'f', top: [0x0c0c0e, 'habit'], legs: [0x0c0c0e, 'plain'], skirt: 0x0c0c0e, skirtLen: 0.76, skirtPat: 'habitskirt', shoes: 0x080808, skin: 0xe8dcd4, hair: [0x0c0c0e, 'bun'], sleeves: 'long', eyes: 0x2a2a2a, mask: 'wimple' , plainSleeves: true },
    { id: 'saint',     name: 'The Hollow Saint', price: 1400, gothic: true, body: 'm', top: [0xb8ac8e, 'shroud'], legs: [0xa89c80, 'plain'], skirt: 0xb0a486, skirtLen: 0.8, skirtPat: 'habitskirt', shoes: 0x3a2e20, skin: 0xd8c8b0, hair: [0x1a1410, 'bald'], sleeves: 'long', gloves: 0xc8bca0, mask: 'saint' , plainSleeves: true },
    // ---- Sinister: boys ----
    { id: 'ferryman', name: 'The Ferryman',      price: 1350, sinister: true, body: 'm', top: [0x1a1812, 'ferryman'], legs: [0x121008, 'plain'], skirt: 0x16140e, skirtLen: 0.84, skirtPat: 'robeskirt', shoes: 0x0a0806, skin: 0x9a948a, hair: [0x0a0a0a, 'bald'], sleeves: 'long', gloves: 0x1a1612, mask: 'ferryman', plainSleeves: 'burlap' },
    { id: 'finder',   name: 'The Witch Finder',  price: 1150, sinister: true, body: 'm', top: [0x141210, 'finder'], legs: [0x141210, 'plain'], shoes: 0x0e0a08, skin: 0xd8b8a0, hair: [0x3a2a1a, 'long'], sleeves: 'long', gloves: 0x2a1e14, eyes: 0x5a6a7a, mask: 'capotain', plainSleeves: true },
    { id: 'guest',    name: 'The Masked Guest',  price: 1300, sinister: true, body: 'm', top: [0x0e0c12, 'guest'], legs: [0x0e0c12, 'plain'], shoes: 0x060606, skin: 0xe8dcd0, hair: [0x101010, 'slick'], sleeves: 'long', gloves: 0xe8e2d4, mask: 'volto', adorn: ['cape'], lining: 0xa07a28, plainSleeves: true },
    { id: 'acolyte',  name: 'The Acolyte',       price: 1200, sinister: true, body: 'm', top: [0x4a0a0e, 'cult'], legs: [0x2a0608, 'plain'], skirt: 0x420a0e, skirtLen: 0.82, skirtPat: 'robeskirt', shoes: 0x0a0606, skin: 0xc8a890, hair: [0x111111, 'bald'], sleeves: 'long', gloves: 0x1a0a0a, mask: 'cowl', plainSleeves: true },
    { id: 'fool',     name: 'The Fool',          price: 1100, sinister: true, body: 'm', top: [0x5a0c12, 'motley'], legs: [0x5a0c12, 'harlequin'], shoes: 0x0e0a0c, skin: 0xe8dcd4, hair: [0x0e0e0e, 'bald'], sleeves: 'long', gloves: 0xe8e2d8, mask: 'jester' },
    // ---- Sinister: girls ----
    { id: 'banshee',  name: 'The Banshee',       price: 1250, sinister: true, body: 'f', top: [0x8a8a86, 'banshee'], legs: [0x6a6a66, 'plain'], skirt: 0x7a7a76, skirtLen: 0.78, skirtPat: 'rags', shoes: 0x2a2a28, skin: 0xd8dcdc, hair: [0xd0d4d6, 'hag'], sleeves: 'long', plainSleeves: true, mask: 'banshee' },
    { id: 'countess', name: 'The Blood Countess', price: 1400, sinister: true, body: 'f', top: [0x5a0a14, 'countess'], legs: [0x1a0608, 'plain'], skirt: 0x5a0a14, skirtLen: 0.76, skirtPat: 'velvet', shoes: 0x0a0606, skin: 0xf4ece8, hair: [0x2a0e0a, 'bun'], sleeves: 'long', plainSleeves: true, eyes: 0x6a1a10, adorn: ['ruff', 'bloodlips'] },
    { id: 'drowned',  name: 'The Drowned',       price: 1150, sinister: true, body: 'f', top: [0xa8b0a8, 'drowned'], legs: [0x8a948c, 'plain'], skirt: 0x9aa49c, skirtLen: 0.66, skirtPat: 'drownedskirt', shoes: 0x2a322c, skin: 0xa8b4b4, hair: [0x141a16, 'hag'], sleeves: 'none', eyes: 0xd8e0dc, adorn: ['weeds'] },
    { id: 'mothqueen', name: 'The Moth Queen',   price: 1300, sinister: true, body: 'f', top: [0x6a5a48, 'moth'], legs: [0x3a3028, 'plain'], skirt: 0x5a4c3c, skirtLen: 0.72, skirtPat: 'mothskirt', shoes: 0x1a1410, skin: 0xe8dcd0, hair: [0xd8ccb0, 'longstraight'], sleeves: 'long', plainSleeves: true, eyes: 0x101010, mask: 'mothcrown' },
    { id: 'medium',   name: 'The Medium',        price: 1100, sinister: true, body: 'f', top: [0x2a1e2a, 'medium'], legs: [0x1a141a, 'plain'], skirt: 0x2a1e2a, skirtLen: 0.7, skirtPat: 'lace', shoes: 0x0e0a0c, skin: 0xeee2dc, hair: [0x3a1a12, 'bun'], sleeves: 'long', plainSleeves: true, mask: 'blindfold' },
    { id: 'lamb',     name: 'The Lamb',          price: 1350, sinister: true, body: 'f', top: [0xe0dace, 'lamb'], legs: [0xd8d2c6, 'plain'], skirt: 0xe0dace, skirtLen: 0.64, skirtPat: 'lambskirt', shoes: 0x3a2a22, skin: 0xe8d4c4, hair: [0x1a120e, 'longstraight'], sleeves: 'short', mask: 'lamb' },
    // ---- Emo collection (original designs): side fringes over one eye, dyed streaks, eyeliner, studs, stripes and checks ----
    { id: 'heartbreak', name: 'Heartbreak Kid', price: 900, emo: true, body: 'm', top: [0x121114, 'emotee:#c0102a'], legs: [0x101014, 'ripped'], shoes: 0x0a0a0a, skin: 0xead8cc, hair: [0x0a0a0c, 'emofringe'], sleeves: 'short', eyes: 0x5a6a7a, accent: 0xc0102a, plainSleeves: true, adorn: ['streak', 'eyeliner', 'studbelt', 'warmers'] },
    { id: 'sadsong',    name: 'Sad Song',       price: 950, emo: true, body: 'm', top: [0x1e1e24, 'zipup:#5a7ad8'], legs: [0x0e0e12, 'ripped'], shoes: 0x0c0c0e, skin: 0xe4d4c8, hair: [0x0c0c0e, 'emofringe'], sleeves: 'long', eyes: 0x4a6a8a, accent: 0x3a6ad8, adorn: ['streak', 'eyeliner', 'lipring', 'chain'] },
    { id: 'static',     name: 'Scene Static',   price: 1000, emo: true, body: 'm', top: [0x141416, 'emotee:#2ad0c0'], legs: [0x0e0e10, 'jeans'], shoes: 0xe8e8e4, skin: 0xead8cc, hair: [0x0a0a0c, 'scene'], sleeves: 'long', sleeveColor: 0x2ad0c0, sleevePat: 'stripes:#0c0c0e', eyes: 0x3a7a6a, accent: 0x2ad0c0, adorn: ['streak', 'studbelt', 'choker', 'chain'] },
    { id: 'nightlight', name: 'Night Light',    price: 950, emo: true, body: 'f', top: [0x121114, 'emotee:#c0102a'], legs: [0xb01024, 'stripes:#0c0c0e'], skirt: 0x7a0a14, skirtLen: 0.3, skirtPat: 'tartan', shoes: 0x0a0a0a, skin: 0xf0e2d8, hair: [0x0a0a0c, 'emoshag'], sleeves: 'short', eyes: 0x4a5a6a, accent: 0xc0102a, plainSleeves: true, adorn: ['streak', 'eyeliner', 'choker', 'warmers'] },
    { id: 'velvetcrush', name: 'Velvet Crush',  price: 1000, emo: true, body: 'f', top: [0x3a1a4a, 'zipup:#e8407a'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x0e0c10, skirtLen: 0.28, skirtPat: 'checker:#e8e4dc', shoes: 0x0a0a0a, skin: 0xf0e2d8, hair: [0x1a0e22, 'emoshag'], sleeves: 'long', eyes: 0x6a4a7a, accent: 0xe8407a, adorn: ['streak', 'eyeliner', 'lipring', 'studbelt'] },
    { id: 'paperhearts', name: 'Paper Hearts',  price: 1050, emo: true, body: 'f', top: [0xe85a96, 'checker:#0c0c0e'], legs: [0xe85a96, 'stripes:#0c0c0e'], skirt: 0x0c0c0e, skirtLen: 0.27, skirtPat: 'plain', shoes: 0x0c0c0e, skin: 0xf2e4da, hair: [0xe8dcc8, 'scene'], sleeves: 'none', eyes: 0x3a5a7a, accent: 0xe85a96, adorn: ['streak', 'eyeliner', 'choker', 'warmers', 'studbelt'] },
    { id: 'brokenrecord', name: 'Broken Record', price: 950, emo: true, body: 'm', top: [0x1a1a1e, 'recordtee:#c0102a'], legs: [0x0e0e12, 'ripped'], shoes: 0x0a0a0a, skin: 0xead8cc, hair: [0x0a0a0c, 'emofringe'], sleeves: 'short', plainSleeves: true, eyes: 0x5a6a7a, accent: 0xc0102a, adorn: ['streak', 'eyeliner', 'studbelt', 'chain'] },
    { id: 'ghostnote',  name: 'Ghost Note',     price: 950, emo: true, body: 'm', top: [0x24242a, 'ghosttee:#5a9ae8'], legs: [0x16161c, 'jeans'], shoes: 0xe8e8e4, skin: 0xe4d4c8, hair: [0x14100e, 'scene'], sleeves: 'short', plainSleeves: true, eyes: 0x4a6a8a, accent: 0x5a9ae8, adorn: ['streak', 'lipring', 'warmers'] },
    { id: 'lightsout',  name: 'Lights Out',     price: 1000, emo: true, body: 'm', top: [0x2e0e14, 'bulbtee:#f0c040'], legs: [0x0c0c0e, 'ripped'], shoes: 0x0a0a0a, skin: 0xead8cc, hair: [0x0a0a0c, 'emofringe'], sleeves: 'short', plainSleeves: true, eyes: 0x6a5a4a, accent: 0xc0102a, adorn: ['eyeliner', 'choker', 'studbelt', 'warmers'] },
    { id: 'sweetmisery', name: 'Sweet Misery',  price: 1000, emo: true, body: 'f', top: [0xe86a9a, 'skulltee:#0c0c0e'], legs: [0xe86a9a, 'stripes:#0c0c0e'], skirt: 0x0e0c10, skirtLen: 0.28, skirtPat: 'checker:#e86a9a', shoes: 0x0a0a0a, skin: 0xf0e2d8, hair: [0x0a0a0c, 'emobangs'], sleeves: 'short', plainSleeves: true, eyes: 0x4a5a6a, accent: 0xe86a9a, adorn: ['bangstreak', 'eyeliner', 'choker', 'warmers'] },
    { id: 'cassettetears', name: 'Cassette Tears', price: 1000, emo: true, body: 'f', top: [0xd8c8f0, 'cassettetee:#8a4ad8'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x2e1a40, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0x0a0a0a, skin: 0xf2e4da, hair: [0x1a1020, 'bangtails'], sleeves: 'short', plainSleeves: true, eyes: 0x6a4a7a, accent: 0x8a4ad8, adorn: ['bangstreak', 'eyeliner', 'lipring', 'studbelt'] },
    { id: 'spiderlullaby', name: 'Spider Lullaby', price: 1050, emo: true, body: 'f', top: [0x121114, 'webtee:#c0102a'], legs: [0x101014, 'stripes:#8a1020'], skirt: 0x6a0a14, skirtLen: 0.3, skirtPat: 'tartan', shoes: 0x0a0a0a, skin: 0xf0e2d8, hair: [0x0a0a0c, 'bangbob'], sleeves: 'short', plainSleeves: true, eyes: 0x4a4a5a, accent: 0xc0102a, adorn: ['bangstreak', 'eyeliner', 'choker', 'studbelt'] },
    { id: 'moonmoth', name: 'Moon Moth', price: 1050, emo: true, body: 'f', top: [0x0e0c10, 'batprint:#c8c0e8'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x16101c, skirtLen: 0.27, skirtPat: 'lace', shoes: 0x0a0a0a, skin: 0xf2e8e4, hair: [0x0a0a0c, 'bangbob'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a4a7a, accent: 0xc8c0e8, adorn: ['eyeliner', 'darklips', 'choker', 'warmers'] },
    { id: 'bloodorchid', name: 'Blood Orchid', price: 1100, emo: true, body: 'f', top: [0x5a0a14, 'skulltee:#0c0c0e'], legs: [0x0e0c10, 'stripes:#5a0a14'], skirt: 0x0e0c10, skirtLen: 0.28, skirtPat: 'pleats', shoes: 0x0a0606, skin: 0xf4ece8, hair: [0x2a0608, 'emoshag'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a1a10, accent: 0xa00a1e, adorn: ['bangstreak', 'eyeliner', 'darklips', 'studbelt'] },
    { id: 'hollowheart', name: 'Hollow Heart', price: 1050, emo: true, body: 'f', top: [0x121114, 'webtee:#8a4ad8'], legs: [0x2a0e3a, 'stripes:#0c0c0e'], skirt: 0x2a0e3a, skirtLen: 0.3, skirtPat: 'tartan', shoes: 0x0a0a0a, skin: 0xf0e4e0, hair: [0x1a0c24, 'bangtails'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a3a8a, accent: 0x8a4ad8, adorn: ['bangstreak', 'eyeliner', 'lipring', 'choker'] },
    { id: 'ravenwaltz', name: 'Raven Waltz', price: 1050, emo: true, body: 'f', top: [0x0c0c0e, 'ghosttee:#e8e4dc'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x0c0c0e, skirtLen: 0.3, skirtPat: 'checker:#e8e4dc', shoes: 0x0a0a0a, skin: 0xf2e8e4, hair: [0x0a0a0c, 'emobangs'], sleeves: 'cap', plainSleeves: true, eyes: 0x4a4a5a, accent: 0xe8e4dc, adorn: ['eyeliner', 'darklips', 'choker', 'studbelt'] },
    { id: 'poisonkiss', name: 'Poison Kiss', price: 1100, emo: true, body: 'f', top: [0x121114, 'emotee:#9ae81a'], legs: [0x0e0c10, 'stripes:#9ae81a'], skirt: 0x0e0c10, skirtLen: 0.27, skirtPat: 'tartan', shoes: 0x0a0a0a, skin: 0xf0e4e0, hair: [0x0a0a0c, 'scene'], sleeves: 'cap', plainSleeves: true, eyes: 0x3a6a2a, accent: 0x9ae81a, adorn: ['bangstreak', 'eyeliner', 'lipring', 'warmers'] },
    { id: 'lastdance', name: 'Last Dance', price: 1050, emo: true, body: 'f', top: [0x2a0e1a, 'cassettetee:#e85a96'], legs: [0xe85a96, 'stripes:#0c0c0e'], skirt: 0x0c0c0e, skirtLen: 0.28, skirtPat: 'pleats', shoes: 0x0a0a0a, skin: 0xf2e4da, hair: [0x1a0e14, 'bangtails'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a3a5a, accent: 0xe85a96, adorn: ['bangstreak', 'eyeliner', 'choker', 'studbelt'] },
    { id: 'gravewire', name: 'Grave Wire', price: 1050, emo: true, body: 'm', top: [0x0e0e10, 'batprint:#c0102a'], legs: [0x0c0c0e, 'ripped'], shoes: 0x0a0a0a, skin: 0xead8cc, hair: [0x0a0a0c, 'emofringe'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a2a2a, accent: 0xc0102a, adorn: ['streak', 'eyeliner', 'studbelt', 'chain'] },
    { id: 'deadsignal', name: 'Dead Signal', price: 1000, emo: true, body: 'm', top: [0x16161c, 'recordtee:#2ad0c0'], legs: [0x101014, 'jeans'], shoes: 0xe8e8e4, skin: 0xe4d4c8, hair: [0x0c0c0e, 'scene'], sleeves: 'cap', plainSleeves: true, eyes: 0x3a6a6a, accent: 0x2ad0c0, adorn: ['streak', 'lipring', 'warmers'] },
    { id: 'ashenhymn', name: 'Ashen Hymn', price: 1100, emo: true, body: 'm', top: [0x2a2a2e, 'skulltee:#0c0c0e'], legs: [0x3a0a10, 'tartan'], shoes: 0x0a0a0a, skin: 0xe8dcd4, hair: [0xe8e4dc, 'emofringe'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a6a7a, accent: 0x8a0a1a, adorn: ['eyeliner', 'darklips', 'studbelt', 'chain'] },
    { id: 'nightshift', name: 'Night Shift', price: 380, body: 'f', top: [0xe8e4dc, 'ghosttee:#2a2a30'], legs: [0x2b3a58, 'jeans'], shoes: 0xe8e4dc, skin: 0xe8b898, hair: [0x6a3a1a, 'ponytail'], sleeves: 'cap', plainSleeves: true },
    { id: 'garageband', name: 'Garage Band', price: 380, body: 'm', top: [0x3a4a2a, 'recordtee:#e8d8a0'], legs: [0x2b3a58, 'jeans'], shoes: 0x3b2a1e, skin: 0xc8946a, hair: [0x2a1a10, 'curly'], sleeves: 'cap', plainSleeves: true },
    { id: 'idolstage', name: 'Skull Idol', price: 650, anime: true, body: 'f', top: [0xf2a8c8, 'skulltee:#ffffff'], legs: [0xf0e8f0, 'plain'], skirt: 0x8a4ad8, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0xf0e8f0, skin: 0xffe0cc, hair: [0x9ad8f8, 'twintails'], sleeves: 'cap', plainSleeves: true, eyes: 0x3a8ad8 },
    { id: 'rivalkid', name: 'Delinquent Rival', price: 650, anime: true, body: 'm', top: [0xe8e4dc, 'bulbtee:#d0306a'], legs: [0x1c2440, 'plain'], shoes: 0x2a1a14, skin: 0xffe0cc, hair: [0xf0c040, 'short'], sleeves: 'cap', plainSleeves: true, eyes: 0xd0306a },
    { id: 'ringgirl', name: 'Ring Girl', price: 900, carnival: true, body: 'f', top: [0xc0102a, 'stripes:#f0e8d8'], legs: [0xf0e8d8, 'stripes:#c0102a'], skirt: 0x1a1a40, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0x0a0a0a, skin: 0xf2d4c0, hair: [0xc86a2a, 'bob'], sleeves: 'cap', plainSleeves: true },
    { id: 'barker', name: 'Midway Barker', price: 900, carnival: true, body: 'm', top: [0xf0e8d8, 'stripes:#c0102a'], legs: [0x1a1a40, 'plain'], shoes: 0x0a0a0a, skin: 0xd8a880, hair: [0x2a1a10, 'slick'], sleeves: 'cap', plainSleeves: true },
    { id: 'sleepwalker', name: 'Sleepwalker', price: 1150, nightmare: true, body: 'f', top: [0xd8d0c8, 'ghosttee:#5a4a6a'], legs: [0xd8d0c8, 'plain'], skirt: 0xd8d0c8, skirtLen: 0.45, skirtPat: 'lace', shoes: 0xe0d8d0, skin: 0xe8e0e0, hair: [0x1a1a1a, 'longstraight'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a8a9a },
    { id: 'nightterror', name: 'Night Terror', price: 1150, nightmare: true, body: 'm', top: [0x2a2420, 'webtee:#d8d0c0'], legs: [0x2a2a2e, 'ripped'], shoes: 0x1a1612, skin: 0xd0c8c0, hair: [0x3a3a3a, 'short'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a2a1a },
    { id: 'cleaner', name: 'The Cleaner', price: 1200, sinister: true, body: 'm', top: [0x0c0c0e, 'skulltee:#8a0a1a'], legs: [0x0c0c0e, 'plain'], shoes: 0x080808, skin: 0xd8c0a8, hair: [0x111111, 'buzz'], sleeves: 'cap', plainSleeves: true, gloves: 0x101010 },
    { id: 'stalkerette', name: 'Red Hood Stalker', price: 1200, sinister: true, body: 'f', top: [0x6a0a14, 'webtee:#0c0c0e'], legs: [0x0c0c0e, 'plain'], skirt: 0x0c0c0e, skirtLen: 0.3, skirtPat: 'plain', shoes: 0x080808, skin: 0xf0e0d8, hair: [0x5a0a10, 'longstraight'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a1a10 },
    { id: 'butcherboy', name: 'The Butcher Boy', price: 1200, sinister: true, body: 'm', top: [0x2a2420, 'skulltee:#c8c0b0'], legs: [0x1a1614, 'ripped'], shoes: 0x0a0808, skin: 0xd0b8a8, hair: [0x111111, 'buzz'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a1a10, mask: 'sack' },
    { id: 'rabbitboy', name: 'The White Rabbit', price: 1250, sinister: true, body: 'm', top: [0x0c0c0e, 'ghosttee:#e8e4dc'], legs: [0x0c0c0e, 'plain'], shoes: 0x080808, skin: 0xe0d0c4, hair: [0x111111, 'short'], sleeves: 'cap', plainSleeves: true, eyes: 0x101010, mask: 'rabbit' },
    { id: 'dollface', name: 'The Doll Face', price: 1250, sinister: true, body: 'f', top: [0x121114, 'webtee:#e8e0d8'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x3a0a10, skirtLen: 0.3, skirtPat: 'pleats', shoes: 0x080808, skin: 0xf0e4e0, hair: [0x0a0a0c, 'longstraight'], sleeves: 'cap', plainSleeves: true, eyes: 0x101010, mask: 'porcelain' },
    { id: 'blindchoir', name: 'The Blind Choir', price: 1200, sinister: true, body: 'f', top: [0x6a0a14, 'batprint:#0c0c0e'], legs: [0x0c0c0e, 'stripes:#6a0a14'], skirt: 0x0c0c0e, skirtLen: 0.28, skirtPat: 'pleats', shoes: 0x080808, skin: 0xf2e8e4, hair: [0x2a0608, 'bangbob'], sleeves: 'cap', plainSleeves: true, mask: 'blindfold', adorn: ['bloodlips'] },
    { id: 'wilted', name: 'Wilted', price: 1050, emo: true, body: 'f', top: [0x121114, 'skulltee:#c8c0e8'], legs: [0x0e0c10, 'stripes:#5a2a8a'], skirt: 0x16101c, skirtLen: 0.28, skirtPat: 'tartan', shoes: 0x0a0a0a, skin: 0xf2e8e4, hair: [0x0a0a0c, 'sidebangs'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a4a7a, accent: 0x8a4ad8, adorn: ['eyeliner', 'darklips', 'choker', 'studbelt'] },
    { id: 'midnightmail', name: 'Midnight Letter', price: 1050, emo: true, body: 'f', top: [0x0e0c10, 'emotee:#c0102a'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x0e0c10, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0x0a0a0a, skin: 0xf0e2d8, hair: [0x2a0608, 'sidebangs'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a1a20, accent: 0xc0102a, adorn: ['eyeliner', 'lipring', 'choker', 'warmers'] },
    { id: 'frostbite', name: 'Frostbite', price: 1100, emo: true, body: 'f', top: [0x16161c, 'webtee:#9ad8f8'], legs: [0x0c0c0e, 'stripes:#9ad8f8'], skirt: 0x0c0c0e, skirtLen: 0.28, skirtPat: 'checker:#9ad8f8', shoes: 0x0a0a0a, skin: 0xf4eeec, hair: [0xe8e4dc, 'sidebangs'], sleeves: 'cap', plainSleeves: true, eyes: 0x3a6a8a, accent: 0x9ad8f8, adorn: ['eyeliner', 'choker', 'studbelt'] },
    { id: 'hollowgirl', name: 'The Hollow Girl', price: 1250, sinister: true, body: 'f', top: [0x0c0c0e, 'ghosttee:#c8c0b0'], legs: [0x0c0c0e, 'plain'], skirt: 0x1a0608, skirtLen: 0.3, skirtPat: 'lace', shoes: 0x080808, skin: 0xe8e0dc, hair: [0x0a0a0c, 'sidebangs'], sleeves: 'cap', plainSleeves: true, eyes: 0xd8e0dc, mask: 'sewneyes' },
    { id: 'redchapel', name: 'The Red Chapel', price: 1250, sinister: true, body: 'f', top: [0x5a0a14, 'skulltee:#0c0c0e'], legs: [0x0c0c0e, 'stripes:#5a0a14'], skirt: 0x0c0c0e, skirtLen: 0.3, skirtPat: 'tartan', shoes: 0x080808, skin: 0xf2e8e4, hair: [0x5a0a10, 'sidebangs'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a1a10, adorn: ['bloodlips'] },
    { id: 'ashwidow', name: 'The Ash Widow', price: 1300, sinister: true, body: 'f', top: [0x2a2a2e, 'webtee:#0c0c0e'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x16161a, skirtLen: 0.32, skirtPat: 'pleats', shoes: 0x080808, skin: 0xd8d4d4, hair: [0x9a9a9a, 'sidebangs'], sleeves: 'cap', plainSleeves: true, eyes: 0x101010, mask: 'veil' },
    // ---- Emo × Gothic (original designs): the fringe and the eyeliner, with lace, crosses, corsets, velvet and capes ----
    { id: 'nocturne',   name: 'Nocturne Kid',   price: 1100, emogoth: true, body: 'm', top: [0x111013, 'batprint:#8a0a1a'], legs: [0x0e0d10, 'ripped'], shoes: 0x0a0a0a, skin: 0xece0d8, hair: [0x0a0a0c, 'emofringe'], sleeves: 'long', sleeveColor: 0xd8c8bc, sleevePat: 'fishnet', eyes: 0x6a1a20, accent: 0x8a0a1a, adorn: ['streak', 'eyeliner', 'darklips', 'cross', 'studbelt', 'chain'] },
    { id: 'velvetghoul', name: 'Velvet Ghoul',  price: 1250, emogoth: true, body: 'm', top: [0x16101c, 'vampire'], legs: [0x4a1a6a, 'stripes:#0c0c0e'], shoes: 0x080808, skin: 0xf0e6e4, hair: [0x0a0a0c, 'scene'], sleeves: 'long', plainSleeves: true, eyes: 0x6a3a8a, accent: 0x7a2ab8, lining: 0x3a0a5a, adorn: ['streak', 'eyeliner', 'darklips', 'choker', 'cape'] },
    { id: 'gravepunk',  name: 'Grave Punk',     price: 1150, emogoth: true, body: 'm', top: [0x0e0e10, 'punk'], legs: [0x3a0a10, 'tartan'], shoes: 0x0a0a0a, skin: 0xe8dcd4, hair: [0xe8e4dc, 'emofringe'], sleeves: 'none', eyes: 0x5a6a7a, accent: 0x0c0c0e, adorn: ['streak', 'eyeliner', 'darklips', 'lipring', 'studbelt', 'warmers', 'cross'] },
    { id: 'lacelament', name: 'Lace Lament',    price: 1200, emogoth: true, body: 'f', top: [0x0e0c10, 'corset'], legs: [0xe0d0c8, 'fishnet'], skirt: 0x0e0c10, skirtLen: 0.42, skirtPat: 'lace', shoes: 0x080808, skin: 0xf2e8e4, hair: [0x0a0a0c, 'emoshag'], sleeves: 'none', gloves: 0x0c0a0c, eyes: 0x4a2a3a, accent: 0xa00a1e, adorn: ['streak', 'eyeliner', 'darklips', 'choker', 'cross'] },
    { id: 'bathaunt',   name: 'Bat Haunt',      price: 1150, emogoth: true, body: 'f', top: [0x121016, 'batprint:#7a2ab8'], legs: [0x5a2a8a, 'stripes:#0c0c0e'], skirt: 0x2a0e3a, skirtLen: 0.28, skirtPat: 'tartan', shoes: 0x0a0a0a, skin: 0xf0e4e0, hair: [0x1a0c24, 'scene'], sleeves: 'short', plainSleeves: true, eyes: 0x6a3a8a, accent: 0x9a4ae8, adorn: ['streak', 'eyeliner', 'darklips', 'choker', 'studbelt', 'warmers'] },
    { id: 'gravrose',   name: 'Grave Rose',     price: 1300, emogoth: true, body: 'f', top: [0x4a0a14, 'mourning'], legs: [0x7a0a1a, 'stripes:#0c0c0e'], skirt: 0x3a0812, skirtLen: 0.5, skirtPat: 'velvet', shoes: 0x0a0606, skin: 0xf4ece8, hair: [0x2a0608, 'emoshag'], sleeves: 'long', plainSleeves: true, eyes: 0x6a1a10, accent: 0x0c0c0e, lips: 0x3a0610, adorn: ['streak', 'eyeliner', 'darklips', 'cross', 'choker'] },
    // ---- New in every collection (isNew: a NEW tag on the card until you own it) ----
    { id: 'hearse',     name: 'The Hearse Driver', price: 1200, gothic: true, body: 'm', top: [0x101012, 'coachman'], legs: [0x0e0e10, 'plain'], shoes: 0x080808, skin: 0xe4d4c8, hair: [0x2a2420, 'long'], sleeves: 'long', plainSleeves: true, gloves: 0x0c0c0e, eyes: 0x4a5a6a, mask: 'hearsehat' },
    { id: 'belle',      name: 'Requiem Belle',     price: 1250, gothic: true, body: 'f', top: [0x121014, 'belle'], legs: [0x0c0c0e, 'stripes:#e8e4dc'], skirt: 0x121014, skirtLen: 0.4, skirtPat: 'belleskirt', shoes: 0x080808, skin: 0xf4ece8, hair: [0x0c0a0c, 'hime'], sleeves: 'long', plainSleeves: true, eyes: 0x8a1a2a, accent: 0x6a0a1a, adorn: ['eyeliner', 'darklips', 'choker', 'cross'] },
    { id: 'taxidermist', name: 'The Taxidermist', price: 1250, sinister: true, body: 'm', top: [0x5a4030, 'taxidermist'], legs: [0x2a2420, 'plain'], shoes: 0x1a120c, skin: 0xd8b8a0, hair: [0x5a5a50, 'slick'], sleeves: 'long', sleeveColor: 0xd0c8b4, eyes: 0x6a8a4a, mask: 'loupe' },
    { id: 'seamstress', name: 'The Seamstress',   price: 1300, sinister: true, body: 'f', top: [0x1a1418, 'seamstress'], legs: [0x141014, 'plain'], skirt: 0x1a1418, skirtLen: 0.66, skirtPat: 'seamskirt', shoes: 0x0a0808, skin: 0xe8dcd4, hair: [0x3a1a14, 'bun'], sleeves: 'long', plainSleeves: 'stitched', eyes: 0x1a1a1a, mask: 'sewneyes', adorn: ['tape'] },
    { id: 'hangman', name: 'The Hangman', price: 1250, sinister: true, body: 'm', top: [0x2a2218, 'finder'], legs: [0x1a1610, 'plain'], shoes: 0x0e0a08, skin: 0xc8a890, hair: [0x111111, 'bald'], sleeves: 'long', gloves: 0x3a2a1a, eyes: 0x6a1a10, mask: 'hangman' },
    { id: 'weepingsaint', name: 'The Weeping Saint', price: 1350, sinister: true, body: 'm', top: [0xd8d0c0, 'cult'], legs: [0xb8b0a0, 'plain'], skirt: 0xd0c8b8, skirtLen: 0.82, skirtPat: 'robeskirt', shoes: 0x3a2a22, skin: 0xe0d4c8, hair: [0x111111, 'bald'], sleeves: 'long', eyes: 0xd8e0dc, mask: 'saint' },
    { id: 'staglord', name: 'The Stag Lord', price: 1400, sinister: true, body: 'm', top: [0x1a1410, 'ferryman'], legs: [0x121008, 'plain'], skirt: 0x2a1e14, skirtLen: 0.8, skirtPat: 'rags', shoes: 0x0a0806, skin: 0x9a948a, hair: [0x0a0a0a, 'bald'], sleeves: 'long', gloves: 0x1a1410, eyes: 0x101010, mask: 'stag' },
    { id: 'veiledbride', name: 'The Veiled Bride', price: 1350, sinister: true, body: 'f', top: [0xe8e2d8, 'countess'], legs: [0xe0dad0, 'plain'], skirt: 0xe8e2d8, skirtLen: 0.76, skirtPat: 'lace', shoes: 0xd8d0c8, skin: 0xe8e0dc, hair: [0x1a120e, 'longstraight'], sleeves: 'long', gloves: 0xf0ece4, eyes: 0xd8e0dc, mask: 'veil', adorn: ['bloodlips'] },
    { id: 'sewn', name: 'The Sewn Sister', price: 1250, sinister: true, body: 'f', top: [0x3a2a2a, 'seamstress'], legs: [0x2a1e1e, 'plain'], skirt: 0x3a2a2a, skirtLen: 0.64, skirtPat: 'seamskirt', shoes: 0x0a0808, skin: 0xd8ccc4, hair: [0x5a2a1a, 'bun'], sleeves: 'long', eyes: 0x101010, mask: 'sewneyes' },
    { id: 'abbess', name: 'The Black Abbess', price: 1300, sinister: true, body: 'f', top: [0x0e0c0e, 'medium'], legs: [0x0a080a, 'plain'], skirt: 0x0e0c0e, skirtLen: 0.8, skirtPat: 'robeskirt', shoes: 0x060606, skin: 0xeee2dc, hair: [0x0a0a0a, 'bun'], sleeves: 'long', gloves: 0x0c0a0c, eyes: 0x6a1a10, mask: 'wimple', adorn: ['bloodlips'] },
    { id: 'rabbit',     name: 'The Rabbit',        price: 1250, nightmare: true, body: 'm', top: [0x3a3a3e, 'suit'], legs: [0x2a2a2e, 'plain'], shoes: 0x101010, skin: 0xd8c0a8, hair: [0x1a1a1a, 'bald'], sleeves: 'long', gloves: 0xe8e4dc, mask: 'rabbit' },
    { id: 'mannequin',  name: 'The Mannequin',     price: 1200, nightmare: true, body: 'f', top: [0x7a1a2a, 'mannequin'], legs: [0xece2d8, 'plain'], skirt: 0x7a1a2a, skirtLen: 0.42, skirtPat: 'plain', shoes: 0x1a1010, skin: 0xece2d8, hair: [0xece2d8, 'bald'], sleeves: 'none', mask: 'mannequin' },
    { id: 'delivery',   name: 'Late Delivery',     price: 340,  isNew: true, body: 'm', top: [0xb8141e, 'delivery'], legs: [0x3a3a30, 'plain'], shoes: 0x1a1a1a, skin: 0xc89070, hair: [0x1a1410, 'short'], sleeves: 'short' },
    { id: 'babysitter', name: 'The Babysitter',    price: 380,  isNew: true, body: 'f', top: [0xd8a8b8, 'cardigan'], legs: [0xe8d8c8, 'plain'], skirt: 0x3a2a4a, skirtLen: 0.36, skirtPat: 'tartan', shoes: 0x3a2418, skin: 0xf2d4bc, hair: [0xc8904a, 'ponytail'], sleeves: 'long' },
    { id: 'skypirate',  name: 'Sky Pirate',        price: 820,  anime: true, body: 'm', top: [0x1a2a4a, 'skypirate'], legs: [0x2a2018, 'plain'], shoes: 0x2a1a10, skin: 0xffdcc4, hair: [0xe86a2a, 'spiky'], sleeves: 'long', plainSleeves: true, gloves: 0x3a2a1a, eyes: 0xe8a020 },
    // girls in tees: new Gothic and Anime looks with cute hair
    { id: 'nightrose',  name: 'Night Rose',        price: 1100, gothic: true, body: 'f', top: [0x0e0c10, 'rosetee:#b0102a'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x0e0c10, skirtLen: 0.28, skirtPat: 'lace', shoes: 0x0a0a0a, skin: 0xf4ece8, hair: [0x0c0a0e, 'spacebuns'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a1a2a, accent: 0xb0102a, adorn: ['eyeliner', 'darklips', 'choker', 'cross'] },
    { id: 'velvetdoll', name: 'Velvet Doll',       price: 1200, gothic: true, body: 'f', top: [0x3a0a1a, 'rosetee:#e8e4dc'], legs: [0x0c0c0e, 'stripes:#3a0a1a'], skirt: 0x1a0a12, skirtLen: 0.3, skirtPat: 'pleats', shoes: 0x0a0606, skin: 0xf6eeea, hair: [0xece4ec, 'drills'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a1a3a, accent: 0x8a1a3a, adorn: ['eyeliner', 'choker', 'warmers'] },
    { id: 'moonlace',   name: 'Moon Lace',         price: 1050, gothic: true, body: 'f', top: [0x1a1424, 'ghosttee:#c8b0f0'], legs: [0x1a1424, 'stripes:#c8b0f0'], skirt: 0x1a1424, skirtLen: 0.29, skirtPat: 'tartan', shoes: 0x0a0a0a, skin: 0xf2eaf0, hair: [0x2a1a3a, 'sidetail'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a4a9a, accent: 0xc8b0f0, adorn: ['eyeliner', 'darklips', 'choker'] },
    { id: 'bunbun',     name: 'Bunny Bun',         price: 780,  anime: true, body: 'f', top: [0xfff0f4, 'bunnytee:#ff7aa8'], legs: [0xfaf4f6, 'plain'], skirt: 0x9ad0f8, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0xf4f0f4, skin: 0xffe4d4, hair: [0xffb0cc, 'spacebuns'], sleeves: 'cap', plainSleeves: true, eyes: 0xff5a9a },
    { id: 'ojou',       name: 'Drill Princess',    price: 850,  anime: true, body: 'f', top: [0xf8f0ff, 'rosetee:#d8a020'], legs: [0xf8f0ff, 'plain'], skirt: 0xb890f0, skirtLen: 0.3, skirtPat: 'pleats', shoes: 0x3a2a4a, skin: 0xffe6d8, hair: [0xffe08a, 'drills'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a5ad8 },
    { id: 'mintpop',    name: 'Mint Pop',          price: 760,  anime: true, body: 'f', top: [0xc8f4e8, 'bunnytee:#2ab8a0'], legs: [0x2a3a5a, 'plain'], skirt: 0x2a3a5a, skirtLen: 0.27, skirtPat: 'tartan', shoes: 0x1a1a24, skin: 0xffe0d0, hair: [0x7ae8d0, 'bangtails'], sleeves: 'cap', plainSleeves: true, eyes: 0x2aa890 },
    { id: 'archer',     name: 'Spirit Archer',     price: 780,  anime: true, body: 'f', top: [0xf6f4ee, 'kyudo'], legs: [0x1a1e3a, 'plain'], skirt: 0x1a1e3a, skirtLen: 0.72, skirtPat: 'pleats', shoes: 0xf6f4ee, skin: 0xffe4d4, hair: [0x101018, 'ponytail'], sleeves: 'long', plainSleeves: true, eyes: 0x8a4ad8 },
    // ---- Carnival (a new collection): the travelling carnival that never left town ----
    { id: 'ringmaster', name: 'The Ringmaster',    price: 1200, carnival: true, body: 'm', top: [0x8a0e16, 'ringmaster'], legs: [0xe8e0cc, 'plain'], shoes: 0x0c0a0a, skin: 0xe0b898, hair: [0x1a1210, 'slick'], sleeves: 'long', plainSleeves: true, gloves: 0xf0ece4, eyes: 0x3a2a1a, mask: 'ringhat', adorn: ['moustache'] },
    { id: 'strongman',  name: 'The Strongman',     price: 1050, carnival: true, body: 'm', top: [0xb81a22, 'strongman'], legs: [0x1a1a1e, 'plain'], shoes: 0x2a1a10, skin: 0xd09a74, hair: [0x141010, 'bald'], sleeves: 'none', eyes: 0x3a2a1a, adorn: ['moustache'] },
    { id: 'clown',      name: 'The Grinning Clown', price: 1300, carnival: true, body: 'm', top: [0xe8e2d4, 'clown:#c0142a'], legs: [0xe8e2d4, 'dots:#c0142a'], shoes: 0xb81a22, skin: 0xf0e8e0, hair: [0xc0142a, 'bald'], sleeves: 'long', gloves: 0xf4f2ee, accent: 0xc0142a, mask: 'clown', adorn: ['ruff'] },
    { id: 'fortune',    name: 'The Fortune Teller', price: 1150, carnival: true, body: 'f', top: [0x3a1a4a, 'fortune'], legs: [0x2a1430, 'plain'], skirt: 0x5a1a3a, skirtLen: 0.7, skirtPat: 'fortuneskirt', shoes: 0x1a1010, skin: 0xd8a888, hair: [0x1a0e0a, 'longstraight'], sleeves: 'long', plainSleeves: true, eyes: 0x2a6a4a, mask: 'coinscarf', adorn: ['hoops'] },
    { id: 'trapeze',    name: 'The Trapeze Artist', price: 1000, carnival: true, body: 'f', top: [0x1a3a8a, 'sequins'], legs: [0xf0c8c0, 'plain'], skirt: 0x1a3a8a, skirtLen: 0.16, skirtPat: 'tutu', shoes: 0xf0d8d0, skin: 0xf2d4c0, hair: [0xe8c060, 'bun'], sleeves: 'none', eyes: 0x3a5a9a },
    { id: 'ticket',     name: 'The Ticket Girl',   price: 900,  carnival: true, body: 'f', top: [0xf0a0b8, 'candystripe'], legs: [0xf4ece4, 'plain'], skirt: 0xf0a0b8, skirtLen: 0.34, skirtPat: 'candyskirt', shoes: 0xc81a2a, skin: 0xf4dcc8, hair: [0x8a4a22, 'twintails'], sleeves: 'short', eyes: 0x5a3a2a },
    // ---- Menacing (a new collection): the ones you cross the street to get away from ----
    { id: 'grinner',     name: 'The Grinner',     price: 1300, menacing: true, body: 'm', top: [0x0e0e10, 'hoodie'], legs: [0x16161a, 'plain'], shoes: 0x0a0a0a, skin: 0xd8c4b4, hair: [0x111111, 'short'], sleeves: 'long', gloves: 0x0c0c0c, mask: 'grinmask' },
    { id: 'nightcaller', name: 'The Night Caller', price: 1250, menacing: true, body: 'm', top: [0x121214, 'eyetee:#c0142a'], legs: [0x0e0e10, 'plain'], shoes: 0x080808, skin: 0xd0b8a4, hair: [0x111111, 'buzz'], sleeves: 'cap', plainSleeves: true, gloves: 0x0c0c0c, mask: 'balaclava' },
    { id: 'barbwire',    name: 'Barbed Wire',     price: 1150, menacing: true, body: 'm', top: [0x2a2a2e, 'barbtee:#8a0a14'], legs: [0x1c1c22, 'jeans'], shoes: 0x0a0808, skin: 0xd8c0ac, hair: [0x0c0c0c, 'buzz'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a1a10, adorn: ['chain', 'bloodlips'] },
    { id: 'smilewider',  name: 'Smile Wider',     price: 1200, menacing: true, body: 'f', top: [0x0c0c0e, 'grintee:#c0142a'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x0c0c0e, skirtLen: 0.28, skirtPat: 'pleats', shoes: 0x080808, skin: 0xf0e2d8, hair: [0x0a0a0c, 'sidebangs'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a0a14, accent: 0xc0142a, adorn: ['eyeliner', 'bloodlips', 'choker'] },
    { id: 'deadair',     name: 'Dead Air',        price: 1200, menacing: true, body: 'f', top: [0x16161a, 'eyetee:#5ab8d8'], legs: [0x0c0c0e, 'stripes:#d8e0dc'], skirt: 0x16161a, skirtLen: 0.28, skirtPat: 'checker:#d8e0dc', shoes: 0x0a0a0a, skin: 0xf2ece8, hair: [0xe8e4dc, 'bangbob'], sleeves: 'cap', plainSleeves: true, eyes: 0xe8ece8, adorn: ['eyeliner', 'darklips'] },
    { id: 'livewire',    name: 'Live Wire',       price: 1300, menacing: true, body: 'f', top: [0x3a0a10, 'barbtee:#0c0c0e'], legs: [0x0c0c0e, 'plain'], skirt: 0x0c0c0e, skirtLen: 0.3, skirtPat: 'tartan', shoes: 0x080808, skin: 0xf0e4dc, hair: [0x0a0a0c, 'twintails'], sleeves: 'cap', plainSleeves: true, mask: 'grinmask' },
    // ---- cute girls, two for every collection ----
    { id: 'sweetsting', name: 'Sweet Sting', price: 1150, menacing: true, body: 'f', top: [0xf4b8d0, 'grintee:#2a0e1a'], legs: [0x1a0e14, 'stripes:#f4b8d0'], skirt: 0x1a0e14, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0x0a0a0a, skin: 0xffe6dc, hair: [0xff8ab8, 'spacebuns'], sleeves: 'cap', plainSleeves: true, eyes: 0xc01a4a, accent: 0xc01a4a, adorn: ['eyeliner', 'choker'] },
    { id: 'peekaboo', name: 'Peekaboo', price: 1150, menacing: true, body: 'f', top: [0xd8ecf8, 'eyetee:#3a6ad8'], legs: [0xd8ecf8, 'stripes:#0c0c0e'], skirt: 0x16161c, skirtLen: 0.28, skirtPat: 'checker:#e8e4dc', shoes: 0x0a0a0a, skin: 0xffe4d8, hair: [0x1a1a22, 'bangbob'], sleeves: 'cap', plainSleeves: true, eyes: 0x3a6ad8, accent: 0x3a6ad8, adorn: ['eyeliner'] },
    { id: 'cottoncandy', name: 'Cotton Candy', price: 950, carnival: true, body: 'f', top: [0xffd0e8, 'bunnytee:#7ac8f8'], legs: [0xfaf0f6, 'dots:#c0142a'], skirt: 0x9ad0f8, skirtLen: 0.26, skirtPat: 'candyskirt', shoes: 0xff8ab8, skin: 0xffe6da, hair: [0xffb8dc, 'twintails'], sleeves: 'cap', plainSleeves: true, eyes: 0xff6aa8 },
    { id: 'popcorn', name: 'Popcorn Girl', price: 900, carnival: true, body: 'f', top: [0xfff4e0, 'skulltee:#e8302a'], legs: [0xe8302a, 'stripes:#fff4e0'], skirt: 0xe8302a, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0xfff4e0, skin: 0xffe2cc, hair: [0xf2c060, 'ponytail'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a5a2a },
    { id: 'batbow', name: 'Bat Bow', price: 1100, gothic: true, body: 'f', top: [0x16101c, 'batprint:#f0a8c8'], legs: [0xf0a8c8, 'stripes:#16101c'], skirt: 0x16101c, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0x0a0a0a, skin: 0xf6ece8, hair: [0x0e0a10, 'spacebuns'], sleeves: 'cap', plainSleeves: true, eyes: 0xc05a8a, accent: 0xf0a8c8, adorn: ['eyeliner', 'choker'] },
    { id: 'lilacghost', name: 'Lilac Ghost', price: 1050, gothic: true, body: 'f', top: [0xc8b0f0, 'ghosttee:#16101c'], legs: [0x16101c, 'stripes:#c8b0f0'], skirt: 0x2a1a3a, skirtLen: 0.28, skirtPat: 'pleats', shoes: 0x0a0a0a, skin: 0xf6eef4, hair: [0xe8e0f4, 'drills'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a4a9a, accent: 0xc8b0f0, adorn: ['eyeliner', 'darklips'] },
    { id: 'dollface2', name: 'The Rose Doll', price: 1250, sinister: true, body: 'f', top: [0xf6eee8, 'rosetee:#8a1a2a'], legs: [0xf6eee8, 'plain'], skirt: 0x8a1a2a, skirtLen: 0.32, skirtPat: 'lace', shoes: 0x1a0a0a, skin: 0xf8f0ec, hair: [0xe8c880, 'drills'], sleeves: 'cap', plainSleeves: true, eyes: 0x4a8ad8, mask: 'porcelain' },
    { id: 'lullaby', name: 'Lullaby', price: 1150, sinister: true, body: 'f', top: [0xe8dcf0, 'cassettetee:#6a3a8a'], legs: [0x2a1e2a, 'stripes:#e8dcf0'], skirt: 0x2a1e2a, skirtLen: 0.3, skirtPat: 'tartan', shoes: 0x0e0a0c, skin: 0xf2e8ec, hair: [0x3a1a2a, 'bangtails'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a3a8a, adorn: ['darklips'] },
    { id: 'dreamwalker', name: 'Dreamwalker', price: 1200, nightmare: true, body: 'f', top: [0xd8e4f8, 'bunnytee:#5a6ad8'], legs: [0xd8e4f8, 'plain'], skirt: 0x5a6ad8, skirtLen: 0.32, skirtPat: 'stars', shoes: 0xd8e4f8, skin: 0xf4eef0, hair: [0x9ab0e8, 'sidetail'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a6ad8 },
    { id: 'candyskull', name: 'Candy Skull', price: 1250, nightmare: true, body: 'f', top: [0x1a1420, 'skulltee:#ffb0d0'], legs: [0xffb0d0, 'stripes:#1a1420'], skirt: 0x1a1420, skirtLen: 0.27, skirtPat: 'tutu', shoes: 0x1a1420, skin: 0xf8eaf0, hair: [0xffd0e4, 'twintails'], sleeves: 'cap', plainSleeves: true, eyes: 0xff5a9a, adorn: ['eyeliner'] },
    { id: 'picnic', name: 'Picnic Day', price: 450, everyday: true, body: 'f', top: [0xfff6f0, 'rosetee:#e85a7a'], legs: [0xfff6f0, 'plain'], skirt: 0xf0a8b8, skirtLen: 0.28, skirtPat: 'checker:#e86a9a', shoes: 0xf4f0ec, skin: 0xffe2d0, hair: [0x6a3a22, 'braid'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a8a3a },
    { id: 'sunnyday', name: 'Sunny Day', price: 420, everyday: true, body: 'f', top: [0xfff0a8, 'bulbtee:#e8a020'], legs: [0x3a5a8a, 'jeans'], skirt: 0x3a5a8a, skirtLen: 0.26, skirtPat: 'plain', shoes: 0xf4f0ec, skin: 0xf8d8c0, hair: [0xd89a48, 'bob'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a7a3a },
    { id: 'starlight', name: 'Starlight Idol', price: 820, anime: true, body: 'f', top: [0xf8f0ff, 'ghosttee:#b88af0'], legs: [0xf8f0ff, 'stripes:#b88af0'], skirt: 0x6a4ad8, skirtLen: 0.26, skirtPat: 'stars', shoes: 0xf8f0ff, skin: 0xffe6da, hair: [0xc8b0ff, 'spacebuns'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a5ad8 },
    { id: 'strawberry', name: 'Strawberry Milk', price: 780, anime: true, body: 'f', top: [0xffe0ea, 'bunnytee:#e8304a'], legs: [0xfaf4f6, 'plain'], skirt: 0xe8304a, skirtLen: 0.27, skirtPat: 'checker:#e8e4dc', shoes: 0x5a2a2a, skin: 0xffe6d8, hair: [0xff9ab0, 'bangtails'], sleeves: 'cap', plainSleeves: true, eyes: 0xe8304a },
    // ---- cute boys, two for every collection ----
    { id: 'grinkid', name: 'Grin Kid', price: 1150, menacing: true, body: 'm', top: [0x1a1a20, 'grintee:#f4b8d0'], legs: [0x1a1a20, 'ripped'], shoes: 0xe8e8e4, skin: 0xffe2d4, hair: [0xff8ab8, 'emofringe'], sleeves: 'cap', plainSleeves: true, eyes: 0xc01a4a, accent: 0xc01a4a, adorn: ['eyeliner'] },
    { id: 'staticboy', name: 'Static Boy', price: 1100, menacing: true, body: 'm', top: [0xd8ecf8, 'eyetee:#2a4ad8'], legs: [0x2a2e3a, 'jeans'], shoes: 0x0a0a0a, skin: 0xffe0d0, hair: [0x1a1a22, 'scene'], sleeves: 'cap', plainSleeves: true, eyes: 0x2a4ad8 },
    { id: 'balloonboy', name: 'Balloon Boy', price: 900, carnival: true, body: 'm', top: [0xbfe6ff, 'bunnytee:#ff5a8a'], legs: [0xff5a8a, 'stripes:#ffffff'], shoes: 0xffffff, skin: 0xffe4d4, hair: [0xffd060, 'curly'], sleeves: 'cap', plainSleeves: true, eyes: 0x3a8ad8 },
    { id: 'jester', name: 'Little Jester', price: 950, carnival: true, body: 'm', top: [0xfff0e0, 'skulltee:#7a3ad8'], legs: [0x7a3ad8, 'harlequin'], shoes: 0x1a1a24, skin: 0xffe2cc, hair: [0xe85a3a, 'spiky'], sleeves: 'cap', plainSleeves: true, eyes: 0x7a3ad8 },
    { id: 'nightbat', name: 'Night Bat', price: 1100, gothic: true, body: 'm', top: [0x16101c, 'batprint:#c8b0f0'], legs: [0x0c0c0e, 'ripped'], shoes: 0x0a0a0a, skin: 0xf4ece8, hair: [0x0e0a10, 'emofringe'], sleeves: 'cap', plainSleeves: true, eyes: 0x6a4a9a, accent: 0xc8b0f0, adorn: ['eyeliner', 'choker'] },
    { id: 'roseprince', name: 'Rose Prince', price: 1150, gothic: true, body: 'm', top: [0x0e0c10, 'rosetee:#c0102a'], legs: [0x0e0c10, 'plain'], shoes: 0x080808, skin: 0xf6eeea, hair: [0xece4ec, 'slick'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a1a2a, accent: 0xc0102a, adorn: ['cross'] },
    { id: 'puppet', name: 'Puppet Boy', price: 1200, sinister: true, body: 'm', top: [0xf6eee8, 'cassettetee:#5a2a4a'], legs: [0x2a1e2a, 'plain'], shoes: 0x0e0a0c, skin: 0xf8f0ec, hair: [0x3a2a1a, 'short'], sleeves: 'cap', plainSleeves: true, eyes: 0x4a8ad8, mask: 'porcelain' },
    { id: 'ghostlad', name: 'Ghost Lad', price: 1100, sinister: true, body: 'm', top: [0xe0e4ec, 'ghosttee:#3a3a4a'], legs: [0x3a3a4a, 'plain'], shoes: 0x1a1a1a, skin: 0xeef0f2, hair: [0xd8dce4, 'bob'], sleeves: 'cap', plainSleeves: true, eyes: 0x7a8aa8 },
    { id: 'dreamer', name: 'Dreamer', price: 1200, nightmare: true, body: 'm', top: [0xd8e4f8, 'bunnytee:#5a6ad8'], legs: [0x5a6ad8, 'check'], shoes: 0xd8e4f8, skin: 0xf4eef0, hair: [0x9ab0e8, 'short'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a6ad8 },
    { id: 'bonbon', name: 'Bonbon Skull', price: 1250, nightmare: true, body: 'm', top: [0x1a1420, 'skulltee:#9ae8d0'], legs: [0x9ae8d0, 'stripes:#1a1420'], shoes: 0x1a1420, skin: 0xf8eaf0, hair: [0x9ae8d0, 'spiky'], sleeves: 'cap', plainSleeves: true, eyes: 0x2ab8a0 },
    { id: 'skaterboy', name: 'Skater Boy', price: 420, everyday: true, body: 'm', top: [0xfff0a8, 'bulbtee:#2a6ad8'], legs: [0x3a5a8a, 'jeans'], shoes: 0xf4f0ec, skin: 0xf8d8c0, hair: [0xd89a48, 'undercut'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a7a3a },
    { id: 'bookworm', name: 'Bookworm', price: 400, everyday: true, body: 'm', top: [0xe8f4e8, 'rosetee:#3a8a5a'], legs: [0x8a7a5a, 'plain'], shoes: 0x5a3a22, skin: 0xffe2d0, hair: [0x5a3a22, 'curly'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a8a3a },
    { id: 'starboy', name: 'Star Boy', price: 800, anime: true, body: 'm', top: [0xf8f0ff, 'ghosttee:#6a8af0'], legs: [0x2a2e4a, 'plain'], shoes: 0xf8f0ff, skin: 0xffe6da, hair: [0xa8c8ff, 'spiky'], sleeves: 'cap', plainSleeves: true, eyes: 0x4a6ad8 },
    { id: 'mochi', name: 'Mochi Boy', price: 760, anime: true, body: 'm', top: [0xffe0ea, 'bunnytee:#3ab89a'], legs: [0xfaf4f6, 'track'], shoes: 0x3ab89a, skin: 0xffe6d8, hair: [0x7ae8d0, 'wildmane'], sleeves: 'cap', plainSleeves: true, eyes: 0x2aa890 },
    // ---- Ward 13: the patients of Ravenmoor Asylum and the people paid to keep them in ----
    { id: 'w13patient', name: 'Patient Thirteen', price: 1150, ward: true, body: 'm', top: [0xe2d9c6, 'strait'], legs: [0x8e959a, 'wardpants:#5a6470'], shoes: 0xb8b0a0, skin: 0xd8c8b8, hair: [0x2a2420, 'buzz'], sleeves: 'long', plainSleeves: 'straitsleeve', eyes: 0x5a6a6a, adorn: ['straps', 'wristband'] },
    { id: 'w13escapee', name: 'The Escapee', price: 1200, ward: true, body: 'f', top: [0xdcd2be, 'strait'], legs: [0x7a7f84, 'wardpants:#4a5058'], shoes: 0xd8c0b0, skin: 0xe8d6c8, hair: [0x1a1410, 'longstraight'], sleeves: 'long', plainSleeves: 'straitsleeve', eyes: 0x4a5a4a, adorn: ['straps', 'bloodlips'] },
    { id: 'w13wanderer', name: 'The Night Wanderer', price: 1150, ward: true, body: 'f', top: [0xb4c8c0, 'wardgown'], legs: [0xe4d4c8, 'plain'], skirt: 0xb4c8c0, skirtLen: 0.5, skirtPat: 'wardskirt', shoes: 0xe4d0c4, skin: 0xeee0d8, hair: [0x0e0c0c, 'longstraight'], sleeves: 'short', eyes: 0x3a3a3a, mask: 'gauze', adorn: ['wristband'] },
    { id: 'w13shock', name: 'The Shock Patient', price: 1200, ward: true, body: 'm', top: [0xb6c6ce, 'wardgown'], legs: [0x8e9aa2, 'wardpants:#4e5a64'], shoes: 0xc8c0b0, skin: 0xd8c8bc, hair: [0x2a2622, 'wildmane'], sleeves: 'short', eyes: 0x6a7a8a, mask: 'electrodes', adorn: ['wristband'] },
    { id: 'w13sister', name: 'The Ward Sister', price: 1250, ward: true, body: 'f', top: [0x1c2440, 'wardsister'], legs: [0x141416, 'plain'], skirt: 0x1c2440, skirtLen: 0.5, skirtPat: 'sisterskirt', shoes: 0x0c0c0c, skin: 0xf0dcd0, hair: [0x3a2418, 'bun'], sleeves: 'short', eyes: 0x3a4a5a, mask: 'nursecap', adorn: ['darklips'] },
    { id: 'w13orderly', name: 'The Orderly', price: 1100, ward: true, body: 'm', top: [0xe6e4de, 'orderly'], legs: [0x4a5056, 'plain'], shoes: 0xe8e8e4, skin: 0xc8a088, hair: [0x141210, 'buzz'], sleeves: 'short', gloves: 0x101012, eyes: 0x3a2a1a, adorn: ['keyring'] },
    { id: 'w13doctor', name: 'The Lobotomist', price: 1300, ward: true, body: 'm', top: [0x2a2622, 'lobotomist'], legs: [0x1e1c1a, 'plain'], shoes: 0x0c0a08, skin: 0xe0c8b4, hair: [0x5a5a5a, 'slick'], sleeves: 'short', sleeveColor: 0xe8e4dc, gloves: 0x3a2418, eyes: 0x4a3a2a, mask: 'headmirror', adorn: ['moustache'] },
    { id: 'w13warden', name: 'The Night Warden', price: 1150, ward: true, body: 'm', top: [0x363c44, 'warden'], legs: [0x262a30, 'plain'], shoes: 0x0a0a0a, skin: 0xd0b098, hair: [0x1a1612, 'short'], sleeves: 'long', plainSleeves: true, eyes: 0x3a3a3a, mask: 'wardencap', adorn: ['keyring'] },
    { id: 'w13matron', name: 'The Matron', price: 1250, ward: true, body: 'f', top: [0x141216, 'matron'], legs: [0x0c0c0e, 'plain'], skirt: 0x141216, skirtLen: 0.66, skirtPat: 'plain', shoes: 0x0a0a0a, skin: 0xe8dcd4, hair: [0x8a8a8c, 'bun'], sleeves: 'long', plainSleeves: true, eyes: 0x5a6a7a, adorn: ['keyring'] },
    { id: 'w13scream', name: 'The Screaming Girl', price: 1200, ward: true, body: 'f', top: [0xd2d6ce, 'wardgown'], legs: [0xe6d8cc, 'plain'], skirt: 0xd2d6ce, skirtLen: 0.42, skirtPat: 'wardskirt', shoes: 0xe6d2c6, skin: 0xece0da, hair: [0x0c0a0a, 'longstraight'], sleeves: 'short', eyes: 0x1a1a1a, mask: 'banshee', adorn: ['wristband'] },
    // ---- New hair in every collection: a boy and a girl each, in a hairstyle nobody else wears (js/hairdos.js) ----
    { id: 'w13volt', name: 'The Second Session', price: 1200, ward: true, body: 'm', top: [0xbcc8c4, 'wardgown'], legs: [0x8e9aa2, 'wardpants:#4e5a64'], shoes: 0xc8c0b0, skin: 0xdccabc, hair: [0xd8d2c0, 'shockfrizz'], sleeves: 'short', eyes: 0x8a9aa8, adorn: ['wristband'] },
    { id: 'w13shorn', name: 'Blunt Scissors', price: 1200, ward: true, body: 'f', top: [0xd8cdb8, 'wardgown'], legs: [0xe4d4c8, 'plain'], skirt: 0xd8cdb8, skirtLen: 0.48, skirtPat: 'wardskirt', shoes: 0xe0d0c4, skin: 0xeadcd2, hair: [0x2a1c14, 'selfcut'], sleeves: 'short', eyes: 0x4a5a4a, adorn: ['wristband'] },
    { id: 'stray', name: 'The Stray', price: 1150, menacing: true, body: 'm', top: [0x2a2a2e, 'hoodie'], legs: [0x1c1c22, 'ripped'], shoes: 0x0a0808, skin: 0xd8c0ac, hair: [0x2a2018, 'rattail'], hairAcc: 0x8a0a14, sleeves: 'long', eyes: 0x5a4a3a, adorn: ['chain'] },
    { id: 'steeltoe', name: 'Steel Toe', price: 1200, menacing: true, body: 'f', top: [0x121214, 'leather'], legs: [0x2a3448, 'jeans'], shoes: 0x3a1410, skin: 0xf0e0d4, hair: [0x8a1a14, 'chelsea'], sleeves: 'long', eyes: 0x5a3a2a, adorn: ['eyeliner', 'choker'] },
    { id: 'carny', name: 'The Carny', price: 950, carnival: true, body: 'm', top: [0xe8e2d4, 'tank'], legs: [0x2b3a58, 'jeans'], shoes: 0x0a0a0a, skin: 0xd8a880, hair: [0x0e0c0a, 'pompadour'], sleeves: 'none', eyes: 0x3a2a1a, adorn: ['chain'] },
    { id: 'postergirl', name: 'The Poster Girl', price: 950, carnival: true, body: 'f', top: [0x1a2440, 'sailor'], legs: [0xf2d8c8, 'plain'], skirt: 0xc0142a, skirtLen: 0.38, skirtPat: 'pleats', shoes: 0xc0142a, skin: 0xf4dcc8, hair: [0xa84a1a, 'victoryrolls'], hairAcc: 0xf0ece4, sleeves: 'short', eyes: 0x3a5a3a, lips: 0xb0101e, adorn: ['darklips'] },
    { id: 'deathrock', name: 'The Deathrocker', price: 1150, gothic: true, body: 'm', top: [0x101012, 'leather'], legs: [0x0c0c0e, 'stripes:#d8d4cc'], shoes: 0x080808, skin: 0xf2e8e6, hair: [0x0a0a0c, 'deathhawk'], sleeves: 'long', eyes: 0x5a3a6a, adorn: ['eyeliner', 'darklips', 'studbelt', 'cross'] },
    { id: 'lastportrait', name: 'The Last Portrait', price: 1250, gothic: true, body: 'f', top: [0x121014, 'mourning'], legs: [0x111014, 'plain'], skirt: 0x121014, skirtLen: 0.72, skirtPat: 'lace', shoes: 0x0a0a0a, skin: 0xf0e8e8, hair: [0xe2cc96, 'ringlets'], hairAcc: 0x0c0a0e, sleeves: 'long', gloves: 0x0e0e10, eyes: 0x6a7a8a, lips: 0x6a3a4a, adorn: ['darklips'] },
    { id: 'flagellant', name: 'The Flagellant', price: 1250, sinister: true, body: 'm', top: [0x4a3e30, 'cult'], legs: [0x2a2218, 'plain'], skirt: 0x463a2c, skirtLen: 0.82, skirtPat: 'robeskirt', shoes: 0x1a120c, skin: 0xd0b098, hair: [0x3a2a1a, 'tonsure'], sleeves: 'long', plainSleeves: true, eyes: 0x5a4a3a },
    { id: 'mayqueen', name: 'The May Queen', price: 1300, sinister: true, body: 'f', top: [0xeee8dc, 'lamb'], legs: [0xe4ded2, 'plain'], skirt: 0xeee8dc, skirtLen: 0.66, skirtPat: 'lambskirt', shoes: 0x3a2a22, skin: 0xf0dccc, hair: [0xe0c078, 'crownbraid'], hairAcc: 0xf6f0e0, sleeves: 'short', eyes: 0x5a7aa0 },
    { id: 'paralysis', name: 'Sleep Paralysis', price: 1150, nightmare: true, body: 'm', top: [0x9ab0d0, 'stripes:#e8ecf2'], legs: [0x9ab0d0, 'stripes:#e8ecf2'], shoes: 0xd8d4cc, skin: 0xe0d4cc, hair: [0x4a3424, 'bedhead'], sleeves: 'long', eyes: 0x5a4a6a },
    { id: 'lucid', name: 'Lucid', price: 1200, nightmare: true, body: 'f', top: [0xe8e4f0, 'ghosttee:#8a7ab8'], legs: [0xe8e4f0, 'plain'], skirt: 0xe8e4f0, skirtLen: 0.55, skirtPat: 'lace', shoes: 0xe8e4f0, skin: 0xf2ecee, hair: [0x16141e, 'floating'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a7ab8 },
    { id: 'roadie', name: 'The Roadie', price: 400, everyday: true, body: 'm', top: [0x1a1a1c, 'recordtee:#e8d8a0'], legs: [0x2b3a58, 'jeans'], shoes: 0x3b2a1e, skin: 0xd0a080, hair: [0x6a4a2a, 'mullet'], sleeves: 'cap', plainSleeves: true, eyes: 0x4a6a3a },
    { id: 'laundryday', name: 'Laundry Day', price: 420, everyday: true, body: 'f', top: [0x8a8e96, 'hoodie'], legs: [0x1a1a1e, 'leggings'], shoes: 0xe8e4dc, skin: 0xf0cdb4, hair: [0x5a3a22, 'clawclip'], hairAcc: 0xc8883a, sleeves: 'long', eyes: 0x5a3a2a },
    { id: 'lonewolf', name: 'Lone Wolf', price: 800, anime: true, body: 'm', top: [0x16182a, 'gakuran'], legs: [0x16182a, 'plain'], shoes: 0x0e0e10, skin: 0xffdcc8, hair: [0x8a8a98, 'wolfcut'], sleeves: 'long', eyes: 0xe8b020 },
    { id: 'nekobuns', name: 'Neko Buns', price: 820, anime: true, body: 'f', top: [0x18181e, 'sailor'], legs: [0x1c2440, 'plain'], skirt: 0x18181e, shoes: 0x2a1a14, skin: 0xffe6d6, hair: [0x18161c, 'catears'], hairAcc: 0xffb0cc, sleeves: 'long', eyes: 0xe8b020 },
    // ---- Grim Tales: the old fairy tales, years later (everything they wear is drawn and built in js/grimtales.js) ----
    { id: 'gtred', name: 'Little Red', price: 1350, tale: true, isNew: true, body: 'f', top: [0xe8dcc6, 'tale_bodice:#1c1412'], legs: [0xd8ccb8, 'plain'], skirt: 0x2c1c1c, skirtLen: 0.52, skirtPat: 'tale_skirt:#c8a060', shoes: 0x24140e, skin: 0xf0d6c4, hair: [0x5a2c18, 'hoodlocks'], sleeves: 'long', plainSleeves: true, eyes: 0x6a4a2a, accent: 0x8e1218, mask: 'talehood', adorn: ['redcloak'] },
    { id: 'gtwolf', name: "Grandmother's Wolf", price: 1400, tale: true, isNew: true, body: 'm', top: [0xe4d8dc, 'tale_nightie:#b0525e'], legs: [0x5a5048, 'tale_fur'], skirt: 0xe4d8dc, skirtLen: 0.7, skirtPat: 'tale_nightieskirt:#b0525e', shoes: 0x3a322c, skin: 0x5a5048, hair: [0x5a5048, 'buzz'], sleeves: 'long', plainSleeves: 'tale_sprigs:#b0525e', gloves: 0x3e352e, eyes: 0xf0a818, accent: 0x5a5048, mask: 'talewolf', adorn: ['wolftail'] },
    { id: 'gtbriar', name: 'A Hundred Years', price: 1400, tale: true, isNew: true, body: 'f', top: [0x7a5a74, 'tale_gown:#c8a452'], legs: [0x3a2c38, 'plain'], skirt: 0x7a5a74, skirtLen: 0.82, skirtPat: 'tale_gownskirt:#c8a452', shoes: 0x3a2c38, skin: 0x9a6a4c, hair: [0x17110f, 'centuryhair'], sleeves: 'long', plainSleeves: true, eyes: 0x3a2a1a, lips: 0x7a2a34, accent: 0x8a0c18, mask: 'talebriar', adorn: ['asleep', 'briars'] },
    { id: 'gtginger', name: 'The Gingerbread Man', price: 1300, tale: true, isNew: true, body: 'm', top: [0xa05e2a, 'tale_ginger'], legs: [0xa05e2a, 'tale_gingerleg'], shoes: 0x5a3214, skin: 0x8f5526, hair: [0x5a3214, 'buzz'], sleeves: 'long', plainSleeves: 'tale_gingerarm', gloves: 0x8a5226, eyes: 0x0c0606, mask: 'taleginger', adorn: ['gumdrops', 'icing'] },
    { id: 'gtash', name: 'The Ash Girl', price: 1300, tale: true, isNew: true, body: 'f', top: [0x6e665a, 'tale_ash'], legs: [0xb08464, 'plain'], skirt: 0x625a50, skirtLen: 0.6, skirtPat: 'tale_ashskirt', shoes: 0xa87c5e, skin: 0xb88a68, hair: [0x1e1512, 'bangbob'], sleeves: 'short', eyes: 0x4a7a8a, mask: 'talekerchief', adorn: ['soot', 'embers', 'glassshoe'] },
    { id: 'gtfrog', name: 'The Frog King', price: 1350, tale: true, isNew: true, body: 'm', top: [0x4a1828, 'tale_doublet:#d0a448'], legs: [0xd8ccb0, 'plain'], shoes: 0x1a1210, skin: 0x4a6a24, hair: [0x24401a, 'buzz'], sleeves: 'long', plainSleeves: 'tale_slashed:#d8b868', gloves: 0x46641f, eyes: 0xe8b028, accent: 0x4a6a24, mask: 'talefrog', adorn: ['smallruff', 'cape', 'trunkhose'], lining: 0x2a4a2a },
    { id: 'gtshoes', name: 'The Red Shoes', price: 1250, tale: true, isNew: true, body: 'f', top: [0x16141a, 'tale_confirm'], legs: [0xe4dace, 'plain'], skirt: 0x16141a, skirtLen: 0.46, skirtPat: 'tale_dance', shoes: 0xc00c1a, skin: 0xf2e0d6, hair: [0x120e10, 'hime'], sleeves: 'long', plainSleeves: true, eyes: 0x4a3a3a, lips: 0x9a1a24, adorn: ['redribbons'] },
    { id: 'gtbeard', name: 'The Seventh Door', price: 1400, tale: true, isNew: true, body: 'm', top: [0x221c3c, 'tale_doublet:#c49a48'], legs: [0x14121a, 'plain'], shoes: 0x0e0a0a, skin: 0xd8b498, hair: [0x182040, 'long'], sleeves: 'long', plainSleeves: 'tale_slashed:#8a1420', gloves: 0x2a1a12, eyes: 0x5a8ac8, accent: 0x2a4c9c, lining: 0x7a0e18, mask: 'talemusket', adorn: ['cape', 'bluebeard', 'trunkhose', 'bucketboots', 'sevenkeys'] },
    { id: 'gtmatch', name: 'The Last Match', price: 1250, tale: true, isNew: true, body: 'f', top: [0x5c5248, 'tale_patch'], legs: [0xe6d0c4, 'plain'], skirt: 0x5c5248, skirtLen: 0.58, skirtPat: 'tale_patchskirt', shoes: 0xe2c4bc, skin: 0xf0e2e0, hair: [0xd8c08a, 'hoodlocks'], sleeves: 'long', plainSleeves: 'tale_wool', eyes: 0x6a90b0, accent: 0x5a4a5c, mask: 'taleshawl', adorn: ['frostbit'] },
    { id: 'gtpiper', name: 'The Rat Catcher', price: 1300, tale: true, isNew: true, body: 'm', top: [0x9c261c, 'tale_pied:#c8982a'], legs: [0x9c261c, 'tale_piedleg:#c8982a'], shoes: 0x4a2e18, skin: 0xc89a74, hair: [0x5a2a14, 'long'], sleeves: 'long', plainSleeves: 'tale_piedleg:#c8982a', eyes: 0x4a7a3a, accent: 0xc8982a, mask: 'talepiper', adorn: ['goatee', 'piedlegs', 'shoulderrat', 'flute'] },
    { id: 'gtmirror', name: 'The Mirror Queen', price: 1400, tale: true, isNew: true, body: 'f', top: [0xa8c4dc, 'tale_frostgown:#e8f6ff'], legs: [0xc8dce8, 'plain'], skirt: 0xa8c4dc, skirtLen: 0.84, skirtPat: 'tale_frostskirt:#e8f6ff', shoes: 0xc8dce8, skin: 0xe4eef6, hair: [0xe8ecf2, 'longstraight'], sleeves: 'long', plainSleeves: 'tale_frostarm', gloves: 0x9ab8d0, eyes: 0x8ad0f0, lips: 0x5a7a9a, mask: 'taleice', adorn: ['furcollar', 'mirrorshard'] },
    { id: 'gtpeter', name: 'Shock-Headed', price: 1200, tale: true, isNew: true, body: 'm', top: [0xb02a1c, 'tale_smock:#c8a040'], legs: [0x3c5a40, 'plain'], skirt: 0xb02a1c, skirtLen: 0.24, skirtPat: 'pleats', shoes: 0x14100e, skin: 0xe8cdb4, hair: [0xc89a3c, 'shockhead'], sleeves: 'long', plainSleeves: 'tale_wool', eyes: 0x5a7a5a, adorn: ['bigcollar', 'longnails'] },
    { id: 'gtgretel', name: 'Gretel, Years Later', price: 1250, tale: true, isNew: true, body: 'f', top: [0xe8e0d0, 'tale_dirndl:#26402c'], legs: [0xe0d6c4, 'plain'], skirt: 0x26402c, skirtLen: 0.54, skirtPat: 'tale_dirndlskirt:#d8ccb0', shoes: 0x1c120c, skin: 0xf0cbb0, hair: [0xc89a50, 'gretelbraids'], sleeves: 'short', plainSleeves: true, eyes: 0x4a6a8a, adorn: ['soot', 'candyshiv'] },
    { id: 'gttailor', name: 'The Scissor Man', price: 1350, tale: true, isNew: true, body: 'm', top: [0x2c3630, 'tale_tailcoat:#6a5230'], legs: [0x4a443c, 'stripes:#38332c'], skirt: 0x2c3630, skirtLen: 0.5, skirtPat: 'tale_tails', shoes: 0x100c0a, skin: 0xd8c8b4, hair: [0x8a8880, 'short'], sleeves: 'long', plainSleeves: 'tale_wool', eyes: 0x6a7a5a, mask: 'taletailor', adorn: ['pincushion', 'tapemeasure', 'thumbs'] },
  ];

  // ---------- Collections: every outfit, headgear and back item belongs to one; the Wardrobe and the Shop are sorted by them ----------
  // (Emo and Emo × Gothic are part of Gothic now: their own flags only remain so old code and saves keep working)
  SS.COLLECTIONS = [
    { id: 'tale', name: 'Grim Tales', cls: 'tale', isNew: true, tip: 'The old stories, years later. Little Red kept the axe. The wolf kept the nightgown. The girl in the briars never woke up, she only started walking, and the Scissor Man still comes for thumbs.' },
    { id: 'ward', name: 'Ward 13', cls: 'ward', tip: 'The patients of Ravenmoor Asylum and the people paid to keep them in: straitjackets with the straps cut, gowns stamped with the ward number, a night nurse who still does her rounds, and a doctor who never stopped operating.' },
    { id: 'menacing', name: 'Menacing', cls: 'men', tip: 'The ones you cross the street to get away from: a grin carved too wide, a balaclava with someone staring out of it, barbed wire and an eye that never blinks.' },
    { id: 'carnival', name: 'Carnival', cls: 'carn', tip: 'The travelling carnival that never left town: the ringmaster, the strongman, a clown that will not stop grinning, the fortune teller, the trapeze artist and the girl in the ticket booth.' },
    { id: 'gothic', name: 'Gothic', cls: 'goth', tip: 'Capes, lace, velvet and silver crosses; side fringes over one eye, eyeliner, studs and striped arm warmers. Dressed for a funeral, some of them their own.' },
    { id: 'sinister', name: 'Sinister', cls: 'sin', tip: 'Ferrymen, finders, drowned brides and the lamb at the altar. Some faces stay hidden, some headgear still shows.' },
    { id: 'nightmare', name: 'Nightmares', cls: 'night', tip: 'Masks, and things that should not be walking around.' },
    { id: 'everyday', name: 'Everyday', cls: 'new', tip: '' },
    { id: 'anime', name: 'Anime', cls: 'anime', tip: '' },
  ];
  SS.colOf = (it) => (it.tale ? 'tale' : it.ward ? 'ward' : it.menacing ? 'menacing' : it.carnival ? 'carnival' : it.gothic || it.emo || it.emogoth ? 'gothic' : it.sinister ? 'sinister' : it.nightmare ? 'nightmare' : it.anime ? 'anime' : 'everyday');

  // ---------- Colourways: every look also comes in other colours (the dots under its card in the wardrobe) ----------
  // t top, l legs, s skirt, h hair, hs hair style, ha the hair's clip/ribbon/flowers, sh shoes, sk skin, g gloves, sc sleeves, e eyes, ln cape lining
  const CW = {
    survivor: [['Ash Walker', { t: 0x55524a, l: 0x1e2128, h: 0x111111 }], ['Blood Orange', { t: 0x8a3a1a, l: 0x2a2a30, h: 0x6a3a1a }]],
    officer: [['Day Shift', { t: 0x3a4a6a, l: 0x22283a, h: 0x3a2414 }], ['Internal Affairs', { t: 0x2a2a2c, l: 0x18181a, sk: 0xe0b896, h: 0x5a3a1a }]],
    hunter: [['Snow Stalker', { t: 0xc4c8c4, l: 0x8a8a84 }], ['Blaze Orange', { t: 0xd05a12, l: 0x4a4a32 }]],
    jock: [['Away Kit', { t: 0x14284a, sc: 0xd8d0c0 }], ['Champions', { t: 0x1a4a2a, sc: 0xe8c860, l: 0x22222a }]],
    biker: [['Brown Leather', { t: 0x4a2a18, h: 0x2a1a10 }], ['Oxblood', { t: 0x4a1014, l: 0x1a1a1e, h: 0x111111 }]],
    mechanic: [['Pit Crew', { t: 0x8a1a1a, l: 0x8a1a1a }], ['Olive Drab', { t: 0x4a5232, l: 0x4a5232 }]],
    lab: [['Black Lab', { t: 0x2a2a2e, l: 0x1a1a1c, h: 0xd8d8d8 }], ['Contaminated', { t: 0xc0cca0, l: 0x3a4a3a }]],
    punk: [['Bleach Blond', { h: 0xf0e8b0, l: 0x2a2a2e }], ['Blue Mohawk', { h: 0x2a6ad8, t: 0x2a1a1a }]],
    detective: [['Charcoal', { t: 0x3a3a3c, l: 0x1e1e20 }], ['Midnight Blue', { t: 0x1c2436, l: 0x14161e, h: 0x6a6a6a }]],
    soldier: [['Desert', { t: 0xb09a6a, l: 0xa08a5a }], ['Urban', { t: 0x6a6a6e, l: 0x4a4a4e }]],
    exorcist: [['Cardinal', { t: 0x6a0e14, l: 0x2a0a0c }], ['White Rite', { t: 0xe4e0d6, l: 0xd8d4ca, h: 0x3a2a1a }]],
    butcher: [['Rubber Apron', { t: 0x2a3a3a }], ['Bone White', { t: 0xf0eee4, h: 0x8a6a4a, hs: 'buzz' }]],
    hazmat: [['Bio Green', { t: 0x5aa02a, l: 0x5aa02a, h: 0x5aa02a }], ['Decon White', { t: 0xe0e0d8, l: 0xe0e0d8, h: 0xe0e0d8 }]],
    skater: [['Night Teal', { t: 0x1e5a5a, l: 0x22262e }], ['Cherry', { t: 0x8a1a24, l: 0x2b3a58 }]],
    insomniac: [['Grey Marl', { t: 0x6a6a6e, l: 0x22262e }], ['Wine', { t: 0x4a1420, l: 0x1a1a22 }]],
    guard: [['Mall Cop', { t: 0x8a9ab0, l: 0x2a2e3a }], ['Prison Guard', { t: 0x3a4030, l: 0x1e2018 }]],
    tracksuit: [['Red Stripe', { t: 0x7a1414, l: 0x7a1414 }], ['Forest', { t: 0x1a3a24, l: 0x1a3a24 }]],
    fisher: [['Coast Guard', { t: 0xd04a14, g: 0x2a2a2a }], ['Sea Green', { t: 0x2a5a4a, g: 0xc8a020 }]],
    undertaker: [['Plum', { t: 0x2a1428, l: 0x1c0e1a }], ['Pallbearer Grey', { t: 0x48484c, l: 0x2a2a2e }]],
    firefighter: [['Black Turnout', { t: 0x262626, l: 0x262626 }], ['Yellow Turnout', { t: 0xc8a830, l: 0xc8a830 }]],
    chef: [['Black Jacket', { t: 0x1c1c1e }], ['Grill Red', { t: 0x7a1a1a, l: 0x2a2a2a }]],
    trucker: [['Blue Flannel', { t: 0x2a3a6a }], ['Green Flannel', { t: 0x2a4a2a, l: 0x3a3a30 }]],
    surgeon: [['Navy Scrubs', { t: 0x1e2a4a, l: 0x1e2a4a }], ['Wine Scrubs', { t: 0x5a1a2a, l: 0x5a1a2a }]],
    medic: [['Night Paramedic', { t: 0x1a2a4a }], ['Search and Rescue', { t: 0xd05a14 }]],
    ranger: [['Forest Ranger', { t: 0x4a5a32, l: 0x3a3a28 }], ['Desert Ranger', { t: 0xb8a070, l: 0x8a7a52, h: 0x2a1a10 }]],
    finalgirl: [['Black Tank', { t: 0x1a1a1a, h: 0x111111 }], ['Red Tank', { t: 0xa83030 }]],
    nurse: [['Teal Scrubs', { t: 0x5aa8a0, s: 0x5aa8a0, l: 0xe8e8e0 }], ['Old Ward', { t: 0xc8c0a8, s: 0xc8c0a8, l: 0xc8c0b0, h: 0x5a3a22 }]],
    rocker: [['Green Tartan', { s: 0x1a4a2a, h: 0x2a2a2a }], ['Purple Riot', { s: 0x4a1a5a, h: 0x5ae0d8 }]],
    witch: [['Blood Witch', { t: 0x3a0a10, s: 0x3a0a10, l: 0x1a0608, h: 0xc8c8c8 }], ['Swamp Witch', { t: 0x1a2a1a, s: 0x1a2a1a, l: 0x101810, h: 0x3a5a2a, e: 0x8ac84a }]],
    prom: [['Midnight Prom', { t: 0x1a2a6a, s: 0x1a2a6a, h: 0x2a1a10 }], ['Black Swan', { t: 0x18141a, s: 0x18141a, h: 0xf0f0f0 }]],
    commuter: [['Camel Coat', { t: 0xa8865a, s: 0x4a2a1a }], ['Red Coat', { t: 0x8a1a1a }]],
    jogger: [['Hi-Vis', { t: 0xc8e030 }], ['Plum Run', { t: 0x4a2a4a, l: 0x2a1a2a, h: 0x7a4a22 }]],
    waitress: [['Cherry Diner', { t: 0xc83a4a, s: 0xc83a4a }], ['Butter Yellow', { t: 0xe8c86a, s: 0xe8c86a }]],
    mourner: [['Widow Purple', { t: 0x2a1430, s: 0x2a1430, l: 0x1a0e1e }], ['Ash Grey', { t: 0x4a4a4e, s: 0x4a4a4e, h: 0xd8d8dc }]],
    cheer: [['Blue Squad', { t: 0x1a3a7a, s: 0x1a3a7a }], ['Black Squad', { t: 0x141414, s: 0x141414, h: 0x111111 }]],
    goth: [['Blood Lace', { s: 0x5a0a14, h: 0x0c0c10 }], ['Pastel Goth', { t: 0x2a2030, s: 0xd8a8d8, h: 0xe8b8e8 }]],
    sweater: [['Green Sweater', { t: 0x1e4a28 }], ['Navy Sweater', { t: 0x1a2448 }]],
    farmhand: [['Green Flannel', { t: 0x2a5a3a }], ['Black Flannel', { t: 0x222226, l: 0x2a2a30 }]],
    sailor: [['Summer Sailor', { s: 0x3a5a9a, h: 0x6ab8f0, e: 0x2a7ad8 }], ['Black Sailor', { t: 0x18181e, s: 0x18181e, h: 0xf2e8f0, e: 0xd83a5a }]],
    gakuran: [['White Gakuran', { t: 0xe8e6e0, l: 0xe8e6e0, h: 0x101010, e: 0xd83030 }], ['Crimson Hair', { h: 0xb81e2a, e: 0xe8b020 }]],
    shinobi: [['Crimson Shinobi', { t: 0x4a0e14, l: 0x4a0e14 }], ['Snow Shinobi', { t: 0xd8dce4, l: 0xd8dce4, h: 0xf0f0f4, e: 0x3a8ad8 }]],
    idol: [['Mint Idol', { t: 0xa8e8d0, s: 0x7ad8c0, h: 0x6ad8b8, e: 0x2aa888 }], ['Sunset Idol', { t: 0xf8c890, s: 0xf08a6a, h: 0xf8a060, e: 0xe85a2a }]],
    ronin: [['Indigo Ronin', { t: 0x1e2a5a, h: 0x111111, e: 0x5a8ad8 }], ['Crimson Ronin', { t: 0x6a1018, h: 0x2a1a10, e: 0xe8b020 }]],
    miko: [['Night Miko', { t: 0x1e1e2a, s: 0x6a0e1a, h: 0x101014, e: 0xc83030 }], ['Sky Miko', { s: 0x2a6ac8, h: 0x8ac8f0, e: 0x2a8ad8 }]],
    maid: [['Pink Maid', { t: 0xd86a9a, s: 0xd86a9a, h: 0xf0d8a0 }], ['Blue Maid', { t: 0x2a3a7a, s: 0x2a3a7a, h: 0x2a2030 }]],
    courier: [['White Out', { t: 0xd8dce4, l: 0xd8dce4, h: 0x101014 }], ['Toxic', { t: 0x1a2a14, l: 0x1a2a14, h: 0x8aff40, e: 0x8aff40 }]],
    starlit: [['Sun Witch', { t: 0x6a3a10, s: 0x8a5a14, h: 0xf8d878, e: 0xf8b020 }], ['Rose Witch', { t: 0x4a1a3a, s: 0x6a2a5a, h: 0xf8b8d8, e: 0xff6ab4 }]],
    blazer: [['Grey Blazer', { t: 0x4a4c54, l: 0x2a2a30 }], ['Crimson Blazer', { t: 0x5a1018, l: 0x1e1e24, h: 0x111111, e: 0xd83030 }]],
    pilot: [['Unit Red', { t: 0x8a1a24, l: 0x8a1a24, g: 0x8a1a24, h: 0x2a2a30 }], ['Unit White', { t: 0xe4e6ec, l: 0xe4e6ec, g: 0xe4e6ec, h: 0x111114 }]],
    butler: [['White Tie', { t: 0xe8e6e0, l: 0x121216, h: 0xd8dce4, e: 0x3a7ad8, tp: 'butler:#c8c4bc' }], ['Crimson Steward', { t: 0x4a0a14, l: 0x1a0a0e, h: 0x111114, tp: 'butler:#1a1a1e' }]],
    banchou: [['White Coat', { t: 0xe8e6e0, l: 0xe8e6e0, h: 0x111114, e: 0xc81a2a, tp: 'banchou:#1a1a24' }], ['Purple Gang', { t: 0x3a1a5a, l: 0x2a1442, h: 0xe8e8ee, e: 0x9a4ae8, tp: 'banchou:#e8c040' }]],
    onmyoji: [['Shrine White', { t: 0xe8e4da, l: 0xe8e4da, g: 0xe8e4da, h: 0x111114, e: 0xc81a2a, tp: 'ofuda:#c8202a' }], ['Blood Seal', { t: 0x4a0a10, l: 0x2a0608, g: 0x2a0608, h: 0x2a2a30, e: 0xe8c040 }]],
    festival: [['Snow Blossom', { t: 0xf2eee6, s: 0xf2eee6, l: 0xe8e2d8, h: 0x3a2418, e: 0x3a7ad8 }], ['Red Lantern', { t: 0xa8141e, s: 0xa8141e, h: 0x14101a, e: 0xe8b020, tp: 'furisode:#ffe0a0' }]],
    kitty: [['Mint Kitty', { t: 0xb8ecd8, h: 0x6ad8b8, e: 0x2aa888, tp: 'cathoodie:#1e3a32' }], ['Black Cat', { t: 0x1e1c24, s: 0x5a1a2a, h: 0x111114, e: 0xe8c020, tp: 'cathoodie:#e8e4dc' }]],
    roseknight: [['Crimson Knight', { t: 0x7a0e1a, s: 0x7a0e1a, l: 0x2a0a10, h: 0xc81a2a, e: 0xe8b020 }], ['Night Knight', { t: 0x141418, s: 0x141418, l: 0x0e0e10, h: 0xeef0f6, e: 0x8a5ae8 }]],
    plague: [['Red Death', { t: 0x3a0a0c, l: 0x2a0608 }], ['Grey Ward', { t: 0x3a3a36, l: 0x2a2a28 }]],
    sackhead: [['Blood Sack', { t: 0x5a2a1a, l: 0x3a2a1e }], ['Coal', { t: 0x2a2a2a, l: 0x1a1a1a }]],
    scarecrow: [['Harvest Moon', { t: 0x8a5a1a, l: 0x4a3a2a }], ['Crow Black', { t: 0x1e1c1a, l: 0x2a2826 }]],
    doll: [['Mourning Doll', { t: 0x141216, s: 0x141216, h: 0x0c0c0e, e: 0x8a1a1a }], ['Blue Dress', { t: 0x2a3a6a, s: 0x2a3a6a, h: 0x2a1a10 }]],
    mummy: [['Tomb Black', { t: 0x3a3428, l: 0x3a3428, g: 0x3a3428 }], ['Fresh Linen', { t: 0xe0dccc, l: 0xe0dccc, g: 0xe0dccc }]],
    heartbreak: [['Bruised Violet', { tp: 'emotee:#8a3ad8', ac: 0x8a3ad8 }], ['Toxic', { tp: 'emotee:#9ae81a', ac: 0x9ae81a, h: 0x0c0c0e }]],
    sadsong: [['Ash', { t: 0x5a5a60, tp: 'zipup:#c0102a', ac: 0xc0102a }], ['Grave Moss', { t: 0x1e2a1e, tp: 'zipup:#9ae81a', ac: 0x9ae81a }]],
    static: [['Electric Pink', { tp: 'emotee:#e8407a', sc: 0xe8407a, ac: 0xe8407a }], ['Acid', { tp: 'emotee:#c8e81a', sc: 0xc8e81a, ac: 0xc8e81a, h: 0xe8dcc8 }]],
    nightlight: [['Purple Hour', { l: 0x6a2ad8, s: 0x2a0a4a, tp: 'emotee:#8a3ad8', ac: 0x8a3ad8 }], ['Teal Bruise', { l: 0x1aa8a0, s: 0x0e3a3a, tp: 'emotee:#2ad0c0', ac: 0x2ad0c0 }]],
    brokenrecord: [['Blue Label', { tp: 'recordtee:#2a6ad8', ac: 0x2a6ad8 }], ['Grey Wash', { t: 0x55555c, l: 0x22222a }]],
    ghostnote: [['Pink Ghost', { tp: 'ghosttee:#e85a96', ac: 0xe85a96 }], ['Toxic Ghost', { t: 0x1e2a1e, tp: 'ghosttee:#9ae81a', ac: 0x9ae81a, h: 0x0c0c0e }]],
    lightsout: [['Blackout', { t: 0x141316 }], ['Toxic Bulb', { t: 0x1a261a, tp: 'bulbtee:#9ae81a', ac: 0x9ae81a }]],
    sweetmisery: [['Mint Misery', { t: 0x9ae0c8, l: 0x9ae0c8, ac: 0x2ab89a }], ['Lilac Misery', { t: 0xb89ae8, l: 0xb89ae8, ac: 0x8a4ad8 }]],
    cassettetears: [['Midnight Tape', { t: 0x1c1a24, tp: 'cassettetee:#e85a96', ac: 0xe85a96 }], ['Strawberry Tape', { t: 0xf2b8c8, tp: 'cassettetee:#c0102a', ac: 0xc0102a, h: 0x0c0a0c }]],
    spiderlullaby: [['Venom', { tp: 'webtee:#9ae81a', ac: 0x9ae81a }], ['Bruise', { tp: 'webtee:#8a3ad8', ac: 0x8a3ad8, s: 0x3a1a5a, l: 0x101014 }]],
    velvetcrush: [['Black Cherry', { t: 0x3a0a14, tp: 'zipup:#e8e4dc', ac: 0xc0102a }], ['Midnight Blue', { t: 0x141e3a, tp: 'zipup:#5ad0ff', ac: 0x5ad0ff, h: 0x0a0a0c }]],
    paperhearts: [['Lime Sour', { t: 0x9ae81a, l: 0x9ae81a, ac: 0x9ae81a }], ['Bubblegum Blue', { t: 0x5ab8ff, l: 0x5ab8ff, h: 0x0c0c0e, ac: 0x5ab8ff }]],
    nocturne: [['Absinthe', { tp: 'batprint:#6ac81a', ac: 0x6ac81a, e: 0x4a8a2a }], ['Bone White', { tp: 'batprint:#e8e4dc', ac: 0xe8e4dc, h: 0xe8e4dc }]],
    velvetghoul: [['Oxblood', { l: 0x6a0a14, ac: 0xa00a1e, ln: 0x4a0610 }], ['Moonlit', { t: 0x1a1e2a, l: 0x3a4a6a, ac: 0x8ab8e8, ln: 0x1a2a4a, h: 0xd8dce2 }]],
    gravepunk: [['Coal', { h: 0x0a0a0c, ac: 0xc0102a }], ['Poison', { l: 0x1a3a10, h: 0x0a0a0c, ac: 0x6ac81a }]],
    lacelament: [['Bone Lace', { t: 0xd8d0c4, s: 0xd8d0c4, h: 0x0a0a0c, ac: 0x0c0c0e }], ['Blood Lace', { t: 0x4a0610, s: 0x3a0610, ac: 0xe8e4dc }]],
    bathaunt: [['Crimson Night', { tp: 'batprint:#a00a1e', l: 0x8a0a1a, s: 0x3a0610, ac: 0xc0102a }], ['Ghost Teal', { tp: 'batprint:#2ab8b0', l: 0x1a6a6a, s: 0x0e2a2a, ac: 0x2ad0c0 }]],
    gravrose: [['Black Rose', { t: 0x121014, s: 0x0e0c10, l: 0x2a2a2e, h: 0x0a0a0c, ac: 0xa00a1e }], ['Nightshade', { t: 0x2a0e3a, s: 0x1e0a2a, l: 0x4a1a6a, h: 0x140a1a, ac: 0x9a4ae8 }]],
    stag: [['Pale Stag', { t: 0x8a8070, l: 0x4a4438 }], ['Blood Stag', { t: 0x3a0e0e, l: 0x2a1010 }]],
    count: [['Nosferatu', { t: 0x24262a, l: 0x18191c, sk: 0xd8dcd4, h: 0x18181a, hs: 'bald', ln: 0x1a1c20, g: 0x2a2a2e, e: 0xc8a020 }], ['Bloodline', { t: 0x3a0810, l: 0x14080a, ln: 0x0a0a0a, h: 0xe8e4e0, e: 0xd01830 }]],
    digger: [['Peat', { t: 0x3a2c1c, l: 0x2a2014, h: 0x2a1a10 }], ['Lime Pit', { t: 0x8a8a7a, l: 0x4a4a42, h: 0xc8c8c0 }]],
    headsman: [['Tar', { t: 0x0e0c0a, l: 0x0e0c0a, g: 0x0a0808 }], ['Oxblood', { t: 0x4a0c0c, l: 0x2a0808, g: 0x2a0606 }]],
    widow: [['Bone Lace', { t: 0xd8d0c4, s: 0xd8d0c4, l: 0xc8c0b4, g: 0xd8d0c4, h: 0x2a2024 }], ['Crimson Widow', { t: 0x3a040a, s: 0x3a040a, l: 0x1a0204, g: 0x1a0204, h: 0x0a0a0c, e: 0xb01020 }]],
    crowmother: [['Magpie', { t: 0x16181c, s: 0xd8d8d4, h: 0xe8e8e4, e: 0x3a6ab0 }], ['Raven Blood', { t: 0x1a0608, s: 0x3a0608, h: 0x2a0408, e: 0xc01020 }]],
    sister: [['Grey Order', { t: 0x3a3a3e, s: 0x3a3a3e, l: 0x2a2a2e }], ['Scarlet Order', { t: 0x4a060c, s: 0x4a060c, l: 0x2a0408, e: 0x8a1018 }]],
    ferryman: [['Styx Grey', { t: 0x3e3e3a, s: 0x3a3a36, l: 0x2a2a28, g: 0x2a2a28 }], ['Bog Oak', { t: 0x2a1e12, s: 0x261a10, l: 0x1a120a, sk: 0x8a9488 }]],
    finder: [['Puritan Grey', { t: 0x3a3a3c, l: 0x2a2a2c, h: 0x8a8a84 }], ['Burning Times', { t: 0x3a0e0a, l: 0x1a0806, h: 0x1a1410, g: 0x1a0e0a }]],
    guest: [['Ivory Ball', { t: 0xd0c8b8, l: 0x2a2620, ln: 0x5a0a14, g: 0x1a1414 }], ['Crimson Ball', { t: 0x4a0810, l: 0x1a0406, ln: 0x0c0a0a }]],
    acolyte: [['Black Rite', { t: 0x121012, s: 0x121012, l: 0x0a0a0a }], ['Bone Rite', { t: 0xb0a690, s: 0xb0a690, l: 0x7a7262, g: 0x3a2e22 }]],
    fool: [['Plague Motley', { t: 0x2e3a16, l: 0x2e3a16 }], ['Mourning Motley', { t: 0x3a3a40, l: 0x3a3a40, g: 0x101010 }]],
    banshee: [['Grave Silk', { t: 0x34343a, s: 0x34343a, l: 0x26262a, h: 0x0c0c0e }], ['Wailing Red', { t: 0x5a1014, s: 0x5a1014, l: 0x3a0a0c, h: 0xd8d4d0 }]],
    countess: [['Black Velvet', { t: 0x141016, s: 0x141016, l: 0x0a080a, h: 0x0c0a0a }], ['Royal Violet', { t: 0x2e1440, s: 0x2e1440, l: 0x180a22, h: 0xc8a060 }]],
    drowned: [['Bog Body', { t: 0x5a5438, s: 0x5a5438, l: 0x4a4430, sk: 0x8a8670, h: 0x2a1e10 }], ['Lake Ice', { t: 0xc8d4dc, s: 0xc8d4dc, l: 0xa8b8c4, sk: 0xb8c8d4, h: 0xd0d8dc }]],
    mothqueen: [["Death's-Head", { t: 0x2a2420, s: 0x2a2420, l: 0x1a1612, h: 0x1a1612 }], ['Luna', { t: 0x7a9a84, s: 0x7a9a84, l: 0x4a5a4c, h: 0xe0e8d0 }]],
    medium: [['Ectoplasm', { t: 0x24362e, s: 0x24362e, l: 0x18241e, h: 0xc8c0b0 }], ['Mourning Rose', { t: 0x3a0e18, s: 0x3a0e18, l: 0x1e080c }]],
    lamb: [['Black Sheep', { t: 0x1e1a18, s: 0x1e1a18, l: 0x141210, h: 0xd8d0c4 }], ['Altar Red', { t: 0x7a0e16, s: 0x7a0e16, l: 0x4a080c }]],
    saint: [['Ash Saint', { t: 0x5a5a56, l: 0x4a4a46, s: 0x55554f, g: 0x6a6a66 }], ['Martyr Red', { t: 0x6a1212, l: 0x4a0c0c, s: 0x5a0e0e, g: 0x6a1212 }]],
    hearse: [['Pale Horse', { t: 0x4a4a4e, l: 0x2a2a2e, h: 0xd8d8d4, g: 0x2a2a2e }], ['Undertaker Plum', { t: 0x2a1028, l: 0x160a16, h: 0x0c0a0c }]],
    belle: [['Wine Belle', { t: 0x4a0a18, s: 0x4a0a18, lp: 'stripes:#0c0c0e', l: 0x6a0a1a, ac: 0x0c0c0e }], ['Bone Belle', { t: 0xe8e0d4, s: 0xe8e0d4, lp: 'stripes:#0c0c0e', l: 0xe8e4dc, h: 0xf0ece4, e: 0x3a6ab0 }]],
    taxidermist: [['Formaldehyde', { t: 0x4a5a3a, sc: 0xb8c0a0, e: 0x9ac84a }], ['Fox Red', { t: 0x7a3a1a, sc: 0xe0d8c8, h: 0x2a1a10 }]],
    seamstress: [['Pincushion Red', { t: 0x5a0a14, s: 0x5a0a14, l: 0x2a0408 }], ['Dust Grey', { t: 0x4a4648, s: 0x4a4648, l: 0x2a2828, h: 0xc8c4c0 }]],
    rabbit: [['Easter Suit', { t: 0xa8b8d8, l: 0x7a88a8 }], ['Black Hare', { t: 0x141416, l: 0x0c0c0e, g: 0x141416 }]],
    mannequin: [['Window Blue', { t: 0x1a3a6a, s: 0x1a3a6a }], ['Bridal Display', { t: 0xf0ece4, s: 0xf0ece4, l: 0xf0ece4 }]],
    delivery: [['Night Green', { t: 0x1a5a2a, l: 0x2a2a2e }], ['Blue Shift', { t: 0x1a3a8a, l: 0x2b3a58 }]],
    babysitter: [['Mint Cardigan', { t: 0xa8d8c0, s: 0x2a3a4a }], ['Mustard', { t: 0xc8a030, s: 0x5a1a1a, h: 0x3a2014 }]],
    skypirate: [['Crimson Captain', { t: 0x6a0e18, h: 0xe8e4dc, e: 0x3a8ad8 }], ['Storm Grey', { t: 0x3a4048, h: 0x2a2a30, e: 0x2ad0c0 }]],
    archer: [['Crimson Hakama', { s: 0x8a1420, l: 0x8a1420, h: 0xe8e4ec, e: 0xd83030 }], ['Moon Archer', { t: 0x1a1a2a, s: 0xd8d4e8, l: 0xd8d4e8, h: 0xc8d8f8, e: 0x3a7ad8 }]],
    ringmaster: [['Black Ring', { t: 0x16161a, l: 0xd8d0bc, h: 0x8a8a84 }], ['Royal Blue', { t: 0x1a2a6a, l: 0xe8e0cc }]],
    strongman: [['Blue Stripes', { t: 0x1a3a8a, h: 0x141010 }], ['Leopard', { tp: 'leopard', t: 0xc8963a }]],
    clown: [['Bluebell', { tp: 'clown:#2a6ad8', lp: 'dots:#2a6ad8', ac: 0x2a6ad8, h: 0x2a6ad8, sh: 0x2a6ad8 }], ['Midnight Act', { t: 0x16161a, l: 0x16161a, tp: 'clown:#e8e4dc', lp: 'dots:#e8e4dc', ac: 0x8a2ad8, h: 0x2ad0a0, sh: 0x16161a }]],
    fortune: [['Emerald Eye', { t: 0x0e3a2a, s: 0x1a4a3a, e: 0xc8a020 }], ['Blood Moon', { t: 0x4a0a10, s: 0x2a0a10, h: 0x0c0a0a, e: 0xd02030 }]],
    trapeze: [['Rose Sequins', { t: 0xd83a7a, s: 0xd83a7a }], ['Gold Act', { t: 0xc8a030, s: 0xc8a030, h: 0x2a1a10 }]],
    ticket: [['Mint Stripe', { t: 0x7ad8b8, s: 0x7ad8b8, sh: 0x2a8a6a }], ['Midnight Booth', { t: 0x2a2a4a, s: 0x2a2a4a, h: 0x0c0a0c, sh: 0x0c0a0c }]],
    // ---- Ward 13 ----
    w13patient: [['Padded Cell', { t: 0xf0ece2, l: 0xa4a8aa }], ['Grey Ward', { t: 0x8e8a80, l: 0x6e6a62, h: 0x3a3a3a }]],
    w13escapee: [['Solitary', { t: 0x6e6a64, l: 0x56524c, h: 0x0c0c0c }], ['Bleached', { t: 0xf2efe8, l: 0xa8aaa6, h: 0xe8dcb8 }]],
    w13wanderer: [['Night Blue', { t: 0xa8b8d0, s: 0xa8b8d0 }], ['Faded Rose', { t: 0xd8b8bc, s: 0xd8b8bc, h: 0x5a3a2a }]],
    w13shock: [['Burnt Out', { t: 0x8a8a7a, l: 0x6a6a5a, h: 0xd8d8d0 }], ['Ward Green', { t: 0xa8c0a8, l: 0x6e8a72 }]],
    w13sister: [['Wine Serge', { t: 0x4a1420, s: 0x4a1420 }], ['Grey Habit', { t: 0x4a4c52, s: 0x4a4c52, h: 0xc8c8c8 }]],
    w13orderly: [['Mint Ward', { t: 0xa8d0c0, l: 0x4e6a60 }], ['Night Shift', { t: 0x3a3e44, l: 0x2a2e34, g: 0x0c0c0c }]],
    w13doctor: [['Pinstripe Grey', { t: 0x4a4a50, l: 0x3a3a40 }], ['Oxblood', { t: 0x4a1418, l: 0x241012, h: 0x8a8a8a }]],
    w13warden: [['Olive Drab', { t: 0x4a4e36, l: 0x3a3e2a }], ['Black Watch', { t: 0x18191c, l: 0x121214 }]],
    w13matron: [['Plum', { t: 0x341a34, s: 0x341a34 }], ['Starched Grey', { t: 0x6a6a70, s: 0x6a6a70, h: 0xe8e8ea }]],
    w13scream: [['Stained', { t: 0xc8b8a0, s: 0xc8b8a0 }], ['Isolation Blue', { t: 0x9ab0c8, s: 0x9ab0c8, h: 0x1a1a1a }]],
    w13volt: [['Scorched', { h: 0x2a2420, t: 0x9aa8a0 }], ['Isolation White', { t: 0xe4e2dc, l: 0xc8c8c4, h: 0xe8e4d8 }]],
    w13shorn: [['Night Blue', { t: 0xa8b8d0, s: 0xa8b8d0 }], ['Bleached', { h: 0xd8c8a0, t: 0xe4e0d4, s: 0xe4e0d4 }]],
    stray: [['Bleach Job', { h: 0xe8dca0, t: 0x3a3a1a }], ['Bone Bead', { h: 0x0c0c0c, t: 0x3a0a10, ha: 0xe8e4dc }]],
    steeltoe: [['Peroxide', { h: 0xf0e8c0 }], ['Jet', { h: 0x0c0c0e, t: 0x3a0a10 }]],
    carny: [['Ferris Red', { t: 0x8a1a1a, h: 0x2a1a10 }], ['Grease Black', { t: 0x1a1a1c, h: 0x0a0a0a }]],
    postergirl: [['Navy Skirt', { t: 0xc0142a, s: 0x1a2440, h: 0x2a1a10 }], ['Platinum', { h: 0xf0e6c8, ha: 0xc0142a }]],
    deathrock: [['Blood Crest', { h: 0x6a0a12 }], ['Bone White', { h: 0xe8e4dc, t: 0x1a1418 }]],
    lastportrait: [['Raven Curls', { h: 0x141014, ha: 0x8a0a1a }], ['Plum Crepe', { t: 0x2a1430, s: 0x2a1430, h: 0x8a5a2a }]],
    flagellant: [['Black Friar', { t: 0x141214, s: 0x141214, h: 0x8a8a8a }], ['Penitent Grey', { t: 0x6a6a64, s: 0x6a6a64 }]],
    mayqueen: [['Midsummer Red', { t: 0x8a1a1a, s: 0x8a1a1a, h: 0xc87a3a, ha: 0xf0d860 }], ['Ash Blonde', { h: 0xd8ccb0, ha: 0xb898d0 }]],
    paralysis: [['Flannel Nights', { t: 0x7a2a2a, l: 0x7a2a2a }], ['Ink Black', { h: 0x0e0c10, t: 0x2a2a3a, l: 0x2a2a3a }]],
    lucid: [['Deep Water', { h: 0x1a3a4a, t: 0xc8dcd8, s: 0xc8dcd8 }], ['Moonlit', { h: 0xd8d4e8 }]],
    roadie: [['Bleach Blond', { h: 0xe8d8a0 }], ['Tour Black', { t: 0x0e0e10, h: 0x1a1410 }]],
    laundryday: [['Sage', { t: 0x7a8a6a, ha: 0x2a2a2a, h: 0xc89a5a }], ['Lilac', { t: 0xb8a8d0, ha: 0xf0f0f0, h: 0x1a1410 }]],
    lonewolf: [['Midnight Wolf', { h: 0x1a1a2a, e: 0x5ab8e8 }], ['Red Wolf', { h: 0xa83a1a, e: 0xe8c040 }]],
    nekobuns: [['Calico', { h: 0xe8a050, ha: 0xffe0d0, e: 0x3a8a3a }], ['Snow Cat', { h: 0xf0eef4, ha: 0xff9ab0, e: 0x5a8ad8, t: 0xf2f0ea }]],
    gtred: [['Black Riding Hood', { ac: 0x1e1a22, s: 0x3a1218, h: 0x120e0e, sk: 0xe8c8b0 }], ['White Hood', { ac: 0xd4ccc0, s: 0x3a3a48, h: 0xc89a58 }]],
    gtwolf: [['Black Wolf', { ac: 0x28242a, l: 0x28242a, g: 0x1c1a1e, sh: 0x1c1a1e, t: 0xb8c4d4, s: 0xb8c4d4, tp: 'tale_nightie:#3a5a8a' }], ['White Wolf', { ac: 0xc4beb2, l: 0xc4beb2, g: 0xa8a298, sh: 0xa8a298, t: 0xe0d6b8, s: 0xe0d6b8 }]],
    gtbriar: [['Golden Hour', { t: 0x3a5a4a, s: 0x3a5a4a, sk: 0xf2dcc8, h: 0xd8b060 }], ['Winter Sleep', { t: 0xb4bcc8, s: 0xb4bcc8, sk: 0xf0e8e8, h: 0xe4dcd0, ac: 0xd8d4d0 }]],
    gtginger: [['Burnt', { t: 0x3a2214, l: 0x3a2214, g: 0x2e1a0e, sh: 0x1c100a }], ['Red Velvet', { t: 0x8a1c22, l: 0x8a1c22, g: 0x74181e, sh: 0x4a0e12 }]],
    gtash: [['Midnight Blue', { t: 0x44526a, s: 0x3a475c, sk: 0xf0d8c8, l: 0xe4cab8, sh: 0xe0c4b0, h: 0x8a5a2a }], ['White Ash', { t: 0xb0aca4, s: 0xa8a49c, h: 0xd0ccc4, e: 0xb05a2a }]],
    gtfrog: [['Toad King', { ac: 0x6a5230, g: 0x5e482a, t: 0x2a3a24, ln: 0x4a2a14 }], ['Poison Dart', { ac: 0x1c58b8, g: 0x184a9c, t: 0x16141a, ln: 0xc89a18 }]],
    gtshoes: [['Sunday White', { t: 0xe2dace, s: 0xe2dace, h: 0xb88a4a }], ['Grey Sister', { t: 0x54545e, s: 0x54545e, h: 0x8a3416 }]],
    gtbeard: [['Greybeard', { ac: 0x8a8c94, h: 0x6a6c74, t: 0x3a1218, ln: 0x1a1a22 }], ['Redbeard', { ac: 0x9a3414, h: 0x5a1e0e, t: 0x1a2c24, ln: 0x8a6a1a }]],
    gtmatch: [['Coal Seller', { t: 0x3a3634, s: 0x3a3634, h: 0x1a1412, sk: 0xa87854, l: 0x9a6c4c, sh: 0x9a6c4c, ac: 0x4a2a2a }], ["New Year's Eve", { t: 0x34465c, s: 0x34465c, h: 0xa84a1c, ac: 0x8a7a5a }]],
    gtpiper: [['Forest Road', { t: 0x2c5a34, l: 0x2c5a34, tp: 'tale_pied:#c8b070', lp: 'tale_piedleg:#c8b070', ac: 0xc8b070 }], ['Plague Year', { t: 0x26242a, l: 0x26242a, tp: 'tale_pied:#d4ccb8', lp: 'tale_piedleg:#d4ccb8', ac: 0xd4ccb8, h: 0x141012 }]],
    gtmirror: [['Black Ice', { t: 0x26384e, s: 0x26384e, h: 0x10121a, g: 0x1c2c40 }], ['Rose Frost', { t: 0xd4a4b4, s: 0xd4a4b4, h: 0xf0dcd4, g: 0xb8889a }]],
    gtpeter: [['Inkwell', { h: 0x14141c, t: 0x2c3e6c, s: 0x2c3e6c, l: 0x4a3a2a }], ['Playing with Matches', { h: 0xb84414, t: 0x4a4a3a, s: 0x4a4a3a, l: 0x2a2220 }]],
    gtgretel: [['Black Forest', { t: 0xe0d8c8, s: 0x201a20, h: 0x241610, tp: 'tale_dirndl:#201a20' }], ['Poppy Field', { s: 0x7a1c1c, h: 0xe0c078, tp: 'tale_dirndl:#7a1c1c' }]],
    gttailor: [['Oxblood', { t: 0x4a1a20, s: 0x4a1a20, h: 0x2a2422 }], ['Chalk Stripe', { t: 0x44464e, s: 0x44464e, h: 0xd8d4cc, l: 0x2a2c32 }]],
  };
  for (const id in CW) {
    const b = SS.OUTFITS.find((o) => o.id === id); if (!b) continue;
    for (const [cw, v] of CW[id]) {
      const o = Object.assign({}, b, { id: id + '_' + cw.toLowerCase().replace(/[^a-z]/g, ''), cw, variantOf: id, price: Math.max(120, Math.round(b.price * 0.06) * 10) });
      o.top = [v.t != null ? v.t : b.top[0], v.tp || b.top[1]]; o.legs = [v.l != null ? v.l : b.legs[0], v.lp || b.legs[1]]; o.hair = [v.h != null ? v.h : b.hair[0], v.hs || b.hair[1]];
      for (const [k, f] of [['s', 'skirt'], ['sh', 'shoes'], ['sk', 'skin'], ['g', 'gloves'], ['sc', 'sleeveColor'], ['e', 'eyes'], ['ln', 'lining'], ['ac', 'accent'], ['ha', 'hairAcc']]) if (v[k] != null) o[f] = v[k];
      SS.OUTFITS.push(o);
    }
  }

  // ---------- Headgear ----------
  SS.GEAR = [
    { id: 'none',    name: 'Nothing',      price: 0,   icon: '—' },
    { id: 'cap',     name: 'Ball Cap',     price: 80,  icon: '🧢' },
    { id: 'beanie',  name: 'Beanie',       price: 120, icon: '🧶' },
    { id: 'bandana', name: 'Bandana',      price: 180, icon: '🟥', zone: 'face' },
    { id: 'helmet',  name: 'Army Helmet',  price: 300, icon: '🪖' },
    { id: 'hockey',  name: 'Hockey Mask',  price: 500, icon: '🎭', nightmare: true, zone: 'face' },
    { id: 'gasmask', name: 'Gas Mask',     price: 700, icon: '😷', zone: 'face' },
    { id: 'glasses',   name: 'Cracked Glasses', price: 140, icon: '👓', zone: 'face' },
    { id: 'headphones', name: 'Headphones',    price: 220, icon: '🎧' },
    { id: 'eyepatch',  name: 'Eyepatch',       price: 260, icon: '🏴', zone: 'face' },
    { id: 'bandage',   name: 'Head Bandage',   price: 280, icon: '🩹' },
    { id: 'surgical',  name: 'Surgical Mask',  price: 320, icon: '🩺', zone: 'face' },
    { id: 'headlamp',  name: 'Miner Headlamp', price: 380, icon: '🔦' },
    { id: 'fedora',    name: 'Old Fedora',     price: 450, icon: '🎩' },
    { id: 'balaclava', name: 'Balaclava',      price: 520, icon: '🥷', zone: 'full' },
    { id: 'crown',     name: 'Rusted Crown',   price: 900, icon: '👑', gothic: true },
    { id: 'beret',     name: 'Black Beret',    price: 160, icon: '🎨' },
    { id: 'buckethat', name: 'Bucket Hat',     price: 190, icon: '🎣' },
    { id: 'strawhat',  name: 'Straw Hat',      price: 240, icon: '👒' },
    { id: 'santa',     name: 'Bloody Santa Hat', price: 340, icon: '🎅' },
    { id: 'ushanka',   name: 'Fur Ushanka',    price: 380, icon: '❄️' },
    { id: 'cowboy',    name: 'Dusty Stetson',  price: 420, icon: '🤠' },
    { id: 'antlers',   name: 'Antlers',        price: 460, icon: '🦌', nightmare: true },
    { id: 'veil',      name: 'Mourning Veil',  price: 480, icon: '🖤', gothic: true, zone: 'full' },
    { id: 'barbed',    name: 'Barbed Wire',    price: 540, icon: '➰', gothic: true },
    { id: 'welder',    name: 'Welding Mask',   price: 560, icon: '🛠️', zone: 'full' },
    { id: 'tophat',    name: 'Top Hat',        price: 600, icon: '🎩', gothic: true },
    { id: 'skullmask', name: 'Bone Mask',      price: 640, icon: '💀', nightmare: true, zone: 'face' },
    { id: 'pumpkin',   name: 'Jack-o\'-Lantern', price: 680, icon: '🎃', nightmare: true, zone: 'full' },
    { id: 'riot',      name: 'Riot Helmet',    price: 720, icon: '🛡️', zone: 'full' },
    { id: 'nvg',       name: 'Night Vision',   price: 820, icon: '🟢', zone: 'full' },
    { id: 'bigbow',      name: 'Big Bow',        price: 260, icon: '🎀', anime: true },
    { id: 'bunnyears',   name: 'Bunny Ears',     price: 300, icon: '🐰', anime: true },
    { id: 'flowercrown', name: 'Blossom Crown',  price: 340, icon: '🌸' },
    { id: 'horns',       name: 'Little Horns',   price: 480, icon: '😈', sinister: true },
    { id: 'brokenhalo',  name: 'Broken Halo',    price: 620, icon: '😇', gothic: true },
    // ---- Sinister headgear ----
    { id: 'thorns',    name: 'Crown of Thorns', price: 520, icon: '🥀', sinister: true },
    { id: 'ramhorns',  name: 'Ram Horns',       price: 640, icon: '🐏', sinister: true },
    { id: 'bonecrown', name: 'Bone Crown',      price: 760, icon: '🦴', sinister: true },
    { id: 'candlecrown', name: 'Black Candle Crown', price: 820, icon: '🕯️', sinister: true },
    { id: 'nailhalo',  name: 'Halo of Nails',   price: 880, icon: '📌', sinister: true },
    { id: 'ravenmask', name: 'Raven Mask',      price: 700, icon: '🦅', sinister: true, zone: 'face' },
    // ---- Anime accessories (original designs) ----
    { id: 'catears',  name: 'Cat Ears',      price: 250, icon: '🐱', anime: true },
    { id: 'hachimaki', name: 'Rising Headband', price: 200, icon: '🎌', anime: true },
    { id: 'foxmask',  name: 'Fox Mask',      price: 450, icon: '🦊', anime: true, zone: 'full' },
    { id: 'onimask',  name: 'Oni Mask',      price: 650, icon: '👹', anime: true, zone: 'full' },
    { id: 'demonhorns', name: 'Demon Horns',   price: 400, icon: '😈', anime: true },
    { id: 'ribbon',   name: 'Big Ribbon',    price: 220, icon: '🎀', anime: true },
    { id: 'tallbunny', name: 'Tall Bunny Ears', price: 300, icon: '🐰', anime: true },
    { id: 'goggles',  name: 'Sky Goggles',   price: 420, icon: '🥽', anime: true },
    { id: 'halo',     name: 'Fallen Halo',   price: 750, icon: '😇', anime: true },
    { id: 'sakura',   name: 'Sakura Pin',    price: 160, icon: '🌸', anime: true },
    { id: 'headset',  name: 'Idol Headset',  price: 260, icon: '🎤', anime: true },
    { id: 'wolfears', name: 'Wolf Ears',     price: 300, icon: '🐺', anime: true },
    { id: 'witchhat', name: 'Witch Hat',     price: 480, icon: '🧙', anime: true },
    { id: 'cybermask', name: 'Cyber Mask',   price: 520, icon: '🤖', anime: true, zone: 'face' },
    { id: 'tiara',    name: 'Moon Tiara',    price: 600, icon: '🌙', anime: true },
    // ---- New in every collection ----
    { id: 'roseheaddress', name: 'Black Rose Headdress', price: 420, icon: '🥀', gothic: true },
    { id: 'bridle',    name: "Scold's Bridle",  price: 780, icon: '⛓️', sinister: true, zone: 'full' },
    { id: 'ragears',   name: 'Stitched Rabbit Ears', price: 360, icon: '🐇', nightmare: true },
    { id: 'hardhat',   name: 'Hard Hat',        price: 200, icon: '⛑️' },
    { id: 'nekophones', name: 'Neko Headphones', price: 340, icon: '🎧', anime: true },
    // ---- Carnival ----
    { id: 'clownnose', name: 'Clown Nose',      price: 120, icon: '🔴', carnival: true, zone: 'face' },
    { id: 'minitop',   name: 'Tiny Top Hat',    price: 380, icon: '🎩', carnival: true },
    { id: 'plume',     name: 'Showgirl Plume',  price: 520, icon: '🪶', carnival: true },
    // ---- Ward 13 ----
    { id: 'electrodes', name: 'Electroshock Band', price: 560, icon: '⚡', ward: true },
    { id: 'headmirror', name: 'Head Mirror',      price: 420, icon: '🪞', ward: true },
    { id: 'nursecap',   name: "Ward Sister's Cap", price: 360, icon: '⚕️', ward: true },
    { id: 'wardencap',  name: "Warden's Cap",     price: 480, icon: '🔑', ward: true },
    { id: 'gauze',      name: 'Bandaged Eyes',    price: 520, icon: '🩸', ward: true, zone: 'face' },
    // ---- One more for every collection (built in js/trinkets.js) ----
    { id: 'halobrace', name: 'Halo Brace',          price: 620, icon: '⭕', ward: true, isNew: true },
    { id: 'paperbag',  name: 'Paper Bag',           price: 480, icon: '🛍️', menacing: true, isNew: true, zone: 'full' },
    { id: 'fez',       name: "Organ Grinder's Fez", price: 300, icon: '🎪', carnival: true, isNew: true },
    { id: 'pillbox',   name: "Widow's Pillbox",     price: 460, icon: '🕸️', gothic: true, isNew: true },
    { id: 'headcage',  name: 'Iron Head Cage',      price: 820, icon: '⛓️', sinister: true, isNew: true, zone: 'full' },
    { id: 'sleepmask', name: 'Painted Sleep Mask',  price: 380, icon: '😴', nightmare: true, isNew: true, zone: 'face' },
    { id: 'curlers',   name: 'Curlers & Headscarf', price: 220, icon: '🧣', isNew: true },
    { id: 'wisps',     name: "Will-o'-Wisps",       price: 640, icon: '🔥', anime: true, isNew: true },
    // ---- Grim Tales (js/grimtales.js) ----
    { id: 'nightcap',      name: "Grandmother's Nightcap", price: 420, icon: '🛌', tale: true, isNew: true },
    { id: 'briarcrown',    name: 'Briar Crown',            price: 640, icon: '🥀', tale: true, isNew: true },
    { id: 'piperhat',      name: "Rat Catcher's Hat",      price: 620, icon: '🐀', tale: true, isNew: true },
    { id: 'splintercrown', name: 'Splinter Crown',         price: 780, icon: '🧊', tale: true, isNew: true },
    { id: 'gingerhead',    name: 'Gingerbread Head',       price: 840, icon: '🍪', tale: true, isNew: true, zone: 'full' },
    { id: 'froghead',      name: 'Frog Head',              price: 880, icon: '🐸', tale: true, isNew: true, zone: 'full' },
  ];

  // ---------- Worn on the back (and one on the shoulder) ----------
  SS.BACK = [
    { id: 'none',     name: 'Nothing',          price: 0,    icon: '—' },
    { id: 'pack',     name: 'Survival Pack',    price: 150,  icon: '🎒' },
    { id: 'banner',   name: 'Black Banner',     price: 320,  icon: '🏴', gothic: true },
    { id: 'lantern',  name: 'Grave Lantern',    price: 380,  icon: '🏮', gothic: true },
    { id: 'raven',    name: 'Shoulder Raven',   price: 450,  icon: '🐦', gothic: true },
    { id: 'cage',     name: 'Crow Cage',        price: 480,  icon: '🗝️', gothic: true },
    { id: 'strings',  name: 'Marionette Cross', price: 520,  icon: '🧵', nightmare: true },
    { id: 'scythe',   name: "Reaper's Scythe", price: 600,  icon: '🌙', sinister: true },
    { id: 'coffin',   name: 'Coffin on Chains', price: 700,  icon: '⚰️', gothic: true },
    { id: 'batwings', name: 'Bat Wings',        price: 750,  icon: '🦇', gothic: true, wings: true },
    { id: 'mothwings', name: 'Moth Wings',      price: 800,  icon: '🦋', sinister: true, wings: true },
    { id: 'ravenwings', name: 'Raven Wings',    price: 850,  icon: '🪶', gothic: true, wings: true },
    { id: 'bonewings', name: 'Bone Wings',      price: 900,  icon: '🦴', sinister: true, wings: true },
    { id: 'hellwings', name: 'Hellfire Wings',  price: 1000, icon: '🔥', sinister: true, wings: true },
    // ---- New in every collection ----
    { id: 'parasol',  name: 'Lace Parasol',     price: 520,  icon: '☂️', gothic: true },
    { id: 'effigy',   name: 'Straw Effigy',     price: 620,  icon: '🪆', sinister: true },
    { id: 'teddy',    name: 'Ragged Teddy',     price: 480,  icon: '🧸', nightmare: true },
    { id: 'skateboard', name: 'Skateboard',     price: 260,  icon: '🛹' },
    { id: 'bunnypack', name: 'Bunny Backpack',  price: 380,  icon: '🐰', anime: true },
    // ---- Carnival ----
    { id: 'balloons', name: 'Balloon Bunch',    price: 450,  icon: '🎈', carnival: true },
    { id: 'knifewheel', name: 'Knife Wheel',    price: 900,  icon: '🎯', carnival: true },
    // ---- Ward 13 ----
    { id: 'ivbag',    name: 'Blood Drip',       price: 640,  icon: '💉', ward: true },
    { id: 'shockbox', name: 'Shock Box',        price: 820,  icon: '🔋', ward: true },
    // ---- One more for every collection (built in js/trinkets.js) ----
    { id: 'oxygen',   name: 'Oxygen Tank',      price: 600,  icon: '🫁', ward: true, isNew: true },
    { id: 'shovel',   name: 'Grave Shovel',     price: 520,  icon: '⛏️', menacing: true, isNew: true },
    { id: 'monkey',   name: 'Cymbal Monkey',    price: 680,  icon: '🐒', carnival: true, isNew: true },
    { id: 'cello',    name: 'Cello Case',       price: 720,  icon: '🎻', gothic: true, isNew: true },
    { id: 'bell',     name: 'Penance Bell',     price: 860,  icon: '🔔', sinister: true, isNew: true },
    { id: 'mobile',   name: 'Crib Mobile',      price: 640,  icon: '🌙', nightmare: true, isNew: true },
    { id: 'guitar',   name: 'Gig Bag Guitar',   price: 320,  icon: '🎸', isNew: true },
    { id: 'boosters', name: 'Booster Pack',     price: 760,  icon: '🚀', anime: true, isNew: true },
    // ---- Grim Tales (js/grimtales.js) ----
    { id: 'basket',   name: "Grandmother's Basket", price: 560, icon: '🧺', tale: true, isNew: true },
    { id: 'spinwheel', name: 'Spinning Wheel',  price: 820,  icon: '🎡', tale: true, isNew: true },
    { id: 'shears',   name: "The Tailor's Shears", price: 880, icon: '✂️', tale: true, isNew: true },
    { id: 'glasscoffin', name: 'Glass Coffin',  price: 920,  icon: '🍎', tale: true, isNew: true },
  ];
  // Which part of the head a look's mask covers. 'top': a hat or hood, glasses and face masks still fit;
  // 'face': over the face, hats still fit; 'none': nothing (the doll's face is her skin); anything else covers it all.
  SS.MASK_ZONE = { porcelain: 'none', gravehat: 'top', crowcrown: 'top', wimple: 'top', capotain: 'top', mothcrown: 'top', banshee: 'face', blindfold: 'face',
    hearsehat: 'top', ringhat: 'top', coinscarf: 'top', loupe: 'face', sewneyes: 'face',
    gauze: 'face', electrodes: 'top', headmirror: 'top', wardencap: 'top', nursecap: 'top' };
  // can this headgear be worn with this look? (gear has a zone too: 'top' by default, 'face', or 'full')
  SS.gearFits = (o, gearId) => {
    if (!gearId || gearId === 'none' || !o || !o.mask) return true;
    const z = SS.MASK_ZONE[o.mask] || 'full'; if (z === 'none') return true; if (z === 'full') return false;
    const g = SS.GEAR.find((x) => x.id === gearId), gz = (g && g.zone) || 'top';
    return gz !== 'full' && gz !== z;
  };

  // ---------- Perks (permanent upgrades, bought with coins in the menu) ----------
  // None of them does what a perk drink does (js/perks.js): health, reloading, fire rate, sprinting, reviving and the
  // third weapon belong to the drinks you buy with points in a match. (Nest Egg and Butcher's Edge replaced Thick Skin
  // and Quick Hands; saves keep the levels they paid for, see SS.Save.load.)
  SS.UPGRADES = [
    { id: 'nest',   name: 'Nest Egg',        icon: '💰', desc: 'Start every match with +500 points per level: an early perk drink, a door or a spin of the Mystery Box', prices: [120, 260, 480] },
    { id: 'edge',   name: "Butcher's Edge",  icon: '🔪', desc: 'Your knife (V) hits 50% harder per level and comes back faster', prices: [100, 220, 400] },
    { id: 'ammo',   name: 'Ammo Belt',       icon: '▤', desc: '+30% max reserve ammo per level',         prices: [90, 200, 380] },
    { id: 'pulse',  name: 'Shockwave',       icon: '💥', desc: 'Ability: press G (⚡ on phones) to blast nearby zombies away. Bigger, stronger blast and shorter cooldown per level', prices: [150, 320, 600] },
    { id: 'thirst', name: 'Blood Thirst',    icon: '🩸', isNew: true, desc: 'Every kill heals you: +2 HP per level, +3 for a headshot (not in Hardcore)', prices: [140, 300, 560] },
    { id: 'start',  name: 'Starting Arsenal', icon: '✚', desc: 'Spawn with Revolver → SMG → Assault Rifle', prices: [200, 450, 800] },
  ];

  // ---------- Weapons ----------
  // ---------- Game modes (picked in Play; the host's choice counts in co-op) ----------
  // coins: the reward multiplier at the end of a match
  SS.MODES = [
    { id: 'classic',  name: 'Classic',     icon: '☠', coins: 1,    desc: 'Waves of the dead, a break between them. How long can you last?' },
    { id: 'chaos',    name: 'Chaos',       icon: '🎲', coins: 1.3,  desc: 'Every wave rolls a new curse: sprinting dead, giants, big heads, low gravity, exploding corpses, a gun that changes in your hands...' },
    { id: 'gungame',  name: 'Gun Game',    icon: '🔫', coins: 1.25, desc: 'Kills move you up a ladder of guns, from the pistol to the wonder weapon of the map. Bottomless ammo, no Mystery Box.', noBox: true, noForge: true, noMarket: true },
    { id: 'headhunter', name: 'Headhunter', icon: '🎯', coins: 1.4, desc: 'Only headshots really hurt. Body shots barely scratch them, so aim high.' },
    { id: 'blitz',    name: 'Blitz',       icon: '⚡', coins: 1.3,  desc: 'Barely a breath between waves, the dead pour in twice as fast, and every point counts double.' },
    { id: 'hardcore', name: 'Hardcore',    icon: '🩸', coins: 1.75, desc: 'No health regeneration, the dead hit harder and drops are rarer. Medkits are all you have.' },
    { id: 'pact',     name: 'Blood Pact',  icon: '📜', coins: 1.35, desc: 'After every wave, sign one of three pacts: damage, speed, healing, bursting heads, bullets that leap between them... or a cursed one that gives more and takes something back. Kills close together build a combo up to ×8 points. Every run builds a different monster.' },
    // the ones with rules of their own (js/modes.js)
    { id: 'dawn',     name: 'Till Dawn',   icon: '🌅', coins: 1.4,  isNew: true, win: true, desc: 'No waves. Midnight to six, one long night, and every hour is worse than the last. When the sun comes up they burn, and you have won.' },
    { id: 'parade',   name: 'Boss Parade', icon: '👑', coins: 1.5,  isNew: true, win: true, desc: 'Seven bosses, one after the other, each stronger than the one before. After every one there is a better gun for you. Beat all seven and you have won.' },
    { id: 'followed', name: 'Followed',    icon: '👣', coins: 1.5,  isNew: true, desc: 'Something that looks exactly like you is walking toward you. It does not run, it does not stop, and walls mean nothing to it. The dead come as well.' },
    { id: 'lastbullet', name: 'One Bullet', icon: '🎱', coins: 1.5, isNew: true, noBox: true, noWall: true, noForge: true, desc: 'A revolver and a single bullet. Hit something and it is dead, and the bullet comes back to you. Miss, and you have to go and get it.' },
    { id: 'borrowed', name: 'Borrowed Time', icon: '⏳', coins: 1.4, isNew: true, desc: 'You have sixty seconds to live. Kills add to them, headshots add more, and every wound takes some away.' },
    { id: 'candle',   name: 'Candlelight', icon: '🕯', coins: 1.6,  isNew: true, desc: 'No lamps, no moon: one candle, and it burns down. Every kill feeds it. Do not find out what happens when it goes out.' },
    { id: 'butchery', name: 'Butchery',    icon: '🔪', coins: 1.35, isNew: true, noBox: true, noWall: true, noForge: true, desc: 'No guns at all. Every wave puts another blade into your hands, and every kill closes your wounds a little.' },
  ];
  // Chaos curses: one rolls at the start of every wave
  SS.MUTATORS = [
    { id: 'sprint',   name: 'SPRINTERS',      sub: 'All of them run.' },
    { id: 'giants',   name: 'GIANTS',         sub: 'Fewer, but huge and hard to kill.' },
    { id: 'tiny',     name: 'SWARM',          sub: 'Small, quick, and so many of them.' },
    { id: 'bigheads', name: 'BIG HEADS',      sub: 'Their heads are swollen. Easy targets.' },
    { id: 'vampire',  name: 'BLOOD THIRST',   sub: 'No regeneration. Every kill heals you.' },
    { id: 'fury',     name: 'BERSERK',        sub: 'Blood Fury for the whole wave.' },
    { id: 'roulette', name: 'GUN ROULETTE',   sub: 'Your gun changes every 15 seconds.' },
    { id: 'blackout', name: 'BLACKOUT',       sub: 'The dark closes in.' },
    { id: 'volatile', name: 'VOLATILE',       sub: 'Some of them explode when they die. Keep your distance.' },
    { id: 'lowgrav',  name: 'LOW GRAVITY',    sub: 'Jump. Really jump.' },
    { id: 'lootrain', name: 'LOOT RAIN',      sub: 'They drop something far more often.' },
  ];
  SS.GUN_LADDER = ['pistol', 'smg', 'revolver', 'shotgun', 'rifle', 'dbarrel', 'battle', 'lmg', 'sniper']; // then the map's wonder weapon, then round again

  SS.WEAPONS = {
    pistol:   { name: 'Service Pistol', dmg: 34,  rpm: 380, auto: false, mag: 12, reserve: 96,  reload: 1.3, spread: 0.012, recoil: 0.018, range: 45, pellets: 1, pen: 1, sound: 'pistol' },
    revolver: { name: '.44 Revolver',   dmg: 120, rpm: 140, auto: false, mag: 6,  reserve: 42,  reload: 2.3, spread: 0.006, recoil: 0.06,  range: 60, pellets: 1, pen: 3, sound: 'magnum' },
    smg:      { name: 'Compact SMG',    dmg: 26,  rpm: 850, auto: true,  mag: 32, reserve: 224, reload: 1.8, spread: 0.032, recoil: 0.012, range: 35, pellets: 1, pen: 1, sound: 'smg' },
    shotgun:  { name: 'Pump Shotgun',   dmg: 24,  rpm: 75,  auto: false, mag: 6,  reserve: 42,  reload: 2.6, spread: 0.085, recoil: 0.09,  range: 22, pellets: 9, pen: 1, sound: 'shotgun' },
    rifle:    { name: 'Assault Rifle',  dmg: 46,  rpm: 620, auto: true,  mag: 30, reserve: 210, reload: 2.1, spread: 0.016, recoil: 0.02,  range: 60, pellets: 1, pen: 2, sound: 'rifle' },
    lmg:      { name: 'Heavy LMG',      dmg: 54,  rpm: 720, auto: true,  mag: 80, reserve: 320, reload: 4.0, spread: 0.034, recoil: 0.022, range: 55, pellets: 1, pen: 2, sound: 'rifle', slow: 0.85 },
    dbarrel:  { name: 'Double Barrel',  dmg: 30,  rpm: 170, auto: false, mag: 2,  reserve: 34,  reload: 2.3, spread: 0.105, recoil: 0.12,  range: 20, pellets: 12, pen: 1, sound: 'dbarrel', noEject: true },
    sniper:   { name: 'Marksman Rifle', dmg: 240, rpm: 52,  auto: false, mag: 5,  reserve: 40,  reload: 2.9, spread: 0.0015, hip: 0.03, recoil: 0.085, range: 95, pellets: 1, pen: 6, sound: 'sniper', zoom: 0.36, slow: 0.92 },
    battle:   { name: 'Battle Rifle',   dmg: 72,  rpm: 460, auto: true,  mag: 20, reserve: 160, reload: 2.4, spread: 0.014, recoil: 0.03,  range: 70, pellets: 1, pen: 3, sound: 'battle' },
    // Wonder weapons: one per map, only from that map's Mystery Box. Damage grows with the wave.
    wraith:   { name: 'Wraith Lantern',  wonder: 'orb',   map: 'mansion',   color: 0x7affd4, dmg: 260, rpm: 110, auto: false, mag: 8,  reserve: 48,  reload: 2.6, spread: 0, recoil: 0.03,  range: 40, pellets: 1, pen: 1, sound: 'w_orb',   desc: 'Ghost orbs that hunt the dead and burst' },
    coil:     { name: 'Detention Coil',  wonder: 'chain', map: 'school',    color: 0x8fd0ff, dmg: 320, rpm: 150, auto: false, mag: 12, reserve: 72,  reload: 3.0, spread: 0, recoil: 0.025, range: 32, pellets: 1, pen: 1, sound: 'w_chain', desc: 'Lightning that jumps through six zombies' },
    thorn:    { name: 'Thornmother',     wonder: 'thorn', map: 'forest',    color: 0x9dff5a, dmg: 210, rpm: 120, auto: false, mag: 6,  reserve: 42,  reload: 2.8, spread: 0, recoil: 0.04,  range: 30, pellets: 1, pen: 1, sound: 'w_thorn', desc: 'Seeds that burst into roots and hold them' },
    atomizer: { name: 'Atomizer X-9',    wonder: 'ray',   map: 'town',      color: 0x6aff4a, dmg: 380, rpm: 130, auto: false, mag: 20, reserve: 120, reload: 2.5, spread: 0, recoil: 0.03,  range: 45, pellets: 1, pen: 99, sound: 'w_ray', desc: 'A ray that tears through everything in line' },
    kitsune:  { name: 'Kitsune Fan',     wonder: 'petal', map: 'sakura',    color: 0xff8fc8, dmg: 135, rpm: 160, auto: false, mag: 10, reserve: 70,  reload: 2.2, spread: 0, recoil: 0.025, range: 34, pellets: 5, pen: 3, sound: 'w_petal', desc: 'A fan of blossom blades that cut through' },
    bonesaw:  { name: 'The Ripper',      wonder: 'saw',   map: 'abattoir',  color: 0xffb070, dmg: 165, rpm: 140, auto: false, mag: 6,  reserve: 48,  reload: 2.6, spread: 0, recoil: 0.035, range: 40, pellets: 1, pen: 8, sound: 'w_saw', desc: 'Saw blades that ricochet and take limbs' },
    therapy:  { name: 'Shock Therapy',   wonder: 'field', map: 'asylum',    color: 0x6ab8ff, dmg: 100, rpm: 80,  auto: false, mag: 5,  reserve: 35,  reload: 3.2, spread: 0, recoil: 0.04,  range: 30, pellets: 1, pen: 1, sound: 'w_field', desc: 'An electric field that fries them for seconds' },
    hellfire: { name: 'Hellfire Skull',  wonder: 'skull', map: 'hellmouth', maps: ['gehenna'], color: 0xff6a1a, dmg: 280, rpm: 90,  auto: false, mag: 6,  reserve: 36,  reload: 3.0, spread: 0, recoil: 0.05,  range: 40, pellets: 1, pen: 1, sound: 'w_skull', desc: 'Screaming skulls that explode and set them ablaze' },
    cryo:     { name: 'Cryo Lance',      wonder: 'frost', map: 'ravenmoor', color: 0x9fe8ff, dmg: 190, rpm: 120, auto: false, mag: 8,  reserve: 48,  reload: 2.8, spread: 0, recoil: 0.03,  range: 40, pellets: 1, pen: 1, sound: 'w_frost', desc: 'Freezing bolts that turn the dead to ice, then shatter them' },
    deadair:  { name: 'Dead Air',        wonder: 'wave',  map: 'nattmark',  color: 0xe8dcb8, dmg: 240, rpm: 70,  auto: false, mag: 6,  reserve: 36,  reload: 3.0, spread: 0, recoil: 0.05,  range: 18, pellets: 1, pen: 1, sound: 'w_wave', desc: 'A broken shortwave radio that screams a wall of static through everything in front of you' },
    silentnight: { name: 'Silent Night', wonder: 'frost', map: 'kaltenberg', color: 0xd8ecff, dmg: 200, rpm: 110, auto: false, mag: 8, reserve: 48, reload: 3.0, spread: 0, recoil: 0.03, range: 40, pellets: 1, pen: 1, sound: 'w_lullaby', desc: 'A cracked music box on a pistol grip. Its lullaby freezes the dead where they stand, then shatters them' },
    lure:     { name: 'Abyssal Lure',    wonder: 'orb',   map: 'hadal',     color: 0x4affd8, dmg: 270, rpm: 110, auto: false, mag: 8,  reserve: 48,  reload: 2.6, spread: 0, recoil: 0.03,  range: 40, pellets: 1, pen: 1, sound: 'w_orb',   desc: 'A speargun with the glowing lure of something from the trench growing out of it. The lights it fires hunt the dead and burst' },
    banshee:  { name: 'Banshee Whistle', wonder: 'steam', map: 'bayou',     color: 0xb8f0d0, dmg: 250, rpm: 70,  auto: false, mag: 6,  reserve: 36,  reload: 3.0, spread: 0, recoil: 0.05,  range: 18, pellets: 1, pen: 1, sound: 'w_steam', desc: 'A three-chime steam whistle torn off a riverboat and bolted to a little boiler you carry on your arm. It screams like the boat it came from, and the steam sends the dead reeling back blind' },
    partycrash: { name: 'Party Crasher', wonder: 'balloon', map: 'carnival', color: 0xff5aa8, dmg: 240, rpm: 100, auto: false, mag: 6, reserve: 42, reload: 2.8, spread: 0, recoil: 0.035, range: 36, pellets: 1, pen: 1, sound: 'w_balloon', desc: 'A brass helium tank with a clown horn for a barrel. Balloons tie themselves to the dead, carry them up and pop in a blast of confetti' },
    glassblower: { name: 'The Glassblower', wonder: 'tube', map: 'vesper', color: 0xff4a8a, dmg: 150, rpm: 130, auto: false, mag: 6, reserve: 42, reload: 2.7, spread: 0, recoil: 0.03, range: 40, pellets: 1, pen: 1, sound: 'w_tube', desc: 'The torch that bent every sign in Saint Vesper. It plants glass tubes that stand where they land and stay lit, and between each one and the next a line of neon burns. Fence them in: whatever walks through the line comes out in two' },
    calliope: { name: 'The Calliope', wonder: 'note', quest: 'carnival', color: 0xffd040, dmg: 150, rpm: 300, auto: true, mag: 30, reserve: 180, reload: 3.2, spread: 0, recoil: 0.02, range: 40, pellets: 1, pen: 1, sound: 'w_note', desc: 'A steam organ you wear on a strap. It plays the carousel tune: every note hunts a zombie, bursts and leaves it dancing' },
    // Melee weapons: bought from plaques on the walls (two per map), held like a gun, swing with fire.
    // dmg grows with the wave; swing = seconds per swing; reach in meters; arc = how wide (lower = wider);
    // hits = how many zombies one swing cuts through; kb = knockback; head/limbs = chance to hit the head or take a limb
    machete:  { name: 'Machete',        melee: true, color: 0xb8c0c8, price: 500,  dmg: 115, swing: 0.42, reach: 2.0,  arc: 0.45, hits: 2, kb: 1.5, head: 0.15, limbs: 0.4,  slow: 1.06, rpm: 140, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blade' },
    bat:      { name: 'Nail Bat',       melee: true, color: 0xb07a4a, price: 550,  dmg: 130, swing: 0.52, reach: 2.1,  arc: 0.4,  hits: 2, kb: 6,   head: 0.25, limbs: 0,    slow: 1.02, rpm: 115, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blunt', stun: true },
    crowbar:  { name: 'Crowbar',        melee: true, color: 0xa83a24, price: 600,  dmg: 125, swing: 0.46, reach: 1.95, arc: 0.45, hits: 1, kb: 3,   head: 0.3,  limbs: 0.1,  slow: 1.04, rpm: 130, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blunt', stun: true },
    pipe:     { name: 'Lead Pipe',      melee: true, color: 0x8a96a0, price: 650,  dmg: 140, swing: 0.5,  reach: 2.15, arc: 0.42, hits: 2, kb: 4,   head: 0.3,  limbs: 0,    slow: 1.03, rpm: 120, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blunt', stun: true },
    cleaver:  { name: "Butcher's Cleaver", melee: true, color: 0xd0d4d8, price: 750, dmg: 165, swing: 0.5, reach: 1.9, arc: 0.45, hits: 2, kb: 1,  head: 0.2,  limbs: 0.5,  slow: 1.03, rpm: 120, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blade' },
    axe:      { name: 'Fire Axe',       melee: true, color: 0xd8382a, price: 950,  dmg: 215, swing: 0.68, reach: 2.2,  arc: 0.42, hits: 2, kb: 4,   head: 0.35, limbs: 0.3,  slow: 0.98, rpm: 90,  auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_heavy', heavy: true },
    katana:   { name: 'Katana',         melee: true, color: 0xe8e2f2, price: 1150, dmg: 175, swing: 0.38, reach: 2.45, arc: 0.35, hits: 3, kb: 1,   head: 0.25, limbs: 0.45, slow: 1.08, rpm: 155, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blade' },
    sledge:   { name: 'Sledgehammer',   melee: true, color: 0x9aa0a8, price: 1300, dmg: 320, swing: 1.0,  reach: 2.3,  arc: 0.4,  hits: 3, kb: 9,   head: 0.3,  limbs: 0,    slow: 0.9,  rpm: 60,  auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_heavy', heavy: true, stun: true },
    scythe:   { name: 'Reaper Scythe',  melee: true, color: 0xff3a2a, price: 1600, dmg: 265, swing: 0.78, reach: 2.9,  arc: 0.15, hits: 5, kb: 3,   head: 0.25, limbs: 0.5,  slow: 0.95, rpm: 77,  auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 3, pellets: 1, pen: 1, sound: 'm_heavy', heavy: true },
    chainsaw: { name: 'Chainsaw',       melee: true, saw: true, color: 0xff6a1a, price: 1500, dmg: 30, swing: 0.25, tick: 0.1, reach: 2.05, arc: 0.5, hits: 3, kb: 0, head: 0.2, limbs: 0.45, slow: 0.92, rpm: 600, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blade', heavy: true }, // hold fire: it revs and cuts every tick (js/chainsaw.js)
  };
  SS.WEAPON_LOOT = ['pistol', 'revolver', 'smg', 'smg', 'shotgun', 'shotgun', 'rifle', 'rifle', 'lmg', 'dbarrel', 'battle'];
  // display helpers: wonder weapons show their own name and color instead of a rarity
  // forged: The Witching Hour (js/forge.js) has turned it into something else, with a name of its own
  SS.wname = (type, rar, forged) => { const d = SS.WEAPONS[type]; if (forged) return SS.forgedName(type); return d.wonder || d.melee ? d.name : `${SS.RARITY[rar || 0].name} ${d.name}`; };
  SS.wcolor = (type, rar, forged) => { const d = SS.WEAPONS[type]; if (forged) return SS.FORGE_COLOR; return d.wonder || d.melee ? d.color : SS.RARITY[rar || 0].color; };
  // ---- The Witching Hour: a clock-forge chained up on every map. Finish its quest and it forges your weapon into another ----
  SS.FORGE_COLOR = 0x3cf2e4;
  SS.FORGED = {
    pistol: 'Last Rites', revolver: 'Coffin Nail', smg: 'Bonechatter', shotgun: 'Graveshaker', rifle: 'Midnight Requiem', lmg: 'The Long Night',
    dbarrel: 'Twin Coffins', sniper: 'Thirteenth Bell', battle: 'Hollow Oath',
    machete: 'Widowmaker', bat: 'Bonebreaker', crowbar: 'Gravepry', pipe: 'Leaden Toll', cleaver: 'Carver of Hours', axe: "Headsman's Due",
    katana: 'Moonless Edge', sledge: 'Tombstone', scythe: 'Harvest of Souls', chainsaw: 'Midnight Mangler',
  };
  SS.forgedName = (type) => SS.FORGED[type] || `${SS.WEAPONS[type].name} Unbound`; // (a wonder weapon: Unbound)
  // a weapon as it fights: its own stats, or (forged) far harder hitting, a bigger magazine, more ammo and a quicker reload
  const FDEF = {};
  SS.wdef = (w) => {
    const d = w && SS.WEAPONS[w.type]; if (!d || !w.forged) return d;
    if (FDEF[w.type]) return FDEF[w.type];
    const f = Object.assign({}, d, { name: SS.forgedName(w.type), forged: true });
    if (d.melee) { f.dmg = d.dmg * 2.2; f.swing = d.swing * 0.85; f.reach = d.reach + 0.25; f.hits = d.hits + 1; f.kb = (d.kb || 0) * 1.3; if (d.tick) f.tick = d.tick * 0.8; }
    else if (d.wonder) { f.mag = Math.ceil(d.mag * 1.5); f.reserve = Math.ceil(d.reserve * 1.5); f.reload = d.reload * 0.8; f.rpm = d.rpm * 1.15; } // (its damage: js/wonder.js)
    else {
      f.dmg = d.dmg * 2.2; f.mag = { dbarrel: 4, revolver: 8 }[w.type] || Math.ceil(d.mag * 1.5); f.reserve = Math.ceil((d.reserve * 1.6) / 2) * 2;
      f.reload = d.reload * 0.8; f.rpm = d.rpm * 1.12; f.spread = d.spread * 0.85; if (d.hip) f.hip = d.hip * 0.85; f.recoil = d.recoil * 0.85;
      f.pen = d.pen + (w.type === 'sniper' ? 3 : 1); f.range = d.range * 1.15; if (d.pellets > 1) f.pellets = d.pellets + 2;
    }
    return (FDEF[w.type] = f);
  };
  // the two melee weapons hanging on each map's walls
  SS.WALLBUYS = { vesper: ['crowbar', 'pipe', 'chainsaw'], gakuen: ['katana', 'bat', 'chainsaw'], tasogare: ['cleaver', 'katana', 'chainsaw'], carnival: ['machete', 'bat', 'chainsaw'], harvest: ['axe', 'sledge', 'chainsaw'], mansion: ['axe', 'machete', 'chainsaw'], school: ['bat', 'crowbar', 'chainsaw'], forest: ['axe', 'machete', 'chainsaw'], town: ['sledge', 'bat', 'chainsaw'], sakura: ['katana', 'bat', 'chainsaw'], abattoir: ['cleaver', 'sledge', 'chainsaw'], asylum: ['crowbar', 'machete', 'chainsaw'], hellmouth: ['scythe', 'sledge', 'chainsaw'], gehenna: ['cleaver', 'axe', 'chainsaw'], ravenmoor: ['axe', 'crowbar', 'chainsaw'], nattmark: ['pipe', 'axe', 'chainsaw'], kaltenberg: ['axe', 'sledge', 'chainsaw'], hadal: ['crowbar', 'cleaver', 'chainsaw'], bayou: ['machete', 'pipe', 'chainsaw'] };
  SS.wonderFor = (mapId) => Object.keys(SS.WEAPONS).find((t) => { const w = SS.WEAPONS[t]; return w.wonder && (w.map === mapId || (w.maps && w.maps.includes(mapId))); }); // (maps: other maps it is found on too)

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
    // new species (intro = the hint shown the first time one appears in a match)
    spitter: { name: 'Spitter', hp: 0.75, speed: 1.15, dmg: 0.8, scale: 0.98, points: 90,  intro: 'SPITTER — it keeps its distance and spits acid. Do not stand in the puddles.' },
    stalker: { name: 'Stalker', hp: 0.65, speed: 2.7,  dmg: 0.9, scale: 0.96, points: 95,  intro: 'STALKER — it runs on all fours and pounces from a few meters away.' },
    bomber:  { name: 'Bomber',  hp: 0.9,  speed: 2.0,  dmg: 0,   scale: 1.0,  points: 100, intro: 'BOMBER — it explodes when it gets close, or when it dies. Shoot it from afar.' },
    riot:    { name: 'Riot',    hp: 2.2,  speed: 0.95, dmg: 1.3, scale: 1.08, points: 160, intro: 'RIOT — body armor shrugs off bullets. Aim for the head.' },
    // the stranger ones (js/newdead.js)
    hand:     { name: 'Loose Hand', hp: 0.2, speed: 3.4, dmg: 0.3, scale: 1.0, points: 30, intro: 'LOOSE HANDS — they jump at your face. Shoot them, or knife it off.' },
    dummy:    { name: 'Shop Dummy', hp: 1.5, speed: 4.2, dmg: 1.2, scale: 1.0, points: 140, intro: 'SHOP DUMMY — it only moves while nobody is looking at it. Aim for the head.' },
    digger:   { name: 'Digger', hp: 1.35, speed: 2.3, dmg: 1.15, scale: 1.03, points: 150, intro: 'DIGGER — watch the ground. When it shakes, get off that spot.' },
    stitcher: { name: 'Stitcher', hp: 1.5, speed: 1.6, dmg: 0.9, scale: 1.1, points: 200, intro: 'STITCHER — it sews the dead back together. Kill it first.' },
    vigil:    { name: 'Vigil', hp: 1.5, speed: 0.85, dmg: 1.0, scale: 1.05, points: 200, intro: 'VIGIL — bullets hardly hurt the dead inside its circle of light. Put it out.' },
    double:   { name: 'You', hp: 999, speed: 1, dmg: 0, scale: 1.0, points: 0, ghost: true, intro: 'IT IS HERE — it walks straight at you. Keep moving. Nothing kills it.' }, // (the mode Followed, js/modes.js: never counted, never dead)
    // Mini-bosses (one every 3 waves)
    butcher:  { name: 'The Butcher',  hp: 17, speed: 1.55, dmg: 2.4, scale: 1.45, points: 1500, boss: true },
    screamer: { name: 'The Screamer', hp: 12, speed: 2.35, dmg: 1.5, scale: 1.12, points: 1300, boss: true },
    bloater:  { name: 'The Bloater',  hp: 12, speed: 1.0,  dmg: 1.7, scale: 1.5,  points: 1300, boss: true },
    abom:     { name: 'The Abomination', hp: 22, speed: 1.2, dmg: 2.6, scale: 1.6, points: 1800, boss: true },
    bride:    { name: 'The Hollow Bride', hp: 12, speed: 2.0, dmg: 1.8, scale: 1.08, points: 1600, boss: true },
    bearer:   { name: 'The Pallbearer', hp: 18, speed: 1.25, dmg: 2.3, scale: 1.42, points: 1700, boss: true, sub: 'The coffin on his back stops bullets, and it is not empty. If he points at you, get out of his sight.' },
    puppeteer: { name: 'The Puppeteer', hp: 11, speed: 1.5, dmg: 1.7, scale: 1.3, points: 1900, boss: true, sub: 'He pulls the strings of the others, and yours too. When he falls, do not turn your back.' },
  };
  SS.BOSS_ORDER = ['butcher', 'screamer', 'bloater', 'abom', 'bride', 'bearer', 'puppeteer']; // (shuffled every match: see nextBoss in js/game.js)

  // ---------- Mystery box ----------
  // Pay points for a random weapon. Never gives the gun you already hold; rarer weapons get likelier in later waves.
  // `wonder` = the weight of the map's wonder weapon (about 1 roll in 15)
  SS.BOX = { cost: 950, pool: { revolver: 3, smg: 3, shotgun: 3, rifle: 3, lmg: 2, dbarrel: 3, sniper: 2, battle: 2 }, wonder: 1.5 };
  // Shockwave ability per perk level: blast radius, damage, cooldown
  SS.PULSE = [null, { r: 4.2, dmg: 70, cd: 40 }, { r: 5.6, dmg: 120, cd: 32 }, { r: 7, dmg: 190, cd: 24 }];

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
        '#?...#...L...#.......#',
        '#............#.......#',
        '#....#.......#....G..#',
        '##.###...H...####.####',
        '#........#...........#',
        '#.G......#....L....H.#',
        '#....................#',
        '####.#####...#####.###',
        '#F...#.........#....?#',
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
        '#?.......#......#.....G..#',
        '#..d.d.d...d.d.....d.d.d.#',
        '#G.......#......#........#',
        '####.#########.######.####',
        '#....L.......H.....L....?#',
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
        '#P.?...T......T.....F#',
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
        '#..L.....T..T.......?#',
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
        '#.h,,,,,,h...-==-.....g?,F,g.#',
        '#.h,l,,F,h...-==-G....gg,ggg.#',
        '#.h,,,,,,h...-==-------------#',
        '#.hhh,hhhh...-==----p--p-vv-H#',
        '#m..---..T...-==-------------#',
        '#ffff.fffff..-==-b-----------#',
        '#---L-----L---==----L-----L--#',
        '#b=====cc=====P==============#',
        '#b===================cc======#',
        '#------L----?----L-----------#',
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
        '#..........Lh?,,,,hL.........#',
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
        '#....F.....?..-P-.......F....#',
        '#..T.....T...-----...T....T..#',
        '#G....T......T...T.......H..G#',
        '#...T....T.........T....T....#',
        '##############################',
      ],
    },
    {
      // Original map: a small farm under a huge orange harvest moon
      id: 'harvest', name: 'Scarecrow Hollow', stars: 1, unlock: 0, hpMul: 1,
      desc: 'A small farm under a huge orange harvest moon. Jack-o\'-lanterns grin in the pumpkin patches, the corn stands taller than you, and the scarecrows turn their heads to watch you go by. Buy your way into the barn and the corn maze.',
      theme: { style: 'harvest', wall: 'wood', floor: 'grass', fog: 0x1c1626, fogNear: 12, fogFar: 62, sky: 0x8a7aa0, ambient: 0.7, lamp: 0xffa040 },
      // h barn  k farmhouse  g corn (the maze and the edge)  , floorboards  - farm track  O a paid gate  T dead oak  L lantern
      // x pumpkin patch  b hay bales  y scarecrow  o well  cc tractor  (the farm and everything on it: js/harvest.js)
      doors: [[5, 7, 750, 'Barn'], [18, 9, 1000, 'Corn Maze']],
      low: { y: [2.3, 0.35], b: [1.1, null] },
      grid: [
        '##########################',
        '#G..T......x.gggggggggggG#',
        '#.hhhhhhh....g...g.....g.#',
        '#.h,,L,,h..T.g.g.g.ggg.g.#',
        '#.h,F,,,h....g.g...g?..gL#',
        '#.h,,,,bh.y..g.gggg.g.gg.#',
        '#.h,,,H,h....g....g...Gg.#',
        '#.hhhOhhh..L.ggg.gg.g..g.#',
        '#....-.......g.....gF..g.#',
        '#.x..-...b...gggggOggggg.#',
        '#....----------------....#',
        '#..T..xx.x.-.x.xx..T...b.#',
        '#.G...x.y..-..x...cc..L..#',
        '#....x..x.?-...x.x....F..#',
        '#.L.T....bb-...kkkkkkk.T.#',
        '#..x.......-...k,,L,,k..G#',
        '#.o........----,,,H,,k...#',
        '#G.....x...P...k,,F,,kx..#',
        '#...T..........kkkkkkk..T#',
        '##########################',
      ],
    },
    {
      // Original map: a very big Japanese high school on a spring afternoon, every cherry tree in bloom
      id: 'gakuen', name: 'Hoshikawa Academy', stars: 3, unlock: 0, hpMul: 1,
      desc: 'A very big high school on the first day of spring term, every cherry tree in bloom. Start under the clock tower in the front yard, buy your way into the school and up its stairs: classrooms with the lesson still on the board, the music room, the library, the art room and the science lab, and a sealed club room on the 3F. Up top, the roof and the whole town. Outside: the gym, the pool, the sports field and petals falling everywhere.',
      theme: { style: 'gakuen', wall: 'school', floor: 'tile', fog: 0xe8dce6, fogNear: 45, fogFar: 200, sky: 0xffe8f0, ambient: 0.55, lamp: 0xfff4e0, nearSpawns: true },
      // h the school's walls  j the walls between rooms  k the gym, the club building, the shed  g hedges, the pool fence, the clock tower
      // , inside  = the paved yard  O a paid door  Q a sealed wall  ^ stairs (pairs in links)  T cherry tree  L lamp
      // d desks (chairs and stands, tables, easels, lab benches)  t teacher's desk  s shoe lockers, shelves, cupboards  a piano
      // y infirmary bed  b benches, the stage, the store counter  x tulip beds, chairs, the vaulting box, air conditioners
      // e bars, lifeguard chair, showers  q flag pole  i the founder's statue  p vending machines  c bicycles  w fountain, pool  D water tank
      // The 1F and the grounds are rows 26-60, the 2F rows 0-8, the 3F rows 17-25, the roof the top right (everything in js/gakuen.js).
      doors: [[22, 34, 750, 'Main Entrance'], [14, 50, 750, 'Sports Field'], [31, 50, 750, 'East Yard'], [58, 40, 1000, 'Gymnasium'], [45, 28, 1000, 'Gymnasium'], [40, 3, 1000, 'Library'], [44, 22, 1500, 'Rooftop']],
      links: [[3, 27, 3, 1, 'u'], [44, 27, 44, 1, 'u'], [3, 2, 3, 23, 'u'], [44, 2, 44, 24, 'u'], [44, 21, 59, 11, 'u']],
      low: { b: [0.9, null], p: [1.9, 0.7], c: [1.0, null], i: [2.4, 0.7], D: [3.5, null], a: [1.0, 0.9] },
      perkSpots: [[19, 35], [25, 35], [6, 35], [53, 41], [68, 34], [19, 30], [26, 7], [33, 18], [50, 6]], // two by the entrance, then the field, the gym, the 1F, the 2F, the 3F and the roof
      stash: [[40, 20]], // the weapon in the sealed club room is better than the rest
      grid: [
        '##hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhgg########################',
        '##h^,,,,,,,,,,L,,,,,,,G,,,,,,,,,,,,,,,,,,,,,^hgg########################',
        '##h^,,,,,,,,,,,,,,,,,,,,,,,,,,,,L,,,,,,,,,,,^hgg##G..bb..............G##',
        '##hj,jjj,jjj,jjj,jjj,jjjj,jjj,jjj,jjjjjjOjjjjhgg##....................##',
        '##h,,,,,,,j,,,,,,,j,,,,,,,Gj,,,,,,,j,,,,,,,,,hgg##................DD..##',
        '##ht,dddd,jt,dddd,j,aa,ddd,jt,dddd,jss,dd,,sshgg##................DD..##',
        '##ht,dddd,jt,dddd,j,,,,ddd,jt,dddd,jss,dd,,sshgg##.H...?..............##',
        '##h,,,,,,Gj,,,,,,GjH,,,,,,,j,,,,,,Gj,,,,,F,,?hgg##....................##',
        '##hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhgg##...................x##',
        '##############################################gg##..............F...xx##',
        '##############################################gg##G..bb.......G......G##',
        '##############################################gg#########hh^hh##########',
        '##############################################gg#########hhhhh##########',
        '##############################################gg#########hhhhh##########',
        '##############################################gg########################',
        '##############################################gg########################',
        '##############################################gg########################',
        '##hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhgg########################',
        '##hG,,,,,,jG,,,,,,j,,,,,,HjG,,,,,,j,,,,,,s,jjhgg########################',
        '##h,dddd,tj,dddd,tj,d,d,d,j,dd,dd,j,dd,,,,,jjhgg########################',
        '##h,dddd,tj,dddd,tj,d,d,d,j,dd,dd,j,dd,,F,,jjhgg########################',
        '##h,,,,,,,j,,,,,,,j,,G,,,,j,,,,,,sj,,,,,,,Hj^hgg########################',
        '##hj,jjj,jjj,jjj,jjj,jjj,jjj,jjj,jjjjjQjjjjjOhgg########################',
        '##h^,,,,,,,,L,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,hgg########################',
        '##h,,,,,,,,,,,G,,,,,,,,,,,,,,,L,,,,,,,,,,,,,^hgg########################',
        '##hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhgg########################',
        '##hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh##kkkkkkkkkkkkkkkkkkkkkk##',
        '##h^,,,,,,,,,L,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,^h##k,,,,bbbbbbbbbbbb,,,?k##',
        '##h,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,L,,,,,,,,,,,O,,,,,,,bbbbbbbbbbbb,,,,k##',
        '##hj,jjj,jjj,jjj,jj,,,,,,,jj,jjj,jjjj,jjjjj,jh##k,,,,,,,,,,,,,,,,,,,,k##',
        '##h,,,,,,,j,,,,,,Gj,,,,,,,j,,,,,,sj,,,,,sj,,Gh##k,,,,,,,,,,,,,,,,,,,,k##',
        '##ht,dddd,jt,dddd,j,s,,,s,j,,ddd,,jy,,H,,jbb,h##k,,,,,,,,,,,,,,,,,,,Gk##',
        '##ht,dddd,jt,dddd,j,s,,,s,j,,ddd,,j,,,,,,j,,,h##k,,,,,,,,,,,,,,,,,,,,k##',
        '##h,,,F,,Gj,,,,,,,j,,,,,,,j?,,,,,,jy,,,d,jH,,h##k,,,,,L,,,,,,,,L,,,,,k##',
        '##hhhhhhhhhhhhhhhhhhhhOhhhhhhhhhhhhhhhhhhhhhhh##k,,,,,,,,,,,,,,,,,,,,k##',
        '#.............g================g................k,,,,,,,,,,,,,,,,,,,,k.#',
        '#q...........Gg.x...=====....x.g.........i......k,,,,,,,,,,,,,,,,,,,,k.#',
        '#G.......L....gx....=====.....xg..T.........T...kG,,,,,,,,,,,,,,,,F,,k.#',
        '#...........eeg...T.=====.T....g................k,,,,,,,,,,,,,,,,,,,,k.#',
        '#.............g.T...=====...T..g....b..T..b.....kxx,,,,G,,,,,,,,,,,,xk.#',
        '#.............g.....=====......g................kkkkkkkkkkOkkkkkkkkkkk.#',
        '#T............gx..T.=====.T...xg..................ppp..................#',
        '#.............g.....=====......gG.....................................G#',
        '#.............g....L=====L.....g............................L..........#',
        '#............bg.T.=========..T.g........L......T.....................T.#',
        '#............bg...=========....g.T..................gggggggg.gggggggg..#',
        '#.F..........bgG..===www===.?..g....................g...............g..#',
        '#G............g..b===www===b...g..kkkkkkkkkkkkk.....ge.............eg..#',
        '#.............g...===www===....g..kkkkkkkkkkkkk.....g..wwwwwwwwwww..g..#',
        '#.............g...=========....g..kkkkkkkkkkkkk.....g..wwwwwwwwwww..g..#',
        '#.............O.T.=========..T.O..kkkkkkkkkkkkk.....g..wwwwwwwwwww..g..#',
        '#.............g....L=====L.....g..kkkkkkkkkkkkk.....g..wwwwwwwwwww..g..#',
        '#T..........H.g.....=====......g....................g..wwwwwwwwwww..g..#',
        '#.............gH..T.=====.T....g.H..................g..wwwwwwwwwww..g..#',
        '#.............g.....=====.....Gg...............G....g..wwwwwwwwwww..g..#',
        '#G............g..b..=====..b...g....................g.............H.g..#',
        '#.............g...T.=====.T....gG...................g.......G.......g..#',
        '#kkk........T.g.x...==P==....x.g..cccccccccccc......ggggggggggggggggg..#',
        '#kkk..........g.....=====......g.......................................#',
        '#kkk..........g...T.=====.T....g.................TF..................T.#',
        '#kkk...G.....GgGF...=====....HGg.........G............................G#',
        '########################################################################',
      ],
    },
    {
      // Original map: a little river town at sunset on Tanabata evening, the star festival; the waves bring the night on
      id: 'tasogare', name: 'Tasogare Crossing', stars: 3, unlock: 0, hpMul: 1,
      desc: 'A little river town at sunset on Tanabata evening, the star festival. Start in the station square and buy your way out: the shopping arcade hung with festival streamers, the back streets, the riverbank stalls, the bridges over the canal. Mind the level crossing: a train comes through every minute or so and it stops for nobody. The sun goes down as the waves go by, through the blue hour to a sky full of stars and the Milky Way. At the end of the lane is the house with the pink door. The girl who lives there loves somebody very much.',
      theme: { style: 'tasogare', wall: 'siding', floor: 'grass', fog: 0xe8b494, fogNear: 40, fogFar: 220, sky: 0xffd8c0, ambient: 0.6, lamp: 0xffd8a8, nearSpawns: true },
      // h house and shop walls  j walls inside  k block walls  g hedges  # the edge of town  w the river and the canal  R the railway (the trains, js/tasogare.js)
      // - roads  = paving, gravel and paths  , inside  O a paid door  Q a sealed wall  P start  G zombies  ? the Mystery Box  F a weapon  H ammo or a medkit  L lamp
      // T trees  Y festival stalls  B Tanabata bamboo  U the phone box  v cars  p machines  r post boxes, bins  e recycling  b benches  d tables  t counters
      // s shelves, washing machines  c bicycles  x planters, stone lanterns  i the roadside shrine  a the playground  D the station clock  y her bed
      doors: [[25, 13, 750, 'Shotengai'], [27, 24, 1000, 'Back Streets'], [11, 22, 1000, 'Ticket Gates'], [17, 15, 1000, 'Riverbank'], [17, 7, 1000, 'Riverside Alley'], [33, 7, 1000, 'Hanazono'], [46, 17, 1000, 'Footpath Crossing'], [46, 36, 1250, 'Pink Door']],
      low: { R: [0.3, null], Y: [2.3, null], B: [1.2, 0.32], U: [2.2, 0.62] },
      perkSpots: [[8, 27], [17, 27], [20, 14], [24, 6], [44, 1], [5, 21], [16, 14], [32, 28], [44, 37]], // the station square, the arcade, the riverbank, Hanazono, the back streets and her house
      stash: [[51, 41]], // the weapon in the room behind her bedroom wall is better than the rest
      grid: [
        '########################################################',
        '#wwwG...H.==..F.Ghhh,,t,G,G,,,thhhG..hhhhhhh.G-Ghhhhhhh#',
        '#www......==Y....hhhsF,,,,,,ss,hhh...hhhhhhhT.--hsssssh#',
        '#www.B...Y==.....hhh,,t,,,,,H,,hhh.T.hhhhhhh..--h,,,F,h#',
        '#www......==Y....hhhhhhhB,,hhhhhhh...hhhhhhh..--h,,,,sh#',
        '#www.....Y==.....hhhhhhh,,?hhhhhhh..c.........--hb,,,sh#',
        '#wwwL.....==Y.B..hhhhhhh,,,hhhhhhh......r.....--hh,,hhh#',
        '#www.....G==.....OG,,,,,,,,,,,,,GO------------------LH-#',
        '#www..T...==..?..hhhhhhh,,,hhhhhhh----L----------------#',
        '#wwwb.b...=L.hhhhhhhhhhh,,Bhhhhhhh--------H-pp--xixkkkG#',
        '#www......==.hhhhhhhs,,t,,,,,,thhh--v--v--------===hhhh#',
        '#www......==.hhhhhhhs,,H,,,,dF,hhh--v--v--------===hhhh#',
        '#www.B..b.==.hhhhhhhs,,,,,,,d,,hhhU-------v-----hhhhhhh#',
        '#www......==....HhhhhhhhhOhhhhhhhh-F------v-----hhhhhhh#',
        '#www-------------kpp--rB---B---hhk------e-------hhhhhhh#',
        '#www---L-----L---O------------bhhk--------------------H#',
        '#www-F-----------k---------------kG-L-------L---------G#',
        '#wwwG-----------GkG--L-------L--GkkkkkkkkkkkkkOkkkkkkkk#',
        '#RRRRRRRRRRRRRRRRRRRRRRR---RRRRRRRRRRRRRRRRRRR-RRRRRRRR#',
        '#RRRRRRRRRRRRRRRRRRRRRRR---RRRRRRRRRRRRRRRRRRR-RRRRRRRR#',
        '#wwwG==L=========L===GgG--GkG-----------L-----------LGk#',
        '#www==e=Fb====b===p===g----khhhhG=ww-Ghhhhhhhh--hhhhhhk#',
        '#wwwghhhhhhOhhhhhhhgggg----khhhh=xww--hhhhhhhh-Lhhhhhhk#',
        '#wwwGh,,pp,,,,,,t,h=cc=----khhhhT=ww-Hhhhhhhhh--hhhhhhk#',
        '#www=hs,,,,,,H,,,,h====L---O----==ww--hhhhhhhh--hhhhhhk#',
        '#www=hs,,,,,,,,bb,h=cc=----khhhh=F-------------------Lk#',
        '#www=hhhhh,,,hhhhhh===G----khhhh==---------F---------Gk#',
        '#www===================----khhhhL=ww--G......hhhh,,hhhk#',
        '#www=p=B===P====B======----khhhh==ww--.a.a...hhhp,,t,hk#',
        '#www=p=============L===----khhhh=Tww-L.........h,,,,,hk#',
        '#www==L=============F==----khhhh==ww--.?.......hs,,,shk#',
        '#www=======x=D=x=======--v-kG---==ww--..T..a..Bhs,,Fshk#',
        '#www=================e=--v-khhhh==ww--.........h,,,,,hk#',
        '#wwwH========x======b==----khhhh=Lww--b...b.e..hhhhhhhk#',
        '#www=====r==========b==----khhhh==ww------------------k#',
        '#wwwG=L============L==G---GkhhhhT=ww--------L--------Gk#',
        '#wwwhhhh,,hhhhh,hhhhhhhhhhhkhhhh==ww--.GhhhhhhOhhhhhhkk#',
        '#wwwhh,,,,thhh,,,thhhhhhhhhkGH--==----..hb,,,,,,,,,yhkk#',
        '#wwwhh,s,s,hhhd,d,hhhhhhhhhkhhhh==ww--T.hb,,,,,,jd,yhkk#',
        '#wwwhh,s,F,hhh,,,,hhhhhhhhhkhhhhL=ww--..h,,d,,,,jjQjhkk#',
        '#wwwhh,,,,,hhh,,H,hhhhhhhhhkhhhh==ww-Lx.hH,,,,,,j,,,hkk#',
        '#wwwhhhhhhhhhhhhhhhhhhhhhhhkhhhh=Tww--.chs,,,tttj,,Fhkk#',
        '#wwwhhhhhhhhhhhhhhhhhhhhhhhkhhhh=GwwG-..hhhhhhhhhhhhhkk#',
        '########################################################',
      ],
    },
    {
      // Original map: an abandoned night carnival on a pier over black water.
      id: 'carnival', name: 'Midway of the Damned', stars: 2, unlock: 0, hpMul: 1.05,
      desc: 'A dead seaside carnival on a long pier over black water. Buy your way in through the turnstiles, past the carousel that still turns, into the big top, the ghost train and out to the end of the pier, where the strongman bell has not rung in forty years.',
      theme: { style: 'carnival', wall: 'wood', floor: 'wood', fog: 0x140a1e, fogNear: 14, fogFar: 70, sky: 0x2a1a40, ambient: 0.75, lamp: 0xffb060, nearSpawns: true },
      // j big top  h funhouse and ghost train  k arcade  g painted hoardings between the zones  O a paid gate
      // , sawdust / inside  - the midway  o carousel  c prize stall  x crates  w a gap in the pier  L lamp post
      // E ticket booth  R a ghost train car  Y the strongman's high striker  U the fortune teller's booth
      grid: [
        '########################################',
        '#hhhhhhhhhhhjjjjjjjjjjjjjjjjG...ww.....#',
        '#h,,,,h,,,,hjG,,,,,,,,,,,,,j..L.....x..#',
        '#hR,,,h,,,Rhj,,,,,,F,,,,,,,j.......H...#',
        '#h,,,,h,,,,hj,,,,,,,,,,,,,,jx...ww.....#',
        '#h,,,,,,,,,hj,,,,,,,,,,,,,,j.........L.#',
        '#h,,G,,,,,,hj,,,,,,,,,,,,,,j?.........G#',
        '#hhhhhOhhhhhjjjjjjjjOjjjjjjjgggggOggggg#',
        '#G.........L.......---......L........xG#',
        '#hhhhhhhhh.c...L...---...L..cGkkkkkkkkk#',
        '#h,,,h,,,h.......------.......k,,,,,,,k#',
        '#h,,,h,,,h..c....-oooo-....c..k,,,,,,,k#',
        '#h,,,,,,,,--------oooo--------,,,,,,,,k#',
        '#hhh,,,,,h..L....-oooo-....L..k,,,,,,,k#',
        '#h,,,,h,,h.......-oooo-.......k,,,,,,,k#',
        '#h,H,,h,,h.c.....------.....c.k,,,,,,,k#',
        '#hhhh,hhhhG...x....--....x....kkkkOkkkk#',
        '#..L......g..L.....--....?..Lg.L.......#',
        '#G....x...gggggggggOgggggggggg......ww.#',
        '#.ww......g......E.-.E.......g........U#',
        '#.ww...c..g..L....---.....L..g.ww......#',
        '#.........g.c......-.......c.g......x..#',
        '#..c......O---------.......x.gG........#',
        '#......ww.g........-.........g...L...ww#',
        '#.L....ww.g.L......-...?..L..g.........#',
        '#..x......g.......---........g....Y....#',
        '#G...?...GgG......-P-.......GgG.......G#',
        '########################################',
      ],
      doors: [[19, 18, 750, 'Turnstiles'], [10, 22, 750, 'West Boardwalk'], [20, 7, 1000, 'Big Top'], [6, 7, 1000, 'Ghost Train'], [34, 16, 1250, 'Pier End'], [33, 7, 1250, 'Wheel Dock']],
      low: { E: [2.4, null], R: [1.0, 0.75], Y: [4.5, 0.6], U: [2.4, null] },
      rides: [[3, 5, 'ghost']], // the 'h' building that holds this tile is the ghost train (the other one is the funhouse)
      ducks: [[10, 3, 0.98], 'trapeze', [8, 10, 0], [28, 4, 1.36], [2, 19, -0.3]], // five tin ducks hidden round the pier (eggs.js)
      perkSpots: [[15, 19], [24, 19], [16, 17], [1, 22], [2, 11], [31, 15], [10, 5], [26, 4], [35, 1]], // two at the gate, then one in each paid part of the pier
      perkOrder: ['lazarus', 'jack', 'hammer', 'quick', 'third', 'lucky', 'phantom', 'blood', 'iron'],
    },
    {
      // Original map: an abandoned slaughterhouse. Hooks, carcasses, grinders, blood everywhere.
      id: 'abattoir', name: 'Slaughterhouse 9', stars: 3, unlock: 0, hpMul: 1.15,
      desc: 'An abandoned meat plant. The hooks were never empty. Something still runs the grinders.',
      theme: { style: 'indoor', wall: 'abattoir', floor: 'abattoir', fog: 0x0c0606, fogNear: 3, fogFar: 18, sky: 0x9a7878, ambient: 0.9, lamp: 0xd8ecff, props: 'abattoir', tubes: true },
      // q carcass on a hook  t butcher table  o meat grinder  u blood drain  z plastic strip curtain  ? mystery box spot
      grid: [
        '##########################',
        '#P...L....#.q.q.q.q.q...G#',
        '#.t...t...z.q.q.q.q.q....#',
        '#.t...t..?#.....L........#',
        '#.........#.q.q.q.q.q....#',
        '#.u.......#.q.q.q.q.q.u..#',
        '###z#######......F.......#',
        '#G........##########.#####',
        '#..o.o.o..#....u........G#',
        '#.........z..t.t...L.....#',
        '#..L......#..t.t.........#',
        '#..o.o.o..#.......u......#',
        '####.######.q.q.q.q..H...#',
        '#F.....u..z.q.q.q.q......#',
        '#...L.....#.............?#',
        '#G..t..t..#..L......G....#',
        '##########################',
      ],
    },
    {
      // Original map: the sealed ward of an abandoned asylum. Beds with restraints, a morgue, an operating room.
      id: 'asylum', name: 'Ward 13', stars: 3, unlock: 0, hpMul: 1.2,
      desc: 'The sealed ward of Ravenmoor Asylum. The patients never left their beds.',
      theme: { style: 'indoor', wall: 'asylum', floor: 'asylum', fog: 0x070a08, fogNear: 3, fogFar: 17, sky: 0x7a8a7a, ambient: 0.9, lamp: 0xe0ffd8, props: 'asylum', tubes: true },
      // y hospital bed  t surgical / morgue table  o morgue drawers  e electroshock chair  r wheelchair  u drain  z strip curtain
      grid: [
        '##########################',
        '#P..r...#y.y#y.y#..o.o.oG#',
        '#.......#...#...#........#',
        '#...L...#y..#..y#..t..t..#',
        '#?......##.###.##...L....#',
        '##.#####.................#',
        '#G.......L............F..#',
        '####.#####.##.##.#########',
        '#y.y..#?.........#.....e.#',
        '#.....z..t...t...z.....e.#',
        '#y.y..#....L.....#..L....#',
        '#..H..#...u..u...#.e.....#',
        '###.###...........##.#####',
        '#r..r.#..y..y..y..#.....G#',
        '#..L..z...........z..L...#',
        '#G..r.#..y..y..y..#..F...#',
        '##########################',
      ],
    },
    {
      // Original map: an open wasteland in hell. Blood-red sky, a river of lava, a ruined black temple with a demon idol.
      id: 'hellmouth', name: 'Hellmouth', stars: 3, unlock: 0, hpMul: 1.25,
      desc: 'Where the ground split open. A river of fire, a temple to something with horns, a chapel built from bones, vents that breathe flame, and the dead keep climbing out.',
      theme: { style: 'hell', wall: 'hell', floor: 'ash', fog: 0x2a0604, fogNear: 9, fogFar: 62, sky: 0xff6040, ambient: 0.6, lamp: 0xff6a20 },
      // h ruined temple wall  k ossuary wall (stacked bones)  - obsidian path  w lava  n stone bridge  T dead tree  q impaled body
      // o obelisk  x bone pile  L brazier  D demon idol  u ritual circle  C gibbet cage on a gallows  K spiked barricade
      // A sacrificial altar  B giant horned skull (2x2)  R ribcage arch over the road  V fire vent (erupts every few seconds:
      // it burns you and it burns the dead)
      low: { C: [2.2, null], K: [0.9, null], A: [1.05, 0.95], B: [3.0, null], L: [1.3, 0.4] },
      grid: [
        '######################################',
        '#G..T...x.....q.......q.....x..T....G#',
        '#..C...T..hhhh.hhhhhhh.hhhh..T.......#',
        '#.T...q...h-o-----D-----o-h..kkk.kkk.#',
        '#....C..K.hL-------------Lh..k.....k.#',
        '#G..T.....h---------------h..k.....k.#',
        '#...x..C..--------u-------h..k..A..k.#',
        '#.T....K..h-------------------.....k.#',
        '#...q..T..h-o-----------o-h.Tkx...xk.#',
        '#.C....x..hL-------------Lh..kkk.kkk.#',
        '#G...T....hhhh---------hhhh...o.....G#',
        '#..x...?....L...-----...L...x....T...#',
        '#.T....www........--...........x...T.#',
        '#wwwnnwwwwwwwwwwwwnnwwwwwwwwwwwwnnwww#',
        '#wwwnnwwwwwwwwwwwwnnwwwwwwwwwwwwnnwww#',
        '#wwwnnwwwwwwwwwwwwnnwwwwwwwwwwwwnnwww#',
        '#.....T.....x.....--..www.....T......#',
        '#..q......V....L..--..L....V...q.....#',
        '#.T....q.....K....RR....K.....q..T...#',
        '#G.....V..........--........BB......G#',
        '#...C.....o.......RR........BB...C...#',
        '#..x.....L.....V..--..V....L......x..#',
        '#.....--------------------------..?..#',
        '#...T......q..F...--...H..q.....T....#',
        '#G.....K.........-P-.........K......G#',
        '#..x.........L...----...L.........x..#',
        '#.....T......x.........T.......x.....#',
        '######################################',
      ],
    },
    {
      // Original map: further down than Hellmouth. Built by the Hellmouth builder in its 'gore' variant (js/hell.js) plus js/abyss.js.
      id: 'gehenna', name: 'Gehenna', stars: 3, unlock: 0, hpMul: 1.3,
      desc: 'Further down than Hellmouth. A river of blood, a cathedral of living flesh with a heart the size of a house beating in it, the damned on hooks and wheels, and iron grates that punch spikes up through whoever stands on them.',
      theme: { style: 'hell', variant: 'gore', wall: 'hell', floor: 'ash', fog: 0x0a0202, fogNear: 6, fogFar: 46, sky: 0x6a1410, ambient: 0.5, lamp: 0xff3a10 },
      // h flesh wall  k ossuary wall  - stone path  w blood  n stone bridge  T dead tree  q impaled body  o obelisk  x bone pile
      // L brazier  u ritual circle  C gibbet  K spiked barricade  B giant horned skull (2x2)  R ribcage arch over the road
      // M hook rack (the damned hung up like meat)  W breaking wheel  N chained between two posts  E heap of corpses
      // U cauldron of boiling blood  Z pillar of fused bodies  Y the heart (2x2)  X spike trap (a grate: every few seconds it
      // glows and rattles, then spikes punch up through it; they go through you and through the dead)
      low: { C: [2.2, null], K: [0.9, null], A: [1.05, 0.95], B: [3.0, null], L: [1.3, 0.4], M: [2.0, null], W: [2.2, 0.3], E: [1.0, null], Y: [4.0, null], U: [1.1, 0.75], N: [2.2, null], Z: [3.5, 0.6] },
      grid: [
        '########################################',
        '#G..C..........................x......G#',
        '#.....q.xhhhhhhhhhhhhhhhhhhhhhh........#',
        '#..W.....hL------------------Lh.kkk.kk.#',
        '#.x.X..T.h--M--Z---YY---Z--M--h.k....k.#',
        '#........h-?-------YY---------h.k.U..k.#',
        '#.....W..h----------------E---h.k....kq#',
        '#.q....X.----------------------.k...Ek.#',
        '#...L....h----------u---------h.kH...k.#',
        '#T.......h---E----------------h.kk.kkk.#',
        '#..W.....h--M--Z--------Z--M--h...X..N.#',
        '#......q.hL------------------Lh..L..x..#',
        '#G.......hhhhhhhhh----hhhhhhhhh.......G#',
        '#..................--..................#',
        '#wwwwnnwwwwwwwwwwwwnnwwwwwwwwwwwwnnwwww#',
        '#wwwwnnwwwwwwwwwwwwnnwwwwwwwwwwwwnnwwww#',
        '#wwwwnnwwwwwwwwwwwwnnwwwwwwwwwwwwnnwwww#',
        '#G....T..www.......--.................G#',
        '#.E.....K....Z.....--.....Z....K.......#',
        '#...C..........L...RR...L..........C...#',
        '#.........X......o.--.o......BB..x.....#',
        '#.......N..........RR........BB.....q..#',
        '#....-----------X------X-----------....#',
        '#.....U....x.......--..................#',
        '#..q........L..W...--......L.X..N...?..#',
        '#....X...........F.--...W.........T....#',
        '#.........C........P-..H..........X....#',
        '#.....q.....q......--.x....q..C......E.#',
        '#G........G...........................G#',
        '########################################',
      ],
    },
    {
      // Original map: a dead city at midnight in endless rain. A hospital, a police station, burnt apartments,
      // a military base, sewers, and the lab under the street where it started.
      id: 'ravenmoor', name: 'Ravenmoor', stars: 3, unlock: 0, hpMul: 1.2,
      desc: 'The city fell in one night. Fog, endless rain, a hospital full of the dead, and the lab under the street where it all began.',
      theme: { style: 'city', wall: 'city', floor: 'asphalt', fog: 0x161a21, fogNear: 3, fogFar: 32, sky: 0x55617e, ambient: 0.62, lamp: 0xffa050, props: 'asylum', tubes: true },
      // h hospital  j police station  k burnt apartments  g concrete (lab, sewer)  , indoors  = road  - sidewalk
      // c car (pairs)  v ambulance / police car (pairs)  b sandbags / barrier  f barbed wire fence / cell bars  x barrels, crates, lockers
      // L lamp (street, red alarm in alleys, tubes indoors)  T dead tree  D crashed helicopter  p specimen tank  w sewer water  n grate
      // y bed  t surgical table  o morgue drawers  u drain  e electroshock chair  r wheelchair  z strip curtain  d desk
      grid: [
        '############################################',
        '#G..................G==-..................G#',
        '#.hhhhhhhhhhhhhh...Lb==b....jjjjjjjjjjjjjj.#',
        '#.hy,,yh,,,h,,eh....-==-...Tj,,,,,,xxf,y,j.#',
        '#.h,L,,h,d,h,t,h.v..-==-x...j,d,d,,,,f,,,j.#',
        '#.h,,,,,,,,,,,,,.v..-==-....,,,,,,,,,ffffj.#',
        '#.hy,,yh,,,hu,,hx...L==-.v..j,,L,,,,,f,,,j.#',
        '#.hhhzhh,L,hhzhh....-==-.v..j,d,d,,?,,,,,j.#',
        '#.ho,,,hr,,hy,yh..cc-==-....j,,,,,,,,f,F,j.#',
        '#.,,,t,,,,,,,,,h....-==L....jjjjj,,jjjjjjj.#',
        '#.ho,,Hh,,,h,r,hT...-==-..cc...............#',
        '#.hhhhhh,,,hhhhh....-==-..................G#',
        '#----L----------L----==----L--T-------bb---#',
        '#====cc=============-==-====cc==========b==#',
        '#============cc=====-==-=========cc========#',
        '#--------L---T-------==-----------L---bb---#',
        '#G..................-P=-.kkkk.....b..b.....#',
        '#.kk,kkkkk.kkkkkkk.T-==-.,,,k.fffff..ffffff#',
        '#.kx,,,Fxk.kx,,,,k..-==-.k,,k.f............#',
        '#.k,,,,,,k.,,,,,,k..-=b-.kkkk.f.........xx.#',
        '#Lkkk,kkkkLk,,,,,k...b........f.bb......x..#',
        '#.k,,,,,,,.k,,,,xkgggg,,ggggggf..........L.#',
        '#.k,,H,,,k.kkk,kkkgx,,,,,,,,Ggf............#',
        '#.kkkkkkkk........g,u,,L,,u,,gf......D.....#',
        '#.........Gcc.T...g,,,,,,,,,,g.............#',
        '#.ggggggg,gggggggggggggzggggggf............#',
        '#.,G,,,,L,,,,H,,,,g,,p,,,,,,,gf..H.....b...#',
        '#.gwwwnwwwwnwwwnw,,p,,,Lu,,,pgf.L..........#',
        '#.g,,,,,,,,,,,L,,,g,,,t,,t,,,gf........F...#',
        '#ggggggggggggggggggp,,,e,,?,pgf..x.........#',
        '#gggggggggggggggggggggggggggggfG..........G#',
        '############################################',
      ],
    },
    {
      // Original map: a northern city emptied in one night. Tall apartment blocks over narrow streets, a hospital, a school,
      // the harbour warehouses, and under the street a metro line, the sewers and the hospital morgue. Stairs and ladders (^)
      // take you between floors and underground, locked doors (O) open for points, cracked walls (Q) hide rooms.
      id: 'nattmark', name: 'Nattmark', stars: 3, unlock: 0, hpMul: 1.2,
      desc: 'A northern city emptied in a single night. Dark stairwells, a hospital, a metro line under the streets, and something standing at the end of every corridor.',
      theme: { style: 'nordic', wall: 'city', floor: 'asphalt', fog: 0x08090c, fogNear: 2, fogFar: 26, sky: 0x39404e, ambient: 0.4, lamp: 0xffa050, props: 'asylum', nearSpawns: true },
      // k apartment blocks  h hospital  j school  g concrete (warehouse, garage, containers, metro, sewer)  , indoors  = street  - pavement  . cobbles, yards
      // ^ stairs and ladders (pairs in links)  O locked door  Q cracked wall  a sofa  i TV / cabinet  s wardrobe / shelves  d table / desks  y bed
      // t workbench / surgery table  o ticket machine / morgue drawers  p pillar / phone box  x clutter  e swing  r pram / wheelchair  z curtain
      // c car  v tram / bus / metro train  b barrier / turnstiles  f railing / fence  w sewer water  n grate
      grid: [
        '############################################################',
        '#kkkkkkkkkkG.kkkkkkkkkkkkkkk-G=-hhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#k,,i,k,y,k..ky,,Q,Fka,ik,Gk-==-hy,y,y,hy,y,y,hy,,,yhF,y,eh#',
        '#kaL,,,,,,k.xk,,skH,kdL,k,yk-c=-h,z,L,,h,z,,,,h,,L,,h,,,,,h#',
        '#k,H,,k,,sk..kk,kkkkkk,kk,kk-c=-h,,,,,,h,,,,,rh,,,,Gh,,,,Gh#',
        '#kkk,kkkkkk..k^,,,,,L,,,,,^k-==-hhh,hhhhhh,hhhhhh,hhhhh,hhh#',
        '#k^,,,L,,,,.Lkkkkkkkkkkkkkkk-L=-,,,,,,L,,,,,,,,,,,L,,,,,,,h#',
        '#kkkkkk,kkk..k...........x^k-==-hhhh,,hhhhh,hhhh,hhhhhOhhhh#',
        '#ks,Fks,,,k..k...T..L......k-=v-h,,,,,,,,h,,,,h,,,,h,,,L,,h#',
        '#k,d,k,,,ak..,......e......k-=v-h,d,L,x,,h,,t,h,,,,h,z,,,,h#',
        '#k,,,,,L,,k..,.........T...k-=v-h,,,,,x,,h,L,,h,,y,h,,,t,xh#',
        '#k,,,k,,i,k..kG.x..........k-=v-h,?,,,,,,hH,,,hr,,,hF,,,,^h#',
        '#kk,kkkkkkk..kkkkkkk..kkkkkk-==-hhhh,,hhhhhhhhhhhhhhhhhhhhh#',
        '#------------------------r---==----------------------------#',
        '#Gb=========L====cc===P=================L===========cc=====#',
        '#====vvvv===============L===================cc========L===G#',
        '#----------------------------==---------r------------------#',
        '#jjjjjjOjjjjjj..............-==-.fff.ggggOgggggfffff..fffff#',
        '#j,,,Hj,j,,,Gj..p...fff.....-==-.f^f.g,,,,,,,,g..........x^#',
        '#jd,d,j,,,,,,j......f^f.L...-==-....Lg,,,,,,x,g..ggg.......#',
        '#j,,,,,Lj,dLdj....T......?..-=L-.....g,s,,s,,,,.....L......#',
        '#j,d,,j,j,,,,jL..x........x.-==-.cc..g,s,,s,,,g.......ggg..#',
        '#jjjjjj,jjjjjj.kkk,kk.kk,kkk-=c-.....g,s,Ls,,,g.x.........G#',
        '#j,,,,j,j,d,,j.ks,,,k.k,,,,k-=c-.....g,s,,s,,xgggggg,,ggggg#',
        '#jd,d,j,j,,,,,.k,dL,k.k,,,,k-L=-.....g,s,,s,,,gg,,,,,,,,ccg#',
        '#j,L,,,,j,d,,j.k,,,ak.kH,,xk-==-...c.g,s,,s,,,gg,,p,L,,p,,g#',
        '#jd,d,jL,,,,dj.kkkkkk.kkkkkk-c=-...c.g,,,,,,L,gg,,,,cc,,,,g#',
        '#j,,,,j,j,,F,j...........T..-c=-.....g,,t,,,x,gg,,p,,,,p,,g#',
        '#jGt,,j,j,,,sj..T.......L...-==-....xgF,,,,,,Gggcc,,,,,,HGg#',
        '#jjjjjjjjjjjjjG....b^b......-=G-.G...gggggggggggggggggggggg#',
        '#kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk#',
        '#gggggggggggggggggggggggggggggggggggggggggggggggggggggggggg#',
        '#gggggggg^ggggggggggggg,,o,o,o,o,,G,ggggggggggggg^ggggggggg#',
        '#g,,o,,,,,,,,,o,,,gggggx,,,,,,L,,,,,^ggggg,,o,,,,,,,,,o,,,g#',
        '#g,,,,L,,,,,,L,H,,ggggg^,,,,t,,,t,,,gggggg,,,,L,,,,,,L,H,,g#',
        '#g,,,,,,,,,,,,,,,,gg^g^gggggggggggggggg^gg,,,,,,,,,,,,,,,,g#',
        '#g,bbbbb,,,,bbbbb,gg,,,,,L,,,,,,,,,,,,,,gg,bbbbb,,,,bbbbb,g#',
        '#g,,,,,,,,,,,,,,,,ggwwwwnwwwwwnwwwwwnwwwgg,,,,,,,,,,,,,,,,g#',
        '#gggg,gggggggg,gggggG,,,,,,,,,,,,,L,,,G,ggggg,gggggggg,gggg#',
        '#g,,,,,x,,,x,,,,,,ggggggggg,ggggg,gggggggg,,,,,x,,,,x,,,,,g#',
        '#g,,,,,,,,,,,,,,,,gg,,,,,x,,,,,,,,g,,H,,gg,,,,,,,,,,,,,,,,g#',
        '#g,,p,,,,p,,,,p,,,gg,G,,,,L,,,,,,,Q,,LF,gg,,p,,,,p,,,,p,,,g#',
        '#g,,,,L,,,,,L,,,?,gg,,,,,,,,,,,x,,g,,,,xgg,,,,L,,,,,L,,,,,g#',
        '#g,,,,,,,,,,,,,,,,ggggggggggggOggggggggggg,,,,,,,,,,,,,,,,g#',
        '#,,,,,,,,,,,,,,,,,,,,,L,,,,,,,,,,,,,,L,,,,,,,,,,,,,,,,,,,,,#',
        '#G,,,,,,,,,,,,,,,,,,,,,,,,vvvv,,,,,,,,,,,,,,,,,,,,,,,,,,,,G#',
        '#,,vvvvvvvvvv,,,,,,,,,,,,,,,,,,,,,,G,,,,,,,,,,,,,,,,,,,,,,,#',
        '#gggggggggggggggggggggggggggggggggggggggggggggggggggggggggg#',
        '############################################################',
      ],
      // stairs and ladders: [col, row, col, row, 'u' if the first end climbs up / 'd' if it goes down]
      links: [[2, 6, 14, 5, 'u'], [26, 7, 26, 5, 'u'], [21, 19, 9, 32, 'd'], [34, 18, 49, 32, 'd'], [57, 11, 36, 33, 'd'], [20, 29, 20, 35, 'd'], [58, 18, 39, 35, 'd'], [23, 34, 22, 35, 'd']],
      doors: [[54, 7, 1000, 'Surgery wing'], [7, 17, 750, 'School'], [41, 17, 750, 'Warehouse'], [30, 43, 1250, 'Tunnel door']], // [col, row, points, name]
      secrets: [[17, 2], [34, 41]],  // cracked walls: shoot or hit them until they give
      stash: [[19, 2], [38, 41]],    // the weapons left in the hidden rooms are better than the rest
      // what each part of the city is (first match wins): picks walls, floors, furniture, lights and how tall the blocks are
      zones: [
        ['hidden', 18, 2, 19, 3], ['hidden', 35, 40, 39, 42],
        ['apt', 1, 1, 10, 12], ['upper', 13, 1, 27, 6], ['court', 13, 7, 27, 12], ['lane', 11, 1, 12, 12],
        ['hosp', 32, 1, 58, 12], ['school', 1, 17, 13, 29], ['house', 15, 22, 20, 26], ['burnt', 22, 22, 27, 26],
        ['plaza', 14, 17, 27, 21], ['backyard', 14, 27, 27, 29], ['ware', 37, 17, 46, 29], ['yard', 47, 17, 58, 22], ['garage', 47, 23, 58, 29], ['lot', 32, 17, 36, 29],
        ['sep', 1, 30, 58, 30], ['station', 1, 31, 18, 43], ['station', 41, 31, 58, 43], ['track', 1, 44, 58, 47],
        ['morgue', 19, 31, 40, 34], ['sewer', 19, 35, 40, 38], ['maint', 19, 39, 40, 43],
      ],
      names: { station: ['CENTRALEN', 'VARVET'] },
      corridors: [[33, 6, 57, 6], [15, 5, 25, 5], [7, 18, 7, 28], [1, 44, 58, 44], [11, 1, 11, 12], [20, 36, 39, 36], [2, 40, 17, 40], [42, 40, 57, 40]], // long straight halls where something waits at the far end
    },
    {
      // Original map: a small German town on Christmas Eve, emptied before midnight mass. The Christmas market in the
      // square, the church of St. Nikolaus and its graveyard, a department store with a giant tree under a broken glass
      // roof, little houses with their trees still lit, and the same metro, sewers and morgue under the snow as Nattmark.
      id: 'kaltenberg', name: 'Kaltenberg', stars: 3, unlock: 0, hpMul: 1.2,
      desc: 'Christmas Eve. The whole town went to midnight mass and never came home. Snow on the market stalls, a tree nobody switched off, and someone in every lit window.',
      theme: { style: 'nordic', yule: true, wall: 'city', floor: 'asphalt', fog: 0x131720, fogNear: 2, fogFar: 23, sky: 0x4a5468, ambient: 0.42, lamp: 0xffb060, props: 'asylum', nearSpawns: true },
      // k blocks, houses and the church  h hospital  j school  g concrete (department store, metro, sewer)  , indoors  = street  - pavement  . snow
      // m market stall  X giant Christmas tree  C Christmas tree in a living room  N snowman  u gravestone  l pew  t altar
      // ^ stairs, hatches and ladders (pairs in links)  O locked door  Q cracked wall  a sofa  i TV  s shelves / organ  x clutter, benches, candles
      grid: [
        '############################################################',
        '#kkkkkkkkkkG.f^f.mm.G.mm.mm.-G=-hhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#k,,i,k,y,k.................-==-hy,y,y,hy,y,y,hy,,,yhF,y,eh#',
        '#kaL,,,,,,k.x.L.m.......m.L.-c=-h,z,L,,h,z,,,,h,,L,,h,,,,,h#',
        '#k,H,,k,,sk.....m..x.x..m...-c=-h,,,,,,h,,,,,rh,,,,Gh,,,,Gh#',
        '#kkk,kkkkkk...m...........m.-==-hhh,hhhhhh,hhhhhh,hhhhh,hhh#',
        '#k,,,,L,,,,.L.m..x..X..x..m.-L=-,,,,,,L,,,,,,,,,,,L,,,,,,,h#',
        '#kkkkkk,kkk...m...........m.-==-hhhh,,hhhhh,hhhh,hhhhhOhhhh#',
        '#ks,Fks,,,k.....m.......m...-=v-h,,,,,,,,h,,,,h,,,,h,,,L,,h#',
        '#k,d,k,,,ak...L.m...?...m.L.-=v-h,d,L,x,,h,,t,h,,,,h,z,,,,h#',
        '#k,,,,,L,,k........H........-=v-h,,,,,x,,h,L,,h,,y,h,,,t,xh#',
        '#k,,,k,,i,k...mm.mm.N.mm.mm.-=v-h,?,,,,,,hH,,,hr,,,hF,,,,^h#',
        '#kk,kkkkkkk....G.........G..-==-hhhh,,hhhhhhhhhhhhhhhhhhhhh#',
        '#------------------------r---==----------------------------#',
        '#Gb=========L====cc===P=================L===========cc=====#',
        '#====vvvv===============L===================cc========L===G#',
        '#----------------------------==---------r------------------#',
        '#jjjjjjOjjjjjjkkkkkk,,kkkkkk-==-.fff.ggggOgggggfffff..fffff#',
        '#j,,,Hj,j,,,Gjk,L,,,,,,,,L,k-==-.f^f.g,s,,,,s,g.kkkkk.kkkkk#',
        '#jd,d,j,,,,,,jk,lll,,,,lll,k-==-....Lg,,,L,,,,g.kC,ak.ka,Ck#',
        '#j,,,,,Lj,dLdjk,lll,,,,lll,k-=L-.....gs,,,,,,sg.k,,ik.ki,,k#',
        '#j,d,,j,j,,,,jk,lll,,,,lll,k-==-.cc..g,,....,,g.kx,,k.k,,xk#',
        '#jjjjjj,jjjjjjk,lll,,,,lll,k-=c-.....g,,.X..,,g.kk,kk.kk,kk#',
        '#j,,,,j,j,d,,jk,x,,,,,,H,x,k-=c-.....g,,....,,g...........N#',
        '#jd,d,j,j,,,,,,,s,,,tt,,C,^k-L=-.....gs,,,,,,sg.kk,kk.kk,kk#',
        '#j,L,,,,j,d,,jkkkkkk,,kkkkkk-==-...c.g,x,,ggQgg.ka,Ck.kC,ak#',
        '#jd,d,jL,,,,dj.u.u.u..u.u.u.-c=-...c.g,,,Lg,,Lg.ki,,k.k,,ik#',
        '#j,,,,j,j,,F,jT.u.u....u.u.T-c=-.....g,s,,g,F,g.kx,,k.k,,xk#',
        '#jGt,,j,j,,,sj.u.u.G..G.u.u.-==-....xgG,,Hgx,,g.kkkkk.kkkkk#',
        '#jjjjjjjjjjjjjT..u..^..u..LT-=G-.G...ggggggggggN.H...G..x.^#',
        '#kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk#',
        '#gggggggggggggggggggggggggggggggggggggggggggggggggggggggggg#',
        '#gggggggg^ggggggggggggg,,o,o,o,o,,G,ggggggggggggg^ggggggggg#',
        '#g,,o,,,,,,,,,o,,,gggggx,,,,,,L,,,,,^ggggg,,o,,,,,,,,,o,,,g#',
        '#g,,,,L,,,,,,L,H,,ggggg^,,,,t,,,t,,,gggggg,,,,L,,,,,,L,H,,g#',
        '#g,,,,,,,,,,,,,,,,gg^g^gggggggggggggggg^gg,,,,,,,,,,,,,,,,g#',
        '#g,bbbbb,,,,bbbbb,gg,,,,,L,,,,,,,,,,,,,,gg,bbbbb,,,,bbbbb,g#',
        '#g,,,,,,,,,,,,,,,,ggwwwwnwwwwwnwwwwwnwwwgg,,,,,,,,,,,,,,,,g#',
        '#gggg,gggggggg,gggggG,,,,,,,,,,,,,L,,,G,ggggg,gggggggg,gggg#',
        '#g,,,,,x,,,x,,,,,,ggggggggg,ggggg,gggggggg,,,,,x,,,,x,,,,,g#',
        '#g,,,,,,,,,,,,,,,,gg^,,,,x,,,,,,,,g,,H,,gg,,,,,,,,,,,,,,,,g#',
        '#g,,p,,,,p,,,,p,,,gg,G,,,,L,,,,,,,Q,,LF,gg,,p,,,,p,,,,p,,,g#',
        '#g,,,,L,,,,,L,,,?,gg,,,,,,,,,,,x,,g,,,,xgg,,,,L,,,,,L,,,,,g#',
        '#g,,,,,,,,,,,,,,,,ggggggggggggOggggggggggg,,,,,,,,,,,,,,,,g#',
        '#,,,,,,,,,,,,,,,,,,,,,L,,,,,,,,,,,,,,L,,,,,,,,,,,,,,,,,,,,,#',
        '#G,,,,,,,,,,,,,,,,,,,,,,,,vvvv,,,,,,,,,,,,,,,,,,,,,,,,,,,,G#',
        '#,,vvvvvvvvvv,,,,,,,,,,,,,,,,,,,,,,G,,,,,,,,,,,,,,,,,,,,,,,#',
        '#gggggggggggggggggggggggggggggggggggggggggggggggggggggggggg#',
        '############################################################',
      ],
      // stairs and ladders: [col, row, col, row, 'u' if the first end climbs up / 'd' if it goes down]
      links: [[14, 1, 9, 32, 'd'], [34, 18, 49, 32, 'd'], [57, 11, 36, 33, 'd'], [20, 29, 20, 35, 'd'], [58, 29, 39, 35, 'd'], [23, 34, 22, 35, 'd'], [26, 24, 20, 40, 'd']],
      doors: [[54, 7, 1000, 'Surgery wing'], [7, 17, 750, 'School'], [41, 17, 750, 'Department store'], [30, 43, 1250, 'Crypt door']],
      secrets: [[34, 41], [44, 25]],
      stash: [[38, 41], [44, 27]],
      zones: [
        ['hidden', 35, 40, 39, 42], ['hidden', 43, 26, 45, 28],
        ['apt', 1, 1, 10, 12], ['lane', 11, 1, 12, 12], ['market', 13, 1, 27, 12], ['hosp', 32, 1, 58, 12],
        ['school', 1, 17, 13, 29], ['church', 14, 17, 27, 25], ['graveyard', 14, 26, 27, 29], ['lot', 32, 17, 36, 29], ['mall', 37, 17, 46, 29], ['house', 47, 17, 58, 29],
        ['sep', 1, 30, 58, 30], ['station', 1, 31, 18, 43], ['station', 41, 31, 58, 43], ['track', 1, 44, 58, 47],
        ['morgue', 19, 31, 40, 34], ['sewer', 19, 35, 40, 38], ['crypt', 19, 39, 33, 43], ['maint', 19, 39, 40, 43],
      ],
      names: { station: ['MARKTPLATZ', 'BRENNERPLATZ'] },
      corridors: [[33, 6, 57, 6], [7, 18, 7, 28], [1, 44, 58, 44], [11, 1, 11, 12], [20, 36, 39, 36], [2, 40, 17, 40], [42, 40, 57, 40], [20, 18, 20, 24], [53, 18, 53, 29], [47, 18, 47, 28], [47, 23, 58, 23]],
      // pitched, snow-covered roofs: [col, row, col, row, rise in m]
      roofs: [[48, 18, 52, 22, 3.4], [54, 18, 58, 22, 3.4], [48, 24, 52, 28, 3.4], [54, 24, 58, 28, 3.4], [14, 17, 27, 25, 7]],
      // props that block (this map's own): [height that stops bullets, radius from the tile centre (null: the whole tile)]
      low: { m: [2.4, null], X: [4, 1.5], u: [1.1, 0.5], l: [0.95, null], N: [1.7, 0.55], C: [1.9, 0.7] },
    },
    {
      // Original map: a deep-sea research station on the floor of a trench, flooding, and something outside it awake.
      id: 'hadal', name: 'Hadal Station', stars: 3, unlock: 0, hpMul: 1.25,
      desc: 'Eleven kilometres down. The crew pulled something up from the trench and kept it in the tanks. Now the station is flooding, the crew are walking again, and something enormous is watching through the glass.',
      theme: { style: 'indoor', wall: 'hadal', floor: 'hadal', fog: 0x03171c, fogNear: 2.5, fogFar: 17, sky: 0x4a9aa8, ambient: 1.2, lamp: 0x9ae8ff, props: 'hadal', tubes: true },
      // h observation glass (the sea outside)  A specimen tank  X dissection table  B crew bunk  Y mess table  M pump
      // K growth coming up through the deck  U body hanging in the cables  N drowned body on the deck  V moon pool  R red emergency light
      grid: [
        '###############hhhhhh###########',
        '#A..A..A..A..#G.......#B.B..B.G#',
        '#............#...R....#........#',
        '#.L..X..X..L...N....N.#..L..N.H#',
        '#............#..........B.B..B.#',
        '#A..A..U..F.A#..U..U..#........#',
        '#####.#####.#####..#######.#####',
        '#..L.....R.....P......R....L...#',
        '#G............................G#',
        '####.########......########.####',
        '#M.M.L.M.#..L......L..#..L...G.#',
        '#........#.U...VV...U.#Y.Y..Y.H#',
        '#K.....KG#.....VV..............#',
        '#...........?.......N.#Y.Y..Y..#',
        '#M..F..M.#..L.....L...#..U....?#',
        '#...K....#####..###########.####',
        '#..M..K..#...N....L...#X...X..G#',
        '#.L......#.K.....N..K.#........#',
        '#G.....M.#....N.K.......L.U..X.#',
        '#K..H.......R......R..#X..H....#',
        '#........#..N..U..N...#....G...#',
        '#############hhhhhh#############',
      ],
      // props that block: [height that stops bullets, radius from the tile centre (null: the whole tile)]
      low: { A: [2.5, 0.66], X: [0.98, 0.9], B: [1.9, null], Y: [0.8, 0.95], M: [2.0, 0.85], K: [1.8, 0.55], U: [2.0, 0.3], V: [0, null] },
    },
    {
      // Original map: a stern-wheel paddle steamer under way down a drowned bayou at night. The boat stands still and the swamp goes by.
      id: 'bayou', name: 'The Mourning Belle', stars: 2, unlock: 0, hpMul: 1.1,
      desc: 'A paddle steamer still under way down a black bayou, with nobody at the wheel. The swamp slides past on both sides, and the dead come up out of the river and over the rails. Buy your way aft along the guards and into the grand saloon, where the player piano is still playing.',
      theme: { style: 'river', wall: 'wood', floor: 'wood', fog: 0x0a1411, fogNear: 6, fogFar: 72, sky: 0x4a6a5a, ambient: 0.7, lamp: 0xffb060, nearSpawns: true },
      // the bow points east. h cabin walls (staterooms along the guards, the grand saloon between them)  j the boilers  O a paid door
      // , under the boiler deck  . the open bow  M engine  X cordwood  C coffins  E barrels  N the bar  U the player piano  Y card table
      // V the ship's bell  A the derrick and its landing stage  K the capstan  (the river, the swamp and everything in it: js/bayou.js)
      grid: [
        '#########################################',
        '#,MMMMG,,,,G,,C,,G,,,,,G,E,X,,G,,.G..####',
        '#,,,H,,,,,,,,,,,,,,,,,,,,,,O,,,,,..CCG###',
        '#,,,,,,hhhhhhhhhhhhhhhhhhhhh,XX,,......##',
        '#,,,,,,hNNN,,,,,,,,,,,,,,,Uh,jjj,...V..##',
        '#,,,,,,h,,,Y,,,,,Y,,,,,Y,,,h,jjj,.......#',
        '#,,?,,,,,,,,,F,,,?,,,,,,,,,O,jjjH.P..A.K#',
        '#,,,,,,h,,,,,,,Y,,,,,Y,,,,,h,jjj,.......#',
        '#,,,,,,h,,,,,,,,,,,,,,,,,,,h,jjj,...?..##',
        '#,,,,,,hhhhhhhhhhhhhhhhhhhhh,XX,,......##',
        '#,,,,,,,,,,,,,,,,,,,,,,,,,,O,,,,,..CCG###',
        '#,MMMMG,,E,G,,,,,G,,C,,G,,,X,,G,,.G..####',
        '#########################################',
      ],
      doors: [[27, 2, 750, 'Port Guard'], [27, 10, 750, 'Starboard Guard'], [27, 6, 1000, 'Grand Saloon']],
      perkSpots: [[32, 4], [32, 8], [6, 5], [6, 7], [14, 4], [20, 4], [12, 8], [18, 8], [24, 8]], // two by the boilers, two in the engine room, the rest along the saloon walls
      // props that block: [height that stops bullets, radius from the tile centre (null: the whole tile)]
      low: { M: [1.5, null], X: [1.3, null], C: [0.9, null], E: [1.0, 0.55], Y: [0.8, 0.75], U: [1.3, null], N: [1.15, null], V: [1.6, 0.4], A: [1.0, 0.45], K: [0.9, 0.5] },
    },
    {
      // Original map: a city of neon in 1947, the night it did not wake up. Seven districts on one grid: the rooms under the streets
      // and the hotel's upper floors lie further down the same grid, and the stairs lead there.
      id: 'vesper', name: 'Saint Vesper', stars: 3, unlock: 0, hpMul: 1.1,
      desc: 'One man bent every neon sign in Saint Vesper. In 1947 the power station burned down at midnight, and the signs stayed on. A whole city to buy your way through: the picture house, Scarlet Row, the canal, a grand hotel and what runs beneath it. Seven signs are dark. Somebody should light them.',
      theme: { style: 'vesper', wall: 'plaster', floor: 'concrete', fog: 0x1a1230, fogNear: 14, fogFar: 170, sky: 0x8a7ad0, ambient: 1.15, lamp: 0xffc890, nearSpawns: true },
      // . wet pavement  = road  - cobbles  , indoors  # buildings  ^ stairs  O a paid door  Q a wall that is only paper  w the canal
      // A the Lamplighter  I the elevated railway  K kiosk  Z phone box  L street lamp  v motor car  z theatre seats  C column  N bar
      // M the last train  R the bell jar  (which tile belongs to which district, and all of the building: js/vesperbuild.js)
      grid: [
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hh,,d,,,WWh,G,,C,,,,,,,,,,,hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hh,,,,,,,,,,,,,,,zzzz,zzz,,hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#h^,,,,,,,,,,,,,,,zzzz,zzz,,hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hh,,,,,,,,h,,,,,,zzzz,zzz,,hhhhhhhhhhhhhhhhhhhhhhhhG----E-----------------hh#',
        '#hh,G,,,,,HhF,,,,,,,,,,,,,,,hhhhhhhhhhhhhhhhhhhhhhhh-----------G---------?-hh#',
        '#hh,,,X,,,,h,,,,,,,,,?,,,,,,hG,,,,G,,Fbhhhhhhhhhhhhh-----------------------hh#',
        '#hhX,,,,,,Xh,,,,,,zzzz,zzz,,,,,,,,,,N,,hhhhhhhhhhhhh---hhhhhhhhhhhhhhhhh---hh#',
        '#hh,,,,,,,,h,U,,,,zzzz,zzz,,,,,C,,,,N,,hhhhhhhhhhhhhr--hG,,,,,,,,U,,,,Gh---hh#',
        '#hh,,,,,G,,,,,,,,,zzzz,zzz,,h,,,,,,,,,,hhhhhhhhhhhhh---h,,,C,,,,,,,,C,,h---hh#',
        '#hhdWW,,,,,h,,,,C,,,,,,,,,,Ghb,,,,,C,,,hhhhhhhhhhhhh---h,N,,,,,,,,,,,,,h--Ghh#',
        '#hhhhhh,hhhhhhhhhhhhhhhhhhhhhhhhhOhhhhhhhhhhhhhhhhhh--Zh,N,,,,,,,,,,,,,,---hh#',
        '#hhh......L..X....hhhhhhhh--L---------L--hhhhhhhhhhh---h,N,,,d,,,,,d,,,h---hh#',
        '#hhh..X.......G...hH,,,Fhhr-------------Zhhhhhhhhhhh---h,N,,,,,,,,,,,,,h---hh#',
        '#hhh.G...........Lhtt,t,hh-b-----A-------..G.IX..L.O---h,N,,,,,,d,,,,,,hE--hh#',
        '#hhhhhhhhhhhhhhkOkh,,,,,hhG----=====---b-..L.....I.h---h,,,,,d,,,,,d,,,h---hh#',
        '#hhhhhhhhhhhhhh...hhh,hhhh-K---=====----GhhhhhhhhhhhE--h,,,,,,,,,,,,,,,h---hh#',
        '#hG,,,,,,,,,Gh-G---------------====H--------G---?--h---hF,,,,,,,G,,,,,Hh--rhh#',
        '#h,,,,,,b,C,,h----L-r-----L---r=====r---L--r-I---I-h--GhhhhhhhhOhhhhhhhh---hh#',
        '#^,,,,,,,,,,,h===vv===vv=====v========vv==========Gh-----------------------hh#',
        '#h,,,C,,,,,,,O===============v=====================O--------------------G--hh#',
        '#h,,,,,,,,,,,O==============P=================vv===O-----------------------hh#',
        '#h,,,C,,,,,,,h===========vv================vv======h---hhhhhhhhhhhhh,hhh---hh#',
        '#hG,,,,,,b,,,h-G--L---b--------r-----K----b--I---I-h---hhW,,,,h,,hH,,,Wh--Ehh#',
        '#h,,,,,,d,C,,h--Z-------G----L-------L--------L---rh--rhh,,d,,Q,,h,,,,,h---hh#',
        '#h,NNNN,,,,,,hhhhhhhh,hhhhhhhhhhG===-hhhhOhhhhhhhhhh---hh,,,,,h,,h,,,,G,---hh#',
        '#h,,,,,,,,,UFhhhhh,,,,,,,,Hhhhhh-===-hhhh,hhhhhhhhhh---hhG,,,Fh,Fhy,,,,h---hh#',
        '#hH,,,,,,,,,,hhhhhNNN,,,,d,hhhhhL===-hhhh^hhhhhhhhhh---hhhh,hhhhhhhhhhhh---hh#',
        '#hhhhhhhOhhhhhhhhh,,,,,d,,,hhhhhkOOkkhhhhhhhhhhhhhhh-----------------------hh#',
        '#hhhhhh...hhhhhhhh,,,,,,,d,hhhhh-===-hhhhhhhhhhhhhhhG-----------G---------Ghh#',
        '#hhhhhh.G.hhhhhhhhss,,,,,,Fhhhhh-===Lhhhhhhhhhhhhhhh-----------------------hh#',
        '#hhhhhh...hhhhhhhhhhhhhhOhhhhhhh-==G-hhhhhhhhhhhhhhhhOhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhh.r........L......G.X...L..b.........G..X.I...I.....Ghhhhhhhhhhhhhhhhhhhhh#',
        '#hh^.G..........X..b..................r..L..........L...hhhhhhhhhhhhhhhhhhhhhh',
        '#hhhwwwwww--wwwwwwwwwwwwwwwwwwwww---wwwwwwwwwwwwwwwwwwwwhhhhhhhhhhhhhhhhhhhhhh',
        '#hhhwwwwww--wwwwwwwwwwwwwwwwwwwww---wwwwwwwwwwwwwwwwwwwwhhjjjjjjjjjjjjjjjjjjjh',
        '#hhhwwwwww--wwwwwwwwwwwwwwwwwwwww---wwwwwwwwwwwwwwwwwwwwhhj,,G,WjW,,G,jW,G,,jh',
        '#hhhwwwwwwOOwwwwwwwwwwwwwwwwwwwwwOOOwwwwwwwwwwwwwwwwwwwwhhjy,,,,j,,,,yj,,,,yjh',
        '#hhh..X...............r...G.............L...G......X?..Ghhj,,,,,,,,,,,j,,,,,jh',
        '#hhh.G........L.....X.........L....X.........I...I....L.hhjH,,,,j,,,,,j,d,,,jh',
        '#hhhhhhhhhhh,hhhhhhhhhhhhhhhOhhhhhhhhhhhhOhhhhhhhhhhhhhhhhjjj,jjjjj,jjjjj,jjjh',
        '#hhhhhG,,,,,,,,,,Hhhhhhh,,,,,,,,,,,,,,,,,,,XXhhhhhhhhhhhhh^,,,,,,,,,,,,,,,,Gjh',
        '#hhhhh,,,,,,,,,,,,hhhhhhE,,,,,,,,X,,,,,,,,,,,hhhhhhhhhhhhhjG,,,,,,,,,,,,,,,,^h',
        '#hhhhh,,YY,,,YY,,Ghhhhhh,,,NNNNN,,,,,,,,,,,,,hhhhhhhhhhhhhjjj,jjjjj,jjjjjOjjjh',
        '#hhhhh,,,,,,,,,,,,,,O,,,,,,,,,,,,,,,,,,,,,,,Ghhhhhhhhhhhhhj,,,,,j,G,,Fj,,,,Hjh',
        '#hhhh^,,,,,,,,,,,,hhhhhhG,,,,,,,,,,NNNNN,,,,,hhhhhhhhhhhhhj,,,,,jy,,,,j,,,,yjh',
        '#hhhhh,,Y,,,,,Y,,,hhhhhh,,,,,,,,,,,,,,,,,,E,,hhhhhhhhhhhhhjy,,,,j,,,,,,,,,,,jh',
        '#hhhhh,,,,,,,,,,F,hhhhhhHXX,,,,,,GE,,,,,,,,,Fhhhhhhhhhhhhhj,,,,,j,,d,,j,,,,,^h',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhj,,G,Wj,,,,WjW,,G,jh',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhjjjjjjjjjjjjjjjjjjjh',
        '#########################################################hhhhhhhhhhhhhhhhhhhhh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk####################',
        '##kkkkkkkkkkkkkkkkkk^kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk#hhhhhhhhhhhhhhhhhhh',
        '##kkWW,,,,X,,Gk,G,,,,,,,,,,b,,,,,K,,,,,b,,,,,b,,,,Fkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##k^,,,,,,,,,,O,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,kkkkkkk#hjG,,,,b,,,b,,,,Gjh',
        '##kk,,,,,,,,W,k,,,C,,,,,C,,,,,C,,,,,C,,,,,C,,,,,C,,kkkkkkk#hj,,,,,,,,,F,,,,,jh',
        '##kkkkkk,kkkkkk,H,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,G,kkkkkkk#h^,,C,,,,,,,,,C,,jh',
        '##kkG,,,,,,,,,,,,,X,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,Gk#hj,,,,,,,,,,d,,,,jh',
        '##kk,,,,,,,,,,,,,,,,,,,,,,,,MMMMMMMMMMMM,,,,,,,,,,,,,,,,,k#hj,,,,,,,,,,,,,,,jh',
        '##kk,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,X,,,,,,,,k#hj,,,,,,,,,,,,,,,jh',
        '##kkkkkk,kkkkkkkkkkkkkkkkkkkkkk,kkkkkkkkkkkkkkkkkkkkk,kkkk#hjjjjjjjjOjjjjjjjjh',
        '##kkH,,,,,,,?,kkkkkkkkkkkkkkkkkOkkkkkkkkkkkkG,,,,,,,,,,,Ek#hjG,,,,,,,,,,,,,Gjh',
        '##kk,,,,,,,,,,kkkkkkkkkkkkkkkkg,gkkkkkkkkkkk,,,,,,,,,,,,,k#hj,,,,,U,,,,,,,,,jh',
        '##kk,,,Y,,,,,,kkkkkkkkkkkkkgggg,ggggkkkkkkkk,,YY,,,YY,,,,k#hj,,,,,,,,,,,,,,,jh',
        '##kk,,,,,,,,,,kkkkkkkkkkkkggg,,,,,gggkkkkkkk,,,,,,,,,,,,Hk#hj,,C,,,,,,,,,C,,jh',
        '##k^,,,,,,,,,,kkkkkkkkkkkggg,,,,,,,gggkkkkkk,,,,,,,,,,,,,^#hj,,,,,,,,,,,,,,,jh',
        '##kk,,,,,,Y,,,kkkkkkkkkkggg,,,,,,,,,gggkkkkk,,,,,,,,,,,,,k#hj,,,,,,,,,,,,,,,jh',
        '##kkG,,,,,,,,,k,,,,,,,,,,gG,,,,,,,,,,ggkkkkk,,Y,,,,Y,,,,,k#hj,d,,,,,,,,,,,,,jh',
        '##kk,,,,,,,X,,O,,,,,G,,,,,,,,,,,,,,,,,gkkkkk,,,,,,,,,,,,Gk#hj,,,,,,,,,,,,,,,jh',
        '##kkWW,,,,,,,Gkkkkkkkkkgg,,,,,,,,,,,,,,,,,,O,,,,,,,,,,,E,k#hj,,,,,,,,,,,,,,,^h',
        '##kkkkkkkkkkkkkkkkkkkkkgg,,,,,,R,,,,,H,,G,,kkkkkkkkkkkkkkk#hjG,,,,,,,,,,,,,,jh',
        '##kkkkkkkkkkkkkkkkkkkkkggF,,,,,,,,,,,,ggkkkkkkkkkkkkkkkkkk#hj,,,,,,,,,,,,,,,jh',
        '##kkkkkkkkkkkkkkkkkkkkkkg,,,,,,,,,,,,,gkkkkkkkkkkkkkkkkkkk#hj,,C,,,,,,,,,C,,jh',
        '##kkkkkkkkkkkkkkkkkkkkkkgg,,,,,,,,,,Gggkkkkkkkkkkkkkkkkkkk#hj,,,,d,,,,,d,,,,jh',
        '##kkkkkkkkkkkkkkkkkkkkkkggg,,,,,,,,,gggkkkkkkkkkkkkkkkkkkk#hj,,,,,,,,,,,,,,Gjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkggg,,,G,,,gggkkkkkkkkkkkkkkkkkkkk#hjF,,,,,?,,,,,,,Hjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkggg,,,,,gggkkkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkgggggggggkkkkkkkkkkkkkkkkkkkkkk#hhhhhhhhhhhhhhhhhhh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk####################',
      ],
      doors: [
        [24, 32, 750, "Automat Back Door"],
        [33, 29, 750, "Lock Street"],
        [34, 29, 750, "Lock Street"],
        [41, 26, 1000, "Meridian St. Station"],
        [33, 12, 1000, "The Halcyon Theatre"],
        [16, 16, 750, "Stagehand Alley"],
        [13, 21, 1250, "The Grand Belvoir"],
        [13, 22, 1250, "The Grand Belvoir"],
        [8, 29, 750, "Service Door"],
        [10, 38, 1000, "Iron Footbridge"],
        [11, 38, 1000, "Iron Footbridge"],
        [33, 38, 1000, "Tollkeeper Bridge"],
        [34, 38, 1000, "Tollkeeper Bridge"],
        [35, 38, 1000, "Tollkeeper Bridge"],
        [28, 41, 1000, "Marrow & Sons Cannery"],
        [20, 45, 750, "Pipe Gallery"],
        [41, 41, 1000, "Loading Door"],
        [51, 21, 1000, "Scarlet Row"],
        [51, 22, 1000, "Scarlet Row"],
        [51, 15, 750, "Moth Alley"],
        [53, 32, 1000, "Fog Gate"],
        [63, 19, 1000, "The Violet Hour"],
        [73, 44, 750, "Room 213"],
        [68, 61, 1000, "Starlight Ballroom"],
        [14, 55, 750, "Props Store"],
        [31, 62, 2000, "The Glass Stair"],
        [14, 69, 1250, "Cable Vault"],
        [43, 70, 1250, "Sluice"],
      ],
      links: [[41, 28, 20, 53, 'd'], [2, 4, 3, 55, 'd'], [1, 20, 58, 42, 'u'], [3, 34, 76, 48, 'u'], [5, 46, 57, 66, 'd'], [76, 43, 60, 57, 'u'], [76, 70, 3, 66, 'd']],
      stash: [[64, 27]],
      perkSpots: [[24, 18], [44, 25], [38, 10], [10, 5], [4, 28], [17, 33], [15, 42], [59, 18], [74, 28], [61, 60], [49, 54], [13, 66]],
      low: { A: [2.6, 0.85], I: [3.2, 0.42], K: [2.2, null], Z: [2.3, 0.6], r: [0.85, 0.4], b: [0.6, 0.6], t: [1.0, null], N: [1.1, null], d: [0.75, 0.55], s: [2, null], z: [0.95, null], C: [3.2, 0.5], W: [2.1, null], X: [1.2, 0.8], Y: [2.0, 0.85], E: [0.95, 0.7], U: [1.2, 0.9], y: [0.7, null], M: [3.0, null], R: [3.0, 1.3] },
    },
  ];

  // ---------- Save file ----------
  const KEY = 'deadHours.save.v2', OLD = 'shutterSpooks.save.v1';
  const fresh = () => ({
    coins: 0, bestWave: 0, best: {}, kills: 0, matches: 0,
    owned: { outfits: ['survivor'], gear: ['none'], back: ['none'], pets: ['none', 'cat'], wskins: [], sprays: [] }, // wskins: weapon skins won from Shop chests; sprays: spray tags (js/market.js)
    equip: { outfit: 'survivor', gear: 'none', back: 'none', pet: 'cat', wskins: {}, spray: 'none' }, /* pet: who comes along (js/pets.js; the cat is free) */ // wskins: { all | melee | <weapon type>: skin id or 'none' }
    charms: {}, charm: 'none', // omamori: how many of each you hold, and the one you carry into the next match (js/market.js)
    upg: { nest: 0, edge: 0, ammo: 0, pulse: 0, start: 0, thirst: 0 },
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
          if (this.data.upg.luck && !this.data.upg.pulse) this.data.upg.pulse = this.data.upg.luck; // Scavenger perk became Shockwave: keep the level you paid for
          delete this.data.upg.luck;
          const u = this.data.upg; // Thick Skin and Quick Hands became Nest Egg and Butcher's Edge (the drinks do health and reloading now): same prices, so keep the levels
          if (u.health) u.nest = Math.max(u.nest || 0, u.health);
          if (u.reload) u.edge = Math.max(u.edge || 0, u.reload);
          delete u.health; delete u.reload;
          // five skins once shared an id with another (only the first could be worn): whoever owns the old id owns both
          const ow = this.data.owned.outfits;
          const og = this.data.owned.gear; // and two headgear: whoever owns the old id owns both
          for (const [a, b] of [['horns', 'demonhorns'], ['bunnyears', 'tallbunny']]) if (og.includes(a) && !og.includes(b)) og.push(b);
          for (const [a, b] of [['skater', 'skaterboy'], ['stag', 'staglord'], ['saint', 'weepingsaint'], ['sleepwalker', 'dreamwalker'], ['dollface', 'dollface2']]) if (ow.includes(a) && !ow.includes(b)) ow.push(b);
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
