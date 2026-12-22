// Todo lo que se mueve. Cada figura es una persona, un coche o un gato de la simulación.
import * as THREE from '../lib/three.module.min.js';
import { M, Geo } from './geo.js';
import { ALTO } from '../sim/ciudad.js';
import { COL } from './terreno.js';

const PI = Math.PI, pk = c => Math.round(Math.max(0, Math.min(1, c[0])) * 255) * 65536 + Math.round(Math.max(0, Math.min(1, c[1])) * 255) * 256 + Math.round(Math.max(0, Math.min(1, c[2])) * 255);
const mezcla = (a, b, k) => a + (b - a) * k, ang = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };

// ── Figura de madera torneada ───────────────────────────────
function geoPersona() {
  const g = new Geo(), parte = []; const P = (q, t, f) => { const a = g.nv; f(); for (let i = a; i < g.nv; i++) parte.push(q, t); };
  const B = [1, 1, 1]; g.pinta(B, M.LISO);
  for (const s of [1, -1]) { const x = -s * .046; P(s > 0 ? 1 : 2, 1, () => { g.cil(x, .035, 0, .036, .042, .13, 6, false); g.cil(x, .15, 0, .042, .05, .16, 6, false); }); P(s > 0 ? 1 : 2, 5, () => { g.pinta([.24, .19, .16], M.LISO); g.cajaC(x, .02, .016, .062, .045, .115, 'b'); g.pinta(B, M.LISO); }); }
  P(0, 0, () => g.torno(0, .285, 0, [[0, 0], [.092, .01], [.098, .06], [.1, .15], [.085, .21], [.045, .238], [0, .245]], 9));
  P(5, 2, () => { g.cil(0, .505, 0, .032, .032, .05, 6, false); g.esfera(0, .615, 0, .087, 10, 1.05); g.esfera(0, .605, .088, .016, 5); });
  P(12, 5, () => { g.pinta([.13, .1, .1], M.LISO); for (const s of [-1, 1]) g.esfera(s * .032, .628, .08, .0105, 5); g.pinta(B, M.LISO); });
  P(6, 3, () => { const p = []; for (let j = 0; j <= 5; j++) { const a = -.12 + j / 5 * (PI / 2 + .12); p.push([Math.cos(a) * .096, Math.sin(a) * .1]); } g.torno(0, .622, -.013, p, 10); });
  P(7, 3, () => { g.torno(0, .47, -.055, [[.03, 0], [.07, .05], [.076, .14], [.05, .2]], 8); });
  P(8, 0, () => g.cil(0, .15, 0, .128, .088, .17, 10, false));
  P(9, 4, () => { const p = []; for (let j = 0; j <= 4; j++) { const a = j / 4 * PI / 2; p.push([Math.cos(a) * .101, Math.sin(a) * .105]); } g.torno(0, .64, -.01, p, 10); g.esfera(0, .75, -.01, .025, 5); });
  for (const s of [-1, 1]) { P(s < 0 ? 3 : 4, 0, () => g.cil(-s * -.115, .32, 0, .025, .034, .19, 6, false)); P(s < 0 ? 3 : 4, 2, () => g.esfera(-s * -.115, .305, 0, .029, 6)); }
  P(10, 4, () => g.cajaC(0, .42, -.13, .15, .18, .09)); P(11, 5, () => { g.pinta([.86, .76, .58], M.LISO); g.cajaC(-.125, .2, 0, .06, .13, .12, 't'); g.pinta(B, M.LISO); });
  P(13, 5, () => { g.pinta([.93, .91, .86], M.LISO); g.cajaC(0, .36, .098, .13, .2, .012); g.pinta(B, M.LISO); });
  const G = g.geometria(); G.setAttribute('parte', new THREE.BufferAttribute(new Float32Array(parte), 2)); return G;
}
const inst = (geo, mat, n, sombra = true) => { const I = new THREE.InstancedMesh(geo, mat, n); I.customDepthMaterial = mat.prof; I.castShadow = sombra; I.receiveShadow = true; I.frustumCulled = false; const c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4); c.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iCol', c); I.iCol = c.array; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.count = 0; return I; };
// pone una matriz (posición, giro Y, escala, cabeceo) sin crear objetos
function pon(I, n, x, y, z, a, sx = 1, sy = sx, sz = sx, cab = 0, al = 0) { const c = Math.cos(a), s = Math.sin(a), cc = Math.cos(cab), sc = Math.sin(cab), ca = Math.cos(al), sa = Math.sin(al), e = I.instanceMatrix.array, o = n * 16; // R = Ry(a)·Rx(cab)·Rz(al)
  const r00 = c * ca + s * sc * sa, r01 = -c * sa + s * sc * ca, r02 = s * cc, r10 = cc * sa, r11 = cc * ca, r12 = -sc, r20 = -s * ca + c * sc * sa, r21 = s * sa + c * sc * ca, r22 = c * cc;
  e[o] = r00 * sx; e[o + 1] = r10 * sx; e[o + 2] = r20 * sx; e[o + 3] = 0; e[o + 4] = r01 * sy; e[o + 5] = r11 * sy; e[o + 6] = r21 * sy; e[o + 7] = 0; e[o + 8] = r02 * sz; e[o + 9] = r12 * sz; e[o + 10] = r22 * sz; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1; }
const tinta = (I, n, c, a = 0) => { const o = n * 4; I.iCol[o] = c[0]; I.iCol[o + 1] = c[1]; I.iCol[o + 2] = c[2]; I.iCol[o + 3] = a; };
const lin = c => [c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2];
const cierra = (I, n) => { I.count = n; I.visible = n > 0; I.instanceMatrix.needsUpdate = true; I.geometry.attributes.iCol.needsUpdate = true; };

// ── Vehículos ───────────────────────────────────────────────
const T3 = (g, f) => { g.techo = 3; f(); g.techo = 0; };
function rueda(g, x, y, z, r, w) { g.pinta([.16, .16, .17], M.LISO); const n = 10, b = []; for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = (i + 1) / n * 2 * PI, P = (t, q) => [x + q * w / 2, y + Math.cos(t) * r, z + Math.sin(t) * r]; if (s > 0) { g.quad(P(a, -1), P(a, 1), P(c, 1), P(c, -1)); g.tri([x + w / 2, y, z], P(c, 1), P(a, 1)); } else g.tri([x - w / 2, y, z], P(a, -1), P(c, -1)); } } g.pinta([.7, .68, .64], M.LISO); for (const s of [-1, 1]) g.cajaC(x + s * w / 2, y, z, .012, r * .8, r * .8); }
function geoCoche(furgo) {
  const g = new Geo(), L = 1, w = .27, B = [1, 1, 1];  // longitud unidad, se escala en z
  const perfil = furgo ? [[-.5, .1], [-.5, .74], [-.44, .8], [.24, .8], [.36, .46], [.49, .4], [.5, .1]] : [[-.5, .12], [-.49, .37], [-.42, .41], [-.33, .42], [-.2, .62], [.1, .63], [.25, .42], [.45, .37], [.5, .28], [.49, .12]];
  T3(g, () => { g.pinta(B, M.LISO); const m = perfil.length, k = y => y > .43 ? w * (furgo ? .97 : .84) : w; for (let i = 0; i < m; i++) { const a = perfil[i], b = perfil[(i + 1) % m]; g.quad([-k(a[1]), a[1], a[0]], [k(a[1]), a[1], a[0]], [k(b[1]), b[1], b[0]], [-k(b[1]), b[1], b[0]]); } for (const s of [-1, 1]) for (let i = 1; i < m - 1; i++) { const A = perfil[0], b = perfil[i], c = perfil[i + 1], q = p => [s * k(p[1]), p[1], p[0]]; s < 0 ? g.tri(q(A), q(b), q(c)) : g.tri(q(A), q(c), q(b)); } });
  g.pinta([.17, .21, .25], M.VIDRIO); const w2 = w * (furgo ? .985 : .87) + .004;
  if (furgo) { for (const s of [-1, 1]) { const a = [[.06, .5], [.31, .5], [.22, .72], [.06, .72]].map(p => [s * w2, p[1], p[0]]); s > 0 ? g.quad(a[1], a[0], a[3], a[2]) : g.quad(...a); } g.quad([-w * .85, .505, .352], [w * .85, .505, .352], [w * .85, .75, .264], [-w * .85, .75, .264]); }
  else { for (const s of [-1, 1]) for (const p of [[[-.29, .44], [-.06, .44], [-.06, .595], [-.19, .595]], [[-.03, .44], [.2, .44], [.09, .6], [-.03, .6]]]) { const a = p.map(q => [s * w2, q[1], q[0]]); s > 0 ? g.quad(a[1], a[0], a[3], a[2]) : g.quad(...a); } g.quad([-w * .76, .445, .242], [w * .76, .445, .242], [w * .72, .61, .12], [-w * .72, .61, .12]); g.quad([w * .74, .445, -.322], [-w * .74, .445, -.322], [-w * .7, .6, -.217], [w * .7, .6, -.217]); }
  for (const z of [-.3, .31]) for (const s of [-1, 1]) rueda(g, s * w * .9, .115, z, .115, .07);
  g.pinta([.98, .93, .78], M.LUZ); for (const s of [-1, 1]) g.cajaC(s * w * .68, .27, .497, .1, .07, .012); 
  g.pinta([.75, .12, .08], M.LUZ); for (const s of [-1, 1]) g.cajaC(s * w * .72, .3, -.5, .08, .07, .012); g.pinta([.3, .3, .31], M.LISO); g.cajaC(0, .15, .5, w * 1.9, .06, .02); g.cajaC(0, .15, -.5, w * 1.9, .06, .02);
  return g.geometria();
}
function geoBici() { const g = new Geo(); for (const z of [-.27, .27]) { g.pinta([.17, .17, .18], M.LISO); const n = 14, R = .135, r = .011; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, P = (t, q, x) => [x, .14 + Math.cos(t) * q, z + Math.sin(t) * q]; for (const x of [-r, r]) x > 0 ? g.quad(P(a, R - .02, x), P(b, R - .02, x), P(b, R, x), P(a, R, x)) : g.quad(P(b, R - .02, x), P(a, R - .02, x), P(a, R, x), P(b, R, x)); g.quad(P(a, R, -r), P(a, R, r), P(b, R, r), P(b, R, -r)); } g.pinta([.7, .69, .66], M.LISO); g.cajaC(0, .14, z, .006, .25, .008); g.cajaC(0, .14, z, .006, .008, .25); }
  T3(g, () => { g.pinta([1, 1, 1], M.LISO); const t = (a, b) => { const n = 4; for (let i = 0; i < n; i++) { const k = (i + .5) / n; g.cajaC(0, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, .02, Math.abs(b[0] - a[0]) / n + .018, Math.abs(b[1] - a[1]) / n + .018); } }; t([.14, -.27], [.15, 0]); t([.15, 0], [.33, -.09]); t([.33, -.09], [.33, .19]); t([.15, 0], [.33, .19]); t([.14, .27], [.4, .19]); t([.14, -.27], [.33, -.09]); }); g.pinta([.2, .16, .14], M.LISO); g.cajaC(0, .375, -.1, .06, .025, .13); g.cajaC(0, .41, .18, .26, .018, .02); return g.geometria(); }
function geoTranvia(tipo) {   // tipo 0 cabeza, 1 centro
  const g = new Geo(), L = 1.72, w = .4, z0 = -L / 2, z1 = L / 2, g0 = [.52, .19, .16], crema = [.93, .87, .73];
  g.pinta([.2, .2, .21], M.LISO); g.cajaC(0, .1, 0, w * 1.6, .1, L * .7); for (const z of [-.42, .42]) for (const s of [-1, 1]) rueda(g, s * .27, .1, z, .1, .05);
  g.pinta([.44, .33, .25], M.MADERA); g.cajaC(0, .17, 0, w * 2, .03, L);
  const A = [.18, .5]; g.pinta(g0, M.LISO); for (const s of [-1, 1]) g.cajaC(s * w, (A[0] + A[1]) / 2 - .02, 0, .035, A[1] - A[0] + .06, L); g.pinta([.85, .68, .36], M.LISO); for (const s of [-1, 1]) g.cajaC(s * (w + .02), .5, 0, .008, .022, L);
  g.pinta(crema, M.LISO); for (const s of [-1, 1]) { for (let i = 0; i <= 5; i++) g.cajaC(s * w, .72, z0 + .03 + i * (L - .06) / 5, .032, .42, .05); g.cajaC(s * w, .93, 0, .036, .07, L); }
  const frente = (z, d) => { g.pinta(g0, M.LISO); g.cajaC(0, .34, z, w * 2, .36, .04); g.pinta(crema, M.LISO); for (const x of [-w + .025, w - .025]) g.cajaC(x, .72, z, .05, .42, .04); g.cajaC(0, .93, z, w * 2, .08, .045); g.pinta([.2, .25, .28], M.VIDRIO); g.sala = -1; const q = z + d * .012; d > 0 ? g.quad([-w + .05, .53, q], [w - .05, .53, q], [w - .05, .89, q], [-w + .05, .89, q]) : 0; g.pinta([.98, .9, .7], M.LUZ); g.cajaC(0, .42, z + d * .03, .12, .12, .02); g.pinta([.96, .78, .4], M.LUZ); g.cajaC(0, .985, z + d * .02, .36, .07, .03); };
  if (tipo === 0) { frente(z1, 1); } else for (const z of [z0, z1]) { g.pinta([.28, .27, .28], M.LISO); g.cajaC(0, .55, z, w * 1.7, .72, .05); }
  if (tipo === 0) { g.pinta([.28, .27, .28], M.LISO); g.cajaC(0, .9, z0, w * 1.8, .12, .06); g.cajaC(0, .3, z0, w * 1.8, .3, .06); }
  g.pinta([.83, .79, .7], M.LISO); g.tejado(-w, z0, w, z1, .97, .07, 'cuatro', .03); g.pinta([.74, .7, .62], M.LISO); g.cajaC(0, 1.05, 0, .42, .09, L * .7);
  g.pinta([1, .86, .6], M.LUZ); g.cajaC(0, .955, 0, .5, .012, L * .8); // lámpara interior
  if (tipo === 1) { g.pinta(COL.hierro, M.LISO); g.cajaC(0, 1.13, 0, .3, .03, .3); for (const s of [-1, 1]) { g.quad([s * .1 - .012, 1.12, -.18], [s * .1 + .012, 1.12, -.18], [s * .1 + .012, 1.34, .1], [s * .1 - .012, 1.34, .1]); g.quad([s * .1 + .012, 1.12, -.18], [s * .1 - .012, 1.12, -.18], [s * .1 - .012, 1.34, .1], [s * .1 + .012, 1.34, .1]); } g.cajaC(0, 1.35, .1, .56, .02, .04); }
  g.pinta([.56, .39, .27], M.MADERA); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { g.cajaC(s * .25, .3, z0 + .3 + i * .38, .2, .03, .17); g.cajaC(s * .25, .4, z0 + .21 + i * .38, .2, .18, .02); }
  return g.geometria();
}
function geoBicho(perro) { const g = new Geo(); T3(g, () => { g.pinta([1, 1, 1], M.LISO); const k = perro ? 1 : .8; g.torno(0, 0, 0, [[0, -.13], [.045, -.115], [.05, 0], [.047, .09], [0, .12]].map(p => [p[0] * k, p[1]]), 7); }); const a = new Float32Array(g.p), n = new Float32Array(g.n); for (let i = 0; i < a.length; i += 3) { const y = a[i + 1]; g.p[i + 1] = a[i + 2] * 1.0 + .13; g.p[i + 2] = y; const ny = n[i + 1]; g.n[i + 1] = n[i + 2]; g.n[i + 2] = ny; } for (let i = 0; i < g.x.length; i += 3) { const t = g.x[i + 1]; g.x[i + 1] = g.x[i + 2]; g.x[i + 2] = t; }
  T3(g, () => { g.pinta([1, 1, 1], M.LISO); for (const x of [-.026, .026]) for (const z of [-.085, .075]) g.cajaC(x, .05, z, .02, .1, .022); g.esfera(0, .19, .13, .046, 7); if (perro) { g.cajaC(0, .178, .178, .034, .032, .05); g.pinta([.7, .7, .7], M.LISO); for (const s of [-1, 1]) g.cajaC(s * .042, .19, .12, .012, .055, .035); g.pinta([1, 1, 1], M.LISO); g.cajaC(0, .18, -.15, .016, .08, .02); } else { for (const s of [-1, 1]) g.cil(s * .025, .222, .125, .016, .001, .035, 4, false); for (let i = 0; i < 4; i++) g.cajaC(0, .15 + i * .032, -.13 - Math.sin(i * .8) * .025, .016, .04, .018); } }); g.pinta([.1, .09, .09], M.LISO); if (perro) g.cajaC(0, .188, .206, .014, .012, .008); for (const s of [-1, 1]) g.cajaC(s * .018, .203, .171, .009, .009, .008); return g.geometria(); }
function geoGatoDorm() { const g = new Geo(); T3(g, () => { g.pinta([1, 1, 1], M.LISO); g.torno(0, 0, 0, [[.0, 0], [.09, .008], [.1, .035], [.075, .075], [0, .09]], 9); g.esfera(.045, .068, .058, .04, 6); for (const s of [-1, 1]) g.cil(.045 + s * .02, .095, .058, .013, .001, .028, 4, false); g.pinta([.8, .8, .8], M.LISO); for (let i = 0; i < 6; i++) { const a = -.5 - i * .33; g.cajaC(Math.cos(a) * .098, .022, Math.sin(a) * .098, .035, .03, .035); } }); return g.geometria(); }

export class Vivos {
  constructor(B, H, V, mats, grupo) {
    this.B = B; this.H = H; this.V = V; this.G = grupo; const n = B.gente.length + 2, O = mats.OBJETO, add = I => { grupo.add(I); return I; };
    // gente
    const gp = geoPersona(), ig = new THREE.InstancedBufferGeometry(); for (const k in gp.attributes) ig.setAttribute(k, gp.attributes[k]); ig.setIndex(gp.index);
    this.a = {}; for (const [k, t] of [['iPos', 4], ['iA', 4], ['iB', 4], ['iC', 4], ['iTonos', 4], ['iLuz', 3]]) { const at = new THREE.InstancedBufferAttribute(new Float32Array(n * t), t); at.setUsage(THREE.DynamicDrawUsage); ig.setAttribute(k, at); this.a[k] = at; }
    this.malla = new THREE.Mesh(ig, mats.GENTE); this.malla.customDepthMaterial = mats.GENTE.prof; this.malla.castShadow = this.malla.receiveShadow = true; this.malla.frustumCulled = false; grupo.add(this.malla);
    this.e = B.gente.map(p => ({ x: p.x, z: p.z, px: p.x, pz: p.z, r: p.rot, y: H.suelo(p.x, p.z), yo: 0, fase: p.id * 1.7, amp: 0, sen: 0, tum: p.pose === 'tumbado' ? 1 : 0, inc: 0, cab: 0, aL: 0, aR: 0, sL: .1, sR: .1, ve: 0, vis: false, sx: 0, sy: 0, sz: 0, tonos: [p.alto, p.bajo, p.piel, p.pelo].map(pk) }));
    // vehículos
    this.coches = add(inst(geoCoche(false), O, 90)); this.furgos = add(inst(geoCoche(true), O, 20)); this.bicis = add(inst(geoBici(), O, 60)); this.cab = add(inst(geoTranvia(0), O, 8)); this.cen = add(inst(geoTranvia(1), O, 4));
    this.sv = B.T.veh.map(v => ({ x: v.x, z: v.z, r: v.rot, px: v.x, pz: v.z, pr: v.rot, seg: v.tipo === 'tranvia' ? [0, 0, 0].map(() => ({ x: 0, z: 0, a: 0, px: 0, pz: 0, pa: 0 })) : null }));
    // animales
    this.perros = add(inst(geoBicho(true), O, 60)); this.gatosA = add(inst(geoBicho(false), O, 16)); this.gatosD = add(inst(geoGatoDorm(), O, 16)); this.sg = B.gatos.map(g => ({ px: g.x, pz: g.z, f: 0, a: 0 })); this.sp = B.gente.map(() => null);
    // paraguas
    { const g = new Geo(); T3(g, () => { g.pinta([1, 1, 1], M.LISO); const m = 10, R = .31; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI, b = (i + 1) / m * 2 * PI, c = (a + b) / 2; const k = i % 2 ? .93 : 1; g.pinta([k, k, k], M.LISO); const A = [Math.cos(a) * R, .0, Math.sin(a) * R], C = [Math.cos(b) * R, .0, Math.sin(b) * R], A1 = [Math.cos(a) * R * .55, .1, Math.sin(a) * R * .55], C1 = [Math.cos(b) * R * .55, .1, Math.sin(b) * R * .55]; g.quad(C, A, A1, C1); g.tri(C1, A1, [0, .135, 0]); g.quad(A, C, C1, A1); } }); g.pinta([.3, .22, .17], M.LISO); g.cil(0, -.42, 0, .008, .008, .6, 5, false); this.parag = add(inst(g.geometria(), O, n)); }
    // parasoles y toldos
    { const g = new Geo(); g.pinta([.62, .46, .32], M.MADERA); g.cil(0, 0, 0, .02, .016, 1.35, 5, false); T3(g, () => { const m = 8, R = .62; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI + PI / 8, b = a + PI / 4; g.pinta([1, 1, 1], M.LISO); const A = [Math.cos(a) * R, 1.12, Math.sin(a) * R], C = [Math.cos(b) * R, 1.12, Math.sin(b) * R], A2 = [A[0], 1.05, A[2]], C2 = [C[0], 1.05, C[2]]; g.tri(C, A, [0, 1.36, 0]); g.pinta([.86, .86, .86], M.LISO); g.quad(C2, A2, A, C); g.quad(A2, C2, C, A); } }); this.paras = add(inst(g.geometria(), O, V.parasoles.length || 1)); this.ep = V.parasoles.map(() => 0); }
    { const g = new Geo(), m = 9; T3(g, () => { for (let i = 0; i < m; i++) { const x0 = -.5 + i / m, x1 = -.5 + (i + 1) / m; g.techo = i % 2 ? 0 : 3; g.pinta(i % 2 ? [.93, .89, .79] : [1, 1, 1], M.LISO); g.quad([x0, -.3, 1], [x1, -.3, 1], [x1, 0, 0], [x0, 0, 0]); g.quad([x0, -.42, 1], [x1, -.42, 1], [x1, -.3, 1], [x0, -.3, 1]); g.quad([x1, -.3, .995], [x0, -.3, .995], [x0, 0, -.005], [x1, 0, -.005]); g.quad([x1, -.42, .995], [x0, -.42, .995], [x0, -.3, .995], [x1, -.3, .995]); } }); this.toldos = add(inst(g.geometria(), O, V.toldos.length || 1)); this.et = V.toldos.map(() => 0); }
    // ropa tendida
    { const g = new Geo(); g.pinta([.85, .83, .78], M.LISO); g.cajaC(0, .0, 0, 1.0, .008, .008); T3(g, () => { const l = [[-.4, .16, .24, [1, 1, 1]], [-.2, .13, .17, [.9, .55, .5]], [0, .2, .3, [.98, .96, .9]], [.21, .13, .2, [.55, .65, .8]], [.39, .15, .25, [.95, .8, .5]]]; for (const [x, w, h, c] of l) { g.pinta(c, 9); const y0 = -h, z = 0; for (let k = 0; k < 2; k++) { const a = -h * k / 2, b = -h * (k + 1) / 2, d = .0; g.quad([x - w / 2, b, d], [x + w / 2, b, d], [x + w / 2, a, d], [x - w / 2, a, d]); g.quad([x + w / 2, b, d - .004], [x - w / 2, b, d - .004], [x - w / 2, a, d - .004], [x + w / 2, a, d - .004]); } } }); this.ropa = add(inst(g.geometria(), O, V.tendederos.length || 1)); }
    // muñecos de nieve
    { const g = new Geo(); g.pinta([.95, .96, .99], M.LISO); g.esfera(0, .2, 0, .24, 10, .92); g.esfera(0, .5, 0, .17, 10); g.esfera(0, .73, 0, .115, 9); g.pinta([.85, .42, .15], M.LISO); g.cajaC(0, .73, .14, .022, .022, .09); g.pinta([.12, .1, .1], M.LISO); for (const s of [-1, 1]) g.cajaC(s * .04, .76, .106, .018, .018, .012); for (const y of [.44, .53]) g.cajaC(0, y, .165, .02, .02, .014); g.pinta([.35, .24, .16], M.LISO); for (const s of [-1, 1]) g.cajaC(s * .26, .58, 0, .22, .015, .015); g.pinta([.62, .2, .18], M.LISO); g.cil(0, .61, 0, .125, .115, .05, 9, false); g.pinta([.2, .2, .23], M.LISO); g.cil(0, .82, 0, .13, .13, .015, 9); g.cil(0, .83, 0, .08, .085, .12, 9); this.munes = add(inst(g.geometria(), O, 16)); }
    // luces de los semáforos
    { const g = new Geo(); g.pinta([1, 1, 1], M.LUZ); g.cajaC(0, 0, 0, .062, .062, .012); this.sem = add(inst(g.geometria(), O, V.semaforos.length * 3 || 1, false)); }
    // instrumentos, escobas, bandejas y libros
    { const g = new Geo(); T3(g, () => { g.pinta([1, 1, 1], M.MADERA); g.cajaC(0, 0, 0, .12, .17, .045); g.cajaC(0, .16, 0, .03, .2, .02); }); this.instr = add(inst(g.geometria(), O, 8)); }
    { const g = new Geo(); g.pinta([.7, .55, .36], M.MADERA); g.cil(0, 0, 0, .01, .01, .62, 5, false); g.pinta([.78, .64, .36], M.MADERA); g.cajaC(0, .02, 0, .17, .1, .05); this.escobas = add(inst(g.geometria(), O, 10)); }
    { const g = new Geo(); g.pinta([.93, .9, .83], M.LISO); g.quad([-.055, 0, .04], [0, -.012, .04], [0, -.012, -.04], [-.055, 0, -.04]); g.quad([0, -.012, .04], [.055, 0, .04], [.055, 0, -.04], [0, -.012, -.04]); g.quad([0, -.02, .04], [-.055, -.008, .04], [-.055, -.008, -.04], [0, -.02, -.04]); g.quad([.055, -.008, .04], [0, -.02, .04], [0, -.02, -.04], [.055, -.008, -.04]); this.libros = add(inst(g.geometria(), O, 40)); }
    { const g = new Geo(); g.pinta([1, 1, 1], M.LISO); T3(g, () => g.esfera(0, 0, 0, .055, 8)); this.pelotas = add(inst(g.geometria(), O, 12)); }
    { // manecillas del reloj del Ayuntamiento, que da la hora de verdad
      const g = new Geo(); g.pinta([.16, .14, .13], M.LISO); g.quad([-.014, -.03, 0], [.014, -.03, 0], [.008, 1, 0], [-.008, 1, 0]); this.manec = add(inst(g.geometria(), O, 8, false)); }
    this.haces = []; this.antes();
  }
  // Guarda la posición antes de dar un paso, para interpolar entre pasos
  antes() {
    const B = this.B; for (let i = 0; i < B.gente.length; i++) { const p = B.gente[i], e = this.e[i]; e.px = p.x; e.pz = p.z; }
    for (let i = 0; i < B.T.veh.length; i++) { const v = B.T.veh[i], s = this.sv[i]; s.px = v.x; s.pz = v.z; s.pr = v.rot; if (s.seg) { this.segs(v, s); for (const q of s.seg) { q.px = q.x; q.pz = q.z; q.pa = q.a; } } }
    B.gatos.forEach((g, i) => { this.sg[i].px = g.x; this.sg[i].pz = g.z; });
  }
  segs(v, s) { const o = this._o ??= {}; for (let k = 0; k < 3; k++) { this.B.T.punto(v, .9 + k * 1.8 + -.6, o); const x = o.x, z = o.z; this.B.T.punto(v, .9 + k * 1.8 + .6, o); const q = s.seg[k]; q.x = (x + o.x) / 2; q.z = (z + o.z) / 2; q.a = Math.atan2(x - o.x, z - o.z); } }

  piso(p, abre) { const b = this.B.C.edificios[p.b]; return b.base + .02 + p.f * abre.sep(b.id); }

  // Actualiza todas las figuras. k: fracción entre pasos; dt: segundos reales; mult: velocidad
  dibuja(k, dt, abre, sel) {
    const B = this.B, H = this.H, A = this.a, G = B.gente, T = B.t, tr = performance.now() / 1000, sua = 1 - Math.exp(-dt * 9), lento = 1 - Math.exp(-dt * 5); let n = 0, nP = 0, nPe = 0, nI = 0, nE = 0, nL = 0; const pos = A.iPos.array, a1 = A.iA.array, a2 = A.iB.array, a3 = A.iC.array, a4 = A.iTonos.array, a5 = A.iLuz.array;
    const llueve = B.lluvia > .1 || B.nevando > .25; this.focoY = null;
    for (let i = 0; i < G.length; i++) {
      const p = G[i], e = this.e[i], salto = Math.hypot(p.x - e.px, p.z - e.pz) > 2.5; let x = salto ? p.x : mezcla(e.px, p.x, k), z = salto ? p.z : mezcla(e.pz, p.z, k);
      const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); e.x = x; e.z = z; const dentro = p.b >= 0, enVeh = p.est === 'conduce', tran = p.est === 'tranvia';
      const visible = !enVeh && (!dentro || abre.ve(p.b)); let y;
      if (dentro) { const yb = this.piso(p, abre); e.yo = e.b !== p.b || e.f !== p.f ? yb : mezcla(e.yo, yb, .5); y = e.yo; } else if (tran) y = H.suelo(x, z) * 0 + B.C.altura(x, z) + .2; else { const ys = H.suelo(x, z); y = e.yo = d > 2 || e.b >= 0 ? ys : mezcla(e.yo, ys, Math.min(1, dt * 14)); }
      e.b = p.b; e.f = p.f; const act = p.act?.tipo, quieto = p.est === 'quieto', s = quieto ? p.sitio : null; if (s?.alto) y += s.alto - (s.tipo === 'silla' ? .02 : 0); if (s?.tipo === 'musico') y = this.V.templeteY;
      e.vis = visible; e.sx = x; e.sy = y; e.sz = z;
      // pose buscada
      const bici = p.est === 'bici', anda = d > .0008 && !tran && !bici && !enVeh, vr = dt > 0 ? d / dt : 0, tumb = quieto && p.pose === 'tumbado' ? 1 : 0, sent = bici ? .8 : tran ? (this.asiento(p) ? 1 : 0) : quieto && p.pose === 'sentado' ? 1 : 0;
      if (anda) e.fase += Math.min(d * 9.5, dt * 21); if (bici) e.fase += Math.min(d * 5, dt * 14);
      let amp = anda ? Math.min(1, .45 + vr * .25) : bici && d > .0008 ? .35 : 0, cab = 0, inc = 0, aL = 0, aR = 0, sL = .1, sR = .1, r = p.rot; const f = tr * 1.0 + i * 1.3, baila = quieto && act === 'fiesta' && B.musica > 0;
      if (p.caido > T) { inc = 1.1; y += .02; }
      if (sent && !bici) { aL = aR = .55; }
      if (bici) { aL = aR = 1.05; inc = .32; } if (tran && !sent) { aR = 2.6; if (B.tranvias.some(v => v.conductor === p.id)) aL = aR = .9; }
      if (baila) { const w = tr * 7.4 + (i % 3) * .5; e.fase = w; amp = .3; aL = 1.8 + Math.sin(w) * .8; aR = 1.8 - Math.sin(w) * .8; sL = sR = .5; r += Math.sin(w * .25 + i) * .6; }
      else if (quieto && act === 'tocar') { const w = tr * 9 + i; aL = 1.0; aR = .85 + Math.sin(w) * .22; sL = sR = -.35; inc = Math.sin(w * .25) * .05; if (B.musica > 0) { pon(this.instr, nI, x + Math.sin(r) * .13, y + .36, z + Math.cos(r) * .13, r, 1, 1, 1, 0, 1.1); tinta(this.instr, nI++, lin([[.72, .42, .22], [.55, .2, .16], [.3, .22, .18], [.8, .62, .3]][nI % 4])); } }
      else if (quieto && !tumb) switch (act) {
        case 'leer': case 'biblio': case 'deberes': aL = aR = 1.15; sL = sR = -.22; cab = -.34; if (visible) { const c = p.ta; pon(this.libros, nL, x + Math.sin(r) * .2 * c, y + (.44 - (sent ? .115 : 0)) * c, z + Math.cos(r) * .2 * c, r, c, c, c, -.5); tinta(this.libros, nL++, [1, 1, 1]); } break;
        case 'trabajo': if (p.act.ronda === 'limpieza' || p.act.ronda === 'jardineria') { const w = f * 4; aL = .8 + Math.sin(w) * .25; aR = 1 + Math.sin(w) * .25; sL = -.2; sR = -.3; inc = -.12 * 0 + .12; if (visible) { pon(this.escobas, nE, x + Math.sin(r) * .24, y, z + Math.cos(r) * .24, r + Math.sin(w) * .25, 1, 1, 1, -.25); tinta(this.escobas, nE++, [1, 1, 1]); } } else if (sent) { aL = 1.1 + Math.sin(f * 9) * .06; aR = 1.1 + Math.cos(f * 10) * .06; cab = -.12; } else { aL = .75 + Math.sin(f * 2.3) * .3; aR = .75 + Math.cos(f * 2.9) * .3; cab = -.1; } break;
        case 'reparar': aL = 1.3; aR = 1.4 + Math.sin(f * 11) * .35; inc = .2; break;
        case 'cocinar': aL = .95; aR = 1.05 + Math.sin(f * 5) * .16; cab = -.22; break; case 'limpiar': case 'colada': aR = 1.2 + Math.sin(f * 4) * .5; aL = .6; break; case 'plantas': aR = 1.1; cab = -.3; inc = .1; break;
        case 'comida': case 'cena': case 'desayuno': case 'comer': case 'cafe': case 'aperitivo': case 'bar': { const q = Math.max(0, Math.sin(f * 1.1 + i)); aL = .8; aR = .8 + q * q * 1.25; cab = -.08; break; }
        case 'cole': aL = aR = 1.0; cab = Math.sin(f * .3 + i * 2) > .2 ? -.35 : .05; if (p.id % 7 === 0 && Math.sin(f * .21 + i) > .75) aR = 2.95; break;
        case 'gatos': aR = 1.2 + Math.sin(f * 2) * .3; inc = .3; break; case 'correr': aL = aR = .4; inc = .15; break;
        case 'recreo': case 'juego': case 'nieve': { const w = tr * 6 + i; aL = 1.2 + Math.sin(w) * 1.1; aR = 1.2 - Math.sin(w) * 1.1; sL = sR = .4; y += Math.abs(Math.sin(w * .5)) * .09; r += Math.sin(tr * .7 + i) * 1.2; break; }
        case 'teatro': case 'misa': aL = aR = .6; break;
        default: if (p.con >= 0 || act === 'cita' && p.act.hay || act === 'corrillo') { aR = .75 + Math.sin(f * 2.6) * .35; aL = .3 + Math.sin(f * 1.7 + 1) * .25; cab = Math.sin(f * 1.9) * .1; }
      }
      if (p.est === 'charla' && p.con >= 0) { aR = .8 + Math.sin(f * 2.6) * .4; aL = .3; cab = Math.sin(f * 1.9) * .1; }
      if (p.act?.que === 'recoger' && act === 'colada') { aL = aR = 1.9; }
      const para = p.paraguas && llueve && !dentro && !tran && !enVeh && !bici; if (para) { aR = 1.35; sR = -.12; }
      if (anda && p.viaje?.prisa) inc = .16;
      const j = salto || d > 2 ? 1 : sua; e.amp = mezcla(e.amp, amp, sua); e.sen = mezcla(e.sen, sent, j); e.tum = mezcla(e.tum, tumb, j); e.inc = mezcla(e.inc, inc, sua); e.cab = mezcla(e.cab, cab, sua); e.aL = mezcla(e.aL, aL, sua); e.aR = mezcla(e.aR, aR, sua); e.sL = mezcla(e.sL, sL, sua); e.sR = mezcla(e.sR, sR, sua); e.r = ang(e.r, r, salto ? 1 : 1 - Math.exp(-dt * 12)); if (e.b0 !== visible) { e.b0 = visible; e.r = r; e.sen = sent; e.tum = tumb; }
      if (bici) y += .15; else if (tran) y += sent ? .06 : -.02;
      if (sel === i) this.focoY = y;
      if (!visible) continue;
      let o = n * 4; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = e.r; a1[o] = p.ta * 1.12; a1[o + 1] = e.fase; a1[o + 2] = e.amp; a1[o + 3] = e.sen;
      const gorro = B.nieve > .22 && !dentro && p.id % 4 !== 0, moch = p.nino && (act === 'cole' || p.viaje && (p.agendaCole || act === 'cole')) && !quieto || p.oficio === 'reparto' && !dentro;
      a2[o] = e.tum; a2[o + 1] = e.inc; a2[o + 2] = e.cab; a2[o + 3] = (p.calvo ? 1 : 0) + (p.melena ? 2 : 0) + (p.falda ? 4 : 0) + (gorro ? 8 : 0) + (moch ? 16 : 0) + (p.bolsa > T ? 32 : 0) + (act === 'trabajo' && ['camarería', 'cocina', 'panadería', 'pastelería', 'carnicería', 'frutería'].includes(p.oficio) ? 64 : 0);
      a3[o] = e.aL; a3[o + 1] = e.aR; a3[o + 2] = e.sL; a3[o + 3] = e.sR; for (let q = 0; q < 4; q++) a4[o + q] = e.tonos[q];
      o = n * 3; const L = dentro ? abre.luz(p) : tran ? this.luzT : 0; if (L) { a5[o] = L[0]; a5[o + 1] = L[1]; a5[o + 2] = L[2]; } else a5[o] = a5[o + 1] = a5[o + 2] = 0; n++;
      if (para) { const c = Math.cos(e.r), sn = Math.sin(e.r), ta = p.ta; pon(this.parag, nP, x - c * .1 * ta + sn * .13 * ta, y + .97 * ta, z + sn * .1 * ta + c * .13 * ta, i * 2, ta, ta, ta, Math.sin(e.fase) * .03 + .06); tinta(this.parag, nP++, lin(p.parag)); }
      if (p.perro && (act === 'perro')) { const q = this.sp[i] ??= { x: x + .4, z, a: 0, f: 0 }; const bx = x - Math.sin(e.r) * -.32 + Math.cos(e.r) * .26, bz = z + Math.cos(e.r) * .32 - Math.sin(e.r) * .26, dd = Math.hypot(bx - q.x, bz - q.z); if (dd > 3) { q.x = bx; q.z = bz; } const m = Math.min(1, dt * 7); if (dd > .04) { q.a = ang(q.a, Math.atan2(bx - q.x, bz - q.z), m); q.f += dt * 14; } q.x += (bx - q.x) * m; q.z += (bz - q.z) * m; pon(this.perros, nPe, q.x, dentro ? y : H.suelo(q.x, q.z) + Math.abs(Math.sin(q.f)) * .018, q.z, q.a, p.perro.ta || 1); tinta(this.perros, nPe++, lin(p.perro.color)); } else this.sp[i] = null;
    }
    this.malla.geometry.instanceCount = n; for (const q in A) A[q].needsUpdate = true; this.nVis = n;
    cierra(this.parag, nP); cierra(this.perros, nPe); cierra(this.instr, nI); cierra(this.escobas, nE); cierra(this.libros, nL); cierra(this.pelotas, 0);
    this.vehiculos(k, dt); this.menudo(k, dt, abre);
  }
  asiento(p) { const v = this.B.tranvias.find(q => q.id === p.tranvia); return v && v.conductor !== p.id && v.viajeros.indexOf(p.id) < 11; }
  vehiculos(k, dt) {
    const B = this.B, h = B.C.altura; let c = 0, f = 0, b = 0, ca = 0, ce = 0; const osc = this.noche > .35 || B.lluvia > .4 || B.nevando > .4, H = this.haces; H.length = 0; this.luzT = this.noche > .2 && B.luz ? [.75, .55, .33] : [.12, .1, .08];
    for (let i = 0; i < B.T.veh.length; i++) {
      const v = B.T.veh[i], s = this.sv[i], sal = Math.hypot(v.x - s.px, v.z - s.pz) > 2.5, x = sal ? v.x : mezcla(s.px, v.x, k), z = sal ? v.z : mezcla(s.pz, v.z, k), a = sal ? v.rot : ang(s.pr, v.rot, k);
      if (v.tipo === 'tranvia') {
        this.segs(v, s); const enc = B.luz && v.averia == null && !(v.dormido && v.conductor < 0) ? 1 : 0; for (let q = 0; q < 3; q++) { const g = s.seg[q], X = mezcla(g.px, g.x, k), Z = mezcla(g.pz, g.z, k), an = ang(g.pa, g.a, k); const y = h(X, Z) + .03, u = Math.sin(an) * .6, w = Math.cos(an) * .6, cab = Math.atan2(h(X - u, Z - w) - h(X + u, Z + w), 1.2); const I = q === 1 ? this.cen : this.cab, m = q === 1 ? ce++ : ca++; pon(I, m, X, y, Z, q === 2 ? an + PI : an, 1, 1, 1, q === 2 ? -cab : cab); tinta(I, m, [1, .82, .52], enc * (this.noche > .2 ? .95 : .3)); if (enc && this.noche > .2) H.push([X, Z, an, q === 0 ? 1 : 2]); }
        continue;
      }
      const y = h(x, z) + .02; const u = Math.sin(a) * .5, w = Math.cos(a) * .5, cab = Math.atan2(h(x - u, z - w) - h(x + u, z + w), 1);
      if (v.tipo === 'bici') { const yb = v.estado === 'aparcado' && v.llevada < 0 ? this.H.suelo(x, z) : v.llevada >= 0 ? this.H.suelo(x, z) : y; pon(this.bicis, b, x, yb, z, a, 1, 1, 1, cab, v.estado === 'aparcado' && v.llevada < 0 ? .14 : 0); tinta(this.bicis, b++, lin(v.tinte)); continue; }
      const I = v.tipo === 'furgo' ? this.furgos : this.coches, m = v.tipo === 'furgo' ? f++ : c++, L = v.largo, mar = v.estado !== 'aparcado'; pon(I, m, x, y, z, a, 1, 1, L, cab); tinta(I, m, lin(v.tinte), mar && osc ? .9 : 0); if (mar && osc) H.push([x, z, a, 0]);
    }
    cierra(this.coches, c); cierra(this.furgos, f); cierra(this.bicis, b); cierra(this.cab, ca); cierra(this.cen, ce);
  }
  menudo(k, dt, abre) {
    const B = this.B, V = this.V, H = this.H, lento = 1 - Math.exp(-dt * 2.2); let a = 0, d = 0;
    B.gatos.forEach((g, i) => { const s = this.sg[i], x = mezcla(s.px, g.x, k), z = mezcla(s.pz, g.z, k), y = H.suelo(x, z) + (g.est === 'anda' ? 0 : g.alto || 0); s.a = ang(s.a, g.rot, Math.min(1, dt * 8)); s.x = x; s.y = y; s.z = z; if (g.est === 'duerme') { pon(this.gatosD, d, x, y, z, s.a, 1, 1 + Math.sin(performance.now() / 700 + i) * .03, 1); tinta(this.gatosD, d++, lin(g.color)); } else { if (g.est === 'anda') s.f += dt * 13; pon(this.gatosA, a, x, y + Math.abs(Math.sin(s.f)) * .012, z, s.a, 1, 1, 1, g.est === 'come' ? .18 : 0); tinta(this.gatosA, a++, lin(g.color)); } }); cierra(this.gatosA, a); cierra(this.gatosD, d);
    const seco = B.lluvia < .12 && B.nevando < .2 && B.nieve < .25; let n = 0; const ab = this._ab ??= {}; if (!this._t || performance.now() - this._t > 400) { this._t = performance.now(); for (const t of V.toldos) ab[t.u] = B.abierto(t.u); }
    this.ab = ab;
    V.parasoles.forEach((p, i) => { const q = ab[p.u] && seco && B.hora > 9.5 && B.hora < 20.6 ? 1 : 0; this.ep[i] = mezcla(this.ep[i], q, lento); const e = this.ep[i], w = p.e * (.1 + .9 * e); pon(this.paras, n, p.x, p.y, p.z, .3, w, .98 + .02 * e, w); const c = V.toldos.find(t => t.u === p.u)?.col || [.8, .7, .5]; tinta(this.paras, n++, lin([.9, .84, .7].map((v, j) => v * .82 + c[j] * .16))); }); cierra(this.paras, n); n = 0;
    V.toldos.forEach((t, i) => { const q = ab[t.u] || B.lluvia > .1 && ab[t.u] ? 1 : 0; this.et[i] = mezcla(this.et[i], q, lento); if (abre.hunde(t.b) > .02) return; const e = .1 + .9 * this.et[i]; pon(this.toldos, n, t.x, t.y, t.z, t.s > 0 ? 0 : PI, t.w, .55 + .45 * this.et[i], .74 * e); tinta(this.toldos, n++, lin(t.col)); }); cierra(this.toldos, n); n = 0;
    for (const t of V.tendederos) { const c = B.hogares[t.hogar].colada; if (!(c === 1 || c === 2 || c === 3) || abre.hunde(t.b) > .02) continue; pon(this.ropa, n, t.x, t.y, t.z, t.s > 0 ? 0 : PI, .95, c === 2 ? 1.12 : 1, 1); tinta(this.ropa, n++, c === 2 ? [.55, .55, .58] : [1, 1, 1]); } cierra(this.ropa, n); n = 0;
    for (const m of B.munecos.slice(0, 16)) { const e = Math.min(1, (B.t - m.t) / 6 + .2) * Math.min(1, .3 + B.nieve * 2.5); pon(this.munes, n, m.x, H.suelo(m.x, m.z), m.z, m.rot, e); tinta(this.munes, n++, [1, 1, 1]); } cierra(this.munes, n); n = 0;
    const F = [[1, .16, .08], [1, .6, .1], [.25, 1, .5]], O = [.02, .02, .02]; for (const s of V.semaforos) { const sem = s.n.sem, act = B.T.activo(s.n), v = B.T.verde(s.n, s.eje), amb = sem.rojo && sem.eje === s.eje, est = !act ? (B.luz ? 1 : -1) : v ? 2 : amb ? 1 : 0; for (let q = 0; q < 3; q++) { pon(this.sem, n, s.x, s.y + .275 - q * .105, s.z, s.rot); tinta(this.sem, n++, q === est ? F[q] : O, q === est ? 1 : 0); } } cierra(this.sem, n); n = 0;
    if (V.reloj && abre.hunde(V.reloj.b) < .02) { const r = V.reloj, h = B.hora % 12, m = (B.t % 60); for (const [i, dx, dz] of [[0, 0, 1], [1, 1, 0], [2, 0, -1], [3, -1, 0]]) for (const [l, w, t] of [[.17, 1.5, h / 12], [.25, 1, m / 60]]) { pon(this.manec, n, r.x + dx * (r.r + (w > 1 ? 0 : .006)), r.y, r.z + dz * (r.r + (w > 1 ? 0 : .006)), i * PI / 2, w, l, 1, 0, -t * 2 * PI); tinta(this.manec, n++, [1, 1, 1]); } } cierra(this.manec, n);
  }
}
