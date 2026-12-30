// Lo que va dibujado encima: la hora, la lupa con sus dos hilos, la curva de la marea, el círculo de «sin marea» y las flechas.
const { PI, max, min, hypot, cos, sin, atan2, asin } = Math, CREMA = '#fff3dc', LETRA = 'system-ui,sans-serif';
export class Capa {
  constructor(lienzo) { this.l = lienzo; this.c = lienzo.getContext('2d'); }
  limpia(W, H, q) { const a = Math.round(W * q), b = Math.round(H * q); if (this.l.width != a || this.l.height != b) { this.l.width = a; this.l.height = b; } this.W = W; this.H = H; this.c.setTransform(q, 0, 0, q, 0, 0); this.c.clearRect(0, 0, W, H); }
  texto(s, x, y, { t = 16, p = 600, a = 'left', v = 1, color = CREMA } = {}) { const c = this.c; if (v <= .01) return; c.save(); c.globalAlpha = v; c.font = `${p} ${t}px ${LETRA}`; c.textAlign = a; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,12,30,.55)'; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y); c.restore(); }
  circulo(x, y, r, v, { raya = [5, 6], color = CREMA, g = 1.6 } = {}) { if (v <= .01) return; const c = this.c; c.save(); c.globalAlpha = v; c.setLineDash(raya); c.lineWidth = g; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore(); }
  flecha(x0, y0, x1, y1, v, color = '#ffd05e') { const L = hypot(x1 - x0, y1 - y0); if (L < 5 || v <= .01) return; const c = this.c, a = atan2(y1 - y0, x1 - x0), p = min(11, L * .55); c.save(); c.globalAlpha = v; c.translate(x0, y0); c.rotate(a); c.lineCap = 'round'; c.lineJoin = 'round'; for (const [g, k] of [[8, 'rgba(8,12,30,.55)'], [4, color]]) { c.lineWidth = g; c.strokeStyle = k; c.beginPath(); c.moveTo(0, 0); c.lineTo(L - 2, 0); c.moveTo(L - p, -p * .7); c.lineTo(L, 0); c.lineTo(L - p, p * .7); c.stroke(); } c.restore(); }
  // la lupa: anillo y dos hilos hasta el puerto
  lupa(x, y, r, px, py, v) {
    if (v <= .01) return; const c = this.c, d = hypot(px - x, py - y), r2 = 9; c.save(); c.globalAlpha = v;
    if (d > r + r2) { const a = atan2(py - y, px - x), b = Math.acos((r - r2) / d); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,243,220,.6)'; c.beginPath(); for (const s of [-1, 1]) { const k = a + s * b; c.moveTo(x + cos(k) * r, y + sin(k) * r); c.lineTo(px + cos(k) * r2, py + sin(k) * r2); } c.stroke(); }
    c.lineWidth = 2.5; c.strokeStyle = CREMA; c.beginPath(); c.arc(px, py, r2, 0, 7); c.stroke(); c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore();
  }
  // la curva: lo que ha hecho el agua en el puerto. h: [horas, altura]; ahora y ventana, en horas
  curva(h, ahora, ventana, x, y, w, a, v, titulo) {
    if (v <= .01 || w < 40) return; const c = this.c, X = t => x + w - 6 - (ahora - t) / ventana * (w - 6), Y = n => y + a / 2 - (n - .25) / 1.7 * a; c.save(); c.globalAlpha = v; c.fillStyle = 'rgba(12,20,46,.72)'; c.beginPath(); c.roundRect(x, y, w, a, 10); c.fill(); c.save(); c.clip();
    if (h.length > 1) { let i = h.length - 1; while (i > 0 && h[i][0] > ahora - ventana) i--; c.beginPath(); c.moveTo(X(h[i][0]), y + a); for (let k = i; k < h.length; k++) c.lineTo(X(h[k][0]), Y(h[k][1])); c.lineTo(X(h.at(-1)[0]), y + a); c.closePath(); const g = c.createLinearGradient(0, y, 0, y + a); g.addColorStop(0, '#5fd0e0'); g.addColorStop(1, '#1b5d96'); c.fillStyle = g; c.fill(); }
    c.setLineDash([4, 5]); c.lineWidth = 1; c.strokeStyle = 'rgba(255,243,220,.55)'; c.beginPath(); c.moveTo(x, Y(0)); c.lineTo(x + w, Y(0)); c.stroke(); c.restore(); if (h.length) { c.fillStyle = CREMA; c.beginPath(); c.arc(x + w - 6, Y(h.at(-1)[1]), 4.5, 0, 7); c.fill(); } c.restore(); if (titulo) this.texto(titulo, x + 2, y - 13, { v });
  }
}
