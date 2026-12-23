// Del modelo de MediaPipe a una mano en centímetros, con la profundidad estimada por su tamaño y suavizada. Viene de Brasa.
import { UnEuro, clamp, mix, suave, mas, menos, por, dot, largo, unit } from './util.js';
import { normalPalma, juntos } from './mano.js';
import { plano } from './plano.js';
import { ahueca } from './ayuda.js';

// Proporciones medias de la palma y las falanges (cm). El modelo aplana la profundidad; con esto se recupera la inclinación
const PALMA = [[0, 5, 9.5], [0, 9, 9.2], [0, 13, 8.75], [0, 17, 8.2], [5, 17, 6.4]];
const FALANGE = [[1, 2, 4.3], [2, 3, 3.4], [3, 4, 2.8], [5, 6, 4.3], [6, 7, 2.6], [7, 8, 2.2], [9, 10, 4.7], [10, 11, 2.9], [11, 12, 2.3], [13, 14, 4.3], [14, 15, 2.8], [15, 16, 2.2], [17, 18, 3.4], [18, 19, 2.1], [19, 20, 1.9]];
function ajusta(A, B, Z, D) {      // Gauss-Newton sobre (log D, ganancia de profundidad)
  let d = Math.log(D), g = 1.3; const res = (d, g) => { const q = Math.exp(d), P = i => { const e = q - g * Z[i]; return [A[i] * e, B[i] * e, -e]; }, r = PALMA.map(([i, j, l]) => largo(menos(P(i), P(j))) / l - 1); r.push((g - 1.3) * .045); return r; };
  for (let k = 0; k < 7; k++) { const r = res(d, g), rd = res(d + 1e-3, g), rg = res(d, g + 1e-3); let a = 1e-5, b = 0, c = 1e-5, u = 0, v = 0; r.forEach((x, i) => { const p = (rd[i] - x) * 1e3, q = (rg[i] - x) * 1e3; a += p * p; b += p * q; c += q * q; u -= p * x; v -= q * x; }); const den = a * c - b * b; if (!(Math.abs(den) > 1e-12)) break; d += clamp((u * c - v * b) / den, -.4, .4); g = clamp(g + clamp((a * v - b * u) / den, -.6, .6), .7, 3.2); }
  return [Math.exp(d), g];
}
function huesos(J) {      // un dedo no puede estirarse más que sus falanges: el punto se corre por su rayo de visión
  for (const [a, b, l] of FALANGE) { const P = J[a], R = J[b], L = l * 1.06; if (largo(menos(P, R)) <= L) continue; const q = -R[2], x = R[0] / q, y = R[1] / q, A = x * x + y * y + 1, B = x * P[0] + y * P[1] - P[2], C = dot(P, P) - L * L, k = Math.sqrt(Math.max(0, B * B - A * C)) / A, m = B / A, t = q > m ? m + k : m - k; J[b] = [x * t, y * t, -t]; }
}

export class Rastreador {
  constructor() { this.ocupado = false; this.listo = false; this.cada = 40; this.quiere = 2; this.est = { ms: 0, modo: '—' }; this.f = [0, 1].map(() => ({ p: new UnEuro(42, 1.6, .035, 1.6), z: new UnEuro(21, 1, .05), d: new UnEuro(1, .7, .045), t: -1e9, voto: 0, on: false })); this.alver = null; }
  async muestra() { const i = new Image(); i.src = new URL('./mano.jpg', import.meta.url).href; await i.decode(); return createImageBitmap(i); }
  llega(m, progreso, ok, ko) {
    if (m.type === 'progress') progreso(m.p); else if (m.type === 'ready') { this.listo = true; this.cuantas(this.quiere); Object.assign(this.est, { modo: m.delegate, ms: m.ms, donde: this.w ? 'hilo' : 'página' }); ok(m); }
    else if (m.type === 'error') ko(new Error(m.error)); else if (m.type === 'result') { this.ocupado = false; this.est.ms += (m.ms - this.est.ms) * .1; this.alver?.(m); }
  }
  async carga(progreso) {
    const url = new URL('./rastreador.worker.js', import.meta.url).href;
    try { const s = await this.muestra(); await new Promise((ok, ko) => { this.w = new Worker(url); this.w.onerror = e => ko(new Error(e.message || 'no arranca el hilo de seguimiento')); this.w.onmessage = e => this.llega(e.data, progreso, ok, ko); this.n = this.quiere; this.w.postMessage({ type: 'init', sample: s, n: this.n }, [s]); }); }
    catch (e) { console.warn('Seguimiento en la página:', e.message); this.w?.terminate(); this.w = null;
      await new Promise((ok, ko) => { const t = document.createElement('script'); t.src = url; t.onload = ok; t.onerror = () => ko(new Error('No se pudo cargar el seguimiento')); document.head.append(t); });
      const sample = await this.muestra(); await new Promise((ok, ko) => self.cuencoRastreo.init({ sample, n: this.n = this.quiere }, m => this.llega(m, progreso, ok, ko)).catch(ko)); }
  }
  // Buscar una segunda mano que no está cuesta tanto como seguir la primera: con la trasera, una basta
  cuantas(n) { this.quiere = n; if (!this.listo || this.n === n) return; this.n = n; if (this.w) this.w.postMessage({ type: 'manos', n }); else self.cuencoRastreo.manos(n); }
  envia(bmp, ts, id) { this.ocupado = true; const m = { type: 'frame', bmp, ts, id }; if (this.w) this.w.postMessage(m, [bmp]); else setTimeout(() => self.cuencoRastreo.run(m, r => this.llega(r)), 0); }
  // cam: {aspecto, f: focal en alturas de vídeo, espejo, arriba}. Devuelve [{id, J, chir, fiable}]
  manos(res, ts, cam) {
    this.paso = ts - (this.ult ?? ts); this.ult = ts; this.cada += (Math.min(this.paso, 1500) - this.cada) * .3; this.pausa = Math.max(350, this.cada * 2.5);      // en un aparato lento, las medidas llegan más separadas
    const L = res.hands.map(h => this.resuelve(h, cam)).filter(Boolean), pares = [], de = new Map(), usada = new Set();
    this.f.forEach((F, i) => { if (ts - F.t > this.pausa) F.on = false; if (F.on) L.forEach((d, j) => pares.push([Math.hypot(d.u - F.u, d.v - F.v), i, j])); }); pares.sort((a, b) => a[0] - b[0]);
    for (const [q, i, j] of pares) { if (de.has(i) || usada.has(j) || q > .5) continue; de.set(i, j); usada.add(j); }
    L.forEach((d, j) => { if (usada.has(j)) return; const i = this.f.findIndex((F, i) => !F.on && !de.has(i)); if (i >= 0) { de.set(i, j); usada.add(j); } });
    return [...de].map(([i, j]) => this.pasa(i, L[j], ts, cam.arriba));
  }
  resuelve(h, cam) {
    const A = [], B = [], X = [], Y = [], Z = [], s = cam.espejo ? -1 : 1;
    for (let i = 0; i < 21; i++) { A.push(s * (h.l[i][0] - .5) * cam.aspecto / cam.f); B.push(-(h.l[i][1] - .5) / cam.f); X.push(s * h.w[i][0] * 100); Y.push(-h.w[i][1] * 100); Z.push(-h.w[i][2] * 100); }
    let l = 0; for (const [i, j] of [[0, 5], [0, 9], [0, 17], [5, 17]]) l += Math.hypot(X[i] - X[j], Y[i] - Y[j], Z[i] - Z[j]) / 4; if (!(l > 1)) return null; const K = 8.4 / l; for (let i = 0; i < 21; i++) { X[i] *= K; Y[i] *= K; Z[i] *= K; }
    let n = 0, sa = 0, sb = 0, sq = 0, p = 0, q = 0, r = 0; for (let i = 0; i < 21; i++) { const w = [0, 1, 5, 9, 13, 17].includes(i) ? 1 : .25, a = A[i], b = B[i], e = -a * Z[i] - X[i], g = -b * Z[i] - Y[i]; n += w; sa += w * a; sb += w * b; sq += w * (a * a + b * b); p += w * e; q += w * g; r -= w * (a * e + b * g); }
    const den = sq - (sa * sa + sb * sb) / n; if (den < 1e-9) return null; const D = (r + (sa * p + sb * q) / n) / den; if (!(D > 5 && D < 250)) return null; const [D2, g] = ajusta(A, B, Z, D); if (!(D2 > 5 && D2 < 250)) return null;
    let u = 0, v = 0; for (const i of [0, 5, 9, 13, 17]) { u += A[i] / 5; v += B[i] / 5; } return { A, B, Z, D: D2, g, u, v, der: h.left === cam.espejo, nota: h.score };
  }
  // Reconstruye la profundidad de cada punto sobre el plano de la palma más probable (ver plano.js); del modelo solo se toma cuánto sobresale cada dedo de ella
  profundidad(F, d, up, chir) {
    const M = d.A.map((a, i) => { const q = d.D - d.Z[i] * d.g; return [a * q, d.B[i] * q, -q]; }), nm = por(normalPalma(M, 1).n, chir), r = plano(d.A, d.B, nm, up, F.n); if (!r) return d.A.map((_, i) => -d.Z[i] * d.g);
    F.n = F.n ? unit(mas(por(F.n, .4), r.n, .6)) : r.n; const n = F.n, Q = d.A.map((a, i) => [a, d.B[i], -1]), c = [0, 5, 9, 13, 17].reduce((s, i) => mas(s, Q[i], .2), [0, 0, 0]), cM = [0, 5, 9, 13, 17].reduce((s, i) => mas(s, M[i], .2), [0, 0, 0]), D = r.D, k = dot(n, c) * D; d.D = D; d.mal = r.e;
    return Q.map((q, i) => { const base = [0, 5, 9, 13, 17].includes(i), w = base ? 0 : dot(nm, menos(M[i], cM)) * D / -cM[2], e = dot(n, q), b = suave(.15, .35, Math.abs(dot(n, unit(q)))), z0 = -d.Z[i] * d.g; return clamp(Math.abs(e) > 1e-3 ? mix(z0, (k + w) / e - D, b) : z0, -14, 14); });
  }
  // ¿Izquierda o derecha? De eso depende hacia dónde mira la palma. La etiqueta del modelo falla con la mano tumbada, así que vota junto a otra pista
  // (aquí casi siempre se enseña la palma) y los votos se acumulan: una mano que se sigue sin perderla no puede cambiar de lado.
  // Con la trasera, además, se recuerda de una aparición a otra: quien sujeta el móvil enseña siempre la misma mano.
  cual(F, d, nueva) {
    const P = i => [d.A[i], d.B[i]], [a, b, c] = [P(0), P(5), P(17)], ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), palma = Math.sign(ar) * suave(.12, .4, Math.abs(ar) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - a[0], c[1] - a[1]) + 1e-9)), et = (d.der ? 1 : -1) * suave(.45, .9, d.nota ?? 1);
    if (nueva) { const m = this.n === 1 ? this.memoria || 0 : 0; F.voto = 12 * palma + 5 * et; if (m && palma * et <= 0) F.voto = clamp(F.voto + m * .6, -90, 90); } else F.voto = clamp(F.voto + et + (this.n === 1 ? .9 : .7) * palma, -150, 150);
    if (this.n === 1) this.memoria = F.voto; return F.voto >= 0 ? 1 : -1;
  }
  pasa(i, d, ts, up) {
    const F = this.f[i]; let dt = (ts - F.t) / 1000, nueva = !F.on; if (!(dt > .001) || nueva) dt = .033; if (nueva) { F.p.olvida(); F.z.olvida(); F.d.olvida(); F.n = null; F.ay = {}; F.voto = 0; } F.t = ts; F.on = true;
    const chir = this.cual(F, d, nueva); if (F.chir !== chir) F.n = null; F.chir = chir;
    const Z = this.profundidad(F, d, up, chir);
    const v = new Float64Array(42); for (let k = 0; k < 21; k++) { v[k * 2] = d.A[k] * 1000; v[k * 2 + 1] = d.B[k] * 1000; }
    const p = F.p.pasa(v, dt, 2), z = F.z.pasa(Z, dt), D = F.d.pasa([Math.log(d.D) * 40], dt), dist = Math.exp(D[0] / 40); F.u = d.u; F.v = d.v; F.dist = dist; F.crudo = v;
    const J = []; for (let k = 0; k < 21; k++) { const q = dist + z[k]; J.push([p[k * 2] * q / 1000, p[k * 2 + 1] * q / 1000, -q]); } huesos(J);
    const sep = juntos(J, normalPalma(J, chir));
    return { id: i, sep, J: up && this.ayuda !== false ? ahueca(J, chir, up, this.est, F.ay, dt) : J, crudo: J, chir, nueva, dist, nota: d.nota };
  }
}
