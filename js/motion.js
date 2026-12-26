// What a click feels like. A button gives under the finger and springs back, red ink runs out from the very spot you hit; the red mark of a row of
// tabs glides to the one you chose, and what it opens comes in from the side you went to. A thing you put on is stamped.
// Everything is short (under half a second), moves only translate, scale and opacity, and waits for nothing: the click has already done its work.
//   SS.Motion.wait()   how long until what the last click set moving has come to rest, ms (whoever draws pictures waits for that: js/portraits.js, js/pets.js, js/skins.js)
//   SS.Motion.from()   where the last click was, [x, y] in page pixels, or null when it is long ago (main.js: a section opens out of it)
(function () {
  'use strict';
  const SS = (window.SS = window.SS || {}), calm = matchMedia('(prefers-reduced-motion: reduce)'), OUT = 'cubic-bezier(.2, .8, .2, 1)', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SEL = 'button, .item, .set.tog, .code', VIEW = '[data-view], [data-op], [data-wb], [data-g], [data-b], [data-co], [data-go]'; // VIEW: a tab that changes what is under it
  let at = null, held = null, layer = null;
  const pick = (t) => { const e = t && t.closest ? t.closest(SEL) : null; return e && !e.disabled && !e.closest('#touchLayer, #hud') ? e : null; };
  const host = (el) => el.closest('#vault, #mmRoot, .modal') || layer || (layer = Object.assign(document.body.appendChild(document.createElement('div')), { id: 'moLayer' })); // (it fades together with the screen it is on)
  const put = (el, cls, r) => { const d = document.createElement('i'); d.className = cls; d.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; host(el).appendChild(d); return d; };
  const gone = (a, d) => { a.onfinish = a.oncancel = () => d.remove(); };
  const base = (el) => { const s = parseFloat(getComputedStyle(el).scale); return s > 0 ? s : 1; };

  // ---- in a fight ----
  // What pops up in a match may only be moved, scaled and faded: that is the graphics card's work, on a picture it already has. Anything else (a width,
  // a colour, a blur, reading a size to start an animation again) makes the browser lay out and paint the page, and a frame comes late.
  SS.hit = (el, frames, ms, easing = 'ease-out') => { if (!el || !el.animate) return; if (el._hit) el._hit.cancel(); el._hit = el.animate(frames, { duration: ms, easing }); };
  SS.replay = (el, cls) => { if (!el.classList.contains(cls)) { el.classList.add(cls); return; } for (const a of el.getAnimations()) if (a.animationName) { a.cancel(); a.play(); } }; // the same css animation from its start

  // ---- the press ----
  function down(e) {
    if (e.button) return; const el = pick(e.target); at = [e.clientX, e.clientY, performance.now()]; if (!el || calm.matches) return; up();
    const b = base(el), k = b * (1 - clamp(6 / Math.max(el.offsetWidth, el.offsetHeight, 1), 0.008, 0.05)); held = { el, k, b, a: el.animate({ scale: [b, k] }, { duration: 80, easing: 'ease-out', fill: 'forwards' }) };
  }
  function up() { const h = held; if (!h) return; held = null; h.a.cancel(); if (h.el.isConnected) h.el.animate({ scale: [h.k, h.b + (h.b - h.k) * 0.35, h.b], easing: ['ease-out', 'ease-in-out'] }, { duration: 230 }); }
  function ink(el, x, y) {
    const r = el.getBoundingClientRect(); if (!r.width || r.width * r.height > innerWidth * innerHeight * 0.4) return;
    const red = el.matches('.go, .mm-go, .pm-go'), d = put(el, 'mo-ink' + (red ? ' lt' : '') + (el.classList.contains('mm-go') ? ' plate' : ''), r), s = document.createElement('b'), R = Math.hypot(Math.max(x - r.left, r.right - x), Math.max(y - r.top, r.bottom - y)) * 1.35;
    s.style.cssText = `left:${x - r.left - R}px;top:${y - r.top - R}px;width:${R * 2}px;height:${R * 2}px`; d.appendChild(s);
    s.animate({ scale: [0.08, 1] }, { duration: 340, easing: OUT, fill: 'forwards' }); gone(d.animate({ opacity: [1, 0.8, 0], offset: [0, 0.35, 1] }, { duration: 400, easing: 'ease-out', fill: 'forwards' }), d);
  }

  // ---- what the click changed (most lists are written anew, so the button is looked up again by its data) ----
  const again = (el) => { if (el.isConnected) return el; const q = [...el.attributes].filter((a) => /^data-(?!snd)/.test(a.name)).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join(''); if (!q) return null; const L = [...document.querySelectorAll(el.tagName + q)]; return L.find((n) => n.offsetWidth) || null; };
  const row = (el) => [...el.parentElement.children].filter((n) => n.tagName === el.tagName), lit = (n) => n.matches('.on, .active, .eq');
  function click(e) {
    const el = pick(e.target); if (!el) return; const r = el.getBoundingClientRect(), key = !e.detail || !at || performance.now() - at[2] > 1500; if (key) at = [r.left + r.width / 2, r.top + r.height / 2, performance.now()]; if (calm.matches) return;
    if (e.isTrusted || e.detail) ink(el, clamp(at[0], r.left, r.right), clamp(at[1], r.top, r.bottom)); else return;
    const R = row(el), i0 = R.findIndex(lit), i1 = R.indexOf(el), was = lit(el), r0 = i0 >= 0 ? R[i0].getBoundingClientRect() : null, txt = el.textContent, item = el.classList.contains('item');
    requestAnimationFrame(() => {
      const n = again(el); if (!n || !n.offsetWidth) return;
      if (item) { if (!was && lit(n)) stamp(n); return; }
      if (n.dataset.upg && n.textContent !== txt) { const u = n.closest('.upg'); if (u) u.animate({ filter: ['brightness(1.7)', 'none'] }, { duration: 380, easing: 'ease-out' }); return; }
      if (i0 < 0 || i0 === i1 || !lit(n)) return; const r1 = n.getBoundingClientRect();
      if (r1.height < 80 && r0.height && !n.closest('#mm')) glide(n, r0, r1); if (n.matches(VIEW)) turn(n, i1 > i0 ? 1 : -1);
    });
  }
  function stamp(n) { n.animate({ scale: [0.955, 1.012, 1], easing: ['ease-out', 'ease-in-out'] }, { duration: 260 }); n.classList.add('mo-hit'); setTimeout(() => n.classList.remove('mo-hit'), 420); }
  function glide(n, a, b) { const d = put(n, 'mo-mark', b); gone(d.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`, opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.7, easing: 'ease-out' }, { transform: 'none', opacity: 0 }], { duration: 300, easing: OUT }), d); }
  // what comes after the row slides in: the cards you can see one after the other, everything else in one piece
  function turn(n, dir) {
    const top = document.getElementById('tabBody'); let q = n.parentElement, L = []; if (n.dataset.op || n.dataset.go) L = [...top.children]; else { while (q && q !== top && !q.nextElementSibling) q = q.parentElement; if (!q || q === top) return; while ((q = q.nextElementSibling)) L.push(q); }
    const seen = (x) => { const r = x.getBoundingClientRect(); return r.height && r.top < innerHeight && r.bottom > 0; }, all = [];
    for (const x of L.filter(seen)) if (x.matches('.grid, .chests')) all.push(...[...x.children].filter(seen).slice(0, 24)); else all.push(x);
    const X = all.map((x) => x.getBoundingClientRect().left), x0 = Math.min(...X), x1 = Math.max(...X); all.forEach((x, i) => { x.animate({ translate: [`${dir * 26}px 0`, '0 0'], opacity: [0, 1] }, { duration: 240, delay: Math.min(100, (dir > 0 ? X[i] - x0 : x1 - X[i]) * 0.09), easing: OUT, fill: 'backwards' }); });
  }

  addEventListener('pointerdown', down, { capture: true, passive: true }); addEventListener('pointerup', up, { capture: true, passive: true }); addEventListener('pointercancel', up, { capture: true, passive: true }); addEventListener('blur', up);
  document.addEventListener('click', click, true);
  SS.Motion = { wait: () => (at && !calm.matches ? Math.max(0, 330 - (performance.now() - at[2])) : 0), from: () => (at && performance.now() - at[2] < 1500 ? at : null) };
})();
