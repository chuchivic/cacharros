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
  // como se enseña la palma de verdad: sin estirar del todo, con los dedos vencidos hacia la cámara
  floja: [5, t => ({ c: todos(.17 + .05 * Math.sin(t * 1.6)), cab: 8 * Math.sin(t * 1.1), pos: [.6 * Math.sin(t), -7, -54] })],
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
  // delante de la propia cara, con la cámara en la otra mano: entra, tapa, abre y cierra, gira y se va (graba.cjs con Q='w=720&h=1280&selfi')
  // al lado de la cara y ya puesta al encender: medio tapa la mejilla y medio lo de detrás. Abre, cierra y se mueve poco
  lado: [5, t => ({ c: todos(.08 + .9 * pulso(t, 2.4, .4, .4, .4)), abre: 1.1, gui: 180 + 20 * Math.sin(t * 1.1), pos: [-5.5 + 2.2 * Math.sin(t * 1.4), -6 + 1.5 * Math.sin(t * 2), -56], brazo: [-8, -4], ali: 180 + 12 * Math.sin(t * .8) })],
  cara: [6, t => ({ c: todos(.08 + .9 * pulso(t, 2.6, .4, .4, .4)), abre: 1.1, gui: 180 + 25 * Math.sin(t * 1.1), pos: [22 * (1 - sua((t - .5) / .9)) + 24 * sua((t - 5.2) / .7) + 3 * Math.sin(t * 1.4), -5 + 1.5 * Math.sin(t * 2), -56], brazo: [10, -4], ali: 180 + 12 * Math.sin(t * .8) })],
  // yema con yema, del índice al meñique (toca: [dedo, cuánto])
  toques: [6.6, t => ({ c: todos(.06), gui: 200, toca: [0, 1, 2, 3].map(f => [f, pulso(t, .7 + f * 1.4, .28, .42, .28)]) })],
  toques_dorso: [6.6, t => ({ c: todos(.06), gui: 330, toca: [0, 1, 2, 3].map(f => [f, pulso(t, .7 + f * 1.4, .28, .42, .28)]) })],
  tirar: [6, t => { const k = pulso(t, .7, .3, 3, .25); return { c: todos(.12), gui: 195, toca: [[0, k]], pos: [-6 + 15 * pulso(t, 1.4, .8, 2, .8), -9 + 3 * pulso(t, 1.4, .8, 2, .8), -54] }; }],
  chasquido: [5, t => { let c = [.1, .1, .1, .1, .1], g = 0; for (const a of [1, 3]) { const e = pulso(t, a, .3, 1.0, .3), z = sua((t - a - .65) / .085) * (1 - sua((t - a - 1.3) / .3)); c = [.1 + .1 * z, .1 + .1 * e, .1 + .9 * z, .1 + .75 * e, .1 + .75 * e]; if (e > 0) { g = pulso(t, a, .3, .35, .085); break; } } return { c, gui: 210, toca: [[1, g]] }; }],
  // dos manos (graba.cjs con Q=dos)
  palmada: [5, t => { const z = pulso(t, .9, .2, .12, .35) + pulso(t, 2.6, .16, .1, .3), x = 12.5 - 11.2 * z; return { c: todos(.03), abre: .5, gui: 180 + 38 + 30 * z, ali: 180 - 8, pos: [-x, -8, -58], brazo: [-8, 14], dos: { gui: 180 - 38 - 30 * z, ali: 180 + 8, pos: [x, -8, -57] } }; }],
  juntas: [5, t => { const x = 10 - 4.5 * sua((t - 1) / 1.6) + 3 * sua((t - 3.2) / 1.2); return { c: todos(.1), abre: .8, gui: 200, pos: [-x, -8, -58], dos: { gui: 160, pos: [x, -8, -57] } }; }],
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

// Un selfi: pared, armario, y una persona pintada con pelo, gafas, barba y camiseta de dibujos. La cámara va en la mano (se mueve todo) y la cabeza, además, por su cuenta
export function selfi(W = 720, H = 1280) {
  const lz = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; }; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, bola = (g, x, y, a, b, c0, c1) => { const q = g.createRadialGradient(x - a * .25, y - b * .3, a * .1, x, y, Math.max(a, b)); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const pared = lz(1000, 1600, g => { const q = g.createLinearGradient(0, 0, 1000, 900); q.addColorStop(0, '#e2bfa8'); q.addColorStop(1, '#c9b096'); g.fillStyle = q; g.fillRect(0, 0, 1000, 1600); g.fillStyle = '#d6c7a4'; g.beginPath(); g.moveTo(610, 330); g.lineTo(1000, 120); g.lineTo(1000, 1600); g.lineTo(680, 1600); g.fill(); g.strokeStyle = '#7d4a34'; g.lineWidth = 34; g.beginPath(); g.moveTo(600, 330); g.lineTo(1000, 110); g.stroke(); g.strokeStyle = '#a3926f'; g.lineWidth = 6; g.strokeRect(740, 420, 200, 700); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '90,60,40' : '255,240,220'},${r() * .06})`; g.beginPath(); g.arc(r() * 1000, r() * 1600, 4 + r() * 30, 0, 7); g.fill(); } });
  const cab = lz(520, 640, g => { for (let i = 0; i < 520; i++) { const a = -3.5 + r() * 3.8, R = 170 + r() * 55; g.strokeStyle = ['#2c211c', '#4a3a30', '#6b5a4e', '#1d1614'][r() * 4 | 0]; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(260 + Math.cos(a) * 130, 260 + Math.sin(a) * 150); g.quadraticCurveTo(260 + Math.cos(a + .2) * R, 250 + Math.sin(a + .2) * R, 260 + Math.cos(a + .1) * R * 1.05, 260 + Math.sin(a + .1) * R * 1.1); g.stroke(); }
    bola(g, 260, 310, 158, 215, '#e8b79c', '#a86f56'); for (let i = 0; i < 1500; i++) { const a = .15 + r() * 2.85, k = .72 + r() * .3, x = 260 + Math.cos(a) * 155 * k, y = 325 + Math.sin(a) * 205 * k; if (y < 390) continue; g.strokeStyle = ['#4b3b33', '#8d8078', '#c9c1b8', '#33272299'][r() * 4 | 0]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y + 8 + r() * 10); g.stroke(); }
    bola(g, 262, 350, 26, 40, '#eebfa5', '#c08468'); g.strokeStyle = '#8a4a42'; g.lineWidth = 9; g.beginPath(); g.moveTo(205, 436); g.quadraticCurveTo(262, 424, 318, 438); g.stroke(); for (const x of [190, 330]) { bola(g, x, 285, 27, 13, '#f4efe9', '#cfc4bb'); bola(g, x + 3, 285, 11, 11, '#5b4030', '#22160f'); g.strokeStyle = '#3a2c25'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 38, 236); g.quadraticCurveTo(x, 218, x + 38, 238); g.stroke(); g.strokeStyle = '#141414'; g.lineWidth = 11; g.strokeRect(x - 58, 250, 114, 76); } g.fillStyle = '#141414'; g.fillRect(246, 268, 28, 10); });
  const cuerpo = lz(1000, 700, g => { g.fillStyle = '#33303c'; g.beginPath(); g.moveTo(60, 700); g.quadraticCurveTo(80, 170, 380, 110); g.lineTo(620, 110); g.quadraticCurveTo(920, 170, 940, 700); g.fill(); g.strokeStyle = '#a07a45'; g.lineWidth = 16; g.strokeRect(420, 340, 170, 120); for (let i = 0; i < 260; i++) { g.fillStyle = ['#8c94ad', '#5a6480', '#c8c4c0', '#4a4560'][r() * 4 | 0]; g.beginPath(); g.arc(180 + r() * 640, 200 + r() * 480, 2 + r() * 11, 0, 7); g.fill(); } bola(g, 500, 80, 95, 90, '#cf9a80', '#94604a'); }), S = lz(W, H, () => {});
  return t => { const g = S.getContext('2d'), k = H / 1280, cx = 16 * Math.sin(t * 1.3) + 5 * Math.sin(t * 4.1), cy = 13 * Math.sin(t * 1.9 + 1) + 4 * Math.sin(t * 5.3), a = .02 * Math.sin(t * 1.1), hx = 26 * Math.sin(t * 1.7 + .5), hy = 9 * Math.sin(t * 2.3), ha = .05 * Math.sin(t * 1.5); g.setTransform(k, 0, 0, k, W / 2, H / 2); g.rotate(a); g.translate(cx, cy); g.drawImage(pared, -500, -800); g.drawImage(cuerpo, -540 + hx * .35, 130); g.translate(-60 + hx, -40 + hy); g.rotate(ha); g.drawImage(cab, -260, -320); g.setTransform(1, 0, 0, 1, 0, 0); return S; };
}
