import * as THREE from 'three';
import { DE } from '../js/mundo.js';
import { Esqueleto } from '../js/mano.js';
import { Obra, esculpe } from './obra.mjs';

const V = THREE.Vector3, Q = THREE.Quaternion, v1 = new V(), v2 = new V();
// ---- la malla: un guante de algodón y la manga del uniforme, con un hueso por falange ----
export function guante() {
  const e = new Esqueleto(1); for (let f = 1; f < 5; f++) e.real[f][0].premultiply(new Q().setFromAxisAngle(new V(0, 1, 0), [0, 0.10, 0.03, -0.05, -0.13][f])); e.real[0][0].premultiply(new Q().setFromAxisAngle(new V(0, 1, 0), 0.15)); e.puntas(); const J = e.R.map((d) => d.map((v) => v.clone()));
  const pel = [], a = (v) => v.toArray(), GR = [0.0118, 0.0100, 0.0103, 0.0097, 0.0086];
  for (let f = 1; f < 5; f++) { pel.push({ a: [J[f][0].x * 0.55, -0.004, -0.022], b: a(J[f][0]), r: 0.0145, r2: 0.0125, funde: 0.014 }); for (let j = 0; j < 3; j++) pel.push({ a: a(J[f][j]), b: a(J[f][j + 1]), r: GR[f] * (1.06 - j * 0.05), r2: GR[f] * (1.0 - j * 0.06), funde: j ? 0.002 : 0.007 }); }
  pel.push({ a: [-0.010, -0.010, -0.020], b: a(J[0][0]), r: 0.0165, r2: 0.0155, funde: 0.014 }, { a: a(J[0][0]), b: a(J[0][1]), r: 0.0155, r2: 0.0128, funde: 0.012 }, { a: a(J[0][1]), b: a(J[0][2]), r: 0.0126, r2: 0.0116, funde: 0.003 }, { a: a(J[0][2]), b: a(J[0][3]), r: 0.0116, r2: 0.0098, funde: 0.002 });
  pel.push({ c: [0.004, -0.013, -0.055], r: [0.036, 0.014, 0.040], funde: 0.014 }, { a: [0, -0.002, -0.012], b: [0, 0, 0.035], r: 0.024, r2: 0.0235, funde: 0.012 });
  const g = esculpe(pel, 0.0043, 0.006), segs = []; for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) segs.push({ h: 1 + f * 3 + j, f, j, a: J[f][j], b: J[f][j + 1] });
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, X = new Float32Array(n * 4), C = new Float32Array(n * 4), D = new Float32Array(n), p = new V(), w = new V(), c = new THREE.Color(); const cerca = (s) => { w.subVectors(s.b, s.a); const h = Math.min(1, Math.max(0, v1.subVectors(p, s.a).dot(w) / w.lengthSq())); return [v2.copy(s.a).addScaledVector(w, h).distanceTo(p), v1.subVectors(p, s.a).dot(w) / w.length()]; };
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(P, i); let m = null, d = 9, u = 0; for (const s of segs) { const [e, t] = cerca(s); if (e < d) { d = e; m = s; u = t; } }
    let h0 = m.h, h1 = m.j ? m.h - 1 : 0, w0 = Math.min(1, Math.max(0, u / 0.013 + 0.5)); if (m.f && m.j === 0) w0 = Math.min(1, Math.max(0, (u + 0.010) / 0.018)); if (!m.f && m.j === 0) w0 = Math.min(1, Math.max(0, (u + 0.012) / 0.020)); const largo = m.a.distanceTo(m.b); if (m.j < 2 && u > largo - 0.0065) { h1 = m.h; h0 = m.h + 1; w0 = Math.min(0.5, Math.max(0, (u - largo) / 0.013 + 0.5)); }
    if (p.z > -0.030 && m.f) { h0 = h1 = 0; w0 = 1; } X.set([h0, h1, w0, 0], i * 4);
    c.set(0xe9e4d8); if (p.z > 0.018) c.set(0xd9d3c4); C.set([c.r, c.g, c.b, 0], i * 4); D[i] = DE.tela;
  }
  const o = new Obra(); o.p = Array.from(P.array); o.n = Array.from(N.array); o.c = Array.from(C); o.d = Array.from(D); o.x = Array.from(X); o.i = Array.from(g.index.array); o.marca(0, 0, 1, 0);
  o.torno([[0.016, 0.034], [0.0265, 0.030], [0.0285, 0.028], [0.029, 0.036], [0.027, 0.040]].map(([r, z]) => [r, z]), { giro: [Math.PI / 2, 0, 0], color: 0xf4f0e6, de: DE.tela }, 28); // el puño de la camisa
  o.torno([[0.024, 0.050], [0.033, 0.040], [0.0355, 0.041], [0.0365, 0.058], [0.041, 0.14], [0.046, 0.235], [0.001, 0.236]], { giro: [Math.PI / 2, 0, 0], escala: [1, 1, 0.88], color: 0x1f2f4d, de: DE.tela }, 30);
  for (const z of [0.052, 0.058]) o.aro(0.0366 + (z - 0.052) * 0.05, 0.0012, { en: [0, 0, z], escala: [1, 0.88, 1], color: 0xd9a63c, de: DE.metal }, 6, 36); for (let i = 0; i < 3; i++) o.bola(0.0042, { en: [0.0355, -0.006, 0.072 + i * 0.016], escala: [0.5, 1, 1], color: 0xd9a63c, de: DE.metal }, 10);
  const inv = [new THREE.Matrix4(), ...segs.map((s) => { let q = new Q(); const E = e; for (let j = 0; j <= s.j; j++) q.multiply(E.real[s.f][j]); return new THREE.Matrix4().compose(s.a, q, new V(1, 1, 1)).invert(); })];
  return { o, inv };
}
