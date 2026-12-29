// De los perfiles de cosas.js a mallas: vajilla, líquidos que se inclinan, trozos rotos, tarta y gato.
import * as T from 'three';
import { MESA } from './solidos.js';
const { sin, cos, PI, hypot, min, max, abs, sqrt, exp, random } = Math, V = (...a) => new T.Vector3(...a);

// ---------- materiales ----------
const fino = (m, k = .55) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float bo=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.2);diffuseColor.a=clamp(diffuseColor.a+bo*${k}+max(max(reflectedLight.directSpecular.r,reflectedLight.indirectSpecular.r)*.45,0.),0.,1.);\n#include <opaque_fragment>`); }; return m; };
export const M = {
  vidrio: fino(new T.MeshPhysicalMaterial({ color: '#dfeaf2', transparent: true, opacity: .05, roughness: .04, envMapIntensity: 1.9, side: T.DoubleSide, depthWrite: false, specularIntensity: 1 })),
  anico: fino(new T.MeshPhysicalMaterial({ color: '#eaf4fc', transparent: true, opacity: .42, roughness: .12, envMapIntensity: 3, emissive: '#5a6a74', emissiveIntensity: .25, side: T.DoubleSide, depthWrite: false })),
  loza: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .28, clearcoat: .8, clearcoatRoughness: .08, envMapIntensity: 1.1, side: T.DoubleSide }),
  botella: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .09, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 2 }), casco: new T.MeshPhysicalMaterial({ color: '#1c3a20', roughness: .08, envMapIntensity: 2.5, side: T.DoubleSide }),
  metal: new T.MeshStandardMaterial({ color: '#e6e4e2', metalness: .72, roughness: .36, envMapIntensity: 2.6 }), crema: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .55, sheen: .3 }),
  cera: new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), pelo: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .95, sheen: 1, sheenRoughness: .5, sheenColor: new T.Color('#ffcf9a') })
};
const LIQ = { agua: { color: '#a9d3e2', opacity: .3 }, vino: { color: '#5a0416', opacity: .94 }, cava: { color: '#f0c765', opacity: .72 }, cafe: { color: '#2a1206', opacity: 1 } };
export const GOTA = { agua: '#a9cbd6', vino: '#6a0419', cava: '#dcb04c', cafe: '#2f1507' };
for (const k in LIQ) LIQ[k].m = new T.MeshPhysicalMaterial({ ...LIQ[k], transparent: LIQ[k].opacity < 1, roughness: .06, envMapIntensity: 1.5, side: T.DoubleSide, emissive: LIQ[k].color, emissiveIntensity: k == 'vino' ? .06 : k == 'cava' ? .3 : 0 });

// ---------- torno ----------
const suave = (P, r) => { const o = []; P.forEach((p, i) => { const a = P[i - 1], b = P[i + 1]; if (!a || !b) return o.push(p); const la = hypot(a[0] - p[0], a[1] - p[1]), lb = hypot(b[0] - p[0], b[1] - p[1]), d = min(r, la * .45), e = min(r, lb * .45), A = [p[0] + (a[0] - p[0]) * d / la, p[1] + (a[1] - p[1]) * d / la], B = [p[0] + (b[0] - p[0]) * e / lb, p[1] + (b[1] - p[1]) * e / lb]; for (let k = 0; k <= 4; k++) { const t = k / 4, s = 1 - t; o.push([s * s * A[0] + 2 * s * t * p[0] + t * t * B[0], s * s * A[1] + 2 * s * t * p[1] + t * t * B[1]]); } }); return o; };
const gira = (P, n, col, y0 = 0) => { const g = new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(max(0, r), y - y0)), n); if (col) { const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new T.Color(); for (let i = 0; i < p.count; i++) { k.set(col(hypot(p.getX(i), p.getZ(i)), p.getY(i) + y0, Math.atan2(p.getZ(i), p.getX(i)), i)); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new T.BufferAttribute(c, 3)); } return g; };
// más puntos donde cambia el color, para que las rayas salgan finas
const parte = (P, cada) => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / cada)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
const LOZA = '#f3efe6', AZUL = '#2b4f9e', ORO = '#c99a3a';
const color = (id, d) => { const R = d.f.R; if (id == 'peana') return (r) => r > .124 ? ORO : '#e9b7c0'; if (id == 'taza') return (r, y) => y > .0615 ? ORO : y > .05 && y < .054 ? AZUL : LOZA; return (r) => r > R * .975 ? ORO : r > R * .86 && r < R * .92 || r > R * .8 && r < R * .815 ? AZUL : LOZA; };
const geo = new Map(), guarda = (k, f) => { if (!geo.has(k)) geo.set(k, f()); return geo.get(k); };
const malla = (g, m, sombra = true) => { const o = new T.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = true; return o; };

export function figura(b) { // el dibujo de un cuerpo; el origen es su centro de masas
  const d = b.dato, id = d.id, cy = d.f.cy, G = new T.Group();
  if (d.tipo == 'vidrio') { const m = malla(guarda(id, () => gira(suave(d.perfil, .003), 48, null, cy)), M.vidrio, false); m.renderOrder = 3; G.add(m); }
  else if (d.tipo == 'loza') { G.add(malla(guarda(id, () => gira(parte(suave(d.perfil, .0025), .0016), 72, color(id, d), cy)), M.loza)); if (d.asa) { const c = new T.CatmullRomCurve3([V(.036, .052 - cy, 0), V(.055, .056 - cy, 0), V(.066, .044 - cy, 0), V(.058, .026 - cy, 0), V(.037, .021 - cy, 0)]), g = guarda('asa', () => { const g = new T.TubeGeometry(c, 24, .0036, 8); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.88), 3)); return g; }); G.add(malla(g, M.loza)); } }
  else if (d.tipo == 'botella') { G.add(malla(guarda(id, () => gira(parte(suave(d.perfil, .006), .004), 48, (r, y) => y > .232 ? '#7c1626' : '#122a17', cy)), M.botella)); const e = malla(guarda('etiqueta', () => new T.CylinderGeometry(.0402, .0402, .075, 32, 1, true, -.95, 1.9)), etiqueta()); e.position.y = .095 - cy; G.add(e); }
  else if (d.cubierto) G.add(malla(guarda(d.dibujo, () => cubierto(d.dibujo, d.f.m[2])), M.metal));
  else if (d.tipo == 'tarta') G.add(tarta(cy)); else if (d.tipo == 'cera') G.add(vela(b.orden || 0, cy));
  else if (d.tipo == 'gato') { G.add(gato(cy)); }
  if (d.liquido) { const l = new Liquido(d); G.liquido = l; G.add(l.malla); }
  return G;
}
let eti; const etiqueta = () => eti ??= (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#efe5cc'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#9a7a35'; g.lineWidth = 4; g.strokeRect(10, 10, 236, 140); g.fillStyle = '#5b1a22'; g.font = '700 40px Georgia,serif'; g.textAlign = 'center'; g.fillText('El Mago', 128, 72); g.font = 'italic 22px Georgia,serif'; g.fillText('cosecha de la casa', 128, 108); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({ map: t, roughness: .8, side: T.DoubleSide }); })();

function cubierto(q, z) { // silueta plana con grueso, doblada un poco de lado
  const s = new T.Shape(), a = z, mango = () => { s.lineTo(.0032, -a * .1); s.lineTo(.0052, -a * .8); s.quadraticCurveTo(.0056, -a, 0, -a); s.quadraticCurveTo(-.0056, -a, -.0052, -a * .8); s.lineTo(-.0032, -a * .1); };
  if (q == 'tenedor') { s.moveTo(-.0032, a * .3); s.quadraticCurveTo(-.0105, a * .36, -.0105, a * .56); for (let i = 0; i < 4; i++) { const x = -.0105 + i * .0057; s.lineTo(x, a * .97); s.lineTo(x + .0036, a * .97); if (i < 3) { s.lineTo(x + .0036, a * .6); s.lineTo(x + .0057, a * .6); } } s.lineTo(.0105, a * .56); s.quadraticCurveTo(.0105, a * .36, .0032, a * .3); mango(); s.lineTo(-.0032, a * .3); }
  else if (q == 'cuchillo') { s.moveTo(-.0045, a * .1); s.lineTo(-.0045, a * .9); s.quadraticCurveTo(.002, a * 1.02, .0075, a * .7); s.lineTo(.0075, a * .1); mango(); s.lineTo(-.0045, a * .1); }
  else { s.moveTo(-.0032, a * .35); s.bezierCurveTo(-.0135, a * .45, -.0125, a, 0, a); s.bezierCurveTo(.0125, a, .0135, a * .45, .0032, a * .35); mango(); s.lineTo(-.0032, a * .35); }
  const g = new T.ExtrudeGeometry(s, { depth: .0012, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0008, bevelSegments: 2, curveSegments: 10 }); g.rotateX(PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / a; p.setY(i, p.getY(i) + .001 + (t > .3 ? (q == 'cuchillo' ? 0 : -.004 * sin((t - .3) / .7 * PI)) : .002 * sin((t + 1) / 1.3 * PI))); } g.computeVertexNormals(); return g;
}

// ---------- la tarta ----------
export const VELAS = 7, sitioVela = i => i ? [.062 * cos(i * PI / 3 + .3), .062 * sin(i * PI / 3 + .3)] : [0, 0];
const TONOS = ['#e94f64', '#3d8fd1', '#f2b632', '#57ab6b'];
function tarta(cy) {
  const G = new T.Group(), C = guarda('tarta', () => gira(parte([[0, 0], [.1, 0], [.103, .004], [.103, .076], [.096, .083], [0, .083]], .003), 96, (r, y) => r > .1 && (y > .026 && y < .032 || y > .05 && y < .056) ? '#d98a9a' : '#fff3df', cy)); G.add(malla(C, M.crema));
  G.add(malla(guarda('chorreo', () => { // chocolate que cae por el canto, cada gota hasta donde le da
    const n = 120, L = [], col = [], ix = [], ca = a => .012 + .02 * (.5 + .5 * sin(a * 9 + sin(a * 4) * 1.4)) ** 2 + .012 * (.5 + .5 * sin(a * 5 + 1)); const F = a => [[0, .0845], [.088, .0848], [.098, .083], [.1045, .076], [.1055, .076 - ca(a) * .6], [.1052, .076 - ca(a)], [.1025, .0745 - ca(a)]];
    for (let i = 0; i <= n; i++) for (const [r, y] of F(i / n * 2 * PI)) { L.push(r * cos(i / n * 2 * PI), y - cy, r * sin(i / n * 2 * PI)); col.push(.10, .032, .014); } for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; ix.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(L, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .22, clearcoat: .6, side: T.DoubleSide })));
  const copo = guarda('copo', () => { const g = gira(parte([[0, 0], [.0135, 0], [.0145, .005], [.009, .011], [.004, .017], [0, .02]], .002), 30, () => '#fff6ea'); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .16 * sin(a * 6 + p.getY(i) * 260); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; }), guinda = guarda('guinda', () => { const g = new T.SphereGeometry(.0085, 16, 12); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => [.55, .012, .03][i % 3]), 3)); return g; });
  for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, o = malla(copo, M.crema); o.position.set(.084 * cos(a), .084 - cy, .084 * sin(a)); G.add(o); const q = malla(guinda, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .15, clearcoat: 1 })); q.position.set(.084 * cos(a), .105 - cy, .084 * sin(a)); G.add(q); }
  G.velas = []; for (let i = 0; i < VELAS; i++) { const v = vela(i, 0), [x, z] = sitioVela(i); v.position.set(x, .0835 - cy, z); G.add(v); G.velas.push(v); } G.name = 'tarta'; return G;
}
let mLlama; const llama = () => { mLlama ??= new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'attribute float f;varying vec2 u;varying float vF;uniform float t;void main(){u=uv;vec4 p=modelMatrix*vec4(0.,0.,0.,1.);vF=length(vec3(modelMatrix[1]));vec4 m=viewMatrix*p;float a=t*9.+p.x*40.;m.xy+=vec2(position.x+(.0022*sin(a)+.001*sin(a*2.7))*uv.y*uv.y,position.y)*vF;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 u;varying float vF;void main(){vec2 q=vec2((u.x-.5)*2.,u.y);float y=q.y*2.6-.55;float w=.23*sqrt(max(0.,y))*(1.-smoothstep(.35,1.25,y))*1.9+.0001;float a=(1.-smoothstep(w*.35,w,abs(q.x)))*step(.01,w);float h=exp(-dot(vec2(q.x,(u.y-.42)*2.2),vec2(q.x,(u.y-.42)*2.2))*3.2)*.3;vec3 c=mix(vec3(1.,.42,.06),vec3(1.,.93,.6),smoothstep(0.,.6,a))*a*1.5+vec3(1.,.5,.14)*h*(1.-smoothstep(.6,1.,length(u-.5)*2.));gl_FragColor=vec4(c,1.);}' }); const m = new T.Mesh(guarda('llama', () => new T.PlaneGeometry(.075, .075).translate(0, .012, 0)), mLlama); m.renderOrder = 6; return m; };
export const tiempoLlama = t => { if (mLlama) mLlama.uniforms.t.value = t; };
function vela(i, cy) { const G = new T.Group(), c = TONOS[i % 4]; G.add(malla(guarda('vela' + c, () => gira(parte([[0, 0], [.0042, 0], [.0042, .058], [0, .059]], .003), 14, (r, y, a) => (y * 70 + a / (2 * PI) * 2) % 1 < .35 ? '#fff' : c, cy)), M.cera)); const p = malla(guarda('mecha', () => new T.CylinderGeometry(.0006, .0006, .007, 5).translate(0, .062, 0)), new T.MeshBasicMaterial({ color: '#1a1210' }), false); p.position.y = -cy; G.add(p); const l = llama(); l.position.y = .066 - cy; G.add(l); G.llama = l; return G; }

// ---------- superficies a partir de una distancia (para el gato) ----------
function piel(sd, caja, h, pinta) { // redes de superficie: un vértice por celda que cruza, unido a los vecinos
  const [x0, y0, z0, x1, y1, z1] = caja, nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, d = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[I(i, j, k)] = sd(x0 + i * h, y0 + j * h, z0 + k * h);
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], ix = []; for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let n = 0, X = 0, Y = 0, Z = 0; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const c = a | b, u = d[I(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], v = d[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (u < 0 == v < 0) continue; const t = u / (u - v); X += (a & 1) + (b == 1 ? t : 0); Y += (a >> 1 & 1) + (b == 2 ? t : 0); Z += (a >> 2) + (b == 4 ? t : 0); n++; } if (n) { id[I(i, j, k)] = P.length / 3; P.push(x0 + (i + X / n) * h, y0 + (j + Y / n) * h, z0 + (k + Z / n) * h); } }
  const cara = (a, b, c, e, s) => s ? ix.push(a, b, c, a, c, e) : ix.push(a, c, b, a, e, c); for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const u = d[I(i, j, k)] < 0; if (u != d[I(i + 1, j, k)] < 0) cara(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], u); if (u != d[I(i, j + 1, k)] < 0) cara(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], u); if (u != d[I(i, j, k + 1)] < 0) cara(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], u); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const N = new Float32Array(P.length), C = new Float32Array(P.length), e = h * .6, k = new T.Color(); for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], a = sd(x + e, y, z) - sd(x - e, y, z), b = sd(x, y + e, z) - sd(x, y - e, z), c = sd(x, y, z + e) - sd(x, y, z - e), l = hypot(a, b, c) || 1; N.set([a / l, b / l, c / l], i); k.set(pinta(x, y, z, a / l, b / l, c / l)); C.set([k.r, k.g, k.b], i); }
  g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(ix); return g;
}
const elip = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], e = (z - c[2]) / r[2], k = sqrt(a * a + b * b + e * e), q = sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (e / r[2]) ** 2) + 1e-9; return k * (k - 1) / q; };
const pil = (x, y, z, a, b, r, s = r) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = max(0, min(1, ((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz))); return hypot(x - a[0] - ux * t, y - a[1] - uy * t, z - a[2] - uz * t) - r + (r - s) * t; };
const junta = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const NAR = new T.Color('#d98338'), OSC = new T.Color('#9a4a17'), CLA = new T.Color('#f6e3c8'), mz = new T.Color();
const pelaje = (t, claro) => mz.copy(NAR).lerp(OSC, max(0, min(1, t))).lerp(CLA, max(0, min(1, claro)));

const CAB = [.052, .062, .088]; // la cabeza, apoyada delante a la derecha
function gato(cy) {
  const G = new T.Group(), arco = (a0, a1, R, r0, r1, y0, y1, n) => Array.from({ length: n }, (_, i) => { const f = (u) => { const a = a0 + (a1 - a0) * u; return [R(u) * cos(a), y0 + (y1 - y0) * u, R(u) * sin(a)]; }; return [f(i / n), f((i + 1) / n), r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n]; });
  const cola = arco(3.5, 1.35, () => .121, .02, .013, .024, .017, 9), oreja = (l) => [CAB[0] + l * .027, CAB[1] + .03, CAB[2] + .002];
  const sd = (x, y, z) => { let d = elip(x, y, z, [-.018, .052, -.012], [.105, .06, .092]); d = junta(d, elip(x, y, z, [-.068, .058, .012], [.056, .054, .06]), .03); d = junta(d, elip(x, y, z, [.05, .045, -.012], [.066, .05, .07]), .04); // lomo, anca y hombro
    let c = elip(x, y, z, CAB, [.044, .037, .038]); c = junta(c, elip(x, y, z, [CAB[0], CAB[1] - .012, CAB[2] + .031], [.018, .013, .013]), .014); for (const l of [-1, 1]) { const o = oreja(l); c = junta(c, max(pil(x, y, z, o, [o[0] + l * .006, o[1] + .023, o[2] - .003], .0145, .003), -(z - o[2] + .011)), .007); } d = junta(d, c, .012);
    d = junta(d, pil(x, y, z, [.085, .02, .035], [.075, .014, .117], .017, .0145), .012); let q = 9; for (const [a, b, r, s] of cola) q = min(q, pil(x, y, z, a, b, r, s)); return max(junta(d, q, .008), -y + .001); };
  const g = guarda('gato', () => piel(sd, [-.15, -.004, -.12, .15, .13, .16], .0042, (x, y, z, nx, ny, nz) => { const c = hypot(x - CAB[0], (y - CAB[1]) * 1.1, z - CAB[2]) < .052, a = Math.atan2(z + .01, x + .015), R = hypot(x, z); let t, w; if (c) { const u = abs(x - CAB[0]); t = z < CAB[2] + .03 && y > CAB[1] + .012 ? .5 + .9 * sin(u * 420) : u > .026 ? .5 + .8 * sin(y * 400) : .1; w = exp(-(((x - CAB[0]) / .02) ** 2 + ((y - CAB[1] + .016) / .013) ** 2)) * (z > CAB[2] + .015 ? 1.3 : 0); } else if (R > .105 && y < .045 && z > -.06 && x < .06) { t = .5 + 1.2 * sin(a * 24); w = a < 1.65 && a > 0 ? 1 : 0; } else { t = .45 + 1.1 * sin(a * 13 + 1.6 * sin(y * 40)) * (.4 + 8 * y); w = .9 * exp(-((y / .016) ** 2)); if (x > .05 && z > .09) w = 1; } return pelaje(t, w); }));
  const m = malla(g, M.pelo); G.add(m);
  const linea = (P, r, c) => { const o = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => V(...p))), 12, r, 5), new T.MeshStandardMaterial({ color: c, roughness: .6 })); G.add(o); return o; }, [cx, y, z] = CAB;
  G.parpados = [-1, 1].map(l => linea([-1, -.5, 0, .5, 1].map(t => [cx + l * .0185 + t * .009, y + .003 - .0045 * (1 - t * t), z + .0385 - abs(l * .0185 + t * .009) * .32]), .0011, '#3a1808'));
  G.ojo = new T.Group(); { const b = new T.Mesh(new T.SphereGeometry(.0095, 20, 14).scale(1, .82, .5), new T.MeshPhysicalMaterial({ color: '#a9c93e', roughness: .1, clearcoat: 1, emissive: '#5c7a10', emissiveIntensity: .5 })), p = new T.Mesh(new T.SphereGeometry(.004, 12, 10).scale(.55, 1.5, .6), new T.MeshBasicMaterial({ color: '#0a0806' })); p.position.z = .0035; G.ojo.add(b, p); G.ojo.position.set(cx - .0185, y + .003, z + .0315); G.ojo.rotation.y = -.35; G.ojo.scale.y = .01; G.ojo.visible = false; G.add(G.ojo); }
  const n = new T.Mesh(new T.SphereGeometry(.0042, 10, 8).scale(1.2, .8, .8), new T.MeshStandardMaterial({ color: '#c96a62', roughness: .4 })); n.position.set(cx, y - .005, z + .0435); G.add(n); for (const l of [-1, 1]) for (const t of [0, 1, 2]) linea([[cx + l * .013, y - .011 + t * .001, z + .042], [cx + l * .035, y - .012 + t * .005, z + .042], [cx + l * .056, y - .018 + t * .008, z + .034]], .0003, '#fff');
  for (const h of G.children) h.position.y -= cy; G.name = 'gato'; G.pelaje = m; return G;
}
export function gatoSalta() { // el mismo gato, ya despierto y en el aire
  const O = [.155, .05, 0], sd = (x, y, z) => { let d = elip(x, y, z, [0, 0, 0], [.12, .042, .04]); d = junta(d, elip(x, y, z, [-.085, .004, 0], [.052, .05, .046]), .03); d = junta(d, pil(x, y, z, [.08, .01, 0], [.135, .036, 0], .032, .025), .03); d = junta(d, elip(x, y, z, O, [.037, .035, .041]), .016); d = junta(d, elip(x, y, z, [O[0] + .032, O[1] - .011, 0], [.014, .012, .017]), .012);
    const az = abs(z); d = junta(d, pil(x, y, az, [.15, .078, .026], [.143, .104, .033], .014, .003), .008); d = junta(d, pil(x, y, az, [.08, -.012, .024], [.15, -.066, .026], .019, .011), .015); d = junta(d, pil(x, y, az, [.15, -.066, .026], [.178, -.066, .026], .0115, .011), .008); d = junta(d, pil(x, y, az, [-.1, -.006, .026], [-.15, -.064, .03], .028, .013), .02); d = junta(d, pil(x, y, az, [-.15, -.064, .03], [-.197, -.085, .03], .0125, .0115), .008);
    d = junta(d, pil(x, y, z, [-.13, .02, 0], [-.2, .085, 0], .014, .013), .015); return junta(d, pil(x, y, z, [-.2, .085, 0], [-.21, .17, 0], .013, .009), .015); };
  const G = new T.Group(); G.add(malla(guarda('salta', () => piel(sd, [-.24, -.11, -.07, .21, .19, .07], .0055, (x, y, z) => pelaje(.45 + 1.1 * sin(x * 110 + 2 * sin(y * 40)), y < -.055 || x > .175 && y < .045 || y > .15 ? 1 : 1.2 * exp(-(((y + .04) / .012) ** 2))))), M.pelo)); for (const l of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(.0088, 14, 10), new T.MeshPhysicalMaterial({ color: '#b5d346', roughness: .1, emissive: '#5c7a10', emissiveIntensity: .6 })), p = new T.Mesh(new T.SphereGeometry(.0052, 10, 8), new T.MeshBasicMaterial({ color: '#0a0806' })); o.position.set(O[0] + .026, O[1] + .006, l * .0185); p.position.set(O[0] + .0315, O[1] + .006, l * .0195); G.add(o, p); } return G;
}

// ---------- líquidos ----------
// La superficie se queda llana: es un muelle flojo que sigue a la gravedad que nota el vaso. Lo que pasa del borde, se derrama
const NA = 22, NY = 6;
class Liquido {
  constructor(d) { const L = d.liquido; this.L = L; this.cy = d.f.cy; this.nivel = L.y; this.borde = d.perfil.reduce((m, p) => max(m, p[1]), 0) - .002; this.s = [0, 0]; this.v = [0, 0]; const n = (NA + 1) * (NY + 1) + NA + 2, g = this.g = new T.BufferGeometry(), ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage));
    for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i; ix.push(a, a + NA + 1, a + 1, a + 1, a + NA + 1, a + NA + 2); } const c = (NA + 1) * (NY + 1), b = c + 1; for (let i = 0; i < NA; i++) ix.push(c, b + i + 1, b + i); g.setIndex(ix); this.malla = new T.Mesh(g, LIQ[L.color].m); this.malla.castShadow = LIQ[L.color].opacity > .6; this.malla.renderOrder = 2; this.malla.frustumCulled = false; this.malla.receiveShadow = true; this.pinta(); }
  // M: giro del cuerpo; a: aceleración. Devuelve por dónde se sale, si se sale: [ángulo, cuánto]
  mueve(M, a, dt) {
    if (this.nivel <= this.L.y0 + .001) { this.malla.visible = false; return null; } const gx = -a[0], gy = -9.8 - a[1], gz = -a[2], x = M[0] * gx + M[3] * gy + M[6] * gz, y = M[1] * gx + M[4] * gy + M[7] * gz, z = M[2] * gx + M[5] * gy + M[8] * gz, tope = q => max(-2.5, min(2.5, q)), Y = min(y, -1.2), t = [tope(-x / Y), tope(-z / Y)]; if (y > -1) { t[0] = tope(t[0] * 3); t[1] = tope(t[1] * 3); }
    const n = max(1, Math.ceil(dt / .004)), h = dt / n; for (let k = 0; k < n; k++) for (let i = 0; i < 2; i++) { this.v[i] += ((t[i] - this.s[i]) * 420 - this.v[i] * 4.5) * h; this.s[i] += this.v[i] * h; }
    const R = this.L.r(this.borde), p = hypot(...this.s), alto = this.nivel + p * R - this.borde; let sale = null; if (alto > 0 || y > 0) { const q = y > 0 ? 1 : min(1, alto / .02), pierde = (y > 0 ? .5 : .28) * q * dt; this.nivel = max(this.L.y0, this.nivel - pierde); sale = [Math.atan2(this.s[1], this.s[0]), pierde * 1e3]; } this.pinta(); return sale;
  }
  pinta() {
    const P = this.g.attributes.position.array, { y0, r } = this.L, [sx, sz] = this.s; let q = 0; const alto = (a) => { const R = r(this.nivel); return max(y0 + .0005, min(this.borde, this.nivel + (sx * cos(a) + sz * sin(a)) * R)); };
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) { const a = i / NA * 2 * PI, y = y0 + (alto(a) - y0) * j / NY, R = r(y); P[q++] = R * cos(a); P[q++] = y - this.cy; P[q++] = R * sin(a); }
    P[q++] = 0; P[q++] = max(y0, min(this.borde, this.nivel)) - this.cy; P[q++] = 0; for (let i = 0; i <= NA; i++) { const a = i / NA * 2 * PI, y = alto(a), R = r(y); P[q++] = R * cos(a); P[q++] = y - this.cy; P[q++] = R * sin(a); } this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
}

// ---------- trozos ----------
export function trozo(t, d) {
  const n = max(3, Math.ceil((t.b - t.a) / .22)), O = t.c, D = O.map((p, i) => { const a = O[max(0, i - 1)], b = O[min(O.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [max(0, p[0] - (b[1] - a[1]) / l * t.g), p[1] + (b[0] - a[0]) / l * t.g]; }), C = [...O, ...D.reverse(), O[0]], m = C.length, P = [], K = [], ix = [], k = new T.Color(), col = d.tipo == 'loza' ? color(d.id, d) : null;
  for (let i = 0; i <= n; i++) { const a = t.a + (t.b - t.a) * i / n; for (const [r, y] of C) { P.push(r * cos(a) - t.o[0], y - d.f.cy - t.o[1], r * sin(a) - t.o[2]); if (col) { k.set(col(r, y)); K.push(k.r, k.g, k.b); } } } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  for (const i of [0, n]) for (let j = 0; j < O.length - 1; j++) { const a = i * m + j, b = i * m + m - 2 - j; ix.push(a, a + 1, b, a + 1, b - 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (col) g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = malla(g, col ? M.loza : d.tipo == 'botella' ? M.casco : M.anico, d.tipo != 'vidrio'); if (d.tipo == 'vidrio') o.renderOrder = 3; return o;
}
