// De los 478 puntos de tu cara a los músculos de Nadie. Sin DOM: también se ejecuta en Node para medirlo (pruebas/).
//
//  1. Quita la postura de la cabeza (ajuste rígido con puntos que casi no se mueven) y deja cada punto en los ejes de la cara.
//  2. Resta tu cara neutra. Lo que queda es el gesto, en centímetros de Nadie.
//  3. Busca qué mezcla de 40 formas musculares explica ese gesto (mínimos cuadrados con límites).
//  4. Lo que las formas no explican se conserva como «retoque»: tira de labios, cejas y nariz punto a punto.
//  5. Párpados y mirada van aparte, por un camino directo y casi sin filtro.
// Trabaja sin espejo (tu derecha es su derecha); la imagen final se voltea al dibujar.

export const N = 468;
const lados = (...n) => n.flatMap(x => [x + '_L', x + '_R']);
export const FORMAS = [...lados('browDown', 'browInnerUp', 'browOuterUp', 'cheekSquint', 'noseSneer', 'mouthSmile', 'mouthFrown', 'mouthDimple', 'mouthStretch', 'mouthPress', 'mouthUpperUp', 'mouthLowerDown'),
  'jawOpen', 'jawForward', 'jawLeft', 'jawRight', 'mouthClose', 'mouthFunnel', 'mouthPucker', 'mouthLeft', 'mouthRight', 'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper'];

// ── Puntos por zonas ──
const RIGIDOS = { 168: 3, 6: 3, 197: 2, 195: 2, 5: 1.5, 4: 1, 33: 1.5, 263: 1.5, 133: 1.5, 362: 1.5, 10: 1, 109: 1, 338: 1, 67: .7, 297: .7, 54: .7, 284: .7, 21: 1, 251: 1, 162: 1, 389: 1, 127: 1, 356: 1, 234: 1, 454: 1, 2: .5, 94: .5, 122: 1.5, 351: 1.5, 193: 1, 417: 1 };
export const LABIO_FUERA = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 146, 91, 181, 84, 17, 314, 405, 321, 375];
export const LABIO_DENTRO = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 95, 88, 178, 87, 14, 317, 402, 318, 324];
const LABIO_MEDIO = [73, 72, 11, 302, 303, 180, 85, 16, 315, 404, 74, 304, 90, 320, 184, 408, 77, 307];
const CEJA_CABECEO = .42;   // cm por radián, medido en los dos vídeos de Intel
const CEJAS = [46, 53, 52, 65, 55, 70, 63, 105, 66, 107, 276, 283, 282, 295, 285, 300, 293, 334, 296, 336];
const ALREDEDOR = [57, 186, 92, 165, 167, 164, 393, 391, 322, 410, 287, 43, 106, 182, 83, 18, 313, 406, 335, 273, 212, 432, 202, 422, 204, 424, 194, 418, 201, 421, 200, 216, 436, 206, 426, 203, 423, 205, 425, 207, 427, 214, 434, 192, 416];
const NARIZ = [98, 327, 64, 294, 48, 278, 115, 344, 102, 331, 129, 358, 49, 279];
const MENTON = [199, 175, 152, 148, 377, 208, 428, 171, 396, 32, 262, 140, 369, 176, 400];
const POMULOS = [50, 280, 101, 330, 36, 266, 187, 411, 123, 352, 147, 376, 118, 347, 119, 348, 120, 349];
const FRENTE = [9, 8, 151, 108, 337, 69, 299, 104, 333, 68, 298];
export const PARES = [[13, 14, 1], [82, 87, 1], [312, 317, 1], [81, 178, .9], [311, 402, .9], [80, 88, .7], [310, 318, .7]];
const PESO = new Float32Array(N);
for (const [l, w] of [[ALREDEDOR, .8], [FRENTE, .4], [POMULOS, .45], [NARIZ, .9], [MENTON, 1], [CEJAS, 2.2], [LABIO_MEDIO, 1.2], [LABIO_DENTRO, 2.2], [LABIO_FUERA, 2.8]]) for (const i of l) PESO[i] = w;
for (const i of [191, 415, 95, 324, 184, 408, 77, 307]) PESO[i] = .5;
for (const i of [61, 291]) PESO[i] = 4.5;
// puntos que además deforman la malla directamente
export const CONTROL = [...LABIO_FUERA, ...LABIO_DENTRO.filter(i => ![191, 415, 95, 324].includes(i)), ...CEJAS, ...ALREDEDOR.filter(i => ![202, 422, 192, 416].includes(i)), ...NARIZ, 199, 175, 208, 428, 32, 262, ...[50, 280, 101, 330, 187, 411], 9, 8, 151, 108, 337, 69, 299, 168, 6, 197, 5, 4, 234, 454, 152, 148, 377, 172, 397, 118, 347, 224, 444, 222, 442];

const OJO = { D: { sup: [160, 159, 158], inf: [144, 145, 153], a: 33, b: 133, iris: 468, bajo: [144, 145, 153, 163, 154] }, I: { sup: [387, 386, 385], inf: [373, 374, 380], a: 263, b: 362, iris: 473, bajo: [373, 374, 380, 390, 381] } };

const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// Autovector del mayor autovalor de una simétrica 4×4 (Jacobi: exacto con cualquier giro)
function mayorAutovector(M) {
  const a = M.slice(), v = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  for (let s = 0; s < 8; s++) for (let p = 0; p < 3; p++) for (let q = p+1; q < 4; q++) {
    const h = a[p*4+q]; if (Math.abs(h) < 1e-12) continue; const th = (a[q*5] - a[p*5]) / (2*h), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th*th+1)), c = 1/Math.sqrt(t*t+1), n = t*c;
    for (let k = 0; k < 4; k++) { const x = a[k*4+p], y = a[k*4+q]; a[k*4+p] = c*x-n*y; a[k*4+q] = n*x+c*y; }
    for (let k = 0; k < 4; k++) { const x = a[p*4+k], y = a[q*4+k]; a[p*4+k] = c*x-n*y; a[q*4+k] = n*x+c*y; }
    for (let k = 0; k < 4; k++) { const x = v[k*4+p], y = v[k*4+q]; v[k*4+p] = c*x-n*y; v[k*4+q] = n*x+c*y; }
  }
  let m = 0; for (let i = 1; i < 4; i++) if (a[i*5] > a[m*5]) m = i; const g = v[m] < 0 ? -1 : 1; return [v[m]*g, v[4+m]*g, v[8+m]*g, v[12+m]*g];
}

// Mejor giro + escala + traslación de A a B (Horn, cuaterniones). Devuelve {R (9, por filas), s, t}
export function ajusteRigido(A, B, idx, W) {
  let w = 0, ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0;
  for (let k = 0; k < idx.length; k++) { const i = idx[k] * 3, q = W[k]; w += q; ax += q*A[i]; ay += q*A[i+1]; az += q*A[i+2]; bx += q*B[i]; by += q*B[i+1]; bz += q*B[i+2]; }
  ax /= w; ay /= w; az /= w; bx /= w; by /= w; bz /= w;
  let xx=0,xy=0,xz=0,yx=0,yy=0,yz=0,zx=0,zy=0,zz=0,na=0;
  for (let k = 0; k < idx.length; k++) { const i = idx[k]*3, q = W[k], a=A[i]-ax,b=A[i+1]-ay,c=A[i+2]-az,d=B[i]-bx,e=B[i+1]-by,f=B[i+2]-bz; xx+=q*a*d;xy+=q*a*e;xz+=q*a*f;yx+=q*b*d;yy+=q*b*e;yz+=q*b*f;zx+=q*c*d;zy+=q*c*e;zz+=q*c*f;na+=q*(a*a+b*b+c*c); }
  const M = [xx+yy+zz, yz-zy, zx-xz, xy-yx, yz-zy, xx-yy-zz, xy+yx, zx+xz, zx-xz, xy+yx, -xx+yy-zz, yz+zy, xy-yx, zx+xz, yz+zy, -xx-yy+zz];
  const q = mayorAutovector(M);
  const [o,x,y,z] = q, R = [1-2*(y*y+z*z), 2*(x*y-o*z), 2*(x*z+o*y), 2*(x*y+o*z), 1-2*(x*x+z*z), 2*(y*z-o*x), 2*(x*z-o*y), 2*(y*z+o*x), 1-2*(x*x+y*y)];
  let nu = 0; for (let k = 0; k < idx.length; k++) { const i = idx[k]*3, a=A[i]-ax,b=A[i+1]-ay,e=A[i+2]-az; nu += W[k]*((R[0]*a+R[1]*b+R[2]*e)*(B[i]-bx)+(R[3]*a+R[4]*b+R[5]*e)*(B[i+1]-by)+(R[6]*a+R[7]*b+R[8]*e)*(B[i+2]-bz)); }
  const s = nu / (na || 1); return { R, s, t: [bx-s*(R[0]*ax+R[1]*ay+R[2]*az), by-s*(R[3]*ax+R[4]*ay+R[5]*az), bz-s*(R[6]*ax+R[7]*ay+R[8]*az)], q };
}
const aplicaRigido = (T, A, out = new Float32Array(A.length)) => { const { R, s, t } = T; for (let i = 0; i < A.length; i += 3) { const x=A[i],y=A[i+1],z=A[i+2]; out[i]=s*(R[0]*x+R[1]*y+R[2]*z)+t[0]; out[i+1]=s*(R[3]*x+R[4]*y+R[5]*z)+t[1]; out[i+2]=s*(R[6]*x+R[7]*y+R[8]*z)+t[2]; } return out; };

export class Gesto {
  // def: Deformador; atado: modelo/puntos.json
  constructor(def, atado) {
    this.def = def; this.atado = atado; this.nombres = FORMAS; const nF = this.nF = FORMAS.length;
    this.id = Object.fromEntries(FORMAS.map((n, i) => [n, i])); this.kMalla = FORMAS.map(n => def.id[n]);
    this.R0 = this.puntosDe(def.base);                                     // los puntos sobre la cara neutra de Nadie
    const J = this.J = FORMAS.map((n, k) => this.puntosDe(def.forma(this.kMalla[k])));
    this.Jojo = {}; for (const n of [...lados('eyeBlink', 'eyeSquint', 'eyeWide', 'eyeLookDown', 'eyeLookUp', 'cheekSquint', 'mouthSmile', 'browDown', 'noseSneer')]) this.Jojo[n] = this.puntosDe(def.forma(def.id[n]));
    this.ri = Object.keys(RIGIDOS).map(Number); this.rw = this.ri.map(i => RIGIDOS[i]);
    this.usados = [...Array(N).keys()].filter(i => PESO[i] > 0); this.lado = Array.from({ length: N }, (_, i) => { const x = this.R0[i*3]; return x > .7 ? 1 : x < -.7 ? 2 : 0; });
    // JᵀWJ por lados, para bajar el peso de la mitad que no se ve
    this.PZ = .012; this.A = [0, 1, 2].map(l => { const A = new Float64Array(nF * nF); for (const i of this.usados) if (this.lado[i] === l) { const w = PESO[i]; for (let a = 0; a < nF; a++) for (let b = a; b < nF; b++) { const p = J[a], q = J[b], j = i*3; A[a*nF+b] += w * (p[j]*q[j] + p[j+1]*q[j+1] + this.PZ*p[j+2]*q[j+2]); } } for (let a = 0; a < nF; a++) for (let b = 0; b < a; b++) A[a*nF+b] = A[b*nF+a]; return A; });
    // Cuánto cuesta usar cada forma: caras las que se confunden con otras o casi nunca se usan enteras
    const C = { jawForward: 14, mouthClose: 1.2, mouthShrugUpper: 5, mouthPress: 3, mouthStretch: 3, mouthDimple: 3, cheekSquint: 2.2, noseSneer: 2.2, mouthRollLower: 2, mouthRollUpper: 2, jawLeft: 2, jawRight: 2, mouthFunnel: 1.5, mouthPucker: .8, jawOpen: .25, browDown: 1, mouthUpperUp: 1.4, mouthFrown: 1.4, mouthShrugLower: 1.4 };
    this.coste = Float64Array.from(FORMAS, n => .9 * (C[n.replace(/_[LR]$/, '')] ?? .8));
    // Parejas que se anulan entre sí: usarlas a la vez cuesta
    for (const [a, b, c] of [['jawLeft', 'jawRight', 30], ['mouthLeft', 'mouthRight', 30], ['mouthSmile_L', 'mouthFrown_L', 8], ['mouthSmile_R', 'mouthFrown_R', 8], ['mouthPucker', 'mouthFrown_L', 4], ['mouthPucker', 'mouthFrown_R', 4], ['mouthPucker', 'mouthSmile_L', 8], ['mouthPucker', 'mouthSmile_R', 8], ['mouthPucker', 'mouthStretch_L', 8], ['mouthPucker', 'mouthStretch_R', 8], ['browDown_L', 'browOuterUp_L', 1], ['browDown_R', 'browOuterUp_R', 1]]) { const x = this.id[a], y = this.id[b]; this.A[0][x*nF+y] += c; this.A[0][y*nF+x] += c; }
    this.w = new Float64Array(nF); this.d = new Float32Array(N*3); this.filt = new Float32Array(N*3); this.ruido = new Float32Array(N).fill(.03);
    this.personal = null; this.rep = { I: 0, D: 0 }; this.reiniciar(); this.neutro = null; this.ojo = { D: this.#ojoNuevo(), I: this.#ojoNuevo() }; this.S = { boca: 1, ojo: 1, hueco: 1 };
    this.p0 = null;
  }
  #ojoNuevo() { return { a0: null, a1: null, c: null, ab: 1, cerrado: 0, bajo0: 0 }; }
  reiniciar() { this.primera = true; this.w.fill(0); this.mir = [0, 0]; this.tAnt = null; }
  puntosDe(p) { const o = new Float32Array(N*3); this.atado.forEach(([a,b,c,u,v,w], i) => { for (let k = 0; k < 3; k++) o[i*3+k] = u*p[a*3+k] + v*p[b*3+k] + w*p[c*3+k]; }); return o; }

  // Puntos en crudo → ejes de la cara, a escala de Nadie. Devuelve también la postura.
  encarar(L, w, h) {
    const n = L.length / 3, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i*3] = (L[i*3]-.5) * w; P[i*3+1] = (.5-L[i*3+1]) * h; P[i*3+2] = -L[i*3+2] * w; }
    const ref = this.neutro || this.R0, T = ajusteRigido(P, ref, this.ri, this.rw);
    const C = aplicaRigido(T, P); return { P, T, C };                      // C: puntos en los ejes de la cara
  }
  // Medidas de un ojo a partir de puntos ya encarados
  medirOjo(C, k) {
    const o = OJO[k], p = i => [C[i*3], C[i*3+1], C[i*3+2]], a = p(o.a), b = p(o.b), an = Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
    let ab = 0; for (let j = 0; j < 3; j++) { const s = p(o.sup[j]), i = p(o.inf[j]); ab += (s[1]-i[1]) * .5 + Math.sign(s[1]-i[1]) * Math.hypot(s[1]-i[1], .5*(s[2]-i[2])) * .5; }
    const my = (a[1]+b[1])/2; let bajo = 0; for (const i of o.bajo) bajo += (C[i*3+1] - my) / o.bajo.length;
    const c = p(o.iris); return { ab: ab / 3 / an, an, bajo, iris: [c[0]-(a[0]+b[0])/2, c[1]-(a[1]+b[1])/2] };
  }

  // ── Calibración ── muestras: {neutra:[{L,w,h,bs}], sonrisa:[…], cejas:[…], ojos:[…], boca:[…]}; solo «neutra» es obligatoria
  calibrar(m) {
    this.neutro = null; this.personal = null; this.p0 = null; this.rep = { I: 0, D: 0 }; this.tRep = 0; this.extra = null; const med = l => { l = [...l].sort((a, b) => a - b); return l[l.length >> 1]; };
    const mediana = Cs => { const o = new Float32Array(Cs[0].length); for (let i = 0; i < o.length; i++) o[i] = med(Cs.map(c => c[i])); return o; };
    // dos vueltas: primero se encaja con Nadie; después, contigo
    let n = m.neutra, Cs = n.map(x => this.encarar(x.L, x.w, x.h).C), M = mediana(Cs); this.neutro = M; Cs = n.map(x => this.encarar(x.L, x.w, x.h).C); M = this.neutro = mediana(Cs);
    for (let i = 0; i < N; i++) this.ruido[i] = lim(Math.sqrt(med(Cs.map(c => (c[i*3]-M[i*3])**2 + (c[i*3+1]-M[i*3+1])**2))) * 1.1, .008, .06);
    const dist = (P, a, b) => Math.hypot(P[a*3]-P[b*3], P[a*3+1]-P[b*3+1], P[a*3+2]-P[b*3+2]);
    this.S = { boca: lim(dist(this.R0, 61, 291) / dist(M, 61, 291), .8, 1.25), ojo: lim(dist(this.R0, 33, 133) / dist(M, 33, 133), .8, 1.25) }; this.S.hueco = Math.sqrt(this.S.boca);
    const poses = n.map(x => this.encarar(x.L, x.w, x.h).T); this.p0 = { q: media4(poses.map(p => p.q)), s: med(poses.map(p => p.s)), x: med(n.map(x => x.L[6*3])), y: med(n.map(x => x.L[6*3+1])) };
    for (const k of 'DI') { const o = this.ojo[k], e = Cs.map(c => this.medirOjo(c, k)); o.a00 = o.a0 = quantil(e.map(x => x.ab), .6); o.bajo0 = med(e.map(x => x.bajo)); o.an = med(e.map(x => x.an));
      o.a1 = o.a0 * .26; const ab = e.filter(x => x.ab > o.a0 * .8), ee = ab.length ? ab : e; o.c = [med(ee.map(x => x.iris[0])), med(ee.map(x => x.iris[1]))]; }
    this.bs0 = n[0].bs ? Object.fromEntries([...Object.values(CEJA_BS).flat(), 'mouthPucker'].map(b => [b, med(n.map(x => x.bs[b] || 0))])) : null;
    this.mir0 = n[0].bs ? [0, 1].map(j => med(n.map(x => miraBs(x.bs)[j]))) : null;
    this.hueco0 = PARES.map(([a, b]) => M[a*3+1] - M[b*3+1]);
    // ojos cerrados: cuánto se cierran los tuyos según el modelo
    if (m.ojos?.length) for (const k of 'DI') { const o = this.ojo[k], v = quantil(m.ojos.map(x => this.medirOjo(this.encarar(x.L, x.w, x.h).C, k).ab), .08); if (v < o.a0 * .6) o.a1 = Math.max(v, o.a0 * .04); }
    // gestos: tu manera de hacerlos
    const per = []; for (const g of ['sonrisa', 'cejas', 'boca']) {
      if (!m[g]?.length) continue; let cs = m[g].map(x => this.encarar(x.L, x.w, x.h).C); const fuerza = c => { const d = this.diferencia(c); let e = 0; for (const i of this.usados) e += PESO[i] * (d[i*3]**2 + d[i*3+1]**2); return e; };
      if (cs.length > 6) cs = cs.map(c => [fuerza(c), c]).sort((a, b) => b[0] - a[0]).slice(Math.floor(cs.length * .05), Math.ceil(cs.length * .45)).map(x => x[1]);   // solo la parte del gesto ya hecho
      const D = this.diferencia(mediana(cs)); let e = 0; for (const i of this.usados) e += PESO[i] * (D[i*3]**2 + D[i*3+1]**2);
      if (e < 2) continue;                                                // no hizo el gesto: se ignora
      const w = new Float64Array(this.nF); this.resolver(D, w, null, 1, 1, .35, 120);
      const suma = (...f) => f.reduce((a, x) => a + w[this.id[x]], 0); if ({ sonrisa: suma('mouthSmile_L', 'mouthSmile_R') < .3, cejas: suma('browInnerUp_L', 'browInnerUp_R', 'browOuterUp_L', 'browOuterUp_R') < .5, boca: w[this.id.jawOpen] < .15 }[g]) continue;   // hizo otra cosa
      per.push({ g, D, w });
    }
    this.personal = per.length ? per : null; this.reiniciar(); return per.map(p => p.g);
  }
  // Tu reposo de verdad: mucha gente se calibra con las cejas en alto o los ojos muy abiertos. Se busca la postura en la que más
  // rato están (una mediana que se mueve despacio) y ese pasa a ser el cero. Al agachar la cabeza MediaPipe baja las cejas: también se descuenta.
  #reposo(C, cab, yaw, bs, dt) {
    if (Math.abs(yaw) > .45 || Math.abs(cab) > .4) return; const M = this.neutro, r = this.rep, v = (this.tRep = (this.tRep || 0) + dt) < 15 ? .07 : .015;
    if (!bs || bs.browInnerUp < .55) for (const [k, l] of [['D', CEJAS.slice(0, 10)], ['I', CEJAS.slice(10)]]) { let y = 0; for (const i of l) y += (C[i*3+1] - M[i*3+1]) / l.length; const e = y + CEJA_CABECEO*cab - r[k]; r[k] = lim(r[k] + dt * v * lim(e / .04, -1, 1), -.32, .32); }
    for (const k of 'DI') { const o = this.ojo[k], a = this.medirOjo(C, k).ab / o.a0; if (a > .6) o.a0 = lim(o.a0 * (1 + dt * v * .5 * (a > 1 ? 1.2 : -.8) * lim(Math.abs(a-1) / .04)), o.a00 * .82, o.a00 * 1.18); }
  }
  diferencia(C, out = new Float32Array(N*3), cab = 0) {
    const M = this.neutro, sb = Math.min(1, this.S.boca); for (let i = 0; i < N*3; i++) out[i] = (C[i] - M[i]);
    for (const [n, i] of CEJAS.entries()) { out[i*3+1] = (out[i*3+1] + CEJA_CABECEO*lim(cab, -.5, .5) - (n < 10 ? this.rep.D : this.rep.I)) * 1.75; out[i*3] *= 1.3; const f = 1 - .75*suave(.38, .7, Math.abs(cab)); out[i*3] *= f; out[i*3+1] *= f; }   // con la cabeza muy agachada o levantada ya no se puede medir la ceja
      // MediaPipe se queda muy corto con las cejas (comparado a ojo con los vídeos)
    for (const l of [LABIO_FUERA, LABIO_DENTRO, LABIO_MEDIO]) for (const i of l) { out[i*3] *= sb; out[i*3+1] *= sb; out[i*3+2] *= sb; } return out;
  }

  // Mínimos cuadrados con límites 0…1 y querencia hacia «prior»
  resolver(d, w, prior, vI = 1, vD = 1, rig = 1, vueltas = 24, cx = null) {
    const n = this.nF, A = this.A, J = this.J, b = this._b ||= new Float64Array(n), v = [1, vI, vD], H = this._h ||= new Float64Array(n*n), id = this.id; b.fill(0);
    for (const i of this.usados) { const q = PESO[i] * v[this.lado[i]], x = d[i*3]*q, y = d[i*3+1]*q, z = d[i*3+2]*q*this.PZ, j = i*3; for (let k = 0; k < n; k++) { const g = J[k]; b[k] += g[j]*x + g[j+1]*y + g[j+2]*z; } }
    for (let k = 0; k < n*n; k++) H[k] = A[0][k] + vI*A[1][k] + vD*A[2][k];
    for (let it = 0; it < vueltas; it++) for (let k = 0; k < n; k++) {
      let r = b[k]; const f = k*n; for (let j = 0; j < n; j++) r -= H[f+j]*w[j]; const c = this.coste[k]*rig*(cx ? cx[k] : 1); r += H[f+k]*w[k] + c*(prior ? prior[k] : 0) - .04*c;
      let x = r / (H[f+k] + c); const mx = k === id.mouthPucker ? 1.3 : 1.15; w[k] = x < 0 ? 0 : x > mx ? mx : x;
      if (k === id.mouthClose && w[k] > w[id.jawOpen]) w[k] = w[id.jawOpen];
    }
    return w;
  }

  // Un fotograma. bs: coeficientes de MediaPipe por nombre (opcional). t en ms.
  procesar({ L, w: ancho, h: alto, bs, t = 0 }) {
    if (!this.neutro) this.calibrar({ neutra: [{ L, w: ancho, h: alto }] });
    const { C, T } = this.encarar(L, ancho, alto), dt = this.tAnt == null ? .033 : lim((t - this.tAnt) / 1000, .005, .2); this.tAnt = t;
    // postura respecto a la neutra: R·R0⁻¹ (la cabeza de la persona gira igual que la de Nadie)
    const q = mulq(conj(T.q), this.p0.q), giro = Math.abs(2 * Math.asin(lim(q[2], -1, 1)));
    const yaw = 2 * Math.asin(lim(q[2], -1, 1)), vI = 1 - .93 * suave(.3, .85, yaw), vD = 1 - .93 * suave(.3, .85, -yaw);   // yaw>0: gira hacia su izquierda y su lado izquierdo se esconde
    const cab = lim(2 * Math.asin(lim(q[1], -1, 1)), -.8, .8); this.#reposo(C, cab, yaw, bs, dt);
    const d = this.diferencia(C, this.d, cab), f = this.filt, prim = this.primera;
    // Filtro: lo que supera al ruido medido pasa entero; lo que no, entra más despacio pero entra
    const kf = dt / .033; for (let i = 0; i < N; i++) { const j = i*3, ex = d[j]-f[j], ey = d[j+1]-f[j+1], ez = d[j+2]-f[j+2], e = Math.hypot(ex, ey) / this.ruido[i], a = prim ? 1 : lim((.38 + .62 * suave(.8, 3, e)) * Math.max(.6, kf)); f[j] += ex*a; f[j+1] += ey*a; f[j+2] += ez * (prim ? 1 : .35); }
    this.primera = false;
    // querencia: tu propia sonrisa, tus cejas… (aprendidas al calibrar), por lados
    let prior = this._p ||= new Float64Array(this.nF); prior.fill(0);
    if (this.personal) for (const l of [1, 2]) { const a = this.#mezclaPersonal(f, l), s = l === 1 ? '_L' : '_R'; this.personal.forEach((p, k) => { for (let j = 0; j < this.nF; j++) { const nm = FORMAS[j]; if (nm.endsWith(s)) prior[j] += a[k]*p.w[j]; else if (!/_[LR]$/.test(nm)) prior[j] += .5*a[k]*p.w[j]; } }); }
    else for (const l of ['_L', '_R']) prior[this.id['cheekSquint' + l]] = .12 * this.w[this.id['mouthSmile' + l]];
    const jaw = this.id.jawOpen; if (bs) { prior[this.id.mouthRollLower] = Math.max(prior[this.id.mouthRollLower], .6*(bs.mouthRollLower||0)); prior[this.id.mouthRollUpper] = Math.max(prior[this.id.mouthRollUpper], .6*(bs.mouthRollUpper||0)); }
    // morritos: vistos de frente se confunden con labios metidos y mandíbula abierta. El coeficiente sí los distingue, así que inclina la balanza
    let cx = null; if (bs && this.bs0) { const p = this.pMor = (this.pMor || 0) + (lim((bs.mouthPucker - this.bs0.mouthPucker - .3) * 1.7) * (1 - .8*suave(.2, .6, (bs.mouthSmileLeft + bs.mouthSmileRight) / 2)) - (this.pMor || 0)) * .6; if (p > .02) { cx = this._cx ||= new Float64Array(this.nF); cx.fill(1); prior[this.id.mouthPucker] = 1.05*p; cx[this.id.mouthPucker] = 1 + 60*p; for (const n of CONTRA_MORRITOS) { cx[this.id[n]] = 1 + 40*p; prior[this.id[n]] *= 1 - p; } prior[jaw] = .45 * Math.max(0, bs.jawOpen - bs.mouthClose*.6) * p; cx[jaw] = 1 + 60*p; } }
    // boca muy abierta: los labios no pueden a la vez apretarse, estirarse ni meterse, aunque la suma cuadre con los puntos
    { const h = (C[13*3+1] - C[14*3+1] - this.hueco0[0]) * this.S.hueco, p = suave(.7, 2, h); if (p > .01) { if (!cx) { cx = this._cx ||= new Float64Array(this.nF); cx.fill(1); } for (const n of CONTRA_ABIERTA) cx[this.id[n]] += 40*p; } }
    this.resolver(f, this.w, prior, vI, vD, 1, 24, cx);
    // retoque: diferencia que las formas no explican, solo en los puntos de control
    const n = CONTROL.length, r = this.retoque ||= new Float32Array(n*3), W = this.w;
    for (let k = 0; k < n; k++) { const i = CONTROL[k], j = i*3; let x = f[j], y = f[j+1], z = f[j+2]; for (let q = 0; q < this.nF; q++) if (W[q]) { const g = this.J[q]; x -= W[q]*g[j]; y -= W[q]*g[j+1]; z -= W[q]*g[j+2]; }
      const v = this.lado[i] === 1 ? vI : this.lado[i] === 2 ? vD : 1, m = Math.hypot(x, y), c = v * (PESO[i] >= .8 ? 1 : .6) / Math.max(1, m / 1.1); r[k*3] = x*c; r[k*3+1] = y*c; r[k*3+2] = z*c*.25; }
    // hueco entre los labios, medido directamente (sin filtro): manda sobre todo lo demás
    this.hueco = PARES.map(([a, b], k) => { const h = (C[a*3+1] - C[b*3+1] - this.hueco0[k]) * this.S.hueco; return h > .5 ? .5 + (h - .5) * .86 : h; });   // muy abierta, un poco menos: sus dientes son algo más cortos que la abertura
    // unos labios no pueden estar «más que cerrados»: si sale, es que la neutra se tomó con la boca entreabierta. Se corrige sola
    if (this.hueco[0] < -.13 && Math.abs(yaw) < .4) PARES.forEach(([a, b], k) => { const h = this.hueco[k]; if (h < -.08) { this.hueco0[k] += h / this.S.hueco * .12; } });
    const frente = 1 - suave(.55, .9, Math.abs(yaw)); if (frente < 1) { const o = bs ? 2.6 * suave(.03, .6, bs.jawOpen) : 0; for (let k = 0; k < this.hueco.length; k++) this.hueco[k] = this.hueco[k]*frente + Math.min(o, Math.max(0, this.hueco[k])) * (1-frente); }   // de perfil los labios se tapan: solo se abre si el modelo ve la mandíbula abierta
    // el ceño y las cejas en alto apenas mueven los puntos: aquí ayudan los coeficientes, siempre sobre tu propio reposo
    const We = this.We ||= new Float64Array(this.nF); We.set(W); if (bs && this.bs0) { const E = this.extra ||= {}; for (const n in CEJA_BS) for (const [s, l] of [['_L', 0], ['_R', 1]]) { const b = CEJA_BS[n][l], z = this.bs0[b] = this.bs0[b] + (bs[b] - this.bs0[b]) * dt * (this.tRep < 15 ? .06 : .01), baja = n === 'browDown' ? Math.max(0, (this.bs0[CEJA_BS.browOuterUp[l]] || 0) - bs[CEJA_BS.browOuterUp[l]] - .05) : 0, t = lim(Math.max(0, bs[b] - z - .05) * (n === 'browDown' ? 4 : 1.5) + 2.4*baja, 0, n === 'browDown' ? 1.7 : 1), k = n + s, i = this.id[k]; E[k] = (E[k] || 0) + (t - (E[k] || 0)) * .6; We[i] += .85 * Math.max(0, E[k] - W[i]) * (l ? vD : vI); } }
    const sal = { w: We, retoque: r, comisura: [61, 291].flatMap(i => { const v = this.lado[i] === 1 ? vI : vD; let x = f[i*3], y = f[i*3+1]; if (v < 1) { let gx = 0, gy = 0; for (let q = 0; q < this.nF; q++) if (W[q]) { gx += W[q]*this.J[q][i*3]; gy += W[q]*this.J[q][i*3+1]; } x = x*v + gx*(1-v); y = y*v + gy*(1-v); } return [x, y]; }), hueco: this.hueco, q, ojos: this.#ojos(C, bs, dt, yaw, q, vI, vD), pos: [(L[18] - this.p0.x) * ancho * T.s, (this.p0.y - L[19]) * alto * T.s, this.p0.s / T.s - 1], frente, yaw, bs };
    return sal;
  }
  #mezclaPersonal(f, lado) {
    const P = this.personal, n = P.length, a = Array(n).fill(0), G = P.map(() => Array(n).fill(0)), h = Array(n).fill(0);
    for (const i of this.usados) { const l = this.lado[i]; if (l && l !== lado) continue; const w = PESO[i], j = i*3; for (let x = 0; x < n; x++) { const A = P[x].D; h[x] += w*(A[j]*f[j]+A[j+1]*f[j+1]); for (let y = 0; y < n; y++) { const B = P[y].D; G[x][y] += w*(A[j]*B[j]+A[j+1]*B[j+1]); } } }
    for (let it = 0; it < 12; it++) for (let x = 0; x < n; x++) { let r = h[x]; for (let y = 0; y < n; y++) if (y !== x) r -= G[x][y]*a[y]; a[x] = lim(r / (G[x][x]*1.02 + .3), 0, 1.2); } return a;
  }

  // Párpados y mirada
  #ojos(C, bs, dt, yaw, q, vI, vD) {
    const s = {}, m = { D: this.medirOjo(C, 'D'), I: this.medirOjo(C, 'I') };
    let gx = 0, gy = 0, gw = 0;
    for (const k of 'DI') {
      const o = this.ojo[k], e = m[k], b = bs ? (k === 'I' ? bs.eyeBlinkLeft : bs.eyeBlinkRight) : null;
      let ab = (e.ab - o.a1) / (o.a0 - o.a1);                              // 1 = tu ojo en reposo, 0 = cerrado
      if (b != null) { if (b > .55) ab = Math.min(ab, 1.15 - b * 1.45 + .35 * suave(.3, .6, ab)); }
      ab = lim(ab, 0, 1.5); if (ab < .16) ab = 0;                          // cerrado es cerrado
      const vis = k === 'I' ? vI : vD; s[k] = { ab, bajo: (e.bajo - o.bajo0) * this.S.ojo, vis };
      const abierto = suave(.35, .65, ab) * vis; if (o.c) { gx += (e.iris[0]-o.c[0]) * abierto; gy += (e.iris[1]-o.c[1]) * abierto; gw += abierto; }
    }
    // un ojo casi escondido copia al otro
    for (const [k, l] of ['DI', 'ID']) s[k].ab = s[k].ab * s[k].vis + s[l].ab * (1 - s[k].vis);
    // si los dos bajan a la vez y casi igual, es un parpadeo, no un guiño
    { const d = Math.abs(s.D.ab - s.I.ab), a = (s.D.ab + s.I.ab) / 2, j = 1 - suave(.14, .34, d); s.D.ab += (a - s.D.ab)*j; s.I.ab += (a - s.I.ab)*j; }
    if (gw > .3) {
      // MediaPipe se queda muy corto con el iris, sobre todo arriba y abajo. Ganancias medidas en pruebas/mirada.html, donde el ángulo real se conoce;
      // se promedian con sus coeficientes de mirada, que fallan por otro lado, y así el temblor no se multiplica
      const R = 1.22; let nx = Math.asin(lim(gx/gw/R, -.6, .6)) * 1.55, ny = Math.asin(lim(gy/gw/R, -.4, .4)) * 4.2;
      if (bs && this.mir0) { const [bx, by] = miraBs(bs); nx = .6*nx + .4 * .66 * (bx - this.mir0[0]); ny = .5*ny + .5 * 1.05 * (by - this.mir0[1]); }
      nx = lim(nx, -.75, .75); ny = lim(ny, -.55, .5); const e = Math.hypot(nx-this.mir[0], ny-this.mir[1]), a = lim(.35 + .65*suave(.035, .10, e)); this.mir[0] += (nx-this.mir[0])*a; this.mir[1] += (ny-this.mir[1])*a; }
    s.mirada = this.mir; s.fiable = gw; return s;
  }
}
const miraBs = b => [(b.eyeLookOutLeft - b.eyeLookInLeft + b.eyeLookInRight - b.eyeLookOutRight) / 2, (b.eyeLookUpLeft + b.eyeLookUpRight - b.eyeLookDownLeft - b.eyeLookDownRight) / 2];
const CONTRA_MORRITOS = [...lados('mouthFrown', 'mouthPress', 'mouthStretch', 'mouthDimple'), 'mouthRollLower', 'mouthRollUpper', 'mouthClose', 'mouthShrugLower', 'mouthShrugUpper'];
const CONTRA_ABIERTA = [...lados('mouthPress', 'mouthStretch', 'mouthDimple', 'mouthFrown'), 'mouthRollLower', 'mouthRollUpper', 'mouthClose', 'mouthShrugLower', 'mouthShrugUpper'];
const CEJA_BS = { browDown: ['browDownLeft', 'browDownRight'], browInnerUp: ['browInnerUp', 'browInnerUp'], browOuterUp: ['browOuterUpLeft', 'browOuterUpRight'] };
const quantil = (l, q) => { l = [...l].sort((a, b) => a - b); return l[Math.min(l.length-1, Math.floor(l.length*q))]; };
export const conj = q => [q[0], -q[1], -q[2], -q[3]];
export const mulq = (a, b) => [a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3], a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2], a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1], a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
function media4(qs) { const m = [0,0,0,0]; for (const q of qs) { const s = q[0]*qs[0][0]+q[1]*qs[0][1]+q[2]*qs[0][2]+q[3]*qs[0][3] < 0 ? -1 : 1; for (let i = 0; i < 4; i++) m[i] += s*q[i]; } const l = Math.hypot(...m); return m.map(x => x/l); }
export const matriz = q => { const [o,x,y,z] = q; return [1-2*(y*y+z*z), 2*(x*y-o*z), 2*(x*z+o*y), 2*(x*y+o*z), 1-2*(x*x+z*z), 2*(y*z-o*x), 2*(x*z-o*y), 2*(y*z+o*x), 1-2*(x*x+y*y)]; };
