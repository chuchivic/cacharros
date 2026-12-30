// El tiempo que hace en el patio y lo que pasa dentro de cada botijo, sin pantalla. En metros, segundos, vatios y grados.
// Nada está escrito: cada paso suma el calor que entra (aire, paredes, cielo, suelo y sol) y resta el que se lleva el agua que se seca por fuera.
// El agua no puede bajar de la temperatura de bulbo húmedo, y no porque se le ponga un tope: sale de la misma cuenta.
const { PI, sin, cos, asin, exp, sqrt, max, min, abs } = Math;
export const lim = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- el aire ----------
// Presión de vapor que cabe en el aire a T grados, en pascales (Magnus, Alduchov y Eskridge 1996)
export const satura = T => 610.94 * exp(17.625 * T / (T + 243.04));
const rhoV = (e, T) => e / (461.5 * (T + 273.15)); // kg de vapor por m³
// Un día de agosto normal (AEMET, valores normales 1981-2010): media de las mínimas, de las máximas y humedad media.
// El vapor del aire no cambia en todo el día; la humedad relativa sale de ahí y baja por la tarde, cuando calienta.
export const CIUDADES = {
  sevilla: { nombre: 'Sevilla', min: 20.4, max: 35.5, humedad: .48, media: 27.9, lat: 37.4, lon: -5.9, nubes: 0, grifo: 26 },
  bilbao: { nombre: 'Bilbao', min: 15.7, max: 26.0, humedad: .72, media: 20.9, lat: 43.3, lon: -2.9, nubes: .45, grifo: 21 },
};
for (const c of Object.values(CIUDADES)) c.vapor = c.humedad * satura(c.media);
// Temperatura del aire a la hora h (reloj de verano, 0 a 24): la mínima al amanecer, la máxima a media tarde
export function aire(c, h) {
  h = ((h % 24) + 24) % 24; const a = 6.5, b = 16.5; // horas de la mínima y de la máxima
  const u = h >= a && h < b ? (h - a) / (b - a) : ((h - b + 24) % 24) / (24 - (b - a));
  return h >= a && h < b ? c.min + (c.max - c.min) * (1 - cos(PI * u)) / 2 : c.max - (c.max - c.min) * (1 - cos(PI * u)) / 2;
}
export const humedad = (c, h) => min(1, c.vapor / satura(aire(c, h)));
// Temperatura de bulbo húmedo: la de un trapo mojado al viento, sin sol ni paredes. Es el límite del botijo.
export function bulbo(T, e) { let w = T; for (let i = 0; i < 40; i++) { const f = 1006 * (T - w) - 2.45e6 * .622 * (satura(w) - e) / 101325; w += f / (1006 + 2.45e6 * .622 * satura(w) * 17.625 * 243.04 / (w + 243.04) ** 2 / 101325) * .9; } return w; }
// Altura del sol (radianes) a mediados de agosto: declinación de 14 grados y el mediodía solar desplazado por el horario de verano
export const mediodia = c => 14 - c.lon / 15 + .07; // hora del reloj a la que el sol está más alto
export function sol(c, h) { const d = 14 * PI / 180, f = c.lat * PI / 180, H = (h - mediodia(c)) * PI / 12; return asin(sin(f) * sin(d) + cos(f) * cos(d) * cos(H)); }
// Sol directo (perpendicular a los rayos) y difuso (en horizontal), W/m²
export function luz(c, h) {
  const s = sin(sol(c, h)); if (s <= .01) return { directo: 0, difuso: 0, s: max(0, s) };
  const masa = 1 / s, limpio = 1361 * .7 ** (masa ** .678); // cielo despejado (Meinel)
  return { directo: limpio * (1 - c.nubes), difuso: (60 + 90 * s) * (1 + c.nubes * 1.6), s };
}

// ---------- el patio ----------
// x va de 0 a 1 por el suelo. Bajo la parra (x < PARRA) hay sombra; la puerta del zaguán está a la izquierda.
export const PARRA = .44, BRISA = .35, CORRIENTE = 2.2;
export function sitio(c, h, x, puerta) {
  const L = luz(c, h), alto = sol(c, h), sombra = x < PARRA || alto < .3; // las paredes tapan el sol bajo
  const v = BRISA + (puerta ? CORRIENTE * exp(-x * 2.3) : 0); // la corriente entra por el zaguán y se abre por el patio
  // suelo: grados que el suelo está por encima del aire (al sol, quema); cielo: cuánto cielo ve el botijo, que es más frío que el aire
  return { sol: sombra ? 0 : L.directo, difuso: L.difuso * (x < PARRA ? .35 : 1), suelo: sombra ? 1 : 1 + .015 * L.directo * L.s, cielo: x < PARRA ? .06 : .3, nubes: c.nubes, v, s: L.s };
}

// ---------- el botijo ----------
// Una esfera de barro con agua dentro. El agua cruza la pared por los poros y se seca por fuera.
export const R = .095, AREA = 4 * PI * R * R, LLENO = 3.2, CABE = 4 / 3 * PI * R ** 3 * 1000; // m, m², litros
const PARED = .008, K_BARRO = 1, H_DENTRO = 250, BARRO = AREA * PARED * 1800, C_BARRO = 850, SUBE = .02; // el agua sube 2 cm por encima de su nivel
// La convección de una esfera lisa se queda corta: el botijo tiene asa, pitorro y el barro rugoso y sudado. Con 2,5 veces más, el modelo repite el experimento de Pinto y Zubizarreta (pruebas/fisica.mjs)
const RUGOSO = 2.5;
const U = 1 / (PARED / K_BARRO + 1 / H_DENTRO); // del agua a la cara de fuera, W/m²K
const SIGMA = 5.67e-8, EPS = .93, AIRE_RHO = 1.16, AIRE_CP = 1006, LEWIS = .86 ** (2 / 3), NU = 1.6e-5, K_AIRE = .0265, PR = .71;
// Cada clase de botijo: lo que frenan los poros al vapor (s/m) y lo que absorbe del sol
export const CLASES = {
  barro: { nombre: 'barro', poros: 5, absorbe: .68, sube: SUBE },
  vidriado: { nombre: 'vidriado', poros: Infinity, absorbe: .62, sube: 0 },
  pintado: { nombre: 'pintado', poros: 4000, absorbe: .45, sube: 0 },
};
// Convección de una esfera: forzada (Whitaker) y natural (Churchill), la mayor manda
export function conveccion(v, dT) {
  const D = 2 * R, Re = v * D / NU, f = 2 + (.4 * Re ** .5 + .06 * Re ** (2 / 3)) * PR ** .4;
  const Ra = 9.8 / 300 * max(.5, abs(dT)) * D ** 3 / (NU * NU / PR), n = 2 + .589 * Ra ** .25 / (1 + (.469 / PR) ** (9 / 16)) ** (4 / 9);
  return (f ** 3 + n ** 3) ** (1 / 3) * K_AIRE / D;
}
// Altura del agua (m) para un volumen (litros), y la superficie de una zona de esfera de altura z
export function nivel(l) { const V = min(CABE, l) / 1000; let a = 0, b = 2 * R; for (let i = 0; i < 40; i++) { const z = (a + b) / 2; if (PI * z * z * (3 * R - z) / 3 < V) a = z; else b = z; } return (a + b) / 2; }
const zona = z => 2 * PI * R * lim(z, 0, 2 * R);
const latente = T => 2.501e6 - 2370 * T;

export class Botijo {
  constructor(clase = 'barro', x = .3) { this.clase = clase; this.k = CLASES[clase]; this.x = x; this.litros = 0; this.T = 26; this.Ts = 26; this.Td = 26; this.seca = 0; this.gramos = 0; this.calorFuera = 0; this.calorDentro = 0; this.flujo = 0; this.entra = 0; this.sale = 0; this.deSol = 0; }
  get z() { return nivel(this.litros); }
  get mojado() { return this.litros > 0 ? zona(this.z + this.k.sube) / AREA : 0; } // parte de fuera que está mojada, de 0 a 1
  get lleno() { return this.litros / LLENO; }
  // Echar agua a T grados: se mezcla con la que había
  echa(l, T) { l = min(l, LLENO - this.litros); if (l <= 0) return 0; this.T = (this.T * this.litros + T * l) / (this.litros + l); this.litros += l; return l; }
  bebe(l) { const q = min(l, this.litros); this.litros -= q; return q; }
  // Un paso de dt segundos con el tiempo que hace: a (aire), e (vapor del aire, Pa) y s (el sitio, de `sitio`)
  paso(dt, a, e, s) {
    this.entra = this.sale = this.deSol = 0; if (this.litros <= 1e-4) { this.litros = 0; this.T += (a - this.T) * min(1, dt / 900); this.Ts = this.Td = this.T; this.flujo = 0; return; }
    const k = this.k, f = this.mojado, Am = AREA * f, As = AREA - Am;
    const hc = conveccion(s.v, this.Ts - a) * RUGOSO, hm = hc / (AIRE_RHO * AIRE_CP * LEWIS), hr = 4 * EPS * SIGMA * (a + 273.15) ** 3;
    // lo que ve el botijo: medio cielo (más frío) y medio suelo (que al sol quema)
    const Tr = a - s.cielo * frioCielo(e, a, s.nubes) + .5 * s.suelo;
    // el sol que absorbe: directo sobre su sombra (πR²), difuso del cielo y rebotado del suelo, repartido por igual
    const sol = k.absorbe * (s.sol * PI * R * R + (s.difuso + .3 * (s.sol * s.s + s.difuso)) * AREA / 2) / AREA; // W/m² de media
    const solArriba = sol * (1 + .6 * s.s); // arriba le da más que abajo
    // la parte seca de arriba: se calienta y le pasa calor al agua por dentro y por el barro
    let G = 0; if (As > 1e-6) { const ho = hc + hr, m = sqrt(ho / (K_BARRO * PARED)), anillo = 2 * PI * sqrt(max(0, R * R - (this.z - R) ** 2)); G = 5 * As + K_BARRO * PARED * anillo * m; this.Td = (ho * a + hr * (Tr - a) + solArriba + G / As * this.T) / (ho + G / As); }
    else this.Td = this.T;
    // la cara mojada: se busca la temperatura en la que cuadra todo (lo que llega de dentro y de fuera = lo que se lleva el vapor)
    const res = 1 / hm + k.poros, va = rhoV(e, a); let T = this.Ts, ev = 0;
    for (let i = 0; i < 30; i++) {
      const vs = rhoV(satura(T), T), m = (vs - va) / res, L = latente(T);
      const F = U * (this.T - T) + hc * (a - T) + hr * (Tr - T) + sol - L * m, dvs = vs * (17.625 * 243.04 / (T + 243.04) ** 2 - 1 / (T + 273.15));
      const d = F / (U + hc + hr + L * dvs / res); T += d; ev = m; if (abs(d) < 1e-5) break;
    }
    if (!isFinite(T)) T = this.T; this.Ts = T; ev = max(0, ev); // si el aire está más húmedo que el barro, no se moja más (y no cuenta)
    const deFuera = Am * U * (T - this.T), deArriba = G * (this.Td - this.T), C = this.litros * 4186 + BARRO * C_BARRO * max(.2, f);
    this.T += (deFuera + deArriba) * dt / C;
    const kg = ev * Am * dt; this.litros = max(0, this.litros - kg); this.gramos += kg * 1000; this.flujo = ev * Am * 1000; // g/s
    // para dibujar: el calor que se lleva el vapor y el que entra desde fuera (aire, paredes, cielo y sol), en vatios
    this.sale = latente(T) * ev * Am; this.entra = max(0, Am * (hc * (a - T) + hr * (Tr - T) + sol) + G * max(0, this.Td - this.T));
    this.deSol = sol * AREA; this.calorFuera += this.sale * dt; this.calorDentro += this.entra * dt;
  }
}
// Cuánto más frío está el cielo que el aire: despejado y seco, mucho; con nubes y humedad, poco
// (emisividad del cielo despejado de Idso, 1981; las nubes la acercan a 1)
function frioCielo(e, a, nubes) { const T = a + 273.15, d = .7 + 5.95e-7 * e * exp(1500 / T), c = min(1, d + (1 - d) * nubes * .8); return T * (1 - c ** .25); }

// ---------- todo junto ----------
export class Patio {
  constructor(ciudad = 'sevilla', hora = 9) { this.ciudad = ciudad; this.h = hora; this.dia = 0; this.puerta = false; this.botijos = []; }
  get c() { return CIUDADES[this.ciudad]; }
  get aire() { return aire(this.c, this.h); }
  get vapor() { return this.c.vapor; }
  get humedad() { return humedad(this.c, this.h); }
  get bulbo() { return bulbo(this.aire, this.vapor); }
  get alto() { return sol(this.c, this.h); }
  sitio(x) { return sitio(this.c, this.h, x, this.puerta); }
  // Avanza s segundos de reloj, en pasos de 10 segundos como mucho. Un botijo en la hornacina está a la sombra y no le llega la corriente.
  pasa(s) { while (s > 1e-6) { const d = min(10, s); s -= d; const a = this.aire, e = this.vapor; for (const b of this.botijos) b.paso(d, a, e, b.hornacina ? sitio(this.c, this.h, .2, false) : this.sitio(b.x)); this.h += d / 3600; if (this.h >= 24) { this.h -= 24; this.dia++; } } }
}
