// El calendario del valle.
// Todo lo que se ve sale de dos números: dia (0..365; 0 = 1 de enero) y hora (0..24, hora solar: el sol está en lo más alto a las 12).
// Los dos dan la vuelta: estado(365, h) = estado(0, h) y estado(d, 24) = estado(d, 0). Aquí no hay memoria, ni azar, ni reloj:
// quien quiera saber cómo está el valle en una fecha la pregunta, y la respuesta no depende de cómo haya llegado.
import { paleta } from './paleta.js';

export const ANIO = 365, LATITUD = 46;
const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const mod = (x, m) => ((x % m) + m) % m;
export const lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mez = (a, b, t) => a + (b - a) * t;
export const sua = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const DIAS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** Día del año (0..364) de una fecha: f(4, 20) es el 20 de abril. */
export const f = (mes, dia) => { let n = dia - 1; for (let i = 0; i < mes - 1; i++) n += DIAS[i]; return n; };
/** La fecha de un día del año: [mes 0..11, día del mes 1..31]. */
export function fecha(dia) { let n = Math.floor(mod(dia, ANIO)), m = 0; while (n >= DIAS[m]) n -= DIAS[m++]; return [m, n + 1]; }

// ---------- Las tres formas de depender de una fecha. Las tres dan la vuelta. ----------

/** Curva cerrada que pasa por las claves [[x, valor], …] sin esquinas ni pasarse (cúbica monótona). El valor puede ser un vector. */
export function lazo(claves, P = ANIO) {
  const k = claves.map(([x, v]) => [mod(x, P), Array.isArray(v) ? v : [v]]).sort((a, b) => a[0] - b[0]);
  const n = k.length, dim = k[0][1].length, uno = !Array.isArray(claves[0][1]);
  const h = k.map((_, i) => mod(k[(i + 1) % n][0] - k[i][0], P) || P);
  const m = k.map(() => new Float64Array(dim));
  for (let j = 0; j < dim; j++) {
    const s = k.map((_, i) => (k[(i + 1) % n][1][j] - k[i][1][j]) / h[i]);
    for (let i = 0; i < n; i++) {
      const a = s[(i + n - 1) % n], b = s[i], ha = h[(i + n - 1) % n], hb = h[i];
      m[i][j] = a * b <= 0 ? 0 : (3 * (ha + hb)) / ((2 * hb + ha) / a + (hb + 2 * ha) / b);
    }
  }
  return (x) => {
    x = mod(x, P);
    let i = n - 1; for (let q = 0; q < n; q++) if (x >= k[q][0]) i = q; if (x < k[0][0]) i = n - 1;
    const j = (i + 1) % n, d = h[i], t = mod(x - k[i][0], P) / d, t2 = t * t, t3 = t2 * t;
    const a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * d, c = 3 * t2 - 2 * t3, e = (t3 - t2) * d;
    const r = k[i][1].map((v, q) => a * v + b * m[i][q] + c * k[j][1][q] + e * m[j][q]);
    return uno ? r[0] : r;
  };
}
/** Meseta: sube de a a b, se mantiene y baja de c a e. a ≤ b ≤ c ≤ e < a + P. */
export function ventana(x, a, b, c, e, P = ANIO) { x = a + mod(x - a, P); return sua(a, b, x) * (1 - sua(c, e, x)); }
/** Loma redonda centrada en c, de semiancho w. */
export function loma(x, c, w, P = ANIO) { const d = Math.abs(mod(x - c + P / 2, P) - P / 2) / w; return d >= 1 ? 0 : (1 - d * d) ** 2; }

// ---------- El cielo ----------

export const declinacion = (dia) => -23.44 * Math.cos((TAU * (dia + 10)) / ANIO);
/** Altura y acimut (grados; el acimut, desde el sur hacia el oeste) de un astro de declinación dec y ángulo horario H (grados). */
function astro(dec, H) {
  const d = dec * RAD, l = LATITUD * RAD, h = H * RAD;
  const alt = Math.asin(Math.sin(l) * Math.sin(d) + Math.cos(l) * Math.cos(d) * Math.cos(h));
  return [alt / RAD, Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(l) - Math.tan(d) * Math.cos(l)) / RAD];
}
// La cámara mira casi al oeste. El acimut se estrecha (×0,72) alrededor de la puesta para que el sol se ponga siempre dentro del
// encuadre: a la izquierda en invierno, al fondo del valle en los equinoccios y a la derecha en verano. La altura no se toca.
export const ACIMUT = { centro: 82, estrecha: 0.72 };
function direccion(alt, az) {
  const r = (az - ACIMUT.centro) * ACIMUT.estrecha * RAD, a = alt * RAD;
  return [Math.sin(r) * Math.cos(a), Math.sin(a), -Math.cos(r) * Math.cos(a)];
}
export function sol(dia, hora) { const [alt, az] = astro(declinacion(dia), (hora - 12) * 15); return { alt, az, dir: direccion(alt, az) }; }
/** Doce lunas al año, para que el 31 de diciembre enlace con el 1 de enero: luna nueva a principios de mes y llena hacia el 15. */
export function luna(dia, hora) {
  const fase = mod((dia * 12) / ANIO, 1), lon = (TAU * (dia - 80)) / ANIO + TAU * fase;
  const [alt, az] = astro(23.44 * Math.sin(lon), (hora - 12) * 15 - fase * 360);
  return { alt, az, fase, luz: (1 - Math.cos(TAU * fase)) / 2, dir: direccion(alt, az) };
}
/** Horas de salida y puesta del sol. */
export function salidaPuesta(dia) {
  const d = declinacion(dia) * RAD, l = LATITUD * RAD, H = Math.acos(lim((Math.sin(-0.83 * RAD) - Math.sin(l) * Math.sin(d)) / (Math.cos(l) * Math.cos(d)), -1, 1)) / RAD / 15;
  return [12 - H, 12 + H];
}
/** Hora de la tarde (o de la mañana, lado = -1) en que el sol está a una altura dada; si no llega, la más cercana. */
export function horaDeAltura(dia, alt, lado = 1) {
  const d = declinacion(dia) * RAD, l = LATITUD * RAD;
  return 12 + lado * Math.acos(lim((Math.sin(alt * RAD) - Math.sin(l) * Math.sin(d)) / (Math.cos(l) * Math.cos(d)), -1, 1)) / RAD / 15;
}

// ---------- Curvas del año ----------

// Nieve: una sola cota (metros sobre el río) que baja en otoño y sube en primavera. Hay nieve donde el terreno está por encima.
const cota = lazo([[f(1, 1), -78], [f(1, 20), -92], [f(2, 10), -72], [f(2, 24), -40], [f(3, 8), -15], [f(3, 18), 5], [f(3, 28), 48], [f(4, 12), 170], [f(5, 1), 350], [f(5, 25), 560],
  [f(6, 20), 760], [f(7, 15), 930], [f(8, 20), 1080], [f(9, 15), 1040], [f(10, 5), 800], [f(10, 22), 610], [f(11, 8), 400], [f(11, 20), 200], [f(11, 29), 55], [f(12, 6), 0], [f(12, 14), -36], [f(12, 22), -62]]);
const espesor = lazo([[f(1, 1), .34], [f(1, 20), .44], [f(2, 6), .47], [f(2, 24), .28], [f(3, 8), .12], [f(3, 20), .02], [f(4, 1), 0], [f(7, 1), 0], [f(11, 24), 0], [f(12, 6), .05], [f(12, 20), .24]]);
// Al cuajar, la nieve es pareja; al fundirse, va por corros.
const parcheo = lazo([[f(1, 10), .3], [f(2, 12), .55], [f(3, 5), 1], [f(6, 1), 1], [f(9, 1), .7], [f(11, 10), .4], [f(12, 10), .3]]);
const nieveRamas = (d) => ventana(d, f(12, 5), f(12, 21), f(2, 8) + ANIO, f(3, 4) + ANIO);
const nieveTejado = lazo([[f(1, 12), 1], [f(2, 12), 1], [f(3, 1), .55], [f(3, 14), .04], [f(3, 22), 0], [f(7, 1), 0], [f(11, 27), 0], [f(12, 8), .28], [f(12, 22), .8]]);
// Río: crece con el deshielo, baja en agosto y se hiela desde las orillas.
const nivel = lazo([[f(1, 1), -.34], [f(2, 14), -.36], [f(3, 12), -.02], [f(4, 6), .34], [f(4, 28), .52], [f(5, 25), .3], [f(6, 28), -.04], [f(8, 15), -.42], [f(9, 20), -.36], [f(10, 25), -.12], [f(11, 20), 0], [f(12, 14), -.2]]);
const caudal = lazo([[f(1, 10), .16], [f(2, 14), .2], [f(3, 14), .6], [f(4, 10), .95], [f(4, 30), 1], [f(5, 28), .72], [f(6, 30), .45], [f(8, 15), .28], [f(10, 1), .34], [f(11, 15), .52], [f(12, 12), .32]]);
const hielo = lazo([[f(1, 10), .74], [f(1, 28), 1], [f(2, 8), .93], [f(2, 20), .55], [f(3, 2), .17], [f(3, 9), 0], [f(7, 1), 0], [f(12, 9), 0], [f(12, 26), .36]]);
const colorRio = lazo([[f(1, 15), [.10, .20, .25]], [f(3, 25), [.17, .34, .36]], [f(5, 1), [.16, .37, .38]], [f(6, 25), [.08, .26, .26]], [f(8, 20), [.07, .22, .20]], [f(10, 20), [.09, .19, .17]], [f(12, 5), [.09, .18, .21]]]);
const turbio = lazo([[f(1, 15), .15], [f(3, 25), .7], [f(5, 1), .85], [f(6, 25), .35], [f(8, 15), .15], [f(11, 10), .4]]);
// Hierba.
const altoHierba = lazo([[f(1, 1), .13], [f(3, 15), .13], [f(4, 12), .25], [f(5, 12), .5], [f(6, 12), .82], [f(7, 15), .96], [f(8, 25), .84], [f(9, 25), .62], [f(10, 25), .42], [f(11, 25), .24], [f(12, 14), .15]]);
const espigas = (d) => ventana(d, f(5, 25), f(6, 25), f(9, 5), f(10, 20));
// Viento de fondo.
const brisa = lazo([[f(1, 15), .2], [f(2, 20), .36], [f(3, 20), .55], [f(4, 20), .44], [f(5, 20), .4], [f(6, 25), .34], [f(8, 15), .36], [f(9, 25), .44], [f(10, 25), .52], [f(11, 15), .6], [f(12, 15), .3]]);
// Nubes: cuántas y cómo de altas crecen.
const cubierto = lazo([[f(1, 15), .3], [f(2, 25), .42], [f(4, 5), .5], [f(4, 25), .43], [f(5, 25), .44], [f(6, 25), .37], [f(7, 20), .36], [f(9, 1), .38], [f(10, 10), .36], [f(10, 28), .4], [f(11, 15), .56], [f(12, 20), .4]]);
const altoNube = lazo([[f(1, 15), .12], [f(4, 20), .5], [f(7, 15), .95], [f(9, 20), .5], [f(10, 25), .28], [f(12, 10), .14]]);

// Chubascos y nevadas: lomas sobre el calendario. [día, semiancho en días, hora, semiancho en horas, fuerza]
export const CHUBASCOS = [[f(4, 3), 5, 10, 6, .6], [f(5, 10), 4, 16.5, 4.5, .55], [f(9, 21), 4, 20, 5, .5], [f(11, 6), 6, 14, 9, .75]];
export const NEVADAS = [[f(11, 30), 5, 5, 8, .5], [f(12, 10), 6, 22, 9, .8], [f(12, 25), 4.5, 21, 7, .75], [f(1, 8), 5, 8, 8, .8], [f(1, 30), 6, 15, 9, .95], [f(2, 13), 5, 3, 8, .6]];
const suma = (L, d, h) => Math.min(1, L.reduce((s, [d0, wd, h0, wh, k]) => s + k * loma(d, d0, wd) * loma(h, h0, wh, 24), 0));

// La tormenta de verano. El frente (metros hasta nosotros) sale de detrás de las montañas a primera hora de la tarde y ha pasado al anochecer.
const frenteHora = lazo([[12.5, 46000], [14, 30000], [15, 20000], [16, 11500], [16.8, 4500], [17.5, 300], [18.2, -2600], [19, -6200], [19.8, -11000], [21, -17000], [22.5, -20000], [6, 46000]], 24);
export function tormenta(dia, hora) {
  const w = ventana(dia, f(7, 14), f(7, 29), f(8, 8), f(8, 23)), i = w * ventana(hora, 12.6, 15, 18.8, 21, 24);
  const frente = frenteHora(hora) + (1 - w) * 16000;
  const encima = i * sua(2300, -100, frente) * (1 - sua(-2400, -5600, frente));
  return { fuerza: i, frente, encima, lluvia: i * sua(700, -300, frente) * (1 - sua(-1500, -3600, frente)) };
}

/** Temperatura aproximada del aire, en °C. */
export const temperatura = (dia, hora) => 9.5 - 10.5 * Math.cos((TAU * (dia - 20)) / ANIO) + (3.2 + 1.6 * Math.cos((TAU * (dia - 200)) / ANIO)) * Math.cos((TAU * (hora - 15)) / 24);

// Pesos de las estaciones (suman 1): con esto se mezclan las paletas.
export function estaciones(dia) {
  const c = [f(1, 17), f(4, 24), f(7, 16), f(10, 24)], w = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, L = mod(c[j] - c[i], ANIO), x = mod(dia - c[i], ANIO);
    if (x < L) { const t = sua(L * .22, L * .78, x); w[i] = 1 - t; w[j] = t; break; }
  }
  return w;                                                     // invierno, primavera, verano, otoño
}

// ---------- El estado del valle ----------

export function estado(dia, hora) {
  dia = mod(dia, ANIO); hora = mod(hora, 24);
  const s = sol(dia, hora), l = luna(dia, hora), a = s.alt, [sale, pone] = salidaPuesta(dia);
  const tor = tormenta(dia, hora), T = temperatura(dia, hora), est = estaciones(dia);
  const lluvia = Math.min(1, suma(CHUBASCOS, dia, hora) + tor.lluvia), nevada = suma(NEVADAS, dia, hora);
  const tapado = Math.min(1, Math.max(tor.encima * .95, sua(0, .5, lluvia) * .75, sua(0, .6, nevada) * .7));
  const noche = 1 - sua(-13, -3, a), tarde = Math.cos((TAU * (hora - 15)) / 24);
  const fuerza = brisa(dia) * (1 + .22 * tarde) * (1 - .25 * noche) + .85 * tor.fuerza * sua(3600, 300, tor.frente) * (1 - .6 * sua(-900, -4200, tor.frente)) + .22 * lluvia * (1 - tor.fuerza) + .2 * nevada;

  // Luz directa: el sol y, cuando ya no queda nada de él, la luna. Cambia de uno a otra con las dos apagadas.
  const luzSol = sua(-.6, 7, a), luzLuna = (1 - sua(-10, -5.5, a)) * sua(-2, 26, l.alt) * (.18 + .82 * l.luz);
  const deSol = a > -3;
  const pal = paleta(est, a, hora < 12 ? -1 : 1);

  // Niebla: se forma antes de amanecer y se levanta a media mañana. Sobre todo en otoño.
  const nHora = ventana(hora, sale - 3.6, sale - .9, sale + 1.1, sale + 3.7, 24);
  const niebla = nHora * Math.max(ventana(dia, f(9, 10), f(10, 5), f(11, 14), f(12, 4)), .42 * ventana(dia, f(3, 10), f(4, 10), f(5, 25), f(6, 20)), .28 * ventana(dia, f(6, 1), f(6, 25), f(9, 1), f(9, 25)), .38 * ventana(dia, f(11, 25), f(12, 15), f(2, 10) + ANIO, f(3, 10) + ANIO));

  const cub = lim(cubierto(dia) + .07 * est[2] * tarde - .05 * noche);
  return {
    dia, hora, sale, pone, estaciones: est, temperatura: T,
    sol: s, luna: l, noche,
    luz: { dir: deSol ? s.dir : l.dir, deSol, fuerza: (deSol ? luzSol : luzLuna) * (1 - tapado), sol: luzSol * (1 - tapado), luna: luzLuna * (1 - tapado) },
    pal, tapado,
    niebla, bruma: .5 * lluvia + .75 * nevada + .25 * tor.encima,
    nubes: { cubierto: lim(Math.max(cub, .45 + .5 * Math.max(sua(0, .5, lluvia), sua(0, .5, nevada))) , 0, 1), alto: Math.max(altoNube(dia), tor.fuerza), oscuro: Math.max(tor.encima, .55 * lluvia, .25 * nevada) },
    tormenta: tor, lluvia, nevada,
    viento: { fuerza: Math.min(1.35, fuerza), racha: lim(.45 + .5 * fuerza) },
    nieve: { cota: cota(dia), espesor: espesor(dia), parcheo: parcheo(dia), ramas: nieveRamas(dia), tejado: nieveTejado(dia) },
    escarcha: (1 - sua(-3, 2.5, T)) * (1 - sua(0, 1, luzSol) * .7) * ventana(dia, f(10, 25), f(11, 20), f(3, 5) + ANIO, f(4, 5) + ANIO),
    rio: { nivel: nivel(dia), caudal: caudal(dia), hielo: hielo(dia), color: colorRio(dia), turbio: turbio(dia) },
    hierba: { alto: altoHierba(dia), espigas: espigas(dia) },
    vida: {
      luciernagas: ventana(dia, f(6, 4), f(6, 20), f(7, 28), f(8, 12)) * ventana(hora, 20.4, 21.6, 25.2, 27, 24) * (1 - sua(-11, -5, a)) * (1 - lluvia),
      pajaros: ventana(dia, f(3, 12), f(4, 14), f(9, 8), f(10, 4)) * sua(-5, 3, a) * (1 - .9 * lluvia) * (1 - .7 * tor.encima),
      grullas: Math.max(ventana(dia, f(10, 17), f(10, 25), f(11, 9), f(11, 19)), ventana(dia, f(2, 22), f(3, 2), f(3, 11), f(3, 20))) * sua(-2, 4, a) * (1 - lluvia),
      grillos: ventana(dia, f(6, 10), f(7, 1), f(9, 1), f(10, 1)) * noche * (1 - lluvia),
      cigarras: ventana(dia, f(7, 1), f(7, 14), f(8, 20), f(9, 4)) * sua(28, 48, a) * (1 - tor.encima),
      humo: sua(12.5, 2, T) * (.5 + .5 * Math.max(loma(hora, 20, 7, 24), loma(hora, 8, 4, 24), 1 - sua(-3, 4, T))),
      ventana: Math.max((1 - sua(-2, 9, a)) * (.1 + .9 * ventana(hora, 5.4, 6.6, 22.8, 24, 24)), .9 * sua(.45, .9, tor.encima)),
    },
  };
}

/** El paseo del modo automático: el año entero y ocho días con sus noches. Devuelve la hora que toca en cada día del año. */
export const horaDelPaseo = (() => {
  // [día, horas acumuladas]. La cuenta sube siempre; las 192 h (8 vueltas) del final son las 0 h del principio.
  const k = [[f(1, 1), 9.5], [f(1, 22), 24 - 7.6], [f(2, 10), 24 + 1], [f(3, 1), 24 + 9], [f(3, 26), 24 + 16.5], [f(4, 12), 48 + 5.2], [f(4, 26), 48 + 11], [f(5, 14), 48 + 18.7], [f(5, 30), 72 + 3.5],
    [f(6, 16), 72 + 12.5], [f(6, 30), 72 + 20.4], [f(7, 9), 72 + 23.2], [f(7, 20), 96 + 8.5], [f(8, 2), 96 + 16.4], [f(8, 9), 96 + 18.9], [f(8, 24), 120 + 4.4], [f(9, 12), 120 + 13.5], [f(9, 26), 120 + 18.2],
    [f(10, 6), 144 + 3.5], [f(10, 14), 144 + 7.1], [f(10, 24), 144 + 12], [f(11, 3), 144 + 16.4], [f(11, 14), 168 + 1], [f(11, 24), 168 + 9], [f(12, 6), 168 + 15.2], [f(12, 19), 168 + 21.5], [f(12, 31) + 1, 192 + 9.5]];
  const n = k.length, m = [];                                   // cúbica monótona, igualando la pendiente en las dos puntas del año
  const s = k.slice(0, -1).map((a, i) => (k[i + 1][1] - a[1]) / (k[i + 1][0] - a[0]));
  for (let i = 0; i < n; i++) { const a = s[(i + n - 2) % (n - 1)], b = s[i % (n - 1)]; m[i] = (2 * a * b) / (a + b); }
  return (dia) => {
    dia = mod(dia, ANIO); let i = 0; while (i < n - 2 && dia >= k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], t = (dia - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return mod((2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * k[i + 1][1] + (t3 - t2) * h * m[i + 1], 24);
  };
})();
