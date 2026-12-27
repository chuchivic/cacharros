// La luz de cada sitio y lo que comparten todos los sombreadores: bruma, revelado y rayas que se difuminan al pasar deprisa.
// GLSL: sólo literales float en los constructores y nada de hashes con sin().
import * as THREE from 'three';
import { BOCA, RAYOS, SALA_NAVE, PUERTA_SOL, FACHADA, enRayos, suave } from './pista.js';

/** La paleta. El amarillo vivo (golpe) es sólo de las maletas que se apartan; el coral, sólo de lo tuyo; el amarillo de seguridad va más apagado. */
export const C = {
  golpe: 0xffc50a, coral: 0xe2603c, seguridad: 0xb98420, hondo: 0x20242c, blanco: 0xf4efe4,
  crema: 0xf3e4c9, arena: 0xdcc093, barro: 0xb86a45, madera: 0x9a6238, nube: 0x12808a, nubeclaro: 0x6fbfc0, planta: 0x4f7f45, // terminal y sala; «nube», tu aerolínea
  noche: 0x16233f, acero: 0x3b5684, hierro: 0x263a60, claro: 0x7f9ccb, goma: 0x1a2130, // tripas
  hueso: 0x1b3f9c, azulx: 0x4f86e0, naranjax: 0xf07a1c, fondox: 0xcfe2fb, // rayos X
  hierba: 0x8d8a3f, monte: 0x76743c, pino: 0x3d5236, tierra: 0x9c7243, cemento: 0xb7a48c, violeta: 0x6a4fa3, libre: 0x2fd07a, corta: 0xe0304a, // fuera, y los avisos del clasificador
};
/** Los colores de los ríos de maletas: ni amarillo ni coral. */
export const RIOS = [0xd13f63, 0x23a698, 0x3d83e6, 0x9a62d6, 0xeae4d4, 0x58b368, 0xe487b8];
export const U = { uNegro: { value: 0 }, uRio: { value: 0 }, uRayos: { value: 0 }, uTarde: { value: 1 }, uT: { value: 0 }, uVel: { value: 0 }, uJugador: { value: new THREE.Vector3(0, -99, 0) } };

// Cada escena se ilumina con lo suyo: así la terminal sigue clara cuando se mira atrás desde el túnel.
const V = (...x) => new THREE.Vector3(...x), luz = (sol, c, amb, reb, nie, den) => ({ uSol: { value: V(...sol).normalize() }, uSolC: { value: V(...c) }, uAmb: { value: V(...amb) }, uReb: { value: V(...reb) }, uNie: { value: new THREE.Vector4(...nie, den) } });
export const LUZ = {
  terminal: luz([0.62, 0.66, 0.30], [0.98, 0.76, 0.48], [0.80, 0.73, 0.64], [0.60, 0.46, 0.36], [0.97, 0.86, 0.68], 0.0006),
  tunel: luz([0.1, 0.8, 0.5], [0.20, 0.24, 0.34], [0.12, 0.16, 0.27], [0.05, 0.07, 0.13], [0.010, 0.018, 0.045], 0.006),
  rayos: luz([0.2, 0.6, 0.75], [0.42, 0.45, 0.50], [0.95, 0.98, 1.05], [0.80, 0.86, 0.98], [0.74, 0.86, 1.0], 0.004),
  tripas: luz([0.25, 0.85, 0.42], [0.66, 0.68, 0.74], [0.26, 0.33, 0.52], [0.09, 0.12, 0.24], [0.016, 0.034, 0.090], 0.0021),
  fuera: luz([0.42, 0.40, -0.80], [2.0, 1.22, 0.60], [0.58, 0.52, 0.64], [0.44, 0.32, 0.27], [1.0, 0.62, 0.32], 0.00042),
  sala: luz([-0.35, 0.62, 0.55], [0.72, 0.54, 0.36], [0.88, 0.78, 0.68], [0.60, 0.46, 0.38], [0.97, 0.80, 0.60], 0.0006),
};
// La nave, en la segunda vuelta del frenético: alarma, en morado y rojo. Se cambia a oscuras, dentro del túnel.
const NAVES = [LUZ.tripas, luz([0.25, 0.85, 0.42], [1.02, 0.50, 0.56], [0.52, 0.20, 0.50], [0.26, 0.05, 0.20], [0.120, 0.016, 0.075], 0.0021)].map((l) => Object.fromEntries(Object.entries(l).map(([k, u]) => [k, u.value.clone()])));
export function alarma(si) { for (const k in LUZ.tripas) LUZ.tripas[k].value.copy(NAVES[si ? 1 : 0][k]); }
LUZ.movil = luz([0, 1, 0], [1, 1, 1], [1, 1, 1], [1, 1, 1], [0, 0, 0], 0); // la que lleva el carrito: cambia con el sitio
/** Pone la luz del carrito según el metro de la cinta. negro: lo oscuro que está el túnel de vuelta; lo tuyo se sigue viendo. */
export function ilumina(s, negro = 0) {
  const mezcla = (a, b, k) => { for (const u in LUZ.movil) LUZ.movil[u].value.lerpVectors(a[u].value, b[u].value, k); LUZ.movil.uSol.value.normalize(); };
  if (s < (BOCA + RAYOS[0]) / 2) mezcla(LUZ.terminal, LUZ.tunel, suave(BOCA - 1, RAYOS[0] - 2, s)); else if (s < (RAYOS[0] + RAYOS[1]) / 2) mezcla(LUZ.tunel, LUZ.rayos, suave(RAYOS[0] - 1, RAYOS[0] + 1.5, s)); else if (s < SALA_NAVE - 60) mezcla(LUZ.rayos, LUZ.tunel, suave(RAYOS[1] - 1, RAYOS[1] + 2, s));
  else if (s < 600) mezcla(LUZ.tunel, LUZ.tripas, suave(SALA_NAVE - 12, SALA_NAVE + 25, s)); else if (s < PUERTA_SOL + 200) mezcla(LUZ.tripas, LUZ.fuera, suave(PUERTA_SOL - 10, PUERTA_SOL + 16, s)); else mezcla(LUZ.fuera, LUZ.sala, suave(FACHADA - 1, FACHADA + 3, s));
  if (negro > 0) mezcla(LUZ.movil, LUZ.tunel, negro); U.uNegro.value = negro; U.uRayos.value = enRayos(s) ? 1 : 0; U.uTarde.value = suave(BOCA, SALA_NAVE, s);
}

export const COMUN = /* glsl */`
uniform vec3 uSol, uSolC, uAmb, uReb, uJugador; uniform vec4 uNie; uniform float uT, uVel, uNegro;
float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 bruma(vec3 c, vec3 ojo, vec3 p){ return mix(uNie.rgb, c, exp(-length(p - ojo) * uNie.w)) * (1.0 - uNegro); }
vec3 alumbra(vec3 n){ return uSolC * max(dot(n, uSol), 0.0) + mix(uReb, uAmb, n.y * 0.5 + 0.5); }
vec3 revela(vec3 c){ c = max(c, 0.0) * 0.72; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 200.0; }
// raya de ancho w (en partes de celda) en el borde de cada celda, suavizada con el tamaño del píxel
float raya(float x, float w){ float f = abs(fract(x - 0.5) - 0.5), a = fwidth(x) * 0.7 + 0.0001; return clamp((w + a * 0.5 - f) / a, 0.0, 1.0) * min(1.0, 2.0 * w / a + step(a, 2.0 * w)); }
// cuánto se ve lo que se repite cada m metros: nada de contraste cuando pasa a más de tres por segundo
float calma(float m){ return 1.0 - 0.9 * smoothstep(1.6, 3.0, uVel / m); }
`;

export function material({ vert, frag, propios = {}, luz: l = 'movil', ...op }) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...LUZ[l], ...(l === 'movil' ? { uNegro: { value: 0 } } : {}), ...propios }, vertexShader: vert, fragmentShader: COMUN + frag, ...op });
}

/** Cielo: una esfera pegada al ojo, detrás de todo. */
export function boveda() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material({ luz: 'fuera', side: THREE.BackSide, depthWrite: false,
    vert: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    frag: /* glsl */`uniform float uTarde; varying vec3 vD; void main(){ vec3 d = normalize(vD); float s = max(dot(d, normalize(vec3(0.30, 0.10, -0.95))), 0.0), h = max(d.y, 0.0);
      vec3 c = mix(uNie.rgb, vec3(0.78, 0.34, 0.33), smoothstep(0.0, 0.22, h)); c = mix(c, vec3(0.16, 0.17, 0.38), smoothstep(0.12, 0.62, h)); c += vec3(0.75, 0.36, 0.10) * pow(s, 9.0) + vec3(5.0, 3.6, 1.6) * smoothstep(0.9982, 0.9988, s);
      float a = d.x / (0.35 + abs(d.z)), n = d.y * 30.0 + 1.3 * sin(a * 3.0) + 0.7 * sin(a * 7.3 + 1.7), k = smoothstep(0.62, 0.80, 0.5 + 0.5 * sin(n)) * smoothstep(0.03, 0.10, d.y) * smoothstep(0.42, 0.22, d.y) * smoothstep(-0.2, 0.5, sin(a * 2.1 + floor(n / 6.2832) * 2.4)); c = mix(c, vec3(1.25, 0.62, 0.40), k * 0.55); // nubes, en franjas
      vec3 dia = mix(vec3(0.95, 0.90, 0.80), vec3(0.24, 0.52, 0.86), smoothstep(0.0, 0.5, h)); gl_FragColor = vec4(revela(mix(dia, c, uTarde)), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 90; m.name = 'cielo'; return m;
}
