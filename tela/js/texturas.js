// Todo lo que se ve de cerca se teje aquí: no hay ninguna foto.
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
// ruido de valor que se repite cada px × py
export function ruidoP(x, y, px, py, s) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
  const a = hash(mod(i, px), mod(j, py), s), b = hash(mod(i + 1, px), mod(j, py), s), c = hash(mod(i, px), mod(j + 1, py), s), d = hash(mod(i + 1, px), mod(j + 1, py), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (u, v, px, py, s, o) => { let r = 0, a = .5, t = 0; for (let k = 0; k < o; k++) { r += a * ruidoP(u * px, v * py, px, py, s + k); t += a; a *= .5; px *= 2; py *= 2; } return r / t; };

const T = 256;
// altura (0..1) y mezcla del segundo hilo, por tipo de tejido
const lomo = t => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
const TRAMAS = {
  tafetan: (u, v) => cruce(u, v, 8, (i, j) => (i + j) & 1, .96),
  lino: (u, v) => {
    const g = .34, u0 = u, v0 = v; u += g / 12 * ((fbm(u0, v0, 12, 3, 5, 2) - .5) * 2 + (fbm(u0, v0, 2, 2, 15, 2) - .5) * 2.4); v += g / 12 * ((fbm(u0, v0, 3, 12, 9, 2) - .5) * 2 + (fbm(u0, v0, 2, 2, 19, 2) - .5) * 2.4);
    const r = cruce(mod(u, 1), mod(v, 1), 12, (i, j) => (i + j) & 1, .68 + .5 * fbm(u0, v0, 4, 4, 3, 2)); r[0] *= .86 + .28 * (r[1] ? fbm(u0, v0, 8, 64, 23, 2) : fbm(u0, v0, 64, 8, 27, 2)); return r;
  },
  sarga: (u, v) => { // sarga 3/1: el índigo tapa tres pasadas y la trama cruda asoma en diagonal
    const n = 12, x = u * n, fx = x - Math.floor(x), d = mod((v * n * .75 - Math.floor(x) - fx * .55), 4) / 4, t = lomo(fx), f = .1 * Math.sin((fx * 2 + v * n * .8) * 12.57);
    const largo = d < .8 ? lomo(d / .8) ** .5 : 0; return largo * t > .3 ? [Math.min(1, t * (.45 + .55 * largo) + f * t), 0] : [.3 + .25 * lomo((d - .8) / .2) , .9];
  },
  raso: (u, v) => cruce(u, v, 10, (i, j) => mod(i * 2 + j, 5) == 0 ? 0 : 1, 1),
  pelo: (u, v) => [.5 * fbm(u, v, 64, 64, 21, 2) + .5 * fbm(u, v, 24, 24, 31, 2), 0],
  punto: (u, v) => { // dos brazos inclinados por punto
    const n = 6, m = 8, x = u * n, i = Math.floor(x), fx = x - i, lado = fx < .5 ? 1 : 0, t = lado ? fx * 2 : (1 - fx) * 2; // t: 0 fuera, 1 centro
    const y = v * m - t * .62, fy = y - Math.floor(y), a = lomo(Math.min(1, Math.max(0, t * .94 + .03))), b = lomo(fy);
    const fibra = .1 * Math.sin((t * 3 + fy * 1.2) * 12.6);
    return [Math.min(1, a * .55 + b * .5 + fibra * b), 0];
  }
};
function cruce(u, v, n, encima, ancho) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const e = (t) => { t = (t - .5) / ancho + .5; return t < 0 || t > 1 ? 0 : lomo(t); };
  const ur = encima(mod(i, n), mod(j, n)), la = encima(mod(i, n), mod(j + 1, n)), lb = encima(mod(i, n), mod(j - 1, n)), ta = encima(mod(i + 1, n), mod(j, n)), tb = encima(mod(i - 1, n), mod(j, n));
  // el hilo que va por encima se arquea y se hunde al llegar al borde si allí cambia de cara
  const hv = e(fx) * (ur ? 1 - .55 * ((fy > .5 ? !la : !lb) ? (2 * Math.abs(fy - .5)) ** 2 : 0) : .3), hh = e(fy) * (!ur ? 1 - .55 * ((fx > .5 ? ta : tb) ? (2 * Math.abs(fx - .5)) ** 2 : 0) : .3);
  return hv > hh ? [hv, 0] : [hh, 1];
}

// rg: normal, b: altura, a: segundo hilo
export function trama(tipo) {
  const f = TRAMAS[tipo], al = new Float32Array(T * T), mz = new Float32Array(T * T), d = new Uint8Array(T * T * 4);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const [h, m] = f((x + .5) / T, (y + .5) / T); al[y * T + x] = h; mz[y * T + x] = m; }
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const k = y * T + x, dx = al[y * T + (x + 1) % T] - al[y * T + (x + T - 1) % T], dy = al[((y + 1) % T) * T + x] - al[((y + T - 1) % T) * T + x];
    d[k * 4] = Math.max(0, Math.min(255, 127.5 - dx * 300)); d[k * 4 + 1] = Math.max(0, Math.min(255, 127.5 - dy * 300)); d[k * 4 + 2] = al[k] * 255; d[k * 4 + 3] = mz[k] * 255;
  }
  return d;
}
export function ruido() {
  const d = new Uint8Array(T * T * 4);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const u = x / T, v = y / T, k = (y * T + x) * 4; d[k] = 255 * fbm(u, v, 4, 4, 1, 5); d[k + 1] = 255 * fbm(u, v, 5, 5, 40, 5); d[k + 2] = 255 * fbm(u, v, 32, 32, 70, 3); d[k + 3] = 255 * hash(x, y, 99); }
  return d;
}
// pendientes de dos familias de arrugas: rg cuando se encoge a lo ancho, ba cuando se encoge a lo largo
export function arrugas() {
  const h = (u, v, s) => { const w = fbm(u, v, 3, 3, s + 3, 3) * 1.4, a = ruidoP(u * 9 + w * 3, v * 2 + w, 9, 2, s), b = ruidoP(u * 17 + w * 4, v * 4 + w, 17, 4, s + 1); return (1 - Math.abs(2 * a - 1)) ** 1.6 + .45 * (1 - Math.abs(2 * b - 1)) ** 2; };
  const A = new Float32Array(T * T), B = new Float32Array(T * T), d = new Uint8Array(T * T * 4), c = v => Math.max(0, Math.min(255, 127.5 + v * 620));
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { A[y * T + x] = h(x / T, y / T, 11); B[y * T + x] = h(y / T, x / T, 57); }
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const k = y * T + x, r = y * T + (x + 1) % T, l = y * T + (x + T - 1) % T, b = ((y + 1) % T) * T + x, t = ((y + T - 1) % T) * T + x;
    d[k * 4] = c(A[l] - A[r]); d[k * 4 + 1] = c(A[t] - A[b]); d[k * 4 + 2] = c(B[l] - B[r]); d[k * 4 + 3] = c(B[t] - B[b]);
  }
  return d;
}
// sombra de las hojas de una parra: blanco = pasa el sol
export function hojas() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let s = 1; const R = () => hash(s++, 7, 3);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#000'; g.strokeStyle = '#000';
  const hoja = (x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); for (let k = 0; k <= 60; k++) { const t = k / 60 * 6.283, q = r * (.62 + .38 * Math.abs(Math.cos(t * 2.5)) ** .7) * (1 - .25 * Math.cos(t)); g.lineTo(Math.cos(t) * q, Math.sin(t) * q); } g.fill(); g.restore(); };
  for (let k = 0; k < 5; k++) { let x = R() * 512, y = -20, a = 1.2 + R() * .8; for (let i = 0; i < 26; i++) { const nx = x + Math.cos(a) * 16, ny = y + Math.sin(a) * 16; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += (R() - .5) * .7; if (y > 420) break; if (R() < .75 * (1 - y / 520)) hoja(x + (R() - .5) * 60, y + (R() - .5) * 50, 16 + R() * 20, R() * 6.28); } }
  for (let k = 0; k < 46; k++) { const y = R() ** 2 * 330; hoja(R() * 512, y, 14 + R() * 22, R() * 6.28); }
  return c;
}
// lo que hay al otro lado de la ventana, desenfocado de nacimiento
export function jardin() {
  const c = document.createElement('canvas'); c.width = 96; c.height = 128; const g = c.getContext('2d'); let s = 1; const R = () => hash(s++, 3, 8);
  const l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, '#dcebf2'); l.addColorStop(.45, '#eaf0d8'); l.addColorStop(.62, '#a9c077'); l.addColorStop(1, '#6f8d4a'); g.fillStyle = l; g.fillRect(0, 0, 96, 128);
  const col = ['#7ba05b', '#92b56a', '#c7d99a', '#5d8449', '#e9efb8', '#b9d07f'];
  for (let k = 0; k < 170; k++) { const y = 22 + R() * 80; g.globalAlpha = .28; g.fillStyle = col[(R() * 6) | 0]; g.beginPath(); g.arc(R() * 96, y, 3 + R() * 9, 0, 7); g.fill(); }
  g.globalAlpha = .7; for (let k = 0; k < 14; k++) { g.fillStyle = R() < .5 ? '#e98a8f' : '#fff3d0'; g.beginPath(); g.arc(R() * 96, 80 + R() * 35, 1.5 + R() * 2, 0, 7); g.fill(); }
  return c;
}
// retal para el muestrario, iluminado de lado
export function retal(datos, M, tinte, px = 104) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), im = g.createImageData(px, px), h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const A = h(tinte.a), B = h(tinte.b), esc = T / px * (M.trama == 'raso' ? 2.4 : M.trama == 'punto' ? .8 : 1.15);
  for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    const X = Math.floor(x * esc) % T, Y = Math.floor(y * esc) % T, k = (Y * T + X) * 4, u = x / px, v = y / px;
    let C = A; if (M.trama == 'sarga') C = datos[k + 3] > 128 ? B : A;
    else if (tinte.d == 1) C = mod(u * 4, 1) < .42 ? B : A; else if (tinte.d == 2) { const m = (mod(u * 3, 1) < .5) + (mod(v * 3, 1) < .5); C = A.map((q, i) => q + (B[i] - q) * m / 2); }
    else if (tinte.d == 3) C = Math.hypot(mod(u * 4, 1) - .5, mod(v * 4, 1) - .5) < .22 ? B : A; else if (tinte.d == 4) { const m = (mod(u * 2, 1) < .4) + (mod(v * 2, 1) < .4); C = A.map((q, i) => q + (B[i] - q) * m / 2); }
    const nx = datos[k] / 127.5 - 1, ny = datos[k + 1] / 127.5 - 1, pl = Math.sin((u * 1.3 + v * .7) * 6.3); // un pliegue ancho
    let l = .86 + (-nx * .5 - ny * .5) * .34 * Math.min(1, M.relieve) + pl * (M.brillo > .5 ? .3 : M.pelusa > .8 ? .22 : .07), b = M.brillo > .5 ? Math.max(0, pl) ** 6 * 130 : 0; l *= .72 + .28 * datos[k + 2] / 255;
    const i = (y * px + x) * 4; for (let q = 0; q < 3; q++) im.data[i + q] = Math.min(255, C[q] * l * 1.08 + b); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c.toDataURL();
}
