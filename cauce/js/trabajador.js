// El hilo donde vive el valle. La pantalla solo le pide cosas y recibe fotos.
import { N, NC, DT_AGUA } from './nucleo.js';
import { nuevoValle, pasaTierra, correAgua, mano } from './valle.js';
import { Historia } from './historia.js';

let v = null, his = null, ritmo = 0, pausa = false, viendo = null, acum = 0, ultimo = 0, tope = 110;
let msTierra = 20, msAgua = 2, fijas = 0, toca = 0, ultSucio = 0, dtTierra = 1, real = 0, realT = 0, realA = 0;
const libres = [];
const pide = () => libres.pop() || new Float32Array(NC * 4);

const TIC = 33;
const visto = new Float32Array(NC); let nuevo = 1;   // calado que se enseña: a muchos años por segundo se suaviza entre cuadros

function tic() {
  setTimeout(tic, TIC);
  if (!v) return;
  const ahora = performance.now();
  let dt = Math.min(0.12, (ahora - ultimo) / 1000); ultimo = ahora;
  if (viendo !== null || pausa) { if (toca) { toca = 0; cuadro(); } realT = 0; return; }
  // Años
  acum += ritmo * dt;
  const base = ritmo > 9 ? 1 : ritmo > 2 ? 0.5 : 0.25;
  if (dtTierra < base) dtTierra = base;
  const agua = ritmo < 0.001 ? 1 : ritmo < 0.5 ? 2 : 3;
  let hueco = TIC * 0.92 - agua * msAgua, hechos = 0;
  const m0 = v.anio;
  if (v.sucio && ahora - ultSucio > 260) {
    v.sucio = 0; ultSucio = ahora;
    const a = v.anio; v.pasoTierra(1e-4); v.anio = a;
    hechos++; fijas = 1;
  }
  while (acum >= dtTierra && (hechos === 0 || hueco > msTierra)) {
    const a = performance.now();
    pasaTierra(v, dtTierra); acum -= dtTierra;
    const m = performance.now() - a; msTierra += (m - msTierra) * 0.1; hueco -= m; hechos++; fijas = 1;
    v.aguaDeLosAnios(0.16);
    if (his.toca(v)) his.guarda(v);
  }
  if (!hechos) v.aguaDeLosAnios(ritmo < 0.001 ? 0.002 : 0.012);
  // Si el aparato no llega, pasos de años más largos (hasta 2); y si aun así no llega, el reloj va más lento
  if (acum > dtTierra * 3) { if (dtTierra < 2) dtTierra = Math.min(2, dtTierra * 1.5); acum = Math.min(acum, dtTierra * 3); }
  else if (acum < dtTierra && dtTierra > base && msTierra < 20) dtTierra = base;
  // Agua
  const a = performance.now();
  v.arrastre = ritmo < 0.5 ? 1 : v.crecida > 0 ? 0.5 : 0;
  correAgua(v, agua);
  msAgua += ((performance.now() - a) / agua - msAgua) * 0.05;
  realT += dt; realA += v.anio - m0;
  if (realT > 2) { real = realA / realT; realT = realA = 0; }
  if (v.sucesos.length) {
    for (const s of v.sucesos) his.sucesos.push(s);
    if (his.sucesos.length > 600) his.sucesos.splice(0, 200);
    postMessage({ t: 'sucesos', lista: v.sucesos.splice(0) });
  }
  cuadro();
}

function meta(anio) {
  return {
    anio, desde: his.fotos[0]?.anio ?? 0, hasta: v.anio, real, ritmo, msTierra, msAgua, dtTierra,
    pueblo: v.pueblo, ruinas: v.ruinas, presas: v.presas.map(({ celdas, ...p }) => p),
    fuentes: v.fuentes.map(({ x, y, tipo, q }) => ({ x, y, tipo, q })), lagos: v.lagos.map(({ x, y, n, vol, max, nivel }) => ({ x, y, n, vol, max, nivel })),
    camino: v.camino.filter((_, i) => i % 6 === 0), salto: v.obs.salto, crecida: v.crecida > 0, clima: v.clima, nv: v.nv, viendo: viendo !== null, fotos: his.fotos.length,
  };
}

/** Empaqueta lo que hay que pintar en texturas de 4 números por celda. */
function cuadro() {
  if (viendo !== null) return cuadroViejo();
  const A = pide(), { b, h, qx, qy, P: muro } = v, suave = ritmo > 2 && !nuevo && !pausa ? 0.35 : 1; nuevo = 0;
  for (let i = 0, k = 0; i < NC; i++, k += 4) {
    const d = visto[i] += (h[i] - visto[i]) * suave; A[k] = b[i] - muro[i]; A[k + 1] = d;
    if (d > 0.01) {
      const x = i & (N - 1), e = 0.5 / (d < 0.06 ? 0.06 : d > 4 ? 4 : d);
      A[k + 2] = (qx[i] + (x > 0 ? qx[i - 1] : qx[i])) * e; A[k + 3] = (qy[i] + (i >= N ? qy[i - N] : qy[i])) * e;
    } else { A[k + 2] = 0; A[k + 3] = 0; }
  }
  const lista = [A.buffer]; let B = null, C = null;
  if (fijas) {
    fijas = 0; B = pide(); C = pide(); lista.push(B.buffer, C.buffer);
    const { L, V, T, campo, O, D, P, nieve } = v, s = v.s, tur = v.C;
    for (let i = 0, k = 0; i < NC; i++, k += 4) {
      B[k] = L[i]; B[k + 1] = V[i] + (campo[i] ? 2 * campo[i] : 0); B[k + 2] = T[i];
      B[k + 3] = barro(h[i], s[i], tur[i]);
      C[k] = O[i]; C[k + 1] = D[i]; C[k + 2] = P[i]; C[k + 3] = nieve[i];
    }
  } else if (ritmo < 0.5 && (v.pasos & 7) < 2) fijas = 1;
  postMessage({ t: 'cuadro', A, B, C, m: meta(v.anio + acum) }, lista);
}

const barro = (h, s, c) => 1 - Math.exp(-(h > 0.02 ? s / h * 200 : 0) - c * 1500);

/** Un momento del pasado, mezclando las dos fotos que lo rodean. */
function cuadroViejo() {
  const [i0, i1, t] = his.busca(viendo), f = his.fotos[i0], g = his.fotos[i1];
  const A = pide(), B = pide(), C = pide(), u = 1 - t;
  for (let i = 0, k = 0; i < NC; i++, k += 4) {
    const bf = f.R[i] + f.L[i], bg = g.R[i] + g.L[i], z = bf * u + bg * t;
    A[k] = z; const hf = f.h[i], hg = g.h[i];
    // El agua se mezcla por su nivel, no por su calado: así los lagos suben planos
    let d = hf > 0.02 && hg > 0.02 ? (bf + hf) * u + (bg + hg) * t - z : hf * u + hg * t;
    A[k + 1] = d > 0 ? d : 0; A[k + 2] = 0; A[k + 3] = 0;
    B[k] = f.L[i] * u + g.L[i] * t; const c = t < 0.5 ? f.campo[i] : g.campo[i];
    B[k + 1] = (f.V[i] * u + g.V[i] * t) / 255 + 2 * c; B[k + 2] = (f.T[i] * u + g.T[i] * t) / 255; B[k + 3] = barro(0, 0, (f.C[i] * u + g.C[i] * t) / 66300);
    C[k] = f.O[i] * u + g.O[i] * t; C[k + 1] = f.D[i] * u + g.D[i] * t; C[k + 2] = f.P[i]; C[k + 3] = f.nieve ? f.nieve[i] * u + g.nieve[i] * t : 0;
  }
  // Una velocidad de adorno, cuesta abajo, para que el agua no parezca congelada
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const k = (y * N + x) * 4; if (A[k + 1] < 0.02) continue;
    const e = (j) => A[j] + A[j + 1], gx = e(k - 4) - e(k + 4), gy = e(k - 4 * N) - e(k + 4 * N), m = Math.min(3, 9 * Math.hypot(gx, gy)) / (Math.hypot(gx, gy) + 1e-6);
    A[k + 2] = gx * m * 0.5; A[k + 3] = gy * m * 0.5;
  }
  const w = (t < 0.5 ? f : g).vivo;
  postMessage({ t: 'cuadro', A, B, C, m: { ...meta(viendo), pueblo: w.pueblo, ruinas: w.ruinas, presas: w.presas, lagos: w.lagos, fuentes: w.fuentes, salto: w.obs.salto, viendo: true } }, [A.buffer, B.buffer, C.buffer]);
}

const ordenes = {
  crea({ tipo, semilla, fotos }) {
    if (fotos) tope = fotos;
    v = null;
    const w = nuevoValle(tipo, semilla);
    v = w; his = new Historia(tope); his.guarda(v); acum = 0; viendo = null; fijas = 1; nuevo = 1; dtTierra = 1; ultimo = performance.now();
    postMessage({ t: 'listo', tipo, semilla, nombres: v.nombres, estratos: v.estratos, mar: v.mar, cotaNieve: v.cotaNieve, base: v.base });
    cuadro();
  },
  ritmo({ v: r }) { ritmo = r; acum = Math.min(acum, 1); },
  pausa({ si }) { pausa = si; toca = 1; },
  mano({ que, a }) {
    if (!v || viendo !== null) return;
    const r = mano[que](v, a); fijas = 1; toca = 1;
    if (que === 'manantial' || que === 'presa' || que === 'revienta') postMessage({ t: 'hecho', que, r: r && typeof r === 'object' ? { ...r, celdas: undefined } : r, a });
  },
  ver({ anio }) { if (viendo === null) { if (!his.fotos.length || v.anio - his.fotos.at(-1).anio > 0.01) his.guarda(v); } viendo = anio; toca = 1; },
  ahora() { viendo = null; nuevo = 1; fijas = 1; toca = 1; },
  desde({ anio }) {
    const [i, j, t] = his.busca(anio); his.vuelve(v, t > 0.5 ? j : i); viendo = null; acum = 0; fijas = 1; toca = 1; nuevo = 1;
    postMessage({ t: 'hecho', que: 'desde', r: v.anio });
  },
  sucesos() { postMessage({ t: 'cronica', lista: his.sucesos.slice(-80) }); },
  cuentas() { if (v) postMessage({ t: 'cuentas', c: { ...v.auditoria(), derrumbes: v.derrumbes, real, msTierra, msAgua, dtTierra } }); },
  salta({ anios, dt }) {      // solo para pruebas: años de golpe, igual que en marcha
    const fin = v.anio + anios;
    while (v.anio < fin - 1e-6) { pasaTierra(v, dt || 1); v.aguaDeLosAnios(0.16); v.arrastre = v.crecida > 0 ? 0.5 : 0; correAgua(v, 3); if (his.toca(v)) his.guarda(v); }
    his.sucesos.push(...v.sucesos.splice(0)); fijas = 1; nuevo = 1; acum = 0; ultimo = performance.now(); cuadro(); postMessage({ t: 'saltado', anio: v.anio });
  },
};
onmessage = (e) => { const m = e.data; if (m.t === 'devuelve') { for (const b of m.b) if (libres.length < 9) libres.push(b); } else ordenes[m.t](m); };
postMessage({ t: 'vivo' });
tic();
