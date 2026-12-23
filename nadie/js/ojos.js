// Los ojos. Un globo con su córnea; dentro, el iris en su sitio, medio centímetro por detrás del brillo.
// El rayo de la cámara se refracta al entrar, así que el iris se desplaza y se deforma como en un ojo de verdad.
import * as T from '../vendor/three/three.min.js'; import { GLSL_LUZ, uLuz } from './luz.js'; import { estiloDe } from './personas.js';

export const LIMBO = .6, RCOR = .85;       // radio del iris y de curvatura de la córnea, en cm de Nadie
const azar = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

// Iris en polares: x = ángulo, y = pupila→borde. rgb color, a relieve
function texIris(semilla, base, anillo) {
  const W = 1024, H = 256, r = azar(semilla), d = new Uint8Array(W*H*4), capa = (n, s) => { const a = Float32Array.from({ length: n }, r); return x => { x = (x / W * n * s) % n; const i = x | 0, f = x - i, u = f*f*(3-2*f); return a[i]*(1-u) + a[(i+1) % n]*u; }; };
  const f1 = capa(190, 1), f2 = capa(420, 1), f3 = capa(64, 1), f4 = capa(23, 1), bo = capa(46, 1), bo2 = capa(13, 1), on = capa(37, 1), on2 = capa(80, 1);
  const cr = Array.from({ length: 34 }, () => ({ x: r()*W, y: .36 + r()*.32, a: 5 + r()*9, b: .06 + r()*.12, h: .12 + r()*.28 })), pecas = Array.from({ length: 7 }, () => ({ x: r()*W, y: .45 + r()*.45, a: 3 + r()*6, b: .015 + r()*.02 }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / (H-1), col = .27 + .09*(bo(x)-.5) + .07*(bo2(x)-.5), onda = 14*(on(x)-.5)*v + 5*(on2(x)-.5), X = x + onda + W;
    let fib = .5*f1(X % W) + .3*f2(X % W) + .2*f3(X % W); fib = Math.min(1, Math.max(0, (fib-.3)*2.2)); let h = .35 + .5*fib;
    if (v < col) h = .55 + .35*f2(x*1.0) * (v/col) - .25*(1 - v/col); h += .28*Math.exp(-(((v-col)/.045)**2));
    for (const c of cr) { let dx = Math.abs(x - c.x); dx = Math.min(dx, W-dx) / c.a; const q = dx*dx + ((v-c.y)/c.b)**2; if (q < 1) h -= c.h*(1-q)*(1-q)*1.4; }
    h -= .22 * Math.max(0, Math.sin(v*46 + 3*f4(x))) * Math.max(0, v-.72) * 3; h = Math.min(1, Math.max(0, h));
    const am = Math.exp(-(((v-col+.02)/(.13 + .07*f4(x)))**2)) * (.55 + .6*f3(x)); let [R, G, B] = base; const cl = .35 + 1.15*h; R *= cl; G *= cl; B *= cl;
    R += (anillo[0]*cl - R)*Math.min(1, am); G += (anillo[1]*cl - G)*Math.min(1, am); B += (anillo[2]*cl - B)*Math.min(1, am);
    const bd = 1 - .82*Math.min(1, Math.max(0, (v-.80-.05*f4(x))/.2))**1.5, pu = Math.min(1, .25 + v*9); R *= bd*pu; G *= bd*pu; B *= bd*pu;
    for (const p of pecas) { let dx = Math.abs(x - p.x); dx = Math.min(dx, W-dx) / p.a; const q = dx*dx + ((v-p.y)/p.b)**2; if (q < 1) { const k = .7*(1-q); R += (.09-R)*k; G += (.045-G)*k; B += (.02-B)*k; } }
    const o = (y*W+x)*4, g = c => Math.round(255*Math.sqrt(Math.min(1, Math.max(0, c)))); d[o] = g(R); d[o+1] = g(G); d[o+2] = g(B); d[o+3] = Math.round(255*h);
  }
  const t = new T.DataTexture(d, W, H); t.wrapS = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// Blanco del ojo: manchas y venitas que nacen en los rabillos. r = venas finas, g = venas gruesas, b = amarilleo
function texBlanco(semilla) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = azar(semilla); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const u = r()*N, v = r()*N, q = 40 + r()*150, g = x.createRadialGradient(u, v, 0, u, v, q); g.addColorStop(0, `rgba(0,0,255,${.05+r()*.12})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N); }
  const vena = (px, py, a, w, l, gr) => { let q = a; for (let k = 0; k < l; k++) { const nx = px + Math.cos(q)*5, ny = py + Math.sin(q)*5; const dc = Math.hypot(nx-N/2, ny-N/2); if (dc < 118) return; const al = Math.min(1, (dc-110)/90) * (.25 + .5*r()); x.strokeStyle = gr ? `rgba(0,255,0,${al*.55})` : `rgba(255,0,0,${al*.6})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; q += (r()-.5)*.75; q += Math.sin(a-q)*.12; w *= .994; if (r() < .045 && w > .5) vena(px, py, q + (r() < .5 ? -1 : 1)*(.4+r()*.6), w*.65, l*.55, false); } };
  for (const s of [0, 1]) for (let i = 0; i < 30; i++) { const a = (s ? Math.PI : 0) + (r()-.5)*1.7, R0 = 430 + r()*90; vena(N/2 + Math.cos(a)*R0, N/2 + Math.sin(a)*R0, a + Math.PI + (r()-.5)*.7, .7 + r()*r()*2.2, 40 + r()*42, i < 9); }
  const t = new T.CanvasTexture(c); t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}

function globo(r) {
  const zl = Math.sqrt(r*r - LIMBO*LIMBO), zc = zl - Math.sqrt(RCOR*RCOR - LIMBO*LIMBO), an = [], S = 72; for (let i = 0; i <= 16; i++) an.push([LIMBO*i/16, zc + Math.sqrt(RCOR*RCOR - (LIMBO*i/16)**2)]);
  const t0 = Math.asin(LIMBO/r); for (let i = 1; i <= 26; i++) { const t = t0 + (2.3-t0)*i/26; an.push([r*Math.sin(t), r*Math.cos(t)]); }
  const p = [], ix = []; an.forEach(([a, z], i) => { for (let s = 0; s <= S; s++) { const f = s/S*2*Math.PI; p.push(a*Math.cos(f), a*Math.sin(f), z); if (i && s < S) { const A = (i-1)*(S+1)+s, B = A+S+1; ix.push(A, B, A+1, A+1, B, B+1); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return { g, zl, zc };
}

const VS = /* glsl */`varying vec3 vP, vW; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = GLSL_LUZ + /* glsl */`
varying vec3 vP, vW; uniform mat4 modelMatrix; uniform mat3 uGiro; uniform float uR, uZl, uZc, uPupila, uSup[16], uInf[16], uX0, uX1, uLado, uRojo; uniform sampler2D uIris, uBlanco;
const float L0 = ${LIMBO.toFixed(3)}, RC = ${RCOR.toFixed(3)};
vec3 aOjo(vec3 v) { return v * mat3(modelMatrix); } vec3 aMundo(vec3 v) { return mat3(modelMatrix) * v; }
vec2 parpados(vec3 p) { vec3 h = uGiro * p; float u = clamp((h.x - uX0) / (uX1 - uX0), 0., 1.) * 15.; int i = int(min(u, 14.)); float f = u - float(i); return vec2(mix(uSup[i], uSup[i+1], f) - h.y, h.y - mix(uInf[i], uInf[i+1], f)); }
void main() {
  vec3 p = vP, Vm = normalize(uCam - vW), V = aOjo(Vm); float ro = length(p.xy), enC = 1. - smoothstep(L0*.90, L0*1.10, ro);
  vec3 ns = normalize(p), nc = normalize(p - vec3(0, 0, uZc)), n = normalize(mix(ns, nc, enC)); if (p.z < 0.) { n = ns; enC = 0.; }
  vec2 par = parpados(p); float ao = smoothstep(-.06, .46, par.x) * .86 + .14; ao *= .45 + .55 * smoothstep(-.05, .20, par.y); { vec3 h = uGiro * p; float u = (h.x - uX0) / (uX1 - uX0); ao *= smoothstep(-.02, .16, u) * smoothstep(1.02, .84, u) * .7 + .3; }
  vec3 Lm = normalize(uCaja - vW), L = aOjo(Lm), Nm = aMundo(n); float sh = sombra(vW, Nm), s2 = sombraRecorte(vW, Nm); vec3 E = uClave * sh;
  // ── blanco ──
  float th = acos(clamp(p.z / length(p), -1., 1.)); vec2 uv = .5 + normalize(p.xy + 1e-5) * th / PI; uv.x = uLado > 0. ? uv.x : 1. - uv.x; vec3 tx = texture(uBlanco, uv).rgb;
  vec3 h = uGiro * p; float rab = smoothstep(.55, 1.25, abs(h.x)); vec3 bl = vec3(.66, .60, .555); bl = mix(bl, vec3(.62, .52, .40), tx.b * .55); bl = mix(bl, vec3(.60, .33, .27), rab * .34 + .10 * smoothstep(.25, .0, par.y)); bl *= 1. - vec3(.10, .55, .60) * clamp(tx.r * (.45 + .8*rab) * uRojo, 0., 1.) - vec3(.10, .42, .46) * clamp(tx.g * (.35 + .7*rab) * uRojo, 0., 1.);
  float nl = dot(ns, L); vec3 dif = vec3(cosArea(nl, .42), cosArea(nl, .30), cosArea(nl, .26)); vec3 col = bl * (E * dif / PI + ambiente(Nm) * ao); { vec3 R = normalize(uRecorte - vW); col += bl * uRecorteC * max(0., dot(Nm, R)) * .05 * ao * s2; }
  // ── iris, visto a través de la córnea ──
  if (enC > 0.) {
    vec3 d = refract(-V, nc, 1. / 1.336), q = p; float zi = uZl - .035, k; vec3 ir = vec3(0.); float a = 0., hh = 0.;
    for (int i = 0; i < 3; i++) { k = (zi - p.z) / min(d.z, -.05); q = p + d * k; ro = length(q.xy) / L0; zi = uZl - .035 + .055 * ro * ro * -1. + .03 * (hh - .5); if (i < 2) { float v = clamp((ro - uPupila) / (1. - uPupila), 0., 1.); hh = textureLod(uIris, vec2(atan(q.y, q.x) / 6.2831853 + .5, v), 2.).a; } }
    float v = (ro - uPupila) / (1. - uPupila), an = atan(q.y, q.x) / 6.2831853 + .5; vec2 u2 = vec2(an, clamp(v, .004, .996)), dx = dFdx(q.xy) / L0, dy = dFdy(q.xy) / L0; float lodr = max(length(dx), length(dy));
    vec4 tI = textureLod(uIris, u2, max(0., log2(lodr * 210.))); vec3 al = mix(tI.rgb * tI.rgb, vec3(dot(tI.rgb * tI.rgb, vec3(.3, .6, .1))), .30) * .86;
    float hu = textureLod(uIris, u2 + vec2(.0022, 0.), 1.).a - textureLod(uIris, u2 - vec2(.0022, 0.), 1.).a, hv = textureLod(uIris, u2 + vec2(0., .012), 1.).a - textureLod(uIris, u2 - vec2(0., .012), 1.).a; vec2 er = normalize(q.xy + 1e-5), et = vec2(-er.y, er.x); vec3 ni = normalize(vec3(-et * hu * 1.5 - er * hv * 1.1 + er * .10, 1.));
    vec3 Lr = -refract(-L, vec3(0, 0, 1), 1. / 1.336); float li = max(0., dot(ni, Lr)), cau = .55 + 1.9 * pow(max(0., .5 - .5 * dot(er * ro, normalize(L.xy + 1e-4)) * 1.0), 2.2) * smoothstep(.25, .95, ro);   // la córnea concentra la luz en el lado contrario
    float tapa = smoothstep(-.05, .30, par.x); ir = al * (E * li * cau * 1.35 / PI * mix(.35, 1., tapa) + ambiente(Nm) * 1.3 * ao); float pu = smoothstep(-.012 - lodr, .03 + lodr, v); ir *= pu; ir += vec3(.004, .0035, .003) * (1. - pu); ir *= 1. - .88 * smoothstep(.80, .99, ro);
    float borde = smoothstep(L0 * .93, L0 * 1.07, length(p.xy) + (tx.b - .3) * .02); col = mix(ir, mix(col * vec3(.40, .42, .47), col, smoothstep(L0 * .97, L0 * 1.20, length(p.xy))), borde);
  }
  // ── humedad ──
  float hz = ruido3(uGiro * p * 7. + 3.) - .5, hz2 = ruido3(uGiro * p * 19.) - .5; vec3 nh = normalize(n + (1. - enC) * .045 * vec3(hz, hz2, 0.) + (1.-enC) * .02 * vec3(hz2, hz, 0.)), Nh = aMundo(nh), R = reflect(-Vm, Nh); float F = .022 + .978 * pow(1. - max(0., dot(Nh, Vm)), 5.);
  float occR = smoothstep(-.02, .16, par.x) * smoothstep(-.02, .07, par.y); vec3 cl = uClave * 9.5;
  col += F * (cl * reflejoCaja(vW, R, mix(5., .8, enC)) * mix(sh, 1., .4) * occR + vec3(.9, 1.05, 1.25) * .55 * reflejoPantalla(vW, R) * occR * enC + ambiente(R) * 1.6 * ao);
  { vec3 Rl = normalize(uRecorte - vW); col += uRecorteC * brillo(Nh, Vm, Rl, .16, .025, .12) * occR * s2; }
  // menisco de lágrima sobre el párpado de abajo
  float me = exp(-pow((par.y - .025) / .020, 2.)); { vec3 nm = normalize(uGiro * n + vec3(0., 1.15, .1)); vec3 Nmm = normalize(aMundo(nm * uGiro)); vec3 Rm = reflect(-Vm, Nmm); col = mix(col, col * .75, me * .5) + me * (.05 * cl * reflejoCaja(vW, Rm, 9.) + .10 * E * max(0., dot(Nmm, Lm)) * .35) * smoothstep(.0, .12, par.x); }
  col *= smoothstep(-.10, .015, min(par.x, par.y) + .06);
  gl_FragColor = vec4(col, 1.);
}`;

export class Ojo {
  constructor(m, k) {
    const o = m.ojos[k], ir = estiloDe(m.quien).iris; this.k = k; this.c = o.c; this.r = o.r; this.sup = o.sup; this.inf = o.inf; const { g, zl, zc } = globo(o.r); this.apice = zc + RCOR;
    this.u = { ...uLuz, uGiro: { value: new T.Matrix3() }, uR: { value: o.r }, uZl: { value: zl }, uZc: { value: zc }, uPupila: { value: .3 }, uSup: { value: new Float32Array(16) }, uInf: { value: new Float32Array(16) }, uX0: { value: -1 }, uX1: { value: 1 }, uLado: { value: k === 'I' ? 1 : -1 }, uRojo: { value: 1 }, uIris: { value: texIris(ir[2], ir[0], ir[1]) }, uBlanco: { value: texBlanco(k === 'I' ? 21 : 34) } };
    this.malla = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS })); this.malla.frustumCulled = false; this.malla.matrixAutoUpdate = false; this.G = new T.Matrix4(); this.C = new T.Matrix4(); this.e = new T.Euler(0, 0, 0, 'YXZ');
  }
  // carne: después de construir(); mirada [guiñada, cabeceo] respecto a la cabeza
  actualizar(carne, [yaw, pit], pupila) {
    this.e.set(-pit, yaw, 0); this.G.makeRotationFromEuler(this.e); const M = carne.cab, c = carne.punto(this.c); this.C.set(M[0], M[1], M[2], c[0], M[3], M[4], M[5], c[1], M[6], M[7], M[8], c[2], 0, 0, 0, 1);
    this.malla.matrix.multiplyMatrices(this.C, this.G); this.malla.matrixWorldNeedsUpdate = true; this.u.uGiro.value.setFromMatrix4(this.G); this.u.uPupila.value = pupila;
    const p = carne.def.pos, [cx, cy] = this.c, x0 = p[this.sup[0]*3] - cx, x1 = p[this.sup.at(-1)*3] - cx; this.u.uX0.value = x0; this.u.uX1.value = x1;
    for (const [l, o] of [[this.sup, this.u.uSup.value], [this.inf, this.u.uInf.value]]) { let j = 0; for (let i = 0; i < 16; i++) { const x = x0 + (x1-x0)*i/15; while (j < l.length-2 && p[l[j+1]*3]-cx < x) j++; const a = p[l[j]*3]-cx, b = p[l[j+1]*3]-cx, t = Math.min(1, Math.max(0, (x-a)/((b-a)||1))); o[i] = p[l[j]*3+1]*(1-t) + p[l[j+1]*3+1]*t - cy; } }
  }
}
