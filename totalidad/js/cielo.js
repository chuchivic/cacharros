// El cielo, en un solo sombreador sobre una bóveda: el azul del día, la sombra de la Luna en el aire (la pared que llega del
// oeste y, dentro, el atardecer en todo el horizonte), el sol mordido con el borde rugoso de la Luna (las perlas), el destello,
// la corona, la cromosfera y las protuberancias. Con las gafas puestas sólo pasa la luz del sol. Los planetas y estrellas, en puntos.
import * as THREE from 'three';
import { U, material, cielo } from './mundo.js';
import { RADIO, K, SOL } from './viaje.js';

// los planetas y las estrellas que hay sobre el horizonte en el máximo, desde el cerro (36,04° N, 5,55° O): [acimut, altura, magnitud]
// calculados con astronomy-engine para las 10:47:29 del 2 de agosto de 2027
export const ASTROS = {
  Venus: [95.0, 41.0, -3.95], Júpiter: [88.0, 17.6, -1.72], Mercurio: [98.1, 48.1, -1.39], Saturno: [251.5, 36.6, 0.34],
  Sirio: [151.9, 32.4, -1.46], Capella: [10.5, 79.8, 0.08], Rigel: [177.3, 45.8, 0.13], Proción: [122.2, 43.3, 0.34],
  Betelgeuse: [155.9, 59.3, 0.5], Aldebarán: [201.2, 69.4, 0.85], Pólux: [92.1, 55.6, 1.14], Régulo: [88.7, 18.7, 1.35], Cástor: [86.9, 59.2, 1.58],
};

export class Cielo {
  constructor() {
    const s = cielo(SOL.az, SOL.alt), e1 = new THREE.Vector3().crossVectors(s, new THREE.Vector3(0, 1, 0)).normalize(), e2 = new THREE.Vector3().crossVectors(e1, s);
    U.uSol.value.copy(s); this.e1 = e1; this.e2 = e2;
    Object.assign(U, { uE1: { value: e1 }, uE2: { value: e2 }, uRadio: { value: RADIO * Math.PI / 180 }, uK: { value: K }, uLuna: { value: new THREE.Vector2(3, 3) }, uPerla: { value: new THREE.Vector2(0, 0) }, uDestello: { value: 3 }, uPerlas: { value: 0 } });
    this.malla = new THREE.Mesh(new THREE.SphereGeometry(4000, 64, 32), material({ depthWrite: false, depthTest: false, side: THREE.BackSide,
      vert: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * (viewMatrix * (modelMatrix * vec4(position, 1.0))); }',
      frag: /* glsl */`
uniform vec3 uE1, uE2; uniform float uRadio, uK, uDestello, uPerlas; uniform vec2 uLuna, uPerla; varying vec3 vD;
// el azul de un día despejado de agosto, con calima abajo y el resplandor alrededor del sol
vec3 dia(vec3 v){ float e = max(v.y, 0.0), cs = dot(v, uSol); vec3 c = mix(vec3(0.66, 0.74, 0.86), vec3(0.17, 0.36, 0.80), pow(smoothstep(0.0, 0.7, e), 0.55)); return c * 1.05 + vec3(1.0, 0.92, 0.78) * (0.28 * pow(max(cs, 0.0), 8.0) + 0.1 * pow(max(cs, 0.0), 2.0)); }
// la luz del aire por el que pasa la mirada: la de los puntos del suelo que tiene debajo, a 1,5, 5, 10 y 16 km de altura
float aire(vec3 v, out float lejos){
  float t = max(v.y, 0.004) / max(length(v.xz), 1e-4); vec2 h = normalize(v.xz + vec2(1e-6)); float s = 0.0, w = 0.0; lejos = 0.0;
  for (int i = 0; i < 8; i++){ float H = 0.6 + 3.2 * float(i) * (1.0 + 0.12 * float(i)), D = min(H / t, 480.0), p = exp(-H / 7.0), b = borde(h * D), w2 = 3.0 + 0.4 * D, l = min(1.0, 0.42 * pow(max(b, 0.5) / 77.0, 0.2)) * smoothstep(-w2, w2, b); /* el borde, más suave cuanto más lejos: sin escalones */ s += l * p; w += p; lejos = max(lejos, l); }
  return s / w;
}
// el borde de la Luna no es liso: montañas y valles. Por los valles se cuela lo último del sol, y son las perlas
float valles(float a){ float v = 0.5 + 0.25 * sin(a * 37.0 + 1.3) + 0.15 * sin(a * 91.0 + 0.4) + 0.1 * sin(a * 173.0 + 2.1); return pow(clamp(v, 0.0, 1.0), 7.0); }
float ruidoAng(float a, float f, float y){ return texture2D(tRuido, vec2(cos(a), sin(a)) * f + vec2(0.5, y)).r; }
void main(){
  vec3 v = normalize(vD); float lejos, l = aire(v, lejos), aqui = luzEn(vec2(0.0));
  // el cielo: el azul según la luz del aire; dentro de la sombra, azul de noche arriba y lo de fuera, rojo y naranja, en el horizonte
  vec3 c = dia(v) * l; float e = max(v.y, 0.0), anillo = (1.0 - smoothstep(0.0, 0.5, aqui)) * (1.0 - smoothstep(0.0, 0.3, e));
  float gris = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, gris * vec3(2.0, 0.86, 0.3) + lejos * vec3(0.3, 0.11, 0.03) * (1.0 - smoothstep(0.0, 0.12, e)), anillo);
  c += vec3(0.016, 0.026, 0.07) * (0.5 + 0.5 * smoothstep(0.0, 0.6, e)) * uNoche;
  if (v.y < 0.0) c = mix(c, vec3(0.30, 0.36, 0.44) * l, smoothstep(0.0, -0.05, v.y)); // bajo el horizonte, calima (lo tapa el suelo)
  // el sol y lo que lo rodea, en radios solares desde su centro: sólo cerca de él
  vec3 detras = vec3(0.0), foto3 = vec3(0.0); float cs = dot(v, uSol), perlaF = 0.0;
  if (cs > 0.9) {
    vec2 q = vec2(dot(v, uE1), dot(v, uE2)) / uRadio; float r = length(q), aa = max(fwidth(r), 1e-4) * 0.75, an = atan(q.y, q.x);
    vec2 mq = q - uLuna; float rm = length(mq), borde = uK * (1.0 - 0.006 * valles(atan(mq.y, mq.x))), luna = smoothstep(borde + aa, borde - aa, rm);
    float disco = smoothstep(1.0 + aa, 1.0 - aa, r), foto = disco * (1.0 - luna) * (1.0 - 0.6 * (1.0 - sqrt(max(1.0 - r * r, 0.0))));
    // la corona: cae deprisa con la distancia; serpentinas largas hacia el ecuador del sol, rayos finos y penachos en los polos
    float rc = max(r, 1.0), eq = abs(cos(an - 0.35)), serp = ruidoAng(an, 0.31, 0.1), fino = ruidoAng(an, 1.9, 0.7) * ruidoAng(an, 3.7, 0.3);
    float co = 2.4 * pow(rc, -3.0) * (0.5 + 0.7 * fino) + 1.7 * pow(rc, -1.8) * pow(eq, 3.0) * smoothstep(0.3, 0.75, serp) * (0.55 + 0.9 * fino) * smoothstep(9.0, 2.0, rc) + 0.15 * pow(rc, -2.3) * pow(1.0 - eq, 5.0) * smoothstep(0.45, 0.8, fino);
    detras += vec3(0.92, 0.95, 1.0) * co * 1.3 * smoothstep(1.0 - aa, 1.0 + aa, r);
    // la cromosfera, un hilo rosa, y las protuberancias: llamas rosas que asoman por el borde
    float cromo = smoothstep(1.0 - aa, 1.0, r) * smoothstep(1.016 + aa, 1.016, r), prot = 0.0;
    for (int i = 0; i < 5; i++){ float fi = float(i), a0 = fi * 1.43 + 0.6 + 0.2 * sin(fi * 7.1), da = atan(sin(an - a0), cos(an - a0)), alto = 0.06 + 0.09 * fract(fi * 0.618 + 0.3), ancho = 0.07 + 0.06 * fract(fi * 0.37);
      float lla = ruidoAng(an * 3.0 + fi, 0.8, fi * 0.21 + r * 2.0); prot += exp(-da * da / (ancho * ancho)) * smoothstep(1.0 + alto * (0.3 + 0.9 * lla), 1.0, r) * step(1.0, r) * (0.6 + 0.6 * lla); }
    detras += vec3(1.0, 0.22, 0.42) * (cromo * 3.0 + prot * 3.5);
    detras *= 1.0 - luna; foto3 = vec3(1.0, 0.97, 0.9) * foto;
    // el destello: donde queda luz, un halo que en el último segundo es el diamante del anillo
    float ang = length(q - uPerla) * uRadio; detras += vec3(1.0, 0.97, 0.92) * uDestello * (5.0 * exp(-ang / 0.0025) + 0.5 * exp(-ang / 0.018) + 0.07 * exp(-ang / 0.2) * smoothstep(0.9, 0.97, cs));
    detras += vec3(0.004) * luna * (1.0 - l); // la Luna, negra, con un pelín de luz de la Tierra
    // las perlas: un punto de luz en cada valle del borde de la Luna por el que aún asoma el sol
    float perlas = 0.0; if (uPerlas > 0.0) { vec2 dc = -normalize(uLuna); float a0 = atan(dc.y, dc.x);
      for (int i = 0; i < 48; i++){ float th = a0 + (float(i) / 47.0 - 0.5) * 0.9; vec2 P = vec2(cos(th), sin(th)), mp = P - uLuna; float hondo = length(mp) - uK * (1.0 - 0.006 * valles(atan(mp.y, mp.x))); if (hondo > 0.0) { float da = length(q - P) * uRadio; perlas += min(hondo / 0.003, 1.0) * exp(-da * da / 3.2e-6); } } perlas *= uPerlas; }
    detras += vec3(1.0, 0.97, 0.9) * perlas * 6.0;
    perlaF = perlas;
  }
  vec3 normal = c + detras + foto3 * 90.0, filtro = (foto3 * 1.5 + perlaF * 1.4) * vec3(1.0, 0.58, 0.2) + vec3(0.0006);
  gl_FragColor = vec4(mix(revela0(normal), revela0(filtro), uGafas), 1.0);
}` }));
    this.malla.frustumCulled = false; this.malla.renderOrder = -10; this.malla.name = 'cielo';
    this.astros = astros();
  }
}

/** Los planetas y las estrellas brillantes: salen según se oscurece, los más brillantes antes. Venus, mucho antes. */
function astros() {
  const L = Object.values(ASTROS), P = new Float32Array(L.length * 3), C = new Float32Array(L.length * 4), v = new THREE.Vector3();
  L.forEach(([az, alt, mag], i) => { cielo(az, alt, v); P.set([v.x, v.y, v.z], i * 3); const pl = i < 4; C.set([pl ? 1.0 : 0.9, pl ? 0.95 : 0.93, pl ? 0.85 : 1.05, mag], i * 4); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4));
  const m = material({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vert: /* glsl */`attribute vec4 aC; varying vec3 vC; varying float vB;
    void main(){ float mag = aC.w, umbral = clamp(0.22 + 0.2 * (mag + 4.0), 0.15, 0.97), b = smoothstep(umbral, umbral + 0.12, uNoche) * (1.0 - uGafas);
      float br = pow(2.512, -mag) / 40.0; vB = b * clamp(0.35 + br, 0.0, 1.6); vC = aC.rgb; gl_PointSize = b > 0.001 ? 2.0 + 2.2 * clamp(br, 0.0, 1.2) : 0.0;
      gl_Position = projectionMatrix * (viewMatrix * vec4(normalize(position) * 3600.0 + cameraPosition, 1.0)); }`,
    frag: 'varying vec3 vC; varying float vB; void main(){ vec2 p = gl_PointCoord - 0.5; gl_FragColor = vec4(vC * vB * smoothstep(0.5, 0.1, length(p)), 1.0); }' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -9; p.name = 'astros'; return p;
}
