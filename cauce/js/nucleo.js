// El valle: agua, roca, tierra suelta y todo lo que las mueve. Sin pantalla ni DOM:
// este fichero corre igual en el navegador (dentro de un worker) y en Node (pruebas/).
//
// Unidades: 1 celda = 1 unidad = unos 10 m. El bloque mide 256 x 256.
//
// Hay dos relojes, porque el agua va por segundos y el paisaje por siglos:
//  - pasoAgua():   aguas someras (inercia local, Bates y otros 2010) con flujo por caras.
//                  Es el agua que se ve: ondas, crecidas, presas que revientan.
//  - pasoTierra(): erosión de años. Reparte el caudal medio cuesta abajo sobre el relieve
//                  ya rellenado hasta el rebosadero y mueve el sedimento de arriba abajo.
// Todo intercambio se hace por parejas (lo que sale de una celda entra en otra) o se apunta
// en `libro`. Nada se crea ni se destruye sin apuntarlo.

import { azar } from './azar.js';

export const N = 256;
export const NC = N * N;
const G = 9;
export const DT_AGUA = 0.08;
const TH = 0.8, TV = 0.1;     // amortiguado del caudal
const CF = 0.036;            // rozamiento
const H_ONDA = 4;            // tope de calado para las ondas: acota la velocidad y da estabilidad
const V_MAX = 4;
const EPS = 1e-5;

const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];
const DO = DX.map((dx, k) => dx + DY[k] * N);
const R2 = Math.SQRT1_2;
const INV = [1, R2, 1, R2, 1, R2, 1, R2];

// Constantes de la erosión, por año.
export const K = {
  suelta: 0.009,
  blanda: 0.0019,
  dura: 0.00007,
  umbral: 0.0018,           // lo que aguanta el suelo desnudo
  umbralRaiz: 0.02,          // lo que añaden las raíces
  capacidad: 0.03,           // carga = capacidad * caudal^1.4 * pendiente: juntarse compensa, y por eso hay cauces
  repta: 0.006,               // reptación de la tierra suelta
  meteoriza: 0.0011,
  lateral: 0.002,
  curva: 0.02, 
  memoria: 0.9, inercia: 0.88,
  ancho: 0.0036,             // semiancho del cauce = ancho * raíz(caudal)
};

const Q_ARROYO = 140;         // celdas de lluvia que hacen falta para que nazca un arroyo
const CUBO = 1 / 256;        // resolución de la cola de niveles
const CUBOS = 256 * 260;

const empuje = (q) => q < 200 ? 0.25 : Math.min(7, Math.sqrt(q / 3200));

/** Celda interior más cercana a un punto, o -1. */
function vecina(x, y) {
  x = Math.round(x); y = Math.round(y);
  return x < 1 || y < 1 || x >= N - 1 || y >= N - 1 ? -1 : y * N + x;
}

export class Valle {
  constructor() {
    const f = () => new Float64Array(NC);
    this.R = f();            // techo de la roca
    this.L = f();            // tierra suelta encima
    this.O = new Float32Array(NC);   // cuánto se han plegado o levantado los estratos
    this.D = new Float32Array(NC);   // roca dura puesta a mano (0..1)
    this.P = f();            // presas: muro por encima del suelo
    this.h = f();            // agua
    this.qx = f(); this.qy = f();    // caudal por la cara derecha y la de abajo
    this.s = f();            // barro en suspensión (en volumen de tierra)
    this.nieve = f();
    this.b = f();            // suelo total: R + L + P
    this.k = f(); this.cc = f(); this.dz = f(); this.pierde = f();
    this.cae = new Float64Array(NC).fill(1);   // lluvia que brota en cada celda
    this.brota = new Int32Array(NC).map((_, i) => i);
    this.esMar = new Uint8Array(NC);
    this.muro = new Uint8Array(NC);  // borde por el que no se sale (junto a la entrada del río)
    this.viva = new Int32Array(NC); this.nv = 0;
    // Lo que baja por cada celda, junto en memoria para no castigar la caché:
    // caudal, carga, pendiente·q, q de paso, inercia x e y, curva·q, lluvia sin brotar
    this.U = new Float64Array(NC * 8);
    this.V = new Float32Array(NC);   // hierba
    this.T = new Float32Array(NC);   // árboles
    this.W = new Float32Array(NC);   // humedad del suelo
    this.Z0 = new Float32Array(NC);  // relieve en la última revisión de la vida (para ver qué se mueve)
    // Reparto de años
    this.F = f();            // nivel rellenado hasta el rebosadero
    this.Q = new Float32Array(NC);   // caudal medio, en "celdas de lluvia"
    this.C = new Float32Array(NC);   // turbidez media de los años (para el color)
    this.Qm = new Float32Array(NC);  // caudal suavizado en el tiempo
    this.dmin = new Float32Array(NC);
    this.rango = new Int32Array(NC);
    this.orden = new Int32Array(NC);
    this.padre = new Int32Array(NC);
    this.herida = new Float32Array(NC);   // tierra removida por una tala: sin raíces que la sujeten
    // Freno contra el vaivén: donde el lecho sube un año y baja al siguiente, los cambios se achican
    this.freno = new Float32Array(NC).fill(1); this.antes = new Float32Array(NC); this.ultimo = new Float32Array(NC);
    this.cab = new Int32Array(CUBOS);
    this.sig = new Int32Array(NC);
    this.fosa = new Int32Array(NC);

    this.estratos = [];
    this.tablaK = new Float64Array(1600);
    this.tablaTan = new Float64Array(1600);
    this.tablaDura = new Float64Array(1600);
    this.fuentes = [];       // {x, y, q, tipo}
    this.presas = []; this.numPresas = 0;
    this.mar = -1e9;
    this.base = 0;
    this.lluvia = 5e-5;      // por celda y unidad de tiempo del agua
    this.evapora = 1.1e-5;
    this.cotaNieve = 1e9;
    this.clima = 'normal';
    this.anio = 0;
    this.pasos = 0;
    this.arrastre = 1;       // erosión del agua viva
    this.sucesos = [];
    // Lo que vive y lo que se recuerda
    this.campo = new Uint8Array(NC);     // tierras de labor
    this.fama = new Float32Array(NC);    // dónde se acuerdan de las riadas
    this.coraza = new Float32Array(NC);  // bloques de derrumbe: aguantan un tiempo
    this.idLago = new Int32Array(NC);
    this.pueblo = null; this.numPueblos = 0; this.esperaPueblo = 0; this.ruinas = [];
    this.lagos = []; this.obs = {}; this.camino = [];
    this.derrumbes = 0; this.reloj = 0; this.crecida = 0; this.sucio = 0;
    this.nombres = { valle: '', rio: 'río', pueblos: ['El Pueblo'] };
    this.rnd = azar(1);
    this.libro = null;
    this.maxCambio = 0;
  }

  /** Apunta algo que contar. `peso` 2 = de los que merece la pena ir a ver. */
  avisa(tipo, texto, x, y, peso = 1) { this.sucesos.push({ tipo, texto, x, y, peso, anio: this.anio }); }

  // ---------- Estratos ----------

  /** @param {{grosor:number,dureza:number}[]} capas de abajo arriba, se repiten */
  ponEstratos(capas) {
    this.estratos = capas;
    let i = 0, techo = capas[0].grosor;
    for (let k = 0; k < 1600; k++) {
      const u = k * 0.25;
      while (u > techo) { i = (i + 1) % capas.length; techo += capas[i].grosor; }
      const d = capas[i].dureza;
      this.tablaDura[k] = d;
      this.tablaK[k] = K.blanda * Math.pow(K.dura / K.blanda, d);
      this.tablaTan[k] = 0.95 + 3.2 * d * d;
    }
  }

  capa(i) {
    let u = ((this.R[i] - this.O[i] + 100) * 4) | 0;
    return u < 0 ? 0 : u > 1599 ? 1599 : u;
  }

  /** Cierra el borde a los lados de una entrada para que el río no se vuelva por donde vino. */
  cierra(x, y, r) {
    for (let k = -r; k <= r; k++) {
      if (y <= 2 || y >= N - 3) { const X = x + k; if (X >= 0 && X < N) this.muro[(y <= 2 ? 0 : N - 1) * N + X] = 1; }
      else { const Y = y + k; if (Y >= 0 && Y < N) this.muro[Y * N + (x <= 2 ? 0 : N - 1)] = 1; }
    }
  }

  // ---------- Contabilidad ----------

  totales() {
    // Suma compensada (Neumaier): si no, el redondeo de sumar 65.536 celdas tapa el error real
    let tierra = 0, agua = 0, ct = 0, ca = 0;
    const { R, L, s, h, nieve } = this;
    const mas = (v) => { const t = tierra + v; ct += Math.abs(tierra) >= Math.abs(v) ? (tierra - t) + v : (v - t) + tierra; tierra = t; };
    const masA = (v) => { const t = agua + v; ca += Math.abs(agua) >= Math.abs(v) ? (agua - t) + v : (v - t) + agua; agua = t; };
    for (let i = 0; i < NC; i++) { mas(R[i]); mas(L[i]); mas(s[i]); masA(h[i]); masA(nieve[i]); }
    return { tierra: tierra + ct, agua: agua + ca };
  }

  abreLibro() {
    this.refrescaSuelo();
    const t = this.totales();
    this.libro = { desde: this.anio,
      tierra0: t.tierra, agua0: t.agua,
      tierraSale: 0, tierraMano: 0,
      aguaLluvia: 0, aguaFuentes: 0, aguaEvapora: 0, aguaSale: 0, aguaMano: 0, aguaAnios: 0,
      bruto: 0,              // tierra arrancada en total
    };
  }

  /** Errores de conservación, relativos a todo lo que se ha movido. */
  auditoria() {
    const t = this.totales(), l = this.libro;
    const tierraEsperada = l.tierra0 + l.tierraMano - l.tierraSale;
    const entra = l.agua0 + l.aguaLluvia + l.aguaFuentes + l.aguaMano + l.aguaAnios;
    const aguaEsperada = entra - l.aguaEvapora - l.aguaSale;
    return {
      anio: this.anio, tierra: t.tierra, agua: t.agua,
      errorTierra: t.tierra - tierraEsperada,
      errorTierraRel: (t.tierra - tierraEsperada) / t.tierra,
      errorTierraMovida: (t.tierra - tierraEsperada) / Math.max(1, l.bruto),
      errorAgua: t.agua - aguaEsperada,
      errorAguaRel: (t.agua - aguaEsperada) / Math.max(1, entra),
      ...l,
    };
  }

  refrescaSuelo() {
    const { b, R, L, P } = this;
    for (let i = 0; i < NC; i++) b[i] = R[i] + L[i] + P[i];
  }

  // ---------- El agua que se ve ----------

  /** Factores del clima: [lluvia, evaporación, fusión de nieve] */
  factores() {
    switch (this.clima) {
      case 'lluvia': return [5, 0.5, 1];
      case 'tormenta': return [16, 0.2, 1];
      case 'sequia': return [0.03, 5, 1];
      case 'deshielo': return [1, 1, 60];
      default: return [1, 1, 1];
    }
  }

  /**
   * Solo se calculan las celdas mojadas. La lluvia no corre en lámina por las laderas:
   * empapa el suelo y brota donde el relieve ya junta agua (`cae`, lo reparte `pasoTierra`).
   */
  pasoAgua(n = 1) {
    const { b, h, qx, qy, s, k, cc, P, nieve, cae, esMar, viva, muro } = this;
    const dt = DT_AGUA, gdt = G * dt, cdt = CF * dt;
    const l = this.libro;
    const [fl, fe, fn] = this.factores();
    const llueve = this.lluvia * fl * dt, evap = this.evapora * fe * dt;
    const filtra = 1.6e-4 * dt, L = this.L;     // los hilos de agua se pierden en la tierra suelta
    const hayNieve = this.cotaNieve < 500, cota = this.cotaNieve, funde = 1.2e-4 * fn * dt;
    const mar = this.mar;
    const ff = this.factorRio();
    for (let paso = 0; paso < n; paso++) {
      let llega = 0, ev = 0;
      for (let i = 0; i < NC; i++) if (cae[i] > 0) { const v = cae[i] * llueve; h[i] += v; llega += v; }
      if (hayNieve) for (let i = 0; i < NC; i++) {
        if (b[i] > cota && nieve[i] < 0.6 && fn < 2) { const v = llueve * 0.8; nieve[i] += v; llega += v; }
        if (nieve[i] > 0) {
          const m = nieve[i] < funde ? nieve[i] : funde;
          nieve[i] -= m; h[this.brota[i]] += m;
        }
      }
      l.aguaLluvia += llega;
      for (const f of this.fuentes) {
        const v = f.q * ff * dt / f.celdas.length;
        for (const c of f.celdas) h[c] += v;
        l.aguaFuentes += v * f.celdas.length;
      }
      // Celdas vivas
      let nv = 0;
      for (let i = 0; i < NC; i++) if (h[i] > 0) {
        const g = h[i] < 0.08 && L[i] > 0.1 ? evap + filtra : evap, e = h[i] < g ? h[i] : g;
        h[i] -= e; ev += e;
        if (h[i] > 0 && !esMar[i]) viva[nv++] = i;
      }
      l.aguaEvapora += ev;
      // Caudales por las caras (la izquierda y la de arriba, solo si el vecino está seco)
      const cara = (q, i, j, m2) => {
        const bi = b[i], bj = b[j], ei = bi + h[i], ej = bj + h[j];
        let hf = (ei > ej ? ei : ej) - (bi > bj ? bi : bj);
        if (hf <= 1e-4) return 0;
        if (hf > H_ONDA) hf = H_ONDA;
        if (m2 * (ei - ej) > 0) q = TH * q + TV * m2;     // solo cuesta abajo
        q = (q + gdt * hf * (ei - ej)) / (1 + cdt * (q < 0 ? -q : q) / (hf * hf));
        const m = hf * V_MAX;
        return q > m ? m : q < -m ? -m : q;
      };
      for (let n = 0; n < nv; n++) {
        const i = viva[n], x = i & (N - 1);
        // El caudal se promedia un poco con el de antes y el de después (De Almeida y otros, 2012): sin eso, en los rápidos salen trenes de olas falsas
        if (x < N - 1) qx[i] = cara(qx[i], i, i + 1, x > 0 ? qx[i - 1] + qx[i + 1] : 0);
        if (i < NC - N) qy[i] = cara(qy[i], i, i + N, i >= N ? qy[i - N] + qy[i + N] : 0);
        if (x > 0 && (h[i - 1] <= 0 || esMar[i - 1])) qx[i - 1] = cara(qx[i - 1], i - 1, i, 0);
        if (i >= N && (h[i - N] <= 0 || esMar[i - N])) qy[i - N] = cara(qy[i - N], i - N, i, 0);
      }
      // Nadie puede dar más agua de la que tiene
      for (let n = 0; n < nv; n++) {
        const i = viva[n], x = i & (N - 1);
        let sale = 0;
        if (x < N - 1 && qx[i] > 0) sale += qx[i];
        if (x > 0 && qx[i - 1] < 0) sale -= qx[i - 1];
        if (i < NC - N && qy[i] > 0) sale += qy[i];
        if (i >= N && qy[i - N] < 0) sale -= qy[i - N];
        k[i] = sale * dt > h[i] ? h[i] / (sale * dt) : 1;
        cc[i] = h[i] > 1e-9 ? s[i] / h[i] : 0;
      }
      // Mover agua y barro: cada celda viva reparte lo suyo, con la concentración que tiene
      for (let n = 0; n < nv; n++) {
        const i = viva[n], x = i & (N - 1), c = cc[i], f = k[i];
        let q;
        if (x < N - 1 && (q = qx[i]) > 0) { q *= f; qx[i] = q; q *= dt; h[i] -= q; h[i + 1] += q; if (c > 0) { q *= c; s[i] -= q; s[i + 1] += q; } }
        if (x > 0 && (q = -qx[i - 1]) > 0) { q *= f; qx[i - 1] = -q; q *= dt; h[i] -= q; h[i - 1] += q; if (c > 0) { q *= c; s[i] -= q; s[i - 1] += q; } }
        if (i < NC - N && (q = qy[i]) > 0) { q *= f; qy[i] = q; q *= dt; h[i] -= q; h[i + N] += q; if (c > 0) { q *= c; s[i] -= q; s[i + N] += q; } }
        if (i >= N && (q = -qy[i - N]) > 0) { q *= f; qy[i - N] = -q; q *= dt; h[i] -= q; h[i - N] += q; if (c > 0) { q *= c; s[i] -= q; s[i - N] += q; } }
      }
      // Restos de redondeo (1e-17) a cero, y al libro
      for (let n = 0; n < nv; n++) {
        const i = viva[n];
        if (h[i] < 1e-12) { l.aguaMano -= h[i]; h[i] = 0; qx[i] = 0; qy[i] = 0; if (s[i] !== 0 && P[i] === 0) { this.L[i] += s[i]; b[i] += s[i]; s[i] = 0; } }
      }
      // Borde: el agua cae fuera del bloque
      let sale = 0, saleTierra = 0;
      const borde = (i) => {
        const d = h[i];
        if (d < 1e-6 || esMar[i] || muro[i]) return;
        let u = Math.sqrt(G * 0.03 * d / CF); if (u > V_MAX) u = V_MAX;
        const v = d * Math.min(0.9, u * dt);
        const m = s[i] * v / d; s[i] -= m; saleTierra += m;
        h[i] -= v; sale += v;
      };
      for (let x = 0; x < N; x++) { borde(x); borde(NC - N + x); }
      for (let y = 1; y < N - 1; y++) { borde(y * N); borde(y * N + N - 1); }
      // El mar es un nivel fijo: lo que le llega de más, sale; la tierra se posa
      if (mar > 0) for (let i = 0; i < NC; i++) if (esMar[i]) {
        const d = h[i] - (mar > b[i] ? mar - b[i] : 0);
        if (d !== 0) { h[i] -= d; sale += d; }
        if (s[i] > 0) { this.L[i] += s[i]; b[i] += s[i]; s[i] = 0; }
      }
      l.aguaSale += sale; l.tierraSale += saleTierra;
      this.nv = nv;
      this.arrastraVivo(dt, nv);
      this.pasos++;
    }
  }

  /** Los ríos que entran suben y bajan con el clima. */
  factorRio() {
    const [fl, , fn] = this.factores();
    return (fl < 0.2 ? 0.25 : fl > 10 ? 2.6 : fl > 2 ? 1.6 : fn > 2 ? 2.2 : 1) * (this.crecida > 0 ? 3 : 1);
  }

  /** Erosión del agua viva: la que hace una riada en horas. */
  arrastraVivo(dt, nv) {
    const { b, h, qx, qy, s, L, R, P, V, T, D, tablaDura, coraza } = this;
    const fuerza = this.arrastre;
    let bruto = 0;
    const viva = this.viva;
    for (let n = 0; n < nv; n++) {
      const i = viva[n], d = h[i], x = i & (N - 1);
      if (x === 0 || x === N - 1 || i < N || i >= NC - N) continue;
      if (d < 0.02) {
        if (s[i] > 0 && P[i] === 0) { L[i] += s[i]; b[i] += s[i]; s[i] = 0; }
        continue;
      }
      const ux = (qx[i] + qx[i - 1]) * 0.5, uy = (qy[i] + qy[i - N]) * 0.5;
      const dd = d < 0.15 ? 0.15 : d > H_ONDA ? H_ONDA : d;
      const t = CF * (ux * ux + uy * uy) / (dd * dd);
      const si = s[i];
      if (fuerza > 0 && P[i] === 0) {
        const raiz = 0.25 * V[i] + 0.35 * T[i];
        const suelta = L[i] > 0.02;
        const tc = suelta ? 0.3 + raiz + 0.9 * coraza[i] : 0.62 + 1.5 * Math.max(D[i], tablaDura[this.capa(i)]);
        if (t > tc && si < 0.25 * d) {
          let e = (suelta ? 0.05 : 0.012) * (t - tc) * dt * fuerza;
          const m = Math.min(b[i - 1], b[i + 1], b[i - N], b[i + N]);
          const tope = (b[i] - m) * 0.25 + 0.002;
          if (e > tope) e = tope;
          if (suelta && e > L[i]) e = L[i];
          if (e > 0) {
            if (suelta) L[i] -= e; else R[i] -= e;
            b[i] -= e; s[i] += e; bruto += e;
            continue;
          }
        }
      }
      if (si > 0 && t < 0.3) {
        let a = si * Math.min(1, 0.35 * (1 - t / 0.3) * dt / d);
        if (P[i] > 0) a = 0;
        s[i] -= a; L[i] += a; b[i] += a;
      }
    }
    this.libro.bruto += bruto;
  }

  // ---------- Los años ----------

  /** Rellena hoyos hasta su rebosadero y deja un orden de aguas abajo a aguas arriba. */
  rellena() {
    const { b, F, rango, orden, padre, cab, sig, fosa, mar, muro } = this;
    cab.fill(-1); rango.fill(-1);
    let min = 1e9;
    for (let i = 0; i < NC; i++) if (b[i] < min) min = b[i];
    if (mar > min) min = mar;
    const cubo = (z) => { const c = ((z - min) / CUBO) | 0; return c < 0 ? 0 : c >= CUBOS ? CUBOS - 1 : c; };
    const mete = (i, z) => { const c = cubo(z); sig[i] = cab[c]; cab[c] = i; };
    const visto = -2;
    const borde = (i) => { if (muro[i]) return; rango[i] = visto; padre[i] = -1; F[i] = b[i] > mar ? b[i] : mar; mete(i, F[i]); };
    for (let x = 0; x < N; x++) { borde(x); borde(NC - N + x); }
    for (let y = 1; y < N - 1; y++) { borde(y * N); borde(y * N + N - 1); }
    let c = 0, n = 0, fa = 0, fb = 0;
    while (n < NC) {
      let i;
      if (fa < fb) i = fosa[fa++];
      else {
        fa = fb = 0;
        while (cab[c] < 0) c++;
        i = cab[c]; cab[c] = sig[i];
      }
      rango[i] = n; orden[n++] = i;
      const fi = F[i], x = i & (N - 1), y = i >> 8;
      for (let k = 0; k < 8; k++) {
        const xx = x + DX[k], yy = y + DY[k];
        if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
        const j = i + DO[k];
        if (rango[j] !== -1) continue;
        rango[j] = visto; padre[j] = i;
        if (b[j] <= fi) { F[j] = fi + EPS; fosa[fb++] = j; }
        else {
          F[j] = b[j];
          const cj = cubo(b[j]), cc = cj < c ? c : cj;
          sig[j] = cab[cc]; cab[cc] = j;
        }
      }
    }
  }

  quita(i, e) {              // arranca e de la celda, primero lo suelto
    const l = this.L[i];
    if (e <= l) this.L[i] = l - e;
    else { this.L[i] = 0; this.R[i] -= e - l; }
    this.b[i] -= e;
  }

  /** Lo blanda que es una orilla: la tierra suelta cede, las raíces la sujetan, la roca aguanta. */
  orilla(j) {
    const suelta = this.L[j] / 0.6, r = 0.3 * this.tablaK[this.capa(j)] / K.blanda * (1 - 0.95 * this.D[j]);
    const t = suelta > 1 ? 1 : suelta;
    return r + (1 - 0.35 * this.V[j] - 0.45 * this.T[j] - r) * t;
  }

  pon(i, a) { this.L[i] += a; this.b[i] += a; }

  pasoTierra(dt, soloAgua) {
    const { b, F, Q, U, C, Qm, dmin, rango, orden, padre, R, L, P, V, T, D, tablaK, mar, cae, brota, esMar, coraza, freno, herida } = this;
    this.rellena();
    if (dt > 0.01) this.antes.set(b);
    const [fl, fe, fn] = this.factores();
    const agua = fl < 0.2 ? 0.12 : fl > 10 ? 4 : fl > 2 ? 2.2 : fn > 2 ? 1.6 : 1;
    const evap = 0.35 * fe;
    for (let i = 0; i < NC; i++) {
      const u = i * 8;
      U[u] = agua * (1 - 0.3 * V[i] - 0.25 * T[i]);
      U[u + 1] = 0; U[u + 2] = 0; U[u + 3] = 0; U[u + 4] = 0; U[u + 5] = 0; U[u + 6] = 0; U[u + 7] = 1;
      dmin[i] = 1e9; cae[i] = 0;
      esMar[i] = b[i] < mar && F[i] < mar + 0.05 ? 1 : 0;
    }
    const ff = this.factorRio();
    for (const f of this.fuentes) for (const c of f.celdas) {
      const u = c * 8;
      U[u] += f.q * ff / this.lluvia / f.celdas.length;
      U[u + 4] += (f.dx || 0) * U[u]; U[u + 5] += (f.dy || 0) * U[u];
    }
    const l = this.libro;
    const w = this._w || (this._w = new Float64Array(8));
    let bruto = 0, saleTierra = 0, maxCambio = 0;
    for (let n = NC - 1; n >= 0; n--) {
      const i = orden[n], z = b[i], f = F[i], ri = n;
      const x = i & (N - 1), y = i >> 8;
      const enBorde = x === 0 || y === 0 || x === N - 1 || y === N - 1;
      const u = i * 8;
      let q = U[u], vs = U[u + 1];
      const slI = U[u + 3] > 0 ? U[u + 2] / U[u + 3] : 0, mxI = U[u + 4], myI = U[u + 5];
      const mI = q > 2500 ? 1 / (Math.sqrt(mxI * mxI + myI * myI) + 1e-9) : 0;
      const lago = f - z > 0.03;
      if (lago) { q -= evap; if (q < 0) q = 0; }
      Q[i] = q;
      const inv = q > 1 ? vs / q : vs;
      C[i] += 0.2 * (inv / dt - C[i]);
      Qm[i] += 0.15 * (q - Qm[i]);
      // Receptores
      let suma = 0, smax = 0, caida = 0, kmax = -1;
      if (!lago) {
        for (let k = 0; k < 8; k++) {
          w[k] = 0;
          const xx = x + DX[k], yy = y + DY[k];
          if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
          const j = i + DO[k];
          if (rango[j] >= ri) continue;
          const d = f - F[j];
          if (d <= 0) continue;
          const p = d * INV[k];
          let ww = p * p; ww *= ww;
          // Un río con inercia tiende a seguir como venía, y así se estrella contra la orilla de fuera
          if (q > 2500) {
            const c = (mxI * DX[k] + myI * DY[k]) * INV[k] * mI;
            const g = c > -0.6 ? 0.6 + c : 0; ww *= ww * (0.02 + g * g * g) * 1e4;
          }
          w[k] = ww; suma += ww;
          if (p > smax) { smax = p; caida = d; kmax = k; }
        }
      }
      if (lago) {
        // En agua quieta la corriente se abre en abanico hacia lo hondo
        for (let k = 0; k < 8; k++) {
          w[k] = 0;
          const xx = x + DX[k], yy = y + DY[k];
          if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
          const j = i + DO[k];
          if (rango[j] >= ri || F[j] > f + 1e-9) continue;
          const p = (F[j] - b[j]) * INV[k] + (padre[i] === j ? 0.02 : 0);
          if (p > 0) { w[k] = p * p; suma += p * p; }
        }
        if (suma < 1e-12) suma = 0;
      }
      if (suma <= 0) {
        const p = padre[i];
        if (p >= 0) {
          for (let k = 0; k < 8; k++) { w[k] = 0; if (i + DO[k] === p) { w[k] = 1; kmax = k; } }
          suma = 1; smax = 0; caida = 0;
        }
      }
      const fuera = suma <= 0;
      if (fuera) {           // sale del bloque
        if (z > mar && z > this.base) { smax = 0.02; caida = Math.min(0.02, z - this.base); }
      }
      const z0 = z;
      if (lago) {
        // Agua quieta: suelta casi todo hasta llegar a la superficie
        if (vs > 0 && P[i] === 0) {
          // En el mar las corrientes reparten lo fino mar adentro; en un lago se posa antes
          let a = vs * (esMar[i] ? 0.09 : 0.12 + 0.88 / (1 + q / 6000));
          const cabe = f - z + 0.01;
          if (a > cabe) a = cabe;
          this.pon(i, a); vs -= a;
        }
      } else if (P[i] === 0) {
        const rq = Math.sqrt(q);
        // La pendiente se suaviza a lo largo del cauce; si no, el lecho se llena de escalones
        const sm = q > 100 ? 0.35 * smax + 0.65 * slI : smax;
        const cap = K.capacidad * q * empuje(q) * sm * dt;
        if (vs > cap) {
          let a = (vs - cap) * 0.3 * freno[i];
          const tope = (dmin[i] - z) * 0.4;
          if (a > tope) a = tope;
          if (a > 0) { this.pon(i, a); vs -= a; }
        } else if (caida > 0) {
          const raiz = 0.45 * V[i] + 0.55 * T[i];
          const he = herida[i], um = (K.umbral * (1 - 0.8 * he) + K.umbralRaiz * raiz) * dt;
          const co = coraza[i];
          let a = K.suelta * (1 + 16 * he) * (1 - 0.75 * raiz) * (1 - 0.985 * co) * rq * dt;
          if (co > 0) coraza[i] = q > 2500 ? Math.max(0, co - 0.006 * dt) : co;
          let e = caida * a / (1 + a) - um;
          if (e > L[i]) {
            const parte = 1 - L[i] / e;
            const kr = tablaK[this.capa(i)] * (1 - 0.6 * raiz) * (1 - D[i]) + K.dura * 0.5 * D[i];
            a = kr * rq * dt;
            let er = caida * a / (1 + a) - um * 0.5;
            if (er < 0) er = 0;
            e = L[i] + parte * er;
          }
          const libre = (cap - vs) * 0.5;
          if (e > libre) e = libre;
          if (e > 0.8 * caida) e = 0.8 * caida;
          e *= freno[i];
          if (e > 0) { this.quita(i, e); vs += e; bruto += e; }
        }
      }
      // Dirección media de salida, y curva respecto a la inercia que traía el río
      const brotaAqui = lago || fuera || q > Q_ARROYO;
      if (brotaAqui) { cae[i] = U[u + 7]; U[u + 7] = 0; }
      if (!fuera && q < 400) {
        const is = 1 / suma, zi = b[i], mo = U[u + 7];
        for (let k = 0; k < 8; k++) if (w[k] > 0) {
          const j = i + DO[k], p = w[k] * is;
          const c = j * 8, qq = q * p;
          U[c] += qq; U[c + 1] += vs * p; U[c + 2] += qq * smax; U[c + 3] += qq;
          if (mo > 0) U[c + 7] += mo * p;
          if (p > 0.1 && zi < dmin[j]) dmin[j] = zi;
        }
      } else if (!fuera) {
        let kap = 0;
        let ox = 0, oy = 0;
        for (let k = 0; k < 8; k++) if (w[k] > 0) { ox += w[k] * DX[k] * INV[k]; oy += w[k] * DY[k] * INV[k]; }
        const om = Math.sqrt(ox * ox + oy * oy) || 1; ox /= om; oy /= om;
        let ix = mxI, iy = myI;
        const im = Math.sqrt(ix * ix + iy * iy);
        if (im > 0) { ix /= im; iy /= im; } else { ix = ox; iy = oy; }
        if (q > 2500 && !lago && !enBorde && P[i] === 0) {
          // Curva sentida por la corriente: la de aquí más la que arrastra de aguas arriba.
          // Ese retraso es lo que hace crecer y migrar los meandros (Ikeda, Parker y Sawai 1981).
          kap = K.memoria * (U[u + 3] > 0 ? U[u + 6] / U[u + 3] : 0) + (1 - K.memoria) * (ix * oy - iy * ox) * 2.2;
          const rq = Math.sqrt(q), s = Math.min(0.25, smax) + 0.03;
          const semi = Math.min(3, K.ancho * rq), hondo = Math.min(2, 0.0048 * rq);
          for (let lado = -1; lado <= 1; lado += 2) {
            const nx = -oy * lado, ny = ox * lado;
            // Orillas: el río se hace sitio hasta el ancho que pide su caudal
            for (let r = 1; r <= Math.ceil(semi - 0.5); r++) {
              const j = vecina(x + nx * r, y + ny * r);
              if (j < 0 || j === i || P[j] > 0) break;
              const alto = b[j] - b[i];
              if (alto <= 0.03) continue;
              let e = K.lateral * rq * s * this.orilla(j) * dt * 1.7 / (1 + 0.15 * alto);
              if (e > alto * 0.4) e = alto * 0.4;
              e *= freno[j];
              const libre = K.capacidad * q * empuje(q) * (smax + 0.01) * dt - vs;
              if (e > libre) e = libre;
              if (e > 0) { this.quita(j, e); vs += e; bruto += e; }
              break;
            }
            // La corriente de fondo de una curva lleva material de la orilla de fuera a la de dentro
            const fuerza = -kap * lado;
            // Vega: fuera del cauce el agua desborda despacio y deja limo hasta la altura de la orilla
            const ini = Math.max(2, Math.round(semi + 1));
            for (let r = fuerza < -0.02 ? 1 : ini; r <= ini + 5 && vs > 0; r++) {
              const j = vecina(x + nx * r, y + ny * r);
              if (j < 0 || j === i || P[j] > 0) break;
              const falta = b[i] + hondo - b[j];
              if (falta < -0.4) break;
              if (falta <= 0) continue;
              // solo rellena huecos: nunca por encima de lo que hay más afuera, o saldrían diques
              const g = vecina(x + nx * (r + 1.5), y + ny * (r + 1.5));
              const hueco = g >= 0 ? b[g] - b[j] + 0.03 : 0;
              if (hueco <= 0) continue;
              let a = falta * 0.12 * dt; if (a > hueco * 0.4) a = hueco * 0.4; if (a > falta * 0.3) a = falta * 0.3;
              if (a > vs * 0.08) a = vs * 0.08;
              a *= freno[j];
              this.pon(j, a); vs -= a;
            }
            if (fuerza > 0.01) {
              const j = vecina(x + nx * 1.2, y + ny * 1.2), m = vecina(x - nx * 1.2, y - ny * 1.2);
              if (j >= 0 && m >= 0 && j !== i && m !== i && j !== m && P[j] === 0 && P[m] === 0) {
                const alto = b[j] - b[i];
                let e = K.curva * rq * fuerza * s * this.orilla(j) * dt / (1 + 0.2 * (alto > 0 ? alto : 0));
                const t1 = (alto + 0.35) * 0.3, t2 = (b[i] + hondo - b[m]) * 0.3;
                const g = vecina(x - nx * 2.6, y - ny * 2.6), t3 = g >= 0 ? (b[g] - b[m] + 0.12) * 0.4 : 0;
                if (e > t1) e = t1; if (e > t2) e = t2; if (e > t3) e = t3;
                e *= Math.min(freno[j], freno[m]);
                if (e > 0) { this.quita(j, e); this.pon(m, e); bruto += e; }
              }
            }
          }
        }
        // Reparto aguas abajo
        const kSal = kap;
        const sSal = 0.3 * smax + 0.7 * slI;
        const sx = ix * K.inercia + ox * (1 - K.inercia), sy = iy * K.inercia + oy * (1 - K.inercia), is = 1 / suma;
        const zi = b[i];
        for (let k = 0; k < 8; k++) if (w[k] > 0) {
          const j = i + DO[k], p = w[k] * is, qq = q * p;
          const c = j * 8;
          U[c] += qq; U[c + 1] += vs * p; U[c + 2] += qq * sSal; U[c + 3] += qq; U[c + 6] += kSal * qq;
          U[c + 4] += sx * qq; U[c + 5] += sy * qq;
          if (p > 0.1 && zi < dmin[j]) dmin[j] = zi;
        }
      } else {
        saleTierra += vs;
      }
      if (kmax >= 0) padre[i] = i + DO[kmax];
      const c = Math.abs(b[i] - z0);
      if (c > maxCambio) maxCambio = c;
    }
    // De aguas abajo a aguas arriba: dónde sale a la luz lo que cae en cada celda
    if (this.cotaNieve < 500) for (let n = 0; n < NC; n++) {
      const i = orden[n];
      brota[i] = cae[i] > 0 || padre[i] < 0 ? i : brota[padre[i]];
    }
    l.bruto += bruto; l.tierraSale += saleTierra;
    this.salidaTierra = saleTierra / dt;
    this.maxCambio = maxCambio;
    if (soloAgua) return;
    this.laderas(dt);
    if (dt > 0.01) {
      const { antes, ultimo } = this;
      for (let i = 0; i < NC; i++) {
        const d = b[i] - antes[i], u = ultimo[i];
        if (d * u < 0 && (d > 0.02 || d < -0.02) && (u > 0.02 || u < -0.02)) { freno[i] *= 0.6; if (freno[i] < 0.06) freno[i] = 0.06; } else if (freno[i] < 1) freno[i] += (1 - freno[i]) * 0.05 * (dt < 1 ? dt : 1);
        ultimo[i] = d;
        if (herida[i] > 0) herida[i] = herida[i] < 0.02 ? 0 : herida[i] * (1 - 0.08 * dt);
      }
    }
    this.anio += dt;
  }

  /** Laderas: la tierra repta, y lo que pasa de su ángulo se cae. */
  laderas(dt) {
    const { b, Q, R, L, P, V, T, D, F, tablaTan, tablaK, freno, herida } = this;
    const dz = this.dz; dz.fill(0);
    const pierde = this.pierde; pierde.fill(0);
    const rep0 = Math.min(0.1, K.repta * dt);
    const met = K.meteoriza * dt;
    // cuánto puede dar cada celda en este paso
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (P[i] > 0) continue;
      const z = b[i], li = L[i], c = this.capa(i);
      const mojado = F[i] - z > 0.05;
      const tanS = mojado ? 0.22 : 0.62 + 0.25 * T[i] + 0.1 * V[i] - 0.2 * herida[i];
      const tanR = tablaTan[c] * (1 - D[i]) + 5 * D[i];
      // el río extiende su propio lecho: cuanta más agua pasa, más lo alisa
      const rq = Q[i] > 100 ? Math.min(0.09, 0.0004 * Math.sqrt(Q[i]) * dt) : 0;
      const rep = rep0 + rq > 0.12 ? 0.12 : rep0 + rq;
      let tot = 0; const lim = li > 0.05 ? tanS : tanR;
      let g0 = 0, vecinos = 0, mas = -1e9, bajo = 1e9, jb = -1;
      const ex = this._ex || (this._ex = new Float64Array(8));
      for (let k = 0; k < 8; k++) {
        ex[k] = 0;
        const xx = x + DX[k], yy = y + DY[k];
        if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
        const j = i + DO[k];
        if (P[j] > 0) continue;
        const zj = b[j], d = z - zj;
        vecinos++; if (zj > mas) mas = zj; if (zj < bajo) { bajo = zj; jb = j; }
        if (d <= 0) continue;
        const p = d * INV[k];
        let m = 0;
        if (li > 0) m += rep * p * INV[k];
        if (p > lim) m += (p - lim) / INV[k] * 0.22;
        if (m > 0) { ex[k] = m; tot += m; if (m > g0) g0 = m; }
      }
      if (tot > 0) {
        // lo suelto se mueve deprisa; la roca se cae a trozos
        let puede = li;
        if (li <= 0.05 || tot > li) puede = li + (tot - li > 0 ? Math.min(tot - li, (0.01 + 0.09 * tablaK[c] / K.blanda) * (1 - 0.9 * D[i]) * dt * 0.6) : 0);
        let da = tot < puede ? tot : puede;
        const tope = g0 * 1.6; if (da > tope) da = tope;
        da *= freno[i];
        if (da > 0) {
          const esc = da / tot;
          for (let k = 0; k < 8; k++) if (ex[k] > 0) dz[i + DO[k]] += ex[k] * esc;
          pierde[i] = da;
        }
      }
      // una aguja de una sola celda no se tiene en pie
      if (z - mas > 0.25 && vecinos === 8) {
        const a = Math.min((z - mas - 0.2) * 0.5, 0.25 * dt);
        pierde[i] += a; dz[jb] += a;
      }
      // la roca se deshace despacio bajo poca tierra
      if (L[i] < 0.8) {
        const m = met * (1 - L[i] / 0.8) * (0.15 + tablaK[c] / K.blanda) * (1 - D[i]);
        R[i] -= m; L[i] += m;
      }
    }
    for (let i = 0; i < NC; i++) {
      if (pierde[i] > 0) this.quita(i, pierde[i]);
      if (dz[i] !== 0) { L[i] += dz[i]; b[i] += dz[i]; }
    }
  }

  /**
   * Entre fotograma y fotograma pasan meses: los hoyos que el río alimenta ya se han llenado.
   * Se les acerca al rebosadero y el agua añadida se apunta aparte en el libro.
   */
  aguaDeLosAnios(parte) {
    const { b, h, F, Q, esMar, padre } = this, ll = this.lluvia, vacia = !(this.crecida > 0);
    let mete = 0;
    // Nivel de régimen (Chézy) de cada cauce; las celdas de al lado comparten su lámina
    const niv = this.dz; niv.fill(-1e9);
    for (let i = 0; i < NC; i++) {
      if (Q[i] < 400 || esMar[i]) continue;
      const p = padre[i]; let s = p >= 0 ? F[i] - F[p] : 0.01; if (s < 0.004) s = 0.004;
      const q = Q[i] * ll, hn = Math.min(1.9, Math.cbrt(q * q * CF / (9 * s)));
      niv[i] = b[i] + hn;
      if (h[i] < hn * 0.6) { const a = (hn * 0.6 - h[i]) * parte; h[i] += a; mete += a; }
    }
    for (let i = 0; i < NC; i++) {
      const hi = h[i], cabe = F[i] - b[i];
      if (esMar[i]) continue;
      if (cabe > 0.3 && hi < cabe && Q[i] > 1) { const a = (cabe - hi) * parte; h[i] += a; mete += a; continue; }
      // En un año da tiempo de sobra a escurrir lo que excede de ese nivel
      if (vacia && hi > 0.15) {
        const x = i & (N - 1), y = i >> 8; let n = F[i];
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (x + dx >= 0 && x + dx < N && y + dy >= 0 && y + dy < N) { const m = niv[i + dy * N + dx]; if (m > n) n = m; }
        let reg = n - b[i] + 0.15; if (reg < 0) reg = 0;
        if (hi > reg) { const a = (reg - hi) * parte * 1.5; h[i] += a; mete += a; }
      }
    }
    this.libro.aguaAnios += mete;
  }
}
