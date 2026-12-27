// Coches: una carrocería cosida por secciones, con la chapa y las lunas que reflejan el cielo. Sin marca ni modelo.
import * as THREE from 'three';
import { material } from './horas.js';
import { COLOCA } from './sombra.js';
import { Malla } from './malla.js';

const T = -1, LUNA = [0.012, 0.015, 0.02], NEGRO = [0.022, 0.022, 0.024], GOMA = [0.016, 0.016, 0.017], LLANTA = [0.34, 0.35, 0.36], CHAPA = [T, 0, 0], BAJO = [T * 0.8, 0, 0];
// Perfiles: [x, altura de la cintura, altura del techo o del capó, media anchura, media anchura arriba]. Morro en +x.
const PERFIL = {
  utilitario: { ejes: [1.24, -1.24], luna: [0.98, 0.18], atras: [-1.52, -1.93], S: [[2.02, 0.5, 0.52, 0.6, 0.5], [1.96, 0.62, 0.7, 0.76, 0.62], [1.7, 0.72, 0.82, 0.85, 0.7], [0.98, 0.86, 0.97, 0.88, 0.74], [0.18, 0.92, 1.43, 0.88, 0.6], [-0.3, 0.93, 1.48, 0.88, 0.61], [-0.39, 0.93, 1.48, 0.88, 0.61], [-1.05, 0.95, 1.46, 0.88, 0.6], [-1.15, 0.95, 1.45, 0.88, 0.6], [-1.52, 0.96, 1.39, 0.87, 0.57], [-1.93, 0.96, 1.0, 0.8, 0.66], [-2.0, 0.66, 0.68, 0.76, 0.62]] },
  berlina: { ejes: [1.36, -1.34], luna: [0.86, 0.12], atras: [-1.18, -1.66], S: [[2.22, 0.5, 0.52, 0.6, 0.5], [2.15, 0.6, 0.67, 0.78, 0.64], [1.85, 0.7, 0.79, 0.87, 0.72], [0.86, 0.84, 0.93, 0.9, 0.76], [0.12, 0.9, 1.38, 0.9, 0.58], [-0.36, 0.91, 1.42, 0.9, 0.59], [-0.45, 0.91, 1.42, 0.9, 0.59], [-1.02, 0.92, 1.39, 0.9, 0.58], [-1.18, 0.93, 1.36, 0.9, 0.57], [-1.66, 0.94, 1.02, 0.88, 0.7], [-2.1, 0.92, 0.98, 0.82, 0.68], [-2.2, 0.62, 0.64, 0.76, 0.62]] },
};
const alto = ([, c, h]) => h - c > 0.2; // aquí hay cabina
function carroceria(m, F, fino) {
  const S = fino ? F.S : F.S.filter((_, i) => ![1, 5, 6, 7].includes(i)), secc = ([x, c, h, w, a]) => { const y = 0.2, cab = h - c > 0.2; return [[x, y, w - 0.1], [x, 0.34, w - 0.01], [x, Math.min(0.62, c - 0.04), w], [x, c, w - 0.045], [x, cab ? h - 0.07 : h - 0.015, a + (cab ? 0.05 : 0)], [x, h, a - (cab ? 0.09 : 0.12)], [x, h + 0.025, 0]]; }, G = S.map(secc), M = 7, tris = [];
  for (let i = 0; i < G.length - 1; i++) { const A = S[i], B = S[i + 1], xm = (A[0] + B[0]) / 2, dos = alto(A) && alto(B), parab = !alto(A) && alto(B), trasera = alto(A) && !alto(B), pilar = Math.abs(A[0] - B[0]) < 0.12 && dos;
    for (let k = 0; k < M - 1; k++) { let c = k === 0 ? NEGRO : k === 1 ? BAJO : CHAPA; if (k === 3 && dos) c = pilar ? NEGRO : LUNA; if (k === 3 && (parab || trasera)) c = CHAPA; if (k >= 4 && (parab || trasera)) c = LUNA; tris.push([G[i][k], G[i + 1][k + 1], G[i + 1][k], c], [G[i][k], G[i][k + 1], G[i + 1][k + 1], c]); } }
  for (const e of [0, G.length - 1]) for (let k = 0; k < M - 1; k++) { const o = [G[e][0][0], G[e][k][1], 0]; const p = [G[e][0][0], G[e][k + 1][1], 0], c = k === 0 ? NEGRO : BAJO; tris.push(e ? [G[e][k], G[e][k + 1], o, c] : [G[e][k], o, G[e][k + 1], c], e ? [o, G[e][k + 1], p, c] : [o, p, G[e][k + 1], c]); }
  // normales suaves dentro de lo que se curva poco; las aristas marcadas se quedan
  const nor = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; }, uni = (n) => { const l = Math.hypot(...n) || 1; return n.map((x) => x / l); }, por = new Map(), clave = (p) => p.map((v) => v.toFixed(3)).join(); for (const t of tris) { t.n = nor(t); t.u = uni(t.n); for (const p of t.slice(0, 3)) { const q = clave(p); por.has(q) ? por.get(q).push(t) : por.set(q, [t]); } }
  for (const s of [1, -1]) for (const t of tris) { if (Math.hypot(...t.n) < 1e-6) continue; const V = t.slice(0, 3).map((p) => { const n = [0, 0, 0]; for (const o of por.get(clave(p))) if (o.u[0] * t.u[0] + o.u[1] * t.u[1] + o.u[2] * t.u[2] > 0.72 && (o[3] === LUNA) === (t[3] === LUNA)) for (let i = 0; i < 3; i++) n[i] += o.n[i]; if (Math.abs(p[2]) < 1e-6) n[2] = 0; return uni(n); }), P = t.slice(0, 3).map((p) => [p[0], p[1], p[2] * s]), N = V.map((n) => [n[0], n[1], n[2] * s]); s > 0 ? m.tri(P[0], P[1], P[2], t[3], N[0], N[1], N[2]) : m.tri(P[0], P[2], P[1], t[3], N[0], N[2], N[1]); }
}
const disco = (m, x, y, z, r, s, n, c) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z], q = [x + Math.cos(b) * r, y + Math.sin(b) * r, z], N = [0, 0, s]; s > 0 ? m.tri([x, y, z], p, q, c, N, N, N) : m.tri([x, y, z], q, p, c, N, N, N); } };
export function coche(tipo, fino) {
  const m = new Malla(), F = PERFIL[tipo], x0 = F.S[0][0], x1 = F.S.at(-1)[0]; carroceria(m, F, fino); const w = F.S[4][3];
  for (const s of [1, -1]) for (const x of F.ejes) { const z = s * (w + 0.004); disco(m, x, 0.335, z, 0.37, s, fino ? 14 : 7, GOMA); if (!fino) { disco(m, x, 0.31, z + s * 0.01, 0.19, s, 6, LLANTA); continue; }
    m.tubo([x, 0.315, s * (w - 0.2)], [x, 0.315, s * (w + 0.012)], 0.315, 0.305, 14, GOMA); disco(m, x, 0.315, z + s * 0.009, 0.305, s, 14, GOMA); disco(m, x, 0.315, z + s * 0.013, 0.215, s, 14, [0.05, 0.05, 0.055]); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + 0.3, c = Math.cos(a), q = Math.sin(a), k = z + s * 0.018, A = [x - q * 0.035, 0.315 + c * 0.035, k], B = [x + q * 0.035, 0.315 - c * 0.035, k], D = [x + c * 0.205 + q * 0.028, 0.315 + q * 0.205 - c * 0.028, k], E = [x + c * 0.205 - q * 0.028, 0.315 + q * 0.205 + c * 0.028, k]; s > 0 ? m.cuad(A, B, D, E, LLANTA) : m.cuad(A, E, D, B, LLANTA); } }
  const pega = (x, y, z, dx, dy, dz, c) => m.caja(x, y - dy / 2, z, dx, dy, dz, c, { abajo: true }); // faros, pilotos, matrículas
  for (const s of [1, -1]) { pega(x0 - 0.07, 0.62, s * 0.6, 0.14, 0.12, 0.27, [0.4, 0.42, 0.44]); pega(x1 + 0.1, 0.78, s * 0.66, 0.2, 0.17, 0.2, [0.3, 0.012, 0.01]); if (fino) { pega(F.luna[0] - 0.18, 0.98, s * (w + 0.07), 0.12, 0.12, 0.2, CHAPA); for (const x of [F.luna[0] - 0.26, -0.345, F.atras[0] + 0.34]) m.cuad(...(s > 0 ? [[x - 0.006, 0.36, w + 0.003], [x + 0.006, 0.36, w + 0.003], [x + 0.006, 0.88, w - 0.032], [x - 0.006, 0.88, w - 0.032]] : [[x + 0.006, 0.36, -w - 0.003], [x - 0.006, 0.36, -w - 0.003], [x - 0.006, 0.88, -w + 0.032], [x + 0.006, 0.88, -w + 0.032]]), NEGRO); for (const x of [-0.22, -1.0]) pega(x, 0.8, s * (w - 0.008), 0.17, 0.028, 0.03, BAJO); } }
  if (fino) { pega(x0 + 0.004, 0.42, 0, 0.03, 0.11, 0.52, [0.66, 0.66, 0.63]); pega(x1 - 0.004, 0.52, 0, 0.03, 0.11, 0.52, [0.66, 0.66, 0.63]); pega(x0 - 0.03, 0.56, 0, 0.09, 0.07, 0.8, NEGRO); pega(x0 - 0.02, 0.28, 0, 0.06, 0.1, 1.1, NEGRO); }
  return m;
}
export const lejano = () => { const m = new Malla(); m.caja(0, 0.22, 0, 4.1, 0.42, 1.74, BAJO, { ex: 1.01 }); m.caja(0, 0.64, 0, 4.14, 0.28, 1.74, CHAPA, { ex: 0.93, ez: 0.92 }); m.caja(-0.4, 0.92, 0, 2.7, 0.48, 1.56, LUNA, { ex: 0.6, ez: 0.78 }); m.caja(-0.4, 1.4, 0, 1.66, 0.04, 1.24, CHAPA); return m; };

/** Chapa barnizada: el color de debajo y, encima, el cielo y las casas de alrededor. */
export const chapa = () => material({
  vertexShader: COLOCA + 'attribute vec3 color; varying vec3 vP, vN, vC; varying float vAlto, vBarniz; void main() { vec3 p = position * iCol.a; vN = gira(normal); vP = gira(p) + iPos.xyz; vAlto = p.y; vBarniz = color.x < 0.0 ? 1.0 : color.b > color.r * 1.5 ? 2.0 : color.r > 0.2 ? 0.6 : 0.0; vC = color.x < 0.0 ? iCol.rgb * -color.x : color; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
  fragmentShader: /* glsl */`varying vec3 vP, vN, vC; varying float vAlto, vBarniz; void main() { vec3 N = normalize(vN), V = normalize(vP - cameraPosition), r = reflect(V, N); vec4 L = luzEn(vP, N); float polvo = smoothstep(0.75, 0.2, vAlto) * 0.45, da = dot(N, uSol) > 0.0 ? soleado(vP, N, vAlto, L) : 0.0; vec3 c = mix(vC, vec3(0.16, 0.145, 0.12), polvo * step(0.5, vBarniz) * 0.6); vec3 l = iluminaCon(c, vP, N, vAlto, L, da);
  if (vBarniz > 0.3) { float fr = (vBarniz > 1.5 ? 0.09 : 0.045) + 0.75 * pow(1.0 - max(-dot(V, N), 0.0), 4.0), g = max(dot(r, uSol), 0.0); l += (entorno(r) * min(fr, 0.8) * (0.45 + 0.55 * L.b) + uSolCol * da * (pow(g, 420.0) * 5.0 + pow(g, 40.0) * 0.05)) * min(vBarniz, 1.0) * (1.0 - polvo); }
  gl_FragColor = vec4(acaba(l, vP), 1.0);
  #include <colorspace_fragment>
}` });
