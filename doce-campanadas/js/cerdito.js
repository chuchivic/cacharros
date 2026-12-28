// El cerdito de peluche, grande como un monumento, sentado en su plaza al otro lado de la terraza de la familia. Una sola malla y una sola
// llamada. Ojos, hocico, forro y costuras van pintados en el sombreador, sobre la propia tela: no hay nada pegado encima que pueda parpadear.
// Medidas en cabezas (1 = el radio de la cabeza), sentado en y = 0 y mirando a +Z, que es de donde se viene.
import * as THREE from 'three';
import { solido } from './obra.js';
import { suave, acota } from './ritmo.js';
import { CERDITO } from './plano.js';

const { sin, cos, PI, abs, sign, hypot, exp } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), mezcla = (a, b, t) => a + (b - a) * t;
const ROSA = 0xf8bfab, OREJA = 0xf2ab98, AZUL = 0x8fbbe4, BLANCO = 0xf3f5fa;
const ALZA = 0.36; // cuánto levanta la cabeza tal como está cosido
const PARTE = { cuerpo: 0, cabeza: 1, hocico: 2, oreja: 3, sudadera: 4, manga: 5, capucha: 6, ala: 7, pata: 8 };
/** Por los puntos P (listas de números) según t, de 0 a 1, sin esquinas. */
const hilo = (P, t) => { const q = acota(t, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), f = q - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
const pone = (en, giro = [0, 0, 0], e = 1) => new THREE.Matrix4().compose(V(...en), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro, 'YXZ')), V(e, e, e));
const quita = (a, b) => V(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const bola = (f) => (u, v) => { const a = u * 2 * PI, b = v * PI; return f(sin(b) * sin(a), cos(b), sin(b) * cos(a)); };

class Costura {
  constructor() { this.p = []; this.n = []; this.c = []; this.l = []; this.a = []; this.i = []; this.tapan = []; }
  /** Superficie P(u, v) de nu x nv; la luz la coge como si fuera `lisa`. En aL va el sitio sin mover y un número libre (lo cuarto que dé P): con eso pinta el sombreador. */
  cose(P, nu, nv, { M = new THREE.Matrix4(), color = ROSA, parte = 0, grupo = parte, lisa = P } = {}) {
    const b = this.p.length / 3, k = new THREE.Color(color), N = new THREE.Matrix3().getNormalMatrix(M), e = 1e-3, vuelta = M.determinant() < 0; if (vuelta) N.multiplyScalar(-1);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, w = acota(v, 2 * e, 1 - 2 * e), [x, y, z, libre = 0] = P(u, v), p = V(x, y, z), du = quita(lisa(u + e, w), lisa(u - e, w)), dv = quita(lisa(u, w + e), lisa(u, w - e)), n = dv.cross(du).applyMatrix3(N).normalize();
      this.l.push(x, y, z, libre); p.applyMatrix4(M); if (p.y < 0.08) p.y = 0.08 * exp((p.y - 0.08) / 0.08); // se aplasta contra el suelo
      this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(k.r, k.g, k.b, grupo); this.a.push(parte);
      if (i < nu && j < nv) { const q = b + j * (nu + 1) + i, r = q + nu + 1; this.i.push(...(vuelta ? [q, q + 1, r, q + 1, r + 1, r] : [q, r, q + 1, q + 1, r, r + 1])); }
    }
    return this;
  }
  /** Bulto que hace sombra a lo que tiene cerca, menos a los de su grupo. */
  tapa(en, r, ...grupos) { this.tapan.push({ en: V(...en), r, grupos }); return this; }
  geometria() {
    const p = V(), n = V(), d = V();
    for (let i = 0; i < this.a.length; i++) { // la sombra de rincón se calcula una vez, al hacer la malla
      p.fromArray(this.p, i * 3); n.fromArray(this.n, i * 3); let s = 1 - 0.5 * exp(-p.y * 2.6) * (0.65 - 0.35 * n.y);
      for (const t of this.tapan) { if (t.grupos.includes(this.c[i * 4 + 3])) continue; d.copy(t.en).sub(p); const l = d.length(); s *= 1 - 0.8 * acota(n.dot(d) / l + 0.25, 0, 1) * Math.min(1, (t.r / l) ** 2.4); } this.c[i * 4 + 3] = s;
    }
    const g = new THREE.BufferGeometry(), f = (k, a, t) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, t)); f('position', this.p, 3); f('normal', this.n, 3); f('aCol', this.c, 4); f('aL', this.l, 4); f('aParte', this.a, 1); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

function patron() {
  const o = new Costura(), Q = PARTE;
  // ---- cuerpo, inclinado hacia delante, y sudadera, que es el mismo bulto algo más gordo y con el bajo vuelto ----
  const T = pone([0, 0.86, -0.30], [0.36, 0, 0]), tronco = (k) => (x, y, z) => [x * 0.70 * k * (1 - 0.10 * y), y * 0.98 * k, z * 0.70 * k];
  o.cose(bola(tronco(1)), 28, 16, { M: T, parte: Q.cuerpo });
  o.cose((u, v) => { const a = u * 2 * PI, h = 2.02 - 0.10 * cos(a), t = v < 0.86 ? v / 0.86 * h : h, k = v < 0.86 ? 1.075 + 0.012 * sin(a * 5 + v * 9) * suave(0.35, 0.8, v) : mezcla(1.075, 0.95, suave(0.86, 1, v)), [x, y, z] = tronco(k)(sin(t) * sin(a), cos(t), sin(t) * cos(a)); return [x, y - (v < 0.86 ? 0 : 0.03 * sin((v - 0.86) / 0.14 * PI)), z]; }, 40, 20, { M: T, color: AZUL, parte: Q.sudadera });
  // ---- patas de atrás: una alubia a cada lado, con el pie hacia delante ----
  for (const l of [-1, 1]) o.cose(bola((x, y, z) => [x * 0.38 * (1 - 0.10 * z), y * (0.49 - 0.13 * z) - 0.06 * z, z * 0.70]), 26, 16, { M: pone([l * 0.73, 0.43, -0.24], [0, l * 0.18, 0]), parte: Q.cuerpo, grupo: 20 + l });
  // ---- brazos: la manga, con sus arrugas y su puño, y la pata que asoma ----
  for (const l of [-1, 1]) {
    const A = V(l * 0.50, 1.24, 0.22), B = V(l * 0.57, 0.20, 0.66), D = B.clone().sub(A), L = D.length(), M = new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), D.normalize()), V(1, 1, 1));
    o.cose((u, v) => { const a = u * 2 * PI, t = v * PI, r = 0.268 + 0.030 * (1 - cos(t)) * 0.5, f = sin(t) ** 0.62; return [r * f * sin(a), -L * 0.66 + 0.46 * L * cos(t), r * f * cos(a)]; }, 22, 14, { M: M.clone().multiply(pone([0, -0.08, 0])), parte: Q.pata, grupo: 10 + l });
    const R = [[0.05, 0.26], [0.22, 0.16], [0.30, 0], [0.305, -0.25], [0.305, -0.52], [0.31, -0.68], [0.322, -0.74], [0.326, -0.79], [0.316, -0.825], [0.28, -0.825], [0.24, -0.78]];
    o.cose((u, v) => { const a = u * 2 * PI, [r, y] = hilo(R, v), e = r * (1 + 0.035 * sin(y * 21 + 1.6 * sin(a + l)) * suave(-0.68, -0.46, y) * suave(0.10, -0.12, y)); return [e * sin(a), y, e * cos(a)]; }, 24, 24, { M, color: AZUL, parte: Q.manga, grupo: 10 + l });
  }
  // ---- capucha caída: una rosca abierta, baja por delante y alta por detrás, con el forro blanco dentro ----
  const borde = (a) => { const f = (1 - cos(a)) / 2, g = f ** 0.75, pico = exp(-((Math.atan2(sin(a), cos(a)) / 0.35) ** 2)); return { r: [0.84 + 0.12 * sin(a) ** 2, 0.63 + 0.45 * f], y: 1.28 + 0.62 * g - 0.10 * pico, g }; };
  o.cose((u, v) => {
    const a = u * 2 * PI, { r: [rx, rz], y, g } = borde(a), P = [[0.62, -0.40 - 0.55 * g], [0.86, -0.36 - 0.48 * g], [1.05, -0.24 - 0.25 * g], [1.09, -0.10 - 0.05 * g], [1.045, 0], [0.98, 0.02], [0.93, -0.04], [0.84, -0.22 - 0.12 * g], [0.62, -0.36 - 0.30 * g]], [k, h] = hilo(P, 1 - v), e = k + 0.012 * sin(a * 7 + 2) * sin(v * PI) * g; return [rx * e * sin(a), y + h, rz * e * cos(a) - 0.10, 1 - v];
  }, 52, 20, { color: AZUL, parte: Q.capucha });
  // ---- alitas de pelo ----
  const ala = (k) => bola((x, y, z) => { const t = 0.5 - y * 0.5, onda = 1 + 0.10 * abs(sin(t * 8.5)) * (0.5 + 0.5 * x), pelo = 1 + k * (0.040 * sin(x * 23 + y * 31) * sin(z * 19 - y * 27) + 0.030 * sin(y * 53 + x * 37 + z * 29)); return [x * (0.23 + 0.13 * t) * onda * pelo, (y * 0.54 - 0.40) * (1 + k * 0.025 * sin(x * 31 + z * 23)), z * 0.20 * pelo]; });
  for (const l of [-1, 1]) o.cose(ala(1), 32, 24, { lisa: ala(0), M: new THREE.Matrix4().compose(V(l * 0.62, 1.40, -1.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, l * 0.30, l * 1.12, 'YXZ')), V(l, 1, 1)), color: BLANCO, parte: Q.ala });
  // ---- cabeza, que mira un poco hacia arriba ----
  const C = pone([0, 2.20, 0.10], [-ALZA, 0, 0]);
  o.cose(bola((x, y, z) => { const m = suave(0.2, -0.8, y) * 0.05; return [x * (1.02 + m), y * 0.98, z * 0.99]; }), 54, 34, { M: C, parte: Q.cabeza });
  const H = [[1.10, 0.62], [1.04, 0.80], [1.0, 0.96], [0.985, 1.12], [0.955, 1.23], [0.86, 1.325], [0.64, 1.38], [0.34, 1.402], [0, 1.408]], pot = (x, e) => sign(x) * abs(x) ** e;
  o.cose((u, v) => { const a = u * 2 * PI, [k, z] = hilo(H, v); return [pot(sin(a), 0.80) * 0.50 * k, 0.07 + pot(cos(a), 0.80) * 0.365 * k, z]; }, 40, 20, { M: C, parte: Q.hocico, grupo: Q.cabeza });
  for (const l of [-1, 1]) { // la oreja nace en la costura y se echa hacia fuera y hacia atrás
    const base = V(l * 0.70, 0.56, -0.24), sale = V(l * 0.80, 0.24, -0.52).normalize(), largo = V(-l * 0.60, 0.78, 0.0), cara = V().crossVectors(largo, sale).multiplyScalar(l).normalize(); if (cara.z < 0) cara.negate(); largo.crossVectors(sale, cara).normalize();
    o.cose(bola((x, y, z) => [x * (0.47 - 0.20 * y), 0.21 + 0.46 * y, z * 0.085 - 0.13 * (1 - x * x) * (1 - 0.5 * y * y) + 0.10, z]), 28, 18, { M: C.clone().multiply(new THREE.Matrix4().makeBasis(largo, sale, cara).setPosition(base)), color: OREJA, parte: Q.oreja });
  }
  return o.tapa([0, 2.20, 0.10], 0.98, Q.cabeza, Q.oreja).tapa([0, 0.95, -0.25], 0.68, Q.cuerpo, Q.sudadera).tapa([0.52, 0.55, 0.52], 0.27, 11).tapa([-0.52, 0.55, 0.52], 0.27, 9).tapa([0.64, 0.42, -0.26], 0.40, 21).tapa([-0.64, 0.42, -0.26], 0.40, 19).geometria();
}

const GESTO = `vQ = aL; vK = aParte; if (aParte > 0.5 && aParte < 3.5) { float c = cos(uGesto), s = sin(uGesto); vec3 h = vec3(0.0, 2.20, 0.10); p -= h; p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z); p += h; n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z); }`;
const PINTA = /* glsl */`
  { vec3 q = vQ.xyz, CORAL = vec3(0.86, 0.215, 0.180), HILO = vec3(0.030, 0.014, 0.010); float a = 0.6 * length(fwidth(q)) + 0.0005, cose = 1.0, tela = texture2D(tRuido, q.xy * 1.7 + q.z * 0.9).r;
    k.a = 0.0; k.rgb *= 0.90 + 0.20 * tela;
    #define RAYA(d, w) (1.0 - smoothstep(w - a, w + a, abs(d)))
    if (vK > 0.5 && vK < 1.5) { // cabeza: ojos bordados, la costura de alrededor y la de la barbilla
      vec2 e = vec2((atan(abs(q.x), q.z) - 0.715) / 0.076, (asin(clamp(q.y, -1.0, 1.0)) - 0.17) / 0.100); float r = length(e), s = a / 0.08; k.rgb = mix(k.rgb, HILO * (0.7 + 0.9 * step(0.5, fract((q.x + q.y) * 60.0)) * (1.0 - smoothstep(0.004, 0.012, a))), 1.0 - smoothstep(1.0 - s, 1.0 + s, r));
      cose = max(RAYA(q.z + 0.30, 0.010), RAYA(q.x, 0.007) * step(0.0, q.z) * step(q.y, 0.0)); }
    else if (vK > 1.5 && vK < 2.5) { float b = q.z + 0.30 * (q.y - 0.07) - 1.115; k.rgb = mix(k.rgb, CORAL * (0.92 + 0.16 * tela), smoothstep(-a, a, b)); cose = RAYA(b, 0.008);
      float r = length(vec2((abs(q.x) - 0.205) / 0.052, (q.y - 0.085) / 0.125)), s = a / 0.07; k.rgb = mix(k.rgb, HILO, (1.0 - smoothstep(1.0 - s, 1.0 + s, r)) * step(1.2, q.z)); }
    else if (vK > 2.5 && vK < 3.5) { float d = length(vec2(max(abs(q.x) * 0.86 + (q.y - 0.36) * 0.50 + 0.05, 0.0), max(abs(q.x) - 0.15, 0.0))) - 0.05, f = step(0.0, vQ.w); k.rgb = mix(k.rgb, CORAL, (1.0 - smoothstep(-a, a, d)) * f); cose = RAYA(d, 0.010) * f; k.rgb = mix(k.rgb, CORAL * 0.75, cose); cose *= 0.4; }
    else if (vK > 3.5 && vK < 4.5) cose = 0.0;
    else if (vK > 4.5 && vK < 5.5) cose = RAYA(q.y + 0.71, 0.009);
    else if (vK > 5.5 && vK < 6.5) { k.rgb = mix(k.rgb, vec3(0.80, 0.84, 0.93), smoothstep(0.60, 0.62, vQ.w)); cose = RAYA(vQ.w - 0.40, 0.010); }
    else if (vK > 6.5 && vK < 7.5) { cose = 0.0; float p = texture2D(tRuido, vec2(q.x * 1.9 + q.z * 1.5 + 0.10 * sin(q.y * 9.0), q.y * 0.42)).g; k.rgb *= 0.80 + 0.34 * smoothstep(0.28, 0.72, p); L += enc * vec3(0.16, 0.17, 0.20); }
    else cose = 0.0;
    k.rgb *= 1.0 - 0.50 * cose;
    // focos desde los tejados: uno calido de frente y arriba, otro frio de lado; se encienden con la ciudad. Y el pelillo, que coge luz en el canto
    vec3 v = normalize(cameraPosition - vW); float canto = pow(1.0 - max(dot(n, v), 0.0), 2.6);
    L += enc * (vec3(1.00, 0.86, 0.74) * 0.98 * pow(max(dot(n, normalize(vec3(-0.42, 0.62, 0.66))) * 0.62 + 0.38, 0.0), 1.5) + vec3(0.44, 0.44, 0.60) * 0.34 * max(dot(n, normalize(vec3(0.85, 0.25, 0.10))) * 0.7 + 0.3, 0.0));
    L *= mix(1.0, vC.a, 0.92); L += L * canto * 0.55; }`;

/** El cerdito en su sitio. */
export function cerdito() {
  const uGesto = { value: 0 }, m = new THREE.Mesh(patron(), solido({ cabeza: 'uniform float uGesto; attribute vec4 aL; varying vec4 vQ; flat varying float vK;', antes: GESTO, cabezaF: 'varying vec4 vQ; flat varying float vK;', patron: PINTA, propios: { uGesto } }));
  m.scale.setScalar(CERDITO.talla); m.position.set(CERDITO.x, 0, -CERDITO.d); m.name = 'cerdito'; m.renderOrder = 15;
  /** Sigue con la cabeza a quien va por el metro d, a la altura y: alta cuando se está en el cielo y baja cuando se está a la mesa. */
  m.userData.mira = (d, y) => { uGesto.value = ALZA - acota(0.95 * Math.atan2(y + 1.2 - 2.2 * CERDITO.talla, Math.max(CERDITO.d - d, 1)), 0, 0.46); }; return m;
}
