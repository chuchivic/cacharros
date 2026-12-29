// El desván, la mesa, la sábana y la luz. El desván no se mueve: se pinta una vez, se desenfoca y queda de telón.
import * as T from 'three';
import { MESA } from './sabana.js';

const { sin, cos, random, PI, hypot } = Math, V = (...a) => new T.Vector3(...a);
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rep, srgb = true) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(...rep); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
// Vetas: líneas largas y desiguales a lo largo de la x
const madera = (base, oscuro, tablas = 1) => lienzo(512, 512, (g, w, h) => {
  const a = h / tablas; g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let t = 0; t < tablas; t++) {
    g.save(); g.beginPath(); g.rect(0, t * a, w, a); g.clip(); g.globalAlpha = .25 * random(); g.fillStyle = oscuro; g.fillRect(0, t * a, w, a); g.strokeStyle = oscuro;
    for (let i = 0; i < 90 / tablas + 14; i++) { const y = t * a + random() * a, q = random() * 6, m = 2 + random() * 5; g.globalAlpha = .06 + .3 * random() ** 2; g.lineWidth = .5 + random() * 2; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + m * sin(x / w * 2 * PI + q) + .6 * sin(x / w * 6 * PI + q * 3)); g.stroke(); }
    g.restore(); g.globalAlpha = 1; if (tablas > 1) { g.fillStyle = '#0a0603'; g.fillRect(0, t * a, w, 2.5); }
  }
});

export const SOL = V(-.86, .4, .32).normalize();   // rasante, desde la izquierda
const HORAS = [ // la tarde va cayendo de una cosa a la siguiente
  { sol: '#ffdca8', f: 4.6, cielo: '#8f9aa8', k: .62 }, { sol: '#ffd59a', f: 4.6, cielo: '#8d93a2', k: .6 }, { sol: '#ffcb88', f: 4.7, cielo: '#888a9c', k: .57 },
  { sol: '#ffbd74', f: 4.8, cielo: '#827f96', k: .54 }, { sol: '#ffab60', f: 4.8, cielo: '#7a7492', k: .5 }, { sol: '#ff9850', f: 4.7, cielo: '#6c6690', k: .47 }
];

export class Escena {
  constructor(cv, { movil, muebles }) {
    this.cv = cv; this.movil = movil;
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
    this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, .1, 30);
    this.sol = new T.DirectionalLight('#fff', 4); this.sol.castShadow = true; const m = this.sol.shadow; m.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048); m.camera.left = m.camera.bottom = -.78; m.camera.right = m.camera.top = .78; m.camera.near = .5; m.camera.far = 6; m.bias = -.0012; m.normalBias = .02; m.radius = 3;
    this.sol.position.copy(SOL).multiplyScalar(3).add(V(0, .75, 0)); this.sol.target.position.set(0, .75, 0); this.s.add(this.sol, this.sol.target);
    this.cielo = new T.HemisphereLight('#aab', '#6a4a30', .5); this.s.add(this.cielo);
    this.roble = tex(madera('#6b4425', '#2a1509')); this.mWood = new T.MeshStandardMaterial({ map: this.roble, roughness: .5 });
    this.ponMesa(); this.ponTela(); this.desvan(muebles); this.polvo();
    this.cosas = new T.Group(); this.s.add(this.cosas); this.hora(0);
  }

  ponMesa() {
    const g = new T.Group(), { r, y, g: h, canto: c } = MESA, P = (a) => a.map(p => new T.Vector2(...p));
    const borde = []; for (let i = 0; i <= 8; i++) borde.push([r - c + c * sin(i / 8 * PI), y - h / 2 - (h / 2 - c) * (i < 4 ? 1 : i > 4 ? -1 : 0) - c * cos(i / 8 * PI)]);
    const tapa = new T.Mesh(new T.LatheGeometry(P([[0, y - h], ...borde, [0, y]]), 72), this.mWood.clone()); const u = tapa.geometry.attributes, uv = u.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u.position.getX(i) * 1.3 + .5, u.position.getZ(i) * 1.3 + .5);
    tapa.material.roughness = .38; const pie = new T.Mesh(new T.LatheGeometry(P([[.05, .06], [.075, .1], [.06, .16], [.03, .2], [.034, .3], [.055, .4], [.03, .5], [.03, .56], [.06, .62], [.09, .7], [.16, .712]]), 32), this.mWood);
    g.add(tapa, pie); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, k = new T.CatmullRomCurve3([V(0, .16, 0), V(cos(a) * .12, .15, sin(a) * .12), V(cos(a) * .24, .05, sin(a) * .24), V(cos(a) * .31, .025, sin(a) * .31)]); g.add(new T.Mesh(new T.TubeGeometry(k, 20, .021, 10), this.mWood)); }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); this.mesa = g; this.s.add(g);
  }

  ponTela() {
    // el dibujo: orillo con dos rayas y las dobleces de haber estado años guardada
    const dib = this.dib = lienzo(1024, 1024, () => { }); this.tDib = tex(dib); this.tDib.wrapS = this.tDib.wrapT = T.ClampToEdgeWrapping; this.rayas('#9a4a3c');
    const trama = lienzo(256, 256, (g, w, h) => { const d = g.createImageData(w, h), H = (x, y) => .5 + .5 * sin(x * PI / 2) * sin(y * PI / 2) + .25 * ((x * 7919 + y * 104729) % 97) / 97; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y * w + x) * 4; d.data[q] = 128 + 60 * (H(x, y) - H(x + 1, y)); d.data[q + 1] = 128 + 60 * (H(x, y) - H(x, y + 1)); d.data[q + 2] = 255; d.data[q + 3] = 255; } g.putImageData(d, 0, 0); });
    const m = this.mTela = new T.MeshPhysicalMaterial({ map: this.tDib, normalMap: tex(trama, [14, 14], false), normalScale: new T.Vector2(.22, .22), roughness: .52, sheen: .5, sheenRoughness: .45, sheenColor: new T.Color('#fff2dd'), side: T.DoubleSide, vertexColors: true, envMapIntensity: .8 });
    this.ojos = { value: 0 }; this.ojosEn = { value: new T.Vector4(.5, .5, .05, 1) }; this.ojosGiro = { value: new T.Vector2(1, 0) };
    m.onBeforeCompile = s => { s.uniforms.uOjos = this.ojos; s.uniforms.uOjosEn = this.ojosEn; s.uniforms.uOjosGiro = this.ojosGiro; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOjos;uniform vec4 uOjosEn;uniform vec2 uOjosGiro;').replace('#include <color_fragment>', `#include <color_fragment>
      if(uOjos>0.){vec2 q=vMapUv-uOjosEn.xy;q=vec2(dot(q,uOjosGiro),dot(q,vec2(-uOjosGiro.y,uOjosGiro.x)));q.x=abs(q.x)-uOjosEn.z;float a=length(q/vec2(.0125,max(.0008,.021*uOjosEn.w)));float w=fwidth(a);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.01,.014),uOjos*(1.-smoothstep(1.-w,1.+w,a)));}`)
      // el revés deja pasar algo de luz, como el lino: un pliegue vuelto no es un agujero negro
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(!gl_FrontFacing)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.4,.27)*.6;'); };
    this.tela = new T.Mesh(new T.BufferGeometry(), m); this.tela.castShadow = this.tela.receiveShadow = true; this.tela.frustumCulled = false; m.shadowSide = T.DoubleSide; this.s.add(this.tela);
  }
  rayas(color) {
    const g = this.dib.getContext('2d'), w = 1024; g.fillStyle = '#e8dfcd'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 40; i++) { const x = random() * w, y = random() * w, r = 40 + random() * 190, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, 'rgba(150,115,70,.05)'); d.addColorStop(1, 'rgba(150,115,70,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w); }
    g.strokeStyle = color; for (const [d, a, l] of [[44, .75, 9], [62, .6, 3]]) { g.globalAlpha = a; g.lineWidth = l; g.strokeRect(d, d, w - 2 * d, w - 2 * d); } g.globalAlpha = .35; g.lineWidth = 2; g.strokeStyle = '#8d7d62'; g.strokeRect(14, 14, w - 28, w - 28); g.globalAlpha = 1;
    this.tDib.needsUpdate = true;
  }
  // F: la malla fina que sale de afina()
  viste(F) {
    const g = this.tela.geometry;
    if (this.telaC != F.C || g.attributes.position?.array != F.x) {
      const C = F.C, L = F.L, n = C * L, uv = new Float32Array(n * 2), ix = new Uint32Array((C - 1) * (L - 1) * 6); this.colTela = new Float32Array(n * 3).fill(1);
      for (let j = 0, q = 0; j < L; j++) for (let i = 0; i < C; i++, q++) { uv[q * 2] = i / (C - 1); uv[q * 2 + 1] = 1 - j / (L - 1); }
      for (let j = 0, q = 0; j < L - 1; j++) for (let i = 0; i < C - 1; i++) { const a = j * C + i; ix[q++] = a; ix[q++] = a + C; ix[q++] = a + 1; ix[q++] = a + 1; ix[q++] = a + C; ix[q++] = a + C + 1; }
      g.setAttribute('position', new T.BufferAttribute(F.x, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(F.n, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(this.colTela, 3).setUsage(T.DynamicDrawUsage)); g.setIndex(new T.BufferAttribute(ix, 1)); this.telaC = F.C;
    }
    const c = this.colTela, a = F.a; for (let q = 0; q < a.length; q++) { const s = a[q] > 0 ? 1 - Math.min(.62, a[q] * .85) : 1 + Math.min(.12, -a[q] * .16); c[q * 3] += (s - c[q * 3]) * .5; c[q * 3 + 1] = c[q * 3 + 2] = c[q * 3]; c[q * 3 + 2] *= s < 1 ? .94 + .06 * s : 1; }
    for (const k of ['position', 'normal', 'color']) g.attributes[k].needsUpdate = true;
  }

  // ---------- el desván ----------
  desvan(mu) {
    const s = this.f = new T.Scene(), S = this.solF = new T.DirectionalLight('#fff', 5); s.background = new T.Color('#0e0a08');
    S.position.set(-6, 4.4, 1.6); S.target.position.set(.4, .6, -1.6); S.castShadow = true; S.shadow.mapSize.set(2048, 2048); Object.assign(S.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 14 }); S.shadow.bias = -.001; S.shadow.normalBias = .02; this.cieloF = new T.HemisphereLight('#99a', '#5a3d26', .5); s.add(S, S.target, this.cieloF);
    const M = (g, m, p, r) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = o.receiveShadow = true; s.add(o); return o; }, B = (...a) => new T.BoxGeometry(...a), W = (map, color = '#fff', roughness = .8) => new T.MeshStandardMaterial({ map, color, roughness });
    const suelo = W(tex(madera('#6d4a2e', '#24130a', 6), [2, 2.4])), techo = W(tex(madera('#5a3d28', '#1c0f08', 6), [2, 3]), '#c9b6a4'), viga = W(tex(madera('#4a301d', '#170c06'), [1, 1]), '#d8c4ae'), yeso = new T.MeshStandardMaterial({ color: '#8f7d67', roughness: 1 });
    // cuatro esquinas a, b, c, d: a→b a lo largo de las tablas
    const pano = (m, a, b, c, d, u, v) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...d], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, u, 0, u, v, 0, v], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); const o = M(g, m); o.castShadow = false; m.side = T.DoubleSide; return o; }, X = 3.7, A = .7, K = 4.1, Z0 = 3.5, Z1 = -4.3;
    pano(suelo, [-X, 0, Z0], [-X, 0, Z1], [X, 0, Z1], [X, 0, Z0], 1, 1); pano(yeso, [-X, 0, Z1], [X, 0, Z1], [X, K, Z1], [-X, K, Z1], 1, 1);
    for (const l of [-1, 1]) { pano(techo, [l * X, A, Z0], [l * X, A, Z1], [0, K, Z1], [0, K, Z0], 1, 1); pano(techo, [l * X, 0, Z0], [l * X, 0, Z1], [l * X, A, Z1], [l * X, A, Z0], 1, .3); }
    const L = hypot(X, K - A), g = Math.atan2(K - A, X); for (let i = 0; i < 5; i++) { const z = -4.1 + i * 1.3; for (const l of [-1, 1]) M(B(L, .15, .11), viga, [l * X / 2, (A + K) / 2 - .06, z], [0, 0, -l * g]); if (i < 4) M(B(3.1, .15, .11), viga, [0, 2.72, z]).castShadow = i > 0; } M(B(.15, .2, 8), viga, [0, K - .16, -.5]);
    M(B(.14, 2.7, .12), viga, [1.25, 1.35, -4.15]);
    // el ventanuco del fondo, con la luz de la tarde
    const v = this.ventana = M(new T.CircleGeometry(.3, 40), new T.MeshBasicMaterial({ color: '#ffd9a0' }), [.42, 1.82, -4.26]); v.castShadow = false;
    M(new T.TorusGeometry(.32, .045, 10, 40), viga, [.42, 1.82, -4.24]); M(B(.03, .62, .03), viga, [.42, 1.82, -4.22]); M(B(.62, .03, .03), viga, [.42, 1.82, -4.22]);
    // muebles tapados: tela de verdad, dejada caer en taller/muebles.mjs
    const n = 60, sab = new T.MeshStandardMaterial({ color: '#cfc4b0', roughness: .85, side: T.DoubleSide }); this.asiento = [];
    [[.98, -2.5, -.5, 0], [-.72, -3.5, .3, 1], [-2.15, -3.2, .5, 2], [2.45, -2.9, -.7, 1], [-2.5, -1.3, 1, 0]].forEach(([x, z, g, k]) => {
      const G = new T.BufferGeometry(), P = new Float32Array(n * n * 3), ix = []; for (let i = 0; i < P.length; i++) P[i] = mu[k * n * n * 3 + i] / 1e4; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
      G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setIndex(ix); G.computeVertexNormals(); M(G, sab, [x, 0, z], [0, g, 0]);
    });
    // trastos sin tapar
    const cuero = new T.MeshStandardMaterial({ color: '#4d2c1a', roughness: .6 }), laton = new T.MeshStandardMaterial({ color: '#b78a3e', roughness: .35, metalness: .9 });
    M(B(.8, .4, .46), cuero, [-.05, .2, -3.75], [0, .2, 0]); for (const d of [-.25, .25]) M(B(.05, .415, .475), laton, [-.05 + d * cos(.2), .205, -3.75 - d * sin(.2)], [0, .2, 0]);
    [['#6e2d25', .3, .05], ['#2f4a47', .26, .045], ['#8a6a35', .28, .055]].reduce((y, [c, a, h], i) => { M(B(a, h, .2), new T.MeshStandardMaterial({ color: c, roughness: .8 }), [-.1, y + h / 2, -3.7], [0, .2 + i * .3, 0]); return y + h; }, .4);
    M(B(.62, .8, .04), laton, [1.75, .42, -3.8], [-.2, -.4, 0]); M(B(.5, .68, .05), new T.MeshStandardMaterial({ color: '#2c2a22', roughness: .7 }), [1.755, .42, -3.79], [-.2, -.4, 0]);
    // rayos de sol
    const rayo = tex(lienzo(64, 256, (g, w, h) => { const a = g.createLinearGradient(0, 0, w, 0); a.addColorStop(0, 'rgba(255,255,255,0)'); a.addColorStop(.5, 'rgba(255,255,255,1)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, 'rgba(0,0,0,.9)'); b.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = b; g.fillRect(0, 0, w, h); }));
    this.mRayo = new T.MeshBasicMaterial({ map: rayo, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, opacity: .3 });
    for (const [x, z, a, k] of [[-1.0, -1.9, .42, 1], [-.35, -2.3, .26, .7], [.35, -2.1, .5, .8]]) { const o = M(new T.PlaneGeometry(a, 4.2), this.mRayo, [x, 1.5, z], [0, 0, .98]); o.castShadow = o.receiveShadow = false; }
    this.telon = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform float k;void main(){vec3 c=texture2D(t,u).rgb;vec2 q=u-.5;c*=k*(1.-.9*dot(q,q));c+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))-.5)/255.;gl_FragColor=vec4(c,1.);}' })); this.telon.renderOrder = -9; this.telon.frustumCulled = false; this.s.add(this.telon);
    this.pm = new T.PMREMGenerator(this.r);
  }
  hora(i) {
    const h = this.h = HORAS[Math.min(5, i)]; for (const l of [this.sol, this.solF]) l.color.set(h.sol); this.sol.intensity = h.f; this.solF.intensity = h.f * 1.25;
    for (const c of [this.cielo, this.cieloF]) { c.color.set(h.cielo); } this.cielo.intensity = h.k * 2.1; this.cieloF.intensity = h.k * 3.4; this.ventana.material.color.set(h.sol).multiplyScalar(1.9); this.mRayo.color.set(h.sol); this.mRayo.opacity = .2 + i * .02;
    this.sucio = true; const e = this.env; this.env = this.pm.fromScene(this.f, .02, .1, 12, { position: V(0, 1.1, 0) }); this.s.environment = this.env.texture; this.s.environmentIntensity = .55; e?.dispose();
  }
  pintaTelon() { // se pinta entero una vez, pequeño, y se difumina: hace de profundidad de campo
    this.sucio = false; const r = this.r, w = Math.max(64, Math.round(this.W * .75)), h = Math.max(64, Math.round(this.H * .75)), O = () => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 });
    this.rt?.forEach(x => x.dispose()); this.rt = [O(), O(), O()]; const c = this.cam;
    r.setRenderTarget(this.rt[0]); r.render(this.f, c);
    this.bl ??= (() => { const s = new T.Scene(), m = new T.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, d: { value: new T.Vector2() }, fin: { value: 0 }, ex: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 d;uniform float fin,ex;
      vec3 aces(vec3 v){v*=ex/.6;v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
      void main(){vec3 c=vec3(0.);float s=0.;for(int i=-7;i<=7;i++){float w=exp(-float(i*i)/22.);c+=min(vec3(6.),texture2D(t,u+d*float(i)).rgb)*w;s+=w;}c/=s;if(fin>.5){c=aces(c);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}gl_FragColor=vec4(c,1.);}` }); s.add(new T.Mesh(new T.PlaneGeometry(2, 2), m)); return { s, m, c: new T.Camera() }; })();
    const b = this.bl, k = Math.min(w, h) * .0022, pasa = (de, a, x, y, fin) => { b.m.uniforms.t.value = de.texture; b.m.uniforms.d.value.set(x / w, y / h); b.m.uniforms.fin.value = fin; b.m.uniforms.ex.value = r.toneMappingExposure; r.setRenderTarget(a); r.render(b.s, b.c); };
    pasa(this.rt[0], this.rt[1], k, 0, 0); pasa(this.rt[1], this.rt[2], 0, k, 1); r.setRenderTarget(null); this.telon.material.uniforms.t.value = this.rt[2].texture;
  }
  polvo() {
    const n = this.movil ? 90 : 170, p = new Float32Array(n * 3); this.motas = []; for (let i = 0; i < n; i++) this.motas.push([(random() - .5) * 1.8, .35 + random() * 1.4, -.9 + random() * 1.7, random() * 6, .4 + random()]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
    const pto = tex(lienzo(32, 32, (c) => { const a = c.createRadialGradient(16, 16, 0, 16, 16, 16); a.addColorStop(0, '#fff'); a.addColorStop(.35, 'rgba(255,255,255,.45)'); a.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = a; c.fillRect(0, 0, 32, 32); }));
    this.pPolvo = new T.Points(g, new T.PointsMaterial({ map: pto, size: .011, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true })); this.pPolvo.frustumCulled = false; this.s.add(this.pPolvo); this.nubes = [];
  }
  sacude(p, n = 26, f = .5) { for (let i = 0; i < n; i++) this.nubes.push({ p: [p[0] + (random() - .5) * .5, p[1] + (random() - .3) * .25, p[2] + (random() - .5) * .4], v: [(random() - .5) * f, random() * f * .6, (random() - .3) * f], t: 1 + random() * 1.6 }); while (this.nubes.length > 60) this.nubes.shift(); }
  mueveMotas(t, dt) {
    const P = this.pPolvo.geometry.attributes, a = P.position.array, c = P.color.array, k = new T.Color(this.h.sol);
    this.motas.forEach((m, i) => { const N = this.nubes[i]; let x, y, z, l; if (N && N.t > 0) { N.t -= dt; const q = Math.exp(-dt * 1.6); for (let d = 0; d < 3; d++) { N.v[d] *= q; N.p[d] += N.v[d] * dt; } [x, y, z] = N.p; l = Math.min(.9, N.t); } else { x = m[0] + .07 * sin(t * .13 * m[4] + m[3]); y = m[1] + .1 * sin(t * .09 * m[4] + m[3] * 2); z = m[2] + .06 * sin(t * .11 + m[3]); const r = x * .56 + y * .83; l = (.12 + .55 * Math.max(0, sin(r * 9))) * (.6 + .4 * sin(t * m[4] + m[3])); } a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; c[i * 3] = k.r * l; c[i * 3 + 1] = k.g * l; c[i * 3 + 2] = k.b * l; });
    P.position.needsUpdate = P.color.needsUpdate = true;
  }

  tabla(w, y) { const g = new T.BoxGeometry(w, .03, .34), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3); const m = new T.Mesh(g, this.mWood); m.position.set(0, y - .0155, 0); m.castShadow = m.receiveShadow = true; this.s.add(m); return m; }

  // ---------- encuadre ----------
  // libre: lo que queda entre la cabecera y los botones, en píxeles. caja: lo que hay que ver, en metros
  encuadra(W, H, libre, caja) {
    const c = this.cam, q = Math.min(this.movil ? 2 : 2, devicePixelRatio || 1); if (W != this.W || H != this.H || q != this.q) { this.r.setPixelRatio(q); this.r.setSize(W, H, false); this.W = W; this.H = H; this.q = q; }
    const w = libre.r - libre.l, h = libre.b - libre.t, tg = Math.tan(c.fov * PI / 360), px = Math.max(caja.w / w, caja.h / h), D = px * H / 2 / tg, pitch = .2, C = V(0, caja.y, 0);
    c.aspect = W / H; c.position.set(0, caja.y + D * sin(pitch), D * cos(pitch)); c.lookAt(C); c.setViewOffset(W, H, W / 2 - (libre.l + libre.r) / 2, H / 2 - (libre.t + libre.b) / 2, W, H); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.sucio = true;
  }
  rayo(x, y) { const o = this.cam.position, d = V(x / this.W * 2 - 1, 1 - y / this.H * 2, .5).unproject(this.cam).sub(o).normalize(); return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z] }; }
  pinta() { if (this.sucio) this.pintaTelon(); this.r.render(this.s, this.cam); }
}

// ---------- de las mallas de formas.js a three ----------
const ruidoObj = `float r3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0.,57.,113.,170.)+dot(i,vec3(1.,57.,113.));vec4 k=mix(fract(sin(a)*43758.5),fract(sin(a+1.)*43758.5),f.x);vec2 m=mix(k.xz,k.yw,f.y);return mix(m.x,m.y,f.z);}`;
const cache = new Map();
function material(m) { // tipo: madera, laton, esmalte, pluma… cada uno con su suciedad de desván
  const k = JSON.stringify([m.metal, m.rugoso, m.tipo, m.pasa, m.brilla]); if (cache.has(k)) return cache.get(k);
  const M = m.pasa ? new T.MeshPhysicalMaterial({ transparent: true, opacity: .42, roughness: .06, metalness: 0, vertexColors: true, side: T.DoubleSide, depthWrite: false, clearcoat: 1 }) : new T.MeshStandardMaterial({ metalness: m.metal, roughness: m.rugoso, vertexColors: true, envMapIntensity: m.metal ? 1.9 : 1 });
  if (m.brilla) M.emissive = new T.Color(m.brilla);
  if (!m.pasa) M.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;' + ruidoObj).replace('#include <color_fragment>', '#include <color_fragment>\nfloat su=r3(vOb*23.)*.6+r3(vOb*71.)*.4;' + (m.tipo == 'madera' ? 'float ve=r3(vec3(vOb.x*9.,vOb.y*150.,vOb.z*150.)+r3(vOb*8.)*2.5);diffuseColor.rgb*=.62+.62*ve;' : m.tipo == 'pluma' ? 'diffuseColor.rgb*=.86+.26*r3(vOb*vec3(60.,190.,120.));' : 'diffuseColor.rgb*=.82+.3*su;')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(su-.45)*.32,.05,1.);');
  };
  M.customProgramCacheKey = () => m.tipo || 'liso'; cache.set(k, M); return M;
}
export function objeto(grupos, calcos = []) {
  const o = new T.Group();
  for (const g of grupos) { const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(g.v, 3)); G.setAttribute('normal', new T.BufferAttribute(g.n, 3)); G.setAttribute('color', new T.BufferAttribute(g.c, 3)); G.setIndex(new T.BufferAttribute(g.ix, 1)); const m = new T.Mesh(G, material(g.mat)); m.castShadow = !g.mat.pasa; m.receiveShadow = true; if (g.mat.pasa) m.renderOrder = 2; o.add(m); }
  for (const c of calcos) { const t = tex(lienzo(512, 512, (g, w) => { g.scale(w, w); c.dibuja(g); })), m = new T.Mesh(new T.CircleGeometry(c.r, 48), new T.MeshStandardMaterial({ map: t, roughness: .4, transparent: true })); m.position.set(...c.en); if (c.gira) m.rotation.set(...c.gira.map(a => a * PI / 180)); m.receiveShadow = true; o.add(m); }
  return o;
}
