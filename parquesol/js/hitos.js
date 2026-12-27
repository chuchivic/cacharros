// Lo que no puede salir de una regla general: el reloj de sol, el estadio, la cúpula de la piscina y el agua de las piscinas.
import * as THREE from 'three';
import { Malla } from './malla.js';
import { fija } from './cosas.js';

const LAT = 41.633 * Math.PI / 180;
export function hitos(B, R) {
  const G = new THREE.Group(); G.name = 'hitos';
  // --- reloj de sol: el mástil apunta a la estrella polar, así que su sombra marca la hora solar de verdad
  const r = new Malla(), y = R.en(0, 0), pie = 1.15, L = 9.5, punta = [0, y + pie + Math.sin(LAT) * L, -Math.cos(LAT) * L], verde = [0.03, 0.12, 0.075], piedra = [0.45, 0.4, 0.34];
  r.tubo([0, y - 0.4, 0], [0, y + 0.4, 0], 1.25, 1.25, 8, piedra, true); r.tubo([0, y + 0.4, 0], [0, y + 0.78, 0], 0.88, 0.88, 8, piedra.map((v) => v * 0.93), true); r.tubo([0, y + 0.78, 0], [0, y + pie, 0], 0.5, 0.42, 8, piedra, true); r.tubo([0, y + pie - 0.1, 0.09], punta, 0.075, 0.035, 8, verde, true); G.add(fija(r, R, 'reloj'));
  const sombra = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x120d0c, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); sombra.name = 'sombra del reloj'; sombra.renderOrder = 21; sombra.frustumCulled = false; G.add(sombra);
  const ponSombra = (sol, si) => /* sólo cuando no la da el mapa de sombras */ { sombra.visible = si; if (!si) return; const h = punta[1] - y, x = -sol.x / sol.y * h, z = punta[2] - sol.z / sol.y * h, x0 = -sol.x / sol.y * pie, z0 = -sol.z / sol.y * pie, dx = x - x0, dz = z - z0, l = Math.hypot(dx, dz), m = Math.min(l, 12.2), ux = dx / l, uz = dz / l, p = []; // sombra de una recta sobre un plano: otra recta
    const N = 12, P = (s, w) => { const a = x0 + ux * s - uz * w, b = z0 + uz * s + ux * w; return [a, R.en(a, b) + 0.03, b]; }; for (let i = 0; i < N; i++) { const s = m * i / N, t = m * (i + 1) / N, a = 0.075 - 0.035 * s / l, b = 0.075 - 0.035 * t / l; p.push(...P(s, -a), ...P(s, a), ...P(t, b), ...P(s, -a), ...P(t, b), ...P(t, -b)); } sombra.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); };
  // --- estadio
  const e = B.estadio, m = new Malla(), n = e.r.length, bl = [0.78, 0.78, 0.76], gris = [0.42, 0.42, 0.43], vio = [0.13, 0.06, 0.26], cla = [0.6, 0.58, 0.62], P = (i, d, h) => { const a = i / n * 2 * Math.PI; return [e.x + Math.cos(a) * d, e.y + h, e.z + Math.sin(a) * d]; }, den = (i) => { const a = i / n * 2 * Math.PI; return 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)) / 40, 5) + Math.pow(Math.abs(Math.sin(a)) / 58, 5), 0.2); };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = e.r[i], b = e.r[j], c = den(i), d = den(j), q = (h0, h1, d0, d1, e0, e1, k) => m.cuad(P(i, d0, h0), P(i, e0, h1), P(j, e1, h1), P(j, d1, h0), k), suelo = Math.min(R.en(P(i, a, 0)[0], P(i, a, 0)[2]), R.en(P(j, b, 0)[0], P(j, b, 0)[2])) - e.y - 0.5;
    q(suelo, 4, a - 1, b - 1, a - 1, b - 1, i % 6 ? gris : [0.05, 0.05, 0.06]); q(4, 5, a - 1, b - 1, a, b, bl); q(5, 16, a, b, a, b, i % 3 ? bl : vio); q(16, 19.5, a, b, a + 0.6, b + 0.6, bl); // fachada
    m.cuad(P(i, a + 0.6, 19.5), P(i, a - 25, 18), P(j, b - 25, 18), P(j, b + 0.6, 19.5), [0.85, 0.85, 0.84]); m.cuad(P(i, a - 25, 17.6), P(i, a, 17.8), P(j, b, 17.8), P(j, b - 25, 17.6), cla); m.cuad(P(i, a - 25, 18), P(i, a - 25, 17.6), P(j, b - 25, 17.6), P(j, b - 25, 18), vio); // cubierta
    const pas = i % 8 === 0, F = 9; for (let f = 0; f < F; f++) { const u = f / F, v = (f + 1) / F, r0 = c + (a - 6 - c) * u, r1 = d + (b - 6 - d) * u, s0 = c + (a - 6 - c) * v, s1 = d + (b - 6 - d) * v, h0 = 1.2 + 13.5 * Math.pow(u, 1.15), h1 = 1.2 + 13.5 * Math.pow(v, 1.15), k = pas ? cla : f === 4 ? gris : (i * 7 + f * 3) % 11 ? vio : [0.55, 0.55, 0.57]; m.cuad(P(i, r0, h0), P(j, r1, h0), P(j, r1, h1), P(i, r0, h1), k === vio ? [0.17, 0.08, 0.32] : k); m.cuad(P(i, r0, h1), P(j, r1, h1), P(j, s1, h1 + 0.05), P(i, s0, h1 + 0.05), k); } // gradas
    m.cuad(P(i, c, 0), P(j, d, 0), P(j, d, 1.2), P(i, c, 1.2), [0.5, 0.5, 0.52]); m.cuad(P(i, a - 6, 14.7), P(j, b - 6, 14.7), P(j, b - 6, 17.8), P(i, a - 6, 17.8), [0.25, 0.25, 0.27]); m.tri(P(i, 0, 0.06), P(j, d, 0.06), P(i, c, 0.06), [0.1, 0.19, 0.06]);
  }
  for (const s of [-1, 1]) { const z = e.z + s * 52.5, k = [0.8, 0.8, 0.8]; for (const x of [-3.66, 3.66]) m.tubo([e.x + x, e.y, z], [e.x + x, e.y + 2.44, z], 0.06, 0.06, 6, k); m.tubo([e.x - 3.66, e.y + 2.44, z], [e.x + 3.66, e.y + 2.44, z], 0.06, 0.06, 6, k); } // porterías
  // --- cúpula de la piscina municipal
  const cx = 140, cz = -376, cy = R.en(cx, cz) + 6.4, Rc = 25, H = 8, V = (i, k) => { const a = i / 36 * 2 * Math.PI, t = k / 7 * Math.PI / 2; return [cx + Math.cos(a) * Rc * Math.cos(t), cy + H * Math.sin(t), cz + Math.sin(a) * Rc * Math.cos(t)]; };
  for (let i = 0; i < 36; i++) for (let k = 0; k < 7; k++) m.cuad(V(i, k), V(i, k + 1), V(i + 1, k + 1), V(i + 1, k), i % 3 ? [0.8, 0.8, 0.79] : [0.72, 0.72, 0.71]);
  G.add(fija(m, R, 'estadio y cúpula'));
  // --- piscinas de las urbanizaciones
  const w = new Malla(), agua = [0.03, 0.2, 0.29], borde = [0.44, 0.42, 0.38]; for (const p of B.piscinas) { const Q = []; for (let i = 0; i < p.length; i += 2) Q.push(new THREE.Vector2(p[i] / 100, p[i + 1] / 100)); if (THREE.ShapeUtils.area(Q) < 0) Q.reverse(); const h = Math.max(...Q.map((q) => R.en(q.x, q.y))) + 0.1, A = (q, k = 0) => [q.x, h + k, q.y]; for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(Q, [])) w.tri(A(Q[a]), A(Q[c]), A(Q[b]), agua);
    Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (b.y - a.y) / d * 0.5, nz = -(b.x - a.x) / d * 0.5, a2 = [a.x + nx, h + 0.06, a.y + nz], b2 = [b.x + nx, h + 0.06, b.y + nz]; w.cuad(A(a, 0.06), A(b, 0.06), b2, a2, borde); w.cuad(a2, b2, [b2[0], h - 1, b2[2]], [a2[0], h - 1, a2[2]], borde); }); }
  G.add(fija(w, R, 'piscinas', { side: THREE.DoubleSide })); return { grupo: G, ponSombra };
}
