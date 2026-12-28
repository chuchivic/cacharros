// 5 a 8. La nave: la catedral, el primer salto, el clasificador y la trampilla. Azul oscuro, amarillo de seguridad y ríos de maletas de colores.
import * as THREE from 'three';
import { C, RIOS, material } from '../mundo.js';
import { Obra, solido, serie, marco, en, grupo, tabique, Letreros, rotulo, franjas } from '../obra.js';
import { guardas } from '../cinta.js';
import { SALTOS, ESCENAS, SALA_NAVE, PUERTA_SOL, PORTICOS, CRUCES, BANDEJAS, punto, medio, enD, azar, acota, suave } from '../pista.js';

import { LAZO } from '../ritmo.js';

const NADA = new THREE.Matrix4().makeScale(0, 0, 0), S1 = SALTOS[0], CIUDADES = ['VALDENUBES', 'COSTA PERDIDA', 'ISLA PELUSA', 'PUERTO LIRIO', 'VILLACIERZO'], TUYA = 3;
export const NAVE = (() => { const a = punto(SALA_NAVE), b = punto(PUERTA_SOL); let bajo = 1e9; for (let s = SALA_NAVE; s < PUERTA_SOL; s += 5) bajo = Math.min(bajo, punto(s).y); return { z0: a.z, z1: b.z, x0: -130, x1: 130, y0: bajo - 30, y1: a.y + 36, boca: a, sol: b }; })();
const senda = (z) => punto(enD(-z)); // por dónde vas a esa altura de la nave
/** ¿Está libre ese punto, o por ahí pasa el carrito? */
const libre = (x, y, z, m = 0) => { if (z > NAVE.z0 - 4 || z < NAVE.z1 + 4) return false; const p = senda(z); return Math.abs(x - p.x) > medio(enD(-z)) + 6 + m || y > p.y + 9 || y < p.y - 9; };

/** Pocas cintas y anchas: naves laterales a lo largo, puentes que cruzan y rampas que las unen. Cada una lleva su color. */
function cintas() {
  const { x0, x1, y0, y1, z0, z1 } = NAVE, L = [], R = [], D = z0 - z1;
  const echa = (a, b, ancho, largas) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.ceil(A.distanceTo(B) / 6); for (let i = 0; i <= n; i++) { const p = A.clone().lerp(B, i / n); if (!libre(p.x, p.y, p.z, ancho / 2) || p.y < y0 + 3 || p.y > y1 - 4) return; } if (largas && L.some((q) => q.largas && Math.abs(q.A.x - A.x) < 11 && Math.abs(q.A.y - A.y) < 9 && q.A.z > B.z && q.B.z < A.z)) return; L.push({ A, B, ancho, largas, k: L.length }); };
  for (let i = 0; i < 74; i++) { const x = (i % 2 ? 1 : -1) * [28, 62, 88, 112][Math.floor(azar(i) * 4)], za = z0 - 12 - azar(i + 400) * (D - 160), zb = Math.max(za - 170 - 240 * azar(i + 800), z1 + 8), d = -34 + 66 * azar(i + 1200); echa([x, senda(za).y + d, za], [x, senda(zb).y + d, zb], 7 + 3 * azar(i + 1600), true); }
  for (let k = 0, z = z0 - 76; z > z1 + 40; k++, z -= 144) { if (CRUCES.some((q) => Math.abs(punto(q.s).z - z) < 16)) continue; echa([x0 + 2, senda(z).y + (k % 2 ? -17 : 19), z], [x1 - 2, senda(z).y + (k % 2 ? -17 : 19), z], 9); }
  const zs = (punto(S1.s0).z + punto(S1.s1).z) / 2, ys = punto(S1.s1).y; for (const [i, d] of [-16, -38, -58].entries()) echa([x0 + 2, ys + d, zs + 70 - i * 48], [x1 - 2, ys + d, zs + 70 - i * 48], 10); // debajo del salto
  for (let i = 0; i < 9; i++) { const l = i % 2 ? 1 : -1, z = z0 - 120 - i * 170, y = senda(z).y; if (z < z1 + 120) break; echa([l * 120, y + 26, z], [l * 34, y - 14, z - 80], 7); }
  for (const { A, B, ancho, k } of L) { const l = A.distanceTo(B), n = Math.floor(l / 9.6), v = (3 + 3 * azar(k + 3000)) * (k % 2 ? 1 : -1); for (const f of [-0.24, 0.24]) for (let i = 0; i < n; i++) { const j = k * 97 + i + (f > 0 ? 5000 : 0); if (azar(j + 11) > 0.2) R.push({ A, B, l, u: (i + 0.5 * azar(j)) / n, v, z: azar(j + 7), lado: f * ancho, tono: azar(j + 3) < 0.72 ? RIOS[k % 7] : RIOS[(k + 1 + (j % 3)) % 7] }); } } return { L, R };
}
function rios(R) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), n = R.length, F = { aA: [], aB: [], aC: [], aT: [] }, c = new THREE.Color(); g.setIndex([...b.index.array].filter((_, i) => Math.floor(i / 6) !== 3)); g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal);
  R.forEach(({ A, B, l, u, v, z, lado, tono }, i) => { F.aA.push(A.x, A.y + 0.72, A.z, u); F.aB.push(B.x - A.x, B.y - A.y, B.z - A.z, v / l); F.aC.push(2.0 + 1.1 * z, 1.4 + 1.3 * azar(i), 3.0 + 2.2 * azar(i + 9), lado); c.set(tono); F.aT.push(c.r, c.g, c.b, 0); }); for (const k in F) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(F[k]), 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, material({ luz: 'tripas', vert: /* glsl */`attribute vec4 aA, aB, aC, aT; uniform float uRio; varying vec3 vN, vW, vC; void main(){ vec3 D = normalize(aB.xyz), X = normalize(cross(D, vec3(0.0, 1.0, 0.0))), Y = cross(X, D); float u = fract(aA.w + uRio * aB.w), k = min(1.0, min(u, 1.0 - u) * 40.0); vec3 p = position * aC.xyz * k; p.x += aC.w; vW = aA.xyz + aB.xyz * u + X * p.x + Y * p.y - D * p.z; vN = X * normal.x + Y * normal.y - D * normal.z; vC = aT.rgb; gl_Position = projectionMatrix * (viewMatrix * vec4(vW, 1.0)); }`, frag: 'varying vec3 vN, vW, vC; void main(){ gl_FragColor = vec4(revela(bruma(vC * (alumbra(normalize(vN)) * 1.35 + 0.25), cameraPosition, vW)), 1.0); }' })); m.name = 'ríos de maletas'; m.frustumCulled = false; m.renderOrder = 5; return m;
}
/** Focos: conos de luz que se suman; se apagan hacia abajo y hacia el borde. */
function focos(L) {
  const g = new THREE.CylinderGeometry(0.1, 1, 1, 14, 1, true).translate(0, -0.5, 0), M = new THREE.InstancedMesh(g, material({ luz: 'tripas', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vert: 'varying vec3 vN, vW; varying float vY; void main(){ vec4 q = instanceMatrix * vec4(position, 1.0); vW = q.xyz; vN = vec3(normal.x, 0.0, normal.z); vY = -position.y; gl_Position = projectionMatrix * (viewMatrix * q); }', frag: 'varying vec3 vN, vW; varying float vY; void main(){ vec3 v = vW - cameraPosition; float d = length(v), f = abs(dot(normalize(vN), normalize(vec3(v.x, 0.0, v.z)))); gl_FragColor = vec4(vec3(0.95, 0.80, 0.55) * f * f * (1.0 - vY) * 0.30 * exp(-d * uNie.w) * smoothstep(8.0, 40.0, d), 1.0); }' }), L.length); L.forEach((q, i) => M.setMatrixAt(i, new THREE.Matrix4().makeScale(11, 64, 11).setPosition(...q))); M.name = 'focos'; M.frustumCulled = false; M.renderOrder = 125; return M;
}

export function nave() {
  const { x0, x1, y0, y1, z0, z1, boca, sol } = NAVE, o = new Obra(), T = new Letreros(1024, 2048), F = [], W = x1 - x0, H = y1 - y0, D = z0 - z1, xc = (x0 + x1) / 2, yc = (y0 + y1) / 2, zc = (z0 + z1) / 2;
  o.plano(W, D, { en: [xc, y0, zc], giro: [-Math.PI / 2, 0, 0], color: 0x0f1a33 }).plano(W, D, { en: [xc, y1, zc], giro: [Math.PI / 2, 0, 0], color: C.noche }).plano(D, H, { en: [x0, yc, zc], giro: [0, Math.PI / 2, 0], color: C.hierro }).plano(D, H, { en: [x1, yc, zc], giro: [0, -Math.PI / 2, 0], color: C.hierro });
  const c = Math.cos(boca.a), w = medio(SALA_NAVE) + 1.1; tabique(o, z0, [x0, x1, y0, y1], [boca.x - w, boca.x + w, boca.y - 0.55 / c, boca.y + 3.4 / c], C.hierro, -1); for (const l of [-1, 1]) o.caja(0.9, 6.4, 1.2, { en: [boca.x + l * (w + 0.45), boca.y + 1.6, z0 - 0.4], color: C.seguridad }); o.caja(w * 2 + 1.8, 0.9, 1.2, { en: [boca.x, boca.y + 5, z0 - 0.4], color: C.seguridad });
  tabique(o, z1, [x0, x1, y0, y1], [sol.x - 3.9, sol.x + 3.9, sol.y - 0.6, sol.y + 5.2], C.hierro); for (const l of [-1, 1]) o.caja(0.8, 7, 1.4, { en: [sol.x + l * 4.35, sol.y + 2.3, z1 + 0.3], color: C.acero }); franjas(o, [sol.x, sol.y + 5.7, z1 + 0.3], 9.5, 0.9, 1.4, 12);
  // columnas y arcos: bajan contigo, y dan la medida de la nave
  const cerca = (z) => CRUCES.some((q) => Math.abs(punto(q.s).z - z) < 7);
  for (let k = 0, z = z0 - 40; z > z1 + 20; k++, z -= 72) {
    const p = senda(z), b = Math.min(p.y + 20, y1 - 32), Z = cerca(z) ? z - 9 : z;
    for (const l of [-1, 1]) {
      o.caja(5, H, 5, { en: [l * 46, yc, Z], color: C.acero }).caja(6.4, 3, 6.4, { en: [l * 46, b, Z], color: C.claro }).caja(5.5, 4, 5.5, { en: [l * 46, p.y - 2, Z], color: C.seguridad }).caja(4, H, 4, { en: [l * 127, yc, Z], color: C.acero });
      const arco = [[46, 0], [38, 13], [24, 22.5], [0, 30]]; for (let i = 0; i < 3; i++) o.barra([l * arco[i][0], b + arco[i][1], Z], [l * arco[i + 1][0], b + arco[i + 1][1], Z], 1.5, { color: C.claro }, 6); const f = [[46, 0], [66, 17], [92, 17], [126, 0]]; for (let i = 0; i < 3; i++) o.barra([l * f[i][0], b + f[i][1], Z], [l * f[i + 1][0], b + f[i + 1][1], Z], 1.2, { color: C.acero }, 6);
      if (k % 2) { const y = b + 19; o.caja(5, 0.8, 5, { en: [l * 29.5, y, Z], color: 0xffe2b4, emite: 1.3 }); F.push([l * 29.5, y - 0.6, Z]); } else o.caja(7, 0.5, 2.4, { en: [l * 86, b + 12, Z], color: 0xffd9a8, emite: 1.0 });
    }
    for (const x of [-90, -20, 20, 90]) o.caja(3, 0.3, 16, { en: [x, y0 + 0.4, Z + 36], color: 0x3f7fc0, emite: 0.5 }); // guías en el fondo
  }
  for (const l of [-1, 1]) for (let i = 0; i < D / 30 - 1; i++) for (let j = 0; j < 10; j++) if (azar(i * 31 + j * 7 + l * 1000 + 5000) < 0.34) o.plano(6, 3, { en: [l * 129.6, y0 + 12 + j * 22, z0 - 20 - i * 30], giro: [0, -l * Math.PI / 2, 0], color: 0xffb37a, emite: 0.55 }); // despachos encendidos
  // tu cinta: guardas, pilares y pórticos
  const g = { color: C.acero }; guardas(o, SALA_NAVE, S1.s0, g); guardas(o, S1.s1 - 2, PUERTA_SOL, g); for (const [a, b] of [[SALA_NAVE + 30, S1.s0 - 4], [S1.s1 + 3, PUERTA_SOL - 8]]) for (let s = a; s < b; s += 62) { const p = punto(s), h = p.y - y0 - 0.8; o.caja(2.2, h, 2.2, { en: [p.x, y0 + h / 2, p.z], color: C.hierro }); }
  let ciudad = 0; for (const s of PORTICOS) {
    const m = medio(s) + 1.1, q = new Obra(), M = marco(s, 0), k = { color: C.claro }; for (const l of [-1, 1]) { q.caja(0.55, 6.4, 0.6, { ...k, en: [l * m, 2.5, 0] }); for (const y of [0.4, 1.5]) q.caja(0.62, 0.5, 0.67, { en: [l * m, y, 0], color: C.seguridad }); } q.caja(m * 2 + 0.55, 0.5, 0.6, { ...k, en: [0, 5.6, 0] });
    if (s < S1.s1) q.caja(m * 1.1, 0.10, 0.25, { en: [0, 5.29, 0], color: 0xffe2b4, emite: 1.1 });
    else { // salidas del clasificador: un cartel y una rampa que se va por su lado. La tuya, a la derecha y de largo
      const i = ciudad++, tu = i === TUYA, l = tu || i % 2 === 0 ? 1 : -1, a = tu ? 8.6 : 6.4, b = tu ? 2.8 : 2.0, cx = l * (m + 0.6 + a / 2 - (tu ? 1.4 : 0.8)); q.caja(a + 0.6, 0.4, 0.4, { en: [cx, 5.85, 0], color: C.claro }); q.caja(a + 0.3, b + 0.3, 0.2, { en: [cx, 6.1 + b / 2, 0.05], color: C.hondo }); T.pon(M.clone().multiply(en(cx, 6.1 + b / 2, 0.17)), a, b, tu ? 100 : 80, rotulo(tu ? '#e2603c' : '#16366e', '#fff8ea', CIUDADES[i] + (l > 0 ? '  ›' : ''), tu ? 'NUB 407 · POR AQUÍ' : ['NUB 118', 'NUB 262', 'NUB 330', '', 'NUB 551'][i]));
      const G = marco(s - 6, 0), L = 46; o.mete(new Obra().caja(L, 0.6, 5, { en: [l * L / 2, 0, 0], color: C.goma }).caja(L, 1.1, 0.4, { en: [l * L / 2, 0.1, 2.7], color: tu ? C.coral : C.acero, emite: tu ? 0.25 : 0 }).caja(L, 1.1, 0.4, { en: [l * L / 2, 0.1, -2.7], color: tu ? C.coral : C.acero, emite: tu ? 0.25 : 0 }), G.multiply(new THREE.Matrix4().makeTranslation(l * (medio(s) + 0.6), -0.5, 0)).multiply(new THREE.Matrix4().makeRotationZ(-l * 0.34)));
    } o.mete(q, M);
  }
  T.pon(marco(PORTICOS.filter((s) => s < S1.s0).at(-1), 0).multiply(en(0, 6.9, 0.36)), 7.4, 1.9, 100, rotulo('#b98420', '#1b1d22', 'FIN DE LA CINTA', 'disculpen las molestias'));
  // el clasificador: el carril cerrado, en rojo; el libre, en verde; y encima, un aspa o una flecha que se ven desde lejos
  let aspa = null, flecha = null; const panel = (x, w, h, si) => { x.fillStyle = '#0b1020'; x.fillRect(0, 0, w, h); x.strokeStyle = si ? '#3dff94' : '#ff3350'; x.lineWidth = w * 0.13; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); if (si) { x.moveTo(w * 0.5, h * 0.16); x.lineTo(w * 0.5, h * 0.82); x.moveTo(w * 0.24, h * 0.56); x.lineTo(w * 0.5, h * 0.84); x.lineTo(w * 0.76, h * 0.56); } else { x.moveTo(w * 0.24, h * 0.22); x.lineTo(w * 0.76, h * 0.78); x.moveTo(w * 0.76, h * 0.22); x.lineTo(w * 0.24, h * 0.78); } x.stroke(); };
  for (const q of BANDEJAS) {
    const s = q.s + 4, m = medio(s) + 0.9, M = marco(s, 0), P = new Obra(); for (const l of [-1, 1]) P.caja(0.3, 5.2, 0.3, { en: [l * m, 1.9, 0], color: C.hierro }).caja(2.9, 2.3, 0.2, { en: [l * 2.5, 4.55, 0.05], color: C.hondo }); P.caja(m * 2, 0.3, 0.3, { en: [0, 4.4, -0.22], color: C.hierro }); o.mete(P, M);
    for (const l of [-1, 1]) { const N = M.clone().multiply(en(l * 2.5, 4.55, 0.17)); if (l === q.lado) { if (aspa) T.repite(N, 2.7, 2.1, aspa); else aspa = T.pon(N, 2.7, 2.1, 90, (x, w, h) => panel(x, w, h, false)); } else if (flecha) T.repite(N, 2.7, 2.1, flecha); else flecha = T.pon(N, 2.7, 2.1, 90, (x, w, h) => panel(x, w, h, true)); }
    const carril = (l, a, b, color) => o.barre(q.s - 44, q.s - 1.5, (r) => { const e = medio(r) - b; return l > 0 ? [[a, 0.04], [e, 0.04]] : [[-e, 0.04], [-a, 0.04]]; }, { color }); carril(q.lado, 0.5, 0.35, 0xa8203c); carril(-q.lado, 1.8, 1.7, 0x23a866);
  }
  for (const q of CRUCES) { const p = punto(q.s), m = medio(q.s), L = 60; for (const l of [-1, 1]) { o.caja(L, 0.35, 2.2, { en: [p.x + l * (m + 0.4 + L / 2), p.y + 0.22, p.z], color: C.goma }); for (const e of [-1, 1]) o.caja(L, 0.42, 0.24, { en: [p.x + l * (m + 0.4 + L / 2), p.y + 0.42, p.z + e * 1.22], color: C.seguridad }); } }
  // el borde roto: franjas de peligro, chapas dobladas, guardas arrancadas y cables al vacío
  for (const [s, d] of [[S1.s0 - 1.0, 1.1], [S1.s1 + 1.6, 1.4]]) { const m = medio(s); o.mete(franjas(new Obra(), [0, 0.02, 0], m * 2 - 0.4, 0.05, d, 12), marco(s, 0)); }
  { const e = punto(S1.s0), m = medio(S1.s0), M = marco(S1.s0, 0), b = new Obra(); b.caja(m * 2 + 0.4, 0.46, 0.3, { en: [0, -0.30, 0.1], color: C.hierro }); for (let i = 0; i < 9; i++) { const a = m * 2 / 9, l = 0.7 + 2.2 * azar(i + 60), g = -0.15 - 0.95 * azar(i + 70); b.pon(new THREE.BoxGeometry(a * 0.9, 0.14, l), { en: [(i - 4) * a, -0.14 + Math.sin(g) * l / 2, -Math.cos(g) * l / 2], giro: [g, 0, 0.25 * (azar(i + 80) - 0.5)], color: i % 3 ? C.goma : C.acero }); }
    for (const l of [-1, 1]) b.barra([l * (m + 0.1), 0.15, 0], [l * (m + 0.7), 0.5, -2.6], 0.14, { color: C.acero }).barra([l * (m + 0.7), 0.5, -2.6], [l * (m + 2.0), -0.6, -4.2], 0.14, { color: C.acero }).bola(0.28, { en: [l * (m + 0.1), 0.62, 0.5], color: 0xff5a3c, emite: 1.6 }, 8); for (let i = 0; i < 5; i++) b.barra([(i - 2) * 1.7, -0.4, 0], [(i - 2) * 1.7 + azar(i) - 0.5, -7 - 9 * azar(i + 5), -0.8 - azar(i + 9)], 0.06, { color: C.seguridad }, 5); o.mete(b, M);
    o.pon(new THREE.BoxGeometry(9, 0.8, 30), { en: [e.x + 3, y0 + 9, e.z - 60], giro: [0.5, 0.4, 0.12], color: C.acero }).pon(new THREE.BoxGeometry(9, 0.8, 18), { en: [e.x - 9, y0 + 5, e.z - 95], giro: [-0.35, -0.5, 0], color: C.hierro }); // lo que falta, en el fondo
    const f = punto(S1.s1 - 2); o.mete(new Obra().caja(medio(S1.s1 - 2) * 2 + 0.4, 0.46, 0.3, { en: [0, -0.30, -0.1], color: C.seguridad }), marco(S1.s1 - 2, 0)); }
  // cintas, ríos y focos
  const { L, R } = cintas(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), u = new Obra().caja(0.88, 1, 1, { color: C.goma }); for (const l of [-1, 1]) u.caja(0.06, 1.7, 1, { en: [l * 0.47, 0.15, 0], color: 0xffffff }); const hechas = serie(u.geometria(), solido({ luz: 'tripas', tinte: true }), L.map(({ A, B, ancho, k }) => ({ m: M.compose(A.clone().lerp(B, 0.5), Q.setFromUnitVectors(new THREE.Vector3(0, 0, -1), B.clone().sub(A).normalize()), new THREE.Vector3(ancho, 1.2, A.distanceTo(B))).clone(), tinte: [C.acero, C.claro, 0x2f7f92, 0x5a5fa8][k % 4] })), 'cintas'); hechas.frustumCulled = false;
  const casco = o.malla('nave', solido({ luz: 'tripas' })); casco.renderOrder = 6; hechas.renderOrder = 4; return grupo('nave', casco, hechas, rios(R), T.malla('carteles de la nave', 'tripas'), focos(F));
}

/** El túnel de vuelta del modo frenético: tapa la trampilla en la primera vuelta. Dentro está todo negro. */
export function lazo() {
  const o = new Obra(), T = new Letreros(1024, 256), fin = LAZO.sale + 12, W = (s) => medio(s) + 1.1, H = 5.4, m = W(LAZO.boca), M = marco(LAZO.boca, 0), q = new Obra(), k = { color: C.acero };
  o.barre(LAZO.boca, fin, (s) => [[-W(s), -0.56], [W(s), -0.56], [W(s), H], [-W(s), H], [-W(s), -0.56]], { color: C.hierro }); o.mete(new Obra().plano(2 * W(fin) + 1, H + 2, { en: [0, H / 2, 0], color: C.noche }), marco(fin, 0));
  for (const l of [-1, 1]) q.caja(7, H + 6, 0.8, { ...k, en: [l * (m + 3.5), H / 2 + 1.4, 0] }).caja(0.7, H + 0.5, 1.2, { en: [l * (m + 0.2), H / 2 - 0.4, 0.2], color: C.seguridad }); q.caja(m * 2, 4.6, 0.8, { ...k, en: [0, H + 2.1, 0] }); franjas(q, [0, H + 0.2, 0.2], m * 2 + 1, 0.8, 1.2, 12); o.mete(q, M);
  T.pon(M.clone().multiply(en(0, H + 2.4, 0.46)), 13, 2.9, 76, rotulo('#7a1f4a', '#fff8ea', 'DEVUELTO AL REMITENTE', 'dé otra vuelta, por favor')); return grupo('túnel de vuelta', o.malla('túnel de vuelta', solido({ luz: 'tripas', side: THREE.DoubleSide })), T.malla('cartel del túnel de vuelta', 'tripas'));
}
/** Lo que sólo está en la segunda vuelta: los carteles. */
export function otraVez() {
  const T = new Letreros(1024, 512), P = PORTICOS.filter((s) => s > ESCENAS.catedral.s0 && s < S1.s0), pon = (s, w, h, px, ...r) => { const M = marco(s, 0), y = 5.9 + h / 2; T.pon(M.clone().multiply(en(0, y, 0.40)), w, h, px, rotulo(...r)); };
  pon(P[0], 15, 4.2, 66, '#7a1f4a', '#fff8ea', 'OTRA VEZ USTED', 'le echábamos de menos'); pon(P[4], 13, 3, 70, '#7a1f4a', '#fff8ea', 'YA CASI ES DE LA CASA', 'pida su taquilla'); return T.malla('carteles de la segunda vuelta', 'tripas');
}

/** Maleta de pie, con la base en y = 0 y de tamaño 1×1×1. brilla: para que destaque. */
const maletaUno = (brilla = 0) => new Obra().blanda(1, 0.86, 1, 0.09, { en: [0, 0.49, 0], color: 0xffffff, emite: brilla }, 2).caja(1.02, 0.03, 1.02, { en: [0, 0.34, 0], color: C.hondo }).caja(1.02, 0.03, 1.02, { en: [0, 0.66, 0], color: C.hondo }).caja(0.4, 0.05, 0.12, { en: [0, 0.97, 0], color: C.hondo }).caja(0.7, 0.07, 0.5, { en: [0, 0.035, 0], color: C.hondo });

/** Todo lo suelto de tu cinta: las que se apartan, las que cruzan de lado, y las bandejas del clasificador con su carga. */
export class Sueltas {
  constructor(n) {
    this.vienen = serie(maletaUno(0.32).geometria(), solido({ tinte: true, brillo: 0.25 }), Array.from({ length: n }, () => ({ m: NADA, tinte: C.golpe })), 'maletas');
    const piezas = CRUCES.flatMap((q) => q.piezas.map((d) => ({ q, d }))), carga = BANDEJAS.flatMap((q, k) => [0, 1, 2].map((i) => ({ q, k, i }))); this.piezas = piezas; this.carga = carga;
    this.otras = serie(maletaUno().geometria(), solido({ tinte: true, luz: 'tripas' }), [...piezas, ...carga].map((_, i) => ({ m: NADA, tinte: RIOS[i % 7] })), 'maletas de paso');
    const b = new Obra().blanda(1, 0.09, 2.6, 0.03, { en: [0, 0, 0], color: 0xffffff }, 1).caja(0.96, 0.52, 0.2, { en: [0, -0.3, 1.1], color: 0xffffff, emite: 0.35 }).caja(0.96, 0.09, 0.04, { en: [0, -0.2, 1.22], color: C.blanco, emite: 0.3 }).caja(1, 0.16, 0.08, { en: [0, 0.08, 1.26], color: C.hondo }).caja(1, 0.16, 0.08, { en: [0, 0.08, -1.26], color: C.hondo }); this.bandejas = serie(b.geometria(), solido({ tinte: true, luz: 'tripas' }), BANDEJAS.map(() => ({ m: NADA, tinte: C.corta })), 'bandejas');
    for (const m of [this.vienen, this.otras, this.bandejas]) m.frustumCulled = false; this.grupo = grupo('sueltas', this.vienen, this.otras, this.bandejas); this.M = new THREE.Matrix4(); this.G = new THREE.Matrix4(); this.E = new THREE.Euler();
  }
  actualiza(V) {
    const { M, G, E } = this, s = V.s, lista = V.maletas.lista; let n = 0; // sólo se dibujan las que están en juego
    for (const q of lista) { if (q.e === 'lejos' || q.e === 'fuera') continue; marco(q.sm, q.x + (q.e === 'viene' ? q.lat : 0), Math.max(q.h, -60) + q.m.al / 2, M); G.makeRotationFromEuler(E.set(...q.giro)); M.multiply(G).multiply(G.makeTranslation(0, -q.m.al / 2 * q.esc, 0)).scale(new THREE.Vector3(q.m.an, q.m.al, q.m.fo).multiplyScalar(q.esc)); this.vienen.setMatrixAt(n++, M); } this.vienen.count = n; this.vienen.instanceMatrix.needsUpdate = true; this.vienen.visible = n > 0;
    this.piezas.forEach(({ q, d }, i) => { const f = q.s - s, x = q.lado * 0.24 * (d - f); if (f > 260 || f < -40 || Math.abs(x) > 58) { this.otras.setMatrixAt(i, NADA); return; } const p = punto(q.s); this.otras.setMatrixAt(i, M.makeScale(0.75, 0.6, 0.5).setPosition(p.x + x, p.y + 0.42, p.z + (i % 3 - 1) * 0.35)); });
    this.carga.forEach(({ q, k, i }, j) => { const n = this.piezas.length + j, f = q.s - s; if (f > 280 || f < -30) { this.otras.setMatrixAt(n, NADA); return; } const u = suave(78 - i * 12, 14 - i * 6, f), m = medio(q.s), x = q.lado * (1.3 + i * 1.15 + u * 9), h = 0.95 - Math.max(0, Math.abs(x) - m) ** 2 * 0.22 - 0.35 * u; marco(q.s, x, h, M); this.otras.setMatrixAt(n, M.multiply(G.makeRotationZ(-q.lado * u * 2.2)).scale(new THREE.Vector3(0.85, 0.7, 0.6))); });
    BANDEJAS.forEach((q, k) => { const f = q.s - s; if (f > 300 || f < -40) { this.bandejas.setMatrixAt(k, NADA); return; } const m = medio(q.s) - 0.15, w = m - q.dentro, u = V.hechos.has('bandeja' + k) ? 0 : suave(78, 22, f); marco(q.s, q.lado * (q.dentro + w / 2), V.hechos.has('bandeja' + k) ? 0.09 : 0.62 + 0.45 * u, M); this.bandejas.setMatrixAt(k, M.multiply(G.makeRotationZ(-q.lado * 0.30 * u)).scale(new THREE.Vector3(w, 1, 1))); });
    this.otras.instanceMatrix.needsUpdate = this.bandejas.instanceMatrix.needsUpdate = true; this.otras.visible = s > SALA_NAVE - 60 && s < PUERTA_SOL; this.bandejas.visible = s > S1.s0 - 40 && s < PUERTA_SOL;
  }
}

/** La trampilla: dos hojas que se abren hacia fuera, con la rendija de sol en medio. */
export function hojas() {
  return [-1, 1].map((l) => { const g = new THREE.Group(), o = new Obra(), sol = { color: 0xffa24a, emite: 3 }; g.position.set(NAVE.sol.x + l * 3.9, NAVE.sol.y + 2.3, NAVE.z1 - 0.3); o.caja(3.72, 5.7, 0.14, { en: [-l * 1.94, 0, 0], color: C.acero }); for (const y of [-1.7, 1.7]) o.caja(3.3, 0.3, 0.2, { en: [-l * 1.9, y, 0.03], color: C.claro }); o.mete(franjas(new Obra(), [0, 0, 0], 3.3, 0.5, 0.2, 6), new THREE.Matrix4().makeTranslation(-l * 1.9, 0, 0.03)); o.caja(0.12, 5.9, 0.05, { ...sol, en: [-l * 3.86, 0, 0] }).caja(3.8, 0.10, 0.05, { ...sol, en: [-l * 1.94, 2.9, 0] }).caja(3.8, 0.10, 0.05, { ...sol, en: [-l * 1.94, -2.9, 0] }); g.add(o.malla('trampilla', solido({ luz: 'tripas' }))); return { g, l }; });
}
