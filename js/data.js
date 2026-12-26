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
    low:    { res: 0.6,  shadows: false, shadowSize: 512,  lamps: 2, crowd: 0.7,  dprCap: 1.5, aa: 'fast' },
    medium: { res: 0.8,  shadows: false, shadowSize: 1024, lamps: 3, crowd: 0.85, dprCap: 1.5, aa: 'fast' },
    high:   { res: 1.0,  shadows: true,  shadowSize: 1024, lamps: 4, crowd: 1,    dprCap: 1.5, aa: '4' },
    ultra:  { res: 1.0,  shadows: true,  shadowSize: 2048, lamps: 4, crowd: 1,    dprCap: 2, aa: '8' },
  };
  SS.defaultSettings = () => {
    const q = SS.mobile ? 'low' : 'high';
    return {
      quality: q, res: SS.QUALITY[q].res, shadows: SS.QUALITY[q].shadows, brightness: 1, grain: true, fps: false,
      mouseSens: 1, adsSens: 0.6, touchSens: 1, invertY: false, aimAssist: true, fov: 68,
      gore: 'normal', shake: true, volume: 0.8, ambience: 0.8,
      view: 'third', blur: SS.mobile ? 'off' : 'low', bob: true,
      music: 0.6, soundtrack: 'original', gunSound: 'soft', zombieSounds: true, happenings: true, talk: 'on', slowmo: true,
      fpsCap: 'off', autoRes: true, aa: 'auto', crowdCap: 'auto', lampsMax: 'auto', decals: SS.mobile ? 'low' : 'normal', menuFx: !SS.mobile,
      crosshair: 'classic', crossColor: 'white', crossSize: 1, vmFov: 54, crouch: 'hold', flashlight: true, menuBg: 'snow', fullscreen: true,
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
    { id: 'insomniac', name: 'The Insomniac', price: 320, body: 'm', top: [0x2a2e38, 'tale_hdclock:#aab4c8'], legs: [0x2b3448, 'jeans'], shoes: 0x2a2a2a, skin: 0xdcb49a, hair: [0x2a1e16, 'short'], sleeves: 'long', plainSleeves: 'tale_hdplain' },
    { id: 'tracksuit', name: 'Corner Boy',   price: 480, body: 'm', top: [0x1c2a4a, 'track'],   legs: [0x1c2a4a, 'track'], shoes: 0xe0ddd4, skin: 0xb07850, hair: [0x111111, 'buzz'], sleeves: 'long' },
    { id: 'fisher',   name: 'Harbour Fisherman', price: 620, body: 'm', top: [0xc8a020, 'raincoat'], legs: [0x2a2e2a, 'plain'], shoes: 0x1a2a1a, skin: 0xd8a07a, hair: [0x8a6a4a, 'curly'], sleeves: 'long', gloves: 0xc87020 },
    { id: 'undertaker', name: 'The Undertaker', price: 900, body: 'm', top: [0x16161a, 'suit'], legs: [0x16161a, 'plain'], shoes: 0x0c0c0c, skin: 0xe6d0c0, hair: [0x2a2a2a, 'slick'], sleeves: 'long', gloves: 0x101010 },
    { id: 'firefighter', name: 'Last Fire Crew', price: 640, body: 'm', top: [0x8a7a52, 'turnout'], legs: [0x8a7a52, 'turnout'], shoes: 0x111111, skin: 0xc89470, hair: [0x2a1a10, 'buzz'], sleeves: 'long', gloves: 0x3a2c1c },
    { id: 'chef',     name: 'Graveyard Cook', price: 460, body: 'm', top: [0xe8e4da, 'chef'],    legs: [0xd8d4cc, 'check'], shoes: 0x1a1a1a, skin: 0xd8a07a, hair: [0x3a2a1a, 'short'], sleeves: 'long' },
    { id: 'trucker',  name: 'Long Haul Trucker', price: 360, body: 'm', top: [0x7a2020, 'plaid'], legs: [0x2b3a58, 'jeans'], shoes: 0x3b2a1e, skin: 0xd0a080, hair: [0x5a4030, 'curly'], sleeves: 'long' },
    { id: 'surgeon',  name: 'Night Surgeon', price: 560, body: 'm', top: [0x3a6a62, 'scrubs'],   legs: [0x3a6a62, 'plain'], shoes: 0xd8d8d4, skin: 0xe8c0a0, hair: [0x1a1410, 'slick'], sleeves: 'short', gloves: 0x9ac0d8 },
    { id: 'skater',   name: 'Skate Rat',    price: 280,  body: 'm', top: [0xc8901c, 'tale_hdbolt:#2a1c0c'],  legs: [0x3a4a6a, 'ripped'], shoes: 0x1a1a1a, skin: 0xe0b48e, hair: [0x6a3a1a, 'curly'], sleeves: 'long', plainSleeves: 'tale_hdplain' },
    // ---- Girls ----
    { id: 'medic',    name: 'Paramedic',    price: 220,  body: 'f', top: [0x8c2420, 'reflective'], legs: [0x1c1c22, 'plain'], shoes: 0x1a1a1a, skin: 0xf0c8a8, hair: [0x7a4a22, 'ponytail'], sleeves: 'long' },
    { id: 'ranger',   name: 'Park Ranger',  price: 300,  body: 'f', top: [0x8a7a4a, 'ranger'],  legs: [0x4a4a2a, 'plain'], shoes: 0x4a3020, skin: 0xf2d0b4, hair: [0x9a3a14, 'braid'], sleeves: 'short' },
    { id: 'finalgirl', name: 'Final Girl',  price: 400,  body: 'f', top: [0xeeeae2, 'tank'],    legs: [0x3a4a70, 'jeans'], shoes: 0xe8e4dc, skin: 0xe8b898, hair: [0x4a2a14, 'tousled'], sleeves: 'none' },
    { id: 'nurse',    name: 'Night Nurse',  price: 450,  body: 'f', top: [0xe8eef0, 'nurse'],   legs: [0xe8e4e0, 'plain'], skirt: 0xe8eef0, shoes: 0xe8e4e0, skin: 0xffdcc8, hair: [0xe0c070, 'halfup'], sleeves: 'short' },
    { id: 'rocker',   name: 'Riot Girl',    price: 500,  body: 'f', top: [0x161616, 'leather'], legs: [0x141418, 'plain'], skirt: 0x8a1420, skirtPat: 'tartan', shoes: 0x101010, skin: 0xf4d4c0, hair: [0xff6ab4, 'bob'], sleeves: 'long' },
    { id: 'witch',    name: 'Hex Witch',    price: 650,  body: 'f', top: [0x1c1424, 'witch'],   legs: [0x1c1424, 'plain'], skirt: 0x1c1424, skirtLen: 0.6, shoes: 0x0a0a0a, skin: 0xe8dcd8, hair: [0x101014, 'longstraight'], sleeves: 'long', eyes: 0x6a2a8a },
    { id: 'prom',     name: 'Bloody Prom Queen', price: 800, body: 'f', top: [0xe880a8, 'gown'], legs: [0xffd8e0, 'plain'], skirt: 0xe880a8, skirtLen: 0.66, skirtPat: 'gown', shoes: 0xe8c8d0, skin: 0xffe0d0, hair: [0xf0d890, 'crownwaves'], sleeves: 'none' },
    { id: 'jogger',   name: 'Night Jogger',  price: 420, body: 'f', top: [0x2a3a3a, 'windbreaker'], legs: [0x141418, 'leggings'], shoes: 0xd8d4cc, skin: 0xc89070, hair: [0x111111, 'ponytail'], sleeves: 'long' },
    { id: 'waitress', name: 'Diner Waitress', price: 520, body: 'f', top: [0x7aa8a0, 'diner'], legs: [0xe8d8c8, 'plain'], skirt: 0x7aa8a0, skirtLen: 0.36, skirtPat: 'waistapron', shoes: 0xe8e4dc, skin: 0xf2d2bc, hair: [0xc86a2a, 'halfup'], sleeves: 'short' },
    { id: 'cheer',    name: 'Cheer Captain', price: 480, body: 'f', top: [0x8a1424, 'cheer'],   legs: [0xf0e8e0, 'plain'], skirt: 0x8a1424, skirtLen: 0.32, shoes: 0xf0ece4, skin: 0xf2d0b8, hair: [0xe0b860, 'ponytail'], sleeves: 'none' },
    { id: 'sweater',  name: 'Yule Sweater',  price: 380, body: 'f', top: [0x8a1a1c, 'xmas'],    legs: [0x22252e, 'leggings'], shoes: 0x3a2a1e, skin: 0xf0cdb4, hair: [0x9a5a2a, 'braid'], sleeves: 'long' },
    { id: 'farmhand', name: 'Harvest Girl',  price: 340, body: 'f', top: [0x8a3a1a, 'plaid'],   legs: [0x3a4a6a, 'overalls'], shoes: 0x3b2a1e, skin: 0xe8b898, hair: [0xc87a30, 'sidebraid'], sleeves: 'long' },
    // ---- Anime collection (original designs) ----
    { id: 'sailor',  name: 'Sailor Uniform', price: 450, anime: true, body: 'f', top: [0xf2f0ea, 'sailor'],  legs: [0x1c2440, 'plain'], skirt: 0x1c2a4e, shoes: 0x2a1a14, skin: 0xffe0cc, hair: [0xf2a8c8, 'twintails'], sleeves: 'long', eyes: 0xd0306a },
    { id: 'gakuran', name: 'Black Gakuran',  price: 450, anime: true, body: 'm', top: [0x15161c, 'gakuran'], legs: [0x15161c, 'plain'], shoes: 0x0e0e10, skin: 0xffdcc4, hair: [0x1e2850, 'spiky'], sleeves: 'long', eyes: 0x3a6ad8 },
    { id: 'shinobi', name: 'Night Shinobi',  price: 600, anime: true, body: 'f', top: [0x1a1e2c, 'ninja'],   legs: [0x1a1e2c, 'ninja'], shoes: 0x101014, skin: 0xf0cfb4, hair: [0x0e0e12, 'ponytail'], sleeves: 'long', gloves: 0x101014, eyes: 0x8a2030 },
    { id: 'ronin',   name: 'Wandering Ronin', price: 800, anime: true, body: 'm', top: [0x3a2a4a, 'kimono'], legs: [0x2a2a30, 'plain'], shoes: 0x2a2018, skin: 0xe8c0a0, hair: [0xd8dce4, 'spiky'], sleeves: 'long', eyes: 0xc83030 },
    { id: 'miko',    name: 'Fox Shrine Maiden', price: 900, anime: true, body: 'f', top: [0xf6f2ea, 'kimono'], legs: [0xc8202a, 'plain'], skirt: 0xc8202a, skirtLen: 0.62, shoes: 0xf6f2ea, skin: 0xffe6d8, hair: [0xe8e4f0, 'longstraight'], sleeves: 'long', eyes: 0xe0a030 },
    { id: 'maid',    name: 'Café Maid',      price: 520, anime: true, body: 'f', top: [0x18161c, 'maid'],    legs: [0xf4f0ec, 'plain'], skirt: 0x18161c, skirtLen: 0.34, skirtPat: 'maidskirt', shoes: 0x141012, skin: 0xffe4d4, hair: [0x6a4a3a, 'curledin'], sleeves: 'short', eyes: 0x8a4a2a },
    { id: 'courier', name: 'Neon Courier',   price: 650, anime: true, body: 'm', top: [0x121418, 'neon'],    legs: [0x121418, 'neon'], shoes: 0x101014, skin: 0xffdcc8, hair: [0xe8ecf4, 'spiky'], sleeves: 'long', gloves: 0x101014, eyes: 0x20d8e8 },
    { id: 'starlit', name: 'Starlit Witch',  price: 850, anime: true, body: 'f', top: [0x2a1e4a, 'magical'], legs: [0x2a1e4a, 'plain'], skirt: 0x3a2a6a, skirtLen: 0.4, skirtPat: 'stars', shoes: 0x1a1430, skin: 0xffe6dc, hair: [0xd8c8f8, 'twintails'], sleeves: 'short', eyes: 0xb070ff },
    { id: 'blazer',  name: 'Academy Blazer', price: 520, anime: true, body: 'm', top: [0x1a2440, 'blazer'], legs: [0x2a2a34, 'plain'], shoes: 0x2a1a14, skin: 0xffdcc8, hair: [0x6a4a3a, 'short'], sleeves: 'long', eyes: 0x8a5a2a },
    { id: 'pilot',   name: 'Unit Pilot',     price: 780, anime: true, body: 'f', top: [0x22262e, 'plugsuit'], legs: [0x22262e, 'plugsuit'], shoes: 0x2a2a34, skin: 0xffe2d4, hair: [0xc8d0e8, 'layers'], sleeves: 'long', gloves: 0x22262e, eyes: 0x20c8b0 },
    { id: 'butler',  name: 'Midnight Butler', price: 750, anime: true, body: 'm', top: [0x121216, 'butler'], legs: [0x121216, 'plain'], shoes: 0x0a0a0c, skin: 0xffe0cc, hair: [0x1a1a22, 'slick'], sleeves: 'long', plainSleeves: true, gloves: 0xf4f2ee, eyes: 0xc81a2a },
    { id: 'banchou', name: 'Rooftop Delinquent', price: 680, anime: true, body: 'm', top: [0x16182a, 'banchou'], legs: [0x16182a, 'plain'], shoes: 0x2a1e14, skin: 0xf6d2b8, hair: [0xe8a020, 'wildmane'], sleeves: 'long', plainSleeves: true, eyes: 0xe86a10, adorn: ['chain'] },
    { id: 'onmyoji', name: 'Talisman Exorcist', price: 950, anime: true, body: 'm', top: [0x101014, 'ofuda'], legs: [0x101014, 'plain'], shoes: 0x0a0a0c, skin: 0xffe2d0, hair: [0xeef0f6, 'longstraight'], sleeves: 'long', plainSleeves: true, gloves: 0x101014, eyes: 0xe8b020 },
    { id: 'festival', name: 'Lantern Festival', price: 900, anime: true, body: 'f', top: [0x2a1e5a, 'furisode'], legs: [0xf4efe4, 'plain'], skirt: 0x2a1e5a, skirtLen: 0.7, skirtPat: 'blossom', shoes: 0xf4efe4, skin: 0xffe6d8, hair: [0x14101a, 'hime'], sleeves: 'long', plainSleeves: 'blossom', eyes: 0xd83a6a },
    { id: 'kitty',   name: 'Sleepy Kitty Hoodie', price: 560, anime: true, body: 'f', top: [0xd8c8f0, 'tale_hdcat:#5a4668'], legs: [0x2a2a38, 'leggings'], skirt: 0x2a2a38, skirtLen: 0.26, skirtPat: 'pleats', shoes: 0xf4f0f4, skin: 0xffe6da, hair: [0xf0a8c8, 'sidetail'], sleeves: 'long', plainSleeves: 'tale_hdplain', eyes: 0x8a5ae8 },
    { id: 'roseknight', name: 'Rose Knight', price: 1000, anime: true, body: 'f', top: [0x1e3a8a, 'knight'], legs: [0x1e2a4a, 'plain'], skirt: 0x1e3a8a, skirtLen: 0.46, skirtPat: 'pleats', shoes: 0x6a7280, skin: 0xffe4d4, hair: [0xf2d070, 'ponytail'], sleeves: 'long', plainSleeves: 'mail', gloves: 0x9aa2ae, eyes: 0x2a8ad8 },
    // ---- Nightmares (a new type: masks and things that should not be walking around) ----
    { id: 'plague',   name: 'Plague Doctor',  price: 1200, nightmare: true, body: 'm', top: [0x1a1612, 'plague'], legs: [0x1a1612, 'plain'], shoes: 0x0e0c0a, skin: 0xd8c0a8, hair: [0x1a1a1a, 'slick'], sleeves: 'long', gloves: 0x2a2016, mask: 'plague' },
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
    { id: 'static',     name: 'Scene Static',   price: 1000, emo: true, body: 'm', top: [0x141416, 'emotee:#2ad0c0'], legs: [0x0e0e10, 'jeans'], shoes: 0xe8e8e4, skin: 0xead8cc, hair: [0x0a0a0c, 'scene'], sleeves: 'long', sleeveColor: 0x2ad0c0, sleevePat: 'stripes:#0c0c0e', eyes: 0x3a7a6a, accent: 0x2ad0c0, adorn: ['streak', 'studbelt', 'choker', 'chain'] },
    { id: 'nightlight', name: 'Night Light',    price: 950, emo: true, body: 'f', top: [0x121114, 'emotee:#c0102a'], legs: [0xb01024, 'stripes:#0c0c0e'], skirt: 0x7a0a14, skirtLen: 0.3, skirtPat: 'tartan', shoes: 0x0a0a0a, skin: 0xf0e2d8, hair: [0x0a0a0c, 'emoshag'], sleeves: 'short', eyes: 0x4a5a6a, accent: 0xc0102a, plainSleeves: true, adorn: ['streak', 'eyeliner', 'choker', 'warmers'] },
    { id: 'velvetcrush', name: 'Velvet Crush',  price: 1000, emo: true, body: 'f', top: [0x3a1a4a, 'tale_hdzip:#e8407a'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x0e0c10, skirtLen: 0.28, skirtPat: 'checker:#e8e4dc', shoes: 0x0a0a0a, skin: 0xf0e2d8, hair: [0x1a0e22, 'emoshag'], sleeves: 'long', plainSleeves: 'tale_hdplain', eyes: 0x6a4a7a, accent: 0xe8407a, adorn: ['streak', 'eyeliner', 'lipring', 'studbelt'] },
    { id: 'paperhearts', name: 'Paper Hearts',  price: 1050, emo: true, body: 'f', top: [0xe85a96, 'checker:#0c0c0e'], legs: [0xe85a96, 'stripes:#0c0c0e'], skirt: 0x0c0c0e, skirtLen: 0.27, skirtPat: 'plain', shoes: 0x0c0c0e, skin: 0xf2e4da, hair: [0xe8dcc8, 'scene'], sleeves: 'none', eyes: 0x3a5a7a, accent: 0xe85a96, adorn: ['streak', 'eyeliner', 'choker', 'warmers', 'studbelt'] },
    { id: 'ringgirl', name: 'Ring Girl', price: 900, carnival: true, body: 'f', top: [0xc0102a, 'stripes:#f0e8d8'], legs: [0xf0e8d8, 'stripes:#c0102a'], skirt: 0x1a1a40, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0x0a0a0a, skin: 0xf2d4c0, hair: [0xc86a2a, 'blowout'], sleeves: 'cap', plainSleeves: true },
    // ---- Emo × Gothic (original designs): the fringe and the eyeliner, with lace, crosses, corsets, velvet and capes ----
    { id: 'lacelament', name: 'Lace Lament',    price: 1200, emogoth: true, body: 'f', top: [0x0e0c10, 'corset'], legs: [0xe0d0c8, 'fishnet'], skirt: 0x0e0c10, skirtLen: 0.42, skirtPat: 'lace', shoes: 0x080808, skin: 0xf2e8e4, hair: [0x0a0a0c, 'emoshag'], sleeves: 'none', gloves: 0x0c0a0c, eyes: 0x4a2a3a, accent: 0xa00a1e, adorn: ['streak', 'eyeliner', 'darklips', 'choker', 'cross'] },
    // ---- New in every collection (isNew: a NEW tag on the card until you own it) ----
    { id: 'hearse',     name: 'The Hearse Driver', price: 1200, gothic: true, body: 'm', top: [0x101012, 'coachman'], legs: [0x0e0e10, 'plain'], shoes: 0x080808, skin: 0xe4d4c8, hair: [0x2a2420, 'long'], sleeves: 'long', plainSleeves: true, gloves: 0x0c0c0e, eyes: 0x4a5a6a, mask: 'hearsehat' },
    { id: 'belle',      name: 'Requiem Belle',     price: 1250, gothic: true, body: 'f', top: [0x121014, 'belle'], legs: [0x0c0c0e, 'stripes:#e8e4dc'], skirt: 0x121014, skirtLen: 0.4, skirtPat: 'belleskirt', shoes: 0x080808, skin: 0xf4ece8, hair: [0x0c0a0c, 'hime'], sleeves: 'long', plainSleeves: true, eyes: 0x8a1a2a, accent: 0x6a0a1a, adorn: ['eyeliner', 'darklips', 'choker', 'cross'] },
    { id: 'taxidermist', name: 'The Taxidermist', price: 1250, sinister: true, body: 'm', top: [0x5a4030, 'taxidermist'], legs: [0x2a2420, 'plain'], shoes: 0x1a120c, skin: 0xd8b8a0, hair: [0x5a5a50, 'slick'], sleeves: 'long', sleeveColor: 0xd0c8b4, eyes: 0x6a8a4a, mask: 'loupe' },
    { id: 'seamstress', name: 'The Seamstress',   price: 1300, sinister: true, body: 'f', top: [0x1a1418, 'seamstress'], legs: [0x141014, 'plain'], skirt: 0x1a1418, skirtLen: 0.66, skirtPat: 'seamskirt', shoes: 0x0a0808, skin: 0xe8dcd4, hair: [0x3a1a14, 'halfup'], sleeves: 'long', plainSleeves: 'stitched', eyes: 0x1a1a1a, mask: 'sewneyes', adorn: ['tape'] },
    { id: 'veiledbride', name: 'The Veiled Bride', price: 1350, sinister: true, body: 'f', top: [0xe8e2d8, 'countess'], legs: [0xe0dad0, 'plain'], skirt: 0xe8e2d8, skirtLen: 0.76, skirtPat: 'lace', shoes: 0xd8d0c8, skin: 0xe8e0dc, hair: [0x1a120e, 'longstraight'], sleeves: 'long', gloves: 0xf0ece4, eyes: 0xd8e0dc, mask: 'veil', adorn: ['bloodlips'] },
    { id: 'rabbit',     name: 'The Rabbit',        price: 1250, nightmare: true, body: 'm', top: [0x3a3a3e, 'suit'], legs: [0x2a2a2e, 'plain'], shoes: 0x101010, skin: 0xd8c0a8, hair: [0x1a1a1a, 'bald'], sleeves: 'long', gloves: 0xe8e4dc, mask: 'rabbit' },
    { id: 'mannequin',  name: 'The Mannequin',     price: 1200, nightmare: true, body: 'f', top: [0x7a1a2a, 'mannequin'], legs: [0xece2d8, 'plain'], skirt: 0x7a1a2a, skirtLen: 0.42, skirtPat: 'plain', shoes: 0x1a1010, skin: 0xece2d8, hair: [0xece2d8, 'bald'], sleeves: 'none', mask: 'mannequin' },
    { id: 'babysitter', name: 'The Babysitter',    price: 380,  isNew: true, body: 'f', top: [0xd8a8b8, 'cardigan'], legs: [0xe8d8c8, 'plain'], skirt: 0x3a2a4a, skirtLen: 0.36, skirtPat: 'tartan', shoes: 0x3a2418, skin: 0xf2d4bc, hair: [0xc8904a, 'ponytail'], sleeves: 'long' },
    { id: 'skypirate',  name: 'Sky Pirate',        price: 820,  anime: true, body: 'm', top: [0x1a2a4a, 'skypirate'], legs: [0x2a2018, 'plain'], shoes: 0x2a1a10, skin: 0xffdcc4, hair: [0xe86a2a, 'spiky'], sleeves: 'long', plainSleeves: true, gloves: 0x3a2a1a, eyes: 0xe8a020 },
    // girls in tees: new Gothic and Anime looks with cute hair
    { id: 'archer',     name: 'Spirit Archer',     price: 780,  anime: true, body: 'f', top: [0xf6f4ee, 'kyudo'], legs: [0x1a1e3a, 'plain'], skirt: 0x1a1e3a, skirtLen: 0.72, skirtPat: 'pleats', shoes: 0xf6f4ee, skin: 0xffe4d4, hair: [0x101018, 'ponytail'], sleeves: 'long', plainSleeves: true, eyes: 0x8a4ad8 },
    // ---- Carnival (a new collection): the travelling carnival that never left town ----
    { id: 'ringmaster', name: 'The Ringmaster',    price: 1200, carnival: true, body: 'm', top: [0x8a0e16, 'ringmaster'], legs: [0xe8e0cc, 'plain'], shoes: 0x0c0a0a, skin: 0xe0b898, hair: [0x1a1210, 'slick'], sleeves: 'long', plainSleeves: true, gloves: 0xf0ece4, eyes: 0x3a2a1a, mask: 'ringhat', adorn: ['moustache'] },
    { id: 'strongman',  name: 'The Strongman',     price: 1050, carnival: true, body: 'm', top: [0xb81a22, 'strongman'], legs: [0x1a1a1e, 'plain'], shoes: 0x2a1a10, skin: 0xd09a74, hair: [0x141010, 'bald'], sleeves: 'none', eyes: 0x3a2a1a, adorn: ['moustache'] },
    { id: 'clown',      name: 'The Grinning Clown', price: 1300, carnival: true, body: 'm', top: [0xe8e2d4, 'clown:#c0142a'], legs: [0xe8e2d4, 'dots:#c0142a'], shoes: 0xb81a22, skin: 0xf0e8e0, hair: [0xc0142a, 'bald'], sleeves: 'long', gloves: 0xf4f2ee, accent: 0xc0142a, mask: 'clown', adorn: ['ruff'] },
    { id: 'fortune',    name: 'The Fortune Teller', price: 1150, carnival: true, body: 'f', top: [0x3a1a4a, 'fortune'], legs: [0x2a1430, 'plain'], skirt: 0x5a1a3a, skirtLen: 0.7, skirtPat: 'fortuneskirt', shoes: 0x1a1010, skin: 0xd8a888, hair: [0x1a0e0a, 'longstraight'], sleeves: 'long', plainSleeves: true, eyes: 0x2a6a4a, mask: 'coinscarf', adorn: ['hoops'] },
    { id: 'trapeze',    name: 'The Trapeze Artist', price: 1000, carnival: true, body: 'f', top: [0x1a3a8a, 'sequins'], legs: [0xf0c8c0, 'plain'], skirt: 0x1a3a8a, skirtLen: 0.16, skirtPat: 'tutu', shoes: 0xf0d8d0, skin: 0xf2d4c0, hair: [0xe8c060, 'halfup'], sleeves: 'none', eyes: 0x3a5a9a },
    { id: 'ticket',     name: 'The Ticket Girl',   price: 900,  carnival: true, body: 'f', top: [0xf0a0b8, 'candystripe'], legs: [0xf4ece4, 'plain'], skirt: 0xf0a0b8, skirtLen: 0.34, skirtPat: 'candyskirt', shoes: 0xc81a2a, skin: 0xf4dcc8, hair: [0x8a4a22, 'twintails'], sleeves: 'short', eyes: 0x5a3a2a },
    // ---- Menacing (a new collection): the ones you cross the street to get away from ----
    { id: 'grinner',     name: 'The Grinner',     price: 1300, menacing: true, body: 'm', top: [0x121214, 'tale_hdgrin:#b8b0a4'], legs: [0x16161a, 'plain'], shoes: 0x0a0a0a, skin: 0xd8c4b4, hair: [0x111111, 'short'], sleeves: 'long', plainSleeves: 'tale_hdplain', gloves: 0x0c0c0c, mask: 'grinmask' },
    { id: 'nightcaller', name: 'The Night Caller', price: 1250, menacing: true, body: 'm', top: [0x121214, 'eyetee:#c0142a'], legs: [0x0e0e10, 'plain'], shoes: 0x080808, skin: 0xd0b8a4, hair: [0x111111, 'buzz'], sleeves: 'cap', plainSleeves: true, gloves: 0x0c0c0c, mask: 'balaclava' },
    { id: 'smilewider',  name: 'Smile Wider',     price: 1200, menacing: true, body: 'f', top: [0x0c0c0e, 'grintee:#c0142a'], legs: [0xd8c0b4, 'fishnet'], skirt: 0x0c0c0e, skirtLen: 0.28, skirtPat: 'pleats', shoes: 0x080808, skin: 0xf0e2d8, hair: [0x0a0a0c, 'sidebangs'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a0a14, accent: 0xc0142a, adorn: ['eyeliner', 'bloodlips', 'choker'] },
    // ---- cute girls, two for every collection ----
    { id: 'candyskull', name: 'Candy Skull', price: 1250, nightmare: true, body: 'f', top: [0x1a1420, 'skulltee:#ffb0d0'], legs: [0xffb0d0, 'stripes:#1a1420'], skirt: 0x1a1420, skirtLen: 0.27, skirtPat: 'tutu', shoes: 0x1a1420, skin: 0xf8eaf0, hair: [0xffd0e4, 'twintails'], sleeves: 'cap', plainSleeves: true, eyes: 0xff5a9a, adorn: ['eyeliner'] },
    { id: 'sunnyday', name: 'Sunny Day', price: 420, everyday: true, body: 'f', top: [0xfff0a8, 'bulbtee:#e8a020'], legs: [0x3a5a8a, 'jeans'], skirt: 0x3a5a8a, skirtLen: 0.26, skirtPat: 'plain', shoes: 0xf4f0ec, skin: 0xf8d8c0, hair: [0xd89a48, 'waves'], sleeves: 'cap', plainSleeves: true, eyes: 0x5a7a3a },
    { id: 'strawberry', name: 'Strawberry Milk', price: 780, anime: true, body: 'f', top: [0xffe0ea, 'bunnytee:#e8304a'], legs: [0xfaf4f6, 'plain'], skirt: 0xe8304a, skirtLen: 0.27, skirtPat: 'checker:#e8e4dc', shoes: 0x5a2a2a, skin: 0xffe6d8, hair: [0xff9ab0, 'bangtails'], sleeves: 'cap', plainSleeves: true, eyes: 0xe8304a },
    // ---- cute boys, two for every collection ----
    { id: 'starboy', name: 'Star Boy', price: 800, anime: true, body: 'm', top: [0xf8f0ff, 'ghosttee:#6a8af0'], legs: [0x2a2e4a, 'plain'], shoes: 0xf8f0ff, skin: 0xffe6da, hair: [0xa8c8ff, 'spiky'], sleeves: 'cap', plainSleeves: true, eyes: 0x4a6ad8 },
    // ---- Ward 13: the patients of Ravenmoor Asylum and the people paid to keep them in ----
    { id: 'w13patient', name: 'Patient Thirteen', price: 1150, ward: true, body: 'm', top: [0xe2d9c6, 'strait'], legs: [0x8e959a, 'wardpants:#5a6470'], shoes: 0xb8b0a0, skin: 0xd8c8b8, hair: [0x2a2420, 'buzz'], sleeves: 'long', plainSleeves: 'straitsleeve', eyes: 0x5a6a6a, adorn: ['straps', 'wristband'] },
    { id: 'w13wanderer', name: 'The Night Wanderer', price: 1150, ward: true, body: 'f', top: [0xb4c8c0, 'wardgown'], legs: [0xe4d4c8, 'plain'], skirt: 0xb4c8c0, skirtLen: 0.5, skirtPat: 'wardskirt', shoes: 0xe4d0c4, skin: 0xeee0d8, hair: [0x0e0c0c, 'longstraight'], sleeves: 'short', eyes: 0x3a3a3a, mask: 'gauze', adorn: ['wristband'] },
    { id: 'w13sister', name: 'The Ward Sister', price: 1250, ward: true, body: 'f', top: [0x1c2440, 'wardsister'], legs: [0x141416, 'plain'], skirt: 0x1c2440, skirtLen: 0.5, skirtPat: 'sisterskirt', shoes: 0x0c0c0c, skin: 0xf0dcd0, hair: [0x3a2418, 'bun'], sleeves: 'short', eyes: 0x3a4a5a, mask: 'nursecap', adorn: ['darklips'] },
    { id: 'w13doctor', name: 'The Lobotomist', price: 1300, ward: true, body: 'm', top: [0x2a2622, 'lobotomist'], legs: [0x1e1c1a, 'plain'], shoes: 0x0c0a08, skin: 0xe0c8b4, hair: [0x5a5a5a, 'slick'], sleeves: 'short', sleeveColor: 0xe8e4dc, gloves: 0x3a2418, eyes: 0x4a3a2a, mask: 'headmirror', adorn: ['moustache'] },
    { id: 'w13warden', name: 'The Night Warden', price: 1150, ward: true, body: 'm', top: [0x363c44, 'warden'], legs: [0x262a30, 'plain'], shoes: 0x0a0a0a, skin: 0xd0b098, hair: [0x1a1612, 'short'], sleeves: 'long', plainSleeves: true, eyes: 0x3a3a3a, mask: 'wardencap', adorn: ['keyring'] },
    { id: 'w13matron', name: 'The Matron', price: 1250, ward: true, body: 'f', top: [0x141216, 'matron'], legs: [0x0c0c0e, 'plain'], skirt: 0x141216, skirtLen: 0.66, skirtPat: 'plain', shoes: 0x0a0a0a, skin: 0xe8dcd4, hair: [0x8a8a8c, 'bun'], sleeves: 'long', plainSleeves: true, eyes: 0x5a6a7a, adorn: ['keyring'] },
    // ---- New hair in every collection: a boy and a girl each, in a hairstyle nobody else wears (js/hairdos.js) ----
    { id: 'w13volt', name: 'The Second Session', price: 1200, ward: true, body: 'm', top: [0xbcc8c4, 'wardgown'], legs: [0x8e9aa2, 'wardpants:#4e5a64'], shoes: 0xc8c0b0, skin: 0xdccabc, hair: [0xd8d2c0, 'shockfrizz'], sleeves: 'short', eyes: 0x8a9aa8, adorn: ['wristband'] },
    { id: 'deathrock', name: 'The Deathrocker', price: 1150, gothic: true, body: 'm', top: [0x101012, 'leather'], legs: [0x0c0c0e, 'stripes:#d8d4cc'], shoes: 0x080808, skin: 0xf2e8e6, hair: [0x0a0a0c, 'deathhawk'], sleeves: 'long', eyes: 0x5a3a6a, adorn: ['eyeliner', 'darklips', 'studbelt', 'cross'] },
    { id: 'lastportrait', name: 'The Last Portrait', price: 1250, gothic: true, body: 'f', top: [0x121014, 'mourning'], legs: [0x111014, 'plain'], skirt: 0x121014, skirtLen: 0.72, skirtPat: 'lace', shoes: 0x0a0a0a, skin: 0xf0e8e8, hair: [0xe2cc96, 'ringlets'], hairAcc: 0x0c0a0e, sleeves: 'long', gloves: 0x0e0e10, eyes: 0x6a7a8a, lips: 0x6a3a4a, adorn: ['darklips'] },
    { id: 'paralysis', name: 'Sleep Paralysis', price: 1150, nightmare: true, body: 'm', top: [0x9ab0d0, 'stripes:#e8ecf2'], legs: [0x9ab0d0, 'stripes:#e8ecf2'], shoes: 0xd8d4cc, skin: 0xe0d4cc, hair: [0x4a3424, 'bedhead'], sleeves: 'long', eyes: 0x5a4a6a },
    { id: 'lucid', name: 'Lucid', price: 1200, nightmare: true, body: 'f', top: [0xe8e4f0, 'ghosttee:#8a7ab8'], legs: [0xe8e4f0, 'plain'], skirt: 0xe8e4f0, skirtLen: 0.55, skirtPat: 'lace', shoes: 0xe8e4f0, skin: 0xf2ecee, hair: [0x16141e, 'floating'], sleeves: 'cap', plainSleeves: true, eyes: 0x8a7ab8 },
    { id: 'roadie', name: 'The Roadie', price: 400, everyday: true, body: 'm', top: [0x1a1a1c, 'recordtee:#e8d8a0'], legs: [0x2b3a58, 'jeans'], shoes: 0x3b2a1e, skin: 0xd0a080, hair: [0x6a4a2a, 'mullet'], sleeves: 'cap', plainSleeves: true, eyes: 0x4a6a3a },
    { id: 'laundryday', name: 'Laundry Day', price: 420, everyday: true, body: 'f', top: [0x9a9ea6, 'tale_hdplain'], legs: [0x1a1a1e, 'leggings'], shoes: 0xe8e4dc, skin: 0xf0cdb4, hair: [0x5a3a22, 'clawclip'], hairAcc: 0xc8883a, sleeves: 'long', eyes: 0x5a3a2a },
    // ---- Grim Tales: the old fairy tales, years later (everything they wear is drawn and built in js/grimtales.js) ----
    { id: 'gtred', name: 'Little Red', price: 1350, tale: true, isNew: true, body: 'f', top: [0xe8dcc6, 'tale_bodice:#1c1412'], legs: [0xd8ccb8, 'plain'], skirt: 0x2c1c1c, skirtLen: 0.52, skirtPat: 'tale_skirt:#c8a060', shoes: 0x24140e, skin: 0xf0d6c4, hair: [0x5a2c18, 'hoodlocks'], sleeves: 'long', plainSleeves: true, eyes: 0x6a4a2a, accent: 0x8e1218, mask: 'talehood', adorn: ['redcloak'] },
    { id: 'gtwolf', name: "Grandmother's Wolf", price: 1400, tale: true, isNew: true, body: 'm', top: [0xe4d8dc, 'tale_nightie:#b0525e'], legs: [0x5a5048, 'tale_fur'], skirt: 0xe4d8dc, skirtLen: 0.7, skirtPat: 'tale_nightieskirt:#b0525e', shoes: 0x3a322c, skin: 0x5a5048, hair: [0x5a5048, 'buzz'], sleeves: 'long', plainSleeves: 'tale_sprigs:#b0525e', gloves: 0x3e352e, eyes: 0xf0a818, accent: 0x5a5048, mask: 'talewolf', adorn: ['wolftail'] },
    { id: 'gtbriar', name: 'A Hundred Years', price: 1400, tale: true, isNew: true, body: 'f', top: [0x7a5a74, 'tale_gown:#c8a452'], legs: [0x3a2c38, 'plain'], skirt: 0x7a5a74, skirtLen: 0.82, skirtPat: 'tale_gownskirt:#c8a452', shoes: 0x3a2c38, skin: 0x9a6a4c, hair: [0x17110f, 'centuryhair'], sleeves: 'long', plainSleeves: true, eyes: 0x3a2a1a, lips: 0x7a2a34, accent: 0x8a0c18, mask: 'talebriar', adorn: ['asleep', 'briars'] },
    { id: 'gtginger', name: 'The Gingerbread Man', price: 1300, tale: true, isNew: true, body: 'm', top: [0xa05e2a, 'tale_ginger'], legs: [0xa05e2a, 'tale_gingerleg'], shoes: 0x5a3214, skin: 0x8f5526, hair: [0x5a3214, 'buzz'], sleeves: 'long', plainSleeves: 'tale_gingerarm', gloves: 0x8a5226, eyes: 0x0c0606, mask: 'taleginger', adorn: ['gumdrops', 'icing'] },
    { id: 'gtash', name: 'The Ash Girl', price: 1300, tale: true, isNew: true, body: 'f', top: [0x6e665a, 'tale_ash'], legs: [0xb08464, 'plain'], skirt: 0x625a50, skirtLen: 0.6, skirtPat: 'tale_ashskirt', shoes: 0xa87c5e, skin: 0xb88a68, hair: [0x1e1512, 'tousled'], sleeves: 'short', eyes: 0x4a7a8a, mask: 'talekerchief', adorn: ['soot', 'embers', 'glassshoe'] },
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

  // ---- Exit Liquidity: crypto people, on the way down (what they wear is built in js/crypto.js) ----
  SS.OUTFITS.push(
    { id: 'crguru', name: 'The Guru', price: 1350, crypto: true, isNew: true, body: 'm', top: [0x0b0b0d, 'tale_crblack:#c9a050'], legs: [0x0b0b0d, 'plain'], shoes: 0x0a0a0c, skin: 0xd8986a, hair: [0x0c0a0a, 'slick'], sleeves: 'long', plainSleeves: 'tale_crherr', gloves: 0x0c0c0e, eyes: 0x3a2a1a, mask: 'crblackshades', adorn: ['crchainblk'] },
    { id: 'crlaser', name: 'Laser Eyes', price: 1400, crypto: true, isNew: true, body: 'f', top: [0x15141a, 'tale_crhoodie:#f0b030'], legs: [0x1c1c24, 'jeans'], shoes: 0xd8d4cc, skin: 0xf0d0bc, hair: [0x1a1418, 'tucked'], sleeves: 'long', eyes: 0xc01010, mask: 'crlaser' },
    { id: 'crdiamond', name: 'Diamond Hands', price: 1400, crypto: true, isNew: true, body: 'f', top: [0x0a0a0d, 'tale_crshard:#a8e4ff'], legs: [0x0b0b0e, 'tale_crhide'], shoes: 0x08080a, skin: 0x8a5a3c, hair: [0x0c0b0e, 'tucked'], sleeves: 'long', plainSleeves: 'tale_crhide', gloves: 0x0c0c0f, eyes: 0x8adcff, mask: 'crmuzzle', adorn: ['crknux', 'crshoulder', 'crchainice'] },
    { id: 'crbag', name: 'The Bag Holder', price: 1300, crypto: true, isNew: true, body: 'm', top: [0xc4bca8, 'tale_crunder'], legs: [0xd8ccc0, 'tale_crboxers:#c02030'], shoes: 0x5a4a3a, skin: 0xe4bca0, hair: [0x5a4028, 'bedhead'], sleeves: 'none', eyes: 0x5a6a70, adorn: ['crbarrel'] },
    { id: 'crrug', name: 'The Rug Puller', price: 1400, crypto: true, isNew: true, body: 'f', top: [0x121014, 'tale_crcat'], legs: [0x121014, 'plain'], shoes: 0x0c0a0c, skin: 0xe8c4a8, hair: [0x5a1420, 'sleek'], sleeves: 'long', plainSleeves: true, gloves: 0x0c0a0c, eyes: 0x3a8a5a, lips: 0x9a1420, mask: 'crdomino', adorn: ['crrugcape'] },
    { id: 'crpixel', name: 'Right-Click Saved', price: 1350, crypto: true, isNew: true, body: 'm', top: [0x08080a, 'tale_crvoid'], legs: [0x0a0a0c, 'plain'], shoes: 0x0c0c0e, skin: 0x141417, hair: [0x111111, 'buzz'], sleeves: 'long', plainSleeves: 'tale_crvoid', gloves: 0x101013, eyes: 0x101010, mask: 'crpixel' },
    { id: 'crminer', name: 'The Rig Miner', price: 1350, crypto: true, isNew: true, body: 'm', top: [0x26282c, 'tale_crvest:#f07818'], legs: [0x2c2e34, 'camo'], shoes: 0x1a1612, skin: 0xd0a080, hair: [0x3a2818, 'short'], sleeves: 'long', plainSleeves: true, gloves: 0x2a2420, eyes: 0x5a7a8a, mask: 'crhelmet', adorn: ['crfans', 'crsoot'] },
    { id: 'crwhale', name: 'The Whale', price: 1450, crypto: true, isNew: true, body: 'f', top: [0x09090c, 'tale_crorca:#d8a83c'], legs: [0x0a0a0d, 'tale_crhide'], shoes: 0x08080a, skin: 0xe4c4b0, hair: [0xd4d8de, 'tuckwave'], sleeves: 'long', plainSleeves: 'tale_crhide', gloves: 0x0c0c0f, eyes: 0x8a6a2a, lips: 0x6a1420, mask: 'crvisor', adorn: ['crblackfur', 'crgoldknux', 'crchainblk'] },
    { id: 'crwidow', name: 'Margin Called', price: 1300, crypto: true, isNew: true, body: 'f', top: [0x16121a, 'tale_crgown'], legs: [0x1a141c, 'plain'], skirt: 0x16121a, skirtLen: 0.8, skirtPat: 'tale_crfallskirt', shoes: 0x100c10, skin: 0xe8d4cc, hair: [0x8a7a60, 'victoryrolls'], sleeves: 'long', plainSleeves: true, eyes: 0x6a7a8a, lips: 0x9a0c18, adorn: ['eyeliner', 'crreceiver'] },
    { id: 'crrented', name: 'Rented by the Hour', price: 1300, crypto: true, isNew: true, body: 'f', top: [0xe07ab0, 'tale_crfur'], legs: [0xe8c4ac, 'plain'], skirt: 0x18141c, skirtLen: 0.3, skirtPat: 'pleats', shoes: 0xf0d060, skin: 0xe0ac88, hair: [0xe8d49a, 'longstraight'], sleeves: 'long', plainSleeves: 'tale_crfur', eyes: 0x4a90b0, lips: 0xd84a80, mask: 'crshades', adorn: ['crtags', 'crchaineth'] },
  );

  // ---------- Collections: every outfit, headgear and back item belongs to one; the Wardrobe and the Shop are sorted by them ----------
  // (Emo and Emo × Gothic are part of Gothic now: their own flags only remain so old code and saves keep working)
  SS.COLLECTIONS = [
    { id: 'crypto', name: 'Exit Liquidity', cls: 'crypto', isNew: true, tip: 'They were all going to be rich by Friday. The Guru still sells the course, the Whale sold first, somebody is wearing the rug, and the Bag Holder is wearing a barrel. Nothing here is worth anything.' },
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
  SS.colOf = (it) => (it.prestige ? 'prestige' : it.crypto ? 'crypto' : it.tale ? 'tale' : it.ward ? 'ward' : it.menacing ? 'menacing' : it.carnival ? 'carnival' : it.gothic || it.emo || it.emogoth ? 'gothic' : it.sinister ? 'sinister' : it.nightmare ? 'nightmare' : it.anime ? 'anime' : 'everyday');

  // ---------- Look-alikes ----------
  // There used to be 547 outfits, and more than half of them were another one in a different colour or with a different print. What looked the
  // same is one thing now: the old id, what it became, and what it cost (SS.Save.load hands both over). Colourways were called <outfit>_<colour>.
  SS.MERGED = {
    outfits: {
      hunter: ['soldier', 300], guard: ['officer', 420], garageband: ['roadie', 380], delivery: ['trucker', 340], skaterboy: ['skater', 420], bookworm: ['skater', 400], commuter: ['babysitter', 340], mourner: ['lastportrait', 880],
      goth: ['lacelament', 560], nightshift: ['laundryday', 380], picnic: ['sunnyday', 450], lonewolf: ['gakuran', 800], rivalkid: ['starboy', 650], mochi: ['starboy', 760], nekobuns: ['sailor', 820], idol: ['starlit', 700],
      idolstage: ['strawberry', 650], bunbun: ['strawberry', 780], ojou: ['strawberry', 850], mintpop: ['strawberry', 760], starlight: ['strawberry', 820], sackhead: ['scarecrow', 1000], nightterror: ['heartbreak', 1150], dreamer: ['paralysis', 1200],
      bonbon: ['static', 1250], sleepwalker: ['lucid', 1150], dreamwalker: ['lucid', 1200], sadsong: ['heartbreak', 950], brokenrecord: ['heartbreak', 950], ghostnote: ['heartbreak', 950], lightsout: ['heartbreak', 1000], gravewire: ['heartbreak', 1050],
      deadsignal: ['static', 1000], ashenhymn: ['punk', 1100], nocturne: ['heartbreak', 1100], velvetghoul: ['count', 1250], gravepunk: ['punk', 1150], nightbat: ['heartbreak', 1100], roseprince: ['heartbreak', 1150], sweetmisery: ['paperhearts', 1000],
      cassettetears: ['nightlight', 1000], spiderlullaby: ['nightlight', 1050], moonmoth: ['nightlight', 1050], bloodorchid: ['nightlight', 1100], hollowheart: ['nightlight', 1050], ravenwaltz: ['velvetcrush', 1050], poisonkiss: ['nightlight', 1100], lastdance: ['nightlight', 1050],
      wilted: ['nightlight', 1050], midnightmail: ['nightlight', 1050], frostbite: ['velvetcrush', 1100], bathaunt: ['nightlight', 1150], gravrose: ['doll', 1300], nightrose: ['nightlight', 1100], velvetdoll: ['nightlight', 1200], moonlace: ['nightlight', 1050],
      batbow: ['nightlight', 1100], lilacghost: ['nightlight', 1050], cleaner: ['heartbreak', 1200], butcherboy: ['scarecrow', 1200], rabbitboy: ['rabbit', 1250], hangman: ['headsman', 1250], weepingsaint: ['saint', 1350], staglord: ['stag', 1400],
      puppet: ['roadie', 1200], ghostlad: ['paralysis', 1100], flagellant: ['acolyte', 1250], stalkerette: ['nightlight', 1200], dollface: ['nightlight', 1250], blindchoir: ['nightlight', 1200], hollowgirl: ['nightlight', 1250], redchapel: ['nightlight', 1250],
      ashwidow: ['nightlight', 1300], sewn: ['seamstress', 1250], abbess: ['sister', 1300], dollface2: ['doll', 1250], lullaby: ['nightlight', 1150], mayqueen: ['lamb', 1300], barker: ['strongman', 900], balloonboy: ['clown', 900],
      jester: ['fool', 950], carny: ['strongman', 950], postergirl: ['ringgirl', 950], popcorn: ['ringgirl', 900], cottoncandy: ['ticket', 950], barbwire: ['heartbreak', 1150], grinkid: ['nightcaller', 1150], staticboy: ['nightcaller', 1100],
      stray: ['insomniac', 1150], deadair: ['smilewider', 1200], peekaboo: ['smilewider', 1150], livewire: ['smilewider', 1300], sweetsting: ['smilewider', 1150], steeltoe: ['rocker', 1200], w13shock: ['w13volt', 1200], w13orderly: ['w13doctor', 1100],
      w13escapee: ['w13patient', 1200], w13scream: ['w13wanderer', 1200], w13shorn: ['w13wanderer', 1200],
    },
    gear: { ribbon: ['bigbow', 220], tallbunny: ['bunnyears', 300], demonhorns: ['horns', 400], halo: ['brokenhalo', 750], headset: ['headphones', 260], wolfears: ['catears', 300], barbed: ['thorns', 540], veil: ['pillbox', 480], hachimaki: ['bandage', 200], flowercrown: ['briarcrown', 340] },
    back: { batwings: ['hellwings', 750], bonewings: ['hellwings', 900] },
    wskins: { rosary: 'nocturne', lace: 'sixfeet', omen: 'soulreaver', mouthful: 'watcher', macaron: 'lovestruck', wraith: 'banshee', stardust: 'starchart', biohazard: 'meltdown', rime: 'glacier', cinder: 'inferno', hellforged: 'inferno' }, // (from a chest)
  };
  SS.nowId = (kind, id) => { // what somebody who still says the old name wears today
    const M = SS.MERGED[kind] || {}, on = (i) => (M[i] ? (Array.isArray(M[i]) ? M[i][0] : M[i]) : i); if (kind !== 'outfits' || !id || !id.includes('_') || SS.OUTFITS.some((o) => o.id === id)) return on(id);
    return on(id.split('_')[0]);
  };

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
    { id: 'welder',    name: 'Welding Mask',   price: 560, icon: '🛠️', zone: 'full' },
    { id: 'tophat',    name: 'Top Hat',        price: 600, icon: '🎩', gothic: true },
    { id: 'skullmask', name: 'Bone Mask',      price: 640, icon: '💀', nightmare: true, zone: 'face' },
    { id: 'pumpkin',   name: 'Jack-o\'-Lantern', price: 680, icon: '🎃', nightmare: true, zone: 'full' },
    { id: 'riot',      name: 'Riot Helmet',    price: 720, icon: '🛡️', zone: 'full' },
    { id: 'nvg',       name: 'Night Vision',   price: 820, icon: '🟢', zone: 'full' },
    { id: 'bigbow',      name: 'Big Bow',        price: 260, icon: '🎀', anime: true },
    { id: 'bunnyears',   name: 'Bunny Ears',     price: 300, icon: '🐰', anime: true },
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
    { id: 'foxmask',  name: 'Fox Mask',      price: 450, icon: '🦊', anime: true, zone: 'full' },
    { id: 'onimask',  name: 'Oni Mask',      price: 650, icon: '👹', anime: true, zone: 'full' },
    { id: 'goggles',  name: 'Sky Goggles',   price: 420, icon: '🥽', anime: true },
    { id: 'sakura',   name: 'Sakura Pin',    price: 160, icon: '🌸', anime: true },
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
    { id: 'crlasers',  name: 'Laser Eyes',      price: 640, icon: '🔴', crypto: true, isNew: true, zone: 'face' },
    { id: 'crcoins',   name: 'Coin Halo',       price: 720, icon: '🪙', crypto: true, isNew: true },
    { id: 'crwhalehead', name: 'Whale Head',    price: 880, icon: '🐋', crypto: true, isNew: true, zone: 'full' },
    { id: 'crpixelhead', name: 'Voxel Skull',   price: 840, icon: '💀', crypto: true, isNew: true, zone: 'full' },
    { id: 'nightcap',      name: "Grandmother's Nightcap", price: 420, icon: '🛌', tale: true, isNew: true },
    { id: 'nightcapblack', name: "Grandmother's Black Nightcap", price: 420, icon: '🛌', tale: true, isNew: true },
    { id: 'nightcapgray',  name: "Grandmother's Gray Nightcap",  price: 420, icon: '🛌', tale: true, isNew: true },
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
    { id: 'mothwings', name: 'Moth Wings',      price: 800,  icon: '🦋', sinister: true, wings: true },
    { id: 'ravenwings', name: 'Raven Wings',    price: 850,  icon: '🪶', gothic: true, wings: true },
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
    { id: 'crrig',    name: 'Mining Rig',       price: 860,  icon: '🖥️', crypto: true, isNew: true },
    { id: 'crchart',  name: 'The Chart',        price: 780,  icon: '📉', crypto: true, isNew: true },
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
    { id: 'chaos',    name: 'Chaos',       icon: '🎲', coins: 1.6,  desc: 'Everything goes wrong, all the time. New curses every wave, up to three at once, and every few seconds something else: they dance, it rains people, left is right, the floor cooks you, your gun fires by itself. More of them, less rest.' },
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
    { id: 'grave',    name: 'Be the Dead', icon: '⚰', coins: 0, isNew: true, unranked: true, grave: true, noForge: true, desc: 'One of you is the dead and sends the horde from above. The others have to live until six. Alone, you are the dead, against three.' }, // (js/grave.js)
    { id: 'tied',     name: 'Do Us Part',  icon: '⛓', coins: 1.6, isNew: true, online: true, desc: 'Online only, two to four players. You are chained together at the wrist, and the chain is the weapon: pull it tight and walk it through them, run apart and it cracks. Every wave takes a link away.' }, // (js/chained.js)
    { id: 'custom',   name: 'Custom',      icon: '✎', coins: 0, custom: true, unranked: true, desc: 'Your own rules: how fast they are, how many, how heavy you are, what you hold.' }, // (js/custom.js)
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
    hellfire: { name: 'Hellfire Skull',  wonder: 'skull', map: 'hellmouth', color: 0xff6a1a, dmg: 280, rpm: 90,  auto: false, mag: 6,  reserve: 36,  reload: 3.0, spread: 0, recoil: 0.05,  range: 40, pellets: 1, pen: 1, sound: 'w_skull', desc: 'Screaming skulls that explode and set them ablaze' },
    cryo:     { name: 'Cryo Lance',      wonder: 'frost', map: 'ravenmoor', color: 0x9fe8ff, dmg: 190, rpm: 120, auto: false, mag: 8,  reserve: 48,  reload: 2.8, spread: 0, recoil: 0.03,  range: 40, pellets: 1, pen: 1, sound: 'w_frost', desc: 'Freezing bolts that turn the dead to ice, then shatter them' },
    deadair:  { name: 'Dead Air',        wonder: 'wave',  map: 'nattmark',  color: 0xe8dcb8, dmg: 240, rpm: 70,  auto: false, mag: 6,  reserve: 36,  reload: 3.0, spread: 0, recoil: 0.05,  range: 18, pellets: 1, pen: 1, sound: 'w_wave', desc: 'A broken shortwave radio that screams a wall of static through everything in front of you' },
    silentnight: { name: 'Silent Night', wonder: 'frost', map: 'kaltenberg', color: 0xd8ecff, dmg: 200, rpm: 110, auto: false, mag: 8, reserve: 48, reload: 3.0, spread: 0, recoil: 0.03, range: 40, pellets: 1, pen: 1, sound: 'w_lullaby', desc: 'A cracked music box on a pistol grip. Its lullaby freezes the dead where they stand, then shatters them' },
    lure:     { name: 'Abyssal Lure',    wonder: 'orb',   map: 'hadal',     color: 0x4affd8, dmg: 270, rpm: 110, auto: false, mag: 8,  reserve: 48,  reload: 2.6, spread: 0, recoil: 0.03,  range: 40, pellets: 1, pen: 1, sound: 'w_orb',   desc: 'A speargun with the glowing lure of something from the trench growing out of it. The lights it fires hunt the dead and burst' },
    banshee:  { name: 'Banshee Whistle', wonder: 'steam', map: 'bayou',     color: 0xb8f0d0, dmg: 250, rpm: 70,  auto: false, mag: 6,  reserve: 36,  reload: 3.0, spread: 0, recoil: 0.05,  range: 18, pellets: 1, pen: 1, sound: 'w_steam', desc: 'A three-chime steam whistle torn off a riverboat and bolted to a little boiler you carry on your arm. It screams like the boat it came from, and the steam sends the dead reeling back blind' },
    partycrash: { name: 'Party Crasher', wonder: 'balloon', map: 'carnival', color: 0xff5aa8, dmg: 240, rpm: 100, auto: false, mag: 6, reserve: 42, reload: 2.8, spread: 0, recoil: 0.035, range: 36, pellets: 1, pen: 1, sound: 'w_balloon', desc: 'A brass helium tank with a clown horn for a barrel. Balloons tie themselves to the dead, carry them up and pop in a blast of confetti' },
    rookery:  { name: 'The Rookery',     wonder: 'crow',  map: 'harvest',   color: 0xffa838, dmg: 220, rpm: 75,  auto: false, mag: 5,  reserve: 35,  reload: 2.8, spread: 0, recoil: 0.04,  range: 30, pellets: 5, pen: 1, sound: 'w_crow', desc: 'A birdhouse off the farmhouse wall, nailed to a gun. Shake it and five crows come out of the little door. They go for the eyes, and when one of the dead goes down they pick another' },
    lasttrain: { name: 'The Last Train', wonder: 'train', map: 'tasogare',  color: 0xff4a30, dmg: 560, rpm: 48,  auto: false, mag: 3,  reserve: 21,  reload: 3.2, spread: 0, recoil: 0.05,  range: 24, pellets: 1, pen: 99, sound: 'w_train', desc: 'The stationmaster\'s signal lamp on a length of crossing barrier. Where you aim it a level crossing lays itself across the floor, the bells ring, and the 00:13 comes through whatever is standing there' },
    orrery:   { name: 'The Orrery',      wonder: 'sun',   map: 'gakuen',    color: 0xffd890, dmg: 330, rpm: 60,  auto: false, mag: 4,  reserve: 24,  reload: 3.0, spread: 0, recoil: 0.04,  range: 30, pellets: 1, pen: 1, sound: 'w_sun', desc: 'The astronomy club\'s telescope with a brass orrery screwed on top. It fires a small sun that hangs in the air and pulls everything in, while its planets go round and round straight through them. Then it goes out' },
    undertow: { name: 'The Undertow',    wonder: 'pool',  map: 'gehenna',   color: 0xd01020, dmg: 240, rpm: 65,  auto: false, mag: 4,  reserve: 28,  reload: 2.8, spread: 0, recoil: 0.045, range: 30, pellets: 1, pen: 1, sound: 'w_pool', desc: 'A heart still beating in what is left of its ribs. Every beat it spits becomes a pool of blood, and the hands that come up out of it take hold of the dead and pull them under' },
    glassblower: { name: 'The Glassblower', wonder: 'tube', map: 'vesper', color: 0xff4a8a, dmg: 150, rpm: 130, auto: false, mag: 6, reserve: 42, reload: 2.7, spread: 0, recoil: 0.03, range: 40, pellets: 1, pen: 1, sound: 'w_tube', desc: 'The torch that bent every sign in Saint Vesper. It plants glass tubes that stand where they land and stay lit, and between each one and the next a line of neon burns. Fence them in: whatever walks through the line comes out in two' },
    blownfuse: { name: 'Blown Fuse', wonder: 'chain', map: 'juniper', color: 0xff6a4a, dmg: 320, rpm: 150, auto: false, mag: 12, reserve: 72, reload: 3.0, spread: 0, recoil: 0.025, range: 32, pellets: 1, pen: 1, sound: 'w_chain', desc: 'Forty feet of Christmas lights wound round a car battery. What comes out jumps from one of the dead to the next, red, green, gold and blue, and they all light up' },
    buglamp: { name: 'The Bug Lamp', wonder: 'orb', map: 'slackwater', color: 0xa468ff, dmg: 270, rpm: 115, auto: false, mag: 8, reserve: 48, reload: 2.7, spread: 0, recoil: 0.03, range: 40, pellets: 1, pen: 1, sound: 'w_orb', desc: 'The blue light off the motel porch, wired to a car battery and carried by its hook. Everything it ever killed is still in there. It lets the moths out one at a time, they go for the dead, and they burst' },
    calliope: { name: 'The Calliope', wonder: 'note', quest: 'carnival', color: 0xffd040, dmg: 150, rpm: 300, auto: true, mag: 30, reserve: 180, reload: 3.2, spread: 0, recoil: 0.02, range: 40, pellets: 1, pen: 1, sound: 'w_note', desc: 'A steam organ you wear on a strap. It plays the carousel tune: every note hunts a zombie, bursts and leaves it dancing' },
    // The odd ones: no map of their own, any Mystery Box can give them (js/oddguns.js)
    jackpot:    { name: 'The Jackpot',      wonder: 'slot',  odd: true, color: 0xffc83c, dmg: 330, rpm: 88,  auto: false, mag: 8,  reserve: 56,  reload: 2.6, spread: 0, recoil: 0.045, range: 32, pellets: 1, pen: 1, sound: 'w_slot',  desc: 'A slot machine with a barrel. What the three reels stop on is what comes out next: cherries go off, bells stun, skulls go looking for heads, and three sevens pay out to everybody in the room' },
    saycheese:  { name: 'Say Cheese',       wonder: 'photo', odd: true, color: 0xf4f0ff, dmg: 320, rpm: 56,  auto: false, mag: 6,  reserve: 42,  reload: 2.6, spread: 0, recoil: 0.02,  range: 18, pellets: 1, pen: 99, sound: 'w_photo', desc: 'An instant camera. Whoever is in the picture has to hold still for it, and when the picture is finished so are they. The more of them fit in, the worse it gets' },
    deadbeat:   { name: 'Dead Beat',        wonder: 'vinyl', odd: true, color: 0xff2a4a, dmg: 135, rpm: 240, auto: false, mag: 16, reserve: 128, reload: 2.4, spread: 0, recoil: 0.02,  range: 40, pellets: 1, pen: 2, sound: 'w_vinyl', desc: 'A record player that throws its records. Shoot on the beat: every hit on time makes the next one harder and puts another instrument in the song. Miss it and the band goes home' },
    claw:       { name: 'The Claw',         wonder: 'claw',  odd: true, color: 0xff4aa0, dmg: 560, rpm: 50,  auto: false, mag: 5,  reserve: 35,  reload: 2.8, spread: 0, recoil: 0.02,  range: 26, pellets: 1, pen: 3, sound: 'w_claw',  desc: 'The claw machine from the arcade. It comes down where you point, takes up to three of them up with it and lets go. Now and then it drops a prize, and now and then it just drops one' },
    dearjohn:   { name: 'Dear John',        wonder: 'type',  odd: true, color: 0xf0e0c0, dmg: 58,  rpm: 540, auto: true,  mag: 60, reserve: 360, reload: 2.9, spread: 0, recoil: 0.0045, range: 55, pellets: 1, pen: 1, sound: 'w_type',  desc: 'A typewriter that shoots. Every bullet types one letter of a letter, every end of a line sweeps the room, and when the letter is finished it goes out to everybody at once' },
    catchofday: { name: 'Catch of the Day', wonder: 'hook',  odd: true, color: 0x9ad8ff, dmg: 1400, rpm: 62, auto: false, mag: 6,  reserve: 48,  reload: 2.5, spread: 0, recoil: 0.03,  range: 30, pellets: 1, pen: 1, sound: 'w_hook',  desc: 'A fishing rod. Hook one of them, reel it in through all the others and see what it weighs. There is a record to beat' },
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
    // the odd ones (js/oddmelee.js)
    yoyo:     { name: 'Walk the Dog',   melee: true, odd: true, color: 0xff5a4a, price: 900,  dmg: 135, swing: 0.45, reach: 6,   arc: 0.5,  hits: 9, kb: 1.5, head: 0.3,  limbs: 0.45, slow: 1.06, rpm: 130, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blade', desc: 'A bladed yo-yo on a dog leash. It cuts on the way out and on the way back. Press fire again just as it lands in your hand: five clean catches and it goes all the way round' },
    carousel: { name: 'The Carousel',   melee: true, odd: true, color: 0xffcf8a, price: 1400, dmg: 165, swing: 0.5,  reach: 3,   arc: -1,   hits: 9, kb: 5,   head: 0.4,  limbs: 0,    slow: 0.98, rpm: 120, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_heavy', heavy: true, desc: 'A horse\'s head off a merry-go-round, on a chain. Hold fire and it goes round, faster and faster. Let go and it flies' },
    encore:   { name: 'The Encore',     melee: true, odd: true, color: 0xff7a3a, price: 1200, dmg: 175, swing: 0.5,  reach: 2.4, arc: 0.35, hits: 3, kb: 3,   head: 0.3,  limbs: 0.35, slow: 1.02, rpm: 120, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_heavy', heavy: true, desc: 'A guitar with an axe for a body. Every hit plays a chord. Do not let the song stop: the eighth hit is the solo' },
    shears:   { name: 'Snip Snap',      melee: true, odd: true, color: 0xff8a9a, price: 1100, dmg: 150, swing: 0.44, reach: 2.35, arc: 0.42, hits: 2, kb: 0.5, head: 0.3, limbs: 0.45, slow: 1.05, rpm: 136, auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blade', desc: 'Tailor\'s shears as long as your arm. Once there is a dotted line across a throat, cut along it. Every head gives you a little health and makes the next cut quicker' },
    stopsign: { name: 'Full Stop',      melee: true, odd: true, color: 0xff3a30, price: 1300, dmg: 150, swing: 0.62, reach: 2.65, arc: 0.2, hits: 4, kb: 0,   head: 0.3,  limbs: 0,    slow: 0.98, rpm: 97,  auto: true, mag: 0, reserve: 0, reload: 0, spread: 0, recoil: 0, range: 2, pellets: 1, pen: 1, sound: 'm_blunt', heavy: true, desc: 'A stop sign, and they do. Whoever it hits stands still in the middle of what they were doing, and every third swing sends them off. It tells you how far' },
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
    yoyo: 'Cerberus', carousel: 'Fourth Horseman', encore: 'Swan Song', shears: 'The Third Sister', stopsign: 'Dead End',
    jackpot: 'The House Always Wins', saycheese: 'Last Picture', deadbeat: 'Flatline', claw: 'The Long Arm', dearjohn: 'Last Will', catchofday: 'Leviathan',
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
  SS.WALLBUYS = { slackwater: ['cleaver', 'machete', 'chainsaw', 'shears'], juniper: ['bat', 'axe', 'chainsaw', 'stopsign'], vesper: ['crowbar', 'pipe', 'chainsaw', 'encore'], gakuen: ['katana', 'bat', 'chainsaw'], tasogare: ['cleaver', 'katana', 'chainsaw', 'shears'], carnival: ['machete', 'bat', 'chainsaw', 'carousel'], harvest: ['axe', 'sledge', 'chainsaw', 'yoyo'], mansion: ['axe', 'machete', 'chainsaw', 'shears'], school: ['bat', 'crowbar', 'chainsaw', 'yoyo'], forest: ['axe', 'machete', 'chainsaw', 'stopsign'], town: ['sledge', 'bat', 'chainsaw', 'stopsign'], sakura: ['katana', 'bat', 'chainsaw', 'encore'], abattoir: ['cleaver', 'sledge', 'chainsaw', 'shears'], asylum: ['crowbar', 'machete', 'chainsaw', 'shears'], hellmouth: ['scythe', 'sledge', 'chainsaw', 'carousel'], gehenna: ['cleaver', 'axe', 'chainsaw', 'encore'], ravenmoor: ['axe', 'crowbar', 'chainsaw', 'carousel'], nattmark: ['pipe', 'axe', 'chainsaw', 'stopsign'], kaltenberg: ['axe', 'sledge', 'chainsaw', 'carousel'], hadal: ['crowbar', 'cleaver', 'chainsaw', 'yoyo'], bayou: ['machete', 'pipe', 'chainsaw', 'encore'] };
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
  SS.BOX = { cost: 950, pool: { revolver: 3, smg: 3, shotgun: 3, rifle: 3, lmg: 2, dbarrel: 3, sniper: 2, battle: 2, jackpot: 0.9, saycheese: 0.9, deadbeat: 0.9, claw: 0.9, dearjohn: 0.9, catchofday: 0.9 }, wonder: 1.5 };
  // Shockwave ability per perk level: blast radius, damage, cooldown
  SS.PULSE = [null, { r: 4.2, dmg: 70, cd: 40 }, { r: 5.6, dmg: 120, cd: 32 }, { r: 7, dmg: 190, cd: 24 }];

  // ---------- Maps ----------
  // # wall   . floor   P player   G zombie spawn grave   F weapon loot   H ammo/medkit
  // L light   d school desk   T tree   S shrine gate
  SS.MAPS = [
    {
      id: 'mansion', name: 'Hollow Manor', stars: 1, unlock: 0, hpMul: 1,
      desc: 'Seven rooms, seven bells, and nobody left to answer them. The Hollow family still walks both floors of the house: hall, wings, garden and observatory.',
      theme: { style: 'manor', wall: 'manor', floor: 'wood', fog: 0x140a0a, fogNear: 6, fogFar: 60, sky: 0xd0a080, ambient: 1, lamp: 0xffa860, nearSpawns: true },
      // , indoors  . the garden  h walls  ^ stairs  O a paid door  Q a wall that is only plaster
      // C column  t the long table  B sideboard  U piano  s sofa  K bookcase  Y plant bed  x gravestone  N kitchen range  y bed  W wardrobe
      // A bathtub  D the master's desk  R telescope  Z wine rack  X tomb  E barrels  r rocking horse   (the rooms themselves: js/manor.js)
      grid: [
        '##############################################',
        '#h,B,,,,,EGh...hhh...............hhhhhhhhhhhh#',
        '#hB,,,,,,,,h.G..........T....GF..hhhhhhhhhhhh#',
        '#h,,,,,,,,,h........x......x..x..hhhhhhhhhhhh#',
        '#h,,,NNN,,,O..T...x...x........G.hhhhhhhhhhhh#',
        '#h,,,,,,,,,h....x...G....x.......hhhhhhhhhhhh#',
        '#h,,,,,,,,Bh?.....x.......x.T.hhhhhhhhhhhhhhh#',
        '#hG,,,,,,H,h..................hhh,,,,,,,,,Ghh#',
        '#hhhhh,hhhhhhhhhhhhhhhOOhhhhhhh,,,,,Y,,,,,,hh#',
        '#hhhG,,,,,,,,,GhG,,,,,,,,,,,,G,,,Y,,,,,,Y,,hh#',
        '#hhh,,,,,,,,,d,,,,,,,,,,,,,,,,,,,,,,,,,,,,,hh#',
        '#hhh,,KKK,,,,,,hhh,hhhhhhhh,hhhH,,Y,Y,Y,,,,hh#',
        '#hhh,,,,,,,KK,,hhhOhh^^^^hhOhhh,,,,,,,,,,,,hh#',
        '#hhh,,KKK,,,,,,hh,,,,,,,,,,,Ghh,,,,,Y,,,,F,hh#',
        '#hhh,,,,,,,KK,Hhh,,,,,,,,,,,,hh,,Y,,,,,,Y,,hh#',
        '#hhh,,,,,,,,,,,hh,,C,,,,,,C,,hh,,,,,,,,,,,,hh#',
        '#hhh,F,,,,,,,,?hh,,,,,,,,,,,,hhG,,,,,,,,,,Ghh#',
        '#hhhhhhhhOhhhhhhhF,,,,,,,,,,,hhhhhhhOhhhhhhhh#',
        '#hhhG,,,,,,,,B,,h,,C,,,,,,C,Hh,,,,,,,,,,,Ghhh#',
        '#hhh,?,,,,,,,,,Hh,,,,,,,,,,,,hH,s,,,,,,,?,hhh#',
        '#hhh,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,hhh#',
        '#hhh,,,tttttt,,,,,,,,,P,,,,,,,,,,,,,U,,,,,hhh#',
        '#hhh,,,,,,,,,,,,h,,C,,,,,,C,,h,,,,,,,,,,s,hhh#',
        '#hhh,,,,,,,,,,,,h,,,,,,,,,,,,h,,,d,,,,,,,,hhh#',
        '#hhh,BB,,,,,,,,GhG,,,,,,,,,,GhG,,,,,,,,,,Ghhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhW,,,,,Gh,A,,Ghhhhhhhhhhhhhh,F,,,,,,,,,Ghhh#',
        '#hh,,y,,,,h,,,,,hhhhhhhhhhhhhhK,,,,,D,,,,,hhh#',
        '#hhF,,,,y,h,,,,,hhhhhhhhhhhhhh,,,,,,,,,,,Khhh#',
        '#hh,r,,,,WhH,,,WhG,,,,,,,,,,Gh,,,,,,,,,s,,hhh#',
        '#hhhhh,hhhhhh,hhh,,s,,,,,,s,,hhhh,hhhhhhhhhhh#',
        '#hhh,,,,,,,,,,,GO,,,,,,,,,,,,O,,,,,,,,,,,,,hh#',
        '#hhh,,,,,,,,,,,,OC,,,,,,,,,,CO,,,,,,,,,,,HGhh#',
        '#hhhhhhh,hhhhhhhh,,,,,,,,,,,,hhhhhhhhOhhhhhhh#',
        '#hh,,,,,,,,,,,,hh,,,,,,,,,,,,hh,,,,,,,,,,,,hh#',
        '#hh,,?,,,,,,,,Hhhhhhh^^^^hhhhhh,,,,,,,,,,d,hh#',
        '#hhW,,,,,,,,,,WhhhhhhhhhhhhhhhhW,,,,,,,,,,,hh#',
        '#hh,,,,,,,,,,,,hhhhhhhhhhhhhhhh,,,,,R,,,,,,hh#',
        '#hh,s,,,,,,,d,,hhhhhhhhhhhhhhhh,,,,,,,,,,,Fhh#',
        '#hh,,,,,yy,,,,,hhhhhhhhhhhhhhhh,,,,,,,,,,,,hh#',
        '#hhG,,,,,,,,,,Ghhhhhhhhhhhhhhhh,,,?,,,,,,,,hh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhG,,,,,,,,,,Ghh#',
        '##############################################',
      ],
      doors: [ // [column, row, price, name, the area it belongs to: paid once, all of its doors open]
        [9,17,750,"Library","The North Rooms"],
        [18,12,750,"Servants' Passage","The North Rooms"],
        [27,12,750,"Servants' Passage","The North Rooms"],
        [36,17,750,"Conservatory","The North Rooms"],
        [22,8,1000,"Garden Doors","The Garden"],
        [23,8,1000,"Garden Doors","The Garden"],
        [11,4,1000,"Scullery","The Garden"],
        [16,33,1000,"West Wing","The Wings"],
        [16,34,1000,"West Wing","The Wings"],
        [29,33,1000,"East Wing","The Wings"],
        [29,34,1000,"East Wing","The Wings"],
        [37,35,1250,"Observatory","The Observatory"],
      ],
      links: [[21,12,21,37,"u"],[22,12,22,37,"u"],[23,12,23,37,"u"],[24,12,24,37,"u"]],
      stash: [],
      perkSpots: [[17,20],[28,16],[8,18],[37,18],[4,14],[31,14],[10,3],[20,31],[13,30],[40,31],[42,41],[5,42]],
      low: { C: [3.2, 0.5], t: [0.95, null], B: [1.0, null], U: [1.2, 0.9], s: [0.85, null], d: [0.8, 0.6], K: [2.8, null], Y: [1.0, 0.9], x: [1.0, 0.5], N: [1.0, null], y: [0.7, null], W: [2.1, null], A: [0.7, 0.85], D: [0.85, 0.9], R: [2.0, 0.7], Z: [2.0, null], X: [1.0, null], E: [0.95, 0.7], r: [0.9, 0.5] },
    },
    {
      id: 'school', name: 'Midnight School', stars: 2, unlock: 5, hpMul: 1.1,
      desc: 'Every blackboard writes by itself after midnight. Do as you are told and you get a gold star. Unlocks at wave 5.',
      theme: { style: 'midnight', wall: 'school', floor: 'tile', fog: 0x080c12, fogNear: 6, fogFar: 56, sky: 0x9098b0, ambient: 1, lamp: 0xffd890, nearSpawns: true },
      // , indoors  . the courtyard  h walls  ^ stairs  O a paid door  Q bricked up   (the rooms themselves: js/midnight.js)
      // d a pupil's desk  D a teacher's desk  K bookshelf  T trophy case  S the founder  b bench  n globe  t long table  V serving counter  U piano  a music stand  e easel
      // C cabinet  q dead tree  W the old bell  s bleachers  v vaulting horse  M mats  l reading table  L lab bench  c armchair  R boiler  m mop bucket  x changing bench  u the pool  i lifeguard's chair
      grid: [
        '########################################################',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhG,,,,,,,,,,,,,,Ghh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh,,H,,,,,,,,,,,,,hh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh,,,,,,,,,,,,,,F,hh#',
        '#hhhhhhhhhhhhhhhhhhhhG............Ghhs,,,,,,,,,,,,,,,hh#',
        '#hhhhhhhhhhhhhhhhhhhh.H...........bhhs,,,,,,,,,,v,,,,hh#',
        '#hhhhhhhhhhhhhhhhhhhh............F.hhs,,,,,,,,,,,,,,,hh#',
        '#hhG,,,,,,ChG,,,,,,nh..q...........OO,,,,,,,,,,,,,,,,hh#',
        '#hh,U,,,,,,h,,,,,,F,h..............OO,,,,,,,,,,,,,,,,hh#',
        '#hh,,,,,,,,h,,e,,e,,h.......W......hh,,,,,,,,,,,,,,,,hh#',
        '#hh,,,a,a,,,,,,,,,,,O............?.hhs,,,,,,,,,,,,,,,hh#',
        '#hh,,,,,,,,h,,,,,,,,h..............hhs,,,v,,,,,,,,,,,hh#',
        '#hh,,,a,a,,h,,e,,e,,hb..........q..hhs,,,,,,,,,,,,,,Ghh#',
        '#hh,F,,,,,,hK,,,,,,,h..............hh,,?,,,,,,,,,,MM,hh#',
        '#hhG,,,,,HGh,H,,,,,GhG............GhhG,,,,,,,,,,,,,,,hh#',
        '#hhhhh,hhhhhhhh,hhhhhhhhhhhOOhhhhhhhhhhhhhhhOOhhhhhhhhh#',
        '#hhG,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,Ghh#',
        '#h^,?,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,?,^h#',
        '#hhG,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,Ghh#',
        '#hhhh,hhhhhhhhh,hhhhhhhhhhh,,,,hhhhhhhhhhhhhOOhhhhhhhhh#',
        '#hhhG,,,,,,,,hG,,,,,,hh,TT,,,,,,TTGhG,VVVV,,,,,,,,,,Ghh#',
        '#hhh,,,,,,D,,h,,,,,D,hh,,,,,,,,,,,,h,,,,,,,,,,,,,,,,,hh#',
        '#hhhK,d,d,d,,h,,d,d,,hh,,,H,,,,,,,,h,,,,,,,,,,,,,,,,,hh#',
        '#hhhK,,,,,,,,h,,,,,,,,,,,,,,,,,S,,,O,,t,,,t,,,t,,,t,,hh#',
        '#hhh,,d,d,d,,h,,d,d,Fhh,,,,,,,,,,?,O,,t,,,t,,,t,,,t,,hh#',
        '#hhh,H,,,,,,,,,,,,,,,hh,,,,,P,,,,,,h,,,,,,,,,,,,,,,F,hh#',
        '#hhh,,d,d,d,,h,,d,d,,h^,,,,,,,,,,,bh,?t,,,t,,,t,,,t,,hh#',
        '#hhhG,,,,,,,Ghn,,,,,Gh^G,b,,,,,,,,,hG,,,H,,,,,,,,,,,Ghh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhG,,,,,,,,,,,,,,,,KhC,,,,,,,D,,,,ChhKK,,,,,,,,,,,KKhh#',
        '#hh,,K,,,K,,,,K,,,K,,h,,,,,,,,,,,,,,hh,,,,,,,,,,,,,,,hh#',
        '#hh,,K,,,K,,,,K,,,K,,,,,L,,,L,,,L,,Ghh,,H,,,,D,,,,,F,hh#',
        '#hh,,,,l,,,,,,,,l,,,,h,,,,,,,,,,,,,,hh,,,,,,,,,,,,,,,hh#',
        '#hhKF,,,,,,,,,,,,,,H,hG,,,H,,,,,,F,ChhG,n,,c,,,c,,,,Ghh#',
        '#hhhhhhhhhh,,hhhhhhhhhhhhhhh,hhhhhhhhhhhhhhhhOhhhhhhhhh#',
        '#h^,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,^h#',
        '#hh,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,hh#',
        '#hhhh,hhhhhhhhhhhh,hhhhhhhh,,hhhhhhhhhhhhhhOhhhhhhhhhhh#',
        '#hhG,,,,,,,,,,,,,,,,,hh,,,,,,TT,,GhG,,,,,,,,,,,,,,,CChh#',
        '#hh,,,d,,d,,d,,d,,d,,hh,,,,,,,,,,,h,,H,,,,,,,,,,,,,,,hh#',
        '#hh,H,,,,,,,,,,,,,,F,h^,,,,,,,,,,,,,,,c,,,,,,,l,c,,,,hh#',
        '#hh,,,d,,d,,d,,d,,d,,h^,,?,,,,,,,,h,,,,,c,,,,,,,,,,F,hh#',
        '#hh,,,,,,,,,,,,,,,,,,hh,,,,,,,,,,,h,,?c,,,,,t,,,,,c,,hh#',
        '#hhG,,d,,d,,d,,d,,d,GhhGb,,,,,,b,GhG,,,,,,,,,,,,,,,,Ghh#',
        '########################################################',
      ],
      doors: [ // [column, row, price, name, the area it belongs to: paid once, all of its doors open]
        [44,21,750,"Canteen","The Canteen"],
        [45,21,750,"Canteen","The Canteen"],
        [35,25,750,"Canteen side door","The Canteen"],
        [35,26,750,"Canteen side door","The Canteen"],
        [27,17,750,"Courtyard","The Courtyard"],
        [28,17,750,"Courtyard","The Courtyard"],
        [20,12,750,"Art Room yard door","The Courtyard"],
        [44,17,1000,"Gymnasium","The Gymnasium"],
        [45,17,1000,"Gymnasium","The Gymnasium"],
        [35,9,1000,"Gym, back way","The Gymnasium"],
        [35,10,1000,"Gym, back way","The Gymnasium"],
        [36,9,1000,"Gym, back way","The Gymnasium"],
        [36,10,1000,"Gym, back way","The Gymnasium"],
        [45,37,1250,"Headmaster's Office","The Headmaster"],
        [43,40,1250,"Staff Room","The Headmaster"],
      ],
      links: [[22,28,22,43,"u"],[22,29,22,44,"u"],[2,19,2,38,"u"],[53,19,53,38,"u"]],
      stash: [],
      perkSpots: [[23,27],[33,29],[12,24],[36,24],[48,29],[3,13],[21,10],[52,8],[24,41],[13,36],[35,45],[47,32],[48,46],[41,3],[47,18]],
      low: { d: [0.77, 0.62], D: [0.8, null], K: [2.4, null], T: [2.0, null], S: [2.6, 0.8], b: [0.5, null], n: [1.1, 0.45], t: [0.76, null], V: [1.1, null], U: [1.3, 0.95], a: [1.2, 0.3], e: [1.7, 0.45], C: [2, null], q: [4, 0.4], W: [2.6, 1.0], s: [1.6, null], v: [1.2, 0.75], M: [0.9, null], l: [0.78, null], L: [0.92, null], c: [0.9, 0.55], R: [2.6, 1.05], m: [0.9, 0.4], x: [0.5, null], u: [0.36, null], i: [2, 0.6] },
    },
    {
      id: 'forest', name: 'Whispering Woods', stars: 3, unlock: 8, hpMul: 1.2,
      desc: 'A camp, a black lake, a fire tower and an oak you can walk into. Something white goes between the trees at night: follow it. Unlocks at wave 8.',
      theme: { style: 'woods', wall: 'forest', floor: 'grass', fog: 0x0a1416, fogNear: 6, fogFar: 56, sky: 0x88a8b0, ambient: 1, lamp: 0xffb070, nearSpawns: true },
      // h is forest you cannot walk through (js/woods.js grows the trees)  , under a roof  ^ stairs  O a paid gate
      // c campfire  a tent  l log to sit on  M standing stone  A altar  x gravestone  L timber  V the ranger's truck  i saw  b boat  R rock  T dead tree
      // y bed  D radio desk  S stove  t table  W locker  K shelves  m giant mushroom  d the fire finder
      grid: [
        '##########################################################',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh....hhhhhhhh#',
        '#hhhhhhhG......hhhhhhhhhhhhhhhhhhhhhhhhhhhT.....G..hhhhhh#',
        '#hhhhhh.......T..hhhhhhhhhhhhhhhhhhhhhhhh.....F.....hhhhh#',
        '#hhhhR..........hhhhhhhhhhH.....hxhhhhhh...........Rhhhhh#',
        '#hhhh..T........R.hhhhhhx....G.....hhhhhR............hhhh#',
        '#hhhh.....hhh....Ghhhhh.....M.......hhhh.G...hhh....Ghhhh#',
        '#hhh......hhh......hhh..........M..R.hO......hhh.....hhhh#',
        '#hhhG..H..h^h......O.....G.......G....O......h^h...T.hhhh#',
        '#hhhh...........F..O..............M.F.O..H...........hhhh#',
        '#hhhh..............O..................O..............hhhh#',
        '#hhhh.............hhhhG.M....A.......hhh............Rhhhh#',
        '#hhhhhR........T.hhhhh..............Ghhh.T........?..hhhh#',
        '#hhhhhh......?.hhhhhh.............M..hhhhh.GR.......hhhhh#',
        '#hhhhhh.....G.hhhhhhhh.x.G.......G...hhhhhh.......Ghhhhhh#',
        '#hhhhhh....hhhhhhhhhhh..........M....hhhhhhh......hhhhhhh#',
        '#hhhhh.....hhhhhhhhhhhh.....M......xhhhhhhhhhhOOOOhhhhhhh#',
        '#hhhhhG...hhhhhhhhhhhhhh..x..G.x.?.hhhhhhhhhhh....hhhhhhh#',
        '#hhhh.....hhhhhhhhhhhhhhhh.......hhhhhhhhhhh..?......hhhh#',
        '#hhhh....hhhhhhhhhhhhhhhhhh...hhhhhhhhhhhhh......VV.F.hhh#',
        '#hhhhOOOOhhhhhhhhhhhhhhhhhh...hhhhhhhhhhhh..LL........hhh#',
        '#hhhh....hhhhhhhhhhhhhhhhhhOOOhhhhhhhhhhhh..........i..hh#',
        '#hhhhh....hhhhhhhhhhhhhhhhh...hhhhhhhhhhhh.G.........Ghhh#',
        '#hhhhh......Ghhhhhhhhhhhhhh...hhhhhhhhh......H....LL..hhh#',
        '#hhhh.R.......hhhhhhhhhhhh..H.hhhhhhO.........L.....hhhhh#',
        '#hhhG.........Thhhhhhhhhhh....hhhh..O.......hhhhG.hhhhhhh#',
        '#hh...hhhh..?...hhhhhhhhh.....h.....O.....G.hhhhhhhhhhhhh#',
        '#hh..hhhhhhh....hhhhhhh...G.......G.O..hhh..hhhhhhhhhhhhh#',
        '#h...hhhhhhh...G.hhhhh...R.....R....Ohhhhh..hhhhhhhhhhhhh#',
        '#h..hhhhhhhhhb...hhhh.a...........hhhhhhhhh,hhhhhhhhhhhhh#',
        '#h..hhhh..........O.....?......a..Thhhh,y?,,,D,hhhhhhhhhh#',
        '#h..hhhhF.........O........c..........hH,,,,,,Ghhhhhhhhhh#',
        '#hhF.hhhhhhh......O..G...l...l........O,,,t,,,,hhhhhhhhhh#',
        '#hh..hhhhhhh....hhhhhh.F........H.....h,,,,,,,,hhhhhhhhhh#',
        '#hhG...hhhh....RhhhhhhR....P.....GhhhhhS,K,,F,Whhhhhhhhhh#',
        '#hhh...........Ghhhhhhhh......Ghhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhb........Hhhhhhhhhhhh...hhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhh.......hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhG,,,,,,,,hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh^hhhhhhhhhh#',
        '#hhh,,,,,,,H,hhhhhhhhhhhhhhhhhhhhhhhhhh,,,,,hh,hhhhhhhhhh#',
        '#hhh,,,,,,,,,hhhhhhhhhhhhhhhhhhhhhh,,,G,,,,,,,,,,hhhhhhhh#',
        '#hhh,,,,d,,,,hhhhhhhhhhhhhhhhhhhhh,,m,,,,,,,,,,,,,hhhhhhh#',
        '#hhh,,,,,,,,,hhhhhhhhhhhhhhhhhhhhh,,,,,,,,,,m,,,,,hhhhhhh#',
        '#hhh,F,,,,,,,hhhhhhhhhhhhhhhhhhhhh,,,,,,hh,,,,,,m,Fhhhhhh#',
        '#hhh,,,,,,,,Ghhhhhhhhhhhhhhhhhhhhh,,G,,,hh,,,G,,,,,hhhhhh#',
        '#hhhhhhh^hhhhhhhhhhhhhhhhhhhhhhhhh,,,,,,,,,,,,,,,G,hhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhH,,,?,,,,,,,m,,,hhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh,,m,,,,,,,,,,,hhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh,,,,,,,,,G,,,hhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh,h,,,,,,,hhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '##########################################################',
      ],
      doors: [ // [column, row, price, name, the area it belongs to: paid once, all of its doors open]
        [18,34,750,"Brambles","The West Woods"],
        [18,35,750,"Brambles","The West Woods"],
        [18,36,750,"Brambles","The West Woods"],
        [27,25,1000,"Standing Gate","The Standing Stones"],
        [28,25,1000,"Standing Gate","The Standing Stones"],
        [29,25,1000,"Standing Gate","The Standing Stones"],
        [36,28,750,"Timber Road","The Timber Yard"],
        [36,29,750,"Timber Road","The Timber Yard"],
        [36,30,750,"Timber Road","The Timber Yard"],
        [36,31,750,"Timber Road","The Timber Yard"],
        [36,32,750,"Timber Road","The Timber Yard"],
        [38,36,750,"Ranger's Cabin","The Timber Yard"],
        [5,24,1000,"Fallen Trees","The Fire Tower"],
        [6,24,1000,"Fallen Trees","The Fire Tower"],
        [7,24,1000,"Fallen Trees","The Fire Tower"],
        [8,24,1000,"Fallen Trees","The Fire Tower"],
        [19,12,1000,"Fire Road","The Fire Tower"],
        [19,13,1000,"Fire Road","The Fire Tower"],
        [19,14,1000,"Fire Road","The Fire Tower"],
        [38,11,1250,"Antler Gate","The Hollow Oak"],
        [38,12,1250,"Antler Gate","The Hollow Oak"],
        [38,13,1250,"Antler Gate","The Hollow Oak"],
        [38,14,1250,"Antler Gate","The Hollow Oak"],
        [46,20,1250,"Deer Fence","The Hollow Oak"],
        [47,20,1250,"Deer Fence","The Hollow Oak"],
        [48,20,1250,"Deer Fence","The Hollow Oak"],
        [49,20,1250,"Deer Fence","The Hollow Oak"],
      ],
      links: [[11,12,8,54,"u"],[46,12,46,47,"d"]],
      perkSpots: [[22,36],[31,38],[16,16],[23,12],[35,18],[51,16],[51,28],[44,34],[5,48],[42,58],[34,51],[42,48],[12,51]],
      low: { c: [0.5, 0.75], a: [1.5, 1.1], l: [0.5, 0.8], M: [4, 0.75], A: [1.0, 1.0], x: [1.0, 0.5], L: [1.4, null], V: [1.8, null], i: [1.2, 0.8], b: [0.7, 0.9], R: [1.2, 0.8], T: [4, 0.45], y: [0.7, null], D: [0.9, null], S: [1.2, 0.6], t: [0.85, 0.7], W: [2.0, null], K: [2.0, null], m: [2.4, 0.4], d: [1.1, 0.5] },
    },
    {
      // Original map: a street of show homes put up in 1955 to be knocked down, at dusk. They are still testing
      id: 'town', name: 'Ashfall Acres', stars: 2, unlock: 0, hpMul: 1.05,
      desc: 'A street of show homes, built in 1955 so that somebody could film them falling down. They are still testing. When the siren goes you have twenty seconds to get under a roof. Leave the dead outside.',
      theme: { style: 'town', wall: 'siding', floor: 'grass', fog: 0x3a2628, fogNear: 12, fogFar: 74, sky: 0xb8887a, ambient: 0.92, lamp: 0xffb468 },
      // h the model home  j civil defence / the burnt house  k the filling station  g the diner / the bunker  O a paid door
      // , under a roof (this is what saves you)  = road  - pavement  . ground  Z cars  U pumps  W water tower  X rubble  Y swings
      // A tables  B bed frame  C counters  D desks and files  E booths  J bunks  K kitchen  N instruments  R sofa  S shelves  V television
      grid: [
        '##############################',
        '#VR,,,hKKK,h.G.gCCCCCC,,?g.G.#',
        '#,,,,,,,,,,,...g,,,,,,,,,,..T#',
        '#,F,,,h,,A,h.X.gE,,,EH,,,g...#',
        '#hh,hhhh,hhh...ggg,gggg,gg...#',
        '#T.-....-.T.-------------..T.#',
        '#============================#',
        '#=ZZ=================ZZ======#',
        '#jj,jjj-==----------==-kkkkkk#',
        '#D,,,,j-==-........-==Uk,,,,,#',
        '#D,,,,,-==-.Y.W..A.-==-,,,,,C#',
        '#,F,H,j-==-........-==Uk,S,,?#',
        '#jjj,jj-==----------==-kkk,kk#',
        '#=============P==============#',
        '#====ZZ=============ZZ=======#',
        '#T.--.--------------------..G#',
        '#jjj.jjj..jj.X..ggggOgggggggg#',
        '#BX...j..?.jG..Xg,NN,,,gJJ,?,#',
        '#.....j...Xj....g,,,,,,,,,,,,#',
        '#..X....A....X..O,,,,,,gN,,,F#',
        '#G....j..H.j..G.g,H,CC,gJJ,,,#',
        '##############################',
      ],
      doors: [[20, 16, 1000, 'Blast Door', 'The Bunker'], [16, 19, 1000, 'Side Hatch', 'The Bunker']], // paid once, both open
      // props that block: [height that stops bullets, radius from the tile centre (null: the whole tile)]
      low: { A: [0.8, 0.8], B: [0.8, 0.85], C: [1.0, null], D: [1.3, 0.8], E: [1.0, 0.9], J: [1.7, null], K: [1.0, null], N: [1.7, null], R: [0.9, 0.8], S: [1.6, 0.8], U: [1.5, 0.6], V: [1.0, 0.6], W: [2.2, 0.3], X: [0.5, 0.6], Y: [2.2, 0.5], Z: [1.3, null] },
    },
    {
      // Original map: a dead-end street in the suburbs, snowed in the night before Christmas 1961, and the plow nobody drives (js/juniper.js)
      id: 'juniper', name: 'Juniper Court', stars: 2, unlock: 0, hpMul: 1.05,
      desc: 'A dead-end street in the suburbs, snowed in the night before Christmas. Every tree is lit, every door is open and dinner is still warm. Once a minute the plow comes up the street and goes round the circle. Nobody is driving it. Stay off the road, and leave the dead on it.',
      theme: { style: 'suburb', wall: 'siding', floor: 'grass', fog: 0x2b3a54, fogNear: 15, fogFar: 88, sky: 0xa9c2ea, ambient: 1.22, lamp: 0xffb868 },
      // h number one (blue)  k number three (cream)  j number five, g its garage  O a paid door
      // , under a roof  = road (the plow drives here)  - pavement  . snow  W the snow fort  M a snowman  J the school bus  Y swings  T a small pine
      // E the big tree  U hockey goals  I a log  Z a burning barrel  A tables  B bed  C the car in the garage  D workbench  K kitchen  N the train set  R sofa  S shelves  V television  X the little tree
      grid: [
        '##############################',
        '#V,,,hKKKhGk?,,,,,SSkGjB,,j,S#',
        '#,,R,h,,Hh.,,,AAA,,,k.j,,,,,,#',
        '#,,,,,,,,,.k,,,,,,,Fk.j,,,j,N#',
        '#X,,,h,A,h.kkkk,kkkkk.O,F,j,,#',
        '#,,,,h,,,h............j,,,j?,#',
        '#hh,hhhhhh...-----....jjjjjOjj',
        '#G..T......--=====--..g,,,,,D#',
        '#..........-=======-..,,CC,,,#',
        '#.M.......-=========-.,,,,,,,#',
        '#.........-===...===-.g,H,,S,#',
        '#....WW...-===.E.===-.gggggggg',
        '#...W..W..-===...===-........#',
        '#...WH....-=========-......TG#',
        '#...W..W...-=======-.........#',
        '#T...WW....--=====--...Z.....#',
        '#...........-=====-..........#',
        '#.........J.-==P==-..........#',
        '#...Y.....J.-=====-...U....U.#',
        '#.........J.-=====-..........#',
        '#..?......J.-=====-..........#',
        '#T.....M..J.-=====-......I...#',
        '#G......G...-G===G-.G......TG#',
        '##############################',
      ],
      doors: [[22, 4, 1000, 'Side Door', 'No. 5'], [27, 6, 1000, 'Garage Door', 'No. 5']], // paid once, both open
      low: { A: [0.8, 0.8], B: [0.8, 0.85], C: [1.3, null], D: [1, 0.8], E: [2.4, 1.1], I: [0.6, 0.6], J: [2.6, null], K: [1, null], M: [1.4, 0.45], N: [1, 0.8], R: [0.9, 0.8], S: [1.6, 0.8], U: [1.2, 0.6], V: [1, 0.6], W: [1.1, null], X: [2, 0.5], Y: [2.2, 0.5], Z: [1, 0.4] },
    },
    {
      // Original map: a motel, an ice house and a marina on a hot harbour night. One room is wrapped in plastic. The tide comes up through the drains (js/slackwater.js)
      id: 'slackwater', name: 'Slackwater', stars: 2, unlock: 0, hpMul: 1.05,
      desc: 'A motel by the harbour, half past two in the morning, still thirty degrees. The pool is lit, the sign is on, and somebody has wrapped Room Six in plastic from floor to ceiling. When the tide comes up through the drains, get onto something dry and throw the breaker: everything standing in the water gets it.',
      theme: { style: 'harbour', wall: 'siding', floor: 'grass', fog: 0x2c2142, fogNear: 16, fogFar: 96, sky: 0x9a92d4, ambient: 1.12, lamp: 0xffb870 },
      perkSpots: [[8, 5], [16, 5], [1, 9], [4, 1], [8, 1], [27, 9], [23, 6], [22, 17], [20, 5], [27, 3], [28, 14], [1, 14]], // the walkway first
      // , under a roof  . the car park (it floods)  - dry ground: the walkway, the pool deck, the front, the piers  w water  O a paid door  T a palm
      // A cars and the police  E the tent  K the van  S the sign  L a lounger  N ice machines  R sofa  D front desk  U plant  B beds  Y television
      // M evidence tables  W the red string  V work lights  X the table in Room Six  J racks in the cold store  Z fish tables  C counter  I bait tanks
      grid: [
        '##############################',
        '#N,R,,#B,,Y#,,,,#,V,V,#J,J,J,#',
        '#D,,,,,,,,,,,,W,O,,X,,O,,,,,,#',
        '#U,,,?#B,,,#M,,M#,,,,,#J,,,J,#',
        '###,#####,###,#####O#####,####',
        '#---------------------#,,,,,,#',
        '#.....................#Z,,,Z,#',
        '#.A..A..-------..A..A.O,,,,,,#',
        '#G......-wwwww-.......#,,Z,,?#',
        '#.......-wwwww-...E...#,,,,,,#',
        '#...T...-wwwww-.......###O####',
        '#G......--L----...........T.G#',
        '#..S......P........K.....F...#',
        '#T.......T.......T........T..#',
        '#----------------------------#',
        '#----------------------------#',
        '#wwwww--wwwwww--wwww###,######',
        '#wwwww--wwwwww--wwww#,,,,CC,?#',
        '#wwwww--wwwwww--------,,,,,,,#',
        '#wwwww--wwwwww--wwww#H,II,,,N#',
        '#www------------wwww##########',
        '#www-G--wwww--G-wwwwwwwwwwwww#',
        '#wwwwwwwwwwwwwwwwwwwwwwwwwwww#',
        '##############################',
      ],
      doors: [[16, 2, 750, 'Side Door', 'Room Six'], [19, 4, 750, 'Room Six', 'Room Six'], [22, 2, 1250, 'Cold Door', 'Ice House'], [22, 7, 1250, 'Loading Door', 'Ice House'], [25, 10, 1250, 'Front Door', 'Ice House']], // two things to buy; every door of a place opens together
      low: { A: [1.3, null], B: [0.7, 0.85], C: [1, null], D: [1.05, 0.6], E: [0.8, 0.45], I: [1.3, null], J: [2, null], K: [2.0, null], L: [0.6, 0.6], M: [0.85, 0.7], N: [1.6, 0.7], R: [0.8, 0.8], S: [4, 0.6], U: [1.3, 0.5], V: [1.9, 0.35], W: [1.2, 0.35], X: [0.95, 0.9], Y: [1.1, 0.7], Z: [0.95, 0.9], w: [0, null] },
    },
    {
      // Original map: a hillside shrine on the last night of the blossom, with a bell that takes the dead apart (js/shrine.js)
      id: 'sakura', name: 'Sakura Shrine', stars: 1, unlock: 0, hpMul: 1,
      desc: 'A hillside shrine on the last night of the blossom, kept by nobody. Ring the great bell and whatever is standing near it comes apart as petals. Ring it four times and the hall wakes up.',
      theme: { style: 'sakura', wall: 'wood', floor: 'grass', fog: 0x5a3c58, fogNear: 14, fogFar: 86, sky: 0xc896b4, ambient: 1.08, lamp: 0xffb070 },
      // h the hall  j the tea house  k the mask maker's house  , under a roof  - flagstones  T cherry tree  L stone lantern
      // E the bell and R its posts  Y gates  N the fox  w koi pond  n the bridge  A altar  D drums  C pillars  K hearth
      // M her bench  x sake barrels  c a stall  m graves  b bamboo
      grid: [
        '#########hhhhhhhhh##########',
        '#G.b..T..hD,,A,,Dh..T..b..G#',
        '#........h,,,,,,,h.........#',
        '#.jjjjjj.h,C,?,C,h.kkkkkkk.#',
        '#.j,,,FjGh,,,,,,,h.k,x,,xk.#',
        '#.j,K,,,.h,C,,,C,h.k,,,M,k.#',
        '#.j,,,,j.hhh,,,hhh.,,,,,,k.#',
        '#.jj,jjj.L..---..L.kkk,kkk.#',
        '#...-......Y---Y......-....#',
        '#.T.---------------------T.#',
        '#.......T..-----....Y-Y....#',
        '#.wwwwww...-----..T.Y-Y..b.#',
        '#?wwwwww.T.-R-R-....Y-Y...G#',
        '#.nnnnnn-----E---------....#',
        '#.wwwwww...-R-R-....Y-Y.mm.#',
        '#.wwwwww.L.-----.L..Y-Y....#',
        '#..b..?.....---..x..Y-Y.mm.#',
        '#.T..cc.H...---..cc..-...T.#',
        '#..........Y---Y.....-.F...#',
        '#G..T......---....T..N..m.G#',
        '#.....x....-P-......b......#',
        '############################',
      ],
      low: { A: [1.4, null], b: [2.2, 0.8], C: [2.2, 0.3], c: [1.0, null], D: [1.8, 0.75], E: [2.2, 0.75], K: [0.3, 0.7], M: [0.7, 0.8], m: [0.9, 0.8], N: [1.3, 0.9], R: [2.2, 0.28], x: [0.9, 0.7], Y: [2.2, 0.25] },
    },
    {
      // Original map: a small farm under a huge orange harvest moon, and a harvester that drives itself (js/hollow.js)
      id: 'harvest', name: 'Scarecrow Hollow', stars: 1, unlock: 0, hpMul: 1,
      desc: 'A small farm under a huge orange harvest moon. The table is laid, the family is straw, and the scarecrows turn their heads to watch you go by. There is a harvester on the lane with the key still in it. Turn it and get off the road.',
      theme: { style: 'harvest', wall: 'wood', floor: 'grass', fog: 0x1e1620, fogNear: 11, fogFar: 66, sky: 0xa88aa0, ambient: 1.0, lamp: 0xffa040 },
      // h the barn  k the farmhouse  g corn  , under a roof  = the lane (the harvester's)  O the barn doors  T dead oak  L lantern
      // x pumpkins  b hay bales  y scarecrow  K the big one  o well  W wind pump  s silo  S stalls  A the table  V the wireless  C kitchen
      doors: [[10, 4, 750, 'Barn Door', 'The Barn'], [6, 7, 750, 'Barn Gate', 'The Barn']], // paid once, both open
      low: { A: [0.8, 0.85], b: [1.1, null], C: [0.9, null], K: [2.2, 0.35], o: [0.85, 0.85], S: [1.3, null], s: [2.2, 0.95], V: [1.3, 0.55], W: [2.2, 0.6], x: [0.45, 0.6], y: [2.2, 0.3] },
      grid: [
        '##########################',
        '#G.hhhhhhhh.s..ggggggggg.#',
        '#..hb,,,,?h....g...g...g.#',
        '#..h,,S,S,h.T..g.g.g.g.gG#',
        '#..h,,,,,,O....g.g...g.g.#',
        '#T.hF,S,S,h....g.ggggg.g.#',
        '#..hb,,,,bh.y....g...K.g.#',
        '#..hhhOhhhh..L.g.g...g.g.#',
        '#G....-........ggg.ggg..G#',
        '#..============..L.......#',
        '#..=x..x...y..=..kkk,kkk.#',
        '#T.=..x..x....=..k,,,,,k.#',
        '#..=.x.....W..=-.,,,A,Vk.#',
        '#..=...x......=..k,,,,,k.#',
        '#L.=x....o..b.=..kkk,kkk.#',
        '#..=..xx...bb.=..kC,,,?k.#',
        '#..============..kC,,F,k.#',
        '#.......?..-...L.kkk,kkk.#',
        '#G.T.H.....P..b....-...TG#',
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
      id: 'abattoir', name: 'Slaughterhouse 9', stars: 3, unlock: 0, hpMul: 1.15,
      desc: 'The hooks still go round. When the siren blows the shift has started: hang what you kill until the quota is met. Three good shifts and the night manager pays you.',
      theme: { style: 'meat', wall: 'abattoir', floor: 'abattoir', fog: 0x0c0606, fogNear: 6, fogFar: 56, sky: 0xb09080, ambient: 1, lamp: 0xe8f0ff, nearSpawns: true },
      // , indoors  . the yard  h walls  ^ stairs  O a paid door  Q bricked up   (the rooms themselves: js/meat.js)
      // s the stunning box  q a wash trough  t butcher's table  C cabinet  e scales  r barrel  L column  c a frozen side of beef  o grinder  v the vat  B tank  b conveyor
      // p pallet  f pen rails  y what is left in the pens  W the old boar  T truck  d desk  a chair  S safe  l lockers  m bench  M canteen table  R smoke rack  Y hides
      // D the control desk  z shop counter  u the drain  x bones  I incinerator
      grid: [
        '########################################################',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hh...f....f...f.GhG.r........pp..G..TT.............Ghh#',
        '#hh.y.f....f...f..h.....TT...........TT..............hh#',
        '#hh...f....f...f..h.....TT...........TT.....H......p.hh#',
        '#hh.....................TT...........TT..............hh#',
        '#hhG.........H.....G....TT......................L....hh#',
        '#hh...f.......f...h.............?..................F.hh#',
        '#hh.F.f...?...f.W.h.........F.............pp......r..hh#',
        '#hh...f.......f..Gh.p............r..................Ghh#',
        '#hhhhhhhhhOOhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhOOhhhhhhh#',
        '#hhhhhhhhhOOhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhOOhhhhhhh#',
        '#hhG,,,,L,,,,,,,,,,,,G,hG,,,,,,,,,,,,,,GhG,,,,,,,,,pphh#',
        '#hh,,ss,,,,,,F,,,,,,,,Ch,,c,c,c,,c,c,c,,h,e,,,,,,,,,,hh#',
        '#h^,,,,,,,,,,,,,,,,,,,Ch,,,,c,,,,,c,H,,,h,,,b,,,,,,,,^h#',
        '#hh,,,,,,,,,,,,,,,,,,,,h,,,,,,,,,,,,,,F,h,,,,,,,,,,,,hh#',
        '#hh,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,hh#',
        '#hh,,,,,,,,,,,,,,,,,,,,h,,,,,,,,,,,,,,,,h,?,,,,,,,,,,hh#',
        '#hh,,,,,,,,,,,,,,,,,,r,h,,c,c,c,,c,c,c,,h,,,b,,,,,b,,hh#',
        '#hhq,,,,,,,t,,,t,,t,,,,hp,,,,,,,,,,,,,p,h,,,b,,,,,b,phh#',
        '#hhq,,,,L,,,,,,,,,,,L,,hhhhhhhh,hhhhhhhhhG,,b,,,,,b,phh#',
        '#hhq,,,,,,,,,,P,,,,,,,Chhhhhhhh,hhhhhhhhhp,,b,,,,,b,,hh#',
        '#hh,,,,,,,,t,,,,,,t,,,Ch,,,,,,,,,,,,,,BBh,,,b,,,,,b,,hh#',
        '#hhq,,,,,,,,,,,,,,,,,,,h,,,,,,v,,v,H,,,,h,,,,,,,,,,,,hh#',
        '#hh,?,,,,,,,,,,,H,,,,F,h,?,,,,,,,,,,,,,,h,H,,,,,,,,,,hh#',
        '#hh,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,F,hh#',
        '#hh,r,,,,,,,,,,,,,,,,,,h,,,,,,,,,,,,,,,,h,,,,,,,,,,,,hh#',
        '#hh,,,,,,,,,t,,,t,,,e,,h,F,,o,,,o,,,o,,,h,,,b,,,,,t,,hh#',
        '#hhG,,,,,,,,,,,,,,,,,,GhG,,,,,,,,,,,,,,Ghpp,,,,,,,,,Ghh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhCC,,,,,,,,Ch,lll,,,lll,hC,,,,,,,,,,,Ch,,,,,,,,,,,Ghh#',
        '#hh,,,,,a,,,S,h,,,,,H,,,,,h,,,,,,,,,,,,,h,R,R,J,R,R,,hh#',
        '#hh,F,,,d,,H,,h,,,m,,,m,,,,,,M,,M,,M,,M,hJ,,,,,,,,,,,hh#',
        '#hh,,,,,,,,,,,h,,,,,,,,,F,h,,,,,,,,,,,F,h,R,R,,,R,R,,hh#',
        '#hhG,a,,,,,,aGhG,,m,,,,?,qhG,,H,,,,,,,,GhG,,,,,,,,,,,hh#',
        '#hhhhhhhOhhhhhhhhhhh,hhhhhhhhhhhh,hhhhhhhhhhhhOOhhhhhhh#',
        '#h^,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,^h#',
        '#hh,,?,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,?,hh#',
        '#hhhhhhhhhh,,hhhhhhhhhhhhhhh,hhhhhhhhhhhhhhh,hhhhhhhhhh#',
        '#hhB,,H,,,,,,,,,,,,,GhhG,,,,,,,,,,hhG,,,,,,,,,,,,,,,,hh#',
        '#hh,,,,,,,,,,,,,,,,,,hh,,,DDDDD,,,hh,,,,,,,,,,,,,,,e,hh#',
        '#hh,,Y,,Y,,,,,,Y,,Y,,hh,,,,,a,,,,,,,,,,,zzzz,zzzz,,,,hh#',
        '#hh,,,,,,,,,,,,,,,,F,,,,,,,,,,,,,,hh,,H,,,,,,,,,,,,,,hh#',
        '#hh,,Y,,Y,,t,,,Y,,Y,,hh,,H,,,,,,F,hh,,,z,,,,,,,,,z,,,hh#',
        '#hhG,,,,,,,,,,,,,,,,Ghh,,,,,,,,,,ChhG,,,,,,,,,,,,,F,Ghh#',
        '########################################################',
      ],
      doors: [ // [column, row, price, name, the area it belongs to: paid once, all of its doors open]
        [10,11,750,"Cattle Chute","The Stock Yard"],
        [10,12,750,"Cattle Chute","The Stock Yard"],
        [11,11,750,"Cattle Chute","The Stock Yard"],
        [11,12,750,"Cattle Chute","The Stock Yard"],
        [46,11,750,"Loading Bay","The Stock Yard"],
        [46,12,750,"Loading Bay","The Stock Yard"],
        [47,11,750,"Loading Bay","The Stock Yard"],
        [47,12,750,"Loading Bay","The Stock Yard"],
        [8,37,1250,"Manager's Office","The Manager's Office"],
        [46,37,1000,"Smokehouse","The Smokehouse"],
        [47,37,1000,"Smokehouse","The Smokehouse"],
      ],
      links: [[2,15,2,38,"u"],[53,15,53,38,"u"]],
      stash: [],
      perkSpots: [[21,27],[3,18],[25,16],[38,27],[51,17],[41,27],[7,9],[27,3],[28,36],[51,41],[19,42],[3,44],[6,32],[39,41],[30,46]],
      low: { s: [1.6, null], q: [0.9, null], t: [0.88, null], C: [2, null], e: [1.4, 0.55], r: [0.95, 0.45], L: [6, 0.4], c: [2.3, 0.45], o: [1.9, null], v: [1.3, null], B: [2.6, 0.95], b: [0.86, null], p: [1.3, null], f: [1.3, null], y: [0.9, 0.9], W: [1.2, 1.0], T: [2.9, null], d: [0.8, null], a: [0.9, 0.5], S: [1.2, 0.5], l: [2, null], m: [0.5, null], M: [0.76, null], R: [2.2, 0.8], Y: [1.9, 0.75], D: [1.1, null], z: [1.1, null], u: [0.2, null], x: [0.9, 0.95], I: [2.6, null], J: [0.5, null] },
    },
    {
      id: 'asylum', name: 'Ward 13', stars: 3, unlock: 0, hpMul: 1.2,
      desc: 'Ravenmoor Asylum, sealed with the night staff inside. The breaker is in the basement. Turn it on and the ward keeps its hours again: medication is at the bell.',
      theme: { style: 'ward', wall: 'asylum', floor: 'asylum', fog: 0x0a100d, fogNear: 6, fogFar: 56, sky: 0xa8b8a8, ambient: 1, lamp: 0xd8ffd8, nearSpawns: true },
      // , indoors  . the courtyard  h walls  ^ stairs  O a paid door  Q a wall that is only plaster   (the rooms themselves: js/ward.js)
      // N desk  y bed  r wheelchair  i drip stand  T television  c armchair  d table  U piano  s bench  u bath  E the chair  t steel table  M cabinet
      // S statue  q dead tree  e garden bench  x cot  K files  D director's desk  p pew  A altar  B boiler  R the breaker  b drums  m drawers  C column
      grid: [
        '####################################################',
        '#hhhhhhhhhhhhhhhG,,h,,,h,,Fh,,Gh,y,hhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhh,,,h,,Gh,,,h,,,h,,,hhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhh,hhh,hhh,hhh,hhh,hhhhhhhhhhhhhhhhh#',
        '#hhhhhhhG,,,r,,,,,,,,,,,,,,,,,,,,,,,O,M,G,,,,,,,,hh#',
        '#hhhhhhh,,,,,,,,,,,,H,,,,,,,,,,r,,G,O,,,,,,,,,,,Mhh#',
        '#hhhhhhhhh,hhhhhhhhhhhhhhOOhhhhhhhhhh,,,,,,,,,F,,hh#',
        '#hhhG,,,,,,,,,,,hhhhhhhhhOOhhhhhhhhhh,,,,,,,,,,,,hh#',
        '#hhh,,,,,,,,,,,MhhG..............Ghhh,,,,,,,i,,,,hh#',
        '#hhh,,u,,u,,u,,,hh............e.F.hhh,,,,,E,,,,,Ghh#',
        '#hhh,,,,,,,,,,,,hh..q.............hhh,,,,,,,,,,,,hh#',
        '#hh^,,,,,,,,,,,,hh.......S........hhh,,t,,,,,,,,,hh#',
        '#hhh,,,,,,,,,,H,hh.H..............hhh,,,,,,,,,,,,hh#',
        '#hhh,,u,,,,,u,,,hh..........?..q..hhh,,,,,,,,,,,,hh#',
        '#hhh,F,,,,,,,,?,hh...e............hhh,,,,,,,,,,H,hh#',
        '#hhhG,,,,,,,,,,GhhG..............GhhhG,,,,,,,,,,,hh#',
        '#hhhhhhhh,hhhhhhhhhhhhhhhOOhhhhhhhhhhhhhhhOhhhhhhhh#',
        '#hhG,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,Ghh#',
        '#hh,,?,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,?,,hh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhh,,hhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhG,,,,,,,,,,,,,Gh,,C,,,,,,C,Gh,,,,,,,,,,,,,,,Ghh#',
        '#hhh,,yi,y,,y,,y,,,h,,,,,,,,,,,sh,s,,,,,T,,,,,,U,hh#',
        '#hhh,,,,,,,,,,,,,F,h,,,,NNNN,,,,h,,,,,,,,,,,,,,,,hh#',
        '#hhh,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,c,,,,,,,c,,,,hh#',
        '#hhh,,,,H,,,,,,,,,,,,H,,,,,,,,?,,,,,,,c,,,c,,,,,,hh#',
        '#hhh,,,,,,,,,,,,,,,h,,C,,,,,,C,,h,,,,,,,c,,,,,,F,hh#',
        '#hhh,,,,,,,,,,,,,r,hs,,,,,P,,,,,h,,?,,,,,,,,,,,,,hh#',
        '#hhh,,y,,y,,yi,y,,,h,,,,,,,,,,r,h,,d,,,,,,,,,,d,,hh#',
        '#hhhG,,,,,,,,,,,,,GhG,,,,,,,,,,GhG,,,,H,,,,,,,,,Ghh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hh,,,,,,,,,,,,,GhhhhhhhhhhhhhhhhG,m,m,m,m,m,m,,Ghh#',
        '#hh,,,,,,,,,,,,,,hhhhhhhhhhhhhhhh,,,,,,,,,,,,,,,,hh#',
        '#hh,,,B,,,B,,,B,,hhhhhhhhhhhhhhhh,,,,,,,,,,,,,,,,hh#',
        '#hh,,,,,,,,,,,,,,hhhhhhhhhhhhhhhh,,,,,,,,t,,,,,,,hh#',
        '#hh,,F,,,,,,,H,,,,,,,,,,,,,,,,,GO,,,,,,,,,,,,,,,,hh#',
        '#h^,,,,,,,,,,,,,,,,,,,,,,,,,,,,,O,,,,t,i,,,,,t,,,hh#',
        '#hh,,,,,C,,,C,,,,hhhhhhhQhhhhhhhh,,,,,,,,,,,,,,,,hh#',
        '#hh,,,,,,,,,,,,,,hhh,,,,,,,,,hhhh,,,,,,,,t,,,,,F,hh#',
        '#hhR,,,,,,,,,,,,,hhh,,,,,,H,,hhhh,,,H,,,,,,,,,,,,hh#',
        '#hh,,,,b,,,,,,,b,hhh,,,,y,i,,hhhh,,,,,,,,,,,,,,,,hh#',
        '#hhG,,,,,,,?,,,,Ghhh,,F,,,,,GhhhhG,,m,m,,,,m,m,,Ghh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '####################################################',
      ],
      doors: [ // [column, row, price, name, the area it belongs to: paid once, all of its doors open]
        [25,16,750,"Courtyard","The Courtyard"],
        [26,16,750,"Courtyard","The Courtyard"],
        [42,16,1000,"Theatre","The Theatre"],
        [25,6,750,"Isolation","The Courtyard"],
        [26,6,750,"Isolation","The Courtyard"],
        [25,7,750,"Isolation","The Courtyard"],
        [26,7,750,"Isolation","The Courtyard"],
        [36,4,1000,"Theatre Gallery","The Theatre"],
        [36,5,1000,"Theatre Gallery","The Theatre"],
        [32,51,1000,"Morgue","The Morgue"],
        [32,52,1000,"Morgue","The Morgue"],
      ],
      links: [[3,11,2,52,"d"]],
      stash: [[22,57]],
      perkSpots: [[21,21],[30,22],[17,27],[34,24],[47,23],[14,7],[38,14],[28,5],[4,48],[47,50],[28,8],[25,51],[4,22],[46,4],[13,57]],
      low: { N: [1.1, null], y: [0.8, null], r: [1.0, 0.5], i: [1.8, 0.3], T: [1.3, 0.6], c: [0.9, 0.55], d: [0.8, 0.6], U: [1.2, 0.9], s: [0.85, null], u: [0.9, null], E: [1.5, 0.7], t: [0.95, null], M: [2.0, null], S: [3, 1.0], q: [4, 0.45], e: [0.85, null], x: [0.9, null], K: [2.4, null], D: [0.85, 0.9], p: [0.9, null], A: [1.0, null], B: [2.6, 1.05], R: [2, null], b: [0.95, 0.7], m: [2.2, null], C: [3.2, 0.4] },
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
      // A moon pool under a glass dome in the middle, five rooms round it, and every room has two ways out. No doors to buy.
      id: 'hadal', name: 'Hadal Station', stars: 3, unlock: 0, hpMul: 1.25,
      desc: 'Eleven kilometres down, five rooms round a pool that goes straight out into the trench. The hull gives every few minutes: the alarm goes, the sea comes in, and you have until it reaches your knees to turn a valve. The pumps throw everything standing in the water. Do that three times and the diving bell comes back up. Do not wait for the thing behind the glass to open its eye.',
      theme: { style: 'station', wall: 'hadal', floor: 'hadal', fog: 0x051216, fogNear: 8, fogFar: 54, sky: 0x98ccd0, ambient: 1.1, lamp: 0x9ae8ff },
      perkSpots: [[9,6],[20,12],[10,2],[19,16],[26,4],[1,3],[26,13],[1,16],[20,6],[10,16],[21,2],[8,13]],
      // h observation glass (the sea outside)  w the moon pool  , under a roof  A specimen tank  X slab  B bunk  Y mess table
      // M pump  S mortuary drawers  K lockers  N the big binoculars  (all of it: js/station.js)
      grid: [
        '###########hhhhhh###########',
        '#A,A,A,,G#,,,,,,,,,,#BBB,BG#',
        '#,,,,,,,,#,,,,,,,,,,#,,,,,,#',
        '#,,X,,X,,,,,,,,,,,,,,,,Y,,?#',
        '#,,,,,,,,####,,,,####,,,,,,#',
        '#F,,A,K,#,,,,,,,,,,,,#Y,,H,#',
        '####,####,,,,,,,,,,,,####,##',
        '#,,,,,,,#,,,,wwww,,,,#,,,,,#',
        '#,,,,,,,,,,,wwwwww,,,,,,,,,#',
        '#G,,,,,,,,P,wwwwww,,?,,,,,G#',
        '#,,,,,,,#,,,,wwww,,,,#,,,,,#',
        '####,####,,,,,,,,,,,,####,##',
        '#M,,M,G,#,,,,,,,,,,,,#S,,,G#',
        '#,,,,,,,,####,,,,####,,,,,,#',
        '#,,,K,,,,,,,,,,,,,,,,,,S,S,#',
        '#M,,M,,F,#,,N,,,,N,,#,,,,,,#',
        '#,,H,,,,?#,,,,,,,,,,#K,,H,,#',
        '#G,,,,,M,#G,,,,,,,,G#S,F,,G#',
        '##########hhhhhhhhhh########',
      ],
      // props that block: [height that stops bullets, radius from the tile centre (null: the whole tile)]
      low: { A: [2.7, 0.82], X: [0.98, 0.9], B: [2.0, null], Y: [0.8, 0.95], M: [1.4, 0.95], S: [2.2, null], K: [1.9, 0.95], N: [1.3, 0.4], w: [0, null] },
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
      desc: 'One man bent every neon sign in Saint Vesper. In 1947 the power station burned down at midnight, and the signs stayed on. Seven districts, each bought once: the picture house, Scarlet Row, the canal, the cannery, a grand hotel and what runs under the street. Seven signs are dark. Somebody should light them.',
      theme: { style: 'vesper', wall: 'plaster', floor: 'concrete', fog: 0x1a1230, fogNear: 14, fogFar: 170, sky: 0x8a7ad0, ambient: 1.15, lamp: 0xffc890, nearSpawns: true },
      // . wet pavement  = road  - cobbles  , indoors  # buildings  ^ stairs  O a paid door  Q a wall that is only paper  w the canal
      // A the Lamplighter  I the elevated railway  K kiosk  Z phone box  L street lamp  v motor car  z theatre seats  C column  N bar
      // M the last train  R the bell jar  (which tile belongs to which district, and all of the building: js/vesperbuild.js)
      grid: [
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hh,,d,,,WWh,G,,C,,,,,,,,,,,hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hh,,,,,,,,,,,,,,,zzzz,zzz,,hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hh,,,,,,,,,,,,,,,zzzz,zzz,,hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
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
        '#hhhhhhhhhhhhhhhhh,,,,,d,,,hhhhhkOOkkhhhhhhhhhhhhhhh-----------------------hh#',
        '#hhhhhhhhhhhhhhhhh,,,,,,,d,hhhhh-===-hhhhhhhhhhhhhhhG-----------G---------Ghh#',
        '#hhhhhhhhhhhhhhhhhss,,,,,,Fhhhhh-===Lhhhhhhhhhhhhhhh-----------------------hh#',
        '#hhhhhhhhhhhhhhhhhhhhhhhOhhhhhhh-==G-hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh#',
        '#hhh.r........L......G.X...L..b.........G..X.I...I.....Ghhhhhhhhhhhhhhhhhhhhh#',
        '#hhh.G..........X..b..................r..L..........L...hhhhhhhhhhhhhhhhhhhhhh',
        '#hhhwwwwww--wwwwwwwwwwwwwwwwwwwww---wwwwwwwwwwwwwwwwwwwwhhhhhhhhhhhhhhhhhhhhhh',
        '#hhhwwwwww--wwwwwwwwwwwwwwwwwwwww---wwwwwwwwwwwwwwwwwwwwhhjjjjjjjjjjjjjjjjjjjh',
        '#hhhwwwwww--wwwwwwwwwwwwwwwwwwwww---wwwwwwwwwwwwwwwwwwwwhhj,,G,WjW,,G,jW,G,,jh',
        '#hhhwwwwwwOOwwwwwwwwwwwwwwwwwwwwwOOOwwwwwwwwwwwwwwwwwwwwhhjy,,,,j,,,,yj,,,,yjh',
        '#hhh..X...............r...G.............L...G......X?..Ghhj,,,,,,,,,,,j,,,,,jh',
        '#hhh.G........L.....X.........L....X.........I...I....L.hhjH,,,,j,,,,,j,d,,,jh',
        '#hhhhhhhhhhh,hhhhhhhhhhhhhhhOhhhhhhhhhhhhOhhhhhhhhhhhhhhhhjjj,jjjjj,jjjjj,jjjh',
        '#hhhhhG,,,,,,,,,,Hhhhhhh,,,,,,,,,,,,,,,,,,,XXhhhhhhhhhhhhh^,,,,,,,,,,,,,,,,Gjh',
        '#hhhhh,,,,,,,,,,,,hhhhhhE,,,,,,,,X,,,,,,,,,,,hhhhhhhhhhhhhjG,,,,,,,,,,,,,,,,hh',
        '#hhhhh,,YY,,,YY,,Ghhhhhh,,,NNNNN,,,,,,,,,,,,,hhhhhhhhhhhhhjjj,jjjjj,jjjjj,jjjh',
        '#hhhhh,,,,,,,,,,,,,,O,,,,,,,,,,,,,,,,,,,,,,,Ghhhhhhhhhhhhhj,,,,,j,G,,Fj,,,,Hjh',
        '#hhhhh,,,,,,,,,,,,hhhhhhG,,,,,,,,,,NNNNN,,,,,hhhhhhhhhhhhhj,,,,,jy,,,,j,,,,yjh',
        '#hhhhh,,Y,,,,,Y,,,hhhhhh,,,,,,,,,,,,,,,,,,E,,hhhhhhhhhhhhhjy,,,,j,,,,,,,,,,,jh',
        '#hhhhh,,,,,,,,,,F,hhhhhhHXX,,,,,,GE,,,,,,,,,Fhhhhhhhhhhhhhj,,,,,j,,d,,j,,,,,hh',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhj,,G,Wj,,,,WjW,,G,jh',
        '#hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhjjjjjjjjjjjjjjjjjjjh',
        '#########################################################hhhhhhhhhhhhhhhhhhhhh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk####################',
        '##kkkkkkkkkkkkkkkkkk^kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk#hhhhhhhhhhhhhhhhhhh',
        '##kkkkkkkkkkkkk,G,,,,,,,,,,b,,,,,K,,,,,b,,,,,b,,,,Fkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkk,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,kkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkk,,,C,,,,,C,,,,,C,,,,,C,,,,,C,,,,,C,,kkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkk,H,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,G,kkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkG,,,,,,,,,,,,,X,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,Gk#hjjjjjjjjjjjjjjjjjh',
        '##kk,,,,,,,,,,,,,,,,,,,,,,,,MMMMMMMMMMMM,,,,,,,,,,,,,,,,,k#hjjjjjjjjjjjjjjjjjh',
        '##kk,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,X,,,,,,,,k#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkkkkk,kkkkkkkkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkkkkkOkkkkkkkkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkkkkg,gkkkkkkkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkgggg,ggggkkkkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkggg,,,,,gggkkkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkggg,,,,,,,gggkkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkggg,,,,,,,,,gggkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkk,gG,,,,,,,,,,ggkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkk,,,,,,,,,,,,,,gkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkgg,,,,,,,,,,,,,,,,,kkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkgg,,,,,,R,,,,,H,,G,,kkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkggF,,,,,,,,,,,,ggkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkg,,,,,,,,,,,,,gkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkgg,,,,,,,,,,Gggkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkggg,,,,,,,,,gggkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkggg,,,G,,,gggkkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkggg,,,,,gggkkkkkkkkkkkkkkkkkkkkk#hjjjjjjjjjjjjjjjjjh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkgggggggggkkkkkkkkkkkkkkkkkkkkkk#hhhhhhhhhhhhhhhhhhh',
        '##kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk####################',
      ],
      doors: [ // [column, row, price, name, the area it belongs to: paid once, all of its doors open]
        [24,32,750,"Automat Back Door","The Canal"],
        [33,29,750,"Lock Street","The Canal"],
        [34,29,750,"Lock Street","The Canal"],
        [41,26,1000,"Meridian St. Station","The Underground"],
        [33,12,1000,"The Halcyon Theatre","The Halcyon Theatre"],
        [16,16,1000,"Stagehand Alley","The Halcyon Theatre"],
        [13,21,1250,"The Grand Belvoir","The Grand Belvoir"],
        [13,22,1250,"The Grand Belvoir","The Grand Belvoir"],
        [10,38,750,"Iron Footbridge","The Canal"],
        [11,38,750,"Iron Footbridge","The Canal"],
        [33,38,750,"Tollkeeper Bridge","The Canal"],
        [34,38,750,"Tollkeeper Bridge","The Canal"],
        [35,38,750,"Tollkeeper Bridge","The Canal"],
        [28,41,1000,"Marrow & Sons Cannery","The Cannery"],
        [20,45,1000,"Pipe Gallery","The Cannery"],
        [41,41,1000,"Loading Door","The Cannery"],
        [51,21,1000,"Scarlet Row","Scarlet Row"],
        [51,22,1000,"Scarlet Row","Scarlet Row"],
        [51,15,1000,"Moth Alley","Scarlet Row"],
        [63,19,1000,"The Violet Hour","Scarlet Row"],
        [31,62,2000,"The Glass Stair","The Glass Stair"],
      ],
      links: [[41,28,20,53,"d"],[1,20,58,42,"u"]],
      stash: [[64,27]],
      perkSpots: [[24,18],[44,25],[38,10],[10,5],[4,28],[17,33],[15,42],[59,18],[74,28],[49,54],[30,54],[64,43]],
      low: { A: [2.6, 0.85], I: [3.2, 0.42], K: [2.2, null], Z: [2.3, 0.6], r: [0.85, 0.4], b: [0.6, 0.6], t: [1.0, null], N: [1.1, null], d: [0.75, 0.55], s: [2, null], z: [0.95, null], C: [3.2, 0.5], W: [2.1, null], X: [1.2, 0.8], Y: [2.0, 0.85], E: [0.95, 0.7], U: [1.2, 0.9], y: [0.7, null], M: [3.0, null], R: [3.0, 1.3] },
    },
    {
      // Flat ground, snow, fog and trees, for ever: no walls, no houses, no props, nothing for sale (bare: js/game.js leaves all of that out).
      // The little grid is only where you start; everything past it is worked out as you walk (js/nowhere.js).
      id: 'nowhere', name: 'Nowhere', stars: 2, unlock: 0, hpMul: 1, bare: true,
      desc: 'Snow, fog and trees. No houses, no walls, no edge: walk as far as you like. There is nothing to buy, but after every wave something is lying in the snow. Some of the trees are pink. Every fifth wave the moon comes up red.',
      theme: { style: 'nowhere', wall: 'forest', floor: 'grass', fog: 0xbabec1, fogNear: 0.5, fogFar: 31, sky: 0xe6eaee, ambient: 1.1, lamp: 0xffffff },
      grid: ['.........', '.........', '.........', '.........', '....P....', '.........', '.........', '.........', '.........'],
    },
  ];

  // ---------- Save file ----------
  const KEY = 'deadHours.save.v2', OLD = 'shutterSpooks.save.v1';
  const fresh = () => ({
    coins: 0, bestWave: 0, best: {}, kills: 0, matches: 0,
    owned: { outfits: ['survivor'], gear: ['none'], back: ['none'], pets: ['none', 'cat'], wskins: [] }, // wskins: weapon skins won from Shop chests
    equip: { outfit: 'survivor', gear: 'none', back: 'none', pet: 'cat', wskins: {} }, /* pet: who comes along (js/pets.js; the cat is free) */ // wskins: { all | melee | <weapon type>: skin id or 'none' }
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
          this.known = true; const d = fresh(); // (known: this player has settings of their own)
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
          const T = { alive: 150, shi: 200, senpai: 300, neko: 200, xeyes: 150, oni: 250, sakura: 250, clock: 350 }, got = this.data.owned.sprays; if (got) { for (const k of got) this.data.coins += T[k] || 0; } delete this.data.owned.sprays; delete this.data.equip.spray; delete this.data.lastEmote; if (got && got.length) this.save(); // (spray tags are gone: you get back what you paid)
          this.fold();
        } else {
          const old = JSON.parse(localStorage.getItem(OLD)); // carry coins over from the cartoon version
          if (old && old.coins) { this.data.coins = old.coins; this.save(); }
        }
      } catch (e) { /* storage blocked: play without saving */ }
    },
    // what became one with something else: you own what it became, and get back what you paid
    fold() {
      const s = this.data, L = { outfits: SS.OUTFITS, gear: SS.GEAR, back: SS.BACK }, SLOT = { outfits: 'outfit', gear: 'gear', back: 'back' }; let n = 0, coins = 0;
      for (const k in L) {
        const M = SS.MERGED[k], out = []; for (const id of s.owned[k]) {
          const to = SS.nowId(k, id); if (to === id) { out.push(id); continue; } const base = id.split('_')[0], it = M[base] ? M[base][1] : (L[k].find((x) => x.id === base) || {}).price || 0;
          n++; coins += M[id] ? it : Math.max(120, Math.round(it * 0.06) * 10); out.push(to); /* (a colourway cost six tenths of its outfit) */
        }
        s.owned[k] = [...new Set(out)]; s.equip[SLOT[k]] = SS.nowId(k, s.equip[SLOT[k]]);
      }
      const own = s.owned.wskins, W = SS.MERGED.wskins, got = own.filter((id) => !W[id]); for (const id of own) if (W[id]) { n++; if (got.includes(W[id])) coins += SS.SKIN_PRICE || 1000; else got.push(W[id]); } s.owned.wskins = got; for (const t in s.equip.wskins) s.equip.wskins[t] = SS.nowId('wskins', s.equip.wskins[t]);
      if (n) { s.coins += coins; const f = s.folded || { n: 0, coins: 0 }; s.folded = { n: f.n + n, coins: f.coins + coins }; this.save(); } /* (the Wardrobe and the Shop say so until it has been read) */
    },
    save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) {} },
    reset() { const keep = this.data.settings; this.data = fresh(); this.data.settings = keep; this.save(); }, // progress only
  };
  SS.mapDef = (id) => (id === 'home' ? SS.HOME : SS.MAPS.find((m) => m.id === id)); // (your own safe room is a map like the others, only not on the list: js/saferoom.js)
})(window.SS);
