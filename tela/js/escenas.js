// Cada escena monta su tela, la sujeta y dice dónde están la cámara y el sol.
import { Tela } from './fisica.js';
const uni = v => { const l = Math.hypot(...v); return v.map(a => a / l); };
const malla = (ancho, alto, puntos) => { const c = Math.sqrt(ancho * alto / puntos), cols = Math.max(12, Math.round(ancho / c) + 1), rows = Math.max(12, Math.round(alto / c) + 1); return { cols, rows, ancho, alto }; };
const azar = k => (Math.random() - .5) * k;

// ar: ancho/alto de la zona libre de pantalla
export const ESCENAS = {
  tendedero: {
    nombre: 'Tendedero', num: 1, tejido: 'algodon', viento: .24, dir: [.25, 0, 1], sol: uni([-.55, .72, .62]), fuera: true,
    pista: 'Tira de la sábana, toca una pinza o pasa el dedo por el aire para soplar.', otra: 'Tender otra', llega: 'cae', quita: [8, 60, 0],
    monta(ar, puntos) {
      const alto = 1.42, ancho = Math.min(2.3, Math.max(1.02, ar * 1.55)), y = 1.86, X = ancho / 2 + .55, M = malla(ancho, alto, puntos), nc = 46;
      const comba = x => y - .07 * (1 - (x / X) ** 2);
      const t = new Tela({ ...M, extra: nc, coloca: (u, v) => { const x = (u - ancho / 2) * .975; return [x, comba(x) - v, .012 * Math.sin(u * 9) * v + azar(.001)]; } });
      const c = []; for (let i = 0; i < nc; i++) { const x = -X + 2 * X * i / (nc - 1); c.push(t.suelto(x, comba(x) + .004, 0, i == 0 || i == nc - 1 ? 0 : .12)); }
      for (let i = 0; i < nc - 1; i++) t.extra.push([c[i], c[i + 1], Math.hypot(t.x[c[i] * 3] - t.x[c[i + 1] * 3], t.x[c[i] * 3 + 1] - t.x[c[i + 1] * 3 + 1]) * .999, 1]);
      const pinzas = [], np = Math.max(4, Math.round(ancho / .34) + 1);
      for (let p = 0; p < np; p++) {
        const i = Math.round(p * (t.cols - 1) / (np - 1)), x = t.x[i * 3]; let b = 0; for (let k = 1; k < nc; k++) if (Math.abs(t.x[c[k] * 3] - x) < Math.abs(t.x[c[b] * 3] - x)) b = k;
        const u = [c[b], i, 0, 1, true]; t.extra.push(u); pinzas.push({ u, k: i, c: c[b], salta: 0 });
      }
      t.sucio = true;
      return { t, cuerda: c, tensa: c.map(k => ({ k, p: [...t.x.slice(k * 3, k * 3 + 3)] })), pinzas, caja: { x: 0, y: y - alto / 2 - .02, w: ancho + .16, h: alto + .3 }, plano: { n: [0, 1, 0], d: 0 }, muro: -.72, cam: { yaw: .13, pitch: .02 } };
    }
  },
  cortina: {
    nombre: 'Cortina', num: 2, tejido: 'lino', viento: .1, dir: [.1, 0, 1], sol: uni([.32, .6, -.8]), fuera: false,
    pista: 'Coge el borde y ábrela: las anillas corren y entra el sol.', otra: 'Colgar otra', llega: 'cae', quita: [0, 60, 0],
    monta(ar, puntos) {
      const alto = 1.98, vano = Math.min(2.0, Math.max(1.12, ar * 1.75)), fr = 1.7, ancho = vano * fr, y = 2.12, M = malla(ancho, alto, puntos * 1.12), A = M.cols - 1;
      const cada = Math.max(3, Math.round(.15 / (ancho / A))), mitad = Math.max(cada, Math.round(A / 2 / cada) * cada + (cada >> 1)), la = vano * cada / A;
      // amplitud del pliegue para que la tela sobrante quepa en ondas
      let am = 0; for (let k = 0; k < 40; k++) { am += .003; let L = 0; for (let s = 0; s < 40; s++) L += Math.hypot(1 / 40, am / la * (Math.sin((s + 1) / 40 * 6.283) - Math.sin(s / 40 * 6.283))); if (L > fr) break; }
      const paso = ancho / A;
      const t = new Tela({ ...M, abierta: mitad, coloca: (u, v) => { const f = u / paso / cada, b = .75 + .25 * Math.sin(u * 5.1 + 1), a = am * b * Math.min(1, .5 + v * 2); return [-vano / 2 + u / fr, y - v, a * Math.sin(f * 6.283 + .5 * Math.sin(u * 3) * Math.min(1, v)) + azar(.001)]; } });
      const an = []; const pon = k => { if (!t.guia[k]) { t.guia[k] = 1; an.push(k); } };
      for (let q = 0; q < t.cols - 1; q++) { const a = t.esq[q * 4], b = t.esq[q * 4 + 1]; if (q % cada == 0) pon(a); if (q == t.cols - 2 || q + 1 == mitad) pon(b); if (q == mitad) pon(a); }
      an.sort((a, b) => t.uv[a * 2] - t.uv[b * 2] || a - b); // el borde izquierdo es el punto original
      t.ordenAnillas = an; t.sucio = true;
      return { t, anillas: an, vano, caja: { x: 0, y: y - alto / 2 + .02, w: vano + .2, h: alto + .24 }, barra: { y, z: 0, x0: -vano / 2 - .06, x1: vano / 2 + .06, junta: .016 }, plano: { n: [0, 1, 0], d: 0 }, muro: -.17, cam: { yaw: -.1, pitch: .06 } };
    }
  },
  bandera: {
    nombre: 'Bandera', num: 3, tejido: 'seda', viento: .85, dir: [1, -.02, .16], sol: uni([.45, .62, .5]), fuera: true, bandera: true,
    pista: 'Pasa el dedo por el aire: tú pones el viento.', otra: 'Izar otra', llega: 'lado', quita: [60, 6, 0],
    monta(ar, puntos) {
      const ancho = Math.min(1.95, Math.max(1.05, ar * 1.55)), alto = ancho * .66, y = 2.5, x0 = -ancho * .47;
      const t = new Tela({ ...malla(ancho, alto, puntos * .85), coloca: (u, v) => [x0 + u * .96, y - v - u * .12, .05 * Math.sin(u * 7) * u + azar(.001)] });
      const n = Math.max(4, Math.round(alto / .07)); for (let k = 0; k <= n; k++) t.w[Math.round(k * (t.rows - 1) / n) * t.cols] = 0; t.sucio = true;
      return { t, mastil: { x: x0 - .014, y: y + .14 }, caja: { x: 0, y: y - alto / 2 - .1, w: ancho * 1.06, h: alto * 1.7 }, plano: null, cam: { yaw: .12, pitch: -.14 } };
    }
  },
  mesa: {
    nombre: 'Mesa', num: 4, tejido: 'terciopelo', viento: 0, dir: [1, 0, 0], sol: uni([-.8, .5, .46]), fuera: false,
    pista: 'Arrástrala con uno o varios dedos y arrúgala. En terciopelo, acaricia a pelo y a contrapelo.', otra: 'Echar otra', llega: 'encima', quita: [60, 10, 6],
    monta(ar, puntos) {
      const alto = ar > 1 ? 1.1 : 1.1, ancho = Math.max(.62, Math.min(2.1, alto * ar)) * .93;
      const t = new Tela({ ...malla(ancho, alto * .95, puntos), coloca: (u, v) => { // recién echada sobre la mesa: con aire dentro y algo torcida
        const a = u - ancho / 2, b = alto * .475 - v, z = .03 + .022 * Math.sin(a * 13 + b * 9) + .014 * Math.sin(b * 21 - a * 6 + 2) + azar(.004); return [a * .93 + .012 * Math.sin(b * 8), b * .93 + a * .05, z]; } });
      for (let k = 0; k < t.n; k++) { const u = t.uv[k * 2], v = t.uv[k * 2 + 1], f = Math.sin(u * 9 + 3 * Math.sin(v * 5)) + Math.sin(v * 11 - u * 4); t.pelo[k * 2] = .45 * Math.sin(f * 1.7 + v * 4); t.pelo[k * 2 + 1] = .4 * Math.cos(f * 1.3 + u * 6); }
      return { t, mesa: true, asienta: 45, caja: { x: 0, y: 0, w: ancho * 1.05, h: alto }, plano: { n: [0, 0, 1], d: 0, mu: .8 }, cam: { yaw: 0, pitch: 0 } };
    }
  },
  fantasma: {
    nombre: 'Fantasma', num: 5, tejido: 'algodon', tinte: 3, viento: 0, dir: [.3, 0, 1], sol: uni([-.6, .75, .55]), fuera: false,
    pista: 'Cógelo por la cabeza y hazlo bailar. Con las tijeras, recórtale los ojos.', otra: 'Echar otra encima', llega: 'encima', quita: [0, 60, 0],
    monta(ar, puntos) {
      const L = 1.62, r = .235, yb = 1.02, g = .62, cg = Math.cos(g), sg = Math.sin(g);
      const t = new Tela({ ...malla(L, L, puntos), coloca: (u, v) => { const a = u - L / 2, b = v - L / 2; return [a * cg - b * sg, yb + r + .16 + .02 * Math.sin(a * 6) + azar(.002), a * sg + b * cg]; } });
      return { t, bola: { c: [0, yb, 0], y: yb, r, poste: .05 }, caja: { x: 0, y: .72, w: 1.06, h: 1.36 }, plano: { n: [0, 1, 0], d: 0 }, cam: { yaw: 0, pitch: .1 } };
    }
  }
};

// La tela nueva no aparece puesta: llega doblada en acordeón y se despliega sola, o cae desde arriba.
// Los dobleces conservan el largo de los hilos, así que no arranca estirada ni da un latigazo.
export function llega(E, S) {
  const t = E.t, f = .11, grueso = .014;
  for (let k = 0, p = 0; k < t.n; k++, p += 3) {
    if (t.nodo[k] < 0) continue;
    if (S.llega == 'encima') { if (E.mesa) { t.x[p + 2] += .3; t.v[p + 2] = -1.2; } else t.x[p + 1] += .42; continue; }
    const lado = S.llega == 'lado', s = t.uv[k * 2 + (lado ? 0 : 1)], q = s / f, r = q % 2, z = r < 1 ? r : 2 - r;
    if (lado) t.x[p] += grueso * q - s * .96; else t.x[p + 1] += s - grueso * q;
    t.x[p + 2] += z * f * .98;
  }
  t.ant.set(t.x);
}

// viento: rachas que viajan con el aire, con remolinos de varios tamaños
export function sopla(t, S, fuerza, T, racha) {
  const { x, aire, n } = t, V = fuerza * 7, d = S.dir, ra = .62 + .38 * Math.sin(T * .55 + Math.sin(T * .23) * 2) + .22 * Math.sin(T * 1.7), bz = Math.hypot(...racha.v);
  for (let p = 0; p < n * 3; p += 3) {
    const X = x[p], Y = x[p + 1], Z = x[p + 2], f = T * (1.2 + V * .55);
    const a = Math.sin(X * 3.1 * d[0] + X * 1.7 + Y * 2.3 - f * 1.3), b = Math.sin(Y * 5.3 - X * 4.1 + Z * 3 - f * 2.1 + 1.3), c = Math.sin(X * 8.7 + Y * 3.7 - f * 3.7 + b);
    const m = V * Math.max(0, ra + .34 * a + .2 * b);
    aire[p] = d[0] * m + V * .16 * b; aire[p + 1] = d[1] * m + V * (.16 * a + .08 * c); aire[p + 2] = d[2] * m + V * (.3 * a * Math.abs(d[0]) + .2 * c + .16 * b);
    if (bz > .05) { const dx = X - racha.c[0], dy = Y - racha.c[1], q = Math.exp(-(dx * dx + dy * dy) / (racha.r * racha.r)) * (1 + .3 * c); aire[p] += racha.v[0] * q; aire[p + 1] += racha.v[1] * q; aire[p + 2] += racha.v[2] * q; }
  }
}
