// El truco, sin dibujo: la mesa puesta, la mano que tira y cómo queda todo. Lo usan el juego y las pruebas.
import { Mundo, MESA, derecho } from './solidos.js';
import { Mantel, extendido, coge, RASO, MEDIDA } from './mantel.js';
import { RONDAS, cosa, altura } from './cosas.js';
import { trozos, suerte } from './rotura.js';
const { hypot, min, max, abs, acos, PI } = Math;

export const RAPIDO = 2.4;   // desde aquí el tirón va lanzado: la mano ya no se para sola
export const LLEGA = 1.35;
const LEJOS = 1.75;          // lo que recorre la mano hasta tener el mantel fuera

export class Truco {
  constructor(ronda, puntos = 2500) { this.ronda = ronda; this.R = RONDAS[ronda]; this.t = extendido(puntos); this.W = new Mundo(); this.t.mundo = this.W; this.W.mantel = this.t; this.cosas = []; this.mano = null; this.tiron = null; this.edad = 0; this.F = { n: 1, g: [0, -9.8, 0], mat: RASO, plano: null, dedos: [], choque: true, fuerza: 1, vmax: 30 }; }
  pon(i, sube = .0025) { const o = this.R.cosas[i], c = cosa(o.q), y = MESA.y + altura(this.R.cosas, i) + c.f.cy + sube, b = this.W.pon(c.f, [o.x, y, o.z], { yaw: o.yaw || 0, mu: c.mu ?? .4, muTela: c.muTela ?? .3, bota: c.bota, dato: c }); b.sitio = [o.x, y, o.z]; b.orden = i; this.cosas.push(b); return b; }
  ponTodo() { this.R.cosas.forEach((_, i) => this.pon(i)); }

  // El mantel nuevo llega doblado en acordeón por detrás; dos manos llevan el borde de delante por encima de la mesa y lo dejan caer.
  // Los dobleces guardan el largo de los hilos, así que se despliega sin estirarse. LLEGA: lo que tarda, en segundos
  echa() {
    const { t } = this, { ancho, alto, atras } = MEDIDA, zb = -MESA.z - atras, f = .11, ini = { y: MESA.y + .5, z: zb };
    for (let k = 0, p = 0; k < t.N; k++, p += 3) { const u = t.uv[k * 2] - ancho / 2, v = t.uv[k * 2 + 1], q = v / f, r = q % 2, w = r < 1 ? r : 2 - r; t.x[p] = u; t.x[p + 1] = ini.y - .010 * q; t.x[p + 2] = zb + w * f * .97; }
    t.ant.set(t.x); t.v.fill(0); const fila = j => { const ids = [], off = []; for (let i = 0; i < t.cols; i++) { const k = j * t.cols + i; ids.push(k); off.push(t.x[k * 3], 0, 0); } return ids.length && { ids, off, meta: [0, 0, 0], pos: [0, 0, 0] }; };
    t.agarres.set('cola', fila(0)); t.agarres.set('morro', fila(t.rows - 1)); t.anclas(); this.llega = 0; const m = t.x.slice((t.N - 1) * 3, t.N * 3); this.sale = [m[1], m[2]]; this.guia();
  }
  guia() { // por dónde van las dos manos que lo echan
    const T = this.llega, t = this.t, c = t.agarres.get('cola'), m = t.agarres.get('morro'), s = (a, b) => { const q = min(1, max(0, (T - a) / (b - a))); return q * q * (3 - 2 * q); }, zb = -MESA.z - MEDIDA.atras, zf = zb + MEDIDA.alto, p = (G, y, z) => { if (G) { G.pos = [0, y, z]; G.meta = [0, y, z]; } };
    const a = s(0, .5), b = s(.38, .72); p(m, this.sale[0] + .1 * Math.sin(PI * a) - .12 * a - (.12 + MEDIDA.alto - 2 * MESA.z - MEDIDA.atras + .06) * b, this.sale[1] + (zf - .12 - this.sale[1]) * a - .14 * b); p(c, MESA.y + .5 - .494 * s(.12, .62), zb);
    if (T > .74 && m) t.suelta('morro'); if (T > .8 && c) t.suelta('cola'); if (T > LLEGA) this.llega = null;
  }

  // La mano: sigue al dedo; si el tirón va rápido, sigue hasta el final con la fuerza que llevaba
  agarra(k) { const g = coge(this.t, k); this.mano = { ...g, G: this.t.agarres.get('mano'), v: [0, 0, 0], ido: 0, lanzada: false, pico: 0 }; this.W.vela = true; this.W.despierta(); return this.mano; }
  lleva(d, dt) { // d: cuánto ha ido el dedo desde que cogió, en metros
    const m = this.mano; if (!m || m.lanzada) return; const q = m.p.map((a, i) => a + d[i]); q[1] = max(.05, q[1]); m.va = q; }
  suelta() { const m = this.mano; if (!m) return; if (!m.lanzada) { this.t.suelta('mano'); this.mano = null; } }
  lanza(v) { const m = this.mano; if (!m) return; m.lanzada = true; m.v = [...v]; this.tiron = { v: hypot(...v), sube: v[1], a: Math.atan2(v[1], hypot(v[0], v[2])) * 180 / PI, lado: m.lado, dir: [...v], cuando: this.edad }; }
  mueve(h) {
    if (this.llega != null) { this.llega += h; this.guia(); }
    const m = this.mano; if (!m) return; const M = m.G.meta; if (m.lanzada) { const f = m.ido > LEJOS * .7 ? .4 : 1; for (let i = 0; i < 3; i++) M[i] += m.v[i] * h * f; M[1] = max(.05, M[1]); m.ido += hypot(...m.v) * h; m.G.pos[0] = M[0]; m.G.pos[1] = M[1]; m.G.pos[2] = M[2]; if (m.ido > LEJOS) { this.t.suelta('mano'); this.mano = null; } }
    else if (m.va) for (let i = 0; i < 3; i++) M[i] = m.va[i];
  }
  avanza(n) { for (let i = 0; i < n; i += 5) { const k = min(5, n - i); for (let j = 0; j < k; j++) { this.mueve(1 / 600); this.F.n = 1; this.uno(); } } this.t.normales(); this.t.estado(this.F); this.edad += n / 600; }
  uno() { const { t, F } = this; if (t.sucio) t.rehaz(); if ((this.turno = (this.turno || 0) + 1) % 10 == 1) { t.vecinos(); t.normales(); } t.we.set(t.w.subarray(0, t.n)); for (const G of t.agarres.values()) for (const k of G.ids) t.we[k] = 0; t.pasito(F, this.turno); this.rompe(); if (this.W.vela && !this.mano && this.mantelFuera()) this.W.vela = false; }

  // ---------- desastres ----------
  // avisa(qué, cuerpo, más) lo oyen el dibujo y el sonido
  rompe() {
    const W = this.W; for (const b of this.cosas) { if (b.roto) continue; const d = b.dato, g = b.choque || 0; b.choque = 0;
      if (d.rompe && g > d.rompe) this.parte(b);
      else if (d.aplasta && g > d.aplasta && b.p[1] < .3) { b.roto = 'plasta'; W.quita(b); this.avisa('plasta', b); }
      else if (b.id_gato ??= d.id == 'gato') { if (b.p[1] < MESA.y || derecho(b) < .8 || Math.abs(b.p[2]) > MESA.z + .02 || Math.abs(b.p[0]) > MESA.x) { b.roto = 'huido'; W.quita(b); this.avisa('huye', b); } }
    }
  }
  parte(b) {
    b.roto = 'rota'; const W = this.W, az = suerte(b.orden * 31 + this.ronda * 7 + 5), M = b.M, L = trozos(b.dato, b.orden + 1 + this.ronda * 20); W.quita(b);
    for (const t of L) { const [x, y, z] = t.o, r = [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z], c = W.pon(t.f, b.p.map((p, i) => p + r[i]), { trozo: true, mu: .45, bota: .28 }); c.q = [...b.q]; W.gira(c); t.cuerpo = c;
      const l = hypot(...r) + .01, w = b.w, k = .35 + .7 * az(); c.v = [b.v[0] + w[1] * r[2] - w[2] * r[1] + r[0] / l * k, b.v[1] * .3 + .25 + .7 * az(), b.v[2] + w[2] * 0 + w[0] * r[1] - w[1] * r[0] + r[2] / l * k]; c.w = [0, 0, 0].map(() => (az() - .5) * 24); }
    this.avisa('rompe', b, L);
  }
  avisa() { }

  // cómo queda cada cosa: 'bien', 'tumbada', 'suelo'
  estado(b) { if (b.roto) return b.roto; if (b.p[1] < MESA.y - .02) return 'suelo'; const a = acos(min(1, max(-1, derecho(b)))) * 180 / PI; if (b.dato.cubierto) return 'bien'; if (a > 25) return 'tumbada'; return b.dato.mancha ? 'tumbada' : 'bien'; }
  quieto() { return this.cosas.every(b => b.quieto || b.sueno > 40 || b.p[1] < .3 || hypot(...b.v) + .05 * hypot(...b.w) < .025); }
  mantelFuera() { return this.t.encima < 12; }
  cuenta() { return this.cosas.filter(b => this.estado(b) == 'bien').length; }
}
export { MESA, derecho, MEDIDA, H };
const H = 1 / 600;
