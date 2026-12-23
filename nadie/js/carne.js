// De los músculos a la carne: junta formas, retoque, párpados, labios y cuello en una sola malla de control.
import { CONTROL, PARES, FORMAS, LABIO_FUERA, LABIO_DENTRO, conj, mulq } from './gesto.js';

const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const PIVOTE = [0, -5.5, -.5];
export const R_CORNEA = .56, SALE_CORNEA = .085;       // radio del limbo y saliente de la córnea, en radios del ojo

const INF = { I: [373, 374, 380], D: [144, 145, 153] }, SUP = { I: [387, 386, 385], D: [160, 159, 158] }, ESQ = { I: [263, 362], D: [33, 133] };
const media = (P, l) => { let y = 0; for (const i of l) y += P[i*3+1]; return y / l.length; }, bajoDe = (P, k) => media(P, INF[k]), esquinas = (P, k) => media(P, ESQ[k]);

export class Carne {
  constructor(def, gesto) {
    this.def = def; this.g = gesto; const m = this.m = def.m, B = def.base, V = def.n; this.pos = new Float32Array(V*3); this.mundo = new Float32Array(V*3);
    const R = m.rangos, blandas = [R.cara, R.boca, R.cuencaI, R.cuencaD, R.lagrimaI, R.lagrimaD, R.oclusionI, R.oclusionD, R.pestanasI, R.pestanasD];
    // ── retoque: cada vértice sigue a los puntos de control cercanos, medido con la boca entreabierta para no mezclar labios ──
    const ab = new Float32Array(B), ja = def.forma(def.id.jawOpen); for (let i = 0; i < V*3; i++) ab[i] += .4 * ja[i];
    const Pc = gesto.puntosDe(ab), n = CONTROL.length, c = CONTROL.map(i => [Pc[i*3], Pc[i*3+1], Pc[i*3+2]]);
    const sg = c.map((p, a) => { const d = c.map((q, b) => a === b ? 1e9 : Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2])).sort((x, y) => x - y); return lim((d[1] + d[2] + d[3]) / 3 * 1.15, .55, 2.6); });
    // Dos escalas: primero un tirón ancho y blando, luego el detalle que falte. Así la piel acompaña y no se arruga junto a cada punto.
    const invertir = (M) => { for (let i = 0; i < n; i++) { let p = i; for (let r = i+1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; const f = 1 / M[i][i]; for (let k = i; k < 2*n; k++) M[i][k] *= f; for (let r = 0; r < n; r++) if (r !== i && M[r][i]) { const q = M[r][i]; for (let k = i; k < 2*n; k++) M[r][k] -= q * M[i][k]; } } const o = new Float32Array(n*n); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) o[i*n+k] = M[i][n+k]; return o; };
    // el borde de los párpados no sigue a la ceja: tiene su propia corrección, y tirar de él lo mella
    const libre = v => { let f = 1; for (const k of 'ID') { const { c, r } = m.ojos[k]; f = Math.min(f, suave(1.08, 1.75, Math.hypot(B[v*3]-c[0], (B[v*3+1]-c[1]) * (B[v*3+1] > c[1] ? 1 : 1.25), B[v*3+2]-c[2]) / r)); } return f; };
    this.niveles = [[3, 1.2, .12, 18, 9], [1.35, .35, .06, 11, .22]].map(([esc, mu, base, max, tope]) => {
      const pesos = (x, y, z) => { const l = []; let s = base; for (let k = 0; k < n; k++) { const e = sg[k]*esc, d = ((x-c[k][0])**2 + (y-c[k][1])**2 + (z-c[k][2])**2) / (e*e); if (d < 6) { const w = Math.exp(-d); s += w; l.push([k, w]); } } for (const e of l) e[1] /= s; return l; };
      const M = Array.from({ length: n }, () => new Float64Array(n * 2)), K = new Float32Array(n*n); c.forEach((p, i) => { for (const [k, w] of pesos(...p)) { M[i][k] = w; K[i*n+k] = w; } M[i][i] += mu * .3; M[i][n+i] = 1; });
      let inv = invertir(M);
      if (esc > 2) { const R = new Float32Array(n*n), o = new Float32Array(n*n); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { let q = 0; for (let j = 0; j < n; j++) q += K[i*n+j]*inv[j*n+k]; R[i*n+k] = (i === k ? 2 : 0) - q; } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = inv[i*n+j]; for (let k = 0; k < n; k++) o[i*n+k] += q*R[j*n+k]; } inv = o; }   // una segunda vuelta de ajuste, ya incluida en la matriz: los puntos llegan más cerca de su sitio
      const vi = [], ini = [0], qk = [], qw = [];
      for (const [a, b] of blandas) for (let v = a; v < b; v++) { if (B[v*3+2] < 0) continue; let l = pesos(ab[v*3], ab[v*3+1], ab[v*3+2]); if (l.length > max) { l.sort((x, y) => y[1]-x[1]); const t = l.reduce((s, e) => s+e[1], 0); l = l.slice(0, max); const u = l.reduce((s, e) => s+e[1], 0); for (const e of l) e[1] *= t/u; } const li = libre(v); if (li < 1) for (const e of l) e[1] *= li; l = l.filter(e => e[1] > .004); if (!l.length) continue; vi.push(v); for (const [k, w] of l) { qk.push(k); qw.push(w); } ini.push(qk.length); }
      return { tope, inv, K, rv: Uint16Array.from(vi), ri: Uint32Array.from(ini), rk: Uint8Array.from(qk), rw: Float32Array.from(qw), co: new Float32Array(n*3) }; });
    this.resto = new Float32Array(n*3);
    // los dos anillos de los labios, en orden, y qué puntos de control son de la boca
    this.anillos = [LABIO_FUERA, LABIO_DENTRO].map(l => [...l.slice(0, 11), ...l.slice(11).reverse()].map(i => CONTROL.indexOf(i)).filter(k => k >= 0)); this.deBoca = Float32Array.from(CONTROL, i => suave(-1.2, -2.6, gesto.R0[i*3+1]));
    // ── labios: columnas por las que se abren y se cierran ──
    const P0 = this.P0 = gesto.puntosDe(B), col = PARES.map(([a, b], i) => ({ i, x: (P0[a*3]+P0[b*3])/2, y: (P0[a*3+1]+P0[b*3+1])/2, z: (P0[a*3+2]+P0[b*3+2])/2 })).sort((p, q) => p.x - q.x);
    const e1 = [P0[61*3], P0[61*3+1], P0[61*3+2]], e2 = [P0[291*3], P0[291*3+1], P0[291*3+2]], cs = [{ i: -1, x: e1[0]+.25, y: e1[1], z: e1[2] }, ...col, { i: -1, x: e2[0]-.25, y: e2[1], z: e2[2] }];
    this.lab = []; for (const [a, b] of [R.cara, R.boca]) for (let v = a; v < b; v++) {
      const x = B[v*3], y = B[v*3+1], z = B[v*3+2]; if (x <= cs[0].x || x >= cs.at(-1).x || z < 5) continue; let k = 0; while (x > cs[k+1].x) k++; const t = (x - cs[k].x) / (cs[k+1].x - cs[k].x), yl = cs[k].y + (cs[k+1].y-cs[k].y)*t, zl = cs[k].z + (cs[k+1].z-cs[k].z)*t;
      const d = Math.hypot(y - yl, .7*(z - zl)), f = Math.exp(-((d/1.05)**2)); if (f < .02) continue; const jw = -ja[v*3+1] / 3.2, sg = jw > .45 ? -suave(.45, .75, jw) : 1 - suave(.12, .45, jw); if (Math.abs(sg) < .02) continue;
      this.lab.push({ v: v*3, a: cs[k].i, b: cs[k+1].i, t, f: f * sg * .5 }); }
    this.gap0 = PARES.map(([a, b]) => P0[a*3+1] - P0[b*3+1]);
    // ── párpados ──
    const D = k => def.forma(def.id[k]); this.ojo = {};
    for (const [k, l, s] of [['I', '_L', [387, 386, 385, 373, 374, 380]], ['D', '_R', [160, 159, 158, 144, 145, 153]]]) {
      const ap = P => (P[s[0]*3+1] + P[s[1]*3+1] + P[s[2]*3+1] - P[s[3]*3+1] - P[s[4]*3+1] - P[s[5]*3+1]) / 3, J = {};
      for (const f of ['eyeBlink', 'eyeSquint', 'eyeWide', 'eyeLookDown', 'eyeLookUp', 'cheekSquint', 'mouthSmile', 'browDown', 'noseSneer']) J[f] = ap(gesto.Jojo[f + l]);
      const { c, r } = m.ojos[k], v = [], d0 = [], d1 = [], bl = D('eyeBlink' + l), rg = [R.cara, R['cuenca' + k], R['lagrima' + k], R['oclusion' + k], R['pestanas' + k]];
      for (const [a, b] of rg) for (let i = a; i < b; i++) { const x = B[i*3]-c[0], y = B[i*3+1]-c[1], z = B[i*3+2]-c[2], e = Math.hypot(x, y, z); if (e < r*1.75 && z > -.1*r) { v.push(i*3); const le = suave(1.12, 1.5, e/r), pr = (x, mn) => Math.max(x, r*mn) * (1-le) + r*mn*le; d0.push(pr(e, 1.004)); d1.push(pr(Math.hypot(x+bl[i*3], y+bl[i*3+1], z+bl[i*3+2]), 1.012)); } }
      const bajo = P => (P[s[3]*3+1] + P[s[4]*3+1] + P[s[5]*3+1]) / 3, Jb = {}; for (const f of ['cheekSquint', 'mouthSmile', 'browDown', 'noseSneer', 'eyeLookDown', 'eyeLookUp']) Jb[f] = bajo(gesto.Jojo[f + l]);
      this.ojo[k] = { l, A0: ap(P0), J, c, r, v: Uint32Array.from(v), d0: Float32Array.from(d0), d1: Float32Array.from(d1), bajoSq: bajo(gesto.Jojo['eyeSquint' + l]), Jb };
    }
    // ── cuello: 0 en los hombros, 1 en el cráneo ──
    this.cu = new Float32Array(V).fill(1); for (const [a, b] of [R.cara, R.craneo]) for (let v = a; v < b; v++) { const y = B[v*3+1], z = B[v*3+2], alto = -5.2 - .42 * (z + 6) - .02*Math.abs(B[v*3]); this.cu[v] = suave(-17.5, alto, y); }
    this.garg = []; for (let v = R.cara[0]; v < R.craneo[1]; v++) { const x = B[v*3], y = B[v*3+1], z = B[v*3+2]; if (y < -9 && z > 1.5) { const f = Math.exp(-((x/1.6)**2) - (((y+13.2)/1.5)**2)); if (f > .02) this.garg.push([v*3, f]); } }
    this.pecho = []; for (let v = R.cara[0]; v < R.craneo[1]; v++) { const y = B[v*3+1]; const f = 1 - suave(-18.5, -12, y); if (f > .01) this.pecho.push([v*3, f]); }
    // ── comisuras: el último empujón hasta donde está la tuya ──
    this.com = [[61, -1], [291, 1]].map(([i, l]) => { const q = gesto.puntosDe(ab), X = q[i*3], Y = q[i*3+1], Z = q[i*3+2], v = []; for (const [a, b] of [R.cara, R.boca]) for (let k = a; k < b; k++) { const x = ab[k*3]-X, y = ab[k*3+1]-Y, z = ab[k*3+2]-Z, d = x*x + y*y + .5*z*z, f = Math.exp(-d / 1.7); if (f > .02) v.push([k*3, f]); } const at = gesto.atado[i], F = new Float32Array(V); for (const [k, f] of v) F[k/3] = f; const g = at[3]*F[at[0]] + at[4]*F[at[1]] + at[5]*F[at[2]]; return { i, v: Uint32Array.from(v, x => x[0]), f: Float32Array.from(v, x => x[1]/g) }; });
    for (const k of 'ID') { const o = this.ojo[k], sq = D('eyeSquint' + o.l), bl = D('eyeBlink' + o.l), v = [], a = [], b = []; for (let i = 0; i < V; i++) { const j = i*3; if (Math.abs(sq[j])+Math.abs(sq[j+1])+Math.abs(sq[j+2])+Math.abs(bl[j])+Math.abs(bl[j+1])+Math.abs(bl[j+2]) > 1e-4) { v.push(j); a.push(sq[j], sq[j+1], sq[j+2]); b.push(bl[j], bl[j+1], bl[j+2]); } } Object.assign(o, { cv: Uint32Array.from(v), cs: Float32Array.from(a), cb: Float32Array.from(b), blBajo: bajoDe(gesto.Jojo['eyeBlink' + o.l], k) }); o.B0 = bajoDe(P0, k) - esquinas(P0, k); }
    this.w = def.w; this.cierre = { I: 0, D: 0 };
  }

  // e: {w (40 formas), retoque, hueco, ab:{I,D}, bajo:{I,D}, ojos:{I:[yaw,pitch],D}, q, aire, trago, tension}
  construir(e) {
    const { def, g, w } = this, id = def.id; w.fill(0); for (let k = 0; k < FORMAS.length; k++) w[g.kMalla[k]] = e.w[k];
    // la carne se mueve junta: la mejilla sube con la sonrisa y empuja el párpado
    for (const l of ['_L', '_R']) { const s = w[id['mouthSmile'+l]], c = id['cheekSquint'+l]; w[c] = Math.max(w[c], .32 * suave(.15, 1, s)); }
    for (const k of 'ID') {
      const o = this.ojo[k], l = o.l, [yaw, pit] = e.ojos[k], fuera = k === 'I' ? yaw : -yaw, W = n => w[id[n+l]];
      w[id['eyeLookOut'+l]] = lim(fuera / .7, 0, 1); w[id['eyeLookIn'+l]] = lim(-fuera / .7, 0, 1); w[id['eyeLookUp'+l]] = lim(pit / .55, 0, 1); w[id['eyeLookDown'+l]] = lim(-pit / .75, 0, 1);
      let bj = e.bajo[k]; for (const f in o.Jb) bj -= o.Jb[f] * W(f); const sq = lim(bj / o.bajoSq, 0, 1); w[id['eyeSquint'+l]] = sq * lim(e.ab[k] * 1.5);
      let A = o.A0; for (const f in o.J) if (f !== 'eyeBlink' && f !== 'eyeWide') A += o.J[f] * W(f);
      const cer = o.A0 + o.J.eyeBlink, T = cer + e.ab[k] * (o.A0 - cer), x = A - T; if (x > 0) w[id['eyeBlink'+l]] = lim(-x / o.J.eyeBlink, 0, 1.05); else w[id['eyeWide'+l]] = lim(-x / o.J.eyeWide, 0, 1.1);
      this.cierre[k] = w[id['eyeBlink'+l]];
    }
    const p = def.aplicar(w);
    // retoque
    const mor = suave(.12, .6, w[id.mouthPucker]), abierta = e.hueco ? suave(.9, 2.3, e.hueco[0]) : 0;   // con morritos la forma muscular ya frunce bien: tirar además de cada punto arruga la piel
    const n = CONTROL.length, r = this.resto; if (e.retoque) { r.set(e.retoque); 
      // El retoque de los labios se alisa a lo largo del labio: un punto suelto arruga la piel, una ola larga es el gesto. Y con la boca muy abierta o en morritos mandan los músculos
      for (let v = 0; v < 2; v++) for (const a of this.anillos) { const m = a.length, t = this._t ||= new Float32Array(66); for (let i = 0; i < m; i++) for (let j = 0; j < 3; j++) t[i*3+j] = .5*r[a[i]*3+j] + .25*(r[a[(i+1)%m]*3+j] + r[a[(i+m-1)%m]*3+j]); for (let i = 0; i < m; i++) for (let j = 0; j < 3; j++) r[a[i]*3+j] = t[i*3+j]; }
      const quita = 1 - (1 - .75*mor)*(1 - .9*abierta); if (quita > .001) for (let i = 0; i < n; i++) { const f = 1 - quita*this.deBoca[i]; r[i*3] *= f; r[i*3+1] *= f; r[i*3+2] *= f; }
      for (const { tope, inv, K, rv, ri, rk, rw, co } of this.niveles) {
        for (let i = 0; i < n; i++) { const f = 1 / Math.sqrt(1 + (r[i*3]**2 + r[i*3+1]**2) / (tope*tope)); r[i*3] *= f; r[i*3+1] *= f; r[i*3+2] *= f; }   // el detalle fino tiene un tope blando: en gestos extremos manda el tirón ancho
        for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (let k = 0, f = i*n; k < n; k++, f++) { const q = inv[f]; x += q*r[k*3]; y += q*r[k*3+1]; z += q*r[k*3+2]; } co[i*3] = x; co[i*3+1] = y; co[i*3+2] = z; }
        for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (let k = 0, f = i*n; k < n; k++, f++) { const q = K[f]; if (q) { x += q*co[k*3]; y += q*co[k*3+1]; z += q*co[k*3+2]; } } r[i*3] -= x; r[i*3+1] -= y; r[i*3+2] -= z; }
        for (let i = 0; i < rv.length; i++) { const v = rv[i]*3; let x = 0, y = 0, z = 0; for (let j = ri[i]; j < ri[i+1]; j++) { const k = rk[j]*3, q = rw[j]; x += q*co[k]; y += q*co[k+1]; z += q*co[k+2]; } p[v] += x; p[v+1] += y; p[v+2] += z; } } }
    // labios: la distancia entre ellos es la tuya, y cerrado es cerrado
    if (e.hueco) { const at = g.atado, y = i => at[i][3]*p[at[i][0]*3+1] + at[i][4]*p[at[i][1]*3+1] + at[i][5]*p[at[i][2]*3+1], c = this._c ||= new Float32Array(PARES.length);
      const ex = this._x ||= new Float32Array(PARES.length); PARES.forEach(([a, b], k) => { const h = e.hueco[k], q = h > 0 ? h * suave(.02, .13, h) : Math.max(h * .3, -.08); c[k] = lim(q + this.gap0[k] - (y(a) - y(b)), -2.5, 2.5); const u = y(a) + c[k]*.5 - this.P0[a*3+1]; ex[k] = u > .3 ? (u - .3) * [.5, .46, .46, .27, .27, .08, .08][k] : 0; }); this.corr = c;
      for (const L of this.lab) { const d = (L.a < 0 ? 0 : c[L.a]) * (1 - L.t) + (L.b < 0 ? 0 : c[L.b]) * L.t; p[L.v+1] += d * L.f - ((L.a < 0 ? 0 : ex[L.a]) * (1 - L.t) + (L.b < 0 ? 0 : ex[L.b]) * L.t) * Math.abs(L.f) * 2; } }
    { const at = g.atado, L = (i, e) => at[i][3]*p[at[i][0]*3+e] + at[i][4]*p[at[i][1]*3+e] + at[i][5]*p[at[i][2]*3+e], my = l => { let y = 0; for (const i of l) y += L(i, 1); return y / l.length; };
      const pc = e.pcom ?? 1; if (e.comisura && pc) this.com.forEach((c, k) => { const q = (1 - .85*mor) * (1 - .5*abierta), dx = q * lim(this.P0[c.i*3] + e.comisura[k*2] - L(c.i, 0), -.6, .6), dy = q * lim(this.P0[c.i*3+1] + e.comisura[k*2+1] - L(c.i, 1), -.6, .6); for (let i = 0; i < c.v.length; i++) { p[c.v[i]] += pc*dx*c.f[i]; p[c.v[i]+1] += pc*dy*c.f[i]; } });
      // párpados: se mide dónde han quedado y se corrige lo que falta, el de abajo y la abertura
      if (e.comisura) for (const k of 'ID') { const o = this.ojo[k], b = my(INF[k]), eb = lim(o.B0 + lim(e.bajo[k], -.3, .45) - (b - my(ESQ[k])), -.3, .3) * lim(e.ab[k] * 2.5), T = o.A0 + o.J.eyeBlink + e.ab[k] * -o.J.eyeBlink, ea = T - (my(SUP[k]) - b);
        const det = o.bajoSq * o.J.eyeBlink - o.blBajo * o.J.eyeSquint; let ds = (eb * o.J.eyeBlink - o.blBajo * ea) / det, db = (o.bajoSq * ea - o.J.eyeSquint * eb) / det; ds = lim(ds, -.8, .8); db = lim(db, -this.cierre[k] - .25, 1.08 - this.cierre[k]); this.cierre[k] += db; for (let i = 0; i < o.cv.length; i++) { const v = o.cv[i]; for (let j = 0; j < 3; j++) p[v+j] += ds*o.cs[i*3+j] + db*o.cb[i*3+j]; } } }
    // párpados: siempre por fuera del ojo, y con el bulto de la córnea pasando por debajo
    for (const k of 'ID') { const o = this.ojo[k], [yaw, pit] = e.ojos[k], gx = Math.sin(yaw)*Math.cos(pit), gy = Math.sin(pit), gz = Math.cos(yaw)*Math.cos(pit), b = lim(this.cierre[k]), [cx, cy, cz] = o.c;
      for (let i = 0; i < o.v.length; i++) { const v = o.v[i], x = p[v]-cx, y = p[v+1]-cy, z = p[v+2]-cz, d = Math.sqrt(x*x+y*y+z*z) || 1, co = (x*gx+y*gy+z*gz)/d, c0 = z/d, bu = (suave(.78, .97, co) - suave(.78, .97, c0)*(1-b)) * SALE_CORNEA * o.r * .8; const mn = o.d0[i] + (o.d1[i]-o.d0[i])*b + (d < o.r*1.3 ? Math.max(0, bu) : 0); if (d < mn) { const f = mn/d; p[v] = cx+x*f; p[v+1] = cy+y*f; p[v+2] = cz+z*f; } } }
    // garganta y respiración
    if (e.trago) for (const [v, f] of this.garg) { p[v+1] += .55*f*e.trago; p[v+2] += .1*f*e.trago; }
    const ai = e.aire || 0; for (const [v, f] of this.pecho) { p[v+1] += .22*f*ai; p[v+2] += .16*f*ai; }
    // cuello y postura de la cabeza
    const T = this.#giros(e.q || [1,0,0,0], e.t || [0,0,0]), cu = this.cu, out = this.mundo, [px, py, pz] = PIVOTE;
    for (let v = 0, i = 0; v < def.n; v++, i += 3) { const f = cu[v]*32, a = f | 0, b = a < 32 ? a+1 : 32, t = f - a, A = T[a], C = T[b], x = p[i]-px, y = p[i+1]-py, z = p[i+2]-pz, u = 1-t;
      out[i] = px + (u*A[0]+t*C[0])*x + (u*A[1]+t*C[1])*y + (u*A[2]+t*C[2])*z + u*A[9]+t*C[9]; out[i+1] = py + (u*A[3]+t*C[3])*x + (u*A[4]+t*C[4])*y + (u*A[5]+t*C[5])*z + u*A[10]+t*C[10]; out[i+2] = pz + (u*A[6]+t*C[6])*x + (u*A[7]+t*C[7])*y + (u*A[8]+t*C[8])*z + u*A[11]+t*C[11]; }
    return out;
  }
  #giros(q, t) {
    const T = this._T ||= Array.from({ length: 33 }, () => new Float64Array(12)); const s = q[0] < 0 ? -1 : 1, an = 2*Math.acos(lim(q[0]*s, -1, 1)), sn = Math.sin(an/2) || 1, ex = [q[1]*s/sn, q[2]*s/sn, q[3]*s/sn];
    for (let k = 0; k <= 32; k++) { const f = k/32, h = an*f/2, S = an < 1e-5 ? 0 : Math.sin(h), o = Math.cos(h), x = ex[0]*S, y = ex[1]*S, z = ex[2]*S, M = T[k]; M[0]=1-2*(y*y+z*z); M[1]=2*(x*y-o*z); M[2]=2*(x*z+o*y); M[3]=2*(x*y+o*z); M[4]=1-2*(x*x+z*z); M[5]=2*(y*z-o*x); M[6]=2*(x*z-o*y); M[7]=2*(y*z+o*x); M[8]=1-2*(x*x+y*y); for (let i = 0; i < 3; i++) M[9+i] = t[i]*f*f; }
    this.cab = T[32]; return T;
  }
  // Un punto rígido del cráneo (el centro de un ojo) en el mundo
  punto([x, y, z]) { const M = this.cab, [px, py, pz] = PIVOTE; x -= px; y -= py; z -= pz; return [px + M[0]*x+M[1]*y+M[2]*z+M[9], py + M[3]*x+M[4]*y+M[5]*z+M[10], pz + M[6]*x+M[7]*y+M[8]*z+M[11]]; }
}
