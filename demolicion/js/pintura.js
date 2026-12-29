// ---- Pintura: el sitio, la obra entera y los muebles. Todo en unidades del mundo ----
// La obra se pinta de una vez, entera, en un lienzo aparte. Luego cada pieza dibuja solo su trozo:
// por eso el anuncio del muro o la puerta del castillo se descolocan al caer.
const TINTA = '#23262b', BERMELLON = '#dc3b26';
const SITIO = {
  torre: { cielo: ['#4fa3b8', '#9ccdc6', '#f8dfa9'], sol: [560, 330, 74, '#fff3cf'], fondo: 'barrio', lejos: '#86b6b6', medio: '#6c9ba3', polvo: [248, 232, 204, 182, 152, 130] },
  muro: { cielo: ['#e8a24a', '#f3c877', '#fbeac0'], sol: [470, 420, 96, '#fff6da'], fondo: 'barrio', lejos: '#dfae74', medio: '#c18a62', polvo: [246, 214, 186, 184, 116, 92] },
  piramide: { cielo: ['#2f8fae', '#8cc6c0', '#f7e2ae'], sol: [600, 300, 60, '#fffbe6'], fondo: 'desierto', lejos: '#dcc08a', medio: '#cf9f5c', polvo: [252, 230, 178, 198, 146, 92] },
  castillo: { cielo: ['#7c8fc9', '#d3b3c6', '#fbd3ae'], sol: [610, 620, 88, '#fff0d8'], fondo: 'colinas', lejos: '#a593b0', medio: '#7d8a83', polvo: [250, 226, 206, 168, 140, 144] },
  puente: { cielo: ['#378f97', '#92c9b1', '#f0e8b6'], sol: [560, 300, 66, '#fffbe0'], fondo: 'sierra', lejos: '#7fb3a5', medio: '#4f8c83', polvo: [246, 232, 200, 170, 150, 122] }
};
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const caja = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const forma = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[0], p[1]); g.closePath(); g.fill(); };
const bola = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
const raya = (g, c, l, ...p) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[0], p[1]); g.stroke(); };
// grano: motas claras y oscuras, para que nada quede plano
const grano = (() => { const r = mulberry(3), c = lienzo(192, 192), g = c.getContext('2d'); for (let i = 0; i < 5200; i++) { const v = r(); g.fillStyle = v < .5 ? `rgba(40,20,10,${.03 + v * .13})` : `rgba(255,250,235,${(v - .5) * .26})`; const s = .6 + r() * 1.9; g.fillRect(r() * 192, r() * 192, s, s); } return c; })();
const ponGrano = (g, x, y, w, h, e = .5, a = 1) => { g.save(); g.globalAlpha = a; const p = g.createPattern(grano, 'repeat'); p.setTransform(new DOMMatrix([e, 0, 0, e, 0, 0])); g.fillStyle = p; g.fillRect(x, y, w, h); g.restore(); };

// ---------- lo que hay detrás ----------
function edificio(g, r, x, gy, w, h, c, cerca) {
  caja(g, x, gy - h, w, h, c);
  caja(g, x + w * .72, gy - h, w * .28, h, 'rgba(40,40,60,.07)');
  if (r() < .5) caja(g, x + w * .15, gy - h - 14, w * .3, 14, c);
  if (r() < .7) { const a = x + w * (.3 + r() * .4), k = gy - h; raya(g, c, 2, a, k, a, k - 34); raya(g, c, 1.6, a - 10, k - 30, a + 10, k - 30); raya(g, c, 1.6, a - 7, k - 23, a + 7, k - 23); }
  const n = Math.max(2, Math.round(w / 24)), p = w / n;
  if (cerca && r() < .34) { // medianera: la huella de los pisos de al lado
    for (let y = gy - h + 16, i = 0; y < gy - 60; y += 40, i++) for (let k = 0; k < 2; k++) caja(g, x + w * (.1 + k * .42), y, w * .38, 34, `rgba(${[['255,214,140'], ['255,170,150'], ['190,225,190'], ['255,240,210']][(i * 3 + k + (r() * 2 | 0)) % 4][0]},.24)`);
    return;
  }
  for (let y = gy - h + 18; y < gy - 24; y += 30) for (let i = 0; i < n; i++) {
    const q = r(); caja(g, x + p * (i + .28), y, p * .44, 15, 'rgba(30,45,60,.16)');
    if (cerca && q < .22) forma(g, 'rgba(38,110,82,.38)', x + p * (i + .2), y - 1, x + p * (i + .8), y - 1, x + p * (i + .9), y + 8, x + p * (i + .1), y + 8);
  }
}
const FONDOS = {
  barrio(g, r, T, x0, x1, gy) {
    for (let x = x0 - 40; x < x1; ) { const w = 60 + r() * 90; edificio(g, r, x, gy, w, 170 + r() * 230, T.lejos); x += w + (r() < .3 ? 26 : 0); }
    for (let x = x0 - 90; x < x1; ) { const w = 90 + r() * 90; edificio(g, r, x, gy, w, 80 + r() * 130, T.medio, true); x += w + (r() < .4 ? 40 : 0); }
    // la valla de la obra
    for (let x = Math.floor(x0 / 46) * 46; x < x1; x += 46) { caja(g, x, gy - 44, 45, 44, 'rgba(60,84,92,.62)'); for (let k = 5; k < 45; k += 8) caja(g, x + k, gy - 44, 3, 44, 'rgba(255,255,255,.09)'); }
    caja(g, x0, gy - 47, x1 - x0, 4, 'rgba(38,52,60,.7)');
  },
  desierto(g, r, T, x0, x1, gy) {
    for (const [x, h] of [[330, 250], [120, 170], [1430, 210]]) { forma(g, T.lejos, x - h * .8, gy, x, gy - h, x + h * .8, gy); forma(g, 'rgba(120,70,40,.16)', x, gy - h, x + h * .8, gy, x + h * .18, gy); }
    g.fillStyle = T.medio; g.beginPath(); g.moveTo(x0, gy); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, gy - 46 - 24 * Math.sin(x * .006) - 13 * Math.sin(x * .017 + 1)); g.lineTo(x1, gy); g.fill();
    g.fillStyle = 'rgba(150,92,44,.3)'; g.beginPath(); g.moveTo(x0, gy); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, gy - 14 - 15 * Math.sin(x * .009 + 2)); g.lineTo(x1, gy); g.fill();
    for (const [x, h] of [[640, 96], [668, 70], [1520, 120], [20, 110], [-160, 84], [1760, 90]]) palmera(g, x, gy - 8, h);
  },
  colinas(g, r, T, x0, x1, gy) {
    const loma = (c, a, b, f, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0, gy); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, gy - a - b * Math.sin(x * f + k) - b * .4 * Math.sin(x * f * 2.7 + k)); g.lineTo(x1, gy); g.fill(); };
    loma('#c3a9c0', 270, 60, .0042, 1); loma(T.lejos, 180, 46, .006, 3); loma(T.medio, 92, 30, .0075, .5);
    for (let i = 0; i < 26; i++) { const x = x0 + r() * (x1 - x0), y = gy - 40 - r() * 55, s = .7 + r() * .6; g.fillStyle = 'rgba(52,72,66,.55)'; g.beginPath(); g.ellipse(x, y - 20 * s, 6 * s, 24 * s, 0, 0, 6.3); g.fill(); }
    loma('#66775f', 26, 12, .013, 2);
  },
  sierra(g, r, T, x0, x1, gy) {
    const pico = (c, a, b, p) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0, gy); for (let x = x0 - 40, i = 0; x < x1 + p; x += p * (.6 + r() * .8), i++) g.lineTo(x, gy - a - (i % 2 ? b * (.5 + r() * .5) : 0)); g.lineTo(x1 + p, gy); g.fill(); };
    pico('#a5cdb8', 330, 200, 130); pico(T.lejos, 210, 150, 110); pico(T.medio, 110, 80, 80);
    for (let x = x0; x < x1; x += 13 + r() * 22) { const h = 40 + r() * 62, y = gy - 4; for (let k = 0; k < 3; k++) forma(g, 'rgba(24,70,66,.58)', x - h * (.24 - k * .05), y - h * k * .27, x, y - h * (.46 + k * .27), x + h * (.24 - k * .05), y - h * k * .27); }
  }
};
function palmera(g, x, y, h) {
  g.strokeStyle = 'rgba(110,70,40,.8)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + h * .1, y - h * .5, x + h * .06, y - h); g.stroke();
  g.strokeStyle = 'rgba(52,104,72,.9)'; g.lineWidth = 5; g.lineCap = 'round';
  for (const a of [-2.9, -2.4, -1.8, -1.2, -.6, -.1]) { const l = h * .42; g.beginPath(); g.moveTo(x + h * .06, y - h); g.quadraticCurveTo(x + h * .06 + Math.cos(a) * l * .7, y - h + Math.sin(a) * l * .8, x + h * .06 + Math.cos(a) * l, y - h + Math.sin(a) * l * .4 + l * .22); g.stroke(); }
  g.lineCap = 'butt';
}
// el subsuelo: de pie, en el móvil, es un buen trozo de pantalla
function subsuelo(g, r, x0, x1, gy, y1, escena) {
  const CAPAS = [['#5b4a40', 13], ['#a85f3b', 96], ['#c5844f', 150], ['#8f4a37', 170], ['#6a3b36', 2e3]];
  let y = gy; CAPAS.forEach(([c, h], i) => {
    if (y > y1) return;
    g.fillStyle = c; g.beginPath(); g.moveTo(x0, y1 + 9); for (let x = x0; x <= x1 + 24; x += 24) g.lineTo(x, y + (i > 1 ? 9 * Math.sin(x * .011 + i * 2) + 4 * Math.sin(x * .037 + i) : 0)); g.lineTo(x1 + 24, y1 + 9); g.fill();
    if (i) for (let k = 0; k < (x1 - x0) / 26; k++) { const px = x0 + r() * (x1 - x0), py = y + 20 + r() * Math.min(h - 30, y1 - y), s = 2 + r() * r() * 13; g.fillStyle = r() < .5 ? 'rgba(255,225,180,.2)' : 'rgba(50,20,15,.2)'; g.beginPath(); g.ellipse(px, py, s, s * .68, r() * 3, 0, 6.3); g.fill(); }
    y += h;
  });
  caja(g, x0, gy, x1 - x0, 2.5, 'rgba(255,240,215,.45)');
  if (escena == 'puente') { g.fillStyle = '#4fa5a8'; g.beginPath(); g.moveTo(800, gy); g.quadraticCurveTo(1080, gy + 40, 1360, gy); g.fill(); raya(g, 'rgba(255,255,255,.55)', 2, 930, gy + 7, 1010, gy + 7); raya(g, 'rgba(255,255,255,.4)', 2, 1090, gy + 11, 1190, gy + 11); }
  if (y1 < gy + 120) return;
  if (escena == 'torre' || escena == 'muro') { // tubería
    caja(g, x0, gy + 52, x1 - x0, 17, '#6f7f80'); caja(g, x0, gy + 54, x1 - x0, 4, 'rgba(255,255,255,.3)'); for (let x = 420; x < x1; x += 210) caja(g, x, gy + 48, 11, 25, '#566465');
  }
  const h = '#f0dcb6', hx = 640, hy = gy + 176; // un fósil, enroscado
  g.strokeStyle = h; g.lineWidth = 9; g.beginPath(); for (let a = 0; a < 15; a += .2) { const q = 4 + a * 2.9; g.lineTo(hx + Math.cos(a) * q, hy + Math.sin(a) * q); } g.stroke();
  for (let a = 3; a < 15; a += .42) { const q = 4 + a * 2.9; raya(g, '#c98f5c', 1.5, hx + Math.cos(a) * (q - 5), hy + Math.sin(a) * (q - 5), hx + Math.cos(a) * (q + 5), hy + Math.sin(a) * (q + 5)); }
  g.save(); g.translate(1130, gy + 190); g.rotate(.5); g.fillStyle = '#d9663a'; g.beginPath(); g.moveTo(-13, -50); g.lineTo(13, -50); g.quadraticCurveTo(12, -34, 30, -14); g.quadraticCurveTo(36, 26, 4, 52); g.lineTo(-4, 52); g.quadraticCurveTo(-36, 26, -30, -14); g.quadraticCurveTo(-12, -34, -13, -50); g.fill(); caja(g, -31, -6, 62, 6, '#4a2620'); caja(g, -31, 4, 62, 3, '#4a2620'); g.restore(); // ánfora
  g.save(); g.translate(880, gy + 330); g.rotate(-.35); g.fillStyle = h; g.fillRect(-46, -6, 92, 12); for (const [a, b] of [[-46, -8], [-46, 8], [46, -8], [46, 8]]) bola(g, a, b, 11, h); g.restore(); // hueso
}
function pintaFondo(g, escena, x0, y0, x1, y1, gy) {
  const T = SITIO[escena], r = mulberry(escena.length * 13 + 4), alto = Math.max(y0, gy - 1100), c = g.createLinearGradient(0, alto, 0, gy);
  T.cielo.forEach((k, i) => c.addColorStop([0, .5, .95][i], k)); caja(g, x0, y0, x1 - x0, gy - y0, c);
  const [sx, sy, sr, sc] = T.sol; g.globalAlpha = .22; bola(g, sx, sy, sr * 1.9, sc); bola(g, sx, sy, sr * 1.4, sc); g.globalAlpha = .95; bola(g, sx, sy, sr, sc); g.globalAlpha = 1;
  for (let i = 0; i < 6; i++) { // nubes de tijera
    const x = x0 + (i + r()) / 6 * (x1 - x0), y = gy - 820 + r() * 330, w = 70 + r() * 110; g.fillStyle = 'rgba(255,250,235,.5)'; g.beginPath(); g.ellipse(x, y, w, w * .11, 0, 0, 6.3); g.ellipse(x + w * .3, y - w * .08, w * .5, w * .12, 0, 0, 6.3); g.ellipse(x - w * .35, y + w * .07, w * .6, w * .08, 0, 0, 6.3); g.fill();
  }
  FONDOS[T.fondo](g, r, T, x0, x1, gy);
  const n = g.createLinearGradient(0, gy - 330, 0, gy); n.addColorStop(0, T.cielo[2] + '00'); n.addColorStop(1, T.cielo[2] + '8c'); caja(g, x0, gy - 330, x1 - x0, 330, n); // calima
  subsuelo(g, r, x0, x1, gy, y1, escena); ponGrano(g, x0, y0, x1 - x0, y1 - y0, .8, .5);
}

// ---------- el bloque de pisos: papel pintado, azulejos y la escalera ----------
const PAPEL = [['#e0a53a', '#c98420'], ['#7f9a5b', '#5d7a42'], ['#e79a88', '#d2725f'], ['#5c93ad', '#3f7490'], ['#d9c08c', '#a9783f'], ['#b86a7c', '#94475c'], ['#efe0bd', '#d6573c'], ['#8fb9a8', '#4f8c7c']];
function habitacion(g, r, x, y, w, h, tipo, i) {
  const [a, b] = PAPEL[i % PAPEL.length]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (tipo == 'escalera') { caja(g, x, y, w, h, '#ece2c9'); caja(g, x, y + h * .5, w, h * .5, '#4f8276'); caja(g, x, y + h * .5 - 2, w, 2, '#2c4f48');
    const s = i % 2 ? 1 : -1, n = 6; g.fillStyle = '#b9a88c'; g.beginPath(); for (let k = 0; k <= n; k++) { const u = s > 0 ? x + w * k / n : x + w - w * k / n, v = y + h - h * k / n; g.lineTo(u, v); g.lineTo(u, v - h / n); } g.lineTo(s > 0 ? x + w : x, y + 16); for (let k = n; k >= 0; k--) g.lineTo(s > 0 ? x + w * k / n : x + w - w * k / n, y + h - h * k / n + 12); g.fill();
  } else if (tipo == 'azulejo') { caja(g, x, y, w, h, '#f3ead4'); caja(g, x, y + h * .3, w, h * .7, a); for (let k = 0; k < w; k += 8) caja(g, x + k, y + h * .3, 1, h, 'rgba(255,255,255,.6)'); for (let k = h * .3; k < h; k += 8) caja(g, x, y + k, w, 1, 'rgba(255,255,255,.6)'); for (let k = 0; k < w; k += 16) caja(g, x + k + 1, y + h * .3 + 1, 7, 7, b); }
  else { caja(g, x, y, w, h, a); const m = (i * 5 + 1) % 4;
    if (m == 0) for (let k = 2; k < w; k += 9) caja(g, x + k, y, 4, h, b);
    else if (m == 1) for (let v = 5, f = 0; v < h; v += 9, f++) for (let k = f % 2 ? 9 : 4; k < w; k += 11) bola(g, x + k, y + v, 2.3, b);
    else if (m == 2) for (let v = 0; v < h + 9; v += 14) for (let k = 0; k < w + 9; k += 14) forma(g, b, x + k, y + v - 5, x + k + 5, y + v, x + k, y + v + 5, x + k - 5, y + v);
    else for (let v = 6, f = 0; v < h; v += 13, f++) for (let k = f % 2 ? 12 : 5; k < w; k += 14) { for (const [p, q] of [[0, -3], [3, 0], [0, 3], [-3, 0]]) bola(g, x + k + p, y + v + q, 2, b); bola(g, x + k, y + v, 1.5, '#fff1c9'); }
    caja(g, x, y + h - 5, w, 5, '#f4e8cf'); // rodapié
    if (r() < .75) { const u = x + 8 + r() * (w - 30), v = y + 22 + r() * 8; caja(g, u, v, 15, 12, '#5a3a24'); caja(g, u + 2, v + 2, 11, 8, r() < .5 ? '#f5e6c2' : '#7fb2b8'); }
  }
  if (tipo != 'escalera') { const u = x + w * .5; raya(g, '#3a3330', 1.2, u, y, u, y + 9); forma(g, '#fff0bd', u - 6, y + 14, u + 6, y + 14, u + 3, y + 8, u - 3, y + 8); g.globalAlpha = .3; forma(g, '#fff0bd', u - 6, y + 14, u + 6, y + 14, u + 19, y + h, u - 19, y + h); g.globalAlpha = 1; }
  let s = g.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, 'rgba(50,20,20,.36)'); s.addColorStop(.35, 'rgba(50,20,20,0)'); s.addColorStop(1, 'rgba(50,20,20,.1)'); caja(g, x, y, w, h, s);
  s = g.createLinearGradient(0, y, 0, y + 24); s.addColorStop(0, 'rgba(50,20,20,.42)'); s.addColorStop(1, 'rgba(50,20,20,0)'); caja(g, x, y, w, 24, s);
  g.restore();
}
// los muebles son cuerpos sueltos: [ancho, alto, dibujo con el origen en el centro]
const MUEBLE = {
  sofa: [44, 23, g => { caja(g, -22, -11, 44, 18, '#c8492f'); caja(g, -16, -2, 32, 8, '#e2674a'); caja(g, -22, -5, 7, 13, '#a83822'); caja(g, 15, -5, 7, 13, '#a83822'); caja(g, -19, 8, 4, 3.5, TINTA); caja(g, 15, 8, 4, 3.5, TINTA); }],
  nevera: [23, 46, g => { caja(g, -11.5, -23, 23, 46, '#f7f2e4'); caja(g, -11.5, -8, 23, 1.6, '#a9a596'); caja(g, 6, -18, 2, 7, '#7d7a70'); caja(g, 6, -4, 2, 12, '#7d7a70'); caja(g, -11.5, -23, 4, 46, 'rgba(90,70,60,.14)'); }],
  lavadora: [26, 28, g => { caja(g, -13, -14, 26, 28, '#f5f1e6'); caja(g, -13, -14, 26, 5, '#c9d3d2'); bola(g, 0, 3, 8.5, '#8b979a'); bola(g, 0, 3, 6.3, '#3d6f86'); bola(g, -2, 1, 2, '#bfe0e6'); }],
  cama: [48, 20, g => { caja(g, -24, -10, 4, 20, '#6b4426'); caja(g, 21, -4, 3, 14, '#6b4426'); caja(g, -20, -1, 41, 7, '#f4ead4'); caja(g, -8, -3, 29, 8, '#3f7f9e'); caja(g, -20, -6, 11, 6, '#fff9ea'); }],
  tele: [30, 34, g => { caja(g, -15, 3, 30, 14, '#83552f'); caja(g, -12, -15, 24, 18, '#33302f'); caja(g, -10, -13, 15, 14, '#9fd2cf'); bola(g, 8.5, -9, 1.7, '#e9b03c'); bola(g, 8.5, -3, 1.7, '#e9b03c'); caja(g, -15, 9, 30, 1, '#4b2d17'); }],
  banera: [46, 20, g => { g.fillStyle = '#fbf7ec'; g.beginPath(); g.moveTo(-23, -9); g.lineTo(23, -9); g.quadraticCurveTo(22, 7, 12, 7); g.lineTo(-12, 7); g.quadraticCurveTo(-22, 7, -23, -9); g.fill(); caja(g, -23, -10, 46, 3, '#d8d2c2'); caja(g, -14, 7, 4, 3, '#8b8678'); caja(g, 10, 7, 4, 3, '#8b8678'); }],
  armario: [30, 52, g => { caja(g, -15, -26, 30, 52, '#8d5a30'); caja(g, -13, -23, 12, 44, '#a56d3c'); caja(g, 1, -23, 12, 44, '#a56d3c'); bola(g, -3, 0, 1.4, '#f0cf7a'); bola(g, 3, 0, 1.4, '#f0cf7a'); }],
  planta: [18, 36, g => { forma(g, '#b9522f', -8, 6, 8, 6, 6, 18, -6, 18); g.strokeStyle = '#3f7d4c'; g.lineWidth = 4; g.lineCap = 'round'; for (const [x, y] of [[-8, -10], [-4, -17], [3, -16], [8, -8]]) { g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(x * .3, y * .6, x, y); g.stroke(); } g.lineCap = 'butt'; }],
  piano: [46, 32, g => { caja(g, -23, -16, 46, 32, '#3b2622'); caja(g, -23, 0, 46, 5, '#fbf6e8'); for (let k = -20; k < 22; k += 5) caja(g, k, 0, 2, 3, '#1e1716'); caja(g, -19, 5, 4, 11, '#2a1a18'); caja(g, 15, 5, 4, 11, '#2a1a18'); caja(g, -15, -12, 30, 8, '#573a33'); }]
};
// planta a planta, de abajo arriba: qué hay a cada lado de la escalera
const PISOS = [['', 'lavadora'], ['sofa', 'nevera'], ['banera', 'cama'], ['tele', 'lavadora'], ['armario', 'piano'], ['nevera', 'planta'], ['cama', 'sofa']];
const HUMEDO = { lavadora: 1, nevera: 1, banera: 1 };

// ---------- pintar la obra entera ----------
const MATICES = { hormigon: ['#c9c2b2', '#bfb7a6', '#d2cbbb'], ladrillo: ['#c05f3f', '#b45435', '#cb6d49', '#a84b32'], madera: ['#c58f52', '#b98246', '#d09c5f'], piedra: ['#d8c39a', '#cdb68b', '#e0cda6'], acero: ['#6d7d82'] };
const PIEDRA = { piramide: ['#e2b768', '#d9aa5a', '#eac378', '#cf9d4e'], castillo: ['#cbbfb1', '#beb1a4', '#d6cbbd', '#b3a69b'], puente: ['#b9b09c', '#aca28e'] };
function pintaPiezas(g, escena, L, r) { // L: cajas {x, y, w, h, mat}
  for (const { x, y, w, h, mat } of L) {
    const m = mat == 'piedra' && PIEDRA[escena] || MATICES[mat]; caja(g, x, y, w, h, m[r() * m.length | 0]); ponGrano(g, x, y, w, h, .4);
    if (mat == 'madera') for (let k = 3; k < h; k += 4 + r() * 3) raya(g, 'rgba(92,48,18,.3)', 1, x, y + k, x + w * .5, y + k + r() * 1.6 - .8, x + w, y + k);
  }
}
function cantos(g, L, escena) { // luz de arriba a la izquierda y junta oscura: separan unas piezas de otras
  for (const { x, y, w, h, mat } of L) {
    const j = mat == 'ladrillo';
    caja(g, x, y, w, j ? 1.6 : 2.4, 'rgba(255,246,222,.42)'); caja(g, x, y, j ? 1.4 : 2, h, 'rgba(255,246,222,.26)');
    caja(g, x, y + h - 2.6, w, 2.6, 'rgba(58,22,18,.34)'); caja(g, x + w - 2.2, y, 2.2, h, 'rgba(58,22,18,.24)');
  }
}
function anuncio(x, y, w, h) { // «Gaseosa Trueno», pintado en el muro hace muchos años
  const e = 2, c = lienzo(w * e, h * e), g = c.getContext('2d'), r = mulberry(21); g.scale(e, e);
  caja(g, 0, 0, w, h, '#1f6f7d'); const cx = w * .825, cy = h * .56; g.save(); g.translate(cx, cy);
  for (let i = 0; i < 18; i++) { g.rotate(6.2832 / 18); forma(g, '#f2c14b', 0, 0, 700, -58, 700, 58); } g.restore(); bola(g, cx, cy, 104, '#f8ecd0');
  g.save(); g.translate(cx, cy + 12); g.rotate(.14); // la botella
  g.fillStyle = '#d23b26'; g.beginPath(); g.moveTo(-13, -150); g.lineTo(13, -150); g.lineTo(14, -92); g.quadraticCurveTo(42, -66, 42, -30); g.lineTo(42, 122); g.quadraticCurveTo(42, 134, 30, 134); g.lineTo(-30, 134); g.quadraticCurveTo(-42, 134, -42, 122); g.lineTo(-42, -30); g.quadraticCurveTo(-42, -66, -14, -92); g.fill();
  caja(g, -17, -166, 34, 17, '#23262b'); caja(g, -42, 0, 84, 66, '#f8ecd0'); forma(g, '#23262b', 10, 4, -20, 37, -3, 37, -11, 63, 20, 27, 3, 27); caja(g, -34, -28, 9, 150, 'rgba(255,255,255,.32)');
  for (const [a, b, q] of [[-22, 90, 5], [12, 104, 6], [20, 82, 4], [-6, 112, 4]]) bola(g, a, b, q, 'rgba(255,255,255,.6)'); g.restore();
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const letra = (t, a, b, s, k, an) => { g.font = `${s}px "Passion One",Impact,sans-serif`; g.fillStyle = '#23262b'; g.fillText(t, a + 5, b + 5, an); g.fillStyle = k; g.fillText(t, a, b, an); };
  letra('Gaseosa', 26, 128, 104, '#f8ecd0', 330); letra('TRUENO', 24, 262, 150, '#f2c14b', 372); letra('la que hace pum', 28, 326, 50, '#f8ecd0', 330);
  g.globalCompositeOperation = 'destination-out'; // desconchones
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${r() * .5})`; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3); }
  for (let i = 0; i < 9; i++) { const a = r() * w, b = r() < .5 ? h - r() * 60 : r() * h; for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(0,0,0,.8)'; g.beginPath(); g.ellipse(a + (r() - .5) * 46, b + (r() - .5) * 24, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, 6.3); g.fill(); } }
  return c;
}
const GLIFOS = [ // el ojo, el agua, el sol, la pluma, la escalera
  g => { g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, -13, 13, 0); g.quadraticCurveTo(0, 9, -13, 0); g.moveTo(-4, 4); g.lineTo(-7, 13); g.moveTo(3, 4); g.quadraticCurveTo(6, 13, 13, 11); g.stroke(); bola(g, 0, -1, 3.4, g.strokeStyle); },
  g => { for (const y of [-7, 0, 7]) { g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(-13 + k * 4.4, y + (k % 2 ? -3 : 3)); g.stroke(); } },
  g => { g.beginPath(); g.arc(0, -2, 8, 0, 6.3); g.stroke(); bola(g, 0, -2, 2.4, g.strokeStyle); g.beginPath(); g.moveTo(-12, 12); g.lineTo(12, 12); g.stroke(); },
  g => { g.beginPath(); g.moveTo(-3, 14); g.lineTo(-3, -12); g.quadraticCurveTo(9, -13, 7, 0); g.lineTo(7, 5); g.lineTo(-3, 5); g.stroke(); },
  g => { g.beginPath(); g.ellipse(0, -7, 5, 6.5, 0, 0, 6.3); g.moveTo(0, 0); g.lineTo(0, 14); g.moveTo(-8, 4); g.lineTo(8, 4); g.stroke(); }
];
const ENCIMA = {
  torre(g, r, B, L) { for (let i = 0; i < 26; i++) { const x = B.x + r() * B.w, y = B.y + r() * B.h; const s = g.createLinearGradient(0, y, 0, y + 60); s.addColorStop(0, 'rgba(90,62,48,.28)'); s.addColorStop(1, 'rgba(90,62,48,0)'); caja(g, x, y, 3 + r() * 8, 60, s); }
    const t = L[L.length - 1], u = t.x + t.w / 2; caja(g, t.x, t.y, t.w, t.h, '#4f8f96'); for (const k of [8, 38]) caja(g, t.x, t.y + k, t.w, 4, '#2f5f68'); g.font = '19px "Passion One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f5ead2'; g.fillText('AGUA', u, t.y + 26); },
  muro(g, r, B) { g.globalAlpha = .93; g.drawImage(anuncio(B.x, B.y, B.w, B.h), B.x, B.y, B.w, B.h); g.globalAlpha = 1; },
  piramide(g, r, B, L) {
    for (const { x, y, w, h } of L) if (r() < .3 && y < 880) { g.save(); g.translate(x + w / 2, y + h / 2); g.lineWidth = 3; g.strokeStyle = r() < .4 ? '#2c7f86' : '#a4502c'; GLIFOS[r() * GLIFOS.length | 0](g); g.restore(); }
    const t = L[L.length - 1], x = B.x + B.w / 2, y = B.y + B.h; caja(g, t.x, t.y, t.w, t.h, '#f7cf3f'); forma(g, '#fff0a0', t.x, t.y, t.x + t.w * .6, t.y, t.x, t.y + t.h * .8);
    forma(g, '#8a4a28', x - 52, y, x - 38, y - 118, x + 38, y - 118, x + 52, y); forma(g, '#2b1b1c', x - 36, y, x - 26, y - 102, x + 26, y - 102, x + 36, y); caja(g, x - 50, y - 128, 100, 13, '#2c7f86'); bola(g, x, y - 122, 8, '#f7cf3f');
    const s = g.createLinearGradient(x - 60, 0, B.x + B.w, 0); s.addColorStop(0, 'rgba(130,50,30,0)'); s.addColorStop(1, 'rgba(130,50,30,.34)'); caja(g, B.x, B.y, B.w, B.h, s);
  },
  castillo(g, r, B) {
    const x = B.x + B.w / 2, y = B.y + B.h, arco = (a, b, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(a - w, b); g.lineTo(a - w, b - h + w); g.arc(a, b - h + w, w, Math.PI, 0); g.lineTo(a + w, b); g.fill(); };
    arco(x, y, 66, 158, '#7a6c66'); arco(x, y, 54, 144, '#5a351f'); for (let k = -45; k < 54; k += 15) caja(g, x + k, y - 130, 2, 130, 'rgba(25,10,8,.5)'); for (const k of [-34, -84]) caja(g, x - 54, y + k, 108, 8, '#2b2a2d'); bola(g, x + 12, y - 58, 6, '#e6b33c');
    for (const t of [B.x + 60, B.x + B.w - 60]) {
      for (const k of [392, 150]) { arco(t, y - k + 46, 12, 48, '#3a2c33'); }
      forma(g, '#c23327', t - 24, y - 318, t + 24, y - 318, t + 24, y - 196, t, y - 172, t - 24, y - 196); caja(g, t - 28, y - 324, 56, 7, '#5a351f'); g.save(); g.translate(t, y - 258); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); forma(g, '#f3c64c', 0, -4, 7, -20, 0, -26, -7, -20); } bola(g, 0, 0, 5, '#f3c64c'); g.restore();
    }
    for (const k of [-1, 1]) arco(x + k * 112, y - 96, 15, 52, '#3a2c33');
    for (let i = 0; i < 190; i++) { const u = r() * r(), a = B.x + 112 + r() * 74 * (1 - u); g.fillStyle = r() < .5 ? '#4e7a4a' : '#38603d'; g.beginPath(); g.ellipse(a, y - u * 190, 5, 3.4, r() * 3, 0, 6.3); g.fill(); } // hiedra
  },
  puente(g, r, B, L) {
    for (const { x, y, w, h } of L) if (h > 100) { for (let k = 0, f = 0; k < h; k += 26, f++) { caja(g, x, y + k, w, 2.5, 'rgba(50,40,40,.4)'); caja(g, x, y + k + 2.5, w, 2, 'rgba(255,248,225,.35)'); for (const q of f % 2 ? [w * .5] : [w * .25, w * .75]) caja(g, x + q, y + k, 2.5, 26, 'rgba(50,40,40,.34)'); } for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(70,110,70,.4)'; g.beginPath(); g.ellipse(x + r() * w, y + h - r() * r() * 110, 6, 3.6, 0, 0, 6.3); g.fill(); } }
    for (const { x, y, w, h } of L) if (h > 30 && h < 40) { raya(g, 'rgba(84,44,18,.75)', 3, x + 3, y + 3, x + w - 3, y + h - 3); g.strokeStyle = 'rgba(84,44,18,.75)'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4); } }
};
// devuelve { c, x, y, e, pisos }: el lienzo, dónde empieza en el mundo y cuántos píxeles por unidad
function pintaObra(escena, L, cuartos, e) {
  const x = Math.min(...L.map(p => p.x)), y = Math.min(...L.map(p => p.y)), w = Math.max(...L.map(p => p.x + p.w)) - x, h = Math.max(...L.map(p => p.y + p.h)) - y, B = { x, y, w, h };
  const c = lienzo(w * e, h * e), g = c.getContext('2d'), r = mulberry(11); g.setTransform(e, 0, 0, e, -x * e, -y * e);
  pintaPiezas(g, escena, L, r); g.save(); g.globalCompositeOperation = 'source-atop'; ENCIMA[escena]?.(g, r, B, L); g.restore(); cantos(g, L, escena);
  let pisos = null; if (cuartos?.length) { pisos = lienzo(w * e, h * e); const p = pisos.getContext('2d'); p.setTransform(e, 0, 0, e, -x * e, -y * e); cuartos.forEach((q, i) => habitacion(p, r, q.x, q.y, q.w, q.h, q.tipo, q.i)); ponGrano(p, x, y, w, h, .5, .5); p.globalCompositeOperation = 'destination-in'; p.beginPath(); for (const q of cuartos) p.rect(q.x, q.y, q.w, q.h); p.fill(); }
  return { c, x, y, e, pisos };
}
