// El cielo: una bóveda que calcula la Tierra en la tarjeta (en radios terrestres, sin mallas: así da igual que esté a un millón de km
// o a 80), su atmósfera, el sol y la Vía Láctea; y las estrellas, en puntos. En la era, la misma bóveda es el cielo de agosto.
import * as THREE from 'three';
import { U, material } from './mundo.js';
import { R } from './viaje.js';

// los ejes de la Tierra vistos desde aquí: el punto de llegada I está arriba (0, 1, 0), a 40° norte; se va hacia el sur
const LAT = 40 * Math.PI / 180;
export const POLO = new THREE.Vector3(0, Math.sin(LAT), Math.cos(LAT)), E0 = new THREE.Vector3(0, Math.cos(LAT), -Math.sin(LAT)), E1 = new THREE.Vector3(1, 0, 0);
// la Vía Láctea: la normal de su plano y dónde está el centro de la galaxia
const G = new THREE.Vector3(-0.45, 0.35, 0.82).normalize(), GC = new THREE.Vector3().crossVectors(G, new THREE.Vector3(0.2, 1, -0.3)).normalize();
// Perseo: de donde vienen. En el espacio está detrás y arriba (de ahí se viene); en la era, al noreste y a media altura
export const RADIANTE = new THREE.Vector3(0, Math.sin(19 * Math.PI / 180), Math.cos(19 * Math.PI / 180)), RADIANTE_ERA = new THREE.Vector3(-0.62, 0.58, -0.53).normalize();

// ---- el planeta, pintado al cargar: color de día con las nubes, y luces de noche ----
function hash(i, j, k, s) { let v = Math.imul(i + 7 * s, 374761393) ^ Math.imul(j + 13, 668265263) ^ Math.imul(k + 101 * s, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }
function ruido3(x, y, z, s) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), c = h * h * (3 - 2 * h), m = (p, q, r) => hash(i + p, j + q, k + r, s);
  const l = (u, v, t) => u + (v - u) * t; return l(l(l(m(0, 0, 0), m(1, 0, 0), a), l(m(0, 1, 0), m(1, 1, 0), a), b), l(l(m(0, 0, 1), m(1, 0, 1), a), l(m(0, 1, 1), m(1, 1, 1), a), b), c);
}
const fbm = (x, y, z, s, o = 5) => { let t = 0, a = 0.5, w = 0; for (let n = 0; n < o; n++) { t += a * ruido3(x, y, z, s + n); w += a; x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return t / w; };
const sobre = (lat, lon) => [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)]; // con I en lat 40, lon 0

export function planeta() {
  const W = 512, H = 256, d = new Uint8Array(W * H * 4), tierra = new Float32Array(W * H), I = sobre(LAT, 0), J = sobre(LAT - 0.13, 0.03), q = (x) => Math.round(Math.sqrt(Math.min(1, Math.max(0, x))) * 255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lat = ((y + 0.5) / H - 0.5) * Math.PI, lon = ((x + 0.5) / W - 0.5) * Math.PI * 2, [a, b, c] = sobre(lat, lon), cerca = a * I[0] + b * I[1] + c * I[2];
    // tierra: ruido, y por si acaso una península bajo el pueblo, con mar al sur
    const t = fbm(a * 1.7 + 3, b * 1.7, c * 1.7, 1) + 0.3 * Math.exp(-(1 - cerca) / 0.02) - 0.25 * Math.exp(-(1 - (a * J[0] + b * J[1] + c * J[2])) / 0.0015), suelo = t > 0.53, i = y * W + x; tierra[i] = t - 0.53;
    const verde = fbm(a * 4, b * 4, c * 4, 9, 3), hielo = Math.abs(lat) > 1.15 + 0.15 * verde;
    let r, g, bl; if (hielo) { r = 0.75; g = 0.78; bl = 0.82; } else if (suelo) { const s = Math.min(1, Math.max(0, verde * 1.6 - 0.45 + Math.abs(lat) * 0.3)); r = 0.36 * (1 - s) + 0.09 * s; g = 0.29 * (1 - s) + 0.15 * s; bl = 0.18 * (1 - s) + 0.06 * s; } else { const k = Math.max(0, 1 + (t - 0.53) * 9); r = 0.01 + 0.02 * k; g = 0.04 + 0.05 * k; bl = 0.11 + 0.07 * k; }
    const nube = Math.min(1, Math.max(0, (fbm(a * 2.6 + 9, b * 5.2, c * 2.6, 21) - 0.5) * 4.2)) * (1 - 0.5 * Math.exp(-(1 - cerca) / 0.003)); // sobre el pueblo, poca nube
    d.set([q(r), q(g), q(bl), Math.round(nube * 255)], i * 4);
  }
  const dia = new THREE.DataTexture(d, W, H); dia.colorSpace = THREE.NoColorSpace; dia.wrapS = THREE.RepeatWrapping; dia.magFilter = THREE.LinearFilter; dia.minFilter = THREE.LinearMipmapLinearFilter; dia.generateMipmaps = true; dia.needsUpdate = true;
  // luces: ciudades donde hay tierra y gente, más pueblos alrededor de I
  const NW = 2048, NH = 1024, lienzo = Object.assign(document.createElement('canvas'), { width: NW, height: NH }), x = lienzo.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, NW, NH); x.globalCompositeOperation = 'lighter';
  const en = (lat, lon) => tierra[Math.min(H - 1, Math.max(0, Math.floor((lat / Math.PI + 0.5) * H))) * W + ((Math.floor((lon / (Math.PI * 2) + 0.5) * W) % W) + W) % W];
  const luz = (lat, lon, r, a) => { const px = (lon / (Math.PI * 2) + 0.5) * NW, py = (0.5 - lat / Math.PI) * NH; x.fillStyle = `rgba(255,255,255,${a})`; x.beginPath(); x.ellipse(px, py, r / Math.max(0.2, Math.cos(lat)), r, 0, 0, 7); x.fill(); };
  let s = 12345; const azar = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let n = 0; n < 26000; n++) { const lat = Math.asin(2 * azar() - 1), lon = (azar() - 0.5) * Math.PI * 2; if (Math.abs(lat) > 1.1 || en(lat, lon) < 0.005) continue; const [a, b, c] = sobre(lat, lon), gente = fbm(a * 5 + 2, b * 5, c * 5, 33, 3); if (azar() > Math.pow(gente, 3) * 3) continue; const k = azar(); luz(lat, lon, k > 0.985 ? 2.8 : k > 0.9 ? 1.5 : 0.85, k > 0.985 ? 0.95 : 0.7); }
  for (let n = 0; n < 500; n++) { const lat = LAT + (azar() - 0.5) * 0.26, lon = (azar() - 0.5) * 0.34; if (en(lat, lon) < 0.005) continue; luz(lat, lon, azar() > 0.93 ? 1.2 : 0.6, 0.45); }
  // las luces, un pelín difuminadas; y aparte, muy difuminadas, dónde vive gente: de cerca, ahí salen los pueblos
  const suave = (w, h, r) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), k = c.getContext('2d'); k.filter = `blur(${r}px)`; k.drawImage(lienzo, 0, 0, w, h); return c; };
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
  return { dia, noche: tex(suave(NW, NH, 0.8)), gente: tex(suave(512, 256, 2)) };
}

export const LACTEA = /* glsl */`
uniform vec3 uG, uGC;
// ruido sobre la esfera sin costuras ni rayas: tres proyecciones, cada una pesa según hacia dónde se mira
float esfera(vec3 v, float e, vec4 m){ vec3 w = abs(v) * abs(v); w /= w.x + w.y + w.z; return dot(texture2D(tRuido, v.yz * e), m) * w.x + dot(texture2D(tRuido, v.zx * e + 0.3), m) * w.y + dot(texture2D(tRuido, v.xy * e + 0.6), m) * w.z; }
vec3 lactea(vec3 v){
  float g = dot(v, uG), banda = exp(-g * g / 0.03); if (banda < 0.004) return vec3(0.0); // fuera de la banda no hace falta leer nada
  float n = esfera(v, 1.2, vec4(1.0, 0.0, 0.0, 0.0)) * esfera(v, 2.3, vec4(0.0, 1.0, 0.0, 0.0)) * 3.0, ce = max(dot(v, uGC), 0.0);
  float polvo = smoothstep(0.45, 0.62, esfera(v, 1.8, vec4(0.0, 0.0, 1.0, 0.0))) * exp(-g * g / 0.004);
  float fino = esfera(v, 7.0, vec4(0.0, 0.0, 0.0, 1.0)) * esfera(v, 11.0, vec4(1.0, 0.0, 0.0, 0.0)) * 3.5;
  return vec3(0.62, 0.64, 0.78) * banda * (0.035 + pow(n * fino, 1.6) * 0.9) * 0.07 * (1.0 + 2.5 * pow(ce, 6.0)) * (1.0 - 0.75 * polvo);
}`;

export class Cielo {
  constructor(tex) {
    Object.assign(U, { uO: { value: new THREE.Vector3(0, 50, 0) }, uVe: { value: 0 }, uPolo: { value: POLO }, uE0: { value: E0 }, uE1: { value: E1 }, uG: { value: G }, uGC: { value: GC }, tDia: { value: tex.dia }, tNoche: { value: tex.noche }, tGente: { value: tex.gente }, uCerca: { value: 0 } });
    this.malla = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), material({ depthWrite: false, depthTest: false, side: THREE.BackSide,
      vert: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * (viewMatrix * (modelMatrix * vec4(position, 1.0))); }',
      frag: LACTEA + /* glsl */`
uniform vec3 uO, uPolo, uE0, uE1; uniform float uVe, uCerca; uniform sampler2D tDia, tNoche, tGente; varying vec3 vD;
vec3 aire(float sol){ return vec3(0.26, 0.52, 1.1) * smoothstep(-0.25, 0.35, sol) + vec3(1.2, 0.42, 0.1) * exp(-pow((sol + 0.04) / 0.13, 2.0)); }
vec3 bruma(float sol){ return vec3(0.22, 0.45, 1.0) * smoothstep(-0.1, 0.3, sol) + vec3(0.9, 0.35, 0.1) * 0.35 * exp(-pow((sol + 0.02) / 0.07, 2.0)); }
vec3 espacio(vec3 v){
  float cs = dot(v, uSol); vec3 c = lactea(v);
  float r = length(uO), b = dot(uO, v); vec3 cr = cross(uO, v); float d2 = dot(cr, cr);
  if (uVe < 0.5) return c + vec3(1.0, 0.92, 0.8) * (smoothstep(0.999986, 0.999990, cs) * 40.0 + 0.6 * exp((cs - 1.0) * 900.0) + 0.04 * exp((cs - 1.0) * 40.0));
  // donde corta el rayo la esfera de radio 1; d2 con producto vectorial para no perder precisión de lejos
  float disco = 1.0 - d2, t = -b - sqrt(max(disco, 0.0)); vec3 n = normalize(uO + v * max(t, 0.0));
  float lat = asin(clamp(dot(n, uPolo), -1.0, 1.0)), lon = atan(dot(n, uE1), dot(n, uE0)); vec2 uv = vec2(lon / 6.28318 + 0.5, lat / 3.14159 + 0.5), uw = vec2(fract(uv.x + 0.5), uv.y);
  vec2 dx = dFdx(uv), dy = dFdy(uv), dx2 = dFdx(uw), dy2 = dFdy(uw); if (abs(dx2.x) + abs(dy2.x) < abs(dx.x) + abs(dy.x)) { dx.x = dx2.x; dy.x = dy2.x; } // sin costura en la línea de cambio de fecha
  // las texturas, sólo donde se ve la Tierra: los gradientes van calculados fuera, que dentro del if no valen
  vec4 dd = vec4(0.0); float luces = 0.0, gente = 0.0; if (disco > -0.02 && b < 0.0) { dd = textureGrad(tDia, uv, dx, dy); luces = textureGrad(tNoche, uv, dx, dy).r; gente = textureGrad(tGente, uv, dx, dy).r; }
  // pueblos de cerca: en km sobre el plano de I, sin aliasing gracias a fwidth
  vec2 km = mat2(0.8, -0.6, 0.6, 0.8) * n.xz * ${R.toFixed(1)}; vec2 ce = floor(km / 3.5), f = km / 3.5 - ce - 0.5 - (vec2(h21(ce), h21(ce + 7.1)) - 0.5) * 0.85; float pie = max(fwidth(km.x) + fwidth(km.y), 1e-4) / 3.5, tam = 0.05 + 0.08 * h21(ce + 3.3), ef = max(tam, pie);
  float pueblos = uCerca * step(0.86, h21(ce + 1.7)) * (tam * tam) / (ef * ef) * exp(-dot(f, f) / (ef * ef)) * smoothstep(0.015, 0.09, gente) * (1.0 + 2.0 * h21(ce + 9.2));
  float mu = dot(n, uSol), dia = smoothstep(-0.05, 0.12, mu), nube = dd.a; vec3 alb = dd.rgb * dd.rgb;
  vec3 s = mix(alb, vec3(0.8, 0.82, 0.86), nube) * (max(mu, 0.0) * 2.0 + 0.02) + vec3(0.55, 0.2, 0.05) * exp(-pow(mu / 0.05, 2.0)) * 0.06 * (0.4 + nube);
  s += vec3(1.0, 0.6, 0.27) * (luces * 1.3 * (1.0 - 0.9 * uCerca) + pueblos) * (1.0 - dia) * (1.0 - 0.75 * nube); // de cerca, la textura es borrosa: mandan los pueblos
  float rim = pow(1.0 - max(dot(n, -v), 0.0), 3.0); s = mix(s, bruma(mu), rim * 0.6 * smoothstep(-0.12, 0.08, mu)); s += bruma(mu) * 0.05 * max(mu + 0.05, 0.0);
  // la atmósfera por fuera del disco: según lo cerca que pasa el rayo de la superficie
  bool fuera = disco <= 0.0 || b > 0.0; float dmin = b < 0.0 ? sqrt(d2) : r, hmin = dmin - 1.0; vec3 pc = b < 0.0 ? uO - v * b : uO; float sol = dot(normalize(pc), uSol);
  vec3 halo = aire(sol) * exp(-max(hmin, 0.0) / 0.0024) * 1.2 + vec3(0.2, 0.85, 0.3) * 0.05 * exp(-pow((hmin - 0.0148) / 0.0007, 2.0)) * (1.0 - smoothstep(-0.2, 0.1, sol)) * exp(-max(b, 0.0) / (r * 0.03)); // desde dentro de la capa, sólo junto al horizonte
  float k = smoothstep(0.0, max(fwidth(disco) * 1.5, 1e-6), disco) * step(b, 0.0);
  vec3 sol0 = vec3(1.0, 0.92, 0.8) * (smoothstep(0.999986, 0.999990, cs) * 40.0 + 0.6 * exp((cs - 1.0) * 900.0) + 0.04 * exp((cs - 1.0) * 40.0));
  c = mix(c + sol0, s, k) + (fuera ? halo : vec3(0.0));
  // de muy lejos, un puntito azul
  float ar = 1.0 / r, ang = acos(clamp(dot(v, -uO / r), -1.0, 1.0)); c += vec3(0.45, 0.65, 1.0) * 1.6 * exp(-pow(ang / 0.004, 2.0)) * smoothstep(0.006, 0.0006, ar) * min(1.0, ar / 0.0004);
  return c;
}
vec3 noche(vec3 v){
  float y = v.y; vec3 c = mix(vec3(0.014, 0.019, 0.04), vec3(0.002, 0.003, 0.010), smoothstep(0.0, 0.7, y));
  vec2 h = normalize(v.xz + vec2(1e-5)); float hacia = max(-h.y, 0.0); c += vec3(0.10, 0.055, 0.02) * exp(-max(y, 0.0) / 0.07) * (0.25 + 0.75 * hacia * hacia); // el resplandor del pueblo
  c += vec3(0.012, 0.022, 0.05) * exp(-max(y, 0.0) / 0.2) * max(h.x, 0.0); // por el este, lejísimos, ya clarea
  c += lactea(transpose(uCielo) * v) * smoothstep(-0.02, 0.3, y);
  return y < 0.0 ? vec3(0.006, 0.007, 0.012) : c;
}
void main(){ vec3 v = normalize(vD); gl_FragColor = vec4(revela(uEra > 0.5 ? noche(v) : espacio(v)), 1.0); }` }));
    this.malla.frustumCulled = false; this.malla.renderOrder = -10; this.malla.name = 'cielo';
    this.estrellas = estrellas();
  }
  /** p: dónde se está respecto al centro de la Tierra, en km. */
  pon(p, ve) { U.uO.value.set(p[0] / R, p[1] / R, p[2] / R); const l = U.uO.value.length(); if (l > 3000) U.uO.value.multiplyScalar(3000 / l); U.uVe.value = ve; U.uCerca.value = THREE.MathUtils.smoothstep(1.2, 1.03, l); }
}

/** Unas 6.000 estrellas, más apretadas por la Vía Láctea. Se apagan detrás de la Tierra y, en la era, bajo el horizonte. */
function estrellas() {
  const N = 6500, P = new Float32Array(N * 3), C = new Float32Array(N * 4), v = new THREE.Vector3(), t = new THREE.Vector3(); let s = 777; const azar = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < N; i++) {
    v.set(azar() * 2 - 1, azar() * 2 - 1, azar() * 2 - 1); if (v.lengthSq() > 1 || v.lengthSq() < 0.01) { i--; continue; } v.normalize();
    if (i % 3 === 0) { t.copy(G).multiplyScalar(v.dot(G) * 0.88); v.sub(t).normalize(); } // un tercio, hacia el plano de la galaxia
    v.multiplyScalar(3600); P.set([v.x, v.y, v.z], i * 3); const m = Math.pow(azar(), 9), k = azar(); C.set([0.75 + 0.3 * k, 0.8 + 0.12 * k, 1.15 - 0.4 * k, 0.12 + 2.6 * m + 0.1 * azar()], i * 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4));
  const m = material({ propios: {}, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vert: /* glsl */`uniform vec3 uO; uniform float uVe; attribute vec4 aC; varying vec3 vC;
    float hh(float x){ return fract(sin(x) * 43758.5453); }
    void main(){
      vec3 d = normalize(uEra > 0.5 ? uCielo * position : position); float b = dot(uO, d); vec3 cr = cross(uO, d); float tapa = uEra > 0.5 ? smoothstep(0.0, 0.12, d.y) : (uVe > 0.5 && dot(cr, cr) < 1.012 && b < 0.0 ? 0.0 : 1.0);
      float bri = aC.w * tapa * (uEra > 0.5 ? 0.75 + 0.25 * sin(uT * (7.0 + 9.0 * hh(position.x)) + position.z) : 1.0); vC = aC.rgb * min(bri, 1.0) * 0.9;
      gl_PointSize = tapa > 0.0 ? 1.4 + 1.6 * sqrt(bri) : 0.0; gl_Position = projectionMatrix * (viewMatrix * vec4(d * 3600.0 + cameraPosition, 1.0));
    }`,
    frag: 'varying vec3 vC; void main(){ vec2 p = gl_PointCoord - 0.5; gl_FragColor = vec4(vC * smoothstep(0.5, 0.15, length(p)), 1.0); }' });
  // uO y compañía son los del cielo: se enlazan al crear el Cielo, que va antes
  Object.assign(m.uniforms, { uO: U.uO, uVe: U.uVe }); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -9; p.name = 'estrellas'; return p;
}
