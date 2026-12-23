// Una sola cámara ve muy bien la silueta y muy mal la profundidad: un cuenco y una mano plana vistos de frente son casi la misma imagen,
// y diez grados de error en la inclinación bastan para que se derrame todo. Aquí se corrige solo lo que la cámara no puede saber:
// cada punto se mueve a lo largo de su propio rayo de visión, así que el volumen sigue encajando con la imagen al milímetro.
//  1. El error de inclinación apenas cambia de un momento a otro; el gesto de volcar, sí. Al presentar la palma se da por nivelada, se aprende
//     ese error (hasta 52°) y a partir de ahí cada giro cuenta entero: si vuelcas la mano, se derrama.
//  2. Con los dedos juntos, los dedos y los bordes suben hacia quien mira: eso es ahuecar la mano. Si los separas, no hay ayuda.
import { mas, por, dot, cruz, unit, largo, clamp, suave, mix } from './util.js';
import { normalPalma, juntos } from './mano.js';
const SUBE = [.2, 1.0, 1.9, 2.6, 3.2, .8, 2.6, 4.4, 5.9, .2, 2.4, 4.3, 5.9, .3, 2.3, 4.2, 5.7, 1.1, 2.6, 4.1, 5.4];      // cm sobre el plano de la palma, con la mano en cuenco
const GR = 180 / Math.PI, gira = (v, e, a) => mas(mas(por(v, Math.cos(a)), cruz(e, v), Math.sin(a)), e, dot(e, v) * (1 - Math.cos(a)));

export function ahueca(J, chir, up, est = {}, ay = {}, dt = .033) {
  const m = normalPalma(J, chir), n = por(m.n, chir), c = por([0, 5, 9, 13, 17].reduce((s, i) => mas(s, J[i]), [0, 0, 0]), .2), vis = por(unit(c), -1), esc = m.largoP / 9;
  const jt = juntos(J, m).j, frente = suave(.30, .55, dot(n, vis));      // solo si la cámara ve la palma
  // 1. nivelar: hacia un poco más bajo por los dedos que por la muñeca, que es como se sostiene el agua
  const meta = unit(mas(up, m.y, .10)), an = Math.acos(clamp(dot(n, meta), -1, 1)) * GR, cabe = an < 58 && frente > .3; ay.t = (ay.t || 0) + (cabe ? dt : 0); ay.ses ||= [0, 0, 0];
  if (cabe) { const e = cruz(n, meta), l = largo(e) || 1, quiero = por(e, Math.min(an, 52) / GR / l), a = 1 - Math.exp(-dt / (ay.t < .7 ? .12 : 5)); ay.ses = mas(por(ay.ses, 1 - a), quiero, a); }
  const l = largo(ay.ses), q = frente * (1 - suave(65, 95, an)); let n2 = l > 1e-3 ? gira(n, por(ay.ses, 1 / l), l * q) : n; if (dot(n2, vis) < .3) n2 = n;
  // 2. ahuecar
  const k = jt * frente * suave(.35, .7, dot(n2, up)), kc = dot(n, c), kc2 = dot(n2, c);
  Object.assign(est, { inclina: Math.acos(clamp(dot(n2, meta), -1, 1)) * GR, nivela: l * q * GR, junta: jt, ahueca: k });
  return J.map((P, i) => {
    let w = dot(n, P) - kc; const quiero = SUBE[i] * esc; if (w < quiero) w = mix(w, quiero, k);
    const d = dot(n2, P); if (Math.abs(d) < 1e-3) return P; const t = clamp((w + kc2) / d, .72, 1.35); return por(P, t);
  });
}
