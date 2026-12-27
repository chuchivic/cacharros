// La velocidad del modo frenético. No se escribe a mano: sale de lo que aguanta el cuerpo. En cada metro se va lo más deprisa que dejan
// la pendiente, las curvas, los saltos y las bandejas, y entre un sitio y otro se acelera y se frena siempre por debajo del tope.
// Son dos vueltas: al salir del clasificador un túnel a oscuras devuelve al tobogán. Sin three ni DOM.
import { PISTA, PASO, ESCENAS, SALTOS, SALA_NAVE, ALA, enT, eje, acota, suave } from './pista.js';

const C = ESCENAS.clasificador, KMH = 1 / 3.6;
/** El túnel de vuelta: la boca, el metro en que se salta, aquel al que se llega (ya en el tobogán) y lo que deja moverse a los lados. */
export const LAZO = { boca: enT(C.t0 + 7.72), sale: enT(C.t0 + 9.35), llega: SALA_NAVE - 62, ancho: 1.5 };
/** Cuánto se ha oscurecido todo, de 0 a 1. El salto cae en lo más negro. */
export const negro = (s, vuelta) => (vuelta === 1 ? suave(LAZO.boca - 4, LAZO.boca + 34, s) : 1 - suave(LAZO.llega + 14, SALA_NAVE - 8, s));

const MAX = [300 * KMH, 322 * KMH], ARRIBA = 12.2, LADO = 12, CORRE = 7.2, FRENA = 6.8; // m/s²: con margen, porque inclinarse, chocar y las rampas suman
export const PERFIL = (() => {
  const N = PISTA.N, I = (s) => Math.round(s / PASO), v0 = PISTA.vel, a = PISTA.ang, sale = I(LAZO.sale), llega = I(LAZO.llega), fin = I(ALA - 60), ini = I(ESCENAS.tobogan.s0 - 20), camino = [];
  for (let i = ini; i <= sale; i++) camino.push([0, i]); for (let i = llega; i <= fin; i++) camino.push([1, i]);
  const n = camino.length, D = 15, tope = camino.map(([q, i]) => { // D: muestras a cada lado para medir la curvatura
    const s = i * PASO, kv = Math.abs(a[i + D] - a[i - D]) / (2 * D * PASO), kh = Math.abs(eje(s + 4) - 2 * eje(s) + eje(s - 4)) / 16; let v = Math.min(MAX[q], Math.sqrt((q === 0 && s < 130 ? 7.5 : ARRIBA) / Math.max(kv, 1e-5)), Math.sqrt(LADO / Math.max(kh, 1e-5)));
    const oscuro = negro(s, q + 1) > 0.97; if (oscuro) v = MAX[q]; // a oscuras la pendiente no se ve
    if (s > SALTOS[0].s0 - 5 && s < SALTOS[0].s1 + 20) v = Math.min(v, v0[i] * 1.13); if (s >= SALTOS[0].s1 + 20 && s < LAZO.boca) v = Math.min(v, v0[i] * (s < C.s0 + 160 ? 1.13 : 1.08)); if (s >= LAZO.boca && s < SALTOS[1].s1 + 20 && !(q === 0)) v = Math.min(v, v0[i] * 1.08); if (s >= SALTOS[1].s1 + 20) v = Math.min(v, v0[i] * (1.08 - 0.08 * acota((s - SALTOS[1].s1 - 20) / (ALA - 80 - SALTOS[1].s1), 0, 1))); return v; });
  tope[0] = v0[ini]; tope[n - 1] = v0[fin]; const v = Float64Array.from(tope);
  for (let k = 1; k < n; k++) v[k] = Math.min(v[k], Math.sqrt(v[k - 1] ** 2 + 2 * CORRE * PASO)); for (let k = n - 2; k >= 0; k--) v[k] = Math.min(v[k], Math.sqrt(v[k + 1] ** 2 + 2 * FRENA * PASO));
  let w = v; for (let r = 0; r < 3; r++) { const S = new Float64Array(n + 1), z = new Float64Array(n); for (let k = 0; k < n; k++) S[k + 1] = S[k] + w[k]; for (let k = 0; k < n; k++) { const m = Math.min(160, k, n - 1 - k); z[k] = (S[k + m + 1] - S[k - m]) / (2 * m + 1); } w = z; } // sin esquinas
  const K = [new Float32Array(N).fill(1), new Float32Array(N).fill(1)]; camino.forEach(([q, i], k) => { K[q][i] = w[k] / v0[i]; }); for (let i = 0; i < llega; i++) K[1][i] = K[1][llega]; for (let i = sale + 1; i < N; i++) K[0][i] = K[0][sale]; return K;
})();
/** Por cuánto se multiplica la velocidad del trazado en el metro s de esa vuelta. */
export const frenesi = (s, vuelta = 1) => { const K = PERFIL[vuelta - 1], q = acota(s / PASO, 0, PISTA.N - 1.000001), i = Math.floor(q); return K[i] + (K[i + 1] - K[i]) * (q - i); };
