// El pelo del gato, del niño y la pelusa de la manta: hebras de verdad, cada una con su luz, su sombra y su rebote (los del punto de donde nace).
import * as T from 'three';
import { REGLA, SOMBRA, REBOTE } from './glsl.js';
const V = /* glsl */`in vec3 raiz, dir, cae, hcol, hnoche, hrec, hpeso; in float largo, hao; in vec2 q; uniform float uPx1; ${REGLA}${REBOTE}
out vec3 vP, vT, vC, vN, vReb; out float vH, vAo; flat out vec3 vRa;
void main() { float h = q.y, l = largo * .65535; vec3 p = raiz + dir * l * h + cae * l * h * h * .55, t = normalize(dir + cae * h * 1.1); vec3 o = normalize(uOjo - p), a = normalize(cross(t, o)); 
#ifdef ESPEJO
  o = normalize(uOjoV - p); a = normalize(cross(t, o));
#endif
  float an = max((.00028 + l * .0085) * (1. - h * .85) * (h < .01 ? .3 : 1.), uPx1 * distance(p, uOjoV) * .55 * (1. - h * .6)); p += a * q.x * an; vP = p; vT = t; vH = h; vC = pow(hcol, vec3(2.2)); vN = hnoche * hnoche; vAo = hao * 1.275; vRa = raiz + dir * .006; vReb = recoge(ivec3(hrec + .5), hpeso, p);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const F = /* glsl */`precision highp float; precision highp int; ${REGLA}${SOMBRA} uniform float uPenumbra, uNoche, uReboteK, uBorde, uAncho, uGris, uEspejoZ; in vec3 vP, vT, vC, vN, vReb; in float vH, vAo; flat in vec3 vRa; out vec4 sale;
void main() { vec3 t = normalize(vT), o = normalize(uOjoV - vP), c = uGris > .5 ? vec3(.42) : vC; float hondo = mix(.68, 1.12, vH); vec3 r = c * hondo * (vN * uNoche * uPenumbra + vReb * uReboteK) * vAo; float rod = rodeo(vP);
  for (int i = 0; i < L; i++) { vec3 v = vP - uLuz[i].xyz; float d = length(v), f = uLuz[i].w - rod - d; if (f <= 0.) continue; vec3 l = -v / d; float tl = dot(t, l), to = dot(t, o), sl = sqrt(max(0., 1. - tl * tl)), so = sqrt(max(0., 1. - to * to)); vec3 w = mix(vRa, vP, .5) - uLuz[i].xyz; float so1 = toca(i, w * (1. - .008 / length(w))); vec3 e = uTinte[i] * so1 * smoothstep(0., .01, f) / (d * d + .02); e += mix(uTinte[i], vec3(uTinte[i].r), .6) * so1 / (d * d + .02) * uBorde * exp(-f / uAncho) * (.35 + vH); float x = max(0., sl * so - tl * to), contra = pow(max(0., -dot(l, o)), 3.); r += e * (c * hondo * mix(.42, 1., sl) * .72 + (vec3(.05) + c * .1) * pow(x, 26.) + c * contra * .6 * vH); }
  sale = vec4(r, distance(vP, uOjoV)); }`;
export function pelo(motor, D, parte = 1) { const n = D.hLargo.length, g = new T.InstancedBufferGeometry(), I = (k, a, s, nz) => g.setAttribute(k, new T.InstancedBufferAttribute(a, s, nz));
  // se barajan: así, dibujar menos hebras las quita por igual en todas partes
  const o = Uint32Array.from({ length: n }, (_, i) => i); let s = 5; for (let i = n - 1; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } const coge = (a, k, de = i => i) => { const r = new a.constructor(n * k); for (let i = 0; i < n; i++) { const q = de(o[i]); for (let e = 0; e < k; e++) r[i * k + e] = a[q * k + e]; } return r; }, v = i => D.hVert[i];
  g.setAttribute('q', new T.BufferAttribute(new Float32Array([-1, 0, 1, 0, -1, .33, 1, .33, -1, .68, 1, .68, 0, 1]), 2)); g.setAttribute('position', new T.BufferAttribute(new Float32Array(21), 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  I('raiz', coge(D.hRaiz, 3), 3); I('dir', coge(D.hDir, 3), 3, true); I('cae', coge(D.hCae, 3), 3, true); I('hcol', coge(D.hCol, 3), 3, true); I('largo', coge(D.hLargo, 1), 1, true); I('hnoche', coge(D.noche, 3, v), 3, true); I('hrec', coge(D.rec, 3, v), 3, false); I('hpeso', coge(D.peso, 3, v), 3, true); I('hao', coge(D.ao, 1, v), 1, true); g.instanceCount = n * parte | 0; g.total = n;
  motor.u.uPx1 = { value: .001 }; const no = motor.mat(V, F, { side: T.DoubleSide }), re = motor.mat(V, F, { side: T.DoubleSide, defines: { ESPEJO: 1 } }), m = new T.Mesh(g, no); m.frustumCulled = false; m.matrixAutoUpdate = false; m.updateMatrixWorld(true); motor.esc.add(m); m.renderOrder = 1; motor.otros.push({ obj: m, normal: no, reflejo: re }); m.parte = parte;
  // tantas hebras como se vayan a notar: de cerca, todas; de lejos, una de cada ocho
  const c = new T.Vector3(...D.sitios.gato), oj = new T.Vector3(); motor.alCribar = (reflejo, cam) => { oj.copy(cam.position); if (reflejo) oj.z = 2 * D.espejo.z - oj.z; const alto = motor.H / (2 * Math.tan(cam.fov * Math.PI / 360) * oj.distanceTo(c)), se = motor.vistos.gato || motor.vistos.nene || motor.vistos.ella; m.visible = !!se; g.instanceCount = n * m.parte * Math.max(.1, Math.min(1, (alto / 1100) ** 1.3)) | 0; }; return m; }
