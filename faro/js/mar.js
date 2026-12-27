// El mar: suma de olas de Gerstner en el sombreador de vértices (de oleaje vienen la formulación, el plegado que da la espuma y la
// fase calculada en JS con doble precisión). Rejilla polar centrada en la roca: medio metro junto a ella, decenas de metros en la bruma.
import * as THREE from 'three';
import { CIELO, SALIDA } from './glsl.js';
import { material, U } from './mundo.js';
import { SALA } from './sala.js';
import { Tramos } from './vista.js';

// [longitud de onda, amplitud, desvío respecto al rumbo (rad), fase]. Las tres primeras, casi iguales, se suman y se restan: de ahí las series
export const OLAS = [[112, 1.45, 0.0, 0.3], [93, 1.2, 0.13, 2.1], [78, 1.0, -0.16, 4.0], [51, 0.62, 0.34, 1.2], [36, 0.46, -0.42, 5.1], [25, 0.32, 0.15, 3.3], [17.5, 0.22, -0.68, 0.9], [12, 0.145, 0.62, 2.7], [8.2, 0.09, -0.2, 4.4]];
/** Lo que queda de cada ola en plena calma: las largas son las que más bajan. mar: de 0 (calma) a 1 (temporal). La usan el sombreador y la oleada. */
const QUEDA = [0.26, 0.26, 0.28, 0.32, 0.42, 0.5, 0.58, 0.64, 0.7]; export const altoDe = (i, mar) => OLAS[i][1] * (QUEDA[i] + (1 - QUEDA[i]) * mar);
export const RUMBO = Math.PI / 2 + 0.16; // hacia dónde van: del norte (-Z) al sur, un poco cruzadas
const vecs = OLAS.map(() => new THREE.Vector4()); export const uOla = { value: vecs };
export function mueveMar(t, mar = 1) { OLAS.forEach(([l, , d, f], i) => { const k = 2 * Math.PI / l; vecs[i].set(Math.cos(RUMBO + d) * k, Math.sin(RUMBO + d) * k, altoDe(i, mar), (Math.sqrt(9.81 * k) * t + f) % (2 * Math.PI)); }); }

// contorno de la roca: r(ángulo) = R0 + Σ a·cos(n·ángulo + f), y peñas sueltas. Lo comparten la malla y la espuma
export const R0 = 12.5, ARMONICOS = [[1, 2.9, Math.PI / 2], [2, 1.5, 0.6], [3, 1.1, 2.1], [5, 0.8, 0.4], [9, 0.5, 1.3]], PENAS = [[5.5, -23.5, 3.6, 1.9], [-9.5, -20, 2.8, 1.1], [16.5, -7, 3.2, 1.5], [-15, 8, 3.4, 1.7]];
export const radioRoca = (a) => ARMONICOS.reduce((s, [n, b, f]) => s + b * Math.cos(n * a + f), R0);
const n4 = (x) => x.toFixed(4), LADO0 = Math.cos(RUMBO) * -15; // LADO0: dónde cae, a lo largo de la cresta, el punto en que la oleada mide la altura
/** El agua nunca llega a la sala: cerca de la torre no pasa de 9,5 m sobre su nivel medio; lejos, donde rompe la grande, de 19. La misma cuenta que `tope` en GLSL_OLAS. */
export const topeDe = (y, r) => { const u = Math.min(1, Math.max(0, (r - 17) / 13)), q = u * u * (3 - 2 * u), k = 5 + 9 * q, c = 4.5 + 0.5 * q; return y < k ? y : k + c * (1 - Math.exp((k - y) / c)); };

export const GLSL_OLAS = `
uniform vec4 uOla[${OLAS.length}]; uniform vec4 uGrande; uniform float uSubida; vec3 cual = vec3(99.0, 0.0, 0.0); // cual: de la ola grande, cuánto falta para la cresta (por delante, positivo), a qué altura de ella a lo largo, y lo que levanta
// paso: separación entre vértices; las olas que no caben en ella se apagan
vec3 olas(vec2 p, float paso, out vec2 pend, out float pliegue){
  vec3 o = vec3(0.0); pend = vec2(0.0); pliegue = 0.0;
  for (int i = 0; i < ${OLAS.length}; i++) { vec4 w = uOla[i]; float k = length(w.xy), A = w.z * smoothstep(2.2, 5.0, 6.2831853 / (k * paso)); vec2 d = w.xy / k; float f = dot(w.xy, p) - w.w, s = sin(f), c = cos(f);
    o.y += A * s; o.xz += 0.95 * A * d * c; pend += A * w.xy * c; pliegue += 0.95 * A * k * s; }
  // la ola grande: una sola cresta con su valle delante, que viaja aparte. uGrande: rumbo, avance y altura (la mueve js/oleada.js)
  if (uGrande.w > 0.0) { float u = dot(uGrande.xy, p) - uGrande.z, l = dot(vec2(-uGrande.y, uGrande.x), p); u += 2.6 * sin((l + ${n4(LADO0)}) * 0.052) + 1.1 * sin((l + ${n4(LADO0)}) * 0.137); float v = (u - 30.0) / 22.0, A = uGrande.w * exp(-l * l / 19600.0), w2 = u > 0.0 ? 150.0 : 620.0, a = exp(-u * u / w2), b = 0.35 * exp(-v * v);
    o.y += A * (a - b); float av = min(0.5 * A, 2.2 + 0.25 * A); o.xz += uGrande.xy * av * a; pend += uGrande.xy * A * (-2.0 * u / w2 * a + v / 11.0 * b) / max(1.0 - av * 2.0 * u / w2 * a, 0.35); cual = vec3(u, l, A); }
  return o; }
float tope(float y, float r){ float q = smoothstep(17.0, 30.0, r), k = 5.0 + 9.0 * q, c = 4.5 + 0.5 * q; return y < k ? y : k + c * (1.0 - exp((k - y) / c)); } // el agua nunca llega a la sala (topeDe)
float barlovento(vec2 p){ return smoothstep(-0.2, 0.75, -p.y / (length(p) + 0.01)); }
float aRoca(vec2 p){ float a = atan(p.y, p.x), r = ${n4(R0)}${ARMONICOS.map(([n, b, f]) => ` + ${n4(b)} * cos(${n.toFixed(1)} * a + ${n4(f)})`).join('')}; float d = length(p) - r; ${PENAS.map(([x, z, r]) => `d = min(d, length(p - vec2(${n4(x)}, ${n4(z)})) - ${n4(r)});`).join(' ')} return d; }
// el agua en un punto de la rejilla, contando con la roca. La usan el mar y la piedra: si cada uno tuviera su cuenta, la espuma acabaría en una arista donde se cortan
vec3 aguaEn(vec2 g, float paso, out vec2 s, out float j, out float dr){
  float r = length(g); dr = aRoca(g); vec3 o = olas(g, paso, s, j);
  // al socaire de la roca el mar baja; en la cara de barlovento se empina al llegar
  float so = smoothstep(0.1, 1.0, g.y / (r + 1.0)) * (1.0 - smoothstep(12.0, 70.0, r)), em = (1.0 - smoothstep(1.0, 16.0, dr)) * (1.0 - smoothstep(-0.6, 0.35, g.y / (r + 0.1)));
  float k = (1.0 - 0.5 * so) * (1.0 + 0.32 * em); o.y = tope(o.y * k, r); float den = 1.0 - smoothstep(-6.0, 0.0, dr); o.y = mix(o.y, min(o.y, 2.0), den); o.xz *= mix(1.0, 0.35, (1.0 - smoothstep(-1.0, 3.0, dr))); s *= k; j = j * k + (0.25 + 0.7 * uSubida) * em; return o; }
`;
/** La espuma, en el fragmento: cuánta hay y de qué color. También la comparten el mar y la piedra. a, b, e: las tres muestras de tAgua; J: lo que se pliega la ola; H: altura del agua; R: lo que falta para la roca. */
export const GLSL_ESPUMA = `
uniform float uSubida;
void aguas(vec2 g, out vec4 a, out vec4 b, out vec4 e){ a = texture2D(tAgua, g * 0.083 + vec2(0.012, -0.1) * uT * 0.9); b = texture2D(tAgua, g.yx * vec2(0.031, -0.031) + vec2(-0.045, 0.02) * uT); e = texture2D(tAgua, g * 0.31 + vec2(-0.03, -0.22) * uT); }
vec3 rizo(vec2 s, vec4 a, vec4 b, vec4 e, float cerca, out vec2 riz){ riz = (a.xy - 0.5) * 0.95 + (b.yx - 0.5) * vec2(-0.9, 0.9) + (e.xy - 0.5) * 0.75 * cerca; return normalize(vec3(-s - riz * (0.35 + 0.65 * cerca), 1.0).xzy); }
float espumaDe(vec2 g, float J, float H, float R, float cerca, vec4 a, vec4 e, out vec2 est, out float man, out float red){
  // donde la cresta se pliega, estrías que deja el viento y el hervidero junto a la roca
  est = texture2D(tRuido, vec2(g.x * 0.045 + g.y * 0.007, g.y * 0.008 - uT * 0.004)).ga; man = texture2D(tRuido, g * 0.013 + 0.3).b;
  float rompe = mix(0.52, 0.7, cerca) * smoothstep(0.42, 0.9, J + (man - 0.5) * 0.5), estela = smoothstep(0.02, 0.55, J + (man - 0.5) * 0.9) * 0.5; red = a.b * 0.6 + e.b * 0.55 * cerca + 0.24 * (1.0 - cerca) - 0.22 * (1.0 - smoothstep(-3.5, -0.5, R)); // en las pozas, encaje y no una mancha blanca
  float ancho = max(1.6 + 5.0 * man + 1.1 * min(H, 2.0 + 2.5 * uSubida), 0.8) + uSubida * (2.0 + 13.0 * man * man) * smoothstep(-0.2, 0.75, -g.y / (length(g) + 0.01)), orilla = (1.0 - smoothstep(-0.5, ancho, R)), hervor = (1.0 - smoothstep(0.0, ancho * 3.2, R)) * 0.5;
  return max(smoothstep(1.02 - rompe, 1.42 - rompe, red + 0.35 * rompe + (est.y - 0.5) * 0.7 * (1.0 - cerca)), max(smoothstep(0.62, 0.95, red + 0.35 * est.y) * estela, max(smoothstep(1.0 - orilla * 0.82, 1.3 - orilla * 0.62, red), smoothstep(0.5, 0.95, red) * hervor))); }
// tiene cuerpo: grumos y huecos a tres tamaños, y sombra por el lado que no mira a la claridad
vec3 conEspuma(vec3 col, vec3 luz, float esp, vec3 N, vec4 a, vec4 e, float man){ float grumo = 0.5 * a.b + 0.32 * e.b + 0.3 * man; vec3 blanco = luz * (0.95 + 0.75 * dot(N, vec3(uOcaso.x, 0.75, uOcaso.y))) * (0.3 + 0.85 * smoothstep(0.15, 0.85, grumo)); return mix(col, blanco, clamp(esp, 0.0, 1.0) * mix(0.55, 0.92, smoothstep(0.2, 0.7, grumo))); }
`;

export function mar() {
  const SECT = 24, ANG = 12, radios = [4]; while (radios[radios.length - 1] < 950) { const r = radios[radios.length - 1]; radios.push(r + Math.max(0.5, r * 0.036)); }
  const mat = material({
    vertexShader: `
    attribute float aPaso; varying vec3 vP; varying vec2 vG, vS; varying float vJ, vH, vR; varying vec3 vW; ${GLSL_OLAS}
    void main(){
      vec2 g = position.xz, s; float j, dr; vec3 o = aguaEn(g, aPaso, s, j, dr); vW = cual;
      vec3 p = vec3(g.x + o.x, ${n4(SALA.mar)} + o.y, g.y + o.z); vP = p; vG = g; vS = s; vJ = j; vH = o.y; vR = dr; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `
    precision highp float; uniform sampler2D tAgua; uniform vec3 uHazC; uniform vec2 uNoche; varying vec3 vP; varying vec2 vG, vS; varying float vJ, vH, vR; varying vec3 vW; uniform vec4 uGrande; ${CIELO} ${SALIDA} ${GLSL_ESPUMA}
    void main(){
      vec3 V = cameraPosition - vP; float dist = length(V); V /= dist; float cerca = exp(-dist / 130.0);
      vec4 a, b, e; aguas(vG, a, b, e); vec2 riz, est; float man, red; vec3 N = rizo(vS, a, b, e, cerca, riz); float nv = max(dot(N, V), 0.02), F = 0.02 + 0.8 * pow(1.0 - nv, 5.0) * mix(0.62, 1.0, cerca);
      vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.03; vec3 cie = cieloLiso(normalize(R)) * (0.78 + 0.4 * texture2D(tRuido, R.xz / (R.y + 0.3) * 0.11).r);
      vec3 luz = mix(uHorizonte, uClaro, 0.3) * (1.0 + uDestello); float cresta = smoothstep(0.5, 4.2, vH);
      // la ola grande: una pared oscura, que sólo clarea un poco bajo el labio, donde el agua es delgada
      float gr = smoothstep(3.0, 9.0, vW.z), pared = gr * smoothstep(0.0, 5.0, vW.x) * (1.0 - smoothstep(16.0, 26.0, vW.x));
      vec3 agua = luz * (vec3(0.045, 0.085, 0.1) + vec3(0.05, 0.16, 0.145) * cresta * (1.0 - 0.9 * pared) * (0.35 + 0.65 * smoothstep(0.1, 0.7, length(vS + riz * 0.4)))) * (1.0 - 0.45 * pared);
      vec3 col = mix(agua, cie, F * (1.0 - 0.55 * pared));
      float esp = espumaDe(vG, vJ, vH, vR, cerca, a, e, est, man, red);
      esp *= 1.0 - 0.85 * pared; // por la pared sólo baja lo que cae del labio, en hilos que se estiran según rompe
      if (gr > 0.01 && vW.x > -45.0 && vW.x < 16.0) {
        float ro = smoothstep(-62.0, -20.0, uGrande.z), hi = texture2D(tRuido, vec2(vW.y * 0.045 + 0.02 * vW.x, vW.x * 0.02 - uT * 0.05)).g * 0.6 + texture2D(tRuido, vec2(vW.y * 0.16, vW.x * 0.03 - uT * 0.08)).r * 0.4, bo = texture2D(tRuido, vec2(vW.y * 0.013 + 0.2, uT * 0.02)).b, cae = mix(0.6, 5.5, ro) * (0.25 + 2.2 * smoothstep(0.35, 0.75, hi * 0.6 + bo * 0.45));
        float labio = smoothstep(-3.5 - 5.0 * bo, -0.6, vW.x) * (1.0 - smoothstep(cae * 0.45, cae + 0.4, vW.x)), lomo = 0.55 * smoothstep(-45.0, -4.0, vW.x) * (1.0 - smoothstep(-4.0, 0.0, vW.x));
        esp = max(esp, gr * 0.22 * pared * smoothstep(0.8, 1.15, red * 0.8 + hi * 0.6)); esp = max(esp, gr * max(smoothstep(0.98 - 0.72 * labio, 1.36 - 0.62 * labio, red * 0.85 + hi * 0.5), smoothstep(0.62, 0.95, red * 0.8 + est.y * 0.35) * lomo));
      }
      col = conEspuma(col, luz, esp, N, a, e, man);
      // el haz pasa por encima y deja una claridad sobre el agua
      float r = length(vP.xz), lat = abs(vP.x * uHaz.y - vP.z * uHaz.x), an = 3.0 + 0.07 * r, da = (0.012 + 0.09 * esp + 0.05 * F) * exp(-r * 0.004), deja = da * exp(-lat * lat / (an * an)) * smoothstep(20.0, 90.0, r);
      if (uNoche.x > 0.0) { // de noche el ojo se hace a lo oscuro y alcanza a ver lo que alumbra más a los lados y más cerca; pero nunca más de la luz que ese punto ha perdido desde que se entró
        float ab = an * 1.8, mas = da * 2.0 * exp(-lat * lat / (ab * ab)) * smoothstep(8.0, 60.0, r) - deja; deja += uNoche.x * clamp(mas, 0.0, dot(col, vec3(0.3, 0.59, 0.11)) * uNoche.y / (1.0 + 1.95 * uDestello)); }
      col += uHazC * deja;
      vec2 hd = normalize(-V.xz); vec3 hor = bruma(hd) + uHazC * 0.0167 * uNoche.x * pow(max(abs(dot(hd, uHaz)), 0.0), 60.0); /* la bruma encendida del cielo sigue por el agua */ col = mix(col, hor, niebla(dist)); gl_FragColor = vec4(salida(col), 1.0); }`,
  }, { uOla });
  // El anillo se parte en 24 sectores y cuatro bandas; se dibujan los que asoman por alguna ventana (js/vista.js). Desde dentro, por casi todas sólo se ve la banda de lejos
  const na = ANG + 1, ult = radios.length - 1, corte = (r) => radios.findIndex((x) => x > r), CORTES = [0, corte(14), corte(30), corte(100), ult], BANDAS = CORTES.slice(1).map((c, i) => [CORTES[i], c]), SUMA = OLAS.reduce((s, o) => s + o[1], 0), DERIVA = 6.6; // DERIVA: lo que la grande echa el agua hacia delante
  // hasta dónde pueden llevar las olas al agua de un sector: la envolvente de cada vértice con todo lo que se puede correr (H en mar abierto; junto a la roca, el sombreador lo frena)
  const freno = (x, z) => { let d = Math.hypot(x, z) - radioRoca(Math.atan2(z, x)); for (const [a, b, r] of PENAS) d = Math.min(d, Math.hypot(x - a, z - b) - r); const u = Math.min(1, Math.max(0, (d + 1) / 4)); return 0.35 + 0.65 * u * u * (3 - 2 * u); };
  const casco = (q, i0, i1, H, lo, hi) => {
    const m = Math.PI / SECT, an = 2 * m * (q + 0.5), c = Math.cos(an), s = Math.sin(an), v = []; for (let i = i0; i <= i1; i++) for (let j = 0; j <= ANG; j += 3) { const b = 2 * m * j / ANG - m, r = radios[i], h = H * freno(Math.cos(an + b) * r, Math.sin(an + b) * r) + 0.05, x = r * Math.cos(b), y = r * Math.sin(b); v.push([x - h, y - h], [x - h, y + h], [x + h, y - h], [x + h, y + h]); }
    v.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const media = (l) => { const e = []; for (const x of l) { while (e.length > 1 && (e[e.length - 1][0] - e[e.length - 2][0]) * (x[1] - e[e.length - 2][1]) - (e[e.length - 1][1] - e[e.length - 2][1]) * (x[0] - e[e.length - 2][0]) <= 0) e.pop(); e.push(x); } return e.slice(0, -1); }; // envolvente convexa
    const p = [], base = []; for (const [d, k] of [...media(v), ...media(v.reverse())]) { const x = c * d - s * k, z = s * d + c * k; base.push(x, z); for (const y of [lo, hi]) p.push(x, SALA.mar + y, z); } return { puntos: new Float32Array(p), base: new Float32Array(base), lo: SALA.mar + lo, hi: SALA.mar + hi };
  };
  const pos = [], paso = [], ind = [], trozos = [], X = 0.95 * SUMA;
  for (const [i0, i1] of BANDAS) for (let q = 0; q < SECT; q++) {
    const o = paso.length, ini = ind.length;
    for (let i = i0; i <= i1; i++) for (let j = 0; j < na; j++) { const an = 2 * Math.PI * (q + j / ANG) / SECT, k = o + (i - i0) * na + j; pos.push(Math.cos(an) * radios[i], 0, Math.sin(an) * radios[i]); paso.push(Math.max(radios[i] * 2 * Math.PI / (SECT * ANG), (radios[i + 1] ?? radios[i] * 1.036) - radios[i])); if (i > i0 && j) { const a = k - na - 1, b = k - na, c = k - 1; ind.push(a, b, k, a, k, c); } }
    const cascos = [casco(q, i0, i1, X, -1.32 * (SUMA + 3.1), topeDe(1.32 * SUMA, radios[i1])), casco(q, i0, i1, X + DERIVA, -1.32 * (SUMA + 6.1), topeDe(99, radios[i1]))]; trozos.push({ ini, n: ind.length - ini, casco: cascos[0], cascos });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aPaso', new THREE.Float32BufferAttribute(paso, 1)); g.setIndex(new THREE.BufferAttribute(paso.length < 65536 ? new Uint16Array(ind) : new Uint32Array(ind), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, SALA.mar, 0), 1000);
  const o = new Tramos(g, mat, trozos, { orden: 10, nombre: 'mar', max: 12 }); o.alza = ({ x, z, s, a }) => { for (const t of trozos) { const p = t.cascos[0].puntos; let u0 = Infinity, u1 = -Infinity; if (a > 0) for (let i = 0; i < p.length; i += 3) { const u = x * p[i] + z * p[i + 2]; if (u < u0) u0 = u; if (u > u1) u1 = u; } t.casco = t.cascos[u1 > s - 80 && u0 < s + 80 ? 1 : 0]; } }; return o; // alza: por donde pasa la ola grande, el agua puede llegar más arriba
}
