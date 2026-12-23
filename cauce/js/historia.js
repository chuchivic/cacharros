// La memoria del valle: fotos completas del estado cada cierto tiempo.
// Cuando se llena el álbum se tira una de cada dos y se dobla el intervalo,
// así que siempre cubre la historia entera, desde el año 0.
import { NC } from './nucleo.js';

const u8 = (a) => { const o = new Uint8Array(NC); for (let i = 0; i < NC; i++) o[i] = Math.min(255, Math.max(0, a[i] * 255 + 0.5)); return o; };
const f32 = (a) => Float32Array.from(a);
const claro = (o) => o && JSON.parse(JSON.stringify(o));

export class Historia {
  constructor(tope = 110) { this.tope = tope; this.fotos = []; this.cada = 4; this.sucesos = []; }

  toca(v) { const u = this.fotos.at(-1); return !u || v.anio - u.anio >= this.cada; }

  guarda(v) {
    const p = this.fotos.at(-1);
    const igual = (n, a) => (p && a.every((x, i) => p[n][i] === x) ? p[n] : f32(a));
    this.fotos.push({
      anio: v.anio, R: f32(v.R), L: f32(v.L), h: f32(v.h), s: f32(v.s), nieve: v.cotaNieve < 500 ? f32(v.nieve) : null,
      V: u8(v.V), T: u8(v.T), C: u8(v.C.map((x) => x * 260)), campo: v.campo.slice(),
      O: igual('O', v.O), D: igual('D', v.D), P: igual('P', v.P), coraza: igual('coraza', v.coraza), fama: igual('fama', v.fama),
      vivo: claro({ pueblo: v.pueblo, ruinas: v.ruinas, numPueblos: v.numPueblos, lagos: v.lagos, obs: v.obs, presas: v.presas, fuentes: v.fuentes, numPresas: v.numPresas, proxCrecida: v.proxCrecida, derrumbes: v.derrumbes }),
    });
    if (this.fotos.length > this.tope) {
      this.fotos = this.fotos.filter((_, i, a) => i % 2 === 0 || i === a.length - 1);
      this.cada *= 2;
    }
  }

  /** Deja el valle como estaba en la foto k y olvida lo que vino después. */
  vuelve(v, k) {
    const f = this.fotos[k];
    for (const n of ['R', 'L', 'h', 's', 'O', 'D', 'P', 'coraza', 'fama', 'campo']) v[n].set(f[n]);
    if (f.nieve) v.nieve.set(f.nieve);
    for (let i = 0; i < NC; i++) { v.V[i] = f.V[i] / 255; v.T[i] = f.T[i] / 255; v.C[i] = f.C[i] / 255 / 260; }
    v.qx.fill(0); v.qy.fill(0);
    Object.assign(v, claro(f.vivo));
    v.anio = f.anio; v.crecida = 0; v.sucesos.length = 0; v.ultObs = f.anio; v.ultPueblo = f.anio; v.ultDerrumbe = f.anio;
    v.abreLibro();
    for (let i = 0; i < NC; i++) v.Z0[i] = v.b[i];
    const guarda = v.anio; v.pasoTierra(1e-4, true); v.anio = guarda; v.herida.fill(0);
    v.R.set(f.R); v.L.set(f.L); v.refrescaSuelo();   // ese paso solo era para recalcular caudales
    v.abreLibro();
    this.fotos.length = k + 1;
    this.sucesos = this.sucesos.filter((s) => s.anio <= f.anio);
  }

  /** Entre qué dos fotos cae un año, y cuánto. */
  busca(anio) {
    const a = this.fotos; let i = 0, j = a.length - 1;
    if (j <= 0 || anio <= a[0].anio) return [0, 0, 0];
    if (anio >= a[j].anio) return [j, j, 0];
    while (j - i > 1) { const m = (i + j) >> 1; if (a[m].anio <= anio) i = m; else j = m; }
    return [i, j, (anio - a[i].anio) / (a[j].anio - a[i].anio)];
  }
}
