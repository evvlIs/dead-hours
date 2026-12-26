// DEAD HOURS — touch controls for phones and tablets (iOS, Android)
// Left side: floating move stick (push to the edge to sprint). Right side: drag to look.
// Buttons: FIRE (hold, and drag it to keep aiming), AIM, RELOAD, SWAP, KNIFE, USE, menu.
(function (SS) {
  const LOOK_SENS = 1.5;   // px of finger travel → game.look() units (× Touch sensitivity setting)
  const STICK_R = 62;      // stick radius in px

  SS.Touch = {
    // The touch controls show while the player is using the touchscreen. Phones start with them, and every device switches the
    // moment it sees the other kind of input: a finger on the screen brings them, a real mouse or touchpad takes them away
    // (touchscreen laptops have both).
    enabled: SS.mobile && !SS.finePointer,
    onSwitch: null, // (touch, byClick) → main.js grabs or frees the mouse
    set(on, byClick) {
      on = !!on;
      if (on === this.enabled) return;
      this.enabled = on;
      document.body.classList.toggle('touch', on);
      if (this.onSwitch) this.onSwitch(on, !!byClick);
    },
    init(getGame, onMenu) {
      document.body.classList.toggle('touch', this.enabled);
      let mouseRun = 0; // how far a real mouse has moved since the last touch (a stray nudge does not count)
      addEventListener('touchstart', () => { mouseRun = 0; this.set(true); }, { passive: true, capture: true });
      addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') this.set(false, true); }, true);
      addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || !this.enabled) return;
        mouseRun += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
        if (mouseRun > 60) this.set(false);
      }, { passive: true });
      const layer = document.getElementById('touchLayer');
      const base = document.getElementById('stickBase'), knob = document.getElementById('stickKnob');
      let stick = null, look = null, fireId = null, thr = null;

      const btn = (act) => layer.querySelector(`[data-act="${act}"]`);
      const press = (el, on) => el && el.classList.toggle('on', on);

      const startStick = (t) => {
        stick = { id: t.identifier, x0: t.clientX, y0: t.clientY };
        base.style.cssText = `display:block;left:${t.clientX}px;top:${t.clientY}px`;
        knob.style.transform = 'translate(-50%,-50%)';
      };
      const moveStick = (t) => {
        const g = getGame(); if (!g) return;
        let dx = t.clientX - stick.x0, dy = t.clientY - stick.y0;
        const d = Math.hypot(dx, dy);
        if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
        knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        const k = Math.min(1, d / STICK_R);
        const x = (dx / STICK_R), y = (-dy / STICK_R);
        g.stick = { x: Math.abs(x) < 0.12 ? 0 : x, y: Math.abs(y) < 0.12 ? 0 : y, run: k > 0.96 && -dy > STICK_R * 0.7 };
      };
      const endStick = () => { stick = null; base.style.display = 'none'; const g = getGame(); if (g) g.stick = null; };

      const onStart = (e) => {
        const g = getGame(); if (!g) return;
        e.preventDefault();
        SS.Audio.init();
        for (const t of e.changedTouches) {
          const el = t.target.closest ? t.target.closest('[data-act]') : null;
          const act = el && el.dataset.act;
          if (act) {
            press(el, true);
            if (act === 'fire') { fireId = t.identifier; g.setTrigger(true); if (!look) look = { id: t.identifier, x: t.clientX, y: t.clientY }; }
            else if (act === 'aim') { g.adsHeld = !g.adsHeld; press(el, g.adsHeld); if (g.adsHeld && SS.settings().aimAssist) g.snapAssist(); }
            else if (act === 'reload') { const w = g.weapon, d = w && SS.wdef(w); if (d && g.inspect && (d.melee || w.mag >= d.mag || w.reserve <= 0)) g.inspect(); else g.reload(); } // R with nothing to reload: look the weapon over
            else if (act === 'swap') g.switchWeapon();
            else if (act === 'knife') g.knife();
            else if (act === 'ability') g.ability();
            else if (act === 'throw') { const at = t.identifier; thr = { id: at, tm: setTimeout(() => { if (thr && thr.id === at) { thr = null; const q = getGame(); if (q && q.thr) q.thr.pick(); } }, 380) }; } // tap: throw; hold: pick another
            else if (act === 'rain') g.makeItRain();
            else if (act === 'spray') g.spray();
            else if (act === 'emote') { if (g.emo) { if (g.emo.open) g.emo.close(false); else g.emo.show(); } }
            else if (act === 'jump') g.jumpBuf = 0.15;
            else if (act === 'crouch') { g.crouchOn = !g.crouchOn; press(el, g.crouchOn); }
            else if (act === 'use') { g.keys.KeyE = true; g.interact(); }
            else if (act === 'menu') onMenu();
            else if (act === 'view') g.setView(g.view === 'first' ? 'third' : 'first');
            continue;
          }
          const pr = document.getElementById('prompt'); // tapping the gold prompt line works like USE too
          if (pr && pr.style.display === 'block') { const r = pr.getBoundingClientRect(); if (t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top - 10 && t.clientY <= r.bottom + 10) { g.interact(); continue; } }
          if (!stick && t.clientX < innerWidth * 0.42) startStick(t);
          else if (!look) look = { id: t.identifier, x: t.clientX, y: t.clientY };
        }
      };
      const onMove = (e) => {
        const g = getGame(); if (!g) return;
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (stick && t.identifier === stick.id) moveStick(t);
          else if (look && t.identifier === look.id) {
            const k = LOOK_SENS * SS.settings().touchSens / SS.settings().mouseSens; // look() applies mouseSens too
            g.look((t.clientX - look.x) * k, (t.clientY - look.y) * k);
            look.x = t.clientX; look.y = t.clientY;
          }
        }
      };
      const onEnd = (e) => {
        const g = getGame();
        for (const t of e.changedTouches) {
          if (stick && t.identifier === stick.id) endStick();
          if (look && t.identifier === look.id) look = null;
          if (thr && t.identifier === thr.id) { clearTimeout(thr.tm); thr = null; if (g && g.thr) g.thr.use(); }
          if (t.identifier === fireId) { fireId = null; if (g) g.setTrigger(false); press(btn('fire'), false); }
          const el = t.target.closest ? t.target.closest('[data-act]') : null;
          if (el && el.dataset.act !== 'aim' && el.dataset.act !== 'crouch') press(el, false);
          if (el && el.dataset.act === 'use' && g) g.keys.KeyE = false;
        }
      };
      layer.addEventListener('touchstart', onStart, { passive: false });
      layer.addEventListener('touchmove', onMove, { passive: false });
      layer.addEventListener('touchend', onEnd);
      layer.addEventListener('touchcancel', onEnd);

      // Stop iOS from zooming / bouncing the page
      document.addEventListener('gesturestart', (e) => e.preventDefault());
      document.addEventListener('dblclick', (e) => { if (this.enabled) e.preventDefault(); });
    },
    // Called every frame: show USE only when there is something to use, keep AIM in sync
    update(g) {
      if (!this.enabled || !g) return;
      const use = document.querySelector('#touchLayer [data-act="use"]');
      const show = !!(g.reviveTarget || g.nearLoot || (g.pets && g.pets.near) || (g.box && g.box.near) || (g.eggs && g.eggs.near) || (g.perks && g.perks.near) || (g.market && g.market.near) || (g.wallbuys && g.wallbuys.near) || (g.forge && g.forge.near && g.forge.near.act) || g.doorNear) && !g.isOut(); // perk machines, wall buys, doors and The Witching Hour too
      if (use && use.classList.contains('show') !== show) use.classList.toggle('show', show);
      const aim = document.querySelector('#touchLayer [data-act="aim"]');
      if (aim && aim.classList.contains('on') !== g.adsHeld) aim.classList.toggle('on', g.adsHeld);
      const cro = document.querySelector('#touchLayer [data-act="crouch"]'), crOn = !!g.crouchOn;
      if (cro && cro.classList.contains('on') !== crOn) cro.classList.toggle('on', crOn);
      const ab = document.querySelector('#touchLayer [data-act="ability"]'), has = !!(g.upg && g.upg.pulse);
      if (ab && ab.classList.contains('show') !== has) ab.classList.toggle('show', has);
      const sp = document.querySelector('#touchLayer [data-act="spray"]'), sv = SS.Save.data, hasSp = !!(sv.equip && sv.equip.spray && sv.equip.spray !== 'none'); // a spray tag on: its button
      if (sp && sp.classList.contains('show') !== hasSp) sp.classList.toggle('show', hasSp);
    },
    // Fullscreen + landscape lock where the browser allows it (Android; iPhone uses "Add to Home Screen")
    fullscreen() {
      if (SS.settings().fullscreen === false) return;
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      try {
        if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
          const p = req.call(el, { navigationUI: 'hide' });
          if (p && p.then) p.then(() => { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape', 'KeyW', 'KeyT', 'KeyN']).catch(() => {}); /* (Esc pauses the match; held down, it leaves full screen. W, T and N: with Ctrl held to crouch they would shut or open tabs) */ return screen.orientation && screen.orientation.lock && this.enabled && screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {});
        }
      } catch (e) { /* not supported */ }
    },
  };
})(window.SS);
