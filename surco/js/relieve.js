// La tabla de relieve que lee la tarjeta gráfica: un tramo de surco alrededor de la aguja, una muestra cada medio metro, en redondo.
// Sin three ni DOM, para que las pruebas midan exactamente los números que se dibujan.
export const MUESTRAS = 2048, POR_METRO = 2, TRAMO = MUESTRAS / POR_METRO, DETRAS = 100; // 1.024 m: 100 por detrás y el resto por delante
export const ONDA = { n: 4096, porMetro: 16, detras: 40 }; // la onda fina: 256 m
const CAMPOS = ['fondo', 'izq', 'der', 'alto', 'med', 'gol', 'marca', 'T'], mod = (a, n) => ((a % n) + n) % n;

export class Relieve {
  constructor() { this.datos = new Float32Array(MUESTRAS * 4 * 2); this.onda = new Uint8Array(ONDA.n * 2).fill(128); this.vacia(); this.r = {}; }
  vacia() { this.hasta = -Infinity; this.hastaO = -Infinity; this.de = null; }
  /** Pone al día el tramo alrededor del metro s. Devuelve si ha cambiado algo. */
  rellena(surco, s) {
    if (this.de !== surco) { this.vacia(); this.de = surco; }
    const k0 = Math.floor((s - DETRAS) * POR_METRO), k1 = k0 + MUESTRAS - 1; let cambia = false;
    if (k1 < this.hasta) this.vacia(), this.de = surco; // se ha vuelto atrás
    for (let k = Math.max(k0, this.hasta + 1); k <= k1; k++) { const r = surco.relieve(k / POR_METRO, this.r), i = mod(k, MUESTRAS) * 4; for (let c = 0; c < 4; c++) { this.datos[i + c] = r[CAMPOS[c]]; this.datos[i + MUESTRAS * 4 + c] = r[CAMPOS[c + 4]]; } cambia = true; }
    this.hasta = k1;
    const j0 = Math.floor((s - ONDA.detras) * ONDA.porMetro), j1 = j0 + ONDA.n - 1;
    for (let j = Math.max(j0, this.hastaO + 1); j <= j1; j++) { const T = surco.instante(j / ONDA.porMetro), i = mod(j, ONDA.n) * 2; this.onda[i] = 128 + 127 * surco.onda(T, -1); this.onda[i + 1] = 128 + 127 * surco.onda(T, 1); }
    this.hastaO = j1; return cambia;
  }
  /** Lo mismo que hace el sombreador: dos muestras y su mezcla. */
  lee(s, campo) { const c = CAMPOS.indexOf(campo), f = c > 3 ? MUESTRAS * 4 : 0, k = s * POR_METRO, i = Math.floor(k), a = this.datos[mod(i, MUESTRAS) * 4 + f + c % 4], b = this.datos[mod(i + 1, MUESTRAS) * 4 + f + c % 4]; return a + (b - a) * (k - i); }
}
