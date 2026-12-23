// Motor paso a paso de tipo Lavet: un imán de dos polos dentro de un estator con dos muescas.
// Las muescas lo dejan descansar a 45° del eje de la bobina; por eso un impulso siempre sabe hacia dónde empujar.
// Tiempos en milisegundos, ángulos en radianes. θ = 0 es el reposo; el paso bueno termina en π.
export const PULSO = 7.8125;                        // 1/128 s: lo da el propio divisor
export const MUESCA = 0.18, ROCE = 0.05, VISCOSO = 0.32, FUERZA = 0.24;   // por unidad de inercia
const FASE = 135 * Math.PI / 180;

export const par = (th, i) => -MUESCA * Math.sin(2 * th) + FUERZA * i * Math.sin(FASE - th);

// Integra un impulso. `v` es la tensión de la pila; `s` vale +1 si la polaridad toca y −1 si va al revés.
export function impulso(v, s = 1, { dur = PULSO, T = 90, dt = 0.01, cada = 10 } = {}) {
  let th = 0, w = 0; const q = [], n = Math.round(T / dt);
  for (let k = 0; k <= n; k++) {
    if (k % cada === 0) q.push(th);
    const t = k * dt, i = t < dur ? s * v * (1 - Math.exp(-t / 0.35)) : 0;   // la bobina tarda un poco en llenarse de corriente
    let a = par(th, i) - VISCOSO * w; const r = ROCE;
    if (Math.abs(w) < 1e-4 && Math.abs(a) < r) { w = 0; continue; } a -= r * Math.sign(Math.abs(w) < 1e-4 ? a : w);
    w += a * dt; th += w * dt;
  }
  const fin = Math.round(th / Math.PI);
  return { q, paso: dt * cada, T, fin, giro: t => { const x = Math.min(q.length - 1.001, Math.max(0, t / (dt * cada))), i = Math.floor(x); return t >= T ? fin * Math.PI : q[i] + (q[i + 1] - q[i]) * (x - i); } };
}
const cache = new Map();
export function pasoMotor(v, s) { const c = Math.round(v * 100) * s; if (!cache.has(c)) cache.set(c, impulso(Math.round(v * 100) / 100, s)); return cache.get(c); }

// Curva típica de una pila de óxido de plata: plana casi hasta el final. x = parte gastada, 0…1
export const tension = x => 1.55 - 0.03 * x - 0.55 * Math.pow(Math.max(0, x - 0.86) / 0.14, 2.2);
