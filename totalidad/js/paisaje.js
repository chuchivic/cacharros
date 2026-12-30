// El cerro sobre Tarifa y lo que se ve: el Estrecho, África enfrente (Yebel Musa, Ceuta, Tánger y el Rif), Gibraltar, el Atlántico
// por el oeste y, detrás, las lomas con molinos. Un olivo cerca, cuya sombra se calcula en el sombreador del suelo: ahí salen las
// medias lunas (cada hueco entre las hojas es una cámara oscura) y las bandas de sombra. Lejos, el suelo se acerca a la cámara sin
// cambiar de dirección: se ve igual y cabe en el plano lejano.
import * as THREE from 'three';
import { U, material, aEscena, aMapa } from './mundo.js';
import { Obra, solido } from './obra.js';
import { RADIO, AUMENTO } from './viaje.js';

const ALTO0 = 300, R = 6371000; // m sobre el mar donde se sienta quien mira; radio de la Tierra
// las costas, en km al este y al norte del cerro (36,04° N, 5,55° O), de oeste a este
const ESPAÑA = [[-70, 22], [-43, 15], [-33.3, 16.6], [-27, 11], [-19.8, 5.5], [-15.3, 2.2], [-9, -1.2], [-5.4, -4.4], [-4.5, -3.3], [-1, -2.4], [4.5, -1.1], [8.5, 1.5], [11.3, 4.1], [9.9, 10], [13.5, 15.5], [16.5, 14], [18, 13.3], [18.4, 7.8], [18.9, 11], [25.2, 26.7], [36, 42], [80, 60], [80, 220], [-70, 220]];
const AFRICA = [[-70, -26], [-33.4, -27.8], [-23.4, -29], [-18, -25.5], [-9, -22.5], [-0.9, -21], [6.3, -14.4], [11.7, -15], [16.2, -13.9], [20, -15.6], [24.3, -16.7], [21.5, -18.2], [19.8, -26.7], [24.3, -40], [40, -71], [80, -110], [80, -220], [-70, -220]];
export const SITIOS = { musa: [12.6, -15.5], ceuta: [22.5, -16.7], tanger: [-23.4, -30], gibraltar: [18.6, 9.5], tarifa: [-4.6, -3.6], trafalgar: [-43, 15] };

// ruido en JS, para el relieve
function hash(i, j, s) { let v = Math.imul(i + 7 * s, 374761393) ^ Math.imul(j + 13, 668265263) ^ Math.imul(s + 101, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }
function ruido(x, y, s) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), m = (p, q) => hash(i + p, j + q, s); return (m(0, 0) * (1 - a) + m(1, 0) * a) * (1 - b) + (m(0, 1) * (1 - a) + m(1, 1) * a) * b; }
const fbm = (x, y, s, o = 5) => { let t = 0, a = 0.5, w = 0; for (let n = 0; n < o; n++) { t += a * ruido(x, y, s + n); w += a; x *= 2.07; y *= 2.07; a *= 0.5; } return t / w; };
/** Distancia (km) a la costa del polígono: positiva dentro de la tierra. */
function dentro(pol, x, y) {
  let d = Infinity, en = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const [ax, ay] = pol[j], [bx, by] = pol[i]; if ((by > y) !== (ay > y) && x < (ax - bx) * (y - by) / (ay - by) + bx) en = !en;
    const ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); d = Math.min(d, Math.hypot(x - ax - t * ex, y - ay - t * ey));
  } return en ? d : -d;
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** La altura sobre el mar (m) en el punto del mapa (km), si es agua y la distancia a la costa (km, positiva en tierra). */
function suelo(e, n) {
  const es = dentro(ESPAÑA, e, n), af = dentro(AFRICA, e, n);
  if (es > 0) { const r = Math.hypot(e, n), base = Math.pow(sm(0, 2.2, es), 0.8) * (140 + 520 * fbm(e * 0.18 + 3, n * 0.18, 1) * sm(1, 9, es)) + 250 * sm(4, 14, n) * fbm(e * 0.1, n * 0.1, 5);
    const gib = 380 * Math.exp(-(((e - 18.6) / 0.5) ** 2 + ((n - 9.5) / 2.0) ** 2)); // el Peñón
    // el cerro: hacia el sur-sureste la ladera cae enseguida y cada vez menos (así se ve la costa); hacia el norte sigue la loma
    const sur = sm(-0.1, 0.75, (e * 0.259 - n * 0.966) / Math.max(r, 1e-3)), cerro = ALTO0 - sur * 300 * (1 - Math.exp(-r / 1.4)) - (1 - sur) * 70 * (1 - Math.exp(-r / 1.5));
    return [Math.max(3, base + (cerro - base) * Math.exp(-((r / 2.6) ** 2))) + gib + 18 * (fbm(e * 3, n * 3, 9) - 0.5) * sm(0.05, 0.4, r), false, es]; }
  if (af > 0) { const musa = 820 * Math.exp(-(((e - 12.6) / 2.4) ** 2 + ((n + 15.8) / 1.8) ** 2)), rif = 2300 * sm(4, 30, af) * fbm(e * 0.09 + 7, n * 0.09, 3) * (0.6 + 0.4 * sm(-60, -30, -n));
    return [3 + Math.pow(sm(0, 1.8, af), 0.8) * (120 + 380 * fbm(e * 0.2, n * 0.2 + 4, 2)) + musa + rif, false, af]; }
  return [-12, true, Math.max(es, af)]; // el mar, algo hundido; la costa la marca la distancia a ella, que se interpola sin escalones
}
/** La altura (m) del suelo en la escena: 0 donde se sienta quien mira, con la curvatura de la Tierra. */
export function alto(x, z) { const r = Math.hypot(x, z), [e, n] = aMapa(x, z), [h, agua, costa] = suelo(e, n), llano = Math.exp(-((r / 6) ** 2)); return [(1 - llano) * (h - ALTO0) - r * r / (2 * R) + llano * 0.02 * Math.sin(x * 1.7) * Math.cos(z * 1.3), agua, costa]; }

// lo lejano, más cerca y en la misma dirección: así cabe en el plano lejano y se ve igual
export const ACERCA = /* glsl */`vec3 acerca(vec3 p){ vec3 d = p - cameraPosition; float r = length(d); if (r < 2500.0) return p; float r2 = 2500.0 + 7000.0 * (1.0 - exp(-(r - 2500.0) / 40000.0)); return cameraPosition + d * (r2 / r); }`;

function terreno() {
  const AN = 120, SE = 400, P = [], A = [], I = []; for (let i = 0; i <= AN; i++) { const r = i === 0 ? 0 : 0.5 * Math.pow(160000 / 0.5, (i - 1) / (AN - 1)); for (let j = 0; j < SE; j++) { const a = j / SE * Math.PI * 2, x = Math.sin(a) * r, z = -Math.cos(a) * r, [y, , costa] = alto(x, z); P.push(x, y, z); A.push(Math.max(-5, Math.min(5, costa))); } }
  for (let i = 0; i < AN; i++) for (let j = 0; j < SE; j++) { const a = i * SE + j, b = i * SE + (j + 1) % SE, c = a + SE, d = b + SE; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAgua', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7); return g;
}

// el olivo: el tronco retorcido y la copa en bolas. Las mismas bolas hacen su sombra en el suelo
const OLIVO = [2.3, -2.7]; // m: delante, a la derecha
function olivo() {
  const o = new Obra(), T = 0x5b4a3a, x0 = OLIVO[0], z0 = OLIVO[1], bolas = [];
  o.barra([x0, -0.3, z0], [x0 + 0.15, 0.7, z0 - 0.05], 0.16, { color: T }, 9).barra([x0 + 0.15, 0.7, z0 - 0.05], [x0 - 0.25, 1.35, z0 + 0.1], 0.12, { color: T }, 9).barra([x0 + 0.15, 0.7, z0 - 0.05], [x0 + 0.55, 1.45, z0 - 0.2], 0.11, { color: T }, 9).barra([x0 - 0.25, 1.35, z0 + 0.1], [x0 - 0.5, 1.9, z0 + 0.3], 0.08, { color: T }, 8).barra([x0 + 0.55, 1.45, z0 - 0.2], [x0 + 0.8, 2.0, z0 - 0.1], 0.07, { color: T }, 8);
  let s = 11; const az = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + az(), r = i < 4 ? 0.35 * az() : 0.7 + 0.8 * az(), b = [x0 + Math.cos(a) * r * 1.15, 1.75 + 0.6 * az() + (i < 4 ? 0.5 : 0), z0 + Math.sin(a) * r, 0.5 + 0.3 * az()]; bolas.push(b); o.bola(b[3], { en: b.slice(0, 3), escala: [1, 0.62, 1], tono: (v) => (v.y > 0.15 ? 0x9aa58a : v.y > -0.1 ? 0x7f8b6c : 0x5d6650) }, 12); for (let k = 0; k < 5; k++) { const c = [b[0] + (az() - 0.5) * b[3] * 1.6, b[1] + (az() - 0.3) * b[3] * 0.7, b[2] + (az() - 0.5) * b[3] * 1.6]; o.bola(b[3] * (0.3 + 0.2 * az()), { en: c, escala: [1, 0.7, 1], tono: (v) => (v.y > 0 ? 0xa3ad94 : 0x6c7759) }, 7); } }
  bolas.push([x0 + 0.1, 0.9, z0, 0.2], [x0 + 0.05, 0.4, z0, 0.2]); // el tronco, para la sombra
  const y0 = alto(x0, z0)[0], g = o.geometria().translate(0, y0, 0); for (const b of bolas) b[1] += y0; // asentado en la ladera
  return { malla: new THREE.Mesh(g, solido({ brillo: 0.08 })), bolas };
}
function silla() { // de camping, de lona azul: se ve al mirar abajo
  const o = new Obra(), T = 0x9aa3a8, V = 0x2c4f7a, r = 0.012;
  for (const x of [-1, 1]) { o.barra([x * 0.27, 0, -0.28], [x * 0.25, 0.42, 0.18], r, { color: T }).barra([x * 0.27, 0, 0.22], [x * 0.25, 0.42, -0.25], r, { color: T }).barra([x * 0.25, 0.62, -0.22], [x * 0.25, 0.62, 0.2], r * 1.4, { color: 0x222a2e }).barra([x * 0.25, 0.42, -0.22], [x * 0.25, 0.62, -0.22], r, { color: T }).barra([x * 0.25, 0.42, 0.2], [x * 0.25, 0.95, 0.27], r, { color: T }); }
  o.blanda(0.5, 0.025, 0.42, 0.01, { en: [0, 0.4, 0], color: V }, 2).blanda(0.5, 0.5, 0.02, 0.01, { en: [0, 0.68, 0.24], giro: [-0.15, 0, 0], color: V }, 2);
  o.blanda(0.16, 0.24, 0.1, 0.03, { en: [0.45, 0.12, -0.15], giro: [0, 0.4, 0], color: 0x2f6fb0 }, 3).tubo(0.04, 0.04, 0.2, { en: [0.38, 0.1, 0.12], color: 0xd8dde0 }); // una mochila y una botella de agua
  return new THREE.Mesh(o.geometria(), solido({ brillo: 0.2 }));
}
// los molinos de las lomas de Tarifa: torres fijas y aspas que giran despacio
const MOLINOS = [[-3, 2.5], [-2.4, 2.9], [-1.8, 3.2], [-1.1, 3.5], [-0.4, 3.8], [0.4, 4.0], [1.2, 4.1], [-5, 1.5], [-5.8, 1.0], [-6.5, 0.6], [2.5, 5], [3.3, 5.4], [-8, 3.5], [-8.6, 3.9]];
function molinos() {
  const torre = new THREE.CylinderGeometry(1.2, 2.2, 62, 8).translate(0, 31, 0), gond = new THREE.BoxGeometry(3, 3, 8).translate(0, 63, 0), t = mergeado([torre, gond]);
  const asp = []; for (let k = 0; k < 3; k++) asp.push(new THREE.BoxGeometry(1.4, 26, 0.4).translate(0, 14, 0).rotateZ(k * Math.PI * 2 / 3)); const a = mergeado(asp);
  const mat = material({ vert: `${ACERCA} varying vec3 vN, vW; void main(){ vec4 q = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = q.xyz; vN = mat3(modelMatrix * instanceMatrix) * normal; gl_Position = projectionMatrix * (viewMatrix * vec4(acerca(q.xyz), 1.0)); }`,
    frag: 'varying vec3 vN, vW; void main(){ vec3 n = normalize(vN); float s = luzEn(vW.xz * 0.001); vec3 c = vec3(0.82, 0.84, 0.85) * luz(n, s); float d = length(vW.xz); c = mix(c, vec3(0.62, 0.70, 0.82) * (0.15 + 0.85 * s), 1.0 - exp(-d / 9000.0)); gl_FragColor = vec4(revela(c), 1.0); }' });
  const T = new THREE.InstancedMesh(t, mat, MOLINOS.length), A = new THREE.InstancedMesh(a, mat, MOLINOS.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sitio = [];
  MOLINOS.forEach(([E, N], i) => { const [x, z] = aEscena(E, N), [y] = alto(x, z), giro = Math.atan2(x, z) + 0.6; sitio.push({ p: new THREE.Vector3(x, y, z), giro, f: 0.9 + 0.3 * hash(i, 3, 7), a0: i }); T.setMatrixAt(i, m.compose(new THREE.Vector3(x, y - 2, z), q.setFromEuler(e.set(0, giro, 0)), new THREE.Vector3(1, 1, 1))); });
  T.frustumCulled = A.frustumCulled = false; const g = new THREE.Group(); g.add(T, A);
  return { grupo: g, actualiza(t) { MOLINOS.forEach((_, i) => { const S = sitio[i], p = S.p.clone().add(new THREE.Vector3(Math.sin(S.giro) * 4.2, 61, Math.cos(S.giro) * 4.2)); A.setMatrixAt(i, m.compose(p, q.setFromEuler(e.set(0, S.giro, t * 1.6 * S.f + S.a0, 'YXZ')), new THREE.Vector3(1, 1, 1))); }); A.instanceMatrix.needsUpdate = true; } };
}
function mergeado(gs) { // junta geometrías sin índice
  const P = [], N = []; for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}

export class Paisaje {
  constructor() {
    this.grupo = new THREE.Group(); this.grupo.name = 'paisaje';
    const O = olivo(), copa = O.bolas.map((b) => new THREE.Vector4(...b)); while (copa.length < 16) copa.push(new THREE.Vector4(0, -50, 0, 0.01));
    // la imagen del sol en el suelo por cada hueco: qué punto del sol (en radios, derecha y arriba) cae en cada sitio del suelo, a 1 m de altura
    const s = U.uSol.value, e1 = U.uE1.value, e2 = U.uE2.value, rad = U.uRadio.value, g = (d) => { const k = d.clone().sub(s.clone().multiplyScalar(d.y / s.y)).multiplyScalar(-rad / s.y); return [k.x, k.z]; }, [a, c] = g(e1), [b, d] = g(e2), det = a * d - b * c;
    Object.assign(U, { uCopa: { value: copa }, uInvG: { value: new THREE.Matrix2().set(d / det, -b / det, -c / det, a / det) }, uBlur: { value: 0.009 }, uBandas: { value: 0 }, uBandasD: { value: new THREE.Vector2(0.8, 0.6) } });
    this.suelo = new THREE.Mesh(terreno(), material({
      vert: `${ACERCA} attribute float aAgua; varying vec3 vN, vW; varying float vAgua; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = normal; vAgua = aAgua; gl_Position = projectionMatrix * (viewMatrix * vec4(acerca(q.xyz), 1.0)); }`,
      frag: /* glsl */`
uniform vec4 uCopa[16]; uniform mat2 uInvG; uniform float uBlur, uBandas, uK, uRadio; uniform vec2 uLuna, uBandasD; varying vec3 vN, vW; varying float vAgua;
// la sombra del olivo y de las piedras: el rayo hacia el sol contra las bolas. Devuelve [luz que pasa, si es copa]
vec2 sombra(vec3 p){ float l = 1.0, copa = 0.0; for (int i = 0; i < 16; i++){ vec4 b = uCopa[i]; vec3 oc = b.xyz - p; float t = dot(oc, uSol); if (t <= 0.0) continue; float d = sqrt(max(dot(oc, oc) - t * t, 0.0)) - b.w, w = max(t * uBlur, 0.004), s = smoothstep(-w, w, d); if (i < 13) { copa = max(copa, 1.0 - s); s = mix(1.0, s, 0.93); } l = min(l, s); } return vec2(l, copa); }
// una media luna: lo que queda del sol en esa imagen (q en radios solares)
float mordido(vec2 q, float a){ float r = length(q), m = length(q - uLuna); return smoothstep(1.0 + a, 1.0 - a, r) * smoothstep(uK - a, uK + a, m); }
void main(){
  vec3 n = normalize(vN); float d = length(vW.xz); vec2 k = vW.xz * 0.001; float L = luzEn(k), sol = L, nivel = vW.y + 300.0 + dot(vW.xz, vW.xz) / 12742000.0; bool agua = vAgua < 0.0;
  float a = texture2D(tRuido, vW.xz * 0.11).r, b = texture2D(tRuido, vW.xz * 0.0011).g, f = texture2D(tRuido, vW.xz * 0.9).b, cerca = 1.0 - smoothstep(10.0, 60.0, d);
  vec3 c;
  if (agua) { // el mar: hondo, con el cielo reflejado según se mire de lado, y brillos de sol
    vec3 v = normalize(vW - cameraPosition), w = normalize(vec3((texture2D(tRuido, vW.xz * 0.004 + uT * 0.003).rg - 0.5) * 0.25, 1.0).xzy); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-v, w), 0.0), 5.0);
    c = vec3(0.02, 0.07, 0.13) * (uAmb * 0.8 + 0.4 * L) + mix(vec3(0.6, 0.7, 0.85), vec3(1.2, 0.6, 0.3), (1.0 - smoothstep(0.0, 0.5, luzEn(vec2(0.0))))) * fr * L * 0.9;
    c += solC() * uSolC * pow(max(dot(reflect(v, w), uSol), 0.0), 300.0) * 6.0 * L * uVis;
  } else {
    // tierra: lejos, monte bajo y pardo; cerca, hierba seca de agosto con piedras
    c = mix(vec3(0.27, 0.25, 0.15), vec3(0.36, 0.33, 0.22), b) * (0.7 + 0.5 * a);
    c = mix(c, mix(vec3(0.62, 0.50, 0.29), vec3(0.48, 0.42, 0.30), smoothstep(0.4, 0.7, a)) * (0.75 + 0.4 * f), cerca);
    c = mix(c, vec3(0.46, 0.44, 0.40), smoothstep(0.62, 0.7, f) * cerca * 0.8);
    if (d < 32.0) { // cerca: la sombra del olivo con las medias lunas, y las bandas
      vec2 s = sombra(vW); sol *= s.x;
      if (s.y > 0.2) { vec2 cel = floor(vW.xz / 0.24), cen = (cel + 0.5 + (vec2(h21(cel), h21(cel + 4.7)) - 0.5) * 0.45) * 0.24; float hay = step(h21(cel + 9.1), 0.42), h = 1.6 + 1.3 * h21(cel + 2.3);
        vec2 q = uInvG * (vW.xz - cen) / h; float px = (length(uInvG[0]) + length(uInvG[1])) * 0.5 * (fwidth(vW.x) + fwidth(vW.z)) / h; sol += L * 0.85 * hay * mordido(q, max(px, 0.02)) * smoothstep(0.2, 0.6, s.y); }
      float ba = texture2D(tRuido, vW.xz * 0.05 + uT * 0.02).r * 6.0, bb = sin(dot(vW.xz, uBandasD) * 12.0 - uT * 16.0 + ba) * sin(dot(vW.xz, vec2(-uBandasD.y, uBandasD.x)) * 3.0 + uT * 2.0 + ba * 0.5);
      float fin = fwidth(dot(vW.xz, uBandasD)) * 12.0; sol *= 1.0 + 0.3 * uBandas * bb * (1.0 - smoothstep(4.0, 9.0, d)) * (1.0 - smoothstep(0.6, 1.6, fin)); // sin muaré: se apagan donde el píxel ya no las ve
    }
  }
  c *= agua ? vec3(1.0) : luz(n, sol);
  // lejos, la calima del Estrecho: azulada de día, y de los colores del ocaso si la sombra está aquí
  float lejos = 1.0 - exp(-d / 26000.0), aqui = luzEn(vec2(0.0)); vec3 cal = mix(vec3(0.64, 0.72, 0.84), vec3(1.0, 0.55, 0.26), (1.0 - smoothstep(0.0, 0.5, aqui)) * smoothstep(0.1, 0.4, L)) * (0.08 + 0.92 * L);
  c = mix(c, cal, lejos * 0.85);
  gl_FragColor = vec4(revela(c), 1.0);
}` }));
    this.suelo.frustumCulled = false; this.suelo.name = 'suelo';
    this.olivo = O.malla; this.silla = silla(); this.molinos = molinos();
    this.grupo.add(this.suelo, this.olivo, this.silla, this.molinos.grupo);
  }
  /** t: s; vis: lo que queda del sol; bandas: 0 a 1. Las sombras se afilan cuando el sol es un hilo. */
  actualiza(t, vis, bandas) { U.uBlur.value = RADIO * Math.PI / 180 / AUMENTO * (0.15 + 0.85 * Math.sqrt(vis)); U.uBandas.value = bandas; this.molinos.actualiza(t); }
}
export { OLIVO };
