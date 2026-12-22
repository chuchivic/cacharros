// Móvil simulado: manda devicemotion y deviceorientation como un aparato de verdad.
// window.__mano(ms) → { giro, cabeceo, ax, ay, az }: ángulos en grados (giro > 0, sentido horario; cabeceo > 0, la boca del vaso hacia ti)
// y la aceleración de la mano en m/s², en los ejes del aparato. window.__signo: +1 como Safari, −1 como Chrome.
(() => {
  window.__mano ||= () => ({}); window.__signo ??= -1; window.__ruido ??= .03; window.__permiso ??= 'granted';
  for (const k of ['DeviceMotionEvent', 'DeviceOrientationEvent']) if (window[k]) window[k].requestPermission = async () => window.__permiso;
  const R = Math.PI / 180, az = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2 * window.__ruido; let ant = 0;
  // fuerza aparente en ejes del aparato: gravedad menos aceleración
  window.__fuerza = t => { const { giro = 0, cabeceo = 0, ax = 0, ay = 0, az = 0 } = window.__mano(t), g = giro * R, c = cabeceo * R; return [9.81 * Math.sin(g) * Math.cos(c) - ax, -9.81 * Math.cos(g) * Math.cos(c) - ay, 9.81 * Math.sin(c) - az]; };
  setInterval(() => {
    if (window.__sinSensor) return; const t = performance.now(), f = window.__fuerza(t), m = window.__mano(t), s = window.__signo, e = new Event('devicemotion'), w = m.giro !== undefined ? -((m.giro - ant) / .0167) : 0; ant = m.giro || 0;
    e.accelerationIncludingGravity = { x: s * f[0] + az(), y: s * f[1] + az(), z: s * f[2] + az() }; e.rotationRate = { alpha: 0, beta: 0, gamma: w }; e.interval = 16; dispatchEvent(e);
    const n = Math.hypot(...f) || 1, o = new Event('deviceorientation'); o.beta = Math.asin(Math.max(-1, Math.min(1, -f[1] / n))) / R; o.gamma = Math.atan2(f[0], -f[2]) / R; if (Math.abs(o.gamma) > 90) { o.gamma -= 180 * Math.sign(o.gamma); o.beta = 180 * Math.sign(o.beta || 1) - o.beta; } o.alpha = 0; dispatchEvent(o);
  }, 16.7);
})();
