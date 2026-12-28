// La torre por la que se baja: el cristal (con oficinas de mentira detrás, calculadas píxel a píxel), el casco, las aletas de los
// bordes, los pórticos, las góndolas y la planta de reuniones que se cruza por dentro.
import * as THREE from 'three';
import { material } from './mundo.js';
import { Obra, solido, serie } from './obra.js';
import { PARED } from './ciudad.js';
import { OFICINA, TORRES, TUNEL, ARCOS, MONTONES, GONDOLAS, MEDIA, superficie, punto, arco, seccion, azar } from './pista.js';
import { JUNTA } from './viaje.js';

const X = [-11, -9.8, -8.6, -7.4, -6.2, -5, -4, 0, 4, 5, 6.2, 7.4, 8.6, 9.8, 11], CORAL = 0xf2502e, BLANCO = 0xf6f2ea, GRUESO = 15;
const filas = (T) => { const r = []; let s = T.s0; while (s < T.s1) { r.push(s); const c = Math.abs(punto(Math.min(s + 4, T.s1)).a - punto(s).a); s += c > 0.03 ? 1 : c > 0.008 ? 2 : 4; } r.push(T.s1 - 0.001); return r; };

/** Marco de la superficie en (s, x) como matriz: X a la derecha, Y hacia fuera, Z cuesta arriba. */
export function marco(s, x, alto = 0, giro = 0, esc = [1, 1, 1], m = new THREE.Matrix4()) {
  const p = superficie(s, x), t = new THREE.Vector3(...p.t), n = new THREE.Vector3(...p.n), d = new THREE.Vector3().crossVectors(t, n); m.makeBasis(d, n, t.negate()); if (giro) m.multiply(new THREE.Matrix4().makeRotationY(giro)); m.scale(new THREE.Vector3(...esc)); return m.setPosition(p.px + n.x * alto, p.py + n.y * alto, p.pz + n.z * alto);
}

function cristal(T) { // bajo la oficina no hay cristal: al volcarse, su suelo queda en el mismo plano y se mezclarían los dos
  const D = OFICINA.hasta, arriba = T.s0 === 0, F = arriba ? [0, D, ...filas(T).filter((s) => s > D + 0.5)] : filas(T), P = [], N = [], G = [], S = [], I = []; for (const s of F) for (const x of X) { const p = superficie(s, x); P.push(p.px, p.py, p.pz); N.push(...p.n); G.push(...p.t); S.push(s, arco(x)); }
  const n = X.length; for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < n - 1; j++) { if (arriba && i === 0 && Math.abs(X[j] + X[j + 1]) < 10) continue; const a = i * n + j; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(G, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
}

const matCristal = () => material({
  vert: /* glsl */`attribute vec3 aT; attribute vec2 aS; varying vec3 vW, vN, vT; varying vec2 vS; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal; vT = aT; vS = aS; gl_Position = projectionMatrix * (viewMatrix * vec4(vW, 1.0)); }`,
  frag: /* glsl */`varying vec3 vW, vN, vT; varying vec2 vS;
    const float AN = 3.0, AL = float(${JUNTA}), HO = 4.2;
    void main(){
      vec3 v = vW - cameraPosition; float l = length(v); v /= l; vec3 N = normalize(vN), T = normalize(vT), X = cross(T, N);
      vec2 u = vec2(vS.y / AN + 0.5, vS.x / AL), c = floor(u), f = fract(u), w = fwidth(u); vec3 az = h23(c + 3.0), az2 = h23(c + 71.0);
      // ---- la oficina de detrás: rayo contra una caja ----
      vec3 p = vec3(f.x * AN, f.y * AL, 0.0), d = vec3(dot(v, X), dot(v, T), min(dot(v, N), -0.02)), s = vec3(dot(uSol, X), dot(uSol, T), dot(uSol, N));
      vec3 far = vec3(d.x > 0.0 ? AN : 0.0, d.y > 0.0 ? AL : 0.0, -HO), t3 = (far - p) / (d + vec3(0.00001)); float t = min(t3.x, min(t3.y, t3.z)); vec3 q = p + d * t;
      vec3 muro = mix(vec3(0.80, 0.76, 0.68), az.x < 0.33 ? vec3(0.86, 0.45, 0.30) : az.x < 0.6 ? vec3(0.30, 0.55, 0.58) : vec3(0.90, 0.80, 0.55), step(0.45, az.y) * 0.75), k;
      if (t == t3.z) { k = muro; vec2 b = abs(q.xy - vec2(1.5, 1.55)); k = mix(k, az2.xyz * 0.8, step(0.6, az.z) * step(b.x, 0.55) * step(b.y, 0.38)); }
      else if (t == t3.x) k = muro * 0.86; else if (d.y > 0.0) k = az2.x < 0.5 ? vec3(0.50, 0.36, 0.22) : vec3(0.24, 0.28, 0.33);
      else { k = vec3(0.82); vec2 b = abs(vec2(q.x - 1.5, q.z + 2.1)); k += vec3(2.2, 2.0, 1.6) * step(b.x, 0.9) * step(b.y, 0.16) * step(0.35, az2.y); }
      float hz = -1.9, tf = hz / d.z; if (tf < t) { vec2 b = p.xy + d.xy * tf; float h = AL - b.y, x = b.x - 1.5; // mesa y persona, en un plano
        if (h < 0.78 && h > 0.70 && abs(x) < 1.0) { k = vec3(0.86, 0.72, 0.52); q = vec3(b, hz); } else if (h < 0.70 && abs(abs(x) - 0.9) < 0.04) { k = vec3(0.2); q = vec3(b, hz); }
        if (abs(x + 0.35) < 0.32 && abs(h - 1.06) < 0.2) { k = abs(x + 0.35) < 0.28 && abs(h - 1.06) < 0.16 ? vec3(0.5, 0.85, 1.1) : vec3(0.08); q = vec3(b, hz); }
        if (az.z < 0.62) { float px = 0.42 + 0.2 * (az2.z - 0.5), sal = az2.x < 0.45 ? 1.0 : 0.0, hy = h - 0.05 * sal * abs(sin(uT * 5.0 + az.x * 30.0)); vec3 piel = mix(vec3(0.42, 0.24, 0.15), vec3(0.90, 0.66, 0.50), az2.y), ropa = az.x < 0.3 ? vec3(0.92) : az.x < 0.6 ? vec3(0.20, 0.36, 0.62) : vec3(0.90, 0.36, 0.22);
          float cab = length(vec2(x - px, hy - 1.62)), to = max(abs(x - px) - 0.21 + 0.05 * smoothstep(1.0, 1.4, hy), abs(hy - 1.08) - 0.36); vec2 bz = vec2(abs(x - px) - 0.27, hy - 1.55); bz.x -= bz.y * 0.35; // brazos arriba: saludan
          if (to < 0.0) { k = ropa; q = vec3(b, hz); } if (cab < 0.13) { k = hy > 1.67 ? vec3(0.10, 0.06, 0.04) : piel; q = vec3(b, hz); } if (sal > 0.5 && abs(bz.x) < 0.045 && abs(bz.y) < 0.32) { k = bz.y > 0.18 ? piel : ropa; q = vec3(b, hz); } if (hy < 0.74 && abs(abs(x - px) - 0.09) < 0.07) { k = vec3(0.12, 0.14, 0.2); q = vec3(b, hz); } } }
      vec2 e = q.xy - s.xy / s.z * q.z; float sol = step(abs(e.x - 1.5), 1.38) * step(abs(e.y - AL * 0.5), AL * 0.5 - 0.12); // el sol que entra por este mismo cristal
      k *= vec3(0.52, 0.58, 0.64) * exp(q.z * 0.16) + SOLC * 0.62 * sol; float persiana = step(0.86, az2.z); k = mix(k, vec3(0.80, 0.78, 0.72) * (0.8 + 0.2 * step(0.35, fract(f.y * 26.0))), persiana);
      float lod = clamp((max(w.x, w.y) - 0.10) * 2.4, 0.0, 1.0); k = mix(k, vec3(0.34, 0.35, 0.34), lod);
      // ---- el vidrio ----
      vec3 n = normalize(N + (X * (az.x - 0.5) + T * (az.y - 0.5)) * 0.035 * (1.0 - lod)), r = reflect(v, n); r.y = abs(r.y); float co = max(dot(-v, N), 0.0), fr = 0.05 + 0.95 * pow(1.0 - co, 4.2), rs = max(dot(r, uSol), 0.0);
      float ralla = texture2D(tRuido, vec2(vS.y * 0.9, vS.x * 0.006)).r; vec3 col = k * vec3(0.60, 0.86, 0.88) * (1.0 - fr) + cielo(r) * fr * (0.86 + 0.22 * ralla) + SOLC * (3.2 * pow(rs, 700.0) + 0.24 * pow(rs, 24.0) * (0.4 + ralla));
      // ---- carpintería ----
      float suelta = uVel * 0.0045; float j = raya(u.y, 0.016, suelta), m = raya(u.x, 0.020, 0.0), viga = raya(u.y / 10.0, 0.006, suelta * 0.1); vec3 lu = luz(N, 1.0); float bor = smoothstep(10.35, 10.40, abs(vS.y));
      col = mix(col, vec3(0.80, 0.80, 0.78) * lu, max(j * 0.85, m)); col = mix(col, vec3(0.90, 0.16, 0.06) * lu, viga * 0.9); col = mix(col, vec3(0.88, 0.86, 0.80) * lu * (0.93 + 0.07 * j), bor);
      // ---- la sombra de la silla ----
      vec3 a = uJugador + N * 0.55 - vW; float al = dot(a, N) / max(dot(uSol, N), 0.2); vec3 o = vW + uSol * al - uJugador - N * 0.55; float so = smoothstep(0.62, 0.25, length(o)), pie = smoothstep(0.75, 0.0, length(vW - uJugador)); col *= (1.0 - 0.5 * so) * (1.0 - 0.35 * pie);
      gl_FragColor = vec4(revela(bruma(col, cameraPosition, vW)), 1.0); }` });

function casco(T) { // costados, vientre y remates
  const F = filas(T).filter((_, i, a) => i % 2 === 0 || i === a.length - 1), P = [], N = [], S = [], I = [], cara = (fn, inv) => { const b = P.length / 3; F.forEach((s) => fn(s)); for (let i = 0; i < F.length - 1; i++) { const a = b + i * 2; inv ? I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
  const bajo = (s, x, h) => { const p = superficie(s, x), c = Math.cos(p.a), e = Math.sin(p.a); return [p.px, p.py - h * c, p.pz + h * e]; };
  for (const l of [-1, 1]) cara((s) => { P.push(...bajo(s, l * MEDIA, 0), ...bajo(s, l * MEDIA, GRUESO + seccion(MEDIA))); N.push(l, 0, 0, l, 0, 0); S.push(s, 0, s, GRUESO); }, l > 0);
  cara((s) => { const p = superficie(s, 0); P.push(...bajo(s, -MEDIA, GRUESO + seccion(MEDIA)), ...bajo(s, MEDIA, GRUESO + seccion(MEDIA))); for (let i = 0; i < 2; i++) N.push(-p.n[0], -p.n[1], -p.n[2]); S.push(s, 0, s, 22); }, true);
  for (const s of [T.s0, T.s1 - 0.001]) { const b = P.length / 3, p = superficie(s, 0), k = s === T.s0 ? -1 : 1, n = X.length; X.forEach((x) => { P.push(...bajo(s, x, s === 0 && Math.abs(x) <= 5 ? seccion(x) + 0.05 : 0), ...bajo(s, x, GRUESO + seccion(x))); for (let i = 0; i < 2; i++) N.push(p.t[0] * k, p.t[1] * k, p.t[2] * k); S.push(x + 11, 0, x + 11, GRUESO); }); for (let i = 0; i < n - 1; i++) { const a = b + i * 2; k > 0 ? I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
const matCasco = () => material({ side: THREE.DoubleSide,
  vert: `attribute vec2 aS; varying vec3 vW, vN; varying vec2 vS; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal; vS = aS; gl_Position = projectionMatrix * (viewMatrix * vec4(vW, 1.0)); }`,
  frag: PARED + /* glsl */`varying vec3 vW, vN; varying vec2 vS; void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition), b = vec3(0.90, 0.87, 0.80), c = pared(vS, b, n, v, 0.93); c = mix(c, vec3(0.90, 0.16, 0.06) * luz(n, 1.0), step(vS.y, 0.9)); if (n.y < -0.3) c *= 0.75; gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });

/** Una persona de juguete. brazos: 0 abajo, 1 arriba. */
export function persona(o, M, { ropa, piel, pelo, brazos = 0, sentada = false }) {
  const g = new Obra(), h = sentada ? -0.38 : 0; if (!sentada) g.blanda(0.28, 0.78, 0.2, 0.08, { en: [0, 0.39, 0], color: 0x28324a }, 1); else g.blanda(0.32, 0.18, 0.5, 0.08, { en: [0, 0.48, -0.15], color: 0x28324a }, 1);
  g.blanda(0.4, 0.62, 0.24, 0.11, { en: [0, 1.06 + h, 0], color: ropa }, 2).bola(0.135, { en: [0, 1.55 + h, 0], color: piel }, 9).bola(0.142, { en: [0, 1.59 + h, 0.02], escala: [1, 0.86, 1], color: pelo }, 8);
  for (const l of [-1, 1]) { const a = [l * 0.2, 1.28 + h, 0], b = brazos ? [l * 0.36, 1.78 + h, -0.05] : [l * 0.27, 0.86 + h, -0.12]; g.barra(a, b, 0.05, { color: ropa }, 5).bola(0.06, { en: b, color: piel }, 5); }
  mete(o, g, M);
}
/** Vuelca una obra en otra con una matriz delante. */
export function mete(o, g, M) { const b = o.p.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(M); for (let i = 0; i < g.p.length; i += 3) { v.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(M); o.p.push(v.x, v.y, v.z); v.set(g.n[i], g.n[i + 1], g.n[i + 2]).applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z); } o.c.push(...g.c); for (const i of g.i) o.i.push(b + i); }

function herrajes(T) {
  const o = new Obra(), M = new THREE.Matrix4(), dentro = (s, m = 0) => s > TUNEL.s0 - m && s < TUNEL.s1 + m;
  const aleta = new Obra().caja(0.16, 1.5, 0.7, { en: [0, 0.6, 0], color: BLANCO }), arcoO = new Obra(), gond = new Obra();
  for (let s = T.s0 + 9; s < T.s1 - 2; s += JUNTA * 2) for (const x of [-10.9, 10.9]) mete(o, aleta, marco(s, x));
  { // pasamanos de los bordes
    const F = filas(T).filter((s) => s > T.s0 + 6), R = 0.11, L = [[-R, -R], [R, -R], [R, R], [-R, R]]; for (const x of [-10.9, 10.9]) { const b = o.p.length / 3, k = new THREE.Color(CORAL), v = new THREE.Vector3(); F.forEach((s) => { marco(s, x, 1.42, 0, [1, 1, 1], M); for (const [i, j] of L) { v.set(i, j, 0).applyMatrix4(M); o.p.push(v.x, v.y, v.z); v.set(i, j, 0).transformDirection(M); o.n.push(v.x, v.y, v.z); o.c.push(k.r, k.g, k.b, 0); } }); for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < 4; j++) { const a = b + i * 4 + j, c = b + i * 4 + (j + 1) % 4; o.i.push(a, c, a + 4, c, c + 4, a + 4); } }
  }
  const h0 = seccion(9); arcoO.blanda(19.4, 0.42, 0.5, 0.12, { en: [0, 4.3, 0], color: CORAL }, 1); for (const l of [-1, 1]) arcoO.blanda(0.42, 4.6 - h0, 0.5, 0.12, { en: [l * 9.3, (4.5 + h0) / 2, 0], color: CORAL }, 1).barra([l * 9.2, h0 + 1.2, 0], [l * 6.4, 4.2, 0], 0.09, { color: BLANCO }, 6);
  for (const s of ARCOS) if (s > T.s0 && s < T.s1) mete(o, arcoO, marco(s, 0));
  // góndola: barquilla, cables, cubo y alguien que limpia
  gond.blanda(2.6, 0.12, 1.1, 0.05, { en: [0, 0.35, 0], color: 0x9aa7ad }, 1); for (const z of [-0.52, 0.52]) gond.blanda(2.6, 0.5, 0.06, 0.03, { en: [0, 0.68, z], color: 0xffc23d }, 1).barra([-1.3, 1.15, z], [1.3, 1.15, z], 0.035, { color: 0xffc23d }, 6); for (const x of [-1.27, 1.27]) for (const z of [-0.5, 0.5]) gond.barra([x, 0.3, z], [x, 1.2, z], 0.035, { color: 0xffc23d }, 6);
  gond.tubo(0.16, 0.13, 0.28, { en: [0.8, 0.55, 0], color: CORAL }, 10); for (const x of [-1.1, 1.1]) gond.barra([x, 0.6, 0.5], [x, 0.25, 26], 0.022, { color: 0x3a4248 }, 5);
  GONDOLAS.forEach((q, i) => { if (q.s < T.s0 || q.s > T.s1) return; const g = new Obra(); mete(g, gond, new THREE.Matrix4()); persona(g, new THREE.Matrix4().makeRotationX(punto(q.s).a * 0.9).setPosition(-0.2, 0.4, 0), { ropa: 0x1f7f8c, piel: [0xd9a07a, 0x7a4a30, 0xe8b898][i % 3], pelo: 0xffc23d, brazos: 1 }); mete(o, g, marco(q.s, q.x)); });
  return o;
}

/** La planta de reuniones: se entra por una ventana y se sale por otra. */
function reunion() {
  const o = new Obra(), fuera = new Obra(), { s0, s1, medio: W, alto: H } = TUNEL, tramo = 10, colores = [0xf2502e, 0x1f7f8c, 0xffc23d, 0xf6f2ea, 0x3a5a9a, 0xe58fa0], pieles = [0xd9a07a, 0x7a4a30, 0xe8b898, 0xb97a54], pelos = [0x1c1410, 0x5a3a20, 0x8a8078, 0xb8782c];
  const paño = (O, x0, y0, x1, y1, op) => { const v = new THREE.Vector3(), l = Math.hypot(x1 - x0, y1 - y0), M = new THREE.Matrix4(); for (let s = s0; s < s1 - 0.1; s += tramo) { const b = O.p.length / 3, q = op(s), k = new THREE.Color(q.color); for (const e of [s, Math.min(s + tramo, s1)]) { marco(e, 0, 0, 0, [1, 1, 1], M); for (const [x, y] of [[x0, y0], [x1, y1]]) { v.set(x, y, 0).applyMatrix4(M); O.p.push(v.x, v.y, v.z); v.set(-(y1 - y0) / l, (x1 - x0) / l, 0).transformDirection(M); O.n.push(v.x, v.y, v.z); O.c.push(k.r, k.g, k.b, q.emite ?? 0); } } O.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }; // cose tira a tira: la torre se desplaza de lado y con piezas rectas quedarían rendijas
  paño(o, -W, 0.03 + seccion(W), -W, H, () => ({ color: 0xf3e9d8 })); paño(o, W, H, W, 0.03 + seccion(W), () => ({ color: 0xf3e9d8 })); paño(o, W, H, -W, H, () => ({ color: 0xf7f4ee }));
  paño(o, -W, 0.03, W, 0.03, (s) => ({ color: Math.round((s - s0) / tramo) % 2 ? 0x2f6f78 : 0x2b666f })); for (const x of [-1.9, 1.9]) paño(o, x + 0.16, H - 0.03, x - 0.16, H - 0.03, () => ({ color: 0xfff2d8, emite: 1.6 })); for (const l of [-1, 1]) paño(o, l < 0 ? -W + 0.02 : W - 0.02, l < 0 ? 1.0 : 1.5, l < 0 ? -W + 0.02 : W - 0.02, l < 0 ? 1.5 : 1.0, () => ({ color: CORAL }));
  for (let s = s0 + 7, k = 0; s < s1 - 4; s += 7.5, k++) for (const l of [-1, 1]) { // mesas a los lados; la gente levanta los brazos al vernos pasar
    const g = new Obra(); g.blanda(0.9, 0.06, 2.2, 0.02, { en: [0, 0.74, 0], color: 0xe2c79c }, 1).caja(0.06, 0.7, 2, { en: [l * 0.2, 0.36, 0], color: 0x59636a }).blanda(0.05, 0.38, 0.6, 0.02, { en: [l * 0.12, 1.02, 0], color: 0x20262a }, 1).pon(new THREE.PlaneGeometry(0.54, 0.32).rotateY(-l * Math.PI / 2), { en: [l * 0.12 - l * 0.03, 1.02, 0], color: 0x9adcf0, emite: 0.5 });
    const inc = new THREE.Matrix4().makeRotationX(punto(s).a * 0.9), h = (n) => azar(k * 17 + n + (l > 0 ? 500 : 0)); persona(g, inc.clone().multiply(new THREE.Matrix4().makeRotationY(-l * 0.9)).setPosition(-l * 0.05, 0.05, 1.7), { ropa: colores[Math.floor(h(1) * 6)], piel: pieles[Math.floor(h(2) * 4)], pelo: pelos[Math.floor(h(3) * 4)], brazos: h(4) < 0.7 ? 1 : 0 }); mete(o, g, marco(s, l * 4.9, 0.03, 0));
  }
  // por fuera: un bloque a caballo de la torre, con la boca enmarcada
  const B = 11, A = 7.5; for (const [x0, y0, x1, y1] of [[-B, seccion(B), -B, A], [B, A, B, seccion(B)], [B, A + 0.01, -B, A + 0.01]]) paño(fuera, x1, y1, x0, y0, () => ({ color: 0xf6f2ea }));
  for (const [s, k] of [[s0, 1], [s1, -1]]) { const g = new Obra(); for (const [x, y, w, h] of [[-(B + W) / 2, A / 2, B - W, A], [(B + W) / 2, A / 2, B - W, A], [0, (A + H) / 2, 2 * W, A - H]]) g.caja(w, h, 0.5, { en: [x, y, -k * 0.26], color: BLANCO }); for (const l of [-1, 1]) g.caja(0.34, H, 0.9, { en: [l * (W + 0.17), H / 2, 0], color: CORAL }); g.caja(2 * W + 0.68, 0.34, 0.9, { en: [0, H + 0.17, 0], color: CORAL }); for (let i = -4; i <= 4; i++) g.caja(1.7, 1.3, 0.1, { en: [i * 2.3, 6.2, k * 0.02], color: 0x2c5a68 }); mete(fuera, g, marco(s, 0)); }
  return { o, fuera };
}

function letrero() {
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 160 }), x = c.getContext('2d'); x.fillStyle = '#0d7a4a'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#fff'; x.font = '700 124px "Barlow Condensed", sans-serif'; x.textBaseline = 'middle'; x.fillText('SALIDA', 28, 86);
  x.beginPath(); for (const [a, b] of [[400, 60], [440, 60], [440, 24], [496, 80], [440, 136], [440, 100], [400, 100]]) x.lineTo(a, b); x.save(); x.translate(448, 80); x.rotate(Math.PI / 2); x.translate(-448, -80); x.fill(); x.restore();
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

export function torres() {
  const G = new THREE.Group(), mc = matCristal(), mh = matCasco(), ms = solido(); for (const [n, T] of Object.entries(TORRES)) { const a = new THREE.Mesh(cristal(T), mc), b = new THREE.Mesh(casco(T), mh), c = new THREE.Mesh(herrajes(T).geometria(), ms); a.name = 'cristal ' + n; b.name = 'casco ' + n; c.name = 'herrajes ' + n; a.renderOrder = 10; b.renderOrder = 12; c.renderOrder = 5; G.add(a, b, c); }
  const R = reunion(), dentro = new THREE.Mesh(R.o.geometria(), solido({ side: THREE.DoubleSide, luzDe: 'sol = 0.0; amb = 0.62; suma = vec3(0.34, 0.30, 0.24);' })), fuera = new THREE.Mesh(R.fuera.geometria(), solido({ side: THREE.DoubleSide })); dentro.name = 'reunión'; fuera.name = 'reunión por fuera'; dentro.userData.interior = true; dentro.renderOrder = 6; fuera.renderOrder = 7; G.add(dentro, fuera);
  // archivadores: desaparecen al atravesarlos
  const caja = new Obra(); for (const [y, g, k] of [[0.2, 0.1, 0xffffff], [0.61, -0.2, 0xffffff], [1.02, 0.3, 0xffffff]]) caja.blanda(0.86, 0.4, 0.62, 0.02, { en: [0, y, 0], giro: [0, g, 0], color: k }, 1).caja(0.3, 0.16, 0.64, { en: [0, y, 0], giro: [0, g, 0], color: 0x30383c });
  const tintes = [0xf2502e, 0xffc23d, 0x2a9aa8, 0xf6f2ea], pilas = serie(caja.geometria(), solido({ tinte: true }), MONTONES.map((q, i) => ({ m: marco(q.s, q.x, 0, q.giro), tinte: tintes[i % 4] }))); pilas.name = 'archivadores'; pilas.frustumCulled = false; G.add(pilas); const buenas = pilas.instanceMatrix.array.slice(), nada = new THREE.Matrix4().makeScale(0, 0, 0);
  pilas.userData = { quita: (k) => { pilas.setMatrixAt(k, nada); pilas.instanceMatrix.needsUpdate = true; }, repone: () => { pilas.instanceMatrix.array.set(buenas); pilas.instanceMatrix.needsUpdate = true; } };
  const sitios = ARCOS.filter((_, i) => i % 2 === 0), let_ = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 1), material({ propios: { tLetra: { value: letrero() } }, vert: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 q = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * (viewMatrix * q); }', frag: 'uniform sampler2D tLetra; varying vec2 vU; varying vec3 vW; void main(){ vec3 c = texture2D(tLetra, vU).rgb; gl_FragColor = vec4(revela(bruma(c * c * 1.5, cameraPosition, vW)), 1.0); }' }), sitios.length); sitios.forEach((s, i) => let_.setMatrixAt(i, marco(s, 0, 4.98).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.27)))); let_.computeBoundingSphere(); let_.name = 'letreros'; G.add(let_);
  return { grupo: G, pilas, dentro };
}
