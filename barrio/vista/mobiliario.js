// Mobiliario urbano, árboles y pequeños objetos fijos
import * as THREE from '../lib/three.module.min.js';
import { M, Geo } from './geo.js';
import { RW, CW, BOX } from '../sim/ciudad.js';
import { azar } from '../sim/azar.js';
import { COL } from './terreno.js';
import { Cara } from './edificios.js';

const PI = Math.PI;
export function copa(g, x, y, z, R, r, n = 7) {   // bola de follaje irregular
  const m = 5, b = g.nv, L = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) L.push(i === n ? L[L.length - n] : (j === 0 || j === m) && i ? L[L.length - i] : 1 + r.en(-.17, .17));
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI + j * .4, t = j / m * PI - PI / 2, k = L[j * (n + 1) + i] * R, c = Math.cos(t), dx = Math.cos(a) * c, dy = Math.sin(t), dz = Math.sin(a) * c; g.v(x + dx * k, y + dy * k * .86, z + dz * k, dx, dy, dz); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = b + j * (n + 1) + i; g.x.push(q, q + n + 1, q + n + 2, q, q + n + 2, q + 1); }
}
const ARBOL = {
  platano: { t: [.55, .47, .38], c: [[.55, .56, .27], [.63, .58, .27], [.72, .58, .25]], h: 1.0, R: .62, n: 5, a: 2.0 },
  roble: { t: [.38, .3, .23], c: [[.5, .47, .22], [.64, .47, .2], [.72, .46, .2]], h: .72, R: .66, n: 6, a: 1.75 },
  arce: { t: [.42, .32, .26], c: [[.74, .36, .18], [.8, .47, .2], [.67, .29, .17]], h: .72, R: .54, n: 5, a: 1.7 },
  frutal: { t: [.4, .31, .25], c: [[.48, .54, .28], [.56, .58, .3]], h: .55, R: .5, n: 4, a: 1.25 },
  calle: { t: [.45, .37, .3], c: [[.52, .56, .29], [.62, .59, .28]], h: 1.15, R: .52, n: 4, a: 2.0 },
};
function geoArbol(tipo, v) {
  const g = new Geo(), r = azar(tipo + v);
  if (tipo === 'pino') { // pino silvestre: tronco anaranjado y copas aplastadas arriba
    g.pinta([.66, .42, .28], M.MADERA); g.cil(0, -.2, 0, .1, .055, 2.0, 6, false); const c = [[.3, .4, .27], [.27, .37, .27], [.35, .43, .26]]; for (let i = 0; i < 5; i++) { const a = i * 2.4 + v, d = i ? r.en(.2, .36) : 0; g.pinta(c[i % 3], M.HOJA); copa(g, Math.cos(a) * d, 1.35 + i * .2, Math.sin(a) * d, r.en(.34, .46), r, 7); }
  } else if (tipo === 'abeto') { g.pinta([.5, .35, .25], M.MADERA); g.cil(0, -.2, 0, .07, .05, .5, 5, false); const n = 4; for (let i = 0; i < n; i++) { g.pinta([[.27, .37, .27], [.3, .4, .28]][i & 1], M.HOJA); g.cil(0, .22 + i * .36, 0, .52 - i * .115, .02, .62, 7, false, i * .7); } }
  else if (tipo === 'cipres') { g.pinta([.4, .32, .26], M.MADERA); g.cil(0, -.2, 0, .06, .05, .4, 5, false); g.pinta([.27, .36, .25], M.HOJA); g.torno(0, .1, 0, [[.05, 0], [.24, .25], [.28, .7], [.22, 1.4], [.1, 2.0], [0, 2.3]], 8); }
  else { const A = ARBOL[tipo]; g.pinta(A.t, M.MADERA); g.cil(0, -.2, 0, .085, .05, A.h + .5, 6, false); for (let i = 0; i < A.n; i++) { const a = i * 2.4 + v * 1.3, d = i ? A.R * r.en(.45, .72) : 0; g.pinta(A.c[(i + v) % A.c.length], M.HOJA); copa(g, Math.cos(a) * d, A.h + A.R * (i ? r.en(.55, 1) : 1.25), Math.sin(a) * d, A.R * (i ? r.en(.62, .82) : .88), r, 7); } }
  return g.geometria();
}
export function arboles(C, H, mat, V) {
  const r = azar('arboles·' + C.semilla), L = C.limites, por = {}, pon = (t, x, z, e) => { const v = r.ent(0, 1); (por[t + v] ??= { t, v, l: [] }).l.push([x, z, e, r.en(0, 6.28), r.en(.86, 1.12), r.en(-.05, .05)]); };
  for (const a of C.arboles) pon(a.t, a.x, a.z, a.e);
  // pinar de Abantos y dehesa de los bordes: decorado fijo, no figurantes
  const zN = H.zN, camino = x => zN - 6 - 3 * Math.sin(x * .09); let n = 0;
  for (let q = 0; q < 2600 && n < 560; q++) { const x = r.en(L.x0 + .7, L.x1 - .7), z = r.en(L.z0 + .7, zN + .2); const dens = .25 + .75 * Math.max(0, Math.min(1, (zN - z) / 12)), man = Math.sin(x * .21 + 1.3) * Math.sin(z * .27 + x * .06); if (Math.abs(z - camino(x)) < 1 || r() > dens || man < -.45 || Math.hypot(x - C.transformador.x, z - C.transformador.z) < 2) continue; if (V.ocupa.some(o => Math.hypot(o[0] - x, o[1] - z) < 1.05)) continue; V.ocupa.push([x, z]); pon(r.si(.72) ? 'pino' : r.si(.6) ? 'abeto' : 'roble', x, z, r.en(.72, 1.25)); n++; }
  const libre = (x, z) => !V.ocupa.some(o => Math.hypot(o[0] - x, o[1] - z) < 1.3);
  const zS = C.hz[C.hz.length - 1] + CW, xO = C.vx[0] - CW, xE = C.vx[C.vx.length - 1] + CW;
  for (let q = 0; q < 700; q++) { const x = r.en(L.x0 + .8, L.x1 - .8), z = r.en(zN, L.z1 - .8), fuera = x < xO - .8 || x > xE + .8 || z > zS + .8 && (Math.abs(z - C.zRio(x)) > C.anchoRio + .9) && (z < C.parque.z0 - .5 || x < C.parque.x0 - .6 || x > C.parque.x1 + .6); if (!fuera || C.puentes.some(p => Math.abs(p.x - x) < 1.6) || !libre(x, z) || r.si(.35)) continue; V.ocupa.push([x, z]); pon(r.de(['roble', 'roble', 'pino', 'arce', 'frutal']), x, z, r.en(.6, 1.15)); }
  V.arboles = []; const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), eu = new THREE.Euler();
  const grupo = new THREE.Group();
  for (const k in por) { const { t, v, l } = por[k], g = geoArbol(t, v), I = new THREE.InstancedMesh(g, mat, l.length), col = new Float32Array(l.length * 4).fill(1); I.customDepthMaterial = mat.prof; I.castShadow = I.receiveShadow = true; I.frustumCulled = false; l.forEach(([x, z, e, a, f, i], n2) => { const y = H.suelo(x, z); q.setFromEuler(eu.set(i, a, i * .7)); m.compose(p.set(x, y, z), q, s.set(e, e * f, e)); I.setMatrixAt(n2, m); }); g.setAttribute('iCol', new THREE.InstancedBufferAttribute(col, 4)); grupo.add(I); V.arboles.push(I); }
  return grupo;
}

export function silla(g, x, y, z, a, col = [.6, .42, .28]) { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + u * c + v * s, z - u * s + v * c]; g.pinta(col, M.MADERA); g.cajaR(x, y + .15, z, .22, .025, .22, a); const b = P(0, -.105); g.cajaR(b[0], y + .17, b[1], .2, .17, .02, a); for (const u of [-.09, .09]) for (const v of [-.09, .09]) { const p = P(u, v); g.cajaR(p[0], y, p[1], .022, .15, .022, a); } }
export function banco(g, x, y, z, a) { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + u * c + v * s, z - u * s + v * c]; g.pinta([.52, .35, .23], M.MADERA); for (const v of [-.09, 0, .09]) { const p = P(0, v); g.cajaR(p[0], y + .165, p[1], 1, .025, .07, a); } for (const h of [.25, .33]) { const p = P(0, -.14); g.cajaR(p[0], y + h, p[1], 1, .055, .022, a); } g.pinta(COL.hierro, M.LISO); for (const u of [-.42, .42]) { let p = P(u, 0); g.cajaR(p[0], y, p[1], .035, .165, .24, a); p = P(u, -.14); g.cajaR(p[0], y + .1, p[1], .03, .29, .025, a); } }

export function farola(g, x, y, z, alta) {
  const h = alta ? 1.95 : 1.6; g.pinta(COL.hierro, M.LISO); g.cil(x, y, z, .075, .055, .12, 8); g.cil(x, y + .12, z, .045, .03, .25, 6, false); g.cil(x, y + .3, z, .024, .018, h - .3, 6, false); g.cil(x, y + h - .02, z, .03, .055, .05, 6);
  g.pinta([.97, .86, .62], M.FAROL); g.cil(x, y + h + .03, z, .045, .075, .17, 6, false); g.pinta(COL.hierro, M.LISO); g.cil(x, y + h + .2, z, .1, .015, .09, 6);
}

export function mobiliario(C, H, geoDe, V) {
  const r = azar('muebles·' + C.semilla), S = H.suelo; V.ocupa ??= [];
  for (const f of C.farolas) { const g = geoDe(f.x, f.z); farola(g, f.x, S(f.x, f.z) - .01, f.z, f.calle); V.focos.push({ x: f.x, z: f.z, r: f.calle ? 3.3 : 2.9, k: 1, farol: 1 }); }
  for (const b of C.bancos) banco(geoDe(b.x, b.z), b.x, S(b.x, b.z), b.z, b.rot);
  // terrazas: mesas y sillas; los parasoles los abre quien sirve
  V.parasoles = [];
  for (const T of C.terrazas || []) {
    const g = geoDe((T.x0 + T.x1) / 2, (T.z0 + T.z1) / 2); if (T.suelo === 'tarima') { const y = S((T.x0 + T.x1) / 2, (T.z0 + T.z1) / 2); g.pinta(COL.madera, M.MADERA); g.manto(T.x0, T.z0, T.x1, T.z1, C.altura, .15, .14, 2); g.pinta(COL.maderaO, M.MADERA); const zc = C.superficie((T.x0 + T.x1) / 2, T.z1 + .5) === 1 ? T.z1 : T.z0; g.caja(T.x0, y - .1, zc - .03, T.x1, y + .26, zc + .03); for (const x of [T.x0, T.x1]) g.caja(x - .03, y - .1, T.z0, x + .03, y + .26, T.z1); }
    for (const m of T.mesas) { const y = S(m.x, m.z); g.pinta([.86, .82, .74], M.LISO); g.cil(m.x, y + .27, m.z, .19, .19, .025, 10); g.pinta(COL.hierro, M.LISO); g.cil(m.x, y, m.z, .1, .02, .05, 6, false); g.cil(m.x, y, m.z, .018, .018, .28, 5, false); V.parasoles.push({ x: m.x, y, z: m.z, u: T.u, e: T.suelo === 'tarima' ? .72 : 1 }); }
    for (const s of C.sitios) if (s.terraza === T.u) silla(g, s.x, S(s.x, s.z), s.z, s.rot, [.48, .36, .27]);
  }
  // paradas del tranvía
  V.paneles = [];
  for (const p of C.tranvia.paradas) for (const l of p.lados) {
    const g = geoDe(l.x, l.z), y = S(l.x, l.z), X = l.eje === 'x', o = l.sg * .52, x = X ? l.x : l.x + o, z = X ? l.z + o : l.z, a = X ? 0 : PI / 2, P = (u, v) => X ? [l.x + u, l.z + v * l.sg] : [l.x + v * l.sg, l.z + u];
    g.pinta(COL.hierro, M.LISO); for (const u of [-1.15, 1.15]) { const q = P(u, .5); g.cajaC(q[0], y + .62, q[1], .05, 1.24, .05, 'b'); } g.pinta([.4, .2, .17], M.MADERA); { const q = P(0, .22); g.cajaR(q[0], y + 1.22, q[1], 2.6, .05, .82, a); } g.pinta([.83, .78, .66], M.LISO); { const q = P(0, -.2); g.cajaR(q[0], y + 1.17, q[1], 2.6, .12, .03, a); }
    g.pinta([.5, .56, .56], M.VIDRIO); { const q = P(0, .53); g.cajaR(q[0], y + .3, q[1], 2.2, .75, .02, a); }
    { const q = P(-1.5, .1); g.pinta(COL.hierro, M.LISO); g.cil(q[0], y, q[1], .02, .02, 1.5, 5, false); V.rotulos.push({ texto: p.nombre, x: q[0], y: y + 1.42, z: q[1], libre: X ? 0 : 1, ancho: Math.max(.7, .1 * p.nombre.length + .2), alto: .22, fondo: [.4, .2, .17], tinta: [.95, .89, .74], b: -1 }); }
    V.focos.push({ x: l.x, z: l.z, r: 1.9, k: .6, farol: 1 });
  }
  // semáforos
  V.semaforos = [];
  for (const n of C.cruces) if (n.semaforo) for (const k in n.brazos) {
    const e = n.brazos[k]; if (e.peatonal) continue; const o = { E: [1, 0], O: [-1, 0], S: [0, 1], N: [0, -1] }[k], der = [-o[1], o[0]]; // quien llega por este brazo circula hacia −o, su derecha es −der
    const x = n.x + o[0] * (BOX - .12) + der[0] * -(RW + .17), z = n.z + o[1] * (BOX - .12) + der[1] * -(RW + .17), g = geoDe(x, z), y = S(x, z), rot = Math.atan2(o[0], o[1]);
    g.pinta([.2, .24, .22], M.LISO); g.cil(x, y, z, .032, .024, 1.05, 6, false); g.cajaR(x, y + 1.0, z, .12, .34, .1, rot); g.pinta([.2, .24, .22], M.LISO); g.cajaR(x, y + 1.34, z, .15, .02, .16, rot);
    V.semaforos.push({ n, eje: e.eje, x: x + o[0] * .056, y: y + 1.0, z: z + o[1] * .056, rot });
  }
  // templete de la música
  { const t = C.templete, g = geoDe(t.x, t.z), y = C.altura(t.x, t.z) + .12; g.pinta(COL.granito, M.SILLAR); g.cil(t.x, y - .2, t.z, 1.12, 1.1, .6, 8, true, PI / 8); g.pinta(COL.madera, M.MADERA); g.cil(t.x, y + .4, t.z, 1.02, 1.02, .02, 8, true, PI / 8); g.pinta([.22, .32, .29], M.LISO); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + PI / 8, x = t.x + Math.cos(a) * .96, z = t.z + Math.sin(a) * .96; g.cil(x, y + .4, z, .03, .025, 1.45, 6, false); if (i !== 1) { const b = a + PI / 4, x2 = t.x + Math.cos(b) * .96, z2 = t.z + Math.sin(b) * .96, l = Math.hypot(x2 - x, z2 - z), rr = Math.atan2(-(z2 - z), x2 - x); for (const q of [.5, .66]) g.cajaR((x + x2) / 2, y + q, (z + z2) / 2, l, .02, .02, rr); } }
    g.cil(t.x, y + 1.8, t.z, 1.12, 1.12, .1, 8, true, PI / 8); g.pinta(COL.pizarra, M.PIZARRA); g.cil(t.x, y + 1.9, t.z, 1.2, .3, .55, 8, false, PI / 8); g.pinta([.22, .32, .29], M.LISO); g.cil(t.x, y + 2.45, t.z, .3, .3, .16, 8); g.pinta(COL.pizarra, M.LISO); g.cil(t.x, y + 2.6, t.z, .36, .03, .34, 8, false); g.pinta(COL.granito, M.LISO); g.caja(t.x - .3, y, t.z + 1.0, t.x + .3, y + .14, t.z + 1.38); g.caja(t.x - .3, y, t.z + 1.0, t.x + .3, y + .28, t.z + 1.2); V.focos.push({ x: t.x, z: t.z, r: 2.4, k: .9, farol: 1 }); V.templeteY = y + .42; }
  // fuente
  { const f = C.fuente, g = geoDe(f.x, f.z), y = C.altura(f.x, f.z) + .12; g.pinta(COL.granito, M.LISO); g.torno(f.x, y - .05, f.z, [[.82, 0], [.82, .3], [.86, .34], [.74, .36], [.7, .2]], 20); g.pinta(COL.agua, 17); g.cil(f.x, y + .2, f.z, .72, .72, .01, 20); g.pinta(COL.granito, M.LISO); g.torno(f.x, y, f.z, [[.16, 0], [.12, .3], [.1, .62], [.36, .74], [.38, .8], [.05, .8], [.07, 1.05], [.12, 1.15], [0, 1.25]], 12); g.pinta(COL.agua, 17); g.cil(f.x, y + .77, f.z, .32, .32, .012, 12); V.fuente = { x: f.x, y, z: f.z }; }
  // jardín: estanque, columpios y tobogán
  { const J = C.jardin, g = geoDe(J.cx, J.cz), h = C.altura(J.cx, J.cz) + .12; g.pinta(COL.granito, M.LISO); const w = 1.18, d = .88; g.caja(J.cx - w - .1, h - .1, J.cz - d - .1, J.cx + w + .1, h + .16, J.cz - d); g.caja(J.cx - w - .1, h - .1, J.cz + d, J.cx + w + .1, h + .16, J.cz + d + .1); g.caja(J.cx - w - .1, h - .1, J.cz - d, J.cx - w, h + .16, J.cz + d); g.caja(J.cx + w, h - .1, J.cz - d, J.cx + w + .1, h + .16, J.cz + d); g.pinta(COL.agua, 17); g.caja(J.cx - w, h, J.cz - d, J.cx + w, h + .08, J.cz + d);
    const y = h, x0 = J.x0 + 1.75, x1 = J.x0 + 4.05; g.pinta([.62, .3, .2], M.LISO); for (const x of [x0, x1]) for (const s of [-1, 1]) { const n = 5; for (let i = 0; i < n; i++) { const t = i / n, t2 = (i + 1) / n; g.cajaC(x, y + (t + t2) / 2 * 1.1, J.cz + s * .4 * (1 - (t + t2) / 2), .045, 1.1 / n + .03, .06); } } g.cajaC((x0 + x1) / 2, y + 1.1, J.cz, x1 - x0, .045, .045); for (const u of [.28, .72]) { const x = x0 + (x1 - x0) * u; g.pinta(COL.hierro, M.LISO); for (const s of [-.12, .12]) g.cajaC(x + s, y + .7, J.cz, .012, .8, .012); g.pinta(COL.madera, M.MADERA); g.cajaC(x, y + .3, J.cz, .28, .03, .12); }
    const tx = J.x1 - 3.1; g.pinta([.3, .42, .4], M.LISO); g.cajaC(tx - .5, y + .42, J.cz, .06, .84, .34); g.pinta([.82, .6, .28], M.LISO); g.quad([tx - .5, y + .86, J.cz + .17], [tx + .62, y + .06, J.cz + .17], [tx + .62, y + .06, J.cz - .17], [tx - .5, y + .86, J.cz - .17]); g.caja(tx - .5, y, J.cz + .16, tx - .1, y + .0, J.cz + .2); }
  // estanque de los Frailes
  { const e = C.estanque, g = geoDe(e.x0, e.z0), h = C.altura((e.x0 + e.x1) / 2, (e.z0 + e.z1) / 2) + .12; g.pinta(COL.granito, M.LISO); g.caja(e.x0, h - .1, e.z0, e.x1, h + .17, e.z0 + .14); g.caja(e.x0, h - .1, e.z1 - .14, e.x1, h + .17, e.z1); g.caja(e.x0, h - .1, e.z0, e.x0 + .14, h + .17, e.z1); g.caja(e.x1 - .14, h - .1, e.z0, e.x1, h + .17, e.z1); g.pinta(COL.agua, 17); g.caja(e.x0 + .1, h, e.z0 + .1, e.x1 - .1, h + .09, e.z1 - .1); }
  // setos recortados
  for (const s of C.setos) { const g = geoDe(s.x0, s.z0), h = C.altura((s.x0 + s.x1) / 2, s.z0) + .1; g.pinta([.36, .44, .27], M.HOJA); const w = s.x1 - s.x0, d = s.z1 - s.z0, k = .22; g.caja(s.x0, h - .1, s.z0, s.x1, h + .34, s.z0 + k); g.caja(s.x0, h - .1, s.z1 - k, s.x1, h + .34, s.z1); g.caja(s.x0, h - .1, s.z0, s.x0 + k, h + .34, s.z1); g.caja(s.x1 - k, h - .1, s.z0, s.x1, h + .34, s.z1); if (d > 1) { g.caja(s.x0 + k, h, s.z0 + d / 2 - .1, s.x1 - k, h + .26, s.z0 + d / 2 + .1); g.caja(s.x0 + w / 2 - .1, h, s.z0 + k, s.x0 + w / 2 + .1, h + .26, s.z1 - k); for (const u of [.27, .73]) for (const v of [.3, .7]) g.esfera(s.x0 + w * u, h + .12, s.z0 + d * v, .13, 6); } }
  // vallas, muretes y setos perimetrales
  for (const v of C.vallas) {
    const abre = [], lado = (x0, z0, x1, z1) => {
      const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = X ? x1 - x0 : z1 - z0; const hu = v.huecos === 'centros' ? null : v.huecos.filter(o => X ? Math.abs(o.z - z0) < .3 : false).map(o => o.x - x0), n = Math.round(l / .5);
      for (let i = 0; i < n; i++) { const a = i * l / n, b = (i + 1) * l / n, m = (a + b) / 2; if (hu && hu.some(q => Math.abs(q - m) < .62)) continue;
        if (v.t === 'seto') { const x = X ? x0 + m : x0, z = X ? z0 : z0 + m; const G = C.grafo; if (Math.abs(m - l / 2) < 1.1 || V.pasoSeto(x, z)) continue; const g = geoDe(x, z), h = C.altura(x, z) + .1; g.pinta([.38, .46, .28], M.HOJA); const k = .1; X ? g.caja(x0 + a, h, z - k, x0 + b, h + .26, z + k) : g.caja(x - k, h, z0 + a, x + k, h + .26, z0 + b); continue; }
        const x = X ? x0 + m : x0, z = X ? z0 : z0 + m, g = geoDe(x, z), h = C.altura(x, z) + .1; g.pinta(COL.granito, M.SILLAR); const k = .06, hh = v.t === 'reja' ? .16 : .3; X ? g.caja(x0 + a, h - .1, z - k, x0 + b, h + hh, z + k) : g.caja(x - k, h - .1, z0 + a, x + k, h + hh, z0 + b);
        g.pinta(COL.hierro, M.LISO); const y1 = h + hh + (v.t === 'reja' ? .5 : .26); const c = X ? new Cara(g, x0 + a, z, 1, 0, 0) : new Cara(g, x, z0 + a, 0, 1, 0); c.bloque(0, y1 - .06, b - a, y1 - .035, -.01, .01, 'l'); for (let q = 0; q < 4; q++) { const u = (q + .5) * (b - a) / 4; c.bloque(u - .009, h + hh, u + .009, y1, -.009, .009, 'b'); } }
      if (v.t !== 'seto') for (const q of hu) for (const s of [-.62, .62]) { const x = x0 + q + s, g = geoDe(x, z0), h = C.altura(x, z0); g.pinta(COL.granito, M.SILLAR); g.cajaC(x, h + .42, z0, .2, .84, .2, 'b'); g.pinta(COL.granito, M.LISO); g.cajaC(x, h + .86, z0, .26, .06, .26); }
    };
    if (v.t === 'reja') { lado(v.x0, v.z1, v.x1, v.z1); lado(v.x0, v.z0, v.x0, v.z1); lado(v.x1, v.z0, v.x1, v.z1); } else { lado(v.x0, v.z0, v.x1, v.z0); lado(v.x0, v.z1, v.x1, v.z1); lado(v.x0, v.z0, v.x0, v.z1); lado(v.x1, v.z0, v.x1, v.z1); }
  }
  // la Silla de Felipe II, tallada en granito
  { const s = C.silla, g = geoDe(s.x, s.z), y = H(s.x, s.z); g.pinta([.66, .64, .6], M.ROCA); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; g.esfera(s.x + Math.cos(a) * 1.25, y - .05, s.z + .45 + Math.sin(a) * .62, r.en(.38, .55), 7, .7); } g.caja(s.x - 1.35, y - .1, s.z + .05, s.x + 1.35, y + .3, s.z + 1.0); g.caja(s.x - 1.3, y, s.z + .55, s.x + 1.3, y + .72, s.z + 1.0); for (const q of [-1.3, -.12, 1.1]) g.caja(s.x + q, y, s.z + .12, s.x + q + .2, y + .46, s.z + .7); }
  // caseta del transformador
  { const t = C.transformador, x = t.x, z = t.z - .2, g = geoDe(x, z), y = H(x, z); g.pinta([.86, .81, .7], M.REVOCO); g.caja(x - .5, y - .5, z - .42, x + .5, y + 1.0, z + .42); g.pinta(COL.pizarra, M.PIZARRA); g.tejado(x - .5, z - .42, x + .5, z + .42, y + 1, .38, 'cuatro', .1); g.pinta([.36, .4, .38], M.LISO); g.caja(x - .2, y, z + .42, x + .2, y + .72, z + .45); g.pinta([.88, .7, .22], M.LISO); g.tri([x - .08, y + .4, z + .46], [x + .08, y + .4, z + .46], [x, y + .54, z + .46]); V.ocupa.push([x, z]); }
  // buzones, papeleras y macetones
  for (let q = 0; q < C.farolas.length; q += 3) { const f = C.farolas[q]; if (!f.calle) continue; const x = f.x + .34, z = f.z, x2 = C.superficie(x, z) === 2 ? x : f.x, z2 = x2 === x ? z : f.z + .34, g = geoDe(x2, z2), y = S(x2, z2); if (q % 9 === 0) { g.pinta([.86, .68, .22], M.LISO); g.cil(x2, y, z2, .085, .085, .36, 8); g.esfera(x2, y + .36, z2, .09, 8, .6); } else { g.pinta([.28, .36, .32], M.LISO); g.cil(x2, y + .04, z2, .06, .075, .24, 7, false); } }
  { const Z = C.zonas.plaza; for (const x of [C.ayto.x0 + .1, C.ayto.x1 - .1]) { const z = Z.z0 + .98, g = geoDe(x, z), y = S(x, z); g.pinta([.68, .4, .28], M.LISO); g.cil(x, y, z, .14, .2, .28, 8); g.pinta([.38, .48, .28], M.HOJA); copa(g, x, y + .46, z, .26, r, 6); } }
}
