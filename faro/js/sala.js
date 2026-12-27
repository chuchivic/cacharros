// La sala de guardia: medidas, ventanas y muebles. Metros reales; el suelo es y = 0, el norte (la ventana grande, por donde vienen
// las olas) es -Z y el este +X. Si se toca cualquier geometría hay que volver a hornear la luz: node herramientas/hornear.mjs
import { Malla, CAPA, v3, fbm3, ruido3 } from './geometria.js';
const { TABLAS, MADERA, PINTURA, CAL, HIERRO, LATON, LANA, PAPEL, LOZA } = CAPA;

export const SALA = { medio: 1.6, lado: 1.05, alto: 2.35, muro: 0.2, zocalo: 0.9, mar: -12 }; // mar: nivel medio visto desde el suelo de la sala
const { medio: A, lado: B, alto: H, muro: G } = SALA;
const ESQ = [[B, -A], [A, -B], [A, B], [B, A], [-B, A], [-A, B], [-A, -B], [-B, -A]];
// muros en orden: NE, E, SE, S, SO, O, NO, N. p: arranque; U: a lo largo; n: hacia dentro
export const MUROS = ['NE', 'E', 'SE', 'S', 'SO', 'O', 'NO', 'N'].map((nombre, i) => {
  const a = ESQ[i], b = ESQ[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), U = [(b[0] - a[0]) / l, 0, (b[1] - a[1]) / l];
  return { nombre, p: [a[0], 0, a[1]], U, n: v3.cruz(U, [0, 1, 0]), l, ry: Math.atan2(-U[2], U[0]) };
});
const muro = (n) => MUROS.find((m) => m.nombre === n);
// u: a lo largo del muro desde su arranque; v: altura. montantes y travesanos dividen el vidrio
export const VENTANAS = [
  { muro: 'N', u: [0.85, 2.05], v: [0.42, 2.0], montantes: [1.67], travesanos: [1.7] },   // x de -0,20 a 1,00
  { muro: 'E', u: [0.12, 0.87], v: [1.0, 1.75], montantes: [0.495], travesanos: [1.375] }, // z de -0,93 a -0,18
  { muro: 'S', u: [0.8, 1.3], v: [1.35, 1.9], montantes: [], travesanos: [] },
  { muro: 'O', u: [0.7, 1.6], v: [0.95, 1.85], montantes: [1.15], travesanos: [] },         // z de 0,35 a -0,55
];
export const FONDO_VIDRIO = 0.05; // el vidrio queda 5 cm por detrás de la cara interior del muro
const MARCO = 0.045, BASTIDOR = 0.034, HU = [VENTANAS[0].montantes[0] + 0.025, VENTANAS[0].u[1] - MARCO], HV = [VENTANAS[0].v[0] + MARCO, VENTANAS[0].v[1] - MARCO], HZ = -0.02; // la hoja, en el muro norte: a lo largo, en altura y su plano
/** La hoja que se abre, en el mundo. eje: x, z de las bisagras; x: sus dos cantos, cerrada; z: su plano; tope: hasta dónde gira (rad), hacia dentro. */
export const HOJA = { eje: [HU[1] + 0.004 - B, HZ + 0.014 - A], x: [HU[0] - B, HU[1] - B], y: HV, z: HZ - A, tope: 1.8, manilla: [HU[0] + BASTIDOR / 2 - B, 1.0, HZ + 0.016 - A] };
/** Vidrios sueltos, en el mundo: { o, U, n, w, h, muro, hoja }. */
export const VIDRIOS = VENTANAS.flatMap((k) => { const m = muro(k.muro), us = [k.u[0], ...k.montantes, k.u[1]], vs = [k.v[0], ...k.travesanos, k.v[1]], r = []; for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
  const hoja = k.muro === 'N' && i === 1, [u0, u1] = hoja ? HU : [us[i], us[i + 1]], v0 = hoja ? Math.max(vs[j], HV[0]) : vs[j], v1 = hoja ? Math.min(vs[j + 1], HV[1]) : vs[j + 1];
  r.push({ o: v3.add(v3.add(m.p, v3.por(m.U, u0)), v3.add([0, v0, 0], v3.por(m.n, hoja ? HZ : -FONDO_VIDRIO))), U: m.U, n: m.n, w: u1 - u0, h: v1 - v0, muro: k.muro, hoja });
} return r; });

export const PUESTO = { silla: [0.43, 0, -0.8], sentado: [0.43, -0.86], de_pie: [0.12, 0.3] }; // x, z de la cabeza en cada modo; mirando al norte
export const MECANISMO = [-0.42, 0, -1.0];
export const LAMPARA = { gancho: [1.09, 2.2, -0.46], llama: -0.86, rueda: [-0.058, -0.902, 0] }; // la llama y la ruedecilla de la mecha, medidas desde el gancho del que cuelga
// sobre la mesa, todo cerca del borde: sentado se llega sin levantarse
export const MESA = { x: [0.92, 1.58], z: [-1.07, -0.07], y: 0.755 };
export const TAZA = [1.02, 0.755, -0.585];
export const RADIO = { lugar: [1.15, 0.755, -0.86], giro: -Math.PI / 2 - 0.06, frente: 0.085, esfera: [0.082, 0.146], dial: [0.082, 0.064], volumen: [0.129, 0.056], alto: 0.228 }; // x, y de cada mando en el frente
export const CUADERNO = { lugar: [1.08, 0.755, -0.33], giro: Math.PI / 2 - 0.12, medio: 0.15, sueltas: 5 }; // medio: ancho de una página
export const LINTERNA = 4.1; // altura de la óptica sobre el suelo de la sala

// lo que no se puede pisar: [x0, z0, x1, z1]
const ESTORBOS = [[0.9, -1.1, 1.6, -0.02], [-1.0, 0.86, 1.0, 1.6], [-0.63, -1.2, -0.21, -0.8], [0.21, -1.0, 0.65, -0.56], [-1.6, 1.0, -1.0, 1.6], [1.0, 1.0, 1.6, 1.6]];
export const dentro = (x, z, margen = 0) => Math.max(Math.abs(x), Math.abs(z)) < A - margen && Math.abs(x) + Math.abs(z) < A + B - margen * Math.SQRT2;
export const libre = (x, z, r = 0.16) => dentro(x, z, r + 0.04) && !ESTORBOS.some(([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r);
/** El punto libre más cercano a uno dado (para el teletransporte y para andar con el teclado). */
export function cercano(x, z, r = 0.16) {
  if (libre(x, z, r)) return [x, z];
  let m = null, md = 1e9; for (let i = -16; i <= 16; i++) for (let j = -16; j <= 16; j++) { const a = i / 10, b = j / 10, d = (a - x) ** 2 + (b - z) ** 2; if (d < md && libre(a, b, r)) { md = d; m = [a, b]; } }
  return m;
}

const enMuro = (m, nombre, fn) => { const k = muro(nombre); m.en(...k.p, fn, k.ry); }; // x a lo largo, y arriba, z hacia dentro

function cascaron(m) {
  // humedad: más oscuro junto al suelo, en las esquinas y bajo las ventanas
  for (const k of MUROS) {
    const huecos = VENTANAS.filter((w) => w.muro === k.nombre).map((w) => [w.u[0], w.v[0], w.u[1], w.v[1]]), P = (u, v, f = 0) => v3.add(v3.add(k.p, v3.por(k.U, u)), v3.add([0, v, 0], v3.por(k.n, -f)));
    m.pano(k.p, k.U, [0, 1, 0], k.l, H, { huecos, cortes: [SALA.zocalo, SALA.zocalo + 0.025, ...huecos.flatMap((h) => [h[1] - 0.035, h[3] + 0.07])], seg: 0.08, celda: (u, v) => (v < SALA.zocalo ? [PINTURA, 0x7f938c] : [CAL, 0xd9d5c8]) });
    for (const [u0, v0, u1, v1] of huecos) {
      m.mat(CAL, 0xcfcbbf); const Y = [0, 1, 0], O = v3.por(k.n, -1), s = { seg: 0.1 };
      m.pano(P(u0, v0), O, Y, G, v1 - v0, s); m.pano(P(u1, v0, G), k.n, Y, G, v1 - v0, s); m.pano(P(u0, v0), k.U, O, u1 - u0, G, s); m.pano(P(u0, v1, G), k.U, k.n, u1 - u0, G, s);
    }
    enMuro(m, k.nombre, () => { // rodapié y moldura del zócalo, cortados donde hay ventana
      m.mat(PINTURA, 0x66786f); m.caja(k.l / 2, 0.055, 0.009, k.l, 0.11, 0.018, { sin: '-z-y', veta: 0 });
      const w = huecos.find((h) => h[1] < 0.95), tramos = w ? [[0, w[0] - 0.05], [w[2] + 0.05, k.l]] : [[0, k.l]];
      for (const [a, b] of tramos) if (b - a > 0.02) { m.caja((a + b) / 2, SALA.zocalo, 0.014, b - a, 0.035, 0.028, { b: 0.008, sin: '-z', veta: 0 }); }
    });
  }
  const fuera = (x, z) => Math.abs(x) + Math.abs(z) > A + B + 0.14;
  m.mat(TABLAS, 0xffffff).pano([-A, 0, A], [1, 0, 0], [0, 0, -1], 2 * A, 2 * A, { seg: 0.08, quita: (u, v) => fuera(u - A, A - v) });
  m.mat(PINTURA, 0xb9b7a8).pano([-A, H, -A], [1, 0, 0], [0, 0, 1], 2 * A, 2 * A, { seg: 0.1, quita: (u, v) => fuera(u - A, v - A) });
  m.mat(MADERA, 0x8a7a66); for (const x of [-0.86, 0.06, 0.84]) m.caja(x, H - 0.065, 0, 0.11, 0.13, 2 * A, { b: 0.008, seg: 0.12, sin: '+y-z+z' });
}

function carpinteria(m) {
  for (const w of VENTANAS) enMuro(m, w.muro, () => {
    const [u0, u1] = w.u, [v0, v1] = w.v, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, an = 0.045, z = -FONDO_VIDRIO, f = 0.05, o = { b: 0.006, seg: 0.12 };
    m.mat(PINTURA, 0xb4b8ac);
    m.caja(cu, v0 + an / 2, z, u1 - u0, an, f, o).caja(cu, v1 - an / 2, z, u1 - u0, an, f, o).caja(u0 + an / 2, cv, z, an, v1 - v0 - 2 * an, f, o).caja(u1 - an / 2, cv, z, an, v1 - v0 - 2 * an, f, o);
    const grande = w.muro === 'N';
    for (const u of w.montantes) m.caja(u, cv, z, grande ? 0.05 : 0.026, v1 - v0 - 2 * an, grande ? 0.055 : 0.034, o);
    const ut = grande ? w.montantes[0] - 0.025 : u1 - an; for (const v of w.travesanos) m.caja((u0 + an + ut) / 2, v, z, ut - u0 - an, 0.024, 0.032, o); // en la grande, sólo la parte fija
    // repisa y tapajuntas
    m.mat(MADERA, 0x9b8a72).caja(cu, v0 - 0.012, 0.02, u1 - u0 + 0.12, 0.026, 0.1, { b: 0.008, seg: 0.1 });
    m.mat(PINTURA, 0x9aa197); for (const u of [u0 - 0.028, u1 + 0.028]) m.caja(u, cv + 0.02, 0.008, 0.056, v1 - v0 + 0.07, 0.018, { b: 0.005, sin: '-z' }); m.caja(cu, v1 + 0.03, 0.009, u1 - u0 + 0.112, 0.06, 0.02, { b: 0.005, sin: '-z' });
    if (grande) { // galce: el tope contra el que cierra la hoja, y sus bisagras
      const [a, b] = HU, [lo, hi] = HV, e = 0.012, zg = -0.042; m.mat(PINTURA, 0x8f958a); m.caja((a + b) / 2, lo + e / 2, zg, b - a, e, 0.016, o).caja((a + b) / 2, hi - e / 2, zg, b - a, e, 0.016, o).caja(a + e / 2, cv, zg, e, hi - lo - 2 * e, 0.016, o).caja(b - e / 2, cv, zg, e, hi - lo - 2 * e, 0.016, o);
      m.mat(LATON); for (const y of [lo + 0.2, hi - 0.2]) m.barra([b + 0.004, y - 0.035, HZ + 0.014], [b + 0.004, y + 0.035, HZ + 0.014], 0.007, { seg: 8 });
    }
  });
}
const hoja = (m) => m.en(-HOJA.eje[0], 0, -HOJA.eje[1], () => { // origen en las bisagras, a ras de suelo; al girar en Y positivo se abre hacia dentro
  const [a, b] = HOJA.x, [lo, hi] = HOJA.y, c = (a + b) / 2, cv = (lo + hi) / 2, z = HOJA.z, e = BASTIDOR, o = { b: 0.006, seg: 0.12 };
  m.mat(PINTURA, 0xa9b0a4); m.caja(c, lo + e / 2, z, b - a, e, 0.026, o).caja(c, hi - e / 2, z, b - a, e, 0.026, o).caja(a + e / 2, cv, z, e, hi - lo - 2 * e, 0.026, o).caja(b - e / 2, cv, z, e, hi - lo - 2 * e, 0.026, o);
  for (const v of VENTANAS[0].travesanos) m.caja(c, v, z, b - a - 2 * e, 0.024, 0.022, o); m.mat(LATON).caja(HOJA.manilla[0], 1.0, HOJA.manilla[2], 0.022, 0.12, 0.005, { b: 0.002 });
});
const manilla = (m) => m.mat(LATON).barra([0, 0, 0], [0, 0, 0.034], 0.007, { seg: 10 }).tubo([[0, 0.004, 0.031], [0.002, -0.04, 0.036], [0, -0.095, 0.03]], (t) => 0.007 + 0.002 * t, { seg: 10 }); // cuelga cerrada; en horizontal, abre

function mesa(m) {
  m.en(1.25, 0, -0.57, () => {
    m.mat(MADERA, 0x9c774f).caja(0, 0.738, 0, 0.66, 0.034, 1.0, { b: 0.007, seg: 0.05 });
    m.mat(MADERA, 0x86654a); for (const x of [-0.27, 0.27]) for (const z of [-0.44, 0.44]) m.caja(x, 0.36, z, 0.055, 0.722, 0.055, { b: 0.007 });
    for (const x of [-0.275, 0.275]) m.caja(x, 0.675, 0, 0.022, 0.092, 0.83); for (const z of [-0.445, 0.445]) m.caja(0, 0.675, z, 0.49, 0.092, 0.022);
    m.mat(MADERA, 0xb08c68).caja(-0.288, 0.675, 0.06, 0.012, 0.074, 0.36, { b: 0.003 }); m.mat(LATON).en(-0.293, 0.675, 0.06, () => m.torno([[0.005, 0], [0.005, 0.012], [0.012, 0.018], [0.012, 0.024], [0, 0.028]], { seg: 14 }), 0, 0, Math.PI / 2);
  });
}

function radio(m) { // receptor de válvulas; el frente mira al oeste, hacia la silla. Lo que gira va aparte, en `mandos`
  m.en(...RADIO.lugar, () => {
    m.mat(MADERA, 0x8a5636); const w = 0.34, h = 0.215, d = 0.17;
    m.caja(0, 0.012, 0, w + 0.02, 0.024, d + 0.02, { b: 0.006 }).caja(0, h / 2 + 0.012, 0, w, h - 0.024, d, { b: 0.012, seg: 0.05 }).caja(0, h + 0.006, 0, w - 0.02, 0.014, d - 0.02, { b: 0.006 });
    const z = d / 2; m.mat(MADERA, 0x553322); for (const [x, y, a, b] of [[-0.082, 0.194, 0.14, 0.01], [-0.082, 0.064, 0.14, 0.01], [-0.15, 0.129, 0.01, 0.14], [-0.014, 0.129, 0.01, 0.14]]) m.caja(x, y, z + 0.002, a, b, 0.01, { b: 0.003 });
    m.mat(LANA, 0xb59b6a).caja(-0.082, 0.129, z, 0.128, 0.122, 0.004, { b: 0.001, seg: 0.05 }); m.mat(MADERA, 0x6b452d); for (const x of [-0.112, -0.082, -0.052]) m.caja(x, 0.129, z + 0.004, 0.006, 0.122, 0.006, { b: 0.002 });
    m.en(...RADIO.esfera, z, () => m.mat(LATON).torno([[0.052, 0], [0.056, 0.004], [0.053, 0.008], [0.047, 0.006]], { seg: 32 }), 0, Math.PI / 2); perilla(m, 0.035, RADIO.volumen[1], z, 0.013);
  }, RADIO.giro);
}
const perilla = (m, x, y, z, r, marca) => m.en(x, y, z, () => { m.mat(LOZA, 0x35241c).torno([[r, 0], [r, 0.014], [r * 0.86, 0.02], [0, 0.0205]], { seg: 20 }); for (let k = 0; k < 14; k++) { const a = 2 * Math.PI * k / 14; m.en(Math.cos(a) * r, 0.008, Math.sin(a) * r, () => m.caja(0, 0, 0, 0.002, 0.013, 0.0024, { b: 0.0006, sin: '-x' }), -a); } if (marca) m.mat(PAPEL, 0xe6cf98).caja(0, 0.0206, -r * 0.5, 0.002, 0.0012, r * 0.7, { b: 0.0003 }); }, 0, Math.PI / 2);
/** Lo que se mueve o se ilumina en la radio, por partes: esfera con sus marcas, aguja, dial y volumen. Las gira el sombreador de js/radio.js. */
export const AGUJA = 1.9; // ángulo con el que se dibuja la aguja
const mandos = (m) => { const z = RADIO.frente; m.partes = []; m.en(0, 0, 0, () => {
  m.en(...RADIO.esfera, z, () => { m.mat(PAPEL, 0xe6cf98).torno([[0.05, 0.003], [0, 0.0035]], { seg: 32 }); m.mat(HIERRO, 0x15120f); for (let k = 0; k <= 16; k++) { const a = Math.PI * (1.15 - 1.3 * k / 16), l = k % 4 ? 0.006 : 0.011; m.en(Math.cos(a) * (0.043 - l / 2), 0.004, -Math.sin(a) * (0.043 - l / 2), () => m.caja(0, 0, 0, l, 0.0008, 0.0012, { b: 0.0002, sin: '-y' }), a); } m.partes.push(m.vertices); m.mat(HIERRO, 0x7a1c12).en(0, 0.005, 0, () => m.caja(0.018, 0, 0, 0.036, 0.001, 0.0016, { b: 0.0003 }), AGUJA); m.partes.push(m.vertices); }, 0, Math.PI / 2);
  perilla(m, ...RADIO.dial, z, 0.023, true); m.partes.push(m.vertices); perilla(m, ...RADIO.volumen, z, 0.013, true); m.partes.push(m.vertices);
}, RADIO.giro); };

export const alturaPagina = (u) => 0.0055 + 0.013 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.62 + 0.18)), 0.8) * (1 - u * 0.25) - 0.006 * Math.exp(-u * 18); // perfil del cuaderno abierto, del lomo (0) al canto (1)
function cuaderno(m) { // de guardia, abierto; el lapicero, en la mesa, detrás
  m.en(0, 0, 0, () => {
    m.mat(LANA, 0x2c3a34).caja(0, 0.003, 0, 0.318, 0.005, 0.222, { b: 0.002 });
    for (const s of [-1, 1]) { const y = alturaPagina; m.mat(PAPEL, 0xe8dcc0).tela(14, 5, (u, v) => [s * u * 0.15, y(u), 0.104 - 0.208 * v], { inv: s < 0, ancho: 0.15, alto: 0.2 }); m.mat(PAPEL, 0xbfae8a); m.tela(1, 5, (u, v) => [s * 0.15, 0.005 + u * (y(1) - 0.005), 0.104 - 0.208 * v], { inv: s > 0, ancho: 0.01, alto: 0.2 }); for (const z of [-1, 1]) m.tela(14, 1, (u, v) => [s * u * 0.15, 0.005 + v * (y(u) - 0.005), z * 0.104], { inv: s * z < 0, ancho: 0.15, alto: 0.01 }); }
    m.mat(MADERA, 0xc9a24a).barra([-0.06, 0.0037, 0.145], [0.1, 0.0037, 0.132], 0.0036, { seg: 6 }); m.mat(HIERRO, 0x222222).tubo([[-0.06, 0.0037, 0.145], [-0.07, 0.0037, 0.1458]], (t) => 0.0034 * (1 - t) + 0.0004, { seg: 6 });
  }, CUADERNO.giro);
}
/** Las hojas sueltas, todas en el mismo sitio (la derecha) y cada una con sus dos caras. Las separa, dobla y pasa el sombreador de js/cuaderno.js. */
const hojas = (m) => { for (let i = 0; i < CUADERNO.sueltas; i++) for (const cara of [0, 1]) m.mat(PAPEL, 0xe8dcc0).tela(12, 4, (u, v) => [u * CUADERNO.medio, alturaPagina(u) + 0.0008, 0.1035 - 0.207 * v], { inv: !!cara, ancho: 0.15, alto: 0.2 }); };

function cama(m) { // estrecha, bajo el ventanuco del sur
  m.en(0, 0, 1.24, () => {
    m.mat(HIERRO, 0x4a4f50); const L = 0.92, W = 0.34;
    for (const [x, h] of [[-L, 0.98], [L, 0.76]]) { for (const z of [-W, W]) { m.barra([x, 0, z], [x, h, z], 0.014, { seg: 10 }); m.mat(LATON).en(x, h, z, () => m.torno([[0.01, 0], [0.02, 0.008], [0.023, 0.021], [0.016, 0.036], [0, 0.042]], { seg: 14 })); m.mat(HIERRO, 0x4a4f50); } m.barra([x, h - 0.06, -W], [x, h - 0.06, W], 0.01).barra([x, 0.42, -W], [x, 0.42, W], 0.01); for (let k = 1; k < 6; k++) m.barra([x, 0.42, -W + k * W / 3], [x, h - 0.06, -W + k * W / 3], 0.006, { seg: 7 }); }
    for (const z of [-W, W]) m.barra([-L, 0.3, z], [L, 0.3, z], 0.015, { seg: 8 });
    m.mat(PAPEL, 0xb9b2a0).caja(0, 0.385, 0, 1.8, 0.15, 0.66, { b: 0.045, seg: 0.07 });
    // manta: cae por el lado de la sala, con arrugas
    const tiro = (u, v) => { const x = -0.42 + 1.3 * u, s = v * 1.05, cae = 0.36, arr = 0.012 * fbm3(x * 5, s * 6, 3) + 0.018 * Math.pow(ruido3(x * 2.3 + s * 2, s * 3.2, 9), 3); let y, z; const r = 0.05; if (s < cae) { y = 0.487 - r - (cae - s); z = -0.366 - 0.012 * Math.sin(x * 21 + 2 * ruido3(x * 3, 0, 1)) * (1 - s / cae) - 0.006; } else { const q = s - cae; if (q < r * 1.57) { const a = q / r; z = -0.366 + r * (1 - Math.cos(a)); y = 0.487 - r + r * Math.sin(a); } else { z = -0.316 + q - r * 1.57; y = 0.487; } } return [x, y + arr, z - arr * 0.4]; };
    m.mat(LANA, 0x57677a).tela(44, 34, tiro, { inv: true, ancho: 1.3, alto: 1.05, brillo: (u) => (u > 0.05 && u < 0.09) || (u > 0.115 && u < 0.13) ? 1.9 : 1 });
    m.mat(PAPEL, 0xe2ded2).tela(8, 26, (u, v) => { const p = tiro(0, v); return [-0.42 - 0.13 + u * 0.16, p[1] + 0.009 + 0.004 * Math.sin(v * 17) * (1 - u), p[2] - 0.003]; }, { inv: true, ancho: 0.16, alto: 1.05 });
    // almohada hundida
    m.mat(PAPEL, 0xddd8ca).tela(22, 18, (u, v) => { const x = u * 2 - 1, z = v * 2 - 1, b = Math.pow(Math.max(0, (1 - x ** 6) * (1 - z ** 6)), 0.45), hueco = 0.045 * Math.exp(-(x * x * 3 + z * z * 5)); return [-0.7 + x * 0.17, 0.462 + 0.088 * b - hueco + 0.008 * fbm3(x * 4, z * 4, 5) * b, z * 0.27]; }, { inv: true, ancho: 0.34, alto: 0.54 });
  });
}

function mecanismoFijo(m) {
  m.en(...MECANISMO, () => {
    m.mat(HIERRO, 0x2f4a42).caja(0, 0.03, 0, 0.4, 0.06, 0.4, { b: 0.01, sin: '-y' }).caja(0, 0.08, 0, 0.35, 0.04, 0.35, { b: 0.012 }).caja(0, 0.33, 0, 0.29, 0.46, 0.29, { b: 0.012, seg: 0.07 }).caja(0, 0.575, 0, 0.35, 0.03, 0.35, { b: 0.01 });
    m.mat(HIERRO, 0x3d5c52); for (const [r, x, z] of [[Math.PI / 2, 0.147, 0], [0, 0, 0.147]]) m.en(x, 0.33, z, () => { m.caja(0, 0, 0, 0.21, 0.37, 0.008, { b: 0.003 }); m.mat(LATON).caja(0, 0.1, 0.006, 0.12, 0.05, 0.004, { b: 0.0015 }); m.mat(HIERRO, 0x3d5c52); for (const a of [-1, 1]) for (const b of [-1, 1]) m.en(a * 0.09, b * 0.17, 0.004, () => m.torno([[0.007, 0], [0.006, 0.004], [0, 0.0055]], { seg: 8 }), 0, Math.PI / 2); }, r);
    m.mat(LATON); for (const x of [-0.14, 0.14]) for (const z of [-0.14, 0.14]) m.en(x, 0.59, z, () => m.torno([[0.018, 0], [0.018, 0.012], [0.011, 0.02], [0.0095, 0.19], [0.011, 0.36], [0.018, 0.372], [0.018, 0.386]], { seg: 14 }));
    m.mat(HIERRO, 0x2f4a42).caja(0, 0.99, 0, 0.35, 0.028, 0.35, { b: 0.009, seg: 0.06 });
    m.mat(HIERRO, 0x8d8f8c); for (const [y, z] of [[0.79, -0.03], [0.79, 0.097]]) m.barra([-0.14, y, z], [0.14, y, z], 0.007, { seg: 8 }); // ejes
    for (const x of [-0.135, 0.135]) { m.mat(HIERRO, 0x2f4a42).caja(x, 0.785, 0.03, 0.012, 0.39, 0.035, { b: 0.004 }).caja(x, 0.79, 0.033, 0.012, 0.035, 0.2, { b: 0.004 }); }
    // tambor del cable y manivela de dar cuerda
    m.mat(HIERRO, 0x8a7a62).en(-0.07, 0.79, -0.03, () => m.torno([[0.066, -0.05], [0.066, -0.045], [0.052, -0.045], [0.052, 0.045], [0.066, 0.045], [0.066, 0.05], [0, 0.05]], { seg: 24 }), 0, 0, Math.PI / 2);
    m.mat(HIERRO, 0x8d8f8c).tubo([[0.14, 0.79, 0.097], [0.172, 0.79, 0.097], [0.178, 0.784, 0.097], [0.178, 0.7, 0.13]], 0.007, { seg: 8 }); m.mat(MADERA, 0x7a4a2c).en(0.18, 0.7, 0.13, () => m.torno([[0.006, 0], [0.012, 0.008], [0.014, 0.035], [0.011, 0.07], [0, 0.074]], { seg: 14 }), 0, 0, -Math.PI / 2);
    m.mat(HIERRO, 0x3c3f3e).en(0, H, 0, () => m.torno([[0.024, -0.05], [0.036, -0.05], [0.036, -0.014], [0.075, -0.01], [0.078, 0]], { seg: 24 })); // paso del eje por el techo
  });
}
const ejeVertical = (m) => { // eje de la óptica y su corona; gira con el haz
  m.mat(HIERRO, 0x9a9c98).barra([0, 1.0, 0], [0, H, 0], 0.016, { seg: 14, tapas: false });
  m.mat(LATON).en(0, 1.03, 0, () => m.rueda(0.128, 48, 0.014, 6, 0.028), 0, Math.PI / 2);
  m.mat(HIERRO, 0x6e716e).en(0, 1.52, 0, () => { m.torno([[0.016, -0.04], [0.036, -0.04], [0.036, -0.006], [0.044, -0.006], [0.044, 0.006], [0.036, 0.006], [0.036, 0.04], [0.016, 0.04]], { seg: 20 }); for (let k = 0; k < 4; k++) m.en(0, 0, 0, () => m.caja(0.04, 0, 0, 0.012, 0.02, 0.012, { b: 0.002 }), k * Math.PI / 2); });
};
const ruedaGrande = (m) => m.mat(LATON).en(0, 0, 0, () => m.rueda(0.15, 60, 0.014, 5, 0.018), Math.PI / 2);
const pinon = (m) => m.mat(LATON, [0.8, 0.75, 0.7]).en(0, 0, 0, () => m.rueda(0.036, 14, 0.018, 0, 0.012), Math.PI / 2);
const regulador = (m) => { // bolas que giran deprisa y frenan la caída de la pesa
  m.mat(HIERRO, 0x9a9c98).barra([0, 0, 0], [0, 0.2, 0], 0.005, { seg: 8 }); m.mat(LATON);
  m.en(0, 0.19, 0, () => m.torno([[0.005, -0.012], [0.012, -0.01], [0.012, 0.004], [0, 0.012]], { seg: 14 })).en(0, 0.07, 0, () => m.torno([[0.005, -0.014], [0.011, -0.012], [0.011, 0.012], [0.005, 0.014]], { seg: 14 }));
  for (const s of [-1, 1]) { m.barra([s * 0.008, 0.185, 0], [s * 0.052, 0.125, 0], 0.0028, { seg: 6 }).barra([s * 0.052, 0.125, 0], [s * 0.009, 0.072, 0], 0.0024, { seg: 6 }); m.en(s * 0.054, 0.108, 0, () => m.torno(Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / 10; return [Math.cos(a) * 0.0165, 0.0165 + Math.sin(a) * 0.0165]; }), { seg: 16 })); }
};

const silla = (m) => { // origen en el suelo, bajo el asiento; mira al norte
  m.mat(MADERA, 0x8d6a48); const x = 0.19, zf = -0.18, zt = 0.17, inc = 0.055;
  for (const s of [-1, 1]) { m.barra([s * x, 0, zf], [s * x, 0.455, zf], 0.017, { seg: 10 }).tubo([[s * x, 0, zt + 0.03], [s * x, 0.44, zt], [s * x * 0.97, 0.7, zt + 0.02], [s * x * 0.94, 0.96, zt + inc]], (t) => 0.018 - 0.003 * t, { seg: 10 }); m.barra([s * x, 0.16, zf], [s * x, 0.16, zt + 0.02], 0.009, { seg: 8 }).barra([s * x, 0.28, zf], [s * x, 0.28, zt + 0.012], 0.009, { seg: 8 }).barra([s * x, 0.43, zf], [s * x, 0.43, zt], 0.012, { seg: 8 }); }
  for (const y of [0.2, 0.32, 0.43]) m.barra([-x, y, zf], [x, y, zf], y > 0.4 ? 0.012 : 0.009, { seg: 8 }); m.barra([-x, 0.22, zt + 0.015], [x, 0.22, zt + 0.015], 0.009, { seg: 8 }).barra([-x, 0.43, zt], [x, 0.43, zt], 0.012, { seg: 8 });
  for (const [y, h] of [[0.6, 0.055], [0.74, 0.06], [0.885, 0.075]]) { const z = zt + 0.02 + (y - 0.6) * 0.1; for (const c of [1, -1]) m.tela(8, 1, (u, v) => [(u - 0.5) * 2 * x * 0.95, y - h / 2 + v * h + 0.01 * Math.sin(Math.PI * u) * v, z + 0.024 * Math.sin(Math.PI * u) + c * 0.006], { inv: c < 0, ancho: 0.06, alto: 0.36 }); m.tela(8, 1, (u, v) => [(u - 0.5) * 2 * x * 0.95, y + h / 2 + 0.01 * Math.sin(Math.PI * u), z + 0.024 * Math.sin(Math.PI * u) + (v - 0.5) * 0.012], { inv: true, ancho: 0.06, alto: 0.02 }); }
  for (const s of [-1, 1]) m.en(s * x * 0.94, 0.958, zt + inc + 0.001, () => m.torno([[0.0148, 0], [0.0135, 0.006], [0.009, 0.0105], [0, 0.012]], { seg: 10 }), 0, 0.2);
  m.mat(LANA, 0xa98f5c); const as = (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, q = Math.max(Math.abs(a), Math.abs(b)); return [a * 0.2, 0.452 - 0.016 * (1 - a * a) * (1 - b * b) - 0.012 * Math.pow(q, 10), (zf + zt) / 2 + b * 0.19]; }; m.tela(14, 14, as, { inv: true, ancho: 0.4, alto: 0.38, brillo: (u, v) => (Math.abs(Math.abs(u - 0.5) - Math.abs(v - 0.5)) < 0.04 ? 0.7 : 1) });
  m.tela(4, 4, (u, v) => { const p = as(u, v); return [p[0], 0.425, p[2]]; }, { ancho: 0.4, alto: 0.38 });
};

const lampara = (m) => { // quinqué colgado; origen en el gancho, para que se balancee
  const f = LAMPARA.llama; m.mat(HIERRO, 0x6b6a64); const y0 = f + 0.3;
  for (let y = -0.012, k = 0; y > y0 + 0.01; y -= 0.0215, k++) m.en(0, y - 0.008, 0, () => m.tubo(Array.from({ length: 9 }, (_, i) => { const a = 2 * Math.PI * i / 8; return [Math.cos(a) * 0.0065, Math.sin(a) * 0.0135, 0]; }), 0.0018, { seg: 5, tapas: false }), k % 2 ? Math.PI / 2 : 0);
  m.mat(LATON); m.tubo(Array.from({ length: 17 }, (_, i) => { const a = Math.PI * i / 16; return [Math.cos(a) * 0.082, f + 0.0 + Math.sin(a) * 0.285 - 0.03, 0]; }), 0.0032, { seg: 7, tapas: false });
  m.torno([[0, f - 0.165], [0.05, f - 0.165], [0.058, f - 0.158], [0.06, f - 0.15], [0.046, f - 0.142], [0.066, f - 0.125], [0.076, f - 0.1], [0.07, f - 0.072], [0.045, f - 0.055], [0.024, f - 0.05], [0.024, f - 0.035], [0.034, f - 0.03], [0.036, f - 0.018], [0.03, f - 0.012], [0.014, f - 0.008], [0.012, f - 0.012], [0, f - 0.012]], { seg: 32 });
  m.en(-0.03, f - 0.042, 0, () => m.torno([[0.0028, 0], [0.0028, 0.024], [0.0125, 0.025], [0.0125, 0.03], [0, 0.0305]], { seg: 16 }), 0, 0, Math.PI / 2); // ruedecilla de la mecha, del lado de la silla
  for (const s of [-1, 1]) m.barra([s * 0.083, f - 0.03, 0], [s * 0.068, f - 0.09, 0], 0.0032, { seg: 7 });
  m.mat(HIERRO, 0x4c5a52).torno([[0.03, f + 0.205], [0.1, f + 0.165], [0.103, f + 0.168], [0.034, f + 0.212], [0.02, f + 0.216], [0.02, f + 0.236], [0, f + 0.24]], { seg: 32 }).torno([[0.1, f + 0.164], [0.03, f + 0.203]], { seg: 32 });
};

function rincones(m) {
  // SO: escala de hierro a la linterna y trampilla de arriba
  enMuro(m, 'SO', () => { const c = 0.389; m.mat(HIERRO, 0x55625c); for (const s of [-1, 1]) m.caja(c + s * 0.17, H / 2, 0.12, 0.012, H, 0.04, { b: 0.003, veta: 1 }); for (let k = 0; k < 8; k++) m.barra([c - 0.17, 0.22 + k * 0.28, 0.12], [c + 0.17, 0.22 + k * 0.28, 0.12], 0.0105, { seg: 9, tapas: false }); m.mat(PINTURA, 0x8c8a7c).caja(c, H - 0.012, 0.36, 0.6, 0.024, 0.56, { b: 0.006 }); m.mat(HIERRO, 0x3c3f3e).caja(c, H - 0.027, 0.58, 0.1, 0.008, 0.03, { b: 0.002 }); });
  // trampilla del suelo, cerrada
  m.en(-1.12, 0, 0.32, () => { m.mat(TABLAS, 0xe0d8d0).en(0, 0.006, 0, () => m.caja(0, 0, 0, 0.6, 0.014, 0.56, { b: 0.004, seg: 0.08, veta: 0 })); m.mat(HIERRO, 0x55534e); for (const [x, z, a, b] of [[0, 0.3, 0.66, 0.03], [0, -0.3, 0.66, 0.03], [0.315, 0, 0.03, 0.6], [-0.315, 0, 0.03, 0.6]]) m.caja(x, 0.005, z, a, 0.012, b, { b: 0.003 }); for (const z of [-0.17, 0.17]) m.caja(-0.2, 0.015, z, 0.2, 0.006, 0.035, { b: 0.002 }); m.en(0.2, 0.018, 0, () => m.tubo(Array.from({ length: 21 }, (_, i) => { const a = 2 * Math.PI * i / 20; return [Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045]; }), 0.006, { seg: 7, tapas: false })); });
  // O: impermeable y sueste colgados
  enMuro(m, 'O', () => {
    m.mat(MADERA, 0x7d6248).caja(0.33, 1.8, 0.012, 0.5, 0.07, 0.022, { b: 0.005 }); m.mat(HIERRO, 0x3c3f3e); for (const x of [0.16, 0.33, 0.5]) m.tubo([[x, 1.8, 0.02], [x, 1.785, 0.055], [x, 1.79, 0.075], [x, 1.815, 0.082]], 0.005, { seg: 7 });
    const pli = (u, v) => 0.016 * Math.sin(u * 23 + 3 * ruido3(u * 3, v * 2, 4)) * v + 0.012 * (fbm3(u * 5, v * 5, 8) - 0.5);
    m.mat(PAPEL, 0x5c4310).tela(12, 4, (u, v) => { const a = Math.PI * u; return [0.33 - Math.cos(a) * 0.056 * (1 - v), 1.786 - 0.02 * Math.abs(Math.cos(a)) * (1 - v) - 0.03 * v, 0.015 + Math.sin(a) * 0.05 * (1 - v)]; }, { ancho: 0.1, alto: 0.05 }).mat(PAPEL, 0x96701c).tubo(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [0.33 - Math.cos(a) * 0.066, 1.778 - 0.022 * Math.abs(Math.cos(a)), 0.014 + Math.sin(a) * 0.056]; }), 0.012, { seg: 8 });
    m.mat(PAPEL, 0xa87c20).tela(30, 26, (u, v) => { const a = Math.PI * u, w = 0.055 + 0.17 * Math.pow(Math.min(1, v * 3.2), 0.6) + 0.02 * v, d = 0.05 + 0.055 * Math.min(1, v * 3) + pli(u, v); return [0.33 - Math.cos(a) * w, 1.79 - v * 0.98 - 0.02 * Math.abs(Math.cos(a)) * (1 - v), 0.015 + Math.sin(a) * d]; }, { inv: true, ancho: 0.6, alto: 1.0, brillo: (u, v) => (Math.abs(u - 0.5) < 0.012 ? 0.55 : 1) * (1 - 0.25 * v) });
    for (const s of [-1, 1]) m.tubo([[0.33 + s * 0.1, 1.735, 0.05], [0.33 + s * 0.155, 1.66, 0.062], [0.33 + s * 0.19, 1.54, 0.072], [0.33 + s * 0.212, 1.38, 0.08], [0.33 + s * 0.218, 1.2, 0.085], [0.33 + s * 0.205, 1.04, 0.1]], (t) => (0.056 - 0.008 * t) * Math.min(1, 0.45 + t * 4) + 0.003 * Math.sin(t * 31), { seg: 14 });
  });
  // SE: estante con lo poco que hay
  enMuro(m, 'SE', () => {
    const c = 0.389; m.mat(MADERA, 0x9a7c5c); for (const y of [0.98, 1.32, 1.66]) { m.caja(c, y, 0.1, 0.7, 0.022, 0.2, { b: 0.004, seg: 0.07, sin: '-z' }); } for (const s of [-1, 1]) m.caja(c + s * 0.345, 1.33, 0.09, 0.02, 0.8, 0.17, { b: 0.004, sin: '-z' });
    const bote = (x, y, z, r, h, k, mt = LOZA) => { m.mat(mt, k).en(x, y, z, () => m.torno([[0, 0], [r, 0], [r, h], [r * 1.04, h], [r * 1.04, h + 0.012], [r * 0.9, h + 0.016], [0, h + 0.018]], { seg: 20 })); };
    bote(0.13, 0.991, 0.1, 0.04, 0.1, 0x8c3a2a); bote(0.225, 0.991, 0.09, 0.036, 0.085, 0x4c5c50); bote(0.31, 0.991, 0.11, 0.034, 0.12, 0xa8955c, LATON);
    // tetera
    m.mat(LOZA, 0x3c4a5c).en(0.54, 0.991, 0.1, () => { m.torno([[0, 0], [0.066, 0], [0.074, 0.01], [0.072, 0.05], [0.055, 0.085], [0.034, 0.096], [0.034, 0.1], [0.012, 0.108], [0.006, 0.114], [0.011, 0.122], [0, 0.128]], { seg: 28 }); m.tubo([[-0.06, 0.03, 0], [-0.09, 0.05, 0], [-0.1, 0.082, 0], [-0.118, 0.095, 0]], (t) => 0.014 - 0.007 * t, { seg: 10 }); m.tubo(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [Math.cos(a) * 0.06, 0.075 + Math.sin(a) * 0.085, 0]; }), 0.0038, { seg: 7 }); });
    let x = 0.075; for (const [g, h, k] of [[0.032, 0.21, 0x5c2a22], [0.024, 0.19, 0x2c4038], [0.04, 0.225, 0x3a3228], [0.028, 0.2, 0x6a5630], [0.02, 0.18, 0x27344a]]) { m.mat(LANA, k).caja(x + g / 2, 1.331 + h / 2, 0.085, g - 0.002, h, 0.14, { b: 0.003, veta: 1 }); m.mat(PAPEL, 0xcfc09a).caja(x + g / 2, 1.333 + h / 2, 0.08, g - 0.007, h + 0.0005 - 0.008, 0.138, { b: 0.001 }); x += g; }
    m.mat(LANA, 0x44302a).en(x + 0.055, 1.331, 0.085, () => m.caja(0, 0.1, 0, 0.026, 0.2, 0.14, { b: 0.003 }), 0, 0, 0.27);
    bote(0.6, 1.331, 0.1, 0.045, 0.13, 0xb8b4a4); m.mat(LOZA, 0x2c3f2e).en(0.2, 1.671, 0.1, () => m.torno([[0, 0], [0.03, 0], [0.032, 0.01], [0.032, 0.13], [0.012, 0.175], [0.012, 0.215], [0.015, 0.216], [0.015, 0.226], [0, 0.227]], { seg: 20 })); m.mat(MADERA, 0x7a5c3c).caja(0.48, 1.72, 0.1, 0.26, 0.1, 0.15, { b: 0.005 }); m.mat(LATON).caja(0.48, 1.725, 0.177, 0.03, 0.036, 0.006, { b: 0.002 });
  });
  // NE: barómetro
  enMuro(m, 'NE', () => m.en(0.389, 1.55, 0.004, () => {
    m.mat(MADERA, 0x6b4028).torno([[0.115, 0], [0.115, 0.012], [0.105, 0.022], [0.09, 0.024]], { seg: 40 }); m.mat(LATON).torno([[0.092, 0.02], [0.092, 0.036], [0.086, 0.042], [0.078, 0.038], [0.078, 0.028]], { seg: 40 }); m.mat(PAPEL, 0xe9e2cc).torno([[0.079, 0.028], [0, 0.0282]], { seg: 32 });
    m.mat(HIERRO, 0x15120f); for (let k = 0; k <= 30; k++) { const a = Math.PI * (1.25 - 1.5 * k / 30), l = k % 5 ? 0.006 : 0.013; m.en(Math.cos(a) * (0.071 - l / 2), 0.029, -Math.sin(a) * (0.071 - l / 2), () => m.caja(0, 0, 0, l, 0.0008, 0.0014, { b: 0.0002 }), a); } m.en(0, 0.031, 0, () => m.caja(0.018, 0, 0, 0.076, 0.001, 0.0022, { b: 0.0004 }), 3.6); m.mat(LATON).en(0, 0.0325, 0, () => m.caja(0.02, 0, 0, 0.07, 0.001, 0.002, { b: 0.0004 }), 2.7).torno([[0.006, 0.03], [0.005, 0.035], [0, 0.036]], { seg: 12 });
  }, 0, Math.PI / 2));
  // NO: rollo de cabo
  enMuro(m, 'NO', () => { m.mat(HIERRO, 0x3c3f3e).tubo([[0.389, 1.62, 0], [0.389, 1.6, 0.07], [0.389, 1.63, 0.095]], 0.007, { seg: 7 }); m.mat(LANA, 0xb09a70); for (let k = 0; k < 6; k++) m.tubo(Array.from({ length: 29 }, (_, i) => { const a = 2 * Math.PI * i / 28, rx = 0.13 + 0.006 * Math.sin(k * 2.1), ry = 0.2 + 0.012 * Math.cos(k * 1.7); return [0.389 + Math.cos(a) * rx + 0.006 * Math.sin(k), 1.42 + Math.sin(a) * ry, 0.018 + k * 0.0125 + 0.006 * Math.sin(a * 3 + k)]; }), 0.0085, { seg: 7, tapas: false }); m.caja(0.389, 1.5, 0.05, 0.03, 0.05, 0.095, { b: 0.012, veta: 2 }); });
  // alfombra raída junto a la cama y alcuza del mecanismo
  m.mat(LANA, 0x74564a).tela(26, 14, (u, v) => [0.1 + (u - 0.5) * 1.05, 0.006 + 0.007 * Math.pow(ruido3(u * 5, v * 4, 2), 3), 0.52 + (v - 0.5) * 0.52], { inv: true, ancho: 1.05, alto: 0.52, brillo: (u, v) => { const d = Math.min(u * 2, (1 - u) * 2, v, 1 - v); return d < 0.06 ? 0.6 : d < 0.1 ? 1.5 : d < 0.13 ? 0.6 : 1; } });
  m.mat(HIERRO, 0x7a3a26).en(-0.78, 0, -0.98, () => { m.torno([[0, 0], [0.05, 0], [0.052, 0.006], [0.046, 0.06], [0.018, 0.1], [0.012, 0.12], [0, 0.121]], { seg: 20 }); m.tubo([[0.01, 0.1, 0], [0.05, 0.16, 0], [0.11, 0.2, 0]], (t) => 0.007 - 0.004 * t, { seg: 8 }); }, -0.5);
  m.mat(HIERRO, 0x3c3f3e).en(LAMPARA.gancho[0], 0, LAMPARA.gancho[2], () => { m.torno([[0.03, H - 0.006], [0.03, H]], { seg: 16 }).torno([[0, H - 0.006], [0.03, H - 0.006]], { seg: 16 }); m.tubo([[0, H, 0], [0, H - 0.1, 0], [0.012, H - 0.135, 0], [0, H - 0.152, 0], [-0.012, H - 0.138, 0]], 0.0045, { seg: 8 }); });
}

const taza = (m) => m.en(0, 0, 0, () => { // de loza esmaltada; origen en la base
  m.mat(LOZA, 0xe9e8e0).torno([[0, 0.001], [0.036, 0.001], [0.04, 0.006], [0.041, 0.078], [0.0428, 0.081], [0.0415, 0.083]], { seg: 32 }).torno([[0, 0.006], [0.037, 0.008], [0.0395, 0.08], [0.0415, 0.083]], { seg: 32, dentro: true });
  m.mat(LOZA, 0x2a3350).torno([[0.0418, 0.0785], [0.0434, 0.081], [0.0418, 0.0838], [0.0398, 0.0825]], { seg: 32 });
  m.mat(LOZA, 0xe9e8e0).tubo(Array.from({ length: 12 }, (_, i) => { const a = -1.35 + 2.7 * i / 11; return [0.036 + Math.cos(a) * 0.028, 0.042 + Math.sin(a) * 0.025, 0]; }), 0.0042, { seg: 8, tapas: false });
}, 2.4);
const cafe = (m) => m.mat(LOZA, 0x1c0f08).torno([...Array.from({ length: 12 }, (_, i) => [0.0385 * (1 - i / 12), 0.046]), [0, 0.0461]], { seg: 28 }); // en anillos, para las ondas

/** Todas las piezas, en un orden fijo. lugar: dónde va el origen de cada una. La primera es lo que no se mueve nunca. */
export function piezas() {
  const f = (nombre, semilla, pos, fn) => { const m = new Malla(nombre, semilla); fn(m); const d = m.datos(); if (nombre === 'cafe') d.uv.fill(0.3); if (m.partes) d.partes = m.partes; return { ...d, lugar: pos }; }, [mx, , mz] = MECANISMO;
  return [
    f('sala', 11, [0, 0, 0], (m) => { cascaron(m); carpinteria(m); mesa(m); radio(m); cama(m); mecanismoFijo(m); rincones(m); }),
    f('silla', 21, PUESTO.silla, silla),
    f('lampara', 31, LAMPARA.gancho, lampara),
    f('eje', 41, [mx, 0, mz], ejeVertical),
    f('rueda', 42, [mx + 0.03, 0.79, mz - 0.03], ruedaGrande),
    f('pinon', 43, [mx + 0.03, 0.79, mz + 0.097 + 0.06], pinon),
    f('regulador', 44, [mx + 0.12, 1.0, mz - 0.12], regulador),
    f('taza', 51, TAZA, taza),
    f('cafe', 52, TAZA, cafe),
    f('hoja', 61, [HOJA.eje[0], 0, HOJA.eje[1]], hoja),
    f('manilla', 62, HOJA.manilla, manilla),
    f('cuaderno', 63, CUADERNO.lugar, cuaderno),
    f('hojas', 64, CUADERNO.lugar, (m) => m.en(0, 0, 0, () => hojas(m), CUADERNO.giro)),
    f('mandos', 65, RADIO.lugar, mandos),
  ];
}
