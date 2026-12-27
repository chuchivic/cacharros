// Las formas: convierte la captura de cada demo en una cosa que podría haber en un cajón.
// Cada una dice cuánto mide (para un tamaño base s) y cómo se pinta, centrada en 0,0.
// eslint-disable-next-line no-unused-vars
const Formas = (() => {
const T = Math.PI * 2;
const recto = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
const disco = (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, T); };
// La imagen llena el hueco, recortando lo que sobre
const llena = (c, i, x, y, w, h) => { const iw = i.naturalWidth || i.width, ih = i.naturalHeight || i.height, k = Math.max(w / iw, h / ih), a = w / k, b = h / k; c.drawImage(i, (iw - a) / 2, (ih - b) / 2, a, b, x, y, w, h); };
const lineal = (c, x0, y0, x1, y1, ...p) => { const g = c.createLinearGradient(x0, y0, x1, y1); p.forEach(([t, k]) => g.addColorStop(t, k)); return g; };
const radial = (c, x, y, r0, r1, ...p) => { const g = c.createRadialGradient(x, y, r0, 0, 0, r1); p.forEach(([t, k]) => g.addColorStop(t, k)); return g; };
const metal = (c, claro, medio, oscuro) => { if (!c.createConicGradient) return medio; const g = c.createConicGradient(.6, 0, 0); [claro, medio, oscuro, medio, claro, medio, oscuro, medio, claro].forEach((k, i) => g.addColorStop(i / 8, k)); return g; };
const redonda = k => s => [s * k, s * k];

const F = {
  // Canica de cristal, con la escena dentro
  canica: { mide: redonda(1), redonda: true, suena: 'cristal', pinta(c, i, w) { const r = w / 2;
    c.save(); disco(c, r); c.clip(); llena(c, i, -r * 1.12, -r * 1.12, r * 2.24, r * 2.24);
    c.fillStyle = radial(c, 0, 0, r * .45, r, [0, '#0000'], [.7, '#00061a55'], [1, '#00030fd8']); c.fillRect(-r, -r, w, w); c.restore(); },
    // El brillo no gira con la canica: la luz viene siempre de arriba
    brillo(c, w) { const r = w / 2; c.save(); disco(c, r); c.clip();
      c.fillStyle = radial(c, 0, -r * .16, r * .86, r * 1.02, [0, '#fff0'], [1, '#cfe2ffb0']); c.fillRect(-r, -r, w, w);
      c.save(); c.translate(-r * .36, -r * .5); c.rotate(-.6); c.scale(1, .5); c.beginPath(); c.arc(0, 0, r * .34, 0, T); c.fillStyle = lineal(c, 0, -r * .34, 0, r * .34, [0, '#fffffff2'], [1, '#ffffff30']); c.fill(); c.restore();
      c.beginPath(); c.arc(r * .4, r * .52, r * .07, 0, T); c.fillStyle = '#ffffff90'; c.fill(); c.restore(); } },
  // Chapa de botella
  chapa: { mide: redonda(.92), redonda: true, suena: 'metal', pinta(c, i, w) { const r = w / 2; c.beginPath();
    for (let k = 0; k <= 168; k++) { const a = k / 168 * T, q = r * (.955 + .045 * Math.cos(21 * a)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    c.fillStyle = metal(c, '#fbd46b', '#d99a26', '#93590d'); c.fill(); c.strokeStyle = '#5e360880'; c.lineWidth = r * .02; c.stroke();
    for (let k = 0; k < 21; k++) { const a = (k + .5) / 21 * T; c.beginPath(); c.moveTo(Math.cos(a) * r * .84, Math.sin(a) * r * .84); c.lineTo(Math.cos(a) * r * .91, Math.sin(a) * r * .91); c.strokeStyle = '#4a290680'; c.lineWidth = r * .045; c.stroke(); }
    c.save(); disco(c, r * .81); c.clip(); llena(c, i, -r * .81, -r * .81, r * 1.62, r * 1.62); c.fillStyle = lineal(c, -r, -r, r, r, [.15, '#ffffff59'], [.45, '#fff0'], [1, '#0005']); c.fillRect(-r, -r, w, w); c.restore();
    disco(c, r * .81); c.strokeStyle = '#ffe9a6'; c.lineWidth = r * .03; c.stroke(); } },
  // Lata redonda abierta
  lata: { mide: redonda(1.14), redonda: true, suena: 'metal', pinta(c, i, w) { const r = w / 2;
    disco(c, r); c.fillStyle = metal(c, '#ffffff', '#b9c2cd', '#6c7684'); c.fill(); disco(c, r * .965); c.strokeStyle = '#4b546180'; c.lineWidth = r * .02; c.stroke();
    disco(c, r * .88); c.fillStyle = '#3c434e'; c.fill();
    c.save(); disco(c, r * .85); c.clip(); llena(c, i, -r * .85, -r * .85, r * 1.7, r * 1.7); c.fillStyle = radial(c, r * .05, r * .1, r * .6, r * .88, [0, '#0000'], [1, '#000a']); c.fillRect(-r, -r, w, w); c.restore(); } },
  vinilo: { mide: redonda(1.3), redonda: true, suena: 'plastico', pinta(c, i, w) { const r = w / 2;
    disco(c, r); c.fillStyle = '#121214'; c.fill(); c.lineWidth = r * .008;
    for (let q = .52; q < .97; q += .035) { disco(c, r * q); c.strokeStyle = '#ffffff16'; c.stroke(); }
    if (c.createConicGradient) { const g = c.createConicGradient(.4, 0, 0); [0, .1, .2, .5, .6, .7, 1].forEach((t, k) => g.addColorStop(t, k % 3 === 1 ? '#ffffff48' : '#fff0')); disco(c, r * .98); c.fillStyle = g; c.fill(); }
    c.save(); disco(c, r * .47); c.clip(); llena(c, i, -r * .47, -r * .47, r * .94, r * .94); c.restore(); disco(c, r * .045); c.fillStyle = '#e9e9ec'; c.fill(); } },
  // Sello de correos
  sello: { mide(s, p) { const q = Math.min(1.4, Math.max(.72, p)), a = Math.sqrt(q); return [s * 1.04 * a, s * 1.04 / a]; }, suena: 'papel', pinta(c, i, w, h) { const d = Math.min(w, h) / 11, nx = Math.round(w / d), ny = Math.round(h / d), dx = w / nx, dy = h / ny, m = d * .95;
    c.save(); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.fillStyle = '#fdfbf4'; c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath();
    const muerde = (x, y) => { c.moveTo(x + d * .29, y); c.arc(x, y, d * .29, 0, T); };
    for (let k = 0; k <= nx; k++) { muerde(-w / 2 + k * dx, -h / 2); muerde(-w / 2 + k * dx, h / 2); } for (let k = 1; k < ny; k++) { muerde(-w / 2, -h / 2 + k * dy); muerde(w / 2, -h / 2 + k * dy); }
    c.fill(); c.restore(); llena(c, i, -w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m); } },
  // Caja de cerillas, un poco abierta
  cerillas: { mide: s => [s * 1.28, s * .88], suena: 'papel', pinta(c, i, w, h) { const x = -w / 2, y = -h / 2, b = w * .13, a = w - b;
    recto(c, x + a - 4, y + h * .05, b + 4, h * .9, 2); c.fillStyle = '#d9b27c'; c.fill(); c.fillStyle = '#8a6334'; c.fillRect(x + a, y + h * .1, b * .8, h * .8);
    for (let k = 0; k < 7; k++) { const q = y + h * (.17 + k * .11); c.fillStyle = '#f1d9a8'; c.fillRect(x + a, q - h * .018, b * .5, h * .036); c.beginPath(); c.ellipse(x + a + b * .52, q, b * .2, h * .042, 0, 0, T); c.fillStyle = '#d5342a'; c.fill(); }
    c.fillStyle = lineal(c, x + a, 0, x + a + b * .6, 0, [0, '#0008'], [1, '#0000']); c.fillRect(x + a, y + h * .05, b * .6, h * .9);
    recto(c, x, y, a, h, 3); c.fillStyle = '#ffc42e'; c.fill(); const m = h * .055, f = h * .13; llena(c, i, x + m, y + m, a - 2 * m, h - f - 2 * m);
    c.fillStyle = '#4b2a20'; c.fillRect(x, y + h - f, a, f); c.fillStyle = '#ffffff1f'; for (let k = 0; k < 60; k++) c.fillRect(x + (k * 37 % 100) / 100 * a, y + h - f + (k * 61 % 100) / 100 * f * .85, h * .013, h * .013); } },
  // Diapositiva
  dia: { mide: redonda(1.02), suena: 'plastico', pinta(c, i, w, h) { recto(c, -w / 2, -h / 2, w, h, w * .055); c.fillStyle = lineal(c, 0, -h / 2, 0, h / 2, [0, '#ffffff'], [1, '#d5d9df']); c.fill();
    const a = w * .8, b = h * .56; recto(c, -a / 2 - w * .015, -b / 2 - w * .015, a + w * .03, b + w * .03, w * .035); c.fillStyle = '#9aa1ab'; c.fill();
    c.save(); recto(c, -a / 2, -b / 2, a, b, w * .025); c.clip(); llena(c, i, -a / 2, -b / 2, a, b); c.restore();
    c.fillStyle = '#c3c9d1'; [-1, 1].forEach(k => { recto(c, -w * .1, k * h * .39 - h * .02, w * .2, h * .04, h * .02); c.fill(); }); c.beginPath(); c.arc(-w * .38, h * .39, w * .035, 0, T); c.fillStyle = '#d5342a'; c.fill(); } },
  // Foto instantánea
  foto: { mide: s => [s * .96, s * 1.14], suena: 'papel', pinta(c, i, w, h) { recto(c, -w / 2, -h / 2, w, h, w * .02); c.fillStyle = '#fcfbf7'; c.fill(); const m = w * .065, b = h * .74; llena(c, i, -w / 2 + m, -h / 2 + m, w - 2 * m, b);
    c.fillStyle = lineal(c, -w / 2, -h / 2, w / 2, h / 4, [.2, '#ffffff40'], [.5, '#fff0']); c.fillRect(-w / 2 + m, -h / 2 + m, w - 2 * m, b); } },
  vaso: { mide: s => [s * .86, s * 1.24], suena: 'cristal', pinta(c, i, w, h) { const r = w * .15, g = w * .045; recto(c, -w / 2, -h / 2, w, h, [w * .03, w * .03, r, r]); c.fillStyle = '#eaf6ff'; c.fill();
    c.save(); recto(c, -w / 2 + g, -h / 2 + g * .5, w - 2 * g, h - g * 2.6, [w * .02, w * .02, r * .8, r * .8]); c.clip(); llena(c, i, -w / 2 + g, -h / 2 + g * .5, w - 2 * g, h - g * 2.6); c.fillStyle = lineal(c, -w / 2, 0, w / 2, 0, [.05, '#fff9'], [.16, '#fff1'], [.8, '#fff0'], [.95, '#ffffff70']); c.fillRect(-w / 2, -h / 2, w, h); c.restore(); } },
  // Un objeto recortado, tal cual
  suelto: { mide(s, p) { const a = Math.sqrt(p) * 1.24; return [s * a, s * 1.24 * 1.24 / a]; }, suena: 'madera', pinta(c, i, w, h) { c.drawImage(i, -w / 2, -h / 2, w, h); } },
  // El paquete del día: papel de estraza y cuerda
  paquete: { mide: s => [s * 1.3, s * 1.12], suena: 'papel', pinta(c, dia, w, h) { const x = -w / 2, y = -h / 2;
    recto(c, x, y, w, h, w * .025); c.fillStyle = lineal(c, x, y, -x, -y, [0, '#dcae74'], [.5, '#cd9a5c'], [1, '#b17d42']); c.fill(); c.save(); c.clip();
    [[-.5, -.2, -.2, -.5], [.5, .16, .22, .5], [-.5, .3, -.28, .5], [.1, -.5, .5, -.16], [-.34, -.5, -.05, .5]].forEach(([a, b, d, e], k) => { c.beginPath(); c.moveTo(a * w, b * h); c.lineTo(d * w, e * h); c.strokeStyle = k % 2 ? '#7a4f1f3d' : '#fff0d23d'; c.lineWidth = w * .012; c.stroke(); });
    c.fillStyle = '#7a4f1f38'; c.fillRect(x, y + h * .87, w, h * .13); c.fillStyle = '#fff0d230'; c.fillRect(x, y, w, h * .035); c.restore();
    const g = w * .034, cuerda = (a, b, d, e) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.strokeStyle = '#6b150f66'; c.lineWidth = g * 1.7; c.stroke(); c.strokeStyle = '#d5342a'; c.lineWidth = g; c.stroke(); };
    const nx = -w * .16, ny = -h * .08; cuerda(nx, y, nx, -y); cuerda(x, ny, -x, ny);
    c.lineCap = 'round'; for (const [k, l] of [[g * 1.9, '#6b150f'], [g * 1.15, '#ee4a3e']]) { c.strokeStyle = l; c.lineWidth = k; c.beginPath(); c.moveTo(nx, ny); c.bezierCurveTo(nx - w * .26, ny - h * .3, nx - w * .3, ny + h * .12, nx, ny); c.bezierCurveTo(nx + w * .26, ny - h * .3, nx + w * .3, ny + h * .12, nx, ny); c.moveTo(nx, ny); c.lineTo(nx - w * .09, ny + h * .25); c.moveTo(nx, ny); c.lineTo(nx + w * .07, ny + h * .27); c.stroke(); } disco(c, 0); c.beginPath(); c.arc(nx, ny, g * 1.25, 0, T); c.fillStyle = '#d5342a'; c.fill();
    // La etiqueta, con la fecha
    c.save(); c.translate(w * .235, h * .235); c.rotate(-.1); recto(c, -w * .2, -h * .17, w * .4, h * .34, w * .025); c.fillStyle = '#5a371040'; c.fill(); c.translate(-w * .008, -h * .012); recto(c, -w * .2, -h * .17, w * .4, h * .34, w * .025); c.fillStyle = '#fffdf6'; c.fill();
    c.fillStyle = '#14245f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${h * .145}px "Lilita One",Impact,sans-serif`; c.fillText('Hoy', 0, -h * .055, w * .36); c.font = `600 ${h * .085}px Figtree,system-ui,sans-serif`; c.fillText(dia, 0, h * .085, w * .36); c.restore(); } },
};

// Un lienzo con la cosa pintada a w×h, con dpr puntos por píxel y un margen m alrededor
const lienzo = (w, h, m, dpr, pinta) => { const l = document.createElement('canvas'); l.width = Math.ceil((w + 2 * m) * dpr); l.height = Math.ceil((h + 2 * m) * dpr); const c = l.getContext('2d'); c.imageSmoothingQuality = 'high'; c.scale(dpr, dpr); c.translate(w / 2 + m, h / 2 + m); pinta(c); return l; };
const mide = (forma, s, i) => F[forma].mide(s, i?.naturalWidth ? i.naturalWidth / i.naturalHeight : 1);
const pinta = (forma, i, w, h, dpr) => lienzo(w, h, 1, dpr, c => F[forma].pinta(c, i, w, h));
const brillo = (forma, w, dpr) => F[forma].brillo && lienzo(w, w, 1, dpr, c => F[forma].brillo(c, w));
// La sombra es la silueta, borrosa. shadowBlur y no filter, que en Safari no va.
const sombra = (cosa, w, h, b) => lienzo(w, h, 2 * b, 1, c => { c.shadowColor = '#03071a'; c.shadowBlur = b; c.shadowOffsetX = 4000; c.drawImage(cosa, -w / 2 - 4000, -h / 2, w, h); });
// El contorno por donde choca: el casco de lo que no es transparente
const contorno = (forma, cosa, w, h) => { const f = F[forma]; if (f.redonda) return null; if (forma !== 'suelto') return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const N = 40, p = []; try { const l = document.createElement('canvas'); l.width = l.height = N; const c = l.getContext('2d', { willReadFrequently: true }); c.drawImage(cosa, 0, 0, N, N); const d = c.getImageData(0, 0, N, N).data;
    for (let y = 0; y < N; y++) { let a = -1, b = -1; for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 110) { if (a < 0) a = x; b = x + 1; } if (a >= 0) for (const [x, q] of [[a, y], [b, y], [a, y + 1], [b, y + 1]]) p.push([(x / N - .5) * w, (q / N - .5) * h]); }
  } catch { /* abierto como archivo no deja leer los puntos: vale el rectángulo */ }
  return p.length > 3 ? p : contorno('foto', cosa, w, h); };
return { mide, pinta, brillo, sombra, contorno, suena: f => F[f].suena };
})();
