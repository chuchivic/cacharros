// El calibre: dientes, relaciones, posiciones (mm) y niveles. Vista desde el lado de las agujas,
// x hacia las 3, y hacia las 12, z hacia quien mira.
import { TAU, par } from './perfiles.js';
import { ESC } from './escape.js';

export const DIENTES = {
  barrilete: 84, pCentro: 12, centro: 80, pTercera: 10, tercera: 75, pCuarta: 10, cuarta: 84, pEscape: 7, escape: 15,
  canon: 12, minuteria: 36, pMinuteria: 10, horas: 40,
  piñonCorona: 14, ruedaCorona: 36, rochete: 60,
};
const D = DIENTES;
// relación de cada engrane del rodaje: vueltas del siguiente eje por vuelta del anterior
export const REL = [D.barrilete / D.pCentro, D.centro / D.pTercera, D.tercera / D.pCuarta, D.cuarta / D.pEscape];
export const ALT_H = 21600;                       // alternancias por hora
export const S_VUELTA_ESCAPE = 2 * D.escape / (ALT_H / 3600);   // 5 s
export const VUELTAS_CUERDA = 6.4;

const mod = { bar: 0.15, cen: 0.1, ter: 0.095, cua: 0.08, can: 0.105, roc: 0.18 };
mod.hor = mod.can * (D.canon + D.minuteria) / (D.pMinuteria + D.horas);   // mismo entre-ejes

const g = d => d * Math.PI / 180, desde = (p, r, a) => [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)];
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const ejes = {};
ejes.centro = [0, 0];
ejes.barrilete = desde([0, 0], (D.barrilete + D.pCentro) / 2 * mod.bar, g(60));
ejes.cuarta = [0, -7.0];
{ // la tercera cierra el triángulo centro-tercera-cuarta
  const r1 = (D.centro + D.pTercera) / 2 * mod.cen, r2 = (D.tercera + D.pCuarta) / 2 * mod.ter, d = 7;
  const y = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  ejes.tercera = [Math.sqrt(r1 * r1 - y * y), -y];
}
ejes.escape = desde(ejes.cuarta, (D.cuarta + D.pEscape) / 2 * mod.cua, g(168));
ejes.ancora = desde(ejes.escape, ESC.d, g(128));
export const PALANCA = 5.5;                       // distancia áncora-volante
ejes.volante = desde(ejes.ancora, PALANCA, g(112));
const rRoc = D.rochete * mod.roc / 2, rCor = D.ruedaCorona * mod.roc / 2;
ejes.ruedaCorona = [ejes.barrilete[0] + Math.sqrt((rRoc + rCor) ** 2 - ejes.barrilete[1] ** 2), 0];
ejes.minuteria = desde([0, 0], (D.canon + D.minuteria) / 2 * mod.can, g(-42));
export const EJES = ejes;
export const MOD = mod;
export const GIRO_ESCAPE = ang(ejes.escape, ejes.ancora) - Math.PI / 2;   // del marco local del escape al mundo

// Engranes. El primero impulsa; sentido visto de frente (+1 antihorario).
const P = (a, b, na, nb, m, s, extra) => par(na, nb, m, { sentido: s, gamma: ang(ejes[a], ejes[b]), ...extra });
export const ENGRANES = {
  bar_cen: P('barrilete', 'centro', D.barrilete, D.pCentro, mod.bar, 1),
  cen_ter: P('centro', 'tercera', D.centro, D.pTercera, mod.cen, -1),
  ter_cua: P('tercera', 'cuarta', D.tercera, D.pCuarta, mod.ter, 1),
  cua_esc: P('cuarta', 'escape', D.cuarta, D.pEscape, mod.cua, -1),
  can_min: P('centro', 'minuteria', D.canon, D.minuteria, mod.can, -1),
  min_hor: P('minuteria', 'centro', D.pMinuteria, D.horas, mod.hor, 1),
  cor_roc: P('ruedaCorona', 'barrilete', D.ruedaCorona, D.rochete, mod.roc, -1),
};
