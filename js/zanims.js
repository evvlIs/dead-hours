// DEAD HOURS — the dead attack, reel and die their own ways (each kind, and each one a little differently).
// Attacks: walkers claw, lunge in to bite or club you with one arm; runners slash left and right on the run; brutes
// raise both fists and bring them down together; riot zombies shove; stalkers rear up and rake; the Butcher chops; the
// Bride opens her arms and pulls you in. Hits: each kind reels its own way (thrown back, twisted round, a knee giving
// way, the riot zombie's arms up over its face); a long daze sways, a dance jigs, a scald flails. Deaths: walkers fall
// away from the shot, drop to their knees and pitch forward, spin round and go down sideways, or (often after a
// headshot) just crumple; runners go down at a run and skid; the big ones stagger and fall like a tree; spitters claw
// at their throats; stalkers flip onto their backs, legs curling and kicking.
// The blow still lands where it always did (0.38 s into an attack), so this only changes how it looks.
(function (SS) {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const ZA = SS.ZAnim = {};

  // ---------------- attacks ----------------
  // w: the wind-up (peaks at 0.3 s), s: the strike (from 0.3 to 0.42 s, held, then let go by 0.85 s)
  const phase = (t) => ({ w: sm(0, 0.3, t) * (1 - sm(0.3, 0.42, t)), s: sm(0.3, 0.42, t) * (1 - sm(0.55, 0.85, t)) });
  const ATK = {
    lunge(z, J, t) { // arms out wide, then they close round you and the head darts in to bite
      const { w, s } = phase(t);
      J.shL.rotation.set(-1.5 - 0.2 * w + 0.1 * s, 0, 0.45 * w - 0.25 * s); J.shR.rotation.set(-1.5 - 0.2 * w + 0.1 * s, 0, -0.45 * w + 0.25 * s);
      J.elL.rotation.x = J.elR.rotation.x = -0.2 - 0.9 * s;
      J.spine.rotation.x = 0.15 - 0.15 * w + 0.6 * s; J.chest.rotation.x = 0.2 * s; J.head.rotation.x = -0.3 * w + 0.55 * s;
    },
    club(z, J, t) { // one arm raised high and brought down like a club
      const { w, s } = phase(t), k = z._atkSide || 1, A = k > 0 ? 'R' : 'L', B = k > 0 ? 'L' : 'R', o = k > 0 ? -1 : 1;
      J['sh' + A].rotation.set(-1.2 - 1.75 * w + 0.7 * s, 0, o * (0.15 + 0.2 * w)); J['el' + A].rotation.x = -0.1 - 0.6 * w;
      J['sh' + B].rotation.set(-0.6, 0, -o * 0.45); J['el' + B].rotation.x = -0.3;
      J.spine.rotation.x = 0.15 - 0.2 * w + 0.55 * s; J.spine.rotation.y = k * (0.35 * w - 0.3 * s); J.head.rotation.x = -0.3 * w + 0.3 * s;
    },
    slash(z, J, t) { // a runner: left, then right, low and fast
      const uL = sm(0, 0.15, t) * (1 - sm(0.15, 0.27, t)), dL = sm(0.15, 0.27, t) * (1 - sm(0.6, 0.85, t));
      const uR = sm(0.12, 0.28, t) * (1 - sm(0.28, 0.4, t)), dR = sm(0.28, 0.4, t) * (1 - sm(0.6, 0.85, t));
      J.shL.rotation.set(-1.3 - 1.2 * uL + 1.0 * dL, 0, 0.3 * uL - 0.5 * dL); J.shR.rotation.set(-1.3 - 1.2 * uR + 1.0 * dR, 0, -0.3 * uR + 0.5 * dR);
      J.elL.rotation.x = -0.3 - 0.5 * uL; J.elR.rotation.x = -0.3 - 0.5 * uR;
      J.spine.rotation.x = 0.55; J.spine.rotation.y = 0.3 * (dL - dR); J.head.rotation.x = -0.4; J.head.rotation.z = 0.2 * (dR - dL);
      J.knL.rotation.x += 0.3; J.knR.rotation.x += 0.3; J.hips.position.y -= 0.05;
    },
    hammer(z, J, t) { // both fists up over its head and down together
      const w = sm(0, 0.32, t) * (1 - sm(0.32, 0.42, t)), s = sm(0.32, 0.42, t) * (1 - sm(0.6, 0.85, t));
      J.shL.rotation.set(-1.0 - 1.75 * w + 0.7 * s, 0, -0.25 * w); J.shR.rotation.set(-1.0 - 1.75 * w + 0.7 * s, 0, 0.25 * w);
      J.elL.rotation.x = J.elR.rotation.x = -0.2 - 0.5 * w;
      J.spine.rotation.x = 0.1 - 0.35 * w + 0.75 * s; J.head.rotation.x = -0.4 * w + 0.4 * s;
      J.knL.rotation.x += 0.45 * s; J.knR.rotation.x += 0.45 * s; J.hips.position.y -= 0.12 * s;
    },
    shove(z, J, t) { // the riot zombie: drawn back and thrown forward, both arms
      const { w, s } = phase(t);
      J.shL.rotation.set(-1.0 + 0.4 * w - 0.55 * s, 0, -0.1); J.shR.rotation.set(-1.0 + 0.4 * w - 0.55 * s, 0, 0.1);
      J.elL.rotation.x = J.elR.rotation.x = -0.3 - 1.3 * w + 0.25 * s;
      J.spine.rotation.x = 0.1 - 0.15 * w + 0.45 * s; J.spine.rotation.y = 0.25 * w - 0.2 * s; J.head.rotation.x = 0.2 * s;
    },
    chop(z, J, t) { // the Butcher: the cleaver arm high, then down across
      const { w, s } = phase(t);
      J.shR.rotation.set(-1.2 - 1.8 * w + 0.9 * s, 0, -0.2 - 0.3 * w + 0.5 * s); J.elR.rotation.x = -0.2 - 0.7 * w;
      J.shL.rotation.set(-0.9, 0, 0.35); J.elL.rotation.x = -0.6;
      J.spine.rotation.x = 0.15 - 0.2 * w + 0.5 * s; J.spine.rotation.y = 0.4 * w - 0.45 * s; J.head.rotation.x = -0.25 * w + 0.25 * s;
    },
    embrace(z, J, t) { // the Bride: arms opened wide... and closed round you
      const { w, s } = phase(t);
      J.shL.rotation.set(-1.3, 0, 1.2 * w - 0.35 * s); J.shR.rotation.set(-1.3, 0, -1.2 * w + 0.35 * s);
      J.elL.rotation.x = J.elR.rotation.x = -0.2 - 0.8 * s;
      J.spine.rotation.x = 0.1 + 0.4 * s; J.head.rotation.x = -0.2 * w + 0.5 * s;
    },
    rake(z, J, t) { // the stalker: its chest rears up off the floor and both claws rake down
      const { w, s } = phase(t);
      J.spine.rotation.x = -0.75 * w + 0.2 * s; J.chest.rotation.x = -0.2 * w;
      J.shL.rotation.x = J.shR.rotation.x = -2.6 - 0.6 * w + 1.0 * s;
      J.elL.rotation.x = J.elR.rotation.x = -0.7 * w; J.head.rotation.x = -1.1 + 0.75 * w + 0.3 * s;
    },
  };
  const ATK_OF = { walker: ['claw', 'lunge', 'club', 'club'], runner: ['slash', 'slash', 'lunge'], brute: ['hammer', 'hammer', 'club'], riot: ['shove', 'club'], spitter: ['lunge', 'claw'],
    stalker: ['rake'], butcher: ['chop'], screamer: ['claw', 'lunge'], abom: ['hammer'], bride: ['embrace'] };
  // returns true when it posed the attack (false: the old two-handed swipe, 'claw')
  ZA.attack = (z, J, r) => {
    if (z._atkSt === undefined || z.st < z._atkSt) { z._atkV = pick(ATK_OF[z.type] || ['claw']); z._atkSide = Math.random() < 0.6 ? 1 : -1; } // a new attack: which one
    z._atkSt = z.st;
    const f = ATK[z._atkV]; if (!f) return false;
    f(z, J, z.st, r); return true;
  };

  // ---------------- hit reactions ----------------
  const STAG_OF = { walker: ['reel', 'twist', 'buckle'], runner: ['twist', 'stumble'], brute: ['shrug'], riot: ['guard'], spitter: ['buckle', 'reel'], bride: ['reel'] };
  const STAG = {
    reel(J, k) { J.spine.rotation.x -= 0.35 * k; J.head.rotation.x -= 0.6 * k; J.shL.rotation.z += 0.7 * k; J.shR.rotation.z -= 0.7 * k; J.shL.rotation.x += 0.4 * k; J.shR.rotation.x += 0.4 * k; },
    twist(J, k, sd) { J.spine.rotation.y += 0.7 * k * sd; J.chest.rotation.y += 0.3 * k * sd; J.head.rotation.z += 0.4 * k * sd; J['sh' + (sd > 0 ? 'L' : 'R')].rotation.z += 0.8 * k * sd; },
    buckle(J, k, sd) { // doubled over, clutching its gut, one knee going
      J['kn' + (sd > 0 ? 'L' : 'R')].rotation.x += 0.9 * k; J.hips.position.y -= 0.12 * k; J.spine.rotation.x += 0.75 * k; J.head.rotation.x += 0.4 * k;
      J.shL.rotation.x = lerp(J.shL.rotation.x, -0.6, k); J.shR.rotation.x = lerp(J.shR.rotation.x, -0.6, k); J.shL.rotation.z = lerp(J.shL.rotation.z, -0.3, k); J.shR.rotation.z = lerp(J.shR.rotation.z, 0.3, k);
      J.elL.rotation.x = lerp(J.elL.rotation.x, -1.6, k); J.elR.rotation.x = lerp(J.elR.rotation.x, -1.6, k);
    },
    stumble(J, k, sd) { J.hips.rotation.z += 0.15 * k * sd; J.spine.rotation.z -= 0.3 * k * sd; J.thL.rotation.z += 0.25 * k * sd; J.head.rotation.z -= 0.3 * k * sd; J.shL.rotation.z += 0.5 * k; J.shR.rotation.z -= 0.5 * k; },
    shrug(J, k) { J.spine.rotation.x += 0.25 * k; J.head.rotation.x -= 0.35 * k; J.shL.rotation.z += 0.25 * k; J.shR.rotation.z -= 0.25 * k; },
    guard(J, k) { // the riot zombie throws its arms up over its face
      J.shL.rotation.x = lerp(J.shL.rotation.x, -2.2, k); J.shL.rotation.z = lerp(J.shL.rotation.z, -0.5, k); J.elL.rotation.x = lerp(J.elL.rotation.x, -2.1, k);
      J.shR.rotation.x = lerp(J.shR.rotation.x, -2.2, k); J.shR.rotation.z = lerp(J.shR.rotation.z, 0.5, k); J.elR.rotation.x = lerp(J.elR.rotation.x, -2.1, k);
      J.spine.rotation.x += 0.6 * k; J.head.rotation.x += 0.3 * k;
    },
    dazed(J, k, sd, t) { // rung like a bell: the head lolls round, the arms hang, the knees go soft
      J.head.rotation.x += (0.35 + Math.sin(t * 2.1) * 0.2) * k; J.head.rotation.z += Math.sin(t * 1.7) * 0.45 * k; J.spine.rotation.z += Math.sin(t * 1.3) * 0.12 * k; J.spine.rotation.x += 0.2 * k;
      J.shL.rotation.x = lerp(J.shL.rotation.x, 0.15 + Math.sin(t * 1.9) * 0.15, k); J.shR.rotation.x = lerp(J.shR.rotation.x, 0.15 + Math.sin(t * 1.9 + 2) * 0.15, k);
      J.elL.rotation.x = lerp(J.elL.rotation.x, -0.1, k); J.elR.rotation.x = lerp(J.elR.rotation.x, -0.1, k); J.knL.rotation.x += 0.15 * k; J.knR.rotation.x += 0.15 * k;
    },
    jig(J, k, sd, t) { // the Calliope's tune: arms up and waving, knees bouncing in turn
      const b = Math.sin(t * 9);
      J.shL.rotation.x = lerp(J.shL.rotation.x, -2.5 + b * 0.3, k); J.shR.rotation.x = lerp(J.shR.rotation.x, -2.5 - b * 0.3, k);
      J.shL.rotation.z = lerp(J.shL.rotation.z, 0.5 + b * 0.3, k); J.shR.rotation.z = lerp(J.shR.rotation.z, -0.5 + b * 0.3, k); J.elL.rotation.x = lerp(J.elL.rotation.x, -0.6, k); J.elR.rotation.x = lerp(J.elR.rotation.x, -0.6, k);
      J.knL.rotation.x += Math.max(0, b) * 0.7 * k; J.knR.rotation.x += Math.max(0, -b) * 0.7 * k; J.thL.rotation.x -= Math.max(0, b) * 0.4 * k; J.thR.rotation.x -= Math.max(0, -b) * 0.4 * k;
      J.head.rotation.z += Math.sin(t * 4.5) * 0.3 * k; J.spine.rotation.z += b * 0.08 * k;
    },
    scald(J, k, sd, t) { // scalding steam: arms up over its face, shaking, bent away from it
      const sh = Math.sin(t * 31) * 0.12;
      J.shL.rotation.x = lerp(J.shL.rotation.x, -2.4 + sh, k); J.shR.rotation.x = lerp(J.shR.rotation.x, -2.4 - sh, k); J.shL.rotation.z = lerp(J.shL.rotation.z, -0.35, k); J.shR.rotation.z = lerp(J.shR.rotation.z, 0.35, k);
      J.elL.rotation.x = lerp(J.elL.rotation.x, -2.0, k); J.elR.rotation.x = lerp(J.elR.rotation.x, -2.0, k);
      J.spine.rotation.x += (0.45 + sh) * k; J.head.rotation.x += 0.5 * k; J.spine.rotation.y += Math.sin(t * 3) * 0.3 * k;
    },
  };
  // a fresh heavy hit (stag 0.3 to 1.4: a big bullet, a stun, a shockwave) plays a short reaction; a long one (daze,
  // dance, scald) holds its own sway for as long as it lasts
  ZA.stagger = (z, J, dt) => {
    const st = z.stag || 0, prev = z._stagPrev || 0; z._stagPrev = st;
    if (st > prev + 0.05 && st >= 0.3) {
      const w = z.wfx || {}, long = st > 1.4;
      z._stagV = long ? (w.dance > 0 ? 'jig' : w.steam > 0 ? 'scald' : 'dazed') : pick(STAG_OF[z.type] || ['reel']);
      z._stagLong = long; z._stagAge = 0; z._stagSd = z.flSide || (Math.random() < 0.5 ? -1 : 1);
    }
    if (!z._stagV) return;
    const a = (z._stagAge += dt);
    let k;
    if (z._stagLong) { if (st <= 0) { z._stagV = null; return; } k = Math.min(1, a / 0.3) * Math.min(1, st / 0.4); }
    else { if (a > 0.6) { z._stagV = null; return; } k = Math.min(1, a / 0.06) * (1 - sm(0.22, 0.6, a)); }
    STAG[z._stagV](J, k, z._stagSd, z.jawT || a);
  };

  // ---------------- deaths ----------------
  const DIE_OF = { walker: ['fall', 'fall', 'knees', 'spin', 'crumple'], runner: ['skid', 'skid', 'spin'], brute: ['topple'], riot: ['knees', 'fall'], spitter: ['choke'], stalker: ['flip'],
    butcher: ['topple'], abom: ['topple'], screamer: ['choke'], bride: ['fall'] };
  // called the moment it dies: which way it goes (away from the shot where it can)
  ZA.pickDeath = (z, head, dir) => {
    z.dStyle = z.crawler ? 'fall' : head && (z.type === 'walker' || z.type === 'riot') && Math.random() < 0.45 ? 'crumple' : pick(DIE_OF[z.type] || ['fall']);
    const f = z.face || 0, side = dir ? dir.x * Math.cos(f) - dir.z * Math.sin(f) : 0, fwd = dir ? dir.x * Math.sin(f) + dir.z * Math.cos(f) : 0;
    z.dSide = side ? -Math.sign(side) : Math.random() < 0.5 ? -1 : 1; // rolls the way the shot pushed it
    if (dir && Math.random() < 0.85 && Math.abs(fwd) > 0.25) z.fallDir = fwd > 0 ? 1 : -1; // shot from behind: on its face; from the front: on its back
    if (z.dStyle === 'skid') { // how far it can slide before something is in the way (the body lies a body-length on from there)
      const g = z.g, sx = Math.sin(f), sz = Math.cos(f); z.dSlide = 0;
      for (const d of [1.5, 1.0, 0.5]) if (!g || !g.clearLine || g.clearLine(z.pos.x, z.pos.z, z.pos.x + sx * (d + 1.4), z.pos.z + sz * (d + 1.4))) { z.dSlide = d; break; }
      if (!z.dSlide) z.dStyle = 'knees';
    }
  };
  const twitch = (z, J) => { // nerves still firing after it is down
    const t = z.st, fade = clamp(1 - (t - 1.6) / 6, 0, 1); if (t < 1.6 || !fade) return;
    const q = t + (z.seed || 0), g1 = Math.max(0, Math.sin(q * 1.7) - 0.75) * 4 * fade, g2 = Math.max(0, Math.sin(q * 2.3 + 1) - 0.8) * 5 * fade;
    J.thL.rotation.x += g1 * Math.sin(q * 31) * 0.3; J.shR.rotation.z -= g2 * Math.sin(q * 29) * 0.35; J.head.rotation.z += g2 * Math.sin(q * 41) * 0.15;
  };
  const DIE = {
    knees(z, J, r, t) { // down onto its knees, swaying... then onto its face
      const kneel = sm(0, 0.45, t), fall = sm(1.1, 1.6, t), e = fall * fall, kn = kneel * (1 - fall), sway = Math.sin(t * 5) * 0.08 * (1 - fall);
      r.rotation.x = 1.45 * e; r.rotation.z = 0;
      J.thL.rotation.x = J.thR.rotation.x = -0.15 * kn; J.knL.rotation.x = J.knR.rotation.x = 1.75 * kn + 0.15 * fall; J.hips.position.y = lerp(0.93, 0.5, kn);
      J.spine.rotation.x = 0.15 * kneel + sway + 0.2 * fall; J.spine.rotation.z = sway; J.head.rotation.x = 0.6 * kneel; J.head.rotation.z = 0.3 * kneel * z.dSide;
      J.shL.rotation.set(0.1 - 0.9 * fall, 0, 0.1 + 0.3 * fall); J.shR.rotation.set(0.1 - 0.9 * fall, 0, -0.1 - 0.3 * fall); J.elL.rotation.x = J.elR.rotation.x = -0.15;
      if (z.deadT <= 9) r.position.y = 0.07 * e * z.scale;
      twitch(z, J);
    },
    spin(z, J, r, t) { // spun round by the shot and down on its side
      const e = sm(0, 0.8, t), down = sm(0.3, 0.9, t);
      r.rotation.y += 2.2 * e * z.dSide; r.rotation.x = 0; r.rotation.z = z.dSide * 1.45 * down * down;
      const fling = Math.sin(clamp(t / 0.6, 0, 1) * Math.PI);
      J.shL.rotation.set(-0.6 * fling, 0, 1.3 * fling + 0.3 * down); J.shR.rotation.set(-0.6 * fling, 0, -1.3 * fling - 0.3 * down); J.elL.rotation.x = J.elR.rotation.x = -0.3;
      J.knL.rotation.x = 0.5 * down; J.knR.rotation.x = 0.2 * down; J.thL.rotation.x = -0.3 * down; J.thR.rotation.x = 0; J.hips.position.y = 0.93;
      J.head.rotation.z = -0.5 * down * z.dSide; J.spine.rotation.z = 0.2 * down * z.dSide; J.spine.rotation.x = 0.1;
      if (z.deadT <= 9) r.position.y = 0.1 * down * z.scale;
      twitch(z, J);
    },
    crumple(z, J, r, t) { // the legs just go: it folds straight down where it stood, then tips over
      const d = sm(0, 0.35, t), tip = sm(0.6, 1.05, t);
      r.rotation.x = 0; r.rotation.z = z.dSide * 1.2 * tip * tip;
      J.hips.position.y = lerp(0.93, 0.4, d); J.thL.rotation.x = J.thR.rotation.x = -1.0 * d; J.knL.rotation.x = J.knR.rotation.x = 2.2 * d;
      J.spine.rotation.x = 0.9 * d; J.spine.rotation.z = 0; J.head.rotation.x = 0.8 * d; J.head.rotation.z = 0.4 * d * z.dSide;
      J.shL.rotation.set(0.2, 0, 0.15 + 0.4 * tip); J.shR.rotation.set(0.2, 0, -0.15 - 0.4 * tip); J.elL.rotation.x = J.elR.rotation.x = -0.1;
      if (z.deadT <= 9) r.position.y = 0.1 * tip * z.scale;
      twitch(z, J);
    },
    skid(z, J, r, t) { // a runner going down at full tilt: thrown onto its face and skidding on
      const e = sm(0, 0.35, t), slide = (z.dSlide || 1.5) * (1 - Math.exp(-t * 3.2)), bounce = Math.abs(Math.sin(t * 12)) * 0.06 * Math.exp(-t * 4);
      r.rotation.x = 1.5 * e; r.rotation.z = 0; r.position.x += Math.sin(z.face) * slide; r.position.z += Math.cos(z.face) * slide;
      if (z.deadT <= 9) r.position.y = (0.08 * e + bounce) * z.scale;
      J.shL.rotation.set(-2.4 * (1 - e) + 0.4 * e, 0, 0.5 * e); J.shR.rotation.set(-2.2 * (1 - e) + 0.3 * e, 0, -0.6 * e); J.elL.rotation.x = J.elR.rotation.x = -0.4;
      J.thL.rotation.x = 0.3 * e; J.thR.rotation.x = 0; J.knL.rotation.x = 0.9 * e; J.knR.rotation.x = 0.4 * e; J.hips.position.y = 0.93; J.head.rotation.z = 0.5 * e * z.dSide;
      const fx = z.g && z.g.fx; if (z.dSmear === undefined) z.dSmear = 0;
      if (fx && fx.floorSplat && z.dSmear < 3 && t > [0.25, 0.45, 0.7][z.dSmear]) { // a smear of blood where it slid
        const k = (z.dSlide || 1.5) * (1 - Math.exp(-[0.25, 0.45, 0.7][z.dSmear] * 3.2)) + 0.5; z.dSmear++;
        fx.floorSplat(z.pos.x + Math.sin(z.face) * k, z.pos.z + Math.cos(z.face) * k, 0.35 + Math.random() * 0.2);
      }
      twitch(z, J);
    },
    topple(z, J, r, t) { // the big ones: a step back, a sway... and down like a felled tree
      const back = sm(0, 0.45, t), sway = Math.sin(clamp((t - 0.4) / 0.6, 0, 1) * Math.PI) * 0.12, fall = sm(1.0, 1.9, t), e = fall * fall;
      r.rotation.x = -0.1 * back - sway - 1.45 * e; r.rotation.z = 0;
      J.spine.rotation.x = -0.25 * back; J.head.rotation.x = -0.5 * back + 0.3 * e; J.hips.position.y = 0.93;
      J.shL.rotation.set(-0.5 * back - 0.6 * e, 0, 0.4 + 0.9 * e); J.shR.rotation.set(-0.5 * back - 0.6 * e, 0, -0.4 - 0.9 * e); J.elL.rotation.x = J.elR.rotation.x = -0.2;
      J.knL.rotation.x = 0.4 * back * (1 - e); J.knR.rotation.x = 0.05; J.thL.rotation.x = 0.2 * back; J.thR.rotation.x = 0;
      if (z.deadT <= 9) r.position.y = 0.1 * e * z.scale;
      if (t >= 1.9 && !z._thud) { // the floor shakes
        z._thud = true; const g = z.g;
        if (g && z.dist < 16) { const v = clamp(1.2 - z.dist / 16, 0.15, 1); g.shake = Math.max(g.shake || 0, 0.4 * v); if (SS.Audio.slam) SS.Audio.slam(0.35 * v, g.sp(z)); }
      }
      twitch(z, J);
    },
    choke(z, J, r, t) { // hands at its throat, shaking, then over on its side
      const c = sm(0, 0.3, t), fall = sm(1.2, 1.7, t), hold = c * (1 - fall), shake = Math.sin(t * 38) * 0.1 * (1 - fall), sag = sm(0.4, 1.2, t);
      r.rotation.x = 0; r.rotation.z = z.dSide * 1.45 * fall * fall;
      J.shL.rotation.set(-1.3 * hold + 0.2 * fall, 0, -0.6 * hold + 0.3 * fall); J.shR.rotation.set(-1.3 * hold + 0.2 * fall, 0, 0.6 * hold - 0.3 * fall); J.elL.rotation.x = J.elR.rotation.x = -2.2 * hold - 0.2;
      J.head.rotation.x = -0.5 * c + shake; J.head.rotation.z = shake; J.spine.rotation.x = 0.2 * c + shake * 0.5; J.spine.rotation.y = Math.sin(t * 6) * 0.2 * (1 - fall);
      J.knL.rotation.x = J.knR.rotation.x = 0.5 * sag; J.thL.rotation.x = J.thR.rotation.x = -0.2 * sag; J.hips.position.y = 0.93 - 0.1 * sag;
      if (z.deadT <= 9) r.position.y = 0.1 * fall * z.scale;
      twitch(z, J);
    },
    flip(z, J, r, t) { // the stalker: rolled over onto its back, legs curling and kicking like an insect's
      const f = sm(0, 0.5, t), fade = clamp(1 - (t - 0.5) / 5, 0, 1), k1 = Math.sin(t * 9) * 0.5 * fade, k2 = Math.sin(t * 11 + 1) * 0.5 * fade;
      r.rotation.x = 1.35; r.rotation.z = 0; if (z.deadT <= 9) r.position.y = (0.22 + 0.08 * Math.sin(f * Math.PI)) * z.scale;
      J.hips.rotation.y = Math.PI * f * z.dSide; // the whole body turns over about its spine
      J.shL.rotation.set(lerp(-2.6, -1.2, f) + k1 * 0.4, 0, 0.3); J.shR.rotation.set(lerp(-2.6, -1.2, f) + k2 * 0.4, 0, -0.3); // arms and legs curl up off its belly
      J.elL.rotation.x = -1.3 * f + k2 * 0.3; J.elR.rotation.x = -1.3 * f + k1 * 0.3;
      J.thL.rotation.x = lerp(1.2, -1.0, f) + k1 * 0.3; J.thR.rotation.x = lerp(1.2, -1.0, f) + k2 * 0.3; J.knL.rotation.x = J.knR.rotation.x = 1.5;
      J.head.rotation.x = -1.1 * (1 - f) + 0.3 * f; J.spine.rotation.x = 0;
    },
  };
  // returns true when it posed the death (false: the old fall, 'fall')
  ZA.death = (z, J, r) => {
    if (!z.dStyle) ZA.pickDeath(z);
    const f = DIE[z.dStyle]; if (!f || (z.crawler && z.dStyle !== 'flip')) return false;
    f(z, J, r, z.st); return true;
  };
})(window.SS = window.SS || {});
