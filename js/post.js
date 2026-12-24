// DEAD HOURS — anti-aliasing and camera motion blur (post-processing)
// Smooth edges: the world is drawn into a buffer with 4 or 8 samples a pixel, or (cheap) edges are found and softened afterwards.
// Renders the world into a texture with depth, works out how far every pixel moved on screen since
// the last frame (from the camera's previous view), and blurs along that motion.
(function (SS) {
  const VERT = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const FRAG = `
    uniform sampler2D tColor; uniform sampler2D tDepth;
    uniform mat4 invViewProj; uniform mat4 prevViewProj;
    uniform float strength; uniform float maxLen; uniform vec2 px; uniform float soft;
    varying vec2 vUv;
    float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    // edge smoothing: which way does the edge run here? Then mix along it
    vec4 smoothed(vec2 uv) {
      vec4 m = texture2D(tColor, uv); if (soft < 0.5) return m;
      float a = sqrt(lum(texture2D(tColor, uv + vec2(-0.5, -0.5) * px).rgb)), b = sqrt(lum(texture2D(tColor, uv + vec2(0.5, -0.5) * px).rgb));
      float c = sqrt(lum(texture2D(tColor, uv + vec2(-0.5, 0.5) * px).rgb)), e = sqrt(lum(texture2D(tColor, uv + vec2(0.5, 0.5) * px).rgb)), o = sqrt(lum(m.rgb));
      float lo = min(o, min(min(a, b), min(c, e))), hi = max(o, max(max(a, b), max(c, e)));
      if (hi - lo < max(0.03, hi * 0.1)) return m;
      vec2 dir = vec2((c + e) - (a + b), (a + c) - (b + e));
      float k = 1.0 / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + e) * 0.03, 0.008));
      dir = clamp(dir * k, -8.0, 8.0) * px;
      vec4 A = 0.5 * (texture2D(tColor, uv - dir / 6.0) + texture2D(tColor, uv + dir / 6.0));
      vec4 B = A * 0.5 + 0.25 * (texture2D(tColor, uv - dir * 0.5) + texture2D(tColor, uv + dir * 0.5));
      float l = sqrt(lum(B.rgb)); return l < lo || l > hi ? A : B;
    }
    void main() {
      float d = texture2D(tDepth, vUv).x;
      vec4 ndc = vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      vec4 wp = invViewProj * ndc; wp /= wp.w;
      vec4 pc = prevViewProj * wp;
      vec2 prevUv = (pc.xy / pc.w) * 0.5 + 0.5;
      vec2 vel = (vUv - prevUv) * strength;
      float len = length(vel);
      if (len > maxLen) vel *= maxLen / len;
      vec4 col = smoothed(vUv);
      if (len < 0.0006) { gl_FragColor = col; return; }
      float n = 1.0;
      for (int i = 1; i <= 8; i++) {
        float t = float(i) / 8.0 - 0.5;
        col += texture2D(tColor, vUv - vel * t);
        n += 1.0;
      }
      gl_FragColor = col / n;
    }`;

  SS.Post = class {
    constructor(renderer) {
      this.r = renderer;
      const gl2 = renderer.capabilities.isWebGL2;
      this.ok = !!(gl2 || renderer.extensions.get('WEBGL_depth_texture'));
      if (!this.ok) return;
      this.gl2 = gl2; this.make(0); const gl = renderer.getContext(); this.own = gl.getContextAttributes().antialias ? gl.getParameter(gl.SAMPLES) : 0; // (what the canvas can do by itself)
      this.mat = new THREE.ShaderMaterial({
        uniforms: {
          tColor: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture },
          invViewProj: { value: new THREE.Matrix4() }, prevViewProj: { value: new THREE.Matrix4() },
          strength: { value: 1 }, maxLen: { value: 0.05 }, px: { value: new THREE.Vector2() }, soft: { value: 0 },
        },
        vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      });
      this.scene = new THREE.Scene();
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); quad.frustumCulled = false;
      this.scene.add(quad);
      this.vp = new THREE.Matrix4(); this.prev = new THREE.Matrix4(); this.hasPrev = false;
      this.size = new THREE.Vector2();
    }
    // the buffer the world is drawn into, with n samples a pixel
    make(n) {
      if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); }
      const K = n > 1 ? THREE.WebGLMultisampleRenderTarget : THREE.WebGLRenderTarget; this.n = n;
      this.rt = new K(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true }); if (n > 1) this.rt.samples = n;
      this.rt.depthTexture = new THREE.DepthTexture(4, 4); this.rt.depthTexture.type = this.gl2 ? THREE.UnsignedIntType : THREE.UnsignedShortType;
      if (this.mat) { const u = this.mat.uniforms; u.tColor.value = this.rt.texture; u.tDepth.value = this.rt.depthTexture; }
    }
    // Settings → Anti-aliasing. auto goes by the quality preset, and steps down to the cheap kind on a machine that struggles (js/main.js autoRes)
    aa() { const s = SS.settings(), v = s.aa || 'auto', m = v !== 'auto' ? v : SS.aaSlow ? 'fast' : SS.qual().aa; return !this.gl2 && (m === '4' || m === '8') ? 'fast' : m; }
    reset() { this.hasPrev = false; }
    // amount: 0 = off, 0.5 = low, 1 = high. dt: real frame time (blur matches a 1/60 s shutter)
    render(scene, camera, amount, dt) {
      const r = this.r;
      const aa = this.aa(), n = aa === '4' || aa === '8' ? +aa : 0;
      if (!this.ok || (amount <= 0 && aa !== 'fast' && n === this.own)) { /* (the canvas does it) */ r.render(scene, camera); this.hasPrev = false; return; }
      if (n !== this.n) this.make(n);
      r.getDrawingBufferSize(this.size);
      if (this.rt.width !== this.size.x || this.rt.height !== this.size.y) this.rt.setSize(this.size.x, this.size.y);
      r.setRenderTarget(this.rt); r.clear(); r.render(scene, camera); r.setRenderTarget(null);
      this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const u = this.mat.uniforms;
      u.invViewProj.value.copy(this.vp).invert();
      u.prevViewProj.value.copy(this.hasPrev ? this.prev : this.vp);
      u.strength.value = amount * Math.min(2.5, Math.max(0.3, (1 / 60) / Math.max(dt, 1e-4)));
      u.maxLen.value = 0.03 + 0.03 * amount; u.soft.value = aa === 'fast' ? 1 : 0; u.px.value.set(1 / this.size.x, 1 / this.size.y);
      r.render(this.scene, this.cam);
      this.prev.copy(this.vp); this.hasPrev = true;
    }
  };
})(window.SS);
