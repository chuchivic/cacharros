// La mesa por la tarde: plato, mantel, ventana, molde, guinda, gotas y cámara. Los postres, en piel.js.
import * as T from 'three';
import { PLATO, altura } from './fisica.js';
import { NC, LADO } from './caramelo.js';
import { LUZ, SUAVE, luces } from './piel.js';
const { sin, cos, PI, min, max, hypot, random } = Math, V = (...a) => new T.Vector3(...a), FONDO = 16;
export const SOL = V(-.6, .56, -.52).normalize(); // de la ventana, por detrás y a la izquierda: a contraluz es como se ve la carne del flan
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const QUAD = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}';

export class Escena {
  constructor(canvas, { bandeja = false } = {}) {
    this.bandeja = bandeja; // el camarero lleva una bandeja de plata y no hay mantel
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.14; r.transmissionResolutionScale = .6; r.info.autoReset = true;
    this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(27, 1, 1, 60); this.escala = 1; this.alto = 0; this.altoV = 0; this.sLuz = new T.Scene();
    const s = this.sol = new T.DirectionalLight('#ffd59c', 6.4); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .5, far: .5 + FONDO }); s.shadow.bias = -.0012; s.shadow.normalBias = .035; s.shadow.radius = 3.2; s.position.copy(SOL).multiplyScalar(9); s.target.position.set(0, 1, 0); this.s.add(s, s.target);
    this.rtGel = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType, depthBuffer: false });
    this.luz = { tGel: { value: this.rtGel.texture }, uGel: { value: 0 }, uSol: { value: SOL }, uCorre: { value: V() }, fondo: FONDO.toFixed(1) };
    this.habitacion(); this.mesa(); this.trastos();
  }

  // Lo que se refleja en el caramelo y lo que hay detrás, desenfocado
  habitacion() {
    const s = new T.Scene(), M = (g, c, k, p, q) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); if (q) m.lookAt(...q); s.add(m); return m; };
    M(new T.BoxGeometry(26, 13, 26), '#7a5a45', .34, [0, 4.5, 0]); M(new T.PlaneGeometry(26, 26), '#e9d9c0', .55, [0, -.6, 0], [0, 9, 0]); M(new T.PlaneGeometry(26, 26), '#cdb59b', .6, [0, 10.9, 0], [0, 0, 0]);
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]]) M(new T.PlaneGeometry(2.5, 2.1), j ? '#fff0d2' : '#ffdf9f', 13, [-8.2 + i * 2.1, 3 + j * 2.4, -7.6 - i * 1.9], [0, 2, 0]); // la ventana
    M(new T.PlaneGeometry(5, 5), '#d9e4f2', 1.5, [9, 6, 5], [0, 1, 0]); M(new T.PlaneGeometry(7, 2.4), '#ffe6c4', 1.3, [-2, 8.5, 9], [0, 1, 0]);
    const p = new T.PMREMGenerator(this.r); this.s.environment = p.fromScene(s, .012, .1, 40, { position: V(0, 1, 0) }).texture; this.s.environmentIntensity = .7; p.dispose();
    const rt = new T.WebGLRenderTarget(384, 512, { type: T.HalfFloatType }), m = new T.ShaderMaterial({ depthTest: false, vertexShader: QUAD, fragmentShader: `varying vec2 u;
float cj(vec2 p,vec2 c,vec2 r,float s){vec2 d=abs(p-c)-r;return smoothstep(s,-s,d.x)*smoothstep(s,-s,d.y);}float h(float n){return fract(sin(n*127.1)*43758.5);}
void main(){vec2 p=u;vec3 c=mix(vec3(.34,.2,.12),vec3(.60,.40,.25),smoothstep(0.,1.,p.y))*(1.12-.5*p.x);c+=vec3(.42,.26,.12)*exp(-dot((p-vec2(.2,.62))*vec2(1.5,1.7),(p-vec2(.2,.62))*vec2(1.5,1.7))*2.6);
c*=1.-.45*cj(p,vec2(.86,.46),vec2(.13,.34),.045);c=mix(c,vec3(.52,.30,.15),.7*cj(p,vec2(.85,.60),vec2(.17,.012),.02));c=mix(c,vec3(.80,.62,.42),.75*cj(p,vec2(.80,.655),vec2(.03,.034),.018));c=mix(c,vec3(.36,.42,.34),.75*cj(p,vec2(.89,.665),vec2(.025,.045),.018));c=mix(c,vec3(.66,.28,.14),.7*cj(p,vec2(.955,.65),vec2(.024,.028),.016));
for(int j=0;j<3;j++)for(int i=0;i<2;i++){vec2 q=vec2(.115+.225*float(i),.40+.215*float(j));float w=cj(p,q,vec2(.098,.094),.016);vec3 v=mix(vec3(.95,.66,.26),vec3(1.75,1.3,.72),smoothstep(.3,.95,p.y));
for(int k=0;k<9;k++){float n=float(k)+float(i+j*2)*13.;vec2 o=q+vec2(h(n)-.5,h(n+7.)-.5)*.24;float a=length((p-o)*vec2(1.,1.33));v=mix(v,mix(vec3(.50,.56,.16),vec3(2.5,1.9,.85),h(n+3.)),.42*smoothstep(.05,.034,a)*step(p.y,.82+.1*h(n)));}c=mix(c,v,w);}
gl_FragColor=vec4(c*.82,1.);}` });
    const q = new T.Scene(); q.add(new T.Mesh(new T.PlaneGeometry(2, 2), m)); this.r.setRenderTarget(rt); this.r.render(q, new T.Camera()); this.r.setRenderTarget(null);
    this.tel = { t: { value: rt.texture }, a: { value: new T.Vector4(1, 1, 0, 0) } }; const t = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.tel, vertexShader: QUAD, fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform vec4 a;void main(){gl_FragColor=vec4(texture2D(t,clamp((u-a.zw)*a.xy,0.002,.998)).rgb*(1.+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))-.5)*.035),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); t.renderOrder = -9; t.frustumCulled = false; t.visible = !this.bandeja; this.s.add(t);
  }

  // Mantel y plato comparten sombreador: la luz de la ventana, la sombra suave de cada postre, el charco y la mancha
  mesa() {
    this.charco = new T.DataTexture(new Uint16Array(NC * NC * 4), NC, NC, T.RGBAFormat, T.HalfFloatType); this.charco.magFilter = this.charco.minFilter = T.LinearFilter; this.charco.needsUpdate = true;
    const u = this.uMesa = { tCharco: { value: this.charco }, uMesa: { value: V() }, uPies: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 9)) }, ...this.luz }; delete u.fondo;
    const viste = (m, plato) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo,vLo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLo=position;vMundo=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo,vLo;uniform sampler2D tCharco;uniform vec4 uPies[10];vec4 ch;float cara;' + SUAVE).replace('void main() {', LUZ + '\nvoid main() {')
        .replace('#include <color_fragment>', `#include <color_fragment>
ch=suave(tCharco,vLo.xz/${(2 * LADO).toFixed(1)}+.5,${NC}.);float gr=max(0.,ch.r-.004);cara=smoothstep(.0,.008,gr);
${plato ? this.bandeja ? '' : 'float R=length(vLo.xz);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.23,.36),.85*(smoothstep(.012,.0,abs(R-2.40)-.02)+smoothstep(.01,.0,abs(R-2.29)-.004)));' : `diffuseColor.rgb*=exp(-min(.09,ch.a)*vec3(9.,26.,60.));diffuseColor.a*=smoothstep(-9.5,-6.2,vLo.z);`}
diffuseColor.rgb*=exp(-gr*vec3(15.,46.,120.));`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.08,cara);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal-cara*(viewMatrix*vec4(ch.g,0.,ch.b,0.)).xyz*1.2);')
        .replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\nvec3 clearcoatNormal=normal;\n#endif')
        .replace('#include <lights_fragment_begin>', luces())
        .replace('#include <aomap_fragment>', `{float ao=1.;for(int k=0;k<10;k++){vec4 b=uPies[k];float d=length(vMundo.xz-b.xy)/b.z,a=max(0.,b.w-vMundo.y);ao*=1.-.72*exp(-a*2.6)*smoothstep(1.55+a,.80,d);}reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=mix(1.,ao,.8);reflectedLight.directDiffuse*=.72+.28*ao;}`); }; m.customProgramCacheKey = () => 'mesa' + plato; };
    // el mantel: lino con dos rayas finas que se cruzan
    const N = 1024, tela = new T.CanvasTexture(lienzo(N, N, (g, w) => { g.fillStyle = '#f6f1e6'; g.fillRect(0, 0, w, w); for (const [x, a, c] of [[120, 74, '#5f8596'], [224, 12, '#5f8596'], [92, 7, '#c98d5a']]) for (const v of [0, 1]) { g.globalAlpha = .46; g.fillStyle = c; v ? g.fillRect(0, x, w, a) : g.fillRect(x, 0, a, w); }
      g.globalAlpha = 1; const d = g.getImageData(0, 0, w, w), D = d.data; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const q = (y * w + x) * 4, t = (x >> 1) + (y >> 1) & 1, n = .93 + .07 * t + (random() - .5) * .05 + .025 * sin(x * 1.7 + 3 * sin(y * .013)) * (t ? 1 : 0) + .02 * sin(y * 2.3); D[q] *= n; D[q + 1] *= n; D[q + 2] *= n; } g.putImageData(d, 0, 0); })); tela.wrapS = tela.wrapT = T.RepeatWrapping; tela.colorSpace = T.SRGBColorSpace; tela.anisotropy = 8;
    const arr = new T.PlaneGeometry(26, 22, 90, 80); arr.rotateX(-PI / 2); arr.translate(0, 0, 1.4); const P = arr.attributes.position, uv = arr.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = hypot(x, z), k = min(1, max(0, (r - 2.5) / 1.6)); uv.setXY(i, x / 3.4 + .17, z / 3.4 + .31); P.setY(i, -.012 + k * (.045 * sin(x * .9 + z * .5 + 1.2) * sin(z * .7 - x * .3) + .03 * Math.exp(-(((x * .8 + z * .6) - 3.3) ** 2) * 9) + .03 * Math.exp(-(((x * .5 - z * .87) + 3.6) ** 2) * 12))); } arr.computeVertexNormals();
    const mt = new T.MeshStandardMaterial({ map: tela, roughness: .93, transparent: true, envMapIntensity: .85 }); viste(mt, false); this.mantel = new T.Mesh(arr, mt); this.mantel.receiveShadow = true; this.mantel.renderOrder = -5;
    const per = [], R = PLATO.r; for (let i = 0; i <= 44; i++) { const r = R * i / 44; per.push(new T.Vector2(max(r, 1e-4), altura(r, 0))); } for (let i = 1; i <= 6; i++) { const a = i / 6 * PI; per.push(new T.Vector2(R + .035 * sin(a), PLATO.borde - .035 + .035 * cos(a))); } per.push(new T.Vector2(R * .8, .06), new T.Vector2(R * .62, .02), new T.Vector2(R * .6, 0)); per.reverse();
    const mp = this.bandeja ? new T.MeshPhysicalMaterial({ color: '#dcd8cf', metalness: .82, roughness: .27, envMapIntensity: 1.7 }) : new T.MeshPhysicalMaterial({ color: '#f1ede4', roughness: .32, clearcoat: .8, clearcoatRoughness: .07 }); this.mantel.visible = !this.bandeja; viste(mp, true); this.plato = new T.Mesh(new T.LatheGeometry(per, 96), mp); this.plato.castShadow = this.plato.receiveShadow = true; this.grupo = new T.Group(); this.grupo.add(this.mantel, this.plato); this.s.add(this.grupo);
  }

  trastos() {
    const L = p => new T.LatheGeometry(p.map(a => new T.Vector2(...a)), 60), chapa = new T.MeshStandardMaterial({ color: '#dcdad4', metalness: .72, roughness: .3, side: T.DoubleSide, envMapIntensity: 2 });
    this.moldes = { flan: L([[.001, 1.1], [.72, 1.1], [.83, 1.05], [.87, .97], [1.01, .02], [1.10, .0], [1.11, .02], [1.08, .035]]), gelatina: L([[.001, 1.08], [.5, 1.06], [.74, 1], [.83, .9], [.99, .02], [1.09, .0], [1.1, .02], [1.07, .035]]), pudin: L([[.001, .92], [.72, .92], [.88, .85], [.93, .78], [1.07, .02], [1.16, .0], [1.17, .02], [1.14, .035]]) }; const g = this.moldes.gelatina.attributes.position; for (let i = 0; i < g.count; i++) { const x = g.getX(i), y = g.getY(i), z = g.getZ(i), a = Math.atan2(z, x), k = 1 + .05 * cos(a * 12) * min(1, y * 2) * min(1, hypot(x, z)); g.setX(i, x * k); g.setZ(i, z * k); } this.moldes.gelatina.computeVertexNormals();
    this.molde = new T.Mesh(this.moldes.flan, chapa); this.molde.castShadow = true; this.molde.visible = false; this.s.add(this.molde);
    const car = this.mGota = new T.MeshPhysicalMaterial({ color: '#8a3606', roughness: .1, clearcoat: 1, clearcoatRoughness: .04 }); this.gotas = new T.InstancedMesh(new T.IcosahedronGeometry(1, 3), car, 72); this.gotas.castShadow = true; this.gotas.frustumCulled = false; this.gotas.count = 0; this.s.add(this.gotas);
    const roja = new T.MeshPhysicalMaterial({ color: '#b00818', roughness: .24, clearcoat: 1, clearcoatRoughness: .05 }), rabo = new T.MeshStandardMaterial({ color: '#5f6b25', roughness: .6 }), b = new T.SphereGeometry(1, 40, 28), q = b.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); q.setY(i, y - .22 * Math.exp(-(x * x + z * z) * 9) * (y > 0 ? 1 : 0)); } b.computeVertexNormals();
    const c = new T.CatmullRomCurve3([V(0, .78, 0), V(.05, 1.3, .02), V(.22, 1.9, .06), V(.55, 2.35, .1)]); this.hazGuinda = () => { const G = new T.Group(), a = new T.Mesh(b, roja), r = new T.Mesh(new T.TubeGeometry(c, 14, .055, 7), rabo); a.castShadow = r.castShadow = true; G.add(a, r); this.s.add(G); return G; };
  }

  // ---------- cada cuadro ----------
  ponCharco(k) { if (k.version == this.vCh) return; this.vCh = k.version; const d = this.charco.image.data, { h, mancha, dx } = k, H = T.DataUtils.toHalfFloat, i2 = 1 / (2 * dx); for (let j = 1, q = NC + 1; j < NC - 1; j++, q += 2) for (let i = 1; i < NC - 1; i++, q++) { const a = h[q], l = h[q - 1], r = h[q + 1], t = h[q - NC], b = h[q + NC], o = q * 4; if (!a && !l && !r && !t && !b && !mancha[q] && !d[o] && !d[o + 3]) continue; d[o] = H(a); d[o + 1] = H((r - l) * i2); d[o + 2] = H((b - t) * i2); d[o + 3] = H(mancha[q]); } this.charco.needsUpdate = true; }
  ponGotas(gs) { const m = this.gotas, M = this.mt ??= new T.Matrix4, Q = this.qt ??= new T.Quaternion, y = V(0, 1, 0); m.count = min(72, gs.length); for (let i = 0; i < m.count; i++) { const g = gs[i], v = V(...g.v), l = v.length(), e = 1 + min(1.4, l * .16), k = min(1, .35 + g.t * 7); Q.setFromUnitVectors(y, l > .01 ? v.multiplyScalar(1 / l) : y); M.compose(V(...g.x), Q, V(g.r * k / Math.sqrt(e), g.r * k * e, g.r * k / Math.sqrt(e))); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }
  pies(cs) { const u = this.uMesa.uPies.value; for (let i = 0; i < 10; i++) { const c = cs[i]; if (c) u[i].set((c.caja[0] + c.caja[3]) / 2, (c.caja[2] + c.caja[5]) / 2, max(.3, (c.caja[3] - c.caja[0] + c.caja[5] - c.caja[2]) / 4), c.caja[1]); else u[i].set(0, 0, 1, 99); } }

  // libre: lo que dejan la cabecera y los botones, en píxeles. Lo de abajo se queda quieto y, si la torre crece, la cámara se aparta
  encuadra(W, H, libre, alto, dt = 1) {
    const q = min(2, devicePixelRatio || 1) * this.escala; if (W != this.W || H != this.H || q != this.q) { this.r.setPixelRatio(q); this.r.setSize(W, H, false); this.W = W; this.H = H; this.q = q; }
    this.alto += (alto - this.alto) * min(1, dt * 1.6); const c = this.cam, h = libre.b - libre.t, w = W, tg = Math.tan(c.fov * PI / 360), pitch = .33, A = 5.1, abajo = 1.25, arriba = max(2.6, this.alto + .7), px = max(A / w, (arriba * cos(pitch) + abajo) / h), D = px * H / 2 / tg, cy = libre.b - abajo / px - max(0, h - (arriba * cos(pitch) + abajo) / px) * .3; // dónde cae el centro del plato
    c.aspect = W / H; c.position.set(0, D * sin(pitch), D * cos(pitch)); c.lookAt(0, 0, 0); c.setViewOffset(W, H, 0, H / 2 - cy, W, H); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.px = px; this.anchoVisto = W * px / 2; this.fuga = cos(pitch) / D;
    const a = W / H, cw = max(1, a / .75), ch = max(1, .75 / a); this.tel.a.value.set(1 / 1 * (a < .75 ? a / .75 : 1), a < .75 ? 1 : .75 / a, a < .75 ? -.0 : 0, a < .75 ? -.12 : -.75); this.sucio = true;
  }
  rayo(x, y) { const o = this.cam.position, d = V(x / this.W * 2 - 1, 1 - y / this.H * 2, .5).unproject(this.cam).sub(o).normalize(); return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z] }; }
  enPantalla(p) { const v = V(...p).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H]; }
  pinta() {
    this.luz.uGel.value = this.sLuz.children.length ? 1 : 0;
    if (this.sLuz.children.length) { const r = this.r, c = this.sol.shadow.camera; this.sol.updateMatrixWorld(); this.sol.target.updateMatrixWorld(); c.position.setFromMatrixPosition(this.sol.matrixWorld); c.lookAt(this.sol.target.position); c.updateMatrixWorld(); r.setRenderTarget(this.rtGel); r.setClearColor(0, 1); r.clear(); const t = r.toneMapping; r.toneMapping = T.NoToneMapping; r.render(this.sLuz, c); r.toneMapping = t; r.setRenderTarget(null); }
    this.r.render(this.s, this.cam);
  }
}
