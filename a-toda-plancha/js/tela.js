// La sábana: una malla para el suelo y las paredes, y otra para el techo que baja al correr. Las dos están quietas alrededor de
// quien va sentado; el sombreador les da la forma según lo recorrido. Los puntos están muy juntos cerca y muy separados lejos.
import * as THREE from 'three';
import { material, CURVA, NIVEL } from './mundo.js';

const largo = () => { const z = []; for (let i = 46; i > 0; i--) z.push(6.6 * (Math.exp(0.0866 * i) - 1)); for (let i = 0; i <= 112; i++) z.push(-6.6 * (Math.exp(0.053 * i) - 1)); return z; };
function malla(u, z) {
  const p = new Float32Array(u.length * z.length * 3), I = []; z.forEach((b, j) => u.forEach((a, i) => p.set([a, 0, b], (j * u.length + i) * 3)));
  for (let j = 0; j < z.length - 1; j++) for (let i = 0; i < u.length - 1; i++) { const a = j * u.length + i, b = a + u.length; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(I); return g;
}

// `u` recorre la tela de lado a lado: hasta 1 es el suelo, hasta 2 la pared y hasta 3 lo de fuera.
const SUELO = /* glsl */`${CURVA} uniform vec4 uForma; uniform float uPrisa;
vec3 forma(float u, float z, out float a){
  float l = sign(u), m = abs(u), w = uForma.x, d = uForma.y, H = uForma.z, cresta = sqrt(d * d + H * H), x, y; vec2 n;
  if (m < 1.0) { x = w * m; y = 0.0; a = x; n = vec2(0.0, 1.0); }
  else if (m < 2.0) { float q = m - 1.0; x = w + d * q; y = H * q * q * (3.0 - 2.0 * q); a = w + cresta * q; n = normalize(vec2(-6.0 * H * q * (1.0 - q), d)); }
  else { float q = m - 2.0, f = 2.5 * q + 2400.0 * q * q * q; x = w + d + f; y = H + smoothstep(0.0, 90.0, f) * (4.0 * sin(x * 0.031 + uFase.x - KO.x * z) + 13.0 * sin(x * 0.011 + uFase.y - KO.y * z)); a = w + cresta + f; n = vec2(0.0, 1.0); }
  // pliegues a lo largo: en el suelo apenas se levantan, para no tocar la tabla
  float k = smoothstep(0.75, 1.5, m) * (1.0 - 0.6 * smoothstep(2.2, 2.7, m)), p = uFase.x - KO.x * z, e = sin(a * 3.1 + l * 1.3 + 0.8 * sin(p)) * 0.6 + sin(a * 7.3 + 2.0 + 0.7 * sin(p * 2.0 + l)) * 0.3;
  vec2 q2 = vec2(x, y) + n * (e * (0.03 + 0.15 * k)); vec2 c = centro(z); a *= l; return vec3(q2.x * l + c.x, ${NIVEL.toFixed(2)} + q2.y + c.y, z); }`;
const TECHO = /* glsl */`${CURVA} uniform vec4 uForma; uniform float uPrisa;
vec3 forma(float u, float z, out float a){
  float ancho = (uForma.x + uForma.y + 1.5 + uForma.w * 0.5) * smoothstep(44.0, 24.0, uForma.w), x = u * ancho, p = uFase.x - KO.x * z; vec2 c = centro(z); a = x;
  float cae = 0.20 * x * x / (1.0 + 0.12 * uForma.w), e = sin(a * 3.7 + 0.7 * sin(p)) * 0.045 + sin(a * 8.1 + 1.0) * 0.02; return vec3(x + c.x, uForma.w - cae + e * smoothstep(0.0, 0.4, abs(x)) + c.y, z); }`;
const VERT = (f) => /* glsl */`varying vec3 vW, vN; varying float vA, vZ; ${f}
void main(){ float a, b; vec3 p = position, q = forma(p.x, p.z, a), qx = forma(p.x + 0.012, p.z, b), qz = forma(p.x, p.z - 0.25 - 0.02 * abs(p.z), b); vN = normalize(cross(qx - q, qz - q)); vA = a; vZ = p.z; vW = q; gl_Position = projectionMatrix * (viewMatrix * vec4(q, 1.0)); }`;

// La tela impresa. Las listas van a lo largo y no parpadean por mucho que se corra; las estelas son ruido estirado.
const FRAG = /* glsl */`uniform vec4 uEstela, uForma; uniform float uAvance, uBoom, uRetal, uContraste; varying vec3 vW, vN; varying float vA, vZ;
float lista(float x, float w){ float f = abs(fract(x) - 0.5), a = fwidth(x); return mix(clamp((w - f) / max(a, 0.0001) + 0.5, 0.0, 1.0), 2.0 * w, smoothstep(0.18, 0.6, a)); }
float mota(float x, float k){ return smoothstep(0.53, 0.60, texture2D(tRuido, vec2(x, k)).b); }
void main(){
  vec3 n = normalize(vN), v = normalize(vW - cameraPosition); 
  #ifdef TECHO
    if (n.y > 0.0) n = -n;
  #else
    if (n.y < 0.0) n = -n;
  #endif
  float z = -vZ, g = texture2D(tRuido, vec2(vA * 0.31, z * uEstela.x + uEstela.y)).r, h = texture2D(tRuido, vec2(vA * 0.31, z * uEstela.x * 0.5 + uEstela.z)).r, e = mix(g, h, uEstela.w);
  float g2 = texture2D(tRuido, vec2(vA * 1.7 + 0.4, z * uEstela.x + uEstela.y)).g, h2 = texture2D(tRuido, vec2(vA * 1.7 + 0.4, z * uEstela.x * 0.5 + uEstela.z)).g, fino = mix(g2, h2, uEstela.w), cerca = exp(-length(vW - cameraPosition) * 0.03);
  float azul = lista(vA * 0.9 + 0.5, 0.17), hilo = lista(vA * 0.9 + 0.23, 0.022) + lista(vA * 0.9 + 0.77, 0.022);
  vec3 c = mix(vec3(0.86, 0.85, 0.80), vec3(0.10, 0.23, 0.62), azul); c = mix(c, vec3(0.80, 0.13, 0.10), min(1.0, hilo));
  // las motas son lo que se ve pasar. Cada carril lleva las suyas: así corre todo sin que la imagen entera se encienda y se apague
  float m0 = mix(mota(vA * 1.5, z * uEstela.x + uEstela.y), mota(vA * 1.5, z * uEstela.x * 0.5 + uEstela.z), uEstela.w), ve = exp(-length(vW - cameraPosition) * 0.011); c = mix(c, mix(vec3(0.07, 0.13, 0.42), vec3(0.90, 0.88, 0.82), azul), m0 * ve * uContraste);
  // fuera del cañón, una colcha de retales de cuarenta metros: es lo que se ve desde el aire
  { vec2 r = vec2(vA / 40.0, z / 40.0 + uRetal), i = floor(r), w = fwidth(r) + 0.01, o = abs(fract(r) - 0.5); float s = h21(vec2(i.x + 40.0, mod(i.y, 64.0))), lejos = smoothstep(30.0, 50.0, abs(vA)), borde = max(smoothstep(0.49 - w.x, 0.5, o.x), smoothstep(0.49 - w.y, 0.5, o.y));
    vec3 t = s < 0.26 ? vec3(0.13, 0.27, 0.66) : s < 0.44 ? vec3(0.82, 0.22, 0.15) : s < 0.60 ? vec3(0.93, 0.66, 0.22) : s < 0.74 ? vec3(0.28, 0.55, 0.52) : vec3(0.88, 0.85, 0.78); c = mix(c, mix(t, vec3(0.95), borde * 0.8), lejos * 0.86 * (1.0 - max(w.x, w.y) * 0.5)); }
  // el tueste: empieza por los lados y corre en vetas a lo largo
  float t = smoothstep(0.0, 0.75, uCalor * 1.5 - 0.45 + (e - 0.5) * uCalor * uContraste); c = mix(c, c * vec3(0.95, 0.66, 0.36) + vec3(0.10, 0.035, 0.0), t); float negro = smoothstep(0.62, 0.80, e * 0.6 + fino * 0.4 + uCalor * 0.12) * smoothstep(0.35, 0.9, uCalor); c = mix(c, vec3(0.10, 0.045, 0.02), negro * 0.85 * uContraste);
  float con = mix(0.55, 1.25, uPrisa); c *= 1.0 + con * uContraste * ((e - 0.5) * 0.8 + (fino - 0.5) * 1.1 * cerca);
  float sol = max(dot(n, uSol), 0.0), pasa = max(dot(-n, uSol), 0.0), dentro = uCierre * 0.82;
  #ifdef TECHO
    vec3 l = SOLC * (0.62 + 0.25 * pasa) * vec3(1.0, 0.93, 0.80) + AMB * 0.15;
  #else
    vec3 l = SOLC * sol * (1.0 - dentro) + mix(REB, AMB, n.y * 0.5 + 0.5) * (1.0 - 0.35 * dentro) + vec3(0.62, 0.46, 0.28) * dentro * (0.5 + 0.5 * n.y);
  #endif
  c *= l; c += vec3(1.9, 0.55, 0.10) * smoothstep(0.55, 0.72, fino) * (1.0 - smoothstep(0.72, 0.80, fino)) * negro * 1.4 * uContraste; // brasas en el borde de lo quemado
  c += vec3(0.9) * exp(-pow((z - uBoom * 900.0) / (12.0 + uBoom * 200.0), 2.0)) * step(0.0, uBoom) * (1.0 - uBoom) * 0.8;
  gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }`;

export function tela() {
  const G = new THREE.Group(), z = largo(), u = []; for (let i = -66; i <= 66; i++) u.push(i / 22); const c = []; for (let i = -24; i <= 24; i++) c.push(i / 24);
  const suelo = new THREE.Mesh(malla(u, z), material({ vert: VERT(SUELO), frag: FRAG, side: THREE.DoubleSide })), techo = new THREE.Mesh(malla(c, z), material({ vert: VERT(TECHO), frag: '#define TECHO\n' + FRAG, side: THREE.DoubleSide })); suelo.name = 'suelo'; techo.name = 'techo';
  for (const m of [suelo, techo]) { m.frustumCulled = false; G.add(m); } techo.renderOrder = 1; suelo.renderOrder = 2; G.techo = techo; return G;
}
