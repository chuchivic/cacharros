// Abrir un edificio: el tejado se levanta, los muros se hunden y las plantas se separan como bandejas
import * as THREE from '../lib/three.module.min.js';
import { M, Geo } from './geo.js';
import { U } from './material.js';
import { ALTO } from '../sim/ciudad.js';
import { azar } from '../sim/azar.js';
import { COL } from './terreno.js';
import { silla } from './mobiliario.js';

const PI = Math.PI, sat = x => Math.max(0, Math.min(1, x)), suav = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, k) => a + (b - a) * k;
const PARED = [[.86, .78, .64], [.77, .8, .73], [.86, .72, .62], [.74, .77, .8], [.88, .84, .75], [.82, .74, .72]], TELA = [[.6, .3, .24], [.33, .42, .47], [.5, .5, .36], [.72, .56, .34], [.46, .35, .42], [.36, .46, .4]], MAD = [.62, .44, .29], MAD2 = [.45, .31, .21];

function mueble(g, m, y, r, tono) {
  const a = m.rot, c = Math.cos(a), s = Math.sin(a), P = (u, v) => [m.x + u * c + v * s, m.z - u * s + v * c], L = m.largo || 1;
  const B = (u, v, y0, w, h, d, col, mat = M.MADERA) => { const p = P(u, v); g.pinta(col, mat); g.cajaR(p[0], y + y0, p[1], w, h, d, a); };
  const libros = (w, y0, v, n) => { for (let i = 0; i < n; i++) B(-w / 2 + (i + .5) * w / n, v, y0, w / n * .8, r.en(.1, .16), .12, r.de([[.55, .24, .2], [.25, .34, .4], [.72, .6, .36], [.36, .42, .3], [.8, .75, .65], [.42, .28, .3]]), M.LISO); };
  switch (m.t) {
    case 'sofa': B(0, .02, .03, 1.24, .13, .34, tono, M.REVOCO); B(0, -.17, .05, 1.3, .32, .1, tono, M.REVOCO); for (const q of [-.64, .64]) B(q, 0, .03, .1, .22, .4, tono, M.REVOCO); B(-.45, -.08, .16, .16, .14, .07, [.85, .75, .55], M.LISO); break;
    case 'tele': B(0, 0, 0, .8, .2, .22, MAD2); B(0, 0, .22, .58, .34, .035, [.1, .11, .13], M.LISO); break;
    case 'mesa': B(0, 0, .255, .6, .03, .62, MAD); for (const u of [-.25, .25]) for (const v of [-.26, .26]) B(u, v, 0, .035, .26, .035, MAD2); { const p = P(.05, 0); g.pinta([.8, .5, .3], M.LISO); g.cil(p[0], y + .285, p[1], .05, .07, .04, 8); } break;
    case 'silla': silla(g, m.x, y, m.z, a, MAD); break; case 'sillita': silla(g, m.x, y, m.z, a, [.5, .6, .48]); break;
    case 'cocina': B(0, 0, 0, L, .38, .4, [.83, .8, .72], M.LISO); B(0, 0, .38, L + .02, .03, .42, [.5, .5, .5], M.LOSA); B(L * .2, .02, .41, .3, .012, .24, [.14, .14, .15], M.LISO); { const p = P(L * .16, .02); g.pinta([.72, .35, .24], M.LISO); g.cil(p[0], y + .42, p[1], .06, .065, .07, 8); } B(-L * .22, 0, .41, .24, .008, .2, [.72, .74, .74], M.LISO); B(-L / 2 + .16, 0, .38, .3, .5, .38, [.88, .86, .8], M.LISO); break;
    case 'estante': B(0, 0, 0, .74, .9, .2, MAD2); for (const h of [.1, .38, .66]) { B(0, .1, h - .03, .68, .22, .012, [.25, .18, .13], M.LISO); libros(.62, h, .07, 6); } break;
    case 'librero': B(0, 0, 0, 1.1, 1.25, .24, MAD2); for (const h of [.08, .37, .66, .95]) { B(0, .12, h - .02, 1.02, .24, .01, [.24, .17, .12], M.LISO); libros(.98, h, .09, 11); } break;
    case 'alfombra': B(0, 0, 0, 1.3, .012, .85, tono, M.REVOCO); B(0, 0, .012, 1.12, .004, .68, [tono[0] * 1.2, tono[1] * 1.2, tono[2] * 1.2], M.REVOCO); break;
    case 'cama': case 'cama2': { const w = m.t === 'cama' ? .5 : .47; B(0, 0, .02, w, .12, .98, [.92, .89, .82], M.LISO); B(0, -.5, 0, w, .36, .04, MAD2); B(0, -.36, .14, w * .72, .05, .18, [.96, .94, .89], M.LISO); B(0, .14, .11, w + .03, .13, .72, r.de(TELA), M.REVOCO); break; }
    case 'armario': B(0, 0, 0, .62, 1.0, .32, MAD); B(-.15, .165, .05, .27, .9, .01, MAD2); B(.15, .165, .05, .27, .9, .01, MAD2); break;
    case 'barra': B(0, 0, 0, L, .42, .24, [.42, .25, .18]); B(0, 0, .42, L + .08, .035, .34, [.68, .5, .33]); B(L * .3, 0, .455, .2, .17, .2, [.7, .68, .64], M.LISO); { const p = P(-L * .2, 0); g.pinta([.85, .7, .35], M.LISO); g.cil(p[0], y + .455, p[1], .018, .018, .18, 6); } break;
    case 'botellas': B(0, 0, .3, L, .7, .12, MAD2); for (let i = 0; i < L * 9; i++) for (const h of [.45, .74]) { const p = P(-L / 2 + .08 + i / 9, .08); if (Math.abs(-L / 2 + .08 + i / 9) > L / 2 - .05) continue; g.pinta(r.de([[.3, .42, .28], [.55, .3, .16], [.75, .62, .3], [.7, .7, .66]]), M.LISO); g.cil(p[0], y + h, p[1], .026, .014, .15, 5); } break;
    case 'taburete': { g.pinta(MAD, M.MADERA); g.cil(m.x, y + .16, m.z, .1, .1, .03, 8); g.pinta(COL.hierro, M.LISO); g.cil(m.x, y, m.z, .05, .02, .16, 5, false); break; }
    case 'velador': g.pinta([.86, .83, .77], M.LISO); g.cil(m.x, y + .27, m.z, .2, .2, .025, 10); g.pinta(COL.hierro, M.LISO); g.cil(m.x, y, m.z, .08, .02, .27, 6, false); break;
    case 'mostrador': B(0, 0, 0, L, .42, .32, tono, M.MADERA); B(0, 0, .42, L + .05, .03, .38, [.75, .6, .42]); B(L * .28, 0, .45, .17, .13, .14, [.25, .25, .26], M.LISO); break;
    case 'genero': B(0, 0, 0, .9, .2, .5, MAD); for (let i = 0; i < 15; i++) { const p = P(-.36 + (i % 5) * .18, -.16 + Math.floor(i / 5) * .16); g.pinta(r.de([[.8, .36, .22], [.86, .66, .28], [.5, .56, .28], [.7, .3, .25], [.85, .8, .7]]), M.LISO); g.esfera(p[0], y + .23, p[1], .07, 6); } break;
    case 'escritorio': case 'mesaprofe': B(0, 0, .25, .66, .03, .36, MAD); for (const u of [-.3, .3]) B(u, 0, 0, .03, .25, .32, MAD2); if (m.t === 'escritorio') { B(0, .08, .28, .04, .08, .04, [.3, .3, .3], M.LISO); B(0, .09, .34, .28, .17, .02, [.16, .18, .21], M.LISO); B(.2, -.05, .28, .12, .012, .16, [.94, .92, .86], M.LISO); } break;
    case 'pizarra': B(0, .02, .42, L, .62, .02, [.23, .33, .28], M.LISO); B(0, 0, .39, L + .08, .68, .02, MAD); { const p = 0; for (let i = 0; i < 4; i++) B(-L * .3 + i * .3, .032, .82 - i % 2 * .16, .22, .012, .004, [.9, .9, .86], M.LISO); } break;
    case 'pupitre': B(0, .02, .245, .38, .025, .26, [.78, .62, .42]); for (const u of [-.15, .15]) B(u, .02, 0, .02, .25, .2, COL.hierro, M.LISO); B(.05, .02, .27, .12, .008, .09, [.95, .93, .87], M.LISO); break;
    case 'escenario': B(0, 0, 0, L, .22, 1.15, [.5, .35, .23]); for (const q of [-1, 1]) B(q * (L / 2 - .12), .3, .22, .22, 1.1, .1, [.55, .16, .15], M.REVOCO); B(0, -.5, .22, L, 1.1, .05, [.6, .52, .42], M.REVOCO); break;
    case 'butaca': B(0, 0, .02, .3, .15, .26, [.56, .17, .16], M.REVOCO); B(0, -.14, .05, .3, .32, .05, [.56, .17, .16], M.REVOCO); break;
    case 'camilla': B(0, 0, .2, .42, .06, .95, [.8, .87, .84], M.LISO); for (const v of [-.35, .35]) B(0, v, 0, .36, .2, .03, [.7, .7, .7], M.LISO); break;
    case 'banco_trabajo': B(0, 0, .28, L, .05, .42, MAD); for (const u of [-1, 1]) B(u * (L / 2 - .06), 0, 0, .06, .28, .36, MAD2); for (let i = 0; i < 5; i++) B(-L / 2 + .2 + i * L / 5, r.en(-.1, .1), .33, .1, r.en(.03, .12), .07, r.de([[.7, .25, .2], [.3, .33, .35], [.8, .65, .3]]), M.LISO); break;
    case 'caja': B(0, 0, 0, .36, .3, .36, [.72, .57, .38]); break;
    case 'macetas': B(0, 0, 0, 1.2, .3, .3, MAD); for (let i = 0; i < 5; i++) { const p = P(-.48 + i * .24, 0); g.pinta([.7, .4, .28], M.LISO); g.cil(p[0], y + .3, p[1], .06, .08, .1, 7); g.pinta(r.de([[.4, .5, .28], [.75, .35, .4], [.85, .7, .35]]), M.HOJA); g.esfera(p[0], y + .47, p[1], .1, 6); } break;
    case 'retablo': B(0, 0, 0, L, 2.1, .16, [.62, .3, .24], M.LOSA); for (const u of [-1.5, -.5, .5, 1.5]) for (const h of [.1, 1.05]) B(u, .12, h, .1, .85, .08, [.8, .62, .3], M.LISO); for (const u of [-1, 0, 1]) for (const h of [.25, 1.15]) B(u, .09, h, .62, .6, .02, r.de([[.35, .3, .35], [.45, .32, .24], [.3, .36, .4]]), M.REVOCO); break;
    case 'altar': B(0, 0, 0, 1.4, .34, .45, [.88, .85, .8], M.LISO); for (const u of [-.5, .5]) { const p = P(u, 0); g.pinta([.85, .7, .35], M.LISO); g.cil(p[0], y + .34, p[1], .03, .012, .22, 6); } break;
    case 'bancada': B(0, 0, .13, L, .03, .24, MAD2); B(0, -.13, .02, L, .36, .03, MAD2); for (const u of [-1, 1]) B(u * L / 2, -.02, 0, .04, .3, .28, MAD2); break;
    case 'globo': g.pinta(MAD2, M.MADERA); g.cil(m.x, y, m.z, .16, .05, .28, 8); g.pinta([.55, .62, .58], M.HIERBA); g.esfera(m.x, y + .46, m.z, .2, 12); break;
    case 'vitrina': B(0, 0, 0, .5, .3, .5, MAD2); B(0, 0, .3, .5, .1, .5, [.3, .38, .4], M.VIDRIO); break;
    case 'cuadro': B(0, 0, .5, .95, .75, .05, [.75, .58, .3], M.LISO); B(0, .03, .57, .8, .6, .01, r.de([[.38, .28, .25], [.3, .33, .4], [.45, .4, .28], [.5, .3, .25]]), M.HIERBA); break;
    case 'refectorio': B(0, 0, .26, L, .035, .55, MAD); for (const u of [-1, 1]) B(u * (L / 2 - .2), 0, 0, .08, .26, .4, MAD2); break;
  }
}

function construye(C, b, az) {  // devuelve una geometría por planta
  const pl = [], n = b.tipo === 'monasterio' ? 1 : b.pisos, r = azar('casa' + b.id), sx = Math.sin(az), cx = Math.cos(az);
  for (let f = 0; f < n; f++) {
    const g = new Geo(); g.techo = 2; const u = C.unidades[b.unidades[Math.min(f, b.unidades.length - 1)]], viv = u.clase === 'vivienda', { x0, x1, z0, z1 } = b, w = b.w, d = b.d, tono = r.de(TELA), pa = r.de(PARED), pa2 = r.de(PARED);
    const loc = (q, v) => [x0 + q, b.lado === 'S' ? z1 - v : z0 + v], sala = q => u.id * 2 + (u.doble ? (f === 1 ? 1 : 0) : viv ? (q > w * .55 ? 1 : 0) : u.clase === 'aulas' ? (q > w / 2 ? 1 : 0) : 0);
    const muro = (ax, az2, bx, bz, h, col, e = .06, s) => { g.sala = s ?? sala((ax + bx) / 2 - x0); g.pinta(col, M.REVOCO); g.caja(Math.min(ax, bx) - e / 2, 0, Math.min(az2, bz) - e / 2, Math.max(ax, bx) + e / 2, h, Math.max(az2, bz) + e / 2); g.pinta([.6, .55, .5], M.LISO); g.caja(Math.min(ax, bx) - e / 2, h, Math.min(az2, bz) - e / 2, Math.max(ax, bx) + e / 2, h + .015, Math.max(az2, bz) + e / 2); };
    if (b.tipo === 'monasterio') { monasterio(C, b, g, r, muro, sx, cx); pl.push(g); continue; }
    // forjado y suelo de cada cuarto
    g.sala = -1; g.pinta([.7, .64, .56], M.LISO); g.caja(x0 - .04, -.16, z0 - .04, x1 + .04, -.005, z1 + .04);
    const suelo = (a, c, col, mat) => { g.sala = sala((a + c) / 2); g.pinta(col, mat); g.quad([x0 + a, 0, z1], [x0 + c, 0, z1], [x0 + c, 0, z0], [x0 + a, 0, z0]); };
    if (viv && !u.doble) { suelo(0, w * .55, [.68, .5, .34], M.MADERA); suelo(w * .55, w, [.73, .58, .43], M.MADERA); } else if (viv) suelo(0, w, f ? [.73, .58, .43] : [.68, .5, .34], M.MADERA); else if (u.clase === 'aulas') { suelo(0, w / 2, [.72, .7, .62], M.LOSA); suelo(w / 2, w, [.72, .7, .62], M.LOSA); } else suelo(0, w, u.clase === 'bar' ? [.62, .46, .36] : u.clase === 'teatro' ? [.4, .2, .18] : u.clase === 'consulta' ? [.76, .8, .78] : [.7, .62, .52], ['bar', 'tienda', 'consulta', 'oficina'].includes(u.clase) ? M.LOSA : M.MADERA);
    if (viv && (!u.doble || !f)) { const [, za] = loc(0, d - .95), [, zb] = loc(0, d); g.sala = sala(.1); g.pinta([.78, .75, .68], M.LOSA); g.quad([x0, .004, Math.max(za, zb)], [x0 + Math.min(2.05, w * .55), .004, Math.max(za, zb)], [x0 + Math.min(2.05, w * .55), .004, Math.min(za, zb)], [x0, .004, Math.min(za, zb)]); }
    // muros: altos los del fondo según la cámara, bajos los de delante
    const A = 1.12, B = .16; muro(x0, z0, x1, z0, cx > 0 ? A : B, pa); muro(x0, z1, x1, z1, cx > 0 ? B : A, pa); muro(x0, z0, x0, z1, sx > 0 ? A : B, pa); muro(x1, z0, x1, z1, sx > 0 ? B : A, viv ? pa2 : pa);
    if (viv && !u.doble) { const p = w * .55, [, za] = loc(0, 1.35), [, zb] = loc(0, d); muro(x0 + p, za, x0 + p, zb, .34, pa); } if (u.clase === 'aulas') muro(b.cx, z0 + (b.lado === 'S' ? 0 : 1.2), b.cx, z1 - (b.lado === 'S' ? 1.2 : 0), .3, pa);
    if (b.pisos > 1 && b.tipo !== 'colegio' && f < b.pisos - 1) for (let k = 0; k < 6; k++) { const [px, pz] = loc(.28, 1.2 + k * .2); g.sala = sala(.1); g.pinta(MAD2, M.MADERA); g.cajaC(px, .06 + k * .06, pz, .44, .12 + k * .12, .2, ''); }
    // cuadros y ventanas en la pared del fondo
    for (const m of u.muebles) if ((m.f ?? u.piso) === f || m.f === undefined && !u.doble || u.doble && m.f === undefined && f === 0) { g.sala = sala(m.x - x0); mueble(g, m, 0, r, tono); }
    pl.push(g);
  }
  return pl;
}
function monasterio(C, b, g, r, muro, sx, cx) {
  const X = q => b.x0 + q * b.w, Z = q => b.z0 + q * b.d, cz = b.cz, id = k => C.unidades[b.unidades[k]].id * 2, gr = [.78, .74, .67];
  const suelo = (x0, z0, x1, z1, col, mat, s) => { g.sala = s; g.pinta(col, mat); const y = s < 0 ? 0 : .01; g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]); };
  g.sala = -1; g.pinta([.66, .62, .56], M.LISO); g.caja(b.x0, -.3, b.z0, b.x1, -.01, b.z1); suelo(b.x0, b.z0, b.x1, b.z1, COL.losa, M.LOSA, -1);
  const g1 = .175, g2 = .13; for (const [a, c, d, e] of [[X(g2) + .4, Z(g1) + .3, X(.36) - .3, Z(.3) - .3], [X(g2) + .4, Z(.7) + .3, X(.36) - .3, Z(1 - g1) - .3], [X(.36) + 1.9, Z(g1) + .3, X(.55) - .3, Z(.3) - .3], [X(.36) + 1.9, Z(.7) + .3, X(.55) - .3, Z(1 - g1) - .3]]) if (e - c > .4) { g.sala = -1; g.pinta([.4, .47, .28], M.HIERBA); g.caja(a, 0, c, d, .1, e); }
  suelo(X(0), Z(0), X(1), Z(g1), [.72, .5, .36], M.LOSA, id(2)); suelo(X(0), Z(1 - g1), X(1), Z(1), [.66, .5, .38], M.MADERA, id(3)); suelo(X(0) - 0, Z(g1), X(g2), Z(1 - g1), [.8, .76, .7], M.LOSA, id(1)); suelo(X(.55), cz - 3.1, X(1), cz + 3.1, [.66, .62, .6], M.LOSA, id(0));
  { g.sala = id(0); g.pinta([.5, .22, .2], M.REVOCO); g.caja(X(.56), 0, cz - .28, X(.88), .012, cz + .28); g.pinta([.7, .66, .62], M.LOSA); g.caja(X(.87), 0, cz - 2, X(1), .06, cz + 2); }
  const A = 1.3, B = .3, n = cx > 0, o = sx > 0, W = (a, c, d, e, h, s) => muro(a, c, d, e, h, gr, .16, s);
  W(X(0), Z(0), X(1), Z(0), n ? A : B, id(2)); W(X(0), Z(1), X(1), Z(1), n ? B : A, id(3)); W(X(0), Z(0), X(0), Z(1), o ? A : B, id(1)); W(X(1), Z(0), X(1), Z(1), o ? B : A, id(0));
  for (const [a, c] of [[g2, .385], [.415, .985]]) { W(X(a), Z(g1), X(c), Z(g1), B, id(2)); } for (const [a, c] of [[g2, .385], [.415, .985]]) W(X(a), Z(1 - g1), X(c), Z(1 - g1), B, id(3)); W(X(g2), Z(g1), X(g2), cz - .5, B, id(1)); W(X(g2), cz + .5, X(g2), Z(1 - g1), B, id(1));
  W(X(.55), cz - 3.1, X(1), cz - 3.1, n ? A : B, id(0)); W(X(.55), cz + 3.1, X(1), cz + 3.1, n ? B : A, id(0)); W(X(.55), cz - 3.1, X(.55), cz - .5, B, id(0)); W(X(.55), cz + .5, X(.55), cz + 3.1, B, id(0));
  for (const z of [-1.9, 1.9]) for (const x of [.69, .83]) { g.sala = id(0); g.pinta(gr, M.SILLAR); g.cajaC(X(x), .9, cz + z, .62, 1.8, .62, 'b'); }
  for (const k of [0, 1, 2, 3]) { const u = C.unidades[b.unidades[k]]; for (const m of u.muebles) { g.sala = u.id * 2; mueble(g, m, 0, r, r.de(TELA)); } }
}

export class Abre {
  constructor(B, V, grupo, mat) {
    this.B = B; this.C = B.C; this.V = V; this.mat = mat; this.G = grupo; const n = this.C.edificios.length; this.a = new Float32Array(n); this.h = new Float32Array(n); this.ob = -1; this.tapan = new Set(); this.d = new Float32Array(n * 4); this.t = new THREE.DataTexture(this.d, n, 1, THREE.RGBAFormat, THREE.FloatType); this.t.needsUpdate = true; U.uEdif.value = this.t; this.int = new Map(); this.el = .6; this.az = .7;
  }
  abrir(id) { this.ob = id; if (id >= 0) { const q = this.C.edificios[id]; U.uHueco.value.set(q.x0 + .02, q.z0 + .02, q.x1 - .02, q.z1 - .02); } else U.uHueco.value.set(0, 0, 0, 0); if (id >= 0) this.monta(id); this.az0 = null; }
  monta(id) { this.quita(id); const b = this.C.edificios[id], pl = construye(this.C, b, this.az).map((g, f) => { const m = new THREE.Mesh(g.geometria(), this.mat); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = this.mat.prof; m.frustumCulled = false; this.G.add(m); return m; }); this.int.set(id, { pl, q: this.cuad() }); }
  quita(id) { const i = this.int.get(id); if (!i) return; for (const m of i.pl) { this.G.remove(m); m.geometry.dispose(); } this.int.delete(id); }
  cuad() { return (Math.sin(this.az) > 0 ? 1 : 0) + (Math.cos(this.az) > 0 ? 2 : 0); }
  sep(id) { const b = this.C.edificios[id]; if (b.pisos < 2) return ALTO; const s = (b.d * Math.sin(this.el) * .92 + 1.25) / Math.cos(this.el); return lerp(ALTO, s, suav(.35, 1, this.a[id])); }
  ve(id) { return this.a[id] > .3; }
  hunde(id) { return Math.max(this.a[id], this.h[id]); }
  luz(p) { const A = this.amb.salaA, u = this.C.unidades[p.u], s = p.est === 'quieto' ? p.sitio : null; if (!u) return null; const r = u.clase === 'aulas' ? (s?.aula ?? 0) % 2 : u.clase === 'vivienda' ? (s ? s.cuarto || 0 : 0) : 0, i = (p.u * 2 + r) * 3, L = this._l ??= [0, 0, 0]; L[0] = A[i] * 1.5; L[1] = A[i + 1] * 1.5; L[2] = A[i + 2] * 1.5; return L; }
  // edificios que tapan al abierto desde donde está la cámara
  oculta() {
    this.tapan.clear(); if (this.ob < 0) return; const b = this.C.edificios[this.ob], sx = Math.sin(this.az), cz = Math.cos(this.az), tg = Math.tan(this.el);
    for (const o of this.C.edificios) { if (o === b) continue; const alto = Math.max(o.alto + 1.6, o.tipo === 'monasterio' ? 7 : 0); fuera: for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const x = b.x0 + b.w * i / 4, z = b.z0 + b.d * j / 4; for (let t = .4; t < alto / tg; t += .5) { const X = x + sx * t, Z = z + cz * t; if (X > o.x0 && X < o.x1 && Z > o.z0 && Z < o.z1) { this.tapan.add(o.id); break fuera; } } } }
  }
  paso(dt, az, el) {
    this.el = el; if (Math.abs(az - (this.azO ?? 99)) > .12 || this.obO !== this.ob) { this.azO = az; this.az = az; this.obO = this.ob; this.oculta(); } this.az = az; const n = this.a.length; let mov = false;
    for (let i = 0; i < n; i++) { const A = i === this.ob ? 1 : 0, H = this.tapan.has(i) ? 1 : 0, da = A - this.a[i], dh = H - this.h[i]; if (da) { this.a[i] += Math.sign(da) * Math.min(Math.abs(da), dt * 1.05); mov = true; } if (dh) { this.h[i] += Math.sign(dh) * Math.min(Math.abs(dh), dt * 1.4); mov = true; }
      if (this.a[i] || this.h[i] || this.d[i * 4 + 1]) { const b = this.C.edificios[i], hu = suav(0, 1, this.h[i]) * (b.alto + 3.4), m = suav(.22, .95, this.a[i]) * (this.V.altos[i] + 1.4); this.d[i * 4] = this.a[i]; this.d[i * 4 + 1] = Math.max(hu, m); this.d[i * 4 + 2] = hu; }
      const I = this.int.get(i); if (I) { if (this.a[i] === 0 && i !== this.ob) { this.quita(i); continue; } if (I.q !== this.cuad() && i === this.ob) { this.monta(i); } const s = this.sep(i), b = this.C.edificios[i], J = this.int.get(i); J.pl.forEach((m, f) => { m.position.y = b.base + .02 + f * s; m.visible = this.a[i] > .15; m.updateMatrixWorld(); }); } }
    if (mov) this.t.needsUpdate = true; return mov;
  }
}
