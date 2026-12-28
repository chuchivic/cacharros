// Por dónde se rueda: la cinta con sus guardas, y el asfalto. Las dos superficies se cosen fila a fila siguiendo el trazado.
import * as THREE from 'three';
import { material, C } from './mundo.js';
import { filas, marco } from './obra.js';
import { medio } from './pista.js';
import { JUNTA } from './viaje.js';

/** Tira de s0 a s1. ancho(s): media anchura. */
export function tira(s0, s1, ancho, mat, nombre) {
  const F = filas(s0, s1), P = [], N = [], S = [], I = [], M = new THREE.Matrix4(), v = new THREE.Vector3();
  F.forEach((s, i) => { marco(s, 0, 0, M); const w = ancho(s); for (const l of [-1, 1]) { v.set(l * w, 0, 0).applyMatrix4(M); P.push(v.x, v.y, v.z); v.set(0, 1, 0).transformDirection(M); N.push(v.x, v.y, v.z); S.push(s, l * w, w); } if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 3)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = nombre; m.renderOrder = 10; return m;
}
const superficie = (luz, frag) => material({ luz, side: THREE.DoubleSide,
  vert: 'attribute vec3 aS; varying vec3 vW, vN, vS; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal; vS = aS; gl_Position = projectionMatrix * (viewMatrix * vec4(vW, 1.0)); }',
  frag: /* glsl */`varying vec3 vW, vN, vS; void main(){ vec3 c; float s = vS.x, x = vS.y, w = vS.z; ${frag}
    c *= alumbra(normalize(vN)); vec3 q = vW - uJugador; q.y *= 0.35; c *= 1.0 - 0.55 * smoothstep(0.85, 0.2, length(q)); // sombra del carrito
    gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });

/** Goma con juntas, flechas de vez en cuando y el borde pintado. Las juntas se apagan al correr: a 200 km/h pasarían 23 por segundo. sol: metro del que entra la luz de la tarde. */
export const goma = (luz, { base = [0.17, 0.165, 0.16], junta = [0.05, 0.05, 0.05], marca = [0.42, 0.40, 0.36], borde = [0.55, 0.50, 0.42], sol = 0 } = {}) => { const v = (c) => `vec3(${c.map((x) => x.toFixed(3)).join(', ')})`; return superficie(luz, /* glsl */`c = ${v(base)} * (0.92 + 0.16 * h11(floor(x * 5.0) + 40.0));
  float j = raya(s / ${JUNTA.toFixed(2)}, 0.022) * calma(${JUNTA.toFixed(2)}); c = mix(c, ${v(junta)}, j * 0.9);
  float u = mod(s, 48.0) - 3.0 - abs(x) * 0.9, a = fwidth(u) + 0.001, f = smoothstep(0.0, a, u) * smoothstep(1.3 + a, 1.3, u) * smoothstep(w * 0.55 + 0.02, w * 0.55, abs(x)) * step(4.0, s); c = mix(c, ${v(marca)}, f * 0.8);
  c = mix(c, ${v(borde)}, smoothstep(w - 0.16, w - 0.13, abs(x)) * smoothstep(w - 0.04, w - 0.07, abs(x)));
  ${sol ? `float q0 = max(${sol.toFixed(1)} - s, 0.0); c += vec3(1.5, 0.72, 0.22) * exp(-q0 / 22.0) * smoothstep(1.3 + q0 * 0.05, 0.4, abs(x)) * 0.8;` : ''}`); };
/** Asfalto: eje a trazos de 30 m, bordes, y las teclas de piano del principio. */
export const asfalto = (piano) => superficie('fuera', /* glsl */`c = vec3(0.150, 0.135, 0.150) * (0.94 + 0.12 * h11(floor(x * 0.7) + 9.0));
  float ax = abs(x), b = fwidth(x) + 0.001, t = smoothstep(0.35 + b, 0.35, ax) * step(0.5, fract(s / 60.0)) * calma(60.0) + smoothstep(12.6, 12.6 + b, ax) * smoothstep(13.1 + b, 13.1, ax);
  float d = s - ${piano.toFixed(1)}; t += step(0.0, d) * step(d, 32.0) * step(0.45, fract(x / 1.9 + 0.25)) * step(ax, 11.8) * step(1.2, ax); c = mix(c, vec3(0.80, 0.76, 0.68), clamp(t, 0.0, 1.0)); vec3 o = normalize(vW - cameraPosition); float g = max(dot(reflect(o, vec3(0.0, 1.0, 0.0)), normalize(vec3(0.30, 0.10, -0.95))), 0.0); c += vec3(0.85, 0.42, 0.13) * (0.35 * pow(g, 6.0) + 0.9 * pow(g, 60.0)); // el sol, en el suelo`);

/** Guardas y vientre de la cinta. izquierda: desde qué metro hay guarda a ese lado (antes, por ahí sube el carrito). */
export function guardas(o, s0, s1, { izquierda = s0, color = C.claro, alto = 0.3 } = {}) {
  const G = 0.2, B = -0.5, k = { color }; if (izquierda > s0) o.barre(s0, izquierda, (s) => { const m = medio(s); return [[-m - 0.06, B], [-m - 0.06, -0.03], [-m + 0.02, -0.03]]; }, k);
  o.barre(izquierda, s1, (s) => { const m = medio(s); return [[-m - G, B], [-m - G, alto], [-m, alto], [-m, -0.05]]; }, k); o.barre(s0, s1, (s) => { const m = medio(s); return [[m, -0.05], [m, alto], [m + G, alto], [m + G, B], [-m - G, B]]; }, k); return o;
}
