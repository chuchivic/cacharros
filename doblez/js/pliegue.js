// El pliegue: la ciudad se construye plana y se dobla al dibujarla.
// En plano, un punto es (x, y, -s): x a lo ancho, y la altura y s lo que se ha avanzado por la ciudad, de 0 a FIN.
// Hay dos dobleces, uno por río. Cada uno es un arco de largo L que empieza en C[k] y gira T[k] radianes.
// La misma cuenta está dos veces: aquí, para tocar y chocar, y en GLSL, para pintar.
import * as THREE from 'three';
export const C = [150, 280], L = 40, FIN = 460, W = 75, SUELO = 7, MUESTRAS = 40;
export const T = [0, 0];                                   // los dos ángulos de ahora
const MIN = .002;

// Dónde empieza cada tramo recto con unos ángulos dados: posición (u hacia delante, v hacia arriba) y giro
export function tramos(t = T) {
  const r = []; let u = 0, v = 0, a = 0, s = 0;
  for (let k = 0; k < 2; k++) {
    r.push({ u, v, a, s0: s, s1: C[k] }); const d = C[k] - s; u += d * Math.cos(a); v += d * Math.sin(a);
    const g = Math.max(MIN, t[k]), R = L / g; u += R * (Math.sin(a + g) - Math.sin(a)); v += R * (Math.cos(a) - Math.cos(a + g)); a += g; s = C[k] + L;
  }
  r.push({ u, v, a, s0: s, s1: FIN }); return r;
}
// (s, h) -> {u, v, a}
export function dobla(s, h = 0, t = T) {
  let u = 0, v = 0, a = 0, ult = 0;
  for (let k = 0; k < 2; k++) {
    const d = k ? Math.min(Math.max(s - ult, 0), C[k] - ult) : Math.min(s, C[k]); u += d * Math.cos(a); v += d * Math.sin(a);
    const g = Math.max(MIN, t[k]), R = L / g, b = g * Math.min(Math.max(s - C[k], 0), L) / L;
    u += R * (Math.sin(a + b) - Math.sin(a)); v += R * (Math.cos(a) - Math.cos(a + b)); a += b; ult = C[k] + L;
  }
  const d = Math.max(s - ult, 0); u += d * Math.cos(a) - h * Math.sin(a); v += d * Math.sin(a) + h * Math.cos(a); return { u, v, a };
}
// Lo mismo, en el mundo de three
export function punto(x, h, s, out = new THREE.Vector3(), t = T) { const p = dobla(s, h, t); return out.set(x, p.v, -p.u); }
export function arriba(s, out = new THREE.Vector3(), t = T) { const a = dobla(s, 0, t).a; return out.set(0, Math.cos(a), Math.sin(a)); }
const EJE = new THREE.Vector3(1, 0, 0);
export const giro = (s, q = new THREE.Quaternion(), t = T) => q.setFromAxisAngle(EJE, dobla(s, 0, t).a);

export const U = { uT: { value: new THREE.Vector2(MIN, MIN) }, uVis: { value: new Float32Array(MUESTRAS).fill(1) }, uTiempo: { value: 0 }, uNoche: { value: 0 }, uAgarra: { value: new THREE.Vector2() }, uLluvia: { value: 0 } };
export const GLSL = /* glsl */`
uniform vec2 uT; uniform float uVis[${MUESTRAS}]; uniform float uTiempo, uNoche, uLluvia; uniform vec2 uAgarra;
vec3 doblar(vec3 p, out float a){
  float s=-p.z, u, v=0., g, R, b, d; a=0.;
  u=min(s,${C[0]}.);
  g=max(uT.x,${MIN}); R=${L}./g; b=g*clamp(s-${C[0]}.,0.,${L}.)/${L}.; u+=R*sin(b); v+=R*(1.-cos(b)); a=b;
  d=clamp(s-${C[0] + L}.,0.,${C[1] - C[0] - L}.); u+=d*cos(a); v+=d*sin(a);
  g=max(uT.y,${MIN}); R=${L}./g; b=g*clamp(s-${C[1]}.,0.,${L}.)/${L}.; u+=R*(sin(a+b)-sin(a)); v+=R*(cos(a)-cos(a+b)); a+=b;
  d=max(s-${C[1] + L}.,0.); u+=d*cos(a)-p.y*sin(a); v+=d*sin(a)+p.y*cos(a);
  return vec3(p.x,v,-u); }
vec3 girar(vec3 n, float a){ float c=cos(a), q=sin(a); return vec3(n.x, n.y*c-n.z*q, n.z*c+n.y*q); }
float cielo(float s){ float f=clamp(s/${FIN}.,0.,1.)*${MUESTRAS - 1}.; int i=int(f); return mix(uVis[i],uVis[min(i+1,${MUESTRAS - 1})],fract(f)); }`;

// Cuánto cielo ve cada punto de la calle: se tiran rayos en el corte de la ciudad. De aquí sale la luz de relleno
// y cuándo se encienden las ventanas: donde la otra mitad te tapa, se hace de noche.
const N = 30, RAYOS = 9;
export function mideCielo() {
  const P = []; for (let i = 0; i <= N; i++) P.push(dobla(FIN * i / N));
  for (let i = 0; i < MUESTRAS; i++) {
    const p = dobla(FIN * i / (MUESTRAS - 1), 4); let luz = 0, tot = 0;
    for (let r = 0; r < RAYOS; r++) {
      const f = (r + .5) / RAYOS * Math.PI, a = p.a + f, du = Math.cos(a), dv = Math.sin(a), peso = Math.sin(f); tot += peso; let tapa = false;
      for (let j = 0; j < N && !tapa; j++) { const A = P[j], B = P[j + 1], eu = B.u - A.u, ev = B.v - A.v, den = du * ev - dv * eu; if (Math.abs(den) < 1e-6) continue;
        const wu = A.u - p.u, wv = A.v - p.v, q = (wu * ev - wv * eu) / den, k = (wu * dv - wv * du) / den; tapa = q > 9 && k >= 0 && k <= 1; }
      if (!tapa) luz += peso * (.62 + .38 * Math.max(-.6, dv));
    }
    // a lo ancho también entra luz, por los lados: nunca se queda negro
    U.uVis.value[i] = .16 + .84 * luz / tot;
  }
}

// Le enseña a doblarse a un material de three. `pre` mueve el punto en plano, antes de doblarlo (coches, gente)
export function pliega(m, { pre = '', cab = '', color = '', brilla = '' } = {}) {
  const prof = m.isMeshDepthMaterial;
  const nucleo = `vec3 pP=position, nP=${prof ? 'vec3(0.,1.,0.)' : 'normal'}; ${pre} float aP; vec3 pF=doblar(pP,aP), nF=girar(nP,aP);`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    const vv = prof ? '' : 'attribute vec4 aF; varying vec4 vF; varying vec3 vN, vP; varying float vC;';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL}\n${vv}\n${cab}`);
    if (prof) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `${nucleo} vec3 transformed=pF;`);
    else s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `${nucleo} vF=aF; vN=nF; vP=pP; vC=cielo(-pP.z);`)
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=(viewMatrix*vec4(nF,0.)).xyz;').replace('#include <begin_vertex>', 'vec3 transformed=pF;');
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition=viewMatrix*vec4(transformed,1.); gl_Position=projectionMatrix*mvPosition;').replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(transformed,1.);');
    if (prof) return;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}\nvarying vec4 vF; varying vec3 vN, vP; varying float vC;
float azar(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(azar(i),azar(i+vec2(1,0)),f.x),mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 brillo=vec3(0.); float osc=clamp(max(1.15-vC*1.25,uNoche),0.,1.); ${color}`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=brillo; ${brilla}`)
      .replace('#include <aomap_fragment>', `vec3 nn=normalize(vN); float al=nn.y*.5+.5;
 vec3 amb=mix(mix(vec3(.62,.44,.42),vec3(.60,.74,1.02),al),mix(vec3(.10,.10,.2),vec3(.13,.18,.38),al),uNoche)*vC*.78+vec3(.10,.075,.09)*osc+vec3(.05,.06,.12)*uNoche;
 reflectedLight.indirectDiffuse=diffuseColor.rgb*amb;`);
  };
  m.customProgramCacheKey = () => 'doblez' + pre + color + prof; return m;
}

// Rayo contra la ciudad doblada: en qué tramo cae y en qué sitio
export function toca(o, d) {
  let mejor = null; const t = tramos();
  t.forEach((r, i) => { const c = Math.cos(r.a), q = Math.sin(r.a), nv = c, nz = q, den = d.y * nv + d.z * nz; if (Math.abs(den) < 1e-5) return;
    const k = -((o.y - r.v) * nv + (o.z + r.u) * nz - 7) / den; if (k < 0 || mejor && k > mejor.k) return;
    const x = o.x + d.x * k, y = o.y + d.y * k - r.v, z = o.z + d.z * k + r.u, s = r.s0 + y * q - z * c;
    if (Math.abs(x) < W && s > r.s0 - (i ? L * .7 : 0) && s < r.s1 + (i < 2 ? L * .3 : 0)) mejor = { k, i, x, s }; });
  return mejor;
}
