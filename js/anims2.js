// DEAD HOURS — melee weapons and wonder weapons move their own way too (first person; the guns are in js/anims.js).
// Melee: every weapon swings its own way and the swings take turns (the machete slashes forehand then backhand, the
// bat is swung flat like a home run, the axe comes down from over your head and sticks for a moment, the katana cuts
// across, rises and comes down, the scythe reaps wide), each has its own first draw (the katana from your hip, the bat
// off your shoulder, the machete twirled) and an inspect. The blow lands where it always did (a third of the way in).
// Wonder weapons: each recharges its own way (the Calliope is cranked like an organ, the Abyssal Lure reeled in, Silent
// Night shaken like a snow globe, the Party Crasher pumped, Dead Air tuned on its dial...).
// Clip format (js/anims.js): gun keys [t, [right, up, back, head/muzzle up, left, roll], ease]; melee swings also turn
// the whole view ("lean", the diagonal of the blow).
(function (SS) {
  const DEF = SS.WANIM; if (!DEF) return;
  const PI = Math.PI, TAU = PI * 2, Z = [0, 0, 0, 0, 0, 0];

  // ======================= melee =======================
  // a swing from keys [t, pose, lean, ease]: the hit lands at a third of the way through
  const SW = (keys, ev) => ({ dur: 1, gun: keys.map((k) => [k[0], k[1] || Z, k[3]]), lean: keys.map((k) => [k[0], k[2] || 0, k[3]]), ev });
  const R0 = (lean = 0) => [0, Z, lean]; // at rest
  const END = [1, Z, 0, 's'];
  const MDRAW = { // the quick draw: up from below
    gun: [[0, [0.05, -0.3, 0.05, -1.0, 0, 0.4]], [0.75, [0, 0.01, 0, 0.05, 0, 0], 'o'], [1, Z]],
    ev: [[0.05, 'snd', 'draw', 0.45], [0.72, 'snd', 'grip', 0.25]],
  };
  const mFirst = (keys, ev, dur = 1.1) => ({ dur, gun: keys.map((k) => [k[0], k[1], k[3]]), lean: keys.map((k) => [k[0], k[2] || 0, k[3]]), ev: [[0.03, 'snd', 'draw', 0.45]].concat(ev || []) });
  const RAISE = [0.05, -0.3, 0.05, -1.0, 0, 0.4];
  // an inspect: turned one way to look along the edge, then the other; a flourish of its own at the end
  const mInspect = (a, b, tail, ev) => {
    const keys = [[0, Z, 0], [0.14, a, -0.35], [0.42, a.map((v) => v * 1.06), -0.38], [0.56, b, 0.3], [0.8, b.map((v) => v * 1.05), 0.32]].concat(tail || [[1, Z, 0]]);
    return { dur: 3.2, gun: keys.map((k) => [k[0], k[1], k[3]]), lean: keys.map((k) => [k[0], k[2] || 0, k[3]]), ev };
  };
  const melee = (o) => Object.assign({ draw: MDRAW }, o);

  DEF.machete = melee({ // slashes: forehand down across, then a backhand coming back up
    swing: [
      SW([R0(), [0.18, [0.06, 0.07, 0, 0.6, 0, 0], -0.5, 's'], [0.33, [-0.18, -0.04, -0.06, -1.2, 0, 0], 0.6, 'i'], [0.45, [-0.34, -0.13, -0.1, -2.0, 0, 0], 1.05, 'o'], END]),
      SW([R0(), [0.16, [-0.2, -0.1, 0, -0.9, 0.3, 0], 0.9, 's'], [0.33, [-0.02, -0.02, -0.06, -1.3, -0.1, 0], 0.1, 'i'], [0.46, [0.12, 0.04, -0.06, -0.9, -0.5, 0], -0.7, 'o'], END]),
    ],
    first: mFirst([[0, RAISE, 0], [0.3, [0, 0.02, 0, 0.2, 0, 0], 0, 'o'], [0.36, [0, 0.03, 0, 0.25, 0, 0], 0], [0.66, [0, 0.03, 0, 0.25, 0, TAU], 0, 's'], [0.8, [0, 0.01, 0, 0.05, 0, TAU], 0], [1, [0, 0, 0, 0, 0, TAU], 0]], [[0.4, 'snd', 'whoosh', 0.35]]), // twirled round in the hand
    inspect: mInspect([-0.06, 0.06, 0.06, -0.4, 0.6, 0.5], [-0.04, 0.06, 0.06, -0.3, -0.4, -0.9], [[0.86, Z, 0], [0.93, [0, 0.02, 0, 0.1, 0, TAU], 0, 's'], [1, [0, 0, 0, 0, 0, TAU], 0]], [[0.88, 'snd', 'whoosh', 0.3]]),
  });
  DEF.bat = melee({ // swung flat across like a home run, and back the other way
    swing: [
      SW([R0(), [0.2, [0.1, 0.02, 0.04, -0.4, -0.5, 0], -1.0, 's'], [0.34, [-0.1, -0.04, -0.08, -1.1, 0.4, 0], 0.3, 'i'], [0.5, [-0.38, -0.06, -0.04, -1.2, 1.1, 0], 1.3, 'o'], END]),
      SW([R0(), [0.18, [-0.22, -0.08, 0, -1.0, 0.8, 0], 1.1, 's'], [0.34, [0.0, -0.06, -0.08, -1.2, 0, 0], 0.1, 'i'], [0.5, [0.16, -0.02, -0.02, -0.8, -0.7, 0], -0.9, 'o'], END]),
    ],
    first: mFirst([[0, RAISE, 0], [0.3, [0.04, 0.08, 0.06, 1.0, 0, 0], 0.3, 'o'], [0.55, [0.04, 0.08, 0.06, 1.0, 0, 0], 0.3], [0.68, [-0.02, -0.04, 0, -0.5, 0, 0], 0.2, 'i'], [0.75, [-0.01, -0.02, 0, -0.35, 0, 0], 0.15, 'o'], [1, Z, 0]], [[0.68, 'snd', 'slap', 0.5]]), // off your shoulder and slapped into your palm
    inspect: mInspect([-0.05, 0.05, 0.05, -0.2, 0.7, 0.9], [-0.04, 0.05, 0.05, -0.25, -0.5, -0.6], [[0.84, Z, 0], [0.9, [-0.01, -0.03, 0, -0.4, 0, 0], 0.15, 'i'], [0.94, [0, 0, 0, -0.1, 0, 0], 0.05, 'o'], [1, Z, 0]], [[0.9, 'snd', 'slap', 0.45]]),
  });
  DEF.crowbar = melee({ // hacked down from overhead, then a hooking swipe
    swing: [
      SW([R0(), [0.2, [0.0, 0.12, 0.04, 0.9, 0, 0.3], -0.15, 's'], [0.34, [-0.06, -0.04, -0.08, -1.4, 0, -0.2], 0.25, 'i'], [0.44, [-0.1, -0.16, -0.1, -2.2, 0, -0.35], 0.3, 'o'], [0.6, [-0.08, -0.12, -0.06, -1.9, 0, -0.2], 0.25], END]),
      SW([R0(), [0.18, [0.08, 0.04, 0, 0.2, -0.4, 0], -0.7, 's'], [0.34, [-0.12, -0.02, -0.08, -1.0, 0.5, 0.4], 0.6, 'i'], [0.46, [-0.28, -0.08, -0.06, -1.4, 0.8, 0.6], 1.0, 'o'], END]),
    ],
    first: mFirst([[0, RAISE, 0], [0.3, [0, 0.02, 0, 0.1, 0, 0], 0, 'o'], [0.42, [-0.01, -0.03, 0, -0.45, 0, 0], 0.1, 'i'], [0.48, [0, 0, 0, -0.2, 0, 0], 0.05, 'o'], [0.6, [-0.01, -0.03, 0, -0.45, 0, 0], 0.1, 'i'], [0.66, [0, 0, 0, -0.2, 0, 0], 0.05, 'o'], [1, Z, 0]], [[0.42, 'snd', 'slap', 0.4], [0.6, 'snd', 'slap', 0.45]]), // tapped into your palm, twice
    inspect: mInspect([-0.05, 0.06, 0.05, -0.3, 0.5, 1.2], [-0.04, 0.05, 0.05, -0.2, -0.5, -0.8]),
  });
  DEF.pipe = melee({ // a brutal overhead blow that bounces off
    swing: [SW([R0(), [0.22, [0.04, 0.1, 0.04, 0.75, 0, 0], -0.3, 's'], [0.35, [-0.12, -0.08, -0.08, -1.7, 0, 0], 0.5, 'i'], [0.42, [-0.14, -0.12, -0.1, -1.9, 0, 0], 0.55, 'o'], [0.52, [-0.12, -0.07, -0.07, -1.55, 0, 0], 0.5, 's'], END]),
      SW([R0(), [0.2, [0.1, 0.06, 0.03, 0.4, -0.3, 0], -0.6, 's'], [0.35, [-0.08, -0.06, -0.08, -1.4, 0.3, 0], 0.4, 'i'], [0.44, [-0.2, -0.1, -0.08, -1.7, 0.5, 0], 0.8, 'o'], END])],
    first: mFirst([[0, RAISE, 0], [0.4, [0, 0.0, 0.02, -0.1, 0, 0], 0.05, 's'], [0.55, [-0.01, -0.03, 0, -0.45, 0, 0], 0.1, 'i'], [0.62, [0, 0, 0, -0.2, 0, 0], 0.05, 'o'], [1, Z, 0]], [[0.55, 'snd', 'slap', 0.5]]),
    inspect: mInspect([-0.05, 0.05, 0.05, -0.3, 0.6, 0.3], [-0.04, 0.05, 0.05, -0.3, -0.6, -0.3]),
  });
  DEF.cleaver = melee({ // quick chops, the second from the other side
    swing: [
      SW([R0(), [0.18, [0.02, 0.08, 0.03, 0.5, 0, 0.2], -0.2, 's'], [0.32, [-0.1, -0.06, -0.06, -1.5, 0, 0.1], 0.35, 'i'], [0.42, [-0.14, -0.1, -0.08, -1.8, 0, 0.1], 0.4, 'o'], END]),
      SW([R0(), [0.18, [-0.12, 0.06, 0.02, 0.4, 0.3, 0], 0.5, 's'], [0.32, [0.0, -0.06, -0.06, -1.4, -0.2, 0], 0.0, 'i'], [0.42, [0.06, -0.1, -0.06, -1.7, -0.35, 0], -0.35, 'o'], END]),
    ],
    first: mFirst([[0, RAISE, 0], [0.3, [-0.03, 0.04, 0.04, -0.2, 0.3, 1.2], -0.2, 'o'], [0.6, [-0.03, 0.045, 0.045, -0.22, 0.32, 1.25], -0.22], [0.8, Z, 0], [1, Z, 0]], [[0.35, 'snd', 'tap', 0.3]]), // turned to catch the light on its edge
    inspect: mInspect([-0.06, 0.06, 0.06, -0.3, 0.5, 1.3], [-0.04, 0.05, 0.05, -0.3, -0.5, -1.0]),
  });
  DEF.axe = melee({ // from right over your head, down into them, stuck for a moment and wrenched free
    swing: [SW([R0(), [0.24, [0.02, 0.15, 0.05, 1.1, 0, 0], -0.2, 's'], [0.36, [-0.08, -0.08, -0.1, -1.8, 0, 0], 0.3, 'i'], [0.42, [-0.1, -0.18, -0.12, -2.3, 0, 0], 0.35, 'o'], [0.6, [-0.1, -0.17, -0.12, -2.25, 0, 0], 0.35], [0.68, [-0.06, -0.08, -0.06, -1.6, 0, 0.1], 0.25, 'o'], END]),
      SW([R0(), [0.22, [0.14, 0.08, 0.04, 0.3, -0.6, 0], -0.9, 's'], [0.36, [-0.06, -0.04, -0.1, -1.2, 0.4, 0], 0.4, 'i'], [0.48, [-0.3, -0.1, -0.08, -1.6, 0.9, 0], 1.0, 'o'], END])],
    first: mFirst([[0, [0.08, -0.36, 0.04, -1.4, 0, 0.3], 0.2], [0.35, [0, -0.06, 0, -0.4, 0, 0], 0.05, 's'], [0.58, [0.04, 0.1, 0.06, 1.1, 0, 0], -0.15, 'o'], [0.76, [0.03, 0.08, 0.05, 0.95, 0, 0], -0.12], [1, Z, 0]], [[0.4, 'snd', 'heavy', 0.4]], 1.2), // hefted up onto your shoulder
    inspect: mInspect([-0.05, 0.06, 0.05, -0.3, 0.5, 1.1], [-0.04, 0.05, 0.05, -0.2, -0.55, -0.7], [[0.86, Z, 0], [0.92, [0, -0.02, 0, -0.3, 0, 0], 0.08, 'i'], [1, Z, 0]], [[0.92, 'snd', 'heavy', 0.3]]),
  });
  DEF.katana = melee({ // three cuts in turn: across, rising, and straight down
    swing: [
      SW([R0(), [0.16, [0.12, 0.02, 0.02, -0.6, -0.6, 0], -1.2, 's'], [0.3, [-0.08, 0.0, -0.1, -1.3, 0.3, 0], 0.3, 'i'], [0.44, [-0.4, -0.02, -0.05, -1.4, 1.0, 0], 1.4, 'o'], END]),
      SW([R0(), [0.16, [-0.2, -0.18, 0, -1.6, 0.4, 0], 1.4, 's'], [0.3, [-0.02, -0.04, -0.1, -1.0, 0, 0], 0.2, 'i'], [0.44, [0.16, 0.1, -0.04, -0.2, -0.5, 0], -0.8, 'o'], END]),
      SW([R0(), [0.16, [-0.04, 0.12, 0.04, 0.8, 0, 0], 0, 's'], [0.3, [-0.1, -0.04, -0.1, -1.6, 0, 0], 0.05, 'i'], [0.42, [-0.12, -0.16, -0.1, -2.3, 0, 0], 0.05, 'o'], END]),
    ],
    first: mFirst([[0, [-0.35, -0.3, 0.05, -1.6, 1.2, 0], 1.2], [0.45, [-0.05, 0.0, -0.04, -0.6, 0.3, 0], 0.4, 'o'], [0.6, [0.06, 0.06, 0, 0.2, -0.2, 0], -0.2, 's'], [0.85, [0, 0.02, 0, 0.08, 0, 0], 0], [1, Z, 0]], [[0.08, 'snd', 'whoosh', 0.45], [0.42, 'snd', 'clink', 0.3]]), // drawn from your left hip
    inspect: mInspect([-0.08, 0.06, 0.08, -0.5, 0.7, PI / 2], [-0.05, 0.06, 0.06, -0.35, -0.45, -1.2], [[0.86, Z, 0], [0.92, [0.06, 0.0, 0, -0.6, -0.3, 0], -0.6, 's'], [1, Z, 0]], [[0.9, 'snd', 'whoosh', 0.35]]), // the blade turned flat to sight along its edge, then a flick to clean it
  });
  DEF.sledge = melee({ // a slow heave over the shoulder and a slam you feel
    swing: [SW([R0(), [0.22, [0.06, 0.14, 0.06, 1.2, -0.2, 0], -0.45, 's'], [0.3, [0.04, 0.12, 0.05, 1.15, -0.2, 0], -0.4], [0.36, [-0.08, -0.1, -0.1, -1.9, 0, 0], 0.3, 'i'], [0.42, [-0.1, -0.2, -0.12, -2.4, 0, 0], 0.35, 'o'], [0.7, [-0.08, -0.18, -0.1, -2.3, 0, 0], 0.3, 's'], END], [[0.38, 'kick', 0.01, 0.02]])],
    first: mFirst([[0, [0.1, -0.4, 0, -1.6, 0, 0.2], 0.2], [0.5, [0.04, -0.05, 0, -0.3, 0, 0], 0.1, 's'], [0.65, [0.04, 0.1, 0.06, 0.9, 0, 0], -0.2, 'o'], [0.78, [0.02, 0.08, 0.05, 0.8, 0, 0], -0.15], [1, Z, 0]], [[0.3, 'snd', 'heavy', 0.45]], 1.3), // dragged up off the floor
    inspect: mInspect([-0.04, 0.04, 0.04, -0.3, 0.4, 0.7], [-0.04, 0.04, 0.04, -0.3, -0.4, -0.7]),
  });
  DEF.scythe = melee({ // wide reaping sweeps, one way and back
    swing: [
      SW([R0(), [0.2, [0.14, 0.06, 0.04, -0.3, -0.8, 0], -1.0, 's'], [0.33, [-0.02, -0.02, -0.1, -1.0, 0.2, 0], 0.2, 'i'], [0.5, [-0.4, -0.06, -0.06, -1.1, 1.2, 0], 1.3, 'o'], END]),
      SW([R0(), [0.2, [-0.3, -0.04, 0, -1.0, 1.0, 0], 1.2, 's'], [0.33, [-0.04, -0.04, -0.1, -1.0, 0.1, 0], 0.1, 'i'], [0.5, [0.16, 0.0, -0.04, -0.6, -0.9, 0], -1.0, 'o'], END]),
    ],
    first: mFirst([[0, RAISE, 0], [0.25, [0, 0.04, 0, 0.2, 0, 0], 0, 'o'], [0.6, [0, 0.06, 0, 0.3, 0, TAU], 0, 's'], [0.8, [0, 0.02, 0, 0.1, 0, TAU], 0], [1, [0, 0, 0, 0, 0, TAU], 0]], [[0.3, 'snd', 'whoosh', 0.4], [0.45, 'snd', 'whoosh', 0.35]], 1.3), // spun round once
    inspect: mInspect([-0.05, 0.05, 0.05, -0.4, 0.5, 0.8], [-0.04, 0.05, 0.05, -0.3, -0.5, -0.8]),
  });
  // the odd ones (js/oddmelee.js)
  DEF.yoyo = melee({ // wound up by the ear and thrown from the wrist
    swing: [SW([R0(), [0.12, [0.02, 0.13, 0.08, 0.9, 0, 0.2], -0.1, 's'], [0.24, [-0.08, 0.02, -0.16, -0.7, 0, 0], 0.1, 'i'], [0.5, [-0.07, 0.0, -0.13, -0.5, 0, 0], 0.08, 'o'], [0.85, [-0.03, 0.03, 0.03, -0.1, 0, 0], 0.03, 's'], END])],
    first: mFirst([[0, RAISE, 0], [0.3, [0, 0.03, 0, 0.3, 0, 0], 0, 'o'], [0.5, [0, -0.03, -0.03, -0.35, 0, 0], 0.05, 's'], [0.7, [0, 0.03, 0.02, 0.35, 0, 0], 0, 's'], [1, Z, 0]], [[0.3, 'snd', 'clink', 0.3], [0.52, 'snd', 'whoosh', 0.35]]),
    inspect: mInspect([-0.06, 0.08, 0.06, 0.1, 0.5, 0.5], [-0.04, 0.08, 0.06, 0.1, -0.4, -0.6]),
  });
  DEF.carousel = melee({ // let go: the whole of you goes after it
    swing: [SW([R0(), [0.14, [0.06, 0.24, 0.1, 1.0, -0.2, 0], -0.3, 's'], [0.3, [-0.12, 0.0, -0.2, -0.9, 0.1, 0], 0.25, 'i'], [0.6, [-0.1, -0.02, -0.16, -0.7, 0.1, 0], 0.2, 'o'], END])],
    first: mFirst([[0, [0.08, -0.36, 0.04, -1.4, 0, 0.3], 0.2], [0.45, [0.02, 0.06, 0.04, 0.5, 0, 0], -0.1, 'o'], [0.62, [0.02, 0.05, 0.04, 0.42, 0, 0], -0.08], [1, Z, 0]], [[0.35, 'snd', 'clink', 0.4], [0.55, 'snd', 'heavy', 0.35]], 1.2),
    inspect: mInspect([-0.06, 0.09, 0.06, 0.15, 0.55, 0.4], [-0.04, 0.09, 0.06, 0.15, -0.45, -0.4]),
  });
  DEF.encore = melee({ // swung like an axe, and once in a while round over the head like you mean it
    swing: [SW([R0(), [0.22, [0.03, 0.14, 0.05, 1.0, 0, 0], -0.25, 's'], [0.34, [-0.08, -0.08, -0.1, -1.7, 0, 0], 0.3, 'i'], [0.42, [-0.1, -0.17, -0.12, -2.2, 0, 0], 0.35, 'o'], END]),
      SW([R0(), [0.2, [0.13, 0.06, 0.03, 0.1, -0.6, 0], -0.9, 's'], [0.34, [-0.06, -0.03, -0.1, -1.1, 0.4, 0], 0.4, 'i'], [0.48, [-0.32, -0.08, -0.07, -1.4, 0.9, 0], 1.0, 'o'], END]),
      SW([R0(), [0.2, [-0.22, -0.06, 0, -0.9, 0.8, 0], 1.0, 's'], [0.34, [-0.02, -0.03, -0.1, -1.1, 0, 0], 0.1, 'i'], [0.48, [0.16, 0.05, -0.05, -0.4, -0.7, 0], -0.9, 'o'], END])],
    first: mFirst([[0, RAISE, 0], [0.32, [-0.05, 0.04, 0.02, -0.5, 0.5, 0.9], 0.3, 'o'], [0.4, [-0.05, 0.02, 0.02, -0.55, 0.5, 0.9], 0.3], [0.48, [-0.05, 0.045, 0.02, -0.48, 0.5, 0.9], 0.3], [0.7, [0, 0.02, 0, 0.1, 0, 0], 0, 's'], [1, Z, 0]], [[0.36, 'snd', 'pluck', 0.5]], 1.2), // one strum before the show
    inspect: mInspect([-0.05, 0.07, 0.06, -0.35, 0.6, 1.1], [-0.04, 0.06, 0.05, -0.25, -0.5, -0.8]),
  });
  DEF.shears = melee({ // run in, open, and shut; flat, then on the slant
    swing: [SW([R0(), [0.18, [0.03, 0.05, 0.12, -0.35, 0.05, 0.9], -0.1, 's'], [0.33, [-0.12, 0.02, -0.26, -0.75, 0.1, 1.3], 0.15, 'i'], [0.5, [-0.12, 0.01, -0.22, -0.8, 0.12, 1.35], 0.15, 'o'], END]),
      SW([R0(), [0.18, [0.05, 0.08, 0.1, -0.1, -0.15, -0.5], -0.35, 's'], [0.33, [-0.12, 0.0, -0.25, -0.85, 0.1, -0.8], 0.4, 'i'], [0.5, [-0.14, -0.02, -0.2, -0.95, 0.15, -0.85], 0.45, 'o'], END])],
    first: mFirst([[0, RAISE, 0], [0.32, [-0.02, 0.04, 0.03, 0.2, 0.1, 0.6], 0, 'o'], [0.7, [-0.02, 0.04, 0.03, 0.2, 0.1, 0.6], 0], [1, Z, 0]], [[0.36, 'snd', 'clink', 0.35], [0.52, 'snd', 'clink', 0.4]]),
    inspect: mInspect([-0.06, 0.07, 0.06, -0.3, 0.55, 1.2], [-0.04, 0.06, 0.05, -0.25, -0.45, -0.9]),
  });
  DEF.stopsign = melee({ // slapped flat across, back again, and the third comes up from the floor
    swing: [SW([R0(), [0.2, [0.14, 0.02, 0.04, -0.3, -0.6, 0], -1.1, 's'], [0.33, [-0.08, -0.04, -0.1, -1.0, 0.3, 0], 0.3, 'i'], [0.5, [-0.38, -0.06, -0.05, -1.1, 1.0, 0], 1.2, 'o'], END]),
      SW([R0(), [0.2, [-0.26, -0.06, 0, -0.9, 0.9, 0], 1.1, 's'], [0.33, [0.0, -0.05, -0.1, -1.0, 0, 0], 0.1, 'i'], [0.5, [0.18, 0.0, -0.03, -0.7, -0.8, 0], -1.0, 'o'], END]),
      SW([R0(), [0.22, [0.06, -0.2, 0.05, -1.9, 0, 0], 0.5, 's'], [0.34, [-0.06, 0.02, -0.12, -0.7, 0, 0], 0.1, 'i'], [0.46, [-0.08, 0.2, -0.02, 0.8, 0, 0], -0.3, 'o'], [0.62, [-0.07, 0.17, 0, 0.7, 0, 0], -0.25], END])],
    first: mFirst([[0, [0.1, -0.4, 0, -1.6, 0, 0.2], 0.2], [0.5, [0.02, 0.05, 0.03, 0.4, 0, 0], -0.05, 'o'], [0.62, [0.02, 0.04, 0.03, 0.35, 0, 0], -0.05], [1, Z, 0]], [[0.3, 'snd', 'heavy', 0.4]], 1.2),
    inspect: mInspect([-0.05, 0.07, 0.05, -0.2, 0.5, 0.7], [-0.04, 0.07, 0.05, -0.2, -0.5, -0.7]),
  });
  DEF.chainsaw = melee({ // (its revving is its own: js/chainsaw.js) pull-started on the first draw
    first: mFirst([[0, RAISE, 0], [0.3, [0, 0, 0, 0.1, 0, 0], 0, 'o'], [0.42, [-0.02, 0.02, 0.03, 0.25, 0.1, 0.1], 0.1, 'o'], [0.5, [0, 0, 0, 0.05, 0, 0], 0], [0.62, [-0.02, 0.02, 0.03, 0.25, 0.1, 0.1], 0.1, 'o'], [0.7, [0, 0, 0, 0.05, 0, 0], 0], [1, Z, 0]], [[0.4, 'snd', 'whoosh', 0.35], [0.6, 'snd', 'whoosh', 0.4]], 1.2),
    inspect: mInspect([-0.05, 0.04, 0.05, -0.2, 0.5, 0.5], [-0.04, 0.04, 0.05, -0.2, -0.5, -0.5]),
  });

  // ======================= wonder weapons =======================
  // how each one recharges (its left hand at the points it has: userData.mag, .fore)
  const at = (A, k, dx = 0, dy = 0, dz = 0) => { const v = A.gun.userData[k]; return [v.x + dx, v.y + dy, v.z + dz]; };
  const STYLE = {
    // a crank on its left side turned round (n turns, r radius)
    crank: (A, o) => {
      const n = o.n || 2, r = o.r || 0.03, c = at(A, 'mag', 0.06, 0.02, 0), lh = [[0, 'r'], [0.12, { g: c, f: 'side', h: 'fist' }]], ev = [];
      const s = 0.14, e = 0.78;
      for (let i = 0; i <= n * 8; i++) { const a = (i / 8) * TAU, t = s + ((e - s) * i) / (n * 8); lh.push([t, { g: [c[0], c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r - r], f: 'side', h: 'fist' }, 'l']); if (i % 4 === 2) ev.push([t, 'snd', o.snd || 'click', 0.4]); }
      lh.push([0.92, 'r']); ev.push([0.82, 'snd', 'hum', 0.6]);
      return { gun: [[0, Z], [0.12, [-0.02, 0.03, 0.02, 0.1, 0.25, o.roll || 0.4]], [0.8, [-0.02, 0.03, 0.02, 0.1, 0.25, o.roll || 0.4]], [0.86, [0, 0.02, 0, 0.12, 0, 0], 'o'], [1, Z]], lh, ev };
    },
    // a cell slammed in from below
    slam: (A, o) => {
      const m = at(A, 'mag', 0, -0.03, 0), lo = [m[0] + 0.1, m[1] - 0.25, m[2]];
      return {
        gun: [[0, Z], [0.15, [-0.03, 0.04, 0.02, 0.1, 0.2, 0.6]], [0.55, [-0.03, 0.04, 0.02, 0.08, 0.2, 0.6]], [0.6, [-0.03, 0.06, 0.02, 0.18, 0.2, 0.55], 'o'], [0.7, [-0.02, 0.04, 0.02, 0.1, 0.15, 0.5]], [0.9, Z]],
        lh: [[0, 'r'], [0.15, { g: m, f: 'low', h: 'fist' }], [0.28, { g: lo, f: 'low', h: 'fist' }], [0.4, { g: lo, f: 'low', h: 'fist' }], [0.58, { g: m, f: 'low', h: 'fist' }, 'i'], [0.66, { g: [m[0], m[1] - 0.03, m[2]], f: 'low', h: 'relax' }], [0.9, 'r']],
        ev: [[0.2, 'snd', 'magOut', 0.5], [0.58, 'snd', 'magIn', 0.65], [0.6, 'kick', 0.006], [0.66, 'snd', 'hum', 0.6], [0.7, 'snd', 'zap', 0.4]],
      };
    },
    // a hand pump or bellows worked back and forth (n strokes)
    pump: (A, o) => {
      const n = o.n || 3, f = at(A, 'fore', 0, 0, 0), lh = [[0, 'r']], ev = [], gun = [[0, Z], [0.1, [-0.01, 0.02, 0.02, 0.15, 0.1, 0.2]]];
      for (let i = 0; i < n; i++) {
        const t0 = 0.12 + (i * 0.66) / n, d = 0.66 / n;
        lh.push([t0, { g: f, f: 'under', h: 'fist' }], [t0 + d * 0.45, { g: [f[0], f[1], f[2] - (o.len || 0.07)], f: 'under', h: 'fist' }, 'o'], [t0 + d, { g: f, f: 'under', h: 'fist' }, 'i']);
        gun.push([t0 + d * 0.45, [-0.01, 0.02, 0.03, 0.13, 0.1, 0.2]], [t0 + d, [-0.01, 0.025, 0.015, 0.17, 0.1, 0.2], 'o']);
        ev.push([t0 + d * 0.4, 'snd', o.snd1 || 'pumpBack', 0.45], [t0 + d * 0.95, 'snd', o.snd2 || 'pumpFwd', 0.45]);
      }
      gun.push([0.9, Z]); lh.push([0.92, 'r']); ev.push([0.8, 'snd', 'hum', 0.6]);
      return { gun, lh, ev };
    },
    // its front twisted round (a fan snapped shut and open)
    twist: (A, o) => ({
      gun: [[0, Z], [0.15, [-0.02, 0.03, 0.03, 0.1, 0.2, 0.3]], [0.35, [-0.02, 0.035, 0.03, 0.1, 0.2, -0.9], 'o'], [0.5, [-0.02, 0.035, 0.03, 0.1, 0.2, -0.85]], [0.65, [-0.02, 0.03, 0.03, 0.12, 0.2, 0.6], 'o'], [0.8, [-0.01, 0.02, 0.02, 0.1, 0.1, 0.3]], [1, Z]],
      lh: [[0, 'r'], [1, 'r']],
      ev: [[0.3, 'snd', 'whoosh', 0.5], [0.36, 'snd', 'click', 0.45], [0.6, 'snd', 'whoosh', 0.5], [0.66, 'snd', 'snapShut', 0.45], [0.75, 'snd', 'hum', 0.55]],
    }),
    // shaken hard (a snow globe)
    shake: (A, o) => {
      const gun = [[0, Z], [0.12, [-0.03, 0.05, 0.04, 0.2, 0.3, 0.2]]], ev = [];
      for (let i = 0; i < 6; i++) { const t = 0.18 + i * 0.09; gun.push([t, [-0.03, i % 2 ? 0.02 : 0.09, 0.04, i % 2 ? 0.1 : 0.35, 0.3, 0.2], 's']); if (i % 2 === 0) ev.push([t, 'snd', 'shell', 0.35]); }
      gun.push([0.8, [-0.03, 0.05, 0.04, 0.2, 0.3, 0.2]], [1, Z]); ev.push([0.78, 'snd', 'hum', 0.6]);
      return { gun, lh: [[0, 'r'], [1, 'r']], ev };
    },
    // its muzzle tipped up and something fed in at the top
    pour: (A, o) => {
      const s = at(A, 'sight', 0.0, 0.03, -0.02);
      return {
        gun: [[0, Z], [0.15, [-0.03, 0.04, 0.04, 0.7, 0.1, 0.1]], [0.7, [-0.03, 0.045, 0.04, 0.72, 0.1, 0.1]], [0.8, [0, 0.02, 0, 0.1, 0, 0], 'o'], [1, Z]],
        lh: [[0, 'r'], [0.2, { g: s, f: 'over', h: 'relax' }], [0.3, { g: [s[0], s[1] + 0.03, s[2]], f: 'over', h: 'fist' }], [0.45, { g: s, f: 'over', h: 'fist' }], [0.55, { g: [s[0], s[1] + 0.03, s[2]], f: 'over', h: 'fist' }], [0.68, { g: s, f: 'over', h: 'relax' }], [0.85, 'r']],
        ev: [[0.42, 'snd', 'shell', 0.35], [0.52, 'snd', 'shell', 0.35], [0.66, 'snd', 'hum', 0.6], [0.75, 'snd', 'zap', 0.35]],
      };
    },
    // stroked along its top, back to front, twice (something alive)
    breathe: (A, o) => {
      const s = at(A, 'sight', 0.0, 0.01, -0.06), e = at(A, 'sight', 0.0, 0.01, 0.08);
      return {
        gun: [[0, Z], [0.15, [-0.03, 0.04, 0.05, 0.15, 0.3, 0.3]], [0.4, [-0.03, 0.045, 0.05, 0.17, 0.3, 0.3]], [0.5, [-0.03, 0.04, 0.05, 0.14, 0.3, 0.3]], [0.75, [-0.03, 0.045, 0.05, 0.17, 0.3, 0.3]], [0.88, [0, 0.01, 0, 0.04, 0, 0]], [1, Z]],
        lh: [[0, 'r'], [0.15, { g: s, f: 'over', h: 'relax' }], [0.4, { g: e, f: 'over', h: 'relax' }], [0.5, { g: s, f: 'over', h: 'relax' }], [0.75, { g: e, f: 'over', h: 'relax' }], [0.9, 'r']],
        ev: [[0.18, 'snd', o.snd || 'hum', 0.45], [0.5, 'snd', o.snd || 'hum', 0.5], [0.78, 'snd', 'whoosh', 0.3]],
      };
    },
    // a dial on its side tuned (small turns back and forth)
    wind: (A, o) => {
      const d = at(A, 'mag', 0.05, 0.03, 0.0), lh = [[0, 'r'], [0.15, { g: d, f: 'side', h: 'fist' }]], ev = [];
      for (let i = 0; i < 6; i++) { const t = 0.2 + i * 0.09; lh.push([t, { g: d, f: 'side', h: 'fist', r: [0, 0, (i % 2 ? -1 : 1) * 0.5] }]); ev.push([t, 'snd', 'click', 0.35]); }
      lh.push([0.8, { g: d, f: 'side', h: 'fist' }], [0.92, 'r']); ev.push([0.6, 'snd', 'zap', 0.4], [0.8, 'snd', 'hum', 0.6]);
      return { gun: [[0, Z], [0.15, [-0.02, 0.03, 0.03, 0.1, 0.3, 0.35]], [0.8, [-0.02, 0.03, 0.03, 0.1, 0.3, 0.35]], [1, Z]], lh, ev };
    },
  };
  const WONDER = {
    jackpot: ['crank', { n: 1, r: 0.025, snd: 'click' }], saycheese: ['slam'], deadbeat: ['twist'], claw: ['slam'], dearjohn: ['slam'], catchofday: ['crank', { n: 3, r: 0.026, snd: 'tap' }],
    blownfuse: ['crank', { n: 3, r: 0.03 }], wraith: ['pour'], coil: ['crank', { n: 2, r: 0.03 }], thorn: ['breathe', { snd: 'whoosh' }], atomizer: ['slam'], kitsune: ['twist'],
    bonesaw: ['crank', { n: 3, r: 0.035, roll: 0.2 }], therapy: ['pump', { n: 3, snd1: 'charge', snd2: 'zap' }], hellfire: ['breathe'], cryo: ['slam'],
    buglamp: ['shake'], deadair: ['wind'], silentnight: ['shake'], lure: ['crank', { n: 3, r: 0.022, snd: 'tap' }], banshee: ['pump', { n: 2, len: 0.09, snd1: 'whoosh', snd2: 'whoosh' }],
    rookery: ['shake'], lasttrain: ['slam'], orrery: ['twist'], undertow: ['breathe'], glassblower: ['pour'], partycrash: ['pump', { n: 4, len: 0.06 }], calliope: ['crank', { n: 2, r: 0.04, roll: 0.3 }],
  };
  const WDRAW = {
    gun: [[0, [0.06, -0.24, 0.04, -0.9, -0.3, 0.45]], [0.75, [0, 0.006, 0, 0.05, 0, 0.02], 'o'], [1, Z]],
    lh: [[0, { g: [0.1, -0.22, 0.2], f: 'low', h: 'relax' }], [0.5, { g: [0.06, -0.1, 0.24], f: 'low', h: 'relax' }], [0.92, 'r']],
    ev: [[0.05, 'snd', 'draw', 0.45], [0.6, 'snd', 'hum', 0.4]],
  };
  for (const type in WONDER) {
    const [style, o] = WONDER[type];
    DEF[type] = {
      reload: (w, A) => STYLE[style](A, o || {}),
      draw: WDRAW,
      first: { dur: 1.3, // held up in front of you to look at the first time
        gun: [[0, WDRAW.gun[0][1]], [0.35, [-0.08, 0.06, 0.08, 0.1, 0.5, 0.35], 'o'], [0.7, [-0.08, 0.065, 0.085, 0.12, 0.55, 0.4]], [0.9, [0, 0.01, 0, 0.03, 0, 0]], [1, Z]],
        lh: [[0, { g: [0.1, -0.22, 0.2], f: 'low', h: 'relax' }], [0.4, 'r'], [1, 'r']], ev: [[0.03, 'snd', 'draw', 0.45], [0.3, 'snd', 'hum', 0.6], [0.5, 'snd', 'zap', 0.35]] },
      inspect: { dur: 3.2,
        gun: [[0, Z], [0.12, [-0.03, 0.04, 0.08, 0.12, 0.6, 0.55]], [0.38, [-0.03, 0.045, 0.085, 0.15, 0.65, 0.6]], [0.52, [0.0, 0.03, 0.06, 0.06, -0.4, -0.6]], [0.78, [0.0, 0.035, 0.065, 0.08, -0.42, -0.65]], [0.9, [0, 0.01, 0.02, 0.05, 0, 0]], [1, Z]],
        lh: [[0, 'r'], [1, 'r']], ev: [[0.2, 'snd', 'hum', 0.4], [0.6, 'snd', 'hum', 0.4]] },
    };
  }
})(window.SS = window.SS || {});
