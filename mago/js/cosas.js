// Lo que se pone en la mesa: de cada cosa, su perfil (para chocar, para pesar y para dibujar), y las seis rondas.
import { torno, caja } from './solidos.js';

const T = {};
const VASO = [[0, 0], [.036, 0], [.038, .004], [.0445, .125], [.0425, .126], [.0355, .016], [0, .014]];
T.vaso = { forma: () => torno({ solido: [[0, 0], [.036, 0], [.038, .004], [.0445, .126], [0, .126]], perfil: VASO, anillos: [[.036, 0], [.038, .004], [.0412, .065], [.0445, .126]], masa: .28, carga: { m: .2, r: .036, y: .055, h: .08 } }), perfil: VASO, liquido: { y0: .016, y: .095, r: y => .0352 + .0066 * y / .126, color: 'agua' }, tipo: 'vidrio', rompe: 1.75, son: 'cristal', bota: .2 };
// copas: fina de pie y con el peso arriba
const copa = (R, h, b, base) => { const y0 = h - b; return [[0, 0], [base, 0], [base, .003], [base * .45, .007], [.0055, .016], [.0045, y0 * .55], [.0055, y0 - .008], [R * .55, y0 + .008], [R * .9, y0 + b * .28], [R, y0 + b * .5], [R * .9, h], [R * .9 - .0014, h], [R - .002, y0 + b * .5], [R * .9 - .002, y0 + b * .3], [R * .5, y0 + .013], [0, y0 + .007]]; };
const copaS = P => { const i = P.length - 6; return [...P.slice(0, i + 1), [0, P[i][1]]]; };
const COPA = copa(.044, .205, .1, .037), FLAUTA = copa(.027, .22, .14, .034);
const cop = (P, R, h, b, base, m, liq) => torno({ solido: copaS(P), perfil: P, anillos: [[base, 0], [base, .003], [.005, (h - b) * .5], [R * .9, h - b + b * .28], [R, h - b * .5], [R * .9, h]], masa: m, carga: liq });
const dentroCopa = (R, h, b) => y => { const a = (y - (h - b)) / b; return (a < .3 ? R * (.5 + .4 * Math.max(0, (a - .1) / .2)) : a < .5 ? R * (.9 + .1 * (a - .3) / .2) : R * (1 - .1 * (a - .5) / .5)) - .0015; };
T.copa = { forma: () => cop(COPA, .044, .205, .1, .037, .19, { m: .17, r: .038, y: .147, h: .055 }), perfil: COPA, liquido: { y0: .114, y: .172, r: dentroCopa(.044, .205, .1), color: 'vino' }, tipo: 'vidrio', rompe: 1.25, son: 'cristal', bota: .2 };
T.flauta = { forma: () => cop(FLAUTA, .027, .22, .14, .034, .17, { m: .07, r: .022, y: .145, h: .1 }), perfil: FLAUTA, liquido: { y0: .094, y: .195, r: dentroCopa(.027, .22, .14), color: 'cava' }, tipo: 'vidrio', rompe: 1.25, son: 'cristal', bota: .2 };
const plato = (R, b, h, g = .005) => [[0, .0025], [b - .005, .0025], [b - .003, 0], [b, 0], [b + .004, .004], [R * .74, h * .42], [R, h - .002], [R, h], [R * .97, h + .001], [R * .72, h * .42 + g], [b * .98, .0025 + g], [0, .0025 + g]];
const platoF = (R, b, h, m) => { const P = plato(R, b, h); return torno({ solido: P, anillos: [[b - .0015, 0], [R * .74, h * .42], [R, h - .001], [b * .6, .0025]], masa: m }); };
T.plato = { forma: () => platoF(.118, .068, .02, .55), perfil: plato(.118, .068, .02), tipo: 'loza', rompe: 1.9, son: 'loza', bota: .12 };
T.platito = { forma: () => platoF(.084, .05, .017, .27), perfil: plato(.084, .05, .017), tipo: 'loza', rompe: 1.8, son: 'loza', bota: .12 };
const TAZA = [[0, .002], [.02, .002], [.021, 0], [.024, 0], [.026, .005], [.038, .025], [.043, .066], [.041, .067], [.0355, .027], [.022, .009], [0, .008]];
T.taza = { forma: () => torno({ solido: [[0, .002], [.02, .002], [.021, 0], [.024, 0], [.026, .005], [.038, .025], [.043, .067], [0, .067]], perfil: TAZA, anillos: [[.0235, 0], [.038, .025], [.043, .067]], masa: .2, carga: { m: .09, r: .034, y: .036, h: .04 } }), perfil: TAZA, asa: true, liquido: { y0: .009, y: .055, r: y => y < .027 ? .022 + .0135 * (y - .009) / .018 : .0355 + .0055 * (y - .027) / .04, color: 'cafe' }, tipo: 'loza', rompe: 1.7, son: 'loza', bota: .15 };
const BOTELLA = [[0, .006], [.03, .001], [.034, 0], [.0385, .003], [.0395, .01], [.0395, .17], [.036, .195], [.018, .222], [.0145, .235], [.0145, .292], [.017, .294], [.017, .305], [0, .306]];
T.botella = { forma: () => torno({ solido: BOTELLA, anillos: [[.036, 0], [.0395, .01], [.0395, .09], [.0395, .17], [.0145, .24], [.017, .305]], masa: 1.05 }), perfil: BOTELLA, tipo: 'botella', rompe: 2.6, son: 'cristal', bota: .15 };
const cubierto = z => ({ forma: () => caja({ x: .009, y: .0022, z, canto: .0016, masa: .05, largo: 10 }), tipo: 'metal', son: 'metal', bota: .3, cubierto: true });
T.tenedor = { ...cubierto(.094), dibujo: 'tenedor' }; T.cuchillo = { ...cubierto(.102), dibujo: 'cuchillo' }; T.cucharilla = { ...cubierto(.062), dibujo: 'cucharilla' };
const PEANA = [[0, .004], [.056, 0], [.06, 0], [.06, .004], [.03, .014], [.011, .026], [.01, .058], [.03, .072], [.128, .078], [.131, .086], [.128, .087], [.122, .083], [0, .083]];
T.peana = { forma: () => torno({ solido: PEANA, anillos: [[.0585, 0], [.0105, .04], [.131, .084], [.09, .083], [.05, .083]], masa: .95 }), perfil: PEANA, tipo: 'loza', rompe: 2, son: 'loza', bota: .1, tono: 'rosa' };
const TARTA = [[0, 0], [.1, 0], [.103, .004], [.103, .076], [.096, .083], [0, .083]];
T.tarta = { forma: () => torno({ solido: TARTA, anillos: [[.1, 0], [.06, 0], [.103, .04], [.096, .083], [0, .083]], masa: 1.1 }), perfil: TARTA, tipo: 'tarta', son: 'blando', bota: 0, mu: .9, aplasta: 1.6 };
const VELA = [[0, 0], [.0042, 0], [.0042, .058], [0, .059]];
T.vela = { forma: () => torno({ solido: VELA, anillos: [[.0042, 0], [.0042, .029], [.0042, .058]], masa: .012 }), perfil: VELA, tipo: 'cera', son: 'madera', bota: .2 };
// el gato dormido es un ovillo; pesa cuatro kilos y tiene la barriga blanda
const GATO = [[0, 0], [.1, 0], [.122, .012], [.132, .036], [.124, .066], [.1, .092], [.06, .108], [0, .112]];
T.gato = { forma: () => torno({ solido: GATO, anillos: [[.1, 0], [.05, 0], [.122, .012], [.132, .036], [.1, .092]], masa: 4 }), perfil: GATO, tipo: 'gato', son: 'blando', bota: 0, mu: .8, muTela: .3 };

const formas = new Map(); // se calculan una vez: el campo de distancias tarda unos milisegundos
export const cosa = q => { const c = T[q]; if (!formas.has(q)) formas.set(q, c.forma()); return { ...c, id: q, f: formas.get(q) }; };
export const COSAS = T;

// ---------- las rondas ----------
// cada cosa: q, qué es; x, z y yaw, dónde y hacia dónde; sobre, el número de la que tiene debajo
export const RONDAS = [
  { nombre: 'Un vaso', cosas: [{ q: 'vaso', x: 0, z: .02 }] },
  { nombre: 'La mesa para dos', cosas: [
    { q: 'plato', x: -.2, z: .06 }, { q: 'plato', x: .2, z: .06 }, { q: 'tenedor', x: -.35, z: .07 }, { q: 'cuchillo', x: -.055, z: .07 }, { q: 'tenedor', x: .055, z: .07 }, { q: 'cuchillo', x: .35, z: .07 },
    { q: 'vaso', x: -.27, z: -.13 }, { q: 'vaso', x: .27, z: -.13 }, { q: 'botella', x: 0, z: -.15 }] },
  { nombre: 'Copas llenas', cosas: [...[-.33, -.11, .11, .33].map(x => ({ q: 'copa', x, z: -.12 })), ...[-.22, 0, .22].map(x => ({ q: 'copa', x, z: .08 }))] },
  { nombre: 'La torre de platos', cosas: [...Array.from({ length: 9 }, (_, i) => ({ q: i < 6 ? 'plato' : 'platito', x: 0, z: 0, sobre: i ? i - 1 : undefined, yaw: i })), { q: 'taza', x: 0, z: 0, sobre: 8, yaw: .4 }, { q: 'copa', x: -.27, z: .02 }, { q: 'copa', x: .27, z: .02 }] },
  { nombre: 'La tarta', cosas: [{ q: 'peana', x: 0, z: 0 }, { q: 'tarta', x: 0, z: 0, sobre: 0 }, { q: 'flauta', x: -.24, z: -.06 }, { q: 'flauta', x: .24, z: -.06 }, { q: 'flauta', x: -.3, z: .1 }, { q: 'flauta', x: .3, z: .1 }], velas: 7 },
  { nombre: 'Chist', cosas: [{ q: 'gato', x: 0, z: 0, yaw: .3 }, { q: 'copa', x: -.25, z: -.08 }, { q: 'copa', x: .25, z: -.08 }, { q: 'platito', x: -.29, z: .12 }, { q: 'taza', x: -.29, z: .12, sobre: 3 }, { q: 'cucharilla', x: .28, z: .12, yaw: .3 }] }
];
// dónde asienta una cosa sobre otra
const SOBRE = { 'plato>plato': .0068, 'plato>platito': .0078, 'platito>platito': .0072, 'platito>taza': .0078, 'peana>tarta': .0835 };
export function altura(cosas, i) { let y = 0, a = cosas[i]; while (a.sobre != null) { const b = cosas[a.sobre]; y += (SOBRE[b.q + '>' + a.q] ?? 0) + .0004; a = b; } return y; }
