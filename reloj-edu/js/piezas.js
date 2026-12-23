// Las piezas, dibujadas sobre las cotas del calibre. Nada aquí decide cómo se mueven:
// cada fotograma solo copian los ángulos que salen de calibre.js y motor.js.
import * as THREE from '../lib/three.module.min.js';
import { TAU, rot } from './perfiles.js';
import { EJES, ENGRANES, FECHA, SEMANA } from './calibre.js';
import { solido, torno, eje, aroRubi, unir, circulo, radios, redondear, D, contornos, tornillo } from './formas.js';
import { PALETA, metal } from './materiales.js';
import { dibujoEsfera, dibujoAro, dibujoPila, R_ESFERA, R_ARO } from './letras.js';

const G = Math.PI / 180;
const gira = (pts, a) => pts.map(p => rot(p, a)), mas = (p, c) => p.map(q => [q[0] + c[0], q[1] + c[1]]), menos = (a, b) => [a[0] - b[0], a[1] - b[1]];
const polar = (c, r, g) => [c[0] + r * Math.cos(g * G), c[1] + r * Math.sin(g * G)];
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const aX = g => g.rotateY(Math.PI / 2);             // z → x
export const Z_CORONA = -1.4, Z_CORONA2 = 0.9, A_CORONA2 = 30, A_PULSADOR = -28;

export function construir() {
  const M = PALETA(), piezas = {}, raiz = new THREE.Group();
  const malla = (p, mat, geos) => {
    const m = metal(mat.userData.spec), o = new THREE.Mesh(Array.isArray(geos) ? unir(geos) : geos, m);
    p.mats.push(m); o.castShadow = o.receiveShadow = true; o.userData.pieza = p.id; o.userData.mat = p.mats.length - 1; return o;
  };
  const nueva = (id, pos, partes) => {
    const g = new THREE.Group(), interior = new THREE.Group(); g.add(interior); g.position.set(pos[0], pos[1], 0);
    const p = piezas[id] = { id, grupo: g, interior, mats: [], deco: [], base: g.position.clone() };
    for (const [mat, geos] of partes) interior.add(malla(p, mat, geos)); raiz.add(g); return p;
  };
  const E = EJES, Q = ENGRANES;
  const A = (q, z0, z1, h = [], b = 0.018, ba = b) => solido(gira(q.A.pts, q.fAm), h, z0, z1, { bisel: b, biselAbajo: ba });
  const B = (q, z0, z1, h = [], b = 0.018, ba = b) => solido(gira(q.B.pts, q.fBm), h, z0, z1, { bisel: b, biselAbajo: ba });
  const tornAtras = (r, z, c, giro) => tornillo(r, -z, [c[0], -c[1]], giro).rotateX(Math.PI);

  /* ---- Motor y tren, del lado de la pila (z negativa) ---- */
  const R = E.rotor, media = s => Array.from({ length: 25 }, (_, i) => polar([0, 0], 0.92, 135 - 90 + s * 180 + i * 7.5));
  nueva('rotor', R, [
    [M.norte, solido(media(0), [], -2.25, -1.15, { bisel: 0.05, biselAbajo: 0.05 })], [M.sur, solido(media(1), [], -2.25, -1.15, { bisel: 0.05, biselAbajo: 0.05 })],
    [M.acero, [A(Q.rot_int, -3.02, -2.5, [], 0.01), eje([[0.08, -3.45, -3.02], [0.3, -2.5, -2.2], [0.08, -1.2, -0.6]], [0, 0])]],
  ]);
  nueva('inter', E.inter, [
    [M.laton, B(Q.rot_int, -2.86, -2.7, radios(4, 0.62, 1.78, 0.26, { r: 0.12 }))],
    [M.acero, [A(Q.int_seg, -2.6, -2.08, [], 0.012), eje([[0.08, -3.45, -2.9], [0.26, -2.9, -2.6], [0.2, -2.08, -1.3], [0.08, -1.3, -0.5]], [0, 0])]],
  ]);
  nueva('segundos', E.segundos, [
    [M.laton, B(Q.int_seg, -2.42, -2.26, radios(5, 0.6, 2.08, 0.26, { r: 0.13 }))],
    [M.acero, [A(Q.seg_ter, -1.98, -1.52, [], 0.012), eje([[0.09, -3.45, -2.5], [0.28, -2.5, -1.98], [0.16, -1.52, 4.0]], [0, 0])]],
  ]);
  nueva('tercera', E.tercera, [
    [M.laton, B(Q.seg_ter, -1.84, -1.68, radios(5, 0.6, 2.12, 0.26, { r: 0.13 }))],
    [M.acero, [A(Q.ter_cen, -1.5, -1.0, [], 0.012), eje([[0.08, -3.45, -2.0], [0.24, -2.0, -1.5], [0.08, -1.0, -0.4]], [0, 0])]],
  ]);
  nueva('centro', E.centro, [
    [M.laton, B(Q.ter_cen, -1.34, -1.16, [circulo(0.22, 16), ...radios(5, 0.72, 2.16, 0.28, { r: 0.13 })])],
    [M.acero, [torno([[0.56, -1.16], [0.56, -0.95], [0.42, -0.9], [0.42, 2.2], [0.2, 2.2], [0.2, -1.4], [0.5, -1.4], [0.5, -1.34]], 28)]],
  ]);

  // Estator: dos mitades separadas por los cuellos; el hueco lleva dos muescas a 45°
  const cB = [-1.46, -8.6], med = 4.4, hueco = D.disco(R, 1.18), mu = [45, 225].map(a => D.disco(polar(R, 1.14, a), 0.24));
  const mitad = s => { const x = R[0] + s * med; return contornos(D.menos(0.03, D.i(0.02, D.u(0.7, D.brazo([x, cB[1]], [x, R[1] - 0.1], 0.72), D.brazo([x, R[1]], R, 0.8, 1.95)), D.semi([R[0] + s * 0.06, 0], s > 0 ? Math.PI : 0)), hueco, ...mu), [-8, -10.5, 5, -2], 0.05)[0]; };
  nueva('estator', [0, 0], [
    [M.polo, solido(mitad(-1), [], -1.95, -1.4, { bisel: 0.04, biselAbajo: 0.05, viva: 0.9 })], [M.polo, solido(mitad(1), [], -1.95, -1.4, { bisel: 0.04, biselAbajo: 0.05, viva: 0.9 })],
  ]);
  // Bobina: hilo de cobre más fino que un pelo
  const hilo = []; { const n = 92, L = 6.5; for (let i = 0; i <= n * 4; i++) { const t = i / n / 4, bajo = Math.min(1, Math.min(t, 1 - t) * 26); hilo.push([1.0 + 0.2 * bajo + 0.028 * Math.cos(i * Math.PI / 2), -L / 2 + L * t]); } }
  const enX = (g, z) => aX(g).translate(cB[0], cB[1], z);
  nueva('bobina', [0, 0], [
    [M.cobre, enX(torno([[0, -3.25], ...hilo, [0, 3.25]], 56), -2.2)],
    [M.hierro, solido(redondear(rect(cB[0] - med - 0.72, cB[1] - 0.62, cB[0] + med + 0.72, cB[1] + 0.62), 0.6), [], -2.42, -1.98, { bisel: 0.04, biselAbajo: 0.05 })],
    [M.chip, [-1, 1].map(s => enX(torno([[0.6, s * 3.45 - 0.14], [1.42, s * 3.45 - 0.14], [1.42, s * 3.45 + 0.14], [0.6, s * 3.45 + 0.14]], 40), -2.2))],
    [M.acero, [-1, 1].map(s => tornAtras(0.5, -2.4, [cB[0] + s * med, cB[1]], 0.6 + s))],
  ]);

  /* ---- Electrónica ---- */
  const placa = contornos(D.menos(0.25, D.i(0.4, D.disco([0, 0], 11.45), D.u(0.6, D.poli(rect(-12, -3.3, -4.05, 12)), D.poli(rect(-12, 6.45, 1.7, 12)))), D.disco([-3.6, -1.2], 0.85), D.disco([-0.9, 6.3], 0.8), D.disco(E.tercera, 2.85)), [-12, -4, 2.4, 12], 0.07)[0];
  const pista = (ps, w, z0, z1) => ps.slice(1).flatMap((b, i) => { const a = ps[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.atan2(b[1] - a[1], b[0] - a[0]); return [solido(mas(gira(rect(0, -w, l, w), n), a), [], z0, z1, { bisel: 0 }), solido(circulo(w, 14, b), [], z0, z1, { bisel: 0 })]; });
  const zP = [-1.635, -1.58], chip = [-6.1, 6.0];
  const patas = []; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) patas.push(solido(mas(rect(-0.13, -0.3, 0.13, 0.3), [chip[0] - 0.9 + i * 0.6, chip[1] + s * 1.42]), [], -1.8, -1.6, { bisel: 0.02 }));
  nueva('circuito', [0, 0], [
    [M.placa, solido(placa, [], -1.6, -1.2, { bisel: 0.02, biselAbajo: 0.03, viva: 0.9 })],
    [M.pista, [...pista([[1.1, 8.1], [-1.6, 8.1], [-2.7, 7.0], [-5.2, 7.42]], 0.15, ...zP), ...pista([[1.1, 9.3], [-2.4, 9.3], [-5.8, 8.4], [-5.8, 7.42]], 0.15, ...zP), solido(circulo(0.42, 24, [1.1, 8.1]), [], ...zP, { bisel: 0 }), solido(circulo(0.42, 24, [1.1, 9.3]), [], ...zP, { bisel: 0 })]],
    [M.pista, [...pista([[-8.55, 3.35], [-8.55, 3.9], [-7.0, 4.58]], 0.13, ...zP), ...pista([[-7.85, 3.35], [-7.85, 3.7], [-6.4, 4.3], [-6.4, 4.58]], 0.13, ...zP)]],
    [M.pista, [...pista([[-5.8, 4.58], [-5.8, 3.2], [-5.6, -2.7]], 0.13, ...zP), ...pista([[-5.2, 4.58], [-5.2, 3.3], [-4.9, 1.0], [-4.9, -2.7]], 0.13, ...zP), ...pista([[-5.6, -2.7], [-5.6, -6.9], [-5.02, -7.9]], 0.07, -2.62, -2.5), ...pista([[-4.9, -2.7], [-4.9, -6.8], [-4.72, -7.7]], 0.07, -2.62, -2.5), ...[[-5.6, -2.7], [-4.9, -2.7]].map(c => torno([[0.0, -2.62], [0.2, -2.6], [0.26, -1.6]], 20, c))]],
    [M.chip, solido(redondear(mas(rect(-1.2, -1.2, 1.2, 1.2), chip), 0.12), [], -2.25, -1.62, { bisel: 0, biselAbajo: 0.07 })],
    [M.acero, [...patas, solido(redondear([[0.7, 7.5], [2.2, 7.1], [4.3, 5.1], [4.9, 5.7], [2.6, 8.1], [1.6, 9.8], [0.7, 9.8]], 0.3), [], -3.42, -3.24, { bisel: 0.03, biselAbajo: 0.03 }), torno([[0.35, -3.3], [0.35, -1.6]], 24, [1.15, 8.7]), tornAtras(0.36, -3.4, [1.15, 8.7], 0.4)]],
    [M.ceram, [solido(mas(rect(-0.35, -0.6, 0.35, 0.6), [-9.4, 5.2]), [], -2.0, -1.6, { bisel: 0, biselAbajo: 0.03 })]],
  ]);
  // Cuarzo: un diapasón de seis milímetros en su cápsula al vacío
  const cX = -8.2, cZ = -2.42, enY = g => g.rotateX(-Math.PI / 2).translate(cX, 0, cZ);
  const pua = s => { const g = new THREE.BoxGeometry(0.34, 3.5, 0.22, 1, 24, 1); g.translate(cX + s * 0.27, 0.15 - 0.4, cZ); return g; };
  const qz = nueva('cuarzo', [0, 0], [
    [M.aceroCirc, enY(torno([[0, -3.0], [0.6, -3.0], [0.76, -2.84], [0.76, 2.55], [0.84, 2.6], [0.84, 2.85], [0, 2.85]], 48))],
    [M.pista, [-0.35, 0.35].map(d => enY(eje([[0.09, 2.2, 3.55]], [d, 0], 12)))],
    [M.vidrio, solido(mas(redondear(rect(-0.5, 1.4, 0.5, 2.35), 0.1), [cX, 0]), [], cZ - 0.11, cZ + 0.11, { bisel: 0.02, biselAbajo: 0.02 })],
    [M.vidrio, pua(-1)], [M.vidrio, pua(1)],
  ]);
  qz.puas = [qz.interior.children[3], qz.interior.children[4]].map(m => ({ m, x: Float32Array.from({ length: m.geometry.attributes.position.count }, (_, i) => m.geometry.attributes.position.getX(i)) }));
  const pi = nueva('pila', E.pila, [
    [M.cajaPul, torno([[0, -3.18], [3.1, -3.18], [3.32, -3.08], [3.4, -2.95], [3.4, -1.45], [3.25, -1.3], [3.0, -1.28]], 90)],
    [M.chip, torno([[3.02, -1.3], [2.8, -1.25]], 60)], [M.acero, torno([[2.82, -1.3], [2.75, -1.1], [2.6, -1.04], [0, -1.04]], 60)],
  ]);

  /* ---- Puente del tren ---- */
  const pil = [[3.45, -1.75], [-3.6, -1.2], [-0.9, 6.3]];
  const fP = D.menos(0.2, D.u(1.4, ...pil.map(p => D.disco(p, 0.95)), D.disco(E.inter, 0.8), D.brazo(E.inter, R, 0.75, 0.85), D.brazo([0, 0], pil[0], 0.8), D.brazo([0, 0], pil[1], 0.8), D.brazo([0, 0], E.tercera, 0.8), D.brazo(E.tercera, pil[2], 0.7)));
  nueva('puente', [0, 0], [
    [M.puente, solido(contornos(fP, [-5.5, -7.5, 5.5, 8.5], 0.07)[0], [], -3.72, -3.3, { bisel: 0.03, biselAbajo: 0.1, viva: 0.9 })],
    [M.acero, [...pil.map(c => tornAtras(0.52, -3.68, c, c[0])), ...pil.map(c => torno([[0.6, -3.35], [0.6, -0.9]], 28, c))]],
    [M.rubi, [R].map(c => aroRubi(0.36, 0.09, 3.735, [c[0], -c[1]]).rotateX(Math.PI))],
    [M.laton, [E.inter, [0, 0], E.tercera].map(c => aroRubi(0.32, 0.1, 3.735, [c[0], -c[1]]).rotateX(Math.PI))],
  ]);

  /* ---- Platina ---- */
  nueva('platina', [0, 0], [
    [M.platina, solido(circulo(11.8, 160), [circulo(0.62, 28), circulo(0.3, 18, R), circulo(0.3, 18, E.inter), circulo(0.3, 18, E.tercera), circulo(1.6, 40, [-7.6, -7.0]), circulo(0.9, 30, [8.6, 6.9]), circulo(0.6, 24, [-5.2, 9.0])], -0.9, 0, { bisel: 0.07, biselAbajo: 0.07 })],
    [M.acero, [E.arrFecha, E.arrDia, E.reenvio, E.h24, E.fecha, E.dia, E.minuteria].map(c => torno([[0.42, 0], [0.42, 0.08], [0.16, 0.1], [0.16, 0.14]], 20, c)).concat(solido(redondear([[4.4, -2.9], [7.6, -2.9], [8.3, -1.9], [7.5, -1.95], [7.1, -2.3], [5.2, -2.2], [5.0, -0.9], [4.4, -0.9]], 0.25), [], -1.5, -1.25, { bisel: 0.02, biselAbajo: 0.04 }), tornAtras(0.45, -1.45, [4.95, -2.55], 0.9))],
  ]);

  /* ---- Del lado de la esfera: minutería, horas y calendario ---- */
  nueva('canon', E.canon, [[M.acero, [A(Q.can_min, 0.14, 0.56, [circulo(0.43, 24)]), torno([[0.62, 0.56], [0.62, 3.5], [0.58, 3.55], [0.43, 3.55]], 32)]]]);
  nueva('minuteria', E.minuteria, [[M.laton, B(Q.can_min, 0.22, 0.38, radios(4, 0.75, 1.75, 0.28, { r: 0.12 }))], [M.acero, [A(Q.min_hor, 0.38, 0.8, [circulo(0.17, 14)]), torno([[0.17, 0.82], [0, 0.84]], 14)]]]);
  nueva('horas', E.horas, [[M.laton, [B(Q.min_hor, 0.6, 0.76, [circulo(0.66, 28), ...radios(4, 1.0, 1.95, 0.3, { r: 0.12 })]), torno([[0.85, 1.12], [0.85, 3.1], [0.81, 3.14], [0.66, 3.14]], 32)]], [M.latonLiso, A(Q.hor_fec, 0.8, 1.14, [circulo(0.66, 28)])]]);
  const rad = radios(5, 0.7, 3.0, 0.34, { r: 0.18 });
  const dedo = (q, z0, z1) => { const a = q.base + Math.PI - 0, f = D.u(0.3, D.disco([0, 0], 0.62), D.brazo([0, 0], [q.L - 0.1, 0], 0.34, 0.1)); return solido(gira(contornos(f, [-1, -1, q.L + 0.5, 1], 0.03)[0], a), [], z0, z1, { bisel: 0.025, viva: 0.9 }); };
  nueva('arrFecha', E.arrFecha, [[M.laton, B(Q.hor_fec, 0.86, 1.04, rad)], [M.acero, [dedo(FECHA, 1.16, 1.36), torno([[0.3, 1.0], [0.3, 1.2]], 20), torno([[0.24, 1.36], [0.24, 1.44], [0, 1.46]], 18)]]]);
  nueva('arrDia', E.arrDia, [[M.laton, B(Q.hor_dia, 0.86, 1.04, rad)], [M.acero, [dedo(SEMANA, 1.48, 1.68), torno([[0.3, 1.0], [0.3, 1.5]], 20), torno([[0.24, 1.68], [0.24, 1.76], [0, 1.78]], 18)]]]);
  nueva('reenvio', E.reenvio, [[M.latonLiso, B(Q.hor_ree, 0.86, 1.04, radios(4, 0.5, 1.3, 0.24, { r: 0.1 }))], [M.acero, torno([[0.24, 1.0], [0.24, 1.14], [0, 1.18]], 18)]]);
  nueva('h24', E.h24, [[M.laton, B(Q.ree_h24, 0.86, 1.04, rad)], [M.acero, eje([[0.3, 1.02, 1.3], [0.16, 1.3, 2.62]], [0, 0])]]);
  const puntas = (q, w) => { const p = []; for (let k = 0; k < q.N; k++) { const a = q.base + q.paso * (k + 0.5); for (const [r, t] of [[q.ri, -0.5 + w * 0.3], [q.ro, -w * 0.28], [q.ro, w * 0.28], [q.ri, 0.5 - w * 0.3]]) p.push([r * Math.cos(a + t * q.paso * (r === q.ri ? 1 : 1)), r * Math.sin(a + t * q.paso)]); } return p; };
  nueva('fecha', E.fecha, [[M.aceroCirc, solido(puntas(FECHA, 0.26), radios(5, 0.6, 2.15, 0.3, { r: 0.15 }), 1.16, 1.36, { bisel: 0.02 })], [M.acero, eje([[0.26, 0.4, 1.7], [0.16, 1.7, 2.62]], [0, 0])]]);
  nueva('dia', E.dia, [[M.aceroCirc, solido(redondear(puntas(SEMANA, 0.18), 0.12, 3), [circulo(0.55, 24)], 1.48, 1.68, { bisel: 0.03, viva: 0.8 })], [M.acero, eje([[0.26, 0.4, 1.8], [0.16, 1.8, 2.62]], [0, 0]), ]]);
  // Muelles de salto: un brazo elástico con un pico que descansa entre dos dientes
  const sal = nueva('saltadores', [0, 0], []); sal.brazos = [];
  for (const [q, ejeE, ancla, k, z] of [[FECHA, E.fecha, [-4.7, -9.5], 14, 1.16], [SEMANA, E.dia, [10.0, -4.7], 3, 1.48]]) {
    const a = q.base + q.paso * k, fondo = q.ri + (q === FECHA ? 0.12 : 0.18), pico = [ejeE[0] + fondo * Math.cos(a), ejeE[1] + fondo * Math.sin(a)], cab = [ejeE[0] + (q.ro + 0.42) * Math.cos(a), ejeE[1] + (q.ro + 0.42) * Math.sin(a)];
    const f = D.u(0.25, D.disco([0, 0], 0.6), D.brazo([0, 0], menos(cab, ancla), 0.2, 0.14), D.brazo(menos(cab, ancla), menos(pico, ancla), 0.34, 0.05)), b = new THREE.Group(); b.position.set(ancla[0], ancla[1], 0);
    b.add(malla(sal, M.aceroCirc, [solido(contornos(f, [-7, -7, 7, 7], 0.04)[0], [], z, z + 0.2, { bisel: 0.025, viva: 0.9 }), torno([[0.45, 0], [0.45, z + 0.02]], 24)]), malla(sal, M.acero, tornillo(0.42, z + 0.18, [0, 0], 0.7, 0.2)));
    sal.interior.add(b); const v = menos(pico, ancla), u = [Math.cos(a), Math.sin(a)]; sal.brazos.push({ b, q, k, lado: Math.sign(-v[1] * u[0] + v[0] * u[1]) || 1, largo: Math.hypot(...v), alza: q.ro - fondo });
  }

  /* ---- Esfera, con sus índices aplicados ---- */
  const trazo = (a, r0, r1, w, z0, z1, b) => solido(gira(rect(r0, -w, r1, w), a), [], z0, z1, { bisel: b, viva: 0.2 });
  const marcos = [], fondos = [];
  for (let i = 0; i < 12; i++) if (i % 3 || !i) { const a = Math.PI / 2 - i / 12 * TAU, w = i ? 0.56 : 0.42; marcos.push(solido(gira(rect(9.75, -w, 12.35, w), a), [gira(rect(10.05, -w + 0.25, 12.05, w - 0.25), a)], 2.24, 2.62, { bisel: 0.07, viva: 0.2 })); fondos.push(trazo(a, 9.9, 12.2, w - 0.1, 2.24, 2.36, 0)); }
  const arco = []; { const n = 64, a0 = -46, a1 = 226; for (let i = 0; i <= n; i++) arco.push(polar(E.fecha, 4.55, a0 + (a1 - a0) * i / n)); for (let i = n; i >= 0; i--) arco.push(polar(E.fecha, 4.3, a0 + (a1 - a0) * i / n)); }
  const es = nueva('esfera', [0, 0], [
    [M.esfera, solido(circulo(14.2, 180), [circulo(0.92, 30), ...[E.fecha, E.dia, E.h24].map(c => circulo(0.32, 18, c))], 1.95, 2.25, { bisel: 0.03, biselAbajo: 0.03 })],
    [M.cajaPul, [...marcos, solido(arco, [], 2.24, 2.46, { bisel: 0.07, viva: 0.9 })]], [M.esfera, fondos],
  ]);
  const calca = (p, geo, dibuja, tam, z, esp = 1) => {
    const c = document.createElement('canvas'); c.width = c.height = tam; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: 1.1 }), o = new THREE.Mesh(geo, m);
    o.position.z = z; o.scale.x = esp; o.renderOrder = 2; o.raycast = () => { }; o.receiveShadow = true; p.interior.add(o); p.deco.push(o); return () => { dibuja(c); t.needsUpdate = true; };
  };
  const pintar = [calca(es, new THREE.PlaneGeometry(2 * R_ESFERA, 2 * R_ESFERA), dibujoEsfera, 2048, 2.256)];

  /* ---- Agujas de la foto ---- */
  const ahusada = (y0, y1, w, punta, corte) => redondear([[-w, y0], [w, y0], [w, y1 - corte], [punta, y1], [-punta, y1], [-w, y1 - corte]], 0.12, 4);
  const bastidor = (w, y0, y1, g) => [rect(-w, y0, w, y1), rect(-w + g, y0 + 0.35, w - g, y1 - 0.12)];
  { const [f, h] = bastidor(0.52, 0.55, 2.5, 0.17);
    nueva('horaria', E.centro, [[M.cajaPul, [solido(circulo(1.12, 40), [circulo(0.84, 30)], 3.08, 3.3, { bisel: 0.04 }), solido(f, [h], 3.12, 3.26, { bisel: 0.03, viva: 0.2 })]], [M.naranja, solido(ahusada(2.45, 6.75, 1.0, 0.5, 0.5), [], 3.1, 3.3, { bisel: 0.05 })], [M.lumen, solido(ahusada(2.7, 6.3, 0.58, 0.3, 0.3), [], 3.28, 3.35, { bisel: 0.02 })]]); }
  { const [f, h] = bastidor(0.56, 0.6, 6.3, 0.16);
    nueva('minutero', E.centro, [[M.cajaPul, [solido(circulo(0.95, 40), [circulo(0.6, 30)], 3.5, 3.72, { bisel: 0.04 }), solido(f, [h], 3.54, 3.68, { bisel: 0.03, viva: 0.2 })]], [M.naranja, solido(ahusada(6.2, 12.5, 0.9, 0.32, 0.85), [], 3.52, 3.72, { bisel: 0.05 })], [M.lumen, solido(ahusada(6.45, 11.75, 0.5, 0.18, 0.5), [], 3.7, 3.77, { bisel: 0.02 })]]); }
  nueva('segundero', E.centro, [[M.lumen, solido(contornos(D.u(0.12, D.disco([0, 0], 0.62), D.poli([[-0.14, 0], [0.14, 0], [0.09, 13.0], [-0.09, 13.0]]), D.poli(rect(-0.5, -4.6, 0.5, -0.9)), D.poli(rect(-0.2, -1.2, 0.2, 0))), [-1.2, -5, 1.2, 13.4], 0.04)[0], [], 3.96, 4.06, { bisel: 0.03, viva: 0.9 })], [M.cajaPul, torno([[0.36, 4.05], [0.36, 4.12], [0.2, 4.18], [0, 4.2]], 28)]]);
  for (const [id, c, L] of [['aFecha', E.fecha, 3.55], ['aDia', E.dia, 3.65], ['a24', E.h24, 3.9]]) nueva(id, c, [
    [M.naranja, solido(contornos(D.u(0.35, D.disco([0, 0], 0.74), D.brazo([0, 0], [0, L - 0.34], 0.34)), [-1.2, -1.2, 1.2, L + 0.4], 0.035)[0], [], 2.56, 2.74, { bisel: 0.04, viva: 0.9 })],
    [M.lumen, solido(redondear(rect(-0.17, 0.85, 0.17, L - 0.75), 0.1), [], 2.73, 2.76, { bisel: 0 })],
  ]);

  /* ---- Aro interior giratorio ---- */
  const dA = []; for (let i = 0; i < 120; i++) dA.push(solido(gira([[16.2, -0.24], [17.7, -0.26], [17.7, 0.26], [16.2, 0.24]], i / 120 * TAU), [], 1.78, 2.36, { bisel: 0, viva: 0.2 }));
  const conoZ = r => 2.5 + (r - 13.4) / 5.4 * 0.95;
  const aro = nueva('aro', [0, 0], [[M.esfera, torno([[13.4, 2.34], [18.8, 2.34], [18.8, conoZ(18.8)], [13.4, 2.5], [13.4, 2.34]], 180)], [M.laton, dA]]);
  { const n = 180, pos = [], uv = [], nor = [], ix = []; for (let i = 0; i <= n; i++) for (const r of [13.45, 18.78]) { const a = i / n * TAU, x = r * Math.cos(a), y = r * Math.sin(a); pos.push(x, y, conoZ(r)); uv.push(x / 2 / R_ARO + 0.5, y / 2 / R_ARO + 0.5); const k = -0.174; nor.push(Math.cos(a) * k, Math.sin(a) * k, 0.985); } for (let i = 0; i < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); pintar.push(calca(aro, g, dibujoAro, 3072, 0.008)); }

  /* ---- Coronas y pulsador ---- */
  const estrias = (r, n = 30) => { const e = []; for (let i = 0; i < n; i++) for (const [t, k] of [[0.06, 0.9], [0.22, 1], [0.62, 1], [0.78, 0.9]]) { const a = (i + t) / n * TAU; e.push([r * k * Math.cos(a), r * k * Math.sin(a)]); } return e; };
  const corona = (r, x) => [aX(solido(estrias(r), [], x, x + 3.1, { bisel: 0.22, biselAbajo: 0.2, viva: 0.4 })), aX(torno([[r * 0.8, x + 3.08], [r * 0.78, x + 3.3], [r * 0.52, x + 3.36], [r * 0.5, x + 4.1], [r * 0.42, x + 4.25], [0, x + 4.28]], 48)), aX(torno([[0, x - 1.3], [r * 0.62, x - 1.3], [r * 0.62, x + 0.1]], 40))];
  const piñ = (r, n, x0, x1) => aX(solido(estrias(r, n), [], x0, x1, { bisel: 0.06, biselAbajo: 0.06, viva: 0.3 }));
  const c3 = nueva('corona', [0, 0], [[M.cajaPul, corona(2.9, 22.0)], [M.acero, [aX(eje([[0.3, 4.6, 6.2], [0.42, 6.2, 12.2], [0.5, 12.2, 20.9]], [0, 0])), piñ(0.72, 12, 5.0, 6.0), piñ(0.72, 12, 7.0, 8.1)]]]); c3.interior.position.z = Z_CORONA;
  const c2 = nueva('corona2', [0, 0], [[M.cajaPul, corona(2.7, 22.0)], [M.acero, [aX(eje([[0.4, 15.6, 20.9]], [0, 0])), piñ(0.92, 7, 16.25, 17.65)]]]); c2.grupo.rotation.z = A_CORONA2 * G; c2.interior.position.z = Z_CORONA2;
  const pu = nueva('pulsador', [0, 0], [[M.cajaPul, aX(torno([[0, 20.4], [1.0, 20.4], [1.0, 22.5], [0.86, 22.72], [0, 22.76]], 32))]]); pu.grupo.rotation.z = A_PULSADOR * G; pu.interior.position.z = -0.6;

  /* ---- Caja, fondo, cristal y correa ---- */
  const asa = redondear([[17.2, -3.0], [17.2, 2.7], [20.4, 2.5], [23.2, 0.9], [25.2, -1.7], [26.1, -4.6], [25.1, -5.4], [23.4, -4.8], [20.8, -3.6]], 1.2, 7), asas = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) { const g = solido(asa, [], 0, 2.7, { bisel: 0.4, biselAbajo: 0.4, viva: 0.6 }), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), u = n.getX(i), w = n.getY(i), t = n.getZ(i); p.setXYZ(i, x * (11.2 + c), y * a, b); n.setXYZ(i, x * t, y * u, w); } orientar(g); asas.push(g); }
  nueva('caja', [0, 0], [
    [M.caja, [torno([[16.4, -4.7], [19.4, -4.7], [20.5, -3.7], [20.8, -2.6], [20.8, 1.9], [21.2, 2.15], [21.5, 2.6], [21.5, 3.0]], 180), torno([[19.0, 4.8], [19.0, -0.4], [14.9, -0.4], [14.9, 1.9], [14.2, 1.9], [14.2, -4.1], [16.4, -4.1], [16.4, -4.7]], 160), ...asas]],
    [M.chip, [torno([[14.15, -0.2], [11.95, -0.2], [11.95, -2.9], [12.1, -3.05], [14.15, -3.05]].reverse(), 140), torno([[15.0, -4.1], [15.15, -4.35], [15.5, -4.42], [15.85, -4.35], [16.0, -4.1]].reverse(), 120)]],
    [M.cajaPul, torno([[21.5, 3.0], [21.42, 3.4], [21.1, 3.75], [20.0, 4.62], [19.6, 4.8], [19.0, 4.8]], 180)],
    [M.acero, [-1, 1].map(s => eje([[0.5, -11.4, 11.4]], [0, 0], 16).rotateY(Math.PI / 2).translate(0, s * 23.6, -3.0))],
  ]);
  const muesca = [30, 90, 150, 210, 270, 330].map(a => D.disco(polar([0, 0], 15.9, a), 0.75));
  nueva('fondo', [0, 0], [[M.aceroCirc, [solido(contornos(D.menos(0.1, D.disco([0, 0], 16.3), ...muesca), [-17, -17, 17, 17], 0.12)[0], [], -5.3, -4.75, { bisel: 0.06, biselAbajo: 0.22, viva: 0.9 }), torno([[0, -4.8], [15.0, -4.8], [15.0, -4.15], [14.6, -4.15], [14.6, -4.7], [0, -4.7]], 120)]]]);
  const cr = nueva('cristal', [0, 0], []); { const g = torno([[18.9, 4.3], [18.95, 4.7], [18.7, 4.92], [15, 5.08], [10, 5.2], [5, 5.27], [0, 5.3]], 120), m = new THREE.MeshStandardMaterial({ color: 0, roughness: 0.03, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.9 }), o = new THREE.Mesh(g, m); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <aomap_fragment>', 'reflectedLight.directSpecular *= .015;'); }; o.renderOrder = 5; o.userData.pieza = 'cristal'; o.userData.vidrio = true; cr.interior.add(o); cr.vidrio = m; }
  nueva('correa', [0, 0], [[M.nylon, correa()], [M.cajaPul, [28.5, -29.5, -46].map(y => hebilla(y))]]);
  pintar.push(calca(pi, new THREE.PlaneGeometry(6, 6), dibujoPila, 512, -3.19)); pi.deco[0].rotation.y = Math.PI;
  pintar.forEach(f => f()); document.fonts?.load('40px Michroma').then(() => pintar.forEach(f => f())).catch(() => { });
  return { raiz, piezas, M };
}

function orientar(g) {                              // coloca los triángulos según la normal guardada
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); m.fromBufferAttribute(n, ix[i]); if (b.sub(a).cross(c.sub(a)).dot(m) < 0) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; }
}
// Correa NATO: una sola cinta que pasa por debajo de la caja y se apoya en la mesa
const zCinta = y => { const a = Math.min(1, Math.max(0, (Math.abs(y) - 22) / 11)); return -5.85 - 1.05 * a * a * (3 - 2 * a) + 0.35 * Math.exp(-Math.pow((Math.abs(y) - 46) / 9, 2)); };
function correa() {
  const pos = [], idx = [], n = 240, W = 10.4, h = 0.42, sec = [[-W, 0], [-W + 0.3, h], [-W / 2, h], [0, h], [W / 2, h], [W - 0.3, h], [W, 0], [W - 0.3, -h], [0, -h], [-W + 0.3, -h]], m = sec.length;
  for (let i = 0; i <= n; i++) { const y = -100 + 200 * i / n; for (const [x, z] of sec) pos.push(x, y, zCinta(y) + z); }
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = a + m, d = b + m; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; if (N.getZ(3) < 0) { for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); orientar(g); } g.index = new THREE.BufferAttribute(new Uint32Array(g.index.array), 1); return g;
}
function hebilla(y) { const z = zCinta(y); return unir([solido(redondear(rect(-11.6, y - 0.75, 11.6, y + 0.75), 0.7), [], z + 0.44, z + 1.15, { bisel: 0.3, biselAbajo: 0.05, viva: 0.9 }), ...[-1, 1].map(s => solido(redondear(rect(s * 11.05 - 0.55, y - 0.75, s * 11.05 + 0.55, y + 0.75), 0.4), [], z - 0.55, z + 0.9, { bisel: 0.15, viva: 0.9 }))]); }
