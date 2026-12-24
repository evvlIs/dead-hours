// DEAD HOURS — smooth motion
// SS.Blend: no body ever jumps from one pose to another. The code that poses people and the dead sets every joint outright, so a
// change of state (running to aiming, walking to biting) used to be a cut. Now the difference between the last picture and the
// new pose is remembered at the moment of the change and melts away while the new movement is already playing underneath.
// SS.damp: a value that follows its target like a weight on a well-damped spring: it starts softly, never overshoots, and
// behaves the same at 30 and at 240 frames a second.
(function (SS) {
  const NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'shR', 'elR', 'handR', 'thR', 'knR', 'ftR', 'shL', 'elL', 'handL', 'thL', 'knL', 'ftL'];
  const ID = new THREE.Quaternion(), q = new THREE.Quaternion();

  class Body {
    constructor(J, root) {
      this.root = root; this.j = NAMES.map((n) => J[n]).filter(Boolean); this.hips = J.hips;
      this.shown = this.j.map((o) => o.quaternion.clone()); this.off = this.j.map(() => new THREE.Quaternion()); this.raw = this.j.map(() => new THREE.Euler());
      this.sh = [0, 0, 0]; this.of = [0, 0, 0]; this.rw = [0, 0, 0]; // the height of the hips, the tip and the height of the whole body
      this.a = undefined; this.b = undefined; this.t = 0; this.T = 0; this.dirty = false;
    }
    remember() { for (let i = 0; i < this.j.length; i++) this.shown[i].copy(this.j[i].quaternion); this.sh[0] = this.hips.position.y; this.sh[1] = this.root.rotation.x; this.sh[2] = this.root.position.y; }
  }
  SS.Blend = {
    // before posing: take the blend off again, so the pose code finds the joints as it left them
    pre(J) {
      const B = J._blend; if (!B || !B.dirty) return; B.dirty = false;
      for (let i = 0; i < B.j.length; i++) B.j[i].rotation.copy(B.raw[i]);
      B.hips.position.y = B.rw[0]; B.root.rotation.x = B.rw[1]; B.root.position.y = B.rw[2];
    },
    // after posing. a, b: what the body is doing (a change of either starts a blend that lasts dur seconds)
    post(J, root, a, b, dur, dt) {
      let B = J._blend; if (!B || B.root !== root) { B = J._blend = new Body(J, root); B.a = a; B.b = b; B.remember(); return; }
      if (B.a !== a || B.b !== b) {
        B.a = a; B.b = b; B.t = 0; B.T = dur;
        for (let i = 0; i < B.j.length; i++) { const o = B.off[i].copy(B.j[i].quaternion).invert().premultiply(B.shown[i]); if (o.w < 0) o.set(-o.x, -o.y, -o.z, -o.w); }
        B.of[0] = B.sh[0] - B.hips.position.y; B.of[1] = B.sh[1] - root.rotation.x; B.of[2] = B.sh[2] - root.position.y;
      }
      if (B.t < B.T) {
        B.t += dt; const x = Math.min(1, B.t / B.T), w = (1 - x) * (1 - x) * (1 + 2 * x);
        if (w > 0.0005) {
          for (let i = 0; i < B.j.length; i++) { const o = B.j[i]; B.raw[i].copy(o.rotation); q.copy(ID).slerp(B.off[i], w); o.quaternion.premultiply(q); }
          B.rw[0] = B.hips.position.y; B.rw[1] = root.rotation.x; B.rw[2] = root.position.y;
          B.hips.position.y += B.of[0] * w; root.rotation.x += B.of[1] * w; root.position.y += B.of[2] * w; B.dirty = true;
        }
      }
      B.remember();
    },
  };
  // o[k] moves toward `to`; w: how quick (about 4 / w seconds to arrive). Its speed is kept in o[k + 'V']
  SS.damp = (o, k, to, w, dt) => {
    const kv = k + 'V', d = (o[k] || 0) - to, v = o[kv] || 0, e = Math.exp(-w * dt), j = (v + w * d) * dt;
    let x = to + (d + j) * e, nv = (v - w * j) * e;
    if (!Number.isFinite(x) || (Math.abs(x - to) < 0.0004 && Math.abs(nv) < 0.004)) { x = to; nv = 0; }
    o[kv] = nv; return (o[k] = x);
  };
})(window.SS);
