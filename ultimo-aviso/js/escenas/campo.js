// 8 y 9. Fuera, al atardecer: la ladera, la pista dorada, el avión y el señalero.
import * as THREE from 'three';
import { C, material } from '../mundo.js';
import { Obra, solido, serie, marco, persona, en, grupo, tabique, Letreros, rotulo, lienzo, letra, nube, cartel, franjas } from '../obra.js';
import { tira, asfalto } from '../cinta.js';
import { ESCENAS, SALTOS, FIN_ASFALTO, PISTA, punto, enD, enT, azar, acota, suave } from '../pista.js';
import { NAVE } from './nave.js';

const S2 = SALTOS[1], X9 = punto(PISTA.largo).x, ANCHO = 14, BORDE = ANCHO + 0.2, YG = -0.12, PIANO = enT(ESCENAS.pista.t0 + 3.4);
const CAE = S2.s1 - 6, ZC = NAVE.z1 - 4, ZA = punto(CAE).z, ZF = punto(ESCENAS.pista.s0 + 235).z; // el muro de la nave, donde se aterriza y donde acaba la cuesta

/** Altura del terreno. dx: metros desde el eje de la pista. */
function altura(dx, z) {
  const p = punto(enD(-z)).y, a = Math.abs(dx), u = acota((ZC - z) / (ZC - ZA), 0, 1), centro = z > ZA ? (NAVE.sol.y - 6) * (1 - u) + (punto(CAE).y - 0.13) * u - 20 * Math.sin(Math.PI * u) : p - 0.13, k = suave(ZF, ZF + 140, z);
  const cae = 1 - suave(BORDE, 210 + 50 * Math.sin(z * 0.011 + (dx > 0 ? 1 : 3)), a), loma = (7 * Math.sin(z * 0.021 + dx * 0.017) + 5 * Math.sin(dx * 0.041 - z * 0.013)) * suave(20, 90, a) * suave(880, 520, a) * k; return Math.max(YG, YG + (centro - YG) * cae + Math.max(0, loma + 5 * k * suave(30, 120, a) * suave(880, 500, a)));
}
function ladera(o) {
  const X = [BORDE, 22, 34, 52, 78, 112, 155, 210, 290, 400, 560, 900], Z = []; for (let i = 0; i <= 12; i++) Z.push(ZC + (ZA - ZC) * i / 12); for (let z = ZA - 10; z > ZF; z -= 10) Z.push(z); Z.push(ZF);
  const cx = [...X.map((x) => -x).reverse(), ...X], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), q = (x, z, v) => v.set(X9 + x, altura(x, z), z), tonos = [C.hierba, 0x857f3a, 0x978f44, C.monte, C.tierra].map((h) => new THREE.Color(h));
  const cara = (k) => { n.crossVectors(b.clone().sub(a), t.copy(c).sub(a)).normalize(); const m = o.p.length / 3, f = n.y < 0.86 ? tonos[4] : tonos[Math.floor(azar(k) * 4)]; for (const v of [a, b, c]) { o.p.push(v.x, v.y, v.z); o.n.push(n.x, n.y, n.z); o.c.push(f.r, f.g, f.b, 0); } o.i.push(m, m + 1, m + 2); };
  for (let i = 0; i < Z.length - 1; i++) for (let j = 0; j < cx.length - 1; j++) { if (j === X.length - 1 && Z[i] <= ZA + 0.01) continue; const [x0, x1, z0, z1] = [cx[j], cx[j + 1], Z[i], Z[i + 1]]; q(x0, z0, a); q(x1, z0, b); q(x1, z1, c); cara(i * 50 + j); q(x1, z1, b); q(x0, z1, c); cara(i * 50 + j + (azar(i * 9 + j) < 0.5 ? 0 : 7000)); } // en el centro, desde donde se aterriza, el suelo es el asfalto
  o.plano(BORDE * 2, 0.6, { en: [X9, punto(CAE).y - 0.36, ZA + 0.02], color: C.cemento });
  const pino = (x, z, h) => { const y = altura(x, z); o.tubo(0.3, 0.4, 2, { en: [X9 + x, y + 0.8, z], color: 0x5a3f28 }, 5); for (const [k, r] of [[0.32, 0.30], [0.62, 0.22]]) o.pon(new THREE.ConeGeometry(h * r, h * 0.55, 6), { en: [X9 + x, y + h * (k + 0.12), z], color: azar(x * 7 | 0) < 0.5 ? C.pino : 0x4a6038 }); };
  for (let i = 0; i < 90; i++) { const l = i % 2 ? 1 : -1; pino(l * (32 + 330 * azar(i + 1) ** 1.6), ZC - 20 - (ZC - ZF - 10) * azar(i + 101), 8 + 8 * azar(i + 201)); } for (let i = 0; i < 34; i++) pino((i % 2 ? 1 : -1) * (70 + 200 * azar(i + 401)), ZF - 60 - 640 * azar(i + 431), 7 + 6 * azar(i + 461));
}

export function fuera() {
  const o = new Obra(), T = new Letreros(1024, 256), sol = NAVE.sol, L = 5200, plano = (x0, x1, za, zb, color = C.hierba) => o.plano(x1 - x0, za - zb, { en: [(x0 + x1) / 2, YG, (za + zb) / 2], giro: [-Math.PI / 2, 0, 0], color });
  ladera(o); for (const l of [-1, 1]) { plano(...[X9 + l * 900, X9 + l * L].sort((a, b) => a - b), ZC, ZF); plano(...[X9 + l * BORDE, X9 + l * 46].sort((a, b) => a - b), ZF, ZC - L, 0xa39a4c); plano(...[X9 + l * 46, X9 + l * L].sort((a, b) => a - b), ZF, ZC - L); } plano(X9 - BORDE, X9 + BORDE, punto(FIN_ASFALTO).z, ZC - L, C.cemento); // nunca dos suelos a la vez
  // el edificio del que se sale
  tabique(o, ZC, [-900, 900, YG, 262], [sol.x - 4.2, sol.x + 4.2, sol.y - 0.9, sol.y + 5.6], C.cemento, -1); for (const x of [-4.05, 4.05]) o.caja(0.3, 6.6, 3.4, { en: [sol.x + x, sol.y + 2.3, ZC + 2], color: C.acero }); o.caja(8.4, 0.3, 3.4, { en: [sol.x, sol.y + 5.45, ZC + 2], color: C.acero }).caja(8.4, 0.3, 3.4, { en: [sol.x, sol.y - 0.75, ZC + 2], color: C.acero });
  for (const [y, c] of [[84, C.barro], [120, C.nube], [156, C.barro]]) o.caja(1800, 5, 1, { en: [0, y, ZC - 0.6], color: c });
  franjas(o, [sol.x, sol.y + 6.3, ZC - 0.5], 11, 0.8, 1, 12); for (const l of [-1, 1]) o.caja(1.2, 7.6, 1, { en: [sol.x + l * 4.9, sol.y + 2.1, ZC - 0.5], color: C.crema });
  for (let i = 0; i < 26; i++) { const x = -860 + i * 69, h = 150 + 100 * azar(i + 11); if (Math.abs(x - sol.x) > 40) { o.caja(40, h, 26, { en: [x, h / 2, ZC - 13], color: [C.crema, C.arena, C.barro][i % 3] }); for (let j = 0; j < 4; j++) o.caja(30, 3, 0.6, { en: [x, h - 14 - j * 16, ZC - 26.2], color: 0x3a4a6a }); } } T.pon(en(sol.x, sol.y + 26, ZC - 0.6, Math.PI), 56, 10, 14, rotulo('#12808a', '#f4efe4', 'AEROPUERTO DE VILLACIERZO', 'gracias por su paciencia'));
  // la pista: cantos, luces largas y umbral verde
  const canto = (l) => o.barre(CAE, FIN_ASFALTO - 0.05, () => (l < 0 ? [[-BORDE, -0.6], [-BORDE, -0.03], [-ANCHO, -0.03]] : [[ANCHO, -0.03], [BORDE, -0.03], [BORDE, -0.6]]), { color: C.cemento }); canto(-1); canto(1);
  for (let s = CAE + 30; s < FIN_ASFALTO - 40; s += 60) for (const l of [-1, 1]) o.mete(new Obra().caja(0.5, 0.22, 14, { en: [0, 0.13, 0], color: 0xffd9a0, emite: 2.2 }), marco(s, l * 13.55)); for (let i = 0; i < 10; i++) o.mete(new Obra().caja(1.4, 0.05, 0.5, { en: [0, 0.03, 0], color: C.libre, emite: 1 }), marco(PIANO - 5, (i - 4.5) * 2.6));
  o.mete(franjas(new Obra(), [0, 0.03, 0], ANCHO * 2 - 1, 0.06, 2.4, 14), marco(CAE + 2, 0)); for (const l of [-1, 1]) for (const k of [0, 1]) o.mete(new Obra().barra([0, -1, 0], [0, 7 - k * 2, 0], 0.22, { color: C.blanco }).bola(0.8, { en: [0, 7 - k * 2, 0], color: 0xff6a2c, emite: 1 }, 10), marco(CAE + 3 + k * 40, l * (BORDE + 1.2))); // dónde se cae
  // hangares, torre y montes
  for (let i = 0; i < 40; i++) { const l = i % 2 ? 1 : -1, x = X9 + l * (100 + 480 * azar(i + 300)), z = ZF - 120 - 1250 * azar(i + 340), h = 7 + 15 * azar(i + 380), w = 34 + 50 * azar(i + 420), d = 25 + 45 * azar(i + 460); o.caja(w, h, d, { en: [x, h / 2, z], color: [C.crema, C.barro, C.nubeclaro, C.arena][i % 4] }).caja(w * 1.03, 1, d * 1.03, { en: [x, h + 0.2, z], color: C.hierro }).caja(w * 0.7, h * 0.5, 0.6, { en: [x, h * 0.27, z + d / 2], color: i % 3 ? 0x4a5672 : 0xffc890, emite: i % 3 ? 0 : 0.7 }); }
  { const x = X9 + 78, z = -2905; o.tubo(3.2, 4.6, 34, { en: [x, 17, z], color: C.crema }, 12).tubo(7, 4.2, 4, { en: [x, 36, z], color: C.barro }, 12).tubo(7.6, 6.6, 4, { en: [x, 40, z], color: 0xffc890, emite: 0.6 }, 12).tubo(8, 8, 0.9, { en: [x, 42.4, z], color: C.hierro }, 12).barra([x, 42, z], [x, 52, z], 0.25, { color: C.corta }); }
  for (let i = 0; i < 22; i++) { const a = (i / 21 - 0.5) * 2.8, r = 3300 + 500 * (i % 2); o.pon(new THREE.ConeGeometry(480 + 420 * azar(i + 520), 200 + 300 * azar(i + 540), 6), { en: [Math.sin(a) * r, 40, ZC - 1000 - Math.cos(a) * r * 0.95], color: i % 2 ? 0x3d2f66 : 0x5a3f70 }); }
  const casco = o.malla('ladera y campo', solido({ luz: 'fuera' })); casco.renderOrder = 20; return grupo('fuera', casco, T.malla('rótulo del aeropuerto', 'fuera'), tira(CAE, FIN_ASFALTO - 0.05, () => ANCHO, asfalto(PIANO), 'asfalto'));
}

/** Un avión: el ala queda en z = 0. cola, motor y panza: sus colores. */
export function aeroplano({ cola = C.nube, panza = C.nube, claro = C.nubeclaro } = {}) {
  const o = new Obra(), b = { color: C.blanco }, y = 4.5; o.tubo(2, 2, 26, { ...b, en: [0, y, 0], giro: [Math.PI / 2, 0, 0] }, 24).pon(new THREE.SphereGeometry(2, 24, 12), { ...b, en: [0, y, -13], escala: [1, 1, 2.1] }).tubo(2, 0.5, 11, { ...b, en: [0, y + 0.7, 18.3], giro: [-Math.PI / 2 - 0.13, 0, 0] }, 24).blanda(2.6, 0.9, 23, 0.4, { en: [0, y - 1.78, 0], color: panza }, 2).caja(2.3, 0.5, 0.5, { en: [0, y + 0.85, -15.9], giro: [0.55, 0, 0], color: C.hondo });
  for (const l of [-1, 1]) {
    o.pon(new THREE.BoxGeometry(17, 0.42, 5.2), { en: [l * 9.6, y + 0.2, 1], giro: [0, -l * 0.28, l * 0.085], color: 0xcfd3da }).pon(new THREE.BoxGeometry(0.3, 2.0, 2.2), { en: [l * 17.9, y + 1.9, 3.6], giro: [0.35, 0, -l * 0.2], color: cola }).tubo(1.15, 1.0, 3.6, { en: [l * 6, 2.55, -1.6], giro: [Math.PI / 2, 0, 0], color: cola }, 18).tubo(1.2, 1.2, 0.35, { en: [l * 6, 2.55, -3.3], giro: [Math.PI / 2, 0, 0], color: 0xe6e8ec }, 18).tubo(0.95, 0.95, 0.1, { en: [l * 6, 2.55, -3.47], giro: [Math.PI / 2, 0, 0], color: C.hondo }, 18).tubo(0.72, 0.72, 0.1, { en: [l * 6, 2.55, 0.22], giro: [Math.PI / 2, 0, 0], color: 0xf0450c, emite: 0.35 }, 14).caja(0.3, 1.1, 2, { en: [l * 6, 3.75, -0.7], color: claro }).caja(7, 0.24, 2.4, { en: [l * 3.6, y + 1.3, 21.5], giro: [0, -l * 0.3, 0], color: claro }).tubo(0.55, 0.55, 0.5, { en: [l * 2.4, 0.55, 2.5], giro: [0, 0, Math.PI / 2], color: C.hondo }, 14).barra([l * 2.3, 0.6, 2.5], [l * 2, 3, 2.5], 0.14, { color: C.claro });
  }
  o.caja(0.34, 6.4, 3.8, { en: [0, y + 4.6, 21], giro: [0.42, 0, 0], color: cola }).tubo(0.38, 0.38, 0.6, { en: [0, 0.38, -11], giro: [0, 0, Math.PI / 2], color: C.hondo }, 12).barra([0, 0.4, -11], [0, 2.7, -11], 0.12, { color: C.claro }); for (let z = -11; z < 13; z += 1.5) for (const l of [-1, 1]) o.caja(0.1, 0.46, 0.34, { en: [l * 1.94, y + 0.55, z], color: z % 4 ? 0x2c3a56 : 0xffcf90, emite: z % 4 ? 0 : 0.8 }); return o;
}
/** El nombre, a los dos lados del fuselaje, y la nube (o una suela) en la cola. */
export function librea(nombre, tinta, suela = false) {
  const { t } = lienzo(1024, 160, (x) => { x.clearRect(0, 0, 1024, 160); x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = tinta; x.font = letra(700, 150); x.fillText(nombre, 420, 88, 820); if (suela) { x.fillStyle = '#f4efe4'; x.beginPath(); x.ellipse(910, 80, 62, 26, -0.4, 0, 7); x.ellipse(966, 58, 34, 30, -0.4, 0, 7); x.fill(); } else nube(x, 935, 80, 62, '#f4efe4'); }), P = [], U = [], I = [], pon = (f, u0, u1) => { const n = P.length / 3; for (let j = 0; j <= 5; j++) for (const u of [0, 1]) { P.push(...f(u, j / 5)); U.push(u0 + (u1 - u0) * u, j / 5); } for (let j = 0; j < 5; j++) { const a = n + j * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } };
  for (const l of [-1, 1]) { pon((u, v) => { const g = -0.62 + 0.74 * v; return [l * 2.03 * Math.cos(g), 4.5 + 2.03 * Math.sin(g), -l * (u - 0.5) * 9 - 7.2]; }, 0, 0.82); pon((u, v) => [l * 0.2, 8.6 + v * 1.9, 20.9 + (v - 0.5) * 0.85 - l * (u - 0.5) * 2.2], 0.826, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = cartel(t, 'fuera', true); m.side = THREE.DoubleSide; const M = new THREE.Mesh(g, m); M.name = 'librea'; return M;
}
/** El calor de los motores: dos estelas que tiemblan. */
export function calor() {
  const o = new Obra(); for (const l of [-1, 1]) o.pon(new THREE.CylinderGeometry(1.9, 0.75, 1, 14, 6, true), { en: [l * 6, 2.55, 0.8], giro: [Math.PI / 2, 0, 0], escala: [1, 1, 1] }); const g = o.geometria(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.3 + (p.getZ(i) - 0.3) * 13);
  const m = new THREE.Mesh(g, material({ luz: 'fuera', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vert: 'uniform float uT; varying float vL, vF; void main(){ vec3 p = position; vL = clamp((p.z - 0.3) / 13.0, 0.0, 1.0); float a = p.z * 1.3 - uT * 9.0; p.x += sin(a) * 0.22 * vL; p.y += cos(a * 1.3) * 0.18 * vL; vec4 q = modelMatrix * vec4(p, 1.0); vF = abs(dot(normalize(mat3(modelMatrix) * vec3(normal.x, normal.y, 0.0)), normalize(q.xyz - cameraPosition))); gl_Position = projectionMatrix * (viewMatrix * q); }', frag: 'varying float vL, vF; uniform float uTarde; void main(){ float o = 0.65 + 0.35 * sin(vL * 26.0 - uT * 8.0); gl_FragColor = vec4(vec3(1.0, 0.46, 0.16) * vF * (1.0 - vL) * (1.0 - vL) * o * 0.42, 1.0); }' })); m.name = 'calor del motor'; m.renderOrder = 126; return m;
}
export const senalero = () => persona({ ropa: 0x9fdc3c, panta: 0x2a3350, pelo: 0xe8e4da }).caja(0.42, 0.07, 0.26, { en: [0, 1.0, 0], color: C.blanco, emite: 0.5 }).bola(0.075, { en: [-0.14, 1.56, 0], color: C.hondo }, 6).bola(0.075, { en: [0.14, 1.56, 0], color: C.hondo }, 6);
/** Los brazos con las palas: dos ejemplares, que giran por el hombro. */
export function palas() {
  const g = new Obra().barra([0, 0, 0], [0, 0.52, 0], 0.06, { color: 0x9fdc3c }, 6).barra([0, 0.5, 0], [0, 0.95, 0], 0.03, { color: C.hondo }, 6).blanda(0.26, 0.40, 0.03, 0.012, { en: [0, 1.12, 0], color: 0xff4a2a, emite: 1.1 }, 1).geometria(), m = serie(g, solido({ luz: 'fuera' }), [{ m: new THREE.Matrix4() }, { m: new THREE.Matrix4() }], 'palas'), M = new THREE.Matrix4(); m.frustumCulled = false;
  m.userData.mueve = (t) => { const a = 0.75 + 0.62 * Math.sin(t * 4.2); for (const l of [-1, 1]) m.setMatrixAt(l > 0 ? 1 : 0, M.makeRotationZ(-l * a).setPosition(l * 0.24, 0, -0.04)); m.instanceMatrix.needsUpdate = true; }; m.userData.mueve(0); return m;
}
