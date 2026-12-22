// Los seis líquidos. Las propiedades físicas son las reales, en unidades CGS:
//   roce: freno del cristal (1/s), que en 2D no aparece solo · liso: suavizado extra al dibujar
//   rho  densidad (g/cm³) · nu  viscosidad cinemática (cm²/s) · sigma  tensión superficial / densidad (cm³/s²)
// Donde se exagera algo para que se vea a esta escala, está dicho en el comentario.
// El aspecto (luz, color, fondo) va en `luz`: colores lineales 0…1.
const hex = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

export const LIQUIDOS = [
  { id: 'agua', nombre: 'Agua', letras: ['Agua', 'con hielo'], tipo: 0,
    fases: [{ rho: 1, nu: .01 }], sigma: 72.8, moja: .75, pegado: 0, flip: .965, roce: .45, calma: .6, airea: 5, vidaAire: .7, itPres: 8,
    hielo: 4, frio: 1, pelicula: 1.2, chorro: { ancho: .12, vel: 42 }, lleno: .84,
    luz: { absorbe: [.66, .15, .08], fondo: hex('#f3fafa'), borde: hex('#2f7c97'), suelo: hex('#a9ced8'), tinta: hex('#1f6f8a'), texto: '#0f4a5e', brillo: 1 } },
  { id: 'cerveza', nombre: 'Cerveza', letras: ['Cerveza'], tipo: 1,
    // la fase 1 es espuma: cerveza con cuatro veces su volumen en gas
    fases: [{ rho: 1.01, nu: .018 }, { rho: .25, nu: 9 }], sigma: 43, moja: .75, pegado: .15, flip: .95, roce: .4, airea: 7, vidaAire: 1.1, itPres: 8, itVisc: 7,
    espuma: { inicial: .09, vida: 75, gas: 1 }, burbujas: 90, frio: 1, pelicula: 2.2, chorro: { ancho: .12, vel: 40 }, lleno: .86,
    luz: { absorbe: [.10, 1.05, 4.6], fondo: hex('#ffc96b'), borde: hex('#3a1405'), suelo: hex('#6e2f0c'), tinta: hex('#ffeccb'), texto: '#fff3dc', brillo: 1.1 } },
  { id: 'miel', nombre: 'Miel', letras: ['Miel'], tipo: 2,
    // miel fría, a unos 10 °C: 60 Pa·s
    fases: [{ rho: 1.42, nu: 420 }], sigma: 45, moja: .85, pegado: 1, flip: .2, itPres: 7, itVisc: 16, pasos: 1,
    burbujas: 10, burbujaLenta: 1, pelicula: 14, chorro: { ancho: .062, vel: 26 }, lleno: .8,
    luz: { absorbe: [.20, 1.30, 5.6], fondo: hex('#fff6e2'), borde: hex('#d98a35'), suelo: hex('#edb768'), tinta: hex('#a3560c'), texto: '#7a3503', brillo: 1.3 } },
  { id: 'mercurio', nombre: 'Mercurio', letras: ['Mercurio'], tipo: 3,
    // tensión real: 485 dyn/cm. Se multiplica por 5 para que las bolas midan milímetros grandes y se vean
    fases: [{ rho: 13.53, nu: .00115 }], sigma: 35.8 * 5, topeSigma: .6, moja: .15, suaviza: 4, pegado: 0, flip: .97, roce: .7, liso: 2.4, itPres: 8,
    pelicula: 0, chorro: { ancho: .09, vel: 40 }, lleno: .62,
    luz: { absorbe: [0, 0, 0], fondo: hex('#b9c0c9'), borde: hex('#15171c'), suelo: hex('#2b2f37'), tinta: hex('#cfd6de'), texto: '#eef2f7', brillo: 1.2 } },
  { id: 'lava', nombre: 'Lava', letras: ['Lava'], tipo: 4,
    // basalto a 1150 °C (100 Pa·s). Al enfriarse la viscosidad crece e^2.6 ≈ 13 veces
    fases: [{ rho: 2.7, nu: 230 }], sigma: 130, moja: .5, pegado: .8, flip: .2, itPres: 7, itVisc: 16, pasos: 1, temperatura: { k: 2.6 },
    pelicula: 0, chorro: { ancho: .1, vel: 26 }, lleno: .74,
    luz: { absorbe: [0, 0, 0], fondo: hex('#5a1c0c'), borde: hex('#0b0504'), suelo: hex('#1c0a06'), tinta: hex('#ff6a1a'), texto: '#ffe6d4', brillo: .7 } },
  { id: 'aceite', nombre: 'Aceite y agua', letras: ['Aceite', 'y agua'], tipo: 5,
    fases: [{ rho: 1, nu: .01 }, { rho: .92, nu: .9 }], sigma: 55, sigmaFases: 23, moja: .75, pegado: .1, flip: .95, roce: .5, itPres: 8, itVisc: 5, deslizo: 3.5, airea: 7, vidaAire: 6,
    partes: [.56, .44], burbujas: 0, pelicula: 5, chorro: { ancho: .12, vel: 36 }, lleno: .82,
    luz: { absorbe: [.55, .2, .12], absorbe2: [.16, .62, 3.1], fondo: hex('#eef0fb'), borde: hex('#8391cf'), suelo: hex('#c3caec'), tinta: hex('#4a58a8'), texto: '#3a478f', brillo: 1.05 } },
];
