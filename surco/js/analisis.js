// Escucha la canción antes de tocarla: envolventes por bandas, golpes, platillos, energía y dónde conviene saltar.
// Sin three ni DOM: corre en un obrero (js/obrero.js) y en las pruebas desde Node. Los tiempos, en segundos de canción.
import { acota, percentil, suaviza } from './util.js';

export const FS = 48000, HZ = 200, HZ_ONDA = 2000; // muestras por segundo: del sonido, de las envolventes y de la onda que se ve en la pared
export const VUELO = { min: 1.7, max: 3.3, bueno: 2.2, rampa: 1.0, descanso: 2.2 }; // segundos

/** Filtro de segundo orden (Butterworth). Coeficientes: [b0, b1, b2, a1, a2]. */
function filtro(tipo, f, fs) {
  const w = 2 * Math.PI * f / fs, c = Math.cos(w), al = Math.sin(w) / Math.SQRT2, a0 = 1 + al, k = tipo === 'bajo' ? (1 - c) / 2 : (1 + c) / 2;
  return [k / a0, (tipo === 'bajo' ? 2 : -2) * k / a0, k / a0, -2 * c / a0, (1 - al) / a0];
}

/** Subidas bruscas de una envolvente. Devuelve [{ i, f }], con f de 0 a 1. */
function subidas(e, ancho, junto) {
  const n = e.length, ref = percentil(e, 0.95) || 1, d = new Float32Array(n);
  for (let i = ancho; i < n - ancho; i++) { const a = e[i - ancho] / ref, b = e[i + ancho] / ref; d[i] = b > a ? Math.log((0.06 + b) / (0.06 + a)) * Math.min(1, b * 1.5) : 0; }
  const media = suaviza(d, HZ * 0.3), R = []; let ult = -1e9;
  for (let i = 1; i < n - 1; i++) {
    if (d[i] < 0.16 + 1.3 * media[i]) continue; let pico = true;
    for (let k = Math.max(0, i - junto); k <= Math.min(n - 1, i + junto) && pico; k++) if (d[k] > d[i] || (d[k] === d[i] && k < i)) pico = false;
    if (pico && i - ult >= junto) { R.push({ i, f: d[i] }); ult = i; }
  }
  const m = percentil(R.map((x) => x.f), 0.9) || 1; for (const x of R) x.f = acota(x.f / m); return R;
}

/** L y R, Int16Array a FS. progreso(0..1) se llama de vez en cuando. */
export function analiza(L, R, progreso = () => {}) {
  const paso = FS / HZ, n = Math.floor(L.length / paso), pOnda = FS / HZ_ONDA, K = 1 / 32768;
  const bajoL = new Float32Array(n), bajoR = new Float32Array(n), medL = new Float32Array(n), medR = new Float32Array(n), alto = new Float32Array(n), todo = new Float32Array(n);
  const ms = new Float32Array(Math.floor(L.length / 48)), onda = [new Float32Array(Math.floor(L.length / pOnda)), new Float32Array(Math.floor(L.length / pOnda))];
  const [b0, b1, b2, a1, a2] = filtro('bajo', 150, FS), [h0, h1, h2, j1, j2] = filtro('alto', 6500, FS);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, w1 = 0, w2 = 0, m1 = 0, m2 = 0, z1 = 0, z2 = 0, sL = 0, sR = 0, qL = 0, qR = 0, sH = 0, sT = 0, sM = 0, oL = 0, oR = 0, k = 0, kM = 0, kO = 0, c = 0, cM = 0, cO = 0;
  for (let i = 0; i < n * paso; i++) {
    const l = L[i] * K, r = R[i] * K, m = (l + r) * 0.5;
    const yl = b0 * l + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = l; y2 = y1; y1 = yl;
    const yr = b0 * r + b1 * u1 + b2 * u2 - a1 * w1 - a2 * w2; u2 = u1; u1 = r; w2 = w1; w1 = yr;
    const h = h0 * m + h1 * m1 + h2 * m2 - j1 * z1 - j2 * z2; m2 = m1; m1 = m; z2 = z1; z1 = h;
    sL += yl * yl; sR += yr * yr; qL += (l - yl) * (l - yl); qR += (r - yr) * (r - yr); sH += h * h; sT += m * m; sM += m * m; oL += l; oR += r;
    if (++c === paso) { bajoL[k] = sL; bajoR[k] = sR; medL[k] = qL; medR[k] = qR; alto[k] = sH; todo[k] = (sL + sR + qL + qR) / paso; sL = sR = qL = qR = sH = sT = 0; c = 0; if (++k % 2000 === 0) progreso(0.85 * k / n); }
    if (++cM === 48) { ms[kM++] = sM; sM = 0; cM = 0; }
    if (++cO === pOnda) { onda[0][kO] = oL; onda[1][kO++] = oR; oL = oR = 0; cO = 0; }
  }
  const raiz = (a, s = 0) => { const y = suaviza(a, s); for (let i = 0; i < y.length; i++) y[i] = Math.sqrt(Math.max(0, y[i])); return y; };
  const norma = (a, ref) => { const y = new Float32Array(a.length); if (ref > 0) for (let i = 0; i < y.length; i++) y[i] = Math.min(1.2, a[i] / ref); return y; };
  const suma = (a, b) => a.map((x, i) => x + b[i]);

  // ---- golpes de grave y platillos, afinados al milisegundo con la señal completa ----
  const suelo = 1e-9 + percentil(ms, 0.9) * 0.02;
  const afina = (t, margen) => { // el instante en que más crece la señal cerca de t
    let mejor = -1, en = t; const j0 = Math.max(12, Math.round((t - margen) * 1000)), j1 = Math.min(ms.length - 7, Math.round((t + margen) * 1000));
    for (let j = j0; j <= j1; j++) { let a = 0, b = 0; for (let q = 1; q <= 10; q++) a += ms[j - q]; for (let q = 0; q < 5; q++) b += ms[j + q]; const v = Math.log((b / 5 + suelo) / (a / 10 + suelo)); if (v > mejor) { mejor = v; en = j / 1000; } }
    return en;
  };
  const eBajo = raiz(suma(bajoL, bajoR), 2.2), eMedio = raiz(suma(medL, medR), 1.5), eAlto = raiz(alto, 0.6);
  const lista = (s, margen) => s.map(({ i, f }) => ({ t: afina(i / HZ, margen), f }));
  const calla = Math.max(...todo) < 1e-7; // silencio de principio a fin
  let golpes = calla ? [] : lista(subidas(eBajo, 3, 24), 0.035); const ataques = calla ? [] : lista(subidas(eMedio, 3, 24), 0.03), platillos = calla ? [] : subidas(eAlto, 1, 12).map(({ i, f }) => ({ t: i / HZ, f }));
  progreso(0.92);

  // ---- energía: qué partes de la canción aprietan ----
  const dB = (s) => suaviza(todo, HZ * s).map((x) => 10 * Math.log10(x + 1e-9)), lento = dB(1.0), vivo = dB(0.45), alta = percentil(lento, 0.92), rango = acota(alta - percentil(lento, 0.1), 8, 24);
  const energia = lento.map((x) => (calla ? 0 : acota(1 + (x - alta) / rango))), viva = vivo.map((x) => (calla ? 0 : acota(1 + (x - alta) / rango))), en = (a, t) => a[acota(Math.round(t * HZ), 0, n - 1)] ?? 0;

  // ---- saltos: primero se elige dónde se cae (un golpe) y luego de dónde se sale (otro) ----
  const dura = L.length / FS, base = golpes.length >= Math.max(4, dura / 12) ? golpes : [...golpes, ...ataques].sort((a, b) => a.t - b.t), saltos = [];
  const cand = base.filter((g) => g.t > 4 && g.t < dura - 3).map((g) => ({ ...g, p: g.f * (0.35 + 0.65 * en(viva, g.t + 0.8)) + 1.3 * Math.max(0, en(viva, g.t + 1.1) - en(viva, g.t - 1.1)) })).sort((a, b) => b.p - a.p);
  const cabe = (t0, t1) => saltos.every((s) => t0 - VUELO.rampa > s.t1 + VUELO.rampa + VUELO.descanso || t1 + VUELO.rampa + VUELO.descanso < s.t0 - VUELO.rampa);
  for (const g of cand) {
    if (saltos.length >= Math.max(1, Math.round(dura / 11)) || g.p < 0.45 * cand[0].p) break;
    let sale = null, nota = -1; for (const o of base) { const T = g.t - o.t; if (o.t < 1.5 || T < VUELO.min || T > VUELO.max) continue; const v = (0.3 + o.f) * (1 - Math.abs(T - VUELO.bueno) / 2); if (v > nota && cabe(o.t, g.t)) { nota = v; sale = o.t; } }
    if (sale === null && cabe(g.t - VUELO.bueno, g.t)) sale = g.t - VUELO.bueno; // nada a lo que agarrarse: se sale sin golpe, pero se cae en él
    if (sale !== null) saltos.push({ t0: sale, t1: g.t, p: g.p });
  }
  saltos.sort((a, b) => a.t0 - b.t0);

  const rB = percentil(eBajo, 0.96) / Math.SQRT2, rM = percentil(eMedio, 0.96) / Math.SQRT2, pico = Math.max(1e-6, percentil(onda[0].map(Math.abs), 0.995), percentil(onda[1].map(Math.abs), 0.995));
  const o8 = onda.map((o) => { const y = new Int8Array(o.length); for (let i = 0; i < y.length; i++) y[i] = 127 * acota(o[i] / pico, -1, 1); return y; }); progreso(1);
  return {
    n, dura, golpes, platillos, saltos, energia, ondaL: o8[0], ondaR: o8[1],
    bajoL: norma(raiz(bajoL, 12), rB), bajoR: norma(raiz(bajoR, 12), rB), medL: norma(raiz(medL, 16), rM), medR: norma(raiz(medR, 16), rM), alto: norma(raiz(alto, 3), percentil(eAlto, 0.97)),
    colina: norma(raiz(suma(bajoL, bajoR), HZ * 0.36), percentil(eBajo, 0.8)),
  };
}
