// DEAD HOURS — camera motion blur (post-processing)
// Renders the world into a texture with depth, works out how far every pixel moved on screen since
// the last frame (from the camera's previous view), and blurs along that motion.
(function (SS) {
  const VERT = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const FRAG = `
    uniform sampler2D tColor; uniform sampler2D tDepth;
    uniform mat4 invViewProj; uniform mat4 prevViewProj;
    uniform float strength; uniform float maxLen;
    varying vec2 vUv;
    void main() {
      float d = texture2D(tDepth, vUv).x;
      vec4 ndc = vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      vec4 wp = invViewProj * ndc; wp /= wp.w;
      vec4 pc = prevViewProj * wp;
      vec2 prevUv = (pc.xy / pc.w) * 0.5 + 0.5;
      vec2 vel = (vUv - prevUv) * strength;
      float len = length(vel);
      if (len > maxLen) vel *= maxLen / len;
      vec4 col = texture2D(tColor, vUv);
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
      this.rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true });
      this.rt.depthTexture = new THREE.DepthTexture(4, 4);
      this.rt.depthTexture.type = gl2 ? THREE.UnsignedIntType : THREE.UnsignedShortType;
      this.mat = new THREE.ShaderMaterial({
        uniforms: {
          tColor: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture },
          invViewProj: { value: new THREE.Matrix4() }, prevViewProj: { value: new THREE.Matrix4() },
          strength: { value: 1 }, maxLen: { value: 0.05 },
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
    reset() { this.hasPrev = false; }
    // amount: 0 = off, 0.5 = low, 1 = high. dt: real frame time (blur matches a 1/60 s shutter)
    render(scene, camera, amount, dt) {
      const r = this.r;
      if (!this.ok || amount <= 0) { r.render(scene, camera); this.hasPrev = false; return; }
      r.getDrawingBufferSize(this.size);
      if (this.rt.width !== this.size.x || this.rt.height !== this.size.y) this.rt.setSize(this.size.x, this.size.y);
      r.setRenderTarget(this.rt); r.clear(); r.render(scene, camera); r.setRenderTarget(null);
      this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const u = this.mat.uniforms;
      u.invViewProj.value.copy(this.vp).invert();
      u.prevViewProj.value.copy(this.hasPrev ? this.prev : this.vp);
      u.strength.value = amount * Math.min(2.5, Math.max(0.3, (1 / 60) / Math.max(dt, 1e-4)));
      u.maxLen.value = 0.03 + 0.03 * amount;
      r.render(this.scene, this.cam);
      this.prev.copy(this.vp); this.hasPrev = true;
    }
  };
})(window.SS);
