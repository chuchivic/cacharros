// Edificios: fachadas, tejados y detalles. Cada ventana sabe a qué cuarto pertenece.
import { M } from './geo.js';
import { ALTO, S } from '../sim/ciudad.js';
import { azar } from '../sim/azar.js';
import { COL } from './terreno.js';

const osc = (c, k) => c.map(v => v * k), mez = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const VIDRIO = [.16, .2, .25], RECERCO = [.74, .71, .66], MARCO = [.93, .9, .83];

// Marco local de una cara: u a lo largo, y hacia arriba, s hacia fuera
export class Cara {
  constructor(g, ox, oz, rx, rz, y) { this.g = g; this.ox = ox; this.oz = oz; this.rx = rx; this.rz = rz; this.nx = -rz; this.nz = rx; this.y = y; }
  P(u, y, s) { return [this.ox + this.rx * u + this.nx * s, this.y + y, this.oz + this.rz * u + this.nz * s]; }
  capa(u0, y0, u1, y1, s) { this.g.quad(this.P(u0, y0, s), this.P(u1, y0, s), this.P(u1, y1, s), this.P(u0, y1, s)); }
  bloque(u0, y0, u1, y1, s0, s1, sin = '') {
    const P = (u, y, s) => this.P(u, y, s), g = this.g; this.capa(u0, y0, u1, y1, s1);
    if (!sin.includes('t')) g.quad(P(u0, y1, s1), P(u1, y1, s1), P(u1, y1, s0), P(u0, y1, s0)); if (!sin.includes('b')) g.quad(P(u0, y0, s0), P(u1, y0, s0), P(u1, y0, s1), P(u0, y0, s1));
    if (!sin.includes('l')) { g.quad(P(u0, y0, s0), P(u0, y0, s1), P(u0, y1, s1), P(u0, y1, s0)); g.quad(P(u1, y0, s1), P(u1, y0, s0), P(u1, y1, s0), P(u1, y1, s1)); }
  }
  // arco de medio punto relleno
  arco(u, y0, y1, w, s, n = 8) { const g = this.g, r = w / 2, yc = y1 - r; this.capa(u - r, y0, u + r, yc, s); for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n; g.tri(this.P(u, yc, s), this.P(u + Math.cos(a) * r, yc + Math.sin(a) * r, s), this.P(u + Math.cos(b) * r, yc + Math.sin(b) * r, s)); } }
}
// S: mira a +z. E: +x. N: −z. O: −x.  Devuelve [cara, ancho]
export function caras(g, x0, x1, z0, z1, y) { return { S: new Cara(g, x0, z1, 1, 0, y), E: new Cara(g, x1, z1, 0, -1, y), N: new Cara(g, x1, z0, -1, 0, y), O: new Cara(g, x0, z0, 0, 1, y) }; }

export function ventana(c, u, y, w, h, o = {}) {
  const g = c.g, a = w / 2, sala = g.sala; g.sala = -1;
  g.pinta(o.recerco || RECERCO, M.LISO); c.capa(u - a - .06, y - .02, u + a + .06, y + h + .07, .012); c.bloque(u - a - .09, y - .07, u + a + .09, y - .01, 0, .07, 'b');
  g.sala = sala; g.pinta(VIDRIO, M.VIDRIO); c.capa(u - a, y, u + a, y + h, .02); g.sala = -1;
  g.pinta(o.marco || MARCO, M.LISO); c.capa(u - .012, y, u + .012, y + h, .03); if (h > .5) c.capa(u - a, y + h * .62, u + a, y + h * .62 + .022, .03); c.capa(u - a, y, u - a + .022, y + h, .03); c.capa(u + a - .022, y, u + a, y + h, .03); c.capa(u - a, y + h - .022, u + a, y + h, .03); c.capa(u - a, y, u + a, y + .022, .03);
  if (o.contra) { g.pinta(o.contra, M.MADERA); const k = a * .92; for (const s of [-1, 1]) { const u0 = s < 0 ? u - a - .06 - k : u + a + .06; c.bloque(u0, y - .01, u0 + k, y + h + .02, 0, .035, 'b'); } }
  if (o.balcon) {
    const b = a + .16, f = .24; g.pinta(RECERCO, M.LISO); c.bloque(u - b, y - .1, u + b, y - .03, 0, f + .03); g.pinta(COL.hierro, M.LISO); c.bloque(u - b, y + .36, u + b, y + .385, f - .02, f, 'l'); c.bloque(u - b, y - .02, u + b, y, f - .02, f, 'l');
    const n = Math.round(b * 2 / .09); for (let i = 0; i <= n; i++) { const q = u - b + i * 2 * b / n; c.capa(q - .008, y - .03, q + .008, y + .36, f - .008); }
    for (const s of [-1, 1]) { g.quad(c.P(u + s * b, y + .36, 0), c.P(u + s * b, y + .36, f), c.P(u + s * b, y + .385, f), c.P(u + s * b, y + .385, 0)); g.quad(c.P(u + s * b, y + .36, f), c.P(u + s * b, y + .36, 0), c.P(u + s * b, y + .385, 0), c.P(u + s * b, y + .385, f)); for (let q = 0; q < 3; q++) { const e = f * q / 3; g.quad(c.P(u + s * b, y, e), c.P(u + s * b, y, e + .016), c.P(u + s * b, y + .36, e + .016), c.P(u + s * b, y + .36, e)); g.quad(c.P(u + s * b, y, e + .016), c.P(u + s * b, y, e), c.P(u + s * b, y + .36, e), c.P(u + s * b, y + .36, e + .016)); } }
  }
  if (o.flores) { const r = o.r, y1 = o.balcon ? y : y - .01, f = o.balcon ? .19 : .08; g.pinta([.68, .38, .26], M.LISO); c.bloque(u - a * .8, y1 - .02, u + a * .8, y1 + .08, f - .05, f + .05); for (let q = 0; q < 5; q++) { const p = c.P(u - a * .7 + q * a * .35, y1 + .13, f); g.pinta(r.si(.55) ? r.de([[.78, .2, .2], [.86, .42, .45], [.9, .85, .8]]) : [.36, .46, .26], M.HOJA); g.esfera(p[0], p[1], p[2], r.en(.055, .08), 5); } }
}
export function puertaDe(c, u, w, h, col, o = {}) {
  const g = c.g, a = w / 2; g.sala = -1; g.pinta(o.recerco || RECERCO, o.arco ? M.LISO : M.SILLAR); if (o.arco) { c.arco(u, 0, h + a + .1, w + .24, .014); g.pinta(col, M.MADERA); c.arco(u, 0, h + a, w, .024); } else { c.bloque(u - a - .11, 0, u + a + .11, h + .12, 0, .03, 'b'); g.pinta(col, M.MADERA); c.capa(u - a, .03, u + a, h, .036); }
  g.pinta(osc(col, .62), M.LISO); c.capa(u - .01, .04, u + .01, h - .02, .04); for (const s of [-1, 1]) for (const [y0, y1] of [[.1, h * .42], [h * .5, h * .9]]) { c.capa(u + s * a * .5 - a * .33, y0, u + s * a * .5 + a * .33, y1, .038); }
  g.pinta([.82, .68, .38], M.LISO); const p = c.P(u + .05, h * .46, .05); g.esfera(p[0], p[1], p[2], .02, 5);
  g.pinta(COL.granito, M.LISO); c.bloque(u - a - .1, -.13, u + a + .1, .015, 0, .13);
}
const chimenea = (g, x, z, y, r, V, b) => { g.pinta(r.si(.5) ? [.72, .47, .36] : COL.granito, r.si(.5) ? M.REVOCO : M.SILLAR); const h = r.en(.42, .62); g.cajaC(x, y + h / 2, z, .34, h, .28, 'b'); g.pinta(COL.granito, M.LISO); g.cajaC(x, y + h + .03, z, .42, .06, .36); g.pinta([.62, .36, .25], M.LISO); g.cil(x, y + h + .06, z, .07, .055, .14, 6); V.chimeneas.push({ b: b.id, x, y: y + h + .22, z }); };
function buhardilla(g, x, y, z, s, muro, col) {   // mira a s·z
  const w = .27, h = .42, d = .8, zf = z, zb = z - s * d; g.pinta(muro, M.REVOCO); g.caja(x - w, y, Math.min(zf, zb), x + w, y + h, Math.max(zf, zb)); const c = s > 0 ? new Cara(g, x - w, zf, 1, 0, y) : new Cara(g, x + w, zf, -1, 0, y);
  g.pinta(RECERCO, M.LISO); c.capa(w - .19, .06, w + .19, h - .02, .01); g.pinta(VIDRIO, M.VIDRIO); c.capa(w - .15, .09, w + .15, h - .05, .02); g.pinta(MARCO, M.LISO); c.capa(w - .01, .09, w + .01, h - .05, .028);
  g.pinta(COL.pizarra, M.PIZARRA); const e = zf + s * .09, y1 = y + h + .27, v = .1; const A = [x - w - v, y + h - .04, e], B = [x + w + v, y + h - .04, e], T = [x, y1, e], A2 = [x - w - v, y + h - .04, zb], B2 = [x + w + v, y + h - .04, zb], T2 = [x, y1, zb];
  if (s > 0) { g.quad(A2, A, T, T2); g.quad(B, B2, T2, T); g.tri(A, B, T); } else { g.quad(A, A2, T2, T); g.quad(B2, B, T, T2); g.tri(B, A, T); }
}

export function edificios(C, H, geoDe, V, afic) {
  const r = azar('fachadas·' + C.semilla), h = C.altura;
  V.chimeneas = []; V.tendederos = []; V.toldos = []; V.rotulos = []; V.focos = []; V.altos = new Float32Array(C.edificios.length);
  for (const b of C.edificios) {
    const g = geoDe(b.cx, b.cz); g.bid = b.id; g.sala = -1; g.techo = 0;
    if (b.tipo === 'monasterio') monasterio(C, b, g, V, r); else comun(C, b, g, V, r, h, afic);
    g.bid = -1; g.sala = -1; g.techo = 0;
  }
}

function comun(C, b, g, V, r, h, afic) {
  const e = b.estilo, y = b.base, H = b.pisos * ALTO + (b.tipo === 'taller' ? .5 : .1), w = b.w, d = b.d, F = caras(g, b.x0, b.x1, b.z0, b.z1, y), frente = b.lado, dorso = b.lado === 'S' ? 'N' : 'S', villa = b.tipo === 'chalet';
  const muro = e.muro, mm = e.granito ? M.SILLAR : M.REVOCO, U = C.unidades, un = p => U[b.unidades[Math.min(p, b.unidades.length - 1)]], uf = u => frente === 'S' ? u : w - u;   // u local del edificio -> u de la cara
  V.altos[b.id] = H + d; b.alto = H;
  const hondo = Math.max(.5, y - Math.min(h(b.x0, b.z0), h(b.x1, b.z0), h(b.x0, b.z1), h(b.x1, b.z1)) + .3);
  g.pinta(muro, mm); g.caja(b.x0, y - hondo, b.z0, b.x1, y + H, b.z1, 'bt');
  g.pinta(osc(muro, .8), M.LISO); g.quad([b.x0, y + H - .02, b.z1], [b.x1, y + H - .02, b.z1], [b.x1, y + H - .02, b.z0], [b.x0, y + H - .02, b.z0]);
  const L = { S: w, N: w, E: d, O: d }, libre = { [frente]: 1, [dorso]: 1, E: b.esquinaE, O: b.esquinaO };
  // zócalo, impostas, esquinales y cornisa
  for (const k of 'SNEO') if (libre[k]) {
    const c = F[k], l = L[k], q = k === frente ? 1 : 0;
    if (e.zoc || q) { g.pinta(COL.granito, M.SILLAR); c.bloque(-.03, -hondo, l + .03, q ? .5 : .36, 0, .035, 'b'); }
    g.pinta(e.granito ? osc(muro, 1.1) : COL.granito, M.LISO); for (let p = 1; p < b.pisos; p++) c.bloque(-.02, p * ALTO - .05, l + .02, p * ALTO + .03, 0, .035, 'l');
    g.pinta(e.granito ? osc(muro, 1.1) : COL.granito, M.LISO); c.bloque(-.09, H - .13, l + .09, H - .05, 0, .09); c.bloque(-.14, H - .05, l + .14, H + .02, 0, .15);
    if (!e.granito && !villa || b.tipo === 'ayuntamiento') { g.pinta(COL.granito, M.LISO); const nn = Math.floor(H / .3); for (let q2 = 0; q2 < nn; q2++) { const a = q2 % 2 ? .2 : .3; if (k === 'S' || k === 'N' ? (k === 'S' ? b.esquinaO : b.esquinaE) : 1) c.bloque(-.02, q2 * .3 + .01, a, q2 * .3 + .28, 0, .028, 'tb'); if (k === 'S' || k === 'N' ? (k === 'S' ? b.esquinaE : b.esquinaO) : 1) c.bloque(l - a, q2 * .3 + .01, l + .02, q2 * .3 + .28, 0, .028, 'tb'); } }
  }
  const contra = !['oficinas', 'colegio', 'taller', 'coliseo', 'biblioteca'].includes(b.tipo) ? e.contra : null;
  const salaDe = (u, p) => { const q = un(p); if (q.clase === 'aulas') return q.id * 2 + (u > w / 2 ? 1 : 0); if (q.clase === 'vivienda') return q.id * 2 + ((q.doble ? p === 1 : u > w * .55) ? 1 : 0); return q.id * 2; };
  const flor = p => { const q = un(p); return q.hogar >= 0 && afic(q.hogar); };
  // vanos en frente y dorso
  const anchoV = b.tipo === 'colegio' ? .62 : b.tipo === 'oficinas' ? .56 : .4, altoV = b.tipo === 'colegio' ? .72 : .74;
  for (const k of [frente, dorso]) {
    const c = F[k], n = Math.max(2, Math.round(w / (b.tipo === 'colegio' ? 1.12 : 1.22))), T = k === frente ? uf : u => frente === 'S' ? w - u : u;
    for (let p = 0; p < b.pisos; p++) for (let i = 0; i < n; i++) {
      const u = (i + .5) * w / n, loc = u;  // u local
      const U0 = T(u), q = un(p);
      if (k === frente && p === 0) { const dp = Math.abs(loc - b.portal.u), de = q.clase === 'bar' || q.clase === 'tienda' ? Math.abs(loc - b.escaparate.u) : 9; if (dp < (b.tipo === 'colegio' || b.tipo === 'coliseo' ? 1 : .58) || de < 1.38 || ['taller', 'coliseo', 'ayuntamiento'].includes(b.tipo)) continue; }
      if (k === dorso && b.tipo === 'taller') continue;
      if (k === dorso && r.si(.14)) continue;
      const balc = p > 0 && k === frente && e.balcon && !['oficinas', 'colegio', 'biblioteca', 'salud'].includes(b.tipo) && (i % 2 === (n % 2 ? 0 : p % 2)) || b.tipo === 'ayuntamiento' && p > 0 && k === frente;
      g.sala = salaDe(loc, p); const fl = p > 0 && k === frente && flor(p) && r.si(.8), y0 = p * ALTO + (balc ? .12 : .42);
      ventana(c, U0, y0, anchoV, balc ? altoV + .28 : altoV, { contra: contra && w / n > .95 ? contra : null, balcon: balc, flores: fl, r }); g.sala = -1;
    }
  }
  for (const k of ['E', 'O']) if (libre[k] && b.tipo !== 'taller') { const c = F[k], n = Math.max(1, Math.round(d / 1.7)); for (let p = 0; p < b.pisos; p++) for (let i = 0; i < n; i++) { if (r.si(.18)) continue; g.sala = salaDe(k === 'E' ? w - .1 : .1, p); ventana(c, (i + .5) * d / n, p * ALTO + .42, anchoV * .95, altoV, { contra, flores: p > 0 && flor(p) && r.si(.4), r }); g.sala = -1; } }

  // planta baja según el uso
  const c = F[frente], pu = uf(b.portal.u), eu = uf(b.escaparate.u), dir = frente === 'S' ? 1 : -1, u0 = un(0);
  const pared = { b: b.id, x: b.escaparate.x, z: b.escaparate.z, y, s: dir };
  const rotulo = (texto, x, yy, ancho, fondo, tinta, tam = .3) => V.rotulos.push({ texto, x, y: yy, z: b.escaparate.z + dir * .1, s: dir, ancho, alto: tam, fondo, tinta, b: b.id });
  if (u0.clase === 'bar' || u0.clase === 'tienda') {
    puertaDe(c, pu, .46, .98, e.contra);
    const tinte = u0.clase === 'bar' ? r.de([[.42, .16, .13], [.2, .3, .25], [.24, .2, .17], [.5, .33, .17], [.18, .26, .34]]) : r.de([[.24, .38, .36], [.55, .27, .2], [.72, .55, .3], [.36, .29, .24], [.3, .36, .45], [.5, .42, .5]]);
    const W = Math.min(1.28, w - b.escaparate.u - .15, b.escaparate.u - .95), W2 = Math.max(.9, W); g.pinta(tinte, M.MADERA); c.bloque(eu - W2, 0, eu + W2, 1.28, 0, .06, 'b'); g.pinta(osc(tinte, 1.25), M.MADERA); c.bloque(eu - W2 - .05, 1.24, eu + W2 + .05, 1.3, 0, .1);
    g.sala = u0.id * 2; g.pinta(VIDRIO, M.VIDRIO); const D = .23; c.capa(eu - W2 + .08, .34, eu - D - .06, 1.0, .068); c.capa(eu + D + .06, .34, eu + W2 - .08, 1.0, .068); c.capa(eu - D + .05, .3, eu + D - .05, .96, .068); g.sala = -1;
    g.pinta(osc(tinte, .7), M.MADERA); c.capa(eu - D, .02, eu + D, 1.0, .064); for (const q of [-1, 1]) { const m = eu + q * (W2 + D) / 2; c.capa(m - .012, .34, m + .012, 1.0, .075); }
    g.pinta([.85, .7, .4], M.LISO); { const p = c.P(eu + D - .08, .55, .08); g.esfera(p[0], p[1], p[2], .018, 5); } g.pinta(COL.granito, M.LISO); c.bloque(eu - D - .08, -.13, eu + D + .08, .01, 0, .13);
    rotulo(u0.nombre, b.escaparate.x, y + 1.13, Math.min(2 * W2 - .1, 2.2), tinte, [.95, .88, .7], .2);
    V.toldos.push({ b: b.id, u: u0.id, x: b.escaparate.x, y: y + 1.33, z: b.escaparate.z + dir * .06, s: dir, w: 2 * W2 + .1, col: u0.clase === 'bar' ? mez(tinte, [.62, .24, .18], .5) : mez(tinte, [.7, .6, .45], .25), bar: u0.clase === 'bar' });
    V.focos.push({ x: b.escaparate.x, z: b.escaparate.z + dir * .9, sala: u0.id * 2, r: 2.3, k: 1 });
    // género en la puerta
    if (u0.oficio?.tipo === 'fruta' || /Frut|Flor/.test(u0.nombre)) for (const q of [-1, 1]) { const m = eu + q * W2 * .68; g.pinta([.58, .42, .27], M.MADERA); c.bloque(m - .3, .02, m + .3, .3, .07, .34, 'b'); for (let i = 0; i < 10; i++) { const p = c.P(m - .24 + (i % 5) * .12, .33, .14 + (i > 4 ? .12 : 0)); g.pinta(/Flor/.test(u0.nombre) ? r.de([[.8, .3, .35], [.9, .75, .35], [.85, .8, .85], [.55, .35, .6]]) : r.de([[.8, .35, .2], [.85, .6, .2], [.5, .55, .2], [.65, .2, .18]]), M.LISO); g.esfera(p[0], p[1], p[2], .06, 5); } }
  } else if (b.tipo === 'ayuntamiento') {
    // soportales de granito en relieve, balcón corrido y torre del reloj
    const n = 5; g.sala = u0.id * 2; for (let i = 0; i < n; i++) { const u = (i + .5) * w / n; g.sala = -1; g.pinta(RECERCO, M.SILLAR); c.arco(u, 0, 1.24, w / n - .12, .02); g.sala = u0.id * 2; if (Math.abs(u - pu) < w / n / 2) { g.sala = -1; g.pinta(e.contra, M.MADERA); c.arco(u, 0, 1.12, w / n - .42, .03); } else { g.sala = -1; g.pinta([.2, .19, .2], M.LISO); c.arco(u, 0, 1.12, w / n - .42, .03); g.sala = u0.id * 2; g.pinta(VIDRIO, M.VIDRIO); c.capa(u - .2, .3, u - .02, .84, .04); c.capa(u + .02, .3, u + .2, .84, .04); g.sala = -1; g.pinta(e.contra, M.MADERA); c.capa(u - .24, .02, u + .24, .26, .042); } }
    g.sala = -1; g.pinta(COL.granito, M.SILLAR); for (let i = 0; i <= n; i++) { const u = Math.max(.12, Math.min(w - .12, i * w / n)); c.bloque(u - .13, -.12, u + .13, 1.3, 0, .16, 'b'); } c.bloque(-.02, 1.3, w + .02, 1.42, 0, .2);
    rotulo('AYUNTAMIENTO', b.cx, y + H - .28, 1.9, [.8, .76, .69], [.25, .2, .17], .2);
    const tx = b.cx, tw = .62, ty = H + 1.0; g.techo = 1; const zc = b.cz + .3; g.pinta(muro, M.REVOCO); g.caja(tx - tw, y + ty - 1.2, zc - tw, tx + tw, y + ty + 1.9, zc + tw); g.pinta(COL.granito, M.LISO); for (const q of [1.05, 1.84]) g.caja(tx - tw - .08, y + ty + q, zc - tw - .08, tx + tw + .08, y + ty + q + .08, zc + tw + .08, '');
    g.pinta([.95, .92, .84], M.LISO); const t = caras(g, tx - tw, tx + tw, zc - tw, zc + tw, y + ty); for (const k of 'SENO') { g.pinta(COL.granito, M.LISO); disco(t[k], tw, 1.49, .36, .015); g.pinta([.96, .93, .86], M.LISO); disco(t[k], tw, 1.49, .3, .03); g.pinta([.2, .18, .17], M.LISO); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI; t[k].capa(tw + Math.sin(a) * .25 - .012, 1.49 + Math.cos(a) * .25 - .012, tw + Math.sin(a) * .25 + .012, 1.49 + Math.cos(a) * .25 + .012, .035); } }
    V.reloj = { b: b.id, x: tx, y: y + ty + 1.49, z: zc, r: tw + .045 };
    g.pinta(COL.pizarra, M.PIZARRA); piramide(g, tx, y + ty + 1.92, zc, tw + .12, .55, .16); g.pinta(COL.pizarra, M.LISO); g.cil(tx, y + ty + 2.4, zc, .12, .03, .5, 6); bola(g, tx, y + ty + 2.92, zc, .06); V.veleta = { x: tx, y: y + ty + 3.05, z: zc }; g.techo = 0;
    V.focos.push({ x: b.portal.x, z: b.z1 + .8, r: 2.6, k: 1, farol: 1 });
  } else if (b.tipo === 'colegio') {
    puertaDe(c, pu, .95, 1.02, [.32, .42, .4]); rotulo('COLEGIO SAN LORENZO', b.cx, y + ALTO + .02 + .0, 2.6, [.88, .83, .73], [.35, .24, .2], .2); g.pinta(COL.granito, M.LISO); c.bloque(pu - .75, 1.16, pu + .75, 1.22, 0, .45);
  } else if (b.tipo === 'coliseo') {
    for (const q of [-1, 0, 1]) { const u = w / 2 + q * 1.15, puer = Math.abs(u - pu) < .6; g.pinta(RECERCO, M.LISO); c.arco(u, 0, 1.22, .9, .015); g.sala = u0.id * 2; g.pinta(q ? VIDRIO : [.42, .17, .14], q ? M.VIDRIO : M.MADERA); if (!q) g.sala = -1; c.arco(u, q ? .1 : .02, 1.14, .74, .025); g.sala = -1; }
    puertaDe(c, pu, .46, .95, [.42, .17, .14]); g.pinta([.45, .18, .15], M.LISO); c.bloque(w / 2 - 1.75, 1.3, w / 2 + 1.75, 1.36, 0, .5); rotulo('COLISEO CARLOS III', b.cx, y + 1.47, 2.7, [.42, .17, .14], [.96, .86, .62], .24); V.focos.push({ x: b.cx, z: b.escaparate.z + dir, r: 2.6, k: 1.2, sala: u0.id * 2 });
    g.pinta(muro, M.REVOCO); const p0 = c.P(.3, H, .02), p1 = c.P(w - .3, H, .02), pt = c.P(w / 2, H + .95, .02); g.tri(p0, p1, pt); g.pinta(COL.granito, M.LISO); disco(c, w / 2, H + .36, .2, .04);
  } else if (b.tipo === 'taller') {
    puertaDe(c, pu, .46, .98, [.3, .36, .34]); g.pinta([.36, .42, .4], M.MADERA); c.bloque(eu - .9, 0, eu + .9, 1.35, 0, .04, 'b'); g.pinta([.28, .33, .32], M.LISO); for (let i = 1; i < 8; i++) c.capa(eu - .9, i * .165, eu + .9, i * .165 + .012, .045); g.sala = u0.id * 2; for (const q of [.3, .7]) ventana(F.S, w * q, 1.05, .9, .38, {}); g.sala = -1; rotulo('TALLER MUNICIPAL', b.escaparate.x, y + 1.6, 1.9, [.3, .36, .34], [.93, .88, .75], .2);
  } else {
    puertaDe(c, pu, villa ? .5 : .5, 1.0, e.contra, { arco: !villa && !e.granito && r.si(.35) });
    if (b.nombre && b.tipo !== 'casita') { rotulo(b.nombre, b.escaparate.x, y + 1.27, Math.min(2.2, .11 * b.nombre.length + .3), mez(muro, [.35, .3, .27], .75), [.95, .9, .78], .2); V.focos.push({ x: b.portal.x, z: b.portal.z + dir * .7, r: 1.8, k: .8, sala: u0.id * 2 }); }
    if (villa) { g.pinta(COL.pizarra, M.PIZARRA); const p = c.P(pu, 1.18, .28); g.tejado(p[0] - .5, p[2] - .3, p[0] + .5, p[2] + .3, p[1], .26, 'cuatro', .06); g.pinta(COL.granito, M.LISO); for (const q of [-.42, .42]) { const s = c.P(pu + q, 0, .5); g.cil(s[0], y - .1, s[2], .05, .045, 1.25, 6, false); } }
  }
  if (b.portal && !['ayuntamiento', 'colegio', 'casita'].includes(b.tipo)) { // farolillo del portal
    g.pinta(COL.hierro, M.LISO); c.bloque(pu + .34, 1.12, pu + .37, 1.15, 0, .12); g.pinta([.95, .82, .55], M.FAROL); const p = c.P(pu + .355, 1.02, .12); g.cajaC(p[0], p[1], p[2], .06, .1, .06); V.focos.push({ x: b.portal.x, z: b.portal.z + dir * .45, r: 1.05, k: .5, farol: 1 }); }

  // cubierta
  g.techo = 1; const teja = e.teja || b.tipo === 'casita' && 0, ct = teja ? [.7, .46, .34] : mez(COL.pizarra, r.de([[.38, .42, .47], [.5, .5, .5], [.44, .45, .5]]), r()), mt = teja ? M.TEJA : M.PIZARRA, medio = Math.min(d, e.tejado === 'cuatro' ? w : 99) / 2, alto = medio * (e.pend + .08);
  g.pinta(ct, mt); g.tejado(b.x0, b.z0, b.x1, b.z1, y + H + .02, alto, e.tejado, .17, muro, mm);
  if (e.tejado === 'aguas') { g.pinta(osc(ct, .82), M.LISO); g.cajaC(b.cx, y + H + alto + .03, b.cz, w + .3, .07, .12); }
  if (e.buhardilla && b.tipo !== 'ayuntamiento' && d > 3.6 && !villa) { const n = Math.max(1, Math.floor(w / 2.6)); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const zf = s > 0 ? b.z1 - .5 : b.z0 + .5; buhardilla(g, b.x0 + (i + .5) * w / n, y + H + .3 * (e.pend + .08) + .1, zf, s, mez(muro, [.9, .87, .8], .3), ct); } }
  for (let i = 0; i < e.chimenea; i++) { const q = r.en(.18, .82), s = r.de([-1, 1]), zz = b.cz + s * d * .13, x = Math.max(b.x0 + medio * (e.tejado === 'cuatro' ? .95 : .2), Math.min(b.x1 - medio * (e.tejado === 'cuatro' ? .95 : .2), b.x0 + q * w)); if (b.tipo === 'ayuntamiento' && Math.abs(x - b.cx) < 1) continue; chimenea(g, x, zz, y + H + alto * .55, r, V, b); }
  if (['oficinas', 'salud'].includes(b.tipo)) { /* sin antenas: la maqueta no las necesita */ }
  g.techo = 0;
  // tendederos: uno por hogar en piso alto
  b.unidades.forEach((id, p) => { const q = U[id]; if (q.hogar < 0) return; const pz = q.doble ? 0 : p; const kk = frente === 'S' && p > 0 ? 'S' : frente === 'N' ? 'S' : 'N', cc = F[kk], n = Math.max(2, Math.round(w / 1.22)); const u = ((n > 2 ? 1 : 0) + .5) * w / n + (kk === frente ? 0 : 0), a = cc.P(u, pz * ALTO + .3 + (pz === 0 ? .72 : 0), kk === frente && e.balcon ? .34 : .16); V.tendederos.push({ hogar: q.hogar, b: b.id, x: a[0], y: a[1], z: a[2], s: kk === 'S' ? 1 : -1 }); });
}
export function disco(c, u, y, r, s, n = 18) { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI; c.g.tri(c.P(u, y, s), c.P(u + Math.cos(a) * r, y + Math.sin(a) * r, s), c.P(u + Math.cos(b) * r, y + Math.sin(b) * r, s)); } }
export function piramide(g, x, y, z, r0, alto, r1 = 0) { const A = [[x - r0, y, z + r0], [x + r0, y, z + r0], [x + r0, y, z - r0], [x - r0, y, z - r0]], B = [[x - r1, y + alto, z + r1], [x + r1, y + alto, z + r1], [x + r1, y + alto, z - r1], [x - r1, y + alto, z - r1]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; r1 ? g.quad(A[i], A[j], B[j], B[i]) : g.tri(A[i], A[j], B[i]); } if (r1) g.quad(B[0], B[1], B[2], B[3]); }
const bola = (g, x, y, z, r) => { g.pinta([.72, .58, .32], M.LISO); g.esfera(x, y, z, r, 8); };

// ── El Real Monasterio: la parrilla ─────────────────────────
function monasterio(C, b, g, V, r) {
  const y = b.base, gr = [.79, .75, .67], gr2 = [.72, .69, .62], X = q => b.x0 + q * b.w, Z = q => b.z0 + q * b.d, cz = b.cz, U = C.unidades, id = k => U[b.unidades[k]].id * 2, tec = COL.pizarra;
  const HM = 3.7, hondo = 1.8; b.alto = HM; V.altos[b.id] = 14;
  const vanos = (c, l, sala, filas, paso = .92, desde = .75) => { const n = Math.round((l - desde * 2) / paso); for (let i = 0; i <= n; i++) { const u = desde + i * (l - 2 * desde) / n; filas.forEach((y0, k) => { g.sala = -1; g.pinta([.84, .8, .72], M.LISO); c.capa(u - .17, y0 - .05, u + .17, y0 + .56, .012); g.sala = typeof sala === 'function' ? sala(u, k) : sala; g.pinta(VIDRIO, M.VIDRIO); c.capa(u - .115, y0, u + .115, y0 + .5, .02); g.sala = -1; }); } };
  const cuerpo = (x0, x1, z0, z1, H, salas, tej = .62, quita = '') => {  // ala con patio a ambos lados
    g.techo = 0; g.pinta(gr, M.SILLAR); g.caja(x0, y - hondo, z0, x1, y + H, z1, 'bt'); const F = caras(g, x0, x1, z0, z1, y);
    for (const k of 'SENO') { if (quita.includes(k)) continue; const l = k === 'S' || k === 'N' ? x1 - x0 : z1 - z0, c = F[k]; g.pinta(gr2, M.SILLAR); c.bloque(-.05, -hondo, l + .05, .3, 0, .06, 'b'); g.pinta([.84, .8, .72], M.LISO); c.bloque(-.02, 1.42, l + .02, 1.5, 0, .04, 'l'); c.bloque(-.08, H - .22, l + .08, H - .1, 0, .08); c.bloque(-.14, H - .1, l + .14, H, 0, .15); if (l > 2) vanos(c, l, salas, H > 3 ? [.5, 1.72, 2.62] : [.5, 1.72]); }
    g.techo = 1; g.pinta(tec, M.PIZARRA); const w = x1 - x0, d = z1 - z0; g.tejado(x0, z0, x1, z1, y + H, Math.min(w, d) / 2 * tej, 'cuatro', .14); // mansardas
    g.techo = 1; const largoX = w > d, L = Math.max(w, d) - Math.min(w, d); for (let q = .4; q < L; q += 1.55) for (const s of [1, -1]) { const p = Math.min(w, d) / 2 + q; if (largoX) mans(x0 + p, s > 0 ? z1 - .55 : z0 + .55, 0, s, H, tej); else mans(s > 0 ? x1 - .55 : x0 + .55, z0 + p, s, 0, H, tej); } g.techo = 0;
  };
  const mans = (x, z, sx, sz, H, t) => { const yy = y + H + .42 * t, w = .17; g.pinta(tec, M.PIZARRA); g.cajaC(x, yy + .15, z, sx ? .5 : w * 2, .34, sz ? .5 : w * 2, 'b'); g.pinta([.84, .8, .72], M.LISO); const cx = x + sx * .26, cz2 = z + sz * .26; g.cajaC(cx, yy + .15, cz2, sx ? .03 : .3, .32, sz ? .03 : .3); g.pinta(VIDRIO, M.VIDRIO); g.cajaC(cx + sx * .02, yy + .15, cz2 + sz * .02, sx ? .02 : .2, .22, sz ? .02 : .2); g.pinta(tec, M.LISO); piramide(g, x + sx * .06, yy + .32, z + sz * .06, .27, .2); };
  // alas exteriores
  const g1 = .175, g2 = .13; const mus = id(2), con = id(3), bib = id(1), bas = id(0);
  cuerpo(X(0), X(1), Z(0), Z(g1), HM, mus); cuerpo(X(0), X(1), Z(1 - g1), Z(1), HM, (u, k) => { const q = u / b.w; return q > .61 && q < .9 ? k === 1 ? con + 1 : -1 : q > .22 && q < .5 && k === 0 ? con : -1; }); cuerpo(X(0), X(g2), Z(g1), Z(1 - g1), HM, bib, .7, 'NS'); cuerpo(X(1 - .09), X(1), Z(g1), Z(1 - g1), HM, bas, .7, 'NS');
  // crujías interiores: patio de los Reyes en el centro, cuatro patios a los lados
  cuerpo(X(.36), X(.36) + 1.5, Z(g1), Z(.36), 3.1, -1, .6, 'NS'); cuerpo(X(.36), X(.36) + 1.5, Z(.64), Z(1 - g1), 3.1, -1, .6, 'NS'); cuerpo(X(g2), X(.55), Z(.3), Z(.37), 3.1, -1, .8, 'EO'); cuerpo(X(g2), X(.55), Z(.63), Z(.7), 3.1, -1, .8, 'EO');
  // suelos de patio
  g.techo = 0; g.pinta(COL.losa, M.LOSA); const suelo = (x0, z0, x1, z1, c, m) => { g.pinta(c, m); g.quad([x0, y + .02, z1], [x1, y + .02, z1], [x1, y + .02, z0], [x0, y + .02, z0]); }; suelo(X(0), Z(0), X(1), Z(1), COL.losa, M.LOSA);
  for (const [a, b2, c2, d2] of [[X(g2) + .4, Z(g1) + .3, X(.36) - .3, Z(.3) - .3], [X(g2) + .4, Z(.7) + .3, X(.36) - .3, Z(1 - g1) - .3], [X(.36) + 1.9, Z(g1) + .3, X(.55) - .3, Z(.3) - .3], [X(.36) + 1.9, Z(.7) + .3, X(.55) - .3, Z(1 - g1) - .3]]) if (d2 - b2 > .4) { g.pinta([.4, .47, .28], M.HIERBA); g.caja(a, y, b2, c2, y + .1, d2); }
  // fachada principal (norte, sobre la Lonja) y portada de poniente
  const F = caras(g, b.x0, b.x1, b.z0, b.z1, y); const N = F.N, pu = b.w - b.portal.u;
  const portada = (c, u, w, h) => { g.pinta([.83, .79, .71], M.SILLAR); c.bloque(u - w / 2, 0, u + w / 2, h, 0, .22, 'b'); g.pinta([.86, .82, .74], M.LISO); for (const q of [-.42, -.26, .26, .42]) c.bloque(u + q * w - .11, .2, u + q * w + .11, h * .52, .2, .34); c.bloque(u - w / 2 - .06, h * .52, u + w / 2 + .06, h * .52 + .16, 0, .4); for (const q of [-.2, .2]) c.bloque(u + q * w - .1, h * .52 + .16, u + q * w + .1, h - .1, .2, .32); c.bloque(u - w / 2 - .05, h - .1, u + w / 2 + .05, h + .02, 0, .32);
    const A = c.P(u - w * .5, h, .3), B = c.P(u + w * .5, h, .3), T = c.P(u, h + w * .22, .3), A2 = c.P(u - w * .5, h, -.4), B2 = c.P(u + w * .5, h, -.4), T2 = c.P(u, h + w * .22, -.4); g.tri(A, B, T); g.pinta(tec, M.PIZARRA); g.quad(B, B2, T2, T); g.quad(A2, A, T, T2); g.pinta([.3, .22, .16], M.MADERA); c.arco(u, 0, 1.35, .84, .235); g.sala = bib; g.pinta(VIDRIO, M.VIDRIO); c.capa(u - .22, h * .62, u + .22, h * .86, .235); g.sala = -1; };
  portada(N, pu, 3.4, 4.1); portada(F.O, b.d / 2, 3.6, 4.6);
  // torres de las esquinas
  const torre = (x, z, a, h, sala) => { g.techo = 0; g.pinta(gr, M.SILLAR); g.caja(x - a, y - hondo, z - a, x + a, y + h, z + a, 'b'); const T = caras(g, x - a, x + a, z - a, z + a, y); for (const k of 'SENO') { const c = T[k]; g.pinta([.84, .8, .72], M.LISO); c.bloque(-.09, h - .12, 2 * a + .09, h + .02, 0, .1); c.bloque(-.03, 3.72, 2 * a + .03, 3.82, 0, .05); vanos(c, 2 * a, sala, [.5, 1.72, 2.62, 4.05], .62, .42); }
    g.techo = 1; g.pinta(tec, M.PIZARRA); piramide(g, x, y + h, z, a + .12, 1.15, a * .62); g.pinta(tec, M.PIZARRA); piramide(g, x, y + h + 1.15, z, a * .62, 1.9, .05); bola(g, x, y + h + 3.15, z, .13); g.pinta(COL.hierro, M.LISO); g.cil(x, y + h + 3.2, z, .015, .01, .5, 4); };
  const a = 1.18; torre(X(0) + a, Z(0) + a, a + .1, 5.1, -1); torre(X(0) + a, Z(1) - a, a + .1, 5.1, -1); torre(X(1) - a, Z(0) + a, a + .1, 5.1, -1); torre(X(1) - a, Z(1) - a, a + .1, 5.1, -1);
  // basílica: cruz, campanarios y cimborrio
  const bx0 = X(.55), bx1 = X(1), bw = 2.5; g.techo = 0; g.pinta(gr, M.SILLAR); g.caja(bx0, y - hondo, cz - 3.1, bx1, y + 4.5, cz + 3.1, 'bt'); g.pinta([.84, .8, .72], M.LISO); g.caja(bx0 - .1, y + 4.35, cz - 3.2, bx1 + .1, y + 4.47, cz + 3.2, '');
  g.techo = 1; g.pinta(tec, M.PIZARRA); g.tejado(bx0, cz - 3.1, bx1, cz + 3.1, y + 4.54, 1.3, 'cuatro', .1); const cx = X(.76);
  g.pinta(gr, M.SILLAR); g.caja(bx0 + .4, y + 4.4, cz - 1.5, bx1 - .2, y + 5.5, cz + 1.5); g.caja(cx - 1.5, y + 4.4, cz - 3.1, cx + 1.5, y + 5.5, cz + 3.1); g.pinta(tec, M.PIZARRA); g.tejado(bx0 + .4, cz - 1.5, bx1 - .2, cz + 1.5, y + 5.5, .75, 'aguas', .08, gr, M.SILLAR);
  { const x0 = cx - 1.58, x1 = cx + 1.58, z0 = cz - 3.18, z1 = cz + 3.18, yy = y + 5.5, yt = yy + .78; g.quad([x1, yy, z1], [x1, yy, z0], [cx, yt, z0], [cx, yt, z1]); g.quad([x0, yy, z0], [x0, yy, z1], [cx, yt, z1], [cx, yt, z0]); g.pinta(gr, M.SILLAR); g.tri([x0 + .08, yy, z1 - .08], [x1 - .08, yy, z1 - .08], [cx, yt - .04, z1 - .08]); g.tri([x1 - .08, yy, z0 + .08], [x0 + .08, yy, z0 + .08], [cx, yt - .04, z0 + .08]); }
  // fachada de la basílica al patio de los Reyes
  { const c = new Cara(g, bx0, cz - 3.1, 0, 1, y); g.techo = 0; g.pinta([.84, .8, .72], M.LISO); for (let q = 0; q < 6; q++) c.bloque(.75 + q * .92 - .13, 0, .75 + q * .92 + .13, 2.5, 0, .22, 'b'); c.bloque(.4, 2.5, 5.8, 2.7, 0, .3); g.pinta([.7, .65, .55], M.LISO); for (let q = 0; q < 6; q++) c.bloque(.75 + q * .92 - .1, 2.7, .75 + q * .92 + .1, 3.3, .02, .22, 'b'); g.pinta([.3, .22, .16], M.MADERA); for (const q of [1.67, 3.05, 4.45]) c.arco(q, 0, 1.5, .55, .03); }
  // campanarios
  for (const s of [-1, 1]) { const tx = bx0 + .95, tz = cz + s * 2.45, q = .72; g.techo = 1; g.pinta(gr, M.SILLAR); g.caja(tx - q, y + 4.3, tz - q, tx + q, y + 7.1, tz + q); const T = caras(g, tx - q, tx + q, tz - q, tz + q, y); for (const k of 'SENO') { const c = T[k]; g.pinta([.84, .8, .72], M.LISO); for (const yy of [5.35, 7.02]) c.bloque(-.09, yy, 2 * q + .09, yy + .1, 0, .1); g.pinta([.16, .15, .16], M.LISO); c.arco(q, 5.65, 6.75, .5, .015); g.pinta([.66, .5, .28], M.LISO); c.bloque(q - .13, 6.05, q + .13, 6.35, .02, .06); } g.pinta(gr, M.SILLAR); g.torno(tx, y + 7.1, tz, [[.66, 0], [.64, .2], [.55, .45], [.38, .68], [.16, .82], [.15, 1.1], [.1, 1.2], [.02, 1.55]], 12); bola(g, tx, y + 8.7, tz, .08); }
  // cimborrio
  { const yy = y + 5.4; g.techo = 1; g.pinta(gr, M.SILLAR); g.caja(cx - 1.72, y + 4.6, cz - 1.72, cx + 1.72, yy + .55, cz + 1.72); g.pinta([.84, .8, .72], M.LISO); g.caja(cx - 1.82, yy + .5, cz - 1.82, cx + 1.82, yy + .62, cz + 1.82, ''); g.pinta(gr, M.SILLAR); g.cil(cx, yy + .6, cz, 1.42, 1.42, 1.75, 24, false); for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * 2 * Math.PI, dx = Math.cos(t), dz = Math.sin(t); for (const o of [-.17, .17]) { const t2 = t + Math.PI / 8 + o; g.pinta([.84, .8, .72], M.LISO); g.cil(cx + Math.cos(t2) * 1.5, yy + .62, cz + Math.sin(t2) * 1.5, .095, .085, 1.6, 6, false); } g.pinta([.14, .15, .18], M.VIDRIO); g.sala = bas; const px = cx + dx * 1.43, pz = cz + dz * 1.43, tx = -dz * .22, tz = dx * .22; g.quad([px + tx, yy + .85, pz + tz], [px - tx, yy + .85, pz - tz], [px - tx, yy + 1.95, pz - tz], [px + tx, yy + 1.95, pz + tz]); g.sala = -1; }
    g.pinta([.84, .8, .72], M.LISO); g.cil(cx, yy + 2.28, cz, 1.62, 1.66, .16, 24); g.cil(cx, yy + 2.44, cz, 1.5, 1.46, .3, 24); g.pinta([.8, .77, .7], M.SILLAR); const cup = []; for (let i = 0; i <= 9; i++) { const t = i / 9 * 1.36; cup.push([Math.cos(t) * 1.42, Math.sin(t) * 1.55]); } g.torno(cx, yy + 2.74, cz, cup, 24); g.pinta([.86, .82, .74], M.LISO); for (let i = 0; i < 8; i++) { const t = i / 8 * 2 * Math.PI; for (let j = 0; j < 8; j++) { const p = cup[j], q = cup[j + 1], c = Math.cos(t), s = Math.sin(t), n = [-s * .06, c * .06], k = 1.015; const A = [cx + c * p[0] * k, yy + 2.74 + p[1] * k, cz + s * p[0] * k], B = [cx + c * q[0] * k, yy + 2.74 + q[1] * k, cz + s * q[0] * k]; g.quad([A[0] - n[0], A[1], A[2] - n[1]], [B[0] - n[0], B[1], B[2] - n[1]], [B[0] + n[0], B[1], B[2] + n[1]], [A[0] + n[0], A[1], A[2] + n[1]]); } }
    const yl = yy + 2.74 + 1.5; g.pinta(gr, M.LISO); g.cil(cx, yl, cz, .36, .36, .16, 12); g.cil(cx, yl + .16, cz, .24, .24, .52, 8, false); g.cil(cx, yl + .68, cz, .36, .3, .1, 12); g.torno(cx, yl + .78, cz, [[.28, 0], [.22, .18], [.1, .3], [.05, .62], [.02, .8]], 10); bola(g, cx, yl + 1.62, cz, .13); g.pinta(COL.hierro, M.LISO); g.cil(cx, yl + 1.7, cz, .018, .012, .55, 4); g.cajaC(cx, yl + 2.05, cz, .24, .025, .025); V.cupula = { x: cx, y: yl + 1, z: cz }; }
  g.techo = 0;
  // el mango de la parrilla
  { const m = b.mango; g.pinta(gr, M.SILLAR); g.caja(m.x0, y - hondo, m.z0, m.x1, y + 3.1, m.z1, 'bt'); const T = caras(g, m.x0, m.x1, m.z0, m.z1, y); for (const k of 'SEN') { const l = k === 'E' ? m.z1 - m.z0 : m.x1 - m.x0, c = T[k]; g.pinta([.84, .8, .72], M.LISO); c.bloque(-.1, 2.93, l + .1, 3.03, 0, .12); vanos(c, l, bas, [.5, 1.72], .85, .5); } g.techo = 1; g.pinta(tec, M.PIZARRA); g.tejado(m.x0 - .1, m.z0, m.x1, m.z1, y + 3.1, .95, 'cuatro', .12); g.techo = 0; }
  // nido de cigüeña en el campanario
  { const x = bx0 + .95, z = cz + 2.45; V.ciguena = { x, y: y + 8.3, z, b: b.id }; }
}
