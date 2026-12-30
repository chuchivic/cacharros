// El patio pintado, en un lienzo 2D. No sabe nada de física: se le da el estado y lo pinta.
// Manda el botijo de delante, grande y cortado por la mitad: por fuera suda; por dentro se ve el agua, de su color, y el calor que lleva,
// en motas rojas. Cada gota que se seca saca una mota a través del barro; las que entran vienen del aire y del sol.
// Arriba, un panel con los dos termómetros juntos (aire y agua) y su historia, a la misma escala. Los otros botijos esperan en una hornacina.
// Lo que no cambia (pared, suelo, puerta, parra) se pinta una vez por ciudad y tamaño.
import { PARRA, R } from './fisica.js';
const { PI, sin, cos, min, max, abs, hypot, sqrt, floor, round, random } = Math;
export const suave = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
let semilla = 11; const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
export const COLOR = { aire: '#c8402a', agua: '#2b67a6', bulbo: '#6b7684' };
// El agua del color de su temperatura: azul hondo fresca y cada vez más pálido hasta 35; solo muy caliente, rosada.
// Siempre parece agua: lo caliente lo dicen las motas.
const ESCALA = [[18, [28, 92, 190]], [24, [52, 138, 214]], [29, [116, 184, 232]], [35, [178, 216, 240]], [39, [232, 214, 226]], [46, [246, 168, 148]]];
export function colorAgua(T) { if (T <= ESCALA[0][0]) return ESCALA[0][1]; for (let i = 1; i < ESCALA.length; i++) { const [t1, c1] = ESCALA[i], [t0, c0] = ESCALA[i - 1]; if (T <= t1) return mezcla(c0, c1, (T - t0) / (t1 - t0)); } return ESCALA[ESCALA.length - 1][1]; }
export const grados = T => `${T.toFixed(1).replace('.', ',')}°`;
const hora = h => { h = ((h % 24) + 24) % 24; const m = round(h * 60) % 1440; return `${floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, w | 0); c.height = max(1, h | 0); return c; };
function brocha(g, x, y, w, h, colores, n, tam, ang = 0, alfa = .12) { for (let i = 0; i < n; i++) { const c = colores[floor(az() * colores.length)], px = x + az() * w, py = y + az() * h, l = tam * (.5 + az()), a = ang + (az() - .5) * .7; g.strokeStyle = rgb(c, alfa * (.5 + az())); g.lineWidth = tam * (.18 + az() * .3); g.lineCap = 'round'; g.beginPath(); g.moveTo(px - cos(a) * l / 2, py - sin(a) * l / 2); g.quadraticCurveTo(px + (az() - .5) * l * .3, py + (az() - .5) * l * .3, px + cos(a) * l / 2, py + sin(a) * l / 2); g.stroke(); } }
const redondo = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
const PIEL = { barro: ['#e7b486', '#c07a4c', '#7e4328'], vidriado: ['#86c495', '#2f7d4c', '#12391f'], pintado: ['#fbf5e6', '#e4d6b8', '#9b8a6c'] };
const HUECO = .86; // radio de dentro del botijo cortado, en radios de fuera: la pared se pinta más gorda de lo que es, para que se vea

export class Escena {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); if (!this.g) throw new Error('sin 2d'); this.capas = {}; this.motas = []; this.viajes = []; this.perlas = []; this.amago = 0; this.t = 0; this.etiquetas = []; this.rotulos = { sale: 0, entra: 0 }; }

  // ---------- dónde va cada cosa ----------
  mide(W, H, libre) {
    const q = min(2, devicePixelRatio || 1), cv = this.cv; if (cv.width != round(W * q) || cv.height != round(H * q)) { cv.width = round(W * q); cv.height = round(H * q); }
    this.q = q; const alto = max(200, libre.b - libre.t), ancho = W / H > 1.15, L = { W, H, libre, alto, ancho };
    if (ancho) { const pw = min(W * .42, 520); L.panel = { x: W - pw - max(12, W * .025), y: libre.t + 4, w: pw, h: min(max(alto * .5, min(alto * .9, 170)), 290, pw * .62) }; L.r = min(alto * .3, W * .1, 110); }
    else { // de alto caben la hornacina y el botijo; si aprieta, la hornacina baja hasta su hombro y queda detrás. Si aún no cabe (pantalla baja con la explicación abierta), el panel se queda en una fila con dos barras
      const sobra = libre.b - libre.t - 24; let ph = max(150, min(alto * .32, 230, (W - 20) * .6)), r = min(W * .23, (sobra - ph) / 3.4, 100); if (r < 52) { ph = 94; r = min(W * .23, (sobra - ph) / 3.4, 100); }
      L.panel = { x: 10, y: libre.t + 2, w: W - 20, h: ph }; L.r = r; }
    L.base = libre.b - L.r * .18; L.suelo = L.base - L.r * 1.1; L.techo = max(8, min(libre.t - 26, H * .13)); L.margen = L.r * 1.2;
    const arriba = ancho ? libre.t + 20 : L.panel.y + L.panel.h + 10; L.puerta = { x: max(6, W * .02), w: min(W * .17, L.r * 1.25) }; L.puerta.h = max(L.r * 1.6, min(L.r * 3.1, L.suelo - arriba)); L.puerta.y = L.suelo - L.puerta.h;
    // la hornacina con los otros dos botijos, en la pared, a la derecha
    L.rp = min(L.r * .42, 40); const hw = L.rp * 5, hh = L.rp * 3.3; L.horn = { w: hw, h: hh, x: ancho ? L.panel.x + L.panel.w - hw - 6 : W - hw - 12 };
    if (!ancho) L.horn.y = max(L.panel.y + L.panel.h + (L.rp < 23 ? 30 : 10), L.base - L.r * 3 - hh); // encima del asa, o hasta el hombro si no cabe
    else if (L.panel.y + L.panel.h + 16 + hh < L.suelo - 4) L.horn.y = L.panel.y + L.panel.h + 16; // debajo del panel
    else { L.horn.x = L.panel.x - hw - 16; L.horn.y = min(L.panel.y + L.panel.h, L.suelo - 6) - hh; } // al lado, en la pared
    // por dónde anda el de delante: de lado a lado; tumbado, hasta la hornacina
    L.x0 = L.margen; L.x1 = ancho ? min(W - L.margen, L.horn.x - L.r) : W - L.margen; L.parra = L.x0 + PARRA * (L.x1 - L.x0);
    L.hueco = [L.horn.x + hw * .28, L.horn.x + hw * .72];
    this.L = L;
  }
  X(x) { const L = this.L; return L.x0 + x * (L.x1 - L.x0); }
  x(px) { const L = this.L; return (px - L.x0) / (L.x1 - L.x0); }
  centro(b) { return [this.X(b.x) + this.amago * this.L.r * .3, this.L.base - this.L.r]; }
  enFrente(px, py, b) { const [cx, cy] = this.centro(b), r = this.L.r; return hypot(px - cx, (py - cy) * .85) < r * 1.25 || abs(px - cx) < r * .8 && py < cy && py > cy - r * 1.9; }
  enCuerpo(px, py, b) { const [cx, cy] = this.centro(b); return hypot(px - cx, py - cy) < this.L.r * 1.02; } // el asa y el pitorro no tapan lo de detrás
  enHornacina(px, py) { const h = this.L.horn; if (px < h.x - 6 || px > h.x + h.w + 6 || py < h.y - 30 || py > h.y + h.h + 6) return -1; return px < h.x + h.w / 2 ? 0 : 1; }
  enPuerta(px, py) { const p = this.L.puerta; return px > p.x - 8 && px < p.x + p.w + 8 && py > p.y - 8 && py < p.y + p.h; }

  // ---------- lo que no cambia ----------
  fondo(ciudad) {
    const L = this.L, clave = `${ciudad}|${L.W}x${L.H}|${this.q}|${L.libre.t | 0}|${L.libre.b | 0}`; if (this.capas.clave == clave) return; semilla = ciudad == 'sevilla' ? 11 : 29;
    const q = this.q, W = L.W, H = L.H, f = lienzo(W * q, H * q), g = f.getContext('2d'); g.scale(q, q); const sur = ciudad == 'sevilla', p = L.puerta, hn = L.horn;
    // la pared: cal en Sevilla, sillería en Bilbao
    if (sur) { g.fillStyle = '#efe6d2'; g.fillRect(0, L.techo, W, L.suelo - L.techo); brocha(g, 0, L.techo, W, L.suelo - L.techo, [[255, 252, 240], [214, 200, 172], [236, 222, 196]], (W * (L.suelo - L.techo)) / 260 | 0, 34, 0, .16); }
    else { g.fillStyle = '#b9ab92'; g.fillRect(0, L.techo, W, L.suelo - L.techo); const fh = L.r * .5; for (let y = L.techo, j = 0; y < L.suelo; y += fh, j++) for (let x = -(j % 2) * fh, i = 0; x < W; x += fh * 1.9, i++) { const t = az(); g.fillStyle = `hsl(${32 + t * 14} ${14 + t * 12}% ${56 + t * 14}%)`; g.fillRect(x + 1.5, y + 1.5, fh * 1.9 - 3, fh - 3); brocha(g, x, y, fh * 1.9, fh, [[90, 80, 66], [220, 210, 190]], 5, fh * .5, 0, .14); } }
    const tej = min(L.r * .3, 22); g.fillStyle = sur ? '#a8552e' : '#6f4a36'; g.fillRect(0, L.techo - tej * 1.1, W, tej * 1.3); for (let x = -tej; x < W + tej; x += tej * 1.05) { g.fillStyle = `hsl(${16 + az() * 10} ${48 + az() * 12}% ${sur ? 38 + az() * 12 : 30 + az() * 10}%)`; g.beginPath(); g.ellipse(x, L.techo - tej * .1, tej * .55, tej * .62, 0, 0, PI); g.fill(); }
    // el zócalo
    const zh = min((L.suelo - L.techo) * .16, L.r * .9), zy = L.suelo - zh, a = zh / 2;
    if (sur) for (let y = zy, j = 0; y < L.suelo - 1; y += a, j++) for (let x = 0, i = 0; x < W; x += a, i++) { g.fillStyle = (i + j) % 2 ? '#f3ecd8' : '#f6f1e2'; g.fillRect(x, y, a, a); g.save(); g.translate(x + a / 2, y + a / 2); g.fillStyle = '#2d5aa0'; for (let k = 0; k < 4; k++) { g.rotate(PI / 2); g.beginPath(); g.ellipse(0, -a * .27, a * .09, a * .18, 0, 0, 7); g.fill(); } g.fillStyle = '#e0a52b'; g.beginPath(); g.arc(0, 0, a * .1, 0, 7); g.fill(); g.restore(); g.strokeStyle = 'rgba(120,110,90,.5)'; g.lineWidth = 1; g.strokeRect(x, y, a, a); }
    else { g.fillStyle = '#8f8676'; g.fillRect(0, zy, W, zh); brocha(g, 0, zy, W, zh, [[60, 56, 50], [150, 145, 130], [70, 100, 60]], W / 4 | 0, 16, 0, .2); }
    // el suelo
    const sh = H - L.suelo; g.fillStyle = sur ? '#b7704c' : '#8d8a82'; g.fillRect(0, L.suelo, W, sh);
    for (let j = 0, y = L.suelo; y < H; j++) { const fila = L.r * (.3 + j * .1); for (let x = -((j % 2) * fila), i = 0; x < W + fila; x += fila * 1.7, i++) { const t = az(); g.fillStyle = sur ? `hsl(${14 + t * 10} ${44 + t * 14}% ${42 + t * 12}%)` : `hsl(${40 + t * 20} ${5 + t * 6}% ${50 + t * 10}%)`; g.fillRect(x + 1.2, y + 1.2, fila * 1.7 - 2.4, fila - 2.4); } y += fila; }
    const sg = g.createLinearGradient(0, L.suelo, 0, L.suelo + L.r * .6); sg.addColorStop(0, 'rgba(40,20,10,.35)'); sg.addColorStop(1, 'rgba(40,20,10,0)'); g.fillStyle = sg; g.fillRect(0, L.suelo, W, L.r * .6);
    // la puerta del zaguán: el hueco oscuro, con la calle al fondo, y su marco
    const zg = g.createLinearGradient(p.x, 0, p.x + p.w, 0); zg.addColorStop(0, '#2a1e16'); zg.addColorStop(.5, '#3b2c20'); zg.addColorStop(1, '#22180f'); g.fillStyle = zg; this.arco(g, p.x, p.y, p.w, p.h); g.fill();
    g.fillStyle = sur ? 'rgba(255,236,196,.85)' : 'rgba(214,224,226,.8)'; this.arco(g, p.x + p.w * .33, p.y + p.h * .3, p.w * .34, p.h * .7); g.fill();
    g.lineWidth = p.w * .09; g.strokeStyle = sur ? '#e8dcc0' : '#8a7f6c'; this.arco(g, p.x - p.w * .02, p.y - p.w * .02, p.w * 1.04, p.h + p.w * .02); g.stroke();
    if (sur) { g.lineWidth = p.w * .045; g.strokeStyle = '#2d5aa0'; g.setLineDash([p.w * .06, p.w * .04]); this.arco(g, p.x - p.w * .07, p.y - p.w * .07, p.w * 1.14, p.h + p.w * .07); g.stroke(); g.setLineDash([]); }
    // la hornacina: un hueco en la pared, a la sombra, con su repisa
    const hg = g.createLinearGradient(0, hn.y, 0, hn.y + hn.h); hg.addColorStop(0, sur ? '#a89878' : '#5e5446'); hg.addColorStop(1, sur ? '#cdbd9c' : '#7d715e'); g.fillStyle = hg; this.arco(g, hn.x, hn.y, hn.w, hn.h); g.fill();
    g.lineWidth = 5; g.strokeStyle = sur ? '#e9dec6' : '#8a7f6c'; this.arco(g, hn.x - 2, hn.y - 2, hn.w + 4, hn.h + 2); g.stroke(); g.fillStyle = sur ? '#c58b62' : '#6f665a'; g.fillRect(hn.x - 8, hn.y + hn.h - 2, hn.w + 16, 7); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(hn.x - 8, hn.y + hn.h + 5, hn.w + 16, 3);
    // macetas donde no estorban
    const mac = (x, y, s) => { g.fillStyle = sur ? '#2f5fa6' : '#9b5a3a'; g.beginPath(); g.moveTo(x - s * .5, y); g.lineTo(x + s * .5, y); g.lineTo(x + s * .38, y + s * .7); g.lineTo(x - s * .38, y + s * .7); g.fill(); for (let k = 0; k < 12; k++) { const a = PI + az() * PI, d = s * (.25 + az() * .5); g.fillStyle = `hsl(${105 + az() * 30} 40% ${24 + az() * 16}%)`; g.beginPath(); g.ellipse(x + cos(a) * d, y + sin(a) * d * .7, s * .16, s * .11, a, 0, 7); g.fill(); } for (let k = 0; k < (sur ? 6 : 3); k++) { const a = PI * (1.15 + az() * .7), d = s * (.3 + az() * .45); g.fillStyle = sur ? `hsl(${352 + az() * 14} 75% ${45 + az() * 12}%)` : `hsl(${215 + az() * 60} 45% ${62 + az() * 12}%)`; g.beginPath(); g.arc(x + cos(a) * d, y + sin(a) * d * .8 - s * .1, s * (sur ? .1 : .2), 0, 7); g.fill(); } };
    const s = min(L.r * .5, 34); for (const [x, y] of [[p.x + p.w + s * .9, p.y + s * .3], [hn.x - s * 1.1, hn.y + hn.h * .35]]) if (x > p.x + p.w + s * .5 && x < W - s * .5 && y > (L.ancho ? L.techo + s : L.panel.y + L.panel.h + s * .5) && y < zy - s) mac(x, y, s);
    this.capas.fondo = f; this.capas.clave = clave;
    // la parra, por delante de todo, arriba a la izquierda
    const pr = lienzo(W * q, H * q), h = pr.getContext('2d'); h.scale(q, q); const px = L.parra, top = L.techo - 10, u = min(L.r, 70);
    h.fillStyle = '#5a3a22'; for (const y of [top + u * .3, top + u * .9]) h.fillRect(-4, y, px + u * .3, u * .14); for (let x = u * .4; x < px; x += u * 1.6) h.fillRect(x, top, u * .13, u * 1.2);
    for (let k = 0; k < 130; k++) { const x = az() * (px + u * .2) - u * .2, y = top - u * .5 + az() ** 1.7 * u * 1.9, s2 = u * (.18 + az() * .24); h.fillStyle = `hsl(${88 + az() * 36} ${sur ? 42 + az() * 20 : 34 + az() * 16}% ${20 + az() * 22}%)`; h.save(); h.translate(x, y); h.rotate(az() * 7); h.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; h.ellipse(cos(a) * s2 * .35, sin(a) * s2 * .35, s2 * .45, s2 * .3, a, 0, 7); } h.fill(); h.restore(); }
    for (let k = 0; k < 6; k++) { const x = az() * px, y = top + u * (.7 + az() * .6); for (let i = 0; i < 8; i++) { h.fillStyle = `hsl(${sur ? 280 + az() * 20 : 95 + az() * 10} 35% ${30 + az() * 14}%)`; h.beginPath(); h.arc(x + (az() - .5) * u * .22, y + i * u * .055, u * .055, 0, 7); h.fill(); } }
    this.capas.parra = pr;
    const lu = lienzo(W * q, H * q), m = lu.getContext('2d'); m.scale(q, q); for (let k = 0; k < 60; k++) { const x = az() * px, y = L.techo + az() * (H - L.techo), s3 = L.r * (.05 + az() * .1) * (y > L.suelo ? 1.3 : 1); m.fillStyle = `rgba(255,236,190,${.25 + az() * .35})`; m.beginPath(); m.ellipse(x, y, s3 * 1.3, s3 * (y > L.suelo ? .5 : 1), 0, 0, 7); m.fill(); } this.capas.lunares = lu;
  }
  arco(g, x, y, w, h) { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, PI, 0); g.lineTo(x + w, y + h); g.closePath(); }

  // ---------- cada cuadro ----------
  pinta(e, dt) {
    this.t += dt; const L = this.L, g = this.g, W = L.W, H = L.H; this.fondo(e.ciudad); g.setTransform(this.q, 0, 0, this.q, 0, 0); this.etiquetas = [];
    const sur = e.ciudad == 'sevilla', dia = suave((e.alto + .06) / .2), oro = dia * (1 - suave((e.alto - .12) / .3)), noche = 1 - dia, soleado = suave((e.alto - .3) / .05) * (sur ? 1 : .55);
    const sky = g.createLinearGradient(0, 0, 0, L.techo + 20), c0 = mezcla(mezcla([22, 30, 62], sur ? [70, 140, 214] : [128, 150, 170], dia), [190, 110, 80], oro * .5), c1 = mezcla(mezcla([46, 52, 90], sur ? [190, 220, 240] : [196, 204, 208], dia), [250, 190, 120], oro * .8);
    sky.addColorStop(0, rgb(c0)); sky.addColorStop(1, rgb(c1)); g.fillStyle = sky; g.fillRect(0, 0, W, L.techo + 20);
    if (e.alto > -.05) { const sx = W * (.08 + .84 * e.diaFrac), sy = L.techo * (1.1 - .95 * min(1, e.alto / 1.1)) + 6, sg = g.createRadialGradient(sx, sy, 0, sx, sy, 60); sg.addColorStop(0, `rgba(255,250,225,${.95 * dia})`); sg.addColorStop(.2, `rgba(255,236,170,${.6 * dia})`); sg.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = sg; g.fillRect(sx - 60, sy - 60, 120, 120); }
    if (noche > .1) { semilla = 5; g.fillStyle = `rgba(255,255,240,${noche * .8})`; for (let k = 0; k < 40; k++) g.fillRect(az() * W, az() * L.techo, 1.3, 1.3); }
    if (!sur) { semilla = 3; for (let k = 0; k < 7; k++) { const x = ((az() * W * 1.6 + e.hora * 40) % (W * 1.6)) - W * .3, y = az() * L.techo * .9, s = 40 + az() * 60; g.fillStyle = `rgba(${mezcla([60, 64, 80], [236, 238, 240], dia).join(',')},.7)`; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + i * s * .35, y + sin(i * 2) * 6, s * .4, s * .2, 0, 0, 7); g.fill(); } } }
    g.drawImage(this.capas.fondo, 0, 0, W, H); this.puerta(g, e.puerta, sur);
    if (soleado > 0) { g.save(); g.globalAlpha = .55 * soleado; g.drawImage(this.capas.lunares, 0, 0, W, H); g.restore(); } // debajo de los botijos: encima parecían gotas
    // los de la hornacina, pequeños; luego el de delante, grande y cortado
    e.repisa.forEach((i, k) => this.chico(g, e, i, L.hueco[k], L.horn.y + L.horn.h - 2, k));
    this.grande(g, e, soleado);
    if (e.echa) this.cantaro(g, e);
    if (e.bebe) this.chorro(g, e);
    // la luz: sol donde no tapa la parra, sombra fría, oro al atardecer y azul de noche
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = rgb(mezcla(mezcla([70, 80, 130], [255, 255, 255], dia), [255, 200, 150], oro * .6)); g.fillRect(0, L.techo - 20, W, H);
    if (soleado > 0) { const borde = L.r * .35, sg = g.createLinearGradient(L.parra - borde, 0, L.parra + borde, 0), c = `rgba(92,112,168,${(.22 + .36 * soleado) * dia})`; sg.addColorStop(0, c); sg.addColorStop(1, 'rgba(92,112,168,0)'); g.fillStyle = c; g.fillRect(0, L.techo - 20, L.parra - borde, H); g.fillStyle = sg; g.fillRect(L.parra - borde, L.techo - 20, borde * 2, H); }
    else { g.fillStyle = `rgba(150,170,210,${.22 * dia})`; g.fillRect(0, L.techo - 20, W, H); } g.restore();
    if (soleado > 0) { g.save(); g.globalCompositeOperation = 'soft-light'; const sg = g.createLinearGradient(L.parra - L.r * .35, 0, L.parra + L.r * .35, 0); sg.addColorStop(0, 'rgba(255,220,160,0)'); sg.addColorStop(1, `rgba(255,214,150,${.85 * soleado})`); g.fillStyle = sg; g.fillRect(L.parra - L.r * .35, L.techo - 20, W, H); g.restore(); }
    g.save(); g.drawImage(this.capas.parra, 0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = rgb(mezcla([60, 70, 120], [255, 255, 255], dia)); g.fillRect(0, 0, L.parra + L.r, L.techo + L.r * 2); g.restore();
    if (noche > .05) { const fx = L.puerta.x + L.puerta.w + L.r * .4, fy = L.puerta.y + L.r * .2, fg = g.createRadialGradient(fx, fy, 2, fx, fy, L.r * 3.5); fg.addColorStop(0, `rgba(255,210,130,${.5 * noche})`); fg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = fg; g.fillRect(fx - L.r * 3.5, fy - L.r * 3.5, L.r * 7, L.r * 7); g.fillStyle = `rgba(255,230,170,${noche})`; g.beginPath(); g.arc(fx, fy, L.r * .1, 0, 7); g.fill(); }
    // encima, lo que hay que poder leer: el agua y el calor del de delante, el panel y las etiquetas
    this.dentro(g, e, dt); if (this.motas.length && !e.bebe && !(L.r < 60 && this.viajes.some(v => v.rotulo))) this.clave(g, e); if (!e.tapado) this.panel(g, e); for (const f of this.etiquetas) f();
  }

  puerta(g, a, sur) {
    const p = this.L.puerta, w = p.w * (1 - .82 * a); g.save(); this.arco(g, p.x, p.y, p.w, p.h); g.clip();
    g.fillStyle = sur ? '#3f6b4a' : '#5b3a26'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + w, p.y + p.h * .03 * a); g.lineTo(p.x + w, p.y + p.h * (1 - .02 * a)); g.lineTo(p.x, p.y + p.h); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1.5; for (let i = 1; i < 5; i++) { const x = p.x + w * i / 5; g.beginPath(); g.moveTo(x, p.y); g.lineTo(x, p.y + p.h); g.stroke(); }
    g.fillStyle = `rgba(0,0,0,${.35 * a})`; g.fillRect(p.x, p.y, w, p.h); g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(p.x + w * .82, p.y + p.h * .55, max(2, p.w * .035), 0, 7); g.fill(); g.restore();
  }

  // ---------- la forma de un botijo: asa, pie, cuerpo, boca y pitorro, en un sistema donde el radio es r y el centro (0, 0) ----------
  forma(g, clase, r, cuerpo) {
    const c = PIEL[clase]; g.lineCap = 'round'; g.strokeStyle = c[2]; g.lineWidth = r * .2; g.beginPath(); g.moveTo(-r * .42, -r * .78); g.bezierCurveTo(-r * .38, -r * 1.95, r * .38, -r * 1.95, r * .42, -r * .78); g.stroke(); g.strokeStyle = c[1]; g.lineWidth = r * .13; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = r * .03; g.stroke();
    g.fillStyle = c[2]; g.beginPath(); g.ellipse(0, r * .9, r * .42, r * .12, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r * 1.15); gr.addColorStop(0, c[0]); gr.addColorStop(.55, c[1]); gr.addColorStop(1, c[2]); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r, r * .96, 0, 0, 7); g.fill();
    cuerpo?.();
    g.fillStyle = c[1]; g.beginPath(); g.moveTo(-r * .6, -r * .72); g.lineTo(-r * .66, -r * 1.12); g.lineTo(-r * .3, -r * 1.12); g.lineTo(-r * .26, -r * .86); g.fill(); g.fillStyle = c[2]; g.beginPath(); g.ellipse(-r * .48, -r * 1.12, r * .2, r * .07, 0, 0, 7); g.fill(); g.fillStyle = '#1c120c'; g.beginPath(); g.ellipse(-r * .48, -r * 1.12, r * .13, r * .04, 0, 0, 7); g.fill();
    g.fillStyle = c[1]; g.beginPath(); g.moveTo(r * .3, -r * .82); g.lineTo(r * .86, -r * 1.42); g.lineTo(r * .93, -r * 1.36); g.lineTo(r * .6, -r * .66); g.fill(); g.fillStyle = c[2]; g.beginPath(); g.arc(r * .895, -r * 1.39, r * .05, 0, 7); g.fill();
  }
  decora(g, clase, r) { // el vidriado brilla; el pintado lleva flores
    if (clase == 'vidriado') { const br = g.createRadialGradient(-r * .35, -r * .45, 0, -r * .35, -r * .45, r * .5); br.addColorStop(0, 'rgba(255,255,255,.85)'); br.addColorStop(.25, 'rgba(255,255,255,.25)'); br.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = br; g.fillRect(-r, -r, 2 * r, 2 * r); }
    if (clase == 'pintado') { g.fillStyle = '#d9a426'; g.fillRect(-r, -r * .1, 2 * r, r * .1); g.fillStyle = '#2d5aa0'; g.fillRect(-r, r * .05, 2 * r, r * .05); for (const [fx, fy, s] of [[-.45, -.45, .22], [.2, -.55, .18], [-.05, .45, .24], [.55, .35, .16], [-.6, .3, .14]]) { g.save(); g.translate(fx * r, fy * r); g.fillStyle = '#2d5aa0'; for (let k = 0; k < 5; k++) { g.rotate(PI * .4); g.beginPath(); g.ellipse(0, -s * r * .55, s * r * .22, s * r * .42, 0, 0, 7); g.fill(); } g.fillStyle = '#d9a426'; g.beginPath(); g.arc(0, 0, s * r * .22, 0, 7); g.fill(); g.restore(); } }
  }
  // lo mojado por fuera: más oscuro hasta donde llega el agua por dentro, y algo más
  mojado(g, b, r) { const m = b.mojado; if (b.clase != 'barro' || m <= 0) return; const yl = r * .96 - m * 2 * r * .96, gr = g.createLinearGradient(0, yl - r * .1, 0, yl + r * .12); gr.addColorStop(0, 'rgba(92,44,22,0)'); gr.addColorStop(1, 'rgba(92,44,22,.5)'); g.fillStyle = gr; g.fillRect(-r, yl - r * .1, 2 * r, 2 * r); }

  chico(g, e, i, cx, base, k) {
    const b = e.botijos[i], r = this.L.rp, cy = base - r * .98; g.save(); g.translate(cx, cy); g.fillStyle = 'rgba(30,15,5,.25)'; g.beginPath(); g.ellipse(0, r * .98, r * .9, r * .16, 0, 0, 7); g.fill();
    this.forma(g, b.clase, r, () => { g.save(); g.beginPath(); g.ellipse(0, 0, r, r * .96, 0, 0, 7); g.clip(); this.decora(g, b.clase, r); this.mojado(g, b, r); if (b.clase == 'barro' && b.litros > 0) { semilla = 9; for (let k = 0; k < 7 * b.mojado; k++) { g.fillStyle = 'rgba(220,236,244,.8)'; g.beginPath(); g.arc((az() * 1.6 - .8) * r, (.9 - az() * b.mojado * 1.7) * r, r * .05, 0, 7); g.fill(); } } g.restore(); });
    g.restore(); const ly = cy - r * 2.3 - (k && r < 23 ? 22 : 0); /* si la hornacina es pequeña, las etiquetas no caben una al lado de otra */ this.etiquetas.push(() => this.etiqueta(g, cx, ly, [b.litros > 0 ? grados(b.T) : 'vacío'], b.litros > 0 ? COLOR.agua : '#fff', b.litros <= 0, true));
  }

  // ---------- el de delante: grande, y por la derecha cortado para ver el agua ----------
  pose(e) { const L = this.L, b = e.botijos[e.frente], beb = e.bebe; let [cx, cy] = this.centro(b), giro = 0; if (e.lleva) cy -= L.r * .15; if (beb) { const k = suave(beb.alza); cx += (L.W / 2 - cx) * k; cy += (L.libre.t + L.alto * .45 - cy) * k; giro = suave(beb.inclina); } return { cx, cy, giro, r: L.r, b }; }
  grande(g, e, soleado) {
    const L = this.L, { cx, cy, giro, r, b } = this.pose(e), al = b.x > PARRA - .02 && soleado > 0 ? soleado : 0;
    g.fillStyle = `rgba(40,20,10,${.2 + .22 * al})`; g.beginPath(); g.ellipse(this.X(b.x) + al * r * .5 * (1 - 2 * e.diaFrac), L.base + r * .02, r * (1 + al * .3), r * .2, 0, 0, 7); g.fill();
    g.save(); g.translate(cx, cy); g.rotate(giro);
    this.forma(g, b.clase, r, () => { g.save(); g.beginPath(); g.ellipse(0, 0, r, r * .96, 0, 0, 7); g.clip(); this.decora(g, b.clase, r); this.mojado(g, b, r);
      // el corte: media naranja de barro en sección, con el hueco y el agua dentro
      g.beginPath(); g.rect(0, -r * 1.1, r * 1.1, r * 2.2); g.clip(); const c = PIEL[b.clase], ri = r * HUECO;
      g.fillStyle = b.clase == 'barro' ? '#b56c43' : b.clase == 'vidriado' ? '#c27b4f' : '#c9a07c'; g.fillRect(0, -r, r, 2 * r);
      semilla = 4; g.fillStyle = 'rgba(70,30,12,.35)'; for (let k = 0; k < 90; k++) { const a = az() * PI - PI / 2, d = ri + az() * (r - ri); g.beginPath(); g.arc(cos(a) * d, sin(a) * d * .96, r * .012 + az() * r * .01, 0, 7); g.fill(); } // los poros
      if (b.clase != 'barro') { g.strokeStyle = b.clase == 'vidriado' ? '#2f7d4c' : '#e9e2d0'; g.lineWidth = r * .035; g.beginPath(); g.ellipse(0, 0, r * .985, r * .945, 0, -PI / 2, PI / 2); g.stroke(); } // la capa que tapa los poros
      g.fillStyle = '#3a2216'; g.beginPath(); g.ellipse(0, 0, ri, ri * .96, 0, -PI / 2, PI / 2); g.fill();
      // el agua se pinta en dentro(), encima de las luces
      g.strokeStyle = 'rgba(255,240,220,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); g.restore(); });
    if (b.litros <= 0 && !e.echa && !e.bebe) { const k = .5 + .5 * sin(this.t * 3.5); g.strokeStyle = `rgba(255,255,255,${.35 + .45 * k})`; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.ellipse(0, 0, r * (1.1 + .06 * k), r * (1.06 + .06 * k), 0, 0, 7); g.stroke(); g.setLineDash([]); }
    g.restore();
  }
  nivelY(b, r) { const ri = r * HUECO * .96, f = min(1, b.z / (2 * R)); return ri - f * 2 * ri; }
  perla(m) { for (;;) { const u = -(random() * .9), v = .96 - random() * m * 1.9; if (u * u + v * v < .8 && u < -.06) return { u, v, t: 0, s: .7 + random() * .6 }; } }

  // ---------- el calor, en motas: cuántas hay dentro dice lo caliente que está el agua ----------
  // Para el reloj: una gota que se seca saca una mota; algo que calienta mete otra. objetivo(n) cuadra las que hay con la temperatura.
  sale() { if (!this.motas.length) return; const k = floor(random() * this.motas.length), m = this.motas.splice(k, 1)[0], a = this.angulo(); this.viajes.push({ sale: true, u: m.u, v: m.v, a, t: 0, rotulo: this.rotula('sale') }); }
  // los tres primeros de cada (al llenar, al traer otro o al cambiar de ciudad), de uno en uno, van despacio y con su nombre
  rotula(k) { if (this.rotulos[k] >= 3 || this.viajes.some(v => v.rotulo)) return null; this.rotulos[k]++; return k; }
  entra(sol) { this.viajes.push({ sale: false, a: sol ? -PI / 2 + .25 + random() * .9 : this.angulo(true), sol, t: 0, rotulo: this.rotula('entra') }); }
  // por dónde cruza el barro: de lado y por arriba, en lo mojado, para que el vapor suba por fuera y no por delante del corte
  angulo(todo) { const b = this.b, yl = b ? this.nivelY(b, 1) / (HUECO * .96) - .2 : -1, lo = todo ? -1.25 : max(-1.25, Math.asin(max(-1, min(.5, yl)))); return lo + random() * ((todo ? .15 : .55) - lo); }
  objetivo(n) {
    const viaja = this.viajes.filter(v => !v.sale && v.t < 1.2).length, hay = this.motas.length + viaja;
    for (let k = 0; k < 2 && this.motas.length + viaja < n; k++) this.motas.push(this.mota(true)); for (let k = 0; k < 2 && hay > n + 1 && this.motas.length; k++) this.motas.pop();
  }
  mota(nueva) { const b = this.b; if (!b) return { u: .4, v: .4, f: 0 }; const yl = this.nivelY(b, 1); for (let i = 0; i < 40; i++) { const u = .08 + random() * HUECO * .9, v = yl + .04 + random() * (HUECO * .96 - yl); if ((u / HUECO) ** 2 + (v / (HUECO * .96)) ** 2 < .82) return { u, v, f: nueva ? 0 : 1, vu: 0, vv: 0 }; } return { u: .3, v: HUECO * .6, f: 0, vu: 0, vv: 0 }; }
  dentro(g, e, dt) {
    const { cx, cy, giro, r, b } = this.pose(e); this.b = b; if (b.litros <= 0) this.motas.length = 0; else this.objetivo(e.calor); const calma = e.calma, yl = this.nivelY(b, 1);
    g.save(); g.translate(cx, cy); g.rotate(giro);
    // el agua del corte, de su color: va encima de las luces para que se lea igual a la sombra que al sol (de noche, algo apagada)
    if (b.litros > 0) { const ri = r * HUECO, ylr = this.nivelY(b, r), noche = 1 - suave((e.alto + .06) / .2), ca = mezcla(colorAgua(b.T), [24, 32, 70], .45 * noche); g.save(); g.beginPath(); g.ellipse(0, 0, ri, ri * .96, 0, -PI / 2, PI / 2); g.clip(); g.rotate(-giro); const wg = g.createLinearGradient(0, ylr, 0, ri); wg.addColorStop(0, rgb(mezcla(ca, [255, 255, 255], .2))); wg.addColorStop(1, rgb(mezcla(ca, [0, 0, 0], .16))); g.fillStyle = wg; g.fillRect(-r * 2, ylr, r * 4, r * 3); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * 2, ylr); g.lineTo(r * 2, ylr); g.stroke(); g.restore(); }
    // el sudor, por fuera: gotas de agua en lo mojado de la mitad sin cortar, encima de las luces para que se vean agua y no manchas
    if (b.clase == 'barro' && b.litros > 0) { const quiere = round(12 * b.mojado), noche = 1 - suave((e.alto + .06) / .2), cg = mezcla([214, 238, 252], [60, 74, 110], .5 * noche); while (this.perlas.length < quiere) this.perlas.push(this.perla(b.mojado)); this.perlas.length = min(this.perlas.length, quiere);
      for (const p of this.perlas) { p.t += dt; const s = r * .055 * min(1, p.t) * p.s, x = p.u * r, y = p.v * r; g.fillStyle = 'rgba(60,28,12,.35)'; g.beginPath(); g.ellipse(x + s * .15, y + s * .35, s, s * .9, 0, 0, 7); g.fill(); const pg = g.createRadialGradient(x - s * .3, y - s * .35, s * .1, x, y, s); pg.addColorStop(0, '#fff'); pg.addColorStop(.35, rgb(cg, .95)); pg.addColorStop(1, rgb(mezcla(cg, [90, 140, 180], .45), .9)); g.fillStyle = pg; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } } else this.perlas.length = 0;
    // las motas dentro del agua, temblando
    for (const m of this.motas) { m.f = min(1, m.f + dt * 2); if (!calma) { m.vu += (random() - .5) * dt * 1.2; m.vv += (random() - .5) * dt * 1.2; m.vu *= .96; m.vv *= .96; m.u += m.vu * dt; m.v += m.vv * dt; } if (m.u < .07 || m.v < yl + .03 || (m.u / HUECO) ** 2 + (m.v / (HUECO * .96)) ** 2 > .85) { const n = this.mota(); m.u = n.u; m.v = n.v; m.vu = m.vv = 0; } this.punto(g, m.u * r, m.v * r, r, m.f, false); }
    // los viajes: de dentro a una gota por el barro, y de la gota al aire con el vapor; o del aire y del sol hacia dentro
    this.viajes = this.viajes.filter(v => (v.t += v.rotulo ? dt * .6 : dt) < (v.sale ? 3.3 : 1.3)); if (calma) this.viajes.length = 0;
    for (const v of this.viajes) {
      const ca = cos(v.a), sa = sin(v.a) * .96, iu = ca * (HUECO - .03), iv = sa * (HUECO - .03), ou = ca * 1.01, ov = sa * 1.01;
      if (v.sale) {
        if (v.t < .6) { const k = suave(v.t / .6); this.punto(g, (v.u + (iu - v.u) * k) * r, (v.v + (iv - v.v) * k) * r, r, 1, false, min(1, v.t * 5)); }
        else if (v.t < 1.4) { const k = (v.t - .6) / .8; this.gota(g, ou * r, ov * r, r, k, 0, ca); this.punto(g, (iu + (ou - iu) * k) * r, (iv + (ov - iv) * k) * r, r, 1, false, 1); }
        else { const k = (v.t - 1.4) / 1.9; this.gota(g, ou * r, ov * r, r, 1, k, ca); this.vapor(g, ou * r, ov * r, r, k, ca); }
        if (v.rotulo && !giro && v.t > .7) { const k = max(0, (v.t - 1.4) / 1.9), a = min(1, (v.t - .7) * 4) * min(1, (1 - k) * 4); this.etiquetas.push(() => this.rotulo(g, cx + ou * r + r * (.2 + ca * k * .75), cy + ov * r - k * r * 1.7, 'sale calor', COLOR.agua, a, true)); }
      } else {
        // las que entran llevan estela, para que se vea de dónde vienen
        const x0 = ou * r * 2.3, y0 = v.sol ? -r * 2.2 : ov * r * 2.1, en = k => { if (k < .55) { const s = suave(k / .55); return [x0 + (ou * r - x0) * s, y0 + (ov * r - y0) * s]; } const s = suave((k - .55) / .45); return [(ou + (iu - ou) * s) * r, (ov + (iv - ov) * s) * r]; }, k = v.t / 1.3, [px, py] = en(k), a = min(1, k * 6);
        g.lineCap = 'round'; for (let j = 5; j > 0; j--) { const p = en(max(0, k - j * .035)), q = en(max(0, k - (j - 1) * .035)); g.strokeStyle = v.sol ? `rgba(240,170,20,${.6 * a * (1 - j / 6)})` : `rgba(226,48,26,${.5 * a * (1 - j / 6)})`; g.lineWidth = r * .05 * (1 - j / 7); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
        this.punto(g, px, py, r, a, v.sol); if (v.rotulo && !giro) this.etiquetas.push(() => this.rotulo(g, cx + px, cy + py - r * .22, 'entra calor', COLOR.aire, a));
        if (v.t + (v.rotulo ? dt * .6 : dt) >= 1.3 && b.litros > 0) { const m = this.mota(); m.u = iu * .9; m.v = max(iv, yl + .05); m.f = 1; this.motas.push(m); }
      }
    }
    g.restore();
  }
  // la clave de las motas, en el suelo junto al botijo: es lo único que no se entiende solo
  clave(g, e) {
    const L = this.L, { cx, r } = this.pose(e), s = L.ancho ? 14 : 13; g.save(); g.font = `600 ${s}px system-ui,sans-serif`; const w = g.measureText('calor').width + s * 2.4, h = s * 1.9;
    let x = cx + r * 1.2; if (x + w > L.W - 6) x = cx - r * 1.2 - w; const y = L.base - r * .2 - h;
    g.fillStyle = 'rgba(30,20,10,.22)'; redondo(g, x + 1, y + 2, w, h, h / 2); g.fill(); g.fillStyle = 'rgba(250,245,232,.94)'; redondo(g, x, y, w, h, h / 2); g.fill();
    this.punto(g, x + s * .95, y + h / 2, r, 1, false); g.fillStyle = '#5a3a2a'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('calor', x + s * 1.75, y + h / 2 + 1); g.restore();
  }
  punto(g, x, y, r, a, sol, aro = 0) { const s = r * .036; if (aro > 0) { g.strokeStyle = `rgba(255,255,255,${.95 * aro})`; g.lineWidth = max(1.5, r * .02); g.beginPath(); g.arc(x, y, s * 2.3, 0, 7); g.stroke(); } g.fillStyle = sol ? `rgba(255,220,90,${.3 * a})` : `rgba(255,90,50,${.28 * a})`; g.beginPath(); g.arc(x, y, s * 2.1, 0, 7); g.fill(); g.fillStyle = sol ? `rgba(255,206,60,${a})` : `rgba(226,48,26,${a})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  gota(g, x, y, r, crece, seca, ca) { const s = r * .105 * suave(crece) * (1 - suave(seca)); if (s < .3) return; g.fillStyle = 'rgba(214,238,252,.95)'; g.strokeStyle = 'rgba(40,90,130,.55)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x + ca * s * .6, y, s, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + ca * s * .3, y - s * .35, s * .3, 0, 7); g.fill(); }
  // el vapor: bocanadas que suben, crecen y se deshacen, con la mota de calor a cuestas
  vapor(g, x, y, r, k, ca) {
    const a = (1 - k) * min(1, k * 4), en = s => [x + ca * s * r * .75 + sin(s * 9 + ca * 3) * r * .1 * s, y - s * r * 1.7];
    for (let j = 7; j >= 0; j--) { const s = k - j * .06; if (s < 0) continue; const [px, py] = en(s), rr = r * (.06 + s * .13), al = a * (1 - j / 8); g.fillStyle = `rgba(70,90,120,${.3 * al})`; g.beginPath(); g.arc(px, py + rr * .15, rr * 1.12, 0, 7); g.fill(); g.fillStyle = `rgba(255,255,255,${.85 * al})`; g.beginPath(); g.arc(px, py, rr, 0, 7); g.fill(); }
    const [px, py] = en(k); this.punto(g, px, py, r, a, false, a);
  }

  // ---------- el cántaro y el chorro ----------
  cantaro(g, e) {
    const { cx, cy, r } = this.pose(e), bx = cx - r * .48, by = cy - r * 1.12, k = suave(e.echaK); if (k <= 0) return; const ox = bx - r * .95, oy = by - r * 1.3 - (1 - k) * r * .5, S = 1.1;
    g.save(); g.globalAlpha = k; g.translate(ox, oy); g.rotate(.85 * k); g.scale(S, S); const gr = g.createRadialGradient(-r * .2, -r * .25, r * .1, 0, 0, r * .8); gr.addColorStop(0, '#e9b68a'); gr.addColorStop(.6, '#b8693e'); gr.addColorStop(1, '#6d3820'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r * .62, r * .7, 0, 0, 7); g.fill(); g.fillStyle = '#9a5532'; g.beginPath(); g.moveTo(r * .22, -r * .6); g.lineTo(r * .3, -r * .95); g.lineTo(r * .62, -r * 1.0); g.lineTo(r * .48, -r * .55); g.fill(); g.restore();
    if (e.echaK > .9) { const lx = ox + (cos(.85) * r * .55 + sin(.85) * r * .98) * S, ly = oy + (sin(.85) * r * .55 - cos(.85) * r * .98) * S; g.strokeStyle = 'rgba(190,222,240,.9)'; g.lineWidth = r * .07; g.lineCap = 'round'; g.beginPath(); g.moveTo(lx, ly); g.quadraticCurveTo(lx + r * .15, (ly + by) / 2, bx, by); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = r * .02; g.stroke(); }
  }
  chorro(g, e) {
    const L = this.L, beb = e.bebe; if (beb.chorro <= 0) return; const { cx, cy, giro: a, r } = this.pose(e), tx = cx + cos(a) * r * .9 + sin(a) * r * 1.4, ty = cy + sin(a) * r * .9 - cos(a) * r * 1.4, fx = L.W * .5 + sin(this.t * 3) * 4, fy = L.H + 10;
    g.save(); g.lineCap = 'round'; g.strokeStyle = `rgba(190,224,244,${.85 * beb.chorro})`; g.lineWidth = r * .08; g.beginPath(); g.moveTo(tx, ty); g.bezierCurveTo(tx + r * .9, ty + r * .1, fx + r * .5, (ty + fy) / 2, fx, fy); g.stroke(); g.strokeStyle = `rgba(255,255,255,${.6 * beb.chorro})`; g.lineWidth = r * .02; g.stroke(); g.restore();
  }

  // ---------- el panel: los dos termómetros juntos, con su historia a la misma escala ----------
  panel(g, e) {
    const { x, y, w, h } = this.L.panel, b = e.botijos[e.frente], hay = b.litros > 0, s = this.L.ancho ? 14 : 13, pad = 10;
    g.save(); g.fillStyle = 'rgba(30,20,10,.25)'; redondo(g, x + 2, y + 3, w, h, 12); g.fill(); g.fillStyle = 'rgba(250,245,232,.96)'; redondo(g, x, y, w, h, 12); g.fill();
    g.textBaseline = 'alphabetic'; g.font = `600 ${s}px system-ui,sans-serif`; g.fillStyle = '#5a4a3a'; g.textAlign = 'left'; g.fillText(`${e.nombre} · ${hora(e.hora)}`, x + pad, y + pad + s); const hum = `Humedad del aire: ${round(e.humedad * 100)} %`;
    g.font = `500 ${s - 1}px system-ui,sans-serif`; g.fillText(hum, x + pad, h < 110 ? y + h - pad + 1 : y + pad + s * 2.25); g.font = `600 ${s}px system-ui,sans-serif`;
    if (hay) { const d = e.aire - b.T, cabe = w - pad * 3 - g.measureText(`${e.nombre} · ${hora(e.hora)}`).width; g.font = `700 ${s + 3}px system-ui,sans-serif`; let txt = abs(d) < .05 ? 'igual que el aire' : d > 0 ? `${grados(d)} más fresca que el aire` : `${grados(-d)} más caliente que el aire`; if (g.measureText(txt).width > cabe) txt = txt.replace(' que el aire', ''); g.fillStyle = d >= 0 ? COLOR.agua : COLOR.aire; g.textAlign = 'right'; g.fillText(txt, x + w - pad, y + pad + s + 1); }
    if (h < 110) { this.fila(g, e, b, hay, s, pad); g.restore(); return; }
    // escala común
    const H = e.historia, i = e.frente; let lo = 1e9, hi = -1e9; const mira = T => { if (T != null) { lo = min(lo, T); hi = max(hi, T); } }; for (const p of H) { mira(p.aire); mira(p.b[i]); } mira(e.aire); if (hay) mira(b.T); if (e.fin) mira(e.bulbo);
    lo = min(18, floor((lo - 1) / 5) * 5); hi = max(36, Math.ceil((hi + 1) / 5) * 5);
    const tw = min(130, w * .3), y0 = y + pad + s * 3.3, y1 = y + h - pad - s * 1.4, Y = T => y1 - (T - lo) / (hi - lo) * (y1 - y0), gx0 = x + pad + 24, gx1 = x + w - pad - tw - 4;
    g.strokeStyle = 'rgba(90,70,50,.15)'; g.lineWidth = 1; g.fillStyle = 'rgba(70,55,40,.7)'; g.font = `500 ${s - 2}px system-ui,sans-serif`; g.textAlign = 'right'; for (let T = lo; T <= hi; T += 5) { g.beginPath(); g.moveTo(gx0, Y(T)); g.lineTo(x + w - pad, Y(T)); g.stroke(); if (!((T - lo) % 10)) g.fillText(`${T}°`, gx0 - 3, Y(T) + 4); }
    // la historia, de lo que lleva y hasta doce horas
    const ahora = e.tiempo, largo = min(12, max(2, Math.ceil((ahora - (H[0]?.t ?? ahora)) / 3600 + .3))) * 3600, desde = ahora - largo, X = t => gx0 + (t - desde) / largo * (gx1 - gx0);
    g.textAlign = 'center'; const cada = largo > 6 * 3600 ? 3 : 1; for (let k = Math.ceil((e.hora - largo / 3600) / cada) * cada; k <= e.hora + 1e-6; k += cada) { const xx = X(ahora - (e.hora - k) * 3600); g.fillText(`${((k % 24) + 24) % 24}h`, xx, y1 + s); }
    g.save(); g.beginPath(); g.rect(gx0, y0 - 4, gx1 - gx0, y1 - y0 + 8); g.clip();
    const tramo = H.filter(p => p.t >= desde - 300 && p.b[i] != null); if (tramo.length > 1) { g.fillStyle = 'rgba(43,103,166,.16)'; g.beginPath(); tramo.forEach((p, k) => k ? g.lineTo(X(p.t), Y(p.aire)) : g.moveTo(X(p.t), Y(p.aire))); for (let k = tramo.length - 1; k >= 0; k--) g.lineTo(X(tramo[k].t), Y(tramo[k].b[i])); g.fill(); }
    const linea = (f, color, ancho, raya) => { g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(raya || []); g.beginPath(); let d = false; for (const p of H) { if (p.t < desde - 300) continue; const v = f(p); if (v == null) { d = false; continue; } d ? g.lineTo(X(p.t), Y(v)) : g.moveTo(X(p.t), Y(v)); d = true; } g.stroke(); g.setLineDash([]); };
    if (e.fin) linea(p => p.bulbo, COLOR.bulbo, 1.5, [4, 3]); linea(p => p.aire, COLOR.aire, 2.6); linea(p => p.b[i], COLOR.agua, 2.6); g.restore();
    // los dos tubos, juntos y a la misma escala que las líneas
    const tx = [gx1 + tw * .3, gx1 + tw * .74], tubo = max(7, tw * .1), bulboY = y1 + s * .15;
    const term = (cx, T, color, nombre) => { g.fillStyle = 'rgba(225,232,236,.95)'; redondo(g, cx - tubo / 2, y0 - 6, tubo, bulboY - y0 + 6, tubo / 2); g.fill(); g.strokeStyle = 'rgba(120,130,140,.6)'; g.lineWidth = 1; g.stroke(); if (T != null) { const yt = max(y0 - 2, Y(T)); g.fillStyle = color; g.fillRect(cx - tubo * .3, yt, tubo * .6, bulboY - yt); g.beginPath(); g.arc(cx, bulboY, tubo * .85, 0, 7); g.fill(); g.font = `800 ${s + 4}px system-ui,sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(250,245,232,.95)'; const ty = max(y0 + s * .2, yt - 7); g.strokeText(grados(T), cx, ty); g.fillText(grados(T), cx, ty); } else { g.beginPath(); g.arc(cx, bulboY, tubo * .85, 0, 7); g.fillStyle = 'rgba(200,205,210,.9)'; g.fill(); } g.font = `600 ${s - 1}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillStyle = color; g.fillText(nombre, cx, y + h - pad + 1); };
    term(tx[0], e.aire, COLOR.aire, 'aire'); term(tx[1], hay ? b.T : null, COLOR.agua, hay ? 'agua' : 'vacío');
    if (e.fin) { g.strokeStyle = COLOR.bulbo; g.setLineDash([4, 3]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx[0] - tubo, Y(e.bulbo)); g.lineTo(tx[1] + tubo * 1.6, Y(e.bulbo)); g.stroke(); g.setLineDash([]); g.font = `600 ${s - 3}px system-ui,sans-serif`; g.fillStyle = COLOR.bulbo; g.textAlign = 'right'; const ty = min(y1 - 2, Y(e.bulbo) + s); g.lineWidth = 3; g.strokeStyle = 'rgba(250,245,232,.95)'; g.strokeText('límite', gx1 - 4, ty); g.fillText('límite', gx1 - 4, ty); }
    g.restore();
  }
  // el nombre de un viaje, junto a su mota: encima, o a su derecha si va de lado
  rotulo(g, x, y, texto, color, a, lado) {
    const s = this.L.ancho ? 14 : 13; g.save(); g.globalAlpha = a; g.font = `700 ${s}px system-ui,sans-serif`; const w = g.measureText(texto).width + 14, h = s * 1.6, x0 = max(4, min(this.L.W - w - 4, lado ? x : x - w / 2)), y0 = lado ? y - h / 2 : y - h;
    g.fillStyle = 'rgba(250,245,232,.95)'; redondo(g, x0, y0, w, h, 7); g.fill(); g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(texto, x0 + 7, y0 + h / 2 + 1); g.restore();
  }
  // el panel en una fila, cuando no hay sitio: aire y agua en dos barras a la misma escala, y el límite si ya se sabe
  fila(g, e, b, hay, s, pad) {
    const { x, y, w, h } = this.L.panel, lo = 15, hi = 40, bx0 = x + pad + 40, bx1 = x + w - pad - 52, X = T => bx0 + (min(hi, max(lo, T)) - lo) / (hi - lo) * (bx1 - bx0), alto = 11, f0 = y + pad + s + 10;
    const barra = (yy, T, color, nombre) => { g.font = `600 ${s - 1}px system-ui,sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(nombre, x + pad, yy + alto / 2); g.fillStyle = 'rgba(225,232,236,.95)'; redondo(g, bx0, yy, bx1 - bx0, alto, alto / 2); g.fill(); if (T == null) return; g.fillStyle = color; redondo(g, bx0, yy, X(T) - bx0, alto, alto / 2); g.fill(); g.font = `800 ${s + 1}px system-ui,sans-serif`; g.fillText(grados(T), bx1 + 6, yy + alto / 2 + 1); };
    barra(f0, e.aire, COLOR.aire, 'aire'); barra(f0 + alto + 9, hay ? b.T : null, COLOR.agua, hay ? 'agua' : 'vacío');
    if (e.fin) { const xb = X(e.bulbo); g.strokeStyle = COLOR.bulbo; g.setLineDash([3, 2]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(xb, f0 - 4); g.lineTo(xb, f0 + alto * 2 + 13); g.stroke(); g.setLineDash([]); }
    g.textBaseline = 'alphabetic';
  }
  etiqueta(g, x, y, lineas, fondo, claro, chica) {
    const s = chica ? 12 : 14; g.save(); g.font = `700 ${s}px system-ui,sans-serif`; const w = g.measureText(lineas[0]).width + 14, h = s * 1.55, x0 = max(4, min(this.L.W - w - 4, x - w / 2));
    g.fillStyle = 'rgba(30,20,10,.25)'; redondo(g, x0 + 1, y + 2, w, h, 8); g.fill(); g.fillStyle = claro ? 'rgba(250,246,236,.92)' : fondo; redondo(g, x0, y, w, h, 8); g.fill(); g.fillStyle = claro ? '#5a4a3a' : '#fff'; g.textAlign = 'left'; g.fillText(lineas[0], x0 + 7, y + s * 1.12); g.restore();
  }
}
