// Las medidas de la mano llegan tarde respecto a la imagen. En vez de adivinar dónde está ahora, se enseña el vídeo con ese mismo retraso
// (el del análisis más un fotograma) y se interpola entre dos medidas reales: agua, volumen e imagen van siempre juntos.
import { clamp } from './util.js';
export class Cinta {
  constructor() { this.lat = 60; this.inter = 40; this.vacia(); }
  vacia() { this.T = []; this.nac = [0, 0]; this.fin = [0, 0]; }
  latencia(ms) { this.lat += (Math.min(ms, 1200) - this.lat) * .1; }
  pon(ts, manos) { const u = this.T.at(-1); if (u) this.inter += (Math.min(ts - u.ts, 1200) - this.inter) * .1; for (const m of manos) if (m.nueva) this.nac[m.id] = ts; this.T.push({ ts, manos }); while (this.T.length > 24) this.T.shift(); }
  get retardo() { return clamp(this.lat + this.inter * 1.15, 30, 1500); }
  lee(ahora) {
    this.ret = this.ret ? this.ret + (this.retardo - this.ret) * .04 : this.retardo; const t = ahora - this.ret, T = this.T, pausa = Math.max(220, this.inter * 1.6); let b = T.findIndex(x => x.ts > t); if (b < 0) b = T.length; const A = T[b - 1], B = T[b], Z = T[b - 2]; if (!A && !B) return { ts: t, manos: [] };
    const sal = []; for (let id = 0; id < 2; id++) {
      const a = A?.manos.find(m => m.id === id), c = B?.manos.find(m => m.id === id), z = Z?.manos.find(m => m.id === id); let J = null, m = a;
      if (a && c && !c.nueva && B.ts - A.ts < pausa * 1.4) { const h = B.ts - A.ts, u = clamp((t - A.ts) / h), u2 = u * u, u3 = u2 * u, h1 = u3 - 2 * u2 + u, h2 = u3 - u2, w = 3 * u2 - 2 * u3, hz = z && !a.nueva ? h / (B.ts - Z.ts) : 0; J = a.J.map((p, i) => p.map((v, k) => { const d1 = c.J[i][k] - v, d0 = hz ? (c.J[i][k] - z.J[i][k]) * hz : d1; return v * (1 - w) + c.J[i][k] * w + h1 * d0 + h2 * d1; })); m = c; }      // cúbica: sin tirones de velocidad entre medidas
      else if (a && t - A.ts < pausa) J = a.J;
      if (J) { this.fin[id] = t; this.ult = this.ult || []; this.ult[id] = { J, chir: m.chir }; } else if (this.ult?.[id] && t - this.fin[id] < 200) { J = this.ult[id].J; m = this.ult[id]; } else continue;      // un parpadeo del seguimiento no tira el agua
      const vida = Math.min(clamp((t - this.nac[id]) / 220, .05, 1), 1 - .9 * clamp((t - this.fin[id]) / 200)); sal.push({ id, J, chir: m.chir, vida, nueva: t - this.nac[id] < 20 });
    }
    return { ts: t, manos: sal };
  }
}
