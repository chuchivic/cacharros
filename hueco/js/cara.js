// De 478 puntos en la imagen a la posición de los ojos en centímetros respecto a la cámara.
export const IRIS_CM = 1.17;   // el iris humano mide 11,7 mm ± 0,5 en casi todos los adultos
// Puntos que casi no se mueven al hablar o gesticular: su tamaño conjunto da una escala con poco ruido.
const RIGIDOS = [33, 133, 362, 263, 168, 6, 197, 195, 10, 127, 356, 234, 454, 9, 8];
const hyp = Math.hypot;

export function medirCara(p, W, H) {
  const X = i => p[i*3] * W, Y = i => p[i*3+1] * H, Z = i => p[i*3+2] * W;
  const d3 = (a, b) => hyp(X(a)-X(b), Y(a)-Y(b), Z(a)-Z(b));
  // centro de cada ojo: las comisuras tiemblan menos que la pupila y no dependen de adónde miras
  const ojo = (a, b) => ({ x: (X(a)+X(b))/2, y: (Y(a)+Y(b))/2 });
  const der = ojo(33, 133), izq = ojo(263, 362);
  // iris: cada ojo da un diámetro horizontal; vale el mayor, porque el otro lo encoge el giro de la cabeza
  const di = i => hyp(X(i+1)-X(i+3), Y(i+1)-Y(i+3));
  const iris = Math.max(di(468), di(473));
  let cx = 0, cy = 0, cz = 0; for (const i of RIGIDOS) { cx += X(i); cy += Y(i); cz += Z(i); }
  const n = RIGIDOS.length; cx /= n; cy /= n; cz /= n;
  let s = 0; for (const i of RIGIDOS) s += (X(i)-cx)**2 + (Y(i)-cy)**2 + (Z(i)-cz)**2;
  const talla = Math.sqrt(s / n);
  // ejes de la cabeza en la imagen (x a la derecha de la imagen, y hacia abajo, z hacia el fondo)
  let r = [X(263)-X(33), Y(263)-Y(33), Z(263)-Z(33)], rl = hyp(...r); r = r.map(v => v / rl);
  let a = [X(10)-X(152), Y(10)-Y(152), Z(10)-Z(152)];
  const k = a[0]*r[0]+a[1]*r[1]+a[2]*r[2]; a = a.map((v, i) => v - k*r[i]); const al = hyp(...a); a = a.map(v => v / al);
  // apertura de cada ojo, para saber si se ha cerrado uno
  const apertura = (s1, i1, s2, i2, c1, c2) => (d3(s1, i1) + d3(s2, i2)) / 2 / d3(c1, c2);
  return { der, izq, iris, talla, giro: Math.abs(r[2]), ejeX: r, ejeY: a,
           abreDer: apertura(159, 145, 158, 153, 33, 133), abreIzq: apertura(386, 374, 385, 380, 263, 362) };
}

// Convierte medidas en centímetros. Aprende poco a poco la proporción iris/cara de cada persona:
// el iris da la escala absoluta (con ruido) y la cara entera la da estable.
export class EscalaCara {
  constructor() { this.k = 0; this.n = 0; }
  distancia(m, focal) {
    const k = m.iris / m.talla;
    if (m.giro < .45 && k > .05 && k < .6) {
      if (!this.n) this.k = k;
      this.n = Math.min(this.n + 1, 400);
      const e = Math.max(-.15, Math.min(.15, k / this.k - 1));   // un valor raro no arrastra la media
      this.k *= 1 + e / Math.min(this.n, 400);
    }
    return focal * IRIS_CM / (m.talla * (this.k || k));
  }
}
