// El revelado. Las estrellas se suman en una imagen de coma flotante, sin tope; de ella se sacan dos
// resplandores, el polvo le quita luz y al final se estira con arcoseno hiperbólico, como en astrofotografía:
// lo débil se ve y lo muy brillante no se quema en blanco.
function Foto(renderer) {
  const gl = renderer.getContext();
  const tipo = renderer.capabilities.isWebGL2 || gl.getExtension('OES_texture_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const lienzo = t => new THREE.WebGLRenderTarget(4, 4, { type: t, depthBuffer: false, stencilBuffer: false });
  const luz = lienzo(tipo), a = lienzo(tipo), a2 = lienzo(tipo), b = lienzo(tipo), b2 = lienzo(tipo), cielo = lienzo(THREE.UnsignedByteType);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), escena = new THREE.Scene(), tela = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  tela.frustumCulled = false; escena.add(tela);
  const VS = 'varying vec2 uv_; void main(){ uv_ = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mat = (fs, uniforms, extra) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: 'varying vec2 uv_;\n' + fs, uniforms, depthTest: false, depthWrite: false }, extra));
  const u = v => ({ value: v });
  const borra = mat('void main(){ gl_FragColor = vec4(0., 0., 0., .14); }', {}, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const difumina = mat(`uniform sampler2D t; uniform vec2 paso;
    void main(){ vec3 c = texture2D(t, uv_).rgb * .227;
      for (int i = 1; i < 5; i++) { float k = float(i), w = i == 1 ? .1945 : i == 2 ? .1216 : i == 3 ? .054 : .0162;
        c += (texture2D(t, uv_ + paso * k).rgb + texture2D(t, uv_ - paso * k).rgb) * w; }
      gl_FragColor = vec4(c, 1.); }`, { t: u(null), paso: u(new THREE.Vector2()) });
  const reduce = mat(`uniform sampler2D t; uniform vec2 paso;
    void main(){ gl_FragColor = .25 * (texture2D(t, uv_ + paso) + texture2D(t, uv_ - paso) + texture2D(t, uv_ + vec2(paso.x, -paso.y)) + texture2D(t, uv_ - vec2(paso.x, -paso.y))); }`, { t: u(null), paso: u(new THREE.Vector2()) });
  // nuestra propia galaxia, muy floja, al fondo: gira con la cámara
  const fondo = mat(`uniform mat4 inv, mundo;
    float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float ruido(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + 1.), f.x), f.y), f.z); }
    float fbm(vec3 p){ float s = 0., w = .5; for (int i = 0; i < 5; i++) { s += w * ruido(p); p *= 2.13; w *= .52; } return s; }
    void main(){
      vec4 v = inv * vec4(uv_ * 2. - 1., 1., 1.); vec3 d = normalize(mat3(mundo) * (v.xyz / v.w));
      float alto = dot(d, normalize(vec3(.35, .86, -.38))), banda = exp(-alto * alto * 9.);
      float n = fbm(d * 3.2), m = fbm(d * 7. + 11.), polvo = smoothstep(.45, .7, fbm(d * 5.5 + 4.));
      vec3 c = vec3(.012, .016, .036);
      c += banda * (vec3(.075, .062, .085) * smoothstep(.3, .8, n) + vec3(.07, .05, .035) * smoothstep(.5, .8, m)) * (1. - .75 * polvo * exp(-alto * alto * 40.));
      c += vec3(.0, .03, .045) * smoothstep(.55, .85, fbm(d * 2.1 + 31.)) + vec3(.045, .008, .03) * smoothstep(.6, .9, fbm(d * 2.6 + 57.));
      gl_FragColor = vec4(c, 1.); }`, { inv: u(new THREE.Matrix4()), mundo: u(new THREE.Matrix4()) });
  const revela = mat(`uniform sampler2D luz, a, b, cielo; uniform float expo; uniform vec2 res;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float ash(float x){ return log(x + sqrt(x * x + 1.)); }
    void main(){
      vec3 c = (texture2D(luz, uv_).rgb + .3 * texture2D(a, uv_).rgb + .42 * texture2D(b, uv_).rgb) * expo;
      float I = max(1e-4, dot(c, vec3(.3, .45, .25)));
      c *= ash(I * 5.) / (ash(5. * 2.6) * I);
      float m = max(c.r, max(c.g, c.b));
      if (m > 1.) c = mix(c / m, vec3(1., .97, .93), smoothstep(.8, 1.9, m));
      vec2 q = (uv_ - .5) * res / max(res.x, res.y);
      vec3 s = texture2D(cielo, uv_).rgb * (1. - .9 * dot(q, q));
      gl_FragColor = vec4(c + s * (1. - c) + (h(gl_FragCoord.xy) - .5) * .018, 1.); }`,
    { luz: u(luz.texture), a: u(a.texture), b: u(b.texture), cielo: u(cielo.texture), expo: u(1), res: u(new THREE.Vector2()) });
  const pasa = (m, destino) => { tela.material = m; renderer.setRenderTarget(destino); renderer.render(escena, cam); };
  const borroso = (de, x, otro) => {
    reduce.uniforms.t.value = de.texture; reduce.uniforms.paso.value.set(1 / de.width, 1 / de.height); pasa(reduce, x);
    difumina.uniforms.t.value = x.texture; difumina.uniforms.paso.value.set(1 / x.width, 0); pasa(difumina, otro);
    difumina.uniforms.t.value = otro.texture; difumina.uniforms.paso.value.set(0, 1 / x.height); pasa(difumina, x);
  };
  let visto = ''; // el fondo solo se vuelve a pintar si la cámara se ha movido
  return {
    mide() {
      visto = '';
      const s = renderer.getDrawingBufferSize(new THREE.Vector2()), W = s.x, H = s.y, n = (t, d) => t.setSize(Math.max(4, W / d | 0), Math.max(4, H / d | 0));
      luz.setSize(W, H); n(a, 4); n(a2, 4); n(b, 14); n(b2, 14); n(cielo, 3); revela.uniforms.res.value.set(W, H); this.limpia();
    },
    limpia() { renderer.setRenderTarget(luz); renderer.clear(); renderer.setRenderTarget(null); },
    // mundo: lo que emite luz; polvo: lo que la quita; sobre: rayas que van encima, sin revelar
    saca(mundo, polvo, sobre, camara, expo, estelas) {
      if (estelas) pasa(borra, luz); else { renderer.setRenderTarget(luz); renderer.clear(); }
      renderer.setRenderTarget(luz); renderer.render(mundo, camara);
      if (!estelas && polvo) renderer.render(polvo, camara);
      borroso(luz, a, a2); borroso(a, b, b2);
      camara.updateMatrixWorld();
      const vista = camara.matrixWorld.elements.map(x => x.toFixed(3)).join();
      if (vista != visto) { visto = vista; fondo.uniforms.inv.value.copy(camara.projectionMatrixInverse); fondo.uniforms.mundo.value.copy(camara.matrixWorld); pasa(fondo, cielo); }
      revela.uniforms.expo.value = expo; pasa(revela, null);
      renderer.render(sobre, camara);
    }
  };
}
