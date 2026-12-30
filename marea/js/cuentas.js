// Los números de la marea y la forma de la isla. Sin nada de dibujo: lo usan el agua, la isla, las barcas y las pruebas.
// Ángulos en el plano del ecuador, vistos desde el polo norte y a contrarreloj. El Sol está siempre a la izquierda.
export const R = 20;                 // radio del planeta de juguete; una casa mide 0,7
export const PI = Math.PI, TAU = PI * 2;
export const SOL_A = PI;             // hacia dónde está el Sol
export const SOL_F = .46;            // lo que tira el Sol comparado con la Luna: masa entre distancia al cubo
export const AMP = .7;               // lo que sube el agua con la Luna encima, en unidades de juguete
export const MES = 29.53;            // días de una luna nueva a otra
export const LON = -130 * PI / 180;  // dónde está el puerto en el mapa: en medio del Pacífico, que hay sitio

// Marea de equilibrio: +1 con el astro encima o debajo, -1/2 con el astro en el horizonte. c es el coseno del ángulo.
export const bulto = c => (3 * c * c - 1) / 2;
// Altura del agua en el puerto. th: ángulo del puerto; lu: ángulo de la Luna; fl y fs: cuánto hay de Luna y de Sol (0 a 1)
export const nivel = (th, lu, fl = 1, fs = 1) => AMP * (fl * bulto(Math.cos(th - lu)) + fs * SOL_F * bulto(Math.cos(th - SOL_A)));
// Hora solar: a las 12 el puerto mira al Sol
export const hora = th => 12 + (th - SOL_A) / TAU * 24;
// Cuánto se alinean la Luna y el Sol: 1 en fila, 0 en ángulo recto
export const fila = lu => Math.cos(lu - SOL_A) ** 2;
// Horas entre dos pleamares, con la Luna andando
export const ENTRE = 12 / (1 - 1 / MES);

// Altura del suelo de la isla. x va a lo largo de la costa y z hacia quien mira. La misma cuenta está en GLSL justo debajo.
export const FONDO = -1.55;
export function suelo(x, z) {
  const t = x + .9 + .14 * Math.sin(z * 1.7 + .6), s = (Math.sqrt(t * t + .05) + t) / 2, m = Math.max(0, x - 2.7);
  let h = 1.25 - .45 * s - .13 * m * m;
  const e = Math.max(0, Math.abs(z + .1) - 2.15 + .22 * Math.sin(x * 1.3 + 1)), l = Math.max(0, -(x + 3.55 + .25 * Math.sin(z * 2.1)));
  h -= .36 * e * e + .34 * e + 2.2 * l * l + .5 * l;
  return Math.max(FONDO, h);
}
export const SUELO_GLSL = `
float suelo(vec2 p){
  float t=p.x+.9+.14*sin(p.y*1.7+.6),s=(sqrt(t*t+.05)+t)*.5,m=max(0.,p.x-2.7);
  float h=1.25-.45*s-.13*m*m;
  float e=max(0.,abs(p.y+.1)-2.15+.22*sin(p.x*1.3+1.)),l=max(0.,-(p.x+3.55+.25*sin(p.y*2.1)));
  h-=.36*e*e+.34*e+2.2*l*l+.5*l;
  return max(${FONDO},h);
}`;
// Por dónde va la orilla con el agua a esa altura
export function orilla(n, z) { let a = -1.2, b = 5.5; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; suelo(m, z) > n ? a = m : b = m; } return (a + b) / 2; }
