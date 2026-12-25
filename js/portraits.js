// DEAD HOURS — pictures on the cards of the Wardrobe and the Shop.
// Everything you can wear sits for its portrait once: outfits from the knees up, headgear on a dark wooden head, back items on a
// dark tailor's dummy. A picture is taken when its card first scrolls into view, one per frame, and kept for the session.
//   SS.Pics.fill(el)              every <img data-look="outfits:survivor"> inside el gets its picture as soon as it can be seen
//   SS.Pics.get(kind, id, cb)     one picture now (kind: outfits, gear, back)
(function (SS) {
  'use strict';
  if (!SS.portrait || !SS.buildPlayer) return;
  const PIC = {}, Q = [], N = 232, PI = Math.PI; let busy = 0, IO = null, LOG = null, WOOD = null;
  // the fabrics of a portrait are drawn for it alone: they go again as soon as the picture is taken
  const tex0 = SS.tex; SS.tex = function (...a) { const t = tex0.apply(this, a); if (LOG) LOG.push(t); return t; };
  const wood = () => WOOD || (WOOD = new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 0.62 }));
  const within = (o, g) => { for (let p = o; p; p = p.parent) if (p === g) return true; return false; };
  const dummy = (root, keep) => root.traverse((o) => { if (o.isMesh && !within(o, keep)) { o.material = wood(); if (o.userData.hair || o.userData.eye || o.userData.mouth) o.visible = false; } });
  const box = (o) => { const b = new THREE.Box3(); let r = o; while (r.parent) r = r.parent; r.updateMatrixWorld(true); o.traverse((q) => { if (q.isMesh && q.visible) b.expandByObject(q); }); return b; };
  const frame = (b, pad) => [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2, b.max.x - b.min.x + pad, b.max.y - b.min.y + pad];

  const SIT = {
    outfits(id) {
      const h = SS.buildPlayer(id, 'none', 'none', { fold: true, res: 2 }), J = h.J; J.shR.rotation.z = -0.16; J.shL.rotation.z = 0.16; J.elR.rotation.x = J.elL.rotation.x = -0.22; J.head.rotation.y = 0.16; J.head.rotation.x = 0.04; h.root.rotation.y = -0.36;
      const O = SS.OUTFITS.find((o) => o.id === id) || {}, top = Math.max(1.76, box(J.head).max.y, O.tall || 0), lo = O.low === undefined ? 0.56 : O.low; /* (low: somebody whose shoes are the point) */ return [h.root, { up: 0.05, side: 0, fit: 1.05, box: [0, (top + lo) / 2 + 0.03, 0, 1.0, top - lo + 0.12] }];
    },
    gear(id) {
      const h = SS.buildPlayer(SS.OUTFITS[0].id, id, 'none', { res: 1 }), g = h.J.head.children.find((c) => c.isGroup); h.root.rotation.y = -0.42; h.J.shR.rotation.z = -0.1; h.J.shL.rotation.z = 0.1; if (g) dummy(h.root, g);
      const b = box(h.J.head); b.min.y = Math.min(b.min.y, 1.46); return [h.root, { up: 0.1, side: 0, fit: 1.06, box: frame(b, 0.06) }];
    },
    gun(id) { // a weapon in a skin ("rifle|bone"), side on
      const [t, sk] = id.split('|'), g = SS.buildGun(t, 0, sk && SS.WSKIN[sk] ? sk : null, 'menu'), r = new THREE.Group(); g.traverse((o) => { if (o.userData.skinAura) o.visible = false; }); r.add(g); r.rotation.set(0.12, -PI / 2 + 0.3, 0); const b = box(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), w = Math.max(s.x, s.y * 1.7, 0.2);
      return [r, { up: 0.04, side: 0, fit: 1.02, box: [c.x, c.y, c.z, w * 1.04, w * 1.04] }];
    },
    dead(id) { // one of the dead, for the Book (js/book.js)
      const h = SS.buildZombie(id), r = h.root, J = h.J; if (J && J.shL && J.shR && id !== 'hand') { J.shL.rotation.x = -0.75; J.shR.rotation.x = -0.45; if (J.elL) J.elL.rotation.x = -0.5; if (J.elR) J.elR.rotation.x = -0.35; if (J.head) J.head.rotation.set(0.06, 0.12, 0.1); } r.rotation.y = -0.42;
      const g = new THREE.Group(); g.add(r); const b = box(g), top = b.max.y, tall = top - b.min.y, lo = tall > 1.2 ? b.min.y + tall * 0.34 : b.min.y; return [g, { up: 0.05, side: 0, fit: 1.05, box: [(b.min.x + b.max.x) / 2, (top + lo) / 2 + 0.02, 0, Math.min(b.max.x - b.min.x, (top - lo) * 1.05), top - lo + 0.1] }];
    },
    back(id) {
      const h = SS.buildPlayer(SS.OUTFITS[0].id, 'none', id, { fold: false, res: 1 }), g = h.J.chest.children.find((c) => c.name === 'backItem'); h.root.rotation.y = Math.PI + 0.42; h.J.shR.rotation.z = -0.1; h.J.shL.rotation.z = 0.1; if (g) dummy(h.root, g);
      for (const n of ['thL', 'thR', 'elL', 'elR']) h.J[n].visible = false; const b = box(g || h.J.chest); b.expandByPoint(new THREE.Vector3(0, 1.72, 0)); b.expandByPoint(new THREE.Vector3(0, 1.06, 0)); return [h.root, { up: 0.14, side: 0, fit: 1.04, box: frame(b, 0.05) }];
    },
  };
  const shoot = (kind, id) => { LOG = []; try { const [root, o] = SIT[kind](id); o.n = N; return SS.portrait(root, o); } finally { const L = LOG; LOG = null; for (const t of L) t.dispose(); } };
  const pump = () => { const w = SS.Motion ? SS.Motion.wait() : 0; if (w > 0 && Q.length) { busy = setTimeout(pump, w); return; } busy = 0; const j = Q.shift(); if (!j) return; const [key, kind, id, cb] = j; if (PIC[key] === undefined) { try { PIC[key] = shoot(kind, id) || ''; } catch (e) { PIC[key] = ''; console.error('Dead Hours: no portrait of', key, e); } } if (PIC[key]) cb(PIC[key]); if (Q.length) busy = requestAnimationFrame(pump); };
  const get = (kind, id, cb, first) => { const key = kind + ':' + id; if (PIC[key]) { cb(PIC[key]); return; } Q[first ? 'unshift' : 'push']([key, kind, id, cb]); if (!busy) busy = requestAnimationFrame(pump); };
  const show = (im) => { const [k, id] = im.dataset.look.split(':'); get(k, id, (u) => { if (im.dataset.look !== k + ':' + id) return; im.src = u; im.classList.add('on'); }); };
  function fill(el) {
    Q.length = 0; if (IO) IO.disconnect(); const L = [...el.querySelectorAll('img[data-look]')], later = [];
    for (const im of L) if (PIC[im.dataset.look]) { im.src = PIC[im.dataset.look]; im.classList.add('on', 'now'); } else later.push(im);
    if (!later.length) return; if (!window.IntersectionObserver) { later.forEach(show); return; }
    IO = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { IO.unobserve(e.target); show(e.target); } }, { root: null, rootMargin: '160px 0px' }); later.forEach((im) => IO.observe(im));
  }
  SS.Pics = { fill, get, shoot };
})(window.SS);
