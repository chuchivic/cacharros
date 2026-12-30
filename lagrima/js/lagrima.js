// La lágrima: su forma y su vidrio. Todo lo de dentro (grietas, colores) se calcula en unas coordenadas propias, medidas en radios:
// w a lo largo y dos a lo ancho. Así el dibujo es igual de fino en el hilo, que mide medio milímetro, que en la cabeza.
import * as THREE from 'three';
const { sin, cos, exp, sqrt, min, max, PI } = Math, V = THREE.Vector3;
export const R = .5; // el radio de la cabeza. Una unidad son 2 cm
const NH = 26, NT = 190, NR = 36;
export const sm = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export class Forma {
  constructor(o) { const n = (NH + NT + 1) * NR, A = this.A = { position: 3, normal: 3, aT: 3, aN: 3, aQ: 4 }, g = this.geo = new THREE.BufferGeometry(), idx = [];
    for (let i = 0; i < NH + NT; i++) for (let j = 0; j < NR; j++) { const a = i * NR + j, b = i * NR + (j + 1) % NR, c = a + NR, d = b + NR; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx); for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * A[k]), A[k])); this.pon(o); }
  // L: largo de la cola; riza: cuánto se curva; sube: cuánto se levanta la punta; tiembla: las ondas del hilo; ancho: 0 mientras cae (cuello corto), 1 ya hecha
  pon({ L = 4.2, riza = .5, sube = .3, tiembla = .3, semilla = 1 } = {}) {
    this.L = L; const s1 = .5 * R, E = this.E = [], q = new THREE.Quaternion, at = this.geo.attributes, k0 = min(1.75 * R, L * .45);
    this.radio = s => s <= 0 ? R * sqrt(max(0, 1 - (s / R) ** 2)) : (R * .05 + R * .95 * exp(-((s / k0) ** 1.75))) * (1 - sm(L - .2, L, s) * .96);
    let p = new V(-R, 0, 0), T = new V(1, 0, 0), N = new V(0, 1, 0), B = new V(0, 0, 1), sa = -R, w = -1;
    for (let i = 0; i <= NH + NT; i++) { const s = i <= NH ? -R * cos(PI / 2 * i / NH) : L * ((i - NH) / NT) ** 1.25, r = this.radio(s), ds = s - sa;
      if (i) { const u = max(0, (s - s1) / (L - s1)), th = riza * 2.2 * u * u + tiembla * .35 * u * sin(u * 7 + semilla), ph = sube * 1.6 * u * u + tiembla * .2 * u * sin(u * 9 + semilla * 2), nT = new V(cos(ph) * cos(th), sin(ph), cos(ph) * sin(th));
        p = p.clone().addScaledVector(T, ds / 2).addScaledVector(nT, ds / 2); q.setFromUnitVectors(T, nT); N = N.clone().applyQuaternion(q); B = B.clone().applyQuaternion(q); T = nT; w = s <= 0 ? s / R : w + ds / max(.012, r); }
      sa = s; E.push({ s, w, p, T, N, B, r }); const ro = s <= 0 ? R : max(r, .012), dr = s <= 0 ? 0 : (this.radio(s + .003) - this.radio(max(0, s - .003))) / .006;
      for (let j = 0; j < NR; j++) { const a = j / NR * 2 * PI, ca = cos(a), sa = sin(a), k = i * NR + j, o = N.clone().multiplyScalar(ca).addScaledVector(B, sa), v = p.clone().addScaledVector(o, r), n = s <= 0 ? (i ? v.clone().normalize() : new V(-1, 0, 0)) : o.addScaledVector(T, -dr).normalize();
        at.position.setXYZ(k, v.x, v.y, v.z); at.normal.setXYZ(k, n.x, n.y, n.z); at.aT.setXYZ(k, T.x, T.y, T.z); at.aN.setXYZ(k, N.x, N.y, N.z); at.aQ.setXYZW(k, w, ca * r / ro, sa * r / ro, r / R); } }
    for (const k in this.A) at[k].needsUpdate = true; }
  en(s) { const E = this.E; let a = 0, b = E.length - 1; while (b - a > 1) { const m = a + b >> 1; E[m].s < s ? a = m : b = m; } const A = E[a], Z = E[b], k = min(1, max(0, (s - A.s) / (Z.s - A.s))), l = c => A[c].clone().lerp(Z[c], k);
    return { p: l('p'), T: l('T').normalize(), N: l('N').normalize(), B: l('B').normalize(), r: A.r + (Z.r - A.r) * k, w: A.w + (Z.w - A.w) * k }; }
}

export const RUIDO = `
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float ruido(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const VERT = `attribute vec3 aT, aN; attribute vec4 aQ; varying vec3 vW, vNw, vD; varying vec4 vQ; uniform vec3 uCamO;
void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vNw = mat3(modelMatrix)*normal; vQ = aQ;
  vec3 v = position - uCamO, B = cross(aT, aN); vec3 d = refract(normalize(v), normal, .667); vD = vec3(dot(d,aT), dot(d,aN), dot(d,B));
  gl_Position = projectionMatrix*viewMatrix*w; }`;
const FRAG = `uniform samplerCube uEnv; uniform vec3 uLuz, uCamO, uPol, uDer, uArr, uGolpe; uniform float uCalor, uFrente, uCorte, uDesde, uDes, uRet, uPolar, uT, uAmb, uAscua;
varying vec3 vW, vNw, vD; varying vec4 vQ;${RUIDO}
// Dónde ha llegado la grieta. Va por delante en dedos que se ramifican, más por el corazón que por la piel
float paso(vec3 q){ float c = clamp(1. - dot(q.yz,q.yz), 0., 1.), a = 1. - abs(2.*ruido(vec3(q.x*.45, q.yz*1.9) + 3.7) - 1.), b = 1. - abs(2.*ruido(vec3(q.x*1.5, q.yz*4.3) + 9.1) - 1.); a *= a; b *= b;
  return q.x - uFrente + (.5 + .5*c)*(1.9*a*a*a + .8*b*b) - .5; }
// El vidrio roto en astillas: celdas. Da la cercanía al borde entre dos (x) y un número propio de la astilla (y)
vec2 astilla(vec3 p){ vec3 i = floor(p - .5); float a = 9., b = 9., id = 0.; for (int k = 0; k < 8; k++) { vec3 g = i + vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)); float h = h3(g); vec3 o = g + .5 + (vec3(h, fract(h*57.3), fract(h*131.7)) - .5)*.95 - p; float d = dot(o, o); if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d; } return vec2(sqrt(b) - sqrt(a), id); }
vec3 brasa(float T){ return (vec3(1.,.2,.02)*smoothstep(.08,.4,T) + vec3(.1,.42,.07)*smoothstep(.35,.8,T) + vec3(0.,.2,.3)*smoothstep(.7,1.,T))*(.3 + 7.*T*T*T); }
// La tensión con luz polarizada: cada color se anula a un retardo distinto (en nanómetros)
vec3 franjas(float ret){ vec3 s = sin(3.14159*ret/vec3(630.,532.,455.)); return s*s; }
void main(){
  float q0 = vQ.x; if (q0 > uCorte || q0 < uDesde) discard;
  float bor = 0.; if (uDes < 900.) { float j = q0 - uDes + (ruido(vec3(q0*1.6, vQ.yz*2.5)) - .5)*5.; if (j > 0.) discard; bor = smoothstep(-1.2, 0., j); }
  vec3 Vw = normalize(cameraPosition - vW), N = normalize(vNw); if (!gl_FrontFacing) N = -N; float c = clamp(dot(N,Vw), 0., 1.), rr = clamp(vQ.w, 0., 1.);
  vec3 re = reflect(-Vw, N), rf = textureCube(uEnv, re).rgb, tr;
  // Refracción de bola: el rayo se dobla al entrar y al salir. Cada color, un poco distinto
  vec3 b = -N*(1. - c)*.35; tr.r = textureCube(uEnv, refract(-Vw, N, .86) + b).r; tr.g = textureCube(uEnv, refract(-Vw, N, .84) + b).g; tr.b = textureCube(uEnv, refract(-Vw, N, .82) + b).b;
  float F = .04 + .96*pow(1. - c, 5.); vec3 col = mix(tr*exp(-vec3(.42,.12,.3)*rr*(.3 + c)), rf, F)*uAmb;
  vec3 L = normalize(uLuz - vW); float esp = max(dot(re, L), 0.); col += (pow(esp, 900.)*14. + pow(esp, 160.)*.12)*vec3(1.,.9,.75)*max(uAmb, .25);
  if (uCalor > .001) { float piel = pow(uCalor, 2.2 + 6.*(1. - rr)), nuc = uCalor*smoothstep(0., .5, rr), T = mix(piel, nuc, pow(c, 1.4)*rr); col = mix(col, col*.15, smoothstep(.15,.5,T)) + brasa(T); }

  // Los colores de la tensión
  vec2 n2 = vec2(dot(N,uDer), dot(N,uArr)); float rho = clamp(length(n2), 0., 1.), cruz = sin(2.*atan(n2.y, n2.x)); cruz *= cruz;
  float entero = 1. - smoothstep(-3.2, .4, q0 - uFrente), ret = uRet*pow(rr, .5)*(rho*rho*sqrt(max(1. - rho*rho, 0.))*2.6 + .16);
  float vis = uPol.z > 0. ? 1. - smoothstep(uPol.z - 2., uPol.z, length(gl_FragCoord.xy - uPol.xy)) : 0.;
  float dg = length(vec3(q0 - .0, vQ.y - 1., vQ.z)), onda = uGolpe.y*exp(-pow((dg - uGolpe.x)*2.2, 2.));
  if (vis > 0.) col = mix(col, franjas(ret)*cruz*2. + rf*F*.1, vis);
  float P = clamp(uPolar + onda, 0., 1.); if (P > 0.) { float r2 = ret*mix(.25 + .75*entero, 1., step(900., uFrente)) + sin(uT*2. + q0*.7)*18.; vec3 f = franjas(r2); f = mix(vec3(dot(f, vec3(.33))), f, 1.15); col = mix(col, col*.35 + max(f, 0.)*(.25 + .75*cruz)*1.2*(.25 + .75*entero), P); }

  // La grieta, mirando hacia dentro del vidrio por el rayo refractado
#ifdef GRIETA
  if (uFrente < 900.) {
    // por capas, como una cebolla: en cada una se ven sus astillas, nítidas y con paralaje
    vec3 q = vQ.xyz, d = normalize(vD); float bola = smoothstep(.2, -.2, q.x); vec3 k3 = vec3(bola, 1., 1.); float A = max(dot(d*d, k3), .06), B = dot(q*d, k3), e0 = paso(q), luz = .1 + .55*exp(-max(q0 - uFrente, 0.)*.22) + uAscua, tapa = 0.; vec3 suma = vec3(0.);
    for (int i = 0; i < PASOS; i++) { float f = float(i)/float(PASOS), ro = 1. - f*.85, C = dot(q*q, k3) - ro*ro, h = B*B - A*C; if (h < 0.) continue; float t = (-B - sqrt(h))/A; if (i == 0) t = 0.; vec3 p = q + d*t; float e = paso(p); if (e < -1.2) continue;
      float k = smoothstep(-.03, .05, e); vec2 s = astilla(p*vec3(1.5,2.5,2.5)*(1. + f*.8) + float(i)*3.7); float borde = smoothstep(.09, .0, s.x), cara = pow(s.y, 5.), ver = 1. - tapa; vec3 iris = .6 + .4*cos(6.283*(s.y*3. + vec3(0.,.33,.67)));
      suma += ver*k*(vec3(.72,.86,1.)*borde*1.15 + iris*(.05 + cara*2.2))*luz*(1. - f*.45);
      suma += ver*(vec3(.4,.7,1.)*exp(-abs(e)*7.)*.45 + vec3(1.)*exp(-e*e*420.)*5.5)*step(-1.1, e)*(i == 0 ? .5 : 1.); tapa += (1. - tapa)*k*(.16 + .4*cara + .3*borde); }
    col = col*(1. - tapa*.92) + suma;
    float dens = smoothstep(0., .1, e0), ch = step(.996, h3(floor(vec3(q0*9., vQ.yz*14.)) + floor(uT*24.)))*dens; col += ch*vec3(8.,9.,11.)*exp(-max(q0 - uFrente, 0.)*.2); }
#endif
  col += bor*vec3(.6,.8,1.)*1.6;
  gl_FragColor = vec4(min(col, 60.), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Lagrima {
  constructor(env, o, ret = 2700, pasos = 7) { this.f = new Forma(o); const u = (v => ({ value: v }));
    this.m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uEnv: u(env), uLuz: u(new V(-3, 9, 4)), uCamO: u(new V), uPol: u(new V), uDer: u(new V), uArr: u(new V), uGolpe: u(new V), uCalor: u(0), uFrente: u(999), uCorte: u(999), uDesde: u(-9), uDes: u(999), uRet: u(ret), uPolar: u(0), uT: u(0), uAmb: u(1), uAscua: u(0) } });
    // el de la grieta es el mismo con mucho más cálculo: tarda en compilarse, así que va aparte y solo se usa al romperse
    this.g = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: { GRIETA: 1, PASOS: pasos } }); this.g.uniforms = this.m.uniforms;
    this.o = new THREE.Mesh(this.f.geo, this.m); this.o.castShadow = true; this.o.frustumCulled = false; }
  get u() { return this.m.uniforms; }
  sigue(cam, t) { const u = this.u, m = this.o; m.updateMatrixWorld(); u.uCamO.value.copy(cam.position); m.worldToLocal(u.uCamO.value); u.uT.value = t; u.uDer.value.setFromMatrixColumn(cam.matrixWorld, 0); u.uArr.value.setFromMatrixColumn(cam.matrixWorld, 1); }
  mundo(s) { const e = this.f.en(s), m = this.o; m.updateMatrixWorld(); const M = m.matrixWorld; return { p: e.p.applyMatrix4(M), T: e.T.transformDirection(M), N: e.N.transformDirection(M), B: e.B.transformDirection(M), r: e.r * m.scale.x, w: e.w }; }
  entera() { this.o.material = this.m; const u = this.u; u.uFrente.value = u.uCorte.value = u.uDes.value = 999; u.uDesde.value = -9; u.uPolar.value = u.uAscua.value = u.uCalor.value = 0; u.uAmb.value = 1; u.uGolpe.value.set(0, 0, 0); this.o.visible = true; }
}
