// Boli, rotulador, cera y lápiz sobre un lienzo 2D. Lo usan el papel de dibujar con el dedo y los dibujos de ejemplo.
export const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Grano del papel: la cera y el lápiz solo tocan las crestas.
const G = 256, grano = new Float32Array(G * G);
{ const r = azar(7), a = new Float32Array(G * G); for (let i = 0; i < a.length; i++) a[i] = r();
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { let s = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const w = i || j ? 1 : 2; s += w * a[((y + j) & 255) * G + ((x + i) & 255)]; n += w; } grano[y * G + x] = Math.min(1, Math.max(0, (s / n - .5) * 2.6 + .5)); } }
export const granoEn = (x, y) => grano[(y & 255) * G + (x & 255)];

export function suaviza(p, paso = 2) { // Catmull-Rom con puntos equidistantes
  if (p.length < 2) return p.slice(); const o = [p[0]]; let resto = 0;
  for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / paso));
    for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); o.push([f(0), f(1)]); } }
  return o;
}

// Pinta un tramo. `pts` ya viene suavizado; `ini` es la distancia recorrida, para que la presión no se repita.
export function tramo(g, pts, { tipo, color, ancho }, rnd, ini = 0) {
  g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = color; let d = ini;
  if (tipo === 'rotulador') { g.globalCompositeOperation = 'darken'; g.lineWidth = ancho; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (pts.length === 1) g.lineTo(pts[0][0] + .1, pts[0][1]); g.stroke();
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = .1; g.lineWidth = ancho * .55; g.stroke(); }
  else if (tipo === 'boli') { g.globalCompositeOperation = 'multiply'; for (let i = 0; i < Math.max(1, pts.length - 1); i++) { const a = pts[i], b = pts[i + 1] || [a[0] + .1, a[1]]; d += Math.hypot(b[0] - a[0], b[1] - a[1]); g.globalAlpha = .62 + .3 * Math.abs(Math.sin(d * .021 + Math.sin(d * .013) * 2)); g.lineWidth = ancho * (.78 + .3 * Math.sin(d * .017 + 1) ** 2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); if (rnd() < .004) { g.globalAlpha = .8; g.beginPath(); g.arc(b[0], b[1], ancho * .8, 0, 7); g.fill(); } } }
  else { const lap = tipo === 'lapiz', dens = lap ? 1.6 : 1.15; g.globalAlpha = lap ? .5 : .8;
    for (let i = 0; i < Math.max(1, pts.length - 1); i++) { const a = pts[i], b = pts[i + 1] || a, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; d += l; const pr = .60 + .13 * Math.sin(d * .03) + (lap ? .12 : 0), n = Math.ceil(l * ancho * dens);
      for (let k = 0; k < n; k++) { const t = rnd(), r = Math.sqrt(rnd()) * ancho / 2, w = rnd() * 6.283, x = a[0] + (b[0] - a[0]) * t + Math.cos(w) * r, y = a[1] + (b[1] - a[1]) * t + Math.sin(w) * r; if (granoEn(x | 0, y | 0) < pr * (1.15 - .5 * (r / ancho * 2) ** 3)) g.fillRect(x - .8, y - .8, 1.7, 1.7); } } }
  g.restore(); return d;
}
export const trazo = (g, pts, pincel, rnd) => tramo(g, suaviza(pts), pincel, rnd);
