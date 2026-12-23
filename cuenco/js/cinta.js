// Las medidas de la mano llegan tarde respecto a la imagen. En vez de adivinar dónde está ahora, se enseña el vídeo con casi ese mismo retraso
// y se interpola entre dos medidas reales (o se prolonga un poquito la última): agua, volumen e imagen van siempre juntos.
import { clamp } from './util.js';
export class Cinta {
  constructor() { this.lat = 60; this.inter = 40; this.vacia(); }
  vacia() { this.T = []; }
  latencia(ms) { this.lat += (Math.min(ms, 1200) - this.lat) * .1; }
  pon(ts, manos) {
    const u = this.T.at(-1); if (u) this.inter += (Math.min(ts - u.ts, 1200) - this.inter) * .1;
    for (const m of manos) m.nac = m.nueva ? ts : u?.manos.find(q => q.id === m.id)?.nac ?? this.T.findLast(x => x.manos.some(q => q.id === m.id))?.manos.find(q => q.id === m.id).nac ?? ts;
    this.T.push({ ts, manos }); while (this.T.length > 24) this.T.shift();
  }
  get retardo() { return clamp(this.lat + this.inter * .8, 30, 1500); }
  // instante que toca enseñar ahora
  toca(ahora) { this.ret = this.ret ? this.ret + (this.retardo - this.ret) * .04 : this.retardo; return ahora - this.ret; }
  // manos en el instante t. No guarda nada: se puede preguntar por varios instantes
  en(t) {
    const T = this.T, pausa = Math.max(220, this.inter * 1.6), sal = []; let b = T.findIndex(x => x.ts > t); if (b < 0) b = T.length;
    for (let id = 0; id < 2; id++) {
      const de = x => x?.manos.find(m => m.id === id); let ia = b - 1; while (ia >= 0 && !de(T[ia])) ia--; if (ia < 0) continue;
      const A = T[ia], a = de(A), B = T[b], Z = T[ia - 1], c = de(B), z = a.nueva ? null : de(Z); let J, sep = a.sep, visto = A.ts;
      const mezcla = (u, f) => c.sep && a.sep ? { j: a.sep.j + (c.sep.j - a.sep.j) * u, H: a.sep.H.map((v, i) => v + (c.sep.H[i] - v) * u) } : a.sep;
      if (c && !c.nueva && B.ts - A.ts < pausa * 1.4) {      // cúbica: sin tirones de velocidad entre medidas
        const h = B.ts - A.ts, u = clamp((t - A.ts) / h), u2 = u * u, u3 = u2 * u, h1 = u3 - 2 * u2 + u, h2 = u3 - u2, w = 3 * u2 - 2 * u3, hz = z ? h / (B.ts - Z.ts) : 0; visto = t; sep = mezcla(w);
        J = a.J.map((p, i) => p.map((v, k) => { const d1 = c.J[i][k] - v, d0 = hz ? (c.J[i][k] - z.J[i][k]) * hz : d1; return v * (1 - w) + c.J[i][k] * w + h1 * d0 + h2 * d1; }));
      } else {      // la siguiente aún no ha llegado: se sigue un instante con la misma velocidad, frenando
        const m = this.inter * .35, s = Math.max(0, t - A.ts), e = z && A.ts - Z.ts < pausa ? m * (1 - Math.exp(-s / m)) / (A.ts - Z.ts) : 0; J = e ? a.J.map((p, i) => p.map((v, k) => v + (v - z.J[i][k]) * e)) : a.J;
      }
      const falta = t - visto - pausa; if (falta > 200) continue;      // un parpadeo del seguimiento no tira el agua
      sal.push({ id, J, chir: a.chir, sep, vida: Math.min(clamp((t - a.nac) / 220, .05, 1), 1 - .9 * clamp(falta / 200)), nueva: t - a.nac < 20 });
    }
    return sal;
  }
}
