// Las piezas del reloj, dibujadas sobre las cotas del calibre. Nada aquí decide cómo se mueven:
// cada fotograma solo copian los ángulos que calcula fisica.js.
import * as THREE from '../lib/three.module.min.js';
import { TAU, rot, engranaje } from './perfiles.js';
import { ESC, ruedaEscape, entrada, salida } from './escape.js';
import { DIENTES, EJES, ENGRANES, MOD, GIRO_ESCAPE, PALANCA, VUELTAS_CUERDA } from './calibre.js';
import { R_ELIPSE } from './fisica.js';
import { solido, torno, eje, aroRubi, unir, circulo, radios, redondear, D, contornos, tornillo, Cinta } from './formas.js';
import { PALETA, metal } from './materiales.js';

const gira = (pts, a) => pts.map(p => rot(p, a));
const mas = (p, c) => p.map(q => [q[0] + c[0], q[1] + c[1]]);
const resta = (a, b) => [a[0] - b[0], a[1] - b[1]];
const polar = (c, r, g) => [c[0] + r * Math.cos(g * Math.PI / 180), c[1] + r * Math.sin(g * Math.PI / 180)];
export const FASE_TRINQUETE = { v: 0 };

export function construir() {
  const M = PALETA(), piezas = {}, raiz = new THREE.Group();
  const nueva = (id, pos, partes) => {
    const g = new THREE.Group(), interior = new THREE.Group(); g.add(interior); g.position.set(pos[0], pos[1], 0);
    const mats = [];
    for (const [mat, geos] of partes) {
      const m = metal(mat.userData.spec); mats.push(m);
      const geo = Array.isArray(geos) ? unir(geos) : geos, malla = new THREE.Mesh(geo, m);
      malla.castShadow = malla.receiveShadow = true; malla.userData.pieza = id; interior.add(malla);
    }
    raiz.add(g);
    return piezas[id] = { id, grupo: g, interior, mats, base: g.position.clone(), eje: pos };
  };
  const { barrilete: Bar, centro: C, tercera: T, cuarta: S, escape: E, ancora: P, volante: V, ruedaCorona: K, minuteria: Mi } = EJES;
  const G = ENGRANES, rueda = (q, z0, z1, huecos, b = 0.022) => solido(gira(q.A.pts, q.fA), huecos, z0, z1, { bisel: b });
  const piñon = (q, z0, z1, b = 0.015) => solido(gira(q.B.pts, q.fB), [], z0, z1, { bisel: b, biselAbajo: b });
  const buje = (r, z0, z1) => torno([[0, z0], [r - 0.05, z0], [r, z0 + 0.05], [r, z1 - 0.05], [r - 0.05, z1], [0, z1]], 32);

  /* ---- Tren ---- */
  nueva('barrilete', Bar, [
    [M.laton, [solido(gira(G.bar_cen.A.pts, G.bar_cen.fA), [circulo(5.74, 120)], 1.72, 2.16, { bisel: 0.03, biselAbajo: 0.03 }), solido(circulo(5.96, 120), [circulo(1.1, 32)], 0.62, 0.82, { bisel: 0.02 })]],
    [M.latonLiso, [torno([[5.96, 0.66], [5.96, 1.74]], 120), torno([[5.74, 2.12], [5.74, 0.82]], 120), eje([[0.3, 0.02, 0.6], [1.2, 0.5, 0.62]], [0, 0])]],
  ]);
  nueva('centro', C, [
    [M.laton, [rueda(G.cen_ter, 0.25, 0.43, radios(5, 1.15, 3.42, 0.42, { curva: 0.0, r: 0.2 }))]],
    [M.acero, [piñon(G.bar_cen, 1.55, 2.3), eje([[0.28, 0.02, 0.18], [0.62, 0.18, 0.62], [0.55, 0.62, 1.55], [0.6, 2.3, 2.42], [0.3, 2.42, 3.1], [0.27, 3.1, 5.72]], [0, 0], 28)]],
  ]);
  nueva('tercera', T, [
    [M.laton, [rueda(G.ter_cua, 1.0, 1.16, radios(5, 0.8, 3.02, 0.34, { r: 0.18 }))]],
    [M.acero, [piñon(G.cen_ter, 0.14, 0.66), eje([[0.12, 0.0, 0.14], [0.3, 0.66, 1.4], [0.24, 1.4, 2.5], [0.11, 2.5, 3.0]], [0, 0])]],
  ]);
  nueva('segundos', S, [
    [M.laton, [rueda(G.cua_esc, 1.62, 1.75, radios(5, 0.7, 2.88, 0.28, { r: 0.16 }), 0.018)]],
    [M.acero, [piñon(G.ter_cua, 0.8, 1.38), eje([[0.11, 0.0, 0.2], [0.26, 0.2, 0.8], [0.3, 1.38, 1.95], [0.2, 1.95, 2.6], [0.12, 2.6, 3.95]], [0, 0])]],
  ]);
  const giroE = GIRO_ESCAPE;
  const psi0 = piezas.psi0 = 0; // el desfase entre rueda y piñón de escape se aplica al colocar
  const escG = new THREE.Group();
  nueva('escape', E, [
    [M.aceroCirc, [solido(gira(ruedaEscape, giroE), radios(5, 0.62, 1.66, 0.2, { r: 0.12 }), 2.24, 2.40, { bisel: 0.018, biselAbajo: 0.018 })]],
    [M.acero, [piñon(G.cua_esc, 1.42, 2.0, 0.01), eje([[0.09, 0.0, 0.3], [0.2, 0.3, 1.42], [0.24, 2.0, 2.24], [0.3, 2.40, 2.46], [0.09, 2.46, 3.0]], [0, 0])]],
  ]);

  /* ---- Áncora ---- */
  const Pl = [0, ESC.d], aP = p => resta(p, Pl);
  const dirB = Math.atan2(V[1] - P[1], V[0] - P[0]) - giroE;             // hacia el volante, en el marco local
  const uB = [Math.cos(dirB), Math.sin(dirB)], nB = [-uB[1], uB[0]], loc = (l, t) => [uB[0] * l + nB[0] * t, uB[1] * l + nB[1] * t];
  const centroV = loc(PALANCA, 0), pinR = 0.17, ancho = pinR + 0.03, boca = PALANCA - R_ELIPSE * Math.cos(0.48) + 0.12, fondo = PALANCA - R_ELIPSE - pinR - 0.08;
  const brazoDe = pd => { const a = aP(pd.L), b = aP(pd.D), m = [(a[0] + b[0]) / 2 + pd.e[0] * 0.82, (a[1] + b[1]) / 2 + pd.e[1] * 0.82]; return m; };
  const mE = brazoDe(entrada), mS = brazoDe(salida);
  const cuerpo = D.menos(0.02,
    D.u(0.35,
      D.disco([0, 0], 0.52), D.brazo([0, 0], [mE[0] * 0.55, mE[1] * 0.55 + 0.25], 0.2, 0.24), D.brazo([mE[0] * 0.55, mE[1] * 0.55 + 0.25], mE, 0.24, 0.44),
      D.brazo([0, 0], [mS[0] * 0.55, mS[1] * 0.55 + 0.25], 0.2, 0.24), D.brazo([mS[0] * 0.55, mS[1] * 0.55 + 0.25], mS, 0.24, 0.44),
      D.brazo([0, 0], loc(3.7, 0), 0.26, 0.17), D.brazo(loc(3.75, 0), loc(4.4, 0.42), 0.2, 0.15), D.brazo(loc(3.75, 0), loc(4.4, -0.42), 0.2, 0.15),
      D.brazo(loc(4.4, 0.42), loc(4.92, 0.5), 0.17, 0.09), D.brazo(loc(4.4, -0.42), loc(4.92, -0.5), 0.17, 0.09)),
    D.poli([loc(fondo, -ancho), loc(5.6, -ancho), loc(5.6, ancho), loc(fondo, ancho)]),
    D.disco(rot(centroV, 5.1 * Math.PI / 180), R_ELIPSE + pinR + 0.06), D.disco(rot(centroV, -5.1 * Math.PI / 180), R_ELIPSE + pinR + 0.06));
  const lazos = contornos(cuerpo, [-2.6, -2.2, 2.8, 5.4], 0.028);
  const piedra = pd => solido(pd.pts.map(aP), [], 2.10, 2.54, { bisel: 0.02, biselAbajo: 0.02, viva: 0.3 });
  const guarda = PALANCA * 0.9962 - Math.sqrt(0.63 ** 2 - (PALANCA * 0.0872) ** 2);
  const giraGeo = g => g.rotateZ(giroE);
  nueva('ancora', P, [
    [M.acero, [giraGeo(solido(lazos[0], lazos.slice(1), 2.2, 2.44, { bisel: 0.03, viva: 0.9 })), eje([[0.09, 0.0, 0.4], [0.2, 0.4, 2.2], [0.24, 2.44, 2.5], [0.09, 2.5, 2.98]], [0, 0]),
      giraGeo(solido([loc(3.9, -0.09), loc(guarda - 0.12, -0.09), loc(guarda, 0), loc(guarda - 0.12, 0.09), loc(3.9, 0.09)], [], 2.5, 2.6, { bisel: 0.02 })), giraGeo(torno([[0.13, 2.44], [0.13, 2.62], [0, 2.62]], 16, loc(3.95, 0)))]],
    [M.rubi, [giraGeo(piedra(entrada)), giraGeo(piedra(salida))]],
  ]);

  /* ---- Volante ---- */
  const rV = 4.95, dirP = Math.atan2(P[1] - V[1], P[0] - V[0]);
  const masas = [], masas2 = [];
  for (let i = 0; i < 16; i++) {                                         // tornillos de regulación del aro
    const a = (i + 0.5) / 16 * TAU, g = unir([torno([[0.1, -0.05], [0.1, 0.12], [0.24, 0.12], [0.24, 0.40], [0.2, 0.44], [0, 0.44]], 18)]);
    g.rotateY(Math.PI / 2).translate(rV - 0.02, 0, 3.5).rotateZ(a); (i % 4 === 1 ? masas2 : masas).push(g);
  }
  const muesca = D.menos(0.03, D.disco([0, 0], 0.6), D.disco([0.74, 0], 0.27));
  const platillo2 = contornos(muesca, [-0.8, -0.8, 0.8, 0.8], 0.03)[0];
  nueva('volante', V, [
    [M.glucydur, [solido(circulo(rV, 160), radios(3, 0.72, 4.42, 0.42, { r: 0.28 }), 3.28, 3.72, { bisel: 0.05, biselAbajo: 0.05 })]],
    [M.oro, masas], [M.azul, masas2],
    [M.acero, [eje([[0.07, 0.0, 0.35], [0.2, 0.35, 2.1], [0.32, 2.66, 3.28], [0.42, 3.72, 3.84], [0.24, 3.84, 4.2], [0.07, 4.2, 4.72]], [0, 0]), solido(circulo(1.2, 48), [], 2.0, 2.14, { bisel: 0.03, biselAbajo: 0.03 }), torno([[0.3, 2.14], [0.3, 2.5]], 24)]],
    [M.rubi, [solido(mas(gira(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return [Math.max(-0.17, Math.cos(a) * 0.17) * 1, Math.sin(a) * 0.17]; }), dirP), [R_ELIPSE * Math.cos(dirP), R_ELIPSE * Math.sin(dirP)]), [], 2.1, 2.46, { bisel: 0.015 })]],
    [M.acero, [solido(gira(platillo2, dirP), [], 2.48, 2.63, { bisel: 0.02 })]],
  ]);
  // Espiral
  const cEsp = new Cinta(620, 0.055, 3.92, 4.1);
  const pE = nueva('espiral', V, [
    [M.espiral, cEsp.geo],
    [M.latonLiso, [torno([[0.24, 3.86], [0.5, 3.86], [0.5, 4.14], [0.24, 4.14]], 28), solido([[0.42, -0.09], [0.64, -0.09], [0.64, 0.09], [0.42, 0.09]], [], 3.9, 4.12, { bisel: 0.01 })]],
  ]);
  pE.cinta = cEsp; pE.collar = pE.interior.children[1];

  /* ---- Cuerda ---- */
  const cMue = new Cinta(1150, 0.105, 0.95, 1.95);
  nueva('muelle', Bar, [[M.muelle, cMue.geo]]).cinta = cMue;
  const ptsR = gira(G.cor_roc.B.pts, G.cor_roc.fB);
  nueva('rochete', Bar, [
    [M.aceroSol, [solido(ptsR, radios(6, 1.75, 4.55, 0.46, { curva: 0.34, r: 0.3 }), 3.30, 3.58, { bisel: 0.05 })]],
    [M.acero, [eje([[1.46, 0.86, 2.3], [0.6, 2.3, 3.3]], [0, 0], 40), solido([[1.4, -0.14], [1.62, -0.1], [1.62, 0.1], [1.4, 0.14]], [], 1.1, 1.8, { bisel: 0.02 })]],
    [M.azul, tornillo(1.05, 3.56, [0, 0], 0.5, 0.3)],
  ]);
  nueva('ruedaCorona', K, [
    [M.aceroSol, [solido(gira(G.cor_roc.A.pts, G.cor_roc.fA), [circulo(1.12, 40)], 3.30, 3.58, { bisel: 0.05, biselAbajo: 0.04 })]],
    [M.acero, [torno([[1.05, 3.2], [1.05, 3.56], [1.0, 3.6], [0, 3.6]], 40)]],
    [M.azul, tornillo(0.72, 3.58, [0, 0], 1.1, 0.24)],
  ]);
  // Trinquete: pivote arriba, pico hacia abajo; el muelle empuja los dientes contra él
  const piv = polar(Bar, 7.05, 138), punta = polar(Bar, 5.27, 161.5), v = resta(punta, piv), lv = Math.hypot(...v), av = Math.atan2(v[1], v[0]);
  const tr = D.u(0.25, D.disco([0, 0], 0.62), D.brazo([0, 0], [lv * 0.55, 0.32], 0.5, 0.36), D.brazo([lv * 0.55, 0.32], [lv - 0.1, 0.02], 0.34, 0.09), D.brazo([0, 0], [-1.25, 0.45], 0.4, 0.2));
  const trPts = gira(contornos(tr, [-2.2, -1.4, lv + 1, 1.6], 0.045)[0], av);
  nueva('trinquete', piv, [
    [M.aceroCirc, [solido(trPts, [], 3.30, 3.56, { bisel: 0.05 })]],
    [M.azul, tornillo(0.42, 3.54, [0, 0], 0.8, 0.22)],
  ]);
  { // tabla de alzada del trinquete frente a la fase del rochete, por choque real de contornos
    const paso = TAU / DIENTES.rochete, n = 60, tab = new Float32Array(n), R = Math.hypot(...resta(piv, Bar));
    const dentro = (p, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > p[1]) !== (Q[j][1] > p[1]) && p[0] < (Q[j][0] - Q[i][0]) * (p[1] - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
    const dP = resta(piv, Bar), pico = trPts.filter(p => Math.hypot(p[0] + dP[0], p[1] + dP[1]) < 6.4);
    for (let i = 0; i < n; i++) {
      const rp = gira(ptsR, i / n * paso).filter(p => { let d = Math.atan2(p[1], p[0]) - 161.5 * Math.PI / 180; d -= TAU * Math.round(d / TAU); return Math.abs(d) < 0.35; });
      const Q = [[0, 0], ...rp];
      let lo = 0, hi = 0.35; const toca = a => { const t = gira(pico, -a).map(p => [p[0] + dP[0], p[1] + dP[1]]); return t.some(p => dentro(p, Q)) || rp.some(p => dentro(rot(resta(p, dP), a), trPts)); };
      if (toca(0)) { for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; toca(m) ? lo = m : hi = m; } tab[i] = hi; }
    }
    piezas.trinquete.tabla = tab; let k = 0, best = 0;                    // fase en la que cae: justo tras el mayor salto
    for (let i = 0; i < n; i++) { const d = tab[i] - tab[(i + 1) % n]; if (d > best) { best = d; k = (i + 1) % n; } }
    FASE_TRINQUETE.v = k / n * paso;
  }
  // Corona, tija y piñón de remontuar
  const zT = 3.44 - DIENTES.piñonCorona * MOD.roc / 2, xP = K[0] + DIENTES.ruedaCorona * MOD.roc / 2;
  const pr = engranaje({ N: DIENTES.piñonCorona, m: MOD.roc, Nc: DIENTES.ruedaCorona, grosor: 1.35, cabeza: 0.75, pie: 1.6 });
  const pasoK = TAU / DIENTES.ruedaCorona; let hueco = G.cor_roc.fA + pasoK / 2; hueco -= pasoK * Math.round(hueco / pasoK);
  const faseP = -hueco * DIENTES.ruedaCorona / DIENTES.piñonCorona;
  const aX = g => g.rotateY(Math.PI / 2);                                // z → x ; x → -z ; y → y
  const estrias = []; { const n = 44; for (let i = 0; i < n; i++) for (const [t, r] of [[0.08, 2.52], [0.3, 2.7], [0.62, 2.7], [0.84, 2.52]]) { const a = (i + t) / n * TAU; estrias.push([r * Math.cos(a), r * Math.sin(a)]); } }
  const co = nueva('corona', [0, 0], [
    [M.cajaPul, [aX(solido(estrias, [], 19.7, 22.5, { bisel: 0.16, biselAbajo: 0.16, viva: 0.4 })), aX(torno([[2.3, 22.45], [2.24, 22.62], [1.5, 22.82], [0, 22.9]], 64)), aX(torno([[0, 19.3], [1.6, 19.3], [1.6, 19.75]], 40))]],
    [M.acero, [aX(eje([[0.34, 9.9, 11.9], [0.62, 11.9, 12.5]], [0, 0])), aX(eje([[0.5, 13.12, 14.2], [0.72, 14.2, 14.8], [0.55, 14.8, 19.6]], [0, 0])), aX(solido(gira(pr.pts, Math.PI + faseP), [], xP - 0.3, xP + 0.3, { bisel: 0.05, biselAbajo: 0.05 }))]],
  ]);
  co.interior.position.z = zT; co.zT = zT;

  /* ---- Minutería ---- */
  nueva('canon', C, [
    [M.acero, [solido(gira(G.can_min.A.pts, G.can_min.fA), [circulo(0.28, 20)], 3.30, 3.62, { bisel: 0.02 }), torno([[0.46, 3.62], [0.46, 5.5], [0.42, 5.54], [0.27, 5.54]], 32)]],
  ]);
  nueva('minuteria', Mi, [
    [M.laton, [solido(gira(G.can_min.B.pts, G.can_min.fB), radios(4, 0.72, 1.48, 0.26, { r: 0.12 }), 3.36, 3.5, { bisel: 0.018 })]],
    [M.acero, [solido(gira(G.min_hor.A.pts, G.min_hor.fA), [circulo(0.2, 16)], 3.5, 4.06, { bisel: 0.015 }), eje([[0.2, 3.1, 4.08], [0.34, 4.08, 4.16]], [0, 0])]],
  ]);
  nueva('horas', C, [
    [M.laton, [solido(gira(G.min_hor.B.pts, G.min_hor.fB), [circulo(0.5, 28), ...radios(4, 0.85, 1.55, 0.26, { r: 0.12 })], 3.84, 3.98, { bisel: 0.018 }), torno([[0.72, 3.98], [0.72, 5.1], [0.68, 5.14], [0.5, 5.14]], 32)]],
  ]);

  /* ---- Agujas: hoja calada, propia de este reloj ---- */
  const aguja = (L, w, r, hueco0, hueco1, cola) => {
    const f = D.u(0.25, D.disco([0, 0], r), D.brazo([0, 0], [0, -cola], w * 0.36, w * 0.5), D.brazo([0, 0], [0, L * 0.52], w * 0.34, w * 0.5), D.brazo([0, L * 0.52], [0, L - 0.03], w * 0.5, 0.035));
    const h = D.brazo([0, hueco0], [0, hueco1], w * 0.10, w * 0.24);
    const ls = contornos(D.menos(0.02, f, h), [-1.6, -cola - 1.2, 1.6, L + 0.3], 0.035);
    return [ls[0], ls.slice(1)];
  };
  const [hb, hh] = aguja(8.4, 0.92, 1.0, 2.6, 5.4, 0), [mb, mh] = aguja(13.0, 0.74, 0.8, 4.4, 9.2, 2.4);
  nueva('horaria', C, [[M.azul, [solido(hb, [...hh, circulo(0.7, 30)], 5.0, 5.16, { bisel: 0.06, viva: 0.9 })]]]);
  nueva('minutero', C, [[M.azul, [solido(mb, [...mh, circulo(0.3, 20)], 5.48, 5.62, { bisel: 0.055, viva: 0.9 })]], [M.acero, [torno([[0.44, 5.6], [0.44, 5.68], [0.36, 5.76], [0, 5.8]], 32)]]]);
  const sg = contornos(D.menos(0.02, D.u(0.12, D.disco([0, 0], 0.3), D.brazo([0, -0.9], [0, 2.66], 0.075, 0.03), D.disco([0, -1.05], 0.27)), D.disco([0, -1.05], 0.13)), [-0.6, -1.5, 0.6, 2.8], 0.022);
  nueva('segundero', S, [[M.azul, [solido(sg[0], sg.slice(1), 3.74, 3.82, { bisel: 0.02, viva: 0.9 })]], [M.acero, [torno([[0.16, 3.8], [0.16, 3.9], [0, 3.96]], 20)]]]);

  /* ---- Aro de horas y pequeño segundero ---- */
  const trazo = (c, a, r0, r1, w, z0, z1, b = 0) => { const p = [[r0, -w], [r1, -w], [r1, w], [r0, w]]; return solido(mas(gira(p, a), c), [], z0, z1, { bisel: b, viva: 0.2 }); };
  const marcas = [], indices = [], segs = [];
  for (let i = 0; i < 60; i++) { const a = Math.PI / 2 - i / 60 * TAU; if (i % 5) marcas.push(trazo([0, 0], a, 14.98, 15.42, 0.045, 4.99, 5.005)); else marcas.push(trazo([0, 0], a, 15.0, 15.42, 0.1, 4.99, 5.005)); segs.push(trazo(S, a, i % 5 ? 2.72 : 2.56, 2.84, i % 5 ? 0.014 : 0.03, 3.485, 3.495)); }
  for (let i = 0; i < 12; i++) { const a = Math.PI / 2 - i / 12 * TAU; const l = i % 3 ? 14.12 : 13.72; if (i) indices.push(trazo([0, 0], a, l, 14.8, 0.17, 4.98, 5.22, 0.09)); else for (const d of [-0.019, 0.019]) indices.push(trazo([0, 0], a + d, l, 14.8, 0.15, 4.98, 5.22, 0.08)); }
  marcas.push(solido(circulo(15.45, 160), [circulo(15.42, 160)], 4.99, 5.005, { bisel: 0 }));
  nueva('aro', [0, 0], [
    [M.esfera, [solido(circulo(15.68, 180), [circulo(13.95, 180)], 4.78, 5.0, { bisel: 0.05 }), solido(circulo(2.96, 90, S), [circulo(2.36, 90, S)], 3.34, 3.49, { bisel: 0.03 })]],
    [M.tinta, [...marcas, ...segs]], [M.azul, indices],
    [M.cajaPul, [torno([[13.95, 4.8], [13.95, 5.0]], 160), solido(circulo(13.97, 160), [circulo(13.86, 160)], 4.84, 5.03, { bisel: 0.03 })]],
  ]);

  /* ---- Platina, puentes ---- */
  nueva('platina', [0, 0], [
    [M.platina, [solido(circulo(15.6, 180), [circulo(0.7, 24, E), circulo(0.7, 24, P), circulo(0.7, 24, T), circulo(0.7, 24, S), circulo(0.95, 28, V)], -1.1, 0, { bisel: 0.08 })]],
    [M.latonLiso, [E, P, T, S].map(c => torno([[0.7, -0.4], [0.7, 0.0], [0.62, 0.03], [0.46, 0.03], [0.44, -0.02], [0.44, -0.4]], 32, c)).concat(torno([[0.95, -0.4], [0.95, 0.0], [0.87, 0.03], [0.6, 0.03], [0.58, -0.02], [0.58, -0.4]], 36, V))],
    [M.rubi, [E, P, T, S].map(c => aroRubi(0.45, 0.11, 0.0, c)).concat(aroRubi(0.59, 0.09, 0.0, V))],
    [M.acero, [ // pasadores de limitación del áncora
      ...[-1, 1].map(s => { const L = 3.1, q = rot(loc(L, 0), s * ESC.fb), t = rot([nB[0], nB[1]], s * ESC.fb), wl = 0.26 + (0.17 - 0.26) * L / 3.7, p = [q[0] + s * t[0] * (wl + 0.13), q[1] + s * t[1] * (wl + 0.13)], w = rot(p, giroE); return torno([[0.13, 0], [0.13, 2.5], [0.1, 2.54], [0, 2.54]], 20, [P[0] + w[0], P[1] + w[1]]); })]],
  ]);
  const puente = (id, f, caja, z0, z1, { patas = [], torn = [], extra = [], bis = 0.13, centro } = {}) => {
    const l = contornos(f, caja, 0.085);
    const cuerpo = [solido(l[0], l.slice(1).filter(h => h.length > 8), z0, z1, { bisel: bis, viva: 0.9 })];
    const tG = [], cG = [];
    for (const [c, r] of torn) { tG.push(tornillo(r, z1 - 0.06, c, c[0] * 1.7 + c[1])); cG.push(torno([[r + 0.13, z1 + 0.004], [r + 0.02, z1 - 0.05]], 36, c)); }
    const js = extra.map(([c, r, ri, rc]) => [aroRubi(r, ri, z1 + 0.012, c), rc && torno([[rc, z1 - 0.05], [rc, z1 + 0.02], [rc - 0.05, z1 + 0.05], [r + 0.03, z1 + 0.05], [r, z1 + 0.02], [r, z1 - 0.3]], 36, c)]);
    const partes = [[M.puente, cuerpo], [M.azul, tG], [M.cajaPul, [...cG, ...patas.map(([c, r]) => torno([[r, 0], [r, z0 + 0.02]], 36, c))]]];
    if (js.length) partes.push([M.rubi, js.map(j => j[0])], [M.oro, js.map(j => j[1]).filter(Boolean)]);
    return nueva(id, [0, 0], partes.filter(p => p[1].length));
  };
  const borde = D.disco([0, 0], 14.9), libreV = D.disco(V, 6.0);
  // Puente de barrilete y centro: la gran superficie con Côtes de Genève
  const ventana = D.menos(0.5, D.disco(Bar, 5.35), D.brazo(Bar, polar(Bar, 7, 236), 0.5, 0.75), D.brazo(Bar, polar(Bar, 7, 56), 0.5, 0.75), D.disco(Bar, 1.5));
  const corte1 = D.semi([0.6, -1.25], -90 * Math.PI / 180 + 0.06);
  const fPB = D.menos(0.35, D.u(0.8, D.i(0.6, borde, corte1, D.menos(0.3, D.semi([-6.2, 0], Math.PI), libreV)), D.disco(C, 1.35)), ventana, D.poli([[11.75, -1.55], [16, -1.55], [16, 1.55], [11.75, 1.55]]));
  const tPB = [polar([0, 0], 13.3, 112), polar([0, 0], 13.35, 22), polar([0, 0], 13.4, 62)];
  puente('pBarrilete', fPB, [-15.2, -15.2, 15.2, 15.2], 2.62, 3.2, { patas: [...tPB.map(p => [p, 1.0])], torn: tPB.map(p => [p, 0.72]).concat([[[-3.6, 6.3], 0.5]]), extra: [[C, 0.62, 0.3, 0.95]] });
  // Puente de rodaje: tres dedos
  const raizR = [9.4, -8.3];
  const cuerpoR = D.i(0.6, borde, D.semi([0.6, -1.55], 90 * Math.PI / 180 + 0.06), D.u(1.2, D.semi([5.6, 0], Math.PI), D.disco([4.2, -13.8], 2.6)));
  const fPR = D.menos(0.3, D.i(0.3, borde, D.u(1.0, cuerpoR, D.brazo([7, -5.0], T, 1.0, 0.85), D.brazo([5.4, -9.8], S, 0.9, 0.72), D.brazo([3.8, -12.8], polar(E, 0.0, 0), 1.0, 0.62))), D.poli([[11.75, -1.75], [16, -1.75], [16, 1.75], [11.75, 1.75]]));
  const tPR = [polar([0, 0], 13.3, -70), polar([0, 0], 13.35, -20)];
  puente('pRodaje', fPR, [-15.2, -15.2, 15.2, 0], 2.62, 3.2, { patas: tPR.map(p => [p, 1.0]), torn: tPR.map(p => [p, 0.72]).concat([[[9.6, -8.2], 0.5]]), extra: [[T, 0.42, 0.11, 0.7], [S, 0.4, 0.13, 0], [E, 0.38, 0.09, 0.56]] });
  // Puente de áncora
  const uPE = resta(P, E), aPE = Math.atan2(uPE[1], uPE[0]) * 180 / Math.PI, a1 = polar(P, 3.3, aPE + 62);
  puente('pAncora', D.u(0.9, D.disco(P, 0.62), D.brazo(P, a1, 0.42, 0.85), D.disco(a1, 1.0)), [-14, -14, 0, 0], 2.66, 3.02, { patas: [[a1, 0.9]], torn: [[a1, 0.5]], extra: [[P, 0.34, 0.09, 0]], bis: 0.1 });
  // Puente del volante, con raqueta y pitón
  const pie = polar(V, 7.0, 126), pie2 = polar(V, 7.35, 101);
  const angE = 126 - 52, pit = polar(V, 3.42, angE);
  const gallo = puente('pVolante', D.menos(0.3, D.i(0.4, borde, D.u(1.6, D.brazo(V, polar(V, 5.4, 122), 0.95, 1.25), D.disco(pie, 1.35), D.disco(pie2, 1.1), D.brazo(V, pit, 0.7, 0.42)))), [-15.2, -4, 0, 15.2], 4.24, 4.72, { patas: [[pie, 1.1], [pie2, 0.9]], torn: [[pie, 0.72], [pie2, 0.5]], bis: 0.12 });
  // raqueta: gira alrededor del rubí y alarga o acorta la espiral
  const rq = contornos(D.menos(0.05, D.u(0.4, D.disco([0, 0], 1.12), D.brazo([0, 0], [3.35, 0], 0.32, 0.2), D.brazo([0, 0], [-3.9, 0], 0.34, 0.09)), D.disco([0, 0], 0.72)), [-4.4, -1.5, 3.9, 1.5], 0.05);
  const mR = metal(M.aceroSol.userData.spec), raqueta = new THREE.Mesh(unir([solido(rq[0], rq.slice(1), 4.74, 4.86, { bisel: 0.035, viva: 0.9 }), ...[-0.09, 0.09].map(d => torno([[0.045, 3.86], [0.045, 4.76]], 10, [3.27 + d, 0]))]), mR);
  const fijo = [aroRubi(0.55, 0.05, 4.86, V, 36)], inc = torno([[0.72, 4.7], [0.72, 4.88], [0.66, 4.92], [0.58, 4.92], [0.55, 4.86]], 40, V);
  for (const [g, m] of [[unir(fijo), M.rubi], [inc, M.oro], [unir([solido(mas(gira(redondear([[-0.2, -0.16], [0.24, -0.16], [0.24, 0.16], [-0.2, 0.16]], 0.05), angE * Math.PI / 180), pit), [], 3.82, 4.3, { bisel: 0.03 })]), M.acero], [tornillo(0.2, 4.68, pit, 0.6, 0.14), M.azul]]) {
    const mm = metal(m.userData.spec), me = new THREE.Mesh(g, mm); me.castShadow = me.receiveShadow = true; me.userData.pieza = 'pVolante'; gallo.interior.add(me); gallo.mats.push(mm);
  }
  raqueta.castShadow = raqueta.receiveShadow = true; raqueta.userData.pieza = 'pVolante'; raqueta.position.set(V[0], V[1], 0); gallo.interior.add(raqueta); gallo.mats.push(mR);
  gallo.raqueta = raqueta; gallo.angE = angE * Math.PI / 180;
  // grabado del puente de rodaje
  grabar(piezas.pRodaje);

  /* ---- Caja y correa ---- */
  const asa = redondear([[14.8, -2.2], [14.8, 3.7], [17.6, 3.3], [20.2, 1.9], [22.3, -0.4], [23.6, -3.6], [22.6, -4.5], [21.0, -3.9], [18.6, -2.4]], 1.3, 7);
  const asas = []; for (const x of [-1, 1]) for (const y of [-1, 1]) { const g = solido(asa, [], 0, 2.2, { bisel: 0.42, biselAbajo: 0.42, viva: 0.6 }); /* (y,z) extruido en x */ const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), u = n.getX(i), w = n.getY(i), t = n.getZ(i); p.setXYZ(i, x * (9.3 + c), y * a, b); n.setXYZ(i, x * t, y * u, w); } if (x * y < 0) { /* conserva la orientación */ } else { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; orientar(g); asas.push(g); }
  const caja = nueva('caja', [0, 0], [
    [M.caja, [torno([[0, -2.9], [15.2, -2.9], [17.2, -2.4], [18.0, -1.6], [18.15, -1.3], [18.15, 3.7], [18.05, 3.9]], 180), torno([[15.72, 5.2], [15.72, -1.6], [0, -1.6]], 160), ...asas]],
    [M.cajaPul, [torno([[18.05, 3.9], [17.55, 4.1], [17.6, 4.45], [17.42, 5.1], [16.95, 5.62], [16.4, 5.78], [16.1, 5.72], [15.72, 5.2]], 180)]],
    [M.acero, [-1, 1].map(s => { const g = eje([[0.42, -9.4, 9.4]], [0, 0], 16); g.rotateY(Math.PI / 2).translate(0, s * 21.7, -2.3); return g; })],
    [M.cuero, [-1, 1].map(s => correa(s))], [M.hilo, [-1, 1].flatMap(s => puntadas(s))],
  ]);
  return { raiz, piezas, M };
}

function orientar(g) { // coloca los triángulos según la normal guardada
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); m.fromBufferAttribute(n, ix[i]);
    if (b.sub(a).cross(c.sub(a)).dot(m) < 0) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  }
}
// La correa sale de las asas, baja hasta la mesa y sigue plana
const via = t => { const y = 17.0 + t * 64, z = -7.0 + 5.6 * Math.pow(Math.min(1, Math.max(0, 1 - (y - 18.35) / 19)), 2); return [y, z]; };
const anchoC = y => 9.15 - Math.min(1, Math.max(0, (y - 24) / 45)) * 1.2, gruesoC = y => 1.05 + 0.75 * Math.exp(-Math.pow((y - 23) / 7, 2));
function correa(s) {
  const pos = [], idx = [], nT = 90, sec = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20 * 2 - 1; sec.push([u, 1]); } for (let i = 20; i >= 0; i--) sec.push([i / 20 * 2 - 1, -1]);
  for (let i = 0; i <= nT; i++) {
    const t = Math.pow(i / nT, 1.4), [y, z] = via(t), [y2, z2] = via(t + 1e-3), l = Math.hypot(y2 - y, z2 - z), ny = -(z2 - z) / l, nz = (y2 - y) / l, w = anchoC(y), g = gruesoC(y);
    for (const [u, k] of sec) { const b = 1 - Math.pow(Math.abs(u), 7) * 0.75, pad = 0.45 + 0.75 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u) / 0.80, 8)), 0.5), h = k > 0 ? g * b * pad : -0.55 * b; pos.push(u * w, s * (y + ny * h), z + nz * h); }
  }
  const m = sec.length; for (let i = 0; i < nT; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = a + m, d = b + m; s > 0 ? idx.push(a, d, c, a, b, d) : idx.push(a, c, d, a, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; if (n.getZ(10) < 0) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); orientar(g);
  g.index = new THREE.BufferAttribute(new Uint32Array(g.index.array), 1); return g;
}
function puntadas(s) {
  const gs = []; let t = 0.03;
  while (t < 0.98) {
    const [y, z] = via(t), [y2, z2] = via(t + 1e-3), a = Math.atan2(z2 - z, y2 - y), w = anchoC(y) * 0.86, h = gruesoC(y) * 0.45 + 0.02;
    for (const x of [-1, 1]) { const g = torno([[0, -0.62], [0.12, -0.55], [0.17, -0.3], [0.17, 0.3], [0.12, 0.55], [0, 0.62]], 8); g.scale(1, 0.7, 1); g.rotateX(-Math.PI / 2).rotateZ(x * s * 0.0).rotateX(a).translate(0, y - Math.sin(a) * h, z + Math.cos(a) * h + 0.1); if (s < 0) g.rotateZ(Math.PI); g.translate(x * w, 0, 0); gs.push(g); }
    t += 1.85 / 62;
  }
  return gs;
}
// Texto grabado y dorado sobre un puente
function grabar(pz) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center';
  const pinta = () => { x.clearRect(0, 0, 1024, 512); x.font = 'italic 400 168px Alegreya'; x.fillText('Tictac', 512, 190); x.font = '500 62px "Alegreya Sans"'; x.letterSpacing = '9px'; x.fillText('21 600 A/h', 512, 300); x.fillText('14 RUBÍES', 512, 386); t.needsUpdate = true; };
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; pinta(); document.fonts?.load('italic 400 60px Alegreya').then(() => document.fonts.load('500 60px "Alegreya Sans"')).then(pinta).catch(() => { });
  const m = new THREE.MeshStandardMaterial({ color: 0x6b4a16, metalness: 0.85, roughness: 0.35, alphaMap: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.7), m); p.position.set(10.05, -5.35, 3.215); p.renderOrder = 2; p.raycast = () => { }; pz.interior.add(p); pz.texto = p;
}

/* ---------- Curvas elásticas ---------- */
// Muelle real: longitud fija. Lo que está apretado contra el árbol y lo que descansa en la pared se
// reparte hasta que el número de espiras coincide con las vueltas de cuerda.
const RM = { R: 5.70, r: 1.55, g: 0.165 }; RM.L = Math.PI * (RM.R ** 2 - RM.r ** 2) / 2 / RM.g;
const nM = 1150, mx = new Float32Array(nM), my = new Float32Array(nM), ma = new Float32Array(nM), mr = new Float32Array(nM);
function vueltasMuelle(f) {
  const q = RM.g * RM.L / Math.PI, d = 0.11; let a = 0;
  for (let i = 0; i < nM; i++) {
    const s = i / (nM - 1), rw = Math.sqrt(RM.r ** 2 + s * q), ru = Math.sqrt(RM.R ** 2 - (1 - s) * q);
    let k = (s - f * (1 + 2 * d) + 2 * d) / (2 * d); k = Math.max(0, Math.min(1, k)); k = k * k * (3 - 2 * k);
    mr[i] = rw + (ru - rw) * k; if (i) a += RM.L / (nM - 1) / ((mr[i] + mr[i - 1]) / 2); ma[i] = a;
  }
  return a / TAU;
}
const vMin = vueltasMuelle(0), vMax = vueltasMuelle(1);
export const ESPIRAS = { vMin, vMax };
export function ponerMuelle(cinta, cuerda) {
  const obj = vMin + (vMax - vMin) * Math.min(1, cuerda / VUELTAS_CUERDA); let a = 0, b = 1;
  for (let i = 0; i < 16; i++) { const m = (a + b) / 2; vueltasMuelle(m) < obj ? a = m : b = m; }
  // el extremo exterior va enganchado al tambor (ángulo 0); el interior queda donde está el árbol
  const fin = ma[nM - 1]; for (let i = 0; i < nM; i++) { const t = -(ma[i] - fin); mx[i] = mr[i] * Math.cos(t); my[i] = mr[i] * Math.sin(t); }
  cinta.poner(mx, my); return fin;                                        // giro del extremo interior respecto al tambor
}
// Espiral: lámina inextensible con curvatura uniforme añadida (θ/L), sujeta en el pitón y en el volante
const nE = 620, eR0 = 0.62, eR1 = 3.27, eV = 11.4, ek = new Float32Array(nE), et = new Float32Array(nE), ex = new Float32Array(nE), ey = new Float32Array(nE), bx = new Float32Array(nE), by = new Float32Array(nE);
let eL = 0; const eds = new Float32Array(nE);
{ for (let i = 0; i < nE; i++) { const t = i / (nE - 1), r = eR1 + (eR0 - eR1) * t, a = t * eV * TAU; bx[i] = r * Math.cos(a); by[i] = r * Math.sin(a); if (i) { eds[i] = Math.hypot(bx[i] - bx[i - 1], by[i] - by[i - 1]); eL += eds[i]; } } for (let i = 1; i < nE; i++) et[i] = Math.atan2(by[i] - by[i - 1], bx[i] - bx[i - 1]); }
export const ANG_COLLAR = (eV % 1) * TAU;
export function ponerEspiral(cinta, th, giro) {
  let x = bx[0], y = by[0], s = 0; const c = Math.cos(giro), sn = Math.sin(giro);
  ex[0] = x; ey[0] = y;
  for (let i = 1; i < nE; i++) { s += eds[i]; const a = et[i] + th * s / eL; x += Math.cos(a) * eds[i]; y += Math.sin(a) * eds[i]; ex[i] = x; ey[i] = y; }
  const a = ANG_COLLAR + th, dx = eR0 * Math.cos(a) - x, dy = eR0 * Math.sin(a) - y; s = 0;
  for (let i = 0; i < nE; i++) { s += eds[i]; const k = s / eL, w = k * k * (3 - 2 * k), u = ex[i] + dx * w, v = ey[i] + dy * w; ex[i] = u * c - v * sn; ey[i] = u * sn + v * c; }
  cinta.poner(ex, ey);
}
