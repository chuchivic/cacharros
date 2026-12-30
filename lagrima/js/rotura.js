// La rotura entera, en función del tiempo de la película (tau, en segundos): dónde va la grieta, qué se ha deshecho y dónde está cada esquirla.
// Nada se acumula de un cuadro a otro, así que el dedo puede llevarla adelante y atrás.
import * as THREE from 'three'; import { R, sm, RUIDO } from './lagrima.js';
const { exp, max, min, PI, sqrt, abs, cos, sin } = Math, V = THREE.Vector3;
export const CORTE = 2.9, T0 = .45, DUR = 5, T1 = T0 + DUR, T2 = T1 + .65, TA = T2 + 1.7, FIN = TA + 3.6;
const RAMPA = .4, LENTO = .1, CAB = .55, TARDA = .5, G = 22, K = 1.6, KP = 6;
// El tiempo de los trozos: a cámara lenta hasta TA y, de golpe, a su paso
export const debris = t => { const x = min(1, max(0, (t - TA) / RAMPA)); return max(0, LENTO * t + (1 - LENTO) * (RAMPA * (x * x * x - x ** 4 / 2) + max(0, t - TA - RAMPA))); };

const CAE = `uniform float uD; vec3 vuela(vec3 p, vec3 v, float t, float k, float g){ float e = (1. - exp(-k*t))/k; return p + v*e + vec3(0., g*(e - t)/k, 0.); }`;
const EV = `${CAE} attribute vec3 aP, aV; attribute vec4 aG, aC; attribute vec3 aE; attribute vec3 aB; uniform float uVa; varying vec3 vW, vB; varying float vS; varying float vV;
mat3 gira(vec3 a, float b){ float s = sin(b), c = cos(b), o = 1. - c; return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c); }
void main(){ float t = uD - aC.x, tl = aC.y, tv = min(t, tl); vec3 c = vuela(aP, aV, tv, ${K.toFixed(1)}, ${G.toFixed(1)}); float an = aG.w*tv;
  if (t > tl) { float x = t - tl, e = exp(-${K.toFixed(1)}*tl), vy = abs(aV.y*e - ${G.toFixed(1)}*(1. - e)/${K.toFixed(1)}), vb = min(vy*.28, 2.6), f = min(x, 2.*vb/${G.toFixed(1)}); c.xz += aV.xz*e*.5*(1. - exp(-7.*x))/7.; c.y = aC.z + vb*f - ${(G / 2).toFixed(1)}*f*f; an += aG.w*.4*f; }
  vec3 p = gira(aG.xyz, an)*(position*aE)*aC.w*step(0., t); vB = aB; vec3 ve = aV*exp(-${K.toFixed(1)}*tv) + vec3(0., -${G.toFixed(1)}*tv*.6, 0.); float rap = length(ve); ve /= max(rap, .01); if (t < tl) p += ve*dot(p, ve)*min(rap*uVa*.02/aC.w, 7.); p *= smoothstep(.12, .7, distance(c, cameraPosition)); vec4 w = vec4(c + p, 1.); vW = w.xyz; vS = aG.w; vV = t > tl ? 0. : 1.; gl_Position = projectionMatrix*viewMatrix*w; }`;
const EF = `uniform samplerCube uEnv; uniform vec3 uLuz, uCen; uniform float uFlash, uAmb; varying vec3 vW, vB; varying float vS, vV;
void main(){ vec3 N = normalize(cross(dFdx(vW), dFdy(vW))), Vw = normalize(cameraPosition - vW); if (dot(N,Vw) < 0.) N = -N; float c = dot(N,Vw), F = .05 + .95*pow(1. - c, 5.);
  vec3 re = reflect(-Vw, N), col = mix(textureCube(uEnv, refract(-Vw, N, .667)).rgb*.35, textureCube(uEnv, re).rgb*1.5, F + .1)*uAmb;
  vec3 w3 = fwidth(vB), bb = smoothstep(vec3(0.), w3*1.6 + .035, vB); float filo = 1. - min(bb.x, min(bb.y, bb.z)); // el canto, que es lo que brilla de un vidrio roto
  float e = max(dot(re, normalize(uLuz - vW)), 0.); vec3 pr = .55 + .45*cos(6.283*(dot(N, vec3(1.7,2.3,1.1)) + vec3(0.,.33,.67)));
  col += (pow(e, 90.)*26. + pow(e, 8.)*.18)*mix(vec3(1.,.93,.82), pr*1.5, .45)*(.3 + .7*uAmb);
  vec3 dc = uCen - vW; float a = dot(dc,dc), de = abs(dot(N, normalize(dc))), dr = max(dot(re, normalize(dc)), 0.); vec3 fl = uFlash*vec3(.75,.88,1.)/(.35 + a); col += fl*(.12 + pow(de, 6.)*1.6 + pow(dr, 20.)*14.)*(.5 + pr*.8) + filo*(fl*1.6 + vec3(.5,.6,.7)*.22*uAmb);
  gl_FragColor = vec4(min(col, 40.), clamp(.3 + F*.5 + filo*.5, 0., 1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const PV = `${CAE} uniform float uPx, uT; attribute vec3 aP, aV; attribute vec4 aC; varying float vA; varying float vH;
void main(){ float t = uD - aC.x; vec3 c = vuela(aP, aV, max(t, 0.), ${KP.toFixed(1)}, .5); c += sin(c.yzx*5. + aC.z*40. + t*2.)*.04*min(t*3., 1.); vec4 mv = viewMatrix*vec4(c, 1.); gl_Position = projectionMatrix*mv; float cerca = smoothstep(.06, .5, -mv.z);
  float tam = aC.y*(1. + 1.8*(1. - exp(-t*5.))); gl_PointSize = clamp(tam*uPx/-mv.z, 1., 160.); vH = aC.z; vA = t < 0. ? 0. : aC.w*exp(-t*1.5)*cerca*min(t*30. + .2, 1.); }`;
const PF = `uniform vec3 uCol; varying float vA, vH; void main(){ float d = length(gl_PointCoord - .5)*2., a = max(0., 1. - d); a *= a*vA; if (a < .001) discard; gl_FragColor = vec4(uCol*a*(.7 + .6*vH), a); }`;

export class Rotura {
  constructor(s, env, N, M) { this.N = N; this.M = M; const u = v => ({ value: v }), base = new THREE.TetrahedronGeometry(1, 0), g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', base.attributes.position); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 12 }, (_, i) => [0, 1, 2].map(j => +(i % 3 == j))).flat()), 3)); this.uD = u(-1);
    const i = (g, n, k, c) => g.setAttribute(n, new (k ? THREE.InstancedBufferAttribute : THREE.BufferAttribute)(new Float32Array((k ? N : M) * c), c)); for (const [n, c] of [['aP', 3], ['aV', 3], ['aG', 4], ['aC', 4], ['aE', 3]]) i(g, n, 1, c); g.instanceCount = N;
    this.m = new THREE.ShaderMaterial({ vertexShader: EV, fragmentShader: EF, side: THREE.DoubleSide, transparent: true, uniforms: { uVa: u(0), uD: this.uD, uEnv: u(env), uLuz: u(new V(-3, 9, 4)), uCen: u(new V), uFlash: u(0), uAmb: u(1) } }); this.o = new THREE.Mesh(g, this.m);
    const h = this.h = new THREE.BufferGeometry(); i(h, 'position', 0, 3); for (const [n, c] of [['aP', 3], ['aV', 3], ['aC', 4]]) i(h, n, 0, c); this.pm = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uD: this.uD, uPx: u(900), uT: u(0), uCol: u(new THREE.Color(.5, .62, .8)) } }); this.po = new THREE.Points(h, this.pm);
    for (const o of [this.o, this.po]) { o.frustumCulled = false; o.visible = false; s.add(o); } }
  // Reparte las esquirlas por el vidrio y calcula dónde caerá cada una. suelo(x, z, y) da la altura de lo que tiene debajo
  prepara(lag, rnd, suelo) { this.lag = lag; const n = 400, T = this.tabla = [[0, CORTE]]; let a = 0; for (let i = 1; i <= n; i++) { const s = CORTE - (CORTE + R) * i / n; a += (CORTE + R) / n / max(.02, lag.f.radio(max(0, s))) ** .4; T.push([a, s]); } for (const t of T) t[0] *= DUR / a;
    this.wf = i => lag.f.en(i).w; this.wmin = this.wf(CAB); this.cen = lag.mundo(0).p; this.tot = CORTE + R; const at = this.g.attributes, bola = () => { let v; do v = new V(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < .001); return v; }, D2 = debris(T2);
    const sitio = cola => { if (cola) { const s = CAB + (CORTE - CAB) * rnd() ** 1.3, e = lag.mundo(s), an = rnd() * 2 * PI, o = e.N.clone().multiplyScalar(cos(an)).addScaledVector(e.B, sin(an)), f = sqrt(rnd()); return { p: e.p.clone().addScaledVector(o, e.r * f), o, r: e.r, T: e.T, D: LENTO * (this.llega(s) + TARDA) + rnd() * .012 }; }
      let s, e; do { s = -R + (CAB + R) * rnd(); e = lag.f.en(s); } while (rnd() > (e.r / R) ** 2); const m = lag.mundo(s), an = rnd() * 2 * PI, f = sqrt(rnd()), p = m.p.addScaledVector(m.N.multiplyScalar(cos(an)).addScaledVector(m.B, sin(an)), m.r * f), o = p.clone().sub(this.cen).addScaledVector(bola(), .16).normalize(); return { p, o, r: m.r, T: m.T, D: D2, cab: 1 }; };
    for (let i = 0; i < this.N; i++) { const c = i < this.N * .3, q = sitio(c), v = q.o.clone(), x = rnd(); if (c) v.multiplyScalar(q.r * (8 + 34 * x * x) + .1).addScaledVector(q.T, (rnd() - .3) * 1.2).addScaledVector(bola(), .15); else { v.multiplyScalar(4 + 20 * x ** 1.7); v.y += 1.5; if (v.y < 0) v.y *= -.35; }
      const tam = c ? q.r * (.08 + .3 * rnd() ** 2) + .003 : .006 + .045 * rnd() ** 6 + .012 * rnd(), al = (t, y) => { const e = (1 - exp(-K * t)) / K; return q.p.y + v.y * e + G * (e - t) / K - y; }, cae = y => { let t = 6; for (let j = 0; j < 14; j++) t -= al(t, y) / (v.y * exp(-K * t) + G * (exp(-K * t) - 1) / K); return max(0, t); }, donde = t => { const e = (1 - exp(-K * t)) / K; return [q.p.x + v.x * e, q.p.z + v.z * e]; };
      let y = suelo(...donde(cae(0)), true), t; if (y !== 0 || q.p.y < 0) y = suelo(1e3, 0); y += tam * .35; t = cae(y); const ax = bola().normalize();
      at.aP.setXYZ(i, ...q.p); at.aV.setXYZ(i, ...v); at.aG.setXYZW(i, ...ax, (rnd() - .5) * (c ? 40 : 46)); at.aC.setXYZW(i, q.D, t, y, tam); at.aE.setXYZ(i, .5 + rnd(), .35 + .6 * rnd(), rnd() < .25 ? 1.6 + rnd() * 1.8 : .7 + rnd() * .7); }
    const b = this.h.attributes; for (let i = 0; i < this.M; i++) { const c = i < this.M * .5, q = sitio(c), v = q.o.clone().multiplyScalar(c ? q.r * (14 + 40 * rnd()) + .15 : 3 + 20 * rnd() ** 1.5).addScaledVector(bola(), c ? .3 : 2); b.aP.setXYZ(i, ...q.p); b.aV.setXYZ(i, ...v); b.aC.setXYZW(i, q.D, c ? q.r * (.35 + rnd()) + .006 : .03 + .2 * rnd() ** 3, rnd(), c ? .5 : .28); }
    for (const A of [at, b]) for (const k in A) if (k != 'position') A[k].needsUpdate = true; this.m.uniforms.uCen.value.copy(this.cen); }
  llega(s) { const T = this.tabla, i = min(400, max(0, (CORTE - s) / (CORTE + R) * 400)), k = i | 0; return T0 + T[k][0] + ((T[k + 1] ?? T[k])[0] - T[k][0]) * (i - k); }
  frente(t) { t -= T0; const T = this.tabla; if (t <= 0) return CORTE; if (t >= DUR) return -R; let a = 0, b = 400; while (b - a > 1) { const m = a + b >> 1; T[m][0] < t ? a = m : b = m; } return T[a][1] + (T[b][1] - T[a][1]) * (t - T[a][0]) / (T[b][0] - T[a][0]); }
  // Deja la rotura como está en el instante tau y dice lo que hace falta para la cámara, la luz y el sonido
  pon(tau, px) { this.lag.o.material = this.lag.g; const s = this.frente(tau), sd = this.frente(tau - TARDA), l = this.lag, u = l.u, D = debris(tau), fl = tau < T2 ? 0 : exp(-(tau - T2) * 3.2), k = (CORTE - s) / this.tot;
    u.uCorte.value = this.wf(CORTE); u.uFrente.value = tau < T0 ? this.wf(CORTE) + 2 * (1 - tau / T0) : this.wf(s) - 3.4 * sm(T1 - .25, T1 + .3, tau); u.uDes.value = tau < T0 + TARDA ? 999 : max(this.wmin, this.wf(sd)) + 2.6; u.uPolar.value = sm(.05, .55, tau) * (1 - sm(TA, TA + 1.2, tau)); u.uAmb.value = 1 - .72 * sm(.1, .6, tau); u.uAscua.value = .12 * sm(T1 - .2, T1 + .2, tau) + 1.6 * sm(T1 + .1, T2, tau) ** 4; l.o.visible = tau < T2;
    this.uD.value = D; this.m.uniforms.uVa.value = (debris(tau + .01) - debris(tau - .01)) / .02; this.o.visible = this.po.visible = true; this.m.uniforms.uFlash.value = fl * .8 + .5 * sm(T0, T0 + .5, tau) * (tau < T2 ? .25 : exp(-(tau - T2) * .8)); const vuelve = sm(TA, TA + 1.6, tau); this.m.uniforms.uAmb.value = .35 + .65 * vuelve; this.pm.uniforms.uPx.value = px;
    // lo que pasa de verdad: 1.500 metros por segundo, y cada unidad son 2 cm
    const us = (CORTE - s) * .02 / 1500 * 1e6, ds = (this.frente(tau - .05) - this.frente(tau + .05)) / .1, veces = ds > .001 ? 1500 / (ds * .02) : 0; return { s, k, D, fl, us, veces, vuelve, p: l.mundo(max(-R * .6, s)) }; }
  quita() { this.o.visible = this.po.visible = false; this.uD.value = -1; }
}
