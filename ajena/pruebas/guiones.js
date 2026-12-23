// Gestos de prueba para la mano 3D: t (s) → postura exacta. Dedos hacia arriba; gui 0 = dorso a la cámara, 180 = palma.
const sua = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), pulso = (t, a, s, alto, b) => sua((t - a) / s) * (1 - sua((t - a - s - alto) / b));
const TOPE = [[34, 45, 60], [85, 100, 55], [85, 100, 55], [85, 100, 55], [85, 100, 55]], REP = [[0, 5, 5], [6, 8, 5], [6, 8, 5], [6, 8, 5], [6, 8, 5]];
const flex = c => c.map((v, f) => TOPE[f].map((m, k) => REP[f][k] + (m - REP[f][k]) * v));
const B = { ali: 180, gui: 180, pos: [0, -9, -52], brazo: [-8, 6] };      // palma a la cámara
const todos = v => [v, v, v, v, v];
export const GUION = {
  quieta: [5, () => ({ c: todos(0) })],
  medio: [4, () => ({ c: [.3, .5, .4, .5, .4], gui: 200 })],
  calibra: [4, t => ({ c: todos(0), abre: 1.2, pos: [.6 * Math.sin(t), -9, -52] })],
  puno: [6, t => ({ c: todos(pulso(t, .6, .6, .7, .6) + pulso(t, 3.2, .3, .5, .3) + pulso(t, 4.6, .2, .3, .2)) })],
  puno_dorso: [5, t => ({ c: todos(pulso(t, .6, .6, .7, .6) + pulso(t, 3.2, .3, .5, .3)), gui: 0 })],
  abanico: [5, t => ({ c: todos(0), abre: 1 + 1.3 * Math.sin(t * 2.5) })],
  contar: [9, t => { const e = i => sua((t - .5 - i * 1.3) / .35); return { c: [1 - e(4), 1 - e(0), 1 - e(1), 1 - e(2), 1 - e(3)] }; }],
  giro: [8, t => ({ c: todos(.12), gui: 180 + 360 * sua(t / 8) })],
  giro_medio: [6, t => ({ c: todos(.05), gui: 180 + 55 * Math.sin(t * 2.1), cab: 25 * Math.sin(t * 1.3), ali: 180 + 25 * Math.sin(t * 1.7) })],
  rapido: [6, t => { const v = Math.abs(Math.sin(t * 5.2)); return { c: todos(t > 3 ? v : .1), pos: [11 * Math.sin(t * 4.4), -9 + 4 * Math.sin(t * 6.1), -52], ali: 180 + 14 * Math.sin(t * 4.4) }; }],
  pinza: [5, t => ({ c: [pulso(t, .7, .5, 1, .5), .55 * pulso(t, .7, .5, 1, .5), 0, 0, 0] })],
  tapado: [5, t => ({ c: [0, .7 * pulso(t, .3, .4, 4, .3), 0, 0, 0], tapa: t > 1.5 && t < 3.2 ? 8 : null })],
  // la mano en cuenco, tumbada: la palma mira hacia arriba y se balancea (para Cuenco)
  cuenco_a: [4, t => ({ c: todos(.34), abre: 0, cab: 48 + 18 * Math.sin(t * 1.9), ali: 180 + 12 * Math.sin(t * 1.3) })],
  cuenco_b: [4, t => ({ c: todos(.34), abre: 0, cab: -48 + 18 * Math.sin(t * 1.9), ali: 180 + 12 * Math.sin(t * 1.3) })],
  // desde arriba, con el suelo detrás y el brazo cerca de la cámara (graba.cjs con Q='w=720&h=1280&suelo')
  suelo: [6, t => ({ c: todos(pulso(t, 2, .5, .5, .5) + .4 * pulso(t, 4, .4, .5, .4)), abre: 1.1, gui: 180 + 35 * Math.sin(t * .9), pos: [1.5, -7, -52], brazo: [9, 14] })],
  sale: [6, t => ({ c: todos(.1), pos: [40 * (1 - sua(t / 1.4)) + 40 * sua((t - 4) / .8), -9, -52] })],
};
export const pose = (n, t) => { const { c, ...r } = GUION[n][1](t); return { ...B, ...r, flex: flex(c), c }; };
// Una habitación cualquiera, para que haya algo que rellenar detrás de la mano
export function cuarto(W = 1280, H = 720) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), k = H / 720; g.scale(k, k); const w = W / k;
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, L = g.createLinearGradient(0, 0, w, 720); L.addColorStop(0, '#cfc6b6'); L.addColorStop(.55, '#a79f93'); L.addColorStop(1, '#6d6a66'); g.fillStyle = L; g.fillRect(0, 0, w, 720);
  const V = g.createLinearGradient(60, 0, 330, 0); V.addColorStop(0, '#f4f8ff'); V.addColorStop(1, '#dfe9f7'); g.fillStyle = '#7d7468'; g.fillRect(48, 48, 294, 384); g.fillStyle = V; g.fillRect(62, 62, 128, 356); g.fillRect(200, 62, 128, 356);
  g.fillStyle = '#6b4c34'; for (const y of [150, 330, 510]) g.fillRect(w - 470, y, 430, 14);
  const col = ['#8a3b2e', '#2f4d63', '#c9a24a', '#4e6b4a', '#d9d2c3', '#3a3340', '#a8643c']; for (const y of [150, 330, 510]) for (let x = w - 462; x < w - 60;) { const a = 14 + r() * 24, h = 80 + r() * 56; g.fillStyle = col[r() * 7 | 0]; g.fillRect(x, y - h, a, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 3, y - h + 12, a - 6, 5); x += a + 1.5; }
  g.fillStyle = '#5a4634'; g.fillRect(0, 610, w, 110); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 604, w, 10); g.fillStyle = '#31503a'; for (let i = 0; i < 26; i++) { g.save(); g.translate(440, 600); g.rotate(-1.3 + i * .1); g.beginPath(); g.ellipse(0, -70 - r() * 40, 9, 46, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#b4633f'; g.fillRect(400, 560, 84, 70);
  return c;
}
// Tarima, con un mueble blanco a un lado: veta, juntas y sombra, que es donde un relleno liso se nota
export function suelo(W = 720, H = 1280) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#8f7a68'; g.fillRect(0, 0, W, H);
  for (let y = -20, k = 0; y < H; k++) { const h = 128, v = r() * 26 - 13; g.save(); g.beginPath(); g.rect(0, y, W, h); g.clip(); g.fillStyle = `rgb(${146 + v},${125 + v},${108 + v})`; g.fillRect(0, y, W, h); for (let i = 0; i < 150; i++) { const yy = y + r() * h, a = .05 + r() * .13; g.strokeStyle = r() < .6 ? `rgba(80,58,42,${a})` : `rgba(210,190,165,${a})`; g.lineWidth = .6 + r() * 2.4; g.beginPath(); const x0 = r() * W - 100, l = 80 + r() * 420; g.moveTo(x0, yy); g.bezierCurveTo(x0 + l * .3, yy + r() * 14 - 7, x0 + l * .6, yy + r() * 14 - 7, x0 + l, yy + r() * 8 - 4); g.stroke(); } g.restore(); g.fillStyle = 'rgba(45,32,24,.55)'; g.fillRect(0, y, W, 2); g.fillRect((k * 397) % W, y, 2, h); y += h; }
  const L = g.createLinearGradient(0, 0, W, H); L.addColorStop(0, 'rgba(255,250,240,.16)'); L.addColorStop(1, 'rgba(20,14,10,.34)'); g.fillStyle = L; g.fillRect(0, 0, W, H); g.fillStyle = '#c9cfc8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .3, 0); g.lineTo(0, H * .52); g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(W * .3, 0); g.lineTo(W * .34, 0); g.lineTo(0, H * .59); g.lineTo(0, H * .52); g.fill(); return c;
}
