// La paleta: cuatro estaciones por seis momentos del día, elegidas a mano. Lo de en medio se mezcla en OKLab, que no ensucia los tonos.
// El momento no lo decide el reloj sino la altura del sol: así el amanecer dura lo que dura en cada fecha.

const CAMPOS = ['cenit', 'medio', 'horizonte', 'halo', 'luz', 'sombra', 'aire', 'nubeLuz', 'nubeSombra'];
// Detrás de los nueve colores: [fuerza de la luz directa, fuerza de la luz de sombra, bruma del aire (1/km)]
const TABLA = {
  invierno: {
    noche:     ['#0b1836', '#152a54', '#33547f', '#3f6390', '#b4cdf4', '#3d5792', '#2a446f', '#5a74a4', '#1d2f55', .80, .86, .13],
    alba:      ['#46608f', '#8e9dc6', '#f0c3cd', '#ffd0c0', '#ffb7a4', '#7f93c6', '#b2bbda', '#f3c3c8', '#7d8ab8', 1.3, .62, .14],
    amanecer:  ['#77a4d4', '#b6cfe6', '#fddad0', '#ffd6b4', '#ffc9a4', '#93abda', '#d3dcec', '#ffe8dc', '#aab6da', 2.05, .80, .125],
    mediodia:  ['#4f93cf', '#9ac9e6', '#e4f0f4', '#fff2da', '#fff0d8', '#93b4e0', '#cbdeec', '#ffffff', '#a3bade', 2.10, .92, .10],
    atardecer: ['#4f70b2', '#b19fca', '#ffb68a', '#ff9a58', '#ffa365', '#8089cc', '#d7b2be', '#ffc39c', '#9a7dae', 2.2, .74, .15],
    ocaso:     ['#243467', '#6764a4', '#ee8983', '#ff7f60', '#ff8258', '#626bac', '#867daf', '#ef9490', '#4e4a86', 1.2, .52, .19],
  },
  primavera: {
    noche:     ['#0c1a3c', '#162d56', '#2f4d73', '#3f5f86', '#aac6f0', '#2f4478', '#24406a', '#4d6792', '#1b2b50', .92, 1.16, .15],
    alba:      ['#4a629a', '#8c92c4', '#f2bcbb', '#ffd2b4', '#ffb298', '#7c8fc4', '#b5b5d6', '#f5c4c6', '#7b84b6', 1.3, .60, .24],
    amanecer:  ['#6aa2d8', '#aecbe6', '#fedccc', '#ffd9ae', '#ffd2a2', '#8ea6d8', '#dcd6ee', '#fff0e2', '#b6b8dc', 1.95, .86, .22],
    mediodia:  ['#368bd6', '#7cc2ea', '#d3edf0', '#fff4d6', '#fff1d0', '#7fafde', '#b4d8e8', '#ffffff', '#a2bcdf', 2.05, .92, .15],
    atardecer: ['#5584c6', '#bab3d6', '#ffcfa8', '#ffb978', '#ffbd80', '#8b92cc', '#cfb6d2', '#ffdcbc', '#b392bc', 2.3, .80, .20],
    ocaso:     ['#2c3f7c', '#6d6ba8', '#f09e8c', '#ff9a66', '#ff9468', '#5c69a8', '#8c82b0', '#f4a592', '#5b5a94', 1.2, .52, .20],
  },
  verano: {
    noche:     ['#081340', '#12265f', '#264a7e', '#31588c', '#a4c2f2', '#28407c', '#1c386e', '#46639e', '#16275c', .74, 1.42, .13],
    alba:      ['#385a9e', '#7a9aca', '#ffc9a2', '#ffdca8', '#ffb888', '#6c88c0', '#aebcd8', '#ffd0b4', '#7488ba', 1.3, .60, .22],
    amanecer:  ['#4a95da', '#9acfe8', '#fff0c6', '#ffe49c', '#ffdf9a', '#7ea6d2', '#cfe2dc', '#fffbe6', '#b0c4d8', 2.0, .82, .23],
    mediodia:  ['#1b6bc8', '#52a8e6', '#bfe5f3', '#fff6d8', '#ffefc6', '#689ad2', '#9ccbe6', '#ffffff', '#92b2dc', 2.12, .92, .13],
    atardecer: ['#3b76be', '#dcb79a', '#ffd07a', '#ffa03e', '#ffab54', '#827fbc', '#eac099', '#ffd18c', '#b17e9e', 2.45, .74, .20],
    ocaso:     ['#203270', '#62589e', '#ff8b60', '#ff7c48', '#ff8048', '#505a9e', '#7e689e', '#ff9c7a', '#4a4482', 1.2, .50, .19],
  },
  otono: {
    noche:     ['#0c1932', '#182e4e', '#345266', '#42626f', '#e2cfae', '#2f4a80', '#274255', '#5b6d88', '#1c2c4c', .68, 1.05, .18],
    alba:      ['#4c5a88', '#9893b4', '#eec2a8', '#ffce9c', '#ffb084', '#7d86ae', '#bbb2c2', '#f2c6ae', '#827fa4', 1.3, .62, .30],
    amanecer:  ['#80a4ca', '#c0cdd6', '#fbe2ba', '#ffdd98', '#ffcf8c', '#94a3c4', '#e4dac8', '#fff1d6', '#bcb9ca', 2.0, .84, .32],
    mediodia:  ['#4489c6', '#8fbfdf', '#e6ebda', '#fff0c8', '#ffe7b8', '#86a3ca', '#c2d3d8', '#fffaf0', '#a8b8d0', 2.10, .88, .18],
    atardecer: ['#566fa8', '#c69c9c', '#ffb266', '#ff8936', '#ff9646', '#8577a6', '#dda586', '#ffbe80', '#966a86', 2.35, .74, .25],
    ocaso:     ['#292f60', '#6a5080', '#e8725a', '#ff6c3c', '#ff7240', '#584f86', '#7c5d82', '#ea866a', '#493c68', 1.2, .50, .24],
  },
};
const ESTACIONES = ['invierno', 'primavera', 'verano', 'otono'], MOMENTOS = ['noche', 'alba', 'amanecer', 'mediodia', 'atardecer', 'ocaso'];

// ---------- color ----------
const aLineal = (c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4), aPantalla = (c) => (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055);
/** '#rrggbb' a RGB lineal. */
export const hex = (s) => [1, 3, 5].map((i) => aLineal(parseInt(s.slice(i, i + 2), 16) / 255));
/** RGB lineal a color CSS. */
export const css = (c) => `rgb(${c.map((v) => Math.round(255 * Math.min(1, Math.max(0, aPantalla(Math.max(0, v)))))).join(' ')})`;
export function aLab([r, g, b]) {
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
export function deLab([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}

// ---------- la mezcla ----------
const LAB = ESTACIONES.map((e) => MOMENTOS.map((m) => TABLA[e][m].map((v) => (typeof v === 'string' ? aLab(hex(v)) : v))));
const sua = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Altura del sol (grados) a la que cada momento está en su punto, por la mañana y por la tarde.
const MANANA = [[-13, 0], [-5.5, 1], [4, 2], [17, 3]], TARDE = [[-14, 0], [-5, 5], [5, 4], [18, 3]];

/** Pesos de los seis momentos para una altura del sol; lado: -1 mañana, 1 tarde. */
export function momentos(alt, lado) {
  const K = lado < 0 ? MANANA : TARDE, w = [0, 0, 0, 0, 0, 0];
  if (alt <= K[0][0]) w[K[0][1]] = 1; else if (alt >= K[3][0]) w[K[3][1]] = 1;
  else for (let i = 0; i < 3; i++) if (alt < K[i + 1][0]) { const t = sua(K[i][0], K[i + 1][0], alt); w[K[i][1]] = 1 - t; w[K[i + 1][1]] = t; break; }
  return w;
}

/** Los colores de un instante. est: pesos de las estaciones; alt: altura del sol; lado: -1 mañana, 1 tarde. */
export function paleta(est, alt, lado) {
  const w = momentos(alt, lado), r = {}, num = [0, 0, 0], lab = CAMPOS.map(() => [0, 0, 0]);
  for (let e = 0; e < 4; e++) for (let m = 0; m < 6; m++) {
    const p = est[e] * w[m]; if (!p) continue; const fila = LAB[e][m];
    for (let c = 0; c < 9; c++) for (let q = 0; q < 3; q++) lab[c][q] += p * fila[c][q];
    for (let q = 0; q < 3; q++) num[q] += p * fila[9 + q];
  }
  CAMPOS.forEach((c, i) => { r[c] = deLab(lab[i]).map((v) => Math.max(0, v)); });
  [r.kLuz, r.kSombra, r.bruma] = num; r.momentos = w;
  return r;
}
