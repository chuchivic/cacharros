// La sirena de juguete que se perdió debajo del sofá. Está copiada a ojo de tres fotos de una de verdad: mide diez centímetros y mira hacia +Z.
import * as THREE from 'three';
import { DE, solido } from './mundo.js';
import { Obra, esculpe } from './obra.js';

const PIEL = 0xf0c3a6, PELO = 0xd8203a, VERDE = 0x4fae22, MENTA = 0xb4e8b0, MORADO = 0x4a1c9c, LUCE = 0.10, P = DE.plastico, aux = new THREE.Color(), pinta = (a, b, k) => aux.set(a).lerp(new THREE.Color(b), k).getHex();
const C = [0, 7.95, 0.5]; // el centro de la cara
/** Un punto de la cara por sus ángulos: a, a los lados; b, arriba y abajo; f, cuánto se levanta. La barbilla se afila. */
const cara = (a, b, f = 0) => { const y = Math.sin(b), k = 1 - 0.30 * Math.max(0, -y) ** 1.6, r = 1 + f; return [C[0] + Math.sin(a) * Math.cos(b) * 1.24 * k * r, C[1] + y * 1.32 * r, C[2] + Math.cos(a) * Math.cos(b) * 1.18 * r]; };
function malla(n, m, f) { // rejilla de n por m puntos, con sus normales
  const p = [], i = []; for (let v = 0; v <= m; v++) for (let u = 0; u <= n; u++) { p.push(...f(u / n, v / m)); if (u < n && v < m) { const q = v * (n + 1) + u; i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); g.computeVertexNormals(); return g;
}
/** Pintura sobre la cara: una mancha centrada en (a, b), de radios ra y rb, girada g. forma(t) le cambia el borde. */
const mancha = (a, b, ra, rb, f, g = 0, forma = () => 1) => malla(28, 4, (u, v) => { const t = u * Math.PI * 2, r = v * forma(t), x = Math.cos(t) * ra * r, y = Math.sin(t) * rb * r; return cara(a + x * Math.cos(g) - y * Math.sin(g), b + x * Math.sin(g) + y * Math.cos(g), f); });
/** Trazo de pincel por una lista de ángulos, de ancho w y más fino en las puntas. */
const trazo = (pts, w, f) => { const c = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0))); return malla(16, 2, (u, v) => { const p = c.getPoint(u), q = c.getTangent(u), h = (v - 0.5) * w * (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.2))); return cara(p.x - q.y * h, p.y + q.x * h, f); }); };
function estrella(r, h) { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? r * 0.55 : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 2 }); }

function cola(o) { // cae, se dobla hacia atrás y vuelve hacia delante partida en dos aletas
  const p = [{ a: [0, 3.6, -0.40], b: [0, 1.75, -0.35], r: 0.92, r2: 0.50 }, { a: [0, 1.75, -0.35], b: [0, 0.8, -0.5], r: 0.50, r2: 0.55 }];
  for (const [l, x, z] of [[-1, -1.25, 2.55], [1, 1.95, 2.15]]) p.push({ a: [l * 0.25, 1.05, -0.5], b: [x * 0.75, 0.56, z * 0.40], r: 0.50, r2: 0.55 }, { a: [x * 0.75, 0.58, z * 0.45], b: [x, 0.42, z], r: 0.55, r2: 0.34 }, { a: [x * 0.3, 1.12, z * 0.02], b: [x * 0.97, 0.76, z * 0.88], r: 0.17, r2: 0.10, funde: 0.16 }, { a: [x * 0.3 + 0.3, 1.02, z * 0.1], b: [x * 0.9 + 0.3, 0.70, z * 0.8], r: 0.13, r2: 0.08, funde: 0.16 });
  o.pon(esculpe(p, 0.13, 0.5), { de: P, emite: LUCE, tono: (v) => { const e = v.y > 1.4 ? Math.max(0, Math.sin(v.y * 9) * Math.sin(Math.atan2(v.x, v.z + 0.5) * 7 + Math.floor(v.y * 9 / Math.PI) * Math.PI / 2)) : 0.5 + 0.5 * Math.sin(v.x * 3 + v.z * 2); return pinta(MORADO, 0x7a4fd0, 0.28 * e); } }); // escamas arriba, brillo en las aletas
}
function blusa(o) {
  const p = [{ c: [0, 5.05, -0.2], r: [1.12, 0.95, 0.80] }, { a: [0, 4.9, -0.25], b: [0, 3.7, -0.4], r: 0.86, r2: 0.80 }];
  for (const l of [-1, 1]) p.push({ a: [l * 1.18, 5.45, -0.15], b: [l * 1.66, 3.95, 0.15], r: 0.46, r2: 0.44, funde: 0.3 }, { a: [l * 1.62, 4.02, 0.14], b: [l * 1.68, 3.84, 0.17], r: 0.53, funde: 0.08 }); // mangas con su vuelta
  o.pon(esculpe(p, 0.12, 0.5), { color: VERDE, de: P, emite: LUCE });
  o.pon(malla(64, 8, (u, v) => { const t = u * Math.PI * 2, s = Math.abs(Math.sin(t)), r = 0.80 + v * (0.30 + 0.38 * s), y = 3.95 - v * (0.62 + 0.75 * s ** 3); return [Math.sin(t) * r, y, -0.4 + Math.cos(t) * r * 0.92]; }), { color: VERDE, de: P, emite: LUCE }); // los faldones, más largos a los lados
  o.aro(0.84, 0.085, { en: [0, 3.98, -0.38], giro: [Math.PI / 2 + 0.10, 0, 0], color: 0x5cc02a, de: P, emite: LUCE }, 8, 40);
  for (const l of [-1, 1]) { o.pon(estrella(0.46, 0.12), { en: [l * 0.80, 5.42, 0.50], giro: [-0.12, l * 0.42, l * 0.2], color: MENTA, de: P, emite: LUCE }); for (let i = 0; i < 3; i++) o.pon(estrella(0.17, 0.07), { en: [l * (0.60 - i * 0.03), 4.78 - i * 0.28, 0.40 - i * 0.035], giro: [0.06, l * 0.62, i * 0.5], color: 0x5cc02a, de: P, emite: LUCE }); }
  o.pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.74, 5.3, 0.62], [-0.52, 4.98, 0.72], [0, 4.82, 0.78], [0.52, 4.98, 0.72], [0.74, 5.3, 0.62]].map((q) => new THREE.Vector3(...q))), 28, 0.10, 8), { color: MENTA, de: P, emite: LUCE }); // la guirnalda, de estrella a estrella
}
function cuello(o) { // y los brazos
  o.pon(esculpe([{ a: [0, 5.75, -0.15], b: [0, 7.1, 0.1], r: 0.46, r2: 0.44 }, { c: [0, 5.72, -0.12], r: [1.0, 0.42, 0.70] }], 0.11, 0.45), { color: PIEL, de: P, emite: LUCE });
  for (const l of [-1, 1]) { // antebrazo y mano en pinza, para agarrar cosas
    const x = l * 1.68, p = [{ a: [x, 3.9, 0.16], b: [l * 1.88, 2.85, 0.55], r: 0.34, r2: 0.26 }, { c: [l * 1.9, 2.62, 0.64], r: [0.27, 0.32, 0.36] }, { a: [l * 1.92, 2.5, 0.42], b: [l * 1.98, 2.0, 0.62], r: 0.17, r2: 0.13, funde: 0.12 }, { a: [l * 1.88, 2.55, 0.86], b: [l * 1.84, 2.1, 1.12], r: 0.16, r2: 0.12, funde: 0.12 }]; o.pon(esculpe(p, 0.075, 0.25), { color: PIEL, de: P, emite: LUCE });
  }
}
function cabeza(o) {
  o.pon(malla(40, 28, (u, v) => cara((u - 0.5) * Math.PI * 2, (v - 0.5) * Math.PI * 0.998)), { color: PIEL, de: P, emite: LUCE }).bola(0.13, { en: cara(0, -0.21, -0.02), escala: [1, 0.8, 0.8], color: PIEL, de: P, emite: LUCE }, 12);
}
function rostro(o) { // va pintado, como en el juguete: capas muy finas, cada una un poco por encima
  const op = (color) => ({ color, de: DE.liso, emite: LUCE }), ojo = (t) => (Math.sin(t) > 0 ? 1 : 0.86);
  for (const l of [-1, 1]) {
    const a = l * 0.46, b = -0.01; o.pon(mancha(a, b, 0.29, 0.20, 0.012, l * 0.10, ojo), op(0xf7f5f2)).pon(mancha(a - l * 0.02, b + 0.005, 0.165, 0.188, 0.022), op(0x5a2f94)).pon(mancha(a - l * 0.02, b + 0.03, 0.125, 0.125, 0.030), op(0x1c0f33)).pon(mancha(a - 0.055, b + 0.07, 0.042, 0.046, 0.040), op(0xffffff)).pon(mancha(a + 0.045, b - 0.06, 0.024, 0.026, 0.040), op(0xc9b2ee));
    o.pon(trazo([[a - l * 0.24, b + 0.13], [a - l * 0.12, b + 0.195], [a + l * 0.06, b + 0.21], [a + l * 0.25, b + 0.12], [a + l * 0.40, b + 0.20]], 0.055, 0.034), op(0x140d14)).pon(trazo([[a - l * 0.22, b + 0.36], [a, b + 0.40], [a + l * 0.28, b + 0.31]], 0.04, 0.014), op(0x3a1414)); // pestañas y ceja
  }
  o.pon(trazo([[-0.33, -0.46], [-0.14, -0.51], [0, -0.53], [0.14, -0.51], [0.33, -0.46]], 0.085, 0.014), op(0xc81e2c)).pon(mancha(0, -0.56, 0.19, 0.065, 0.020), op(0xd8303a));
}
function pelo(o) {
  const N = [0, 9.15, -0.85], c = [0, 8.42, 0.22], R = [1.52, 1.40, 1.55], p = [{ c, r: R }, { c: [0, 7.8, -0.35], r: [1.32, 1.15, 1.0] }, { c: [0, 7.45, 1.72], r: [1.12, 1.18, 1.1], resta: true, funde: 0.12 }];
  const sobre = (x, y, z, k = 1) => { const l = Math.hypot(x / R[0], y / R[1], z / R[2]); return [c[0] + x / l * k, c[1] + y / l * k, c[2] + z / l * k]; };
  for (let i = 0; i < 15; i++) { const f = -2.35 + i * 4.7 / 14, fin = [Math.sin(f) * 1.5, Math.abs(f) < 1 ? 0.35 : -0.75, Math.cos(f) * 1.5]; let a = N; for (let j = 1; j <= 4; j++) { const u = j / 4, q = sobre(fin[0] * u, (N[1] - c[1]) * (1 - u) + 1.3 * Math.sin(u * Math.PI) + fin[1] * u, (N[2] - c[2]) * (1 - u) + fin[2] * u, 0.985); p.push({ a, b: q, r: 0.12, r2: 0.12, funde: 0.10 }); a = q; } } // mechones, del coletero a la frente
  const flequillo = [[-0.35, 9.12, 1.50], [0.35, 8.98, 1.66], [0.92, 8.58, 1.46], [1.24, 8.0, 1.05], [1.20, 7.35, 0.62]]; for (let i = 1; i < 5; i++) p.push({ a: flequillo[i - 1], b: flequillo[i], r: 0.40 - i * 0.03, r2: 0.37 - i * 0.03, funde: 0.3 }); p.push({ a: [-0.35, 9.08, 1.50], b: [-0.98, 8.5, 1.36], r: 0.34, r2: 0.30, funde: 0.3 }, { a: [-0.98, 8.5, 1.36], b: [-1.20, 7.3, 0.62], r: 0.30, r2: 0.22, funde: 0.3 });
  const tira = (pts, r) => { for (let i = 1; i < pts.length; i++) p.push({ a: pts[i - 1], b: pts[i], r: r[i - 1], r2: r[i], funde: 0.35 }); }; // la coleta: sube, se abre y cae en dos mechones
  tira([N, [0.05, 9.75, -1.25], [0, 9.5, -1.95], [-0.1, 8.5, -2.25], [0, 7.5, -2.15], [-0.1, 6.6, -1.95], [-0.25, 5.95, -2.15]], [0.34, 0.56, 0.74, 0.76, 0.62, 0.44, 0.18]); tira([[0.35, 9.55, -1.6], [0.62, 8.6, -1.9], [0.55, 7.6, -1.75], [0.7, 6.9, -1.95]], [0.42, 0.44, 0.36, 0.14]); tira([[-0.4, 9.5, -1.6], [-0.66, 8.5, -1.95], [-0.5, 7.5, -1.85], [-0.62, 6.5, -1.7]], [0.4, 0.42, 0.34, 0.12]);
  o.pon(esculpe(p, 0.105, 0.35), { de: P, emite: LUCE, tono: (v) => pinta(PELO, 0x8f0f24, v.z < -0.95 ? 0.25 + 0.25 * Math.sin(v.x * 7 + v.y * 0.8) : 0.12 + 0.12 * Math.sin(Math.atan2(v.x, v.y - 7.6) * 16)) }).aro(0.40, 0.11, { en: [0, 9.32, -0.98], giro: [-0.75, 0, 0], color: 0xb0152c, de: P, emite: LUCE }, 8, 20);
}
/** Es alta para la lámina de sombras del suelo, que la cortaría a media aleta: su luz se calcula aparte y se apaga poco a poco hacia abajo. */
const LUZ = 'luz = SOLC * max(dot(n, uSol), 0.0) * ventana(p + n * 0.2, uSol, 0.012) * 0.8 + (ambiente(n) + lampara(p, n)) * mix(0.6, 1.0, smoothstep(0.5, 4.0, p.y));';
export function sirena() { const o = new Obra(); cola(o); blusa(o); cuello(o); const n = o.p.length; cabeza(o); rostro(o); pelo(o); for (let i = n + 1; i < o.p.length; i += 3) o.p[i] -= 0.42; return o.malla(solido({ side: THREE.DoubleSide, suma: LUZ }), 'sirena'); } // la cabeza, bien metida en los hombros
