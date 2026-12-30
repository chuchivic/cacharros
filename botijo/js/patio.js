// El patio pintado, en un lienzo 2D: el cielo, la pared, la parra, la puerta del zaguán, el suelo, los termómetros, la gráfica y los botijos.
// No sabe nada de física: se le da el estado y lo pinta. Lo que no cambia se pinta una vez por ciudad y tamaño.
import { PARRA, R } from './fisica.js';
const { PI, sin, cos, min, max, abs, hypot, exp, sqrt, floor, round } = Math;
export const suave = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
let semilla = 11; const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
export const COLOR = { aire: '#c8402a', barro: '#2b67a6', vidriado: '#23804c', pintado: '#7d48a6', bulbo: '#6b7684' };
// La temperatura en color, la misma escala en todo: azul a 15 grados, blanco a 27 y rojo a 40
export function colorT(T) { const k = min(1, max(0, (T - 15) / 25)); return k < .48 ? mezcla([52, 110, 190], [236, 236, 228], k / .48) : mezcla([236, 236, 228], [208, 56, 36], (k - .48) / .52); }
export const grados = T => `${T.toFixed(1).replace('.', ',')}°`;
const hora = h => { h = ((h % 24) + 24) % 24; const m = round(h * 60) % 1440; return `${floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, w | 0); c.height = max(1, h | 0); return c; };
// pinceladas: muchos trazos cortos y transparentes, para que nada quede liso
function brocha(g, x, y, w, h, colores, n, tam, ang = 0, alfa = .12) { for (let i = 0; i < n; i++) { const c = colores[floor(az() * colores.length)], px = x + az() * w, py = y + az() * h, l = tam * (.5 + az()), a = ang + (az() - .5) * .7; g.strokeStyle = typeof c == 'string' ? c : rgb(c, alfa * (.5 + az())); g.lineWidth = tam * (.18 + az() * .3); g.lineCap = 'round'; g.beginPath(); g.moveTo(px - cos(a) * l / 2, py - sin(a) * l / 2); g.quadraticCurveTo(px + (az() - .5) * l * .3, py + (az() - .5) * l * .3, px + cos(a) * l / 2, py + sin(a) * l / 2); g.stroke(); } }
const redondo = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };

export class Escena {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); if (!this.g) throw new Error('sin 2d'); this.capas = {}; this.volutas = []; this.motas = []; this.gotas = [[], [], []]; this.amago = 0; this.t = 0; }

  // ---------- dónde va cada cosa ----------
  mide(W, H, libre) {
    const q = min(2, devicePixelRatio || 1), cv = this.cv; if (cv.width != round(W * q) || cv.height != round(H * q)) { cv.width = round(W * q); cv.height = round(H * q); }
    this.q = q; const alto = max(160, libre.b - libre.t), ancho = W / H > 1.2, L = { W, H, libre, alto, ancho };
    L.r = min(W * (ancho ? .06 : .118), alto * .15, 66); L.base = libre.b - L.r * .3; L.suelo = L.base - max(L.r * 1.15, ancho ? 0 : min(alto * .17, L.r * 2.4)); L.techo = max(8, min(libre.t - 26, H * .13));
    L.margen = L.r * 1.4; L.parra = L.margen + PARRA * (W - 2 * L.margen);
    const paredH = L.suelo - L.techo; L.paredH = paredH;
    L.puerta = { x: max(6, W * .02), w: min(W * .2, L.r * 2.6), y: L.suelo - min(paredH * .62, L.r * 5.6) }; L.puerta.h = L.suelo - L.puerta.y;
    // la gráfica, a la derecha; el termómetro del aire, bajo la parra (en el móvil, encima de la puerta)
    const bajoParra = max(libre.t + 8, L.techo + L.r * 2.1);
    if (ancho) { const gw = min(W * .3, 380); L.graf = { x: W - gw - max(12, W * .03), y: libre.t + 6, w: gw, h: min(alto * .36, gw * .62, 190) }; L.term = { x: max(L.puerta.x + L.puerta.w + 18, W * .27), y: bajoParra, h: max(80, min(alto * .3, 170)) }; }
    else { const gw = W * .55 - 12; L.graf = { x: W - gw - 12, y: bajoParra, w: gw, h: min(gw * .78, alto * .3, 190) }; L.term = { x: L.puerta.x + 8, y: bajoParra + 6, h: max(80, min(L.puerta.y - bajoParra - 18, 170)) }; }
    this.L = L; this.clave = null;
  }
  X(x) { const L = this.L; return L.margen + x * (L.W - 2 * L.margen); }
  x(px) { const L = this.L; return (px - L.margen) / (L.W - 2 * L.margen); }
  enBotijo(px, py, botijos) { const L = this.L; let mejor = -1, d0 = 1e9; botijos.forEach((b, i) => { const cx = this.X(b.x), cy = L.base - L.r, d = hypot(px - cx, (py - cy) * .8); if (d < L.r * 1.55 && d < d0 && py > cy - L.r * 2.3 && py < L.base + L.r * .4) { d0 = d; mejor = i; } }); return mejor; }
  enPuerta(px, py) { const p = this.L.puerta; return px > p.x - 8 && px < p.x + p.w + 8 && py > p.y - 8 && py < p.y + p.h; }
  centro(b) { return [this.X(b.x), this.L.base - this.L.r]; }

  // ---------- lo que no cambia: pared, zócalo, suelo, marco de la puerta y macetas ----------
  fondo(ciudad) {
    const L = this.L, clave = `${ciudad}|${L.W}x${L.H}|${this.q}`; if (this.capas.clave == clave) return; semilla = ciudad == 'sevilla' ? 11 : 29;
    const q = this.q, W = L.W, H = L.H, f = lienzo(W * q, H * q), g = f.getContext('2d'); g.scale(q, q); const sur = ciudad == 'sevilla', p = L.puerta;
    // la pared
    if (sur) { g.fillStyle = '#efe6d2'; g.fillRect(0, L.techo, W, L.suelo - L.techo); brocha(g, 0, L.techo, W, L.suelo - L.techo, [[255, 252, 240], [214, 200, 172], [236, 222, 196]], (W * (L.suelo - L.techo)) / 260 | 0, 34, 0, .16); }
    else { g.fillStyle = '#b9ab92'; g.fillRect(0, L.techo, W, L.suelo - L.techo); const fh = L.r * .62; for (let y = L.techo, j = 0; y < L.suelo; y += fh, j++) for (let x = -(j % 2) * fh, i = 0; x < W; x += fh * 1.9, i++) { const t = az(); g.fillStyle = `hsl(${32 + t * 14} ${14 + t * 12}% ${56 + t * 14}%)`; g.fillRect(x + 1.5, y + 1.5, fh * 1.9 - 3, fh - 3); brocha(g, x, y, fh * 1.9, fh, [[90, 80, 66], [220, 210, 190]], 6, fh * .5, 0, .14); } brocha(g, 0, L.techo, W, L.suelo - L.techo, [[70, 96, 60], [60, 58, 52]], W / 7 | 0, 20, PI / 2, .05); }
    // el alero de tejas arriba
    const tej = L.r * .32; g.fillStyle = sur ? '#a8552e' : '#6f4a36'; g.fillRect(0, L.techo - tej * 1.1, W, tej * 1.3); for (let x = -tej; x < W + tej; x += tej * 1.05) { g.fillStyle = `hsl(${16 + az() * 10} ${48 + az() * 12}% ${sur ? 38 + az() * 12 : 30 + az() * 10}%)`; g.beginPath(); g.ellipse(x, L.techo - tej * .1, tej * .55, tej * .62, 0, 0, PI); g.fill(); }
    g.fillStyle = 'rgba(60,30,20,.25)'; g.fillRect(0, L.techo + tej * .15, W, tej * .35);
    // el zócalo: azulejos en Sevilla, piedra en Bilbao
    const zh = min((L.suelo - L.techo) * .2, L.r * 1.7), zy = L.suelo - zh, a = zh / 2;
    if (sur) for (let y = zy, j = 0; y < L.suelo - 1; y += a, j++) for (let x = 0, i = 0; x < W; x += a, i++) {
      const t = (i + j) % 2; g.fillStyle = t ? '#f3ecd8' : '#f6f1e2'; g.fillRect(x, y, a, a); g.save(); g.translate(x + a / 2, y + a / 2); g.fillStyle = '#2d5aa0'; for (let k = 0; k < 4; k++) { g.rotate(PI / 2); g.beginPath(); g.ellipse(0, -a * .27, a * .09, a * .18, 0, 0, 7); g.fill(); } g.fillStyle = '#e0a52b'; g.beginPath(); g.arc(0, 0, a * .1, 0, 7); g.fill(); g.strokeStyle = '#2d5aa0'; g.lineWidth = a * .06; g.beginPath(); for (const [u, v] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { g.moveTo(u * a, v * a + .18 * a * -Math.sign(v)); g.arc(u * a, v * a, a * .2, 0, 7); } g.stroke(); g.restore(); g.strokeStyle = 'rgba(120,110,90,.5)'; g.lineWidth = 1; g.strokeRect(x, y, a, a);
    }
    else { g.fillStyle = '#8f8676'; g.fillRect(0, zy, W, zh); brocha(g, 0, zy, W, zh, [[60, 56, 50], [150, 145, 130], [70, 100, 60]], W / 4 | 0, 16, 0, .2); }
    g.fillStyle = 'rgba(40,30,20,.18)'; g.fillRect(0, zy - 3, W, 3);
    // el suelo de barro cocido (o de losas) en perspectiva
    const sh = H - L.suelo; g.fillStyle = sur ? '#b7704c' : '#8d8a82'; g.fillRect(0, L.suelo, W, sh);
    for (let j = 0, y = L.suelo; y < H; j++) { const fila = L.r * (.32 + j * .11); for (let x = -((j % 2) * fila), i = 0; x < W + fila; x += fila * 1.7, i++) { const t = az(); g.fillStyle = sur ? `hsl(${14 + t * 10} ${44 + t * 14}% ${42 + t * 12}%)` : `hsl(${40 + t * 20} ${5 + t * 6}% ${50 + t * 10}%)`; g.fillRect(x + 1.2, y + 1.2, fila * 1.7 - 2.4, fila - 2.4); } y += fila; }
    brocha(g, 0, L.suelo, W, sh, [[255, 230, 200], [80, 40, 20]], W / 3 | 0, 22, 0, .08); const sg = g.createLinearGradient(0, L.suelo, 0, L.suelo + L.r * .8); sg.addColorStop(0, 'rgba(40,20,10,.35)'); sg.addColorStop(1, 'rgba(40,20,10,0)'); g.fillStyle = sg; g.fillRect(0, L.suelo, W, L.r * .8);
    // el hueco de la puerta del zaguán: oscuro, con la calle al fondo
    const zg = g.createLinearGradient(p.x, 0, p.x + p.w, 0); zg.addColorStop(0, '#2a1e16'); zg.addColorStop(.5, '#3b2c20'); zg.addColorStop(1, '#22180f'); g.fillStyle = zg; this.arco(g, p.x, p.y, p.w, p.h); g.fill();
    g.fillStyle = sur ? 'rgba(255,236,196,.85)' : 'rgba(214,224,226,.8)'; this.arco(g, p.x + p.w * .33, p.y + p.h * .3, p.w * .34, p.h * .7); g.fill();
    g.lineWidth = p.w * .09; g.strokeStyle = sur ? '#e8dcc0' : '#8a7f6c'; this.arco(g, p.x - p.w * .02, p.y - p.w * .02, p.w * 1.04, p.h + p.w * .02); g.stroke();
    if (sur) { g.lineWidth = p.w * .045; g.strokeStyle = '#2d5aa0'; g.setLineDash([p.w * .06, p.w * .04]); this.arco(g, p.x - p.w * .07, p.y - p.w * .07, p.w * 1.14, p.h + p.w * .07); g.stroke(); g.setLineDash([]); }
    // macetas en la pared: geranios en Sevilla, hortensias en Bilbao
    const mac = (x, y, s) => { g.fillStyle = sur ? '#2f5fa6' : '#9b5a3a'; g.beginPath(); g.moveTo(x - s * .5, y); g.lineTo(x + s * .5, y); g.lineTo(x + s * .38, y + s * .7); g.lineTo(x - s * .38, y + s * .7); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - s * .5, y, s, s * .1); for (let k = 0; k < 14; k++) { const a = PI + az() * PI, d = s * (.25 + az() * .5); g.fillStyle = `hsl(${105 + az() * 30} 40% ${24 + az() * 16}%)`; g.beginPath(); g.ellipse(x + cos(a) * d, y + sin(a) * d * .7, s * .16, s * .11, a, 0, 7); g.fill(); } for (let k = 0; k < (sur ? 6 : 3); k++) { const a = PI * (1.15 + az() * .7), d = s * (.3 + az() * .45), cx = x + cos(a) * d, cy = y + sin(a) * d * .8 - s * .1; g.fillStyle = sur ? `hsl(${352 + az() * 14} 75% ${45 + az() * 12}%)` : `hsl(${215 + az() * 60} 45% ${62 + az() * 12}%)`; g.beginPath(); g.arc(cx, cy, s * (sur ? .1 : .2), 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(cx - s * .03, cy - s * .03, s * (sur ? .04 : .08), 0, 7); g.fill(); } };
    const s = L.r * .7, mx0 = L.graf.x - s * .9; for (const [x, y] of [[p.x + p.w + s * .9, p.y + s * .2], [mx0, L.graf.y + L.graf.h + s * .8], [L.W * .5, zy - s * 1.6], [L.W - s * 1.2, zy - s * 2.4]]) if (x > p.x + p.w + s * .5 && x < W - s * .5 && y > L.techo + s && y < zy - s) mac(x, y, s);
    this.capas.fondo = f; this.capas.clave = clave; this.ciudad = ciudad;
    // la parra: vigas y hojas por delante de todo, arriba a la izquierda
    const pr = lienzo(W * q, H * q), h = pr.getContext('2d'); h.scale(q, q); const px = L.parra, top = L.techo - L.r * .2;
    h.fillStyle = '#5a3a22'; for (const y of [top + L.r * .3, top + L.r * .95]) h.fillRect(-4, y, px + L.r * .6, L.r * .16); for (let x = L.r * .4; x < px + L.r * .3; x += L.r * 1.6) h.fillRect(x, top, L.r * .14, L.r * 1.3);
    for (let k = 0; k < 150; k++) { const x = az() * (px + L.r * .3) - L.r * .2, y = top - L.r * .5 + az() ** 1.6 * L.r * 2.2 * (1 - .6 * max(0, x - px + L.r) / L.r), s2 = L.r * (.18 + az() * .26); h.fillStyle = `hsl(${88 + az() * 36} ${sur ? 42 + az() * 20 : 34 + az() * 16}% ${20 + az() * 22}%)`; h.save(); h.translate(x, y); h.rotate(az() * 7); h.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; h.ellipse(cos(a) * s2 * .35, sin(a) * s2 * .35, s2 * .45, s2 * .3, a, 0, 7); } h.fill(); h.restore(); }
    for (let k = 0; k < 7; k++) { const x = az() * px, y = top + L.r * (.7 + az() * .9); for (let i = 0; i < 9; i++) { h.fillStyle = `hsl(${sur ? 280 + az() * 20 : 95 + az() * 10} 35% ${30 + az() * 14}%)`; h.beginPath(); h.arc(x + (az() - .5) * L.r * .25 * (1 - i / 12), y + i * L.r * .06, L.r * .06, 0, 7); h.fill(); } }
    this.capas.parra = pr;
    // los lunares de sol que se cuelan por la parra
    const lu = lienzo(W * q, H * q), m = lu.getContext('2d'); m.scale(q, q); for (let k = 0; k < 70; k++) { const x = az() * px, y = L.techo + az() * (H - L.techo), s3 = L.r * (.05 + az() * .12) * (y > L.suelo ? 1.3 : 1); m.fillStyle = `rgba(255,236,190,${.25 + az() * .35})`; m.beginPath(); m.ellipse(x, y, s3 * 1.3, s3 * (y > L.suelo ? .5 : 1), 0, 0, 7); m.fill(); } this.capas.lunares = lu;
  }
  arco(g, x, y, w, h) { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, PI, 0); g.lineTo(x + w, y + h); g.closePath(); }

  // ---------- cada cuadro ----------
  pinta(e, dt) {
    this.t += dt; const L = this.L, g = this.g, W = L.W, H = L.H; this.fondo(e.ciudad); g.setTransform(this.q, 0, 0, this.q, 0, 0);
    const sur = e.ciudad == 'sevilla', dia = suave((e.alto + .06) / .2), oro = dia * (1 - suave((e.alto - .12) / .3)), noche = 1 - dia, soleado = suave((e.alto - .3) / .05) * (sur ? 1 : .55);
    // el cielo
    const sky = g.createLinearGradient(0, 0, 0, L.techo + 20), arriba = mezcla(mezcla([22, 30, 62], sur ? [70, 140, 214] : [128, 150, 170], dia), [190, 110, 80], oro * .5), abajo = mezcla(mezcla([46, 52, 90], sur ? [190, 220, 240] : [196, 204, 208], dia), [250, 190, 120], oro * .8);
    sky.addColorStop(0, rgb(arriba)); sky.addColorStop(1, rgb(abajo)); g.fillStyle = sky; g.fillRect(0, 0, W, L.techo + 20);
    // el sol cruza el cielo de izquierda a derecha; de noche, estrellas
    if (e.alto > -.05) { const sx = W * (.08 + .84 * e.diaFrac), sy = L.techo * (1.1 - .95 * min(1, e.alto / 1.1)) + 6; const sg = g.createRadialGradient(sx, sy, 0, sx, sy, 60); sg.addColorStop(0, `rgba(255,250,225,${.95 * dia})`); sg.addColorStop(.2, `rgba(255,236,170,${.6 * dia})`); sg.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = sg; g.fillRect(sx - 60, sy - 60, 120, 120); }
    if (noche > .1) { semilla = 5; g.fillStyle = `rgba(255,255,240,${noche * .8})`; for (let k = 0; k < 40; k++) { const x = az() * W, y = az() * L.techo; g.fillRect(x, y, 1.3, 1.3); } }
    if (!sur) { semilla = 3; for (let k = 0; k < 7; k++) { const x = ((az() * W * 1.6 + e.hora * 40) % (W * 1.6)) - W * .3, y = az() * L.techo * .9, s = 40 + az() * 60; g.fillStyle = `rgba(${mezcla([60, 64, 80], [236, 238, 240], dia).join(',')},.7)`; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + i * s * .35, y + sin(i * 2) * 6, s * .4, s * .2, 0, 0, 7); g.fill(); } } }
    g.drawImage(this.capas.fondo, 0, 0, W, H);
    this.puerta(g, e.puerta, sur);
    // los botijos van antes de la luz, para que les dé el sol y anochezca también sobre ellos (el que se lleva, el último); sus etiquetas, al final y escalonadas si se pisan
    const xs = e.botijos.map((b, i) => [this.X(b.x) + (i == 0 ? this.amago * L.r * .3 : 0), i]).sort((a, b) => a[0] - b[0]); this.nivel = []; let ant = -1e9, nv = 0; for (const [x, i] of xs) { nv = x - ant < 96 ? 1 - nv : 0; this.nivel[i] = nv; ant = x; }
    this.etiquetas = []; const orden = e.botijos.map((b, i) => i).sort((a, b) => (a == e.lleva) - (b == e.lleva)); for (const i of orden) this.botijo(g, e, i, soleado, dia);
    if (e.echa != null) this.cantaro(g, e);
    if (e.bebe) this.chorro(g, e);
    // la luz: el sol cae sobre lo que no tapa la parra; la sombra, más fría. Al atardecer, todo dorado; de noche, azul
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = rgb(mezcla(mezcla([70, 80, 130], [255, 255, 255], dia), [255, 200, 150], oro * .6)); g.fillRect(0, L.techo - 20, W, H); g.fillStyle = `rgba(150,170,210,${.22 * dia})`; g.fillRect(0, L.techo - 20, soleado > 0 ? L.parra : W, H); g.restore();
    if (soleado > 0) { g.save(); g.globalCompositeOperation = 'soft-light'; const sg = g.createLinearGradient(L.parra - L.r * .5, 0, L.parra + L.r * .5, 0); sg.addColorStop(0, 'rgba(255,220,160,0)'); sg.addColorStop(1, `rgba(255,214,150,${.75 * soleado})`); g.fillStyle = sg; g.fillRect(L.parra - L.r * .5, L.techo - 20, W, H); g.restore(); g.save(); g.globalAlpha = .55 * soleado; g.globalCompositeOperation = 'screen'; g.drawImage(this.capas.lunares, 0, 0, W, H); g.restore(); }
    g.save(); g.globalAlpha = 1; g.drawImage(this.capas.parra, 0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = rgb(mezcla([60, 70, 120], [255, 255, 255], dia)); g.fillRect(0, 0, L.parra + L.r, L.techo + L.r * 2.5); g.restore();
    if (noche > .05) { const fx = L.puerta.x + L.puerta.w + L.r * .5, fy = L.puerta.y + L.r * .3, fg = g.createRadialGradient(fx, fy, 2, fx, fy, L.r * 4); fg.addColorStop(0, `rgba(255,210,130,${.55 * noche})`); fg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = fg; g.fillRect(fx - L.r * 4, fy - L.r * 4, L.r * 8, L.r * 8); g.fillStyle = `rgba(255,230,170,${noche})`; g.beginPath(); g.arc(fx, fy, L.r * .12, 0, 7); g.fill(); }
    // encima de todo, lo que hay que poder leer: el calor que va y viene, el termómetro, la gráfica y las etiquetas
    this.particulas(g, dt, e.calma); this.termometro(g, e); this.grafica(g, e); for (const f of this.etiquetas) f();
  }

  puerta(g, a, sur) {
    const p = this.L.puerta, w = p.w * (1 - .82 * a), sombra = .35 * a; g.save(); this.arco(g, p.x, p.y, p.w, p.h); g.clip();
    g.fillStyle = sur ? '#3f6b4a' : '#5b3a26'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + w, p.y + p.h * .03 * a); g.lineTo(p.x + w, p.y + p.h * (1 - .02 * a)); g.lineTo(p.x, p.y + p.h); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1.5; for (let i = 1; i < 5; i++) { const x = p.x + w * i / 5; g.beginPath(); g.moveTo(x, p.y); g.lineTo(x, p.y + p.h); g.stroke(); }
    g.fillStyle = `rgba(0,0,0,${sombra})`; g.fillRect(p.x, p.y, w, p.h); g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(p.x + w * .82, p.y + p.h * .55, max(2, p.w * .035), 0, 7); g.fill(); g.restore();
  }

  termometro(g, e) {
    const L = this.L, t = L.term, x = t.x, y = t.y, h = t.h, w = max(20, h * .17), lo = 10, hi = 50, f = T => y + h * .88 - (T - lo) / (hi - lo) * h * .76;
    g.save(); g.fillStyle = 'rgba(40,30,20,.25)'; redondo(g, x + 3, y + 4, w, h, w * .3); g.fill(); g.fillStyle = '#f7f2e6'; redondo(g, x, y, w, h, w * .3); g.fill(); g.strokeStyle = '#2d5aa0'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = '#555'; g.lineWidth = 1; g.font = `600 ${max(8, w * .3)}px system-ui,sans-serif`; g.fillStyle = '#555'; g.textAlign = 'right'; for (let T = lo; T <= hi; T += 5) { const yy = f(T); g.beginPath(); g.moveTo(x + w * .62, yy); g.lineTo(x + w * (T % 10 ? .74 : .82), yy); g.stroke(); if (!(T % 20) && w > 26) g.fillText(T, x + w * .42, yy + 3); }
    const cx = x + w * .5, tubo = max(3, w * .14); g.fillStyle = '#e8eef2'; redondo(g, cx - tubo / 2, y + h * .08, tubo, h * .8, tubo / 2); g.fill(); g.fillStyle = COLOR.aire; g.fillRect(cx - tubo * .3, f(e.aire), tubo * .6, y + h * .88 - f(e.aire)); g.beginPath(); g.arc(cx, y + h * .9, tubo * 1.1, 0, 7); g.fill(); g.restore();
    this.etiqueta(g, x + w + 6, y + h * .3, [`Aire ${grados(e.aire)}`, `humedad ${round(e.humedad * 100)} %`], COLOR.aire, 'izq');
  }

  // una etiqueta en píldora: la primera línea grande; donde: izq (empieza en x), centro
  etiqueta(g, x, y, lineas, fondo, donde = 'centro', claro = false) {
    const L = this.L, s = L.ancho ? 15 : 14; g.save(); g.font = `700 ${s}px system-ui,sans-serif`; const w0 = g.measureText(lineas[0]).width; g.font = `500 ${s * .78}px system-ui,sans-serif`; const w1 = lineas[1] ? g.measureText(lineas[1]).width : 0, w = max(w0, w1) + 16, h = s * 1.5 + (lineas[1] ? s * .95 : 0);
    let x0 = donde == 'izq' ? x : x - w / 2; x0 = max(4, min(L.W - w - 4, x0)); g.fillStyle = 'rgba(30,20,10,.25)'; redondo(g, x0 + 1, y + 2, w, h, 9); g.fill(); g.fillStyle = claro ? 'rgba(250,246,236,.92)' : fondo; redondo(g, x0, y, w, h, 9); g.fill();
    g.fillStyle = claro ? '#5a4a3a' : '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `700 ${s}px system-ui,sans-serif`; g.fillText(lineas[0], x0 + 8, y + s * 1.12); if (lineas[1]) { g.font = `500 ${s * .78}px system-ui,sans-serif`; g.globalAlpha = .92; g.fillText(lineas[1], x0 + 8, y + s * 1.12 + s * .95); } g.restore(); return { x: x0, y, w, h };
  }

  grafica(g, e) {
    const { x, y, w, h } = this.L.graf, s = this.L.ancho ? 12 : 11; g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,30,20,.22)'; g.fillRect(3, 4, w, h); g.fillStyle = '#f8f1de'; g.fillRect(0, 0, w, h); brocha(g, 0, 0, w, h, [[200, 180, 140]], 18, 20, 0, .08);
    g.fillStyle = '#a33'; g.beginPath(); g.arc(w / 2, 6, 3.5, 0, 7); g.fill();
    g.font = `700 ${s + 1}px system-ui,sans-serif`; g.fillStyle = '#3a2c20'; g.textAlign = 'left'; g.fillText(`${e.nombre} · ${hora(e.hora)}`, 8, s + 6);
    const px = 26, py = s + 14, pw = w - px - 8, ph = h - py - s - 6, H = e.historia, ahora = e.tiempo, largo = min(12, max(3, Math.ceil((ahora - (H[0]?.t ?? ahora)) / 3600 + .5))) * 3600, desde = ahora - largo;
    let lo = 1e9, hi = -1e9; for (const p of H) if (p.t >= desde) { lo = min(lo, p.aire); hi = max(hi, p.aire); for (const T of p.b) if (T != null) { lo = min(lo, T); hi = max(hi, T); } } if (e.fin) { lo = min(lo, e.bulbo); hi = max(hi, e.bulbo); }
    if (lo > hi) { lo = e.aire - 5; hi = e.aire + 5; } lo = floor((lo - 1) / 5) * 5; hi = Math.ceil((hi + 1) / 5) * 5; if (hi - lo < 10) hi = lo + 10;
    const X = t => px + (t - desde) / largo * pw, Y = T => py + ph - (T - lo) / (hi - lo) * ph;
    g.strokeStyle = 'rgba(90,70,50,.18)'; g.lineWidth = 1; g.fillStyle = 'rgba(70,55,40,.75)'; g.font = `500 ${s - 1}px system-ui,sans-serif`; g.textAlign = 'right';
    const paso = ph < 70 ? 10 : 5; for (let T = lo; T <= hi; T += 5) { g.beginPath(); g.moveTo(px, Y(T)); g.lineTo(px + pw, Y(T)); g.stroke(); if (!((T - lo) % 10) || hi - lo <= 15 && paso == 5) g.fillText(`${T}°`, px - 3, Y(T) + 3); }
    g.textAlign = 'center'; const h0 = e.hora - largo / 3600, cada = largo > 6 * 3600 ? 3 : 1; for (let k = Math.ceil(h0 / cada) * cada; k <= e.hora; k += cada) { const t = ahora - (e.hora - k) * 3600, xx = X(t); g.beginPath(); g.moveTo(xx, py); g.lineTo(xx, py + ph); g.stroke(); g.fillText(`${((k % 24) + 24) % 24}h`, xx, py + ph + s); }
    g.save(); g.beginPath(); g.rect(px, py - 2, pw, ph + 4); g.clip();
    // el hueco entre el aire y el botijo de barro, sombreado: es lo que ha conseguido
    const linea = (f, color, ancho, raya) => { g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(raya || []); g.beginPath(); let dentro = false; for (const p of H) { if (p.t < desde - 600) continue; const v = f(p); if (v == null) { dentro = false; continue; } if (!dentro) g.moveTo(X(p.t), Y(v)); else g.lineTo(X(p.t), Y(v)); dentro = true; } g.stroke(); g.setLineDash([]); };
    g.fillStyle = 'rgba(43,103,166,.12)'; let abierto = false; const tramo = []; for (const p of H) if (p.t >= desde - 600 && p.b[0] != null) tramo.push(p); if (tramo.length > 1) { g.beginPath(); tramo.forEach((p, i) => i ? g.lineTo(X(p.t), Y(p.aire)) : g.moveTo(X(p.t), Y(p.aire))); for (let i = tramo.length - 1; i >= 0; i--) g.lineTo(X(tramo[i].t), Y(tramo[i].b[0])); g.fill(); abierto = true; }
    if (e.fin) linea(p => p.bulbo, COLOR.bulbo, 1.5, [4, 3]);
    linea(p => p.aire, COLOR.aire, 2.4); ['barro', 'vidriado', 'pintado'].forEach((n, i) => linea(p => p.b[i], COLOR[n], 2.4));
    g.restore(); if (e.fin) { g.fillStyle = COLOR.bulbo; g.textAlign = 'right'; g.font = `600 ${s - 1}px system-ui,sans-serif`; g.fillText('bulbo húmedo', px + pw - 2, min(py + ph - 2, Y(e.bulbo) + s)); }
    g.restore();
  }

  // ---------- un botijo ----------
  botijo(g, e, i, soleado, dia) {
    const L = this.L, b = e.botijos[i], r = L.r, beb = e.bebe && e.bebe.i == i ? e.bebe : null; let [cx, cy] = this.centro(b), giro = 0;
    if (i == 0) cx += this.amago * r * .3;
    if (e.lleva == i) cy -= r * .18;
    if (beb) { const k = suave(beb.alza); cx += (L.W / 2 - cx) * k; cy += (L.libre.t + L.alto * .42 - cy) * k; giro = 1.0 * suave(beb.inclina); }
    // la sombra en el suelo: al sol, marcada y hacia un lado
    const al = b.x > PARRA - .02 && soleado > 0 ? soleado : 0; g.fillStyle = `rgba(40,20,10,${.18 + .22 * al})`; g.beginPath(); g.ellipse(this.X(b.x) + (beb ? 0 : al * r * .5 * (e.diaFrac - .5) * -2), L.base + r * .05, r * (1 + al * .3), r * .2, 0, 0, 7); g.fill();
    g.save(); g.translate(cx, cy); g.rotate(giro);
    const clase = b.clase, luzX = -r * .35, luzY = -r * .45;
    const cuerpo = (G = g) => { G.beginPath(); G.ellipse(0, 0, r, r * .96, 0, 0, 7); };
    const colores = { barro: ['#e7b486', '#c07a4c', '#7e4328'], vidriado: ['#86c495', '#2f7d4c', '#12391f'], pintado: ['#fbf5e6', '#e4d6b8', '#9b8a6c'] }[clase];
    const tierra = (x0, y0, x1, y1) => { const gr = g.createRadialGradient(luzX, luzY, r * .1, 0, 0, r * 1.15); gr.addColorStop(0, colores[0]); gr.addColorStop(.55, colores[1]); gr.addColorStop(1, colores[2]); return gr; };
    // el asa por detrás, luego el pie, el cuerpo, la boca y el pitorro
    g.lineCap = 'round'; g.strokeStyle = colores[2]; g.lineWidth = r * .2; g.beginPath(); g.moveTo(-r * .42, -r * .78); g.bezierCurveTo(-r * .38, -r * 1.95, r * .38, -r * 1.95, r * .42, -r * .78); g.stroke(); g.strokeStyle = colores[1]; g.lineWidth = r * .13; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = r * .03; g.stroke();
    g.fillStyle = colores[2]; g.beginPath(); g.ellipse(0, r * .9, r * .42, r * .12, 0, 0, 7); g.fill();
    g.fillStyle = tierra(); cuerpo(); g.fill();
    g.save(); cuerpo(); g.clip();
    if (clase == 'barro') {
      const m = b.mojado; if (m > 0) { const yl = r * .96 - m * 2 * r * .96, gr = g.createLinearGradient(0, yl - r * .1, 0, yl + r * .12); gr.addColorStop(0, 'rgba(92,44,22,0)'); gr.addColorStop(1, 'rgba(92,44,22,.5)'); g.fillStyle = gr; g.fillRect(-r, yl - r * .1, 2 * r, 2 * r); }
      this.perlas(g, i, r, b.mojado, e.calma);
    } else if (clase == 'pintado') { g.fillStyle = '#d9a426'; g.fillRect(-r, -r * .1, 2 * r, r * .1); g.fillStyle = '#2d5aa0'; g.fillRect(-r, r * .05, 2 * r, r * .05); for (const [fx, fy, s] of [[-.45, -.45, .22], [.2, -.55, .18], [-.05, .45, .24], [.55, .35, .16], [-.6, .3, .14]]) { g.save(); g.translate(fx * r, fy * r); g.fillStyle = '#2d5aa0'; for (let k = 0; k < 5; k++) { g.rotate(PI * .4); g.beginPath(); g.ellipse(0, -s * r * .55, s * r * .22, s * r * .42, 0, 0, 7); g.fill(); } g.fillStyle = '#d9a426'; g.beginPath(); g.arc(0, 0, s * r * .22, 0, 7); g.fill(); g.restore(); } g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(luzX, luzY, r * .5, r * .3, -.5, 0, 7); g.fill(); }
    else { const br = g.createRadialGradient(luzX, luzY, 0, luzX, luzY, r * .5); br.addColorStop(0, 'rgba(255,255,255,.85)'); br.addColorStop(.25, 'rgba(255,255,255,.25)'); br.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = br; g.fillRect(-r, -r, 2 * r, 2 * r); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = r * .05; g.beginPath(); g.arc(0, 0, r * .8, PI * .15, PI * .5); g.stroke(); }
    g.restore();
    // la boca, arriba a la izquierda, con el termómetro metido; el pitorro, a la derecha
    g.fillStyle = colores[1]; g.beginPath(); g.moveTo(-r * .6, -r * .72); g.lineTo(-r * .66, -r * 1.12); g.lineTo(-r * .3, -r * 1.12); g.lineTo(-r * .26, -r * .86); g.fill(); g.fillStyle = colores[2]; g.beginPath(); g.ellipse(-r * .48, -r * 1.12, r * .2, r * .07, 0, 0, 7); g.fill(); g.fillStyle = '#1c120c'; g.beginPath(); g.ellipse(-r * .48, -r * 1.12, r * .13, r * .04, 0, 0, 7); g.fill();
    g.fillStyle = colores[1]; g.beginPath(); g.moveTo(r * .3, -r * .82); g.lineTo(r * .86, -r * 1.42); g.lineTo(r * .93, -r * 1.36); g.lineTo(r * .6, -r * .66); g.fill(); g.fillStyle = colores[2]; g.beginPath(); g.arc(r * .895, -r * 1.39, r * .05, 0, 7); g.fill();
    if (b.litros > 0) { const tx = -r * .48, t0 = -r * 1.1, t1 = -r * 1.95, k = min(1, max(0, (b.T - 10) / 40)); g.fillStyle = 'rgba(235,242,246,.92)'; redondo(g, tx - r * .045, t1, r * .09, t0 - t1, r * .045); g.fill(); g.fillStyle = COLOR[clase]; g.fillRect(tx - r * .02, t0 - (t0 - t1) * k, r * .04, (t0 - t1) * k); }
    g.restore();
    if (!beb && !(e.echa == i && e.echaK > .1)) { const T = b.T, ly = cy - r * 2.55 - (this.nivel?.[i] || 0) * (L.ancho ? 15 : 14) * 2.6; const lin = [`Agua ${grados(T)}`, b.litros < 3.15 ? `${b.litros.toFixed(1).replace('.', ',')} l` : null].filter(Boolean); this.etiquetas.push(b.litros > 0 ? () => this.etiqueta(g, cx, ly, lin, COLOR[clase]) : () => this.etiqueta(g, cx, ly + r * .2, ['vacío'], '#fff', 'centro', true)); }
  }

  // ---------- el sudor: perlas en lo mojado; al secarse, cada una suelta una voluta de calor ----------
  perlas(g, i, r, mojado, calma) {
    const P = this.gotas[i], quiere = round(16 * mojado); while (P.length < quiere) P.push(this.perla(mojado)); while (P.length > quiere) P.pop();
    for (const p of P) { const s = r * .05 * min(1, p.t * 1.5) * p.s; if (s <= .2) continue; g.fillStyle = 'rgba(70,32,16,.45)'; g.beginPath(); g.arc(p.u * r, p.v * r + s * .3, s, 0, 7); g.fill(); g.fillStyle = 'rgba(200,226,236,.75)'; g.beginPath(); g.arc(p.u * r, p.v * r, s, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(p.u * r - s * .35, p.v * r - s * .35, s * .35, 0, 7); g.fill(); }
  }
  perla(m) { for (;;) { const u = (Math.random() * 2 - 1) * .9, v = .96 - Math.random() * m * 1.9; if (u * u + v * v < .82) return { u, v, t: 0, s: .7 + Math.random() * .6 }; } }
  // Una gota que se seca en el botijo i (centro cx, cy): suelta su voluta
  seca(i, cx, cy, mojado) { const P = this.gotas[i], r = this.L.r; if (!P.length) return; const k = floor(Math.random() * P.length), p = P[k]; this.volutas.push({ x: cx + p.u * r, y: cy + p.v * r, t: 0, vida: 1.5 + Math.random() * .6, lado: p.u < 0 ? -1 : 1, f: Math.random() * 6 }); P[k] = this.perla(mojado); }
  // Calor que entra: una mota que llega de fuera (del sol, si le da) hasta el barro
  entra(cx, cy, sol) { const r = this.L.r, a = sol ? -PI / 2 + (Math.random() - .5) * 1.6 : Math.random() * PI * 2, d = r * (2 + Math.random()), b = a + (Math.random() - .5) * .6; this.motas.push({ x0: cx + cos(a) * d, y0: cy + sin(a) * d * .8, x1: cx + cos(b) * r * .92, y1: cy + sin(b) * r * .9, t: 0, vida: .8 + Math.random() * .4, sol }); }
  particulas(g, dt, calma) {
    for (const P of this.gotas) for (const p of P) p.t += dt;
    if (calma) { this.volutas.length = 0; this.motas.length = 0; return; }
    const r = this.L.r; g.save(); g.lineCap = 'round';
    this.volutas = this.volutas.filter(v => (v.t += dt) < v.vida); for (const v of this.volutas) { const k = v.t / v.vida, a = (1 - k) * min(1, k * 6); g.beginPath(); for (let j = 0; j <= 10; j++) { const s = j / 10, yy = v.y - (k * 1.9 + s * .6) * r, xx = v.x + v.lado * (k * .55 + s * .1) * r + sin(v.f + k * 4 + s * 5) * r * .16 * (k + s * .6); j ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.strokeStyle = `rgba(255,120,50,${.22 * a})`; g.lineWidth = r * .2; g.stroke(); g.strokeStyle = `rgba(226,74,30,${.85 * a})`; g.lineWidth = r * .075 * (1 - k * .4); g.stroke(); g.strokeStyle = `rgba(255,214,150,${.7 * a})`; g.lineWidth = r * .025; g.stroke(); }
    this.motas = this.motas.filter(m => (m.t += dt) < m.vida); for (const m of this.motas) { const k = suave(m.t / m.vida), x = m.x0 + (m.x1 - m.x0) * k, y = m.y0 + (m.y1 - m.y0) * k, a = min(1, m.t * 5) * (k > .92 ? (1 - k) / .08 : 1); g.fillStyle = m.sol ? `rgba(255,214,90,${.95 * a})` : `rgba(255,140,60,${.9 * a})`; g.beginPath(); g.arc(x, y, r * .06, 0, 7); g.fill(); g.strokeStyle = m.sol ? `rgba(255,226,140,${.35 * a})` : `rgba(255,170,100,${.3 * a})`; g.lineWidth = r * .03; g.beginPath(); g.moveTo(x, y); g.lineTo(x - (m.x1 - m.x0) * .12, y - (m.y1 - m.y0) * .12); g.stroke(); }
    g.restore();
  }

  // el cántaro que llena el botijo, inclinado sobre la boca, y su chorro
  cantaro(g, e) {
    const L = this.L, r = L.r, b = e.botijos[e.echa], [cx, cy] = this.centro(b), bx = cx - r * .48, by = cy - r * 1.12, k = suave(e.echaK); if (k <= 0) return; const ox = bx - r * 1.15, oy = by - r * 1.75 - (1 - k) * r * .6, S = 1.45;
    g.save(); g.globalAlpha = k; g.translate(ox, oy); g.rotate(.85 * k); g.scale(S, S);
    const gr = g.createRadialGradient(-r * .2, -r * .25, r * .1, 0, 0, r * .8); gr.addColorStop(0, '#e9b68a'); gr.addColorStop(.6, '#b8693e'); gr.addColorStop(1, '#6d3820'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r * .62, r * .7, 0, 0, 7); g.fill();
    g.fillStyle = '#9a5532'; g.beginPath(); g.moveTo(r * .22, -r * .6); g.lineTo(r * .3, -r * .95); g.lineTo(r * .62, -r * 1.0); g.lineTo(r * .48, -r * .55); g.fill(); g.restore();
    if (e.echaK > .9) { const lx = ox + (cos(.85) * r * .55 - sin(.85) * -r * .98) * S, ly = oy + (sin(.85) * r * .55 + cos(.85) * -r * .98) * S; g.strokeStyle = 'rgba(190,222,240,.9)'; g.lineWidth = r * .07; g.lineCap = 'round'; g.beginPath(); g.moveTo(lx, ly); g.quadraticCurveTo(lx + r * .15, (ly + by) / 2, bx, by); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = r * .02; g.stroke(); }
  }
  // el chorro del pitorro, que cae hacia quien mira
  chorro(g, e) {
    const L = this.L, r = L.r, beb = e.bebe; if (beb.chorro <= 0) return; const b = e.botijos[beb.i], k = suave(beb.alza), [x0, y0] = this.centro(b), cx = x0 + (L.W / 2 - x0) * k, cy = y0 + (L.libre.t + L.alto * .42 - y0) * k, a = 1.0 * suave(beb.inclina);
    const tx = cx + cos(a) * r * .9 - sin(a) * -r * 1.4, ty = cy + sin(a) * r * .9 + cos(a) * -r * 1.4, fx = L.W * .5 + sin(this.t * 3) * 4, fy = L.H + 10;
    g.save(); g.lineCap = 'round'; g.strokeStyle = `rgba(190,224,244,${.85 * beb.chorro})`; g.lineWidth = r * .09; g.beginPath(); g.moveTo(tx, ty); g.bezierCurveTo(tx + r * .9, ty + r * .1, fx + r * .5, (ty + fy) / 2, fx, fy); g.stroke(); g.strokeStyle = `rgba(255,255,255,${.6 * beb.chorro})`; g.lineWidth = r * .025; g.stroke();
    for (let j = 0; j < 6; j++) { const s = ((this.t * 1.7 + j / 6) % 1), u = 1 - s, px = u * u * u * tx + 3 * u * u * s * (tx + r * .9) + 3 * u * s * s * (fx + r * .5) + s * s * s * fx, py = u * u * u * ty + 3 * u * u * s * (ty + r * .1) + 3 * u * s * s * ((ty + fy) / 2) + s * s * s * fy; g.fillStyle = `rgba(230,246,255,${.8 * beb.chorro})`; g.beginPath(); g.arc(px + sin(j * 7) * r * .08, py, r * .035, 0, 7); g.fill(); }
    g.restore();
  }
}
