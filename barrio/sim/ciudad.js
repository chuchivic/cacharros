// La ciudad: calles, solares, edificios, interiores, grafo peatonal y carriles.
// JavaScript puro: lo usan igual la vista 3D y las comprobaciones en Node.
import { azar } from './azar.js';
import { CALLES_H, CALLES_V, BARES, TIENDAS } from './nombres.js';

export const RW = 1.6;    // media calzada
export const SW = 1.15;   // acera
export const CW = RW + SW;
export const XO = 2.15;   // de eje de calle a eje de acera
export const BOX = 2.85;  // del centro del cruce a la línea de detención
export const ALTO = 1.45; // altura de planta
export const NC = 5, NR = 4;
export const PI = Math.PI;
// Superficies del ráster de navegación
export const S = { NADA: 0, CALZADA: 1, ACERA: 2, PASO: 3, EDIFICIO: 4, PLAZA: 5, PARQUE: 6, AGUA: 7, PUENTE: 8, JARDIN: 9, TARIMA: 10, ESTORBO: 11 };

export function crearCiudad(semilla) {
  const r = azar('ciudad·' + semilla);
  const C = { semilla: String(semilla), edificios: [], unidades: [], sitios: [], zonas: {}, farolas: [], arboles: [], bancos: [], estorbos: [], rotulos: [], vallas: [], setos: [], detalles: [] };

  // ── Retícula ──────────────────────────────────────────────
  const acumula = (n, f, hueco) => { const v = [0]; for (let i = 0; i < n; i++) v.push(v[i] + f(i) + hueco); return v; };
  let vx = acumula(NC, i => i < 2 ? r.en(15.5, 16.5) : r.en(14.4, 17.2), 2 * CW);
  let hz = acumula(NR, j => j < 2 ? r.en(10.6, 11.8) : r.en(11.2, 12.2), 2 * CW);
  const mx = vx[NC] / 2, mz = hz[NR] / 2 + 6;
  vx = vx.map(v => v - mx); hz = hz.map(v => v - mz);
  C.vx = vx; C.hz = hz;
  const f1 = r.en(0, 6), f2 = r.en(0, 6), f3 = r.en(0, 6);
  const zS = hz[NR], zRio = x => zS + CW + 5.4 + 1.2 * Math.sin(x * 0.075 + f1) + 0.5 * Math.sin(x * 0.19 + f2);
  const RIO = 1.9;
  C.limites = { x0: vx[0] - CW - 7, x1: vx[NC] + CW + 4, z0: hz[0] - CW - 23, z1: zS + CW + 25 };
  C.zRio = zRio; C.anchoRio = RIO;
  // Altura del terreno urbano: el pueblo trepa hacia Abantos
  const h = (x, z) => {
    const s = (zS + 1 - z) / 3;
    return 0.082 * 3 * (s > 30 ? s : Math.log(1 + Math.exp(s))) + 0.45 * Math.sin(x * 0.045 + f1) + 0.3 * Math.sin(z * 0.055 + x * 0.02 + f3);
  };
  C.altura = h;

  // ── Ráster de superficies ─────────────────────────────────
  const L = C.limites, RES = 0.25, rw = Math.ceil((L.x1 - L.x0) / RES), rh = Math.ceil((L.z1 - L.z0) / RES);
  const ras = new Uint8Array(rw * rh);
  const pinta = (x0, z0, x1, z1, v) => {
    const a = Math.max(0, Math.round((x0 - L.x0) / RES)), b = Math.min(rw, Math.round((x1 - L.x0) / RES));
    const c = Math.max(0, Math.round((z0 - L.z0) / RES)), d = Math.min(rh, Math.round((z1 - L.z0) / RES));
    for (let j = c; j < d; j++) for (let i = a; i < b; i++) ras[j * rw + i] = v;
  };
  C.superficie = (x, z) => {
    const i = Math.floor((x - L.x0) / RES), j = Math.floor((z - L.z0) / RES);
    return i < 0 || j < 0 || i >= rw || j >= rh ? 0 : ras[j * rw + i];
  };

  // ── Grafo peatonal ────────────────────────────────────────
  const G = C.grafo = { x: [], z: [], hol: [], ady: [] };
  const nodo = (x, z, hol = 0) => { G.x.push(x); G.z.push(z); G.hol.push(hol); G.ady.push([]); return G.x.length - 1; };
  const une = (a, b, paso = -1) => {
    const w = Math.hypot(G.x[a] - G.x[b], G.z[a] - G.z[b]);
    G.ady[a].push({ a: b, w, paso }); G.ady[b].push({ a, w, paso });
  };

  // ── Calles ────────────────────────────────────────────────
  const enMonasterio = (c, f) => c < 2 && f >= 2;  // celdas ocupadas por el Monasterio
  const cruces = C.cruces = [], aristas = C.aristas = [];
  const cruce = (i, j) => cruces.find(n => n.i === i && n.j === j);
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NC; i++) {
    if (i === 1 && j === 3) continue;
    cruces.push({ id: cruces.length, i, j, x: vx[i], z: hz[j], brazos: {}, semaforo: false, dentro: [], desfase: 0 });
  }
  const nomH = r.mezcla(CALLES_H), nomV = r.mezcla(CALLES_V);
  const nombreH = j => j === 2 ? 'calle Floridablanca' : j === NR ? 'paseo del Arroyo' : j === 0 ? 'camino del Monte' : nomH[j];
  const arista = (a, b, eje, nombre, orden) => {
    if (!a || !b) return;
    const e = { id: aristas.length, a, b, eje, nombre, orden, aparca: 0, peatonal: false, tranvia: false, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    aristas.push(e);
    if (eje === 'x') { a.brazos.E = e; b.brazos.O = e; } else { a.brazos.S = e; b.brazos.N = e; }
  };
  for (let j = 0; j <= NR; j++) for (let i = 0; i < NC; i++) if (!(j === 3 && i < 2)) arista(cruce(i, j), cruce(i + 1, j), 'x', nombreH(j), i);
  for (let i = 0; i <= NC; i++) for (let j = 0; j < NR; j++) if (!(i === 1 && j >= 2)) arista(cruce(i, j), cruce(i, j + 1), 'z', nomV[i], j);
  const aH = (i, j) => aristas.find(e => e.eje === 'x' && e.a.i === i && e.a.j === j);
  const aV = (i, j) => aristas.find(e => e.eje === 'z' && e.a.i === i && e.a.j === j);

  // Recorrido del tranvía: un bucle por cruces de esquina a esquina
  const ti0 = r.si(0.5) ? 0 : 1, ti1 = r.si(0.5) ? 4 : 5;
  const esquinas = [[ti0, 1], [ti1, 1], [ti1, 4], [2, 4], [2, 2], [ti0, 2]];
  const vuelta = [];
  for (let k = 0; k < esquinas.length; k++) {
    const [i0, j0] = esquinas[k], [i1, j1] = esquinas[(k + 1) % esquinas.length];
    const di = Math.sign(i1 - i0), dj = Math.sign(j1 - j0);
    for (let i = i0, j = j0; i !== i1 || j !== j1; i += di, j += dj) vuelta.push(cruce(i, j));
  }
  const entre = (a, b) => aristas.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a));
  vuelta.forEach((n, k) => { entre(n, vuelta[(k + 1) % vuelta.length]).tranvia = true; });

  // ── Reparto de celdas ─────────────────────────────────────
  const uso = {};
  const libres = [];
  for (let f = 0; f < NR; f++) for (let c = 0; c < NC; c++) enMonasterio(c, f) ? uso[c + ',' + f] = 'monasterio' : libres.push([c, f]);
  const toma = (l, u) => { const c = r.de(l.filter(([a, b]) => !uso[a + ',' + b])); uso[c[0] + ',' + c[1]] = u; return c; };
  const plazaC = toma([[2, 2], [3, 2], [2, 1], [3, 1]], 'plaza');
  const coleC = toma([[0, 1], [4, 1], [4, 2], [1, 1], [3, 0]].filter(([c, f]) => Math.abs(c - plazaC[0]) + Math.abs(f - plazaC[1]) > 0), 'colegio');
  toma([[0, 0], [1, 0], [4, 0]], 'villas');
  if (r.si(0.6)) toma([[0, 0], [1, 0], [4, 0], [4, 3]], 'villas');
  toma([[3, 3], [4, 3], [3, 1], [4, 1], [1, 1], [2, 1]], 'jardin');
  // Calles peatonales: horizontales, sin tranvía y con fachadas al sur a un lado
  const cand = r.mezcla(aristas.filter(e => e.eje === 'x' && !e.tranvia && e.a.j > 0 && e.a.j < NR && !uso[e.a.i + ',' + (e.a.j - 1)]));
  for (const e of cand.slice(0, 2)) {
    e.peatonal = true;
    const grado = n => Object.values(n.brazos).filter(q => !q.peatonal).length;
    if (grado(e.a) < 2 || grado(e.b) < 2) e.peatonal = false;
  }
  for (const e of aristas) if (!e.tranvia && !e.peatonal) e.aparca = e.eje === 'x' ? (r.si(0.72) ? -1 : 1) : (r.si(0.5) ? -1 : 1);
  for (const n of cruces) {
    const b = Object.values(n.brazos);
    n.semaforo = b.filter(e => !e.peatonal).length >= 3 && b.some(e => e.tranvia);
    n.desfase = r.en(0, 26);
  }

  // Pintar calzadas y aceras
  for (const e of aristas) {
    const { a, b } = e;
    if (e.eje === 'x') { pinta(a.x, a.z - CW, b.x, a.z + CW, S.ACERA); } else pinta(a.x - CW, a.z, a.x + CW, b.z, S.ACERA);
  }
  for (const n of cruces) pinta(n.x - CW, n.z - CW, n.x + CW, n.z + CW, S.ACERA);
  for (const e of aristas) {
    const { a, b } = e;
    if (e.peatonal) { pinta(a.x + CW, a.z - CW, b.x - CW, a.z + CW, S.PLAZA); continue; }
    if (e.eje === 'x') pinta(a.x - RW, a.z - RW, b.x + RW, a.z + RW, S.CALZADA); else pinta(a.x - RW, a.z - RW, a.x + RW, b.z + RW, S.CALZADA);
  }

  // Esquinas y pasos de peatones
  const pasos = C.pasos = [];
  for (const n of cruces) {
    n.esq = [[0, 0], [0, 0]];
    for (const sx of [0, 1]) for (const sz of [0, 1]) n.esq[sx][sz] = nodo(n.x + (sx ? XO : -XO), n.z + (sz ? XO : -XO), 0.36);
    const lado = (a, b, brazo) => {
      const e = n.brazos[brazo];
      if (!e || e.peatonal) { une(a, b); return; }
      const p = { id: pasos.length, cruce: n, brazo, eje: e.eje, gente: 0, espera: -99, urge: -99, a, b, semaforo: n.semaforo };
      pasos.push(p); (n.pasos ??= {})[brazo] = p; une(a, b, p.id);
      const o = { E: [1, 0], O: [-1, 0], S: [0, 1], N: [0, -1] }[brazo];
      const cx = n.x + o[0] * XO, cz = n.z + o[1] * XO;
      if (o[0]) pinta(cx - 0.55, n.z - RW, cx + 0.55, n.z + RW, S.PASO); else pinta(n.x - RW, cz - 0.55, n.x + RW, cz + 0.55, S.PASO);
    };
    lado(n.esq[0][0], n.esq[1][0], 'N'); lado(n.esq[0][1], n.esq[1][1], 'S');
    lado(n.esq[0][0], n.esq[0][1], 'O'); lado(n.esq[1][0], n.esq[1][1], 'E');
    n.pasos ??= {};
  }
  // Aceras: segmentos a los que se van enganchando puertas, paradas y zonas
  const aceras = [];
  for (const e of aristas) for (const l of [0, 1]) {
    const na = e.eje === 'x' ? e.a.esq[1][l] : e.a.esq[l][1], nb = e.eje === 'x' ? e.b.esq[0][l] : e.b.esq[l][0];
    const w = { e, l, eje: e.eje, fijo: e.eje === 'x' ? G.z[na] : G.x[na], t0: e.eje === 'x' ? G.x[na] : G.z[na], t1: e.eje === 'x' ? G.x[nb] : G.z[nb], na, nb, g: [] };
    aceras.push(w); (e.aceras ??= [])[l] = w;
  }
  const engancha = (w, t, hol = 0.3) => {
    t = Math.max(w.t0 + 0.15, Math.min(w.t1 - 0.15, t));
    const y = w.g.find(q => Math.abs(q.t - t) < 0.12); if (y) return y.n;
    const n = w.eje === 'x' ? nodo(t, w.fijo, hol) : nodo(w.fijo, t, hol);
    w.g.push({ t, n }); return n;
  };
  C.calleDeNodo = {};

  // ── Edificios ─────────────────────────────────────────────
  const edificio = (o) => {
    const b = { id: C.edificios.length, unidades: [], pisos: 2, lado: 'S', tipo: 'viviendas', ...o };
    b.w = b.x1 - b.x0; b.d = b.z1 - b.z0; b.cx = (b.x0 + b.x1) / 2; b.cz = (b.z0 + b.z1) / 2;
    C.edificios.push(b);
    pinta(b.x0, b.z0, b.x1, b.z1, S.EDIFICIO);
    return b;
  };
  // Punto local: u a lo largo de la fachada, v hacia dentro desde la fachada de la puerta
  const loc = (b, u, v) => ({ x: b.x0 + u, z: b.lado === 'S' ? b.z1 - v : b.z0 + v });
  const ang = b => ({ fondo: b.lado === 'S' ? PI : 0, frente: b.lado === 'S' ? 0 : PI, der: PI / 2, izq: -PI / 2 });
  const puerta = (b, u, nodoCalle, muro) => {
    const p = loc(b, u, 0), q = loc(b, u, 0.55);
    return { u, x: p.x, z: p.z, dx: q.x, dz: q.z, nodo: nodoCalle, b: b.id };
  };
  const estilos = [
    { muro: [.91, .85, .73], zoc: 1 }, { muro: [.87, .76, .57], zoc: 1 }, { muro: [.93, .9, .83], zoc: 1 }, { muro: [.82, .62, .5], zoc: 1 },
    { muro: [.79, .77, .7], zoc: 1 }, { muro: [.9, .82, .68], zoc: 0 }, { muro: [.76, .71, .64], granito: 1, zoc: 1 }, { muro: [.84, .7, .6], zoc: 1 }, { muro: [.8, .8, .72], zoc: 1 },
  ];
  const contras = [[.22, .33, .28], [.42, .21, .17], [.38, .28, .2], [.25, .31, .36], [.5, .42, .31]];
  const vestir = b => { b.estilo = { ...r.de(estilos), contra: r.de(contras), balcon: r.si(0.6), tejado: b.w > 6.4 || r.si(0.55) ? 'aguas' : 'cuatro', buhardilla: r.si(0.5), chimenea: r.ent(1, 2), teja: r.si(0.12), pend: r.en(0.42, 0.6), aleat: r() }; };
  const acceso = (b, w) => {                 // puertas a una acera
    b.acera = w;
    b.portal = puerta(b, 0.6, engancha(w, b.x0 + 0.6, 0.25));
    b.escaparate = puerta(b, Math.max(1.9, b.w * 0.6), engancha(w, b.x0 + Math.max(1.9, b.w * 0.6), 0.25));
    b.base = h(b.portal.x, w.fijo) + 0.13;
    b.calle = w.e.nombre;
  };

  const manzana = {}; // aceras de cada celda
  for (let f = 0; f < NR; f++) for (let c = 0; c < NC; c++) manzana[c + ',' + f] = {
    N: aH(c, f)?.aceras[1], S: aH(c, f + 1)?.aceras[0], O: aV(c, f)?.aceras[1], E: aV(c + 1, f)?.aceras[0],
    x0: vx[c] + CW, x1: vx[c + 1] - CW, z0: hz[f] + CW, z1: hz[f + 1] - CW,
  };

  const lotes = [];
  for (const [c, f] of libres) {
    const k = c + ',' + f, m = manzana[k], u = uso[k];
    if (!u) {
      uso[k] = 'manzana';
      pinta(m.x0, m.z0, m.x1, m.z1, S.JARDIN);
      const dn = r.en(4.3, 4.7), ds = r.en(4.4, 4.9);
      for (const lado of ['N', 'S']) {
        const W = m.x1 - m.x0, n = W > 16.4 ? 3 : r.ent(2, 3), pes = Array.from({ length: n }, () => r.en(0.85, 1.2)), st = pes.reduce((a, b) => a + b);
        const paso = r.si(0.35) ? r.en(1.2, 1.9) : 0, donde = r.ent(1, n - 1);
        let x = m.x0;
        pes.forEach((p, q) => {
          if (paso && q === donde) { C.detalles.push({ t: 'pasaje', x0: x, x1: x + paso, z: lado === 'S' ? m.z1 : m.z0, lado }); x += paso; }
          const w = p / st * (W - paso);
          const b = edificio({ x0: x, x1: x + w, z0: lado === 'N' ? m.z0 : m.z1 - ds, z1: lado === 'N' ? m.z0 + dn : m.z1, lado, celda: k, pisos: r.peso([2, 3, 4], v => ({ 2: 4, 3: 5, 4: f > 0 ? 1.4 : 0.3 })[v]) });
          b.esquinaO = q === 0; b.esquinaE = q === n - 1;
          vestir(b); acceso(b, m[lado]); lotes.push(b); x += w;
        });
      }
      C.detalles.push({ t: 'patio', x0: m.x0, x1: m.x1, z0: m.z0 + dn, z1: m.z1 - ds });
      const pz = (m.z0 + dn + m.z1 - ds) / 2; for (let x = m.x0 + 2; x < m.x1 - 1; x += r.en(3.5, 6)) if (r.si(0.6)) C.arboles.push({ x, z: pz, t: 'frutal', e: r.en(0.55, 0.8) });
    } else if (u === 'villas') {
      pinta(m.x0, m.z0, m.x1, m.z1, S.JARDIN);
      const n = 2, W = (m.x1 - m.x0) / n;
      for (const lado of ['N', 'S']) for (let q = 0; q < n; q++) {
        const w = r.en(4.7, 5.4), d = r.en(3.7, 4.0), cx = m.x0 + W * (q + 0.5) + r.en(-0.8, 0.8), ret = 1.15;
        const b = edificio({ x0: cx - w / 2, x1: cx + w / 2, z0: lado === 'N' ? m.z0 + ret : m.z1 - ret - d, z1: lado === 'N' ? m.z0 + ret + d : m.z1 - ret, lado, celda: k, pisos: 2, tipo: 'chalet' });
        vestir(b); b.estilo.tejado = 'cuatro'; b.estilo.granito = r.si(0.6) ? 1 : 0; b.esquinaO = b.esquinaE = true;
        acceso(b, m[lado]); b.base = h(b.portal.x, b.portal.z) + 0.15;
        const px = b.portal.x, zc = lado === 'N' ? m.z0 : m.z1;
        pinta(px - 0.5, Math.min(zc, b.portal.z), px + 0.5, Math.max(zc, b.portal.z), S.PLAZA);
        C.detalles.push({ t: 'sendero', x: px, z0: Math.min(zc, b.portal.z), z1: Math.max(zc, b.portal.z) });
        lotes.push(b);
        for (let q2 = 0; q2 < 3; q2++) C.arboles.push({ x: cx + r.de([-1, 1]) * (w / 2 + r.en(0.5, 0.9)), z: b.cz + r.en(-2.2, 2.2), t: r.de(['pino', 'cipres', 'frutal']), e: r.en(0.6, 0.95) });
      }
      C.detalles.push({ t: 'cesped', ...rect(m) });
      C.vallas.push({ ...rect(m), t: 'murete', huecos: lotes.filter(b => b.celda === k).map(b => ({ x: b.portal.x, z: b.lado === 'N' ? m.z0 : m.z1 })) });
    }
  }
  function rect(m) { return { x0: m.x0, x1: m.x1, z0: m.z0, z1: m.z1 }; }

  // ── Espacios abiertos ─────────────────────────────────────
  const zona = (clave, nombre, R, estorbos, aceraLados, superf, paso = 2.1) => {
    const Z = C.zonas[clave] = { clave, nombre, ...R, nodos: [], sitios: [], estorbos };
    pinta(R.x0, R.z0, R.x1, R.z1, superf);
    for (const o of estorbos) pinta(o.x0, o.z0, o.x1, o.z1, o.agua ? S.AGUA : S.ESTORBO);
    const choca = (x, z, mg = 0.32) => estorbos.some(o => x > o.x0 - mg && x < o.x1 + mg && z > o.z0 - mg && z < o.z1 + mg);
    const libre = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.15); for (let i = 0; i <= n; i++) if (choca(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 0.3)) return false; return true; };
    Z.libre = libre; Z.choca = choca;
    const nx = Math.max(2, Math.round((R.x1 - R.x0 - 1.2) / paso) + 1), nz = Math.max(2, Math.round((R.z1 - R.z0 - 1.2) / paso) + 1);
    const g = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = R.x0 + 0.6 + (R.x1 - R.x0 - 1.2) * i / (nx - 1), z = R.z0 + 0.6 + (R.z1 - R.z0 - 1.2) * j / (nz - 1);
      const ok = !choca(x, z) && (!R.dentro || R.dentro(x, z));
      g.push(ok ? nodo(x, z, 0.16) : -1); if (ok) Z.nodos.push(g[g.length - 1]);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const p = g[j * nx + i], i2 = i + a, j2 = j + b; if (p < 0 || i2 >= nx || j2 >= nz || j2 < 0) continue;
      const q = g[j2 * nx + i2]; if (q >= 0 && libre(G.x[p], G.z[p], G.x[q], G.z[q])) une(p, q);
    }
    for (const [w, borde] of aceraLados) if (w) {
      const v = borde === 'N' || borde === 'S' ? Array.from({ length: nx }, (_, i) => g[(borde === 'N' ? 0 : nz - 1) * nx + i]) : Array.from({ length: nz }, (_, j) => g[j * nx + (borde === 'O' ? 0 : nx - 1)]);
      for (const n of v) if (n >= 0) { const t = w.eje === 'x' ? G.x[n] : G.z[n]; if (t > w.t0 && t < w.t1) une(engancha(w, t, 0.2), n); }
    }
    return Z;
  };
  const cerca = C.cerca = (x, z, lista) => { let m = -1, d = 1e9; const l = lista || G.x.keys(); for (const n of l) { const q = (G.x[n] - x) ** 2 + (G.z[n] - z) ** 2; if (q < d) { d = q; m = n; } } return m; };
  const sitio = (o) => { const s = { id: C.sitios.length, f: 0, b: -1, u: -1, z: 0, rot: 0, pose: 'pie', quien: -1, ...o }; C.sitios.push(s); return s; };
  const sitioZona = (Z, tipo, x, z, rot, pose) => { const n = cerca(x, z, Z.nodos); const s = sitio({ tipo, x, z, rot, pose, nodo: n, zona: Z.clave }); Z.sitios.push(s.id); return s; };
  const banco = (Z, x, z, rot) => {
    C.bancos.push({ x, z, rot });
    for (const o of [-0.26, 0.26]) sitioZona(Z, 'banco', x + Math.cos(rot) * o, z - Math.sin(rot) * o, rot, 'sentado');
  };
  const arbolEn = (x, z, t, e) => C.arboles.push({ x, z, t, e });
  const dePie = (Z, n, tipo = 'pie') => { let g = 0; for (let k = 0; k < n && g < 400; g++) { const x = r.en(Z.x0 + 0.7, Z.x1 - 0.7), z = r.en(Z.z0 + 0.7, Z.z1 - 0.7); if (Z.choca(x, z, 0.4) || (Z.dentro && !Z.dentro(x, z))) continue; const nn = cerca(x, z, Z.nodos); if (!Z.libre(x, z, G.x[nn], G.z[nn])) continue; sitioZona(Z, tipo, x, z, r.en(-PI, PI), 'pie'); k++; } };

  // Plaza de la Constitución: ayuntamiento al norte flanqueado por dos casas con bar
  {
    const m = manzana[plazaC.join(',')], W = m.x1 - m.x0, d = 4.5, wa = W * 0.42, wl = (W - wa) / 2;
    const mk = (x0, x1, o) => { const b = edificio({ x0, x1, z0: m.z0, z1: m.z0 + d, lado: 'S', celda: plazaC.join(','), ...o }); vestir(b); b.enPlaza = true; return b; };
    const b1 = mk(m.x0, m.x0 + wl, { pisos: 3 }), b2 = mk(m.x0 + wl, m.x0 + wl + wa, { pisos: 2, tipo: 'ayuntamiento', nombre: 'Ayuntamiento' }), b3 = mk(m.x0 + wl + wa, m.x1, { pisos: 3 });
    b2.estilo = { ...b2.estilo, muro: [.88, .8, .66], granito: 0, zoc: 1, tejado: 'cuatro', torre: true, contra: contras[3] };
    b1.esquinaO = b3.esquinaE = true;
    const z0 = m.z0 + d, R = { x0: m.x0, x1: m.x1, z0, z1: m.z1 };
    const kx = (m.x0 + m.x1) / 2 + r.en(-0.8, 0.8), kz = z0 + (m.z1 - z0) * 0.56;
    const est = [{ x0: kx - 1.15, x1: kx + 1.15, z0: kz - 1.15, z1: kz + 1.15, t: 'templete' }];
    const fx = r.si(0.5) ? m.x0 + 2.6 : m.x1 - 2.6; est.push({ x0: fx - 0.8, x1: fx + 0.8, z0: kz - 0.2, z1: kz + 1.4, t: 'fuente' });
    C.templete = { x: kx, z: kz }; C.fuente = { x: fx, z: kz + 0.6 };
    for (const x of [m.x0 + 0.9, kx - 2.9, kx + 2.9, m.x1 - 0.9]) { const z = m.z1 - 0.8; est.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 }); arbolEn(x, z, 'platano', r.en(0.95, 1.15)); }
    // terrazas de las dos casas, reservadas como estorbo blando
    const ter = [b1, b3].map(b => ({ x0: b.x0 + 1.3, x1: b.x1 - 0.5, z0: z0 + 1.35, z1: z0 + 2.75, b }));
    const Z = zona('plaza', 'la plaza de la Constitución', R, est.concat(ter), [[m.S, 'S'], [m.O, 'O'], [m.E, 'E']], S.PLAZA, 1.7);
    for (const t of ter) pinta(t.x0, t.z0, t.x1, t.z1, S.TARIMA);
    for (const b of [b1, b2, b3]) {
      const a1 = nodo(b.x0 + 0.6, z0 + 0.55, 0.15), u2 = Math.max(1.9, b.w * 0.6), a2 = nodo(b.x0 + u2, z0 + 0.55, 0.15);
      b.portal = puerta(b, 0.6, a1); b.escaparate = puerta(b, u2, a2); b.base = h(b.cx, z0 + 0.5) + 0.13; b.calle = 'plaza de la Constitución';
      une(a1, a2); b.nodosPlaza = [a1, a2];
    }
    une(b1.nodosPlaza[1], b2.nodosPlaza[0]); une(b2.nodosPlaza[1], b3.nodosPlaza[0]);
    for (const b of [b1, b2, b3]) for (const n of b.nodosPlaza) { const v = Z.nodos.filter(q => Math.hypot(G.x[q] - G.x[n], G.z[q] - G.z[n]) < 2.6 && Z.libre(G.x[q], G.z[q], G.x[n], G.z[n])).slice(0, 3); v.forEach(q => une(n, q)); }
    Z.nodos.push(...b2.nodosPlaza);
    lotes.push(b1, b3); C.ayto = b2; C.terrazasPlaza = ter;
    banco(Z, kx - 2.9 + 1.2, m.z1 - 0.7, PI); banco(Z, kx + 2.9 - 1.2, m.z1 - 0.7, PI); banco(Z, fx + (fx < kx ? 1.35 : -1.35), kz + 0.6, fx < kx ? -PI / 2 : PI / 2);
    for (let q = 0; q < 26; q++) { const a = q / 26 * 2 * PI, d2 = r.en(1.75, 2.9), x = kx + Math.cos(a) * d2, z = kz + Math.sin(a) * d2; if (z > z0 + 0.6 && z < m.z1 - 0.45 && !Z.choca(x, z, 0.24)) sitioZona(Z, 'baile', x, z, Math.atan2(kx - x, kz - z), 'pie'); }
    dePie(Z, 14); dePie(Z, 10, 'juego');
    const sb = nodo(kx, kz + 1.55, 0); const v = cerca(kx, kz + 1.55, Z.nodos); une(sb, v);
    C.musicos = [-0.5, 0, 0.5, 0.2].map((o, q) => { const s = sitio({ tipo: 'musico', x: kx + o * 1.1, z: kz + (q === 3 ? -0.4 : 0.15), rot: 0, pose: 'pie', nodo: sb, zona: 'plaza', alto: 0.42 }); return s.id; });
    C.celdaPlaza = m;
  }

  // Colegio: aulas al norte, patio al sur
  {
    const k = coleC.join(','), m = manzana[k], W = m.x1 - m.x0, d = 4.7;
    pinta(m.x0, m.z0, m.x1, m.z1, S.JARDIN);
    const b = edificio({ x0: m.x0 + 0.6, x1: m.x1 - 0.6, z0: m.z0 + 0.3, z1: m.z0 + 0.3 + d, lado: 'S', pisos: 2, tipo: 'colegio', nombre: 'Colegio San Lorenzo', celda: k });
    vestir(b); b.estilo = { ...b.estilo, muro: [.8, .55, .42], granito: 0, zoc: 1, tejado: 'aguas', balcon: false, buhardilla: false, contra: [.85, .8, .7] };
    b.esquinaO = b.esquinaE = true;
    const R = { x0: m.x0, x1: m.x1, z0: b.z1, z1: m.z1 };
    const est = [];
    for (const x of [m.x0 + 1, m.x1 - 1]) { est.push({ x0: x - 0.2, x1: x + 0.2, z0: b.z1 + 1, z1: b.z1 + 1.4 }); arbolEn(x, b.z1 + 1.2, 'platano', 0.9); }
    const Z = zona('patio', 'el patio del colegio', R, est, [], S.PLAZA, 1.8);
    const gx = b.cx, puertaCalle = engancha(m.S, gx, 0.3), verja = nodo(gx, m.z1 - 0.1, 0.1);
    une(puertaCalle, verja); une(verja, cerca(gx, m.z1 - 0.6, Z.nodos));
    const a1 = nodo(b.x0 + b.w / 2, b.z1 + 0.5, 0.2); une(a1, cerca(b.cx, b.z1 + 0.6, Z.nodos));
    b.portal = b.escaparate = puerta(b, b.w / 2, a1); b.base = h(b.cx, b.z1) + 0.15; b.calle = m.S.e.nombre;
    C.verjaCole = verja; dePie(Z, 40, 'juego'); banco(Z, m.x0 + 2.4, b.z1 + 0.55, 0); banco(Z, m.x1 - 2.4, b.z1 + 0.55, 0);
    // espera de los padres: en la acera, junto a la verja
    for (let q = 0; q < 14; q++) { const x = gx + (q % 2 ? 1 : -1) * (0.55 + 0.42 * (q >> 1)); const s = sitio({ tipo: 'verja', x, z: m.S.fijo + (q % 4 < 2 ? -0.32 : 0.05), rot: PI, nodo: engancha(m.S, x, 0.2), zona: 'verja' }); (C.zonas.verja ??= { clave: 'verja', nombre: 'la puerta del colegio', nodos: [], sitios: [] }).sitios.push(s.id); }
    C.vallas.push({ ...R, t: 'reja', huecos: [{ x: gx, z: m.z1 }] }); C.cole = b; C.pistas = { x0: b.cx - 3.6, x1: b.cx + 3.6, z0: b.z1 + 1.2, z1: m.z1 - 0.9 };
  }

  // Jardín de barrio con columpios
  {
    const k = Object.keys(uso).find(q => uso[q] === 'jardin'), m = manzana[k], R = rect(m), cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2;
    const est = [{ x0: cx - 1.3, x1: cx + 1.3, z0: cz - 1, z1: cz + 1, t: 'estanque', agua: 1 }, { x0: m.x0 + 1.6, x1: m.x0 + 4.2, z0: cz - 0.5, z1: cz + 0.5, t: 'columpios' }, { x0: m.x1 - 3.9, x1: m.x1 - 2.3, z0: cz - 0.8, z1: cz + 0.8, t: 'tobogan' }];
    for (let q = 0; q < 30; q++) { const x = r.en(m.x0 + 0.8, m.x1 - 0.8), z = r.en(m.z0 + 0.8, m.z1 - 0.8); if (Math.abs(x - cx) < 1 || Math.abs(z - cz) < 0.7) continue; if (est.some(o => x > o.x0 - 1.1 && x < o.x1 + 1.1 && z > o.z0 - 1.1 && z < o.z1 + 1.1)) continue; est.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 }); arbolEn(x, z, r.de(['platano', 'platano', 'pino', 'arce']), r.en(0.8, 1.2)); if (est.length > 13) break; }
    const Z = zona('jardin', 'el jardín de la Bolera', R, est, [[m.N, 'N'], [m.S, 'S'], [m.O, 'O'], [m.E, 'E']], S.PARQUE, 1.9);
    for (const [x, z, a] of [[cx, cz + 1.7, PI], [cx - 2, cz, PI / 2], [cx + 1.9, cz, -PI / 2], [m.x0 + 2.9, cz + 1.3, PI]]) banco(Z, x, z, a);
    dePie(Z, 14, 'juego'); dePie(Z, 6);
    C.detalles.push({ t: 'parque', ...R, k: 'jardin' }); C.vallas.push({ ...R, t: 'seto', huecos: 'centros', cx, cz });
    C.jardin = { cx, cz, ...R };
  }

  // El Monasterio y la Lonja
  {
    const x0 = vx[0] + CW, x1 = vx[2] - CW, z0 = hz[2] + CW, z1 = hz[4] - CW;
    const bx0 = x0 + 5.2, bz0 = z0 + 5, bw = 23.5, bd = 17;
    const b = edificio({ x0: bx0, x1: bx0 + bw, z0: bz0, z1: bz0 + bd, lado: 'N', pisos: 1, tipo: 'monasterio', nombre: 'Real Monasterio' });
    b.estilo = { muro: [.76, .73, .67], granito: 1, contra: [.3, .33, .36] };
    // la cabecera de la basílica sobresale al este («el mango de la parrilla»)
    b.mango = { x0: b.x1, x1: b.x1 + 2.6, z0: b.cz - 3, z1: b.cz + 3 };
    const R = { x0, x1, z0, z1 };
    const est = [{ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }, b.mango];
    // jardín de los Frailes: setos al sur y estanque
    const gz0 = b.z1, sur = z1 - gz0;
    const setos = [];
    for (let x = b.x0 + 0.6; x < b.x1 - 4.5; x += 3.1) { setos.push({ x0: x, x1: x + 2.1, z0: gz0 + 0.95, z1: gz0 + 0.95 + Math.min(1.7, sur - 2.4) }); }
    for (const s of setos) { est.push(s); C.setos.push(s); }
    const es = { x0: b.x1 - 3.4, x1: b.x1 + 0.6, z0: gz0 + 0.9, z1: z1 - 1.3, agua: 1 }; est.push(es); C.estanque = es;
    const Z = zona('lonja', 'la Lonja del Monasterio', R, est, [[aH(0, 2)?.aceras[1], 'N'], [aH(1, 2)?.aceras[1], 'N'], [aV(0, 2)?.aceras[1], 'O'], [aV(0, 3)?.aceras[1], 'O'], [aH(0, 4)?.aceras[0], 'S'], [aH(1, 4)?.aceras[0], 'S'], [aV(2, 2)?.aceras[0], 'E'], [aV(2, 3)?.aceras[0], 'E']], S.PLAZA, 2.3);
    pinta(b.x0, b.z0, b.x1, b.z1, S.EDIFICIO); pinta(b.mango.x0, b.mango.z0, b.mango.x1, b.mango.z1, S.EDIFICIO);
    const a = nodo(b.x0 + bw * 0.4, b.z0 - 0.55, 0.25); une(a, cerca(G.x[a], G.z[a] - 0.7, Z.nodos)); for (const q of Z.nodos) if (Math.hypot(G.x[q] - G.x[a], G.z[q] - G.z[a]) < 2 && G.ady[a].every(e => e.a !== q)) une(a, q);
    b.portal = b.escaparate = puerta(b, bw * 0.4, a); b.base = h(b.cx, b.z0) + 0.12; b.calle = 'la Lonja';
    for (let x = b.x0 + 2; x < b.x1; x += 5) banco(Z, x, z0 + 0.95, 0);
    for (let z = b.z0 + 2; z < b.z1; z += 4.6) banco(Z, x0 + 0.95, z, PI / 2);
    banco(Z, b.x1 + 1.9, z1 - 2.1, -PI / 2); banco(Z, b.x1 + 1.9, z1 - 3.4, -PI / 2);
    dePie(Z, 12); C.mona = b;
    C.detalles.push({ t: 'lonja', ...R, jz: gz0, jx: b.x1 });
  }

  // El arroyo y el parque de la otra orilla
  {
    const zp0 = zS + CW + 5.4 + 2.1 + RIO, x0 = vx[0] + 6, x1 = vx[NC] - 2, z1 = L.z1 - 1.6;
    pinta(L.x0, zS + CW, L.x1, L.z1, S.PARQUE);
    for (let x = L.x0; x < L.x1; x += RES) { const z = zRio(x); pinta(x, z - RIO, x + RES, z + RIO, S.AGUA); }
    const R = { x0, x1, z0: zp0, z1 };
    const est = [];
    const casx = r.en(-12, 14), cas = { x0: casx - 2.6, x1: casx + 2.6, z0: z1 - 5.6, z1: z1 - 1.8 };
    est.push(cas);
    const sil = { x: r.de([x0 + 8, x1 - 9]), z: z1 - 3.4 }; est.push({ x0: sil.x - 1.7, x1: sil.x + 1.7, z0: sil.z - 1, z1: sil.z + 1.2, t: 'silla' });
    C.silla = sil;
    const cam = z => Math.abs(z - (zp0 + 2.2)) < 1.0;           // senda principal, sin árboles
    for (let q = 0; q < 500 && est.length < 62; q++) {
      const x = r.en(x0 + 0.8, x1 - 0.8), z = r.en(zp0 + 0.7, z1 - 0.5); if (cam(z) || est.some(o => x > o.x0 - 0.95 && x < o.x1 + 0.95 && z > o.z0 - 0.95 && z < o.z1 + 0.95)) continue;
      est.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 }); arbolEn(x, z, r.peso(['roble', 'pino', 'arce', 'platano'], t => ({ roble: 5, pino: 2, arce: 1.6, platano: 2 })[t]), r.en(0.8, 1.35));
    }
    const Z = zona('parque', 'el parque del Arroyo', R, est, [], S.PARQUE, 2.2);
    pinta(cas.x0, cas.z0, cas.x1, cas.z1, S.EDIFICIO);
    // Casita: vivero y cobertizo de los jardineros
    const b = edificio({ ...cas, lado: 'N', pisos: 1, tipo: 'casita', nombre: 'Casita del Arroyo' }); vestir(b);
    b.estilo = { ...b.estilo, muro: [.88, .82, .7], granito: 0, tejado: 'cuatro', zoc: 1 }; b.esquinaE = b.esquinaO = true;
    const a = nodo(b.x0 + b.w * 0.6, b.z0 - 0.55, 0.1); une(a, cerca(G.x[a], G.z[a] - 0.8, Z.nodos));
    b.portal = b.escaparate = puerta(b, b.w * 0.6, a); b.base = h(b.cx, b.z0) + 0.13; b.calle = 'el parque'; C.casita = b;
    // puentes
    C.puentes = [];
    for (const i of [1, 4]) {
      const bx = vx[i] + XO * (i === 1 ? 1 : -1), w = aH(i === 1 ? 1 : 3, NR).aceras[1];
      const n0 = engancha(w, bx, 0.25), zr = zRio(bx), za = zr - RIO - 0.7, zb = zr + RIO + 0.7;
      const n1 = nodo(bx, za, 0.25), n2 = nodo(bx, zb, 0.25); une(n0, n1); une(n1, n2); const n3 = cerca(bx, zb + 1.2, Z.nodos); une(n2, n3);
      pinta(bx - 0.65, za, bx + 0.65, zb, S.PUENTE); C.puentes.push({ x: bx, z0: za, z1: zb, zr, y0: h(bx, za), y1: h(bx, zb) });
      C.detalles.push({ t: 'camino', pts: [[bx, zS + CW], [bx, za]] }, { t: 'camino', pts: [[bx, zb], [G.x[n3], G.z[n3]]] });
    }
    for (let x = x0 + 3; x < x1 - 2; x += r.en(6, 9)) if (!Z.choca(x, zp0 + 1, 0.5)) banco(Z, x, zp0 + 0.95, PI);
    banco(Z, sil.x - 0.6, sil.z + 0.35, PI); banco(Z, sil.x + 0.65, sil.z + 0.35, PI); C.bancos.splice(-2, 2);
    const fijos = Z.sitios.slice(-4); for (const s of fijos) { C.sitios[s].tipo = 'silla'; C.sitios[s].alto = 0.3; }
    dePie(Z, 22, 'juego'); dePie(Z, 14); C.parque = R; C.sendaZ = zp0 + 2.2;
    for (let x = x0 + 4; x < x1; x += 7.5) C.farolas.push({ x, z: zp0 + 3.3 });
  }

  // ── Comercios, bares y servicios ──────────────────────────
  const unidad = (b, piso, clase, o = {}) => { const u = { id: C.unidades.length, b: b.id, piso, clase, nombre: '', sitios: [], muebles: [], hogar: -1, plantilla: [], porCalle: piso === 0 && clase !== 'vivienda', ...o }; C.unidades.push(u); b.unidades.push(u.id); return u; };
  const P = C.templete, dPl = b => Math.hypot(b.cx - P.x, b.cz - P.z);
  const conTerraza = b => { if (b.enPlaza) return 3; const w = b.acera; if (!w || b.tipo === 'chalet') return 0; if (w.e.peatonal) return 2.5; return w.e.aparca === (w.l ? 1 : -1) ? (b.lado === 'S' ? 2 : 1.2) : 0; };
  const disp = lotes.filter(b => b.tipo === 'viviendas');
  const nb = r.mezcla(BARES); C.bares = [];
  const bares = disp.slice().sort((a, b) => (conTerraza(b) * 9 - dPl(b)) - (conTerraza(a) * 9 - dPl(a)));
  let nBar = 0;
  for (const b of bares) { if (nBar >= 9) break; if (nBar > 5 && r.si(0.4)) continue; b.local = { clase: 'bar', nombre: nb[nBar] }; nBar++; }
  const enteros = r.mezcla(disp.filter(b => !b.local && b.w > 4.9)).sort((a, b) => dPl(a) - dPl(b));
  const gran = (clase, nombre, pisos, extra) => { const b = enteros.splice(r.ent(0, Math.min(7, enteros.length - 1)), 1)[0]; b.tipo = clase; b.nombre = nombre; b.pisos = pisos; b.local = null; Object.assign(b.estilo, extra); return b; };
  C.coliseo = gran('coliseo', 'Coliseo Carlos III', 2, { muro: [.8, .5, .38], tejado: 'aguas', balcon: true });
  C.oficinas = [gran('oficinas', 'Gestoría Herrera', 3, { muro: [.78, .74, .66], granito: 1 }), gran('oficinas', 'Estudios Cimborrio', 3, {}), gran('oficinas', 'Seguros La Silla', 2, {})];
  C.biblio = gran('biblioteca', 'Biblioteca municipal', 2, { muro: [.86, .8, .66] });
  C.salud = gran('salud', 'Centro de salud', 2, { muro: [.92, .91, .87], contra: [.3, .45, .42] });
  C.taller = gran('taller', 'Taller municipal', 1, { muro: [.7, .56, .44], tejado: 'aguas' });
  const locales = disp.filter(b => b.tipo === 'viviendas' && !b.local).sort((a, b) => dPl(a) * r.en(0.7, 1.3) - dPl(b) * r.en(0.7, 1.3));
  TIENDAS.forEach((t, k) => { if (locales[k]) locales[k].local = { clase: 'tienda', ...t }; });

  // Colocación de terrazas
  const terraza = (b, u) => {
    const T = { u: u.id, mesas: [], x0: 0, x1: 0, z0: 0, z1: 0, b: b.id };
    const mesa = (x, z, sillas, nn) => {
      T.mesas.push({ x, z });
      for (const a of sillas) { const sx = x + Math.sin(a) * 0.42, sz = z + Math.cos(a) * 0.42; const s = sitio({ tipo: 'terraza', x: sx, z: sz, rot: a + PI, pose: 'sentado', nodo: nn(sx, sz), u: -1, terraza: u.id }); u.terraza.push(s.id); }
    };
    u.terraza = [];
    if (b.enPlaza) {
      const t = C.terrazasPlaza.find(q => q.b === b); Object.assign(T, { x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1, suelo: 'plaza' });
      const n = Math.max(2, Math.floor((t.x1 - t.x0) / 1.25)), nn = () => b.escaparate.nodo;
      for (let q = 0; q < n; q++) mesa(t.x0 + (q + 0.5) * (t.x1 - t.x0) / n, (t.z0 + t.z1) / 2, [PI / 4, 3 * PI / 4, -PI / 4, -3 * PI / 4], (x, z) => { const Z = C.zonas.plaza; let m = b.escaparate.nodo, d = 1e9; for (const c of [...Z.nodos, ...b.nodosPlaza]) { const e = Math.hypot(G.x[c] - x, G.z[c] - z); if (e < d) { d = e; m = c; } } return m; });
    } else {
      const w = b.acera, s = w.l ? 1 : -1, e = w.e;
      if (e.peatonal) {
        Object.assign(T, { x0: b.x0 + 0.8, x1: b.x1 - 0.6, z0: e.a.z + s * 0.75 - 0.75, z1: e.a.z + s * 0.75 + 0.75, suelo: 'calle' });
        const n = Math.max(2, Math.floor((T.x1 - T.x0) / 1.3)); for (let q = 0; q < n; q++) mesa(T.x0 + (q + 0.5) * (T.x1 - T.x0) / n, (T.z0 + T.z1) / 2, [PI / 4, 3 * PI / 4, -PI / 4, -3 * PI / 4], x => engancha(w, x, 0.2));
      } else if (e.aparca === s) {
        const cx = Math.max(e.a.x + BOX + 2.4, Math.min(e.b.x - BOX - 2.4, b.escaparate.x)), zc = e.a.z + s * 1.16;
        Object.assign(T, { x0: cx - 2, x1: cx + 2, z0: zc - 0.44, z1: zc + 0.44, suelo: 'tarima' }); pinta(T.x0, T.z0, T.x1, T.z1, S.TARIMA); (e.tarimas ??= []).push([T.x0, T.x1]);
        for (let q = 0; q < 3; q++) mesa(cx - 1.35 + q * 1.35, zc, [PI / 2, -PI / 2], x => engancha(w, x, 0.2));
      } else return;
    }
    (C.terrazas ??= []).push(T); u.T = T;
  };

  for (const b of C.edificios) {
    if (b.tipo === 'viviendas' || b.tipo === 'chalet') {
      if (b.local) {
        const u = unidad(b, 0, b.local.clase, { nombre: b.local.nombre, oficio: b.local }); if (b.local.clase === 'bar') { C.bares.push(u.id); terraza(b, u); }
        for (let p = 1; p < b.pisos; p++) unidad(b, p, 'vivienda');
      } else if (b.tipo === 'chalet') unidad(b, 0, 'vivienda', { doble: true });
      else for (let p = 0; p < b.pisos; p++) unidad(b, p, 'vivienda');
    } else if (b.tipo === 'monasterio') {
      for (const [clase, nombre] of [['basilica', 'la Basílica'], ['biblioteca_real', 'la Real Biblioteca'], ['museo', 'las salas del Monasterio'], ['convento', 'el convento']]) unidad(b, 0, clase, { nombre });
    } else for (let p = 0; p < b.pisos; p++) unidad(b, p, { ayuntamiento: 'oficina', colegio: 'aulas', coliseo: p ? 'camerinos' : 'teatro', biblioteca: 'biblioteca', salud: 'consulta', taller: 'taller', oficinas: 'oficina', casita: 'vivero' }[b.tipo], { nombre: b.nombre });
  }
  // Interiores: cada mueble existe porque alguien lo usa
  for (const u of C.unidades) amueblar(C, C.edificios[u.b], u, loc, ang, sitio, r);

  // ── Aceras definitivas, farolas, árboles de calle, aparcamiento ──
  C.plazasCoche = [];
  for (const e of aristas) if (e.aparca) {
    const eje = e.eje, t0 = (eje === 'x' ? e.a.x : e.a.z) + BOX + 1.5, t1 = (eje === 'x' ? e.b.x : e.b.z) - BOX - 1.5, w = e.aceras[e.aparca > 0 ? 1 : 0];
    const n = Math.floor((t1 - t0 + 0.4) / 2.0);
    for (let q = 0; q < n; q++) {
      const t = t0 + (q + 0.5) * (t1 - t0) / n; if (e.tarimas?.some(([a, b]) => t > a - 1.05 && t < b + 1.05)) continue;
      C.plazasCoche.push({ id: C.plazasCoche.length, e, t, nodo: engancha(w, t, 0.15), coche: -1, x: eje === 'x' ? t : e.a.x + e.aparca * 1.13, z: eje === 'x' ? e.a.z + e.aparca * 1.13 : t });
    }
  }
  C.verdeAcera = [];
  for (const e of aristas) for (const l of [0, 1]) {
    const w = e.aceras[l], s = l ? 1 : -1, largo = w.t1 - w.t0, off = s * (RW + 0.17);
    const n = Math.max(1, Math.round(largo / 7)); const arb = !e.aparca && !e.peatonal ? r.si(0.7) : r.si(0.25);
    for (let q = 0; q < n; q++) {
      const t = w.t0 + (q + 0.5) * largo / n + (l ? 1 : -1) * 0.8;
      const pos = (tt) => eje(e, tt, off); C.farolas.push({ ...pos(t), calle: true });
    }
    if (arb) for (let t = w.t0 + 2.2; t < w.t1 - 1.6; t += 3.4) { const p = eje(e, t, off); if (!C.farolas.some(f => Math.hypot(f.x - p.x, f.z - p.z) < 0.9)) { C.verdeAcera.push(p); C.arboles.push({ ...p, t: 'calle', e: r.en(0.62, 0.8) }); } }
  }
  function eje(e, t, off) { return e.eje === 'x' ? { x: t, z: e.a.z + off } : { x: e.a.x + off, z: t }; }
  for (const [x, z] of [[P.x - 3.4, P.z - 1], [P.x + 3.4, P.z + 1.2], [C.jardin.cx - 1.8, C.jardin.cz - 1.6], [C.jardin.cx + 1.8, C.jardin.cz + 1.6]]) C.farolas.push({ x, z });
  for (let x = C.mona.x0 + 4.5; x < C.mona.x1; x += 5) C.farolas.push({ x, z: C.mona.z0 - 2.4 });
  for (let z = C.mona.z0 + 4; z < C.mona.z1; z += 5) C.farolas.push({ x: C.mona.x0 - 2.4, z });

  // ── Carriles ──────────────────────────────────────────────
  const carriles = C.carriles = [], enlaces = C.enlaces = [];
  for (const e of aristas) if (!e.peatonal) for (const s of [1, -1]) {
    const de = s > 0 ? e.a : e.b, a = s > 0 ? e.b : e.a, dx = e.eje === 'x' ? s : 0, dz = e.eje === 'z' ? s : 0;
    const der = [-dz, dx];                    // a la derecha del sentido de marcha
    const ladoDer = e.eje === 'x' ? der[1] : der[0];
    let off; if (!e.aparca) off = 0.8; else off = e.aparca === ladoDer ? 0.05 : 1.05;
    const c = { id: carriles.length, e, de, a, dx, dz, der, off, aparca: e.aparca === ladoDer, L: Math.hypot(a.x - de.x, a.z - de.z) - 2 * BOX, x: de.x + dx * BOX + der[0] * off, z: de.z + dz * BOX + der[1] * off, veh: [], sale: [], cerrojo: -1 };
    c.brazoSale = e.eje === 'x' ? (s > 0 ? 'E' : 'O') : (s > 0 ? 'S' : 'N'); c.brazoEntra = { E: 'O', O: 'E', S: 'N', N: 'S' }[c.brazoSale];
    carriles.push(c);
  }
  for (const c of carriles) c.op = carriles.find(q => q.e === c.e && q !== c);
  for (const c of carriles) for (const d of carriles) if (d.de === c.a && d.e !== c.e) {
    const p0 = [c.x + c.dx * c.L, c.z + c.dz * c.L], p1 = [d.x, d.z], recto = c.dx === d.dx && c.dz === d.dz, pts = [];
    const k = recto ? null : (c.dx ? [p1[0], p0[1]] : [p0[0], p1[1]]);
    for (let i = 0; i <= 10; i++) { const t = i / 10, q = 1 - t; if (recto) { const sm = t * t * (3 - 2 * t); pts.push(c.dx ? [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * sm] : [p0[0] + (p1[0] - p0[0]) * sm, p0[1] + (p1[1] - p0[1]) * t]); } else pts.push([q * q * p0[0] + 2 * q * t * k[0] + t * t * p1[0], q * q * p0[1] + 2 * q * t * k[1] + t * t * p1[1]]); }
    const ac = [0]; for (let i = 1; i < pts.length; i++) ac.push(ac[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const q = { id: enlaces.length, de: c, a: d, cruce: c.a, pts, ac, L: ac[10], veh: [], enlace: true, recto, brazoE: c.brazoEntra, brazoS: d.brazoSale };
    enlaces.push(q); c.sale.push(q);
  }
  for (const n of cruces) { const l = enlaces.filter(q => q.cruce === n); for (const a of l) { a.choca = new Set(); for (const b of l) if (a !== b && (a.de === b.de || a.a === b.a || a.pts.some(p => b.pts.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.05)))) a.choca.add(b.id); } }

  // Tranvía: dos sentidos, paradas compartidas
  const bucle = l => l.map((n, k) => carriles.find(c => c.de === n && c.a === l[(k + 1) % l.length]));
  const parA = [], n1 = vuelta.length; const nParadas = 6;
  const tr = C.tranvia = { bucles: [bucle(vuelta), bucle(vuelta.slice().reverse())], paradas: [] };
  const usadas = new Set(); for (let q = 0; q < nParadas; q++) usadas.add(Math.floor((q + 0.5) * n1 / nParadas));
  for (const q of usadas) parA.push(tr.bucles[0][q].e);
  const nomPar = new Set();
  for (const e of parA) {
    const px = e.x, pz = e.z, cerc = [['Lonja', C.mona.x0 + 8, C.mona.z0 - 4], ['Plaza', P.x, P.z], ['Colegio', C.cole.cx, C.cole.z1], ['Arroyo', C.puentes[1].x, C.puentes[1].z0], ['Coliseo', C.coliseo.cx, C.coliseo.cz], ['Bolera', C.jardin.cx, C.jardin.cz]].filter(q => !nomPar.has(q[0])).map(q => [q[0], Math.hypot(q[1] - px, q[2] - pz)]).sort((a, b) => a[1] - b[1])[0];
    let nombre = cerc && cerc[1] < 14 ? cerc[0] : e.nombre.replace(/^(calle|paseo|camino|cuesta)( del| de la| de)? /, '').replace(/^./, c => c.toUpperCase()); if (nomPar.has(nombre)) nombre = (e.eje === 'x' ? nomV[e.b.i] : nombreH(e.b.j)).replace(/^(calle|paseo|camino|cuesta)( del| de la| de)? /, '').replace(/^./, c => c.toUpperCase());
    nomPar.add(nombre);
    const P2 = { id: tr.paradas.length, nombre, lados: [] };
    for (const d of [0, 1]) {
      const c = tr.bucles[d].find(q => q.e === e), s = c.L - 3.1, t = (c.dx + c.dz > 0 ? 1 : -1), base = (e.eje === 'x' ? c.x : c.z), tm = base + t * (s - 2.7);
      const w = e.aceras[(e.eje === 'x' ? c.der[1] : c.der[0]) > 0 ? 1 : 0], n = engancha(w, tm, 0.1), sg = w.l ? 1 : -1;
      const L2 = { carril: c, s, nodo: n, sitios: [], x: G.x[n], z: G.z[n], eje: e.eje, sg };
      for (let i = 0; i < 12; i++) { const o = (i - 5.5) * 0.36, fo = w.fijo + sg * (i % 2 ? 0.12 : 0.36); const sx = e.eje === 'x' ? tm + o : fo, sz = e.eje === 'x' ? fo : tm + o; L2.sitios.push(sitio({ tipo: 'parada', x: sx, z: sz, rot: e.eje === 'x' ? (sg > 0 ? PI : 0) : (sg > 0 ? -PI / 2 : PI / 2), nodo: n, zona: 'parada' }).id); }
      P2.lados.push(L2);
    }
    tr.paradas.push(P2);
  }
  C.farolas = C.farolas.filter(f => !tr.paradas.some(p => p.lados.some(l => Math.hypot(l.x - f.x, l.z - f.z) < 2.1)));
  C.arboles = C.arboles.filter(f => f.t !== 'calle' || !tr.paradas.some(p => p.lados.some(l => Math.hypot(l.x - f.x, l.z - f.z) < 2.6)));

  // Refugios contra la lluvia: marquesinas, soportales, toldos y portales
  C.refugios = [];
  for (const p of tr.paradas) p.lados.forEach(l => C.refugios.push({ nodo: l.nodo, x: l.x, z: l.z, nombre: 'la marquesina de ' + p.nombre, cap: 7, eje: l.eje }));
  for (const b of C.edificios) if (b.escaparate && b.tipo !== 'chalet' && b.tipo !== 'monasterio' && b.tipo !== 'colegio') {
    const u = C.unidades[b.unidades[0]], n = b.escaparate.nodo, dz = b.lado === 'S' ? 1 : -1;
    C.refugios.push({ nodo: n, x: b.escaparate.x, z: b.escaparate.z + dz * 0.38, pared: b.lado, nombre: b.tipo === 'ayuntamiento' ? 'los soportales del Ayuntamiento' : u.clase === 'bar' || u.clase === 'tienda' ? 'el toldo de ' + u.nombre : 'el portal de ' + b.calle, cap: 5 });
  }
  C.transformador = (() => { const e = r.de(aristas.filter(q => q.a.j === 0 && q.eje === 'x')), n = engancha(e.aceras[0], e.x, 0.1); return { nodo: n, x: G.x[n], z: G.z[n] - 1.1 }; })();

  // Cerrar las aceras: ordenar enganches y unir
  for (const w of aceras) {
    w.g.sort((a, b) => a.t - b.t); let ant = w.na; for (const q of w.g) { une(ant, q.n); ant = q.n; } une(ant, w.nb);
    for (const n of [w.na, w.nb, ...w.g.map(q => q.n)]) C.calleDeNodo[n] ??= w.e.nombre;
  }
  for (const Z of Object.values(C.zonas)) for (const n of Z.nodos) C.calleDeNodo[n] = Z.nombre;
  C.aceras = aceras;
  // Ningún sitio puede quedar en una isla del grafo
  {
    const vis = new Set([cruces[0].esq[0][0]]), cola = [...vis]; while (cola.length) for (const e of G.ady[cola.pop()]) if (!vis.has(e.a)) { vis.add(e.a); cola.push(e.a); }
    C.alcanzable = vis;
    for (const Z of Object.values(C.zonas)) Z.nodos = Z.nodos.filter(n => vis.has(n));
    for (const s of C.sitios) if (s.nodo !== undefined && !vis.has(s.nodo)) s.nodo = cerca(s.x, s.z, vis);
  }
  C.ruta = crearRutas(G);
  return C;
}

// Muebles y sitios de cada local o vivienda
function amueblar(C, b, u, loc, ang, sitio, r) {
  const a = ang(b), w = b.w, d = b.d, nucleo = b.pisos > 1 || u.clase === 'vivienda' ? 1.1 : 0.2;
  const M = (t, uu, v, rot = 0, largo = 1) => { const p = loc(b, uu, v); u.muebles.push({ t, x: p.x, z: p.z, rot, largo }); };
  const St = (tipo, uu, v, rot, pose = 'pie', extra) => { const p = loc(b, uu, v); const s = sitio({ tipo, x: p.x, z: p.z, f: u.piso, b: b.id, u: u.id, rot, pose, ...extra }); u.sitios.push(s.id); return s; };
  u.entrada = loc(b, nucleo + 0.3, 1.0);
  const base = u.clase;
  if (base === 'vivienda') {
    if (u.doble) u.arriba = 1;
    const wl = w * 0.55, f2 = u.doble ? 1 : u.piso;
    u.salonU = wl;
    M('sofa', 1.95, 0.42, a.fondo); for (const k of [1.55, 1.95, 2.35]) St('sofa', k, 0.45, a.fondo, 'sentado', { cuarto: 0 });
    M('tele', 1.95, 1.6, a.frente);
    M('mesa', 1.2, d - 1.65, 0); for (const [x, z, g] of [[0.72, .22, a.der], [0.72, -.22, a.der], [1.68, .22, a.izq], [1.68, -.22, a.izq], [1.2, .5, a.frente], [1.2, -.5, a.fondo]]) { M('silla', x, d - 1.65 + z, g); St('mesa', x, d - 1.65 + z, g, 'sentado', { cuarto: 0 }); }
    M('cocina', 1.15, d - 0.35, a.frente, 1.7); for (const k of [0.8, 1.35]) St('cocina', k, d - 0.72, a.fondo, 'pie', { cuarto: 0 });
    M('estante', 2.35, d - 0.3, a.frente); M('alfombra', 1.95, 1.0, 0);
    St('estar', 2.4, d - 0.8, a.fondo, 'pie', { cuarto: 0 }); St('estar', 2.35, 1.6, a.frente, 'pie', { cuarto: 0 });
    u.camas = (n, pareja) => {     // se llama al repartir los hogares
      const paso = Math.min(0.82, (d - 0.75) / Math.max(1, n)); let v = 0.5;
      for (let k = 0; k < n; k++) {
        const doble = pareja && k < 2; const p = loc(b, w - 0.68, v); u.muebles.push({ t: doble ? 'cama2' : 'cama', x: p.x, z: p.z, rot: a.der, f: f2, k });
        const s = St('cama', w - 0.68, v, a.der, 'tumbado', { cuarto: 1, f: f2 }); s.f = f2;
        v += doble && k === 0 ? 0.46 : paso;
      }
      { const p = loc(b, wl + 0.3, d - 0.3); u.muebles.push({ t: 'armario', x: p.x, z: p.z, rot: a.frente, f: f2 }); }
    };
  } else if (base === 'bar') {
    const c0 = 1.5, c1 = w - 0.25; M('barra', (c0 + c1) / 2, d - 1.12, a.frente, c1 - c0); M('botellas', (c0 + c1) / 2, d - 0.2, a.frente, c1 - c0);
    for (const k of [0.3, 0.65]) St('puesto', c0 + (c1 - c0) * k, d - 0.6, a.frente, 'pie');
    for (let k = 0; k < 5; k++) { const x = c0 + 0.25 + k * (c1 - c0 - 0.5) / 4; M('taburete', x, d - 1.55, 0); St('barra', x, d - 1.58, a.fondo, 'sentado'); }
    for (const x of [1.75, w - 1.0]) { M('velador', x, 1.05, 0); for (const g of [PI / 2, -PI / 2, PI]) { const p = [x - Math.sin(g) * 0.45, 1.05 - (b.lado === 'S' ? -1 : 1) * Math.cos(g) * 0.42]; M('silla', p[0], p[1], g); St('mesa', p[0], p[1], g, 'sentado'); } }
    for (let k = 0; k < 5; k++) St('pie', 1.6 + k * (w - 2.2) / 4, 1.95, k % 2 ? a.der : a.izq);
  } else if (base === 'tienda') {
    M('mostrador', w - 0.95, d * 0.5, a.izq, 1.6); St('puesto', w - 0.45, d * 0.5 + 0.3, a.izq); St('puesto', w - 0.45, d * 0.5 - 0.35, a.izq); St('puesto', 1.6, d - 0.75, a.fondo);
    M('estante', 1.7, d - 0.28, a.frente); M('estante', 2.7, d - 0.28, a.frente); M('genero', 1.9, d * 0.48, 0); M('estante', w - 1.0, d - 0.28, a.frente);
    for (const [x, v, g] of [[w - 1.5, d * 0.5, a.der], [1.9, d * 0.48 - 0.5, a.fondo], [2.5, d - 0.8, a.fondo], [1.4, d * 0.48, a.der], [2.5, d * 0.5, a.izq], [w - 1.6, 1.0, a.der], [2.0, 0.7, a.der]]) St('cliente', x, v, g);
  } else if (base === 'oficina') {
    const n = 3; for (const f of [0, 1]) for (let k = 0; k < n; k++) { const x = 1.75 + k * (w - 2.3) / (n - 1), v = f ? d - 0.95 : 1.25; M('escritorio', x, v, a.fondo); M('silla', x, v - 0.38, a.fondo); St('puesto', x, v - 0.4, a.fondo, 'sentado'); }
    M('estante', w - 0.8, d - 0.22, a.frente); for (let k = 0; k < 4; k++) St('cliente', 1.6 + k * 0.7, d * 0.52, a.fondo);
  } else if (base === 'aulas') {
    const A = w / 2; for (const g of [0, 1]) {
      const u0 = g * A + 0.5; M('pizarra', u0 + A / 2 - 0.4, d - 0.12, a.frente, 2.4); St('profe', u0 + A / 2 - 0.4 + 0.9, d - 0.65, a.frente, 'pie', { aula: u.piso * 2 + g }); M('mesaprofe', u0 + A / 2 - 0.4, d - 0.75, a.frente);
      for (let f = 0; f < 3; f++) for (let k = 0; k < 5; k++) { const x = u0 + 0.35 + k * (A - 1.5) / 4, v = 0.75 + f * 0.9; M('pupitre', x, v + 0.3, a.fondo); M('sillita', x, v, a.fondo); St('pupitre', x, v, a.fondo, 'sentado', { aula: u.piso * 2 + g }); }
    }
    St('puesto', w / 2, 1.2, a.frente);
  } else if (base === 'teatro') {
    M('escenario', w / 2 + 0.3, d - 0.75, a.frente, w - 1.6); for (let k = 0; k < 4; k++) St('escena', 1.6 + k * (w - 2.6) / 3, d - 0.75, a.frente, 'pie', { alto: 0.22 });
    for (let f = 0; f < 4; f++) for (let k = 0; k < 7; k++) { const x = 1.45 + k * (w - 1.9) / 6, v = 0.65 + f * 0.62; M('butaca', x, v, a.fondo); St('butaca', x, v, a.fondo, 'sentado'); }
    St('puesto', 1.4, 0.35, a.der);
  } else if (base === 'camerinos') {
    M('sofa', 2, 0.5, a.fondo); M('mesa', w - 1.4, 1.4, 0); M('estante', 2.2, d - 0.25, a.frente); M('estante', 3.4, d - 0.25, a.frente);
    for (let k = 0; k < 4; k++) St('puesto', 1.7 + k * 0.7, d - 0.8, a.fondo);
  } else if (base === 'biblioteca') {
    for (let k = 0; k < 4; k++) M('librero', 1.6 + k * (w - 2.2) / 3, d - 0.25, a.frente);
    M('mostrador', w - 0.7, 1.0, a.izq, 1.2); St('puesto', w - 0.3, 1.0, a.izq); St('puesto', w - 0.45, d - 0.8, a.fondo);
    for (const x of [1.9, w - 1.9]) { M('mesa', x, d * 0.45, 0); for (const [o, v, g] of [[-.48, .22, a.der], [-.48, -.22, a.der], [.48, .22, a.izq], [.48, -.22, a.izq]]) { M('silla', x + o, d * 0.45 + v, g); St('lectura', x + o, d * 0.45 + v, g, 'sentado'); } }
    St('cliente', 2.2, d - 0.75, a.fondo); St('cliente', 3.2, d - 0.75, a.fondo);
  } else if (base === 'consulta') {
    M('escritorio', 2.0, d - 1.1, a.frente); St('puesto', 2.0, d - 0.65, a.frente, 'sentado'); M('camilla', w - 0.8, d - 1.0, 0); St('puesto', w - 1.3, d - 0.7, a.der); M('mostrador', w - 0.9, 1.4, a.izq, 1.2); St('puesto', w - 0.4, 1.4, a.izq);
    for (let k = 0; k < 5; k++) { M('silla', 1.4 + k * 0.45, 0.4, a.fondo); St('cliente', 1.4 + k * 0.45, 0.4, a.fondo, 'sentado'); }
  } else if (base === 'taller') {
    M('banco_trabajo', w * 0.35, d - 0.5, a.frente, 2.2); M('banco_trabajo', w - 1.1, d - 0.5, a.frente, 1.6); M('estante', w - 0.9, 1.1, a.izq); M('caja', 1.1, 1.0, 0.3); M('caja', 1.5, 0.75, 0.9);
    for (let k = 0; k < 10; k++) St('puesto', 0.9 + (k % 5) * (w - 1.6) / 4, k < 5 ? d - 1.05 : 1.7, k < 5 ? a.fondo : a.frente);
  } else if (base === 'vivero') {
    for (let k = 0; k < 3; k++) M('macetas', 1.1 + k * 1.4, d - 0.6, a.frente); for (let k = 0; k < 4; k++) St('puesto', 1 + k * 1.05, d - 1.15, a.fondo);
  } else {
    // Monasterio: estancias en coordenadas absolutas
    const X = q => b.x0 + q * b.w, Z = q => b.z0 + q * b.d, cz = (Z(0) + Z(1)) / 2;
    const m = (t, x, z, rot = 0, largo = 1) => u.muebles.push({ t, x, z, rot, largo });
    const s = (tipo, x, z, rot, pose = 'pie') => { const q = sitio({ tipo, x, z, f: 0, b: b.id, u: u.id, rot, pose }); u.sitios.push(q.id); };
    u.paso = { x: X(0.4), z: cz };          // todos entran por el patio de los Reyes
    if (base === 'basilica') {
      u.entrada = { x: X(0.56), z: cz }; m('retablo', X(0.985), cz, -PI / 2, 4); m('altar', X(0.9), cz, -PI / 2);
      for (let f = 0; f < 5; f++) for (const g of [-1, 1]) { m('bancada', X(0.62) + f * 0.95, cz + g * 1.45, PI / 2, 1.9); for (let k = 0; k < 4; k++) s('banco_misa', X(0.62) + f * 0.95, cz + g * (0.7 + k * 0.48), PI / 2, 'sentado'); }
      s('puesto', X(0.94), cz, -PI / 2);
    } else if (base === 'biblioteca_real') {
      u.entrada = { x: X(0.2), z: cz }; for (let k = 0; k < 6; k++) { m('librero', X(0.02), Z(0.24) + k * 1.6, PI / 2); m('librero', X(0.115), Z(0.24) + k * 1.6, -PI / 2); }
      m('globo', X(0.067), cz); for (const g of [-1, 1]) { m('vitrina', X(0.067), cz + g * 2, 0); s('puesto', X(0.045), cz + g * 3.3, PI / 2); for (let k = 0; k < 3; k++) s('visita', X(0.09), cz + g * (1.2 + k * 0.9), -PI / 2); }
    } else if (base === 'museo') {
      u.entrada = { x: X(0.5), z: Z(0.24) }; for (let k = 0; k < 6; k++) { m('cuadro', X(0.2) + k * 2.6, Z(0.025), 0); s('visita', X(0.2) + k * 2.6 + 0.3, Z(0.09), PI); s('visita', X(0.2) + k * 2.6 - 0.35, Z(0.1), PI); }
      for (let k = 0; k < 3; k++) s('puesto', X(0.3) + k * 4, Z(0.13), 0);
    } else {
      u.entrada = { x: X(0.4), z: Z(0.8) }; m('refectorio', X(0.32), Z(0.9), 0, 4); for (let k = 0; k < 6; k++) { s('mesa', X(0.25) + k * 0.62, Z(0.855), 0, 'sentado'); }
      for (let k = 0; k < 3; k++) s('puesto', X(0.62) + k * 1, Z(0.88), PI); for (let k = 0; k < 4; k++) s('estar', X(0.45) + k * 0.8, Z(0.87), 0);
      u.camas = n => { for (let k = 0; k < n; k++) { const x = X(0.64) + k * 1.05; m('cama', x, Z(0.955), 0); const q = sitio({ tipo: 'cama', x, z: Z(0.955), f: 0, b: b.id, u: u.id, rot: 0, pose: 'tumbado', cuarto: 1 }); u.sitios.push(q.id); } };
    }
  }
}

// A* sobre el grafo peatonal, con memoria tipada reutilizada
function crearRutas(G) {
  const n = G.x.length, g = new Float64Array(n), marca = new Int32Array(n), cerr = new Int32Array(n), prev = new Int32Array(n), prevP = new Int32Array(n);
  let sello = 0; const hn = [], hf = [];
  const mete = (k, f) => { let i = hn.length; hn.push(k); hf.push(f); while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hn[i] = hn[p]; hf[i] = hf[p]; i = p; } hn[i] = k; hf[i] = f; };
  const saca = () => { const t = hn[0], k = hn.pop(), f = hf.pop(), m = hn.length; if (m) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hn[i] = hn[c]; hf[i] = hf[c]; i = c; } hn[i] = k; hf[i] = f; } return t; };
  return (a, b, costePaso = 3) => {
    if (a === b) return [{ n: a, paso: -1 }];
    sello++; hn.length = hf.length = 0; const bx = G.x[b], bz = G.z[b];
    g[a] = 0; marca[a] = sello; prev[a] = -1; mete(a, 0);
    while (hn.length) {
      const u = saca(); if (cerr[u] === sello) continue; cerr[u] = sello;
      if (u === b) { const res = []; for (let q = b; q !== -1; q = prev[q]) res.push({ n: q, paso: q === a ? -1 : prevP[q] }); return res.reverse(); }
      for (const e of G.ady[u]) { const c = g[u] + e.w + (e.paso >= 0 ? costePaso : 0); if (marca[e.a] !== sello || c < g[e.a] - 1e-9) { marca[e.a] = sello; g[e.a] = c; prev[e.a] = u; prevP[e.a] = e.paso; mete(e.a, c + Math.hypot(G.x[e.a] - bx, G.z[e.a] - bz)); } }
    }
    return null;
  };
}
