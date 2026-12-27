// El suelo de todo el viaje, mar incluido: una sola malla que va contigo y calcula en cada punto qué sitio del mundo le toca.
// La altura sale de las listas de ruta.js. La Tierra es la que se mueve: aquí z = uS - s.
import * as THREE from 'three';
import { material } from './mundo.js';
import { SUELO, SUELO0, COLINAS, CERRO, Z, LARGO } from './ruta.js';

const F = (x) => { const t = String(+x.toFixed(3)); return /[.]/.test(t) ? t : t + '.0'; }, suma = (L, a) => L.reduce((r, [p, q, d]) => `${r} + ${F(d)} * smoothstep(${F(p)}, ${F(q)}, s)`, F(a)).replace(/\+ -/g, '- ');
export const GLSL_ALTO = /* glsl */`
float base(float s){ return ${suma(SUELO, SUELO0)}; }
float cerro(float s, float x){ float d = (s - ${F(CERRO.s)}) / ${F(CERRO.ancho)}; return ${F(CERRO.alto)} * exp(-d * d) * exp(-x * x / 16000.0); }
float canon(float s){ return smoothstep(${F(Z.canon + 60)}, ${F(Z.canon + 420)}, s) * (1.0 - smoothstep(${F(Z.pacifico - 620)}, ${F(Z.pacifico - 260)}, s)); }
float alto(float s, float x){
  float a = abs(x), y = base(s) + cerro(s, x), sl = mod(s, 4000.0), n = texture2D(tRuido, vec2(x * 0.00061 + 0.13, sl / 4000.0 * 3.0)).r, n2 = texture2D(tRuido, vec2(x * 0.0027, sl / 4000.0 * 11.0 + 0.4)).g;
  y += (${suma(COLINAS, 0)}) * max(n * 0.8 + n2 * 0.35 - 0.30, 0.0) * 1.6 * smoothstep(45.0, 420.0, a);
  float c = canon(s); if (c > 0.0) { float b = a + (n - 0.5) * 120.0 + (n2 - 0.5) * 14.0; y += c * (34.0 * smoothstep(40.0, 52.0, b) + 38.0 * smoothstep(78.0, 90.0, b) + 46.0 * smoothstep(140.0, 160.0, b)); }
  return y; }`;

const mitad = [0, 2.5, 5, 8, 12, 17, 24, 32, 40, 47, 54, 62, 72, 84, 100, 125, 160, 210, 290, 420, 620, 950, 1500, 2600, 5200];
function rejilla() {
  const X = [...mitad.slice(1).map((x) => -x).reverse(), ...mitad], Zs = []; for (let z = 160, d = 12; z > -5200; z -= d) { Zs.push(z); d = z > 20 ? 14 : 3.2 + Math.max(0, -z) * 0.052; } Zs.push(-5600);
  const P = [], I = [], n = X.length; for (const z of Zs) for (const x of X) P.push(x, 0, z); for (let i = 0; i < Zs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}

const AGUA = /* glsl */`
vec3 mar(vec3 w, vec2 p, vec3 v, float l, float e){ // p: sitio fijo en el mar; e: metros desde la orilla
  float cerca = exp(-l * 0.012), medio = exp(-l * 0.0016);
  vec2 g = (veta(p, 0.021).rg - 0.5) * 0.62 * medio + (veta(p + 31.0, 0.083).gb - 0.5) * 0.52 * exp(-l * 0.006) + (veta(p + 7.0, 0.31).rg - 0.5) * 0.36 * cerca * calma(1.6);
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), r = reflect(v, n); r.y = abs(r.y); float fr = 0.02 + 0.98 * pow(1.0 - max(dot(-v, n), 0.0), 5.0); fr *= mix(0.74, 1.0, medio);
  vec3 agua = mix(vec3(0.10, 0.52, 0.52), vec3(0.006, 0.095, 0.20), 1.0 - exp(-e * 0.004)) * (0.8 + 0.5 * veta(p, 0.004).r);
  vec3 c = mix(agua * 1.25, cielo(r), fr) + SOLC * pow(max(dot(r, uSol), 0.0), mix(60.0, 260.0, cerca)) * mix(0.35, 1.6, cerca);
  float es = veta(p, 0.035).b * veta(p + 13.0, 0.11).r; c = mix(c, vec3(1.45, 1.55, 1.6), smoothstep(0.30, 0.44, es) * 0.75 * exp(-l * 0.003)); // borregos: a toda velocidad, rayas blancas
  float or = smoothstep(26.0, 0.0, e) * smoothstep(0.35, 0.6, veta(p, 0.06).r + 0.25 * smoothstep(12.0, 0.0, e)); return mix(c, vec3(1.5, 1.6, 1.6), or * 0.8); }`;

const z = (k) => F(Z[k]);
export function tierra() {
  const m = new THREE.Mesh(rejilla(), material({ side: THREE.DoubleSide,
    vert: /* glsl */`precision highp float; uniform float uS, uT; uniform sampler2D tRuido; varying vec3 vW, vN; varying float vS; ${GLSL_ALTO}
      void main(){ vec3 p = position; float s = uS - p.z, e = max(2.0, -p.z * 0.03); p.y = alto(s, p.x); vN = normalize(vec3(alto(s, p.x - e) - alto(s, p.x + e), 2.0 * e, alto(s + e, p.x) - alto(s - e, p.x)));
        float mar = step(p.y, -2.44) * step(-2.56, p.y); float sl = mod(s, 4000.0); p.y += mar * (0.55 * sin(sl * 0.0471 + p.x * 0.011) + 0.35 * sin(sl * 0.0267 - p.x * 0.031)) * smoothstep(1800.0, 200.0, -p.z); vW = p; vS = s; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    frag: AGUA + /* glsl */`varying vec3 vW, vN; varying float vS;
      float en(float s, float a, float b){ return step(a, s) * step(s, b); }
      vec3 campo(vec2 p, float x, vec3 n, float l){ // parcelas con surcos a lo largo de la marcha
        vec2 q = vec2((x + 30.0 * sin(p.y * 0.0021)) / 85.0, p.y / 190.0), k = floor(q), h = h23(k).xy, f = fract(q); float t = h23(k + 19.0).x; vec3 c = t < 0.40 ? vec3(0.78, 0.56, 0.20) : t < 0.60 ? vec3(0.30, 0.42, 0.12) : t < 0.8 ? vec3(0.50, 0.29, 0.15) : vec3(0.86, 0.70, 0.34);
        float w = fwidth(x) * 0.9, su = 0.5 + 0.5 * sin(x * 4.2); c *= mix(1.0, 0.62 + 0.55 * su, smoothstep(0.9, 0.1, w)); c *= 0.72 + 0.56 * veta(p, 0.045).r; float lin = smoothstep(0.022, 0.006, min(f.x, 1.0 - f.x)); c = mix(c, vec3(0.16, 0.24, 0.08), lin * 0.8);
        float cam = smoothstep(2.6, 2.2, abs(x)); c = mix(c, vec3(0.70, 0.55, 0.38) * (0.75 + 0.4 * veta(p, 0.12).g) * (1.0 - 0.25 * smoothstep(0.4, 0.1, abs(abs(x) - 1.2))), cam); return c; }
      vec3 calle(vec2 p, float x, float medio, float l){ // calzada de medio metros a cada lado, aceras y manzanas
        float a = abs(x), w = fwidth(x); vec3 c = vec3(0.17, 0.175, 0.185) * (0.8 + 0.4 * veta(p, 0.16).r); c = mix(c, vec3(0.75), smoothstep(0.09 + w, 0.09, abs(a - medio * 0.5)) * mix(0.45, step(0.5, fract(p.y / 9.0)), calma(9.0))); c = mix(c, vec3(0.78, 0.60, 0.12), smoothstep(0.10 + w, 0.10, abs(a - 0.18)) * 0.9);
        float ac = smoothstep(medio - w, medio + w, a); c = mix(c, vec3(0.56, 0.54, 0.50) * (0.85 + 0.25 * veta(p, 0.2).g), ac); return mix(c, vec3(0.40, 0.385, 0.36) * (0.7 + 0.6 * texture2D(tRuido, p * 0.004).r), smoothstep(medio + 5.0, medio + 8.0, a)); }
      void main(){
        vec3 v = vW - cameraPosition; float l = length(v), s = vS, x = vW.x, a = abs(x); v /= l; vec3 n = normalize(vN); if (n.y < 0.0) n = -n;
        if (abs(s - ${F(CERRO.s)}) < 200.0 && length(vec2(x, vW.y - 0.95)) < ${F(CERRO.radio)}) discard; // por aquí se pasa
        float sm = mod(s, 3000.0); vec2 p = vec2(x, sm); vec3 c; float sol = 1.0;
        float ro = 26.0 * (texture2D(tRuido, vec2(x * 0.0013, 0.31)).r - 0.5) * smoothstep(10.0, 120.0, a), e = -1.0; // e > 0: agua
        if (en(s, ${F((Z.mar + Z.costa) / 2)}, ${F(Z.ny + 40)}) > 0.0) e = min(s - ${z('mar')} + ro, ${z('ny')} - s + ro);
        else if (en(s, ${F(Z.pacifico - 90)}, ${F(Z.muralla + 60)}) > 0.0) e = min(s - ${z('pacifico')} + ro, ${z('muralla')} + 20.0 - s + ro);
        else if (en(s, ${F(Z.estambul - 60)}, ${F(Z.roma + 20)}) > 0.0) e = min(min(s - ${z('estambul')} + ro, ${z('roma')} - s + ro), 190.0 + 60.0 * sin(sm * 0.006) - a);
        if (e > 0.0) { gl_FragColor = vec4(revela(bruma(mar(vW, p, v, l, e), cameraPosition, vW)), 1.0); return; }
        float ve = veta(p, 0.03).r, ve2 = veta(p + 50.0, 0.011).g;
        if (s < ${F(Z.campo - 20)} || s > ${F(Z.ciudad2 + 10)}) c = calle(p, x, 6.5, l);
        else if (s < ${F(Z.costa + 60)}) { c = campo(p, x, n, l); c = mix(c, vec3(0.30, 0.34, 0.13) * (0.6 + 0.8 * ve), smoothstep(0.985, 0.93, n.y)); c = mix(c, vec3(0.88, 0.76, 0.55), smoothstep(${F(Z.costa - 40)}, ${F(Z.costa + 60)}, s)); }
        else if (s < ${F(Z.mar + 60)}) { c = vec3(0.88, 0.76, 0.55) * (0.82 + 0.3 * ve); c *= mix(1.0, 0.62, smoothstep(-22.0, -4.0, e)); }
        else if (s < ${F(Z.canon + 30)}) c = calle(p, x, 11.0, l);
        else if (s < ${F(Z.pacifico + 60)}) { float y = vW.y + 2.5 * (veta(p, 0.008).r - 0.5) * 6.0, b = fract(y / 11.0), b2 = fract(y / 3.1); c = mix(vec3(0.72, 0.27, 0.12), vec3(0.92, 0.55, 0.30), smoothstep(0.35, 0.5, b) * smoothstep(1.0, 0.85, b)); c *= 0.80 + 0.28 * smoothstep(0.3, 0.6, b2); c = mix(c, vec3(0.80, 0.42, 0.22) * (0.7 + 0.55 * ve), smoothstep(0.80, 0.95, n.y));
          float q = smoothstep(0.5, 0.62, ve2) * smoothstep(0.9, 0.98, n.y); c = mix(c, vec3(0.42, 0.40, 0.20), q * 0.5); }
        else if (s < ${F(Z.samarcanda - 40)}) { c = mix(vec3(0.10, 0.24, 0.07), vec3(0.26, 0.38, 0.12), ve) * (0.7 + 0.7 * ve2); c = mix(c, vec3(0.42, 0.38, 0.30), smoothstep(0.86, 0.70, n.y) * 0.7); }
        else if (s < ${F(Z.estambul)}) c = vec3(0.86, 0.68, 0.42) * (0.78 + 0.38 * ve) * (0.85 + 0.3 * ve2);
        else if (s < ${F(Z.roma - 30)}) c = mix(vec3(0.20, 0.32, 0.12), vec3(0.62, 0.52, 0.38), ve2) * (0.7 + 0.5 * ve);
        else if (s < ${F(Z.campo2)}) { c = mix(vec3(0.46, 0.41, 0.34), vec3(0.34, 0.42, 0.16), smoothstep(14.0, 40.0, a) * smoothstep(0.4, 0.55, ve2)) * (0.75 + 0.45 * ve); }
        else c = campo(p, x, n, l);
        c = pow(c, vec3(1.55)) * 0.95; c *= luz(n, sol); gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 60; m.name = 'tierra'; return m;
}

/** El túnel que se abre en el cerro: capas de tierra, raíces y piedras. Lo que asoma por encima de la hierba no se dibuja. */
export function tunel() {
  const L = 330, g = new THREE.CylinderGeometry(CERRO.radio + 0.05, CERRO.radio + 0.05, L, 28, 24, true).rotateX(Math.PI / 2).translate(0, 0.95, 0), m = new THREE.Mesh(g, material({ side: THREE.BackSide,
    vert: /* glsl */`uniform float uS; uniform sampler2D tRuido; varying vec3 vW, vN; varying float vA, vS; ${GLSL_ALTO} void main(){ vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vS = uS - q.z; vA = alto(vS, 0.0); vN = -normal; gl_Position = projectionMatrix * viewMatrix * q; }`,
    frag: /* glsl */`varying vec3 vW, vN; varying float vA, vS; void main(){ if (vW.y > vA - 0.05) discard; float sm = mod(vS, 1000.0), h = vA - vW.y; vec2 p = vec2(atan(vW.y - 0.95, vW.x) * 3.4, sm); float o = (veta(p, 0.02).r - 0.5) * 3.0, y = vW.y + o + sm * 0.05, b = fract(y / 2.6), k = floor(y / 2.6); vec3 t = h23(vec2(k, 3.0));
      vec3 c = mix(vec3(0.40, 0.23, 0.12), vec3(0.74, 0.52, 0.30), t.x); c = mix(c, vec3(0.62, 0.24, 0.13), step(0.75, t.y)); c *= 0.75 + 0.4 * smoothstep(0.0, 0.25, b); c *= 0.7 + 0.6 * veta(p, 0.11).g; c = mix(c, vec3(0.20, 0.13, 0.07), smoothstep(2.6, 0.4, h)); c = mix(c, vec3(0.90, 0.86, 0.76), smoothstep(0.60, 0.68, veta(p + 9.0, 0.16).b) * 0.8);
      float cerca = exp(-length(vW - cameraPosition) * 0.035), boca = exp(-h * 0.10); c *= 0.16 + 0.75 * cerca + 0.35 * boca; gl_FragColor = vec4(revela(c * vec3(1.15, 1.0, 0.85)), 1.0); }` })); m.name = 'túnel'; m.renderOrder = 6; return m;
}
export { LARGO };
