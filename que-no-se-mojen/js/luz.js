// La luz del pueblo y el sombreador común. No hay luces ni sombras de three: sol, cielo y rebote se calculan aquí, y la única sombra es la de la mano, que sale de la rejilla de techo.js.
// Todo se calcula en coordenadas del pueblo (el grupo `puesto`), así que da igual dónde se coloque la mesa.
import * as THREE from 'three';
import { X0, Z0, NX, NZ, CASILLA, TOPE } from './techo.js';

const C = (h) => new THREE.Color(h), dato = (d, f) => { const t = new THREE.DataTexture(d, NX, NZ, f, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
export const U = {
  uT: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uSolD: { value: new THREE.Vector3(-0.45, 0.62, -0.38).normalize() }, uSol: { value: C(0) }, uCielo: { value: C(0) }, uRebote: { value: C(0) }, uNiebla: { value: C(0) }, uCenit: { value: C(0) },
  uOro: { value: 0 }, uLluvia: { value: 0 }, uCharco: { value: 0 }, uMedia: { value: 0 }, uVent: { value: new Array(8).fill(0) }, tTecho: { value: null }, tPiso: { value: null },
};
export const texturas = (techo, piso) => { U.tTecho.value = dato(techo.tex, THREE.RGFormat); U.tPiso.value = dato(piso.tex, THREE.RedFormat); };

/** Los tres cielos: antes de llover, lloviendo y al escampar. */
const CIELOS = [
  { sol: [1.35, 1.22, 1.0], cielo: [0.62, 0.72, 0.84], rebote: [0.36, 0.33, 0.27], niebla: [0.66, 0.76, 0.82], cenit: [0.30, 0.50, 0.72] },
  { sol: [0.17, 0.19, 0.22], cielo: [0.47, 0.55, 0.65], rebote: [0.19, 0.20, 0.22], niebla: [0.27, 0.335, 0.39], cenit: [0.13, 0.175, 0.23] },
  { sol: [1.85, 1.28, 0.70], cielo: [0.52, 0.58, 0.72], rebote: [0.42, 0.32, 0.22], niebla: [0.98, 0.66, 0.38], cenit: [0.33, 0.50, 0.72] },
];
/** gris: cuánto se ha nublado. oro: cuánto ha salido el sol después. */
export function cielo(gris, oro) { for (const [k, u] of [['sol', U.uSol], ['cielo', U.uCielo], ['rebote', U.uRebote], ['niebla', U.uNiebla], ['cenit', U.uCenit]]) { const [a, b, c] = CIELOS.map((x) => x[k]), f = (i) => { const x = a[i] + (b[i] - a[i]) * gris; return x + (c[i] - x) * oro; }; u.value.setRGB(f(0), f(1), f(2), THREE.LinearSRGBColorSpace); } U.uOro.value = oro; }

export const GLSL = /* glsl */`
  uniform vec3 uSolD, uSol, uCielo, uRebote, uNiebla, uCenit; uniform float uT, uOro, uLluvia, uCharco; uniform mat4 uInv; uniform sampler2D tTecho, tPiso;
  vec2 reja(vec2 p){ return (p - vec2(${X0.toFixed(3)}, ${Z0.toFixed(3)})) / vec2(${(NX * CASILLA).toFixed(3)}, ${(NZ * CASILLA).toFixed(3)}); }
  float sombra(vec3 p){ vec2 t = texture2D(tTecho, reja(p.xz)).rg; return t.x * smoothstep(0.004, 0.018, t.y * ${TOPE.toFixed(2)} - p.y + 0.008); }
  // bajo la mano no hay solo menos luz: también es más cálida, que ahí se está a gusto
  vec3 luz(vec3 n, float s){ return uSol * max(dot(n, uSolD), 0.0) * (1.0 - 0.8 * s) + mix(uRebote, uCielo, n.y * 0.5 + 0.5) * mix(vec3(1.0), vec3(0.60, 0.52, 0.44), s); }
  vec3 boveda(vec3 d){ float h = d.y; vec3 c = mix(uNiebla, uCenit, smoothstep(0.02, 0.75, h)); float k = max(dot(d, uSolD), 0.0); return c + uSol * uOro * (0.22 * pow(k, 6.0) + 0.5 * pow(k, 60.0)); }
  float bruma(vec3 p){ return max(smoothstep(-0.03, -0.26, p.y), smoothstep(0.62, 1.0, length(p.xz))); }
  vec3 revela(vec3 c){ c = c * (1.0 + c * 0.12) / (1.0 + c * 0.55); return pow(clamp(c * 1.16, 0.0, 1.0), vec3(0.4545)); }`;

export const material = ({ vert, frag, propios = {}, ...op }) => new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: GLSL + vert, fragmentShader: GLSL + frag, ...op });

/** Lo macizo: color por vértice y sombra de la mano por vértice. tinte: lo que sea blanco puro toma el color del ejemplar. */
export const solido = ({ tinte = false, brillo = 0, ...op } = {}) => material({ ...op,
  vert: /* glsl */`attribute vec4 aCol; ${tinte ? 'attribute vec3 aTinte;' : ''} uniform float uVent[8]; varying vec3 vC, vN, vP, vO; varying float vS, vL;
    void main(){ vec4 q = vec4(position, 1.0); vec3 n = normal;
      #ifdef USE_INSTANCING
        q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
      #endif
      vC = aCol.rgb; ${tinte ? 'vC = mix(vC, aTinte, step(0.985, min(vC.r, min(vC.g, vC.b))));' : ''} vL = 0.0; if (aCol.a > 0.5 && aCol.a < 8.5) vL = uVent[int(aCol.a - 0.5)];
      vP = q.xyz; vN = n; vS = sombra(vP); vO = (uInv * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * (modelViewMatrix * q); }`,
  frag: /* glsl */`varying vec3 vC, vN, vP, vO; varying float vS, vL;
    void main(){ vec3 n = normalize(vN); vec3 c = vC * luz(n, vS); ${brillo ? `vec3 v = normalize(vP - vO), r = reflect(v, n); c += boveda(vec3(r.x, abs(r.y), r.z)) * (0.04 + 0.6 * pow(1.0 - max(dot(-v, n), 0.0), 4.0)) * float(${brillo});` : ''}
      c = mix(c, vec3(2.3, 1.42, 0.62), vL); gl_FragColor = vec4(revela(mix(c, uNiebla, bruma(vP))), 1.0); }` });
