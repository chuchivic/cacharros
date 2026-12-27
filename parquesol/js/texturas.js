// Fachadas pintadas al arrancar. Cada capa son 4 módulos de ancho por 4 plantas (cada módulo, unos 3,2 x 3 m).
// tFach: color; alfa = cuánto lo tiñe el color del edificio. tHueco: rojo = hueco en el muro, verde = vidrio.
import * as THREE from 'three';

export const CAPA = { liso: 0, ladrillo: 1, bandas: 2, terraza: 3, zigzag: 4, adosado: 5, publico: 6, nave: 7, moderno: 8, bajo: 9, tienda: 10, ciego: 11, zocalo: 12, teja: 13 };
export const CON_BALCON = { 1: 1, 2: 2, 3: 1, 4: 1 }; // capa -> columna (0-3) con puerta a balcón
const N = 14, S = 1024, M = S / 4;
let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + azar() * (b - a);

function lienzo(s) { const c = document.createElement('canvas'); c.width = c.height = s; return c.getContext('2d', { willReadFrequently: true }); }
class Pintor {
  constructor() { this.c = lienzo(S); this.w = lienzo(S); this.h = lienzo(S / 2); this.h.scale(0.5, 0.5); }
  limpia() { this.c.fillStyle = '#fff'; this.c.fillRect(0, 0, S, S); this.w.fillStyle = '#fff'; this.w.fillRect(0, 0, S, S); this.h.fillStyle = '#000'; this.h.fillRect(0, 0, S, S); }
  /** Rectángulo; tinte: cuánto toma el color del edificio (0 = suyo propio). */
  r(x, y, w, h, color, tinte = 0) { this.c.fillStyle = color; this.c.fillRect(x, y, w, h); const t = Math.round(tinte * 255); this.w.fillStyle = `rgb(${t},${t},${t})`; this.w.fillRect(x, y, w, h); }
  hueco(x, y, w, h) { this.h.fillStyle = '#f00'; this.h.fillRect(x, y, w, h); }
  vidrio(x, y, w, h) { const g = this.c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#2c3236'); g.addColorStop(1, '#14181b'); this.r(x, y, w, h, '#1e2326'); this.c.fillStyle = g; this.c.fillRect(x, y, w, h); if (azar() < 0.5) { this.c.fillStyle = `rgba(120,104,84,${entre(0.12, 0.3)})`; this.c.fillRect(x + w * azar() * 0.6, y + h * entre(0.35, 0.7), w * entre(0.2, 0.4), h); } this.h.fillStyle = '#ff0'; this.h.fillRect(x, y, w, h); }
  ladrillo(claro = 1) { // hiladas de 5 cm: de cerca se cuentan, de lejos hacen un paño liso
    const c = this.c; this.r(0, 0, S, S, `rgb(${198 * claro | 0},${194 * claro | 0},${188 * claro | 0})`, 0.72); this.w.fillStyle = 'rgb(255,255,255)'; const a = 20, h = 4; for (let y = 0, k = 0; y < S; y += h, k++) for (let x = k % 2 ? -a / 2 : 0; x < S; x += a) { const v = (azar() < 0.07 ? entre(176, 205) : entre(214, 243)) * claro | 0; c.fillStyle = `rgb(${v},${v * entre(0.96, 1) | 0},${v * entre(0.94, 0.99) | 0})`; c.fillRect(x, y, a - 1, h - 1); this.w.fillRect(x, y, a - 1, h - 1); }
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${azar() < 0.5 ? '40,30,24' : '255,250,240'},.035)`; c.fillRect(azar() * S, azar() * S, entre(60, 300), entre(20, 120)); }
  }
  revoco(v = 238) { this.r(0, 0, S, S, `rgb(${v},${v},${v})`, 1); for (let i = 0; i < 2600; i++) { const g = v + entre(-13, 13) | 0; this.c.fillStyle = `rgba(${g},${g},${g},.35)`; this.c.fillRect(azar() * S, azar() * S, entre(4, 40), entre(3, 30)); } }
  /** Ventana con marco, dos hojas y persiana a una altura al azar. */
  ventana(x, y, w, h, { marco = '#d9d6cf', persiana = '#cfc9bb', baja = null, hojas = 2, alfeizar = true } = {}) {
    this.hueco(x, y, w, h); this.r(x, y, w, h, marco); const m = 6, n = (w - m) / hojas; for (let i = 0; i < hojas; i++) this.vidrio(x + m + i * n, y + m, n - m, h - 2 * m);
    const p = baja ?? (azar() < 0.3 ? 0 : azar() < 0.2 ? 1 : entre(0.12, 0.65)); if (p > 0) { const q = h * p; this.r(x + 3, y, w - 6, q, persiana); this.c.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 5; k < q; k += 6) this.c.fillRect(x + 3, y + k, w - 6, 1.6); this.h.fillStyle = '#f00'; this.h.fillRect(x + 3, y, w - 6, q); }
    else if (azar() < 0.6) { this.c.fillStyle = 'rgba(236,230,214,.5)'; this.c.fillRect(x + m, y + m, w * entre(0.15, 0.4), h - 2 * m); } // visillo
    if (alfeizar) { const c = this.c; for (let k = 0; k < 9; k++) { const u = x + azar() * w, l = entre(18, 62), g = c.createLinearGradient(0, y + h, 0, y + h + l); g.addColorStop(0, 'rgba(38,32,26,.2)'); g.addColorStop(1, 'rgba(38,32,26,0)'); c.fillStyle = g; c.fillRect(u, y + h + 6, entre(3, 14), l); } this.r(x - 5, y + h, w + 10, 7, '#c4beb1'); this.sombra(x - 5, y + h + 7, w + 10, 4, 0.34); } this.c.fillStyle = 'rgba(0,0,0,.3)'; this.c.fillRect(x, y, w, 5);
  }
  sombra(x, y, w, h, a) { this.c.fillStyle = `rgba(20,16,14,${a})`; this.c.fillRect(x, y, w, h); }
}

const PINTA = {
  liso(p) { p.revoco(240); },
  zocalo(p) { p.r(0, 0, S, S, '#d9d6d0', 1); for (let f = 0, h = 36; f * h < S; f++) for (let x = f % 2 ? -32 : 0; x < S; x += 64) { const v = entre(196, 232) | 0; p.c.fillStyle = `rgb(${v},${v - 2},${v - 6})`; p.c.fillRect(x + 1, f * h + 1, 62, h - 2); } for (let i = 0; i < 26000; i++) { const g = entre(110, 255) | 0; p.c.fillStyle = `rgba(${g},${g},${g},.3)`; p.c.fillRect(azar() * S, azar() * S, 1.6, 1.6); } },
  teja(p) { p.r(0, 0, S, S, '#8a7468', 1); const a = 32, h = 36; for (let y = -h; y < S; y += h) for (let x = 0; x < S; x += a) { const v = entre(176, 250), g = p.c.createLinearGradient(x, 0, x + a, 0); for (const [t, k] of [[0, 0.42], [0.18, 0.8], [0.42, 1], [0.7, 0.8], [1, 0.4]]) g.addColorStop(t, `rgb(${v * k | 0},${v * k * 0.96 | 0},${v * k * 0.92 | 0})`); p.c.fillStyle = g; p.c.fillRect(x, y, a, h); p.sombra(x, y + h - 5, a, 5, 0.38); } },
  ciego(p) { p.ladrillo(); for (let f = 0; f < 4; f++) p.r(0, f * M, S, 9, '#d8d2c6', 0.35); },
  ladrillo(p) { p.ladrillo(); for (let f = 0; f < 4; f++) { p.r(0, f * M, S, 12, '#dad4c8', 0.3); p.sombra(0, f * M + 12, S, 3, 0.25); for (let c = 0; c < 4; c++) { const x = c * M, y = f * M; if (c === 1) p.ventana(x + 48, y + 44, 160, 212, { alfeizar: false }); else p.ventana(x + (c === 3 ? 76 : 58), y + 62, c === 3 ? 104 : 140, 118); } } },
  bandas(p) { p.ladrillo(0.98); for (let f = 0; f < 4; f++) { const y = f * M; p.r(0, y + 186, S, 70, '#e9e5da', 0.15); p.sombra(0, y + 186, S, 3, 0.2); for (let c = 0; c < 4; c++) { const x = c * M; if (c === 2) p.ventana(x + 28, y + 40, 200, 216, { marco: '#4a4038', alfeizar: false, hojas: 3 }); else p.ventana(x + 40, y + 60, 176, 122, { marco: '#4a4038', persiana: '#8a7763' }); } } },
  terraza(p) { p.revoco(236); for (let f = 0; f < 4; f++) { const y = f * M; p.r(0, y, S, 20, '#b9a78f', 0.5); for (let c = 0; c < 4; c++) { const x = c * M; if (c === 1) p.ventana(x + 20, y + 38, 216, 218, { hojas: 3, alfeizar: false, marco: '#efece4' }); else { p.ventana(x + 62, y + 60, 132, 124, { marco: '#efece4', persiana: '#e4dfd2' }); if (c === 3) p.r(x + 214, y + 20, 26, 236, '#a8643f', 0.3); } } } },
  zigzag(p) { p.revoco(240); for (let f = 0; f < 4; f++) { const y = f * M; p.r(0, y, S, 16, '#8fb39a'); p.sombra(0, y + 16, S, 4, 0.18); for (let c = 0; c < 4; c++) { const x = c * M; p.ventana(x + (c === 1 ? 24 : 50), y + (c === 1 ? 40 : 58), c === 1 ? 208 : 156, c === 1 ? 216 : 122, { marco: '#6f9480', persiana: '#dfe5da', alfeizar: c !== 1 }); } } },
  adosado(p) { p.ladrillo(); for (let f = 0; f < 4; f++) { const y = f * M; p.r(0, y, S, 10, '#e7dfcf', 0.2); for (let c = 0; c < 4; c++) { const x = c * M; if (f % 2 && c % 2 === 0) { p.hueco(x + 70, y + 50, 96, 206); p.r(x + 70, y + 50, 96, 206, c ? '#4c3524' : '#6b4a30'); p.sombra(x + 70, y + 50, 96, 7, 0.4); p.r(x + 152, y + 150, 6, 18, '#d9c27a'); } else p.ventana(x + 62, y + 56, 130, 120, { marco: '#5d4632', persiana: '#7d6248' }); } } },
  publico(p) { p.ladrillo(); for (let f = 0; f < 4; f++) { const y = f * M; p.r(0, y + 40, S, 14, '#d5cfc2'); p.r(0, y + 196, S, 14, '#d5cfc2'); for (let c = 0; c < 4; c++) p.ventana(c * M + 12, y + 54, M - 24, 142, { marco: '#7c2f28', hojas: 3, persiana: '#e2ddd0', baja: azar() < 0.55 ? 0 : entre(0.1, 0.5), alfeizar: false }); } },
  nave(p) { p.r(0, 0, S, S, '#f0f1f2', 1); for (let x = 0; x < S; x += 16) { p.sombra(x, 0, 5, S, 0.13); p.c.fillStyle = 'rgba(255,255,255,.5)'; p.c.fillRect(x + 8, 0, 3, S); } for (let f = 0; f < 4; f += 2) p.sombra(0, f * M, S, 5, 0.25); },
  moderno(p) { p.revoco(236); for (let y = 0; y < S; y += 128) p.sombra(0, y, S, 2, 0.2); for (let x = 0; x < S; x += 128) p.sombra(x, 0, 2, S, 0.14); for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) if ((c + f) % 4 !== 3) { p.hueco(c * M, f * M + 70, M, 130); p.r(c * M, f * M + 70, M, 130, '#80878c'); p.vidrio(c * M + 4, f * M + 76, M - 8, 118); } },
  bajo(p) { // cuatro bajos distintos, uno por fila
    p.ladrillo(0.94); for (let f = 0; f < 4; f++) { const y = f * M; p.r(0, y + 226, S, 30, '#a39c90', 0.1); p.r(0, y, S, 14, '#d8d2c6', 0.2);
      for (let c = 0; c < 4; c++) { const x = c * M, k = (c + f * 2) % 4; if (k === 1) { p.hueco(x + 34, y + 40, 188, 216); p.r(x + 34, y + 40, 188, 216, '#5b4a3c'); p.vidrio(x + 44, y + 50, 78, 200); p.vidrio(x + 134, y + 50, 78, 200); p.r(x + 126, y + 140, 5, 40, '#d8c999'); } // portal
        else if (k === 3 && f % 2) { p.hueco(x + 14, y + 52, 228, 204); p.r(x + 14, y + 52, 228, 204, '#8d9389'); for (let q = 0; q < 204; q += 22) p.sombra(x + 14, y + 52 + q, 228, 2, 0.3); } // garaje
        else { p.ventana(x + 58, y + 66, 140, 96, { baja: entre(0.2, 1) }); p.c.strokeStyle = 'rgba(30,30,30,.75)'; p.c.lineWidth = 2.5; for (let q = 0; q <= 140; q += 14) { p.c.beginPath(); p.c.moveTo(x + 58 + q, y + 66); p.c.lineTo(x + 58 + q, y + 162); p.c.stroke(); } } } } },
  tienda(p) { // rótulos inventados: ningún comercio real
    p.revoco(214); const R = [['Frutas y verduras', '#2f6b3a'], ['PAN', '#8a4b20'], ['Farmacia', '#1d7a4c'], ['Bar', '#7a1f1f'], ['Papelería', '#28508a'], ['Peluquería', '#5a3a70'], ['Ultramarinos', '#6b5a1e'], ['Zapatería', '#3a3a3a'], ['Café', '#4a2d1c'], ['Libros', '#1f4a57'], ['Flores', '#8a2f5a'], ['Ferretería', '#8a5a12'], ['Mercería', '#8c4a5e'], ['Droguería', '#2c6470'], ['Pescados', '#1f5a8c'], ['Relojes', '#303a4a']];
    for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) { const x = c * M, y = f * M, [t, k] = R[f * 4 + c]; p.r(x + 6, y + 10, M - 12, 48, k); p.c.fillStyle = '#f6f1e4'; p.c.font = `600 ${t.length > 11 ? 25 : 33}px Georgia, serif`; p.c.textAlign = 'center'; p.c.textBaseline = 'middle'; p.c.fillText(t, x + M / 2, y + 35, M - 30);
      if ((f + c) % 4 === 2) { p.hueco(x + 12, y + 66, M - 24, 190); p.r(x + 12, y + 66, M - 24, 190, '#a4a7a6'); for (let q = 0; q < 190; q += 9) p.sombra(x + 12, y + 66 + q, M - 24, 2, 0.22); } else { p.hueco(x + 12, y + 66, M - 24, 180); p.r(x + 12, y + 66, M - 24, 180, '#3d3f42'); p.vidrio(x + 18, y + 72, 140, 168); p.vidrio(x + 168, y + 72, 64, 172); for (let q = 0; q < 7; q++) { p.c.fillStyle = `hsla(${entre(0, 360)},45%,60%,.6)`; p.c.fillRect(x + 24 + q * 18, y + 236 - entre(20, 70), 14, 60); } p.r(x + 12, y + 240, 150, 16, '#8b8378'); } } },
};

export async function fachadas(renderer, avance = () => {}) {
  const color = new Uint8Array(S * S * 4 * N), hueco = new Uint8Array(S * S / 4 * 2 * N), p = new Pintor();
  for (const [n, k] of Object.entries(CAPA)) {
    p.limpia(); PINTA[n](p); const c = p.c.getImageData(0, 0, S, S).data, w = p.w.getImageData(0, 0, S, S).data, h = p.h.getImageData(0, 0, S / 2, S / 2).data; // la fila 0 de la textura es la de abajo
    for (let y = 0; y < S; y++) { let o = (k * S + S - 1 - y) * S * 4, q = y * S * 4; for (let x = 0; x < S; x++, o += 4, q += 4) { color[o] = c[q]; color[o + 1] = c[q + 1]; color[o + 2] = c[q + 2]; color[o + 3] = w[q]; } }
    const s = S / 2; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const o = ((k * s + s - 1 - y) * s + x) * 2, q = (y * s + x) * 4; hueco[o] = h[q]; hueco[o + 1] = h[q + 1]; }
    avance((k + 1) / N); await new Promise((r) => setTimeout(r));
  }
  const ajusta = (t, an) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(an, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; renderer.initTexture(t); t.image.data = null; t.source.dataReady = false; return t; }; // subida a la gráfica, la copia de la memoria sobra
  const a = new THREE.DataArrayTexture(color, S, S, N); a.colorSpace = THREE.SRGBColorSpace; const b = new THREE.DataArrayTexture(hueco, S / 2, S / 2, N); b.format = THREE.RGFormat; return { fach: ajusta(a, 4), hueco: ajusta(b, 2) };
}

/** Ruido que se repite sin costura: cuatro canales, de fino a gordo; el alfa, suelto. */
export function ruido() {
  const n = 256, d = new Uint8Array(n * n * 4), capa = (f) => { const g = Float32Array.from({ length: f * f }, azar); return (x, y) => { const u = x / n * f, v = y / n * f, i = Math.floor(u), j = Math.floor(v), s = (t) => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), G = (p, q) => g[(q % f) * f + p % f]; return (G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b; }; };
  const L = [4, 8, 16, 32, 64, 128].map(capa); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = L.map((f) => f(x, y)), o = (y * n + x) * 4; d[o] = 255 * azar(); d[o + 1] = 255 * (v[3] * 0.4 + v[4] * 0.35 + v[5] * 0.25); d[o + 2] = 255 * (v[0] * 0.45 + v[1] * 0.3 + v[2] * 0.15 + v[3] * 0.1); d[o + 3] = 255 * v[5]; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
